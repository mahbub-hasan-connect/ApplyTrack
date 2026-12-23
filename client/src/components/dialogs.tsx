import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { useId, useState, type FormEvent, type ReactNode } from 'react'

// Both dialogs are mounted only while they are open, so each opening starts fresh.

interface Props {
  title: string
  submitLabel: string
  /** Does the work. The dialog closes when it succeeds and shows the message when it fails. */
  onSubmit: () => Promise<unknown>
  onClose: () => void
  wide?: boolean
  danger?: boolean
  children: ReactNode
}

/** A small form in a dialog. */
export function FormDialog({ title, submitLabel, onSubmit, onClose, wide, danger, children }: Props) {
  const titleId = useId()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await onSubmit()
      onClose()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong.')
      setBusy(false)
    }
  }

  return (
    <Dialog open onClose={busy ? undefined : onClose} maxWidth={wide ? 'sm' : 'xs'} aria-labelledby={titleId}>
      <form onSubmit={submit}>
        <DialogTitle id={titleId}>{title}</DialogTitle>
        <DialogContent>
          <Stack spacing={2.5}>
            {children}
            {error && <Alert severity="error">{error}</Alert>}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button color="inherit" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" color={danger ? 'error' : 'primary'} disabled={busy}>
            {submitLabel}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}

/** Asks before something is deleted for good. */
export const DeleteDialog = ({ title, text, onDelete, onClose }: { title: string; text: string; onDelete: () => Promise<unknown>; onClose: () => void }) => (
  <FormDialog title={title} submitLabel="Delete" danger onSubmit={onDelete} onClose={onClose}>
    <Typography sx={{ lineHeight: '22px', color: 'text.secondary' }}>{text}</Typography>
  </FormDialog>
)
