import Box from '@mui/material/Box'
import Button from '@mui/material/Button'

interface Props<T extends string> {
  label: string
  value: T
  options: readonly (readonly [value: T, label: string])[]
  onChange: (value: T) => void
}

/** A row of choices where one is active. On a phone it scrolls sideways. */
export function Tabs<T extends string>({ label, value, options, onChange }: Props<T>) {
  return (
    <Box role="group" aria-label={label} sx={{ display: 'flex', gap: 0.5, mx: { xs: -2.5, md: -1.5 }, px: { xs: 2.5, md: 0 }, mb: 2.5, overflowX: 'auto', scrollbarWidth: 'none' }}>
      {options.map(([option, text]) => (
        <Button
          key={option}
          color="inherit"
          aria-pressed={option === value}
          onClick={() => onChange(option)}
          sx={{
            flex: 'none',
            fontWeight: option === value ? 600 : 500,
            color: option === value ? 'primary.main' : 'text.secondary',
            bgcolor: option === value ? 'raise' : 'transparent',
            '&:focus-visible': { outlineOffset: -2 },
          }}
        >
          {text}
        </Button>
      ))}
    </Box>
  )
}
