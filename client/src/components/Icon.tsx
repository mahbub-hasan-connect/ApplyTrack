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
  left: 'M19 12H5M11 6l-6 6 6 6',
  menu: 'M4 7h16M4 12h16M4 17h16',
  bell: 'M6 16.5V11a6 6 0 1 1 12 0v5.5l1.5 1.5h-15zM10 20.5h4M12 5V3.5',
  eye: 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6',
  eyeOff: 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6M4.5 4l15 16',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14M16 16l4.5 4.5',
  sort: 'M8.5 10L12 6.5 15.5 10M8.5 14l3.5 3.5 3.5-3.5',
  up: 'M7 14l5-5 5 5',
  back: 'M14 7l-5 5 5 5',
  forward: 'M10 7l5 5-5 5',
  columns: 'M4 5h16v14H4zM9.5 5v14M14.5 5v14',
  download: 'M12 4v11M7.5 10.5L12 15l4.5-4.5M5 20h14',
  grid: 'M4 4h6.5v6.5H4zM13.5 4H20v6.5h-6.5zM4 13.5h6.5V20H4zM13.5 13.5H20V20h-6.5z',
  edit: 'M5 19h3.5L19 8.5 15.5 5 5 15.5z',
  link: 'M10 14l4-4M9 11l-2.5 2.5a3.5 3.5 0 0 0 5 5L14 16M15 13l2.5-2.5a3.5 3.5 0 0 0-5-5L10 8',
  trash: 'M5 7h14M9.5 7V4.5h5V7M7 7l1 13h8l1-13M10.5 11v5.5M13.5 11v5.5',
  send: 'M20.5 3.5L10 14M20.5 3.5l-6.5 17-4-6.5-6.5-4z',
  phone: 'M7 4h3l1.5 4.5-2 1.5a10 10 0 0 0 4.5 4.5l1.5-2L20 14v3a3 3 0 0 1-3.3 3A15 15 0 0 1 4 7.3 3 3 0 0 1 7 4',
  place: 'M12 21s6.5-6 6.5-11a6.5 6.5 0 1 0-13 0c0 5 6.5 11 6.5 11M12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5',
  case: 'M4 8h16v11H4zM9 8V5h6v3M4 13h16',
  chat: 'M4 5h16v11h-9l-4 4v-4H4z',
  pulse: 'M3 12h4l3-7 4 14 3-7h4',
  pie: 'M11 4.5A8 8 0 1 0 19.5 13H11zM14.5 3.5V9.5H20.5A6.5 6.5 0 0 0 14.5 3.5',
  shield: 'M12 3.5l7.5 2.8v5.2c0 4.6-3 7.8-7.5 9.5-4.5-1.7-7.5-4.9-7.5-9.5V6.3zM8.8 12.2l2.3 2.2 4.2-4.4',
  calendar: 'M5 6h14a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1M4 10h16M8 3.5V8M16 3.5V8M8 13.5h.01M12 13.5h.01M16 13.5h.01M8 16.8h.01M12 16.8h.01M16 16.8h.01',
  wallet: 'M4 8.5h16V20H4zM4 8.5L16 4v4.5M16.5 14.2h.01',
  note: 'M5 4h14v10l-5 6H5zM14 20v-6h5M8.5 8.5h7M8.5 12h4',
  monitor: 'M4 5h16v11H4zM12 16v4M8.5 20h7',
  file: 'M6 3.5h8l4 4V20.5H6zM14 3.5v4h4M9 12.5h6M9 16h6',
  sheet: 'M6 3.5h8l4 4V20.5H6zM14 3.5v4h4M9 12.5h1M14 12.5h1M9 16h1M14 16h1',
  lock: 'M5.5 10.5h13a1.5 1.5 0 0 1 1.5 1.5v7a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19v-7a1.5 1.5 0 0 1 1.5-1.5M7.5 10.5V8a4.5 4.5 0 0 1 9 0v2.5M12 15.5h.01',
  mail: 'M4 6h16v12.5H4zM4 7l8 6.5L20 7',
  settings: 'M4 8h8M16 8h4M14 10a2 2 0 1 0 0-4 2 2 0 0 0 0 4M4 16h4M12 16h8M10 18a2 2 0 1 0 0-4 2 2 0 0 0 0 4',
  cap: 'M3 9.5L12 5l9 4.5-9 4.5zM7 12v4.5c3 2 7 2 10 0V12M21 9.5V15',
  star: 'M12 4l2.4 5 5.6.7-4.1 3.8 1.1 5.5-5-2.8-5 2.8 1.1-5.5L4 9.7l5.6-.7z',
  people: 'M9 11.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7M2.5 19.5c.8-3.2 3.3-5 6.5-5s5.7 1.8 6.5 5M16 5a3.3 3.3 0 0 1 0 6.3M18 14.8c1.8.7 3 2.3 3.5 4.7',
  upload: 'M12 15V4M7.5 8.5L12 4l4.5 4.5M5 20h14',
  copy: 'M8 8h12v12H8zM16 8V4H4v12h4',
  undo: 'M8 5L4 9l4 4M4 9h10a5.5 5.5 0 0 1 0 11h-3',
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

/** An icon on a pale rounded square. */
export const IconTile = ({ name, size = 36, quiet }: { name: IconName; size?: number; /** Grey-blue instead of blue. */ quiet?: boolean }) => (
  <Box
    component="span"
    data-tile
    sx={[
      { display: 'grid', placeItems: 'center', flex: 'none', width: size, height: size, borderRadius: '10px', color: quiet ? 'text.secondary' : 'primary.main', bgcolor: quiet ? 'raise' : 'tint.bg' },
      (theme) => (quiet ? {} : theme.applyStyles('dark', { color: 'tint.text' })),
    ]}
  >
    <Icon name={name} size={18} />
  </Box>
)
