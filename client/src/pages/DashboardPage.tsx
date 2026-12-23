import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import { Link } from 'react-router-dom'
import { Page } from '../components/Page'

export function DashboardPage() {
  return (
    <Page title="Dashboard">
      <Box sx={{ borderTop: 1, borderColor: 'divider', py: { xs: 8, md: 15 } }}>
        <Typography variant="h2">Add your first application</Typography>
        <Typography sx={{ mt: 1.5, mb: 3, maxWidth: 420, color: 'text.secondary' }}>
          Save a job you want to apply for, or one you already sent. What to do next will show up here.
        </Typography>
        <Button component={Link} to="/applications/new" variant="contained">
          Add application
        </Button>
      </Box>
    </Page>
  )
}
