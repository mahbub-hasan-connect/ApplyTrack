import Box from '@mui/material/Box'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import Typography from '@mui/material/Typography'
import { dashboardApi } from '../api/endpoints'
import type { Insights, Metrics } from '../api/types'
import { Bar, Figure, Figures } from '../components/figures'
import { Page } from '../components/Page'
import { cardPadding, cardSx, EmptyState, LoadError, Loading } from '../components/ui'
import { formatRate } from '../format'
import { SOURCE_LABELS } from '../labels'
import { useLoad } from '../useLoad'

/** How often applications get an answer, and which source works best. */
export function InsightsPage() {
  const { data, error, reload } = useLoad(dashboardApi.insights, [])
  return (
    <Page title="Insights">
      <Box sx={{ maxWidth: 1000 }}>
        {error ? (
          <LoadError message={error} onRetry={reload} />
        ) : !data ? (
          <Loading />
        ) : data.overall.submitted === 0 ? (
          <EmptyState title="No numbers yet" text="They appear after your first submitted application." />
        ) : (
          <Numbers {...data} />
        )}
      </Box>
    </Page>
  )
}

const Numbers = ({ overall: o, sources }: Insights) => (
  <>
    <Typography sx={{ mb: 3, color: 'text.secondary' }}>Rejections count as responses.</Typography>
    <Figures label="Rates" stack>
      {[
        <Figure key="response" icon="insights" label="Response rate" value={formatRate(o.responseRate)} detail={`${o.responded} of ${o.submitted}`} />,
        <Figure key="interview" icon="interviews" color="status.Interview" label="Interview rate" value={formatRate(o.interviewRate)} detail={`${o.interviewed} of ${o.submitted}`} />,
        <Figure key="offer" icon="offers" color="status.Offer" label="Offer rate" value={formatRate(o.offerRate)} detail={`${o.offered} of ${o.submitted}`} />,
      ]}
    </Figures>
    <Box component="section" sx={{ ...cardSx, p: cardPadding, mt: 2 }}>
      <Typography variant="h2" sx={{ mb: 1 }}>
        By source
      </Typography>
      <SourceTable sources={sources} />
      <SourceCards sources={sources} />
    </Box>
  </>
)

const SourceTable = ({ sources }: Pick<Insights, 'sources'>) => (
  <Table sx={{ display: { xs: 'none', md: 'table' }, tableLayout: 'fixed' }}>
    <TableHead>
      <TableRow>
        <TableCell sx={{ width: '20%' }}>Source</TableCell>
        <TableCell sx={{ width: '13%' }}>Submitted</TableCell>
        <TableCell sx={{ width: '13%' }}>Responded</TableCell>
        <TableCell sx={{ width: '13%' }}>Interviewed</TableCell>
        <TableCell sx={{ width: '11%' }}>Offered</TableCell>
        <TableCell sx={{ width: '30%' }}>Response rate</TableCell>
      </TableRow>
    </TableHead>
    <TableBody>
      {sources.map(({ source, metrics: m }) => (
        <TableRow key={source}>
          <TableCell component="th" scope="row" sx={{ fontWeight: 500 }}>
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

const inWords = (m: Metrics) => `${m.responded} of ${m.submitted} responded, ${m.interviewed} interviewed, ${m.offered} offered`

/** The same rows for a phone, where six columns do not fit. */
const SourceCards = ({ sources }: Pick<Insights, 'sources'>) => (
  <Box component="ul" sx={{ display: { md: 'none' }, m: 0, mt: 1.5, p: 0, listStyle: 'none' }}>
    {sources.map(({ source, metrics: m }) => (
      <Box component="li" key={source} sx={{ py: 2, borderTop: 1, borderColor: 'divider' }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
          <Box component="span" sx={{ fontWeight: 500 }}>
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
