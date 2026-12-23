import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useState } from 'react'
import { starStoriesApi } from '../api/endpoints'
import type { StarStory } from '../api/types'
import { useLoad } from '../useLoad'
import { DeleteDialog, FormDialog } from './dialogs'
import { Icon } from './Icon'
import { cardSx, EmptyState, LoadError, Loading, TextBlock, TwoColumns } from './ui'

const PARTS = [
  ['situation', 'Situation', 'What was going on?'],
  ['task', 'Task', 'What did you have to do?'],
  ['action', 'Action', 'What did you do?'],
  ['result', 'Result', 'What came out of it?'],
] as const

/** The stories to tell in an interview. */
export function Stories() {
  const { data, error, reload } = useLoad(starStoriesApi.list, [])
  const [editing, setEditing] = useState<StarStory | 'new' | null>(null)
  const [deleting, setDeleting] = useState<StarStory | null>(null)

  if (error) return <LoadError message={error} onRetry={reload} />
  if (!data) return <Loading />

  const addButton = (
    <Button variant="contained" size="small" startIcon={<Icon name="add" size={16} />} onClick={() => setEditing('new')}>
      Add story
    </Button>
  )

  return (
    <>
      {data.length === 0 ? (
        <EmptyState
          title="No stories yet"
          text={'Prepare answers for "Tell me about a time when" questions: the situation, your task, your action and the result.'}
          action={addButton}
        />
      ) : (
        <Box sx={{ pb: 2 }}>{addButton}</Box>
      )}
      {data.map((story) => (
        <Box component="article" key={story.id} sx={{ ...cardSx, p: { xs: 2, md: 2.5 }, mb: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1.5 }}>
            <Typography variant="h2" sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>
              {story.title}
            </Typography>
            <Box sx={{ display: 'flex', flex: 'none', mr: -1.5 }}>
              <Button color="inherit" aria-label={`Edit ${story.title}`} onClick={() => setEditing(story)}>
                Edit
              </Button>
              <Button color="inherit" aria-label={`Delete ${story.title}`} onClick={() => setDeleting(story)}>
                Delete
              </Button>
            </Box>
          </Box>
          <Box sx={{ mt: 1.5 }}>
            <TwoColumns>
              {PARTS.filter(([name]) => story[name]).map(([name, label]) => (
                <div key={name}>
                  <Typography variant="body2" sx={{ mb: 0.5, color: 'muted' }}>
                    {label}
                  </Typography>
                  <TextBlock>{story[name]}</TextBlock>
                </div>
              ))}
            </TwoColumns>
          </Box>
        </Box>
      ))}

      {editing && <StoryDialog story={editing === 'new' ? null : editing} onClose={() => setEditing(null)} onSaved={reload} />}
      {deleting && (
        <DeleteDialog
          title={`Delete "${deleting.title}"?`}
          text="This cannot be undone."
          onClose={() => setDeleting(null)}
          onDelete={async () => {
            await starStoriesApi.remove(deleting.id)
            await reload()
          }}
        />
      )}
    </>
  )
}

function StoryDialog({ story, onClose, onSaved }: { story: StarStory | null; onClose: () => void; onSaved: () => Promise<void> }) {
  const [v, setV] = useState({
    title: story?.title ?? '',
    situation: story?.situation ?? '',
    task: story?.task ?? '',
    action: story?.action ?? '',
    result: story?.result ?? '',
  })
  return (
    <FormDialog
      title={story ? 'Edit story' : 'Add story'}
      submitLabel="Save"
      wide
      onClose={onClose}
      onSubmit={async () => {
        await (story ? starStoriesApi.update(story.id, v) : starStoriesApi.add(v))
        await onSaved()
      }}
    >
      <TextField id="storyTitle" label="Title" required autoFocus value={v.title} onChange={(e) => setV({ ...v, title: e.target.value })} slotProps={{ htmlInput: { maxLength: 120 } }} />
      {PARTS.map(([name, label, hint]) => (
        <TextField
          key={name}
          id={name}
          label={label}
          placeholder={hint}
          multiline
          minRows={2}
          value={v[name]}
          onChange={(e) => setV({ ...v, [name]: e.target.value })}
          slotProps={{ htmlInput: { maxLength: 2000 } }}
        />
      ))}
    </FormDialog>
  )
}
