import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { interviewsApi } from '../api/endpoints'
import type { Interview, InterviewStatus } from '../api/types'
import { formatWhen, isPast } from '../format'
import { MODE_LABELS, ROUND_LABELS } from '../labels'
import { DeleteDialog, FormDialog } from './dialogs'
import { Icon, type IconName } from './Icon'
import { InterviewDialog } from './InterviewDialog'
import { useToast } from './Toast'

export const MODE_ICONS: Record<Interview['mode'], IconName> = { Online: 'link', Phone: 'phone', Onsite: 'place' }

/** "Technical, Backend Developer" */
export const roundAndRole = (i: Interview) => `${ROUND_LABELS[i.round]}, ${i.role}`

/** Still planned, but its time has come. */
export const canComplete = (i: Interview) => i.status === 'Scheduled' && isPast(i.startsAtUtc)

type Action = 'reschedule' | 'notes' | 'result' | 'delete'

/** What can be done with an interview on the Interviews page. The page shows "dialog" once. */
export function useInterviewActions(onChanged: () => Promise<void>) {
  const toast = useToast()
  const [current, setCurrent] = useState<{ interview: Interview; action: Action } | null>(null)
  const open = (interview: Interview, action: Action) => setCurrent({ interview, action })

  const setStatus = async (i: Interview, status: InterviewStatus, message: string, notes?: string) => {
    await interviewsApi.setStatus(i.id, status, notes ?? i.resultNotes ?? '')
    await onChanged()
    toast(message, status === i.status ? undefined : { label: 'Undo', onClick: () => void setStatus({ ...i, status }, i.status, 'Changed back').catch((e: Error) => toast(e.message)) })
  }

  const close = () => setCurrent(null)
  const i = current?.interview
  const dialog = i && (
    <>
      {current.action === 'reschedule' && <InterviewDialog interview={i} onClose={close} onSaved={onChanged} />}
      {current.action === 'notes' && <PrepDialog interview={i} onClose={close} onSaved={onChanged} />}
      {current.action === 'result' && <ResultDialog interview={i} onClose={close} onSave={(notes) => setStatus(i, i.status === 'Scheduled' ? 'Completed' : i.status, i.status === 'Scheduled' ? 'Marked as completed' : 'Notes saved', notes)} />}
      {current.action === 'delete' && (
        <DeleteDialog
          title="Delete this interview?"
          text="Its notes and questions are deleted too. This cannot be undone."
          onClose={close}
          onDelete={async () => {
            await interviewsApi.remove(i.id)
            await onChanged()
          }}
        />
      )}
    </>
  )

  const change = (i: Interview, status: InterviewStatus, message: string) => void setStatus(i, status, message).catch((e: Error) => toast(e.message))
  const download = (i: Interview) => void interviewsApi.downloadCalendar(i.id).catch((e: Error) => toast(e.message))
  return { open, change, download, dialog }
}

export type InterviewActions = ReturnType<typeof useInterviewActions>

/** The main button for the moment: how it went, or a new time. */
export function MainButton({ interview: i, actions, grow }: { interview: Interview; actions: InterviewActions; grow?: boolean }) {
  const sx = { flex: grow ? 1 : 'none' }
  return canComplete(i) ? (
    <Button size="small" variant="contained" aria-label={`Mark completed: ${i.company}, ${ROUND_LABELS[i.round]}`} onClick={() => actions.open(i, 'result')} sx={sx}>
      Mark completed
    </Button>
  ) : i.status === 'Scheduled' ? (
    <Button size="small" variant="outlined" color="inherit" aria-label={`Reschedule: ${i.company}, ${ROUND_LABELS[i.round]}`} onClick={() => actions.open(i, 'reschedule')} sx={sx}>
      Reschedule
    </Button>
  ) : (
    <Button size="small" variant="outlined" color="inherit" aria-label={`Result notes: ${i.company}, ${ROUND_LABELS[i.round]}`} onClick={() => actions.open(i, 'result')} sx={sx}>
      Result notes
    </Button>
  )
}

export const PrepButton = ({ interview: i, actions, grow }: { interview: Interview; actions: InterviewActions; grow?: boolean }) => (
  <Button size="small" variant="contained" aria-label={`Prep notes: ${i.company}, ${ROUND_LABELS[i.round]}`} onClick={() => actions.open(i, 'notes')} sx={{ flex: grow ? 1 : 'none' }}>
    Prep notes
  </Button>
)

/** Everything else, behind three dots. */
export function InterviewMenu({ interview: i, actions, here }: { interview: Interview; actions: InterviewActions; /** On the page of its application. */ here?: boolean }) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)
  const item = (icon: IconName, text: string, onClick: () => void, danger?: boolean) => (
    <MenuItem
      onClick={() => {
        setAnchor(null)
        onClick()
      }}
      sx={{ color: danger ? 'error.main' : undefined }}
    >
      <Icon name={icon} size={17} /> {text}
    </MenuItem>
  )
  return (
    <>
      <IconButton
        aria-label={`Actions for the interview with ${i.company}`}
        aria-haspopup="menu"
        aria-expanded={anchor !== null}
        onClick={(e) => setAnchor(e.currentTarget)}
        sx={{ flex: 'none', width: { xs: 40, md: 32 }, height: { xs: 40, md: 32 }, borderRadius: '8px', color: 'text.secondary', '& path': { strokeWidth: 3 } }}
      >
        <Icon name="more" />
      </IconButton>
      <Menu anchorEl={anchor} open={anchor !== null} onClose={() => setAnchor(null)} anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }} transformOrigin={{ vertical: 'top', horizontal: 'right' }}>
        {!here && (
          <MenuItem component={Link} to={`/applications/${i.applicationId}`}>
            <Icon name="eye" size={17} /> Open application
          </MenuItem>
        )}
        {item('chat', 'Prep notes', () => actions.open(i, 'notes'))}
        {item('edit', 'Edit', () => actions.open(i, 'reschedule'))}
        {item('download', 'Add to calendar', () => actions.download(i))}
        {i.status === 'Scheduled' ? item('eyeOff', 'Mark as cancelled', () => actions.change(i, 'Cancelled', 'Marked as cancelled')) : item('interviews', 'Set back to scheduled', () => actions.change(i, 'Scheduled', 'Marked as scheduled'))}
        {item('trash', 'Delete', () => actions.open(i, 'delete'), true)}
      </Menu>
    </>
  )
}

const When = ({ interview: i }: { interview: Interview }) => (
  <Typography variant="body2" sx={{ color: 'text.secondary' }}>
    {i.company}, {i.role}
    <br />
    {formatWhen(i.startsAtUtc)}, {MODE_LABELS[i.mode].toLowerCase()}
    {i.location && `, ${i.location}`}
  </Typography>
)

function PrepDialog({ interview: i, onClose, onSaved }: { interview: Interview; onClose: () => void; onSaved: () => Promise<void> }) {
  const [prepNotes, setPrepNotes] = useState(i.prepNotes ?? '')
  const [likelyQuestions, setLikelyQuestions] = useState(i.likelyQuestions ?? '')
  return (
    <FormDialog
      title={`Prepare for ${i.company}`}
      submitLabel="Save"
      wide
      onClose={onClose}
      onSubmit={async () => {
        const { round, startsAtUtc, durationMinutes, mode, meetingUrl, location } = i
        await interviewsApi.update(i.id, { round, startsAtUtc, durationMinutes, mode, meetingUrl, location, prepNotes: prepNotes || null, likelyQuestions: likelyQuestions || null })
        await onSaved()
      }}
    >
      <When interview={i} />
      <TextField id="prepNotes" label="Prep notes" multiline minRows={4} value={prepNotes} onChange={(e) => setPrepNotes(e.target.value)} slotProps={{ htmlInput: { maxLength: 4000 } }} />
      <TextField id="likelyQuestions" label="Likely questions, one per line" multiline minRows={4} value={likelyQuestions} onChange={(e) => setLikelyQuestions(e.target.value)} slotProps={{ htmlInput: { maxLength: 4000 } }} />
    </FormDialog>
  )
}

function ResultDialog({ interview: i, onClose, onSave }: { interview: Interview; onClose: () => void; onSave: (notes: string) => Promise<void> }) {
  const [notes, setNotes] = useState(i.resultNotes ?? '')
  return (
    <FormDialog title="How did it go?" submitLabel={i.status === 'Scheduled' ? 'Mark completed' : 'Save'} wide onClose={onClose} onSubmit={() => onSave(notes)}>
      <When interview={i} />
      <TextField id="resultNotes" label="Result notes" placeholder="Write how it went" multiline minRows={4} autoFocus value={notes} onChange={(e) => setNotes(e.target.value)} slotProps={{ htmlInput: { maxLength: 2000 } }} />
    </FormDialog>
  )
}
