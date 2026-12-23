import { api } from './client'
import type { AuthResponse, UserAccount } from './types'

// One function per API endpoint, so pages never build addresses themselves.

const post = <T>(path: string, body?: unknown) => api<T>(path, { method: 'POST', body })
const put = <T>(path: string, body?: unknown) => api<T>(path, { method: 'PUT', body })

export const authApi = {
  signUp: (fullName: string, email: string, password: string) => post<AuthResponse>('/auth/signup', { fullName, email, password }),
  login: (email: string, password: string) => post<AuthResponse>('/auth/login', { email, password }),
  rename: (fullName: string) => put<UserAccount>('/auth/me', { fullName }),
}
