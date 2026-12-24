import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import Link from '@mui/material/Link'
import Typography from '@mui/material/Typography'
import type { ReactNode } from 'react'
import { Link as RouterLink } from 'react-router-dom'
import type { ApplicationStatus } from '../api/types'
import { Icon, IconTile, type IconName } from './Icon'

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

/** The status in a pale pill of its own colour. */
export const StatusPill = ({ status }: { status: ApplicationStatus }) => (
  <Pill color={`statusSoft.${status}`}>
    <StatusDot status={status} />
    {status}
  </Pill>
)

/** A short text on a pale round background. The colour is a name from the theme with "bg" and "text". */
export const Pill = ({ color, children }: { color: string; children: ReactNode }) => (
  <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.75, height: 26, px: 1.25, borderRadius: 99, fontSize: 13, fontWeight: 600, whiteSpace: 'nowrap', color: `${color}.text`, bgcolor: `${color}.bg` }}>
    {children}
  </Box>
)

/** A small grey-blue label, such as "Remote". */
export const Chip = ({ children }: { children: ReactNode }) => (
  <Box component="span" sx={{ px: 0.75, borderRadius: '5px', fontSize: 12, lineHeight: '18px', fontWeight: 500, whiteSpace: 'nowrap', color: 'text.secondary', bgcolor: 'raise' }}>
    {children}
  </Box>
)

export const cardSx = { bgcolor: 'card', border: 1, borderColor: 'divider', borderRadius: '16px', boxShadow: '0 2px 10px rgba(37, 70, 150, 0.05)' } as const

/** A white card, with a title when it has one. */
export function Card({ title, icon, tile, subtitle, aside, flush, children }: { title?: string; icon?: IconName; /** An icon on a pale square, for the parts of a form. */ tile?: IconName; subtitle?: string; aside?: ReactNode; /** The content reaches the edges, like a table. */ flush?: boolean; children: ReactNode }) {
  return (
    <Box component="section" aria-label={title} sx={{ ...cardSx, minWidth: 0, p: { xs: 2, md: 2.5 }, ...(flush && { px: { xs: 0, md: 0 }, pb: { xs: 0, md: 0 } }) }}>
      {title && (
        <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 1, minHeight: 34, mb: flush ? 1 : 1.5, ...(flush && { px: { xs: 2, md: 2.5 } }) }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, minWidth: 0 }}>
            {tile && <IconTile name={tile} />}
            {icon && (
              <Box component="span" sx={{ display: 'flex', color: 'primary.main' }}>
                <Icon name={icon} size={19} />
              </Box>
            )}
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="h2">{title}</Typography>
              {subtitle && (
                <Typography variant="body2" sx={{ color: 'muted' }}>
                  {subtitle}
                </Typography>
              )}
            </Box>
          </Box>
          {aside}
        </Box>
      )}
      {children}
    </Box>
  )
}

const TILE_COLORS = ['blue', 'orange', 'teal', 'purple', 'green', 'pink'] as const

/** The first letter of a company on a pale square. A company always has the same colour. */
export function CompanyMark({ company, size = 26 }: { company: string; size?: number }) {
  const letters = [...company.trim()]
  const color = TILE_COLORS[letters.reduce((sum, letter) => (sum * 31 + letter.codePointAt(0)!) % 9973, 7) % TILE_COLORS.length]
  return (
    <Box
      component="span"
      aria-hidden="true"
      sx={{ display: 'grid', placeItems: 'center', flex: 'none', width: size, height: size, borderRadius: `${Math.round(size / 3.4)}px`, fontSize: Math.round(size * 0.44), fontWeight: 700, color: `tile.${color}.text`, bgcolor: `tile.${color}.bg` }}
    >
      {(letters[0] ?? '?').toUpperCase()}
    </Box>
  )
}

/** A link to an application whose clickable area is the nearest box with "position: relative". */
export const CoverLink = ({ id, children }: { id: string; children: ReactNode }) => (
  <Link
    component={RouterLink}
    to={`/applications/${id}`}
    draggable={false}
    underline="none"
    sx={{ fontWeight: 600, color: 'text.primary', overflowWrap: 'anywhere', '&:hover': { color: 'tint.text' }, '&::after': { content: '""', position: 'absolute', inset: 0, borderRadius: '11px' }, '&:focus-visible': { outline: 'none' }, '&:focus-visible::after': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: -2 } }}
  >
    {children}
  </Link>
)

/** A few choices side by side, where one is active. */
export function Switch<T extends string>({ label, value, options, onChange, fill }: { label: string; value: T | ''; /** As wide and high as a text field. */ fill?: boolean; options: readonly (readonly [value: T, text: string, icon?: IconName])[]; onChange: (value: T) => void }) {
  return (
    <Box role="group" aria-label={label} sx={{ display: fill ? 'flex' : 'inline-flex', flex: 'none', maxWidth: '100%', p: '3px', borderRadius: '10px', bgcolor: 'column', overflowX: 'auto', scrollbarWidth: 'none' }}>
      {options.map(([option, text, icon]) => (
        <Button
          key={option}
          color="inherit"
          size="small"
          aria-pressed={option === value}
          onClick={() => onChange(option)}
          startIcon={icon && <Icon name={icon} size={15} />}
          sx={[{
            flex: fill ? '1 0 auto' : 'none',
            minWidth: 0,
            height: { xs: 38, md: fill ? 38 : 32 },
            ...(fill && { px: { xs: 0.5, sm: 1 } }),
            color: option === value ? 'tint.text' : 'text.secondary',
            bgcolor: option === value ? 'card' : 'transparent',
            boxShadow: option === value ? '0 1px 3px rgba(20, 40, 90, 0.14)' : 'none',
            '&:hover': { bgcolor: option === value ? 'card' : 'raise' },
            '&:focus-visible': { outlineOffset: -2 },
          },
            // In the dark a card is hardly lighter than the switch, so the chosen one is blue.
            (theme) => theme.applyStyles('dark', option === value ? { backgroundColor: theme.vars!.palette.tint.bg, '&:hover': { backgroundColor: theme.vars!.palette.tint.bg } } : {}),
          ]}
        >
          {text}
        </Button>
      ))}
    </Box>
  )
}

/** The text above a field. */
const fieldLabelSx = { mb: 1, color: 'text.secondary' } as const

/** A few choices like a text field. Pressing the chosen one again empties it. */
export const ChoiceField = ({ label, value, options, onChange }: { label: string; value: string; options: readonly (readonly [value: string, text: string])[]; onChange: (value: string) => void }) => (
  <Box sx={{ minWidth: 0 }}>
    <Typography aria-hidden="true" sx={fieldLabelSx}>
      {label}
    </Typography>
    <Switch fill label={label} value={value} options={options} onChange={(option) => onChange(option === value ? '' : option)} />
  </Box>
)

/** A button in a row of underlined tabs. */
export const tabSx = (active: boolean) =>
  ({ display: 'inline-flex', alignItems: 'center', gap: 1, flex: 'none', height: 44, px: 0.5, border: 0, borderBottomWidth: 3, borderBottomStyle: 'solid', bgcolor: 'transparent', cursor: 'pointer', borderColor: active ? 'primary.main' : 'transparent', font: 'inherit', fontSize: 14, fontWeight: 600, textDecoration: 'none', color: active ? 'tint.text' : 'text.secondary', '&:hover': { color: 'tint.text' }, '&:focus-visible': { outlineOffset: -2 } }) as const

export const tabRowSx = { display: 'flex', columnGap: { xs: 1.25, md: 3.5 }, borderBottom: 1, borderColor: 'divider', overflowX: 'auto', overflowY: 'hidden', scrollbarWidth: 'none' } as const

export interface Step {
  key: string
  /** A colour name from the theme. */
  color: string
  title: string
  when: string
  text?: string | null
  action?: ReactNode
}

/** What happened, one below the other, with a coloured dot for each. */
export const Steps = ({ steps }: { steps: Step[] }) => (
  <Box component="ol" sx={{ m: 0, p: 0, listStyle: 'none' }}>
    {steps.map((step, index) => (
      <Box component="li" key={step.key} sx={{ position: 'relative', pl: 3.5, pb: index < steps.length - 1 ? 2 : 0, overflowWrap: 'anywhere' }}>
        {index < steps.length - 1 && <Box sx={{ position: 'absolute', left: 7, top: 18, bottom: -4, width: '2px', bgcolor: 'divider' }} />}
        <Box sx={{ position: 'absolute', left: 1, top: 3, width: 14, height: 14, borderRadius: '50%', bgcolor: step.color, border: 2, borderColor: 'card', outline: '1px solid', outlineColor: 'field' }} />
        <Typography sx={{ fontSize: 14, fontWeight: 600 }}>{step.title}</Typography>
        <Typography variant="body2" sx={{ color: 'muted' }}>
          {step.when}
        </Typography>
        {step.text && (
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            {step.text}
          </Typography>
        )}
        {step.action}
      </Box>
    ))}
  </Box>
)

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
