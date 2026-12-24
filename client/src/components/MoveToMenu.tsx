import Button, { type ButtonProps } from '@mui/material/Button'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import { useState } from 'react'
import type { ApplicationStatus } from '../api/types'
import { moveTargets } from '../labels'
import { Icon } from './Icon'
import { StatusDot } from './ui'
import type { Movable } from './useMoveStatus'

/** The "Move to" button and its list of allowed statuses. */
export function MoveToMenu({ item, onMove, ...button }: { item: Movable; onMove: (to: ApplicationStatus) => void } & Omit<ButtonProps, 'onClick'>) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)
  return (
    <>
      <Button
        color="inherit"
        aria-label={`Move to another status: ${item.company}`}
        aria-haspopup="menu"
        aria-expanded={anchor !== null}
        onClick={(e) => setAnchor(e.currentTarget)}
        endIcon={<Icon name="down" size={16} />}
        {...button}
      >
        Move to
      </Button>
      <Menu anchorEl={anchor} open={anchor !== null} onClose={() => setAnchor(null)}>
        {moveTargets(item.status, item.appliedOn).map((to) => (
          <MenuItem
            key={to}
            onClick={() => {
              setAnchor(null)
              onMove(to)
            }}
          >
            <StatusDot status={to} />
            {to}
          </MenuItem>
        ))}
      </Menu>
    </>
  )
}
