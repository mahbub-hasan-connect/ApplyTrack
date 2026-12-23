import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import { visuallyHidden } from '@mui/utils'
import { Link } from 'react-router-dom'
import { dashboardApi } from '../api/endpoints'
import type { Dashboard } from '../api/types'
import { Bar, Figure, Figures } from '../components/figures'
import { Page } from '../components/Page'
import { ToDoPanel } from '../components/ToDoPanel'
import { cardPadding, cardSx, LoadError, Loading } from '../components/ui'
import { formatDayMonth, formatLongDay, formatRate, plural, today } from '../format'
import { useLoad } from '../useLoad'

/** The start page: a few numbers, what to do, and two small charts. */
export function DashboardPage() {
  const { data, error, reload } = useLoad(dashboardApi.get, [])
  return (
    <Page title={formatLongDay(today())} tabTitle="Dashboard">
      {error ? <LoadError message={error} onRetry={reload} /> : !data ? <Loading /> : data.total === 0 ? <FirstVisit /> : <Overview data={data} />}
    </Page>
  )
}

const FirstVisit = () => (
  <Box sx={{ ...cardSx, px: 3, py: { xs: 8, md: 12 }, display: 'grid', justifyItems: 'center', textAlign: 'center' }}>
    <Typography variant="h2" sx={{ fontSize: 22, lineHeight: '28px' }}>
      Add your first application
    </Typography>
    <Typography sx={{ mt: 1.5, mb: 3, maxWidth: 420, color: 'text.secondary' }}>
      Save a job you want to apply for, or one you already sent. What to do next will show up here.
    </Typography>
    <Button component={Link} to="/applications/new" variant="contained">
      Add application
    </Button>
  </Box>
)

const Overview = ({ data: { total, active, metrics, toDo, weeks, statuses } }: { data: Dashboard }) => (
  <>
    <Figures label="Summary">
      {[
        <Figure key="total" icon="briefcase" label="Total" value={total} />,
        <Figure key="submitted" icon="send" color="status.Assessment" label="Submitted" value={metrics.submitted} />,
        <Figure key="rate" icon="insights" color="status.Offer" label="Response rate" value={formatRate(metrics.responseRate)} detail={`${metrics.responded} of ${metrics.submitted}`} />,
        <Figure key="active" icon="clock" color="status.Interview" label="Active" value={active} />,
      ]}
    </Figures>
    <Box sx={{ pt: 2, display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 7fr) minmax(0, 4fr)' }, gap: 2, alignItems: 'start' }}>
      <Box component="section" sx={{ ...cardSx, p: cardPadding }}>
        <Typography variant="h2" sx={{ mb: 1 }}>
          What to do
        </Typography>
        <ToDoPanel toDo={toDo} />
      </Box>
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(2, minmax(0, 1fr))', lg: 'minmax(0, 1fr)' }, gap: 2 }}>
        <WeekChart weeks={weeks} />
        <StatusChart statuses={statuses} />
      </Box>
    </Box>
  </>
)

const CHART_HEIGHT = 132
const LABEL_SPACE = 28

function WeekChart({ weeks }: { weeks: Dashboard['weeks'] }) {
  const highest = Math.max(1, ...weeks.map((week) => week.count))
  return (
    <Box component="section" sx={{ ...cardSx, p: cardPadding }}>
      <Box sx={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 1.5 }}>
        <Typography variant="h2">Applications per week</Typography>
        <Typography variant="body2" sx={{ color: 'muted' }}>
          Last {weeks.length} weeks
        </Typography>
      </Box>
      <Box component="ul" sx={{ m: 0, mt: 2, p: 0, listStyle: 'none', display: 'grid', gridTemplateColumns: `repeat(${weeks.length}, minmax(0, 1fr))` }}>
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
                  <Box sx={{ width: 20, height: (count / highest) * (CHART_HEIGHT - LABEL_SPACE), borderRadius: '6px 6px 0 0', bgcolor: thisWeek ? 'primary.main' : 'bar' }} />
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
    </Box>
  )
}

function StatusChart({ statuses }: { statuses: Dashboard['statuses'] }) {
  const highest = Math.max(1, ...statuses.map((row) => row.count))
  return (
    <Box component="section" sx={{ ...cardSx, p: cardPadding }}>
      <Typography variant="h2" sx={{ mb: 1.5 }}>
        By status
      </Typography>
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
    </Box>
  )
}
