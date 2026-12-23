import Checkbox from '@mui/material/Checkbox'
import FormControlLabel from '@mui/material/FormControlLabel'
import type { ReactNode } from 'react'

/** A tick box with its text. The whole line can be pressed. */
export const CheckField = ({ label, checked, onChange }: { label: ReactNode; checked: boolean; onChange: (checked: boolean) => void }) => (
  <FormControlLabel sx={{ mr: 0, minHeight: 44 }} control={<Checkbox checked={checked} onChange={(_, value) => onChange(value)} />} label={label} />
)
