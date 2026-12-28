import Box from '@mui/material/Box'
import IconButton from '@mui/material/IconButton'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { applicationsApi } from '../api/endpoints'
import type { ApplicationStatus } from '../api/types'
import { moveTargets } from '../labels'
import { DeleteDialog } from './dialogs'
import { Icon } from './Icon'
import { useToast } from './Toast'
import { StatusDot } from './ui'
import type { Movable } from './useMoveStatus'

interface Props {
  item: Movable & { jobUrl: string | null }
  onMove: (to: ApplicationStatus) => void
  onDeleted: () => void
  /** On the application's own page: a button like the ones next to it, without what the page already offers. */
  here?: boolean
}

/** The button with three dots: open, edit, move, see the job post, or delete. */
export function ActionsMenu({ item, onMove, onDeleted, here }: Props) {
  const toast = useToast()
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)
  // "Move to" shows the statuses in the same menu.
  const [moving, setMoving] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const close = () => setAnchor(null)

  return (
    // The menu belongs to a card that can be dragged. A press inside the menu must not start that.
    <Box component="span" onPointerDown={(e) => e.stopPropagation()} sx={{ position: 'relative', zIndex: 1, flex: 'none' }}>
      <IconButton
        aria-label={`Actions for ${item.company}`}
        aria-haspopup="menu"
        aria-expanded={anchor !== null}
        onClick={(e) => {
          setMoving(false)
          setAnchor(e.currentTarget)
        }}
        sx={{ width: { xs: 40, md: 32 }, height: { xs: 40, md: 32 }, m: { xs: -1, md: -0.5 }, borderRadius: '8px', color: 'text.secondary', '& path': { strokeWidth: 3 }, '&[aria-expanded=true]': { color: 'tint.text', bgcolor: 'tint.bg' }, ...(here && { width: { xs: 44, md: 40 }, height: { xs: 44, md: 40 }, m: { xs: 0, md: 0 }, border: 1, borderColor: 'divider', borderRadius: '10px', bgcolor: 'card' }) }}
      >
        <Icon name="more" />
      </IconButton>
      <Menu key={String(moving)} anchorEl={anchor} open={anchor !== null} onClose={close} anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }} transformOrigin={{ vertical: 'top', horizontal: 'right' }}>
        {moving
          ? moveTargets(item.status, item.appliedOn).map((to) => (
              <MenuItem
                key={to}
                onClick={() => {
                  close()
                  onMove(to)
                }}
              >
                <StatusDot status={to} />
                {to}
              </MenuItem>
            ))
          : [
              !here && <MenuItem key="open" component={Link} to={`/applications/${item.id}`}>
                <Icon name="eye" size={17} /> Open
              </MenuItem>,
              !here && <MenuItem key="edit" component={Link} to={`/applications/${item.id}/edit`}>
                <Icon name="edit" size={17} /> Edit
              </MenuItem>,
              !here && <MenuItem key="move" onClick={() => setMoving(true)}>
                <Icon name="right" size={17} /> Move to
              </MenuItem>,
              item.jobUrl && (
                <MenuItem key="post" component="a" href={item.jobUrl} target="_blank" rel="noopener noreferrer" onClick={close}>
                  <Icon name="link" size={17} /> Job post
                </MenuItem>
              ),
              <MenuItem
                key="delete"
                onClick={() => {
                  close()
                  setDeleting(true)
                }}
                sx={{ color: 'error.main' }}
              >
                <Icon name="trash" size={17} /> Delete
              </MenuItem>,
            ]}
      </Menu>
      {deleting && (
        <DeleteDialog
          title={`Delete ${item.company}?`}
          text="Its CV, interviews, follow-ups, offer and timeline are deleted too. This cannot be undone."
          onClose={() => setDeleting(false)}
          onDelete={async () => {
            await applicationsApi.remove(item.id)
            toast('Application deleted')
            onDeleted()
          }}
        />
      )}
    </Box>
  )
}
