import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Link from '@mui/material/Link'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useState, type KeyboardEvent, type ReactNode } from 'react'
import { Link as RouterLink, useLocation, useNavigate, useParams } from 'react-router-dom'
import { applicationsApi, cvVersionsApi, cvsApi, offersApi } from '../api/endpoints'
import type { Application, CvVersion, Interview } from '../api/types'
import { ActionsMenu } from '../components/ActionsMenu'
import { Choice, Choices, FileButton, MoreMenu, VersionDialog, useCvFile } from '../components/CvForms'
import { DeleteDialog, FormDialog } from '../components/dialogs'
import { FollowUps } from '../components/FollowUps'
import { Icon, IconTile, type IconName } from '../components/Icon'
import { InterviewDialog } from '../components/InterviewDialog'
import { InterviewMenu, MainButton, PrepButton, canComplete, useInterviewActions, type InterviewActions } from '../components/interviewActions'
import { MoveToMenu } from '../components/MoveToMenu'
import { OfferDialog } from '../components/OfferDialog'
import { Page } from '../components/Page'
import { SelectField } from '../components/SelectField'
import { useToast } from '../components/Toast'
import { Card, CompanyMark, Facts, LoadError, Loading, Pill, StatusPill, Steps, TextBlock, cardSx, tabRowSx, tabSx, type Step } from '../components/ui'
import { useMoveStatus } from '../components/useMoveStatus'
import { formatSize } from '../cv'
import { formatDate, formatDay, formatDayMonth, formatMoney, formatPay, formatTime, formatTimeRange, localDate } from '../format'
import { BENEFITS, JOB_TYPE_LABELS, MODE_LABELS, ROLE_AREA_LABELS, SOURCE_LABELS, WORK_MODEL_LABELS, roundTitle, type Option } from '../labels'
import { useLoad } from '../useLoad'

/** Everything about one application. */
export function ApplicationDetailsPage() {
  const { id = '' } = useParams()
  const { data, setData, error, reload } = useLoad(() => applicationsApi.get(id), [id])

  return (
    <Page title="Application details" tabTitle={data?.company} subtitle="Everything about this job in one place" back="/applications">
      {error ? <LoadError message={error} onRetry={reload} /> : !data ? <Loading /> : <Details key={id} application={data} onChanged={setData} onReload={reload} />}
    </Page>
  )
}

interface Props {
  application: Application
  onChanged: (application: Application) => void
}

const TABS = ['Overview', 'Timeline', 'Documents', 'Notes'] as const

function Details({ application: a, onChanged, onReload }: Props & { onReload: () => Promise<void> }) {
  const navigate = useNavigate()
  const { move, dialog } = useMoveStatus({ onChanged, askDetails: true })
  const actions = useInterviewActions(onReload)
  const { hash } = useLocation()
  const [tab, setTab] = useState<(typeof TABS)[number]>(() => TABS.find((name) => `#${name.toLowerCase()}` === hash) ?? 'Overview')

  /** The arrow keys go through the tabs, as in every tab list. */
  const onKeyDown = (event: KeyboardEvent) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key]
    if (!step) return
    const next = TABS[(TABS.indexOf(tab) + step + TABS.length) % TABS.length]
    setTab(next)
    document.getElementById(`tab-${next}`)?.focus()
  }

  const contents: Record<(typeof TABS)[number], ReactNode> = {
    Overview: <Overview application={a} onShowNotes={() => setTab('Notes')} />,
    Timeline: <Steps steps={eventsOf(a)} />,
    Documents: <Documents application={a} onReload={onReload} />,
    Notes: <Notes key={a.notes} application={a} onChanged={onChanged} />,
  }

  return (
    <>
      <Box sx={{ ...cardSx, p: { xs: 2, md: 2.5 } }}>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 2 }}>
          <Box sx={{ flex: '1 1 260px', display: 'flex', alignItems: 'center', gap: 2, minWidth: 0 }}>
            <CompanyMark company={a.company} size={56} />
            <Box sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '4px 12px' }}>
                <Typography component="h2" sx={{ fontSize: 20, lineHeight: '26px', fontWeight: 600 }}>
                  {a.company}
                </Typography>
                <StatusPill status={a.status} />
              </Box>
              <Typography sx={{ color: 'text.secondary' }}>{a.role}</Typography>
            </Box>
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
            <MoveToMenu item={a} onMove={(to) => move(a, to)} variant="contained" color="primary" />
            <Button component={RouterLink} to={`/applications/${a.id}/edit`} variant="outlined" color="inherit" startIcon={<Icon name="edit" size={16} />}>
              Edit
            </Button>
            <ActionsMenu item={a} onMove={(to) => move(a, to)} onDeleted={() => navigate('/applications', { replace: true })} here />
          </Box>
        </Box>
        <Box component="dl" sx={{ m: 0, mt: 2, p: '12px 20px', display: 'grid', gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', md: '1.35fr 1fr 1.35fr 1fr' }, gap: '12px 16px', border: 1, borderColor: 'tint.bg', borderRadius: '14px', bgcolor: 'calm' }}>
          {[
            ['Salary per month', formatPay(a.salaryMin, a.salaryMax, a.currency) ?? 'Not given'],
            ['Applied on', a.appliedOn ? formatDate(a.appliedOn) : 'Not yet'],
            ['Next step', nextStep(a)],
            ['Deadline', a.deadlineOn ? formatDate(a.deadlineOn) : 'None'],
          ].map(([label, value], index) => (
            <Box key={label} sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>
              <Box component="dt" sx={{ fontSize: 13, color: 'muted' }}>
                {label}
              </Box>
              <Box component="dd" sx={{ m: 0, fontSize: index === 0 ? 18 : 15, lineHeight: '24px', fontWeight: index === 0 ? 700 : 600 }}>
                {value}
              </Box>
            </Box>
          ))}
        </Box>
      </Box>

      <Box sx={{ mt: 2, display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 1fr) 264px', lg: 'minmax(0, 1fr) 312px' }, alignItems: 'start', gap: 2 }}>
        <Box sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 2 }}>
          <Box sx={{ ...cardSx, p: { xs: 2, md: 2.5 }, pt: { xs: 0.75, md: 1 } }}>
            <Box role="tablist" aria-label="About this application" onKeyDown={onKeyDown} sx={tabRowSx}>
              {TABS.map((name) => (
                <Box
                  key={name}
                  component="button"
                  type="button"
                  role="tab"
                  id={`tab-${name}`}
                  aria-selected={tab === name}
                  aria-controls={`panel-${name}`}
                  tabIndex={tab === name ? 0 : -1}
                  onClick={() => setTab(name)}
                  sx={tabSx(tab === name)}
                >
                  {name}
                </Box>
              ))}
            </Box>
            {/* Every part stays on the page, so half-written notes are not lost when another tab is looked at. */}
            {TABS.map((name) => (
              <Box key={name} role="tabpanel" id={`panel-${name}`} aria-labelledby={`tab-${name}`} hidden={tab !== name} sx={{ pt: 2.5 }}>
                {contents[name]}
              </Box>
            ))}
          </Box>
          {tab === 'Overview' && (
            <>
              {(a.status === 'Offer' || a.offer) && <OfferPart application={a} onReload={onReload} />}
              <Interviews application={a} actions={actions} onReload={onReload} />
              <FollowUps application={a} onReload={onReload} />
            </>
          )}
        </Box>
        <Box sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 2 }}>
          <StatusHistory application={a} onChanged={onChanged} />
          <Recruiter application={a} />
        </Box>
      </Box>

      {dialog}
      {actions.dialog}
    </>
  )
}

/** The one thing to do or to wait for now. */
function nextStep(a: Application) {
  if (a.status === 'Rejected' || a.status === 'Withdrawn') return 'None'
  if (a.interviews.some(canComplete)) return 'Write how it went'
  const interview = a.interviews.filter((i) => i.status === 'Scheduled').at(-1)
  if (interview) return `${roundTitle(interview.round)}, ${formatDay(dayOf(interview))}`
  if (a.status === 'Offer') {
    if (!a.offer) return 'Add the offer'
    if (a.offer.answer !== 'Pending') return `Offer ${a.offer.answer.toLowerCase()}`
    return a.offer.decideBy ? `Answer by ${formatDayMonth(a.offer.decideBy)}` : 'Answer the offer'
  }
  const followUp = a.followUps.find((f) => f.doneAtUtc === null)
  if (followUp) return `${followUp.title}, ${formatDay(followUp.dueOn).replace(/^T/, 't')}`
  if (a.status !== 'Saved') return 'Wait for an answer'
  return a.cv || a.cvVersionId ? 'Send the application' : 'Prepare the CV'
}

const dayOf = (i: Interview) => localDate(new Date(i.startsAtUtc))

/** What to call the CV of a job in a line of text. */
const cvName = (a: Application) => a.cvVersionName ?? a.cv?.fileName ?? (a.cv && 'a CV made for this job')

const shortUrl = (url: string) => url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')

const WebLink = ({ href, children }: { href: string; children: ReactNode }) => (
  <Link href={href} target="_blank" rel="noopener noreferrer" sx={{ fontWeight: 500, color: 'tint.text', overflowWrap: 'anywhere' }}>
    {children}
  </Link>
)

function Overview({ application: a, onShowNotes }: { application: Application; onShowNotes: () => void }) {
  const firstLine = a.notes?.split('\n').find((line) => line.trim())
  const facts: [IconName, string, ReactNode][] = [
    ['place', 'Location', a.location],
    ['monitor', 'Work model', a.workModel && WORK_MODEL_LABELS[a.workModel]],
    ['case', 'Job type', a.jobType && JOB_TYPE_LABELS[a.jobType]],
    ['grid', 'Role type', a.roleArea && ROLE_AREA_LABELS[a.roleArea]],
    ['send', 'Source', SOURCE_LABELS[a.source]],
    ['file', 'CV used', cvName(a)],
    ['link', 'Job link', a.jobUrl && <WebLink href={a.jobUrl}>{shortUrl(a.jobUrl).length > 60 ? shortUrl(a.jobUrl).split('/')[0] : shortUrl(a.jobUrl)}</WebLink>],
    [
      'note',
      'Notes',
      firstLine && (
        <Link component="button" type="button" onClick={onShowNotes} title="Show the notes" sx={{ display: 'block', maxWidth: '100%', font: 'inherit', textAlign: 'left', color: 'inherit', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {firstLine}
        </Link>
      ),
    ],
  ]
  return (
    <Box component="dl" sx={{ m: 0, display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))' }, gap: 2 }}>
      {facts.map(([icon, label, value]) => (
        <Box key={label} sx={{ position: 'relative', minWidth: 0, minHeight: 40, pl: 6, overflowWrap: 'anywhere' }}>
          <Box component="dt" sx={{ fontSize: 13, lineHeight: '18px', color: 'muted' }}>
            <Box component="span" sx={{ position: 'absolute', left: 0, top: 2 }}>
              <IconTile name={icon} quiet />
            </Box>
            {label}
          </Box>
          <Box component="dd" sx={{ m: 0, fontWeight: value ? 500 : 400, color: value ? 'text.primary' : 'muted' }}>
            {value || 'Not given'}
          </Box>
        </Box>
      ))}
    </Box>
  )
}

/** Interviews, moves and finished follow-ups together, the newest first. */
function eventsOf(a: Application): Step[] {
  const interviews = a.interviews.map((i) => ({
    on: dayOf(i),
    key: i.id,
    color: i.status === 'Cancelled' ? 'status.Withdrawn' : 'status.Interview',
    title: `${roundTitle(i.round)}${i.status === 'Cancelled' ? ', cancelled' : ''}`,
    when: `${formatDay(dayOf(i))}, ${formatTime(i.startsAtUtc)}, ${MODE_LABELS[i.mode].toLowerCase()}`,
    text: i.resultNotes,
  }))
  const moves = a.timeline.toReversed().map((change) => ({
    on: change.occurredOn,
    key: change.id,
    color: `status.${change.toStatus}`,
    title: change.toStatus === 'Saved' || change.toStatus === 'Applied' ? change.toStatus : `Moved to ${change.toStatus}`,
    when: formatDate(change.occurredOn),
    text: [change.toStatus === 'Applied' && cvName(a) && `Sent with ${cvName(a)}`, change.note].filter(Boolean).join('. '),
  }))
  const done = a.followUps.flatMap((f) => {
    if (f.doneAtUtc === null) return []
    const on = localDate(new Date(f.doneAtUtc))
    return [{ on, key: f.id, color: 'status.Offer', title: `Follow-up done: ${f.title}`, when: formatDate(on) }]
  })
  // The sort keeps this order for events of the same day.
  return [...interviews, ...moves, ...done].sort((x, y) => y.on.localeCompare(x.on))
}

function Documents({ application: a, onReload }: { application: Application; onReload: () => Promise<void> }) {
  const navigate = useNavigate()
  const toast = useToast()
  const versions = useLoad(cvVersionsApi.list, [])
  const [dialog, setDialog] = useState<'choose' | 'version' | 'remove' | null>(null)
  const owner = `/applications/${a.id}` as const
  const cv = a.cv
  const isSent = a.timeline.some((change) => change.toStatus === 'Applied')

  const run = async (action: () => Promise<unknown>) => {
    try {
      await action()
      await onReload()
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Something went wrong.')
    }
  }
  const upload = (file: File) => run(() => cvsApi.upload(owner, file))
  const replacement = useCvFile(upload)

  /** Opens the CV. Going back from it leads to this tab again. */
  const open = (id: string, pdf = false) => {
    navigate('#documents', { replace: true })
    navigate(`/cvs/${id}${pdf ? '?pdf' : ''}`)
  }

  if (!cv)
    return (
      <>
        {a.cvVersionName && (
          <Box sx={{ mb: 3 }}>
            <Typography variant="h3" component="h2" sx={{ mb: 1.5 }}>
              {isSent ? 'CV you sent' : 'CV you chose'}
            </Typography>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px 16px', p: 2, border: 1, borderColor: 'divider', borderRadius: '12px' }}>
              <IconTile name="file" size={42} />
              <Box sx={{ flex: '1 1 160px', minWidth: 0, overflowWrap: 'anywhere' }}>
                <Typography variant="h3">{a.cvVersionName}</Typography>
                <Typography variant="body2" sx={{ color: 'muted' }}>
                  Only the name is saved here
                </Typography>
              </Box>
              <Button size="small" variant="outlined" color="inherit" onClick={() => run(() => applicationsApi.change(a.id, { cvVersionId: null }))}>
                Remove
              </Button>
            </Box>
          </Box>
        )}
        <Typography variant="h3" component="h2">
          {a.cvVersionName ? 'Add the CV itself' : 'Prepare a CV for this job'}
        </Typography>
        <Typography variant="body2" sx={{ mt: 0.5, mb: 1.75, color: 'text.secondary' }}>
          The job gets its own copy. Your profile and your other CVs stay as they are.
        </Typography>
        <Choices>
          <Choice icon="copy" title="Start from a version" text="Pick a saved CV, then change it for this job or use it as it is.">
            <Button variant="contained" disabled={!versions.data?.length} onClick={() => setDialog('choose')}>
              Choose a version
            </Button>
          </Choice>
          <Choice icon="account" title="Start from My Profile" text="Choose what fits this job from everything in your profile.">
            <Button
              variant="outlined"
              color="inherit"
              onClick={async () => {
                try {
                  open((await cvsApi.make(owner, null)).id)
                } catch (e) {
                  toast(e instanceof Error ? e.message : 'Something went wrong.')
                }
              }}
            >
              Make a CV
            </Button>
          </Choice>
          <Choice icon="upload" title="Attach a file" text="A PDF or Word file you already have, up to 5 MB.">
            <FileButton onFile={upload}>Upload</FileButton>
          </Choice>
        </Choices>
        {versions.error && <LoadError message={versions.error} onRetry={versions.reload} />}
        {dialog === 'choose' && versions.data && <ChooseVersionDialog application={a} versions={versions.data} onClose={() => setDialog(null)} onDone={onReload} onOpen={open} />}
      </>
    )

  return (
    <>
      <Typography variant="h3" component="h2" sx={{ mb: 1.5 }}>
        {isSent ? 'CV you sent' : 'CV for this job'}
      </Typography>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '12px 16px', p: 2, border: 1, borderColor: 'divider', borderRadius: '12px' }}>
        <IconTile name="file" size={42} />
        <Box sx={{ flex: '1 1 200px', minWidth: 0, overflowWrap: 'anywhere' }}>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1 }}>
            <Typography variant="h3">{cv.fileName ?? `CV for ${a.company}`}</Typography>
            {isSent && a.appliedOn && <Pill color="good">Sent {formatDate(a.appliedOn)}</Pill>}
            {!isSent && <Pill color="tint">Ready to send</Pill>}
          </Box>
          <Typography variant="body2" sx={{ color: 'muted' }}>
            {[cv.startedFrom && `Started from ${cv.startedFrom}`, cv.fileSize && formatSize(cv.fileSize)].filter(Boolean).join(', ') || 'Made for this job'}
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1 }}>
          {cv.fileName ? (
            <Button size="small" variant="outlined" color="inherit" startIcon={<Icon name="download" size={16} />} onClick={() => run(() => cvsApi.download(cv.id, cv.fileName!))}>
              Download
            </Button>
          ) : (
            <>
              <Button size="small" variant="outlined" color="inherit" onClick={() => open(cv.id)}>
                Open
              </Button>
              <Button size="small" variant="outlined" color="inherit" startIcon={<Icon name="download" size={16} />} onClick={() => open(cv.id, true)}>
                PDF
              </Button>
            </>
          )}
          <MoreMenu
            label="More actions for this CV"
            items={[
              cv.isLocked && { icon: 'edit', text: 'Unlock', onClick: () => void run(() => cvsApi.unlock(cv.id)) },
              isSent && !cv.isLocked && { icon: 'lock', text: 'Lock', onClick: () => void run(() => cvsApi.lock(cv.id)) },
              !cv.isLocked && cv.fileName && { icon: 'upload', text: 'Replace the file', onClick: replacement.open },
              { icon: 'copy', text: 'Save as a CV version', onClick: () => setDialog('version') },
              !cv.isLocked && { icon: 'trash', text: 'Remove from this job', danger: true, onClick: () => setDialog('remove') },
            ]}
          />
          {replacement.input}
        </Box>
      </Box>
      <Box sx={{ display: 'flex', gap: 1, mt: 1.5, fontSize: 14, lineHeight: '21px', color: 'text.secondary' }}>
        <Icon name={cv.isLocked ? 'lock' : 'copy'} size={17} />
        <span>
          {cv.isLocked
            ? 'This is the copy you sent, so it is locked. Later changes to My Profile or to a CV version do not change it. You can unlock it from the menu.'
            : isSent
              ? 'This CV is open for changes. Lock it again from the menu when it is the same as the one you sent.'
              : 'This CV belongs only to this job. It is locked when you move the job to Applied.'}
        </span>
      </Box>
      {dialog === 'version' && (
        <VersionDialog
          title="Save as a CV version"
          onClose={() => setDialog(null)}
          onSave={async (name, note) => {
            await cvsApi.saveAsVersion(cv.id, name, note)
            toast(`Saved as ${name}`)
          }}
        />
      )}
      {dialog === 'remove' && (
        <DeleteDialog
          title="Remove this CV?"
          text="Only the copy of this job is deleted. My Profile and your CV versions stay. This cannot be undone."
          onClose={() => setDialog(null)}
          onDelete={async () => {
            await cvsApi.remove(cv.id)
            await onReload()
          }}
        />
      )}
    </>
  )
}

function ChooseVersionDialog({ application: a, versions, onClose, onDone, onOpen }: { application: Application; versions: CvVersion[]; onClose: () => void; onDone: () => Promise<void>; onOpen: (id: string) => void }) {
  const toast = useToast()
  const options = versions.filter((v) => !v.isArchived || v.id === a.cvVersionId).toSorted((x, y) => Number(y.document !== null) - Number(x.document !== null))
  const [id, setId] = useState(options[0]?.id ?? '')
  const chosen = options.find((v) => v.id === id)

  const choose = async () => {
    if (!chosen) return
    if (chosen.document) {
      const cv = await cvsApi.make(`/applications/${a.id}`, chosen.id)
      if (cv.content) toast('This job has its own copy now', { label: 'Change it', onClick: () => onOpen(cv.id) })
    } else {
      await applicationsApi.change(a.id, { cvVersionId: chosen.id })
    }
    await onDone()
  }

  return (
    <FormDialog title="Start from which version?" submitLabel="Use it" onClose={onClose} onSubmit={choose}>
      <SelectField name="usedCv" label="CV version" options={options.map((v): Option => [v.id, v.document ? v.name : `${v.name} (name only)`])} value={id} onChange={(e) => setId(e.target.value)} />
      <Typography variant="body2" sx={{ color: 'muted' }}>
        {chosen?.document ? 'The job gets a copy. The version stays as it is.' : 'Only the name is remembered, because this version has no CV yet.'}
      </Typography>
    </FormDialog>
  )
}

function Notes({ application: a, onChanged }: Props) {
  const toast = useToast()
  const [notes, setNotes] = useState(a.notes ?? '')
  const [busy, setBusy] = useState(false)

  const save = async () => {
    setBusy(true)
    try {
      onChanged(await applicationsApi.change(a.id, { notes: notes || null }))
      toast('Notes saved')
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Could not save.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <TextField multiline minRows={7} placeholder="Anything to remember about this job" value={notes} onChange={(e) => setNotes(e.target.value)} slotProps={{ htmlInput: { 'aria-label': 'Notes', maxLength: 4000 } }} />
      <Box sx={{ mt: 1.5, textAlign: 'right' }}>
        <Button size="small" variant="contained" onClick={save} disabled={busy || notes === (a.notes ?? '')}>
          Save notes
        </Button>
      </Box>
    </>
  )
}

function OfferPart({ application: { id, offer }, onReload }: { application: Application; onReload: () => Promise<void> }) {
  const [dialog, setDialog] = useState<'edit' | 'delete' | null>(null)
  const benefits = offer && BENEFITS.filter(([name]) => offer[name]).map(([, label]) => label).join(', ')

  const small = { size: 'small', variant: 'outlined', color: 'inherit' } as const

  return (
    <Card
      title="Offer"
      aside={
        offer ? (
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
            <Button component={RouterLink} to={`/offers?offer=${id}`} {...small}>
              Compare and answer
            </Button>
            <Button aria-label="Edit offer" onClick={() => setDialog('edit')} {...small}>
              Edit
            </Button>
            <Button aria-label="Delete offer" onClick={() => setDialog('delete')} {...small}>
              Delete
            </Button>
          </Box>
        ) : (
          <AddButton onClick={() => setDialog('edit')}>Add offer</AddButton>
        )
      }
    >
      {offer && (
        <Facts
          items={[
            ['Monthly salary', formatMoney(offer.monthlySalary, offer.currency)],
            ['Yearly bonus', formatMoney(offer.yearlyBonus, offer.currency)],
            ['Yearly total', formatMoney(offer.yearlyTotal, offer.currency)],
            ['Decide by', offer.decideBy && formatDate(offer.decideBy)],
            ['Start date', offer.startsOn && formatDate(offer.startsOn)],
            ['Benefits', benefits],
            ['Pros', offer.pros && <TextBlock>{offer.pros}</TextBlock>],
            ['Cons', offer.cons && <TextBlock>{offer.cons}</TextBlock>],
          ]}
        />
      )}
      {!offer && (
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          Add the salary and benefits to compare this offer with others.
        </Typography>
      )}
      {dialog === 'edit' && <OfferDialog applicationId={id} offer={offer} onClose={() => setDialog(null)} onSaved={onReload} />}
      {dialog === 'delete' && (
        <DeleteDialog
          title="Delete this offer?"
          text="The application stays. This cannot be undone."
          onClose={() => setDialog(null)}
          onDelete={async () => {
            await offersApi.remove(id)
            await onReload()
          }}
        />
      )}
    </Card>
  )
}

function Interviews({ application, actions, onReload }: { application: Application; actions: InterviewActions; onReload: () => Promise<void> }) {
  const [adding, setAdding] = useState(false)
  const active = !['Saved', 'Rejected', 'Withdrawn'].includes(application.status)

  return (
    <Card title="Interviews" aside={active && <AddButton onClick={() => setAdding(true)}>Add interview</AddButton>}>
      {application.interviews.length === 0 && (
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          {active ? 'No interview yet.' : 'You can add interviews while the application is active.'}
        </Typography>
      )}
      <Box sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 1.25 }}>
        {application.interviews.map((i) => (
          <InterviewRow key={i.id} interview={i} actions={actions} />
        ))}
      </Box>
      {adding && <InterviewDialog application={application} onClose={() => setAdding(false)} onSaved={onReload} />}
    </Card>
  )
}

function InterviewRow({ interview: i, actions }: { interview: Interview; actions: InterviewActions }) {
  const planned = i.status === 'Scheduled'
  return (
    <Box
      component="article"
      sx={(theme) => ({
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: 1.5,
        p: 1.75,
        border: 1,
        borderRadius: '12px',
        borderColor: planned ? `color-mix(in srgb, ${theme.vars!.palette.warn.main} 35%, transparent)` : 'divider',
        bgcolor: planned ? `color-mix(in srgb, ${theme.vars!.palette.warn.bg} 50%, ${theme.vars!.palette.card})` : 'transparent',
      })}
    >
      <Box sx={{ flex: '1 1 240px', display: 'flex', gap: 1.5, alignItems: 'center', minWidth: 0 }}>
        <Box component="span" sx={{ display: 'grid', placeItems: 'center', flex: 'none', width: 42, height: 42, borderRadius: '11px', color: planned ? 'warn.text' : 'text.secondary', bgcolor: planned ? 'warn.bg' : 'raise' }}>
          <Icon name="interviews" size={20} />
        </Box>
        <Box sx={{ minWidth: 0, fontSize: 14, overflowWrap: 'anywhere' }}>
          <Typography variant="h3">
            {roundTitle(i.round)}
            {!planned && `, ${i.status.toLowerCase()}`}
          </Typography>
          <Box sx={{ color: 'text.secondary' }}>
            {formatDay(dayOf(i))}, {formatTimeRange(i.startsAtUtc, i.durationMinutes)}, {MODE_LABELS[i.mode].toLowerCase()}
          </Box>
          {i.location && <Box sx={{ color: 'text.secondary' }}>{i.location}</Box>}
          {i.meetingUrl && <WebLink href={i.meetingUrl}>{shortUrl(i.meetingUrl)}</WebLink>}
          {i.resultNotes && <TextBlock>{i.resultNotes}</TextBlock>}
        </Box>
      </Box>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, ml: 'auto' }}>
        {planned && !canComplete(i) && <PrepButton interview={i} actions={actions} />}
        <MainButton interview={i} actions={actions} />
        <InterviewMenu interview={i} actions={actions} here />
      </Box>
    </Box>
  )
}

const AddButton = ({ onClick, children }: { onClick: () => void; children: ReactNode }) => (
  <Button size="small" variant="outlined" color="inherit" startIcon={<Icon name="add" size={16} />} onClick={onClick}>
    {children}
  </Button>
)

/** Status changes, newest first. Only the latest one can be undone. */
function StatusHistory({ application, onChanged }: Props) {
  const toast = useToast()
  const [busy, setBusy] = useState(false)
  const rows = application.timeline.toReversed()

  const undo = async () => {
    setBusy(true)
    try {
      onChanged(await applicationsApi.undoStatus(application.id, rows[0].id))
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Could not undo.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Box component="section" aria-label="Status history" sx={{ ...cardSx, borderColor: 'tint.bg', bgcolor: 'calm', p: { xs: 2, md: 2.5 } }}>
      <Typography variant="h2" sx={{ mb: 1.5 }}>
        Status history
      </Typography>
      <Steps
        steps={rows.map((row, index) => ({
          key: row.id,
          color: `status.${row.toStatus}`,
          title: row.toStatus,
          when: formatDate(row.occurredOn),
          action: index === 0 && row.fromStatus && (
            <Button size="small" variant="outlined" color="inherit" startIcon={<Icon name="undo" size={15} />} onClick={undo} disabled={busy} aria-label={`Undo the move to ${row.toStatus}`} sx={{ mt: 0.75 }}>
              Undo
            </Button>
          ),
        }))}
      />
    </Box>
  )
}

function Recruiter({ application: a }: { application: Application }) {
  const lines: [IconName, string | null, string | null][] = [
    ['mail', a.recruiterEmail, a.recruiterEmail && `mailto:${a.recruiterEmail}`],
    ['phone', a.recruiterPhone, a.recruiterPhone && `tel:${a.recruiterPhone.replace(/[^\d+]/g, '')}`],
  ]
  const empty = !a.recruiterName && !a.recruiterEmail && !a.recruiterPhone && !a.recruiterLinkedIn
  const lineSx = { display: 'flex', alignItems: 'center', gap: 1.25, mt: 1, fontSize: 14, color: 'tint.text', overflowWrap: 'anywhere' } as const
  return (
    <Card title="Recruiter">
      {empty && (
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          No contact yet. You can add one under Edit.
        </Typography>
      )}
      {a.recruiterName && (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 0.5, overflowWrap: 'anywhere' }}>
          <CompanyMark company={a.recruiterName} size={38} />
          <Typography variant="h3" component="p" sx={{ minWidth: 0 }}>
            {a.recruiterName}
          </Typography>
        </Box>
      )}
      {lines.map(
        ([icon, text, href]) =>
          text && (
            <Box key={icon} sx={lineSx}>
              <Icon name={icon} size={17} />
              <Link href={href!} sx={{ minWidth: 0, color: 'inherit' }}>
                {text}
              </Link>
            </Box>
          ),
      )}
      {a.recruiterLinkedIn && (
        <Box sx={lineSx}>
          <Icon name="link" size={17} />
          <WebLink href={a.recruiterLinkedIn}>LinkedIn profile</WebLink>
        </Box>
      )}
    </Card>
  )
}
