import Box from '@mui/material/Box'
import type { ReactNode } from 'react'

/** A row of big numbers with thin lines between them. On a phone they stand in two columns, or below each other. */
export const Figures = ({ label, stack, children }: { label: string; stack?: boolean; children: ReactNode[] }) => (
  <Box
    component="dl"
    aria-label={label}
    sx={{
      m: 0,
      py: 3,
      display: 'grid',
      gridTemplateColumns: { xs: stack ? 'minmax(0, 1fr)' : 'repeat(2, minmax(0, 1fr))', md: `repeat(${children.length}, minmax(0, 1fr))` },
      rowGap: 3,
      borderTop: 1,
      borderBottom: 1,
      borderColor: 'divider',
      '& > div + div': { md: { pl: 3, borderLeft: 1, borderColor: 'divider' } },
    }}
  >
    {children}
  </Box>
)

/** One big number, with the counts behind it ("5 of 6"). */
export const Figure = ({ label, value, detail }: { label: string; value: ReactNode; detail?: string }) => (
  <div>
    <Box component="dt" sx={{ color: 'text.secondary' }}>
      {label}
    </Box>
    <Box component="dd" sx={{ m: 0, mt: 1, display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', columnGap: 1 }}>
      <Box component="span" sx={{ fontSize: 32, lineHeight: '36px', fontWeight: 500 }}>
        {value}
      </Box>
      {detail && (
        <Box component="span" sx={{ color: 'muted' }}>
          {detail}
        </Box>
      )}
    </Box>
  </div>
)

/** A thin horizontal bar. The number always stands next to it as text, so screen readers can skip the bar. */
export const Bar = ({ percent, color = 'primary.main' }: { percent: number; color?: string }) => (
  <Box aria-hidden="true" sx={{ flex: 1, height: 8, borderRadius: '0 4px 4px 0', bgcolor: 'raise' }}>
    <Box sx={{ width: `${percent}%`, height: 8, borderRadius: '0 4px 4px 0', bgcolor: color }} />
  </Box>
)
