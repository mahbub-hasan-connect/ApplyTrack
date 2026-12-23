import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Link from '@mui/material/Link'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useEffect, useState, type ChangeEvent } from 'react'
import { Link as RouterLink, useSearchParams } from 'react-router-dom'
import { applicationsApi, cvVersionsApi, exportApi } from '../api/endpoints'
import type { ApplicationListItem } from '../api/types'
import { Icon } from '../components/Icon'
import { Page } from '../components/Page'
import { SelectField } from '../components/SelectField'
import { useToast } from '../components/Toast'
import { cardSx, EmptyState, LoadError, Loading, StatusLabel } from '../components/ui'
import { formatDate, plural } from '../format'
import { JOB_TYPE_LABELS, SOURCE_LABELS, STATUSES, WORK_MODEL_LABELS, optionsOf, sameOptions, type Option } from '../labels'
import { useLoad } from '../useLoad'

const FILTERS = ['q', 'status', 'source', 'jobType', 'workModel', 'cvVersionId']

/** Each sort has one natural direction: newest first for dates, the nearest deadline, A to Z. */
const SORTS: Option[] = [
  ['updated.desc', 'Last updated'],
  ['applied.desc', 'Apply date'],
  ['deadline.asc', 'Deadline'],
  ['company.asc', 'Company'],
  ['status.asc', 'Status order'],
]

/** All applications with search, filters and sort. They live in the address, so back and refresh keep them. */
export function ApplicationsPage() {
  const [params, setParams] = useSearchParams()
  const query = params.toString()
  const { data, error, loading, reload } = useLoad(() => applicationsApi.list(new URLSearchParams(query)), [query])
  const cvVersions = useLoad(cvVersionsApi.list, []).data ?? []

  const filtered = FILTERS.some((name) => params.has(name))
  const sort = `${params.get('sort') ?? 'updated'}.${params.get('dir') ?? 'desc'}`

  const change = (values: Record<string, string>, replace = false) =>
    setParams(
      (current) => {
        const next = new URLSearchParams(current)
        next.delete('page')
        for (const [name, value] of Object.entries(values)) {
          if (value) next.set(name, value)
          else next.delete(name)
        }
        return next
      },
      { replace },
    )

  const goTo = (page: number) =>
    setParams((current) => {
      const next = new URLSearchParams(current)
      next.set('page', String(page))
      return next
    })

  const filter = (name: string, label: string, empty: string, options: readonly Option[]) => (
    <SelectField
      hideLabel
      name={name}
      label={label}
      empty={empty}
      options={options}
      value={params.get(name) ?? ''}
      onChange={(e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => change({ [name]: e.target.value })}
      sx={{ width: { xs: '100%', md: 'auto' }, maxWidth: { md: 156 } }}
    />
  )

  return (
    <Page title="Applications">
      <Box sx={{ display: { xs: 'grid', md: 'flex' }, gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', flexWrap: 'wrap', gap: 1, pb: 2.5 }}>
        <SearchField value={params.get('q') ?? ''} onSearch={(q) => change({ q }, true)} />
        {filter('status', 'Status', 'Any status', sameOptions(STATUSES))}
        {filter('source', 'Source', 'Any source', optionsOf(SOURCE_LABELS))}
        {filter('jobType', 'Job type', 'Any type', optionsOf(JOB_TYPE_LABELS))}
        {filter('workModel', 'Work model', 'Any work model', optionsOf(WORK_MODEL_LABELS))}
        {filter('cvVersionId', 'CV version', 'Any CV', cvVersions.map((c) => [c.id, c.name]))}
        <SelectField
          hideLabel
          name="sort"
          label="Sort by"
          options={SORTS}
          value={sort}
          onChange={(e) => {
            const [by, dir] = e.target.value.split('.')
            change({ sort: by, dir })
          }}
          sx={{ width: { xs: '100%', md: 'auto' } }}
        />
        <ExportMenu query={params} rows={data?.total ?? 0} />
      </Box>

      {error && <LoadError message={error} onRetry={reload} />}
      {!data && loading && <Loading />}
      {data && !error && data.items.length === 0 && (filtered || data.total > 0 ? (
        <EmptyState
          title="No application matches these filters"
          action={
            <Button variant="outlined" color="inherit" onClick={() => setParams({})}>
              Clear filters
            </Button>
          }
        />
      ) : (
        <EmptyState
          title="No applications yet"
          text="Add a job you saved or one you already applied to."
          action={
            <Button component={RouterLink} to="/applications/new" variant="contained">
              Add application
            </Button>
          }
        />
      ))}
      {data && !error && data.items.length > 0 && (
        <>
          <Box sx={{ ...cardSx, px: { xs: 2.5, md: 3 }, py: 1 }}>
            <ApplicationTable items={data.items} />
            <ApplicationCards items={data.items} />
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minHeight: 44, mt: 1 }}>
            <Typography variant="body2" sx={{ flex: 1, color: 'muted' }}>
              {(data.page - 1) * data.pageSize + 1} to {(data.page - 1) * data.pageSize + data.items.length} of {data.total}
            </Typography>
            {data.total > data.pageSize && (
              <>
                <Button color="inherit" disabled={data.page === 1} onClick={() => goTo(data.page - 1)}>
                  Previous
                </Button>
                <Button color="inherit" disabled={data.page * data.pageSize >= data.total} onClick={() => goTo(data.page + 1)}>
                  Next
                </Button>
              </>
            )}
          </Box>
        </>
      )}
    </Page>
  )
}

/** Downloads what the list shows now, all pages together. */
function ExportMenu({ query, rows }: { query: URLSearchParams; rows: number }) {
  const toast = useToast()
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)

  const save = (type: 'xlsx' | 'csv') => {
    setAnchor(null)
    exportApi.download(type, query).catch((e: Error) => toast(e.message))
  }

  return (
    <>
      <Button
        variant="outlined"
        color="inherit"
        disabled={rows === 0}
        aria-haspopup="menu"
        aria-expanded={anchor !== null}
        endIcon={<Icon name="down" size={16} />}
        onClick={(e) => setAnchor(e.currentTarget)}
      >
        Export
      </Button>
      <Menu anchorEl={anchor} open={anchor !== null} onClose={() => setAnchor(null)}>
        <MenuItem onClick={() => save('xlsx')}>Excel, {plural(rows, 'row')}</MenuItem>
        <MenuItem onClick={() => save('csv')}>CSV, {plural(rows, 'row')}</MenuItem>
      </Menu>
    </>
  )
}

/** Searches a moment after the last key, not on every key. */
function SearchField({ value, onSearch }: { value: string; onSearch: (text: string) => void }) {
  const [text, setText] = useState(value)
  const [shown, setShown] = useState(value)

  // The address changed from outside, for example "Clear filters" or the back button.
  if (value !== shown) {
    setShown(value)
    if (value !== text.trim()) setText(value)
  }

  useEffect(() => {
    if (text.trim() === value) return
    const timer = setTimeout(() => onSearch(text.trim()), 300)
    return () => clearTimeout(timer)
  })

  return (
    <TextField
      type="search"
      placeholder="Search"
      value={text}
      onChange={(e) => setText(e.target.value)}
      slotProps={{ htmlInput: { 'aria-label': 'Search company, role, location or notes', maxLength: 200 } }}
      sx={{ gridColumn: '1 / -1', width: { xs: '100%', md: 'auto' }, flex: { md: '1 1 120px' } }}
    />
  )
}

const CompanyLink = ({ item }: { item: ApplicationListItem }) => (
  <>
    <Link component={RouterLink} to={`/applications/${item.id}`} underline="none" sx={{ fontWeight: 600, color: 'text.primary', '&:hover': { color: 'primary.main' } }}>
      {item.company}
    </Link>
    <Typography variant="body2" sx={{ mt: 0.25, color: 'muted' }}>
      {item.role}
    </Typography>
  </>
)

const ApplicationTable = ({ items }: { items: ApplicationListItem[] }) => (
  <Table sx={{ display: { xs: 'none', md: 'table' }, tableLayout: 'fixed' }}>
    <TableHead>
      <TableRow>
        <TableCell sx={{ width: '34%' }}>Company</TableCell>
        <TableCell sx={{ width: '15%' }}>Status</TableCell>
        <TableCell sx={{ width: '13%' }}>Source</TableCell>
        <TableCell sx={{ width: '12%' }}>Work model</TableCell>
        <TableCell sx={{ width: '13%' }}>Applied on</TableCell>
        <TableCell sx={{ width: '13%' }}>Deadline</TableCell>
      </TableRow>
    </TableHead>
    <TableBody>
      {items.map((item) => (
        <TableRow key={item.id}>
          <TableCell component="th" scope="row">
            <CompanyLink item={item} />
          </TableCell>
          <TableCell>
            <StatusLabel status={item.status} />
          </TableCell>
          <TableCell>{SOURCE_LABELS[item.source]}</TableCell>
          <TableCell>{item.workModel ? WORK_MODEL_LABELS[item.workModel] : '–'}</TableCell>
          <TableCell>{item.appliedOn ? formatDate(item.appliedOn) : '–'}</TableCell>
          <TableCell>{item.deadlineOn ? formatDate(item.deadlineOn) : '–'}</TableCell>
        </TableRow>
      ))}
    </TableBody>
  </Table>
)

const ApplicationCards = ({ items }: { items: ApplicationListItem[] }) => (
  <Box sx={{ display: { md: 'none' } }}>
    {items.map((item, index) => (
      <Box key={item.id} sx={{ display: 'flex', justifyContent: 'space-between', gap: 1.5, py: 1.75, borderTop: index ? 1 : 0, borderColor: 'divider' }}>
        <Box sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>
          <CompanyLink item={item} />
          <Typography variant="body2" sx={{ mt: 0.75, color: 'muted' }}>
            {SOURCE_LABELS[item.source]}, {item.appliedOn ? `applied ${formatDate(item.appliedOn)}` : 'not applied'}
          </Typography>
        </Box>
        <Typography variant="body2" component="span" sx={{ flex: 'none' }}>
          <StatusLabel status={item.status} />
        </Typography>
      </Box>
    ))}
  </Box>
)
