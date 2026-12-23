import Box from '@mui/material/Box'
import { visuallyHidden } from '@mui/utils'
import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react'
import type { Week } from '../api/types'
import { formatDayMonth, today } from '../format'

// The app's own small charts. Colours come from the theme, and every number is also there as text.

/** A thin horizontal bar. The number always stands next to it as text, so screen readers can skip the bar. */
export const Bar = ({ percent, color = 'primary.main' }: { percent: number; color?: string }) => (
  <Box aria-hidden="true" sx={{ flex: 1, height: 9, borderRadius: 99, overflow: 'hidden', bgcolor: 'track' }}>
    <Box sx={{ width: `${percent}%`, height: 9, borderRadius: 99, bgcolor: color }} />
  </Box>
)

export interface Slice {
  label: string
  value: number
  color: string
}

const RADIUS = 68
const AROUND = 2 * Math.PI * RADIUS
const GAP = 3

/** A ring with the total in the middle. The page lists the same numbers next to it. */
export function Ring({ slices, label }: { slices: Slice[]; label: string }) {
  const total = slices.reduce((sum, { value }) => sum + value, 0)
  const parts = slices.filter(({ value }) => value > 0)
  const before = parts.map((_, index) => parts.slice(0, index).reduce((sum, { value }) => sum + value, 0))
  return (
    <Box aria-hidden="true" sx={{ position: 'relative', flex: 'none', width: 156, height: 156 }}>
      <svg viewBox="0 0 160 160" width="156" height="156">
        <Box component="circle" cx="80" cy="80" r={RADIUS} sx={{ fill: 'none', stroke: 'var(--mui-palette-track)', strokeWidth: 20 }} />
        {parts.map(({ label: name, value, color }, index) => {
          const length = (value / total) * AROUND
          return (
            <Box key={name} component="circle" cx="80" cy="80" r={RADIUS} transform="rotate(-90 80 80)" strokeDasharray={`${parts.length > 1 ? Math.max(1, length - GAP) : length} ${AROUND}`} strokeDashoffset={-(before[index] / total) * AROUND} sx={{ fill: 'none', strokeWidth: 20, stroke: cssColor(color), '&:hover': { strokeWidth: 24 } }}>
              <title>{`${name}: ${value}`}</title>
            </Box>
          )
        })}
      </svg>
      <Box sx={{ position: 'absolute', inset: 0, display: 'grid', placeContent: 'center', textAlign: 'center', pointerEvents: 'none' }}>
        <Box sx={{ fontSize: 28, lineHeight: '32px', fontWeight: 700 }}>{total}</Box>
        <Box sx={{ fontSize: 13, color: 'text.secondary' }}>{label}</Box>
      </Box>
    </Box>
  )
}

/** "status.Offer" as the CSS variable MUI makes for it. */
const cssColor = (name: string) => (name.includes('(') ? name : `var(--mui-palette-${name.replace('.', '-')})`)

export interface Series {
  label: string
  of: (week: Week) => number
  color: 'first' | 'second' | 'third'
  dashed?: boolean
  /** A pale area under the line. */
  filled?: boolean
}

export type Range = '30d' | '8w' | 'year' | 'all'

export const RANGES = [
  ['30d', 'Last 30 days'],
  ['8w', 'Last 8 weeks'],
  ['year', 'This year'],
  ['all', 'All time'],
] as const satisfies readonly (readonly [Range, string])[]

/** The weeks of a range. Weeks are never cut in two. */
export function weeksIn(weeks: Week[], range: Range) {
  if (range === '30d') return weeks.slice(-5)
  if (range === '8w') return weeks.slice(-8)
  return range === 'year' ? weeks.filter((week, index) => week.startsOn >= `${today().slice(0, 4)}-01-01` || index === weeks.length - 1) : weeks
}

const HEIGHT = 236
const TOP = 10
const BOTTOM = 40
const LEFT = 34
const RIGHT = 22

/** Round steps for the axis: never more than five lines, never a fraction. */
function axisOf(highest: number) {
  const step = [1, 2, 4, 5, 10, 20, 25, 50, 100, 200, 500, 1000].find((size) => highest / size <= 4) ?? Math.ceil(highest / 4)
  const top = Math.max(1, Math.ceil(highest / step)) * step
  return { top, ticks: Array.from({ length: top / step + 1 }, (_, index) => index * step) }
}

/** Lines per week. Pointing at a week shows its numbers. */
export function WeekLines({ title, weeks, series, height = HEIGHT }: { title: string; weeks: Week[]; series: Series[]; height?: number }) {
  const box = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
  const [pointed, setPointed] = useState<number | null>(null)

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    observer.observe(box.current!)
    return () => observer.disconnect()
  }, [])

  const { top, ticks } = axisOf(Math.max(...weeks.flatMap((week) => series.map(({ of }) => of(week)))))
  const plotWidth = Math.max(0, width - LEFT - RIGHT - 10)
  const x = (index: number) => LEFT + 10 + (weeks.length === 1 ? plotWidth / 2 : (index / (weeks.length - 1)) * plotWidth)
  const y = (value: number) => TOP + (1 - value / top) * (height - TOP - BOTTOM)
  const points = (of: Series['of']) => weeks.map((week, index) => `${x(index)},${y(of(week))}`).join(' ')
  // Every label needs about 38 pixels. The last week always has one.
  const every = Math.max(1, Math.ceil(weeks.length / Math.max(1, Math.floor(plotWidth / 38))))
  const hasDots = weeks.length <= 20
  // The range can become shorter while the pointer rests on the chart.
  const active = pointed !== null && pointed < weeks.length ? pointed : null

  const point = (event: PointerEvent<SVGSVGElement>) => {
    const left = event.clientX - event.currentTarget.getBoundingClientRect().left
    const nearest = weeks.length === 1 ? 0 : Math.round(((left - LEFT - 10) / plotWidth) * (weeks.length - 1))
    setPointed(Math.min(weeks.length - 1, Math.max(0, nearest)))
  }

  return (
    <div>
      <Box aria-hidden="true" sx={{ display: 'flex', flexWrap: 'wrap', columnGap: 2.5, mb: 1, fontSize: 13, color: 'text.secondary' }}>
        {series.map(({ label, color, dashed }) => (
          <Key key={label} color={color} dashed={dashed}>
            {label}
          </Key>
        ))}
      </Box>
      <Box ref={box} sx={{ position: 'relative', height }}>
        {width > 0 && (
          <Box component="svg" aria-hidden="true" width={width} height={height} onPointerMove={point} onPointerDown={point} onPointerLeave={() => setPointed(null)} sx={{ display: 'block', fontSize: 12, '& text': { fill: 'var(--mui-palette-muted)' }, '& .grid': { stroke: 'var(--mui-palette-divider)' } }}>
            {ticks.map((tick) => (
              <g key={tick}>
                <line className="grid" x1={LEFT} x2={width - RIGHT + 8} y1={y(tick)} y2={y(tick)} />
                <text x={LEFT - 10} y={y(tick) + 4} textAnchor="end">
                  {tick}
                </text>
              </g>
            ))}
            {weeks.map(({ startsOn }, index) => {
              if ((weeks.length - 1 - index) % every !== 0) return null
              const [day, month] = formatDayMonth(startsOn).split(' ')
              return (
                <text key={startsOn} textAnchor="middle" y={height - BOTTOM + 18}>
                  <tspan x={x(index)}>{day}</tspan>
                  <tspan x={x(index)} dy="15">
                    {month}
                  </tspan>
                </text>
              )
            })}
            {active !== null && <line x1={x(active)} x2={x(active)} y1={TOP} y2={height - BOTTOM} style={{ stroke: 'var(--mui-palette-field)' }} />}
            {series.map(({ label, of, color, dashed, filled }) => (
              <g key={label} style={{ color: `var(--mui-palette-series-${color})` }}>
                {filled && <polygon points={`${x(0)},${y(0)} ${points(of)} ${x(weeks.length - 1)},${y(0)}`} fill="currentColor" opacity="0.08" />}
                <polyline points={points(of)} fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinejoin="round" strokeLinecap="round" strokeDasharray={dashed ? '5 5' : undefined} />
                {weeks.map(
                  (week, index) =>
                    (hasDots || index === active) && <circle key={week.startsOn} cx={x(index)} cy={y(of(week))} r={index === active ? 6 : 5} fill="currentColor" strokeWidth="2" style={{ stroke: 'var(--mui-palette-card)' }} />,
                )}
              </g>
            ))}
          </Box>
        )}
        {active !== null && (
          <Box aria-hidden="true" sx={{ position: 'absolute', top: 0, left: Math.min(Math.max(x(active) + 12, 0), width), transform: x(active) > width / 2 ? 'translateX(calc(-100% - 24px))' : 'none', zIndex: 1, px: 1.5, py: 1, border: 1, borderColor: 'divider', borderRadius: '10px', bgcolor: 'card', boxShadow: '0 6px 18px rgba(20, 40, 90, 0.18)', fontSize: 13, whiteSpace: 'nowrap', pointerEvents: 'none' }}>
            <Box sx={{ fontWeight: 600 }}>{weekName(weeks, active)}</Box>
            {series.map(({ label, of, color, dashed }) => (
              <Box key={label} sx={{ display: 'flex', justifyContent: 'space-between', gap: 2 }}>
                <Key color={color} dashed={dashed}>
                  {label}
                </Key>
                <Box component="span" sx={{ fontWeight: 600 }}>
                  {of(weeks[active])}
                </Box>
              </Box>
            ))}
          </Box>
        )}
      </Box>
      <Box sx={{ position: 'relative' }}>
        <table style={visuallyHidden}>
          <caption>{title}</caption>
          <thead>
            <tr>
              <th>Week</th>
              {series.map(({ label }) => (
                <th key={label}>{label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {weeks.map((week, index) => (
              <tr key={week.startsOn}>
                <th>{weekName(weeks, index)}</th>
                {series.map(({ label, of }) => (
                  <td key={label}>{of(week)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </Box>
    </div>
  )
}

const weekName = (weeks: Week[], index: number) => (index === weeks.length - 1 ? 'This week' : `Week of ${formatDayMonth(weeks[index].startsOn)}`)

const Key = ({ color, dashed, children }: { color: Series['color']; dashed?: boolean; children: ReactNode }) => (
  <Box component="span" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
    <svg width="20" height="4">
      <line x1="1" x2="19" y1="2" y2="2" strokeWidth="2.5" strokeDasharray={dashed ? '5 4' : undefined} style={{ stroke: `var(--mui-palette-series-${color})` }} />
    </svg>
    {children}
  </Box>
)
