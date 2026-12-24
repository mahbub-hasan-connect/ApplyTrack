import { createTheme } from '@mui/material/styles'
import type { ApplicationStatus } from './api/types'

// The whole look of the app is decided here: colours, type, spacing of fields and buttons.
// Pages use names such as "text.secondary" or "muted", never a colour code.

/** A pale background with a text colour that is readable on it. */
interface Soft {
  bg: string
  text: string
}

/** The colours of one theme. MUI's own names (primary, text, ...) are filled from these in paletteOf. */
interface Tokens extends ExtraColors {
  page: string
  line: string
  ink: string
  ink2: string
  accent: string
  accentHover: string
  onAccent: string
  late: string
  onLate: string
}

interface ExtraColors {
  /** Border of text fields. */
  field: string
  /** Text that matters less than text.secondary. */
  muted: string
  /** Sidebar background. */
  side: string
  /** Background of a card. */
  card: string
  /** Hover and quiet panel background. */
  raise: string
  /** Background of the chosen menu item and of friendly blue panels, with its text. */
  tint: Soft
  /** A very pale blue panel. */
  calm: string
  /** Background of a board column and of a switch. */
  column: string
  /** The empty part of a bar. */
  track: string
  /** The pale curves in the top right corner of a page. */
  glow: string
  good: Soft & { main: string }
  warn: Soft & { main: string }
  bad: Soft
  /** The lines of a chart, in this order. */
  series: { first: string; second: string; third: string }
  /** One colour per application status: for dots, bars and rings. */
  status: Record<ApplicationStatus, string>
  /** The same for labels. */
  statusSoft: Record<ApplicationStatus, Soft>
  /** Squares with the first letter of a company. */
  tile: Record<'blue' | 'orange' | 'teal' | 'purple' | 'green' | 'pink', Soft>
}

const light: Tokens = {
  page: '#f7f9fe',
  side: '#fbfcff',
  card: '#ffffff',
  raise: '#eef2fb',
  tint: { bg: '#e2ebff', text: '#1d4fd0' },
  calm: '#f2f6ff',
  column: '#e9eefa',
  track: '#e9eefa',
  glow: '#d6e3ff',
  line: '#e2e7f2',
  field: '#808aa8',
  ink: '#101a3a',
  ink2: '#46506e',
  muted: '#5c6582',
  accent: '#2563eb',
  accentHover: '#1d4fd0',
  onAccent: '#ffffff',
  late: '#ad1c1c',
  onLate: '#ffffff',
  good: { main: '#15803d', bg: '#e6f7ec', text: '#116b34' },
  warn: { main: '#d97706', bg: '#fff0d9', text: '#824100' },
  bad: { bg: '#ffe4e4', text: '#ad1c1c' },
  series: { first: '#2563eb', second: '#16a34a', third: '#d97706' },
  status: {
    Saved: '#0891b2',
    Applied: '#2563eb',
    Assessment: '#9333ea',
    Interview: '#d97706',
    Offer: '#16a34a',
    Rejected: '#dc2626',
    Withdrawn: '#8b8580',
  },
  statusSoft: {
    Saved: { bg: '#ddf3f8', text: '#0b5f75' },
    Applied: { bg: '#e4edff', text: '#1d4fd0' },
    Assessment: { bg: '#f3e8ff', text: '#7422c0' },
    Interview: { bg: '#fff0d9', text: '#824100' },
    Offer: { bg: '#dff6e7', text: '#116b34' },
    Rejected: { bg: '#ffe4e4', text: '#ad1c1c' },
    Withdrawn: { bg: '#efedeb', text: '#5a544f' },
  },
  tile: {
    blue: { bg: '#e4edff', text: '#1d4fd0' },
    orange: { bg: '#fff0d9', text: '#8f4a00' },
    teal: { bg: '#dcf4f7', text: '#0b6473' },
    purple: { bg: '#f3e8ff', text: '#7422c0' },
    green: { bg: '#dff6e7', text: '#116b34' },
    pink: { bg: '#ffe4ec', text: '#a3174a' },
  },
}

// Charcoal with off-white text and the blue of the light theme, like the dark home page. That blue is too dark for small text here, so text uses tint.text.
const dark: Tokens = {
  page: '#1a1a1b',
  side: '#171718',
  card: '#242425',
  raise: '#303032',
  tint: { bg: '#31353d', text: '#8fb4f2' },
  calm: '#29292b',
  column: '#1f1f20',
  track: '#3a3a3c',
  glow: '#26282d',
  line: '#363638',
  field: '#82817e',
  ink: '#ecebe7',
  ink2: '#c4c3bf',
  muted: '#a9a8a4',
  accent: '#2f6bde',
  accentHover: '#2359bf',
  onAccent: '#ffffff',
  late: '#ff9a9a',
  onLate: '#1a1a1b',
  good: { main: '#5fd58d', bg: '#1f3a2b', text: '#86e3ab' },
  warn: { main: '#e0a040', bg: '#40321c', text: '#f3c27a' },
  bad: { bg: '#482729', text: '#ffb0b0' },
  series: { first: '#5b8def', second: '#2aa765', third: '#c9801c' },
  status: {
    Saved: '#22a3c3',
    Applied: '#5b8def',
    Assessment: '#a874ee',
    Interview: '#d58a24',
    Offer: '#2aa765',
    Rejected: '#e66060',
    Withdrawn: '#948e88',
  },
  statusSoft: {
    Saved: { bg: '#1c3a43', text: '#8ad9ee' },
    Applied: { bg: '#26344f', text: '#a9c5ff' },
    Assessment: { bg: '#3a2e52', text: '#d3b6ff' },
    Interview: { bg: '#40321c', text: '#f3c27a' },
    Offer: { bg: '#1f3a2b', text: '#86e3ab' },
    Rejected: { bg: '#482729', text: '#ffb0b0' },
    Withdrawn: { bg: '#383634', text: '#cbc7c2' },
  },
  tile: {
    blue: { bg: '#26344f', text: '#a9c5ff' },
    orange: { bg: '#40321c', text: '#f3c27a' },
    teal: { bg: '#1c3a43', text: '#8ad9ee' },
    purple: { bg: '#3a2e52', text: '#d3b6ff' },
    green: { bg: '#1f3a2b', text: '#86e3ab' },
    pink: { bg: '#472a3c', text: '#ffb3d3' },
  },
}

declare module '@mui/material/styles' {
  interface Palette extends ExtraColors {}
  interface PaletteOptions extends ExtraColors {}
}

const paletteOf = ({ page, line, ink, ink2, accent, accentHover, onAccent, late, onLate, ...extra }: Tokens) => ({
  primary: { main: accent, dark: accentHover, contrastText: onAccent },
  error: { main: late, contrastText: onLate },
  background: { default: page, paper: extra.card },
  text: { primary: ink, secondary: ink2 },
  divider: line,
  ...extra,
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
    h1: { fontSize: 25, lineHeight: '32px', fontWeight: 700, letterSpacing: '-0.01em', [`@media (max-width:${DESKTOP - 0.05}px)`]: { fontSize: 22 } },
    h2: { fontSize: 17, lineHeight: '24px', fontWeight: 600 },
    h3: { fontSize: 15, lineHeight: '20px', fontWeight: 600 },
    body1: { fontSize: 15, lineHeight: '20px' },
    body2: { fontSize: 14, lineHeight: '20px' },
    button: { fontSize: 14, lineHeight: '20px', fontWeight: 600, textTransform: 'none' },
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
        root: { height: 44, borderRadius: RADIUS, padding: '0 16px', whiteSpace: 'nowrap', [`@media (min-width:${DESKTOP}px)`]: { height: 40 } },
        text: { padding: '0 12px' },
                outlined: ({ theme }) => ({ borderColor: theme.vars!.palette.divider, backgroundColor: theme.vars!.palette.card, '&:hover': { backgroundColor: theme.vars!.palette.raise } }),
        // A finger needs more room than a mouse, so small buttons are small only on wide screens.
        sizeSmall: { padding: '0 12px', fontSize: 13, borderRadius: 8, [`@media (min-width:${DESKTOP}px)`]: { height: 34 } },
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
        root: ({ theme }) => ({ minHeight: 44, borderRadius: RADIUS, fontSize: 15, lineHeight: '20px', backgroundColor: theme.vars!.palette.card }),
        input: ({ theme }) => ({ height: 20, padding: '12px', '&::placeholder': { color: theme.vars!.palette.muted, opacity: 1 } }),
        multiline: { padding: '11px 12px', '& textarea': { padding: 0, height: 'auto', lineHeight: '22px' } },
        notchedOutline: ({ theme }) => ({
          top: 0,
          borderColor: theme.vars!.palette.field,
          '& legend': { display: 'none' },
        }),
      },
    },
    MuiFormHelperText: { styleOverrides: { root: { margin: '6px 0 0', fontSize: 14, overflowWrap: 'anywhere' } } },
    MuiMenu: { styleOverrides: { paper: { marginTop: 4, minWidth: 176, borderRadius: 12 }, list: { padding: 6 } } },
    MuiMenuItem: { styleOverrides: { root: { minHeight: 40, padding: '0 10px', gap: 10, borderRadius: 7, fontSize: 14 } } },
    MuiPopover: {
      styleOverrides: {
        paper: ({ theme }) => ({
          border: `1px solid ${theme.vars!.palette.divider}`,
          boxShadow: '0 10px 28px rgba(20, 40, 90, 0.18)',
          backgroundImage: 'none',
        }),
      },
    },
    MuiDialog: {
      defaultProps: { fullWidth: true, maxWidth: 'xs' },
      styleOverrides: { paper: { borderRadius: 16, backgroundImage: 'none', margin: 20, width: 'calc(100% - 40px)' } },
    },
    MuiDialogTitle: { styleOverrides: { root: { padding: '24px 24px 0', fontSize: 18, lineHeight: '24px', fontWeight: 600 } } },
    MuiDialogContent: { styleOverrides: { root: { padding: '20px 24px 0 !important' } } },
    MuiDialogActions: { styleOverrides: { root: { padding: 24, gap: 8 } } },
    MuiTableCell: {
      styleOverrides: {
        root: ({ theme }) => ({ padding: '12px 8px', fontSize: 14, lineHeight: '20px', '&:not(* + *)': { paddingLeft: 20 }, '&:last-child': { paddingRight: 20 }, borderColor: theme.vars!.palette.divider }),
        head: ({ theme }) => ({ fontSize: 13, fontWeight: 600, whiteSpace: 'nowrap', color: theme.vars!.palette.muted }),
      },
    },
    MuiAlert: { styleOverrides: { root: { borderRadius: RADIUS } } },
    MuiSnackbarContent: {
      styleOverrides: {
        root: ({ theme }) => ({
          borderRadius: RADIUS,
          backgroundColor: theme.vars!.palette.text.primary,
          color: theme.vars!.palette.card,
        }),
      },
    },
  },
})

/** Where the chosen theme (light, dark or system) is remembered. index.html reads it too. */
export const THEME_STORAGE_KEY = 'applytrack.theme'
