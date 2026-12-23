import TextField from '@mui/material/TextField'
import { useState } from 'react'
import { applicationsApi } from '../api/endpoints'
import type { Application, ApplicationStatus, ChangeStatus } from '../api/types'
import { followUpDay, formatDate, today } from '../format'
import { CheckField } from './CheckField'
import { FormDialog } from './dialogs'
import { useToast } from './Toast'

/** What a move needs to know about an application. */
export interface Movable {
  id: string
  company: string
  status: ApplicationStatus
  appliedOn: string | null
}

interface Options {
  /** Runs after a move or an undo, with the saved application. */
  onChanged: (application: Application) => void
  /** Runs before the server has answered, so a card can already change its place. */
  onSend?: (id: string, to: ApplicationStatus) => void
  /** Runs when the server refused the move. */
  onRefused?: () => void
  /** Always ask for the date and a note, not only when the apply date is missing. */
  askDetails?: boolean
}

/**
 * Moves an application to another status, with "Undo" in the message afterwards.
 * An application that was never sent first asks for its apply date.
 */
export function useMoveStatus({ onChanged, onSend, onRefused, askDetails }: Options) {
  const toast = useToast()
  const [pending, setPending] = useState<{ item: Movable; to: ApplicationStatus } | null>(null)

  const undo = async (moved: Application) => {
    try {
      onChanged(await applicationsApi.undoStatus(moved.id, moved.timeline[moved.timeline.length - 1].id))
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Could not undo.')
    }
  }

  const send = async (item: Movable, change: ChangeStatus) => {
    onSend?.(item.id, change.status)
    try {
      const moved = await applicationsApi.changeStatus(item.id, change)
      onChanged(moved)
      toast(`Moved to ${change.status}`, { label: 'Undo', onClick: () => void undo(moved) })
    } catch (e) {
      onRefused?.()
      throw e
    }
  }

  const move = (item: Movable, to: ApplicationStatus) => {
    const needsApplyDate = item.appliedOn === null && to !== 'Withdrawn'
    if (needsApplyDate || askDetails) setPending({ item, to })
    else send(item, { status: to }).catch((e: Error) => toast(e.message))
  }

  const dialog = pending && (
    <MoveDialog item={pending.item} to={pending.to} askDetails={askDetails} onClose={() => setPending(null)} onMove={(change) => send(pending.item, change)} />
  )

  return { move, dialog }
}

interface DialogProps {
  item: Movable
  to: ApplicationStatus
  askDetails?: boolean
  onMove: (change: ChangeStatus) => Promise<void>
  onClose: () => void
}

function MoveDialog({ item, to, askDetails, onMove, onClose }: DialogProps) {
  const needsApplyDate = item.appliedOn === null && to !== 'Withdrawn'
  const [appliedOn, setAppliedOn] = useState(today())
  const [occurredOn, setOccurredOn] = useState(today())
  const [note, setNote] = useState('')
  const [remind, setRemind] = useState(true)

  // Applying and moving to Applied are the same event, so one date is enough.
  const oneDate = needsApplyDate && to === 'Applied'

  const canRemind = to === 'Applied'
  const followUpOn = followUpDay((needsApplyDate ? appliedOn : occurredOn) || today())

  const submit = () =>
    onMove({
      status: to,
      appliedOn: needsApplyDate ? appliedOn : null,
      occurredOn: oneDate ? appliedOn : occurredOn,
      note: note || null,
      followUpOn: canRemind && remind ? followUpOn : null,
    })

  return (
    <FormDialog title={`Move ${item.company} to ${to}`} submitLabel="Move" onSubmit={submit} onClose={onClose}>
      {needsApplyDate && (
        <TextField id="moveAppliedOn" type="date" label="When did you apply?" required value={appliedOn} onChange={(e) => setAppliedOn(e.target.value)} slotProps={{ htmlInput: { max: today() } }} />
      )}
      {askDetails && !oneDate && (
        <TextField id="moveOccurredOn" type="date" label="When did it happen?" required value={occurredOn} onChange={(e) => setOccurredOn(e.target.value)} slotProps={{ htmlInput: { max: today() } }} />
      )}
      {askDetails && <TextField id="moveNote" label="Note" value={note} onChange={(e) => setNote(e.target.value)} slotProps={{ htmlInput: { maxLength: 300 } }} />}
      {canRemind && <CheckField label={`Remind me to follow up on ${formatDate(followUpOn)}`} checked={remind} onChange={setRemind} />}
    </FormDialog>
  )
}
