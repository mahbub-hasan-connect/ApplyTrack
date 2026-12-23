import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import Typography from '@mui/material/Typography'
import { useColorScheme } from '@mui/material/styles'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { Icon } from './Icon'

interface Props {
  title: string
  /** The browser tab name when it differs from the visible title. */
  tabTitle?: string
  showAdd?: boolean
  /** Filters or tabs that stay visible together with the title. */
  tools?: ReactNode
  /** A pale background, for a page made of cards. */
  onCanvas?: boolean
  children: ReactNode
}

const inner = { maxWidth: 1160, mx: 'auto' } as const
const sides = { px: { xs: 2.5, md: 6 } } as const

/** One page: a bar that stays at the top with the title, the main buttons and the page's own tools, then the content. */
export function Page({ title, tabTitle, showAdd = true, tools, onCanvas, children }: Props) {
  const bar = useRef<HTMLElement>(null)

  useEffect(() => {
    document.title = `${tabTitle ?? title} · ApplyTrack`
  }, [title, tabTitle])

  // When the keyboard moves to something under the bar, the browser scrolls it to just below the bar.
  useEffect(() => {
    const root = document.documentElement
    const element = bar.current!
    const observer = new ResizeObserver(() => (root.style.scrollPaddingTop = `${element.offsetHeight + 8}px`))
    observer.observe(element)
    return () => {
      observer.disconnect()
      root.style.scrollPaddingTop = ''
    }
  }, [])

  return (
    <Box sx={{ minHeight: '100%', bgcolor: onCanvas ? 'canvas' : undefined }}>
      <Box component="header" ref={bar} sx={{ ...sides, position: 'sticky', top: 0, zIndex: 'appBar', bgcolor: 'background.default', borderBottom: 1, borderColor: 'divider' }}>
        <Box sx={{ ...inner, pt: { xs: 1.5, md: tools ? 3.5 : 2.5 }, pb: { xs: 1.5, md: 2.5 }, display: 'grid', gap: { xs: 1.5, md: 3.5 } }}>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2, minWidth: 0 }}>
            <Typography variant="h1" sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>
              {title}
            </Typography>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flex: 'none' }}>
              {showAdd && (
                <Button component={Link} to="/applications/new" variant="contained" startIcon={<Icon name="add" />} sx={{ display: { xs: 'none', md: 'inline-flex' } }}>
                  Add application
                </Button>
              )}
              <ThemeButton />
              <AccountMenu />
            </Box>
          </Box>
          {tools && <Box sx={{ minWidth: 0 }}>{tools}</Box>}
        </Box>
      </Box>
      <Box sx={{ ...sides, pt: 3, pb: { xs: 4, md: 6 } }}>
        <Box sx={inner}>{children}</Box>
      </Box>
    </Box>
  )
}

function ThemeButton() {
  const { mode, systemMode, setMode } = useColorScheme()
  const isDark = (mode === 'system' ? systemMode : mode) === 'dark'
  return (
    <IconButton aria-label={isDark ? 'Use light theme' : 'Use dark theme'} onClick={() => setMode(isDark ? 'light' : 'dark')} sx={{ color: 'text.secondary' }}>
      <Icon name={isDark ? 'sun' : 'moon'} />
    </IconButton>
  )
}

function AccountMenu() {
  const { user, signOut } = useAuth()
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)
  return (
    <Box sx={{ display: { xs: 'none', md: 'block' } }}>
      <IconButton aria-label="Account" aria-haspopup="menu" aria-expanded={anchor !== null} onClick={(e) => setAnchor(e.currentTarget)} sx={{ color: 'text.secondary' }}>
        <Icon name="account" />
      </IconButton>
      <Menu anchorEl={anchor} open={anchor !== null} onClose={() => setAnchor(null)} anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }} transformOrigin={{ vertical: 'top', horizontal: 'right' }}>
        <Typography variant="body2" sx={{ px: 1.5, py: 1, color: 'muted', maxWidth: 240, overflowWrap: 'anywhere' }}>
          {user?.fullName}
        </Typography>
        <MenuItem component={Link} to="/settings">
          Settings
        </MenuItem>
        <MenuItem onClick={signOut}>Sign out</MenuItem>
      </Menu>
    </Box>
  )
}
