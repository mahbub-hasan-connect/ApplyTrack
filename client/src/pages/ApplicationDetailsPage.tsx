import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Link from '@mui/material/Link'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useState, type KeyboardEvent, type ReactNode } from 'react'
import { Link as RouterLink, useNavigate, useParams } from 'react-router-dom'
import { applicationsApi, cvVersionsApi, offersApi } from '../api/endpoints'
import type { Application, CvVersion, Interview } from '../api/types'
import { ActionsMenu } from '../components/ActionsMenu'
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
import { Card, CompanyMark, Facts, LoadError, Loading, StatusPill, Steps, TextBlock, cardSx, tabRowSx, tabSx, type Step } from '../components/ui'
import { useMoveStatus } from '../components/useMoveStatus'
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
  const [tab, setTab] = useState<(typeof TABS)[number]>('Overview')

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
    Documents: <Documents application={a} onChanged={onChanged} />,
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
  return a.status === 'Saved' ? 'Send the application' : 'Wait for an answer'
}

const dayOf = (i: Interview) => localDate(new Date(i.startsAtUtc))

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
    ['file', 'CV used', a.cvVersionName],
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
    text: [change.toStatus === 'Applied' && a.cvVersionName && `Sent with ${a.cvVersionName}`, change.note].filter(Boolean).join('. '),
  }))
  const done = a.followUps.flatMap((f) => {
    if (f.doneAtUtc === null) return []
    const on = localDate(new Date(f.doneAtUtc))
    return [{ on, key: f.id, color: 'status.Offer', title: `Follow-up done: ${f.title}`, when: formatDate(on) }]
  })
  // The sort keeps this order for events of the same day.
  return [...interviews, ...moves, ...done].sort((x, y) => y.on.localeCompare(x.on))
}

function Documents({ application: a, onChanged }: Props) {
  const { data, error, reload } = useLoad(cvVersionsApi.list, [])
  const [changing, setChanging] = useState(false)
  const used = data?.find((cv) => cv.id === a.cvVersionId)
  if (error) return <LoadError message={error} onRetry={reload} />
  return (
    <>
      <Typography variant="h3" component="h2" sx={{ mb: 1.5 }}>
        CV you sent
      </Typography>
      {a.cvVersionId ? (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, p: 2, border: 1, borderColor: 'divider', borderRadius: '12px' }}>
          <IconTile name="file" size={42} />
          <Box sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>
            <Typography variant="h3">{a.cvVersionName}</Typography>
            {used?.note && (
              <Typography variant="body2" sx={{ color: 'muted' }}>
                {used.note}
              </Typography>
            )}
          </Box>
        </Box>
      ) : (
        <Typography sx={{ color: 'text.secondary' }}>{data?.length === 0 ? 'You have no CV names yet.' : 'No CV is chosen for this application.'}</Typography>
      )}
      {data && data.length > 0 && (
        <Button size="small" variant="outlined" color="inherit" onClick={() => setChanging(true)} sx={{ mt: 1.5 }}>
          {a.cvVersionId ? 'Change CV' : 'Choose a CV'}
        </Button>
      )}
      <Typography variant="body2" sx={{ mt: 2, color: 'muted' }}>
        CV names come from <Link component={RouterLink} to="/settings#cv-versions" underline="always" sx={{ color: 'tint.text' }}>Settings</Link>.
      </Typography>
      {changing && data && <CvDialog application={a} cvVersions={data} onClose={() => setChanging(false)} onChanged={onChanged} />}
    </>
  )
}

function CvDialog({ application: a, cvVersions, onClose, onChanged }: Props & { cvVersions: CvVersion[]; onClose: () => void }) {
  const [id, setId] = useState(a.cvVersionId ?? '')
  const options = cvVersions.filter((cv) => !cv.isArchived || cv.id === a.cvVersionId).map((cv): Option => [cv.id, cv.name])
  return (
    <FormDialog title="Which CV did you send?" submitLabel="Save" onClose={onClose} onSubmit={async () => onChanged(await applicationsApi.change(a.id, { cvVersionId: id || null }))}>
      <SelectField name="usedCv" label="CV version" options={options} empty="None" value={id} onChange={(e) => setId(e.target.value)} />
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
