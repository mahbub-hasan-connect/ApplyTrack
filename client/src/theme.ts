import { createTheme } from '@mui/material/styles'

// The whole look of the app is decided here: colours, type, spacing of fields and buttons.
// Pages use names such as "text.secondary" or "muted", never a colour code.

/** The colours of one theme. */
interface Tokens {
  page: string
  card: string
  side: string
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
  status: StatusColors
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
  card: '#ffffff',
  side: '#f7f9ff',
  raise: '#eaf0fe',
  line: 'rgba(26, 58, 150, 0.14)',
  field: '#7f88ab',
  ink: '#0a1140',
  ink2: '#474e75',
  muted: '#5d6488',
  accent: '#1a56db',
  onAccent: '#ffffff',
  bar: '#afc3f3',
  late: '#b91c1c',
  status: {
    Saved: '#4f5d78',
    Applied: '#1a56db',
    Assessment: '#6d28d9',
    Interview: '#974806',
    Offer: '#106a35',
    Rejected: '#b91c1c',
    Withdrawn: '#625c57',
  },
}

const dark: Tokens = {
  page: '#0c1122',
  card: '#131a30',
  side: '#0f152a',
  raise: '#1c2747',
  line: 'rgba(160, 182, 245, 0.17)',
  field: '#6d789e',
  ink: '#eef1fb',
  ink2: '#b6bfdb',
  muted: '#98a2c3',
  accent: '#7aa5ff',
  onAccent: '#0a1020',
  bar: '#46588f',
  late: '#f98080',
  status: {
    Saved: '#a3b1c9',
    Applied: '#7aa5ff',
    Assessment: '#b59cfc',
    Interview: '#fbbf24',
    Offer: '#4ade80',
    Rejected: '#f98080',
    Withdrawn: '#b5aeaa',
  },
}

interface ExtraColors {
  /** Border of text fields. */
  field: string
  /** Text that matters less than text.secondary. */
  muted: string
  /** Sidebar background. */
  side: string
  /** Hover, selected and quiet panel background. */
  raise: string
  /** Neutral chart bars. */
  bar: string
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
  background: { default: t.page, paper: t.card },
  text: { primary: t.ink, secondary: t.ink2 },
  divider: t.line,
  field: t.field,
  muted: t.muted,
  side: t.side,
  raise: t.raise,
  bar: t.bar,
  status: t.status,
})

/** Phones and small tablets get the bottom bar below this width; the sidebar starts here. */
const DESKTOP = 900

const RADIUS = 12

/** Buttons have fully round ends. */
const PILL = 99

export const theme = createTheme({
  cssVariables: { colorSchemeSelector: 'data-theme' },
  colorSchemes: { light: { palette: paletteOf(light) }, dark: { palette: paletteOf(dark) } },
  breakpoints: { values: { xs: 0, sm: 480, md: DESKTOP, lg: 1160, xl: 1536 } },
  shape: { borderRadius: RADIUS },
  typography: {
    fontFamily: "'Figtree Variable', 'Hind Siliguri', system-ui, sans-serif",
    h1: { fontSize: 30, lineHeight: '38px', fontWeight: 700, letterSpacing: '-0.02em', [`@media (max-width:${DESKTOP - 0.05}px)`]: { fontSize: 24, lineHeight: '30px' } },
    h2: { fontSize: 18, lineHeight: '24px', fontWeight: 700, letterSpacing: '-0.01em' },
    h3: { fontSize: 15, lineHeight: '20px', fontWeight: 600 },
    body1: { fontSize: 15, lineHeight: '20px' },
    body2: { fontSize: 14, lineHeight: '20px' },
    button: { fontSize: 15, lineHeight: '20px', fontWeight: 600, textTransform: 'none' },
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
        root: { height: 44, borderRadius: PILL, padding: '0 18px', whiteSpace: 'nowrap' },
        text: { padding: '0 12px' },
        contained: { padding: '0 22px', '&:hover': { opacity: 0.88 } },
        outlined: ({ theme }) => ({ borderColor: theme.vars!.palette.divider, backgroundColor: theme.vars!.palette.background.paper, '&:hover': { backgroundColor: theme.vars!.palette.raise } }),
      },
    },
    MuiIconButton: { styleOverrides: { root: { width: 44, height: 44, borderRadius: PILL } } },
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
        root: ({ theme }) => ({ minHeight: 44, borderRadius: RADIUS, fontSize: 15, lineHeight: '20px', backgroundColor: theme.vars!.palette.background.paper }),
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
    MuiMenuItem: { styleOverrides: { root: { minHeight: 44, padding: '0 12px', borderRadius: 8, fontSize: 15 } } },
    MuiPopover: {
      styleOverrides: {
        paper: ({ theme }) => ({
          border: `1px solid ${theme.vars!.palette.divider}`,
          boxShadow: '0 12px 32px rgba(16, 32, 96, 0.14)',
          backgroundImage: 'none',
        }),
      },
    },
    MuiDialog: {
      defaultProps: { fullWidth: true, maxWidth: 'xs' },
      styleOverrides: { paper: { borderRadius: 20, backgroundImage: 'none', margin: 20, width: 'calc(100% - 40px)' } },
    },
    MuiDialogTitle: { styleOverrides: { root: { padding: '24px 24px 0', fontSize: 20, lineHeight: '26px', fontWeight: 700 } } },
    MuiDialogContent: { styleOverrides: { root: { padding: '20px 24px 0 !important' } } },
    MuiDialogActions: { styleOverrides: { root: { padding: 24, gap: 8 } } },
    MuiTableCell: {
      styleOverrides: {
        root: ({ theme }) => ({ padding: '14px 16px 14px 0', fontSize: 15, lineHeight: '20px', borderColor: theme.vars!.palette.divider, 'tbody tr:last-of-type > &': { borderBottom: 0 } }),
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
