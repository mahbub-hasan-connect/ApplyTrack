import Box from '@mui/material/Box'

/** The ApplyTrack mark (a check on a card) and name. */
export function Logo() {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: 17, fontWeight: 600 }}>
      <Box component="svg" viewBox="0 0 20 20" aria-hidden="true" sx={{ width: 20, height: 20 }}>
        <Box component="rect" x="1" y="3" width="18" height="14" rx="4" sx={{ fill: 'var(--mui-palette-primary-main)' }} />
        <Box
          component="path"
          d="M6 10.2l2.8 2.7L14 7.6"
          sx={{ fill: 'none', stroke: 'var(--mui-palette-primary-contrastText)', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' }}
        />
      </Box>
      <span>ApplyTrack</span>
    </Box>
  )
}
