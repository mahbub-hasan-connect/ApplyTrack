import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import InputAdornment from '@mui/material/InputAdornment'
import TextField from '@mui/material/TextField'
import { useEffect, useState } from 'react'
import type { RoleArea } from '../api/types'
import { ROLE_AREA_LABELS } from '../labels'
import { Icon } from './Icon'

// The search field and the role type buttons at the top of Applications and Board.

/** Searches a moment after the last key, not on every key. */
export function SearchField({ value, onSearch, hint, label }: { value: string; onSearch: (text: string) => void; hint: string; label: string }) {
  const [text, setText] = useState(value)
  const [shown, setShown] = useState(value)

  // The address changed from outside, for example "Clear filters" or the back button.
  if (value !== shown) {
    setShown(value)
    if (value !== text.trim()) setText(value)
  }

  useEffect(() => {
    if (text.trim() === value) return
    const timer = setTimeout(() => onSearch(text.trim()), 300)
    return () => clearTimeout(timer)
  })

  return (
    <TextField
      type="search"
      placeholder={hint}
      value={text}
      onChange={(e) => setText(e.target.value)}
      slotProps={{
        htmlInput: { 'aria-label': label, maxLength: 200 },
        input: {
          startAdornment: (
            <InputAdornment position="start" sx={{ mr: 0, color: 'muted' }}>
              <Icon name="search" size={17} />
            </InputAdornment>
          ),
        },
      }}
      sx={{ flex: 1, minWidth: 0, ...compactField }}
    />
  )
}

/** Fields in a toolbar are lower and lighter than in a form. */
export const compactField = { '& .MuiOutlinedInput-notchedOutline': { borderColor: 'divider' }, '& .MuiInputBase-root': { minHeight: { md: 40 }, fontSize: 14 }, '& .MuiInputBase-input': { py: { md: '10px' }, height: 20 } } as const

/** One button per kind of work that the user has, with its count. More than fit in the row scroll sideways. */
export function RoleAreaFilter({ counts, value, onChange }: { counts: { area: RoleArea; count: number }[]; value: RoleArea | ''; onChange: (area: RoleArea | '') => void }) {
  const all = counts.reduce((sum, { count }) => sum + count, 0)
  // The chosen kind stays in the row, also when the other filters leave nothing of it.
  const areas = value && !counts.some(({ area }) => area === value) ? [...counts, { area: value, count: 0 }] : counts
  const choices: [RoleArea | '', string, number][] = [['', 'All roles', all], ...areas.map(({ area, count }): [RoleArea, string, number] => [area, ROLE_AREA_LABELS[area], count])]

  return (
    <Box role="group" aria-label="Role type" sx={{ gridColumn: '1 / -1', flex: 1, minWidth: 0, minHeight: { xs: 44, md: 40 }, mx: { xs: -2.5, md: 0 }, px: { xs: 2.5, md: 0 }, display: 'flex', alignItems: 'center', gap: 1, overflowX: 'auto', scrollbarWidth: 'thin' }}>
      {choices.map(([area, label, count]) => {
        const selected = area === value
        return (
          <Button
            key={area}
            color="inherit"
            aria-pressed={selected}
            onClick={() => onChange(area)}
            sx={{
              flex: 'none',
              height: { xs: 38, md: 34 },
              px: 1.625,
              gap: 0.75,
              borderRadius: 99,
              border: 1,
              borderColor: selected ? 'primary.main' : 'divider',
              fontSize: 13,
              fontWeight: 500,
              color: selected ? 'primary.contrastText' : 'text.secondary',
              bgcolor: selected ? 'primary.main' : 'card',
              '&:hover': { bgcolor: selected ? 'primary.main' : 'raise' },
              '&:focus-visible': { outlineOffset: -4, outlineColor: selected ? 'currentColor' : undefined },
            }}
          >
            {label} <span>{count}</span>
          </Button>
        )
      })}
    </Box>
  )
}
