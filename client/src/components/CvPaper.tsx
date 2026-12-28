import Box from '@mui/material/Box'
import GlobalStyles from '@mui/material/GlobalStyles'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import type { CvContent, CvEntry, CvSection } from '../api/types'
import { OPTIONAL_FIELDS, lineOf, linesOf, periodOf, safeUrl, skillsOf, titleOf } from '../cv'
import { plural } from '../format'

// The page has the colours of paper and ink in every theme, because it is printed.
const PAPER = { page: '#ffffff', ink: '#101a3a', soft: '#46506e', accent: '#1d3a7a', line: '#b9c0d0' }

// A4 at 96 dots per inch, with 14 mm around the text. The screen and the printer use the same width, so lines break at the same words.
const PAGE = { width: 794, height: 1123, margin: 53 }
const TEXT_WIDTH = PAGE.width - 2 * PAGE.margin
const TEXT_HEIGHT = PAGE.height - 2 * PAGE.margin

interface Props {
  content: CvContent
  photoUrl: string | null
}

/** The page as it will look, as wide as there is room, and a hidden copy that only the printer sees. */
export function CvPreview(props: Props) {
  const frame = useRef<HTMLDivElement>(null)
  const text = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(0.7)
  const [height, setHeight] = useState(0)

  useEffect(() => {
    const box = frame.current!
    const written = text.current!
    const observer = new ResizeObserver(() => {
      // While the page is printed, the screen part has no size.
      if (box.offsetWidth === 0) return
      setScale(box.offsetWidth / PAGE.width)
      setHeight(written.offsetHeight)
    })
    observer.observe(box)
    observer.observe(written)
    return () => observer.disconnect()
  }, [])

  const pages = Math.max(1, Math.ceil(height / TEXT_HEIGHT))
  const sheet = Math.max(PAGE.height, height + 2 * PAGE.margin)
  return (
    <Box component="section" aria-label="Preview">
      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1, fontSize: 14, color: 'muted' }}>
        <span>Page as it will look</span>
        <span>{pages > 1 && 'About '}{plural(pages, 'page')}, A4</span>
      </Box>
      <Box ref={frame} sx={{ height: sheet * scale, overflow: 'hidden', bgcolor: PAPER.page, border: 1, borderColor: 'divider', boxShadow: '0 6px 24px rgba(20, 40, 90, 0.12)' }}>
        <Box sx={{ width: PAGE.width, p: `${PAGE.margin}px`, transform: `scale(${scale})`, transformOrigin: '0 0' }}>
          <div ref={text}>
            <CvText {...props} />
          </div>
        </Box>
      </Box>
      <PrintCopy {...props} />
    </Box>
  )
}

const PrintCopy = (props: Props) =>
  createPortal(
    <div className="cv-print">
      <GlobalStyles
        styles={{
          '.cv-print': { display: 'none' },
          '@page': { size: 'A4', margin: `${PAGE.margin}px` },
          '@media print': {
            'html, body': { background: `${PAPER.page} !important` },
            'body > *:not(.cv-print)': { display: 'none !important' },
            '.cv-print': { display: 'block', width: TEXT_WIDTH, maxWidth: '100%' },
          },
        }}
      />
      <CvText {...props} />
    </div>,
    document.body,
  )

/** Opens the print window, where "Save as PDF" makes the file. The title of the page becomes the name of the file. */
export function printCv(fileName: string) {
  const title = document.title
  document.title = fileName
  window.addEventListener('afterprint', () => (document.title = title), { once: true })
  window.print()
}

function CvText({ content: { personal: p, shown, sections }, photoUrl }: Props) {
  const contact = [shown.includes('Email') && p.email, shown.includes('Phone') && p.phone, shown.includes('City') && p.city].filter(Boolean).join('  |  ')
  const links = shown.includes('Links') ? linesOf(p.links) : []
  const details = OPTIONAL_FIELDS.flatMap(({ name, field, label }): [string | null, string][] => {
    if (!shown.includes(field!)) return []
    return name === 'otherDetails' ? linesOf(p[name]).map((line) => [null, line]) : p[name] ? [[label, p[name]]] : []
  })
  return (
    <Box lang="en" sx={{ color: PAPER.ink, fontSize: 14, lineHeight: '20px', overflowWrap: 'anywhere', printColorAdjust: 'exact' }}>
      <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: '20px' }}>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Box sx={{ fontSize: 28, lineHeight: '34px', fontWeight: 700 }}>{p.fullName}</Box>
          {p.title && <Box sx={{ fontSize: 16, lineHeight: '22px', fontWeight: 600, color: PAPER.accent }}>{p.title}</Box>}
          <Box sx={{ mt: '6px', color: PAPER.soft, whiteSpace: 'pre-wrap' }}>
            {contact && <div>{contact}</div>}
            {links.map((link, index) => (
              <div key={index}>
                <PaperLink text={link} />
              </div>
            ))}
          </Box>
        </Box>
        {photoUrl && shown.includes('Photo') && <Box component="img" src={photoUrl} alt="" sx={{ flex: 'none', width: 100, height: 120, objectFit: 'cover', borderRadius: '4px' }} />}
      </Box>
      {sections.filter((s) => s.isIncluded).map((section) => <Section key={section.kind} section={section} summary={p.summary} />)}
      {details.length > 0 && (
        <Block title="Personal details">
          {details.map(([label, value], index) => (
            <Box key={index} sx={{ display: 'flex', gap: '12px' }}>
              {label && <Box sx={{ flex: 'none', width: 180, color: PAPER.soft }}>{label}</Box>}
              <span>{value}</span>
            </Box>
          ))}
        </Block>
      )}
    </Box>
  )
}

function Section({ section: { kind, entries }, summary }: { section: CvSection; summary: string | null }) {
  const included = entries.filter((e) => e.isIncluded)
  if (kind === 'Summary') return summary ? <Block title="Summary"><Box sx={{ whiteSpace: 'pre-line' }}>{summary}</Box></Block> : null
  if (included.length === 0) return null
  return (
    <Block title={titleOf(kind)}>
      {included.map((entry) =>
        kind === 'Skills' ? (
          <Box key={entry.id} sx={{ breakInside: 'avoid' }}>
            <b>{entry.title}:</b> {skillsOf(entry.text).join(', ')}
          </Box>
        ) : (
          <Entry key={entry.id} entry={entry} />
        ),
      )}
    </Block>
  )
}

const Block = ({ title, children }: { title: string; children: ReactNode }) => (
  <Box component="section" sx={{ mt: '18px' }}>
    <Box component="h2" sx={{ m: '0 0 7px', pb: '3px', borderBottom: `1px solid ${PAPER.line}`, fontSize: 15, lineHeight: '20px', fontWeight: 700, color: PAPER.accent, breakAfter: 'avoid' }}>
      {title}
    </Box>
    <Box sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: '8px' }}>{children}</Box>
  </Box>
)

function Entry({ entry }: { entry: CvEntry }) {
  const lines = linesOf(entry.text)
  const contact = [entry.email, entry.phone].filter(Boolean).join('  |  ')
  return (
    <Box sx={{ breakInside: 'avoid' }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: '16px' }}>
        <Box component="b" sx={{ fontWeight: 600 }}>{entry.title}</Box>
        <Box component="span" sx={{ flex: 'none', maxWidth: '45%', color: PAPER.soft }}>{periodOf(entry)}</Box>
      </Box>
      {lineOf(entry) && <Box sx={{ color: PAPER.soft }}>{lineOf(entry)}</Box>}
      {contact && <Box sx={{ color: PAPER.soft, whiteSpace: 'pre-wrap' }}>{contact}</Box>}
      {entry.url && <PaperLink text={entry.url} />}
      {lines.length === 1 && <div>{lines[0]}</div>}
      {lines.length > 1 && (
        <Box component="ul" sx={{ m: '2px 0 0', pl: '18px' }}>
          {lines.map((line, index) => (
            <li key={index}>{line}</li>
          ))}
        </Box>
      )}
    </Box>
  )
}

function PaperLink({ text }: { text: string }) {
  const href = safeUrl(text)
  const label = text.replace(/^https?:\/\//, '')
  return href ? <Box component="a" href={href} target="_blank" rel="noopener noreferrer" sx={{ color: PAPER.accent, textDecoration: 'none' }}>{label}</Box> : <>{label}</>
}
