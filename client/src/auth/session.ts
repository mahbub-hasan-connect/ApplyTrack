import type { AuthResponse } from '../api/types'

// The signed-in person and their token, kept on this device.

const KEY = 'applytrack.session'

export type Session = Pick<AuthResponse, 'token' | 'user'>

export const session = {
  get(): Session | null {
    try {
      return JSON.parse(localStorage.getItem(KEY) ?? 'null') as Session | null
    } catch {
      return null
    }
  },
  set: (value: Session) => localStorage.setItem(KEY, JSON.stringify(value)),
  clear: () => localStorage.removeItem(KEY),
}
