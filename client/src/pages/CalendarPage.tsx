import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import ButtonBase from '@mui/material/ButtonBase'
import Checkbox from '@mui/material/Checkbox'
import Link from '@mui/material/Link'
import Typography from '@mui/material/Typography'
import useMediaQuery from '@mui/material/useMediaQuery'
import { useState } from 'react'
import { Link as RouterLink } from 'react-router-dom'
import { calendarApi } from '../api/endpoints'
import type { ApplicationStatus, CalendarEntry, CalendarKind } from '../api/types'
import { Step, WEEKDAYS } from '../components/InterviewCalendar'
import { Page } from '../components/Page'
import { Card, CoverLink, LoadError, Loading } from '../components/ui'
import { addDays, daysOfMonth, formatDate, formatDay, formatLongDay, formatMonth, formatTime, isPast, plural, today } from '../format'
import { isUsualFollowUp } from '../labels'
import { useLoad } from '../useLoad'

/** Every kind has the colours of the status it belongs to. */
const KINDS: Record<CalendarKind, { label: string; status: ApplicationStatus }> = {
  Interview: { label: 'Interviews', status: 'Interview' },
  Deadline: { label: 'Job deadlines', status: 'Rejected' },
  Offer: { label: 'Offer answers', status: 'Offer' },
  FollowUp: { label: 'Follow-ups', status: 'Applied' },
}
const ALL = Object.keys(KINDS) as CalendarKind[]

/** Every date the user entered, on one page. */
export function CalendarPage() {
  const { data, error, reload } = useLoad(calendarApi.list, [])
  const [kinds, setKinds] = useState(ALL)
  const entries = data?.filter((e) => kinds.includes(e.kind)) ?? []

  return (
    <Page
      title="Calendar"
      subtitle="Interviews, deadlines, offer answers and follow-ups together"
      tools={
        <Box role="group" aria-label="Show" sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1 }}>
          <Typography variant="body2" aria-hidden="true" sx={{ mr: 0.5, color: 'muted', display: { xs: 'none', sm: 'block' } }}>
            Show
          </Typography>
          {ALL.map((kind) => (
            <Box key={kind} component="label" sx={{ display: 'flex', alignItems: 'center', height: { xs: 40, md: 34 }, pr: 1.75, pl: 0.5, border: 1, borderColor: 'divider', borderRadius: 99, bgcolor: 'card', fontSize: 14, fontWeight: 500, cursor: 'pointer', '&:hover': { bgcolor: 'raise' } }}>
              <Checkbox
                size="small"
                checked={kinds.includes(kind)}
                onChange={(_, on) => setKinds(on ? [...kinds, kind] : kinds.filter((k) => k !== kind))}
                sx={{ p: 0.75, color: `status.${KINDS[kind].status}`, '&.Mui-checked': { color: `status.${KINDS[kind].status}` } }}
              />
              {KINDS[kind].label}
            </Box>
          ))}
        </Box>
      }
    >
      {error ? <LoadError message={error} onRetry={reload} /> : !data ? <Loading /> : <Calendar entries={entries} />}
    </Page>
  )
}

function Calendar({ entries }: { entries: CalendarEntry[] }) {
  const wide = useMediaQuery((theme) => theme.breakpoints.up('md'))
  const [month, setMonth] = useState(today().slice(0, 7))
  const [day, setDay] = useState(today)
  // The interviews of today that have begun are no longer coming.
  const next = entries.filter((e) => !e.isDone && e.on >= today() && !(e.startsAtUtc && isPast(e.startsAtUtc))).slice(0, 7)

  const show = (to: string) => {
    setMonth(to)
    setDay(to === today().slice(0, 7) ? today() : `${to}-01`)
  }
  const firstDay = `${month}-01`
  const Month = wide ? WideMonth : SmallMonth

  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 1fr) 232px', lg: 'minmax(0, 1fr) 262px' }, alignItems: 'start', gap: 2 }}>
      <Card
        title={formatMonth(firstDay)}
        flush
        aside={
          <Box sx={{ display: 'flex', gap: 0.75 }}>
            <Step icon="back" label="Previous month" onClick={() => show(addDays(firstDay, -1).slice(0, 7))} />
            <Button size="small" variant="outlined" color="inherit" onClick={() => show(today().slice(0, 7))}>
              Today
            </Button>
            <Step icon="forward" label="Next month" onClick={() => show(addDays(firstDay, 31).slice(0, 7))} />
          </Box>
        }
      >
        <Month key={month} month={month} entries={entries} day={day} onSelect={setDay} />
      </Card>
      {!wide && <List title={formatLongDay(day)} entries={entries.filter((e) => e.on === day)} empty="Nothing on this day." />}
      <List title="Coming up" entries={next} empty="Nothing is planned." withDay />
    </Box>
  )
}

/** "Follow up", "Answer the offer", "Interview, 3:00 PM" or the user's own words. */
const nameOf = (e: CalendarEntry) =>
  ({ Interview: `Interview${e.startsAtUtc ? `, ${formatTime(e.startsAtUtc)}` : ''}`, Deadline: 'Job deadline', Offer: 'Answer the offer', FollowUp: isUsualFollowUp(e.title ?? '', e.company) ? 'Follow up' : e.title })[e.kind]

/** The time without AM or PM, to save room. */
const clockOf = (utc: string) => formatTime(utc).slice(0, -3)
const spokenName = (e: CalendarEntry) => `${nameOf(e)}, ${e.company}${e.isDone ? ', done' : ''}`

function List({ title, entries, empty, withDay }: { title: string; entries: CalendarEntry[]; empty: string; withDay?: boolean }) {
  return (
    <Card title={title}>
      {entries.length === 0 && (
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          {empty}
        </Typography>
      )}
      <Box component="ul" sx={{ m: 0, p: 0, listStyle: 'none' }}>
        {entries.map((e) => (
          <Box component="li" key={e.kind + e.itemId} sx={{ position: 'relative', display: 'flex', gap: 1.5, py: 1.25, borderTop: 1, borderColor: 'divider', fontSize: 14, '&:last-child': { pb: 0 } }}>
            {withDay && <Box sx={{ flex: 'none', width: 66, fontWeight: 600, color: `statusSoft.${KINDS[e.kind].status}.text` }}>{formatDay(e.on)}</Box>}
            <Box sx={{ flex: 'none', width: 3, borderRadius: 9, bgcolor: `status.${KINDS[e.kind].status}` }} />
            <Box sx={{ minWidth: 0, overflowWrap: 'anywhere', textDecoration: e.isDone ? 'line-through' : 'none' }}>
              <CoverLink id={e.applicationId}>{nameOf(e)}</CoverLink>
              <Box sx={{ color: 'muted' }}>{e.company}</Box>
            </Box>
          </Box>
        ))}
      </Box>
    </Card>
  )
}

interface MonthProps {
  month: string
  entries: CalendarEntry[]
  /** The day whose entries are listed below, on a phone. */
  day: string
  onSelect: (day: string) => void
}

const gridSx = { display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))' } as const

const Weekdays = () =>
  WEEKDAYS.map((name) => (
    <Box key={name} aria-hidden="true" sx={{ pb: 1, textAlign: 'center', fontSize: 13, fontWeight: 500, color: 'muted' }}>
      {name}
    </Box>
  ))

const DayNumber = ({ date, inMonth }: { date: string; inMonth: boolean }) => (
  <Box
    component="time"
    dateTime={date}
    aria-current={date === today() ? 'date' : undefined}
    sx={{ display: 'grid', placeItems: 'center', width: 25, height: 25, borderRadius: '50%', fontSize: 13, color: inMonth ? 'text.primary' : 'muted', ...(date === today() && { fontWeight: 700, color: 'primary.contrastText', bgcolor: 'primary.main' }) }}
  >
    {Number(date.slice(8))}
  </Box>
)

const FITS = 3

function WideMonth({ month, entries }: MonthProps) {
  // A day with many entries shows them all after a press on "more".
  const [open, setOpen] = useState<string[]>([])
  return (
    <Box sx={gridSx}>
      <Weekdays />
      {daysOfMonth(month).map((date, index) => {
        const list = entries.filter((e) => e.on === date)
        const shown = open.includes(date) || list.length <= FITS ? list : list.slice(0, FITS - 1)
        const inMonth = date.startsWith(month)
        return (
          <Box key={date} sx={{ minWidth: 0, minHeight: 88, p: 0.625, borderTop: 1, borderLeft: index % 7 ? 1 : 0, borderColor: 'divider', bgcolor: date === today() ? 'calm' : inMonth ? 'transparent' : 'background.default', '&:last-child': { borderBottomRightRadius: 15 } }}>
            <DayNumber date={date} inMonth={inMonth} />
            {shown.map((e) => (
              <Link
                key={e.kind + e.itemId}
                component={RouterLink}
                to={`/applications/${e.applicationId}`}
                underline="none"
                title={spokenName(e)}
                aria-label={e.startsAtUtc ? `${clockOf(e.startsAtUtc)} ${e.company}, ${spokenName(e)}` : spokenName(e)}
                sx={{ display: 'block', mt: 0.375, px: 0.75, borderLeft: 3, borderColor: `status.${KINDS[e.kind].status}`, borderRadius: '4px', fontSize: 12, lineHeight: '20px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: `statusSoft.${KINDS[e.kind].status}.text`, bgcolor: `statusSoft.${KINDS[e.kind].status}.bg`, textDecoration: e.isDone ? 'line-through' : 'none', '&:hover': { textDecoration: 'underline' } }}
              >
                {e.startsAtUtc && `${clockOf(e.startsAtUtc)} `}
                {e.company}
              </Link>
            ))}
            {shown.length < list.length && (
              <ButtonBase onClick={() => setOpen([...open, date])} aria-label={`Show ${list.length - shown.length} more on ${formatDate(date)}`} sx={{ mt: 0.375, px: 0.75, minHeight: 24, borderRadius: '4px', fontSize: 12, fontWeight: 600, color: 'tint.text' }}>
                {list.length - shown.length} more
              </ButtonBase>
            )}
          </Box>
        )
      })}
    </Box>
  )
}

/** On a phone a day has room for its number and coloured dots. Pressing it lists the day below. */
function SmallMonth({ month, entries, day, onSelect }: MonthProps) {
  return (
    <Box sx={{ ...gridSx, px: 1, pb: 1 }}>
      <Weekdays />
      {daysOfMonth(month).map((date) => {
        const list = entries.filter((e) => e.on === date)
        return (
          <ButtonBase
            key={date}
            aria-label={`${formatDate(date)}${list.length ? `, ${plural(list.length, 'date')}` : ''}`}
            aria-pressed={date === day}
            onClick={() => onSelect(date)}
            sx={{ height: 46, flexDirection: 'column', gap: 0.5, borderRadius: '10px', bgcolor: date === day ? 'tint.bg' : 'transparent' }}
          >
            <DayNumber date={date} inMonth={date.startsWith(month)} />
            <Box component="span" sx={{ display: 'flex', gap: '3px', height: 6 }}>
              {[...new Set(list.map((e) => e.kind))].map((kind) => (
                <Box key={kind} component="span" sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: `status.${KINDS[kind].status}` }} />
              ))}
            </Box>
          </ButtonBase>
        )
      })}
    </Box>
  )
}
