import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Link from '@mui/material/Link'
import Typography from '@mui/material/Typography'
import useMediaQuery from '@mui/material/useMediaQuery'
import { useState } from 'react'
import { Link as RouterLink, useSearchParams } from 'react-router-dom'
import { boardApi, interviewsApi } from '../api/endpoints'
import type { BoardCard, Interview } from '../api/types'
import { Icon } from '../components/Icon'
import { InterviewMenu, MainButton, PrepButton, canComplete, roundAndRole, useInterviewActions, type InterviewActions } from '../components/interviewActions'
import { InterviewCalendar, Place, WithIcon, dayOf } from '../components/InterviewCalendar'
import { InterviewDialog } from '../components/InterviewDialog'
import { Page } from '../components/Page'
import { Stories } from '../components/Stories'
import { Card, CompanyMark, EmptyState, LoadError, Loading, Switch } from '../components/ui'
import { addDays, formatDayMonth, formatTimeRange, today } from '../format'
import { useLoad } from '../useLoad'

const VIEWS = [
  ['upcoming', 'Upcoming'],
  ['past', 'Past'],
  ['stories', 'STAR stories'],
] as const

const MODES = [
  ['list', 'List', 'applications'],
  ['calendar', 'Calendar', 'interviews'],
] as const

/** Everything the page shows: all interviews, the earliest first, and the jobs they can belong to. */
async function load() {
  const [upcoming, past, columns] = await Promise.all([interviewsApi.list('upcoming'), interviewsApi.list('past'), boardApi.get()])
  const interviews = [...upcoming, ...past].sort((a, b) => a.startsAtUtc.localeCompare(b.startsAtUtc))
  const cards = columns.flatMap((column) => column.cards)
  return {
    interviews,
    // Moved to Interview on the board, but no interview was entered.
    undated: cards.filter((card) => card.status === 'Interview' && !interviews.some((i) => i.applicationId === card.id && i.status !== 'Cancelled')),
    choices: cards.filter((card) => ['Applied', 'Assessment', 'Interview', 'Offer'].includes(card.status)),
    dueDays: cards.flatMap((card) => (card.status === 'Saved' ? (card.deadlineOn ?? []) : card.status === 'Offer' && card.offer?.answer === 'Pending' ? (card.offer.decideBy ?? []) : [])),
  }
}

/** Upcoming interviews as a list or a calendar, past ones, and the stories to tell in them. */
export function InterviewsPage() {
  const { data, error, reload } = useLoad(load, [])
  const actions = useInterviewActions(reload)
  // The day a new interview starts with, while its form is open.
  const [adding, setAdding] = useState<{ date?: string; application?: BoardCard } | null>(null)
  const [params, setParams] = useSearchParams()
  const phone = !useMediaQuery((theme) => theme.breakpoints.up('md'), { noSsr: true })
  const view = VIEWS.find(([value]) => value === params.get('view'))?.[0] ?? 'upcoming'
  const mode = MODES.find(([value]) => value === params.get('show'))?.[0] ?? (phone ? 'list' : 'calendar')

  // An interview stays under Upcoming until its result is written down.
  const upcoming = data?.interviews.filter((i) => i.status === 'Scheduled') ?? []
  const past = data?.interviews.filter((i) => i.status !== 'Scheduled').reverse() ?? []

  const tools = (
    <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 1 }}>
      <Switch label="View" options={VIEWS} value={view} onChange={(value) => setParams(value === 'upcoming' ? {} : { view: value })} />
      {view === 'upcoming' && <Switch label="Show as" options={MODES} value={mode} onChange={(value) => setParams({ show: value }, { replace: true })} />}
    </Box>
  )

  const add = (date?: string) => setAdding({ date })

  return (
    <Page title="Interviews" subtitle={data ? summary(upcoming, data.undated.length) : ' '} tools={tools}>
      {view === 'stories' ? (
        <Stories />
      ) : error ? (
        <LoadError message={error} onRetry={reload} />
      ) : !data ? (
        <Loading />
      ) : view === 'past' ? (
        past.length === 0 ? (
          <EmptyState title="No past interviews" text="An interview moves here when you mark it as completed or cancelled." />
        ) : (
          <Groups groups={groupBy(past, monthOf)} actions={actions} />
        )
      ) : (
        <>
          {data.undated.length > 0 && <Undated cards={data.undated} onAdd={(application) => setAdding({ application })} />}
          {mode === 'calendar' ? (
            <InterviewCalendar interviews={data.interviews} dueDays={data.dueDays} actions={actions} onAdd={add} />
          ) : upcoming.length === 0 ? (
            <EmptyState
              title="No upcoming interviews"
              text="Add one when a company invites you."
              action={
                <Button variant="contained" startIcon={<Icon name="add" />} onClick={() => add()}>
                  Add interview
                </Button>
              }
            />
          ) : (
            <Groups groups={groupBy(upcoming, timeOf)} actions={actions} onAdd={() => add()} />
          )}
        </>
      )}
      {adding && data && <InterviewDialog application={adding.application} choices={data.choices} date={adding.date} onClose={() => setAdding(null)} onSaved={reload} />}
      {actions.dialog}
    </Page>
  )
}

/** The part of the coming time an interview falls in. A week starts on Sunday. */
function timeOf(i: Interview) {
  const day = dayOf(i)
  const nextSunday = addDays(today(), 7 - new Date(today()).getUTCDay())
  if (day < today()) return 'Waiting for a result'
  if (day === today()) return 'Today'
  if (day < nextSunday) return 'This week'
  return day < addDays(nextSunday, 7) ? 'Next week' : 'Later'
}

const monthOf = (i: Interview) => new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', month: 'long', year: 'numeric' }).format(new Date(dayOf(i)))

function groupBy(interviews: Interview[], nameOf: (i: Interview) => string) {
  const names = [...new Set(interviews.map(nameOf))]
  return names.map((name) => ({ name, interviews: interviews.filter((i) => nameOf(i) === name) }))
}

/** "2 today, 2 more next week" */
function summary(upcoming: Interview[], undated: number) {
  const parts = groupBy(upcoming, timeOf).map(({ name, interviews }, index) => `${interviews.length}${index > 0 && name !== 'Today' ? ' more' : ''} ${name.toLowerCase()}`)
  if (undated > 0) parts.push(`${undated} without a date`)
  return parts.length === 0 ? 'No interview planned' : parts.join(', ')
}

/** Jobs in Interview that wait for a date. */
const Undated = ({ cards, onAdd }: { cards: BoardCard[]; onAdd: (card: BoardCard) => void }) => (
  <Box sx={{ mb: 2 }}>
    <Card title="Add a date" subtitle="These jobs are in Interview, but have no interview yet" flush>
      {cards.map((card) => (
        <Box key={card.id} component="article" sx={{ display: 'flex', alignItems: 'center', gap: 1.5, px: { xs: 2, md: 2.5 }, py: 1.5, borderTop: 1, borderColor: 'divider' }}>
          <CompanyMark company={card.company} size={36} />
          <Box sx={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere' }}>
            <Typography variant="h3">
              <Link component={RouterLink} to={`/applications/${card.id}`} underline="hover" sx={{ color: 'inherit' }}>
                {card.company}
              </Link>
            </Typography>
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              {card.role}
            </Typography>
          </Box>
          <Button variant="outlined" color="inherit" size="small" aria-label={`Add a date for ${card.company}`} onClick={() => onAdd(card)} sx={{ flex: 'none' }}>
            Add date
          </Button>
        </Box>
      ))}
    </Card>
  </Box>
)

const Groups = ({ groups, actions, onAdd }: { groups: { name: string; interviews: Interview[] }[]; actions: InterviewActions; onAdd?: () => void }) => (
  <Box sx={{ display: 'grid', gap: 2 }}>
    {groups.map(({ name, interviews }, index) => (
      <Card
        key={name}
        title={name}
        flush
        aside={
          index === 0 &&
          onAdd && (
            <Button size="small" variant="contained" startIcon={<Icon name="add" size={16} />} onClick={onAdd}>
              Add interview
            </Button>
          )
        }
      >
        {interviews.map((i) => (
          <Row key={i.id} interview={i} actions={actions} />
        ))}
      </Card>
    ))}
  </Box>
)

function Row({ interview: i, actions }: { interview: Interview; actions: InterviewActions }) {
  const [day, month] = formatDayMonth(dayOf(i)).split(' ')
  return (
    <Box
      component="article"
      sx={{ display: 'grid', gridTemplateColumns: { xs: 'auto minmax(0, 1fr)', md: 'auto minmax(0, 1fr) minmax(0, 260px) auto' }, alignItems: 'center', gap: { xs: 1.5, md: 2 }, px: { xs: 2, md: 2.5 }, py: 2, borderTop: 1, borderColor: 'divider' }}
    >
      <Box sx={{ width: 62, py: 0.75, borderRadius: '10px', textAlign: 'center', color: 'tint.text', bgcolor: 'tint.bg' }}>
        <Box sx={{ fontSize: 13, lineHeight: '18px' }}>{month}</Box>
        <Box sx={{ fontSize: 19, lineHeight: '24px', fontWeight: 700 }}>{day}</Box>
      </Box>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, minWidth: 0 }}>
        <Box sx={{ display: { xs: 'none', md: 'flex' } }}>
          <CompanyMark company={i.company} size={40} />
        </Box>
        <Box sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>
          <Typography variant="h3">
            <Link component={RouterLink} to={`/applications/${i.applicationId}`} underline="hover" sx={{ color: 'inherit' }}>
              {i.company}
            </Link>
          </Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            {roundAndRole(i)}
          </Typography>
        </Box>
      </Box>
      <Box sx={{ gridColumn: { xs: '1 / -1', md: 'auto' }, display: 'grid', gap: 0.5, fontSize: 14, color: 'text.secondary' }}>
        <WithIcon icon="clock">
          {formatTimeRange(i.startsAtUtc, i.durationMinutes)}
          {i.status !== 'Scheduled' && `, ${i.status.toLowerCase()}`}
        </WithIcon>
        <Place interview={i} short />
      </Box>
      <Box sx={{ gridColumn: { xs: '1 / -1', md: 'auto' }, display: 'flex', alignItems: 'center', justifyContent: { md: 'flex-end' }, gap: 1, minWidth: { md: 236 } }}>
        <MainButton interview={i} actions={actions} />
        {i.status === 'Scheduled' && !canComplete(i) && <PrepButton interview={i} actions={actions} />}
        <InterviewMenu interview={i} actions={actions} />
      </Box>
    </Box>
  )
}
