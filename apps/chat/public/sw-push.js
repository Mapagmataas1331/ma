/*
 * Push worker for chat.ma.cyou, imported by the Workbox service worker (sw.js).
 *
 * Lives in public/ and is shipped verbatim, so it is plain ES2017 — no build step, no imports.
 *
 * Two jobs:
 *   1. Show a notification for every push the server sends. Apple revokes a subscription whose
 *      push events end without a visible notification, so we always show exactly one.
 *   2. Survive a push token rotation. Safari retires the endpoint behind a subscription and hands
 *      us a `pushsubscriptionchange` event instead. Without handling it the server keeps pushing
 *      to a dead endpoint and the app never wakes again.
 */

const PREFS_CACHE = 'ma-prefs'
const VAPID_KEY_URL = '/push-vapid-key'
const API_ORIGIN_URL = '/push-api-origin'

self.addEventListener('message', (event) => {
  if (!event.data || typeof event.data !== 'object') return
  if (event.data.type === 'notify-pref') {
    event.waitUntil(
      caches.open('ma-prefs').then((cache) => {
        const body = JSON.stringify({
          hideSender: !!event.data.hideSender,
          hideBody: !!event.data.hideBody,
        })
        return cache.put('/notify-pref', new Response(body))
      }),
    )
    return
  }
  // The page hands over the VAPID key and the API origin so this worker can rebuild a
  // subscription after a rotation without waking the page.
  if (event.data.type === 'push-config') {
    event.waitUntil(
      caches.open(PREFS_CACHE).then(async (cache) => {
        if (typeof event.data.key === 'string') {
          await cache.put(VAPID_KEY_URL, new Response(event.data.key))
        }
        if (typeof event.data.apiOrigin === 'string') {
          await cache.put(API_ORIGIN_URL, new Response(event.data.apiOrigin))
        }
      }),
    )
  }
})

async function readConfig() {
  const cache = await caches.open(PREFS_CACHE)
  const keyRes = await cache.match(VAPID_KEY_URL)
  const originRes = await cache.match(API_ORIGIN_URL)
  return {
    key: keyRes ? await keyRes.text() : '',
    apiOrigin: originRes ? await originRes.text() : '',
  }
}

function urlBase64ToUint8Array(value) {
  const padding = '='.repeat((4 - (value.length % 4)) % 4)
  const raw = atob((value + padding).replace(/-/g, '+').replace(/_/g, '/'))
  const out = new Uint8Array(raw.length)
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i)
  return out
}

function subscriptionPayload(sub) {
  const json = sub.toJSON()
  if (!json.endpoint || !json.keys || !json.keys.p256dh || !json.keys.auth) return null
  return { endpoint: json.endpoint, p256dh: json.keys.p256dh, auth: json.keys.auth }
}

/**
 * Tell the API about a new endpoint. The session cookie is SameSite=Strict on api.ma.cyou, and
 * chat.ma.cyou -> api.ma.cyou is same-site, so the cookie rides along and the worker can
 * re-register without the page being open.
 */
async function registerWithApi(apiOrigin, payload) {
  if (!apiOrigin) return false
  try {
    const res = await fetch(apiOrigin + '/v1/push/subscriptions', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'ma' },
      body: JSON.stringify(payload),
    })
    return res.ok
  } catch {
    return false
  }
}

async function notifyClients(message) {
  const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
  for (const client of windows) {
    try {
      client.postMessage(message)
    } catch {
      /* window went away */
    }
  }
}

self.addEventListener('push', (event) => {
  const ru = (self.navigator.language || '').toLowerCase().startsWith('ru')
  let count = 1
  try {
    const data = event.data ? event.data.json() : {}
    if (typeof data.n === 'number') count = data.n
  } catch {
    count = 1
  }
  // iOS shows "title / from App / body". Put everything in the title; leave body empty.
  // Apple revokes the subscription if a push completes without showNotification — always show one.
  const title = count > 1 ? (ru ? `Новые сообщения (${count})` : `New messages (${count})`) : ru ? 'Новое сообщение' : 'New message'
  event.waitUntil(
    self.registration.showNotification(title, {
      body: '',
      tag: 'ma-mail',
      renotify: true,
      // Android draws the status-bar icon from the alpha channel only, so this copy is a white
      // silhouette on a transparent field. The launcher PNGs have an opaque background and would
      // show up as a solid block.
      icon: '/notification-192x192.png',
      badge: '/notification-192x192.png',
      data: { url: '/' },
    }),
  )
})

/**
 * Safari rotated the push token behind this subscription. Build a new one and hand it to the API
 * so pushes keep reaching this device, then tell any open page so it can refresh its own view.
 */
self.addEventListener('pushsubscriptionchange', (event) => {
  event.waitUntil(
    (async () => {
      const { key, apiOrigin } = await readConfig()
      if (!key) return
      let sub = null
      try {
        sub = await self.registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(key),
        })
      } catch {
        return
      }
      const payload = subscriptionPayload(sub)
      if (!payload) return
      await registerWithApi(apiOrigin, payload)
      await notifyClients({ type: 'push-subscription-changed', subscription: payload })
    })(),
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const target = (event.notification.data && event.notification.data.url) || '/'
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windows) => {
      for (const client of windows) {
        if ('focus' in client) {
          client.focus()
          if ('navigate' in client && typeof client.navigate === 'function') {
            try {
              return client.navigate(target)
            } catch {
              /* open below */
            }
          }
          return undefined
        }
      }
      if (clients.openWindow) return clients.openWindow(target)
      return undefined
    }),
  )
})
