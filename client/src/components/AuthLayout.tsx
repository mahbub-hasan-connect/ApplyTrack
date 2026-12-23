import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import { useEffect, type ReactNode } from 'react'
import { Logo } from './Logo'

/** The frame of the sign-in and sign-up pages: logo, title and a narrow form in the middle. */
export function AuthLayout({ title, children }: { title: string; children: ReactNode }) {
  useEffect(() => {
    document.title = `${title} · ApplyTrack`
  }, [title])

  return (
    <Box component="main" sx={{ minHeight: '100vh', display: 'grid', placeItems: 'center', px: 2.5, py: 6 }}>
      <Box sx={{ width: '100%', maxWidth: 360 }}>
        <Logo />
        <Typography variant="h1" sx={{ mt: 5, mb: 2.5 }}>
          {title}
        </Typography>
        {children}
      </Box>
    </Box>
  )
}
