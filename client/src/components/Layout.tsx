import Box from '@mui/material/Box'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import Typography from '@mui/material/Typography'
import { useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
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

const SIDEBAR = [DASHBOARD, APPLICATIONS, BOARD, INTERVIEWS, OFFERS, INSIGHTS]
const BOTTOM_BAR = [DASHBOARD, APPLICATIONS, ADD, BOARD]
const MORE = [INTERVIEWS, OFFERS, INSIGHTS, { label: 'Settings', to: '/settings' }]

/** The frame around every signed-in page: a sidebar on wide screens, a bottom bar on phones. */
export function Layout() {
  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Box sx={{ flex: 1, display: 'flex' }}>
        <Sidebar />
        <Box component="main" sx={{ flex: 1, minWidth: 0 }}>
          <Outlet />
        </Box>
      </Box>
      <BottomBar />
    </Box>
  )
}

export function Sidebar() {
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
          </Box>
        ))}
      </Box>
      {/* A low window has no room for it. */}
      <Box sx={{ mt: 'auto', flex: 'none', p: '14px 12px 16px', borderRadius: '14px', bgcolor: 'tint.bg', textAlign: 'center', '@media (max-height: 539px)': { display: 'none' } }}>
        <Rocket />
        <Typography variant="body2" sx={{ mt: 0.5, fontWeight: 600 }}>
          Stay on track!
        </Typography>
        <Typography sx={{ mt: 0.5, fontSize: 13, lineHeight: '18px', color: 'text.secondary' }}>Your next opportunity is closer than you think.</Typography>
      </Box>
    </Box>
  )
}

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
        <Icon name="more" size={20} />
        More
      </Box>
      <Menu anchorEl={anchor} open={anchor !== null} onClose={close} anchorOrigin={{ vertical: 'top', horizontal: 'right' }} transformOrigin={{ vertical: 'bottom', horizontal: 'right' }}>
        {MORE.map((item) => (
          <MenuItem key={item.to} component={Link} to={item.to} onClick={close}>
            {item.label}
          </MenuItem>
        ))}
        <MenuItem onClick={signOut}>Sign out</MenuItem>
      </Menu>
    </Box>
  )
}
