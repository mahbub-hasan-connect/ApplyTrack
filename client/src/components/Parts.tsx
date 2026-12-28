import Box from '@mui/material/Box'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Icon, type IconName } from './Icon'
import { tabRowSx, tabSx } from './ui'

/** A part of a long page: the id in the address, the name on its tab and its icon. */
export type PartTab = [id: string, title: string, icon: IconName]

/** After a click on a tab, small scrolls do not move the mark to another box. */
const KEEP_FOR = 120

/**
 * Which part of a long page the user is at. In this order: the part with the field in use, the part just chosen,
 * and else the one at a line that moves from the top of the window to its bottom while the page scrolls,
 * so the last parts get their turn too. The ids are in the order of the tabs.
 */
export function useCurrentPart(ids: string[], isReady = true) {
  const { hash, key } = useLocation()
  const inAddress = ids.find((id) => `#${id}` === hash)
  const [current, setCurrent] = useState(inAddress ?? ids[0])
  const chosen = useRef<{ id: string; y: number } | null>(null)
  const order = ids.join()

  const choose = (id: string) => {
    if (!ids.includes(id)) return
    setCurrent(id)
    // The browser may still scroll to the field that got the focus.
    requestAnimationFrame(() => (chosen.current = { id, y: window.scrollY }))
  }

  useEffect(() => {
    const box = isReady && inAddress ? document.getElementById(inAddress) : null
    if (!box) return
    // The next Tab key goes into this part.
    box.focus({ preventScroll: true })
    box.scrollIntoView({ block: 'start' })
    chosen.current = { id: inAddress!, y: window.scrollY }
    setCurrent(inAddress!)
  }, [inAddress, key, isReady])

  useEffect(() => {
    if (!isReady) return
    const find = () => {
      const parts = order.split(',').flatMap((id) => document.getElementById(id) ?? [])
      const field = document.activeElement
      const inUse = parts.find((part) => part !== field && part.contains(field))
      if (inUse) {
        const { top, bottom } = field!.getBoundingClientRect()
        if (bottom > 0 && top < window.innerHeight) return setCurrent(inUse.id)
      }
      if (chosen.current && Math.abs(window.scrollY - chosen.current.y) <= KEEP_FOR) return setCurrent(chosen.current.id)
      chosen.current = null
      if (window.scrollY < 40) return setCurrent(order.split(',')[0])

      const root = document.documentElement
      const start = parseFloat(root.style.scrollPaddingTop) || 0
      const line = start + (window.scrollY / Math.max(1, root.scrollHeight - window.innerHeight)) * (window.innerHeight - start) + 1
      const above = parts.map((part) => ({ id: part.id, top: part.getBoundingClientRect().top })).filter(({ top }) => top <= line)
      if (above.length) setCurrent(above.reduce((a, b) => (b.top >= a.top ? b : a)).id)
    }
    window.addEventListener('scroll', find, { passive: true })
    return () => window.removeEventListener('scroll', find)
  }, [order, isReady])

  return { current, choose }
}

/** The row at the top that leads to each part. A click marks the part at once, before the page has moved. */
export function PartTabs({ label, tabs, current, onChoose, gap }: { label: string; tabs: PartTab[]; current: string; onChoose: (id: string) => void; gap?: number }) {
  const row = useRef<HTMLElement>(null)

  // On a narrow window the row scrolls sideways, and the current tab stays in view.
  useEffect(() => {
    const tab = row.current!.querySelector<HTMLElement>('[aria-current]')
    if (tab) row.current!.scrollLeft = tab.offsetLeft - row.current!.offsetLeft - (row.current!.clientWidth - tab.offsetWidth) / 2
  }, [current])

  return (
    <Box component="nav" ref={row} aria-label={label} sx={{ ...tabRowSx, ...(gap && { columnGap: gap }) }}>
      {tabs.map(([id, title, icon]) => (
        <Box key={id} component={Link} to={`#${id}`} replace onClick={() => onChoose(id)} aria-current={id === current ? 'true' : undefined} sx={tabSx(id === current)}>
          <Icon name={icon} size={17} />
          {title}
        </Box>
      ))}
    </Box>
  )
}

/** One part of a page. The current one has a thick blue frame and a filled icon. */
export const Part = ({ id, title, isCurrent, onUse, children }: { id: string; title: string; isCurrent: boolean; onUse: (id: string) => void; children: ReactNode }) => (
  <Box
    id={id}
    role="group"
    aria-label={title}
    tabIndex={-1}
    onFocus={() => onUse(id)}
    sx={{
      minWidth: 0,
      '&:focus-visible': { outline: 'none' },
      ...(isCurrent && {
        '& > section': { outline: '2px solid', outlineColor: (theme) => theme.vars!.palette.primary.main, outlineOffset: -1 },
        '& > section [data-tile]': { bgcolor: 'primary.main', color: 'primary.contrastText' },
      }),
    }}
  >
    {children}
  </Box>
)

export const PartColumn = ({ children }: { children: ReactNode }) => <Box sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 2 }}>{children}</Box>
