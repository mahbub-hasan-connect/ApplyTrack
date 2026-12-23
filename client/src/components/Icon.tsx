import Box from '@mui/material/Box'

// The app's own line icons, drawn on a 24 x 24 grid.
const PATHS = {
  dashboard: 'M4 4h7v9H4zM14 4h6v5h-6zM14 12h6v8h-6zM4 16h7v4H4z',
  board: 'M4 4h4v16H4zM10 4h4v10h-4zM16 4h4v13h-4z',
  applications: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',
  interviews: 'M5 6h14a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1M4 10.5h16M8 3.5V8M16 3.5V8',
  offers: 'M6 3.5h8l4 4V20.5H6zM14 3.5v4h4M9 13.5l2 2 4-4',
  insights: 'M4 20h16M7 16v-4M12 16V6M17 16v-7',
  add: 'M12 5v14M5 12h14',
  more: 'M4.5 12a.5.5 0 1 0 1 0 .5.5 0 1 0-1 0M11.5 12a.5.5 0 1 0 1 0 .5.5 0 1 0-1 0M18.5 12a.5.5 0 1 0 1 0 .5.5 0 1 0-1 0',
  clock: 'M12 20.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17M12 7.5V12l3 2',
  circle: 'M12 20.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17',
  done: 'M12 20.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17M8.5 12.3l2.4 2.3 4.6-4.9',
  account: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8M4.5 20.5c1-3.6 4-5.5 7.5-5.5s6.5 1.9 7.5 5.5',
  sun: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6L7 7M17 17l1.4 1.4M18.4 5.6L17 7M7 17l-1.4 1.4',
  moon: 'M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  down: 'M7 10l5 5 5-5',
  right: 'M5 12h14M13 6l6 6-6 6',
  bolt: 'M13.5 3L5 13.5h6L10.5 21 19 10.5h-6z',
  bars: 'M5 14.5h2.5a.5.5 0 0 1 .5.5v4.5a.5.5 0 0 1-.5.5H5a.5.5 0 0 1-.5-.5V15a.5.5 0 0 1 .5-.5M10.75 9.5h2.5a.5.5 0 0 1 .5.5v9.5a.5.5 0 0 1-.5.5h-2.5a.5.5 0 0 1-.5-.5V10a.5.5 0 0 1 .5-.5M16.5 4H19a.5.5 0 0 1 .5.5v15a.5.5 0 0 1-.5.5h-2.5a.5.5 0 0 1-.5-.5v-15a.5.5 0 0 1 .5-.5',
  menu: 'M4 7h16M4 12h16M4 17h16',
  bell: 'M6 16.5V11a6 6 0 1 1 12 0v5.5l1.5 1.5h-15zM10 20.5h4M12 5V3.5',
  eye: 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6',
  eyeOff: 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6M4.5 4l15 16',
  shield: 'M12 3.5l7.5 2.8v5.2c0 4.6-3 7.8-7.5 9.5-4.5-1.7-7.5-4.9-7.5-9.5V6.3zM8.8 12.2l2.3 2.2 4.2-4.4',
} as const

export type IconName = keyof typeof PATHS

/** A decorative icon. Buttons that show only an icon need their own aria-label. */
export function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  return (
    <Box
      component="svg"
      viewBox="0 0 24 24"
      aria-hidden="true"
      sx={{ width: size, height: size, flex: 'none', fill: 'none', stroke: 'currentColor', strokeWidth: 1.75, strokeLinecap: 'round', strokeLinejoin: 'round' }}
    >
      <path d={PATHS[name]} />
    </Box>
  )
}

/** An icon on a pale circle of its own colour. */
export const IconCircle = ({ name, size = 44, color = 'primary.main' }: { name: IconName; size?: number; color?: string }) => (
  <Box component="span" sx={{ position: 'relative', display: 'grid', placeItems: 'center', flex: 'none', width: size, height: size, color, '&::before': { content: '""', position: 'absolute', inset: 0, borderRadius: '50%', bgcolor: 'currentColor', opacity: 0.12 } }}>
    <Icon name={name} size={Math.round(size * 0.5)} />
  </Box>
)
