import { DndContext, DragOverlay, PointerSensor, pointerWithin, useDraggable, useDroppable, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import Typography from '@mui/material/Typography'
import useMediaQuery from '@mui/material/useMediaQuery'
import { useState, type ReactNode } from 'react'
import { Link as RouterLink, useSearchParams } from 'react-router-dom'
import { boardApi } from '../api/endpoints'
import type { ApplicationStatus, BoardCard, BoardColumn, RoleArea } from '../api/types'
import { compactField, RoleAreaFilter, SearchField } from '../components/filters'
import { Icon } from '../components/Icon'
import { JobCard, type CardDate } from '../components/JobCard'
import { BELOW_BAR, Page } from '../components/Page'
import { SelectField } from '../components/SelectField'
import { EmptyState, LoadError, Loading, StatusDot } from '../components/ui'
import { useMoveStatus } from '../components/useMoveStatus'
import { formatMoney, formatShort, formatWhen, isClose, localDate } from '../format'
import { ROLE_AREA_LABELS, STATUSES, canStartAs, moveTargets, type Option } from '../labels'
import { useLoad } from '../useLoad'

const SUBTITLE = 'Drag a card to move it. Click a card to open the job.'

/** Applications that are over stand as two small boxes at the end, so the open ones get the space. */
const CLOSED: ApplicationStatus[] = ['Rejected', 'Withdrawn']
const OPEN = STATUSES.filter((status) => !CLOSED.includes(status))

/** The board: one column per status. */
export function BoardPage() {
  const { data, error, reload } = useLoad(boardApi.get, [])
  if (data && !error && data.some((c) => c.count > 0)) return <Board saved={data} reload={reload} />

  return (
    <Page title="Board" subtitle={SUBTITLE}>
      {error ? (
        <LoadError message={error} onRetry={reload} />
      ) : !data ? (
        <Loading />
      ) : (
        <EmptyState
          title="Your board is empty"
          text="Every application you add becomes a card here."
          action={
            <Button component={RouterLink} to="/applications/new" variant="contained">
              Add application
            </Button>
          }
        />
      )}
    </Page>
  )
}

const SORTS: Option[] = [
  ['date', 'Deadline first'],
  ['newest', 'Newest first'],
  ['salary', 'Highest salary'],
  ['company', 'Company'],
]

/** The day something has to happen on a card, or null. */
function dueOf(card: BoardCard) {
  if (card.nextInterviewAtUtc) return localDate(new Date(card.nextInterviewAtUtc))
  if (card.status === 'Offer') return card.offer?.answer === 'Pending' ? card.offer.decideBy : null
  return card.status === 'Saved' ? card.deadlineOn : null
}

const LAST = '9999'
const COMPARE: Record<string, (a: BoardCard, b: BoardCard) => number> = {
  date: (a, b) => (dueOf(a) ?? LAST).localeCompare(dueOf(b) ?? LAST),
  newest: (a, b) => b.statusSince.localeCompare(a.statusSince),
  // Amounts in different currencies are not compared, so each currency stays together.
  salary: (a, b) => a.currency.localeCompare(b.currency) || (b.salaryMax ?? b.salaryMin ?? -1) - (a.salaryMax ?? a.salaryMin ?? -1),
  company: (a, b) => a.company.localeCompare(b.company),
}

function Board({ saved, reload }: { saved: BoardColumn[]; reload: () => Promise<void> }) {
  // The card that was just moved, shown in its new place while the server is answering.
  const [moved, setMoved] = useState<{ id: string; to: ApplicationStatus } | null>(null)
  const [dragged, setDragged] = useState<BoardCard | null>(null)
  const wide = useMediaQuery((theme) => theme.breakpoints.up('md'))

  // Search, filter, order and the opened status are in the address, so "back" from an application returns to them.
  const [params, setParams] = useSearchParams()
  const change = (name: string, value: string) =>
    setParams(
      () => {
        // From the address itself: two quick changes would otherwise undo each other.
        const next = new URLSearchParams(window.location.search)
        if (value) next.set(name, value)
        else next.delete(name)
        return next
      },
      { replace: true },
    )
  const search = (params.get('q') ?? '').toLowerCase()
  const area = (params.get('roleArea') ?? '') as RoleArea | ''
  const sort = params.get('sort') ?? 'date'
  const chosen = STATUSES.find((s) => s === params.get('status'))

  const { move, dialog } = useMoveStatus({
    onSend: (id, to) => setMoved({ id, to }),
    onChanged: () => void reload().then(() => setMoved(null)),
    onRefused: () => setMoved(null),
  })

  // A small distance first, so a click on a card or its menu is not taken for a drag.
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }))

  const found = (moved ? place(saved, moved.id, moved.to) : saved).flatMap((c) => c.cards).filter((card) => `${card.company} ${card.role} ${card.note ?? ''}`.toLowerCase().includes(search))
  const cards = found.filter((card) => !area || card.roleArea === area).sort(COMPARE[sort] ?? COMPARE.date)
  const cardsOf = (status: ApplicationStatus) => cards.filter((card) => card.status === status)

  const targets = dragged && moveTargets(dragged.status, dragged.appliedOn)
  const drop = ({ over }: DragEndEvent) => {
    setDragged(null)
    const to = over?.id as ApplicationStatus | undefined
    if (dragged && to && targets!.includes(to)) move(dragged, to)
  }

  const show = (status: ApplicationStatus) => (
    <Cards>
      {cardsOf(status).map((card) => (
        <DraggableCard key={card.id} card={card} onMove={(to) => move(card, to)} onDeleted={() => void reload()} />
      ))}
    </Cards>
  )

  // A phone has room for one status at a time.
  const phoneStatus = chosen ?? STATUSES.find((status) => cardsOf(status).length > 0) ?? 'Saved'
  // On a wide screen a closed status can be opened. Then the open ones become the small boxes.
  const opened = wide && chosen && CLOSED.includes(chosen) ? chosen : null

  const forbidden = (status: ApplicationStatus) => targets !== null && !targets.includes(status)
  const box = (status: ApplicationStatus, action: 'show' | 'back' | null) => (
    <SmallColumn key={status} status={status} count={cardsOf(status).length} forbidden={forbidden(status)} action={action && { text: action === 'show' ? 'Show' : 'Back', onClick: () => change('status', action === 'show' ? status : '') }} />
  )
  const column = (status: ApplicationStatus) => (
    <Column key={status} status={status} count={cardsOf(status).length} forbidden={forbidden(status)}>
      {show(status)}
    </Column>
  )
  const isWide = (status: ApplicationStatus) => !opened && cardsOf(status).length > 0

  const tools = (
    <Box sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 1 }}>
      <Box sx={{ display: 'flex', flexWrap: { xs: 'wrap', md: 'nowrap' }, alignItems: 'center', gap: 1 }}>
        <Box sx={{ display: 'flex', flex: { xs: '1 1 140px', md: '0 0 196px' } }}>
          <SearchField value={params.get('q') ?? ''} onSearch={(q) => change('q', q)} hint="Search jobs" label="Search company, role or note" />
        </Box>
        <SelectField hideLabel name="sort" label="Sort cards by" options={SORTS} value={sort} onChange={(e) => change('sort', e.target.value)} sx={{ ...compactField, order: { md: 1 }, flex: 'none', width: 150 }} />
        <Box sx={{ display: 'flex', flex: { xs: '1 0 100%', md: 1 }, minWidth: 0 }}>
          <RoleAreaFilter counts={countAreas(found)} value={area} onChange={(next) => change('roleArea', next)} />
        </Box>
      </Box>
      {!wide && (
        <Box role="group" aria-label="Status" sx={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 0.75 }}>
          {STATUSES.map((status) => (
            <PhoneTile key={status} status={status} count={cardsOf(status).length} selected={status === phoneStatus} onSelect={() => change('status', status)} />
          ))}
        </Box>
      )}
    </Box>
  )

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={pointerWithin}
      autoScroll={false}
      onDragStart={({ active }) => setDragged(cards.find((c) => c.id === active.id) ?? null)}
      onDragEnd={drop}
      onDragCancel={() => setDragged(null)}
    >
      <Page title="Board" subtitle={wide ? SUBTITLE : 'Tap a card to open it, or its three dots to move it.'} tools={tools}>
        {cards.length === 0 ? (
          <EmptyState
            title="No card matches"
            action={
              <Button variant="outlined" color="inherit" onClick={() => setParams({}, { replace: true })}>
                Clear filters
              </Button>
            }
          />
        ) : !wide ? (
          <Box component="section" aria-label={phoneStatus}>
            {cardsOf(phoneStatus).length === 0 ? <EmptyState title={`Nothing in ${phoneStatus}`} text="Choose another status above." /> : show(phoneStatus)}
          </Box>
        ) : (
          <Box sx={{ display: 'grid', alignItems: 'stretch', gap: '9px', gridTemplateColumns: [...OPEN.map((status) => (isWide(status) ? 'minmax(0, 1fr)' : '92px')), opened ? 'minmax(0, 1fr)' : '', '92px'].join(' ') }}>
            {OPEN.map((status) => (isWide(status) ? column(status) : <div key={status}>{box(status, opened ? 'back' : null)}</div>))}
            {opened && column(opened)}
            <Box sx={{ position: 'sticky', top: BELOW_BAR, alignSelf: 'start', display: 'grid', gap: '9px' }}>
              {CLOSED.filter((status) => status !== opened).map((status) => box(status, cardsOf(status).length === 0 ? null : 'show'))}
            </Box>
          </Box>
        )}
      </Page>
      {/* The copy that follows the pointer. */}
      <DragOverlay zIndex={1200}>{dragged && <Card card={dragged} />}</DragOverlay>
      {dialog}
    </DndContext>
  )
}

/** The columns as they will look after a move. */
function place(columns: BoardColumn[], id: string, to: ApplicationStatus): BoardColumn[] {
  return columns.map((column) => ({ ...column, cards: column.cards.map((card) => (card.id === id ? { ...card, status: to } : card)) }))
}

/** How many cards each kind of work has, in the usual order. */
const countAreas = (cards: BoardCard[]) =>
  (Object.keys(ROLE_AREA_LABELS) as RoleArea[]).map((area) => ({ area, count: cards.filter((card) => card.roleArea === area).length })).filter(({ count }) => count > 0)

const columnSx = { borderRadius: '13px', bgcolor: 'column', transition: 'opacity .15s, box-shadow .15s' } as const
const overSx = { boxShadow: 'inset 0 0 0 2px var(--mui-palette-primary-main)' } as const

interface ColumnProps {
  status: ApplicationStatus
  count: number
  /** The dragged card may not move here. */
  forbidden: boolean
}

/** A status with its cards. Its name stays in view while the cards scroll. */
function Column({ status, count, forbidden, children }: ColumnProps & { children: ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({ id: status, disabled: forbidden })
  return (
    <Box component="section" aria-label={status} ref={setNodeRef} sx={{ ...columnSx, minWidth: 0, p: '0 7px 10px', opacity: forbidden ? 0.45 : 1, ...(isOver && overSx) }}>
      <Box sx={{ position: 'sticky', top: BELOW_BAR, zIndex: 2, mx: '-7px', px: '12px', height: 44, display: 'flex', alignItems: 'center', gap: 1, borderRadius: '13px', bgcolor: 'column', ...(isOver && { bgcolor: 'transparent' }) }}>
        <StatusDot status={status} />
        <Typography variant="body2" component="h2" noWrap sx={{ fontWeight: 600 }}>
          {status}
        </Typography>
        <Box component="span" sx={{ fontSize: 13, color: 'muted' }}>
          {count}
        </Box>
        {canStartAs(status) && (
          <IconButton component={RouterLink} to={`/applications/new?status=${status}`} aria-label={`Add application to ${status}`} sx={{ ml: 'auto', mr: -0.75, width: 28, height: 28, borderRadius: '7px', color: 'text.secondary' }}>
            <Icon name="add" size={16} />
          </IconButton>
        )}
      </Box>
      {children}
    </Box>
  )
}

/** A status without cards, or one that is over: a small box that still takes a card. */
function SmallColumn({ status, count, forbidden, action }: ColumnProps & { action: { text: string; onClick: () => void } | null }) {
  const { setNodeRef, isOver } = useDroppable({ id: status, disabled: forbidden })
  return (
    <Box
      component="section"
      aria-label={status}
      ref={setNodeRef}
      sx={{ ...columnSx, position: 'sticky', top: BELOW_BAR, minHeight: 124, p: '12px 6px 8px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0.5, textAlign: 'center', opacity: forbidden ? 0.45 : 1, ...(isOver && overSx) }}
    >
      <StatusDot status={status} />
      <Typography component="h2" sx={{ fontSize: 12.5, lineHeight: '18px', fontWeight: 600 }}>
        {status}
      </Typography>
      <Box component="span" sx={{ fontSize: 15, fontWeight: 700 }}>
        {count}
      </Box>
      <Box sx={{ mt: 'auto', fontSize: 12, lineHeight: '16px', color: 'muted' }}>
        {action ? (
          <Button size="small" aria-label={`${action.text}: ${status}`} onClick={action.onClick} sx={{ minWidth: 0, height: { md: 28 }, px: 1, color: 'tint.text' }}>
            {action.text}
          </Button>
        ) : CLOSED.includes(status) ? (
          'Empty'
        ) : (
          'Drop a card here'
        )}
      </Box>
    </Box>
  )
}

/** One status on a phone. */
const PhoneTile = ({ status, count, selected, onSelect }: { status: ApplicationStatus; count: number; selected: boolean; onSelect: () => void }) => (
  <Button
    color="inherit"
    aria-pressed={selected}
    onClick={onSelect}
    sx={{ minWidth: 0, height: 46, px: 0.5, flexDirection: 'column-reverse', fontSize: 12, lineHeight: '16px', border: 1, borderColor: selected ? 'primary.main' : 'divider', color: selected ? 'tint.text' : 'text.secondary', bgcolor: selected ? 'tint.bg' : 'card' }}
  >
    <span>{status}</span>
    <Box component="span" sx={{ fontSize: 14, color: 'text.primary' }}>
      {count}
    </Box>
  </Button>
)

/** One card per row in a narrow column, more when the column is wide. */
const Cards = ({ children }: { children: ReactNode }) => (
  <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 215px), 1fr))', gap: 1 }}>{children}</Box>
)

interface CardProps {
  card: BoardCard
  onMove?: (to: ApplicationStatus) => void
  onDeleted?: () => void
}

function DraggableCard(props: CardProps) {
  const { setNodeRef, listeners, isDragging } = useDraggable({ id: props.card.id })
  return (
    <Box ref={setNodeRef} {...listeners} sx={{ minWidth: 0, opacity: isDragging ? 0.4 : 1 }}>
      <Card {...props} />
    </Box>
  )
}

const Card = ({ card, ...actions }: CardProps) => (
  <JobCard job={card} note={card.offer ? `Offer: ${formatMoney(card.offer.monthlySalary, card.offer.currency)}` : card.note} date={dateOf(card)} {...actions} />
)

/** The date that matters most now. */
function dateOf(card: BoardCard): CardDate {
  if (card.nextInterviewAtUtc) {
    const when = formatWhen(card.nextInterviewAtUtc)
    return card.nextInterviewMode === 'Phone' ? { icon: 'phone', text: `Call ${when.replace(/^T/, 't')}` } : { icon: card.nextInterviewMode === 'Online' ? 'link' : 'place', text: when }
  }
  if (card.status === 'Saved') {
    return card.deadlineOn ? { icon: 'clock', text: `Deadline ${formatShort(card.deadlineOn)}`, close: isClose(card.deadlineOn) } : { icon: 'clock', text: 'No deadline' }
  }
  if (card.status === 'Offer' && card.offer) {
    if (card.offer.answer !== 'Pending') return { icon: 'done', text: card.offer.answer }
    if (card.offer.decideBy) return { icon: 'clock', text: `Answer by ${formatShort(card.offer.decideBy)}`, close: isClose(card.offer.decideBy) }
  }
  if (card.status === 'Applied' && card.appliedOn) return { icon: 'send', text: `Applied ${formatShort(card.appliedOn)}` }
  return { icon: 'clock', text: `Since ${formatShort(card.statusSince)}` }
}
