import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import TextField, { type TextFieldProps } from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { applicationsApi, cvVersionsApi } from '../api/endpoints'
import type { Application, ApplicationFields, ApplicationStatus, CvVersion, JobSource, JobType, RoleArea, WorkModel } from '../api/types'
import { useAuth } from '../auth/AuthContext'
import { CheckField } from '../components/CheckField'
import { Page } from '../components/Page'
import { SelectField } from '../components/SelectField'
import { useToast } from '../components/Toast'
import { LoadError, Loading, Section, TwoColumns } from '../components/ui'
import { clearDraft, draftKey, readDraft, saveDraft, type FormValues } from '../drafts'
import { followUpDay, formatDate, today, toNumber } from '../format'
import { CURRENCIES, JOB_TYPE_LABELS, ROLE_AREA_LABELS, SOURCE_LABELS, STATUSES, WORK_MODEL_LABELS, optionsOf, sameOptions, type Option } from '../labels'
import { useLoad } from '../useLoad'

/** "Add application" and "Edit application". */
export function ApplicationFormPage() {
  const { id } = useParams()
  const { data, error, reload } = useLoad(
    async () => ({ application: id ? await applicationsApi.get(id) : null, cvVersions: await cvVersionsApi.list() }),
    [id],
  )

  return (
    <Page title={id ? 'Edit application' : 'Add application'} showAdd={false}>
      <Box sx={{ maxWidth: 800 }}>
        {error ? <LoadError message={error} onRetry={reload} /> : !data ? <Loading /> : <ApplicationForm key={id ?? 'new'} {...data} />}
      </Box>
    </Page>
  )
}

/** Every field as the text in its input. */
const toValues = (a: Application | null): FormValues => ({
  company: a?.company ?? '',
  role: a?.role ?? '',
  jobUrl: a?.jobUrl ?? '',
  location: a?.location ?? '',
  jobType: a?.jobType ?? '',
  workModel: a?.workModel ?? '',
  roleArea: a?.roleArea ?? '',
  status: a?.status ?? 'Saved',
  appliedOn: a ? (a.appliedOn ?? '') : today(),
  statusOn: today(),
  deadlineOn: a?.deadlineOn ?? '',
  source: a?.source ?? 'LinkedIn',
  cvVersionId: a?.cvVersionId ?? '',
  salaryMin: a?.salaryMin?.toString() ?? '',
  salaryMax: a?.salaryMax?.toString() ?? '',
  currency: a?.currency ?? 'BDT',
  recruiterName: a?.recruiterName ?? '',
  recruiterEmail: a?.recruiterEmail ?? '',
  recruiterPhone: a?.recruiterPhone ?? '',
  recruiterLinkedIn: a?.recruiterLinkedIn ?? '',
  notes: a?.notes ?? '',
})

const isWebAddress = (text: string) => text.trim() === '' || /^https?:\/\/\S+$/i.test(text.trim())

/** Problems the form can show next to a field before anything is sent. The server checks everything again. */
function findErrors(v: FormValues) {
  const errors: Record<string, string> = {}
  if (!v.company.trim()) errors.company = 'Enter the company'
  if (!v.role.trim()) errors.role = 'Enter the role'
  if (!isWebAddress(v.jobUrl)) errors.jobUrl = 'Start with http:// or https://'
  if (!isWebAddress(v.recruiterLinkedIn)) errors.recruiterLinkedIn = 'Start with http:// or https://'
  const min = toNumber(v.salaryMin)
  const max = toNumber(v.salaryMax)
  if (Number.isNaN(min)) errors.salaryMin = 'Enter a number'
  if (Number.isNaN(max)) errors.salaryMax = 'Enter a number'
  if (min !== null && max !== null && min > max) errors.salaryMin = 'Minimum cannot be more than maximum'
  return errors
}

function ApplicationForm({ application, cvVersions }: { application: Application | null; cvVersions: CvVersion[] }) {
  const { user } = useAuth()
  const navigate = useNavigate()
  // The plus sign of a board column opens this page with its status chosen.
  const [params] = useSearchParams()
  const wanted = STATUSES.find((s) => s === params.get('status'))
  const toast = useToast()

  const key = draftKey(user!.id, application?.id)
  const [draft, setDraft] = useState(() => readDraft(key))
  // A field added in a later version of the app is missing in an old draft, so start from the normal values.
  const [values, setValues] = useState<FormValues>(() => ({ ...toValues(application), ...draft?.values, ...(!application && wanted ? { status: wanted } : {}) }))
  const [touched, setTouched] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)
  const [remind, setRemind] = useState(true)
  const [busy, setBusy] = useState(false)

  const followUpOn = followUpDay(values.appliedOn || today())
  const errors = submitted ? findErrors(values) : {}
  const isNew = application === null
  const status = values.status as ApplicationStatus

  const startedFrom = draft?.updatedAtUtc ?? application?.updatedAtUtc
  useEffect(() => {
    if (!touched) return
    const timer = setTimeout(() => saveDraft(key, { values, updatedAtUtc: startedFrom }), 500)
    return () => clearTimeout(timer)
  }, [key, touched, values, startedFrom])

  const set = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = event.target
    setTouched(true)
    setValues((current) => ({ ...current, [name]: value }))
  }

  const discard = () => {
    clearDraft(key)
    setDraft(null)
    setTouched(false)
    setValues(toValues(application))
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setSubmitted(true)
    const firstError = Object.keys(findErrors(values))[0]
    if (firstError) {
      document.getElementById(firstError)?.focus()
      return
    }

    setBusy(true)
    setProblem(null)
    try {
      const saved = isNew
        ? await applicationsApi.create({
            ...toFields(values),
            status,
            appliedOn: status === 'Saved' ? null : values.appliedOn || null,
            statusOn: status === 'Saved' || status === 'Applied' ? null : values.statusOn || null,
            followUpOn: status === 'Applied' && remind ? followUpOn : null,
          })
        : await applicationsApi.update(application.id, toFields(values))
      clearDraft(key)
      toast('Application saved')
      navigate(`/applications/${saved.id}`, { replace: true })
    } catch (e) {
      setProblem(e instanceof Error ? e.message : 'Could not save.')
      setBusy(false)
    }
  }

  const text = (name: string, label: string, maxLength: number, more: TextFieldProps = {}) => (
    <TextField
      id={name}
      name={name}
      label={label}
      value={values[name]}
      onChange={set}
      error={name in errors}
      helperText={errors[name]}
      slotProps={{ htmlInput: { maxLength } }}
      {...more}
    />
  )
  const date = (name: string, label: string, past = false) => (
    <TextField id={name} name={name} label={label} type="date" value={values[name]} onChange={set} slotProps={{ htmlInput: past ? { max: today() } : {} }} />
  )
  const select = (name: string, label: string, options: readonly Option[], empty?: string) => (
    <SelectField name={name} label={label} options={options} empty={empty} value={values[name]} onChange={set} />
  )

  // Archived CV versions are hidden, except the one this application already uses.
  const cvOptions = cvVersions.filter((c) => !c.isArchived || c.id === values.cvVersionId).map((c): Option => [c.id, c.name])
  const changedSinceDraft = draft?.updatedAtUtc !== undefined && draft.updatedAtUtc !== application?.updatedAtUtc

  return (
    <>
      {draft && (
        <Box role="status" sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1.5, mb: 3, py: 0.5, pr: 0.5, pl: 2, borderRadius: 1, bgcolor: 'raise' }}>
          <span>Draft restored.{changedSinceDraft && ' This application changed after your draft.'}</span>
          <Button color="inherit" onClick={discard}>
            Discard
          </Button>
        </Box>
      )}
      <form onSubmit={submit} noValidate>
        <Section title="Job" first={!draft}>
          <TwoColumns>
            {text('company', 'Company, required', 100, { required: true })}
            {text('role', 'Role, required', 100, { required: true })}
            {select('roleArea', 'Role type', optionsOf(ROLE_AREA_LABELS), 'Choose from the role')}
            {text('jobUrl', 'Job link', 500, { type: 'url' })}
            {text('location', 'Location', 100)}
            {select('jobType', 'Job type', optionsOf(JOB_TYPE_LABELS), 'Choose')}
            {select('workModel', 'Work model', optionsOf(WORK_MODEL_LABELS), 'Choose')}
          </TwoColumns>
        </Section>

        <Section title="Application">
          <TwoColumns>
            {isNew && select('status', 'Status', sameOptions(STATUSES.filter((s) => s !== 'Withdrawn')))}
            {(isNew ? status !== 'Saved' : application.appliedOn !== null) && date('appliedOn', 'Applied on', true)}
            {isNew && status !== 'Saved' && status !== 'Applied' && date('statusOn', `Moved to ${status} on`, true)}
            {date('deadlineOn', 'Deadline')}
            {select('source', 'Source', optionsOf(SOURCE_LABELS))}
            {select('cvVersionId', 'CV version', cvOptions, 'None')}
          </TwoColumns>
          {isNew && status === 'Applied' && (
            <Box sx={{ mt: 2 }}>
              <CheckField label={`Remind me to follow up on ${formatDate(followUpOn)}`} checked={remind} onChange={setRemind} />
            </Box>
          )}
        </Section>

        <Section title="Salary per month">
          <TwoColumns>
            {text('salaryMin', 'Minimum', 16)}
            {text('salaryMax', 'Maximum', 16)}
            {select('currency', 'Currency', sameOptions(CURRENCIES))}
          </TwoColumns>
        </Section>

        <Section title="Recruiter">
          <TwoColumns>
            {text('recruiterName', 'Name', 100)}
            {text('recruiterEmail', 'Email', 256, { type: 'email' })}
            {text('recruiterPhone', 'Phone', 30, { type: 'tel' })}
            {text('recruiterLinkedIn', 'LinkedIn', 500, { type: 'url' })}
          </TwoColumns>
        </Section>

        <Section title="Notes">
          <TextField id="notes" name="notes" multiline minRows={4} value={values.notes} onChange={set} slotProps={{ htmlInput: { 'aria-label': 'Notes', maxLength: 4000 } }} />
        </Section>

        <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'flex-end', gap: 1, pt: 3, borderTop: 1, borderColor: 'divider' }}>
          {(problem || Object.keys(errors).length > 0) && (
            <Typography role="alert" sx={{ flex: 1, minWidth: 200, color: 'error.main' }}>
              {problem ?? 'Check the marked fields'}
            </Typography>
          )}
          <Button color="inherit" onClick={() => navigate(application ? `/applications/${application.id}` : '/applications')}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" disabled={busy}>
            Save application
          </Button>
        </Box>
      </form>
    </>
  )
}

const toFields = (v: FormValues): ApplicationFields => ({
  company: v.company,
  role: v.role,
  jobUrl: v.jobUrl || null,
  location: v.location || null,
  jobType: (v.jobType || null) as JobType | null,
  workModel: (v.workModel || null) as WorkModel | null,
  roleArea: (v.roleArea || null) as RoleArea | null,
  salaryMin: toNumber(v.salaryMin),
  salaryMax: toNumber(v.salaryMax),
  currency: v.currency,
  source: v.source as JobSource,
  appliedOn: v.appliedOn || null,
  deadlineOn: v.deadlineOn || null,
  cvVersionId: v.cvVersionId || null,
  notes: v.notes || null,
  recruiterName: v.recruiterName || null,
  recruiterEmail: v.recruiterEmail || null,
  recruiterPhone: v.recruiterPhone || null,
  recruiterLinkedIn: v.recruiterLinkedIn || null,
})
