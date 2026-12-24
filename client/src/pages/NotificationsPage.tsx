import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { Notification } from '../api/types'
import { Icon, type IconName } from '../components/Icon'
import { Page } from '../components/Page'
import { useToast } from '../components/Toast'
import { Card, EmptyState, LoadError, Loading, Switch } from '../components/ui'
import { addDays, daysBetween, formatDay, formatDayMonth, formatShort, formatTime, localDate, plural, today } from '../format'
import { ROUND_LABELS, isUsualFollowUp } from '../labels'
import { useNotifications } from '../notifications'

/** Reminders of the last 30 days. */
export function NotificationsPage() {
  const { items, error, unread, reload, markRead } = useNotifications()
  const toast = useToast()
  const [show, setShow] = useState<'all' | 'unread'>('all')
  const read = (keys: string[]) => void markRead(keys).catch((e: Error) => toast(e.message))

  const shown = items?.filter((n) => show === 'all' || !n.isRead) ?? []
  const yesterday = addDays(today(), -1)
  const groups = [
    ['Today', shown.filter((n) => dayOf(n) >= today())],
    ['Yesterday', shown.filter((n) => dayOf(n) === yesterday)],
    ['Earlier', shown.filter((n) => dayOf(n) < yesterday)],
  ] as const

  return (
    <Page
      title="Notifications"
      subtitle="Reminders made from the dates you entered"
      tools={
        <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
          <Switch
            label="Which notifications"
            value={show}
            onChange={setShow}
            options={[
              ['all', 'All'],
              ['unread', unread > 0 ? `Unread ${unread}` : 'Unread'],
            ]}
          />
          <Box sx={{ display: 'flex', gap: 1 }}>
            <Button size="small" variant="outlined" color="inherit" startIcon={<Icon name="check" size={16} />} disabled={unread === 0} onClick={() => read(items!.filter((n) => !n.isRead).map((n) => n.key))}>
              Mark all read
            </Button>
            <Button size="small" variant="outlined" color="inherit" component={Link} to="/settings#notifications">
              Reminder settings
            </Button>
          </Box>
        </Box>
      }
    >
      {items === null ? (
        error ? <LoadError message={error} onRetry={reload} /> : <Loading />
      ) : shown.length === 0 ? (
        <EmptyState title={show === 'unread' ? 'You have read everything' : 'No notifications yet'} text={show === 'unread' ? undefined : 'Reminders of interviews, deadlines, offers and follow-ups appear here when their time comes.'} />
      ) : (
        <Box sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 2 }}>
          {groups.map(
            ([title, list]) =>
              list.length > 0 && (
                <Card key={title} title={title} flush>
                  <Box component="ul" sx={{ m: 0, p: 0, listStyle: 'none' }}>
                    {list.map((n) => (
                      <Item key={n.key} notification={n} onOpen={() => !n.isRead && read([n.key])} />
                    ))}
                  </Box>
                </Card>
              ),
          )}
        </Box>
      )}
    </Page>
  )
}

const dayOf = (n: Notification) => localDate(new Date(n.atUtc))

const LOOKS: Record<Notification['kind'], [icon: IconName, color: string]> = {
  InterviewDay: ['interviews', 'statusSoft.Interview'],
  InterviewHour: ['interviews', 'statusSoft.Interview'],
  Deadline: ['clock', 'statusSoft.Rejected'],
  Offer: ['offers', 'statusSoft.Offer'],
  FollowUp: ['send', 'statusSoft.Applied'],
  NoAnswer: ['chat', 'statusSoft.Assessment'],
  Moved: ['right', ''],
}

/** "today", "tomorrow", "in 5 days": seen from the day the notification appeared. */
const until = (n: Notification) => {
  const days = daysBetween(dayOf(n), n.dueOn!)
  return days <= 0 ? 'today' : days === 1 ? 'tomorrow' : `in ${days} days`
}

/** The title and the line below it. */
function textOf(n: Notification): [title: string, line: string] {
  switch (n.kind) {
    case 'InterviewDay':
    case 'InterviewHour': {
      const minutes = Math.round((Date.parse(n.startsAtUtc!) - Date.parse(n.atUtc)) / 60_000)
      const title = n.kind === 'InterviewDay' ? 'Interview in one day' : minutes >= 55 ? 'Interview in one hour' : `Interview in ${plural(Math.max(1, minutes), 'minute')}`
      const round = n.round === 'HrScreen' ? 'HR screen' : n.round === 'Other' ? 'interview' : `${ROUND_LABELS[n.round!].toLowerCase()} interview`
      const day = n.kind === 'InterviewDay' ? ` on ${formatDayMonth(localDate(new Date(n.startsAtUtc!)))}` : ''
      const place = n.mode === 'Online' ? ', online' : n.mode === 'Phone' ? ', by phone' : n.location ? ` in ${n.location}` : ', onsite'
      return [title, `${n.company}, ${round}${day} at ${formatTime(n.startsAtUtc!)}${place}`]
    }
    case 'Deadline':
      return [`Deadline ${until(n)}`, `${n.company}, ${n.role} closes on ${formatDayMonth(n.dueOn!)}`]
    case 'Offer':
      return [`Offer answer due ${until(n)}`, `${n.company} wants an answer by ${formatDayMonth(n.dueOn!)}`]
    case 'FollowUp': {
      const usual = isUsualFollowUp(n.title!, n.company)
      const late = n.dueOn! < dayOf(n)
      const days = n.appliedOn ? daysBetween(n.appliedOn, n.dueOn!) : 0
      const line = late ? `due on ${formatDayMonth(n.dueOn!)}` : usual && days > 0 ? `${plural(days, 'day')} after you applied` : n.role
      return [usual ? (late ? 'Follow up' : 'Follow up today') : n.title!, `${n.company}, ${line}`]
    }
    case 'NoAnswer':
      return [`No answer for ${daysBetween(n.appliedOn!, dayOf(n))} days`, `${n.company}, ${n.role}. You could send a short message.`]
    case 'Moved':
      return [`You moved ${n.company} to ${n.status}`, n.dueOn ? `Answer by ${formatDayMonth(n.dueOn)}` : n.role]
  }
}

function Item({ notification: n, onOpen }: { notification: Notification; onOpen: () => void }) {
  const [title, line] = textOf(n)
  const [icon, color] = n.kind === 'Moved' ? ([n.status === 'Offer' ? 'offers' : 'right', `statusSoft.${n.status}`] as const) : LOOKS[n.kind]
  const early = dayOf(n) < addDays(today(), -1)
  return (
    <Box component="li" sx={{ display: 'flex', alignItems: 'center', gap: { xs: 1.5, md: 2 }, px: { xs: 2, md: 2.5 }, py: 1.5, borderTop: 1, borderColor: 'divider', bgcolor: n.isRead ? 'transparent' : 'calm', '&:last-child': { borderRadius: '0 0 15px 15px' } }}>
      <Box component="span" sx={{ display: 'grid', placeItems: 'center', flex: 'none', width: 42, height: 42, borderRadius: '50%', color: `${color}.text`, bgcolor: `${color}.bg` }}>
        <Icon name={icon} size={19} />
      </Box>
      <Box sx={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere' }}>
        <Typography variant="h3" component="p">
          {title}
        </Typography>
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          {line}
        </Typography>
      </Box>
      <Box sx={{ display: 'flex', flexDirection: { xs: 'column-reverse', sm: 'row' }, alignItems: { xs: 'flex-end', sm: 'center' }, gap: { xs: 0.5, sm: 2 }, flex: 'none' }}>
        <Button size="small" variant="outlined" color="inherit" component={Link} to={`/applications/${n.applicationId}`} onClick={onOpen} aria-label={`Open ${n.company}: ${title}`}>
          Open
        </Button>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 1.25, minWidth: { sm: 92 } }}>
          <Typography component="time" dateTime={n.atUtc} title={`${formatDay(dayOf(n))}, ${formatTime(n.atUtc)}`} variant="body2" sx={{ color: 'muted' }}>
            {early ? formatShort(dayOf(n)) : formatTime(n.atUtc)}
          </Typography>
          <Box component="span" role={n.isRead ? undefined : 'img'} aria-label={n.isRead ? undefined : 'Unread'} sx={{ flex: 'none', width: 9, height: 9, borderRadius: '50%', bgcolor: n.isRead ? 'transparent' : 'primary.main' }} />
        </Box>
      </Box>
    </Box>
  )
}
