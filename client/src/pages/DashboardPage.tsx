import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { dashboardApi } from '../api/endpoints'
import type { Dashboard } from '../api/types'
import { useAuth } from '../auth/AuthContext'
import { Bar, RANGES, Ring, WeekLines, weeksIn, type Range } from '../components/charts'
import { compactField } from '../components/filters'
import { Icon, type IconName } from '../components/Icon'
import { Page } from '../components/Page'
import { SelectField } from '../components/SelectField'
import { ToDoPanel } from '../components/ToDoPanel'
import { Card, cardSx, LoadError, Loading, StatusDot } from '../components/ui'
import { daysBetween, formatDayName, formatLongDay, formatRate, plural, today } from '../format'
import { useLoad } from '../useLoad'

/** The start page: a few numbers, what to do next, and two small charts. */
export function DashboardPage() {
  const { user } = useAuth()
  const { data, error, reload } = useLoad(dashboardApi.get, [])
  return (
    <Page title={`Welcome back, ${user!.fullName.trim().split(' ')[0]}!`} tabTitle="Dashboard" subtitle={subtitle()}>
      {error ? <LoadError message={error} onRetry={reload} /> : !data ? <Loading /> : <Overview data={data} />}
    </Page>
  )
}

/** "Thursday, 24 December. Keep going and stay ahead." */
export const subtitle = () => `${formatLongDay(today())}. Keep going and stay ahead.`

/** The dashboard with its data. The home page shows it too, with example data. */
export function Overview({ data }: { data: Dashboard }) {
  const { total, active, metrics, toDo, weeks, statuses } = data
  const thisWeek = weeks[weeks.length - 1]
  if (total === 0) return <Start />

  return (
    <Box sx={{ display: 'grid', gap: 2 }}>
      <Box component="ul" aria-label="Summary" sx={{ m: 0, p: 0, listStyle: 'none', display: 'grid', gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', md: 'repeat(4, minmax(0, 1fr))' }, gap: { xs: 1.5, md: 2 } }}>
        <Tile icon="case" color="Applied" wave={0} label="Total" value={total} detail={thisWeek.added > 0 ? `${thisWeek.added} added this week` : 'None added this week'} />
        <Tile icon="send" color="Offer" wave={1} label="Submitted" value={metrics.submitted} detail={metrics.submitted === 0 ? 'None sent yet' : `${thisWeek.applied} this week`} />
        <Tile icon="chat" color="Interview" wave={2} label="Response rate" value={formatRate(metrics.responseRate)} detail={`${metrics.responded} of ${metrics.submitted}`} />
        <Tile icon="pulse" color="Assessment" wave={3} label="Active" value={active} detail={metrics.submitted === 0 ? 'After you apply' : 'Still in progress'} />
      </Box>
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 1.18fr) minmax(0, 1fr)' }, gap: 2 }}>
        <ToDoPanel toDo={toDo} />
        <Weeks weeks={weeks} />
      </Box>
      <Card title="Application status" icon="pie">
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'auto minmax(0, 1fr) 272px' }, justifyItems: { xs: 'center', md: 'stretch' }, alignItems: 'center', gap: { xs: 2.5, md: 3.5 } }}>
          <Ring label="Total" slices={statuses.map(({ status, count }) => ({ label: status, value: count, color: `status.${status}` }))} />
          <Box component="ul" sx={{ width: '100%', m: 0, p: 0, listStyle: 'none' }}>
            {statuses.map(({ status, count }) => (
              <Box component="li" key={status} sx={{ display: 'grid', gridTemplateColumns: '8px 84px 24px minmax(0, 1fr)', alignItems: 'center', gap: 1.25, height: 26, fontSize: 14 }}>
                <StatusDot status={status} />
                {status}
                <Box component="span" sx={{ fontWeight: 700, textAlign: 'right' }}>
                  {count}
                </Box>
                <Box sx={{ display: 'flex' }}>
                  <Bar percent={(count / total) * 100} color={`status.${status}`} />
                </Box>
              </Box>
            ))}
          </Box>
          <NextStep data={data} />
        </Box>
      </Card>
    </Box>
  )
}

const WAVES = [
  'M0 34C40 30 60 34 90 22S150 8 180 16 215 14 230 8V46H0z',
  'M0 36C50 34 70 32 105 20S165 18 230 6V46H0z',
  'M0 38C60 36 90 34 120 26S165 4 190 6 215 18 230 20V46H0z',
  'M0 36C40 36 70 34 110 24S150 10 180 14 210 12 230 6V46H0z',
]

/** One number with its icon, over a soft wave. The wave is only decoration. */
const Tile = ({ icon, color, wave, label, value, detail }: { icon: IconName; color: 'Applied' | 'Offer' | 'Interview' | 'Assessment'; wave: number; label: string; value: ReactNode; detail: string }) => (
  <Box component="li" sx={{ ...cardSx, position: 'relative', overflow: 'hidden', p: { xs: '14px 14px 30px', md: '16px 10px 32px 14px' }, display: 'flex', flexDirection: { xs: 'column', lg: 'row' }, alignItems: { lg: 'center' }, gap: { xs: 1, lg: 1.5 } }}>
    <Box component="svg" aria-hidden="true" viewBox="0 0 230 46" preserveAspectRatio="none" sx={{ position: 'absolute', left: 0, bottom: 0, width: '100%', height: 30, color: `status.${color}`, opacity: 0.13 }}>
      <path d={WAVES[wave]} fill="currentColor" />
    </Box>
    <Box component="span" sx={{ position: 'relative', flex: 'none', display: 'grid', placeItems: 'center', width: 48, height: 48, borderRadius: '12px', color: `status.${color}`, bgcolor: `statusSoft.${color}.bg` }}>
      <Icon name={icon} size={23} />
    </Box>
    <Box sx={{ position: 'relative', minWidth: 0 }}>
      <Box sx={{ fontSize: 14, lineHeight: '20px', color: 'text.secondary' }}>{label}</Box>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', columnGap: 1 }}>
        <Box component="span" sx={{ fontSize: 26, lineHeight: '32px', fontWeight: 700 }}>
          {value}
        </Box>
        <Box component="span" sx={{ fontSize: 13, color: 'text.secondary' }}>
          {detail}
        </Box>
      </Box>
    </Box>
  </Box>
)

function Weeks({ weeks }: Pick<Dashboard, 'weeks'>) {
  const [range, setRange] = useState<Range>('8w')
  return (
    <Card title="Applications per week" icon="insights" aside={<SelectField hideLabel name="weeks" label="Weeks to show" options={RANGES} value={range} onChange={(e) => setRange(e.target.value as Range)} sx={{ ...compactField, width: 142 }} />}>
      <WeekLines
        title="Applications per week"
        weeks={weeksIn(weeks, range)}
        series={[
          { label: 'Added', of: (week) => week.added, color: 'first', filled: true },
          { label: 'Applied', of: (week) => week.applied, color: 'third', dashed: true },
        ]}
      />
    </Card>
  )
}

/** The one thing to do now, in a blue panel. */
function NextStep({ data: { statuses, metrics, toDo } }: { data: Dashboard }) {
  const saved = statuses.find((row) => row.status === 'Saved')!.count
  const deadline = [...toDo.today, ...toDo.nextDays].find((item) => item.kind === 'Deadline')
  // Next Monday is "Monday", a week from now would be unclear.
  const before = deadline ? (deadline.dueOn === today() ? 'today' : daysBetween(today(), deadline.dueOn) < 7 ? `before ${formatDayName(deadline.dueOn)}’s deadline` : null) : null
  const first = metrics.submitted === 0 ? 'your first one' : 'the next one'
  const [title, text, button, to] =
    saved > 0
      ? [`${plural(saved, 'saved job')} ${saved === 1 ? 'is' : 'are'} waiting`, before ? `Send ${first} ${before}.` : `Pick one and send ${first}.`, 'See saved jobs', '/applications?status=Saved']
      : ['No saved jobs left', 'Add the next job you want to apply for.', 'Add application', '/applications/new']

  return (
    <Box sx={{ alignSelf: 'stretch', width: '100%', p: 2, borderRadius: '14px', bgcolor: 'tint.bg', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
      <Paper />
      <Typography variant="h3" sx={{ mt: 1 }}>
        {title}
      </Typography>
      <Typography variant="body2" sx={{ mt: 0.25, mb: 1.5, color: 'text.secondary' }}>
        {text}
      </Typography>
      <Button component={Link} to={to} size="small" variant="contained">
        {button}
      </Button>
    </Box>
  )
}

const Paper = () => (
  <svg width="82" height="65" viewBox="0 0 96 76" aria-hidden="true">
    <path d="M4 74V38a28 28 0 0 1 56 0v36z" fill="#8fb1f5" opacity="0.4" />
    <rect x="34" y="8" width="44" height="58" rx="6" fill="#fff" stroke="#3b82f6" strokeWidth="3" transform="rotate(-5 56 37)" />
    <path d="M43 24h10M43 34h26M43 43h20" stroke="#93b8f8" strokeWidth="4" strokeLinecap="round" />
    <circle cx="70" cy="50" r="11" fill="#e6eeff" stroke="#1d4fd0" strokeWidth="4" />
    <path d="M78 59l10 10" stroke="#1d4fd0" strokeWidth="6" strokeLinecap="round" />
  </svg>
)

/** What a new account sees instead of zeros. */
const Start = () => (
  <Box component="section" sx={{ ...cardSx, px: 2.5, py: 6, display: 'grid', justifyItems: 'center', gap: 1, textAlign: 'center' }}>
    <Paper />
    <Typography variant="h2">Add your first job</Typography>
    <Typography sx={{ mb: 1.5, maxWidth: 380, color: 'text.secondary' }}>Save one you want to apply for, or one you already sent. Your numbers and next steps show here.</Typography>
    <Button component={Link} to="/applications/new" variant="contained">
      Add application
    </Button>
  </Box>
)
