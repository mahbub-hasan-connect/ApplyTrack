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

/** The ApplyTrack mark and name. */
export const Logo = ({ size = 17 }: { size?: 17 | 19 | 28 }) => (
  <Box sx={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: size, lineHeight: '24px', fontWeight: size === 28 ? 700 : 600, letterSpacing: '-0.01em', color: 'text.primary' }}>
    <LogoMark size={size === 28 ? 42 : size + 7} />
    <span>ApplyTrack</span>
  </Box>
)
