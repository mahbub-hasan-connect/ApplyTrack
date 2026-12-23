import Box from '@mui/material/Box'

/** Two large pale circles in the top right corner, behind the public pages. */
export const Backdrop = () => (
  <Box aria-hidden="true" sx={{ position: 'absolute', inset: 0, overflow: 'hidden', zIndex: -1, pointerEvents: 'none' }}>
    <Box sx={{ ...circle, width: 640, height: 640, top: -180, right: { xs: -470, md: -230 }, opacity: 0.8 }} />
    <Box sx={{ ...circle, width: 320, height: 320, top: 110, right: { xs: -270, md: -170 } }} />
  </Box>
)

const circle = { position: 'absolute', borderRadius: '50%', bgcolor: 'raise' } as const
