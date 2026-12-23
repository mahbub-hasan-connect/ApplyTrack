import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import MuiLink from '@mui/material/Link'
import Typography from '@mui/material/Typography'
import { visuallyHidden } from '@mui/utils'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { dashboardApi } from '../api/endpoints'
import type { Dashboard, RecentApplication } from '../api/types'
import { useAuth } from '../auth/AuthContext'
import { Bar } from '../components/figures'
import { IconCircle, type IconName } from '../components/Icon'
import { Page } from '../components/Page'
import { ToDoPanel } from '../components/ToDoPanel'
import { CARD_SHADOW, CompanyMark, LoadError, Loading, StatusLabel } from '../components/ui'
import { formatDayMonth, formatLongDay, formatRate, plural, today } from '../format'
import { useLoad } from '../useLoad'

/** The start page: a welcome with the next step, a few numbers, the latest applications, what to do, and two small charts. */
export function DashboardPage() {
  const { user } = useAuth()
  const { data, error, reload } = useLoad(dashboardApi.get, [])
  return (
    <Page title="Dashboard" onCanvas>
      {error ? <LoadError message={error} onRetry={reload} /> : !data ? <Loading /> : <Overview data={data} name={user!.fullName} />}
    </Page>
  )
}

/** The dashboard with its data. The home page shows it too, with example data. */
export function Overview({ data, name }: { data: Dashboard; name: string }) {
  const { total, active, metrics, toDo, weeks, statuses, recent } = data
  const saved = statuses.find((row) => row.status === 'Saved')!.count
  const open = toDo.overdue.length + toDo.today.length + toDo.nextDays.length

  return (
    <Box sx={{ display: 'grid', gap: 2.5 }}>
      <Welcome data={data} name={name} saved={saved} />
      {total > 0 && (
        <>
          <Box component="ul" aria-label="Summary" sx={{ m: 0, p: 0, listStyle: 'none', display: 'grid', gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', md: 'repeat(4, minmax(0, 1fr))' }, gap: { xs: 1.5, md: 2.5 } }}>
            <Tile icon="applications" color="primary.main" label="Total" value={total} detail={`${saved} saved`} />
            <Tile icon="right" color="status.Assessment" label="Submitted" value={metrics.submitted} detail={`${active} active`} />
            <Tile icon="bars" color="status.Offer" label="Response rate" value={formatRate(metrics.responseRate)} detail={metrics.submitted === 0 ? 'After you apply' : `${metrics.responded} of ${metrics.submitted}`} />
            <Tile icon="bell" color="status.Interview" label="To do" value={open} detail={toDo.overdue.length > 0 ? `${toDo.overdue.length} overdue` : 'Next 7 days'} />
          </Box>
          <Columns>
            <Card title="Recent applications" aside={<MuiLink component={Link} to="/applications">View all</MuiLink>}>
              <Recent items={recent} />
            </Card>
            <Card title="What to do">
              <ToDoPanel toDo={toDo} />
            </Card>
          </Columns>
          <Columns>
            {metrics.submitted > 0 ? (
              <WeekChart weeks={weeks} />
            ) : (
              <Card title="Applications per week">
                <Box sx={{ display: 'grid', justifyItems: 'center', gap: 1.5, py: 3, textAlign: 'center' }}>
                  <IconCircle name="insights" size={56} />
                  <Typography sx={{ maxWidth: 260, color: 'text.secondary' }}>Your weekly chart starts when you move the first job to Applied.</Typography>
                </Box>
              </Card>
            )}
            <StatusChart statuses={statuses} />
          </Columns>
        </>
      )}
    </Box>
  )
}

const Columns = ({ children }: { children: ReactNode }) => (
  <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(2, minmax(0, 1fr))' }, gap: 2.5 }}>{children}</Box>
)

/** Says hello and names the one thing to do next. */
function Welcome({ data: { total, metrics, toDo }, name, saved }: { data: Dashboard; name: string; saved: number }) {
  const due = toDo.overdue.length + toDo.today.length
  const [text, button, to] =
    total === 0
      ? ['Add a job you want to apply for, or one you already sent.', 'Add application', '/applications/new']
      : due > 0
        ? [`${plural(due, 'thing')} ${due === 1 ? 'needs' : 'need'} your attention today.`, 'Open the board', '/board']
        : metrics.submitted === 0 && saved > 0
          ? [`${plural(saved, 'saved job')}, none sent yet. Pick one and apply.`, 'See saved jobs', '/board?status=Saved']
          : ['Nothing is due today.', 'Open the board', '/board']

  return (
    <Box component="section" aria-label="Welcome" sx={{ position: 'relative', overflow: 'hidden', borderRadius: '18px', px: { xs: 2.5, md: 3.5 }, py: { xs: 2.5, md: 3 }, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 2, color: 'welcome.text', background: 'linear-gradient(115deg, var(--mui-palette-welcome-from), var(--mui-palette-welcome-to))' }}>
      {[{ width: 220, height: 220, right: -50, top: -120 }, { width: 150, height: 150, right: 130, bottom: -110 }].map((place) => (
        <Box key={place.width} aria-hidden="true" sx={{ position: 'absolute', borderRadius: '50%', bgcolor: 'currentColor', opacity: 0.07, ...place }} />
      ))}
      <Box sx={{ position: 'relative', flex: '1 1 260px', minWidth: 0, overflowWrap: 'anywhere' }}>
        <Typography variant="body2">{formatLongDay(today())}</Typography>
        <Typography variant="h2" sx={{ mt: 0.5, fontSize: { xs: 22, md: 26 }, lineHeight: '32px', fontWeight: 600 }}>
          Hello, {name.split(' ')[0]}
        </Typography>
        <Typography sx={{ mt: 0.5 }}>{text}</Typography>
      </Box>
      <Button component={Link} to={to} sx={{ position: 'relative', px: 2.25, color: 'welcome.from', bgcolor: 'welcome.text', '&:hover': { bgcolor: 'welcome.text', opacity: 0.9 }, '&:focus-visible': { outlineColor: 'currentColor', outlineOffset: -5 } }}>
        {button}
      </Button>
    </Box>
  )
}

const cardSx = { bgcolor: 'card', border: 1, borderColor: 'divider', borderRadius: '16px', boxShadow: CARD_SHADOW } as const

/** One number with its icon. */
const Tile = ({ icon, color, label, value, detail }: { icon: IconName; color: string; label: string; value: ReactNode; detail: string }) => (
  <Box component="li" sx={{ ...cardSx, p: { xs: 1.75, md: 2 }, display: 'flex', flexDirection: { xs: 'column', lg: 'row' }, alignItems: { lg: 'center' }, gap: 1.5 }}>
    <IconCircle name={icon} color={color} />
    <div>
      <Box sx={{ fontSize: 14, color: 'text.secondary' }}>
        {label}
      </Box>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', columnGap: 1 }}>
        <Box component="span" sx={{ fontSize: 26, lineHeight: '34px', fontWeight: 600 }}>
          {value}
        </Box>
        <Box component="span" sx={{ fontSize: 13, color: 'muted' }}>
          {detail}
        </Box>
      </Box>
    </div>
  </Box>
)

const Card = ({ title, aside, children }: { title: string; aside?: ReactNode; children: ReactNode }) => (
  <Box component="section" sx={{ ...cardSx, minWidth: 0, p: { xs: 2, md: 2.5 } }}>
    <Box sx={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 1.5, mb: 1.5 }}>
      <Typography variant="h2">{title}</Typography>
      <Typography variant="body2" component="span" sx={{ flex: 'none', color: 'muted' }}>
        {aside}
      </Typography>
    </Box>
    {children}
  </Box>
)

const Recent = ({ items }: { items: RecentApplication[] }) => (
  <Box component="ul" sx={{ m: 0, p: 0, listStyle: 'none' }}>
    {items.map((item) => (
      <Box component="li" key={item.id} sx={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 1.5, py: 1.25, '& + &': { borderTop: 1, borderColor: 'divider' } }}>
        <CompanyMark company={item.company} status={item.status} />
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <MuiLink component={Link} to={`/applications/${item.id}`} underline="none" noWrap sx={{ display: 'block', fontWeight: 500, color: 'text.primary', '&:hover': { color: 'primary.main' }, '&::after': { content: '""', position: 'absolute', inset: 0 } }}>
            {item.company}
          </MuiLink>
          <Typography variant="body2" noWrap sx={{ color: 'muted' }}>
            {item.role}
          </Typography>
        </Box>
        <Typography variant="body2" component="div" sx={{ flex: 'none', textAlign: 'right' }}>
          <StatusLabel status={item.status} />
          <Box sx={{ color: 'muted', fontSize: 13 }}>{dateOf(item)}</Box>
        </Typography>
      </Box>
    ))}
  </Box>
)

function dateOf({ appliedOn, deadlineOn }: RecentApplication) {
  if (appliedOn) return `Applied ${formatDayMonth(appliedOn)}`
  return deadlineOn ? `Deadline ${formatDayMonth(deadlineOn)}` : 'No deadline'
}

const CHART_HEIGHT = 132
const LABEL_SPACE = 28

function WeekChart({ weeks }: { weeks: Dashboard['weeks'] }) {
  const highest = Math.max(1, ...weeks.map((week) => week.count))
  return (
    <Card title="Applications per week" aside={`Last ${weeks.length} weeks`}>
      <Box component="ul" sx={{ m: 0, p: 0, listStyle: 'none', display: 'grid', gridTemplateColumns: `repeat(${weeks.length}, minmax(0, 1fr))` }}>
        {weeks.map(({ startsOn, count }, index) => {
          const thisWeek = index === weeks.length - 1
          const [day, month] = formatDayMonth(startsOn).split(' ')
          return (
            <Box component="li" key={startsOn} sx={{ textAlign: 'center', color: thisWeek ? 'text.primary' : 'muted' }}>
              <span style={visuallyHidden}>
                {thisWeek ? 'This week' : `Week of ${day} ${month}`}: {plural(count, 'application')}
              </span>
              <Box aria-hidden="true">
                <Box sx={{ height: CHART_HEIGHT, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', alignItems: 'center', gap: 0.75, fontSize: 13, borderBottom: 1, borderColor: 'divider' }}>
                  {count}
                  <Box sx={{ width: 20, height: (count / highest) * (CHART_HEIGHT - LABEL_SPACE), borderRadius: '4px 4px 0 0', bgcolor: thisWeek ? 'primary.main' : 'bar' }} />
                </Box>
                <Box sx={{ mt: 1, fontSize: 12, lineHeight: '16px' }}>
                  {day}
                  <br />
                  {month}
                </Box>
              </Box>
            </Box>
          )
        })}
      </Box>
    </Card>
  )
}

function StatusChart({ statuses }: { statuses: Dashboard['statuses'] }) {
  const highest = Math.max(1, ...statuses.map((row) => row.count))
  return (
    <Card title="By status">
      <Box component="ul" sx={{ m: 0, p: 0, listStyle: 'none' }}>
        {statuses.map(({ status, count }) => (
          <Box component="li" key={status} sx={{ display: 'grid', gridTemplateColumns: '96px minmax(0, 1fr) minmax(16px, auto)', alignItems: 'center', gap: 1.5, height: 32 }}>
            <Box component="span" sx={{ color: 'text.secondary' }}>
              {status}
            </Box>
            <Bar percent={(count / highest) * 100} color={`status.${status}`} />
            <Box component="span" sx={{ textAlign: 'right' }}>
              {count}
            </Box>
          </Box>
        ))}
      </Box>
    </Card>
  )
}
