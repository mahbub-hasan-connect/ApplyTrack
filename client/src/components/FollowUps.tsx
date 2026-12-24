import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useState } from 'react'
import { followUpsApi } from '../api/endpoints'
import type { Application, FollowUp } from '../api/types'
import { addDays, formatDay, formatShort, localDate, today } from '../format'
import { CheckField } from './CheckField'
import { FormDialog } from './dialogs'
import { Icon } from './Icon'
import { useToast } from './Toast'
import { Card } from './ui'

/** The to-do list of one application. */
export function FollowUps({ application, onReload }: { application: Application; onReload: () => Promise<void> }) {
  const toast = useToast()
  const [editing, setEditing] = useState<FollowUp | 'new' | null>(null)
  const [menu, setMenu] = useState<{ item: FollowUp; anchor: HTMLElement } | null>(null)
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
    <Card
      title="Follow-ups"
      aside={
        <Button size="small" variant="outlined" color="inherit" startIcon={<Icon name="add" size={16} />} onClick={() => setEditing('new')}>
          Add follow-up
        </Button>
      }
    >
      {items.length === 0 && (
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          Nothing to do yet.
        </Typography>
      )}
      {items.map((item) => {
        const done = item.doneAtUtc !== null
        const late = !done && item.dueOn < today()
        return (
          <Box key={item.id} sx={{ display: 'flex', alignItems: 'center', gap: 1, py: 0.25, borderTop: 1, borderColor: 'divider', '&:last-of-type': { mb: -1 } }}>
            <Box sx={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere', ...(done && { color: 'muted', '& .MuiFormControlLabel-label': { textDecoration: 'line-through' } }) }}>
              <CheckField label={item.title} checked={done} onChange={(value) => tick(item, value)} />
            </Box>
            <Typography variant="body2" sx={{ flex: 'none', color: late ? 'error.main' : 'muted' }}>
              {done ? `Done ${formatShort(localDate(new Date(item.doneAtUtc!)))}` : formatDay(item.dueOn)}
            </Typography>
            <IconButton aria-label={`Actions for ${item.title}`} aria-haspopup="menu" onClick={(e) => setMenu({ item, anchor: e.currentTarget })} sx={{ flex: 'none', width: { xs: 40, md: 32 }, height: { xs: 40, md: 32 }, mr: -0.75, borderRadius: '8px', color: 'text.secondary', '& path': { strokeWidth: 3 } }}>
              <Icon name="more" />
            </IconButton>
          </Box>
        )
      })}
      <Menu anchorEl={menu?.anchor} open={menu !== null} onClose={() => setMenu(null)} anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }} transformOrigin={{ vertical: 'top', horizontal: 'right' }}>
        <MenuItem
          onClick={() => {
            setEditing(menu!.item)
            setMenu(null)
          }}
        >
          <Icon name="edit" size={17} /> Edit
        </MenuItem>
        <MenuItem
          onClick={() => {
            void remove(menu!.item)
            setMenu(null)
          }}
          sx={{ color: 'error.main' }}
        >
          <Icon name="trash" size={17} /> Delete
        </MenuItem>
      </Menu>
      {editing && <FollowUpDialog applicationId={application.id} item={editing === 'new' ? null : editing} onClose={() => setEditing(null)} onSaved={onReload} />}
    </Card>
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
