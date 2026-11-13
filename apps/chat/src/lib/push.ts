import { api, apiOrigin } from '@ma/api-client'

/**
 * Web Push plumbing for the chat app.
 *
 * iOS is the hard case: Safari only exposes `Notification`/`PushManager` inside a web app the
 * user added to the Home Screen, and only grants the permission prompt from a real tap. So every
 * entry point here has to answer one question precisely — *why* notifications are not working —
 * instead of a bare yes/no that the UI cannot explain.
 */

export function urlBase64ToUint8Array(value: string) {
  const padding = '='.repeat((4 - (value.length % 4)) % 4)
  const raw = atob((value + padding).replace(/-/g, '+').replace(/_/g, '/'))
  const out = new Uint8Array(raw.length)
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i)
  return out
}

const NOTIFY_KEY = 'ma.chat.notify'
const VAPID_KEY = 'ma.chat.vapid'
/**
 * Notification artwork. Android draws the status-bar icon from the alpha channel only and tints
 * it, so this copy is a white silhouette on a transparent field — the launcher PNGs have an
 * opaque background and would show up as a solid block.
 */
const NOTIFICATION_ICON = '/notification-192x192.png'

/** Why notifications are not arriving. `ok` means everything is wired up. */
export type PushReason = 'unsupported' | 'not-installed' | 'denied' | 'no-vapid' | 'no-worker' | 'subscribe-failed' | 'not-signed-in' | 'server-error'

export type PushResult = { ok: true } | { ok: false; reason: PushReason }

/** What the settings row shows under the Notifications switch. */
export type PushState = {
  /** The platform exposes Notification + PushManager at all. */
  supported: boolean
  /** Running as an installed web app (the only mode iOS allows push in). */
  installed: boolean
  /** The browser's own permission answer, or 'unsupported'. */
  permission: NotificationPermission | 'unsupported'
  /** A push subscription exists in this browser profile. */
  subscribed: boolean
  /** The server holds the endpoint, so a closed app can be woken. */
  registered: boolean
  /** Last failure, kept so the UI can explain a broken switch. */
  reason: PushReason | null
}

export function isIOSHomeScreenLike() {
  if (typeof navigator === 'undefined') return false
  const ua = navigator.userAgent || ''
  if (/iPad|iPhone|iPod/.test(ua)) return true
  // iPadOS desktop UA
  return navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1
}

/** True when the page runs as an installed web app (Home Screen icon on iOS, installed PWA elsewhere). */
export function isInstalledApp() {
  if (typeof window === 'undefined') return false
  const standalone =
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: fullscreen)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  return standalone
}

/**
 * iOS refuses push outside an installed web app, and every other platform is happier when the
 * permission prompt is tied to a tap. `request` asks for permission; without it we only re-register
 * an existing subscription, so background refreshes never trigger the one-shot iOS prompt.
 */
function platformGate(request: boolean): PushReason | null {
  if (typeof window === 'undefined' || !('Notification' in window) || !('serviceWorker' in navigator) || !('PushManager' in window)) {
    return 'unsupported'
  }
  if (isIOSHomeScreenLike() && !isInstalledApp()) return 'not-installed'
  if (request) {
    if (Notification.permission === 'denied') return 'denied'
  } else if (Notification.permission !== 'granted') {
    return 'denied'
  }
  return null
}

/**
 * The user's own switch. Mirrors the browser permission instead of trusting localStorage alone:
 * iOS lets the user revoke permission in Settings, and a stale local flag would keep the app
 * pretending notifications are on.
 */
export function notifyPrefOn() {
  if (typeof localStorage === 'undefined') return false
  const stored = localStorage.getItem(NOTIFY_KEY)
  if (stored === '0') return false
  if (typeof Notification !== 'undefined' && Notification.permission === 'denied') return false
  if (stored === '1') return true
  return typeof Notification !== 'undefined' && Notification.permission === 'granted'
}

export function setNotifyPref(on: boolean) {
  localStorage.setItem(NOTIFY_KEY, on ? '1' : '0')
}

/** The VAPID public key, cached so a re-subscribe after a token rotation needs no round trip. */
function cachedVapidKey() {
  try {
    return localStorage.getItem(VAPID_KEY) || ''
  } catch {
    return ''
  }
}

function cacheVapidKey(key: string) {
  try {
    localStorage.setItem(VAPID_KEY, key)
  } catch {
    /* storage disabled */
  }
}

/** Tell the service worker which VAPID key and API to use after a token rotation. */
async function tellWorkerPushConfig(reg: ServiceWorkerRegistration, key: string) {
  const worker = reg.active || reg.waiting || reg.installing
  worker?.postMessage({ type: 'push-config', key, apiOrigin: apiOrigin() })
}

type SubscriptionPayload = { endpoint: string; p256dh: string; auth: string }

type RegisterOutcome = { ok: true } | { ok: false; reason: PushReason; resubscribe: boolean }

/** Hand the endpoint to the API so a closed app can be woken by a server push. */
async function registerSubscription(payload: SubscriptionPayload): Promise<RegisterOutcome> {
  try {
    await api('/v1/push/subscriptions', {
      method: 'POST',
      body: JSON.stringify({
        endpoint: payload.endpoint,
        p256dh: payload.p256dh,
        auth: payload.auth,
      }),
    })
    return { ok: true }
  } catch (err) {
    const status = (err as { status?: number }).status
    // 410: the push service retired this endpoint. 409: it already belongs to another account —
    // one browser holds one subscription, so this client needs a new one either way.
    if (status === 410 || status === 409) return { ok: false, reason: 'subscribe-failed', resubscribe: true }
    if (status === 401 || status === 403) return { ok: false, reason: 'not-signed-in', resubscribe: false }
    return { ok: false, reason: 'server-error', resubscribe: false }
  }
}

function toPayload(sub: PushSubscription): SubscriptionPayload | null {
  const json = sub.toJSON()
  if (!json.endpoint || !json.keys?.p256dh || !json.keys?.auth) return null
  return { endpoint: json.endpoint, p256dh: json.keys.p256dh, auth: json.keys.auth }
}

/**
 * `navigator.serviceWorker.ready` never settles when no worker ever registers — in a non-secure
 * context or when registration failed. Cap the wait so the switch always answers.
 */
async function readyRegistration(timeoutMs = 15000): Promise<ServiceWorkerRegistration | null> {
  if (!('serviceWorker' in navigator)) return null
  const expiry = new Promise<null>((resolve) => setTimeout(() => resolve(null), timeoutMs))
  try {
    return await Promise.race([navigator.serviceWorker.ready, expiry])
  } catch {
    return null
  }
}

/** Wait for the service worker to take control of this page. iOS refuses to subscribe without it. */
async function waitForController(reg: ServiceWorkerRegistration, timeoutMs = 10000): Promise<boolean> {
  if (navigator.serviceWorker.controller) return true
  // A fresh install only activates after the worker finishes installing; ask for it explicitly.
  await reg.update().catch(() => undefined)
  const deadline = Date.now() + timeoutMs
  while (!navigator.serviceWorker.controller && Date.now() < deadline) {
    await new Promise<void>((resolve) => setTimeout(resolve, 250))
  }
  return !!navigator.serviceWorker.controller
}

/**
 * Turn on notifications.
 *
 * `request` is true only when the user just tapped the switch — iOS shows its one-shot permission
 * prompt for that call and ignores it from anywhere else. Automatic refreshes call with
 * `request: false`, which only re-registers an existing subscription and never prompts.
 */
export async function enablePush(opts: { request?: boolean } = {}): Promise<PushResult> {
  const request = opts.request ?? true
  const gate = platformGate(request)
  if (gate) return { ok: false, reason: gate }

  // Ask before any await so iOS still sees the call inside the user's tap.
  if (request && Notification.permission === 'default') {
    let permission: NotificationPermission
    try {
      permission = await Notification.requestPermission()
    } catch {
      return { ok: false, reason: 'denied' }
    }
    if (permission !== 'granted') return { ok: false, reason: 'denied' }
  }

  let key = cachedVapidKey()
  if (!key) {
    const { public_key } = await api<{ public_key: string }>('/v1/push/vapid-public-key').catch(() => ({ public_key: '' }))
    key = public_key || ''
    if (!key) {
      // Without VAPID the server cannot address this browser, so background push can never work.
      // Say so instead of flipping the switch on and pretending.
      return { ok: false, reason: 'no-vapid' }
    }
    cacheVapidKey(key)
  }

  const reg = await readyRegistration()
  if (!reg) return { ok: false, reason: 'no-worker' }
  // Hand the worker its key up front: it needs it to rebuild a subscription after a token rotation.
  await tellWorkerPushConfig(reg, key).catch(() => undefined)
  if (!(await waitForController(reg))) return { ok: false, reason: 'no-worker' }

  let sub: PushSubscription | null = null
  try {
    const existing = await reg.pushManager.getSubscription()
    if (existing) {
      const json = existing.toJSON()
      // An endpoint the server already rejected (410) must not be reused; make a fresh one.
      if (json.endpoint && json.keys?.p256dh && json.keys?.auth) {
        sub = existing
      } else {
        await existing.unsubscribe().catch(() => undefined)
      }
    }
    if (!sub) {
      sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(key),
      })
    }
  } catch {
    return { ok: false, reason: 'subscribe-failed' }
  }

  let payload = toPayload(sub)
  if (!payload) return { ok: false, reason: 'subscribe-failed' }

  let outcome = await registerSubscription(payload)
  if (!outcome.ok && outcome.resubscribe) {
    // The endpoint we hold is retired or belongs to another account. Throw it away and build a
    // new subscription, which the browser hands out with a fresh endpoint.
    try {
      await sub.unsubscribe()
      sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(key),
      })
    } catch {
      return { ok: false, reason: 'subscribe-failed' }
    }
    payload = toPayload(sub)
    if (!payload) return { ok: false, reason: 'subscribe-failed' }
    outcome = await registerSubscription(payload)
  }
  if (!outcome.ok) return { ok: false, reason: outcome.reason }

  setNotifyPref(true)
  return { ok: true }
}

/**
 * Re-register an endpoint the service worker swapped after a push token rotation. Without this the
 * server keeps an endpoint Apple has retired and every push fails until the app is reopened.
 */
export async function reRegisterSubscription(payload: unknown): Promise<boolean> {
  const data = payload as Partial<SubscriptionPayload> | null
  if (!data || !data.endpoint || !data.p256dh || !data.auth) return false
  const outcome = await registerSubscription({
    endpoint: data.endpoint,
    p256dh: data.p256dh,
    auth: data.auth,
  })
  return outcome.ok
}

/** Read the current state for the settings hint. Never prompts, never subscribes. */
export async function readPushState(): Promise<PushState> {
  const supported = typeof window !== 'undefined' && 'Notification' in window && 'serviceWorker' in navigator && 'PushManager' in window
  const permission = supported ? Notification.permission : 'unsupported'
  const state: PushState = {
    supported,
    installed: isInstalledApp(),
    permission,
    subscribed: false,
    registered: false,
    reason: null,
  }
  if (!supported) {
    state.reason = 'unsupported'
    return state
  }
  if (isIOSHomeScreenLike() && !state.installed) {
    state.reason = 'not-installed'
    return state
  }
  if (permission === 'denied') {
    state.reason = 'denied'
    return state
  }
  const reg = await readyRegistration()
  if (!reg) {
    state.reason = 'no-worker'
    return state
  }
  try {
    const sub = await reg.pushManager.getSubscription()
    state.subscribed = !!sub
    if (sub) {
      const json = sub.toJSON()
      state.registered = !!(json.endpoint && json.keys?.p256dh && json.keys?.auth)
    }
  } catch {
    /* service worker not ready yet */
  }
  return state
}

export function notifyHere(title: string, body: string, tag: string, force = false) {
  if (!notifyPrefOn()) return
  if (!('Notification' in window) || Notification.permission !== 'granted') return
  if (!force && !document.hidden && document.hasFocus()) return
  const ios = isIOSHomeScreenLike()
  // Prefer a single title line. iOS always inserts "from {app}" under the title; an empty body
  // avoids the "name / from Chat / message" sandwich.
  const shownTitle = title || body || 'Chat'
  const shownBody = ios || !body || body === title ? '' : body
  const opts: NotificationOptions = {
    body: shownBody,
    tag,
    icon: NOTIFICATION_ICON,
    badge: NOTIFICATION_ICON,
  }
  // Always go through the service worker. It owns the click handling, and Android renders the
  // notification from the worker registration — a page-level `new Notification()` there loses
  // the worker's icon handling and the deep link back into the app.
  if ('serviceWorker' in navigator) {
    void navigator.serviceWorker.ready
      .then((reg) => reg.showNotification(shownTitle, opts))
      .catch(() => {
        try {
          new Notification(shownTitle, opts)
        } catch {
          /* no way to show it */
        }
      })
    return
  }
  try {
    new Notification(shownTitle, opts)
  } catch {
    /* no service worker and the page-level notification failed: nothing else to try */
  }
}

/** Unread count on the home-screen / taskbar icon when the Badging API exists. */
export function setAppBadge(count: number) {
  const nav =
    typeof navigator !== 'undefined'
      ? (navigator as Navigator & {
          setAppBadge?: (n?: number) => Promise<void>
          clearAppBadge?: () => Promise<void>
        })
      : null
  if (!nav?.setAppBadge) return
  if (count > 0) void nav.setAppBadge(count).catch(() => undefined)
  else void nav.clearAppBadge?.().catch(() => undefined)
}
