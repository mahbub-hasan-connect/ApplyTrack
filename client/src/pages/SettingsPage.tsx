import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import FormControlLabel from '@mui/material/FormControlLabel'
import Radio from '@mui/material/Radio'
import RadioGroup from '@mui/material/RadioGroup'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useColorScheme } from '@mui/material/styles'
import { useState, type FormEvent } from 'react'
import { authApi, cvVersionsApi } from '../api/endpoints'
import type { CvVersion } from '../api/types'
import { useAuth } from '../auth/AuthContext'
import { DeleteDialog, FormDialog } from '../components/dialogs'
import { Page } from '../components/Page'
import { useToast } from '../components/Toast'
import { LoadError, Loading, Section } from '../components/ui'
import { plural } from '../format'
import { useLoad } from '../useLoad'

export function SettingsPage() {
  return (
    <Page title="Settings" showAdd={false}>
      <Box sx={{ maxWidth: 800, borderTop: 1, borderColor: 'divider' }}>
        <Section title="Profile" first>
          <Profile />
        </Section>
        <Section title="Theme">
          <ThemeChoice />
        </Section>
        <Section title="CV versions">
          <CvVersions />
        </Section>
      </Box>
    </Page>
  )
}

function Profile() {
  const { user, updateUser } = useAuth()
  const toast = useToast()
  const [fullName, setFullName] = useState(user?.fullName ?? '')
  const [error, setError] = useState<string | null>(null)

  const save = async (event: FormEvent) => {
    event.preventDefault()
    setError(null)
    try {
      updateUser(await authApi.rename(fullName))
      toast('Name saved')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save.')
    }
  }

  return (
    <Box component="form" onSubmit={save} sx={{ maxWidth: 360 }}>
      <TextField
        id="fullName"
        label="Full name"
        autoComplete="name"
        required
        value={fullName}
        onChange={(e) => setFullName(e.target.value)}
        helperText={`You sign in with ${user?.email}`}
        slotProps={{ htmlInput: { maxLength: 100 } }}
      />
      {error && (
        <Alert severity="error" sx={{ mt: 2 }}>
          {error}
        </Alert>
      )}
      <Button type="submit" variant="contained" sx={{ mt: 2 }}>
        Save
      </Button>
    </Box>
  )
}

function ThemeChoice() {
  const { mode, setMode } = useColorScheme()
  return (
    <RadioGroup row aria-label="Theme" value={mode ?? 'system'} onChange={(_, value) => setMode(value as 'light' | 'dark' | 'system')} sx={{ mt: -1.5, columnGap: 3.5, '& > label': { mr: 0 } }}>
      <FormControlLabel value="light" control={<Radio />} label="Light" />
      <FormControlLabel value="dark" control={<Radio />} label="Dark" />
      <FormControlLabel value="system" control={<Radio />} label="Same as this device" />
    </RadioGroup>
  )
}

function CvVersions() {
  const { data, error, reload } = useLoad(cvVersionsApi.list, [])
  const toast = useToast()
  const [editing, setEditing] = useState<CvVersion | 'new' | null>(null)
  const [deleting, setDeleting] = useState<CvVersion | null>(null)

  const run = async (action: Promise<unknown>) => {
    try {
      await action
      await reload()
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Something went wrong.')
    }
  }

  if (error) return <LoadError message={error} onRetry={reload} />
  if (!data) return <Loading />

  return (
    <>
      {data.length === 0 && (
        <Typography sx={{ color: 'text.secondary', lineHeight: '22px' }}>
          Add the names of your CVs, for example "Backend CV v3". Then you can choose which one you sent with each application.
        </Typography>
      )}
      <Box sx={{ mt: data.length ? -1.5 : 0 }}>
        {data.map((cv) => (
          <Box key={cv.id} sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '4px 12px', py: 1.5, borderBottom: 1, borderColor: 'divider' }}>
            <Box sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>
              <Typography sx={{ fontWeight: 500 }}>{cv.name}</Typography>
              {cv.note && (
                <Typography variant="body2" sx={{ mt: 0.25, color: 'text.secondary' }}>
                  {cv.note}
                </Typography>
              )}
              <Typography variant="body2" sx={{ mt: 0.25, color: 'muted' }}>
                {cv.isArchived && 'Archived, '}
                {cv.useCount === 0 ? 'not used' : `used in ${plural(cv.useCount, 'application')}`}
              </Typography>
            </Box>
            <Box sx={{ display: 'flex', mx: -1.5 }}>
              <Button color="inherit" aria-label={`Edit ${cv.name}`} onClick={() => setEditing(cv)}>
                Edit
              </Button>
              <Button color="inherit" onClick={() => run(cv.isArchived ? cvVersionsApi.restore(cv.id) : cvVersionsApi.archive(cv.id))}>
                {cv.isArchived ? 'Restore' : 'Archive'}
              </Button>
              {cv.useCount === 0 && (
                <Button color="inherit" onClick={() => setDeleting(cv)}>
                  Delete
                </Button>
              )}
            </Box>
          </Box>
        ))}
      </Box>
      <Button variant="outlined" color="inherit" onClick={() => setEditing('new')} sx={{ mt: 2 }}>
        Add CV version
      </Button>

      {editing && <CvDialog cv={editing === 'new' ? null : editing} onClose={() => setEditing(null)} onSaved={reload} />}
      {deleting && (
        <DeleteDialog
          title={`Delete ${deleting.name}?`}
          text="No application uses it. This cannot be undone."
          onClose={() => setDeleting(null)}
          onDelete={async () => {
            await cvVersionsApi.remove(deleting.id)
            await reload()
          }}
        />
      )}
    </>
  )
}

function CvDialog({ cv, onClose, onSaved }: { cv: CvVersion | null; onClose: () => void; onSaved: () => Promise<void> }) {
  const [name, setName] = useState(cv?.name ?? '')
  const [note, setNote] = useState(cv?.note ?? '')
  return (
    <FormDialog
      title={cv ? 'Edit CV version' : 'Add CV version'}
      submitLabel="Save"
      onClose={onClose}
      onSubmit={async () => {
        await (cv ? cvVersionsApi.update(cv.id, name, note) : cvVersionsApi.add(name, note))
        await onSaved()
      }}
    >
      <TextField id="cvName" label="Name" required autoFocus value={name} onChange={(e) => setName(e.target.value)} slotProps={{ htmlInput: { maxLength: 60 } }} />
      <TextField id="cvNote" label="Note" value={note} onChange={(e) => setNote(e.target.value)} slotProps={{ htmlInput: { maxLength: 300 } }} />
    </FormDialog>
  )
}
