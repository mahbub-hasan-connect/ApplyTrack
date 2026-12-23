import TextField from '@mui/material/TextField'
import type { SxProps, Theme } from '@mui/material/styles'
import type { ChangeEvent } from 'react'
import type { Option } from '../labels'

interface Props {
  name: string
  label: string
  value: string
  onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void
  options: readonly Option[]
  /** Text of the first, empty choice. Without it a choice is always made. */
  empty?: string
  /** Keeps the label for screen readers only, as in a toolbar. */
  hideLabel?: boolean
  sx?: SxProps<Theme>
}

/** A drop-down list. It uses the browser's own list, which works best on phones and with a keyboard. */
export function SelectField({ name, label, value, onChange, options, empty, hideLabel, sx }: Props) {
  return (
    <TextField
      select
      id={name}
      name={name}
      label={hideLabel ? undefined : label}
      value={value}
      onChange={onChange}
      sx={sx}
      slotProps={{ select: { native: true }, htmlInput: hideLabel ? { 'aria-label': label } : {} }}
    >
      {empty !== undefined && <option value="">{empty}</option>}
      {options.map(([optionValue, text]) => (
        <option key={optionValue} value={optionValue}>
          {text}
        </option>
      ))}
    </TextField>
  )
}
