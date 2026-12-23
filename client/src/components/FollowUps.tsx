import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useState } from 'react'
import { followUpsApi } from '../api/endpoints'
import type { Application, FollowUp } from '../api/types'
import { addDays, formatDay, today } from '../format'
import { CheckField } from './CheckField'
import { FormDialog } from './dialogs'
import { useToast } from './Toast'

/** The to-do list of one application. */
export function FollowUps({ application, onReload }: { application: Application; onReload: () => Promise<void> }) {
  const toast = useToast()
  const [editing, setEditing] = useState<FollowUp | 'new' | null>(null)
  const items = application.followUps

  const tick = async (item: FollowUp, done: boolean) => {
    try {
      await followUpsApi.setDone(item.id, done)
      await onReload()
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Something went wrong.')
    }
  }

  const remove = async (item: FollowUp) => {
    try {
      await followUpsApi.remove(item.id)
      await onReload()
      toast('Follow-up deleted')
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Something went wrong.')
    }
  }

  return (
    <>
      <Box sx={{ mt: items.length ? -1.5 : 0 }}>
        {items.map((item) => {
          const done = item.doneAtUtc !== null
          const late = !done && item.dueOn < today()
          return (
            <Box key={item.id} sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', columnGap: 1 }}>
              <Box sx={{ flex: '1 1 200px', overflowWrap: 'anywhere', ...(done && { color: 'muted', textDecoration: 'line-through' }) }}>
                <CheckField label={item.title} checked={done} onChange={(value) => tick(item, value)} />
              </Box>
              <Typography variant="body2" sx={{ color: late ? 'error.main' : 'text.secondary' }}>
                {formatDay(item.dueOn)}
              </Typography>
              <Box sx={{ display: 'flex', mr: -1.5 }}>
                <Button color="inherit" aria-label={`Edit ${item.title}`} onClick={() => setEditing(item)}>
                  Edit
                </Button>
                <Button color="inherit" aria-label={`Delete ${item.title}`} onClick={() => remove(item)}>
                  Delete
                </Button>
              </Box>
            </Box>
          )
        })}
      </Box>
      <Button color="inherit" onClick={() => setEditing('new')} sx={{ mt: items.length ? 0.5 : -1.5, mb: -1.5, ml: -1.5 }}>
        Add follow-up
      </Button>
      {editing && <FollowUpDialog applicationId={application.id} item={editing === 'new' ? null : editing} onClose={() => setEditing(null)} onSaved={onReload} />}
    </>
  )
}

interface DialogProps {
  applicationId: string
  item: FollowUp | null
  onClose: () => void
  onSaved: () => Promise<void>
}

function FollowUpDialog({ applicationId, item, onClose, onSaved }: DialogProps) {
  const [title, setTitle] = useState(item?.title ?? '')
  const [dueOn, setDueOn] = useState(item?.dueOn ?? addDays(today(), 1))
  return (
    <FormDialog
      title={item ? 'Edit follow-up' : 'Add follow-up'}
      submitLabel="Save"
      onClose={onClose}
      onSubmit={async () => {
        await (item ? followUpsApi.update(item.id, title, dueOn) : followUpsApi.add(applicationId, title, dueOn))
        await onSaved()
      }}
    >
      <TextField id="followUpTitle" label="What to do" required autoFocus value={title} onChange={(e) => setTitle(e.target.value)} slotProps={{ htmlInput: { maxLength: 150 } }} />
      <TextField id="followUpDueOn" label="Day" type="date" required value={dueOn} onChange={(e) => setDueOn(e.target.value)} />
    </FormDialog>
  )
}
