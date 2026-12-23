import Box from '@mui/material/Box'
import Link from '@mui/material/Link'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import Typography from '@mui/material/Typography'
import { useState, type ReactNode } from 'react'
import { Link as RouterLink } from 'react-router-dom'
import { dashboardApi } from '../api/endpoints'
import type { ApplicationStatus, Insights, Metrics } from '../api/types'
import { Bar, RANGES, Ring, WeekLines, weeksIn, type Range, type Slice } from '../components/charts'
import { Icon, type IconName } from '../components/Icon'
import { Page } from '../components/Page'
import { Card, cardSx, EmptyState, LoadError, Loading, Switch } from '../components/ui'
import { formatRate, plural } from '../format'
import { SOURCE_LABELS } from '../labels'
import { useLoad } from '../useLoad'

/** How often applications get an answer, how they end, and which source works best. */
export function InsightsPage() {
  const { data, error, reload } = useLoad(dashboardApi.insights, [])
  return (
    <Page title="Insights" subtitle="How your job search is going. A rejection counts as an answer.">
      {error ? (
        <LoadError message={error} onRetry={reload} />
      ) : !data ? (
        <Loading />
      ) : data.overall.submitted === 0 ? (
        <EmptyState title="No numbers yet" text="They appear when you move your first application to Applied." />
      ) : (
        <Numbers data={data} />
      )}
    </Page>
  )
}

const IN_PROGRESS: ApplicationStatus[] = ['Applied', 'Assessment', 'Interview', 'Offer']
const columns = (count: number) => ({ xs: 'minmax(0, 1fr)', md: `repeat(${count}, minmax(0, 1fr))` })

function Numbers({ data }: { data: Insights }) {
  const { total, overall: o, weeks, statuses, sources } = data
  const [range, setRange] = useState<Range>('8w')
  const count = (status: ApplicationStatus) => statuses.find((row) => row.status === status)!.count
  const active = IN_PROGRESS.reduce((sum, status) => sum + count(status), 0)
  const [lastWeek, thisWeek] = weeks.slice(-2)
  const of = (number: number) => `${number} of ${o.submitted} sent`

  return (
    <Box sx={{ display: 'grid', gap: 2 }}>
      <Box component="ul" aria-label="Summary" sx={{ m: 0, p: 0, listStyle: 'none', display: 'grid', gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', sm: 'repeat(3, minmax(0, 1fr))', lg: 'repeat(6, minmax(0, 1fr))' }, gap: 1.5 }}>
        <Tile icon="case" color="Applied" label="Total" value={total} detail={total === o.submitted ? 'All sent' : `${total - o.submitted} not sent yet`} />
        <Tile icon="chat" color="Offer" label="Response rate" value={formatRate(o.responseRate)} detail={of(o.responded)} />
        <Tile icon="interviews" color="Interview" label="Interview rate" value={formatRate(o.interviewRate)} detail={of(o.interviewed)} />
        <Tile icon="pulse" color="Assessment" label="Active" value={active} detail="Still in progress" />
        <Tile icon="offers" color="Offer" label="Offers" value={o.offered} detail={`${formatRate(o.offerRate)} of ${o.submitted} sent`} />
        <Tile icon="send" color="Applied" label="Sent this week" value={thisWeek.applied} detail={`${lastWeek.applied} last week`} />
      </Box>

      <Takeaways data={data} />

      <Card title="Applications and answers per week" aside={<Switch label="Weeks to show" options={RANGES} value={range} onChange={setRange} />}>
        <WeekLines
          title="Applications and answers per week"
          weeks={weeksIn(weeks, range)}
          height={250}
          series={[
            { label: 'Applied', of: (week) => week.applied, color: 'first', filled: true },
            { label: 'Answers', of: (week) => week.answered, color: 'second' },
            { label: 'Interviews', of: (week) => week.interviewed, color: 'third', dashed: true },
          ]}
        />
      </Card>

      <Box sx={{ display: 'grid', gridTemplateColumns: columns(2), gap: 2 }}>
        <Card title="Active applications" subtitle={`${active} still in progress`}>
          <Box component="ul" sx={{ m: 0, p: 0, listStyle: 'none', display: 'grid', gap: 2 }}>
            {IN_PROGRESS.map((status) => {
              const percent = active === 0 ? 0 : (count(status) / active) * 100
              return (
                <Box component="li" key={status} sx={{ display: 'grid', gridTemplateColumns: '64px minmax(0, 1fr)', alignItems: 'center', gap: 1 }}>
                  <Box component="span" sx={{ fontSize: 17, fontWeight: 700 }}>
                    {formatRate(percent)}
                  </Box>
                  <div>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5, fontSize: 14 }}>
                      {status} <strong>{count(status)}</strong>
                    </Box>
                    <Box sx={{ display: 'flex' }}>
                      <Bar percent={percent} color={`status.${status}`} />
                    </Box>
                  </div>
                </Box>
              )
            })}
          </Box>
        </Card>
        <Closed data={data} rejected={count('Rejected')} withdrawn={count('Withdrawn')} />
      </Box>

      <Card title="Which source works best" flush>
        <SourceTable sources={sources} />
        <SourceCards sources={sources} />
      </Card>
    </Box>
  )
}

const Tile = ({ icon, color, label, value, detail }: { icon: IconName; color: ApplicationStatus; label: string; value: ReactNode; detail: string }) => (
  <Box component="li" sx={{ ...cardSx, p: '14px 14px 14px' }}>
    <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 0.5, fontSize: 14, color: 'text.secondary' }}>
      {label}
      <Box component="span" sx={{ display: 'flex', color: `status.${color}` }}>
        <Icon name={icon} />
      </Box>
    </Box>
    <Box sx={{ mt: 0.5, fontSize: 26, lineHeight: '34px', fontWeight: 700 }}>{value}</Box>
    <Box sx={{ fontSize: 13, color: 'text.secondary' }}>{detail}</Box>
  </Box>
)

/** The numbers in plain sentences. A sentence without enough data behind it is left out. */
function Takeaways({ data: { overall: o, sources, usualDaysToAnswer: days } }: { data: Insights }) {
  const best = [...sources].sort((a, b) => (b.metrics.responseRate ?? 0) - (a.metrics.responseRate ?? 0) || b.metrics.submitted - a.metrics.submitted)[0]
  const lines: ReactNode[] = [
    <>
      You sent <strong>{o.submitted}</strong> {o.submitted === 1 ? 'application' : 'applications'} and got <strong>{o.responded}</strong> {o.responded === 1 ? 'answer' : 'answers'}.
    </>,
    <>
      <strong>
        {o.interviewed} of {o.submitted}
      </strong>{' '}
      applications reached an interview.
    </>,
    sources.length > 1 && best.metrics.responded > 0 && (
      <>
        {SOURCE_LABELS[best.source]} works best:{' '}
        <strong>
          {best.metrics.responded} of {best.metrics.submitted}
        </strong>{' '}
        got an answer.
      </>
    ),
    days !== null && (
      <>
        An answer usually takes about <strong>{plural(days, 'day')}</strong>.
      </>
    ),
  ].filter(Boolean)

  return (
    <Box component="section" aria-label="Key takeaways" sx={{ p: { xs: 2, md: 2.5 }, borderRadius: '16px', border: 1, borderColor: 'divider', bgcolor: 'color-mix(in srgb, var(--mui-palette-tint-bg) 45%, var(--mui-palette-card))' }}>
      <Typography variant="h2">Key takeaways</Typography>
      <Box component="ul" sx={{ m: 0, mt: 1.25, p: 0, listStyle: 'none', display: 'grid', gridTemplateColumns: columns(2), gap: '10px 24px', fontSize: 14 }}>
        {lines.map((line, index) => (
          <Box component="li" key={index} sx={{ display: 'flex', gap: 1.25 }}>
            <Box component="span" sx={{ display: 'flex', mt: '1px', color: 'primary.main' }}>
              <Icon name="done" />
            </Box>
            <span>{line}</span>
          </Box>
        ))}
      </Box>
    </Box>
  )
}

function Closed({ data: { rejectedAfterInterview: after, waiting }, rejected, withdrawn }: { data: Insights; rejected: number; withdrawn: number }) {
  const slices: Slice[] = [
    { label: 'Rejected before an interview', value: rejected - after, color: 'status.Rejected' },
    { label: 'Rejected after an interview', value: after, color: 'color-mix(in srgb, var(--mui-palette-status-Rejected) 45%, var(--mui-palette-card))' },
    { label: 'You withdrew', value: withdrawn, color: 'status.Withdrawn' },
  ]
  const closed = rejected + withdrawn
  return (
    <Card title="Closed applications" subtitle={closed === 0 ? 'None closed yet' : `${closed} closed, by how they ended`}>
      {closed > 0 && (
        <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', gap: 2.5 }}>
          <Ring slices={slices} label="Closed" />
          <Box component="ul" sx={{ flex: '1 1 200px', m: 0, p: 0, listStyle: 'none', display: 'grid', gap: 1.25, fontSize: 14 }}>
            {slices.map(({ label, value, color }) => (
              <Box component="li" key={label} sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
                <Box component="span" sx={{ width: 11, height: 11, borderRadius: '3px', bgcolor: color }} />
                <Box component="span" sx={{ flex: 1 }}>
                  {label}
                </Box>
                <strong>{value}</strong>
              </Box>
            ))}
          </Box>
        </Box>
      )}
      {waiting.length > 0 && (
        <Box sx={{ mt: 2, p: '10px 14px', display: 'flex', alignItems: 'center', gap: 1.25, borderRadius: '10px', fontSize: 14, color: 'warn.text', bgcolor: 'warn.bg' }}>
          <Icon name="clock" />
          <Box component="span" sx={{ flex: 1 }}>
            {waiting.length} sent more than 14 days ago with no answer
          </Box>
          <Link component={RouterLink} to={waiting.length === 1 ? `/applications/${waiting[0]}` : '/applications?status=Applied&sort=applied&dir=asc'} underline="hover" sx={{ flex: 'none', fontWeight: 600, color: 'inherit' }}>
            {waiting.length === 1 ? 'See it' : 'See them'}
          </Link>
        </Box>
      )}
    </Card>
  )
}

const SourceTable = ({ sources }: Pick<Insights, 'sources'>) => (
  <Table sx={{ display: { xs: 'none', md: 'table' }, tableLayout: 'fixed' }}>
    <TableHead>
      <TableRow>
        <TableCell sx={{ width: '21%' }}>Source</TableCell>
        <TableCell sx={{ width: '10%' }}>Sent</TableCell>
        <TableCell sx={{ width: '12%' }}>Answered</TableCell>
        <TableCell sx={{ width: '12%' }}>Interviews</TableCell>
        <TableCell sx={{ width: '10%' }}>Offers</TableCell>
        <TableCell>Response rate</TableCell>
      </TableRow>
    </TableHead>
    <TableBody>
      {sources.map(({ source, metrics: m }) => (
        <TableRow key={source} sx={{ '&:last-child > *': { borderBottom: 0 } }}>
          <TableCell component="th" scope="row" sx={{ fontWeight: 600 }}>
            {SOURCE_LABELS[source]}
          </TableCell>
          <TableCell>{m.submitted}</TableCell>
          <TableCell>{m.responded}</TableCell>
          <TableCell>{m.interviewed}</TableCell>
          <TableCell>{m.offered}</TableCell>
          <TableCell>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <Bar percent={m.responseRate ?? 0} />
              <Box component="span" sx={{ width: 52, textAlign: 'right' }}>
                {formatRate(m.responseRate)}
              </Box>
            </Box>
          </TableCell>
        </TableRow>
      ))}
    </TableBody>
  </Table>
)

const inWords = (m: Metrics) => `${m.responded} of ${m.submitted} answered, ${plural(m.interviewed, 'interview')}, ${plural(m.offered, 'offer')}`

/** The same rows for a phone, where six columns do not fit. */
const SourceCards = ({ sources }: Pick<Insights, 'sources'>) => (
  <Box component="ul" sx={{ display: { md: 'none' }, m: 0, p: 0, listStyle: 'none' }}>
    {sources.map(({ source, metrics: m }) => (
      <Box component="li" key={source} sx={{ p: 2, borderTop: 1, borderColor: 'divider' }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
          <Box component="span" sx={{ fontWeight: 600 }}>
            {SOURCE_LABELS[source]}
          </Box>
          {formatRate(m.responseRate)}
        </Box>
        <Box sx={{ display: 'flex', my: 1.25 }}>
          <Bar percent={m.responseRate ?? 0} />
        </Box>
        <Typography variant="body2" sx={{ color: 'muted' }}>
          {inWords(m)}
        </Typography>
      </Box>
    ))}
  </Box>
)
