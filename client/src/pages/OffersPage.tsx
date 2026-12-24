import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import ButtonBase from '@mui/material/ButtonBase'
import Link from '@mui/material/Link'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import Typography from '@mui/material/Typography'
import { visuallyHidden } from '@mui/utils'
import { useState, type ReactNode } from 'react'
import { Link as RouterLink, useSearchParams } from 'react-router-dom'
import { boardApi, offersApi } from '../api/endpoints'
import type { BoardCard, Offer, OfferAnswer } from '../api/types'
import { Icon } from '../components/Icon'
import { OfferDialog } from '../components/OfferDialog'
import { Page } from '../components/Page'
import { useToast } from '../components/Toast'
import { Card, cardSx, CompanyMark, EmptyState, LoadError, Loading, Pill, TextBlock } from '../components/ui'
import { daysBetween, formatDate, formatMoney, formatPay, formatShort, isClose, plural, today } from '../format'
import { BENEFITS, JOB_TYPE_LABELS, WORK_MODEL_LABELS } from '../labels'
import { useLoad } from '../useLoad'

async function load() {
  const [offers, columns] = await Promise.all([offersApi.list(), boardApi.get()])
  const cards = columns.flatMap((column) => column.cards)
  const choices = cards.filter((card) => ['Applied', 'Assessment', 'Interview', 'Offer'].includes(card.status) && !card.offer)
  // A job moved to Offer on the board is an offer too, before its salary and dates are known.
  return { offers, choices, bare: choices.filter((card) => card.status === 'Offer') }
}

/** An offer that still needs an answer. One of an application that is over does not. */
const isWaiting = (offer: Offer) => offer.answer === 'Pending' && offer.status === 'Offer'

/** All offers: the details and steps of one, and a comparison of all of them. */
export function OffersPage() {
  const { data, error, reload } = useLoad(load, [])
  const [adding, setAdding] = useState(false)
  const [params, setParams] = useSearchParams()

  const offers = data?.offers ?? []
  const bare = data?.bare ?? []
  const wanted = params.get('offer')
  const chosen = offers.find((o) => o.applicationId === wanted)
  const shownBare = chosen ? undefined : (bare.find((card) => card.id === wanted) ?? (offers.some(isWaiting) ? undefined : bare[0]))
  const shown = chosen ?? offers.find(isWaiting) ?? offers[0]
  const select = (id: string) => setParams({ offer: id }, { replace: true })
  const choice = (offer: Offer) => <Choice key={offer.applicationId} offer={offer} selected={!shownBare && offer === shown} onSelect={() => select(offer.applicationId)} />
  const addButton = (
    <Button variant="outlined" color="inherit" startIcon={<Icon name="add" />} onClick={() => setAdding(true)} sx={{ flex: 'none' }}>
      Add offer
    </Button>
  )

  return (
    <Page title="Offers" subtitle={data ? summary(offers, bare.length) : ' '}>
      {error ? (
        <LoadError message={error} onRetry={reload} />
      ) : !data ? (
        <Loading />
      ) : !shown && !shownBare ? (
        <EmptyState title="No offers yet" text="When a company makes you an offer, add its salary, dates and benefits here." action={addButton} />
      ) : (
        <Box sx={{ display: 'grid', gap: 2 }}>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 1.5 }}>
            <Box role="group" aria-label="Offers" sx={{ flex: '1 1 300px', minWidth: 0, display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 330px), 1fr))', gap: 1.5 }}>
              {offers.filter(isWaiting).map(choice)}
              {bare.map((card) => (
                <BareChoice key={card.id} card={card} selected={card === shownBare} onSelect={() => select(card.id)} />
              ))}
              {offers.filter((offer) => !isWaiting(offer)).map(choice)}
            </Box>
            {addButton}
          </Box>
          {shownBare ? (
            <BareDetails
              key={shownBare.id}
              card={shownBare}
              onSaved={() => {
                select(shownBare.id)
                return reload()
              }}
            />
          ) : (
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 1fr) 280px', lg: 'minmax(0, 1fr) 330px' }, gap: 2 }}>
              <Details
                key={shown.applicationId}
                offer={shown}
                onChanged={() => {
                  // An answered offer stays on screen; without this the next open one would take its place.
                  select(shown.applicationId)
                  return reload()
                }}
              />
              <Steps offer={shown} />
            </Box>
          )}
          {offers.length > 1 && <Comparison offers={offers} />}
        </Box>
      )}
      {adding && data && <OfferDialog choices={data.choices} offer={null} onClose={() => setAdding(false)} onSaved={reload} />}
    </Page>
  )
}

/** "2 offers to answer. The first answer is due 29 Dec." */
function summary(offers: Offer[], bare: number) {
  const waiting = offers.filter(isWaiting)
  const open = waiting.length + bare
  if (open === 0) return offers.length === 0 ? 'Compare offers and keep your answers' : `${plural(offers.length, 'offer')}, nothing to answer`
  const due = waiting.flatMap((o) => o.decideBy ?? []).sort()[0]
  return `${plural(open, 'offer')} to answer.${due ? ` The ${open === 1 ? '' : 'first '}answer is due ${formatShort(due)}.` : ''}`
}

/** "7 days to answer" */
function timeLeft(decideBy: string) {
  const days = daysBetween(today(), decideBy)
  return days < 0 ? `${plural(-days, 'day')} late` : days === 0 ? 'Answer today' : `${plural(days, 'day')} to answer`
}

const ANSWER_COLORS: Record<OfferAnswer, string> = { Pending: 'warn', Accepted: 'good', Declined: 'bad' }

/** What to call an offer: the answer, or how its application ended without one. */
const stateOf = (offer: Offer) => (offer.answer === 'Pending' && offer.status !== 'Offer' ? offer.status : offer.answer)
const colorOf = (offer: Offer) => (offer.answer === 'Pending' && offer.status !== 'Offer' ? `statusSoft.${offer.status}` : ANSWER_COLORS[offer.answer])

function ChoiceButton({ company, role, selected, onSelect, children }: { company: string; role: string; selected: boolean; onSelect: () => void; children: ReactNode }) {
  return (
    <ButtonBase
      aria-pressed={selected}
      onClick={onSelect}
      sx={{ ...cardSx, minWidth: 0, justifyContent: 'flex-start', gap: 1.5, p: '12px 15px', font: 'inherit', textAlign: 'left', ...(selected && { borderColor: 'primary.main', boxShadow: 'inset 0 0 0 1px var(--mui-palette-primary-main)' }), '&:hover': { borderColor: 'primary.main' } }}
    >
      <CompanyMark company={company} size={36} />
      <Box component="span" sx={{ flex: 1, minWidth: 0 }}>
        <Line strong>{company}</Line>
        <Line>{role}</Line>
      </Box>
      {children}
    </ButtonBase>
  )
}

/** A job in Offer without details. */
const BareChoice = ({ card, selected, onSelect }: { card: BoardCard; selected: boolean; onSelect: () => void }) => (
  <ChoiceButton company={card.company} role={card.role} selected={selected} onSelect={onSelect}>
    <Pill color="warn">Add details</Pill>
  </ChoiceButton>
)

/** What is known about an offer without details, and the way to add them. */
function BareDetails({ card, onSaved }: { card: BoardCard; onSaved: () => Promise<void> }) {
  const [adding, setAdding] = useState(false)
  const pay = formatPay(card.salaryMin, card.salaryMax, card.currency)
  return (
    <Box component="section" aria-label={card.company} sx={{ ...cardSx, minWidth: 0, p: { xs: 2, md: 2.5 }, display: 'grid', gap: 2 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minWidth: 0 }}>
        <CompanyMark company={card.company} size={44} />
        <Box sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>
          <Typography variant="h2">
            <Link component={RouterLink} to={`/applications/${card.id}`} underline="hover" sx={{ color: 'inherit' }}>
              {card.company}
            </Link>
          </Typography>
          <Typography variant="body2" sx={{ color: 'muted' }}>
            {card.role}
          </Typography>
        </Box>
      </Box>
      <Typography sx={{ maxWidth: 560, color: 'text.secondary' }}>
        In Offer since {formatDate(card.statusSince)}. Add the salary, dates and benefits to answer this offer and compare it with others.
        {pay && ` The job post said ${pay}.`}
      </Typography>
      <Box>
        <Button variant="contained" startIcon={<Icon name="add" />} onClick={() => setAdding(true)}>
          Add offer details
        </Button>
      </Box>
      {adding && <OfferDialog applicationId={card.id} offer={null} onClose={() => setAdding(false)} onSaved={onSaved} />}
    </Box>
  )
}

function Choice({ offer: o, selected, onSelect }: { offer: Offer; selected: boolean; onSelect: () => void }) {
  return (
    <ChoiceButton company={o.company} role={o.role} selected={selected} onSelect={onSelect}>
      {/* A phone has no room for the label, so an answered offer says it in the last line. */}
      <Box component="span" sx={{ display: { xs: 'none', sm: 'block' } }}>
        <Pill color={colorOf(o)}>{stateOf(o)}</Pill>
      </Box>
      <Box component="span" sx={{ flex: 'none', textAlign: 'right' }}>
        <Line strong>{formatMoney(o.monthlySalary, o.currency)}</Line>
        {isWaiting(o) ? (
          o.decideBy && <Line late={isClose(o.decideBy)}>{timeLeft(o.decideBy)}</Line>
        ) : (
          <Box component="span" sx={{ display: { sm: 'none' } }}>
            <Line>{stateOf(o)}</Line>
          </Box>
        )}
      </Box>
    </ChoiceButton>
  )
}

const Line = ({ strong, late, children }: { strong?: boolean; late?: boolean; children: ReactNode }) => (
  <Box component="span" sx={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: strong ? 14 : 13, lineHeight: '20px', fontWeight: strong ? 600 : 400, color: late ? 'error.main' : strong ? 'text.primary' : 'text.secondary' }}>
    {children}
  </Box>
)

function Details({ offer: o, onChanged }: { offer: Offer; onChanged: () => Promise<void> }) {
  const toast = useToast()
  const [editing, setEditing] = useState(false)
  const [busy, setBusy] = useState(false)

  const answer = async (value: OfferAnswer, before?: OfferAnswer) => {
    setBusy(true)
    try {
      await offersApi.answer(o.applicationId, value)
      await onChanged()
      if (before) toast(value === 'Pending' ? 'Waiting for your answer again' : `Marked as ${value.toLowerCase()}`, { label: 'Undo', onClick: () => void answer(before) })
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Something went wrong.')
    }
    setBusy(false)
  }

  const facts = [
    ['Yearly bonus', formatMoney(o.yearlyBonus, o.currency)],
    ['Total in a year', formatMoney(o.yearlyTotal, o.currency)],
    ['The job post said', formatPay(o.postedSalaryMin, o.postedSalaryMax, o.postedCurrency)],
  ].filter(([, value]) => value)
  const benefits = BENEFITS.filter(([name]) => o[name])

  return (
    <Box component="section" aria-label={o.company} sx={{ ...cardSx, minWidth: 0, p: { xs: 2, md: 2.5 }, display: 'flex', flexDirection: 'column', gap: 2 }}>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', justifyContent: 'space-between', gap: 1.5 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minWidth: 0 }}>
          <CompanyMark company={o.company} size={44} />
          <Box sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>
            <Typography variant="h2">
              <Link component={RouterLink} to={`/applications/${o.applicationId}`} underline="hover" sx={{ color: 'inherit' }}>
                {o.company}
              </Link>
            </Typography>
            <Typography variant="body2" sx={{ color: 'muted' }}>
              {[o.role, o.workModel && WORK_MODEL_LABELS[o.workModel].toLowerCase(), o.jobType && JOB_TYPE_LABELS[o.jobType].toLowerCase()].filter(Boolean).join(', ')}
            </Typography>
          </Box>
        </Box>
        <Pill color={colorOf(o)}>
          <Icon name={isWaiting(o) ? 'clock' : o.answer === 'Accepted' ? 'done' : 'circle'} size={15} />
          {isWaiting(o) ? 'Pending, waiting for your answer' : o.answeredOn ? `${o.answer} on ${formatShort(o.answeredOn)}` : stateOf(o)}
        </Pill>
      </Box>

      <Box component="dl" sx={{ m: 0, p: '16px 20px', display: 'flex', flexWrap: 'wrap', gap: '12px 56px', alignItems: 'flex-end', borderRadius: '12px', bgcolor: 'good.bg' }}>
        <Fact label="Salary per month" size={29} green>
          {formatMoney(o.monthlySalary, o.currency)}
        </Fact>
        <Fact label="Start date" size={19}>
          {o.startsOn ? formatDate(o.startsOn) : 'Not given'}
        </Fact>
        <Fact label="Answer by" size={19}>
          {o.decideBy ? formatShort(o.decideBy) : 'Not given'}
        </Fact>
      </Box>

      <Box component="dl" sx={{ m: 0, display: 'flex', flexWrap: 'wrap', gap: '10px 36px' }}>
        {facts.map(([label, value]) => (
          <div key={label}>
            <Box component="dt" sx={{ fontSize: 13, color: 'muted' }}>
              {label}
            </Box>
            <Box component="dd" sx={{ m: 0, fontWeight: 600 }}>
              {value}
            </Box>
          </div>
        ))}
      </Box>

      {benefits.length > 0 && (
        <Box component="ul" aria-label="Benefits" sx={{ m: 0, p: 0, listStyle: 'none', display: 'flex', flexWrap: 'wrap', gap: 1 }}>
          {benefits.map(([name, label]) => (
            <Box component="li" key={name} sx={{ display: 'flex', alignItems: 'center', gap: 0.75, height: 30, px: 1.25, borderRadius: '8px', fontSize: 13, fontWeight: 500, color: 'good.text', bgcolor: 'good.bg' }}>
              <Icon name="check" size={15} /> {label}
            </Box>
          ))}
        </Box>
      )}

      {(o.pros || o.cons) && (
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))' }, gap: 2, fontSize: 14 }}>
          {[
            ['Good', o.pros],
            ['Not so good', o.cons],
          ].map(
            ([label, text]) =>
              text && (
                <div key={label}>
                  <Typography variant="h3">{label}</Typography>
                  <TextBlock>{text}</TextBlock>
                </div>
              ),
          )}
        </Box>
      )}

      <Box sx={{ mt: 'auto', pt: 2, borderTop: 1, borderColor: 'divider', display: 'flex', flexWrap: 'wrap', gap: 1 }}>
        {isWaiting(o) ? (
          <>
            <Button variant="contained" disabled={busy} startIcon={<Icon name="check" />} onClick={() => answer('Accepted', 'Pending')} sx={{ color: 'card', bgcolor: 'good.main', '&:hover': { bgcolor: 'good.text' } }}>
              Accept offer
            </Button>
            <Button variant="outlined" color="inherit" disabled={busy} onClick={() => answer('Declined', 'Pending')}>
              Decline
            </Button>
          </>
        ) : (
          o.status === 'Offer' && (
            <Button variant="outlined" color="inherit" disabled={busy} onClick={() => answer('Pending', o.answer)}>
              Change answer
            </Button>
          )
        )}
        <Button variant="outlined" color="inherit" startIcon={<Icon name="edit" size={16} />} onClick={() => setEditing(true)} sx={{ ml: 'auto' }}>
          Edit
        </Button>
      </Box>
      {editing && <OfferDialog applicationId={o.applicationId} offer={o} onClose={() => setEditing(false)} onSaved={onChanged} />}
    </Box>
  )
}

const Fact = ({ label, size, green, children }: { label: string; size: number; green?: boolean; children: ReactNode }) => (
  <Box sx={{ display: 'flex', flexDirection: 'column-reverse' }}>
    <Box component="dt" sx={{ fontSize: 14, color: 'text.secondary' }}>
      {label}
    </Box>
    <Box component="dd" sx={{ m: 0, fontSize: size, lineHeight: 1.3, fontWeight: 700, color: green ? 'good.text' : 'text.primary' }}>
      {children}
    </Box>
  </Box>
)

interface Step {
  title: string
  detail: string
  state: 'done' | 'now' | 'later'
}

/** From the first status to the first day at work. */
function stepsOf(o: Offer): Step[] {
  const steps: Step[] = o.steps.filter((step) => step.status !== 'Saved').map(({ status, on }) => ({ title: status === 'Offer' ? 'Offer received' : status, detail: formatShort(on), state: 'done' }))
  if (o.answer !== 'Pending') steps.push({ title: `You ${o.answer.toLowerCase()} it`, detail: o.answeredOn ? formatShort(o.answeredOn) : '', state: 'done' })
  else if (o.status === 'Offer') steps.push({ title: 'Your answer', detail: o.decideBy ? `Due ${formatShort(o.decideBy)}, ${timeLeft(o.decideBy).replace(' to answer', ' left').replace('Answer today', 'today')}` : 'No date given', state: 'now' })
  if (o.startsOn && o.status === 'Offer' && o.answer !== 'Declined') steps.push({ title: 'First day', detail: formatDate(o.startsOn), state: 'later' })
  return steps
}

const Steps = ({ offer }: { offer: Offer }) => (
  <Card title="Offer steps" subtitle="From applying to your answer">
    <Box component="ol" sx={{ m: 0, p: 0, listStyle: 'none' }}>
      {stepsOf(offer).map(({ title, detail, state }, index) => (
        <Box
          component="li"
          key={index}
          aria-current={state === 'now' ? 'step' : undefined}
          sx={{ position: 'relative', display: 'flex', gap: 1.75, pb: 2, '&:last-child': { pb: 0 }, '&:not(:last-child)::before': { content: '""', position: 'absolute', left: 12.5, top: 27, bottom: -1, width: 3, bgcolor: state === 'done' ? 'status.Offer' : 'divider' } }}
        >
          <Box aria-hidden="true" sx={{ flex: 'none', width: 28, height: 28, display: 'grid', placeItems: 'center', borderRadius: '50%', ...(state === 'done' ? { color: 'card', bgcolor: 'good.main' } : { border: 2.5, borderColor: state === 'now' ? 'primary.main' : 'divider' }) }}>
            {state === 'done' ? <Icon name="check" size={15} /> : state === 'now' && <Box sx={{ width: 9, height: 9, borderRadius: '50%', bgcolor: 'primary.main' }} />}
          </Box>
          <Box sx={{ mt: -0.25 }}>
            <Typography variant="h3" component="div" sx={{ fontSize: 14, color: state === 'later' ? 'text.secondary' : 'text.primary' }}>
              {title}
            </Typography>
            <Typography variant="body2" sx={{ fontSize: 13, color: 'muted' }}>
              {detail}
            </Typography>
          </Box>
        </Box>
      ))}
    </Box>
  </Card>
)

function Comparison({ offers }: { offers: Offer[] }) {
  // Amounts in different currencies are never converted, so none of them can be called better.
  const sameCurrency = offers.every((o) => o.currency === offers[0].currency)
  const amount = (name: 'monthlySalary' | 'yearlyBonus' | 'yearlyTotal') => {
    const highest = Math.max(...offers.map((o) => o[name]))
    const differs = offers.some((o) => o[name] !== highest)
    return (o: Offer) => {
      const best = sameCurrency && differs && o[name] === highest
      return (
        <Box component="span" sx={best ? { fontWeight: 700, color: 'good.text' } : {}}>
          {formatMoney(o[name], o.currency)}
          {best && <span style={visuallyHidden}>, the better amount</span>}
        </Box>
      )
    }
  }

  const rows: [label: string, cell: (offer: Offer) => ReactNode][] = [
    ['Monthly salary', amount('monthlySalary')],
    ['Yearly bonus', amount('yearlyBonus')],
    ['Total in a year', amount('yearlyTotal')],
    ['Work model', (o) => (o.workModel ? WORK_MODEL_LABELS[o.workModel] : 'Not given')],
    ['Start date', (o) => (o.startsOn ? formatDate(o.startsOn) : 'Not given')],
    ['Answer by', (o) => (o.decideBy ? formatShort(o.decideBy) : 'Not given')],
    // A benefit that nobody offers tells nothing.
    ...BENEFITS.filter(([name]) => offers.some((o) => o[name])).map(([name, label]): [string, (o: Offer) => ReactNode] => [label, (o) => <YesNo value={o[name]} />]),
  ]
  // On a phone the table scrolls sideways and the first column stays in view.
  const sticky = { position: 'sticky', left: 0, zIndex: 1, bgcolor: 'card', borderRadius: '0 0 0 16px' } as const

  return (
    <Card title="Compare offers" subtitle={sameCurrency ? 'Green marks the better amount.' : 'The offers are in different currencies, so no amount is marked.'} flush>
      <Box sx={{ position: 'relative', overflowX: 'auto' }}>
        <Table sx={{ tableLayout: 'fixed', minWidth: 150 + offers.length * 150 }}>
          <TableHead>
            <TableRow>
              <TableCell sx={{ ...sticky, width: { xs: 140, md: '31%' } }}>
                <span style={visuallyHidden}>What is compared</span>
              </TableCell>
              {offers.map((o) => (
                <TableCell key={o.applicationId} sx={{ whiteSpace: 'normal', overflowWrap: 'anywhere', fontSize: 14, color: 'text.primary' }}>
                  {o.company}
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map(([label, cell]) => (
              <TableRow key={label} sx={{ '&:last-child > *': { borderBottom: 0 } }}>
                <TableCell component="th" scope="row" sx={{ ...sticky, color: 'text.secondary' }}>
                  {label}
                </TableCell>
                {offers.map((o) => (
                  <TableCell key={o.applicationId}>{cell(o)}</TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Box>
    </Card>
  )
}

const YesNo = ({ value }: { value: boolean }) =>
  value ? (
    <Box component="span" sx={{ display: 'inline-flex', verticalAlign: 'top', alignItems: 'center', gap: 1, color: 'good.text' }}>
      <Icon name="check" size={16} /> Yes
    </Box>
  ) : (
    <Box component="span" sx={{ color: 'muted' }}>
      No
    </Box>
  )
