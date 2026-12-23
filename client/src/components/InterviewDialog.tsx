import TextField from '@mui/material/TextField'
import { useState, type ChangeEvent } from 'react'
import { interviewsApi } from '../api/endpoints'
import type { Application, Interview, InterviewMode, InterviewRound } from '../api/types'
import { addDays, localDate, localTime, toUtc, today } from '../format'
import { MODE_LABELS, ROUND_LABELS, optionsOf } from '../labels'
import { ApplicationPicker, type PickedApplication } from './ApplicationPicker'
import { CheckField } from './CheckField'
import { FormDialog } from './dialogs'
import { SelectField } from './SelectField'
import { TwoColumns } from './ui'

interface Props {
  /** The interview to change; leave it out to add one. */
  interview?: Interview
  /** The application a new interview belongs to. */
  application?: Pick<Application, 'id' | 'status'>
  /** Without an application, the form asks for one of these. */
  choices?: PickedApplication[]
  /** The day a new interview starts with. */
  date?: string
  onClose: () => void
  onSaved: () => Promise<void>
}

/** Adds or edits an interview. Date and time are Bangladesh time. */
export function InterviewDialog({ interview: i, application: given, choices = [], date, onClose, onSaved }: Props) {
  const [applicationId, setApplicationId] = useState(given?.id ?? '')
  const application = given ?? choices.find((choice) => choice.id === applicationId)
  const [v, setV] = useState({
    round: i?.round ?? 'HrScreen',
    mode: i?.mode ?? 'Online',
    date: i ? localDate(new Date(i.startsAtUtc)) : (date ?? addDays(today(), 1)),
    time: i ? localTime(i.startsAtUtc) : '11:00',
    durationMinutes: String(i?.durationMinutes ?? 60),
    meetingUrl: i?.meetingUrl ?? '',
    location: i?.location ?? '',
    prepNotes: i?.prepNotes ?? '',
    likelyQuestions: i?.likelyQuestions ?? '',
  })
  const canMove = application?.status === 'Applied' || application?.status === 'Assessment'
  const [move, setMove] = useState(true)

  const set = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = event.target
    setV((current) => ({ ...current, [name]: value }))
  }

  const save = async () => {
    const fields = {
      round: v.round as InterviewRound,
      mode: v.mode as InterviewMode,
      startsAtUtc: toUtc(v.date, v.time),
      durationMinutes: Number(v.durationMinutes),
      meetingUrl: v.meetingUrl || null,
      location: v.location || null,
      prepNotes: v.prepNotes || null,
      likelyQuestions: v.likelyQuestions || null,
    }
    if (i) await interviewsApi.update(i.id, fields)
    else await interviewsApi.add(application!.id, fields, canMove && move)
    await onSaved()
  }

  return (
    <FormDialog title={i ? 'Edit interview' : 'Add interview'} submitLabel="Save" wide onSubmit={save} onClose={onClose}>
      {!i && !given && <ApplicationPicker choices={choices} value={applicationId} onChange={setApplicationId} />}
      <TwoColumns>
        <SelectField name="round" label="Round" options={optionsOf(ROUND_LABELS)} value={v.round} onChange={set} />
        <SelectField name="mode" label="Online, phone or onsite" options={optionsOf(MODE_LABELS)} value={v.mode} onChange={set} />
        <TextField id="date" name="date" label="Date" type="date" required value={v.date} onChange={set} />
        <TextField id="time" name="time" label="Start time" type="time" required value={v.time} onChange={set} />
        <TextField id="durationMinutes" name="durationMinutes" label="Minutes" type="number" required value={v.durationMinutes} onChange={set} slotProps={{ htmlInput: { min: 15, max: 480 } }} />
        <TextField id="location" name="location" label="Location" value={v.location} onChange={set} slotProps={{ htmlInput: { maxLength: 200 } }} />
      </TwoColumns>
      <TextField id="meetingUrl" name="meetingUrl" label="Meeting link" type="url" value={v.meetingUrl} onChange={set} slotProps={{ htmlInput: { maxLength: 500 } }} />
      <TextField id="prepNotes" name="prepNotes" label="Prep notes" multiline minRows={3} value={v.prepNotes} onChange={set} slotProps={{ htmlInput: { maxLength: 4000 } }} />
      <TextField id="likelyQuestions" name="likelyQuestions" label="Likely questions, one per line" multiline minRows={3} value={v.likelyQuestions} onChange={set} slotProps={{ htmlInput: { maxLength: 4000 } }} />
      {canMove && <CheckField label="Move application to Interview" checked={move} onChange={setMove} />}
    </FormDialog>
  )
}
