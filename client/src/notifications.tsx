import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import { notificationsApi } from './api/endpoints'
import type { Notification } from './api/types'

// App-wide state: the notifications, because the menu shows how many are new.

interface NotificationsState {
  /** Null while they are loaded for the first time. */
  items: Notification[] | null
  error: string | null
  unread: number
  reload: () => Promise<void>
  markRead: (keys: string[]) => Promise<void>
}

const nothing: NotificationsState = { items: null, error: null, unread: 0, reload: async () => {}, markRead: async () => {} }

/** Outside the provider, as on the public home page, there are no notifications. */
const NotificationsContext = createContext<NotificationsState>(nothing)

export const useNotifications = () => useContext(NotificationsContext)

const EVERY_MINUTE = 60_000

export function NotificationsProvider({ children }: { children: ReactNode }) {
  const { pathname } = useLocation()
  const [items, setItems] = useState<Notification[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  const reload = useCallback(async () => {
    try {
      setItems(await notificationsApi.list())
      setError(null)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong.')
    }
  }, [])

  const markRead = useCallback(
    async (keys: string[]) => {
      setItems((current) => current?.map((n) => (keys.includes(n.key) ? { ...n, isRead: true } : n)) ?? null)
      try {
        await notificationsApi.markRead(keys)
      } finally {
        await reload()
      }
    },
    [reload],
  )

  // A new page often follows a change, and a reminder can become due while a page stays open.
  useEffect(() => {
    void reload()
    const timer = setInterval(() => document.visibilityState === 'visible' && void reload(), EVERY_MINUTE)
    return () => clearInterval(timer)
  }, [reload, pathname])

  const value = useMemo(() => ({ items, error, unread: items?.filter((n) => !n.isRead).length ?? 0, reload, markRead }), [items, error, reload, markRead])
  return <NotificationsContext.Provider value={value}>{children}</NotificationsContext.Provider>
}
