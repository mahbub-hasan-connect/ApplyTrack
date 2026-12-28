import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  addDays, daysBetween, daysOfMonth, followUpDay, formatDate, formatDay, formatPay, formatRate, formatSalary, formatTime, formatTimeRange,
  localDate, localTime, toNumber, toUtc, today,
} from '../src/format.ts'

// Dates, times and money, the way they are shown. The rules must hold on a device in any time zone.

/** Runs a check as if it were this moment. */
function at(moment: string, check: () => void) {
  test.mock.timers.enable({ apis: ['Date'], now: new Date(moment) })
  try {
    check()
  } finally {
    test.mock.timers.reset()
  }
}

test('today is the day in Bangladesh', () => {
  at('2026-12-23T17:59:00Z', () => assert.equal(today(), '2026-12-23'))
  at('2026-12-23T18:00:00Z', () => assert.equal(today(), '2026-12-24'))
})

test('a time typed in the form comes back the same, also around midnight', () => {
  assert.equal(toUtc('2026-12-23', '15:30'), '2026-12-23T09:30:00.000Z')
  for (const time of ['00:00', '00:30', '05:59', '23:59']) {
    const utc = toUtc('2027-01-01', time)
    assert.equal(localTime(utc), time)
    assert.equal(localDate(new Date(utc)), '2027-01-01')
  }
})

test('days are counted over months, years and 29 February', () => {
  assert.equal(addDays('2026-12-31', 1), '2027-01-01')
  assert.equal(addDays('2028-02-28', 1), '2028-02-29')
  assert.equal(addDays('2026-03-01', -1), '2026-02-28')
  assert.equal(daysBetween('2026-12-23', '2027-01-02'), 10)
})

test('the reminder is a week after applying, but never in the past', () => {
  at('2026-12-23T06:00:00Z', () => {
    assert.equal(followUpDay('2026-12-20'), '2026-12-27')
    assert.equal(followUpDay('2026-11-01'), '2026-12-23')
  })
})

test('near days have a name and other years show the year', () => {
  at('2026-12-31T06:00:00Z', () => {
    assert.deepEqual(['2026-12-30', '2026-12-31', '2027-01-01', '2026-12-05', '2027-01-05'].map(formatDay), ['Yesterday', 'Today', 'Tomorrow', '5 Dec', '5 Jan 2027'])
  })
  assert.equal(formatDate('2026-12-23'), '23 Dec 2026')
})

test('times are shown in Bangladesh time', () => {
  assert.equal(formatTime('2026-12-23T09:30:00Z'), '3:30 PM')
  assert.equal(formatTimeRange('2026-12-23T09:00:00Z', 75), '3:00 to 4:15 PM')
  assert.equal(formatTimeRange('2026-12-23T05:00:00Z', 90), '11:00 AM to 12:30 PM')
})

test('a salary field takes commas, spaces and Bangla digits', () => {
  assert.equal(toNumber('25,000'), 25000)
  assert.equal(toNumber(' 25 000.50 '), 25000.5)
  assert.equal(toNumber('২৫,০০০'), 25000)
  assert.equal(toNumber('  '), null)
  assert.ok(Number.isNaN(toNumber('abc')))
})

test('a salary is shown with one end, both ends or not at all', () => {
  assert.equal(formatSalary(25000, 35000, 'BDT'), '৳25,000 – ৳35,000 / month')
  assert.equal(formatSalary(25000, 25000, 'USD'), '$25,000 / month')
  assert.equal(formatSalary(25000, null, 'BDT'), 'From ৳25,000 / month')
  assert.equal(formatSalary(null, 35000, 'BDT'), 'Up to ৳35,000 / month')
  assert.equal(formatSalary(null, null, 'BDT'), null)
  assert.equal(formatPay(25000, 35000, 'BDT'), '৳25,000–35,000')
})

test('no rate yet is a dash, not 0%', () => {
  assert.equal(formatRate(null), '–')
  assert.equal(formatRate(0), '0.0%')
  assert.equal(formatRate(83.3), '83.3%')
})

test('a calendar page has whole weeks from Sunday', () => {
  const december = daysOfMonth('2026-12')
  assert.deepEqual([december[0], december.at(-1), december.length], ['2026-11-29', '2027-01-02', 35])
  assert.equal(daysOfMonth('2026-02').length, 28)
  assert.equal(daysOfMonth('2026-08').length, 42)
})
