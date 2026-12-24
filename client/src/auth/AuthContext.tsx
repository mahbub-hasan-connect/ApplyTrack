import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { setSessionExpiredHandler } from '../api/client'
import { authApi } from '../api/endpoints'
import type { UserAccount } from '../api/types'
import { clearAllDrafts } from '../drafts'
import { session, type Session } from './session'

// App-wide state: who is signed in.

interface AuthState {
  user: UserAccount | null
  /** Address of the profile photo in the memory of this browser tab, or null. */
  photoUrl: string | null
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
  const [photoUrl, setPhotoUrl] = useState<string | null>(null)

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

  // The name or photo may have changed on another device.
  const userId = user?.id
  useEffect(() => {
    if (!userId) return
    let current = true
    authApi.me().then(
      (account) => current && updateUser(account),
      () => {},
    )
    return () => {
      current = false
    }
  }, [userId, updateUser])

  // The photo is private, so it is fetched with the token instead of a plain address.
  const photoId = user?.photoId
  useEffect(() => {
    if (!userId || !photoId) return
    let url: string | null = null
    let current = true
    authApi.photo().then(
      (photo) => {
        if (!current) return
        url = URL.createObjectURL(photo)
        setPhotoUrl(url)
      },
      () => {},
    )
    return () => {
      current = false
      setPhotoUrl(null)
      if (url) URL.revokeObjectURL(url)
    }
  }, [userId, photoId])

  const value = useMemo(() => ({ user, photoUrl, expired, signIn, signOut, updateUser }), [user, photoUrl, expired, signIn, signOut, updateUser])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>.')
  return context
}
