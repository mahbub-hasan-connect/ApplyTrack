// Unsaved application forms, kept on this device so a closed tab loses nothing.

/** The form as text fields, the way the user typed it. */
export type FormValues = Record<string, string>

interface Draft {
  values: FormValues
  /** For an edit: which version of the application the draft was started from. */
  updatedAtUtc?: string
}

const prefix = (userId: string) => `applytrack.draft.${userId}.`

/** The storage key of a draft: one for "add" and one per edited application. */
export const draftKey = (userId: string, applicationId?: string) => prefix(userId) + (applicationId ?? 'new')

export function readDraft(key: string): Draft | null {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null') as Draft | null
  } catch {
    return null
  }
}

export const saveDraft = (key: string, draft: Draft) => localStorage.setItem(key, JSON.stringify(draft))
export const clearDraft = (key: string) => localStorage.removeItem(key)

/** Signing out removes everything the user typed on this device. */
export function clearAllDrafts(userId: string) {
  for (const key of Object.keys(localStorage)) {
    if (key.startsWith(prefix(userId))) localStorage.removeItem(key)
  }
}
