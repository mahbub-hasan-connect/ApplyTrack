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
  <Box sx={{ display: 'flex', alignItems: 'center', gap: '10px', lineHeight: '24px', ...(large ? { fontSize: { xs: 21, md: 28 }, fontWeight: 700, letterSpacing: '-0.02em' } : { fontSize: 17, fontWeight: 600 }), color: 'text.primary' }}>
    <LogoMark size={large ? 42 : 24} />
    <span>ApplyTrack</span>
  </Box>
)
