import './browser.ts'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { CvContent, CvEntry } from '../src/api/types.ts'

const { emptyEntry, fileProblem, formatSize, missingFrom, moved, periodOf, putEntry, safeUrl, sectionOf, skillsOf, withSection } = await import('../src/cv.ts')

const entry = (id: string, title = id): CvEntry => ({ ...emptyEntry(), id, title })
const content = (...entries: CvEntry[]) => ({ personal: {}, shown: [], sections: [{ kind: 'Projects', isIncluded: true, entries }] }) as unknown as CvContent

test('only web addresses become links', () => {
  assert.equal(safeUrl('github.com/someone'), 'https://github.com/someone')
  assert.equal(safeUrl('http://example.com'), 'http://example.com/')
  assert.equal(safeUrl('example.com:8080/cv'), 'https://example.com:8080/cv')
  for (const bad of ['javascript:alert(1)', 'JavaScript:alert(1)', 'data:text/html,x', 'my website', '']) assert.equal(safeUrl(bad), null, bad)
})

test('a new entry goes first and an edited one keeps its place', () => {
  const list = [entry('a'), entry('b')]
  assert.deepEqual(putEntry(list, entry('c')).map((e) => e.id), ['c', 'a', 'b'])
  assert.deepEqual(putEntry(list, entry('b', 'new')).map((e) => e.title), ['a', 'new'])
})

test('moving stops at both ends and leaves the old list alone', () => {
  const list = ['a', 'b', 'c']
  assert.deepEqual(moved(list, 1, -1), ['b', 'a', 'c'])
  assert.deepEqual(moved(list, 0, -1), list)
  assert.deepEqual(moved(list, 2, 1), list)
  assert.deepEqual(list, ['a', 'b', 'c'])
})

test('a change in a CV does not reach the profile it came from', () => {
  const profile = content(entry('a'))
  const cv = withSection(profile, 'Projects', { entries: [entry('a', 'changed')] })
  assert.equal(sectionOf(profile, 'Projects').entries[0].title, 'a')
  assert.equal(sectionOf(cv, 'Projects').entries[0].title, 'changed')
})

test('only entries that the CV does not have can be added from the profile', () => {
  assert.deepEqual(missingFrom(content(entry('a', 'changed')), content(entry('a'), entry('b'))).map((m) => m.entry.id), ['b'])
})

test('skills, periods and file sizes read well', () => {
  assert.deepEqual(skillsOf('C#, SQL Server,\n React ,'), ['C#', 'SQL Server', 'React'])
  assert.equal(periodOf({ from: 'Jan 2025', to: 'now' }), 'Jan 2025 to now')
  assert.equal(periodOf({ from: null, to: '2024' }), '2024')
  assert.equal(formatSize(217_000), '212 KB')
  assert.equal(formatSize(3 * 1024 * 1024), '3.0 MB')
})

test('a file must be PDF or Word and not too large', () => {
  assert.equal(fileProblem({ name: 'cv.PDF', size: 10 }), null)
  assert.equal(fileProblem({ name: 'cv.docx', size: 10 }), null)
  assert.match(fileProblem({ name: 'cv.doc', size: 10 })!, /PDF or a Word/)
  assert.match(fileProblem({ name: 'cv.pdf', size: 6 * 1024 * 1024 })!, /5 MB/)
})
