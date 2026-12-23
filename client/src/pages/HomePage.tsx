import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import GlobalStyles from '@mui/material/GlobalStyles'
import IconButton from '@mui/material/IconButton'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import Typography from '@mui/material/Typography'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { DashboardPreview } from '../components/DashboardPreview'
import { Icon, IconCircle, type IconName } from '../components/Icon'
import { Logo } from '../components/Logo'
import { cardSx, PublicFrame } from '../components/PublicFrame'

const SECTIONS = [
  ['home', 'Home'],
  ['features', 'Features'],
  ['about', 'About'],
  ['faq', 'FAQ'],
] as const

const FEATURES: [icon: IconName, title: string, text: string][] = [
  ['bolt', 'Clear Status Tracking', 'See the status of every application at a glance.'],
  ['bars', 'Insightful Analytics', 'See your application trends and boost your strategy.'],
  ['bell', 'Smart Reminders', 'Never forget an interview or follow-up again.'],
  ['shield', 'Your Data, Your Control', 'Your information is private to your account.'],
]

const STEPS = [
  ['Add a job', 'Save one you want to apply for, or one you already sent. Keep the link, salary, notes and CV version with it.'],
  ['Move it along', 'Heard back? Move its card to the next status. Every change stays on a timeline with its date.'],
  ['See what to do', 'The dashboard lists what is late, what is today and what comes in the next 7 days.'],
]

const QUESTIONS = [
  ['Is it free?', 'Yes. There is nothing to pay.'],
  ['Does it update the status by itself?', 'No. You move an application when you hear back from the company. A wrong move can be undone.'],
  ['Does it send reminders by email?', 'No. Reminders show on the dashboard when you open ApplyTrack.'],
  ['Who can see my applications?', 'They belong to your account. Other users cannot open them.'],
  ['Can I take my data out?', 'Yes. You can download your list of applications as an Excel or CSV file.'],
  ['Does it work on a phone?', 'Yes. Every page fits a phone screen.'],
]

const width = { width: '100%', maxWidth: 1458, mx: 'auto', px: { xs: 2.5, md: 5 } } as const

/** The public first page, for visitors who are not signed in. */
export function HomePage() {
  useEffect(() => {
    document.title = 'ApplyTrack · Track every job in one place'
  }, [])

  return (
    <PublicFrame>
      <GlobalStyles styles={{ '@media (prefers-reduced-motion: no-preference)': { html: { scrollBehavior: 'smooth' } }, '[id]': { scrollMarginTop: 104 } }} />
      <Header />
      <main>
        <Hero />
        <Features />
        <Banner />
        <About />
        <Questions />
      </main>
      <Box component="footer" sx={{ borderTop: 1, borderColor: 'divider' }}>
        <Box sx={{ ...width, py: 4, display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 2 }}>
          <Logo />
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            A private job application tracker
          </Typography>
        </Box>
      </Box>
    </PublicFrame>
  )
}

/** The section being read: the last one whose top has passed under the header. */
function useCurrentSection() {
  const [current, setCurrent] = useState<string>('home')
  useEffect(() => {
    const update = () => {
      const atEnd = window.scrollY > 0 && window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2
      const passed = SECTIONS.filter(([id]) => document.getElementById(id)!.getBoundingClientRect().top <= 160)
      setCurrent(atEnd ? 'faq' : (passed.at(-1)?.[0] ?? 'home'))
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [])
  return current
}

function Header() {
  const current = useCurrentSection()
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)
  return (
    <Box
      component="header"
      sx={{
        position: 'sticky',
        top: 0,
        zIndex: 'appBar',
        borderBottom: 1,
        borderColor: 'divider',
        bgcolor: 'color-mix(in srgb, var(--mui-palette-background-default) 82%, transparent)',
        backdropFilter: 'blur(12px)',
      }}
    >
      <Box sx={{ ...width, height: { xs: 68, md: 94 }, display: 'grid', gridTemplateColumns: { xs: '1fr auto', md: '1fr auto 1fr' }, alignItems: 'center', gap: 2 }}>
        <Logo large />
        <Box component="nav" aria-label="Main" sx={{ display: { xs: 'none', md: 'flex' }, gap: 4.5 }}>
          {SECTIONS.map(([id, label]) => (
            <Box
              key={id}
              component="a"
              href={`#${id}`}
              aria-current={id === current ? 'location' : undefined}
              sx={{
                px: 0.75,
                py: 1.5,
                fontSize: 18,
                fontWeight: 500,
                color: 'text.secondary',
                textDecoration: 'none',
                borderBottom: '2px solid transparent',
                '&:hover': { color: 'primary.main' },
                '&[aria-current]': { color: 'primary.main', borderColor: 'primary.main' },
              }}
            >
              {label}
            </Box>
          ))}
        </Box>
        <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 0.5 }}>
          <Button component={Link} to="/signin" variant="outlined" color="inherit" startIcon={<Icon name="account" size={20} />} sx={{ height: { xs: 44, md: 48 }, borderColor: 'field', bgcolor: 'background.default', fontSize: { md: 16 } }}>
            Sign In
          </Button>
          <IconButton aria-label="Menu" aria-haspopup="menu" aria-expanded={anchor !== null} onClick={(e) => setAnchor(e.currentTarget)} sx={{ display: { md: 'none' }, mr: -1.5 }}>
            <Icon name="menu" size={22} />
          </IconButton>
          <Menu anchorEl={anchor} open={anchor !== null} onClose={() => setAnchor(null)}>
            {SECTIONS.map(([id, label]) => (
              <MenuItem key={id} component="a" href={`#${id}`} onClick={() => setAnchor(null)}>
                {label}
              </MenuItem>
            ))}
          </Menu>
        </Box>
      </Box>
    </Box>
  )
}

const bigButton = { height: 56, px: 4, fontSize: 19 } as const

const Hero = () => (
  <Box component="section" id="home" sx={{ ...width, pt: { xs: 5, md: 8 }, display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 1fr) minmax(0, 1.02fr)' }, gap: { xs: 6, lg: 4 }, alignItems: 'center' }}>
    <div>
      <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 1.25, height: 42, px: 2.25, borderRadius: 99, bgcolor: 'raise', color: 'primary.main', fontSize: { xs: 15, md: 17 }, fontWeight: 600 }}>
        <Icon name="bars" size={22} />
        Track. Organize. Get Hired.
      </Box>
      <Typography component="h1" sx={{ mt: 2.5, fontSize: { xs: 40, sm: 56, md: 72, xl: 80 }, lineHeight: 0.98, fontWeight: 700, letterSpacing: '-0.03em' }}>
        Track Every Job.
        <Box component="span" sx={{ display: 'block', color: 'primary.main' }}>
          In One Place.
        </Box>
      </Typography>
      <Typography sx={{ mt: 2.5, maxWidth: 620, fontSize: { xs: 18, md: 24 }, lineHeight: 1.25, color: 'text.secondary' }}>
        Keep track of all your job applications, monitor status, and never miss an opportunity again.
      </Typography>
      <Box sx={{ mt: 4, display: 'flex', flexWrap: 'wrap', gap: '12px 24px' }}>
        <Button component={Link} to="/signup" variant="contained" endIcon={<Icon name="right" size={20} />} sx={bigButton}>
          Get Started Free
        </Button>
        <Button href="#about" color="inherit" sx={{ height: 56, pl: 0.5, pr: 2, gap: 1.75, fontSize: 19 }}>
          <Box component="span" sx={{ display: 'grid', placeItems: 'center', width: 48, height: 48, border: 2, borderColor: 'divider', borderRadius: '50%', color: 'primary.main' }}>
            <Icon name="down" size={24} />
          </Box>
          See How It Works
        </Button>
      </Box>
    </div>
    <DashboardPreview />
  </Box>
)

const Features = () => (
  <Box component="section" id="features" aria-label="Features" sx={{ ...width, mt: { xs: 6, md: 5.5 } }}>
    <Box component="ul" sx={{ m: 0, p: 0, listStyle: 'none', display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))', lg: 'repeat(4, minmax(0, 1fr))' }, gap: { xs: 2, md: 3 } }}>
      {FEATURES.map(([icon, title, text]) => (
        <Box component="li" key={title} sx={{ ...cardSx, px: 3.75, pt: 2, pb: 2 }}>
          <IconCircle name={icon} size={64} />
          <Typography component="h2" sx={{ mt: 1.25, fontSize: 22, lineHeight: '26px', fontWeight: 700, letterSpacing: '-0.01em' }}>
            {title}
          </Typography>
          <Typography sx={{ mt: 0.75, fontSize: 18, lineHeight: '23px', color: 'text.secondary' }}>{text}</Typography>
        </Box>
      ))}
    </Box>
  </Box>
)

const Banner = () => (
  <Box sx={{ ...width, maxWidth: 1536, mt: { xs: 5, md: 5.5 } }}>
    <Box
      component="section"
      aria-labelledby="banner-title"
      sx={{
        position: 'relative',
        overflow: 'hidden',
        borderRadius: '28px',
        bgcolor: 'raise',
        px: { xs: 3, md: 5 },
        py: { xs: 4, md: 5 },
        display: 'grid',
        gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: '180px minmax(0, 1fr) auto' },
        alignItems: 'center',
        gap: 3,
        textAlign: { md: 'center' },
      }}
    >
      <PaperPlane />
      <div>
        <Typography id="banner-title" component="h2" sx={{ fontSize: { xs: 25, md: 31 }, lineHeight: 1.25, fontWeight: 700, letterSpacing: '-0.02em' }}>
          Take Control of Your Career Journey
        </Typography>
        <Typography sx={{ mt: 1, fontSize: { xs: 18, md: 20 }, lineHeight: '26px', color: 'text.secondary' }}>Stay organized from your first application to the final offer.</Typography>
      </div>
      <Button component={Link} to="/signup" variant="contained" endIcon={<Icon name="right" />} sx={{ justifySelf: { xs: 'start', md: 'end' }, height: 52, px: 3 }}>
        Start Tracking Now
      </Button>
    </Box>
  </Box>
)

const PaperPlane = () => (
  <Box component="svg" viewBox="0 0 200 110" aria-hidden="true" sx={{ width: 180, height: 99, my: -2, fill: 'none', stroke: 'primary.main', color: 'primary.main', strokeWidth: 1.5, strokeLinejoin: 'round', '& *': { stroke: 'currentColor' } }}>
    <path d="M4 106C20 62 60 60 84 66s34-2 44-10" strokeDasharray="6 6" strokeLinecap="round" />
    <g fill="currentColor" fillOpacity="0.14">
      <path d="M110 30 192 4 134 48z" />
      <path d="M134 48 192 4 160 66z" />
      <path d="M134 48 133 68 145 56z" />
    </g>
  </Box>
)

const sectionTitle = { fontSize: { xs: 30, md: 40 }, lineHeight: 1.2, fontWeight: 700, letterSpacing: '-0.025em' } as const

const About = () => (
  <Box component="section" id="about" aria-labelledby="about-title" sx={{ ...width, pt: { xs: 9, md: 13 } }}>
    <Typography id="about-title" component="h2" sx={sectionTitle}>
      How It Works
    </Typography>
    <Typography sx={{ mt: 2, maxWidth: 680, fontSize: 18, lineHeight: '28px', color: 'text.secondary' }}>
      ApplyTrack is a private tracker for your job search. It replaces the spreadsheet, the notes and the saved links with one list that tells you what comes next.
    </Typography>
    <Box component="ol" sx={{ m: 0, mt: 5, p: 0, listStyle: 'none', display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(3, minmax(0, 1fr))' }, gap: { xs: 4, md: 5 } }}>
      {STEPS.map(([title, text], index) => (
        <li key={title}>
          <Box aria-hidden="true" sx={{ display: 'grid', placeItems: 'center', width: 44, height: 44, borderRadius: '50%', bgcolor: 'primary.main', color: 'primary.contrastText', fontSize: 18, fontWeight: 700 }}>
            {index + 1}
          </Box>
          <Typography component="h3" sx={{ mt: 2, fontSize: 20, lineHeight: '26px', fontWeight: 700 }}>
            {title}
          </Typography>
          <Typography sx={{ mt: 1, fontSize: 16, lineHeight: '25px', color: 'text.secondary' }}>{text}</Typography>
        </li>
      ))}
    </Box>
  </Box>
)

const Questions = () => (
  <Box component="section" id="faq" aria-labelledby="faq-title" sx={{ ...width, py: { xs: 9, md: 13 }, display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 1fr) minmax(0, 2fr)' }, gap: { xs: 4, md: 6 }, alignItems: 'start' }}>
    <Typography id="faq-title" component="h2" sx={sectionTitle}>
      Questions
    </Typography>
    <Box sx={{ ...cardSx, px: 3, py: 1 }}>
      {QUESTIONS.map(([question, answer]) => (
        <Box
          component="details"
          key={question}
          sx={{ '& + &': { borderTop: 1, borderColor: 'divider' }, '&[open] summary svg': { transform: 'rotate(180deg)' } }}
        >
          <Box
            component="summary"
            sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2, minHeight: 60, py: 1.5, fontSize: 17, lineHeight: '24px', fontWeight: 600, cursor: 'pointer', listStyle: 'none', borderRadius: 1, '&::-webkit-details-marker': { display: 'none' }, '& svg': { color: 'primary.main' } }}
          >
            {question}
            <Icon name="down" size={22} />
          </Box>
          <Typography sx={{ pb: 2.5, pr: 5, fontSize: 16, lineHeight: '24px', color: 'text.secondary' }}>{answer}</Typography>
        </Box>
      ))}
    </Box>
  </Box>
)
