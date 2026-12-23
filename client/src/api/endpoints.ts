import { today } from '../format'
import { api, download } from './client'
import type {
  Application,
  ApplicationFields,
  ApplicationList,
  AuthResponse,
  BoardColumn,
  ChangeStatus,
  CreateApplication,
  CvVersion,
  Dashboard,
  FollowUp,
  Insights,
  Interview,
  InterviewFields,
  InterviewStatus,
  Offer,
  OfferAnswer,
  OfferFields,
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
  rename: (fullName: string) => put<UserAccount>('/auth/me', { fullName }),
}

export const applicationsApi = {
  list: (query: URLSearchParams) => api<ApplicationList>(`/applications?${query}`),
  get: (id: string) => api<Application>(`/applications/${id}`),
  create: (fields: CreateApplication) => post<Application>('/applications', fields),
  update: (id: string, fields: ApplicationFields) => put<Application>(`/applications/${id}`, fields),
  remove: (id: string) => remove(`/applications/${id}`),
  changeStatus: (id: string, change: ChangeStatus) => post<Application>(`/applications/${id}/status`, change),
  undoStatus: (id: string, changeId: string) => remove<Application>(`/applications/${id}/status/${changeId}`),
}

export const dashboardApi = {
  get: () => api<Dashboard>('/dashboard'),
  insights: () => api<Insights>('/insights'),
}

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
