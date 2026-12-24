import Box from '@mui/material/Box'
import TextField from '@mui/material/TextField'
import type { ChangeEvent } from 'react'
import { formatDate } from '../format'

/**
 * The browser's own date field. While nobody types in it, it shows the day the way the rest of the
 * app does ("24 Dec 2026") instead of the way of the browser's language.
 */
export const DateField = ({ name, label, value, max, onChange }: { name: string; label: string; value: string; max?: string; onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void }) => (
  <TextField
    id={name}
    name={name}
    label={label}
    type="date"
    value={value}
    onChange={onChange}
    slotProps={{
      htmlInput: { max },
      input: {
        startAdornment: (
          <Box component="span" aria-hidden="true" sx={{ position: 'absolute', left: 13, pointerEvents: 'none', color: value ? 'text.primary' : 'muted' }}>
            {value ? formatDate(value) : 'Choose a day'}
          </Box>
        ),
        sx: { pl: 0, '& input': { pl: '13px' }, '&:not(.Mui-focused) input::-webkit-datetime-edit': { opacity: 0 }, '&.Mui-focused > span': { display: 'none' }, '@supports (-moz-appearance: none)': { '&:not(.Mui-focused) input': { color: 'transparent' } } },
      },
    }}
  />
)
