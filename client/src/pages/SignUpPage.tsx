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

export function SignUpPage() {
  const { signIn } = useAuth()
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setBusy(true)
    setError(null)
    try {
      signIn(await authApi.signUp(fullName, email, password))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not create the account.')
      setBusy(false)
    }
  }

  return (
    <AuthLayout title="Create an account" text="Free, and only you see your applications.">
      <Stack component="form" onSubmit={submit} spacing={2.5}>
        <TextField id="fullName" label="Full name" autoComplete="name" required autoFocus value={fullName} onChange={(e) => setFullName(e.target.value)} slotProps={{ htmlInput: { maxLength: 100 } }} />
        <TextField id="email" label="Email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <TextField
          id="password"
          label="Password"
          type="password"
          autoComplete="new-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          helperText="At least 8 characters, with upper case, lower case and a digit."
        />
        {error && <Alert severity="error">{error}</Alert>}
        <Button type="submit" variant="contained" disabled={busy}>
          Create account
        </Button>
      </Stack>
      <Typography sx={{ mt: 2.5, color: 'text.secondary' }}>
        Already have an account?{' '}
        <Link component={RouterLink} to="/signin">
          Sign in
        </Link>
      </Typography>
    </AuthLayout>
  )
}
