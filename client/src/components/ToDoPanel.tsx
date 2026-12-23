import Box from '@mui/material/Box'
import IconButton from '@mui/material/IconButton'
import Link from '@mui/material/Link'
import Typography from '@mui/material/Typography'
import { useState } from 'react'
import { Link as RouterLink } from 'react-router-dom'
import { followUpsApi } from '../api/endpoints'
import type { Dashboard, ToDoItem } from '../api/types'
import { daysBetween, formatTime, formatWeekday, plural, today } from '../format'
import { ROUND_LABELS } from '../labels'
import { Icon } from './Icon'
import { useToast } from './Toast'

/** What needs attention: late, today, and the coming week. Follow-ups can be ticked off here. */
export function ToDoPanel({ toDo }: { toDo: Dashboard['toDo'] }) {
  const toast = useToast()
  // A ticked item stays in place, crossed out, so a wrong tick is easy to take back.
  const [done, setDone] = useState<string[]>([])
  const isDone = (item: ToDoItem) => done.includes(item.itemId)

  const setTicked = (id: string, ticked: boolean) => setDone((current) => (ticked ? [...current, id] : current.filter((other) => other !== id)))

  const tick = async (item: ToDoItem) => {
    const ticked = !isDone(item)
    setTicked(item.itemId, ticked)
    try {
      await followUpsApi.setDone(item.itemId, ticked)
    } catch (e) {
      setTicked(item.itemId, !ticked)
      toast(e instanceof Error ? e.message : 'Something went wrong.')
    }
  }

  const groups = [
    { label: 'Overdue', items: toDo.overdue },
    { label: 'Today', items: toDo.today },
    { label: 'Next 7 days', items: toDo.nextDays },
  ].filter((group) => group.items.length > 0)

  if (groups.length === 0) {
    return <Typography sx={{ py: 3, borderTop: 1, borderColor: 'divider', color: 'text.secondary' }}>Nothing to do in the next 7 days</Typography>
  }

  return groups.map(({ label, items }) => {
    const open = items.filter((item) => !isDone(item)).length
    const late = label === 'Overdue' && open > 0
    return (
      <Box key={label} sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: '112px minmax(0, 1fr)' }, columnGap: 3, py: 0.5, borderTop: 1, borderColor: 'divider' }}>
        <Typography variant="h3" sx={{ pt: { xs: 2, sm: 2.75 }, color: late ? 'error.main' : 'text.primary' }}>
          {label}{' '}
          <Box component="span" sx={{ fontWeight: 400, color: late ? 'error.main' : 'muted' }}>
            {open}
          </Box>
        </Typography>
        <Box component="ul" sx={{ m: 0, p: 0, listStyle: 'none' }}>
          {items.map((item) => (
            <Row key={item.kind + item.itemId} item={item} late={late} done={isDone(item)} onTick={() => tick(item)} />
          ))}
        </Box>
      </Box>
    )
  })
}

function Row({ item, late, done, onTick }: { item: ToDoItem; late: boolean; done: boolean; onTick: () => void }) {
  const title = titleOf(item)
  return (
    <Box component="li" sx={{ display: 'flex', alignItems: 'center', gap: 1, minHeight: 64, py: 0.75 }}>
      {item.kind === 'FollowUp' ? (
        <IconButton aria-label={`Done: ${title}`} aria-pressed={done} onClick={onTick} sx={{ ml: -1.5, color: done ? 'primary.main' : 'muted' }}>
          <Icon name={done ? 'done' : 'circle'} />
        </IconButton>
      ) : (
        <Box sx={{ flex: 'none', width: 44, height: 44, ml: -1.5, display: 'grid', placeItems: 'center', color: 'muted' }}>
          <Icon name={item.kind === 'Interview' ? 'interviews' : item.kind === 'Decision' ? 'offers' : 'clock'} />
        </Box>
      )}
      <Box sx={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere' }}>
        <Link
          component={RouterLink}
          to={`/applications/${item.applicationId}`}
          underline="none"
          sx={{ fontWeight: 500, color: done ? 'muted' : 'text.primary', textDecoration: done ? 'line-through' : 'none', '&:hover': { color: 'primary.main' } }}
        >
          {title}
        </Link>
        <Typography variant="body2" sx={{ mt: 0.25, color: 'muted' }}>
          {/* "Follow up with Acme" already names the company. */}
          {title.includes(item.company) ? item.role : `${item.company}, ${item.role}`}
        </Typography>
      </Box>
      <Typography variant="body2" sx={{ flex: 'none', color: late && !done ? 'error.main' : 'text.secondary' }}>
        {whenOf(item)}
      </Typography>
    </Box>
  )
}

function titleOf(item: ToDoItem) {
  if (item.kind === 'Deadline') return 'Application deadline'
  if (item.kind === 'Decision') return 'Decide on the offer'
  if (item.round === null) return item.title ?? ''
  const interview = `${ROUND_LABELS[item.round]}${item.round === 'HrScreen' ? '' : ' interview'}`
  return item.dueOn < today() ? `Add the result: ${interview}` : interview
}

function whenOf(item: ToDoItem) {
  const days = daysBetween(today(), item.dueOn)
  if (days < 0) return `${plural(-days, 'day')} late`
  if (days === 0) return item.startsAtUtc ? formatTime(item.startsAtUtc) : 'Any time'
  return formatWeekday(item.dueOn)
}
