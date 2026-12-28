import Box from '@mui/material/Box'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import Typography from '@mui/material/Typography'
import { useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { NotificationsProvider, useNotifications } from '../notifications'
import { Icon, type IconName } from './Icon'
import { Logo } from './Logo'

interface NavItem {
  label: string
  to: string
  icon: IconName
}

const DASHBOARD: NavItem = { label: 'Dashboard', to: '/', icon: 'dashboard' }
const BOARD: NavItem = { label: 'Board', to: '/board', icon: 'board' }
const ADD: NavItem = { label: 'Add', to: '/applications/new', icon: 'add' }
const APPLICATIONS: NavItem = { label: 'Applications', to: '/applications', icon: 'applications' }
const INTERVIEWS: NavItem = { label: 'Interviews', to: '/interviews', icon: 'interviews' }
const OFFERS: NavItem = { label: 'Offers', to: '/offers', icon: 'offers' }
const INSIGHTS: NavItem = { label: 'Insights', to: '/insights', icon: 'insights' }

const CALENDAR: NavItem = { label: 'Calendar', to: '/calendar', icon: 'calendar' }
const NOTIFICATIONS: NavItem = { label: 'Notifications', to: '/notifications', icon: 'bell' }
const PROFILE: NavItem = { label: 'My Profile', to: '/profile', icon: 'account' }
const SETTINGS: NavItem = { label: 'Settings', to: '/settings', icon: 'settings' }

const SIDEBAR = [DASHBOARD, APPLICATIONS, BOARD, INTERVIEWS, OFFERS, INSIGHTS, CALENDAR, NOTIFICATIONS, PROFILE, SETTINGS]
const BOTTOM_BAR = [DASHBOARD, APPLICATIONS, ADD, BOARD]
const MORE = [INTERVIEWS, OFFERS, INSIGHTS, CALENDAR, NOTIFICATIONS, PROFILE, SETTINGS]

/** The frame around every signed-in page: a sidebar on wide screens, a bottom bar on phones. */
export function Layout() {
  return (
    <NotificationsProvider>
      <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
        <Box sx={{ flex: 1, display: 'flex' }}>
          <Sidebar />
          <Box component="main" sx={{ flex: 1, minWidth: 0 }}>
            <Outlet />
          </Box>
        </Box>
        <BottomBar />
      </Box>
    </NotificationsProvider>
  )
}

export function Sidebar() {
  const { unread } = useNotifications()
  return (
    <Box
      component="aside"
      sx={{
        display: { xs: 'none', md: 'flex' },
        flexDirection: 'column',
        gap: 3,
        width: 204,
        flex: 'none',
        height: '100vh',
        position: 'sticky',
        top: 0,
        px: 1.75,
        py: 3,
        overflowY: 'auto',
        bgcolor: 'side',
        borderRight: 1,
        borderColor: 'divider',
      }}
    >
      <Box sx={{ px: 1.5 }}>
        <Logo />
      </Box>
      <Box component="nav" aria-label="Main" sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
        {SIDEBAR.map((item) => (
          <Box
            key={item.to}
            component={NavLink}
            to={item.to}
            end={item.to === '/'}
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1.5,
              height: 42,
              px: 1.5,
              flex: 'none',
              borderRadius: 1,
              color: 'text.secondary',
              textDecoration: 'none',
              '&:hover': { bgcolor: 'raise' },
              '&.active': { bgcolor: 'tint.bg', color: 'tint.text', fontWeight: 600 },
              '&:focus-visible': { outlineOffset: -2 },
            }}
          >
            <Icon name={item.icon} />
            {item.label}
            {item === NOTIFICATIONS && <Unread count={unread} />}
          </Box>
        ))}
      </Box>
      {/* A low window has no room for it. */}
      <Box sx={{ mt: 'auto', flex: 'none', p: '14px 12px 16px', borderRadius: '14px', bgcolor: 'tint.bg', textAlign: 'center', '@media (max-height: 709px)': { display: 'none' } }}>
        <Rocket />
        <Typography variant="body2" sx={{ mt: 0.5, fontWeight: 600 }}>
          Stay on track!
        </Typography>
        <Typography sx={{ mt: 0.5, fontSize: 13, lineHeight: '18px', color: 'text.secondary' }}>Your next opportunity is closer than you think.</Typography>
      </Box>
    </Box>
  )
}

/** How many notifications are new. */
const Unread = ({ count }: { count: number }) =>
  count > 0 && (
    <Box component="span" aria-label={`${count} unread`} role="img" sx={{ display: 'grid', placeItems: 'center', flex: 'none', minWidth: 22, height: 22, px: 0.5, ml: 'auto', mr: -0.5, borderRadius: 99, fontSize: 12, fontWeight: 700, color: 'primary.contrastText', bgcolor: 'primary.main' }}>
      {count > 99 ? '99+' : count}
    </Box>
  )

const Rocket = () => (
  <svg width="52" height="52" viewBox="0 0 64 64" aria-hidden="true">
    <g transform="rotate(42 32 32)">
      <path d="M32 4c9 8 11 19 11 28l-4 12H25l-4-12C21 23 23 12 32 4z" fill="#3b82f6" />
      <path d="M32 4c-9 8-11 19-11 28l4 12h7z" fill="#60a5fa" />
      <path d="M21 30l-8 9v9l12-6zM43 30l8 9v9l-12-6z" fill="#1d4fd0" />
      <circle cx="32" cy="23" r="5.5" fill="#fff" />
      <circle cx="32" cy="23" r="3" fill="#1d4fd0" />
      <path d="M27 47h10l-5 13z" fill="#fbbf24" />
    </g>
  </svg>
)

const tabSx = {
  minHeight: 52,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 0.5,
  p: 0,
  border: 0,
  bgcolor: 'transparent',
  font: 'inherit',
  fontSize: 12,
  lineHeight: '16px',
  color: 'text.secondary',
  textDecoration: 'none',
  cursor: 'pointer',
  '&[aria-current=page]': { color: 'tint.text', fontWeight: 600 },
} as const

function BottomBar() {
  const { pathname } = useLocation()
  const { signOut } = useAuth()
  const { unread } = useNotifications()
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)
  const close = () => setAnchor(null)

  // "Add" lives under /applications, so exactly one of the two may look selected.
  const isCurrent = (to: string) =>
    to === '/' || to === ADD.to ? pathname === to : pathname.startsWith(to) && pathname !== ADD.to

  return (
    <Box
      component="nav"
      aria-label="Main"
      sx={{
        display: { xs: 'grid', md: 'none' },
        gridTemplateColumns: 'repeat(5, minmax(0, 1fr))',
        position: 'sticky',
        bottom: 0,
        zIndex: 'appBar',
        px: 0.5,
        py: 0.75,
        pb: 'calc(6px + env(safe-area-inset-bottom))',
        bgcolor: 'side',
        borderTop: 1,
        borderColor: 'divider',
      }}
    >
      {BOTTOM_BAR.map((item) => (
        <Box key={item.to} component={Link} to={item.to} aria-current={isCurrent(item.to) ? 'page' : undefined} sx={tabSx}>
          <Icon name={item.icon} size={20} />
          {item.label}
        </Box>
      ))}
      <Box component="button" type="button" aria-haspopup="menu" aria-expanded={anchor !== null} onClick={(e) => setAnchor(e.currentTarget)} sx={tabSx}>
        <Box component="span" sx={{ position: 'relative', display: 'flex' }}>
          <Icon name="more" size={20} />
          {unread > 0 && <Box component="span" sx={{ position: 'absolute', top: -2, right: -6, width: 8, height: 8, borderRadius: '50%', bgcolor: 'primary.main' }} />}
        </Box>
        More
      </Box>
      <Menu anchorEl={anchor} open={anchor !== null} onClose={close} anchorOrigin={{ vertical: 'top', horizontal: 'right' }} transformOrigin={{ vertical: 'bottom', horizontal: 'right' }}>
        {MORE.map((item) => (
          <MenuItem key={item.to} component={Link} to={item.to} onClick={close}>
            {item.label}
            {item === NOTIFICATIONS && <Unread count={unread} />}
          </MenuItem>
        ))}
        <MenuItem onClick={signOut}>Sign out</MenuItem>
      </Menu>
    </Box>
  )
}
