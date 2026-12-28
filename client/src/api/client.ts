// Small wrapper around fetch: adds the token, sends and reads JSON, and turns the API's
// ProblemDetails error bodies into a readable Error message.

import { session } from '../auth/session'

export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

/** Called when the server no longer accepts our token, so the app can show the sign-in page. */
let onSessionExpired: () => void = () => {}
export const setSessionExpiredHandler = (handler: () => void) => {
  onSessionExpired = handler
}

export async function send(path: string, options: { method?: string; body?: unknown; fileName?: string } = {}): Promise<Response> {
  const headers: Record<string, string> = {}
  const token = session.get()?.token
  if (token) headers.Authorization = `Bearer ${token}`
  const isFile = options.body instanceof Blob
  if (options.body !== undefined) headers['Content-Type'] = isFile ? (options.body as Blob).type : 'application/json'

  // A header can hold only plain letters.
  if (options.fileName) headers['X-File-Name'] = encodeURIComponent(options.fileName)

  let response: Response
  try {
    response = await fetch(`/api${path}`, {
      method: options.method ?? 'GET',
      headers,
      body: isFile ? (options.body as Blob) : options.body === undefined ? undefined : JSON.stringify(options.body),
    })
  } catch {
    throw new ApiError(0, 'Cannot reach the server. Check your connection and try again.')
  }

  // A 401 without a token is only a wrong password, so it must not count as an expired session.
  // After a password change, a slow answer to the old token must not end the new session.
  if (response.status === 401 && token && session.get()?.token === token) onSessionExpired()
  if (!response.ok) throw new ApiError(response.status, await readError(response))
  return response
}

export async function api<T>(path: string, options?: { method?: string; body?: unknown }): Promise<T> {
  const response = await send(path, options)
  return response.status === 204 ? (undefined as T) : ((await response.json()) as T)
}

/** Downloads a private file. A plain link could not send the token, and a token never belongs in an address. */
export async function download(path: string, fileName: string) {
  const blob = await (await send(path)).blob()
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  link.click()
  URL.revokeObjectURL(url)
}

async function readError(response: Response): Promise<string> {
  const fallback = response.status >= 500 ? 'Something went wrong on the server. Try again.' : `Request failed (${response.status}).`
  try {
    const body = await response.json()
    if (body.errors) {
      // Validation errors: { errors: { Field: ["message", ...] } }
      return Object.values(body.errors as Record<string, string[]>).flat().join(' ')
    }
    return body.detail ?? (response.status >= 500 ? fallback : (body.title ?? fallback))
  } catch {
    return fallback
  }
}
