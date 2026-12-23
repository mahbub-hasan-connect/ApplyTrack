import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import Typography from '@mui/material/Typography'
import type { ReactNode } from 'react'
import type { ApplicationStatus } from '../api/types'

// Small building blocks used by many pages.

/** The look of every card: white, thin line, round corners, soft shadow. */
export const cardSx = {
  bgcolor: 'background.paper',
  border: 1,
  borderColor: 'divider',
  borderRadius: '18px',
  boxShadow: '0 1px 2px rgba(16, 32, 96, 0.04), 0 8px 24px rgba(16, 32, 96, 0.05)',
} as const

/** Space inside a card. */
export const cardPadding = { xs: 2.5, md: 3 } as const

/** The status name on a pale pill of its colour. */
export function StatusLabel({ status }: { status: ApplicationStatus }) {
  return (
    <Box component="span" sx={{ display: 'inline-block', px: 1.5, py: 0.5, fontSize: 14, lineHeight: '20px', fontWeight: 600, whiteSpace: 'nowrap', color: `status.${status}`, borderRadius: 99, bgcolor: `color-mix(in srgb, var(--mui-palette-status-${status}) 11%, transparent)` }}>
      {status}
    </Box>
  )
}

export const StatusDot = ({ status }: { status: ApplicationStatus }) => (
  <Box component="span" sx={{ flex: 'none', width: 8, height: 8, borderRadius: '50%', bgcolor: `status.${status}` }} />
)

/** A titled part of a page: a card with the title on the left and the content on the right. `inCard` draws only a line above. */
export function Section({ title, inCard, children }: { title: string; inCard?: boolean; children: ReactNode }) {
  return (
    <Box
      component="section"
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: '168px minmax(0, 1fr)' },
        gap: { xs: 2, md: 3 },
        ...(inCard ? { py: 3, borderTop: 1, borderColor: 'divider' } : { ...cardSx, p: cardPadding, mb: 2 }),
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
    <Box sx={{ ...cardSx, px: 3, py: 8, display: 'grid', justifyItems: 'center', textAlign: 'center' }}>
      <Typography variant="h2">{title}</Typography>
      {text && <Typography sx={{ mt: 1.5, maxWidth: 420, lineHeight: '22px', color: 'text.secondary' }}>{text}</Typography>}
      {action && <Box sx={{ mt: 2.5 }}>{action}</Box>}
    </Box>
  )
}
