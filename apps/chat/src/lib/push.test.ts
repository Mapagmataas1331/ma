import { beforeEach, describe, expect, it, vi } from 'vitest'

const { apiMock } = vi.hoisted(() => ({ apiMock: vi.fn() }))
vi.mock('@ma/api-client', () => ({
  api: apiMock,
  apiOrigin: () => 'https://api.test',
}))

import { enablePush, notifyHere, notifyPrefOn, readPushState, setNotifyPref } from './push'

const VAPID = 'BOc0dGVzdGtleQ'

function makeSub(endpoint: string) {
  return {
    endpoint,
    unsubscribe: vi.fn(async () => undefined),
    toJSON: () => ({ endpoint, keys: { p256dh: 'p256', auth: 'auth' } }),
  }
}

type Browser = {
  requestPermission: ReturnType<typeof vi.fn>
  subscribe: ReturnType<typeof vi.fn>
  posts: { endpoint: string; p256dh: string; auth: string }[]
  showNotification: ReturnType<typeof vi.fn>
}

function installBrowser(opts: {
  permission?: NotificationPermission
  requestResult?: NotificationPermission
  standalone?: boolean
  ios?: boolean
  existing?: unknown
  vapid?: string
  goneFirst?: boolean
  takenFirst?: boolean
}): Browser {
  const permission = opts.permission ?? 'granted'
  // The prompt resolves with what the user chose, which is not the permission state before the tap.
  const requestPermission = vi.fn(async () => opts.requestResult ?? 'granted')
  const NotificationCtor = function Notification() {} as unknown as {
    permission: string
    requestPermission: unknown
  }
  NotificationCtor.permission = permission
  NotificationCtor.requestPermission = requestPermission
  ;(window as unknown as { Notification: unknown }).Notification = NotificationCtor
  ;(window as unknown as { PushManager: unknown }).PushManager = function PushManager() {}

  Object.defineProperty(navigator, 'userAgent', {
    value: opts.ios
      ? 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'
      : 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    configurable: true,
  })

  const standalone = opts.standalone === true
  window.matchMedia = ((query: string) => ({
    matches: standalone && query.includes('standalone'),
    media: query,
    onchange: null,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia

  const posts: Browser['posts'] = []
  let gone = opts.goneFirst === true
  let taken = opts.takenFirst === true
  apiMock.mockImplementation(async (path: string, init?: RequestInit) => {
    if (path === '/v1/push/vapid-public-key') return { public_key: opts.vapid ?? VAPID }
    if (path === '/v1/push/subscriptions') {
      if (gone) {
        gone = false
        throw Object.assign(new Error('gone'), { status: 410 })
      }
      if (taken) {
        taken = false
        throw Object.assign(new Error('taken'), { status: 409 })
      }
      posts.push(JSON.parse(String(init?.body)))
      return undefined
    }
    throw new Error(`unexpected api call: ${path}`)
  })

  const subscribe = vi.fn(async () => makeSub(`https://push.test/ep-${subscribe.mock.calls.length}`))
  const showNotification = vi.fn(async () => undefined)
  const registration = {
    pushManager: {
      getSubscription: vi.fn(async () => opts.existing ?? null),
      subscribe,
    },
    update: vi.fn(async () => undefined),
    active: { postMessage: vi.fn() },
    waiting: null,
    installing: null,
    showNotification,
  }
  ;(navigator as unknown as { serviceWorker: unknown }).serviceWorker = {
    controller: { postMessage: vi.fn() },
    ready: Promise.resolve(registration),
    addEventListener() {},
    removeEventListener() {},
    getRegistrations: vi.fn(async () => []),
  }

  return { requestPermission, subscribe, posts, showNotification }
}

describe('push notifications', () => {
  beforeEach(() => {
    localStorage.clear()
    apiMock.mockReset()
  })

  it('refuses to enable on iPhone when the app is not installed as a web app', async () => {
    installBrowser({ ios: true, standalone: false, permission: 'default' })
    const result = await enablePush({ request: true })
    expect(result).toEqual({ ok: false, reason: 'not-installed' })
  })

  it('asks for permission from the tap that turned notifications on', async () => {
    const browser = installBrowser({ permission: 'default', standalone: true })
    const result = await enablePush({ request: true })
    expect(result).toEqual({ ok: true })
    expect(browser.requestPermission).toHaveBeenCalledTimes(1)
    expect(localStorage.getItem('ma.chat.notify')).toBe('1')
  })

  it('never prompts on a background refresh', async () => {
    const browser = installBrowser({ permission: 'default', standalone: true })
    const result = await enablePush({ request: false })
    expect(result).toEqual({ ok: false, reason: 'denied' })
    expect(browser.requestPermission).not.toHaveBeenCalled()
  })

  it('reports a refusal when the prompt is turned down', async () => {
    installBrowser({ permission: 'default', requestResult: 'denied', standalone: true })
    const result = await enablePush({ request: true })
    expect(result).toEqual({ ok: false, reason: 'denied' })
    expect(localStorage.getItem('ma.chat.notify')).not.toBe('1')
  })

  it('reports a missing server key instead of pretending notifications work', async () => {
    installBrowser({ vapid: '', standalone: true })
    const result = await enablePush({ request: true })
    expect(result).toEqual({ ok: false, reason: 'no-vapid' })
    expect(localStorage.getItem('ma.chat.notify')).not.toBe('1')
  })

  it('hands the endpoint to the server so a closed app can be woken', async () => {
    const browser = installBrowser({ standalone: true })
    const result = await enablePush({ request: true })
    expect(result).toEqual({ ok: true })
    expect(browser.posts).toHaveLength(1)
    expect(browser.posts[0].endpoint).toBe('https://push.test/ep-1')
  })

  it('builds a new subscription when the server says the endpoint is retired', async () => {
    const browser = installBrowser({ standalone: true, goneFirst: true })
    const result = await enablePush({ request: true })
    expect(result).toEqual({ ok: true })
    expect(browser.subscribe).toHaveBeenCalledTimes(2)
    expect(browser.posts).toHaveLength(1)
    expect(browser.posts[0].endpoint).toBe('https://push.test/ep-2')
  })

  it('builds a new subscription when the endpoint belongs to another account', async () => {
    // One browser holds one push subscription. After an account switch the endpoint still belongs
    // to the previous account, so the client has to make a new one.
    const browser = installBrowser({ standalone: true, takenFirst: true })
    const result = await enablePush({ request: true })
    expect(result).toEqual({ ok: true })
    expect(browser.subscribe).toHaveBeenCalledTimes(2)
    expect(browser.posts).toHaveLength(1)
    expect(browser.posts[0].endpoint).toBe('https://push.test/ep-2')
  })

  it('reuses an existing subscription instead of asking for a second one', async () => {
    const existing = makeSub('https://push.test/existing')
    const browser = installBrowser({ standalone: true, existing })
    const result = await enablePush({ request: true })
    expect(result).toEqual({ ok: true })
    expect(browser.subscribe).not.toHaveBeenCalled()
    expect(browser.posts[0].endpoint).toBe('https://push.test/existing')
  })

  it('follows the browser permission over a stale local flag', () => {
    setNotifyPref(true)
    installBrowser({ permission: 'denied', standalone: true })
    expect(notifyPrefOn()).toBe(false)
  })

  it('reports a granted but unregistered subscription', async () => {
    installBrowser({ permission: 'granted', standalone: true, existing: null })
    const state = await readPushState()
    expect(state.permission).toBe('granted')
    expect(state.subscribed).toBe(false)
    expect(state.registered).toBe(false)
  })

  it('shows local alerts through the service worker on every platform', async () => {
    // Android renders a page-level `new Notification()` without the worker's icon handling and
    // deep link, so the worker has to own local alerts too.
    const browser = installBrowser({ permission: 'granted', standalone: true })
    setNotifyPref(true)
    notifyHere('New message', 'secret text', 'ma-mail', true)
    await vi.waitFor(() => expect(browser.showNotification).toHaveBeenCalledTimes(1))
    const [title, opts] = browser.showNotification.mock.calls[0] as [string, NotificationOptions]
    expect(title).toBe('New message')
    expect(opts.body).toBe('secret text')
    expect(opts.icon).toBe('/notification-192x192.png')
  })
})
