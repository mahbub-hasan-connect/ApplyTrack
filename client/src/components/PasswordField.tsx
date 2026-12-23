import IconButton from '@mui/material/IconButton'
import TextField, { type TextFieldProps } from '@mui/material/TextField'
import { useState } from 'react'
import { Icon } from './Icon'

/** A password field, hidden at first, with a button that shows or hides what is typed. */
export function PasswordField(props: Omit<TextFieldProps, 'type' | 'slotProps'>) {
  const [shown, setShown] = useState(false)
  return (
    <TextField
      {...props}
      type={shown ? 'text' : 'password'}
      slotProps={{
        input: {
          endAdornment: (
            <IconButton aria-label={shown ? 'Hide password' : 'Show password'} onClick={() => setShown(!shown)} sx={{ flex: 'none', color: 'text.secondary' }}>
              <Icon name={shown ? 'eyeOff' : 'eye'} size={20} />
            </IconButton>
          ),
          sx: { pr: 0 },
        },
        // Shown as text, the password must not be corrected or capitalised. Edge's own eye button would be a second one.
        htmlInput: { autoCapitalize: 'none', autoCorrect: 'off', spellCheck: false, sx: { '&::-ms-reveal': { display: 'none' } } },
      }}
    />
  )
}
