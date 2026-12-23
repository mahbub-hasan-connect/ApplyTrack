import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import type { ReactNode } from 'react'
import type { ApplicationStatus, JobType, WorkModel } from '../api/types'
import { formatPay } from '../format'
import { JOB_TYPE_LABELS, WORK_MODEL_LABELS } from '../labels'
import { ActionsMenu } from './ActionsMenu'
import { Icon, type IconName } from './Icon'
import { Chip, CompanyMark, CoverLink } from './ui'

export interface CardJob {
  id: string
  company: string
  role: string
  status: ApplicationStatus
  appliedOn: string | null
  jobUrl: string | null
  salaryMin: number | null
  salaryMax: number | null
  currency: string
  workModel: WorkModel | null
  jobType: JobType | null
}

/** The line at the bottom of a card: the date that matters most now. */
export interface CardDate {
  icon: IconName
  text: string
  /** Shown in red. */
  close?: boolean
}

interface Props {
  job: CardJob
  /** One grey line, such as the first line of the notes. */
  note?: string | null
  date: CardDate
  /** Something at the end of the bottom line. */
  aside?: ReactNode
  onMove?: (to: ApplicationStatus) => void
  onDeleted?: () => void
}

/** A job on the board and in the grid. A click anywhere opens it; only the button with three dots lies above that link. */
export function JobCard({ job, note, date, aside, onMove, onDeleted }: Props) {
  const pay = formatPay(job.salaryMin, job.salaryMax, job.currency)
  const chips = [job.workModel && WORK_MODEL_LABELS[job.workModel], job.jobType && JOB_TYPE_LABELS[job.jobType]].filter(Boolean)

  return (
    <Box
      component="article"
      sx={{ position: 'relative', minWidth: 0, height: '100%', display: 'flex', flexDirection: 'column', p: 1.25, border: 1, borderColor: 'divider', borderRadius: '11px', bgcolor: 'card', boxShadow: '0 1px 4px rgba(37, 70, 150, 0.07)', transition: 'border-color .15s', '&:hover': { borderColor: 'primary.main' } }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.875 }}>
        <CompanyMark company={job.company} size={24} />
        <Box component="span" title={job.company} sx={{ flex: 1, minWidth: 0, fontSize: 13, lineHeight: '16px', color: 'text.secondary', overflow: 'hidden', overflowWrap: 'anywhere', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>
          {job.company}
        </Box>
        <ActionsMenu item={job} onMove={(to) => onMove?.(to)} onDeleted={() => onDeleted?.()} />
      </Box>
      <Typography variant="body2" component="h2" sx={{ mt: 0.875, lineHeight: '18px' }}>
        <CoverLink id={job.id}>{job.role}</CoverLink>
      </Typography>
      {pay ? (
        <Box sx={{ mt: 0.5, fontSize: 13, fontWeight: 700 }}>
          {pay}
          <Box component="span" sx={{ fontSize: 12, fontWeight: 400, color: 'muted' }}>
            {' '}
            /mo
          </Box>
        </Box>
      ) : (
        <Box sx={{ mt: 0.5, fontSize: 13, color: 'muted' }}>Salary not given</Box>
      )}
      {note && (
        <Typography noWrap sx={{ mt: 0.5, fontSize: 12, lineHeight: '16px', color: 'muted' }}>
          {note}
        </Typography>
      )}
      {chips.length > 0 && (
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mt: 0.875 }}>
          {chips.map((chip) => (
            <Chip key={chip}>{chip}</Chip>
          ))}
        </Box>
      )}
      <Box sx={{ mt: 'auto', pt: 1, display: 'flex', alignItems: 'center', gap: 0.625, fontSize: 12, lineHeight: '16px', fontWeight: 500, color: date.close ? 'error.main' : 'text.secondary' }}>
        <Icon name={date.icon} size={14} />
        <Box component="span" sx={{ flex: 1 }}>
          {date.text}
        </Box>
        {aside}
      </Box>
    </Box>
  )
}
