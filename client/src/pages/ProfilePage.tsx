import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import Typography from '@mui/material/Typography'
import useMediaQuery from '@mui/material/useMediaQuery'
import type { Theme } from '@mui/material/styles'
import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { cvVersionsApi, profileApi } from '../api/endpoints'
import type { CvContent, CvEntry, CvProfile, CvSectionKind } from '../api/types'
import { useAuth } from '../auth/AuthContext'
import { EntryDialog, PersonalFields } from '../components/CvForms'
import { CvVersions, MakeCvDialog } from '../components/CvVersions'
import { DeleteDialog } from '../components/dialogs'
import { Icon, IconTile, type IconName } from '../components/Icon'
import { Initial, Page } from '../components/Page'
import { useToast } from '../components/Toast'
import { Card, LoadError, Loading, cardSx, tabRowSx, tabSx } from '../components/ui'
import { PARTS, lineOf, moved, partOf, periodOf, putEntry, sectionOf, skillsOf, withSection } from '../cv'
import { plural } from '../format'
import { useDraft } from '../useDraft'
import { useLoad } from '../useLoad'

const VERSIONS = 'cv-versions'
const TABS: [id: string, title: string, icon: IconName][] = [
  ['personal', 'Personal', 'account'],
  ...PARTS.map((p): [string, string, IconName] => [p.kind.toLowerCase(), p.kind, p.icon]),
  [VERSIONS, 'CV versions', 'file'],
]

/** Changes the newest saved profile, so a part that was changed on another device is kept. */
type ChangeProfile = (change: (content: CvContent) => CvContent) => Promise<void>

/** "My Profile": everything a CV is made from, and the CV versions. */
export function ProfilePage() {
  const { hash, key } = useLocation()
  const isPhone = useMediaQuery((theme: Theme) => theme.breakpoints.down('md'), { noSsr: true })
  const { data, setData, error, reload } = useLoad(profileApi.get, [])
  const [making, setMaking] = useState(false)
  const chosen = TABS.find(([id]) => `#${id}` === hash)
  const current = chosen?.[0] ?? 'personal'
  const isLoaded = data !== null

  // On a wide screen all parts are on one page, and the row at the top leads to one of them.
  useEffect(() => {
    if (!isPhone && hash && isLoaded) document.getElementById(hash.slice(1))?.scrollIntoView({ block: 'start' })
  }, [hash, key, isPhone, isLoaded])

  const change: ChangeProfile = async (update) => {
    const latest = await profileApi.get()
    setData(await profileApi.save(update(latest.content), latest.updatedAtUtc))
  }

  const part = (id: string, content: ReactNode) => (
    <Box id={id} sx={{ minWidth: 0 }}>
      {content}
    </Box>
  )
  const section = (kind: CvSectionKind) => part(kind.toLowerCase(), <Entries kind={kind} content={data!.content} onChange={change} />)

  const body = () => {
    if (current === VERSIONS) return <CvVersions />
    if (error) return <LoadError message={error} onRetry={reload} />
    if (!data) return <Loading />
    const personal = part('personal', <Personal key={data.updatedAtUtc} profile={data} onChange={change} />)
    if (isPhone) return !chosen ? <PhoneParts profile={data} onMake={() => setMaking(true)} /> : current === 'personal' ? personal : section(PARTS.find((p) => p.kind.toLowerCase() === current)!.kind)
    return (
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', alignItems: 'start', gap: 2 }}>
        <Column>
          {personal}
          {section('Skills')}
        </Column>
        <Column>
          {section('Experience')}
          {section('Education')}
          {section('Projects')}
          {section('Certifications')}
          {section('References')}
        </Column>
      </Box>
    )
  }

  return (
    <Page
      title="My Profile"
      subtitle={current === VERSIONS ? 'CVs you use again and again' : 'Everything your CVs are made from. Only you can see it.'}
      showAdd={false}
      back={isPhone && chosen ? '/profile' : undefined}
      actions={
        !isPhone && current !== VERSIONS && (
          <Button variant="contained" startIcon={<Icon name="file" />} onClick={() => setMaking(true)}>
            Make a CV
          </Button>
        )
      }
      tools={
        !isPhone && (
          <Box component="nav" aria-label="My Profile" sx={{ ...tabRowSx, columnGap: 2.5 }}>
            {TABS.map(([id, title, icon]) => (
              <Box key={id} component={Link} to={`#${id}`} replace aria-current={id === current ? 'true' : undefined} sx={tabSx(id === current)}>
                <Icon name={icon} size={17} />
                {title}
              </Box>
            ))}
          </Box>
        )
      }
    >
      {body()}
      {making && <MakeCvDialog onClose={() => setMaking(false)} />}
    </Page>
  )
}

const Column = ({ children }: { children: ReactNode }) => <Box sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 2 }}>{children}</Box>

/** The parts as a list. A phone opens one at a time. */
function PhoneParts({ profile: { content }, onMake }: { profile: CvProfile; onMake: () => void }) {
  const { photoUrl } = useAuth()
  const versions = useLoad(cvVersionsApi.list, []).data
  const { fullName, title } = content.personal
  const row = (id: string, icon: IconName, name: string, text: string) => (
    <Box key={id} component={Link} to={`#${id}`} sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minHeight: 60, px: 1.75, color: 'text.primary', textDecoration: 'none', '& + &': { borderTop: 1, borderColor: 'divider' } }}>
      <IconTile name={icon} />
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography variant="h3" component="span" sx={{ display: 'block' }}>
          {name}
        </Typography>
        <Box sx={{ fontSize: 13, lineHeight: '18px', color: 'muted' }}>{text}</Box>
      </Box>
      <Box sx={{ display: 'flex', color: 'muted' }}>
        <Icon name="forward" />
      </Box>
    </Box>
  )
  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 1.75 }}>
      <Box component={Link} to="#personal" sx={{ ...cardSx, display: 'flex', alignItems: 'center', gap: 1.5, p: 1.75, color: 'text.primary', textDecoration: 'none' }}>
        <Initial name={fullName ?? ''} photoUrl={photoUrl} size={48} />
        <Box sx={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere' }}>
          <Typography variant="h3" component="span" sx={{ display: 'block' }}>
            {fullName}
          </Typography>
          <Box sx={{ fontSize: 14, color: 'text.secondary' }}>{title}</Box>
          <Box sx={{ fontSize: 13, color: 'muted' }}>Name and contact details</Box>
        </Box>
        <Box sx={{ display: 'flex', color: 'text.secondary' }}>
          <Icon name="edit" />
        </Box>
      </Box>
      <Box sx={cardSx}>
        {PARTS.map(({ kind, title: name, unit, icon }) => {
          const count = sectionOf(content, kind).entries.length
          return row(kind.toLowerCase(), icon, name, count === 0 ? 'Nothing yet' : unit === 'person' && count > 1 ? `${count} people` : plural(count, unit))
        })}
      </Box>
      <Box sx={cardSx}>{row(VERSIONS, 'file', 'CV versions', versions ? (versions.length ? plural(versions.length, 'version') : 'None yet') : ' ')}</Box>
      <Button variant="contained" startIcon={<Icon name="file" />} onClick={onMake}>
        Make a CV
      </Button>
    </Box>
  )
}

function Personal({ profile, onChange }: { profile: CvProfile; onChange: ChangeProfile }) {
  const toast = useToast()
  const { value, isChanged, change, clear } = useDraft('profile', profile.content.personal)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const save = async (event: FormEvent) => {
    event.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await onChange((content) => ({ ...content, personal: value }))
      clear()
      toast('Personal details saved')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card tile="account" title="Personal details" subtitle="Your name and contact details">
      <form onSubmit={save}>
        <PersonalFields values={value} onChange={change} />
        {error && (
          <Alert severity="error" sx={{ mt: 2 }}>
            {error}
          </Alert>
        )}
        <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1, mt: 2 }}>
          <Button type="submit" variant="contained" disabled={busy}>
            Save personal details
          </Button>
          {isChanged && (
            <Button color="inherit" onClick={clear} disabled={busy}>
              Undo changes
            </Button>
          )}
        </Box>
      </form>
    </Card>
  )
}

const SUBTITLES: Partial<Record<CvSectionKind, string>> = { Experience: 'Newest first', Skills: 'In groups you name', References: 'Ask them before you share their details' }

const iconButtonSx = { flex: 'none', width: { xs: 44, md: 34 }, height: { xs: 44, md: 34 }, color: 'text.secondary' } as const

function Entries({ kind, content, onChange }: { kind: CvSectionKind; content: CvContent; onChange: ChangeProfile }) {
  const toast = useToast()
  const [editing, setEditing] = useState<CvEntry | 'new' | null>(null)
  const [deleting, setDeleting] = useState<CvEntry | null>(null)
  const { title, icon } = partOf(kind)!
  const { entries } = sectionOf(content, kind)

  const update = (change: (entries: CvEntry[]) => CvEntry[]) => onChange((latest) => withSection(latest, kind, { entries: change(sectionOf(latest, kind).entries) }))

  const moveUp = async (id: string) => {
    try {
      await update((list) => moved(list, list.findIndex((e) => e.id === id), -1))
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Could not move it.')
    }
  }

  return (
    <Card
      tile={icon}
      title={title}
      subtitle={SUBTITLES[kind]}
      aside={
        <Button size="small" variant="outlined" color="inherit" aria-label={`Add ${partOf(kind)!.one}`} startIcon={<Icon name="add" size={16} />} onClick={() => setEditing('new')}>
          Add
        </Button>
      }
    >
      {entries.length === 0 && <Typography variant="body2" sx={{ color: 'muted' }}>Nothing here yet</Typography>}
      {entries.map((entry, index) => (
        <Box key={entry.id} sx={{ display: 'flex', alignItems: 'flex-start', gap: 0.5, py: 1.5, borderTop: index ? 1 : 0, borderColor: 'divider', '&:last-of-type': { pb: 0 } }}>
          <EntryText kind={kind} entry={entry} />
          {index > 0 && (
            <IconButton aria-label={`Move ${entry.title} up`} onClick={() => moveUp(entry.id)} sx={iconButtonSx}>
              <Icon name="up" size={17} />
            </IconButton>
          )}
          <IconButton aria-label={`Edit ${entry.title}`} onClick={() => setEditing(entry)} sx={iconButtonSx}>
            <Icon name="edit" size={17} />
          </IconButton>
          <IconButton aria-label={`Delete ${entry.title}`} onClick={() => setDeleting(entry)} sx={iconButtonSx}>
            <Icon name="trash" size={17} />
          </IconButton>
        </Box>
      ))}
      {kind === 'References' && (
        <Box sx={{ display: 'flex', gap: 1, mt: 1.5, p: '10px 12px', borderRadius: '10px', bgcolor: 'calm', fontSize: 13, lineHeight: '19px', color: 'text.secondary' }}>
          <Icon name="lock" size={16} />
          <span>Only you can see references. A CV leaves them out until you turn them on.</span>
        </Box>
      )}
      {editing && (
        <EntryDialog
          kind={kind}
          entry={editing === 'new' ? null : editing}
          note="CVs you already made keep their own words."
          onClose={() => setEditing(null)}
          onSave={(entry) => update((list) => putEntry(list, entry))}
        />
      )}
      {deleting && (
        <DeleteDialog
          title={`Delete ${deleting.title}?`}
          text="It goes away from My Profile. CVs you already made keep it."
          onClose={() => setDeleting(null)}
          onDelete={() => update((list) => list.filter((e) => e.id !== deleting.id))}
        />
      )}
    </Card>
  )
}

function EntryText({ kind, entry }: { kind: CvSectionKind; entry: CvEntry }) {
  if (kind === 'Skills')
    return (
      <Box sx={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere' }}>
        <Typography variant="body2" sx={{ mb: 1, color: 'muted' }}>
          {entry.title}
        </Typography>
        <Box component="ul" sx={{ m: 0, p: 0, listStyle: 'none', display: 'flex', flexWrap: 'wrap', gap: 1 }}>
          {skillsOf(entry.text).map((skill, index) => (
            <Box key={index} component="li" sx={{ px: 1.5, py: 0.75, borderRadius: 99, bgcolor: 'raise', fontSize: 14 }}>
              {skill}
            </Box>
          ))}
        </Box>
      </Box>
    )
  const more = [periodOf(entry), entry.email, entry.phone, entry.url?.replace(/^https?:\/\//, '')].filter(Boolean).join(', ')
  return (
    <Box sx={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere' }}>
      <Typography variant="h3">{entry.title}</Typography>
      <Typography variant="body2" sx={{ color: 'text.secondary' }}>
        {lineOf(entry)}
      </Typography>
      <Typography variant="body2" sx={{ fontSize: 13, color: 'muted' }}>
        {more}
      </Typography>
      {entry.text && (
        <Typography variant="body2" sx={{ mt: 0.75, whiteSpace: 'pre-line', color: 'text.secondary' }}>
          {entry.text}
        </Typography>
      )}
    </Box>
  )
}
