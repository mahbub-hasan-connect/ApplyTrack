import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useEffect, useState, type ReactNode } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ApiError } from '../api/client'
import { cvsApi, profileApi } from '../api/endpoints'
import type { CvContent, CvDocument, CvEntry, CvField, CvSection, CvSectionKind } from '../api/types'
import { useAuth } from '../auth/AuthContext'
import { CheckField } from '../components/CheckField'
import { EntryDialog, PersonalFields, VersionDialog } from '../components/CvForms'
import { CvPreview, printCv } from '../components/CvPaper'
import { FormDialog } from '../components/dialogs'
import { Icon } from '../components/Icon'
import { Page } from '../components/Page'
import { useToast } from '../components/Toast'
import { Card, EmptyState, LoadError, Loading } from '../components/ui'
import { CONTACT_FIELDS, OPTIONAL_FIELDS, lineOf, missingFrom, moved, putEntry, sectionOf, titleOf, withSection } from '../cv'
import { useDraft } from '../useDraft'
import { useLoad } from '../useLoad'

const messageOf = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong.')

/** One CV: what goes in on the left, the page as it will look on the right. */
export function CvPage() {
  const { id = '' } = useParams()
  const { data, setData, error, reload } = useLoad(async () => {
    const [cv, profile] = await Promise.all([cvsApi.get(id), profileApi.get()])
    return { cv, profile: profile.content, photo: cv.hasPhoto ? URL.createObjectURL(await cvsApi.photo(id)) : null }
  }, [id])

  if (data?.cv.content) return <Editor key={id} cv={data.cv} content={data.cv.content} profile={data.profile} photo={data.photo} onSaved={(cv) => setData({ ...data, cv })} />
  return (
    <Page title="CV" showAdd={false} back="/profile#cv-versions">
      {error ? <LoadError message={error} onRetry={reload} /> : !data ? <Loading /> : <EmptyState title="This CV is a file" text="Download it from the place where you added it." />}
    </Page>
  )
}

type Dialog = 'personal' | 'summary' | 'add' | 'version' | { kind: CvSectionKind; entry: CvEntry }

function Editor({ cv, content: saved, profile, photo, onSaved }: { cv: CvDocument; content: CvContent; profile: CvContent; photo: string | null; onSaved: (cv: CvDocument) => void }) {
  const toast = useToast()
  const { user, photoUrl } = useAuth()
  const [params, setParams] = useSearchParams()
  const draft = useDraft(`cv.${cv.id}`, saved, cv.updatedAtUtc)
  const [dialog, setDialog] = useState<Dialog | null>(null)
  const [busy, setBusy] = useState(false)
  const [conflict, setConflict] = useState<string | null>(null)
  const content = cv.isLocked ? saved : draft.value
  const isChanged = draft.isChanged && !cv.isLocked
  const isForJob = cv.applicationId !== null
  const fileName = [content.personal.fullName, 'CV', isForJob && cv.name].filter(Boolean).join(' ')

  /** Runs one request at a time and tells whether it worked. */
  const run = async (action: () => Promise<unknown>) => {
    setBusy(true)
    setConflict(null)
    try {
      await action()
      return true
    } catch (e) {
      if (e instanceof ApiError && e.status === 409) setConflict(e.message)
      else toast(messageOf(e))
      return false
    } finally {
      setBusy(false)
    }
  }

  const save = (overwrite = false) =>
    run(async () => {
      onSaved(await cvsApi.save(cv.id, content, overwrite ? undefined : draft.startedFrom))
      draft.clear()
      toast('CV saved')
    })

  // What is printed is what is saved, so the user can always see later what a PDF had in it.
  const print = async () => {
    if (!isChanged || (await save())) setTimeout(() => printCv(fileName))
  }

  // The PDF buttons of the lists lead here, because the page must be drawn before it can be printed.
  const wantsPdf = params.has('pdf')
  useEffect(() => {
    if (!wantsPdf) return
    const timer = setTimeout(async () => {
      await document.fonts.ready
      setParams({}, { replace: true })
      printCv(fileName)
    }, 400)
    return () => clearTimeout(timer)
  }, [wantsPdf, fileName, setParams])

  return (
    <Page
      title={isForJob ? `CV for ${cv.name}` : cv.name}
      subtitle={cv.role ?? 'CV version'}
      showAdd={false}
      back={isForJob ? `/applications/${cv.applicationId}#documents` : '/profile#cv-versions'}
      actions={
        <>
          <Button variant="outlined" color="inherit" startIcon={<Icon name="download" />} disabled={busy} onClick={print}>
            Download PDF
          </Button>
          {!cv.isLocked && (
            <Button variant="contained" disabled={busy || !isChanged} onClick={() => save()}>
              Save CV
            </Button>
          )}
        </>
      }
    >
      <Banner cv={cv} onSaveAsVersion={() => setDialog('version')} />
      {conflict && (
        <Alert
          severity="warning"
          sx={{ mb: 2 }}
          action={
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
              <Button
                size="small"
                color="inherit"
                onClick={() =>
                  run(async () => {
                    onSaved(await cvsApi.get(cv.id))
                    draft.clear()
                  })
                }
              >
                Load the new version
              </Button>
              <Button size="small" color="inherit" onClick={() => save(true)}>
                Save mine anyway
              </Button>
            </Box>
          }
        >
          {conflict}
        </Alert>
      )}
      {isChanged && (
        <Box role="status" sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1, fontSize: 14, color: 'text.secondary' }}>
          Not saved yet. Your changes are kept on this device.
          <Button size="small" color="inherit" onClick={draft.clear}>
            Undo changes
          </Button>
        </Box>
      )}
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 0.85fr) minmax(0, 1fr)' }, alignItems: 'start', gap: 2.5 }}>
        {cv.isLocked ? (
          <Card tile="lock" title="This CV is locked" subtitle="It is the copy you sent">
            <Typography sx={{ mb: 2, lineHeight: '22px', color: 'text.secondary' }}>
              Later changes to My Profile or to a CV version do not change it. Unlock it only when you need to correct what you sent.
            </Typography>
            <Button variant="outlined" color="inherit" disabled={busy} onClick={() => run(async () => onSaved(await cvsApi.unlock(cv.id)))}>
              Unlock
            </Button>
          </Card>
        ) : (
          <WhatGoesIn content={content} profile={profile} canShowPhoto={cv.hasPhoto || Boolean(user?.photoId)} onChange={draft.change} onOpen={setDialog} />
        )}
        <CvPreview content={content} photoUrl={photo ?? photoUrl} />
      </Box>

      {dialog === 'personal' && <PersonalDialog content={content} onChange={draft.change} onClose={() => setDialog(null)} />}
      {dialog === 'summary' && <SummaryDialog content={content} onChange={draft.change} onClose={() => setDialog(null)} />}
      {dialog === 'add' && <AddDialog content={content} profile={profile} onChange={draft.change} onClose={() => setDialog(null)} />}
      {dialog === 'version' && (
        <VersionDialog
          title="Save as a CV version"
          onClose={() => setDialog(null)}
          onSave={async (name, note) => {
            if (isChanged && !(await save())) throw new Error('Save this CV first.')
            await cvsApi.saveAsVersion(cv.id, name, note)
            toast(`Saved as ${name}`)
          }}
        />
      )}
      {dialog !== null && typeof dialog === 'object' && (
        <EntryDialog
          kind={dialog.kind}
          entry={dialog.entry}
          note="Only this CV changes."
          onClose={() => setDialog(null)}
          onSave={async (entry) => draft.change(withSection(content, dialog.kind, { entries: putEntry(sectionOf(content, dialog.kind).entries, entry) }))}
        />
      )}
    </Page>
  )
}

/** Says what a change here reaches. */
const Banner = ({ cv, onSaveAsVersion }: { cv: CvDocument; onSaveAsVersion: () => void }) => (
  <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px 14px', mb: 2, p: '12px 16px', borderRadius: '12px', bgcolor: 'tint.bg', color: 'tint.text', fontSize: 14, lineHeight: '20px' }}>
    <Icon name="copy" />
    <Box sx={{ flex: '1 1 260px', minWidth: 0, overflowWrap: 'anywhere' }}>
      <b>{cv.applicationId ? `This CV is only for ${cv.name}. ` : 'This version is its own copy. '}</b>
      {cv.startedFrom && `It started as a copy of ${cv.startedFrom}. `}
      Changes here do not touch My Profile or your other CVs.
    </Box>
    {cv.applicationId && (
      <Button size="small" variant="outlined" color="inherit" onClick={onSaveAsVersion} sx={{ color: 'text.primary' }}>
        Save as a CV version
      </Button>
    )}
  </Box>
)

const FIELDS: [CvField, string][] = [
  ['Email', 'Email'],
  ['Phone', 'Phone'],
  ['City', 'City'],
  ['Links', 'Links'],
  ['Photo', 'Photo'],
  ...OPTIONAL_FIELDS.map((f): [CvField, string] => [f.field!, f.label]),
]

const nameOf = (field: CvField) => [...CONTACT_FIELDS, ...OPTIONAL_FIELDS].find((f) => f.field === field)?.name

interface PartProps {
  content: CvContent
  profile: CvContent
  onChange: (content: CvContent) => void
}

function WhatGoesIn({ content, profile, canShowPhoto, onChange, onOpen }: PartProps & { canShowPhoto: boolean; onOpen: (dialog: Dialog) => void }) {
  const toast = useToast()

  const show = (field: CvField, on: boolean) => {
    const name = nameOf(field)
    const shown = on ? [...content.shown, field] : content.shown.filter((f) => f !== field)
    if (!on || (name && content.personal[name])) return onChange({ ...content, shown })
    if (!name) return canShowPhoto ? onChange({ ...content, shown }) : toast('You have no photo yet. Add one in Settings first.')
    // Something the profile got after this CV was made can be used at once. Otherwise there is nothing to print yet.
    if (profile.personal[name]) return onChange({ ...content, shown, personal: { ...content.personal, [name]: profile.personal[name] } })
    toast('This is empty. Fill it in first, then turn it on.')
    onOpen('personal')
  }

  return (
    <Card tile="file" title="What goes in" subtitle="Tick, reorder or change the words">
      <Box sx={{ display: 'flex', alignItems: 'center' }}>
        <Box sx={{ flex: 1 }}>
          <Typography variant="h3">Personal details</Typography>
          <Typography variant="body2" sx={{ color: 'muted' }}>
            Your name is always on the CV
          </Typography>
        </Box>
        <Tool label="Change the personal details in this CV" icon="edit" onClick={() => onOpen('personal')} />
      </Box>
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(128px, 1fr))', columnGap: 1, mt: 0.5, mb: 1, '& label': { minHeight: { md: 38 } }, '& .MuiFormControlLabel-label': { fontSize: 14, lineHeight: '18px' } }}>
        {FIELDS.map(([field, label]) => (
          <CheckField key={field} label={label} checked={content.shown.includes(field)} onChange={(on) => show(field, on)} />
        ))}
      </Box>
      {content.sections.map((section, index) => (
        <SectionRows key={section.kind} section={section} index={index} content={content} profile={profile} onChange={onChange} onOpen={onOpen} />
      ))}
      <Button size="small" startIcon={<Icon name="add" size={16} />} onClick={() => onOpen('add')} sx={{ mt: 1.5 }}>
        Add something from My Profile
      </Button>
    </Card>
  )
}

const Tool = ({ label, icon, disabled, onClick }: { label: string; icon: 'up' | 'down' | 'edit'; disabled?: boolean; onClick: () => void }) => (
  <IconButton aria-label={label} disabled={disabled} onClick={onClick} sx={{ flex: 'none', width: { xs: 40, md: 32 }, height: { xs: 44, md: 32 }, color: 'text.secondary' }}>
    <Icon name={icon} size={17} />
  </IconButton>
)

function MoveTools({ name, index, count, onMove }: { name: string; index: number; count: number; onMove: (step: -1 | 1) => void }) {
  return (
    <>
      <Tool label={`Move ${name} up`} icon="up" disabled={index === 0} onClick={() => onMove(-1)} />
      <Tool label={`Move ${name} down`} icon="down" disabled={index === count - 1} onClick={() => onMove(1)} />
    </>
  )
}

const wordsOf = (entry: CvEntry) => JSON.stringify(Object.entries({ ...entry, isIncluded: true }).filter(([, value]) => value).toSorted())

function SectionRows({ section, index, content, profile, onChange, onOpen }: PartProps & { section: CvSection; index: number; onOpen: (dialog: Dialog) => void }) {
  const { kind, isIncluded, entries } = section
  const title = titleOf(kind)
  const change = (part: Partial<CvSection>) => onChange(withSection(content, kind, part))
  const isEmpty = kind === 'Summary' ? !content.personal.summary : entries.length === 0

  const noteOf = (entry: CvEntry) => {
    const original = sectionOf(profile, kind).entries.find((e) => e.id === entry.id)
    return [kind !== 'Skills' && lineOf(entry), original && wordsOf(original) !== wordsOf(entry) && 'Different from My Profile'].filter(Boolean).join('. ')
  }

  return (
    <Box sx={{ py: 0.5, borderTop: 1, borderColor: 'divider' }}>
      <Row
        label={<b>{title}</b>}
        note={isEmpty ? 'Empty' : kind === 'References' && !isIncluded ? "Off. Contains another person's contact details" : undefined}
        checked={isIncluded}
        onCheck={(on) => change({ isIncluded: on })}
      >
        {kind === 'Summary' && <Tool label="Change the summary in this CV" icon="edit" onClick={() => onOpen('summary')} />}
        <MoveTools name={title} index={index} count={content.sections.length} onMove={(step) => onChange({ ...content, sections: moved(content.sections, index, step) })} />
      </Row>
      {isIncluded &&
        entries.map((entry, position) => (
          <Box key={entry.id} sx={{ pl: 3.5 }}>
            <Row label={entry.title} note={noteOf(entry)} checked={entry.isIncluded} onCheck={(on) => change({ entries: putEntry(entries, { ...entry, isIncluded: on }) })}>
              <Tool label={`Change ${entry.title} in this CV`} icon="edit" onClick={() => onOpen({ kind, entry })} />
              {entries.length > 1 && <MoveTools name={entry.title!} index={position} count={entries.length} onMove={(step) => change({ entries: moved(entries, position, step) })} />}
            </Row>
          </Box>
        ))}
    </Box>
  )
}

const Row = ({ label, note, checked, onCheck, children }: { label: ReactNode; note?: string; checked: boolean; onCheck: (checked: boolean) => void; children: ReactNode }) => (
  <Box sx={{ display: 'flex', alignItems: 'center' }}>
    <Box sx={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere', '& > label': { display: 'flex' }, '& .MuiFormControlLabel-label': { minWidth: 0 } }}>
      <CheckField
        label={
          <>
            {label}
            {note && <Box component="span" sx={{ display: 'block', fontSize: 13, lineHeight: '18px', color: 'muted' }}>{note}</Box>}
          </>
        }
        checked={checked}
        onChange={onCheck}
      />
    </Box>
    {children}
  </Box>
)

interface DialogProps {
  content: CvContent
  onChange: (content: CvContent) => void
  onClose: () => void
}

function PersonalDialog({ content, onChange, onClose }: DialogProps) {
  const [personal, setPersonal] = useState(content.personal)
  return (
    <FormDialog wide title="Personal details in this CV" submitLabel="Use these" onClose={onClose} onSubmit={async () => onChange({ ...content, personal })}>
      <div>
        <PersonalFields values={personal} onChange={setPersonal} />
      </div>
    </FormDialog>
  )
}

function SummaryDialog({ content, onChange, onClose }: DialogProps) {
  const [summary, setSummary] = useState(content.personal.summary ?? '')
  return (
    <FormDialog wide title="Summary in this CV" submitLabel="Use this" onClose={onClose} onSubmit={async () => onChange({ ...content, personal: { ...content.personal, summary: summary.trim() || null } })}>
      <TextField id="cvSummary" label="Short summary" multiline minRows={5} maxRows={12} value={summary} onChange={(e) => setSummary(e.target.value)} slotProps={{ htmlInput: { maxLength: 2000 } }} />
    </FormDialog>
  )
}

/** Entries that were added to the profile after this CV was made. */
function AddDialog({ content, profile, onChange, onClose }: DialogProps & { profile: CvContent }) {
  const navigate = useNavigate()
  const missing = missingFrom(content, profile)
  const [chosen, setChosen] = useState<string[]>([])

  const add = async () =>
    onChange(
      missing
        .filter(({ entry }) => chosen.includes(entry.id))
        .toReversed()
        .reduce((result, { kind, entry }) => withSection(result, kind, { isIncluded: true, entries: [{ ...entry, isIncluded: true }, ...sectionOf(result, kind).entries] }), content),
    )

  if (missing.length === 0)
    return (
      <FormDialog title="Add something from My Profile" submitLabel="Open My Profile" onClose={onClose} onSubmit={async () => navigate('/profile')}>
        <Typography sx={{ lineHeight: '22px', color: 'text.secondary' }}>This CV already has everything from My Profile. Add something new there first, then choose it here.</Typography>
      </FormDialog>
    )
  return (
    <FormDialog title="Add something from My Profile" submitLabel="Add" onClose={onClose} onSubmit={add}>
      <Box sx={{ display: 'grid' }}>
        {missing.map(({ kind, entry }) => (
          <CheckField
            key={entry.id}
            label={`${entry.title} (${titleOf(kind)})`}
            checked={chosen.includes(entry.id)}
            onChange={(on) => setChosen(on ? [...chosen, entry.id] : chosen.filter((id) => id !== entry.id))}
          />
        ))}
      </Box>
    </FormDialog>
  )
}
