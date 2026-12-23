import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import ButtonBase from '@mui/material/ButtonBase'
import IconButton from '@mui/material/IconButton'
import Link from '@mui/material/Link'
import Typography from '@mui/material/Typography'
import { useEffect, useState, type ReactNode } from 'react'
import { Link as RouterLink } from 'react-router-dom'
import type { Interview } from '../api/types'
import { addDays, formatDate, formatLongDay, formatTime, formatTimeRange, formatWeekday, localDate, localTime, plural, today } from '../format'
import { MODE_LABELS, ROUND_LABELS } from '../labels'
import { Icon, type IconName } from './Icon'
import { InterviewMenu, MainButton, MODE_ICONS, PrepButton, canComplete, roundAndRole, type InterviewActions } from './interviewActions'
import { Card, CompanyMark } from './ui'

interface Props {
  interviews: Interview[]
  /** Days with a job deadline or an offer to answer. */
  dueDays: string[]
  actions: InterviewActions
  onAdd: (date: string) => void
}

export const dayOf = (i: Interview) => localDate(new Date(i.startsAtUtc))

/** One day by the hour, a month to choose a day from, and the next interviews. */
export function InterviewCalendar({ interviews, dueDays, actions, onAdd }: Props) {
  const [day, setDay] = useState(today)
  const next = interviews.filter((i) => i.status === 'Scheduled' && !canComplete(i) && dayOf(i) !== day).slice(0, 3)

  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 1fr) 300px', lg: 'minmax(0, 1fr) 336px' }, alignItems: 'start', gap: 2 }}>
      <Day day={day} interviews={interviews.filter((i) => dayOf(i) === day)} actions={actions} onChange={setDay} onAdd={() => onAdd(day)} />
      <Box sx={{ display: 'grid', gap: 2, order: { xs: -1, md: 0 } }}>
        <Month key={day.slice(0, 7)} day={day} interviews={interviews} dueDays={dueDays} onSelect={setDay} />
        <Box sx={{ display: { xs: 'none', md: 'block' } }}>
          <Card title="Coming up">
            {next.length === 0 && <Typography variant="body2" sx={{ color: 'text.secondary' }}>No other interview is planned.</Typography>}
            {next.map((i) => (
              <Box component="article" key={i.id} sx={{ py: 1.75, borderTop: 1, borderColor: 'divider', '&:last-child': { pb: 0 } }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
                  <CompanyMark company={i.company} size={32} />
                  <Box sx={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere' }}>
                    <Typography variant="h3">{i.company}</Typography>
                    <Typography variant="body2" sx={{ fontSize: 13, color: 'muted' }}>
                      {roundAndRole(i)}
                    </Typography>
                  </Box>
                  <InterviewMenu interview={i} actions={actions} />
                </Box>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', columnGap: 2, my: 1.25, fontSize: 13, color: 'text.secondary' }}>
                  <WithIcon icon="clock">
                    {formatWeekday(dayOf(i))}, {formatTime(i.startsAtUtc)}
                  </WithIcon>
                  <WithIcon icon={MODE_ICONS[i.mode]}>{MODE_LABELS[i.mode]}</WithIcon>
                </Box>
                <Box sx={{ display: 'flex', gap: 1 }}>
                  <MainButton interview={i} actions={actions} grow />
                  <PrepButton interview={i} actions={actions} grow />
                </Box>
              </Box>
            ))}
          </Card>
        </Box>
      </Box>
    </Box>
  )
}

export const WithIcon = ({ icon, children }: { icon: IconName; children: ReactNode }) => (
  <Box component="span" sx={{ display: 'flex', alignItems: 'center', gap: 0.875, minWidth: 0, overflowWrap: 'anywhere' }}>
    <Icon name={icon} size={16} />
    <span>{children}</span>
  </Box>
)

/** Where it happens: the meeting link, the address, or "Phone". */
export const Place = ({ interview: i, short }: { interview: Interview; short?: boolean }) => (
  <WithIcon icon={MODE_ICONS[i.mode]}>
    {i.meetingUrl ? (
      <Link href={i.meetingUrl} target="_blank" rel="noopener noreferrer" underline="hover" sx={{ fontWeight: 500, color: 'tint.text' }}>
        {short ? 'Meeting link' : i.meetingUrl.replace(/^https?:\/\//, '')}
      </Link>
    ) : (
      (i.location ?? MODE_LABELS[i.mode])
    )}
  </WithIcon>
)

const HOUR_HEIGHT = 62
const LOWEST_BLOCK = 58

/** Minutes since midnight, Bangladesh time. */
function minutesOf(utc: string) {
  const [hours, minutes] = localTime(utc).split(':').map(Number)
  return (hours % 24) * 60 + minutes
}

/** The time now, right to the minute. */
function useNow() {
  const [now, setNow] = useState(() => new Date().toISOString())
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date().toISOString()), 30_000)
    return () => clearInterval(timer)
  }, [])
  return now
}

const hourName = (hour: number) => `${hour % 12 === 0 ? 12 : hour % 12} ${hour % 24 < 12 ? 'AM' : 'PM'}`

/** Puts interviews that overlap next to each other. */
function placeBlocks(interviews: Interview[]) {
  const ends: number[] = []
  const blocks = [...interviews]
    .sort((a, b) => a.startsAtUtc.localeCompare(b.startsAtUtc))
    .map((interview) => {
      const start = minutesOf(interview.startsAtUtc)
      const end = Math.min(24 * 60, start + interview.durationMinutes)
      const free = ends.findIndex((other) => other <= start)
      const lane = free === -1 ? ends.length : free
      ends[lane] = Math.max(end, start + (LOWEST_BLOCK / HOUR_HEIGHT) * 60)
      return { interview, start, end, lane }
    })
  return { blocks, lanes: ends.length }
}

function Day({ day, interviews, actions, onChange, onAdd }: { day: string; interviews: Interview[]; actions: InterviewActions; onChange: (day: string) => void; onAdd: () => void }) {
  const now = useNow()
  const { blocks, lanes } = placeBlocks(interviews)
  const first = Math.min(9, ...blocks.map((block) => Math.floor(block.start / 60)))
  const last = Math.max(18, ...blocks.map((block) => Math.ceil(block.end / 60)))
  const nowMinutes = minutesOf(now) - first * 60
  const showNow = day === localDate(new Date(now)) && nowMinutes >= 0 && nowMinutes <= (last - first) * 60

  const toComplete = interviews.filter(canComplete).length
  const toCome = interviews.filter((i) => i.status === 'Scheduled').length - toComplete
  const summary = [toComplete > 0 && `${toComplete} to mark as completed`, toCome > 0 && `${toCome} still to come`].filter(Boolean).join(', ')

  return (
    <Card title={formatLongDay(day)} subtitle={summary || (interviews.length > 0 ? plural(interviews.length, 'interview') : 'No interview on this day')} aside={
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
        <Step icon="back" label="Previous day" onClick={() => onChange(addDays(day, -1))} />
        <Button size="small" variant="outlined" color="inherit" onClick={() => onChange(today())}>
          Today
        </Button>
        <Step icon="forward" label="Next day" onClick={() => onChange(addDays(day, 1))} />
        <Button size="small" variant="contained" startIcon={<Icon name="add" size={16} />} onClick={onAdd} sx={{ ml: { md: 0.75 } }}>
          Add interview
        </Button>
      </Box>
    }>
      <Box sx={{ position: 'relative', height: (last - first) * HOUR_HEIGHT + 1, border: 1, borderColor: 'divider', borderRadius: '10px', overflow: 'hidden' }}>
        {Array.from({ length: last - first }, (_, index) => (
          <Box key={index} aria-hidden="true" sx={{ height: HOUR_HEIGHT, px: 1.25, pt: 0.75, fontSize: 13, color: 'muted', '& + &': { borderTop: 1, borderColor: 'divider' } }}>
            {hourName(first + index)}
          </Box>
        ))}
        {showNow && (
          <Box sx={{ position: 'absolute', left: 0, right: 0, top: (nowMinutes / 60) * HOUR_HEIGHT, height: 2, bgcolor: 'status.Rejected', pointerEvents: 'none' }}>
            <Box component="span" sx={{ position: 'absolute', left: 6, top: -9, px: 0.75, borderRadius: '5px', fontSize: 12, lineHeight: '20px', fontWeight: 600, color: 'primary.contrastText', bgcolor: 'error.main' }}>
              {formatTime(now)}
            </Box>
          </Box>
        )}
        {/* Interviews that overlap share the width. */}
        <Box sx={{ position: 'absolute', inset: '0 12px 0 70px' }}>
          {blocks.map(({ interview, start, end, lane }) => (
            <Block key={interview.id} interview={interview} actions={actions} top={((start - first * 60) / 60) * HOUR_HEIGHT} height={((end - start) / 60) * HOUR_HEIGHT} left={lane / lanes} width={1 / lanes} />
          ))}
        </Box>
      </Box>
      <Typography variant="body2" sx={{ mt: 1.5, fontSize: 13, color: 'muted' }}>
        “Mark completed” appears once an interview has started, then asks how it went.
      </Typography>
    </Card>
  )
}

const Step = ({ icon, label, onClick }: { icon: IconName; label: string; onClick: () => void }) => (
  <IconButton aria-label={label} onClick={onClick} sx={{ width: { xs: 44, md: 34 }, height: { xs: 44, md: 34 }, borderRadius: '8px', border: 1, borderColor: 'divider', bgcolor: 'card' }}>
    <Icon name={icon} size={16} />
  </IconButton>
)

function Block({ interview: i, actions, top, height, left, width }: { interview: Interview; actions: InterviewActions; top: number; height: number; left: number; width: number }) {
  const color = i.status === 'Cancelled' ? ['raise', 'status.Withdrawn'] : i.status === 'Completed' || canComplete(i) ? ['good.bg', 'status.Offer'] : ['tint.bg', 'primary.main']
  const tall = height >= 76
  const when = `${formatTimeRange(i.startsAtUtc, i.durationMinutes)}, ${MODE_LABELS[i.mode].toLowerCase()}${i.status === 'Scheduled' ? '' : `, ${i.status.toLowerCase()}`}`
  return (
    <Box
      component="article"
      sx={{ position: 'absolute', top: top + 2, height: Math.max(LOWEST_BLOCK, height) - 3, left: `${left * 100}%`, width: `calc(${width * 100}% - 4px)`, display: 'flex', justifyContent: 'space-between', gap: 1, p: '8px 10px 6px 12px', overflow: 'hidden', borderLeft: 5, borderRadius: '8px', bgcolor: color[0], borderColor: color[1] }}
    >
      <Box sx={{ minWidth: 0, fontSize: 13, lineHeight: '20px', color: 'text.secondary', '& > *': { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }}>
        <Box sx={{ fontSize: 14, color: 'text.primary' }}>
          <Link component={RouterLink} to={`/applications/${i.applicationId}`} underline="hover" sx={{ fontWeight: 600, color: 'inherit' }}>
            {i.company}
          </Link>
          , {ROUND_LABELS[i.round]}
        </Box>
        {tall && <Place interview={i} />}
        <div>{when}</div>
      </Box>
      <Box sx={{ flex: 'none', display: { xs: 'none', sm: 'block' } }}>
        <MainButton interview={i} actions={actions} />
      </Box>
    </Box>
  )
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

/** A month where a dot marks a day with an interview, a deadline or an offer to answer. */
function Month({ day, interviews, dueDays, onSelect }: { day: string; interviews: Interview[]; dueDays: string[]; onSelect: (day: string) => void }) {
  const [month, setMonth] = useState(day.slice(0, 7))
  const firstDay = `${month}-01`
  const start = addDays(firstDay, -new Date(firstDay).getUTCDay())
  const daysInMonth = Number(addDays(`${addDays(firstDay, 31).slice(0, 7)}-01`, -1).slice(8))
  const weeks = Math.ceil((new Date(firstDay).getUTCDay() + daysInMonth) / 7)
  const interviewDays = new Set(interviews.filter((i) => i.status !== 'Cancelled').map(dayOf))
  const title = new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', month: 'long', year: 'numeric' }).format(new Date(firstDay))

  return (
    <Card title={title} aside={
      <Box sx={{ display: 'flex', gap: 0.75 }}>
        <Step icon="back" label="Previous month" onClick={() => setMonth(addDays(firstDay, -1).slice(0, 7))} />
        <Step icon="forward" label="Next month" onClick={() => setMonth(addDays(firstDay, 31).slice(0, 7))} />
      </Box>
    }>
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', textAlign: 'center' }}>
        {WEEKDAYS.map((name) => (
          <Box key={name} aria-hidden="true" sx={{ pb: 0.5, fontSize: 12.5, color: 'muted' }}>
            {name}
          </Box>
        ))}
        {Array.from({ length: weeks * 7 }, (_, index) => {
          const date = addDays(start, index)
          const selected = date === day
          const hasInterview = interviewDays.has(date)
          const isDue = dueDays.includes(date)
          return (
            <ButtonBase
              key={date}
              aria-label={[formatDate(date), hasInterview && 'interview', isDue && 'deadline or offer answer'].filter(Boolean).join(', ')}
              aria-pressed={selected}
              aria-current={date === today() ? 'date' : undefined}
              onClick={() => onSelect(date)}
              sx={{ height: { xs: 42, md: 36 }, flexDirection: 'column', borderRadius: '8px', fontSize: 14, color: date.startsWith(month) ? 'text.primary' : 'muted', '&:hover': { bgcolor: 'raise' } }}
            >
              <Box component="span" sx={{ display: 'grid', placeItems: 'center', width: 26, height: 26, borderRadius: '50%', ...(date === today() && { color: 'tint.text', fontWeight: 700 }), ...(selected && { color: 'primary.contrastText', bgcolor: 'primary.main', fontWeight: 700 }) }}>
                {Number(date.slice(8))}
              </Box>
              <Box component="span" sx={{ display: 'flex', gap: '3px', height: 6, mt: '1px' }}>
                {hasInterview && <Dot color="primary.main" />}
                {isDue && <Dot color="warn.main" />}
              </Box>
            </ButtonBase>
          )
        })}
      </Box>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', columnGap: 2, mt: 1, fontSize: 13, color: 'text.secondary' }}>
        {[
          ['Interview', 'primary.main'],
          ['Deadline or offer answer', 'warn.main'],
        ].map(([text, color]) => (
          <Box key={text} component="span" sx={{ display: 'flex', alignItems: 'center', gap: 0.875 }}>
            <Dot color={color} /> {text}
          </Box>
        ))}
      </Box>
    </Card>
  )
}

const Dot = ({ color }: { color: string }) => <Box component="span" sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: color }} />
