import { today } from '../format'
import { api, download, send } from './client'
import type {
  Application,
  ApplicationFields,
  ApplicationList,
  AuthResponse,
  BoardColumn,
  CalendarEntry,
  ChangeStatus,
  CreateApplication,
  CvContent,
  CvDocument,
  CvProfile,
  CvVersion,
  Dashboard,
  FollowUp,
  Insights,
  Interview,
  InterviewFields,
  InterviewStatus,
  Notification,
  Offer,
  OfferAnswer,
  OfferFields,
  ReminderSettings,
  StarStory,
  StarStoryFields,
  UserAccount,
} from './types'

// One function per API endpoint, so pages never build addresses themselves.

const post = <T>(path: string, body?: unknown) => api<T>(path, { method: 'POST', body })
const put = <T>(path: string, body?: unknown) => api<T>(path, { method: 'PUT', body })
const remove = <T = void>(path: string) => api<T>(path, { method: 'DELETE' })

export const authApi = {
  signUp: (fullName: string, email: string, password: string) => post<AuthResponse>('/auth/signup', { fullName, email, password }),
  login: (email: string, password: string) => post<AuthResponse>('/auth/login', { email, password }),
  me: () => api<UserAccount>('/auth/me'),
  /** Signs out every other device. The answer has the token to go on with here. */
  changePassword: (currentPassword: string, newPassword: string) => put<AuthResponse>('/auth/me/password', { currentPassword, newPassword }),
  photo: async () => (await send('/auth/me/photo')).blob(),
  setPhoto: (file: File) => put<UserAccount>('/auth/me/photo', file),
  removePhoto: () => remove<UserAccount>('/auth/me/photo'),
  rename: (fullName: string) => put<UserAccount>('/auth/me', { fullName }),
}

export const applicationsApi = {
  list: (query: URLSearchParams) => api<ApplicationList>(`/applications?${query}`),
  get: (id: string) => api<Application>(`/applications/${id}`),
  create: (fields: CreateApplication) => post<Application>('/applications', fields),
  /** With `updatedAtUtc`, the server refuses (409) when the application was changed after that. Without it, this save always wins. */
  update: (id: string, fields: ApplicationFields, updatedAtUtc?: string): Promise<Application> => put<Application>(`/applications/${id}`, { ...fields, updatedAtUtc }),
  /** Changes a few fields. The others are read again first, so a change made elsewhere is not undone. */
  change: async (id: string, fields: Partial<ApplicationFields>) => {
    const { company, role, jobUrl, location, jobType, workModel, roleArea, salaryMin, salaryMax, currency, source, appliedOn, deadlineOn, cvVersionId, notes, recruiterName, recruiterEmail, recruiterPhone, recruiterLinkedIn, updatedAtUtc } =
      await applicationsApi.get(id)
    return applicationsApi.update(id, { company, role, jobUrl, location, jobType, workModel, roleArea, salaryMin, salaryMax, currency, source, appliedOn, deadlineOn, cvVersionId, notes, recruiterName, recruiterEmail, recruiterPhone, recruiterLinkedIn, ...fields }, updatedAtUtc)
  },
  remove: (id: string) => remove(`/applications/${id}`),
  changeStatus: (id: string, change: ChangeStatus) => post<Application>(`/applications/${id}/status`, change),
  undoStatus: (id: string, changeId: string) => remove<Application>(`/applications/${id}/status/${changeId}`),
}

export const dashboardApi = {
  get: () => api<Dashboard>('/dashboard'),
  insights: () => api<Insights>('/insights'),
}

export const notificationsApi = {
  list: () => api<Notification[]>('/notifications'),
  markRead: (keys: string[]) => post<void>('/notifications/read', { keys }),
  settings: () => api<ReminderSettings>('/reminder-settings'),
  saveSettings: (settings: ReminderSettings) => put<ReminderSettings>('/reminder-settings', settings),
}

export const calendarApi = { list: () => api<CalendarEntry[]>('/calendar') }

export const boardApi = { get: () => api<BoardColumn[]>('/board') }

export const interviewsApi = {
  list: (when: 'upcoming' | 'past') => api<Interview[]>(`/interviews?when=${when}`),
  add: (applicationId: string, fields: InterviewFields, moveToInterview: boolean) =>
    post<Interview>(`/applications/${applicationId}/interviews`, { ...fields, moveToInterview }),
  update: (id: string, fields: InterviewFields) => put<Interview>(`/interviews/${id}`, fields),
  setStatus: (id: string, status: InterviewStatus, resultNotes?: string) => post<Interview>(`/interviews/${id}/status`, { status, resultNotes }),
  remove: (id: string) => remove(`/interviews/${id}`),
  downloadCalendar: (id: string) => download(`/interviews/${id}/calendar`, 'interview.ics'),
}

export const followUpsApi = {
  add: (applicationId: string, title: string, dueOn: string) => post<FollowUp>(`/applications/${applicationId}/follow-ups`, { title, dueOn }),
  update: (id: string, title: string, dueOn: string) => put<FollowUp>(`/follow-ups/${id}`, { title, dueOn }),
  setDone: (id: string, done: boolean) => post<FollowUp>(`/follow-ups/${id}/${done ? 'done' : 'reopen'}`),
  remove: (id: string) => remove(`/follow-ups/${id}`),
}

export const offersApi = {
  list: () => api<Offer[]>('/offers'),
  save: (applicationId: string, fields: OfferFields) => put<Offer>(`/applications/${applicationId}/offer`, fields),
  answer: (applicationId: string, answer: OfferAnswer) => post<Offer>(`/applications/${applicationId}/offer/answer`, { answer }),
  remove: (applicationId: string) => remove(`/applications/${applicationId}/offer`),
}

export const starStoriesApi = {
  list: () => api<StarStory[]>('/star-stories'),
  add: (fields: StarStoryFields) => post<StarStory>('/star-stories', fields),
  update: (id: string, fields: StarStoryFields) => put<StarStory>(`/star-stories/${id}`, fields),
  remove: (id: string) => remove(`/star-stories/${id}`),
}

export const exportApi = {
  /** Takes the same search, filters and sort as the list. */
  download: (type: 'xlsx' | 'csv', query: URLSearchParams) =>
    download(`/export/applications.${type}?${query}`, `applytrack-applications-${today()}.${type}`),
}

export const cvVersionsApi = {
  list: () => api<CvVersion[]>('/cv-versions'),
  add: (name: string, note: string) => post<CvVersion>('/cv-versions', { name, note }),
  update: (id: string, name: string, note: string) => put<CvVersion>(`/cv-versions/${id}`, { name, note }),
  archive: (id: string) => post<CvVersion>(`/cv-versions/${id}/archive`),
  restore: (id: string) => post<CvVersion>(`/cv-versions/${id}/restore`),
  remove: (id: string) => remove(`/cv-versions/${id}`),
}

export const profileApi = {
  get: () => api<CvProfile>('/profile'),
  /** The server refuses (409) when the profile was changed after `updatedAtUtc`. */
  save: (content: CvContent, updatedAtUtc: string | null) => put<CvProfile>('/profile', { content, updatedAtUtc }),
}

/** The CV of a version or of an application. */
export type CvOwner = `/cv-versions/${string}` | `/applications/${string}`

const PDF = 'application/pdf'
const WORD = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'

export const cvsApi = {
  /** Copies a version, or makes a CV from the profile. */
  make: (owner: CvOwner, cvVersionId: string | null) => post<CvDocument>(`${owner}/cv`, { cvVersionId }),
  // Windows without Word does not know the type of a .docx, so the name decides. The server looks at the content.
  upload: async (owner: CvOwner, file: File) => {
    const body = new Blob([file], { type: /\.docx$/i.test(file.name) ? WORD : PDF })
    await send(`${owner}/cv/file`, { method: 'PUT', body, fileName: file.name })
  },
  get: (id: string) => api<CvDocument>(`/cvs/${id}`),
  save: (id: string, content: CvContent, updatedAtUtc?: string) => put<CvDocument>(`/cvs/${id}`, { content, updatedAtUtc }),
  remove: (id: string) => remove(`/cvs/${id}`),
  lock: (id: string) => post<CvDocument>(`/cvs/${id}/lock`),
  unlock: (id: string) => post<CvDocument>(`/cvs/${id}/unlock`),
  saveAsVersion: (id: string, name: string, note: string) => post<void>(`/cvs/${id}/save-as-version`, { name, note }),
  photo: async (id: string) => (await send(`/cvs/${id}/photo`)).blob(),
  download: (id: string, fileName: string) => download(`/cvs/${id}/file`, fileName),
}
