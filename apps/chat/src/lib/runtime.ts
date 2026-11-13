import { closeAccount } from './db'
import { clearDeviceSecrets } from './device'
import { useSession } from './session'
import { transport } from './transport'
import { lockVault } from './vault'

/*
 * Unused — nothing imports these, so the object-URL set below is never filled and
 * resetChatRuntime never revokes anything. The live path revokes a single URL where a file is
 * removed (app.tsx). Kept rather than deleted because "clear all local data" promises to release
 * every blob the account held, and tracking them centrally is the natural fix.
 * Before deleting: confirm the per-file revoke covers every createObjectURL call site
 * (app.tsx has five) and that a locked account cannot keep a blob alive.
 */
// const urls = new Set<string>()
// let abort: AbortController | null = null
//
// export function trackObjectUrl(url: string) {
//   urls.add(url)
//   return url
// }
//
// export function runtimeSignal() {
//   abort?.abort()
//   abort = new AbortController()
//   return abort.signal
// }

export function resetChatRuntime() {
  lockVault()
  transport.disconnect()
  clearDeviceSecrets()
  // abort?.abort()
  // abort = null
  // for (const url of urls) URL.revokeObjectURL(url)
  // urls.clear()
  for (const key of Object.keys(sessionStorage)) {
    if (key.startsWith('ma.chat.') && key.endsWith('.device.pks')) sessionStorage.removeItem(key)
  }
  useSession.getState().clear()
  void closeAccount()
}
