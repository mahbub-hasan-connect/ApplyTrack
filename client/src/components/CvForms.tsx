import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useRef, useState, type ReactNode } from 'react'
import type { CvEntry, CvPersonal, CvSectionKind } from '../api/types'
import { CONTACT_FIELDS, OPTIONAL_FIELDS, emptyEntry, fileProblem, partOf, type PersonalField } from '../cv'
import { CheckField } from './CheckField'
import { FormDialog } from './dialogs'
import { Icon, IconTile, type IconName } from './Icon'
import { useToast } from './Toast'
import { Pill, TwoColumns } from './ui'

// The forms and choices that My Profile, the CV editor and the page of a job have in common.

const NOW = 'now'

/** Adds or changes one job, degree, project and so on. */
export function EntryDialog({ kind, entry, note, onSave, onClose }: { kind: CvSectionKind; entry: CvEntry | null; note: string; onSave: (entry: CvEntry) => Promise<unknown>; onClose: () => void }) {
  const part = partOf(kind)!
  const [values, setValues] = useState<CvEntry>(() => entry ?? emptyEntry())
  const isNow = values.to === NOW
  const canBeNow = kind !== 'Skills' && part.fields.some((f) => f.name === 'to')
  return (
    <FormDialog wide title={`${entry ? 'Edit' : 'Add'} ${part.one}`} submitLabel="Save" onClose={onClose} onSubmit={() => onSave(values)}>
      <TwoColumns>
        {part.fields.map(({ name, label, maxLength, required, long, placeholder }) => (
          <Box key={name} sx={{ minWidth: 0, ...((long || kind === 'Skills') && { gridColumn: '1 / -1' }) }}>
            {long && canBeNow && <CheckField label={kind === 'Experience' ? 'I still work here' : 'Not finished yet'} checked={isNow} onChange={(on) => setValues({ ...values, to: on ? NOW : null })} />}
            <TextField
              id={`entry-${name}`}
              label={label}
              required={required}
              placeholder={name === 'to' && isNow ? 'Now' : placeholder}
              disabled={name === 'to' && isNow}
              multiline={long}
              minRows={long ? 3 : undefined}
              maxRows={long ? 10 : undefined}
              value={name === 'to' && isNow ? '' : (values[name] ?? '')}
              onChange={(e) => setValues({ ...values, [name]: e.target.value })}
              slotProps={{ htmlInput: { maxLength } }}
            />
          </Box>
        ))}
      </TwoColumns>
      <Typography variant="body2" sx={{ color: 'muted' }}>
        {part.fields.some((f) => f.long) && kind !== 'Skills' && 'One point per line. '}
        {note}
      </Typography>
    </FormDialog>
  )
}

/** All personal details: the usual ones, then the optional ones on a panel of their own. */
export function PersonalFields({ values, onChange }: { values: CvPersonal; onChange: (values: CvPersonal) => void }) {
  const input = ({ name, label, maxLength, long, placeholder }: PersonalField) => (
    <Box key={name} sx={{ minWidth: 0, ...((name === 'summary' || name === 'otherDetails') && { gridColumn: '1 / -1' }) }}>
      <TextField
        id={`personal-${name}`}
        label={label}
        required={name === 'fullName'}
        type={name === 'email' ? 'email' : 'text'}
        placeholder={placeholder}
        multiline={long}
        minRows={name === 'summary' ? 4 : undefined}
        maxRows={10}
        value={values[name] ?? ''}
        onChange={(e) => onChange({ ...values, [name]: e.target.value })}
        slotProps={{ htmlInput: { maxLength } }}
      />
    </Box>
  )
  return (
    <>
      <TwoColumns>{CONTACT_FIELDS.map(input)}</TwoColumns>
      <Box component="section" aria-label="More personal details" sx={{ mt: 2.5, p: 2, borderRadius: '12px', bgcolor: 'calm' }}>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px 12px' }}>
          <Typography variant="h3">More personal details</Typography>
          <Pill color="statusSoft.Withdrawn">Optional</Pill>
        </Box>
        <Typography variant="body2" sx={{ mt: 0.75, mb: 1.75, color: 'text.secondary' }}>
          Most CVs do not need these. Fill them in only when a job asks for them. They stay out of every CV until you turn them on in that CV.
        </Typography>
        <TwoColumns>{OPTIONAL_FIELDS.map(input)}</TwoColumns>
      </Box>
    </>
  )
}

/** Ways to begin, side by side. */
export const Choices = ({ children }: { children: ReactNode }) => (
  <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 190px), 1fr))', gap: 1.75 }}>{children}</Box>
)

export const Choice = ({ icon, title, text, children }: { icon: IconName; title: string; text: string; children: ReactNode }) => (
  <Box sx={{ minWidth: 0, display: 'flex', flexDirection: 'column', alignItems: 'stretch', gap: 1, p: 2.25, border: 1, borderColor: 'divider', borderRadius: '14px' }}>
    <IconTile name={icon} size={42} />
    <Typography variant="h3" sx={{ mt: 0.5 }}>
      {title}
    </Typography>
    <Typography variant="body2" sx={{ flex: 1, mb: 1, color: 'text.secondary' }}>
      {text}
    </Typography>
    {children}
  </Box>
)

/** Asks for a PDF or Word file and hands it over when it can be a CV. Put `input` anywhere on the page. */
export function useCvFile(onFile: (file: File) => Promise<unknown>) {
  const input = useRef<HTMLInputElement>(null)
  const toast = useToast()
  const [busy, setBusy] = useState(false)

  const choose = async (file: File | undefined) => {
    if (!file) return
    setBusy(true)
    try {
      const problem = fileProblem(file)
      if (problem) throw new Error(problem)
      await onFile(file)
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Could not upload the file.')
    } finally {
      setBusy(false)
    }
  }

  return {
    busy,
    open: () => input.current!.click(),
    input: (
      <input
        ref={input}
        type="file"
        accept=".pdf,.docx"
        hidden
        aria-label="CV file"
        onChange={(e) => {
          void choose(e.target.files?.[0])
          // The same file can be chosen again after an error.
          e.target.value = ''
        }}
      />
    ),
  }
}

export function FileButton({ children, label, small, onFile }: { children: ReactNode; label?: string; small?: boolean; onFile: (file: File) => Promise<unknown> }) {
  const file = useCvFile(onFile)
  return (
    <>
      <Button variant="outlined" color="inherit" size={small ? 'small' : 'medium'} aria-label={label} disabled={file.busy} onClick={file.open}>
        {file.busy ? 'Uploading' : children}
      </Button>
      {file.input}
    </>
  )
}

/** The name and note of a CV version. */
export function VersionDialog({ title, submitLabel = 'Save', name: firstName = '', note: firstNote = '', children, onSave, onClose }: { title: string; submitLabel?: string; name?: string; note?: string | null; children?: ReactNode; onSave: (name: string, note: string) => Promise<unknown>; onClose: () => void }) {
  const [name, setName] = useState(firstName)
  const [note, setNote] = useState(firstNote ?? '')
  return (
    <FormDialog title={title} submitLabel={submitLabel} onClose={onClose} onSubmit={() => onSave(name, note)}>
      {children}
      <TextField id="cvName" label="Name" required autoFocus placeholder="Backend CV" value={name} onChange={(e) => setName(e.target.value)} slotProps={{ htmlInput: { maxLength: 60 } }} />
      <TextField id="cvNote" label="Note" value={note} onChange={(e) => setNote(e.target.value)} slotProps={{ htmlInput: { maxLength: 300 } }} />
    </FormDialog>
  )
}

/** The button with three dots and its menu. */
export function MoreMenu({ label, items }: { label: string; items: (false | '' | null | undefined | { icon: IconName; text: string; danger?: boolean; onClick: () => void })[] }) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)
  return (
    <>
      <IconButton aria-label={label} aria-haspopup="menu" aria-expanded={anchor !== null} onClick={(e) => setAnchor(e.currentTarget)} sx={{ width: { xs: 44, md: 34 }, height: { xs: 44, md: 34 }, color: 'text.secondary', '& path': { strokeWidth: 3 } }}>
        <Icon name="more" />
      </IconButton>
      <Menu anchorEl={anchor} open={anchor !== null} onClose={() => setAnchor(null)} anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }} transformOrigin={{ vertical: 'top', horizontal: 'right' }}>
        {items.map(
          (item) =>
            item && (
              <MenuItem
                key={item.text}
                onClick={() => {
                  setAnchor(null)
                  item.onClick()
                }}
                sx={{ color: item.danger ? 'error.main' : undefined }}
              >
                <Icon name={item.icon} size={17} /> {item.text}
              </MenuItem>
            ),
        )}
      </Menu>
    </>
  )
}
