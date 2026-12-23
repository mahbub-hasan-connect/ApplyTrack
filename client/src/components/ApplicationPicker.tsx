import TextField from '@mui/material/TextField'
import type { ApplicationStatus } from '../api/types'

export interface PickedApplication {
  id: string
  company: string
  role: string
  status: ApplicationStatus
}

interface Props {
  choices: PickedApplication[]
  value: string
  onChange: (id: string) => void
  helperText?: string
}

/** Asks which application something belongs to. */
export const ApplicationPicker = ({ choices, value, onChange, helperText }: Props) => (
  <TextField select required autoFocus id="application" label="Application" value={value} helperText={helperText} onChange={(e) => onChange(e.target.value)} slotProps={{ select: { native: true } }}>
    <option value="">{choices.length === 0 ? 'No application fits yet' : 'Choose one'}</option>
    {choices.map(({ id, company, role }) => (
      <option key={id} value={id}>
        {company}, {role}
      </option>
    ))}
  </TextField>
)
