import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import Typography from '@mui/material/Typography'
import type { ReactNode } from 'react'
import type { ApplicationStatus } from '../api/types'

// Small building blocks used by many pages.

/** A coloured dot with the status name, so colour is never the only sign. */
export function StatusLabel({ status }: { status: ApplicationStatus }) {
  return (
    <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 1, whiteSpace: 'nowrap' }}>
      <StatusDot status={status} />
      {status}
    </Box>
  )
}

export const StatusDot = ({ status }: { status: ApplicationStatus }) => (
  <Box component="span" sx={{ flex: 'none', width: 8, height: 8, borderRadius: '50%', bgcolor: `status.${status}` }} />
)

/** The soft shadow under every card. */
export const CARD_SHADOW = '0 1px 2px rgba(16, 32, 96, 0.04), 0 6px 18px rgba(16, 32, 96, 0.05)'

/** The first letter of a company on a square in the colour of the status. */
export const CompanyMark = ({ company, status }: { company: string; status: ApplicationStatus }) => (
  <Box
    component="span"
    aria-hidden="true"
    sx={{ display: 'grid', placeItems: 'center', flex: 'none', width: 40, height: 40, borderRadius: '12px', fontSize: 17, fontWeight: 600, color: 'text.primary', bgcolor: `color-mix(in srgb, var(--mui-palette-status-${status}) 18%, var(--mui-palette-card))` }}
  >
    {[...company][0].toUpperCase()}
  </Box>
)

/** A titled part of a page: the title on the left, the content on the right, a thin line above. */
export function Section({ title, first, children }: { title: string; first?: boolean; children: ReactNode }) {
  return (
    <Box
      component="section"
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: '168px minmax(0, 1fr)' },
        gap: { xs: 2, md: 3 },
        py: 3.5,
        borderTop: first ? 0 : 1,
        borderColor: 'divider',
      }}
    >
      <Typography variant="h3" component="h2">
        {title}
      </Typography>
      <div>{children}</div>
    </Box>
  )
}

/** Two equal columns that become one on a phone. */
export const TwoColumns = ({ children }: { children: ReactNode }) => (
  <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))' }, gap: 2.5 }}>{children}</Box>
)

/** Label and value pairs. Pairs without a value are left out. */
export function Facts({ items }: { items: [label: string, value: ReactNode][] }) {
  return (
    <Box component="dl" sx={{ m: 0, display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '16px 20px', overflowWrap: 'anywhere' }}>
      {items
        .filter(([, value]) => value !== null && value !== undefined && value !== '')
        .map(([label, value]) => (
          <div key={label}>
            <Box component="dt" sx={{ fontSize: 14, color: 'muted' }}>
              {label}
            </Box>
            <Box component="dd" sx={{ m: 0, mt: 0.25 }}>
              {value}
            </Box>
          </div>
        ))}
    </Box>
  )
}

/** Text the user typed, with their line breaks. */
export const TextBlock = ({ children }: { children: ReactNode }) => (
  <Typography sx={{ lineHeight: '22px', whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>{children}</Typography>
)

export const Loading = () => (
  <Box role="status" aria-label="Loading" sx={{ display: 'grid', placeItems: 'center', py: 12 }}>
    <CircularProgress aria-label="Loading" size={28} />
  </Box>
)

export const LoadError = ({ message, onRetry }: { message: string; onRetry: () => void }) => (
  <Alert severity="error" action={<Button color="inherit" onClick={onRetry}>Try again</Button>} sx={{ alignItems: 'center' }}>
    {message}
  </Alert>
)

/** Shown when there is nothing to list: what is missing and one clear next step. */
export function EmptyState({ title, text, action }: { title: string; text?: string; action?: ReactNode }) {
  return (
    <Box sx={{ py: 6 }}>
      <Typography variant="h2">{title}</Typography>
      {text && <Typography sx={{ mt: 1.5, maxWidth: 420, lineHeight: '22px', color: 'text.secondary' }}>{text}</Typography>}
      {action && <Box sx={{ mt: 2.5 }}>{action}</Box>}
    </Box>
  )
}
