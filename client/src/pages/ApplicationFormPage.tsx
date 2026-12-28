import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import TextField, { type TextFieldProps } from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useEffect, useState, type ChangeEvent, type FormEvent, type ReactNode } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ApiError } from '../api/client'
import { applicationsApi, cvVersionsApi } from '../api/endpoints'
import type { Application, ApplicationFields, ApplicationStatus, CvVersion, JobSource, JobType, RoleArea, WorkModel } from '../api/types'
import { useAuth } from '../auth/AuthContext'
import { CheckField } from '../components/CheckField'
import { DateField } from '../components/DateField'
import { Icon } from '../components/Icon'
import { Page } from '../components/Page'
import { SelectField } from '../components/SelectField'
import { useToast } from '../components/Toast'
import { Card, ChoiceField, LoadError, Loading, StatusDot, TwoColumns, cardSx } from '../components/ui'
import { clearDraft, draftKey, readDraft, saveDraft, type FormValues } from '../drafts'
import { currencyName, followUpDay, formatDate, today, toNumber } from '../format'
import { CURRENCIES, JOB_TYPE_LABELS, ROLE_AREA_LABELS, SOURCE_LABELS, STATUSES, WORK_MODEL_LABELS, canStartAs, optionsOf, sameOptions, type Option } from '../labels'
import { useLoad } from '../useLoad'

/** "Add application" and "Edit application". */
export function ApplicationFormPage() {
  const { id } = useParams()
  const { data, error, reload } = useLoad(
    async () => ({ application: id ? await applicationsApi.get(id) : null, cvVersions: await cvVersionsApi.list() }),
    [id],
  )

  return (
    <Page
      title={id ? 'Edit application' : 'Add application'}
      subtitle={!id ? 'Only the company and the role are required.' : data?.application ? `${data.application.company}, ${data.application.role}` : ' '}
      showAdd={false}
    >
      {error ? <LoadError message={error} onRetry={reload} /> : !data ? <Loading /> : <ApplicationForm key={data.application ? data.application.id + data.application.updatedAtUtc : 'new'} {...data} onReload={reload} />}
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

function ApplicationForm({ application, cvVersions, onReload }: { application: Application | null; cvVersions: CvVersion[]; onReload: () => Promise<void> }) {
  const { user } = useAuth()
  const navigate = useNavigate()
  // The plus sign of a board column opens this page with its status chosen.
  const [params] = useSearchParams()
  const wanted = STATUSES.find((s) => s === params.get('status') && canStartAs(s))
  const toast = useToast()

  const key = draftKey(user!.id, application?.id)
  const [draft, setDraft] = useState(() => readDraft(key))
  // A field added in a later version of the app is missing in an old draft, so start from the normal values.
  const [values, setValues] = useState<FormValues>(() => ({ ...toValues(application), ...draft?.values, ...(!application && wanted ? { status: wanted } : {}) }))
  const [touched, setTouched] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)
  // The application was changed elsewhere after this form was opened, so the user chooses which version stays.
  const [conflict, setConflict] = useState(false)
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

  const set = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => change(event.target.name, event.target.value)
  const change = (name: string, value: string) => {
    setTouched(true)
    setValues((current) => ({ ...current, [name]: value }))
  }

  const discard = () => {
    clearDraft(key)
    setDraft(null)
    setTouched(false)
    setValues(toValues(application))
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    void save()
  }

  const save = async (overwrite = false) => {
    setSubmitted(true)
    const firstError = Object.keys(findErrors(values))[0]
    if (firstError) {
      document.getElementById(firstError)?.focus()
      return
    }

    setBusy(true)
    setProblem(null)
    setConflict(false)
    try {
      const saved = isNew
        ? await applicationsApi.create({
            ...toFields(values),
            status,
            appliedOn: status === 'Saved' ? null : values.appliedOn || null,
            statusOn: status === 'Saved' || status === 'Applied' ? null : values.statusOn || null,
            followUpOn: status === 'Applied' && remind ? followUpOn : null,
          })
        : await applicationsApi.update(application.id, toFields(values), overwrite ? undefined : startedFrom)
      clearDraft(key)
      toast('Application saved')
      navigate(`/applications/${saved.id}`, { replace: true })
    } catch (e) {
      setProblem(e instanceof Error ? e.message : 'Could not save.')
      setConflict(!isNew && e instanceof ApiError && e.status === 409)
      setBusy(false)
    }
  }

  const loadNewVersion = () => {
    discard()
    setProblem(null)
    setConflict(false)
    void onReload()
  }

  const text = (name: string, label: ReactNode, maxLength: number, more: TextFieldProps = {}) => (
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
    <DateField name={name} label={label} value={values[name]} onChange={set} max={past ? today() : undefined} />
  )
  const select = (name: string, label: string, options: readonly Option[], more: { empty?: string; helperText?: string; start?: ReactNode } = {}) => (
    <SelectField name={name} label={label} options={options} {...more} value={values[name]} onChange={set} />
  )

  // Archived CV versions are hidden, except the one this application already uses.
  const cvOptions = cvVersions.filter((c) => !c.isArchived || c.id === values.cvVersionId).map((c): Option => [c.id, c.name])
  const changedSinceDraft = draft?.updatedAtUtc !== undefined && draft.updatedAtUtc !== application?.updatedAtUtc

  return (
    <>
      {draft && (
        <Box role="status" sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1.5, mb: 2, py: 0.5, pr: 0.5, pl: 2, borderRadius: 1, bgcolor: 'tint.bg' }}>
          <span>Draft restored.{changedSinceDraft && ' This application changed after your draft.'}</span>
          <Button color="inherit" onClick={discard}>
            Discard
          </Button>
        </Box>
      )}
      <form onSubmit={submit} noValidate>
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 2.2fr) minmax(0, 1fr)' }, alignItems: 'start', gap: 2 }}>
          <Box sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 2 }}>
            <Card tile="case" title="Job" subtitle="What and where">
              <TwoColumns>
                {text('company', needed('Company'), 100, { required: true })}
                {text('role', needed('Role'), 100, { required: true })}
                {select('roleArea', 'Role type', optionsOf(ROLE_AREA_LABELS), { empty: 'Automatic', helperText: values.roleArea ? undefined : 'Chosen from the role. You can change it.' })}
                {text('location', 'Location', 100, { placeholder: 'City or area' })}
                <Box sx={{ gridColumn: '1 / -1' }}>{text('jobUrl', 'Job link', 500, { type: 'url', placeholder: 'https://' })}</Box>
                <ChoiceField label="Job type" options={optionsOf(JOB_TYPE_LABELS)} value={values.jobType} onChange={(value) => change('jobType', value)} />
                <ChoiceField label="Work model" options={optionsOf(WORK_MODEL_LABELS).toReversed()} value={values.workModel} onChange={(value) => change('workModel', value)} />
              </TwoColumns>
            </Card>

            <Card tile="wallet" title="Salary per month" subtitle="Leave it empty if the post does not say">
              <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', sm: 'minmax(0, 1fr) minmax(0, 1fr) 116px' }, gap: 2 }}>
                {text('salaryMin', 'Minimum', 16)}
                {text('salaryMax', 'Maximum', 16)}
                {select('currency', 'Currency', CURRENCIES.map((c): Option => [c, currencyName(c)]))}
              </Box>
            </Card>

            <Card tile="send" title="Application" subtitle="Dates, source and CV">
              <TwoColumns>
                {isNew && select('status', 'Status', sameOptions(STATUSES.filter(canStartAs)), { start: <StatusDot status={status} /> })}
                {(isNew ? status !== 'Saved' : application.appliedOn !== null) && date('appliedOn', 'Applied on', true)}
                {isNew && status !== 'Saved' && status !== 'Applied' && date('statusOn', `Moved to ${status} on`, true)}
                {date('deadlineOn', 'Deadline')}
                {select('source', 'Source', optionsOf(SOURCE_LABELS))}
                {application?.cv ? (
                  <Box sx={{ minWidth: 0 }}>
                    <Typography sx={{ mb: 1, color: 'text.secondary' }}>CV</Typography>
                    <Typography sx={{ minHeight: 44, display: 'flex', alignItems: 'center' }}>This job has its own CV. Change it under Documents.</Typography>
                  </Box>
                ) : (
                  select('cvVersionId', 'CV version', cvOptions, {
                    empty: 'None',
                    helperText: cvVersions.some((c) => c.id === values.cvVersionId && c.document) && values.cvVersionId !== (application?.cvVersionId ?? '') ? 'This job gets its own copy' : undefined,
                  })
                )}
              </TwoColumns>
              {isNew && status === 'Applied' && (
                <Box sx={{ mt: 2, px: 1, borderRadius: '10px', bgcolor: 'calm', '& > label': { display: 'flex' } }}>
                  <CheckField label={`Remind me to follow up on ${formatDate(followUpOn)}`} checked={remind} onChange={setRemind} />
                </Box>
              )}
            </Card>
          </Box>

          <Box sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 2 }}>
            <Card tile="account" title="Recruiter" subtitle="Who to contact">
              <Box sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 2 }}>
                {text('recruiterName', 'Name', 100, { placeholder: 'Full name' })}
                {text('recruiterEmail', 'Email', 256, { type: 'email', placeholder: 'name@company.com' })}
                {text('recruiterPhone', 'Phone', 30, { type: 'tel', placeholder: '+880' })}
                {text('recruiterLinkedIn', 'LinkedIn', 500, { type: 'url', placeholder: 'https://' })}
              </Box>
            </Card>
            <Card tile="note" title="Notes" subtitle="Shown on the Board card">
              <TextField id="notes" name="notes" multiline minRows={6} placeholder="Anything to remember about this job" value={values.notes} onChange={set} slotProps={{ htmlInput: { 'aria-label': 'Notes', maxLength: 4000 } }} />
            </Card>
          </Box>
        </Box>

        <Box sx={{ ...cardSx, mt: 2, px: { xs: 2, md: 2.5 }, py: 1.75, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1 }}>
          <Box sx={{ flex: '1 1 220px', '&:empty': { display: { xs: 'none', md: 'flex' } }, display: 'flex', alignItems: 'center', gap: 1, minHeight: 24, fontSize: 14, color: 'text.secondary' }}>
            {problem || Object.keys(errors).length > 0 ? (
              <Typography role="alert" sx={{ color: 'error.main' }}>
                {problem ?? 'Check the marked fields'}
              </Typography>
            ) : (
              (!isNew || draft || touched) && (
                <>
                  <Box component="span" sx={{ display: 'flex', color: 'good.main' }}>
                    <Icon name="check" size={16} />
                  </Box>
                  {isNew ? 'Draft kept on this device' : 'Your changes are kept as a draft until you save'}
                </>
              )
            )}
          </Box>
          {conflict && (
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
              <Button variant="outlined" color="inherit" onClick={loadNewVersion}>
                Load the new version
              </Button>
              <Button variant="outlined" color="error" disabled={busy} onClick={() => void save(true)}>
                Save mine anyway
              </Button>
            </Box>
          )}
          <Box sx={{ display: 'flex', gap: 1, ml: 'auto' }}>
            <Button variant="outlined" color="inherit" onClick={() => navigate(application ? `/applications/${application.id}` : '/applications')}>
              Cancel
            </Button>
            <Button type="submit" variant="contained" disabled={busy}>
              {isNew ? 'Save application' : 'Save changes'}
            </Button>
          </Box>
        </Box>
      </form>
    </>
  )
}

/** The label of a field that must be filled in. */
const needed = (label: string) => (
  <>
    {label}{' '}
    <Box component="span" aria-hidden="true" sx={{ color: 'error.main' }}>
      *
    </Box>
  </>
)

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
