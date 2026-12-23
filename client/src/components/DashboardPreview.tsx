import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import useMediaQuery from '@mui/material/useMediaQuery'
import { useEffect, useRef, useState } from 'react'
import type { ApplicationStatus, Dashboard, RecentApplication, ToDoItem } from '../api/types'
import { addDays, today, toUtc } from '../format'
import { Overview } from '../pages/DashboardPage'
import { Icon } from './Icon'
import { Sidebar } from './Layout'

// The home page shows the real dashboard, drawn smaller and filled with example data. It cannot be clicked.

const toDo = (kind: ToDoItem['kind'], company: string, role: string, days: number, more: Partial<ToDoItem> = {}): ToDoItem => ({
  kind,
  itemId: company + kind,
  applicationId: company,
  company,
  role,
  dueOn: addDays(today(), days),
  title: null,
  round: null,
  startsAtUtc: null,
  ...more,
})

const recent = (company: string, role: string, status: ApplicationStatus, days: number): RecentApplication => ({ id: company, company, role, status, appliedOn: addDays(today(), days), deadlineOn: null })

/** Made-up companies and numbers that fit together: 12 in total, 10 submitted, 6 answered. */
function example(): Dashboard {
  const sunday = addDays(today(), -new Date(today()).getUTCDay())
  return {
    total: 12,
    active: 8,
    metrics: { submitted: 10, responded: 6, interviewed: 4, offered: 1, responseRate: 60, interviewRate: 40, offerRate: 10 },
    weeks: [0, 1, 1, 2, 1, 2, 1, 2].map((count, index) => ({ startsOn: addDays(sunday, (index - 7) * 7), count })),
    statuses: [
      { status: 'Saved', count: 2 },
      { status: 'Applied', count: 4 },
      { status: 'Assessment', count: 1 },
      { status: 'Interview', count: 2 },
      { status: 'Offer', count: 1 },
      { status: 'Rejected', count: 2 },
      { status: 'Withdrawn', count: 0 },
    ],
    toDo: {
      overdue: [toDo('FollowUp', 'Kagoj Works', 'Junior .NET Developer', -1, { title: 'Follow up with Kagoj Works' })],
      today: [toDo('Interview', 'Northpier Labs', 'Backend Developer', 0, { round: 'Technical', startsAtUtc: toUtc(today(), '15:30') })],
      nextDays: [toDo('FollowUp', 'Brightloom', 'Software Engineer', 2, { title: 'Follow up with Brightloom' }), toDo('Decision', 'Tidewell', 'Software Engineer', 5)],
    },
    recent: [
      recent('Northpier Labs', 'Backend Developer', 'Interview', -15),
      recent('Tidewell', 'Software Engineer', 'Offer', -22),
      recent('Brightloom', 'Software Engineer', 'Applied', -2),
      recent('Kagoj Works', 'Junior .NET Developer', 'Assessment', -8),
    ],
  }
}

export function DashboardPreview() {
  const box = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
  // The dashboard has its phone layout below this width, so it is drawn as wide as a phone.
  const wide = useMediaQuery((theme) => theme.breakpoints.up('md'))
  const drawnWidth = wide ? 1120 : 420

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    observer.observe(box.current!)
    return () => observer.disconnect()
  }, [])

  return (
    <Box
      role="img"
      aria-label="Example of the dashboard: totals, response rate, recent applications, and what to do next"
      sx={{ border: 1, borderColor: 'divider', borderRadius: '18px', overflow: 'hidden', bgcolor: 'background.default', boxShadow: '0 24px 60px rgba(26, 60, 160, 0.16)', transform: { lg: 'perspective(1800px) rotateY(-5deg) rotateZ(1deg)' } }}
    >
      <Box sx={{ display: 'flex', gap: 1, px: 2.25, py: 1.25, borderBottom: 1, borderColor: 'divider' }}>
        {['#f25f57', '#f6bd3b', '#3fb865'].map((color) => (
          <Box key={color} sx={{ width: 11, height: 11, borderRadius: '50%', bgcolor: color }} />
        ))}
      </Box>
      <Box ref={box} inert sx={{ position: 'relative', overflow: 'hidden', aspectRatio: wide ? '1120 / 640' : '420 / 470' }}>
        <Box
          style={{ width: drawnWidth, transform: `scale(${width / drawnWidth})` }}
          sx={{ position: 'absolute', top: 0, left: 0, height: 900, transformOrigin: '0 0', display: 'flex', '& aside': { height: 'auto', position: 'static', width: 200 }, '& .MuiButton-root': { borderRadius: '10px', fontWeight: 500 } }}
        >
          <Sidebar />
          <Box sx={{ flex: 1, minWidth: 0, bgcolor: 'canvas' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2, px: { xs: 2.5, md: 3.5 }, py: 2, bgcolor: 'background.default', borderBottom: 1, borderColor: 'divider' }}>
              <Typography variant="h1" component="div">
                Dashboard
              </Typography>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 3, color: 'text.secondary' }}>
                <Button component="span" variant="contained" startIcon={<Icon name="add" />} sx={{ display: { xs: 'none', md: 'inline-flex' } }}>
                  Add application
                </Button>
                <Icon name="moon" />
                <Icon name="account" />
              </Box>
            </Box>
            <Box sx={{ px: { xs: 2.5, md: 3.5 }, py: 2.5 }}>
              <Overview data={example()} name="Demo" />
            </Box>
          </Box>
        </Box>
      </Box>
    </Box>
  )
}
