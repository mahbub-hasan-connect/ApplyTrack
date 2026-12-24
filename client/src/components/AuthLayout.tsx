import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import { useEffect, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Logo } from './Logo'
import { ThemeButton } from './Page'
import { cardSx, PublicFrame } from './PublicFrame'

/**
 * The frame of the sign-in and sign-up pages: the logo and a short text on the left, a card with the form on the right.
 * A phone shows the logo above the card. The whole form fits a laptop screen without scrolling.
 */
export function AuthLayout({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  useEffect(() => {
    document.title = `${title} · ApplyTrack`
  }, [title])

  return (
    <PublicFrame>
      <Box sx={{ position: 'absolute', top: { xs: 8, md: 16 }, right: { xs: 12, md: 24 } }}>
        <ThemeButton />
      </Box>
      <Box
        component="main"
        sx={{
          minHeight: '100vh',
          maxWidth: 1080,
          mx: 'auto',
          px: { xs: 2.5, md: 5 },
          py: 2,
          display: 'grid',
          gridTemplateColumns: { xs: 'minmax(0, 440px)', md: 'minmax(0, 1fr) 420px' },
          alignContent: 'center',
          alignItems: 'center',
          justifyContent: 'center',
          gap: { xs: 3, md: 8 },
        }}
      >
        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: { xs: 'center', md: 'flex-start' } }}>
          {/* "home" lets a person whose session ended still open the home page. */}
          <Box component={Link} to="/" state={{ home: true }} aria-label="ApplyTrack home" sx={{ textDecoration: 'none', borderRadius: 1 }}>
            <Logo size={28} />
          </Box>
          <Box sx={{ display: { xs: 'none', md: 'block' } }}>
            <Typography sx={{ mt: 4, fontSize: 44, lineHeight: 1.1, fontWeight: 600, letterSpacing: '-0.022em', textWrap: 'balance' }}>
              Track every job application in one place.
            </Typography>
            <Typography sx={{ mt: 2, fontSize: 19, lineHeight: 1.4, color: 'text.secondary' }}>{text}</Typography>
          </Box>
        </Box>
        <Box sx={{ ...cardSx, p: { xs: 3, sm: 3.5 } }}>
          <Typography variant="h1" sx={{ mb: 2, fontWeight: 700, letterSpacing: '-0.02em' }}>{title}</Typography>
          {children}
        </Box>
      </Box>
    </PublicFrame>
  )
}
