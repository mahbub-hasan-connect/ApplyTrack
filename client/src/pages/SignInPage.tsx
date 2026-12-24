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

export function SignInPage() {
  const { signIn, expired } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setBusy(true)
    setError(null)
    try {
      signIn(await authApi.login(email, password))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not sign in.')
      setBusy(false)
    }
  }

  return (
    <AuthLayout title="Sign in" text="Welcome back to your job search.">
      <Stack component="form" onSubmit={submit} spacing={2}>
        {expired && !error && <Alert severity="info">Your session has ended. Sign in again to continue.</Alert>}
        <TextField id="email" label="Email" type="email" autoComplete="email" required autoFocus value={email} onChange={(e) => setEmail(e.target.value)} />
        <PasswordField id="password" label="Password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        {error && <Alert severity="error">{error}</Alert>}
        <Button type="submit" variant="contained" disabled={busy}>
          Sign in
        </Button>
      </Stack>
      <Typography sx={{ mt: 2, color: 'text.secondary' }}>
        New here?{' '}
        <Link component={RouterLink} to="/signup" underline="always" sx={{ color: 'tint.text' }}>
          Create an account
        </Link>
      </Typography>
    </AuthLayout>
  )
}
