import Box from '@mui/material/Box'
import type { ReactNode } from 'react'
import { IconCircle, type IconName } from './Icon'
import { cardPadding, cardSx } from './ui'

/** A row of cards with one big number each. On a phone they stand in two columns, or below each other. */
export const Figures = ({ label, stack, children }: { label: string; stack?: boolean; children: ReactNode[] }) => (
  <Box
    component="dl"
    aria-label={label}
    sx={{
      m: 0,
      display: 'grid',
      gridTemplateColumns: { xs: stack ? 'minmax(0, 1fr)' : 'repeat(2, minmax(0, 1fr))', md: `repeat(${children.length}, minmax(0, 1fr))` },
      gap: { xs: 1.5, md: 2 },
    }}
  >
    {children}
  </Box>
)

/** One big number, with the counts behind it ("5 of 6"). */
export const Figure = ({ label, value, detail, icon, color }: { label: string; value: ReactNode; detail?: string; icon: IconName; color?: string }) => (
  <Box sx={{ ...cardSx, p: cardPadding }}>
    <Box component="dt" sx={{ color: 'text.secondary' }}>
      <Box sx={{ mb: 1.5 }}>
        <IconCircle name={icon} color={color} />
      </Box>
      {label}
    </Box>
    <Box component="dd" sx={{ m: 0, mt: 0.5, display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', columnGap: 1 }}>
      <Box component="span" sx={{ fontSize: 32, lineHeight: '40px', fontWeight: 700, letterSpacing: '-0.02em' }}>
        {value}
      </Box>
      {detail && (
        <Box component="span" sx={{ color: 'muted' }}>
          {detail}
        </Box>
      )}
    </Box>
  </Box>
)

/** A thin horizontal bar. The number always stands next to it as text, so screen readers can skip the bar. */
export const Bar = ({ percent, color = 'primary.main' }: { percent: number; color?: string }) => (
  <Box aria-hidden="true" sx={{ flex: 1, height: 8, borderRadius: '4px', bgcolor: 'raise' }}>
    <Box sx={{ width: `${percent}%`, height: 8, borderRadius: '4px', bgcolor: color }} />
  </Box>
)
