import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useState } from 'react'
import { Link as RouterLink, useSearchParams } from 'react-router-dom'
import { interviewsApi, starStoriesApi } from '../api/endpoints'
import type { StarStory } from '../api/types'
import { DeleteDialog, FormDialog } from '../components/dialogs'
import { InterviewItem } from '../components/InterviewItem'
import { Page } from '../components/Page'
import { Tabs } from '../components/Tabs'
import { cardPadding, cardSx, EmptyState, LoadError, Loading, TextBlock, TwoColumns } from '../components/ui'
import { useLoad } from '../useLoad'

const VIEWS = [
  ['upcoming', 'Upcoming'],
  ['past', 'Past'],
  ['stories', 'STAR stories'],
] as const

type View = (typeof VIEWS)[number][0]

/** Upcoming interviews, past ones, and the stories to tell in them. */
export function InterviewsPage() {
  const [params, setParams] = useSearchParams()
  const view = VIEWS.find(([value]) => value === params.get('view'))?.[0] ?? 'upcoming'

  return (
    <Page title="Interviews">
      <Box sx={{ maxWidth: 880 }}>
        <Tabs<View> label="View" options={VIEWS} value={view} onChange={(value) => setParams(value === 'upcoming' ? {} : { view: value })} />
        {view === 'stories' ? <Stories /> : <InterviewList key={view} when={view} />}
      </Box>
    </Page>
  )
}

function InterviewList({ when }: { when: 'upcoming' | 'past' }) {
  const { data, error, reload } = useLoad(() => interviewsApi.list(when), [when])

  if (error) return <LoadError message={error} onRetry={reload} />
  if (!data) return <Loading />
  if (data.length === 0) {
    return (
      <EmptyState
        title={when === 'upcoming' ? 'No upcoming interviews' : 'No past interviews'}
        text="Open an application and choose Add interview."
        action={
          <Button component={RouterLink} to="/applications" variant="outlined" color="inherit">
            Go to applications
          </Button>
        }
      />
    )
  }
  // The next interview is the one to prepare for, so it starts open.
  return data.map((interview, index) => (
    <InterviewItem key={interview.id} interview={interview} withCompany startOpen={when === 'upcoming' && index === 0} onChanged={reload} />
  ))
}

const PARTS = [
  ['situation', 'Situation', 'What was going on?'],
  ['task', 'Task', 'What did you have to do?'],
  ['action', 'Action', 'What did you do?'],
  ['result', 'Result', 'What came out of it?'],
] as const

function Stories() {
  const { data, error, reload } = useLoad(starStoriesApi.list, [])
  const [editing, setEditing] = useState<StarStory | 'new' | null>(null)
  const [deleting, setDeleting] = useState<StarStory | null>(null)

  if (error) return <LoadError message={error} onRetry={reload} />
  if (!data) return <Loading />

  const addButton = (
    <Button variant="outlined" color="inherit" onClick={() => setEditing('new')}>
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
        <Box sx={{ pb: 2.5 }}>{addButton}</Box>
      )}
      {data.map((story) => (
        <Box component="article" key={story.id} sx={{ ...cardSx, p: cardPadding, mb: 2 }}>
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
