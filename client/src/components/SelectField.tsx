import Box from '@mui/material/Box'
import TextField from '@mui/material/TextField'
import type { SxProps, Theme } from '@mui/material/styles'
import type { ChangeEvent, ReactNode } from 'react'
import type { Option } from '../labels'
import { Icon } from './Icon'

const Arrow = (props: { className?: string }) => (
  <Box component="span" className={props.className} sx={{ '&.MuiSvgIcon-root, &.MuiNativeSelect-icon, &': { display: 'flex', top: 'calc(50% - 8px)', right: 11, color: 'text.secondary' } }}>
    <Icon name="down" size={16} />
  </Box>
)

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
  helperText?: ReactNode
  /** Shown in front of the choice. */
  start?: ReactNode
  sx?: SxProps<Theme>
}

/** A drop-down list. It uses the browser's own list, which works best on phones and with a keyboard. */
export function SelectField({ name, label, value, onChange, options, empty, hideLabel, helperText, start, sx }: Props) {
  return (
    <TextField
      select
      id={name}
      name={name}
      label={hideLabel ? undefined : label}
      value={value}
      onChange={onChange}
      sx={sx}
      helperText={helperText}
      slotProps={{ input: { startAdornment: start }, select: { native: true, IconComponent: Arrow }, htmlInput: hideLabel ? { 'aria-label': label } : {} }}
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
