import type { CvContent, CvEntry, CvField, CvPersonal, CvSection, CvSectionKind } from './api/types'
import type { IconName } from './components/Icon'

// What the parts of a CV are called, and small changes to its content. The profile, the editor and the printed page share these.

type EntryText = Exclude<keyof CvEntry, 'id' | 'isIncluded'>

export interface EntryField {
  name: EntryText
  label: string
  maxLength: number
  required?: boolean
  /** Uses the whole width and has several lines. */
  long?: boolean
  placeholder?: string
}

export interface Part {
  kind: CvSectionKind
  title: string
  /** One of them, in the title of a dialog. */
  one: string
  /** Counted on the phone: "2 jobs". */
  unit: string
  icon: IconName
  fields: EntryField[]
}

const from: EntryField = { name: 'from', label: 'From', maxLength: 30, placeholder: 'Jan 2025' }
const to: EntryField = { name: 'to', label: 'To', maxLength: 30, placeholder: 'Dec 2026' }

/** The parts with entries. The summary is one of the personal details. */
export const PARTS: Part[] = [
  {
    kind: 'Experience', title: 'Work experience', one: 'work experience', unit: 'job', icon: 'case',
    fields: [
      { name: 'title', label: 'Job title', maxLength: 150, required: true },
      { name: 'subtitle', label: 'Company', maxLength: 200 },
      { name: 'place', label: 'City', maxLength: 100 },
      { name: 'jobType', label: 'Job type', maxLength: 40, placeholder: 'Full-time' },
      from, to,
      { name: 'text', label: 'What you did', maxLength: 2000, long: true },
    ],
  },
  {
    kind: 'Education', title: 'Education', one: 'education', unit: 'degree', icon: 'cap',
    fields: [
      { name: 'title', label: 'Degree or exam', maxLength: 150, required: true },
      { name: 'subtitle', label: 'School or university', maxLength: 200 },
      { name: 'place', label: 'Result', maxLength: 100, placeholder: 'CGPA 3.60 of 4' },
      from, to,
      { name: 'text', label: 'Details', maxLength: 2000, long: true },
    ],
  },
  {
    kind: 'Skills', title: 'Skills', one: 'group of skills', unit: 'group', icon: 'star',
    fields: [
      { name: 'title', label: 'Name of the group', maxLength: 150, required: true, placeholder: 'Languages and tools' },
      { name: 'text', label: 'Skills, with commas between them', maxLength: 2000, long: true, placeholder: 'C#, SQL Server, React' },
    ],
  },
  {
    kind: 'Projects', title: 'Projects', one: 'project', unit: 'project', icon: 'grid',
    fields: [
      { name: 'title', label: 'Name', maxLength: 150, required: true },
      { name: 'subtitle', label: 'Made with', maxLength: 200, placeholder: 'C#, React' },
      { name: 'url', label: 'Web address', maxLength: 300, placeholder: 'https://' },
      from, to,
      { name: 'text', label: 'What it does', maxLength: 2000, long: true },
    ],
  },
  {
    kind: 'Certifications', title: 'Certifications', one: 'certificate', unit: 'certificate', icon: 'done',
    fields: [
      { name: 'title', label: 'Name', maxLength: 150, required: true },
      { name: 'subtitle', label: 'Given by', maxLength: 200 },
      { name: 'from', label: 'Date', maxLength: 30, placeholder: 'Mar 2025' },
      { name: 'url', label: 'Web address', maxLength: 300, placeholder: 'https://' },
    ],
  },
  {
    kind: 'References', title: 'References', one: 'reference', unit: 'person', icon: 'people',
    fields: [
      { name: 'title', label: 'Name', maxLength: 150, required: true },
      { name: 'subtitle', label: 'Role and company', maxLength: 200 },
      { name: 'email', label: 'Email', maxLength: 256 },
      { name: 'phone', label: 'Phone', maxLength: 40 },
      { name: 'text', label: 'How you know each other', maxLength: 2000, long: true },
    ],
  },
]

export const partOf = (kind: CvSectionKind) => PARTS.find((p) => p.kind === kind)
export const titleOf = (kind: CvSectionKind) => partOf(kind)?.title ?? 'Summary'

export interface PersonalField {
  name: keyof CvPersonal
  /** The switch that shows it on a CV. */
  field?: CvField
  label: string
  maxLength: number
  long?: boolean
  placeholder?: string
}

export const CONTACT_FIELDS: PersonalField[] = [
  { name: 'fullName', label: 'Full name', maxLength: 100 },
  { name: 'title', label: 'Professional title', maxLength: 150 },
  { name: 'email', field: 'Email', label: 'Email', maxLength: 256 },
  { name: 'phone', field: 'Phone', label: 'Phone', maxLength: 40 },
  { name: 'city', field: 'City', label: 'City', maxLength: 150 },
  { name: 'links', field: 'Links', label: 'LinkedIn, GitHub or website', maxLength: 600, long: true, placeholder: 'One per line' },
  { name: 'summary', label: 'Short summary', maxLength: 2000, long: true },
]

export const OPTIONAL_FIELDS: PersonalField[] = [
  { name: 'homeAddress', field: 'HomeAddress', label: 'Full home address', maxLength: 300 },
  { name: 'fathersName', field: 'FathersName', label: "Father's name", maxLength: 150 },
  { name: 'mothersName', field: 'MothersName', label: "Mother's name", maxLength: 150 },
  { name: 'parentPhone', field: 'ParentPhone', label: 'Parent or guardian phone', maxLength: 40 },
  { name: 'dateOfBirth', field: 'DateOfBirth', label: 'Date of birth', maxLength: 40 },
  { name: 'gender', field: 'Gender', label: 'Gender', maxLength: 40 },
  { name: 'maritalStatus', field: 'MaritalStatus', label: 'Marital status', maxLength: 40 },
  { name: 'nationality', field: 'Nationality', label: 'Nationality', maxLength: 60 },
  { name: 'otherDetails', field: 'OtherDetails', label: 'Other details', maxLength: 600, long: true, placeholder: 'One per line, such as Blood group: B+' },
]

export const emptyEntry = (): CvEntry => ({
  id: crypto.randomUUID(), isIncluded: true,
  title: null, subtitle: null, place: null, jobType: null, from: null, to: null, url: null, email: null, phone: null, text: null,
})

export const sectionOf = (content: CvContent, kind: CvSectionKind): CvSection =>
  content.sections.find((s) => s.kind === kind) ?? { kind, isIncluded: true, entries: [] }

/** The content with one part changed. */
export const withSection = (content: CvContent, kind: CvSectionKind, change: Partial<CvSection>): CvContent => ({
  ...content,
  sections: content.sections.map((s) => (s.kind === kind ? { ...s, ...change } : s)),
})

/** Replaces the entry with the same id. A new one goes first, because the newest is on top. */
export const putEntry = (entries: CvEntry[], entry: CvEntry) =>
  entries.some((e) => e.id === entry.id) ? entries.map((e) => (e.id === entry.id ? entry : e)) : [entry, ...entries]

/** The list with one item moved one place up (-1) or down (1). */
export function moved<T>(list: readonly T[], index: number, step: -1 | 1): T[] {
  const result = [...list]
  if (index + step < 0 || index + step >= list.length) return result
  ;[result[index], result[index + step]] = [result[index + step], result[index]]
  return result
}

export const linesOf = (text: string | null) => (text ?? '').split('\n').map((line) => line.trim()).filter(Boolean)

export const skillsOf = (text: string | null) => (text ?? '').split(/[,\n]/).map((skill) => skill.trim()).filter(Boolean)

/** "Jan 2025 to now" */
export const periodOf = ({ from: start, to: end }: Pick<CvEntry, 'from' | 'to'>) => [start, end].filter(Boolean).join(' to ')

/** "Example Soft, Dhaka, Full-time" */
export const lineOf = (entry: CvEntry) => [entry.subtitle, entry.place, entry.jobType].filter(Boolean).join(', ')

/** A web address that is safe to use as a link, or null. "github.com/me" works, "javascript:" never does. */
export function safeUrl(text: string): string | null {
  const address = /^[a-z][a-z\d+.-]*:/i.test(text) && !/^[^/]+\.[^/]+:\d/.test(text) ? text : `https://${text}`
  try {
    const url = new URL(address)
    return (url.protocol === 'https:' || url.protocol === 'http:') && url.hostname.includes('.') ? url.href : null
  } catch {
    return null
  }
}

/** Entries of the profile that this CV does not have. */
export const missingFrom = (cv: CvContent, profile: CvContent) =>
  PARTS.flatMap(({ kind }) => {
    const has = new Set(sectionOf(cv, kind).entries.map((e) => e.id))
    return sectionOf(profile, kind).entries.filter((e) => !has.has(e.id)).map((entry) => ({ kind, entry }))
  })

/** "212 KB" */
export const formatSize = (bytes: number) => (bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`)

const MAX_FILE_BYTES = 5 * 1024 * 1024

/** Why a file cannot be a CV, or null. The server checks the content again. */
export function fileProblem(file: { name: string; size: number }) {
  if (!/\.(pdf|docx)$/i.test(file.name)) return 'Choose a PDF or a Word (.docx) file.'
  return file.size > MAX_FILE_BYTES ? 'The file can be 5 MB at most.' : null
}
