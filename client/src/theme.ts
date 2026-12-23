import { createTheme } from '@mui/material/styles'

// The whole look of the app is decided here: colours, type, spacing of fields and buttons.
// Pages use names such as "text.secondary" or "muted", never a colour code.

/** The colours of one theme. */
interface Tokens {
  page: string
  side: string
  canvas: string
  card: string
  raise: string
  line: string
  field: string
  ink: string
  ink2: string
  muted: string
  accent: string
  onAccent: string
  bar: string
  late: string
  welcome: Welcome
  status: StatusColors
}

/** The coloured panel at the top of the dashboard. */
interface Welcome {
  from: string
  to: string
  text: string
}

interface StatusColors {
  Saved: string
  Applied: string
  Assessment: string
  Interview: string
  Offer: string
  Rejected: string
  Withdrawn: string
}

const light: Tokens = {
  page: '#ffffff',
  side: '#fafafa',
  canvas: '#f4f6fb',
  card: '#ffffff',
  raise: '#f0f1f3',
  line: 'rgba(22, 24, 29, 0.1)',
  field: '#868c98',
  ink: '#16181d',
  ink2: '#4d535e',
  muted: '#686e7a',
  accent: '#1d6fd8',
  onAccent: '#ffffff',
  bar: '#aeb4bf',
  welcome: { from: '#1a45b0', to: '#1d6fd8', text: '#ffffff' },
  late: '#b91c1c',
  status: {
    Saved: '#64748b',
    Applied: '#1d6fd8',
    Assessment: '#7c3aed',
    Interview: '#b45309',
    Offer: '#15803d',
    Rejected: '#b91c1c',
    Withdrawn: '#78716c',
  },
}

const dark: Tokens = {
  page: '#141416',
  side: '#101012',
  canvas: '#141416',
  card: '#1c1c20',
  raise: '#232326',
  line: 'rgba(237, 237, 237, 0.1)',
  field: '#70737c',
  ink: '#ededed',
  ink2: '#b0b2b8',
  muted: '#8f9198',
  accent: '#60a5fa',
  onAccent: '#0b1220',
  bar: '#5a5d66',
  welcome: { from: '#1b3676', to: '#1f519c', text: '#ffffff' },
  late: '#f87171',
  status: {
    Saved: '#94a3b8',
    Applied: '#60a5fa',
    Assessment: '#a78bfa',
    Interview: '#fbbf24',
    Offer: '#4ade80',
    Rejected: '#f87171',
    Withdrawn: '#a8a29e',
  },
}

interface ExtraColors {
  /** Border of text fields. */
  field: string
  /** Text that matters less than text.secondary. */
  muted: string
  /** Sidebar background. */
  side: string
  /** Page background behind cards. */
  canvas: string
  /** Background of a card. */
  card: string
  /** Hover, selected and quiet panel background. */
  raise: string
  /** Neutral chart bars. */
  bar: string
  welcome: Welcome
  /** One colour per application status. */
  status: StatusColors
}

declare module '@mui/material/styles' {
  interface Palette extends ExtraColors {}
  interface PaletteOptions extends ExtraColors {}
}

const paletteOf = (t: Tokens) => ({
  primary: { main: t.accent, contrastText: t.onAccent },
  error: { main: t.late, contrastText: t.onAccent },
  background: { default: t.page, paper: t.page },
  text: { primary: t.ink, secondary: t.ink2 },
  divider: t.line,
  field: t.field,
  muted: t.muted,
  side: t.side,
  canvas: t.canvas,
  card: t.card,
  raise: t.raise,
  bar: t.bar,
  welcome: t.welcome,
  status: t.status,
})

/** Phones and small tablets get the bottom bar below this width; the sidebar starts here. */
const DESKTOP = 900

const RADIUS = 10

export const theme = createTheme({
  cssVariables: { colorSchemeSelector: 'data-theme' },
  colorSchemes: { light: { palette: paletteOf(light) }, dark: { palette: paletteOf(dark) } },
  breakpoints: { values: { xs: 0, sm: 480, md: DESKTOP, lg: 1160, xl: 1536 } },
  shape: { borderRadius: RADIUS },
  typography: {
    fontFamily: "'Figtree Variable', 'Hind Siliguri', system-ui, sans-serif",
    h1: { fontSize: 28, lineHeight: '36px', fontWeight: 500, [`@media (max-width:${DESKTOP - 0.05}px)`]: { fontSize: 22 } },
    h2: { fontSize: 18, lineHeight: '24px', fontWeight: 500 },
    h3: { fontSize: 15, lineHeight: '20px', fontWeight: 500 },
    body1: { fontSize: 15, lineHeight: '20px' },
    body2: { fontSize: 14, lineHeight: '20px' },
    button: { fontSize: 15, lineHeight: '20px', fontWeight: 500, textTransform: 'none' },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: (theme) => ({
        body: { fontSize: 15, lineHeight: '20px', fontVariantNumeric: 'tabular-nums' },
        ':focus-visible': { outline: `2px solid ${theme.vars!.palette.primary.main}`, outlineOffset: 2 },
        '@media (prefers-reduced-motion: reduce)': {
          '*, *::before, *::after': { animationDuration: '0.01ms !important', transitionDuration: '0s !important' },
        },
      }),
    },
    MuiButtonBase: {
      defaultProps: { disableRipple: true },
      styleOverrides: {
        // MUI turns the focus ring of buttons off, so it is set again here.
        root: ({ theme }) => ({ '&:focus-visible': { outline: `2px solid ${theme.vars!.palette.primary.main}`, outlineOffset: 2 } }),
      },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: { height: 44, borderRadius: RADIUS, padding: '0 16px', whiteSpace: 'nowrap' },
        text: { padding: '0 12px' },
        contained: { padding: '0 18px', '&:hover': { opacity: 0.88 } },
        outlined: ({ theme }) => ({ borderColor: theme.vars!.palette.divider }),
      },
    },
    MuiIconButton: { styleOverrides: { root: { width: 44, height: 44, borderRadius: RADIUS } } },
    MuiLink: { defaultProps: { underline: 'hover' } },
    // Fields: the label sits above the box instead of inside its border.
    MuiTextField: { defaultProps: { fullWidth: true } },
    MuiInputLabel: {
      defaultProps: { shrink: true },
      styleOverrides: {
        root: ({ theme }) => ({
          position: 'static',
          transform: 'none',
          marginBottom: 8,
          fontSize: 15,
          lineHeight: '20px',
          whiteSpace: 'normal',
          color: theme.vars!.palette.text.secondary,
          pointerEvents: 'auto',
          '&.Mui-focused, &.Mui-error': { color: theme.vars!.palette.text.secondary },
        }),
      },
    },
    MuiFormLabel: { styleOverrides: { asterisk: { display: 'none' } } },
    MuiOutlinedInput: {
      defaultProps: { notched: false },
      styleOverrides: {
        root: { minHeight: 44, borderRadius: RADIUS, fontSize: 15, lineHeight: '20px' },
        input: { height: 20, padding: '12px' },
        multiline: { padding: '11px 12px', '& textarea': { padding: 0, height: 'auto', lineHeight: '22px' } },
        notchedOutline: ({ theme }) => ({
          top: 0,
          borderColor: theme.vars!.palette.field,
          '& legend': { display: 'none' },
        }),
      },
    },
    MuiFormHelperText: { styleOverrides: { root: { margin: '6px 0 0', fontSize: 14, overflowWrap: 'anywhere' } } },
    MuiMenu: { styleOverrides: { paper: { marginTop: 4, minWidth: 176 }, list: { padding: 6 } } },
    MuiMenuItem: { styleOverrides: { root: { minHeight: 44, padding: '0 12px', borderRadius: 6, fontSize: 15 } } },
    MuiPopover: {
      styleOverrides: {
        paper: ({ theme }) => ({
          border: `1px solid ${theme.vars!.palette.divider}`,
          boxShadow: '0 8px 24px rgba(0, 0, 0, 0.1)',
          backgroundImage: 'none',
        }),
      },
    },
    MuiDialog: {
      defaultProps: { fullWidth: true, maxWidth: 'xs' },
      styleOverrides: { paper: { borderRadius: 14, backgroundImage: 'none', margin: 20, width: 'calc(100% - 40px)' } },
    },
    MuiDialogTitle: { styleOverrides: { root: { padding: '24px 24px 0', fontSize: 18, lineHeight: '24px', fontWeight: 500 } } },
    MuiDialogContent: { styleOverrides: { root: { padding: '20px 24px 0 !important' } } },
    MuiDialogActions: { styleOverrides: { root: { padding: 24, gap: 8 } } },
    MuiTableCell: {
      styleOverrides: {
        root: ({ theme }) => ({ padding: '14px 16px 14px 0', fontSize: 15, lineHeight: '20px', borderColor: theme.vars!.palette.divider }),
        head: ({ theme }) => ({ fontSize: 14, fontWeight: 400, color: theme.vars!.palette.muted }),
      },
    },
    MuiAlert: { styleOverrides: { root: { borderRadius: RADIUS } } },
    MuiSnackbarContent: {
      styleOverrides: {
        root: ({ theme }) => ({
          borderRadius: RADIUS,
          backgroundColor: theme.vars!.palette.text.primary,
          color: theme.vars!.palette.background.default,
        }),
      },
    },
  },
})

/** Where the chosen theme (light, dark or system) is remembered. index.html reads it too. */
export const THEME_STORAGE_KEY = 'applytrack.theme'
