import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import { useEffect, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Logo } from './Logo'
import { cardSx, PublicFrame } from './PublicFrame'

/** The frame of the sign-in and sign-up pages: the logo, then a card with a title and a form. */
export function AuthLayout({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  useEffect(() => {
    document.title = `${title} · ApplyTrack`
  }, [title])

  return (
    <PublicFrame>
      <Box component="main" sx={{ minHeight: '100vh', display: 'grid', alignContent: 'center', justifyItems: 'center', gap: 4, px: 2.5, py: 6 }}>
        {/* "home" lets a person whose session ended still open the home page. */}
        <Box component={Link} to="/" state={{ home: true }} aria-label="ApplyTrack home" sx={{ textDecoration: 'none', borderRadius: 1 }}>
          <Logo large />
        </Box>
        <Box sx={{ ...cardSx, width: '100%', maxWidth: 440, p: { xs: 3, sm: 5 } }}>
          <Typography variant="h1" sx={{ fontWeight: 700, letterSpacing: '-0.02em' }}>{title}</Typography>
          <Typography sx={{ mt: 1, mb: 3.5, color: 'text.secondary' }}>{text}</Typography>
          {children}
        </Box>
      </Box>
    </PublicFrame>
  )
}
