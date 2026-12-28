import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { cvVersionsApi, cvsApi } from '../api/endpoints'
import type { CvVersion } from '../api/types'
import { formatSize } from '../cv'
import { useLoad } from '../useLoad'
import { Choice, Choices, FileButton, MoreMenu, VersionDialog, useCvFile } from './CvForms'
import { DeleteDialog } from './dialogs'
import { Icon, IconTile } from './Icon'
import { SelectField } from './SelectField'
import { useToast } from './Toast'
import { Card, LoadError, Loading, Pill } from './ui'

const small = { size: 'small', variant: 'outlined', color: 'inherit' } as const

const ownerOf = (cv: { id: string }) => `/cv-versions/${cv.id}` as const

/** Names and makes a CV from the profile or from another version, then opens it. */
export function MakeCvDialog({ copyFrom, onClose }: { /** The versions to choose from. Without them the profile is used. */ copyFrom?: CvVersion[]; onClose: () => void }) {
  const navigate = useNavigate()
  const [source, setSource] = useState(copyFrom?.[0]?.id ?? '')

  const make = async (name: string, note: string) => {
    const original = copyFrom?.find((v) => v.id === source)
    const version = await cvVersionsApi.add(name, note)
    try {
      const cv = await cvsApi.make(ownerOf(version), original?.id ?? null)
      navigate(original?.document?.fileName ? '/profile#cv-versions' : `/cvs/${cv.id}`)
    } catch (e) {
      // A version without its CV would only be in the way.
      await cvVersionsApi.remove(version.id)
      throw e
    }
  }

  return (
    <VersionDialog title={copyFrom ? 'Copy a version' : 'Make a CV'} submitLabel={copyFrom ? 'Copy' : 'Make CV'} onSave={make} onClose={onClose}>
      {copyFrom ? (
        <SelectField name="copyFrom" label="Copy of" options={copyFrom.map((v) => [v.id, v.name])} value={source} onChange={(e) => setSource(e.target.value)} />
      ) : (
        <Typography sx={{ lineHeight: '22px', color: 'text.secondary' }}>It starts with everything in My Profile. Then you choose what stays.</Typography>
      )}
    </VersionDialog>
  )
}

/** All CV versions, and the ways to make a new one. */
export function CvVersions() {
  const { data, error, reload } = useLoad(cvVersionsApi.list, [])
  const toast = useToast()
  const [making, setMaking] = useState<'profile' | 'copy' | File | null>(null)
  const [renaming, setRenaming] = useState<CvVersion | null>(null)
  const [deleting, setDeleting] = useState<CvVersion | null>(null)
  const withCv = data?.filter((v) => v.document) ?? []

  const run = async (action: Promise<unknown>, message?: string) => {
    try {
      await action
      await reload()
      if (message) toast(message)
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Something went wrong.')
    }
  }

  const uploadNew = async (file: File, name: string, note: string) => {
    const version = await cvVersionsApi.add(name, note)
    try {
      await cvsApi.upload(ownerOf(version), file)
    } catch (e) {
      await cvVersionsApi.remove(version.id)
      throw e
    }
    await reload()
    toast('CV saved')
  }

  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 2 }}>
      <Card tile="add" title="New CV version" subtitle="Each version is its own copy">
        <Choices>
          <Choice icon="account" title="Make from My Profile" text="Choose what goes in, change the words and see the page as you work.">
            <Button variant="contained" onClick={() => setMaking('profile')}>
              Make a CV
            </Button>
          </Choice>
          <Choice icon="copy" title="Copy a version" text="Start from a CV you have. The first one stays as it is.">
            <Button variant="outlined" color="inherit" disabled={withCv.length === 0} onClick={() => setMaking('copy')}>
              Choose one
            </Button>
          </Choice>
          <Choice icon="upload" title="Upload a file" text="PDF or Word, up to 5 MB. Only you can open it.">
            <FileButton onFile={async (file) => setMaking(file)}>Upload</FileButton>
          </Choice>
        </Choices>
      </Card>

      <Card tile="file" title="Your versions" subtitle="Change one and the others stay the same">
        {error ? <LoadError message={error} onRetry={reload} /> : !data ? <Loading /> : null}
        {data?.length === 0 && <Typography sx={{ color: 'text.secondary' }}>You have no CV versions yet. Make the first one above.</Typography>}
        {data?.map((version, index) => (
          <Row key={version.id} version={version} first={index === 0} run={run} onRename={() => setRenaming(version)} onDelete={() => setDeleting(version)} />
        ))}
      </Card>

      {(making === 'profile' || making === 'copy') && (
        <MakeCvDialog
          copyFrom={making === 'copy' ? withCv : undefined}
          onClose={() => {
            setMaking(null)
            void reload()
          }}
        />
      )}
      {making instanceof File && <VersionDialog title="Save the uploaded CV" name={making.name.replace(/\.\w+$/, '').slice(0, 60)} onClose={() => setMaking(null)} onSave={(name, note) => uploadNew(making, name, note)} />}
      {renaming && (
        <VersionDialog
          title="Name and note"
          name={renaming.name}
          note={renaming.note}
          onClose={() => setRenaming(null)}
          onSave={async (name, note) => {
            await cvVersionsApi.update(renaming.id, name, note)
            await reload()
          }}
        />
      )}
      {deleting && (
        <DeleteDialog
          title={`Delete ${deleting.name}?`}
          text="No application uses it. This cannot be undone."
          onClose={() => setDeleting(null)}
          onDelete={async () => {
            await cvVersionsApi.remove(deleting.id)
            await reload()
          }}
        />
      )}
    </Box>
  )
}

function Row({ version: v, first, run, onRename, onDelete }: { version: CvVersion; first: boolean; run: (action: Promise<unknown>, message?: string) => Promise<void>; onRename: () => void; onDelete: () => void }) {
  const navigate = useNavigate()
  const cv = v.document
  const upload = (file: File) => run(cvsApi.upload(ownerOf(v), file), 'CV saved')
  const replacement = useCvFile(upload)
  const file = cv?.fileName && `${cv.fileName}, ${formatSize(cv.fileSize ?? 0)}`

  return (
    <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px 16px', py: 2, borderTop: first ? 0 : 1, borderColor: 'divider' }}>
      <IconTile name="file" size={42} quiet={v.isArchived} />
      <Box sx={{ flex: '1 1 200px', minWidth: 0, overflowWrap: 'anywhere' }}>
        <Typography variant="h3">{v.name}</Typography>
        <Typography variant="body2" sx={{ color: 'muted' }}>
          {[v.note, file].filter(Boolean).join(' · ') || (cv ? 'No note' : 'Saved as a name only')}
        </Typography>
      </Box>
      <Box sx={{ flex: '0 1 118px' }}>
        {!cv ? <Pill color="warn">Name only</Pill> : cv.fileName ? <Pill color="statusSoft.Withdrawn">File</Pill> : <Pill color="tint">Made here</Pill>}
      </Box>
      <Box sx={{ flex: '0 1 100px', fontSize: 14, color: 'text.secondary' }}>
        {v.useCount === 0 ? 'Not used' : v.useCount === 1 ? 'Used once' : `Used ${v.useCount} times`}
        {v.isArchived && <Box sx={{ color: 'muted' }}>Archived</Box>}
      </Box>
      <Box sx={{ flex: '0 1 auto', width: { md: 268 }, ml: 'auto', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'flex-end', gap: 1 }}>
        {!cv && (
          <>
            <Button {...small} aria-label={`Add the content of ${v.name}`} onClick={() => run(cvsApi.make(ownerOf(v), null).then((made) => navigate(`/cvs/${made.id}`)))}>
              Add its content
            </Button>
            <FileButton small label={`Add a file to ${v.name}`} onFile={upload}>
              Add a file
            </FileButton>
          </>
        )}
        {cv?.fileName && (
          <Button {...small} aria-label={`Download ${v.name}`} startIcon={<Icon name="download" size={16} />} onClick={() => run(cvsApi.download(cv.id, cv.fileName!))}>
            Download
          </Button>
        )}
        {cv && !cv.fileName && (
          <>
            <Button {...small} component={Link} to={`/cvs/${cv.id}`} aria-label={`Open ${v.name}`}>
              Open
            </Button>
            <Button {...small} component={Link} to={`/cvs/${cv.id}?pdf`} aria-label={`PDF of ${v.name}`} startIcon={<Icon name="download" size={16} />}>
              PDF
            </Button>
          </>
        )}
        <MoreMenu
          label={`More actions for ${v.name}`}
          items={[
            { icon: 'edit', text: 'Name and note', onClick: onRename },
            cv?.fileName && { icon: 'upload', text: 'Replace the file', onClick: replacement.open },
            { icon: v.isArchived ? 'undo' : 'file', text: v.isArchived ? 'Restore' : 'Archive', onClick: () => void run(v.isArchived ? cvVersionsApi.restore(v.id) : cvVersionsApi.archive(v.id)) },
            v.useCount === 0 && { icon: 'trash', text: 'Delete', danger: true, onClick: onDelete },
          ]}
        />
        {replacement.input}
      </Box>
    </Box>
  )
}
