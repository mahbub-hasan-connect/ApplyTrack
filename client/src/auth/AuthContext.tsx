import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { setSessionExpiredHandler } from '../api/client'
import type { UserAccount } from '../api/types'
import { clearAllDrafts } from '../drafts'
import { session, type Session } from './session'

// App-wide state: who is signed in.

interface AuthState {
  user: UserAccount | null
  /** True when the last session ended because the token stopped working, not by signing out. */
  expired: boolean
  signIn: (value: Session) => void
  signOut: () => void
  updateUser: (user: UserAccount) => void
}

const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState(() => session.get()?.user ?? null)
  const [expired, setExpired] = useState(false)

  const signIn = useCallback((value: Session) => {
    session.set(value)
    setExpired(false)
    setUser(value.user)
  }, [])

  const signOut = useCallback(() => {
    const current = session.get()
    if (current) clearAllDrafts(current.user.id)
    session.clear()
    setExpired(false)
    setUser(null)
  }, [])

  const updateUser = useCallback((value: UserAccount) => {
    const current = session.get()
    if (current) session.set({ ...current, user: value })
    setUser(value)
  }, [])

  useEffect(() => {
    setSessionExpiredHandler(() => {
      session.clear()
      setExpired(true)
      setUser(null)
    })
  }, [])

  const value = useMemo(() => ({ user, expired, signIn, signOut, updateUser }), [user, expired, signIn, signOut, updateUser])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>.')
  return context
}
