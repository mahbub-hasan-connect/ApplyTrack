import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import Toggle from '@mui/material/Switch'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useColorScheme } from '@mui/material/styles'
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { authApi, cvVersionsApi, notificationsApi } from '../api/endpoints'
import type { CvVersion, ReminderSettings } from '../api/types'
import { useAuth } from '../auth/AuthContext'
import { DeleteDialog, FormDialog } from '../components/dialogs'
import { Icon, type IconName } from '../components/Icon'
import { Initial, Page } from '../components/Page'
import { PasswordField } from '../components/PasswordField'
import { SelectField } from '../components/SelectField'
import { useToast } from '../components/Toast'
import { Card, LoadError, Loading, tabRowSx, tabSx } from '../components/ui'
import { plural } from '../format'
import type { Option } from '../labels'
import { useNotifications } from '../notifications'
import { useLoad } from '../useLoad'

const PARTS: [id: string, title: string, icon: IconName][] = [
  ['profile', 'Profile', 'account'],
  ['notifications', 'Notifications', 'bell'],
  ['appearance', 'Appearance', 'sun'],
  ['security', 'Security', 'shield'],
  ['cv-versions', 'CV versions', 'file'],
]

export function SettingsPage() {
  const { hash, key } = useLocation()
  const current = PARTS.find(([id]) => `#${id}` === hash)?.[0] ?? 'profile'

  // The parts are all on this page. The row at the top, and links from other pages, lead to one of them.
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ block: 'start' })
  }, [hash, key])

  return (
    <Page
      title="Settings"
      subtitle="Your account and how the site behaves"
      showAdd={false}
      tools={
        <Box component="nav" aria-label="Settings" sx={tabRowSx}>
          {PARTS.map(([id, title, icon]) => (
            <Box key={id} component={Link} to={`#${id}`} replace aria-current={id === current ? 'true' : undefined} sx={tabSx(id === current)}>
              <Icon name={icon} size={17} />
              {title}
            </Box>
          ))}
        </Box>
      }
    >
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(2, minmax(0, 1fr))' }, alignItems: 'start', gap: 2 }}>
        <Column>
          <Part id="profile">
            <Profile />
          </Part>
          <Part id="security">
            <Security />
          </Part>
        </Column>
        <Column>
          <Part id="notifications">
            <Reminders />
          </Part>
          <Part id="appearance">
            <Appearance />
          </Part>
          <Part id="cv-versions">
            <CvVersions />
          </Part>
        </Column>
      </Box>
    </Page>
  )
}

const Column = ({ children }: { children: ReactNode }) => <Box sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 2 }}>{children}</Box>
const Part = ({ id, children }: { id: string; children: ReactNode }) => (
  <Box id={id} sx={{ minWidth: 0 }}>
    {children}
  </Box>
)

const small = { size: 'small', variant: 'outlined', color: 'inherit' } as const
const messageOf = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong.')

function Profile() {
  const { user, updateUser } = useAuth()
  const toast = useToast()
  // Null until the user types, so a name changed on another device shows here too.
  const [typedName, setTypedName] = useState<string | null>(null)
  const fullName = typedName ?? user?.fullName ?? ''
  const [error, setError] = useState<string | null>(null)

  const save = async (event: FormEvent) => {
    event.preventDefault()
    setError(null)
    try {
      updateUser(await authApi.rename(fullName))
      setTypedName(null)
      toast('Profile saved')
    } catch (e) {
      setError(messageOf(e))
    }
  }

  return (
    <Card tile="account" title="Profile" subtitle="Your name shows on the dashboard">
      <Photo />
      <Box component="form" onSubmit={save} sx={{ display: 'grid', gap: 2, justifyItems: 'start' }}>
        <TextField id="fullName" label="Full name" autoComplete="name" required value={fullName} onChange={(e) => setTypedName(e.target.value)} slotProps={{ htmlInput: { maxLength: 100 } }} />
        <TextField id="email" label="Email" value={user?.email ?? ''} helperText="You sign in with this email. It cannot be changed yet." slotProps={{ htmlInput: { readOnly: true }, input: { sx: { bgcolor: 'raise' } } }} />
        {error && (
          <Alert severity="error" sx={{ width: '100%' }}>
            {error}
          </Alert>
        )}
        <Button type="submit" variant="contained">
          Save profile
        </Button>
      </Box>
    </Card>
  )
}

const PHOTO_MAX_BYTES = 2 * 1024 * 1024

function Photo() {
  const { user, photoUrl, updateUser } = useAuth()
  const toast = useToast()
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const run = async (action: () => ReturnType<typeof authApi.setPhoto>, message: string) => {
    setBusy(true)
    setError(null)
    try {
      updateUser(await action())
      toast(message)
    } catch (e) {
      setError(messageOf(e))
    } finally {
      setBusy(false)
    }
  }

  const choose = (file: File | undefined) => {
    if (!file) return
    if (!['image/jpeg', 'image/png'].includes(file.type)) setError('Choose a JPG or PNG picture.')
    else if (file.size > PHOTO_MAX_BYTES) setError('The photo can be 2 MB at most.')
    else void run(() => authApi.setPhoto(file), 'Photo saved')
  }

  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
      <Initial name={user?.fullName ?? ''} photoUrl={photoUrl} size={76} />
      <Box sx={{ minWidth: 0 }}>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
          <Button {...small} disabled={busy} onClick={() => input.current!.click()}>
            {user?.photoId ? 'Change photo' : 'Add a photo'}
          </Button>
          {user?.photoId && (
            <Button {...small} disabled={busy} onClick={() => run(authApi.removePhoto, 'Photo removed')}>
              Remove
            </Button>
          )}
        </Box>
        <Typography variant="body2" role={error ? 'alert' : undefined} sx={{ mt: 0.75, color: error ? 'error.main' : 'muted' }}>
          {error ?? 'JPG or PNG, up to 2 MB'}
        </Typography>
        <input
          ref={input}
          type="file"
          accept="image/jpeg,image/png"
          hidden
          aria-label="Profile photo"
          onChange={(e) => {
            choose(e.target.files?.[0])
            // The same file can be chosen again after an error.
            e.target.value = ''
          }}
        />
      </Box>
    </Box>
  )
}

function Security() {
  const { user, signIn } = useAuth()
  const toast = useToast()
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [again, setAgain] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const differs = submitted && next !== again

  const save = async (event: FormEvent) => {
    event.preventDefault()
    setSubmitted(true)
    setError(null)
    if (next !== again) {
      document.getElementById('passwordAgain')?.focus()
      return
    }
    setBusy(true)
    try {
      signIn(await authApi.changePassword(current, next))
      setCurrent('')
      setNext('')
      setAgain('')
      setSubmitted(false)
      toast('Password changed. Other devices are signed out.')
    } catch (e) {
      setError(messageOf(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card tile="shield" title="Security" subtitle="Change your password">
      <Box component="form" onSubmit={save} sx={{ display: 'grid', gap: 2, justifyItems: 'start' }}>
        {/* Tells a password manager which account this password belongs to. */}
        <input type="text" autoComplete="username" value={user?.email ?? ''} readOnly hidden />
        <PasswordField id="currentPassword" label="Current password" autoComplete="current-password" required value={current} onChange={(e) => setCurrent(e.target.value)} />
        <PasswordField id="newPassword" label="New password" autoComplete="new-password" placeholder="8+ characters with A–Z, a–z and 0–9" required value={next} onChange={(e) => setNext(e.target.value)} />
        <PasswordField id="passwordAgain" label="New password again" autoComplete="new-password" required value={again} onChange={(e) => setAgain(e.target.value)} error={differs} helperText={differs ? 'The two new passwords are not the same' : undefined} />
        {error && (
          <Alert severity="error" sx={{ width: '100%' }}>
            {error}
          </Alert>
        )}
        <Button type="submit" variant="contained" disabled={busy}>
          Change password
        </Button>
      </Box>
    </Card>
  )
}

type Choice = 'interviews' | 'deadlines' | 'offers' | 'followUps' | 'noAnswer'

const CHOICES: [name: Choice, title: string, text: string, days?: 'deadlineDays' | 'offerDays'][] = [
  ['interviews', 'Interview reminders', 'One day and one hour before'],
  ['deadlines', 'Job deadlines', 'Jobs you saved but did not send', 'deadlineDays'],
  ['offers', 'Offer answers', 'Before the last day to answer', 'offerDays'],
  ['followUps', 'Follow-ups', 'On the day you chose'],
  ['noAnswer', 'No answer yet', 'After 14 days of silence'],
]
const DAYS = [1, 2, 3, 5, 7, 14].map((days): Option => [String(days), `${plural(days, 'day')} before`])

function Reminders() {
  const { data, setData, error, reload } = useLoad(notificationsApi.settings, [])
  const notifications = useNotifications()
  const toast = useToast()

  const change = async (part: Partial<ReminderSettings>) => {
    const before = data!
    setData({ ...before, ...part })
    try {
      await notificationsApi.saveSettings({ ...before, ...part })
      await notifications.reload()
    } catch (e) {
      setData(before)
      toast(messageOf(e))
    }
  }

  return (
    <Card tile="bell" title="Notifications" subtitle="Shown inside ApplyTrack">
      {error ? (
        <LoadError message={error} onRetry={reload} />
      ) : !data ? (
        <Loading />
      ) : (
        CHOICES.map(([name, title, text, days]) => (
          <Box key={name} sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px 12px', py: 1.25, borderTop: 1, borderColor: 'divider', '&:last-of-type': { pb: 0 } }}>
            <Box id={`reminder-${name}`} sx={{ flex: '1 1 150px', minWidth: 0 }}>
              <Typography variant="h3" component="p">
                {title}
              </Typography>
              <Typography variant="body2" sx={{ color: 'muted' }}>
                {text}
              </Typography>
            </Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, ml: 'auto' }}>
              {days && (
                <SelectField
                  name={days}
                  label={`${title}: how early`}
                  hideLabel
                  options={DAYS}
                  value={String(data[days])}
                  onChange={(e) => change({ [days]: Number(e.target.value) })}
                  sx={{ width: 142, visibility: data[name] ? 'visible' : 'hidden', '& .MuiOutlinedInput-root': { minHeight: { xs: 44, md: 36 }, fontSize: 14 }, '& select.MuiInputBase-input': { py: { md: '8px' } } }}
                />
              )}
              <Toggle checked={data[name]} onChange={(_, on) => change({ [name]: on })} slotProps={{ input: { 'aria-labelledby': `reminder-${name}` } }} sx={toggleSx} />
            </Box>
          </Box>
        ))
      )}
    </Card>
  )
}

const toggleSx = {
  flex: 'none',
  width: 44,
  height: 26,
  p: 0,
  overflow: 'visible',
  '& .MuiSwitch-switchBase': { p: '3px', '&.Mui-checked': { transform: 'translateX(18px)', color: 'primary.contrastText' }, '&.Mui-checked + .MuiSwitch-track': { opacity: 1, bgcolor: 'primary.main' }, '&.Mui-focusVisible + .MuiSwitch-track': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: 2 } },
  '& .MuiSwitch-thumb': { width: 20, height: 20, boxShadow: 'none' },
  '& .MuiSwitch-switchBase:not(.Mui-checked)': { color: 'card' },
  '& .MuiSwitch-track': { borderRadius: 99, opacity: 1, bgcolor: 'field' },
} as const

const THEMES = [
  ['light', 'Light'],
  ['dark', 'Dark'],
  ['system', 'Same as device'],
] as const

function Appearance() {
  const { mode, setMode } = useColorScheme()
  return (
    <Card tile="sun" title="Appearance" subtitle="Used on this device">
      <Box role="radiogroup" aria-label="Appearance" sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 1.25 }}>
        {THEMES.map(([value, label]) => {
          const chosen = (mode ?? 'system') === value
          return (
            <Box key={value} component="label" sx={{ position: 'relative', p: 1, borderRadius: '12px', cursor: 'pointer', outline: chosen ? '2px solid' : '1px solid', outlineColor: chosen ? 'primary.main' : 'field', outlineOffset: -1, '&:has(:focus-visible)': { outline: '3px solid', outlineColor: 'primary.main', outlineOffset: 1 } }}>
              <Box component="input" type="radio" name="theme" value={value} checked={chosen} onChange={() => setMode(value)} sx={{ position: 'absolute', opacity: 0, inset: 0, m: 0, cursor: 'pointer' }} />
              <ThemePicture value={value} />
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 0.5, mt: 1, minHeight: 20, fontSize: 13.5, fontWeight: 600, lineHeight: '18px' }}>
                {label}
                {chosen && (
                  <Box component="span" sx={{ display: 'flex', color: 'primary.main' }}>
                    <Icon name="check" size={16} />
                  </Box>
                )}
              </Box>
            </Box>
          )
        })}
      </Box>
    </Card>
  )
}

/** A tiny page. Its colours are fixed, because it shows a theme that may not be the chosen one. */
const ThemePicture = ({ value }: { value: 'light' | 'dark' | 'system' }) => (
  <svg viewBox="0 0 120 60" width="100%" aria-hidden="true" style={{ display: 'block', borderRadius: 7 }}>
    <rect width="120" height="60" fill={value === 'dark' ? '#242424' : '#f7f9fe'} />
    <rect width="28" height="60" fill={value === 'dark' ? '#171717' : '#e4eafa'} />
    {value === 'system' && <rect x="60" width="60" height="60" fill="#242424" />}
    <rect x="37" y="9" width="44" height="7" rx="3.5" fill={value === 'dark' ? '#2f6bde' : '#2563eb'} />
    <rect x="37" y="22" width="73" height="5" rx="2.5" fill={{ light: '#d2d9ea', dark: '#4a4a4a', system: '#8d98b5' }[value]} />
    <rect x="37" y="33" width="54" height="5" rx="2.5" fill={{ light: '#d2d9ea', dark: '#4a4a4a', system: '#8d98b5' }[value]} />
  </svg>
)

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
      toast(messageOf(e))
    }
  }

  return (
    <Card tile="file" title="CV versions" subtitle="Names only, to remember which CV you sent">
      {error && <LoadError message={error} onRetry={reload} />}
      {!error && !data && <Loading />}
      {data?.length === 0 && (
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          Add the names of your CVs, for example "Backend CV v3". Then you can choose which one you sent with each application.
        </Typography>
      )}
      {data?.map((cv, index) => (
        <Box key={cv.id} sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px 12px', py: 1.25, borderTop: index ? 1 : 0, borderColor: 'divider', fontSize: 14 }}>
          <Box sx={{ flex: '1 1 130px', minWidth: 0, overflowWrap: 'anywhere' }}>
            <Typography variant="h3">{cv.name}</Typography>
            {cv.note && <Box sx={{ color: 'muted' }}>{cv.note}</Box>}
          </Box>
          <Box sx={{ width: 96, color: 'text.secondary' }}>
            {cv.useCount === 0 ? 'Not used' : cv.useCount === 1 ? 'Used once' : `Used ${cv.useCount} times`}
            {cv.isArchived && <Box sx={{ color: 'muted' }}>Archived</Box>}
          </Box>
          <Box sx={{ display: 'flex', gap: 0.75, ml: 'auto' }}>
            {cv.useCount === 0 && (
              <IconButton aria-label={`Delete ${cv.name}`} onClick={() => setDeleting(cv)} sx={{ width: { xs: 44, md: 34 }, height: { xs: 44, md: 34 }, color: 'text.secondary' }}>
                <Icon name="trash" size={17} />
              </IconButton>
            )}
            <Button {...small} aria-label={`Edit ${cv.name}`} onClick={() => setEditing(cv)}>
              Edit
            </Button>
            <Button {...small} aria-label={`${cv.isArchived ? 'Restore' : 'Archive'} ${cv.name}`} onClick={() => run(cv.isArchived ? cvVersionsApi.restore(cv.id) : cvVersionsApi.archive(cv.id))}>
              {cv.isArchived ? 'Restore' : 'Archive'}
            </Button>
          </Box>
        </Box>
      ))}
      {data && (
        <Button {...small} startIcon={<Icon name="add" size={16} />} onClick={() => setEditing('new')} sx={{ mt: 1.5 }}>
          Add CV version
        </Button>
      )}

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
    </Card>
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
