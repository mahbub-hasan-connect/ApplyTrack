import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import Typography from '@mui/material/Typography'
import { useColorScheme } from '@mui/material/styles'
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { Icon } from './Icon'

interface Props {
  title: string
  /** One short line under the title. */
  subtitle?: ReactNode
  /** The browser tab name when it differs from the visible title. */
  tabTitle?: string
  showAdd?: boolean
  /** The page's own main buttons. On a phone they go below the title. */
  actions?: ReactNode
  /** Shows a button that goes back, or to this address when the page was opened directly. */
  back?: string
  /** Filters or tabs that stay visible together with the title. */
  tools?: ReactNode
  children: ReactNode
}

const inner = { maxWidth: 1320, mx: 'auto' } as const
const sides = { px: { xs: 2.5, md: 3 } } as const

/** The height of the bar at the top, for parts of a page that stick right below it. */
export const BELOW_BAR = 'var(--bar-height, 0px)'

/** One page: a bar that stays at the top with the title, the main buttons and the page's own tools, then the content. */
export function Page({ title, subtitle, tabTitle, showAdd = true, actions, back, tools, children }: Props) {
  const bar = useRef<HTMLElement>(null)

  useEffect(() => {
    document.title = `${tabTitle ?? title} · ApplyTrack`
  }, [title, tabTitle])

  // When the keyboard moves to something under the bar, the browser scrolls it to just below the bar.
  useEffect(() => {
    const root = document.documentElement
    const element = bar.current!
    const observer = new ResizeObserver(() => {
      root.style.scrollPaddingTop = `${element.offsetHeight + 8}px`
      root.style.setProperty('--bar-height', `${element.offsetHeight}px`)
    })
    observer.observe(element)
    return () => {
      observer.disconnect()
      root.style.scrollPaddingTop = ''
      root.style.removeProperty('--bar-height')
    }
  }, [])

  return (
    <Box sx={{ position: 'relative', isolation: 'isolate', minHeight: '100%' }}>
      <Curves />
      <Box component="header" ref={bar} sx={{ ...sides, position: 'sticky', top: 0, zIndex: 'appBar', bgcolor: 'background.default' }}>
        {/* The same curves again, so the bar looks like a part of the page and still covers what scrolls under it. */}
        <Curves />
        <Box sx={{ ...inner, position: 'relative', pt: { xs: 1.5, md: 2.5 }, pb: 1.75, display: 'grid', gap: { xs: 1.5, md: 2 } }}>
          <PageTop
            title={title}
            subtitle={subtitle}
            start={back && <BackButton to={back} />}
            actions={
              <>
                {actions && <Box sx={{ display: { xs: 'none', md: 'flex' }, gap: 1.25 }}>{actions}</Box>}
                {showAdd && (
                  <Button component={Link} to="/applications/new" variant="contained" startIcon={<Icon name="add" />} sx={{ display: { xs: 'none', md: 'inline-flex' } }}>
                    Add application
                  </Button>
                )}
                <ThemeButton />
                <AccountMenu />
              </>
            }
          />
          {actions && <Box sx={{ display: { xs: 'flex', md: 'none' }, gap: 1, '& > *': { flex: 1 } }}>{actions}</Box>}
          {tools && <Box sx={{ minWidth: 0 }}>{tools}</Box>}
        </Box>
      </Box>
      <Box sx={{ ...sides, pt: 0.5, pb: { xs: 4, md: 3.5 } }}>
        <Box sx={inner}>{children}</Box>
      </Box>
    </Box>
  )
}

/** The title with its line below, and the buttons on the right. */
const PageTop = ({ title, subtitle, start, actions }: { title: string; start?: ReactNode; subtitle?: ReactNode; actions: ReactNode }) => (
  <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2, minWidth: 0 }}>
    <Box sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
        {start}
        <Typography variant="h1">
          {title}
        </Typography>
      </Box>
      {subtitle && (
        <Typography variant="body2" sx={{ color: 'muted' }}>
          {subtitle}
        </Typography>
      )}
    </Box>
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, flex: 'none' }}>{actions}</Box>
  </Box>
)

/** Two pale curves in the top right corner. */
function Curves() {
  const fade = useId()
  return (
    <Box aria-hidden="true" sx={{ position: 'absolute', inset: 0, overflow: 'hidden', zIndex: -1, pointerEvents: 'none', color: 'glow', 'header > &': { zIndex: 0 } }}>
      <Box component="svg" viewBox="0 0 620 260" sx={{ position: 'absolute', top: 0, right: 0, width: 620, height: 260 }}>
        <defs>
          <linearGradient id={fade} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="currentColor" />
            <stop offset="1" stopColor="currentColor" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d="M150 0C70 90 60 170 10 260H620V0z" fill={`url(#${fade})`} opacity="0.5" />
        <path d="M330 0c-60 70-60 150-120 260h410V0z" fill={`url(#${fade})`} />
      </Box>
    </Box>
  )
}

const roundSx = { width: { xs: 44, md: 40 }, height: { xs: 44, md: 40 }, borderRadius: '50%', border: 1, borderColor: 'divider', bgcolor: 'card', color: 'tint.text', '&:hover': { bgcolor: 'raise' } } as const

function BackButton({ to }: { to: string }) {
  const navigate = useNavigate()
  const { key } = useLocation()
  return (
    <IconButton aria-label="Back" onClick={() => (key === 'default' ? navigate(to) : navigate(-1))} sx={{ ...roundSx, width: { xs: 40, md: 34 }, height: { xs: 40, md: 34 } }}>
      <Icon name="left" size={17} />
    </IconButton>
  )
}

export function ThemeButton() {
  const { mode, systemMode, setMode } = useColorScheme()
  const isDark = (mode === 'system' ? systemMode : mode) === 'dark'
  return (
    <IconButton aria-label={isDark ? 'Use light theme' : 'Use dark theme'} onClick={() => setMode(isDark ? 'light' : 'dark')} sx={roundSx}>
      <Icon name={isDark ? 'sun' : 'moon'} />
    </IconButton>
  )
}

/** The photo, or the first letter of a name, in a filled circle. */
export const Initial = ({ name, photoUrl, size = 40 }: { name: string; photoUrl?: string | null; size?: number }) => (
  <Box component="span" aria-hidden="true" sx={{ display: 'grid', placeItems: 'center', flex: 'none', width: size, height: size, borderRadius: '50%', overflow: 'hidden', bgcolor: 'primary.main', color: 'primary.contrastText', fontSize: Math.round(size * 0.38), fontWeight: 700 }}>
    {photoUrl ? <Box component="img" src={photoUrl} alt="" sx={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : ([...name.trim()][0] ?? '?').toUpperCase()}
  </Box>
)

function AccountMenu() {
  const { user, photoUrl, signOut } = useAuth()
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)
  return (
    <Box sx={{ display: { xs: 'none', md: 'block' } }}>
      <IconButton aria-label="Account" aria-haspopup="menu" aria-expanded={anchor !== null} onClick={(e) => setAnchor(e.currentTarget)} sx={{ width: 'auto', height: 40, p: 0, gap: 0.75, borderRadius: 99, color: 'text.secondary' }}>
        <Initial name={user?.fullName ?? ''} photoUrl={photoUrl} />
        <Icon name="down" size={16} />
      </IconButton>
      <Menu anchorEl={anchor} open={anchor !== null} onClose={() => setAnchor(null)} anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }} transformOrigin={{ vertical: 'top', horizontal: 'right' }}>
        <Typography component="li" variant="body2" sx={{ px: 1.25, py: 1, color: 'muted', maxWidth: 240, overflowWrap: 'anywhere' }}>
          {user?.fullName}
        </Typography>
        <MenuItem onClick={signOut}>Sign out</MenuItem>
      </Menu>
    </Box>
  )
}
