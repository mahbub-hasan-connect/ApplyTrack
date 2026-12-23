import Box from '@mui/material/Box'
import type { ReactNode } from 'react'

// The public pages (home, sign in, sign up) have their own look: deeper blue, navy text, round buttons.
// It is made by changing the theme's colour variables inside this frame only, so the signed-in pages keep theirs.

const light = {
  '--mui-palette-background-default': '#ffffff',
  '--mui-palette-background-paper': '#ffffff',
  '--mui-palette-text-primary': '#0a1140',
  '--mui-palette-text-secondary': '#474e75',
  '--mui-palette-primary-main': '#1a56db',
  '--mui-palette-primary-contrastText': '#ffffff',
  '--mui-palette-divider': 'rgba(26, 58, 150, 0.14)',
  '--mui-palette-raise': '#eaf0fe',
  '--mui-palette-side': '#f7f9ff',
  '--mui-palette-canvas': '#f4f7fe',
  '--mui-palette-card': '#ffffff',
  '--mui-palette-muted': '#5d6488',
  '--mui-palette-field': '#7f88ab',
}

const dark = {
  '--mui-palette-background-default': '#0c1122',
  '--mui-palette-background-paper': '#131a30',
  '--mui-palette-text-primary': '#eef1fb',
  '--mui-palette-text-secondary': '#b6bfdb',
  '--mui-palette-primary-main': '#7aa5ff',
  '--mui-palette-primary-contrastText': '#0a1020',
  '--mui-palette-divider': 'rgba(160, 182, 245, 0.17)',
  '--mui-palette-raise': '#1c2747',
  '--mui-palette-side': '#0f152a',
  '--mui-palette-canvas': '#0f152a',
  '--mui-palette-card': '#141c34',
  '--mui-palette-muted': '#98a2c3',
  '--mui-palette-field': '#6d789e',
}

/** A public page: its colours, round buttons, and two large pale circles in the top right corner. */
export const PublicFrame = ({ children }: { children: ReactNode }) => (
  <Box
    sx={[
      { ...light, position: 'relative', isolation: 'isolate', minHeight: '100vh', bgcolor: 'background.default', color: 'text.primary', '& .MuiButton-root': { borderRadius: '99px', fontWeight: 600 } },
      (theme) => theme.applyStyles('dark', dark),
    ]}
  >
    <Box aria-hidden="true" sx={{ position: 'absolute', inset: 0, overflow: 'hidden', zIndex: -1, pointerEvents: 'none' }}>
      <Box sx={{ ...circle, width: 640, height: 640, top: -150, right: { xs: -470, md: -230 }, opacity: 0.8 }} />
      <Box sx={{ ...circle, width: 290, height: 290, top: 103, right: { xs: -240, md: -156 }, bgcolor: 'color-mix(in srgb, var(--mui-palette-primary-main) 14%, var(--mui-palette-background-default))' }} />
    </Box>
    {children}
  </Box>
)

const circle = { position: 'absolute', borderRadius: '50%', bgcolor: 'raise' } as const

/** A card on a public page: thin line, round corners, soft shadow. */
export const cardSx = {
  bgcolor: 'background.paper',
  border: 1,
  borderColor: 'divider',
  borderRadius: '18px',
  boxShadow: '0 1px 2px rgba(16, 32, 96, 0.03), 0 8px 24px rgba(16, 32, 96, 0.04)',
} as const
