import { useEffect, useState } from 'react'
import { useAuth } from './auth/AuthContext'
import { clearDraft, draftKey, readDraft, saveDraft } from './drafts'

/** Something the user edits and saves with a button. Until then it is kept on this device, like a half-filled form. */
export function useDraft<T>(id: string, saved: T, updatedAtUtc?: string) {
  const { user } = useAuth()
  const key = draftKey(user!.id, id)
  const [draft, setDraft] = useState<{ value: T; updatedAtUtc?: string } | null>(() => {
    const stored = readDraft(key)
    return stored && { value: JSON.parse(stored.values.json) as T, updatedAtUtc: stored.updatedAtUtc }
  })

  useEffect(() => {
    if (!draft) return
    const timer = setTimeout(() => saveDraft(key, { values: { json: JSON.stringify(draft.value) }, updatedAtUtc: draft.updatedAtUtc }), 500)
    return () => clearTimeout(timer)
  }, [key, draft])

  return {
    value: draft ? draft.value : saved,
    isChanged: draft !== null,
    /** Which saved version the draft was started from. */
    startedFrom: draft ? draft.updatedAtUtc : updatedAtUtc,
    change: (value: T) => setDraft((current) => ({ value, updatedAtUtc: current ? current.updatedAtUtc : updatedAtUtc })),
    clear: () => {
      clearDraft(key)
      setDraft(null)
    },
  }
}
