import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import GlobalStyles from '@mui/material/GlobalStyles'
import IconButton from '@mui/material/IconButton'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import Typography from '@mui/material/Typography'
import { useEffect, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Icon, type IconName } from '../components/Icon'
import { Logo } from '../components/Logo'
import { ThemeButton } from '../components/Page'
import { PublicFrame } from '../components/PublicFrame'
import { addDays, formatDayMonth, formatDayName, today } from '../format'

const SECTIONS = [
  ['home', 'Home'],
  ['features', 'Features'],
  ['about', 'About'],
  ['faq', 'FAQ'],
] as const

/** A day near today, so the examples never get old. */
const day = (offset: number) => formatDayMonth(addDays(today(), offset))
const weekday = (offset: number) => `${formatDayName(addDays(today(), offset)).slice(0, 3)}, ${day(offset)}`

/** The stops of the track. `y` is the height of the line there, in the 1280 x 230 drawing of TrackLine. */
const stops = () => [
  { name: 'Saved', when: day(-22), text: 'Job link and salary kept', x: 150, y: 196 },
  { name: 'Applied', when: day(-19), text: 'Sent with the backend CV', x: 395, y: 176 },
  { name: 'Assessment', when: day(-12), text: 'Take-home API task', x: 640, y: 142 },
  { name: 'Interview', when: 'Today, 11:00 AM', text: 'Read up on SQL indexes', x: 885, y: 98 },
  { name: 'Offer', when: 'Next stop', x: 1130, y: 48 },
]
const NOW = 3
/** How high the line rises, as a share of the drawing. */
const RISE = 0.8

const examples = () => [
  ['Today', 'Interview with Ruposhi Tech', 'Backend Developer, 11:00 AM'],
  [weekday(4), 'Apply to Mohona Digital', 'Junior .NET Developer, last day'],
  [weekday(5), 'Answer Megh Interactive', 'Frontend Engineer, offer of ৳52,000'],
]

const FEATURES: [icon: IconName, title: string, text: string][] = [
  ['undo', 'Move it, or move it back', 'Drag a job to its next step. If you slip, undo it.'],
  ['sheet', 'Take your data with you', 'Export your list to Excel or CSV whenever you like.'],
  ['lock', 'Only you can see it', 'Your applications stay private to your account.'],
]

const STEPS = [
  ['Add a job', 'Save one you want to apply for, or one you already sent. Company and role are enough to start.'],
  ['Move it along', 'Heard back? Move it to the next status. Every change stays on a timeline with its date.'],
  ['See what to do', 'Your list shows what is late, what is today and what comes in the next\u00a07\u00a0days.'],
]

const QUESTIONS = [
  ['Is it free?', 'Yes. There is nothing to pay.'],
  ['Who can see my applications?', 'They belong to your account. Other users cannot open them.'],
  ['Does it update the status by itself?', 'No. You move an application when you hear back from the company.'],
  ['Can I take my data out?', 'Yes. Download your list as an Excel or CSV file.'],
  ['Does it send reminders by email?', 'No. Reminders show when you open ApplyTrack.'],
  ['Does it work on a phone?', 'Yes. Every page fits a phone screen.'],
]

const width = { width: '100%', maxWidth: 1160, mx: 'auto', px: { xs: 2.5, md: 5 } } as const
const twoColumns = { display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 400px) minmax(0, 1fr)' }, gap: { xs: 4, md: 6, lg: 11 } } as const
const h2 = { fontSize: { xs: 28, md: 34 }, lineHeight: 1.12, fontWeight: 600, letterSpacing: '-0.022em', textWrap: 'balance' } as const
const h3 = { fontSize: 18, lineHeight: 1.35, fontWeight: 600, letterSpacing: '-0.008em' } as const
const text = { fontSize: 16, lineHeight: 1.55, color: 'text.secondary', textWrap: 'pretty' } as const
const bigButton = { height: 48, px: 3, fontSize: 16 } as const
/** The height of the header, which stays at the top. */
const HEADER = 64

/** The public first page, for visitors who are not signed in. */
export function HomePage() {
  useEffect(() => {
    document.title = 'ApplyTrack · Track every job application in one place'
  }, [])

  return (
    <PublicFrame>
      <GlobalStyles styles={{ '@media (prefers-reduced-motion: no-preference)': { html: { scrollBehavior: 'smooth' } }, '[id]': { scrollMarginTop: HEADER } }} />
      <Header />
      <main>
        <Hero />
        <Features />
        <About />
        <Questions />
        <Box sx={{ bgcolor: 'raise', py: 4.5 }}>
          <Box sx={{ ...width, display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 3 }}>
            <Typography component="h2" sx={h2}>
              Put your next application on track.
            </Typography>
            <StartButton />
          </Box>
        </Box>
      </main>
      <Footer />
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
    <Box component="header" sx={{ position: 'sticky', top: 0, zIndex: 'appBar', bgcolor: 'color-mix(in srgb, var(--mui-palette-background-default) 88%, transparent)', backdropFilter: 'blur(12px)' }}>
      <Box sx={{ ...width, height: HEADER, display: 'grid', gridTemplateColumns: { xs: '1fr auto', md: '1fr auto 1fr' }, alignItems: 'center', gap: 1 }}>
        <Logo size={19} />
        <Box component="nav" aria-label="Main" sx={{ display: { xs: 'none', md: 'flex' }, gap: 4.75 }}>
          {SECTIONS.map(([id, label]) => (
            <Box
              key={id}
              component="a"
              href={`#${id}`}
              aria-current={id === current ? 'location' : undefined}
              sx={{
                py: 1,
                fontSize: 15,
                color: 'text.secondary',
                textDecoration: 'none',
                borderBottom: '2px solid transparent',
                '&:hover': { color: 'tint.text' },
                '&[aria-current]': { color: 'tint.text', fontWeight: 600, borderColor: 'tint.text' },
              }}
            >
              {label}
            </Box>
          ))}
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: { xs: 0.75, md: 1.75 } }}>
          <ThemeButton />
          <Button component={Link} to="/signin" variant="outlined" color="inherit" sx={{ height: { xs: 44, md: 40 }, px: { xs: 1.75, md: 2.5 }, borderWidth: 1.5, borderColor: 'var(--quiet-line)', bgcolor: 'transparent', fontSize: 15 }}>
            Sign in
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

const StartButton = () => (
  <Button component={Link} to="/signup" variant="contained" sx={bigButton}>
    Get started free
  </Button>
)

const Hero = () => (
  <Box component="section" id="home" sx={{
      overflow: 'hidden',
      pt: { xs: 4, md: 0 },
      // From a laptop up, the header and this section fill the window. The free height is shared: 54 parts above the headline, 19 above the track, 27 under it.
      display: { md: 'flex' },
      flexDirection: 'column',
      height: { md: `clamp(480px, calc(100svh - ${HEADER}px), 720px)` },
      '&::before': { content: { md: '""' }, flex: 54 },
      '&::after': { content: { md: '""' }, flex: 27 },
    }}
  >
    <Box sx={{ ...width, textAlign: 'center' }}>
      <Typography component="h1" sx={{ fontSize: { xs: 36, sm: 44, lg: 54 }, lineHeight: 1.12, fontWeight: 600, letterSpacing: '-0.022em', textWrap: 'balance' }}>
        Track every job application in one place.
      </Typography>
      <Typography sx={{ ...text, maxWidth: 600, mx: 'auto', mt: 1.75, fontSize: { xs: 17, md: 19 }, lineHeight: 1.45, textWrap: 'balance' }}>
        Save jobs, update their status, and see your interviews and deadlines at a glance.
      </Typography>
      <Typography sx={{ mt: 1.25, mb: 2.75, fontSize: { xs: 18, md: 20 }, lineHeight: 1.4, fontWeight: 600, color: 'tint.text' }}>Never lose track again.</Typography>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 2 }}>
        <Button href="#about" variant="outlined" color="inherit" sx={{ ...bigButton, borderWidth: 1.5, borderColor: 'var(--quiet-line)', bgcolor: 'transparent' }}>
          See how it works
        </Button>
        <StartButton />
      </Box>
    </Box>
    <Box sx={{ flex: 19 }} />
    <Track />
  </Box>
)

/** An example application on its way. A rising line on wide screens, a line from top to bottom on a phone. */
const Track = () => (
  <Box
    sx={{
      position: 'relative',
      width: { xs: 'fit-content', md: 'auto' },
      mx: { xs: 'auto', md: 0 },
      pt: { xs: 5, md: 0 },
      pb: { xs: 3, md: 0 },
      height: { md: 250 },
      // The line starts low on the left, so its top may slide a little under the buttons. A click there must still reach them.
      mt: { md: -3.75 },
      pointerEvents: 'none',
      flex: 'none',
    }}
  >
    <TrackLine />
    <Box component="ol" aria-label="Example of an application on its way" sx={{ m: 0, p: 0, listStyle: 'none' }}>
      {stops().map(({ name, when, text: note, x, y }, index) => (
        <Box
          component="li"
          key={name}
          sx={{
            position: { xs: 'relative', md: 'absolute' },
            left: { md: `${x / 12.8}%` },
            top: { md: `${y * RISE + 26}px` },
            transform: { md: 'translateX(-50%)' },
            width: { md: 'min(210px, 18.5vw)' },
            pl: { xs: 5.5, md: 0 },
            pb: { xs: 3, md: 0 },
            textAlign: { md: 'center' },
            fontSize: 14.5,
            lineHeight: 1.45,
            color: 'text.secondary',
            // The line between two stops on a phone.
            '&:not(:last-child)::before': { content: '""', display: { md: 'none' }, position: 'absolute', left: 16, top: 12, bottom: -12, borderLeft: index < NOW ? '3.5px solid' : '3.5px dotted', borderColor: index < NOW ? 'primary.main' : 'var(--quiet-line)' },
          }}
        >
          <Box
            aria-hidden="true"
            sx={{
              position: 'absolute',
              left: { xs: 8, md: 'calc(50% - 9.5px)' },
              top: { xs: 3, md: -35.5 },
              width: 19,
              height: 19,
              border: 3,
              borderRadius: '50%',
              borderColor: index > NOW ? 'var(--quiet-line)' : 'primary.main',
              bgcolor: index < NOW ? 'primary.main' : 'background.default',
              boxShadow: index === NOW ? '0 0 0 8.5px var(--mui-palette-tint-bg)' : 'none',
            }}
          />
          <Box sx={{ fontSize: 17, fontWeight: 600, color: index < NOW ? 'text.primary' : index === NOW ? 'tint.text' : 'text.secondary' }}>{name}</Box>
          <Box sx={index === NOW ? { fontWeight: 600, color: 'tint.text' } : undefined}>{when}</Box>
          {note}
        </Box>
      ))}
    </Box>
  </Box>
)

/** The line is stretched to the width of the window; the stops sit at the same share of the width. */
const TrackLine = () => (
  <Box
    component="svg"
    viewBox="0 0 1280 230"
    preserveAspectRatio="none"
    aria-hidden="true"
    sx={{ display: { xs: 'none', md: 'block' }, position: 'absolute', inset: 0, width: '100%', height: 230 * RISE, fill: 'none', strokeWidth: 3.5, '& path': { vectorEffect: 'non-scaling-stroke' } }}
  >
    <Box component="path" d="M-20 202C56.5 200.5 73.5 200.6 150 196C260 189.4 285 188.1 395 176C505 163.9 530 160.2 640 142C750 123.8 775 120 885 98" sx={{ stroke: 'var(--mui-palette-primary-main)' }} />
    <Box component="path" d="M885 98C995 76 1020 70 1130 48C1206.5 32.7 1223.5 27.8 1300 14" sx={{ stroke: 'var(--quiet-line)', strokeDasharray: '2 11', strokeLinecap: 'round' }} />
  </Box>
)

/** A part of the page on the second background. */
const Band = ({ id, label, children }: { id: string; label: string; children: ReactNode }) => (
  <Box component="section" id={id} aria-label={label} sx={{ bgcolor: 'side', borderTop: 1, borderColor: 'divider', py: { xs: 6, md: 7 } }}>
    <Box sx={width}>{children}</Box>
  </Box>
)

const Features = () => (
  <Band id="features" label="Features">
    <Box sx={{ ...twoColumns, alignItems: 'center' }}>
      <div>
        <Typography component="h2" sx={h2}>
          Open it and know what to do.
        </Typography>
        <Typography sx={{ ...text, mt: 2, fontSize: 17 }}>Interviews, follow-ups, deadlines and offer answers sit in one short list, with the nearest first.</Typography>
      </div>
      <Box component="ul" aria-label="Example of the list" sx={{ m: 0, px: { xs: 2.5, md: 3.5 }, py: 1.25, listStyle: 'none', bgcolor: 'card', border: 1, borderColor: 'divider', borderRadius: '18px' }}>
        {examples().map(([when, title, note], index) => (
          <Box component="li" key={title} sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: '128px minmax(0, 1fr)' }, py: 2.125, lineHeight: 1.55, '& + &': { borderTop: 1, borderColor: 'divider' } }}>
            <Box sx={{ fontSize: 15, fontWeight: 600, color: index === 0 ? 'tint.text' : 'text.primary' }}>{when}</Box>
            <div>
              <Box sx={{ fontSize: 16, fontWeight: 600 }}>{title}</Box>
              <Box sx={{ fontSize: 15, color: 'text.secondary' }}>{note}</Box>
            </div>
          </Box>
        ))}
      </Box>
    </Box>
    <Box sx={{ mt: { xs: 5, md: 7 }, display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(3, minmax(0, 1fr))' }, gap: { xs: 4, md: 7 } }}>
      {FEATURES.map(([icon, title, note]) => (
        <div key={title}>
          <Box sx={{ mb: 1.5, color: 'primary.main' }}>
            <Icon name={icon} size={26} />
          </Box>
          <Typography component="h3" sx={h3}>
            {title}
          </Typography>
          <Typography sx={{ ...text, mt: 0.75 }}>{note}</Typography>
        </div>
      ))}
    </Box>
  </Band>
)

/** A size that follows the height of the window, between two limits in px. */
const grow = (min: number, share: number, max: number) => `clamp(${min}px, ${share}svh, ${max}px)`

/** Fills the window under the header, so no other section shows with it. The text and the gaps grow with the window. */
const About = () => (
  <Box component="section" id="about" aria-labelledby="about-title" sx={{ minHeight: `calc(100svh - ${HEADER - 1}px)`, display: 'grid', alignItems: 'center', borderTop: 1, borderColor: 'divider', py: { xs: 6, md: 4 } }}>
    <Box sx={{ ...width, ...twoColumns, alignItems: 'center' }}>
      <div>
        <Typography id="about-title" component="h2" sx={{ ...h2, fontSize: { xs: 28, md: grow(34, 7, 48) } }}>
          About ApplyTrack
        </Typography>
        <Typography sx={{ ...text, mt: 2, fontSize: { xs: 17, md: grow(17, 3, 21) } }}>A private tracker for your job search. It replaces the spreadsheet, the notes and the saved links with one list that tells you what comes next.</Typography>
      </div>
      <Box component="ol" sx={{ m: 0, p: 0, listStyle: 'none', display: 'grid', gap: { xs: 3.25, md: grow(26, 9, 84) } }}>
        {STEPS.map(([title, note], index) => (
          <Box component="li" key={title} sx={{ display: 'grid', gridTemplateColumns: '36px minmax(0, 1fr)', gap: 2.5 }}>
            <Box aria-hidden="true" sx={{ display: 'grid', placeItems: 'center', width: 36, height: 36, borderRadius: '50%', bgcolor: 'tint.bg', color: 'tint.text', fontSize: 16, fontWeight: 600 }}>
              {index + 1}
            </Box>
            <div>
              <Typography component="h3" sx={{ ...h3, pt: 0.625, fontSize: { xs: 18, md: grow(18, 3.3, 23) } }}>
                {title}
              </Typography>
              <Typography sx={{ ...text, mt: 0.375, fontSize: { xs: 16, md: grow(16, 2.8, 19) } }}>{note}</Typography>
            </div>
          </Box>
        ))}
      </Box>
    </Box>
  </Box>
)

const Questions = () => (
  <Band id="faq" label="Questions">
    <Typography component="h2" sx={h2}>
      Questions
    </Typography>
    <Box component="dl" sx={{ m: 0, mt: 3.25, display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(2, minmax(0, 1fr))' }, gap: { xs: 3.5, md: '26px 90px' } }}>
      {QUESTIONS.map(([question, answer]) => (
        <div key={question}>
          <Box component="dt" sx={h3}>
            {question}
          </Box>
          <Box component="dd" sx={{ ...text, m: 0, mt: 0.5 }}>
            {answer}
          </Box>
        </div>
      ))}
    </Box>
  </Band>
)

const Footer = () => (
  <Box component="footer" sx={{ ...width, py: { xs: 2.5, md: 1.5 }, display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: '1fr auto 1fr' }, alignItems: 'center', gap: 2, fontSize: 14, color: 'text.secondary' }}>
    <Logo />
    <span>A private job application tracker</span>
    <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: { md: 'flex-end' }, columnGap: 1 }}>
      Developed by
      <Box
        component="a"
        href="https://github.com/mahbub-hasan-connect"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Mahbub Hasan on GitHub"
        sx={{ display: 'flex', alignItems: 'center', gap: 0.875, py: 1, color: 'tint.text', fontWeight: 600, textDecoration: 'underline', textDecorationThickness: 1, textUnderlineOffset: 4 }}
      >
        <GitHubMark />
        Mahbub Hasan
      </Box>
    </Box>
  </Box>
)

const GitHubMark = () => (
  <svg width="18" height="18" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
    <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8" />
  </svg>
)
