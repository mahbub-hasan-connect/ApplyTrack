import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Link from '@mui/material/Link'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import Typography from '@mui/material/Typography'
import { visuallyHidden } from '@mui/utils'
import { useState, type ReactNode } from 'react'
import { Link as RouterLink } from 'react-router-dom'
import { offersApi } from '../api/endpoints'
import type { Offer } from '../api/types'
import { CheckField } from '../components/CheckField'
import { Icon } from '../components/Icon'
import { Page } from '../components/Page'
import { cardPadding, cardSx, EmptyState, LoadError, Loading, TextBlock } from '../components/ui'
import { formatDate, formatMoney } from '../format'
import { BENEFITS } from '../labels'
import { useLoad } from '../useLoad'

const MAX_COMPARED = 3

/** All offers, and a comparison of two or three of them. */
export function OffersPage() {
  const { data, error, reload } = useLoad(offersApi.list, [])
  return (
    <Page title="Offers">
      <Box sx={{ maxWidth: 880 }}>
        {error ? (
          <LoadError message={error} onRetry={reload} />
        ) : !data ? (
          <Loading />
        ) : data.length === 0 ? (
          <EmptyState
            title="No offers yet"
            text="Move an application to Offer, then open it and choose Add offer."
            action={
              <Button component={RouterLink} to="/applications" variant="outlined" color="inherit">
                Go to applications
              </Button>
            }
          />
        ) : (
          <Comparison offers={data} />
        )}
      </Box>
    </Page>
  )
}

function Comparison({ offers }: { offers: Offer[] }) {
  const [ticked, setTicked] = useState(() => offers.slice(0, 2).map((o) => o.applicationId))
  const chosen = offers.filter((o) => ticked.includes(o.applicationId))

  return (
    <>
      <Box role="group" aria-label="Offers to compare" sx={{ display: 'flex', flexWrap: 'wrap', gap: '0 32px', pb: 1.5 }}>
        {offers.map((o) => {
          const isTicked = ticked.includes(o.applicationId)
          return (
            <CheckField
              key={o.applicationId}
              label={`${o.company}, ${o.role}`}
              checked={isTicked}
              disabled={!isTicked && ticked.length === MAX_COMPARED}
              onChange={(checked) => setTicked(checked ? [...ticked, o.applicationId] : ticked.filter((id) => id !== o.applicationId))}
            />
          )
        })}
      </Box>
      {chosen.length >= 2 ? (
        <ComparisonTable offers={chosen} />
      ) : (
        <Box sx={{ ...cardSx, p: cardPadding }}>
          {offers.length === 1 && <OnlyOffer offer={offers[0]} />}
          <Typography sx={{ color: 'text.secondary' }}>{offers.length === 1 ? 'Add a second offer to compare them' : 'Tick 2 or 3 offers to compare'}</Typography>
        </Box>
      )}
    </>
  )
}

const OnlyOffer = ({ offer }: { offer: Offer }) => (
  <Typography sx={{ mb: 1 }}>
    <Link component={RouterLink} to={`/applications/${offer.applicationId}`} underline="always">
      {offer.company}
    </Link>
    : {formatMoney(offer.yearlyTotal, offer.currency)} a year
    {offer.decideBy && `, decide by ${formatDate(offer.decideBy)}`}
  </Typography>
)

function ComparisonTable({ offers }: { offers: Offer[] }) {
  // Amounts in different currencies are never converted, so they cannot be ranked.
  const sameCurrency = offers.every((o) => o.currency === offers[0].currency)
  const highest = Math.max(...offers.map((o) => o.yearlyTotal))
  const allEqual = offers.every((o) => o.yearlyTotal === highest)
  const isHighest = (o: Offer) => sameCurrency && !allEqual && o.yearlyTotal === highest

  const rows: [label: string, cell: (offer: Offer) => ReactNode][] = [
    ['Monthly salary', (o) => formatMoney(o.monthlySalary, o.currency)],
    ['Yearly bonus', (o) => formatMoney(o.yearlyBonus, o.currency)],
    [
      'Yearly total',
      (o) => (
        <>
          <Box component="span" sx={{ fontWeight: isHighest(o) ? 600 : 400 }}>
            {formatMoney(o.yearlyTotal, o.currency)}
          </Box>
          {isHighest(o) && (
            <Typography variant="body2" sx={{ mt: 0.25, color: 'text.secondary' }}>
              Highest
            </Typography>
          )}
        </>
      ),
    ],
    ['Start date', (o) => (o.startsOn ? formatDate(o.startsOn) : '–')],
    ['Decide by', (o) => (o.decideBy ? formatDate(o.decideBy) : '–')],
    ...BENEFITS.map(([name, label]): [string, (o: Offer) => ReactNode] => [label, (o) => <YesNo value={o[name]} />]),
    ['Pros', (o) => (o.pros ? <TextBlock>{o.pros}</TextBlock> : '–')],
    ['Cons', (o) => (o.cons ? <TextBlock>{o.cons}</TextBlock> : '–')],
  ]
  // On a phone the table scrolls sideways and the first column stays in view.
  const sticky = { position: 'sticky', left: 0, zIndex: 1, bgcolor: 'background.paper' } as const

  return (
    <>
      {!sameCurrency && <Typography sx={{ mb: 2, color: 'text.secondary' }}>Different currencies, not compared</Typography>}
      <Box sx={{ ...cardSx, px: { xs: 2, md: 3 }, py: 1 }}>
        <Box sx={{ overflowX: 'auto' }}>
          <Table sx={{ tableLayout: 'fixed', minWidth: 160 + offers.length * 160 }}>
            <TableHead>
              <TableRow>
                <TableCell sx={{ ...sticky, width: { xs: 132, md: '26%' } }}>
                  <span style={visuallyHidden}>What is compared</span>
                </TableCell>
                {offers.map((o) => (
                  <TableCell key={o.applicationId} sx={{ verticalAlign: 'top' }}>
                    <Link component={RouterLink} to={`/applications/${o.applicationId}`} underline="none" sx={{ fontSize: 15, fontWeight: 500, color: 'text.primary', '&:hover': { color: 'primary.main' } }}>
                      {o.company}
                    </Link>
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.map(([label, cell]) => (
                <TableRow key={label}>
                  <TableCell component="th" scope="row" sx={{ ...sticky, color: 'text.secondary', verticalAlign: 'top' }}>
                    {label}
                  </TableCell>
                  {offers.map((o) => (
                    <TableCell key={o.applicationId} sx={{ verticalAlign: 'top', overflowWrap: 'anywhere' }}>
                      {cell(o)}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Box>
      </Box>
    </>
  )
}

const YesNo = ({ value }: { value: boolean }) => (
  <Box component="span" sx={{ position: 'relative' }}>
    {value ? <Icon name="check" /> : <span aria-hidden="true">–</span>}
    <span style={visuallyHidden}>{value ? 'Yes' : 'No'}</span>
  </Box>
)
