import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Link from '@mui/material/Link'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useState, type FormEvent } from 'react'
import { Link as RouterLink } from 'react-router-dom'
import { authApi } from '../api/endpoints'
import { useAuth } from '../auth/AuthContext'
import { AuthLayout } from '../components/AuthLayout'
import { PasswordField } from '../components/PasswordField'

// The same rules as the server, so a weak password is answered next to its field.
const isStrong = (password: string) => password.length >= 8 && [/[A-Z]/, /[a-z]/, /[0-9]/].every((rule) => rule.test(password))

export function SignUpPage() {
  const { signIn } = useAuth()
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [weak, setWeak] = useState(false)
  const [busy, setBusy] = useState(false)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setError(null)
    setWeak(!isStrong(password))
    if (!isStrong(password)) return
    setBusy(true)
    try {
      signIn(await authApi.signUp(fullName, email, password))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not create the account.')
      setBusy(false)
    }
  }

  return (
    <AuthLayout title="Create an account" text="Free, and only you see your applications.">
      <Stack component="form" onSubmit={submit} spacing={2}>
        <TextField id="fullName" label="Full name" autoComplete="name" required autoFocus value={fullName} onChange={(e) => setFullName(e.target.value)} slotProps={{ htmlInput: { maxLength: 100 } }} />
        <TextField id="email" label="Email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <PasswordField
          id="password"
          label="Password"
          autoComplete="new-password"
          required
          value={password}
          onChange={(e) => {
            setPassword(e.target.value)
            setWeak(false)
          }}
          error={weak}
          helperText={!error && '8+ characters with A–Z, a–z and 0–9.'}
        />
        {error && <Alert severity="error">{error}</Alert>}
        <Button type="submit" variant="contained" disabled={busy}>
          Create account
        </Button>
      </Stack>
      <Typography sx={{ mt: 2, color: 'text.secondary' }}>
        Already have an account?{' '}
        <Link component={RouterLink} to="/signin" underline="always" sx={{ color: 'tint.text' }}>
          Sign in
        </Link>
      </Typography>
    </AuthLayout>
  )
}
