import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import ButtonBase from '@mui/material/ButtonBase'
import Link from '@mui/material/Link'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useId, useState, type ReactNode } from 'react'
import { Link as RouterLink } from 'react-router-dom'
import { interviewsApi } from '../api/endpoints'
import type { Interview, InterviewStatus } from '../api/types'
import { formatWhen, isPast } from '../format'
import { MODE_LABELS, ROUND_LABELS } from '../labels'
import { DeleteDialog } from './dialogs'
import { Icon } from './Icon'
import { InterviewDialog } from './InterviewDialog'
import { useToast } from './Toast'
import { cardSx, Section, TextBlock } from './ui'

interface Props {
  interview: Interview
  /** Runs after every change, to load the list again. */
  onChanged: () => Promise<void>
  /** On the Interviews page: larger, with the company under the title. */
  withCompany?: boolean
  startOpen?: boolean
}

/** One interview: a short line that opens to show its link, notes, questions and buttons. */
export function InterviewItem({ interview: i, onChanged, withCompany, startOpen = false }: Props) {
  const panelId = useId()
  const toast = useToast()
  const [open, setOpen] = useState(startOpen)
  const [notes, setNotes] = useState(i.resultNotes ?? '')
  const [dialog, setDialog] = useState<'edit' | 'delete' | null>(null)

  const started = isPast(i.startsAtUtc)
  const notesChanged = notes.trim() !== (i.resultNotes ?? '')

  const setStatus = async (status: InterviewStatus, message: string, undo?: InterviewStatus) => {
    try {
      await interviewsApi.setStatus(i.id, status, notes)
      await onChanged()
      toast(message, undo && { label: 'Undo', onClick: () => void setStatus(undo, 'Changed back') })
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Something went wrong.')
    }
  }

  const outlined = { variant: 'outlined', color: 'inherit' } as const
  const facts = [MODE_LABELS[i.mode], `${i.durationMinutes} minutes`, i.status !== 'Scheduled' && i.status.toLowerCase()].filter(Boolean).join(', ')

  return (
    <Box component="article" sx={withCompany ? { ...cardSx, px: { xs: 2.5, md: 3 }, mb: 2 } : {}}>
      <Box sx={{ position: 'relative', display: 'flex', justifyContent: 'space-between', alignItems: withCompany ? 'flex-start' : 'center', gap: 2, py: withCompany ? 3 : 1 }}>
        <Box sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>
          {/* The button covers the whole line, so a press anywhere on it opens the interview. */}
          <ButtonBase
            aria-expanded={open}
            aria-controls={panelId}
            onClick={() => setOpen(!open)}
            sx={{ font: 'inherit', textAlign: 'left', '&::after': { content: '""', position: 'absolute', inset: 0 } }}
          >
            <Typography variant={withCompany ? 'h2' : 'h3'} component={withCompany ? 'h2' : 'h3'}>
              {ROUND_LABELS[i.round]}
              {withCompany && i.round !== 'HrScreen' && ' interview'}
            </Typography>
          </ButtonBase>
          {withCompany ? (
            <Link
              component={RouterLink}
              to={`/applications/${i.applicationId}`}
              underline="none"
              sx={{ position: 'relative', zIndex: 1, display: 'table', mt: 0.5, color: 'text.secondary', '&:hover': { color: 'primary.main' } }}
            >
              {i.company}, {i.role}
            </Link>
          ) : (
            <Typography variant="body2" sx={{ mt: 0.25, color: 'muted' }}>
              {facts}
            </Typography>
          )}
        </Box>
        <Box sx={{ flex: 'none', display: 'flex', alignItems: 'center', gap: 1 }}>
          <Box sx={{ textAlign: 'right' }}>
            <Typography variant={withCompany ? 'body1' : 'body2'} sx={withCompany ? { fontWeight: 500 } : { color: 'text.secondary' }}>
              {formatWhen(i.startsAtUtc)}
            </Typography>
            {withCompany && (
              <Typography variant="body2" sx={{ mt: 0.5, color: 'muted' }}>
                {facts}
              </Typography>
            )}
          </Box>
          <Box sx={{ display: 'flex', color: 'muted', transform: open ? 'rotate(180deg)' : 'none' }}>
            <Icon name="down" />
          </Box>
        </Box>
      </Box>

      {open && (
        <Box id={panelId} sx={{ pb: withCompany ? 0 : 2 }}>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, pb: withCompany ? 3.5 : 2 }}>
            {i.meetingUrl && (
              <Button href={i.meetingUrl} target="_blank" rel="noopener noreferrer" variant="contained">
                Open meeting link
              </Button>
            )}
            <Button {...outlined} onClick={() => interviewsApi.downloadCalendar(i.id).catch((e: Error) => toast(e.message))}>
              Add to calendar
            </Button>
            {i.status === 'Scheduled' ? (
              <>
                {started && (
                  <Button {...outlined} onClick={() => setStatus('Completed', 'Marked as completed', 'Scheduled')}>
                    Completed
                  </Button>
                )}
                <Button {...outlined} onClick={() => setStatus('Cancelled', 'Marked as cancelled', 'Scheduled')}>
                  Cancelled
                </Button>
              </>
            ) : (
              <Button {...outlined} onClick={() => setStatus('Scheduled', 'Marked as scheduled')}>
                Set back to scheduled
              </Button>
            )}
            <Button {...outlined} onClick={() => setDialog('edit')}>
              Edit
            </Button>
            <Button {...outlined} onClick={() => setDialog('delete')}>
              Delete
            </Button>
          </Box>

          <Parts sections={withCompany}>
            {[
              i.location && ['Location', <TextBlock key="l">{i.location}</TextBlock>],
              i.prepNotes && ['Prep notes', <TextBlock key="p">{i.prepNotes}</TextBlock>],
              i.likelyQuestions && ['Likely questions', <Questions key="q" text={i.likelyQuestions} />],
              [
                'Result notes',
                <Box key="r">
                  <TextField multiline minRows={3} placeholder="Write how it went" value={notes} onChange={(e) => setNotes(e.target.value)} slotProps={{ htmlInput: { 'aria-label': 'Result notes', maxLength: 2000 } }} />
                  {notesChanged && (
                    <Button {...outlined} onClick={() => setStatus(i.status, 'Notes saved')} sx={{ mt: 1 }}>
                      Save notes
                    </Button>
                  )}
                </Box>,
              ],
            ]}
          </Parts>
        </Box>
      )}

      {dialog === 'edit' && <InterviewDialog interview={i} onClose={() => setDialog(null)} onSaved={onChanged} />}
      {dialog === 'delete' && (
        <DeleteDialog
          title="Delete this interview?"
          text="Its notes and questions are deleted too. This cannot be undone."
          onClose={() => setDialog(null)}
          onDelete={async () => {
            await interviewsApi.remove(i.id)
            await onChanged()
          }}
        />
      )}
    </Box>
  )
}

type Part = [title: string, content: ReactNode]

/** The notes, as page sections on the Interviews page and as plain blocks inside an application. */
const Parts = ({ sections, children }: { sections?: boolean; children: (Part | '' | null)[] }) =>
  children
    .filter((part): part is Part => Boolean(part))
    .map(([title, content]) =>
      sections ? (
        <Section key={title} title={title} inCard>
          {content}
        </Section>
      ) : (
        <Box key={title} sx={{ mb: 2 }}>
          <Typography variant="body2" sx={{ mb: 0.5, color: 'muted' }}>
            {title}
          </Typography>
          {content}
        </Box>
      ),
    )

/** One question per line becomes a list. */
const Questions = ({ text }: { text: string }) => (
  <Box component="ul" sx={{ m: 0, pl: 2.25, lineHeight: '28px', overflowWrap: 'anywhere' }}>
    {text
      .split('\n')
      .filter((line) => line.trim())
      .map((line, index) => (
        <li key={index}>{line}</li>
      ))}
  </Box>
)
