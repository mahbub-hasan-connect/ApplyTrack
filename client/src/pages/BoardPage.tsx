import { DndContext, DragOverlay, PointerSensor, pointerWithin, useDraggable, useDroppable, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Link from '@mui/material/Link'
import Typography from '@mui/material/Typography'
import { useState } from 'react'
import { Link as RouterLink } from 'react-router-dom'
import { boardApi } from '../api/endpoints'
import type { ApplicationStatus, BoardCard, BoardColumn } from '../api/types'
import { MoveToMenu } from '../components/MoveToMenu'
import { Page } from '../components/Page'
import { EmptyState, LoadError, Loading, StatusDot } from '../components/ui'
import { useMoveStatus } from '../components/useMoveStatus'
import { daysBetween, formatDayMonth, plural, today } from '../format'
import { SOURCE_LABELS, WORK_MODEL_LABELS, moveTargets } from '../labels'
import { useLoad } from '../useLoad'

/** The Kanban board: drag a card to another column, or use its "Move to" menu. */
export function BoardPage() {
  const { data, error, reload } = useLoad(boardApi.get, [])
  return (
    <Page title="Board">
      {error ? (
        <LoadError message={error} onRetry={reload} />
      ) : !data ? (
        <Loading />
      ) : data.every((c) => c.count === 0) ? (
        <EmptyState
          title="Your board is empty"
          text="Every application you add becomes a card here."
          action={
            <Button component={RouterLink} to="/applications/new" variant="contained">
              Add application
            </Button>
          }
        />
      ) : (
        <Board saved={data} reload={reload} />
      )}
    </Page>
  )
}

function Board({ saved, reload }: { saved: BoardColumn[]; reload: () => Promise<void> }) {
  // The card that was just dropped, shown in its new column while the server is answering.
  const [moved, setMoved] = useState<{ id: string; to: ApplicationStatus } | null>(null)
  const [dragged, setDragged] = useState<BoardCard | null>(null)
  // On a phone only one column is visible.
  const [shown, setShown] = useState<ApplicationStatus>(() => saved.find((c) => c.count > 0)!.status)

  const { move, dialog } = useMoveStatus({
    onSend: (id, to) => setMoved({ id, to }),
    onChanged: () => void reload().then(() => setMoved(null)),
    onRefused: () => setMoved(null),
  })

  // A small distance first, so a click on the link or the menu is not taken for a drag.
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }))

  const columns = moved ? place(saved, moved.id, moved.to) : saved
  const targets = dragged && [dragged.status, ...moveTargets(dragged.status, dragged.appliedOn)]

  const drop = ({ over }: DragEndEvent) => {
    setDragged(null)
    const to = over?.id as ApplicationStatus | undefined
    if (dragged && to && to !== dragged.status && targets!.includes(to)) move(dragged, to)
  }

  return (
    <>
      <Box role="group" aria-label="Status" sx={{ display: { xs: 'flex', md: 'none' }, gap: 0.5, mx: -2.5, px: 2.5, mb: 2, overflowX: 'auto', scrollbarWidth: 'none' }}>
        {columns.map((column) => (
          <Button
            key={column.status}
            color="inherit"
            aria-pressed={column.status === shown}
            onClick={() => setShown(column.status)}
            sx={{ flex: 'none', fontWeight: 400, color: column.status === shown ? 'text.primary' : 'text.secondary', bgcolor: column.status === shown ? 'raise' : 'transparent' }}
          >
            {column.status} {column.cards.length}
          </Button>
        ))}
      </Box>

      <DndContext
        sensors={sensors}
        collisionDetection={pointerWithin}
        onDragStart={({ active }) => setDragged(columns.flatMap((c) => c.cards).find((c) => c.id === active.id) ?? null)}
        onDragEnd={drop}
        onDragCancel={() => setDragged(null)}
      >
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(7, minmax(136px, 1fr))' },
            gap: 1.5,
            borderTop: 1,
            borderColor: 'divider',
            pt: 2.5,
            pb: 1,
            overflowX: { md: 'auto' },
          }}
        >
          {columns.map((column) => (
            <Column key={column.status} column={column} shown={column.status === shown} forbidden={targets !== null && !targets.includes(column.status)} onMove={move} />
          ))}
        </Box>
        {/* The copy that follows the pointer. */}
        <DragOverlay>{dragged && <CardBox card={dragged} />}</DragOverlay>
      </DndContext>
      {dialog}
    </>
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

interface ColumnProps {
  column: BoardColumn
  shown: boolean
  forbidden: boolean
  onMove: (card: BoardCard, to: ApplicationStatus) => void
}

function Column({ column, shown, forbidden, onMove }: ColumnProps) {
  const { setNodeRef, isOver } = useDroppable({ id: column.status, disabled: forbidden })
  return (
    <Box
      component="section"
      ref={setNodeRef}
      aria-label={column.status}
      sx={{
        display: { xs: shown ? 'flex' : 'none', md: 'flex' },
        flexDirection: 'column',
        gap: 1,
        minHeight: { xs: 240, md: 560 },
        borderRadius: 1,
        opacity: forbidden ? 0.35 : 1,
        outline: isOver ? '2px solid' : 'none',
        outlineColor: 'primary.main',
        outlineOffset: 4,
        transition: 'opacity .15s',
      }}
    >
      <Typography variant="h3" component="h2" sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
        <StatusDot status={column.status} />
        {column.status}
        <Box component="span" sx={{ fontWeight: 400, color: 'muted' }}>
          {column.cards.length}
        </Box>
      </Typography>
      {column.cards.map((card) => (
        <DraggableCard key={card.id} card={card} onMove={onMove} />
      ))}
      {column.cards.length === 0 && (
        <Typography variant="body2" sx={{ display: { md: 'none' }, color: 'muted' }}>
          No applications here
        </Typography>
      )}
    </Box>
  )
}

function DraggableCard({ card, onMove }: { card: BoardCard; onMove: ColumnProps['onMove'] }) {
  const { setNodeRef, listeners, isDragging } = useDraggable({ id: card.id })
  return (
    <Box ref={setNodeRef} {...listeners} sx={{ opacity: isDragging ? 0.4 : 1, cursor: 'grab' }}>
      <CardBox card={card} onMove={onMove} />
    </Box>
  )
}

function CardBox({ card, onMove }: { card: BoardCard; onMove?: ColumnProps['onMove'] }) {
  return (
    <Box component="article" sx={{ p: '12px 12px 4px', border: 1, borderColor: 'divider', borderRadius: 1, bgcolor: 'background.default', overflowWrap: 'anywhere' }}>
      <Link
        component={RouterLink}
        to={`/applications/${card.id}`}
        draggable={false}
        underline="none"
        sx={{ fontWeight: 500, color: 'text.primary', '&:hover': { color: 'primary.main' } }}
      >
        {card.company}
      </Link>
      <Typography variant="body2" sx={{ mt: 0.25, color: 'text.secondary' }}>
        {card.role}
      </Typography>
      <Typography sx={{ mt: 1, fontSize: 13, lineHeight: '18px', color: 'muted' }}>
        {[card.workModel && WORK_MODEL_LABELS[card.workModel], SOURCE_LABELS[card.source]].filter(Boolean).join(', ')}
        <br />
        {nearestDate(card)}
      </Typography>
      <MoveToMenu item={card} onMove={(to) => onMove?.(card, to)} sx={{ ml: -1, px: 1, fontSize: 14, fontWeight: 400, color: 'text.secondary' }} />
    </Box>
  )
}

/** The date that matters most now: the deadline while saved, otherwise how long ago it was sent. */
function nearestDate(card: BoardCard) {
  if (card.status === 'Saved' && card.deadlineOn) return `Deadline ${formatDayMonth(card.deadlineOn)}`
  if (!card.appliedOn) return 'Not applied'
  const days = daysBetween(card.appliedOn, today())
  return days === 0 ? 'Applied today' : `Applied ${plural(days, 'day')} ago`
}
