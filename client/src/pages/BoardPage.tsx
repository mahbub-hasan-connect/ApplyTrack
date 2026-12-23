import { DndContext, DragOverlay, PointerSensor, pointerWithin, useDraggable, useDroppable, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Link from '@mui/material/Link'
import Typography from '@mui/material/Typography'
import { useState } from 'react'
import { Link as RouterLink, useSearchParams } from 'react-router-dom'
import { boardApi } from '../api/endpoints'
import type { ApplicationStatus, BoardCard, BoardColumn } from '../api/types'
import { MoveToMenu } from '../components/MoveToMenu'
import { Page } from '../components/Page'
import { CARD_SHADOW, CompanyMark, EmptyState, LoadError, Loading, StatusDot } from '../components/ui'
import { useMoveStatus } from '../components/useMoveStatus'
import { daysBetween, formatDayMonth, formatWhen, plural, today } from '../format'
import { SOURCE_LABELS, STATUSES, WORK_MODEL_LABELS, moveTargets } from '../labels'
import { useLoad } from '../useLoad'

/** The board: every status in the bar at the top, and the cards of the chosen one below it. */
export function BoardPage() {
  const { data, error, reload } = useLoad(boardApi.get, [])
  if (data && !error && data.some((c) => c.count > 0)) return <Board saved={data} reload={reload} />

  return (
    <Page title="Board">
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

function Board({ saved, reload }: { saved: BoardColumn[]; reload: () => Promise<void> }) {
  // The card that was just moved, shown in its new place while the server is answering.
  const [moved, setMoved] = useState<{ id: string; to: ApplicationStatus } | null>(null)
  const [dragged, setDragged] = useState<BoardCard | null>(null)

  // The chosen status is in the address, so "back" from an application returns to it.
  const [params, setParams] = useSearchParams()
  const [first] = useState(() => saved.find((c) => c.count > 0)!.status)
  const shown = STATUSES.find((s) => s === params.get('status')) ?? first

  const { move, dialog } = useMoveStatus({
    onSend: (id, to) => setMoved({ id, to }),
    onChanged: () => void reload().then(() => setMoved(null)),
    onRefused: () => setMoved(null),
  })

  // A small distance first, so a click on a card or its menu is not taken for a drag.
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }))

  const columns = moved ? place(saved, moved.id, moved.to) : saved
  const cards = columns.find((c) => c.status === shown)!.cards
  const targets = dragged && moveTargets(dragged.status, dragged.appliedOn)

  const drop = ({ over }: DragEndEvent) => {
    setDragged(null)
    const to = over?.id as ApplicationStatus | undefined
    if (dragged && to && targets!.includes(to)) move(dragged, to)
  }

  const statusBar = (
    <Box role="group" aria-label="Status" sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(4, minmax(0, 1fr))', md: 'repeat(7, minmax(0, 1fr))' }, gap: { xs: 0.75, md: 1 } }}>
      {columns.map((column) => (
        <StatusTile
          key={column.status}
          status={column.status}
          count={column.cards.length}
          selected={column.status === shown}
          forbidden={targets !== null && !targets.includes(column.status)}
          onSelect={() => setParams({ status: column.status }, { replace: true })}
        />
      ))}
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
      <Page title="Board" tools={statusBar}>
        <Box component="section" aria-label={shown}>
          {cards.length === 0 ? (
            <EmptyState title={`Nothing in ${shown}`} text="Choose another status above, or move a card here." />
          ) : (
            <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 264px), 1fr))', gap: 2 }}>
              {cards.map((card) => (
                <DraggableCard key={card.id} card={card} onMove={move} />
              ))}
            </Box>
          )}
        </Box>
      </Page>
      {/* The copy that follows the pointer. */}
      <DragOverlay zIndex={1200}>{dragged && <CardBox card={dragged} />}</DragOverlay>
      {dialog}
    </DndContext>
  )
}

/** The columns as they will look after a move. */
function place(columns: BoardColumn[], id: string, to: ApplicationStatus): BoardColumn[] {
  const card = columns.flatMap((c) => c.cards).find((c) => c.id === id)
  if (!card || card.status === to) return columns
  return columns.map((column) => ({
    ...column,
    cards: column.status === to ? [{ ...card, status: to }, ...column.cards] : column.cards.filter((c) => c.id !== id),
  }))
}

interface TileProps {
  status: ApplicationStatus
  count: number
  selected: boolean
  forbidden: boolean
  onSelect: () => void
}

/** One status in the bar: a click shows its cards, and a card can be dropped on it. */
function StatusTile({ status, count, selected, forbidden, onSelect }: TileProps) {
  const { setNodeRef, isOver } = useDroppable({ id: status, disabled: forbidden })
  return (
    <Button
      ref={setNodeRef}
      color="inherit"
      aria-pressed={selected}
      onClick={onSelect}
      sx={{
        minWidth: 0,
        height: { xs: 48, md: 52 },
        px: { xs: 0.5, md: 1.25 },
        flexDirection: { xs: 'column-reverse', md: 'row' },
        gap: { xs: 0, md: 1 },
        fontSize: { xs: 12, md: 14 },
        lineHeight: { xs: '16px', md: '20px' },
        border: 1,
        borderColor: selected ? `status.${status}` : 'divider',
        bgcolor: selected || isOver ? `color-mix(in srgb, var(--mui-palette-status-${status}) ${isOver ? 24 : 10}%, var(--mui-palette-background-default))` : 'background.default',
        color: selected ? 'text.primary' : 'text.secondary',
        boxShadow: selected ? `inset 0 -3px 0 var(--mui-palette-status-${status})` : 'none',
        opacity: forbidden ? 0.35 : 1,
        transition: 'opacity .15s, background-color .15s',
        '&:hover': { bgcolor: 'raise' },
      }}
    >
      <Box component="span" sx={{ display: { xs: 'none', md: 'flex' } }}>
        <StatusDot status={status} />
      </Box>
      <span>{status}</span>
      <Box component="span" sx={{ ml: { md: 'auto' }, fontSize: 15, fontWeight: 600, color: 'text.primary' }}>
        {count}
      </Box>
    </Button>
  )
}

type OnMove = (card: BoardCard, to: ApplicationStatus) => void

function DraggableCard({ card, onMove }: { card: BoardCard; onMove: OnMove }) {
  const { setNodeRef, listeners, isDragging } = useDraggable({ id: card.id })
  return (
    <Box ref={setNodeRef} {...listeners} sx={{ display: 'grid', opacity: isDragging ? 0.4 : 1 }}>
      <CardBox card={card} onMove={onMove} />
    </Box>
  )
}

/** A card. Its link covers the whole card, so a click anywhere opens the application; only "Move to" lies above it. */
function CardBox({ card, onMove }: { card: BoardCard; onMove?: OnMove }) {
  return (
    <Box
      component="article"
      sx={{
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        p: '16px 16px 8px',
        border: 1,
        borderColor: 'divider',
        borderRadius: '14px',
        bgcolor: 'card',
        boxShadow: CARD_SHADOW,
        overflowWrap: 'anywhere',
        transition: 'border-color .15s',
        '&:hover': { borderColor: 'primary.main' },
      }}
    >
      <Box sx={{ display: 'flex', gap: 1.5, mb: 1.5 }}>
        <CompanyMark company={card.company} status={card.status} />
        <Box sx={{ minWidth: 0 }}>
          <Link
            component={RouterLink}
            to={`/applications/${card.id}`}
            draggable={false}
            underline="none"
            sx={{ fontWeight: 500, color: 'text.primary', '&::after': { content: '""', position: 'absolute', inset: 0, borderRadius: '14px' }, '&:focus-visible': { outline: 'none' }, '&:focus-visible::after': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: 2 } }}
          >
            {card.company}
          </Link>
          <Typography variant="body2" sx={{ mt: 0.25, color: 'text.secondary' }}>
            {card.role}
          </Typography>
        </Box>
      </Box>
      <Box sx={{ mt: 'auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
        <Typography sx={{ minWidth: 0, fontSize: 13, lineHeight: '18px', color: 'muted' }}>
          {nearestDate(card)}
          <br />
          {[card.workModel && WORK_MODEL_LABELS[card.workModel], SOURCE_LABELS[card.source]].filter(Boolean).join(', ')}
        </Typography>
        <MoveToMenu item={card} onMove={(to) => onMove?.(card, to)} sx={{ position: 'relative', flex: 'none', mr: -1, px: 1, fontSize: 14, fontWeight: 400, color: 'text.secondary' }} />
      </Box>
    </Box>
  )
}

/** The date that matters most now: the next interview, the deadline while saved, otherwise how long ago it was sent. */
function nearestDate(card: BoardCard) {
  if (card.nextInterviewAtUtc) return `Interview ${formatWhen(card.nextInterviewAtUtc).replace(/^T/, 't')}`
  if (card.status === 'Saved' && card.deadlineOn) return `Deadline ${formatDayMonth(card.deadlineOn)}`
  if (!card.appliedOn) return 'Not applied'
  const days = daysBetween(card.appliedOn, today())
  return days === 0 ? 'Applied today' : `Applied ${plural(days, 'day')} ago`
}
