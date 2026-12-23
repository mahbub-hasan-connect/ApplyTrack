import Box from '@mui/material/Box'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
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

const SIDEBAR = [DASHBOARD, BOARD, APPLICATIONS, INTERVIEWS, OFFERS, INSIGHTS]
const BOTTOM_BAR = [DASHBOARD, BOARD, ADD, APPLICATIONS]
const MORE = [INTERVIEWS, OFFERS, INSIGHTS, { label: 'Settings', to: '/settings' }]

/** The frame around every signed-in page: a sidebar on wide screens, a bottom bar on phones. */
export function Layout() {
  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Box sx={{ flex: 1, display: 'flex' }}>
        <Sidebar />
        <Box component="main" sx={{ flex: 1, minWidth: 0, px: { xs: 2.5, md: 6 }, pb: { xs: 4, md: 6 } }}>
          <Box sx={{ maxWidth: 1160, mx: 'auto' }}>
            <Outlet />
          </Box>
        </Box>
      </Box>
      <BottomBar />
    </Box>
  )
}

function Sidebar() {
  return (
    <Box
      component="aside"
      sx={{
        display: { xs: 'none', md: 'flex' },
        flexDirection: 'column',
        gap: 3.5,
        width: 232,
        flex: 'none',
        height: '100vh',
        position: 'sticky',
        top: 0,
        px: 1.5,
        py: 3.5,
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
              gap: '10px',
              height: 44,
              px: 1.5,
              borderRadius: 1,
              color: 'text.secondary',
              textDecoration: 'none',
              fontWeight: 500,
              '&:hover, &.active': { bgcolor: 'raise' },
              '&.active': { color: 'primary.main', fontWeight: 600 },
            }}
          >
            <Icon name={item.icon} />
            {item.label}
          </Box>
        ))}
      </Box>
    </Box>
  )
}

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
  '&[aria-current=page]': { color: 'primary.main', fontWeight: 600 },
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
        bgcolor: 'background.default',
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
