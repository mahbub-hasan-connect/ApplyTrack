import './browser.ts'
import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'

// Calls to the API, the session, and the drafts kept on the device.

const { api, ApiError, setSessionExpiredHandler } = await import('../src/api/client.ts')
const { session } = await import('../src/auth/session.ts')
const { clearAllDrafts, draftKey, readDraft, saveDraft } = await import('../src/drafts.ts')

const signedIn = { token: 'my-token', user: { id: 'u1', fullName: 'Rafi', email: 'rafi@example.test', photoId: null } }

let sent: { url: string; init: RequestInit }[] = []
let expired = 0

/** Answers the next calls with this. */
function answer(status: number, body?: unknown) {
  globalThis.fetch = async (url, init) => {
    sent.push({ url: String(url), init: init! })
    return new Response(body === undefined ? null : typeof body === 'string' ? body : JSON.stringify(body), { status })
  }
}

const failure = async (call: Promise<unknown>) => {
  const error = await call.then(() => assert.fail('The call should have failed.'), (e: unknown) => e)
  assert.ok(error instanceof ApiError)
  return [error.status, error.message]
}

beforeEach(() => {
  localStorage.clear()
  sent = []
  expired = 0
  setSessionExpiredHandler(() => expired++)
})

test('a call sends the token in a header, never in the address', async () => {
  session.set(signedIn)
  answer(200, { ok: true })

  assert.deepEqual(await api('/board', { method: 'POST', body: { a: 1 } }), { ok: true })

  assert.equal(sent[0].url, '/api/board')
  assert.deepEqual(sent[0].init.headers, { Authorization: 'Bearer my-token', 'Content-Type': 'application/json' })
  assert.equal(sent[0].init.body, '{"a":1}')
})

test('an answer without content is fine', async () => {
  answer(204)
  assert.equal(await api('/x', { method: 'DELETE' }), undefined)
})

test('a refused token ends the session, a wrong password does not', async () => {
  answer(401, { title: 'Not signed in', detail: 'Invalid email or password.' })
  assert.deepEqual(await failure(api('/auth/login')), [401, 'Invalid email or password.'])
  assert.equal(expired, 0)

  session.set(signedIn)
  await failure(api('/board'))
  assert.equal(expired, 1)
})

test('a late answer to the token of an old password does not end the new session', async () => {
  session.set(signedIn)
  globalThis.fetch = async () => {
    session.set({ ...signedIn, token: 'new-token' })
    return new Response(null, { status: 401 })
  }

  await failure(api('/notifications'))

  assert.equal(expired, 0)
  assert.equal(session.get()?.token, 'new-token')
})

test('errors become one readable sentence', async () => {
  answer(400, { title: 'One or more validation errors occurred.', errors: { Email: ['Email is wrong.'], Name: ['Name is required.'] } })
  assert.deepEqual(await failure(api('/x')), [400, 'Email is wrong. Name is required.'])
  answer(404, { title: 'Not Found' })
  assert.deepEqual(await failure(api('/x')), [404, 'Not Found'])
  answer(500, { title: 'An error occurred while processing your request.' })
  assert.deepEqual(await failure(api('/x')), [500, 'Something went wrong on the server. Try again.'])
  answer(502, '<html>Bad gateway</html>')
  assert.deepEqual(await failure(api('/x')), [502, 'Something went wrong on the server. Try again.'])
})

test('no connection is said in plain words', async () => {
  globalThis.fetch = () => Promise.reject(new TypeError('Failed to fetch'))
  assert.deepEqual(await failure(api('/x')), [0, 'Cannot reach the server. Check your connection and try again.'])
})

test('a damaged session or draft counts as none', () => {
  localStorage.setItem('applytrack.session', '{broken')
  localStorage.setItem(draftKey('u1'), '{broken')
  assert.equal(session.get(), null)
  assert.equal(readDraft(draftKey('u1')), null)
})

test('signing out removes every draft of this person and nothing of another', () => {
  const draft = { values: { company: 'Acme' } }
  for (const key of [draftKey('u1'), draftKey('u1', 'a1'), draftKey('u2')]) saveDraft(key, draft)

  clearAllDrafts('u1')

  assert.equal(readDraft(draftKey('u1')), null)
  assert.equal(readDraft(draftKey('u1', 'a1')), null)
  assert.deepEqual(readDraft(draftKey('u2')), draft)
})
