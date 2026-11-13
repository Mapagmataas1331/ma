import { create } from 'zustand'

type Session = {
  user: { id: string; username: string; display_name: string } | null
  deviceId: string | null
  trust: string | null
  setSession: (user: Session['user'], deviceId: string | null, trust: string | null) => void
  clear: () => void
}

export const useSession = create<Session>((set) => ({
  user: null,
  deviceId: null,
  trust: null,
  setSession: (user, deviceId, trust) => set({ user, deviceId, trust }),
  clear: () => set({ user: null, deviceId: null, trust: null }),
}))

/*
 * Unused — nothing imports these. They were an earlier way to cache the device public keys, under
 * one key ("ma.device.pks") in localStorage. The live path is device.ts, which stores the same
 * keys per account ("ma.chat.<user-id>.device.pks") in sessionStorage and drops them on sign-out.
 * Before deleting: check no older deployed build still writes "ma.device.pks", and that nothing
 * needs the keys to outlive the tab.
 */
// const DEVICE_KEY = 'ma.device.pks'
//
// export function loadDevicePublicKeys(): { ed25519: string; x25519: string } | null {
//   const raw = localStorage.getItem(DEVICE_KEY)
//   if (!raw) return null
//   try {
//     return JSON.parse(raw) as { ed25519: string; x25519: string }
//   } catch {
//     localStorage.removeItem(DEVICE_KEY)
//     return null
//   }
// }
//
// export function saveDevicePublicKeys(keys: { ed25519: string; x25519: string }) {
//   localStorage.setItem(DEVICE_KEY, JSON.stringify(keys))
// }
