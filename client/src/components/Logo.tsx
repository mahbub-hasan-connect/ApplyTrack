import Box from '@mui/material/Box'

/** The "A" of ApplyTrack. The same drawing is in public/favicon.svg. */
export const LogoMark = ({ size = 28 }: { size?: number }) => (
  <Box
    component="svg"
    viewBox="0 0 24 24"
    aria-hidden="true"
    sx={{ width: size, height: size, flex: 'none', fill: 'none', stroke: 'var(--mui-palette-primary-main)', strokeWidth: 5.4, strokeLinecap: 'round', strokeLinejoin: 'round' }}
  >
    <path d="M4 18.6 10.9 6.4h2.2L20 18.6" />
  </Box>
)

/** The ApplyTrack mark and name. The public pages show it large. */
export const Logo = ({ large }: { large?: boolean }) => (
  <Box sx={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: large ? { xs: 21, md: 26 } : 20, lineHeight: '28px', fontWeight: 700, letterSpacing: '-0.02em', color: 'text.primary' }}>
    <LogoMark size={large ? 36 : 28} />
    <span>ApplyTrack</span>
  </Box>
)
