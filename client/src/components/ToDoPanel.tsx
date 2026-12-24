import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import Link from '@mui/material/Link'
import Typography from '@mui/material/Typography'
import { useState } from 'react'
import { Link as RouterLink } from 'react-router-dom'
import { followUpsApi } from '../api/endpoints'
import type { Dashboard, ToDoItem } from '../api/types'
import { daysBetween, formatTime, formatWeekday, isClose, plural, today } from '../format'
import { ROUND_LABELS } from '../labels'
import { Icon, type IconName } from './Icon'
import { useToast } from './Toast'
import { Card, Pill } from './ui'

/** What needs attention: late, today, and the coming week. Follow-ups can be ticked off here. */
export function ToDoPanel({ toDo }: { toDo: Dashboard['toDo'] }) {
  const toast = useToast()
  // A ticked item stays in place, crossed out, so a wrong tick is easy to take back.
  const [done, setDone] = useState<string[]>([])
  const [all, setAll] = useState(false)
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

  const items = [...toDo.overdue, ...toDo.today, ...toDo.nextDays]
  const shown = all ? items : items.slice(0, SHORT)

  return (
    <Card
      title="What to do"
      icon="applications"
      aside={
        items.length > SHORT && (
          <Button size="small" aria-expanded={all} onClick={() => setAll(!all)} endIcon={<Icon name={all ? 'up' : 'right'} size={15} />} sx={{ mr: -1, color: 'tint.text' }}>
            {all ? 'Show less' : `View all ${items.length}`}
          </Button>
        )
      }
    >
      {items.length === 0 ? (
        <Typography sx={{ color: 'text.secondary' }}>Nothing to do in the next 7 days.</Typography>
      ) : (
        <Box component="ul" sx={{ m: 0, px: 1.75, py: 0, listStyle: 'none', border: 1, borderColor: 'divider', borderRadius: '12px', bgcolor: 'side' }}>
          {shown.map((item) => (
            <Row key={item.kind + item.itemId} item={item} done={isDone(item)} onTick={() => tick(item)} />
          ))}
        </Box>
      )}
      {items.length < 3 && (
        <Typography variant="body2" sx={{ mt: 1.5, color: 'muted' }}>
          Follow-ups, interviews, deadlines and offer answers show here.
        </Typography>
      )}
    </Card>
  )
}

/** So many rows show before "View all". */
const SHORT = 4

const ICONS: Record<ToDoItem['kind'], IconName> = { FollowUp: 'chat', Interview: 'interviews', Deadline: 'clock', Decision: 'offers' }

function Row({ item, done, onTick }: { item: ToDoItem; done: boolean; onTick: () => void }) {
  const title = titleOf(item)
  const days = daysBetween(today(), item.dueOn)
  // A deadline or an answer is red some days before, the rest only when it is late.
  const urgent = !done && (item.kind === 'Deadline' || item.kind === 'Decision' ? isClose(item.dueOn) : days < 0)
  return (
    <Box component="li" sx={{ display: 'flex', flexWrap: { xs: 'wrap', sm: 'nowrap' }, alignItems: 'center', gap: { xs: '6px 12px', sm: 1.5 }, py: 1.5, '& + &': { borderTop: 1, borderColor: 'divider' } }}>
      {item.kind === 'FollowUp' ? (
        <IconButton aria-label={`Done: ${title}`} aria-pressed={done} onClick={onTick} sx={{ flex: 'none', width: 44, height: 44, borderRadius: '10px', color: 'tint.text', bgcolor: 'tint.bg' }}>
          <Icon name={done ? 'done' : 'circle'} size={20} />
        </IconButton>
      ) : (
        <Box sx={{ flex: 'none', width: 44, height: 44, display: 'grid', placeItems: 'center', borderRadius: '10px', color: 'tint.text', bgcolor: 'tint.bg' }}>
          <Icon name={ICONS[item.kind]} size={20} />
        </Box>
      )}
      <Box sx={{ flex: { xs: '1 0 calc(100% - 56px)', sm: 1 }, width: 0, minWidth: 0, overflowWrap: 'anywhere' }}>
        <Link
          component={RouterLink}
          to={`/applications/${item.applicationId}`}
          underline="none"
          sx={{ fontWeight: 600, color: done ? 'muted' : 'text.primary', textDecoration: done ? 'line-through' : 'none', '&:hover': { color: 'tint.text' } }}
        >
          {title}
        </Link>
        <Typography variant="body2" sx={{ fontSize: 13, color: 'text.secondary' }}>
          {/* "Follow up with Acme" already names the company. */}
          {title.includes(item.company) ? item.role : `${item.company}, ${item.role}`}
        </Typography>
      </Box>
      <Box sx={{ flex: 'none', display: { xs: 'flex', sm: 'block' }, alignItems: 'center', gap: 1, ml: { xs: 7, sm: 0 }, textAlign: 'right' }}>
        <Pill color={urgent ? 'bad' : 'tint'}>
          <Icon name="clock" size={14} />
          {days === 0 ? 'Today' : formatWeekday(item.dueOn)}
        </Pill>
        <Typography variant="body2" sx={{ mt: 0.25, fontSize: 13, color: urgent ? 'error.main' : 'muted' }}>
          {done ? 'Done' : days < 0 ? `${plural(-days, 'day')} late` : item.startsAtUtc ? formatTime(item.startsAtUtc) : days === 0 ? 'Any time' : `${plural(days, 'day')} left`}
        </Typography>
      </Box>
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
