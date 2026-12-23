import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Link from '@mui/material/Link'
import Typography from '@mui/material/Typography'
import { useState } from 'react'
import { Link as RouterLink, useNavigate, useParams } from 'react-router-dom'
import { applicationsApi } from '../api/endpoints'
import type { Application } from '../api/types'
import { DeleteDialog } from '../components/dialogs'
import { InterviewDialog } from '../components/InterviewDialog'
import { InterviewItem } from '../components/InterviewItem'
import { MoveToMenu } from '../components/MoveToMenu'
import { Page } from '../components/Page'
import { useToast } from '../components/Toast'
import { Facts, LoadError, Loading, Section, StatusLabel, TextBlock } from '../components/ui'
import { useMoveStatus } from '../components/useMoveStatus'
import { formatDate, formatSalary } from '../format'
import { JOB_TYPE_LABELS, SOURCE_LABELS, WORK_MODEL_LABELS } from '../labels'
import { useLoad } from '../useLoad'

/** Everything about one application. */
export function ApplicationDetailsPage() {
  const { id = '' } = useParams()
  const { data, setData, error, reload } = useLoad(() => applicationsApi.get(id), [id])

  return (
    <Page title={data?.company ?? 'Application'}>
      {error ? <LoadError message={error} onRetry={reload} /> : !data ? <Loading /> : <Details application={data} onChanged={setData} onReload={reload} />}
    </Page>
  )
}

interface Props {
  application: Application
  onChanged: (application: Application) => void
}

function Details({ application: a, onChanged, onReload }: Props & { onReload: () => Promise<void> }) {
  const navigate = useNavigate()
  const toast = useToast()
  const [deleting, setDeleting] = useState(false)
  const { move, dialog } = useMoveStatus({ onChanged, askDetails: true })

  const outlined = { variant: 'outlined', color: 'inherit' } as const

  return (
    <>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px 16px', pb: 3 }}>
        <Typography sx={{ fontSize: 17, color: 'text.secondary', overflowWrap: 'anywhere' }}>{a.role}</Typography>
        <StatusLabel status={a.status} />
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, ml: { md: 'auto' }, width: { xs: '100%', md: 'auto' } }}>
          <MoveToMenu item={a} onMove={(to) => move(a, to)} variant="outlined" />
          <Button component={RouterLink} to={`/applications/${a.id}/edit`} {...outlined}>
            Edit
          </Button>
          <Button onClick={() => setDeleting(true)} {...outlined}>
            Delete
          </Button>
        </Box>
      </Box>

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 1fr) 300px' }, columnGap: { md: 6, lg: 9 }, borderTop: 1, borderColor: 'divider' }}>
        <div>
          <Section title="Overview" first>
            <Facts
              items={[
                ['Applied on', a.appliedOn && formatDate(a.appliedOn)],
                ['Deadline', a.deadlineOn && formatDate(a.deadlineOn)],
                ['Source', SOURCE_LABELS[a.source]],
                ['Location', a.location],
                ['Job type', a.jobType && JOB_TYPE_LABELS[a.jobType]],
                ['Work model', a.workModel && WORK_MODEL_LABELS[a.workModel]],
                ['Salary', formatSalary(a.salaryMin, a.salaryMax, a.currency)],
                ['CV version', a.cvVersionName],
                [
                  'Job link',
                  a.jobUrl && (
                    <Link href={a.jobUrl} target="_blank" rel="noopener noreferrer">
                      Open job link
                    </Link>
                  ),
                ],
              ]}
            />
          </Section>
          <Section title="Interviews">
            <Interviews application={a} onReload={onReload} />
          </Section>
          {a.notes && (
            <Section title="Notes">
              <TextBlock>{a.notes}</TextBlock>
            </Section>
          )}
          {(a.recruiterName || a.recruiterEmail || a.recruiterPhone || a.recruiterLinkedIn) && (
            <Section title="Recruiter">
              <Facts
                items={[
                  ['Name', a.recruiterName],
                  ['Email', a.recruiterEmail && <Link href={`mailto:${a.recruiterEmail}`}>{a.recruiterEmail}</Link>],
                  ['Phone', a.recruiterPhone && <Link href={`tel:${a.recruiterPhone.replace(/[^\d+]/g, '')}`}>{a.recruiterPhone}</Link>],
                  [
                    'LinkedIn',
                    a.recruiterLinkedIn && (
                      <Link href={a.recruiterLinkedIn} target="_blank" rel="noopener noreferrer">
                        Open profile
                      </Link>
                    ),
                  ],
                ]}
              />
            </Section>
          )}
        </div>
        <Timeline application={a} onChanged={onChanged} />
      </Box>

      {dialog}
      {deleting && (
        <DeleteDialog
          title={`Delete ${a.company}?`}
          text="Its interviews, follow-ups, offer and timeline are deleted too. This cannot be undone."
          onClose={() => setDeleting(false)}
          onDelete={async () => {
            await applicationsApi.remove(a.id)
            toast('Application deleted')
            navigate('/applications', { replace: true })
          }}
        />
      )}
    </>
  )
}

function Interviews({ application, onReload }: { application: Application; onReload: () => Promise<void> }) {
  const [adding, setAdding] = useState(false)
  const active = !['Saved', 'Rejected', 'Withdrawn'].includes(application.status)

  return (
    <>
      {application.interviews.length > 0 ? (
        <Box sx={{ mt: -2 }}>
          {application.interviews.map((interview) => (
            <InterviewItem key={interview.id} interview={interview} onChanged={onReload} />
          ))}
        </Box>
      ) : (
        !active && <Typography sx={{ color: 'text.secondary' }}>You can add interviews while the application is active</Typography>
      )}
      {active && (
        <Button color="inherit" onClick={() => setAdding(true)} sx={{ mt: application.interviews.length ? 0.5 : -1.5, mb: -1.5, ml: -1.5 }}>
          Add interview
        </Button>
      )}
      {adding && <InterviewDialog application={application} onClose={() => setAdding(false)} onSaved={onReload} />}
    </>
  )
}

/** Status changes, newest first. Only the latest one can be undone. */
function Timeline({ application, onChanged }: Props) {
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
    <Box component="section" sx={{ py: 3.5, borderTop: { xs: 1, md: 0 }, borderColor: { xs: 'divider', md: 'divider' } }}>
      <Typography variant="h3" component="h2" sx={{ mb: 2.5 }}>
        Timeline
      </Typography>
      <Box component="ol" sx={{ m: 0, p: 0, listStyle: 'none' }}>
        {rows.map((row, index) => (
          <Box component="li" key={row.id} sx={{ position: 'relative', pl: 3, pb: index < rows.length - 1 ? 3 : 0 }}>
            {index < rows.length - 1 && <Box sx={{ position: 'absolute', left: 4, top: 20, bottom: 0, width: '1px', bgcolor: 'divider' }} />}
            <Box sx={{ position: 'absolute', left: 0, top: 5, width: 10, height: 10, borderRadius: '50%', bgcolor: `status.${row.toStatus}` }} />
            <Typography sx={{ fontWeight: 500 }}>{row.fromStatus ? `${row.fromStatus} to ${row.toStatus}` : row.toStatus}</Typography>
            <Typography variant="body2" sx={{ mt: 0.25, color: 'muted' }}>
              {formatDate(row.occurredOn)}
            </Typography>
            {row.note && (
              <Typography variant="body2" sx={{ mt: 0.5, color: 'text.secondary', overflowWrap: 'anywhere' }}>
                {row.note}
              </Typography>
            )}
            {index === 0 && row.fromStatus && (
              <Button color="inherit" onClick={undo} disabled={busy} sx={{ mt: 0.5, mb: -1.5, ml: -1.5 }}>
                Undo
              </Button>
            )}
          </Box>
        ))}
      </Box>
    </Box>
  )
}
