import Box from '@mui/material/Box'
import type { ReactNode } from 'react'

// The public pages (home, sign in, sign up) have their own look: a calm light blue, or charcoal with off-white text and the same blue, and round buttons.
// It is made by changing the theme's colour variables inside this frame only.

const light = {
  '--mui-palette-background-default': '#f8fafd',
  '--mui-palette-background-paper': '#ffffff',
  '--mui-palette-text-primary': '#14263f',
  '--mui-palette-text-secondary': '#56677d',
  '--mui-palette-primary-main': '#2f6bde',
  '--mui-palette-primary-dark': '#2359bf',
  '--mui-palette-primary-contrastText': '#ffffff',
  '--mui-palette-divider': '#dfe8f3',
  '--mui-palette-raise': '#e8f0fc',
  '--mui-palette-tint-bg': '#dce8fb',
  '--mui-palette-tint-text': '#2359bf',
  '--mui-palette-side': '#ffffff',
  '--mui-palette-card': '#ffffff',
  '--mui-palette-muted': '#56677d',
  '--mui-palette-field': '#7f8ba3',
  '--quiet-line': '#a9c2ea',
}

const dark = {
  '--mui-palette-background-default': '#1a1a1b',
  '--mui-palette-background-paper': '#272728',
  '--mui-palette-text-primary': '#ecebe7',
  '--mui-palette-text-secondary': '#b5b4b0',
  '--mui-palette-primary-main': '#2f6bde',
  '--mui-palette-primary-dark': '#2359bf',
  '--mui-palette-primary-contrastText': '#ffffff',
  '--mui-palette-divider': '#363638',
  '--mui-palette-raise': '#2a2a2c',
  '--mui-palette-tint-bg': '#31353d',
  '--mui-palette-tint-text': '#8fb4f2',
  '--mui-palette-side': '#202021',
  '--mui-palette-card': '#272728',
  '--mui-palette-muted': '#b5b4b0',
  '--mui-palette-field': '#82807c',
  '--quiet-line': '#6f8fc4',
}

/** A public page: its colours and round buttons. */
export const PublicFrame = ({ children }: { children: ReactNode }) => (
  <Box
    sx={[
      { ...light, minHeight: '100vh', bgcolor: 'background.default', color: 'text.primary', '& .MuiButton-root': { borderRadius: '99px', fontWeight: 600 } },
      (theme) => theme.applyStyles('dark', dark),
    ]}
  >
    {children}
  </Box>
)

/** A card on a public page: thin line, round corners, soft shadow. */
export const cardSx = {
  bgcolor: 'background.paper',
  border: 1,
  borderColor: 'divider',
  borderRadius: '18px',
  boxShadow: '0 1px 2px rgba(16, 32, 96, 0.03), 0 8px 24px rgba(16, 32, 96, 0.04)',
} as const
