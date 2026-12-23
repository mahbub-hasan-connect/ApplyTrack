import Box from '@mui/material/Box'
import { Icon, IconCircle, type IconName } from './Icon'
import { LogoMark } from './Logo'

// A small drawing of the real dashboard for the home page. The companies and numbers are made up.

const MENU: [IconName, string][] = [
  ['dashboard', 'Dashboard'],
  ['board', 'Board'],
  ['applications', 'Applications'],
  ['interviews', 'Interviews'],
  ['offers', 'Offers'],
  ['insights', 'Insights'],
]

const FIGURES: [IconName, string, string, string][] = [
  ['briefcase', 'Total', '12', 'primary.main'],
  ['send', 'Submitted', '10', 'status.Assessment'],
  ['insights', 'Response rate', '60%', 'status.Offer'],
  ['clock', 'Active', '6', 'status.Interview'],
]

const TO_DO: [IconName, string, string, string, string][] = [
  ['interviews', 'Technical interview', 'Northpier Labs', 'Today', 'status.Interview'],
  ['circle', 'Follow up with Brightloom', 'Associate Software Engineer', 'Tomorrow', 'status.Applied'],
  ['offers', 'Decide on the offer', 'Tidewell', 'In 5 days', 'status.Offer'],
]

const line = { border: 1, borderColor: 'divider' } as const
const small = { fontSize: { xs: 11, sm: 13 }, lineHeight: '18px' } as const

export const DashboardPreview = () => (
  <Box
    role="img"
    aria-label="Example of the dashboard: totals, response rate, and a list of what to do next"
    sx={{ ...line, borderRadius: '18px', overflow: 'hidden', bgcolor: 'background.paper', boxShadow: '0 24px 60px rgba(26, 60, 160, 0.16)', transform: { lg: 'perspective(1800px) rotateY(-5deg) rotateZ(0.8deg)' } }}
  >
    <Box sx={{ display: 'flex', gap: 1, px: 2.25, py: 1.5, borderBottom: 1, borderColor: 'divider' }}>
      {['#f25f57', '#f6bd3b', '#3fb865'].map((color) => (
        <Box key={color} sx={{ width: 11, height: 11, borderRadius: '50%', bgcolor: color }} />
      ))}
    </Box>
    <Box sx={{ display: 'flex' }}>
      <Box sx={{ display: { xs: 'none', sm: 'block' }, width: 144, flex: 'none', px: 1.25, py: 2.5, bgcolor: 'side', borderRight: 1, borderColor: 'divider' }}>
        <Box sx={{ display: 'grid', placeItems: 'center', mb: 2.5 }}>
          <LogoMark size={36} />
        </Box>
        {MENU.map(([icon, label], index) => (
          <Box key={label} sx={{ ...small, display: 'flex', alignItems: 'center', gap: 1, height: 36, px: 1.25, borderRadius: '10px', color: 'text.secondary', ...(index === 0 && { bgcolor: 'raise', color: 'primary.main', fontWeight: 600 }) }}>
            <Icon name={icon} size={16} />
            {label}
          </Box>
        ))}
      </Box>
      <Box sx={{ flex: 1, minWidth: 0, p: { xs: 2, sm: 2.5 } }}>
        <Box sx={{ fontSize: 19, lineHeight: '26px', fontWeight: 700 }}>Dashboard</Box>
        <Box sx={{ mt: 1.75, display: 'grid', gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', sm: 'repeat(4, minmax(0, 1fr))' }, gap: 1.25 }}>
          {FIGURES.map(([icon, label, value, color]) => (
            <Box key={label} sx={{ ...line, borderRadius: '12px', p: 1.5 }}>
              <IconCircle name={icon} size={30} color={color} />
              <Box sx={{ mt: 1, fontSize: 12, lineHeight: '16px', color: 'text.secondary', whiteSpace: 'nowrap' }}>{label}</Box>
              <Box sx={{ fontSize: 20, lineHeight: '26px', fontWeight: 700 }}>{value}</Box>
            </Box>
          ))}
        </Box>
        <Box sx={{ mt: 2.25, mb: 1.25, fontSize: 16, lineHeight: '22px', fontWeight: 700 }}>What to do</Box>
        <Box sx={{ ...line, borderRadius: '12px' }}>
          {TO_DO.map(([icon, title, detail, when, color], index) => (
            <Box key={title} sx={{ ...small, display: 'flex', alignItems: 'center', gap: 1.5, px: 1.5, py: 1.25, borderTop: index ? 1 : 0, borderColor: 'divider' }}>
              <Box sx={{ display: 'flex', color: 'muted' }}>
                <Icon name={icon} />
              </Box>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Box sx={{ fontWeight: 600 }}>{title}</Box>
                <Box sx={{ color: 'muted' }}>{detail}</Box>
              </Box>
              <Box sx={{ flex: 'none', color, fontWeight: 600 }}>{when}</Box>
            </Box>
          ))}
        </Box>
      </Box>
    </Box>
  </Box>
)
