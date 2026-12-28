import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import ButtonBase from '@mui/material/ButtonBase'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import Typography from '@mui/material/Typography'
import useMediaQuery from '@mui/material/useMediaQuery'
import { useState, type ChangeEvent, type ReactNode } from 'react'
import { Link as RouterLink, useSearchParams } from 'react-router-dom'
import { applicationsApi, cvVersionsApi, exportApi } from '../api/endpoints'
import type { ApplicationListItem, ApplicationStatus, RoleArea } from '../api/types'
import { ActionsMenu } from '../components/ActionsMenu'
import { compactField, RoleAreaFilter, SearchField } from '../components/filters'
import { Icon } from '../components/Icon'
import { JobCard, type CardDate } from '../components/JobCard'
import { Page } from '../components/Page'
import { SelectField } from '../components/SelectField'
import { useToast } from '../components/Toast'
import { cardSx, CompanyMark, CoverLink, EmptyState, LoadError, Loading, StatusLabel, StatusPill, Switch } from '../components/ui'
import { useMoveStatus } from '../components/useMoveStatus'
import { formatPay, formatShort, isClose, localDate, plural } from '../format'
import { JOB_TYPE_LABELS, SOURCE_LABELS, STATUSES, WORK_MODEL_LABELS, optionsOf, sameOptions, type Option } from '../labels'
import { useLoad } from '../useLoad'

const FILTERS = ['q', 'status', 'source', 'jobType', 'workModel', 'cvVersionId', 'roleArea']

/** Each order as it reads in a sentence and in the list of a phone. */
const SORTS: Record<string, string> = {
  'added.desc': 'Newest first',
  'added.asc': 'Oldest first',
  'updated.desc': 'Last changed first',
  'updated.asc': 'First changed first',
  'applied.desc': 'Last applied first',
  'applied.asc': 'First applied first',
  'deadline.asc': 'Nearest deadline first',
  'deadline.desc': 'Latest deadline first',
  'salary.desc': 'Highest salary first',
  'salary.asc': 'Lowest salary first',
  'company.asc': 'Company A to Z',
  'company.desc': 'Company Z to A',
  'role.asc': 'Role A to Z',
  'role.desc': 'Role Z to A',
  'status.asc': 'By status',
  'status.desc': 'By status, last one first',
}

const VIEWS = [
  ['list', 'List', 'applications'],
  ['grid', 'Grid', 'grid'],
] as const

const HIDDEN_COLUMNS_KEY = 'applytrack.hiddenColumns'

/** All applications with search, filters and sort. They live in the address, so back and refresh keep them. */
export function ApplicationsPage() {
  const [params, setParams] = useSearchParams()
  const view = params.get('view') === 'grid' ? 'grid' : 'list'
  const [by, dir] = [params.get('sort') ?? 'added', params.get('dir') ?? 'desc']

  // What the server gets: everything in the address except how the page shows it.
  const request = new URLSearchParams(params)
  request.delete('view')
  request.set('sort', by)
  request.set('dir', dir)
  const query = request.toString()
  const { data, error, loading, reload } = useLoad(() => applicationsApi.list(new URLSearchParams(query)), [query])
  const cvVersions = useLoad(cvVersionsApi.list, []).data ?? []

  const { move, dialog } = useMoveStatus({ onChanged: () => void reload() })
  const [hidden, setHidden] = useHiddenColumns()
  const wide = useMediaQuery((theme) => theme.breakpoints.up('md'))

  // On a phone the drop-down filters are behind a button, so the list keeps most of the screen.
  const [showFilters, setShowFilters] = useState(false)
  const onPhone = { xs: showFilters ? 'block' : 'none', md: 'block' }
  const chosen = FILTERS.filter((name) => name !== 'q' && name !== 'roleArea' && params.has(name)).length
  const filtered = FILTERS.some((name) => params.has(name))

  const change = (values: Record<string, string>, replace = false) =>
    setParams(
      () => {
        // From the address itself: two quick changes would otherwise undo each other.
        const next = new URLSearchParams(window.location.search)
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

  const filter = (name: string, label: string, empty: string, options: readonly Option[], width: number) => (
    <SelectField
      hideLabel
      name={name}
      label={label}
      empty={empty}
      options={options}
      value={params.get(name) ?? ''}
      onChange={(e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => change({ [name]: e.target.value })}
      sx={{ ...compactField, display: onPhone, width: { xs: '100%', md: width }, flex: 'none' }}
    />
  )

  const tools = (
    <Box sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 1 }}>
      <Box sx={{ display: { xs: 'grid', md: 'flex' }, gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 1 }}>
        <Box sx={{ gridColumn: '1 / -1', display: 'flex', gap: 1, flex: { md: '1 1 120px' }, minWidth: 0 }}>
          <SearchField value={params.get('q') ?? ''} onSearch={(q) => change({ q }, true)} hint="Search role, company or notes" label="Search company, role, location or notes" />
          <Button variant="outlined" color="inherit" aria-expanded={showFilters} onClick={() => setShowFilters(!showFilters)} sx={{ display: { md: 'none' }, flex: 'none' }}>
            {chosen > 0 ? `Filters, ${chosen}` : 'Filters'}
          </Button>
        </Box>
        {filter('status', 'Status', 'Any status', sameOptions(STATUSES), 122)}
        {filter('source', 'Source', 'Any source', optionsOf(SOURCE_LABELS), 124)}
        {filter('jobType', 'Job type', 'Any type', optionsOf(JOB_TYPE_LABELS), 112)}
        {filter('workModel', 'Work model', 'Any work model', optionsOf(WORK_MODEL_LABELS), 152)}
        {filter('cvVersionId', 'CV version', 'Any CV', cvVersions.map((c) => [c.id, c.name]), 98)}
        <SelectField
          hideLabel
          name="sort"
          label="Sort by"
          options={optionsOf(SORTS)}
          value={`${by}.${dir}`}
          onChange={(e) => {
            const [sort, dir] = e.target.value.split('.')
            change({ sort, dir })
          }}
          // The table has sorting in its headings, the grid has no headings.
          sx={{ ...compactField, display: { xs: onPhone.xs, md: view === 'grid' ? 'block' : 'none' }, width: { xs: '100%', md: 152 }, flex: 'none' }}
        />
      </Box>
      <Box sx={{ display: { xs: 'grid', md: 'flex' }, alignItems: 'center', gap: 1 }}>
        <RoleAreaFilter counts={data?.roleAreas ?? []} value={(params.get('roleArea') ?? '') as RoleArea | ''} onChange={(roleArea) => change({ roleArea })} />
        <Box sx={{ display: { xs: onPhone.xs === 'none' ? 'none' : 'flex', md: 'flex' }, gap: 1, flex: 'none' }}>
          {wide && view === 'list' && <ColumnsMenu hidden={hidden} onChange={setHidden} />}
          <ExportMenu query={request} rows={data?.total ?? 0} />
          {wide && <Switch label="Show as" options={VIEWS} value={view} onChange={(next) => setParams((current) => withValue(current, 'view', next === 'grid' ? 'grid' : ''), { replace: true })} />}
        </Box>
      </Box>
    </Box>
  )

  const shared = { onMove: move, onDeleted: () => void reload() }

  return (
    <Page title="Applications" subtitle={data ? `${plural(data.total, 'job')}, ${lowerFirst(SORTS[`${by}.${dir}`] ?? '')}` : ' '} tools={tools}>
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
          {wide && view === 'list' ? (
            <ApplicationTable items={data.items} hidden={hidden} sort={by} dir={dir} onSort={(sort, dir) => change({ sort, dir })} {...shared} />
          ) : (
            <ApplicationGrid items={data.items} {...shared} />
          )}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minHeight: 44, mt: 1.5 }}>
            <Typography variant="body2" sx={{ flex: 1, color: 'muted' }}>
              {(data.page - 1) * data.pageSize + 1} to {(data.page - 1) * data.pageSize + data.items.length} of {data.total}
            </Typography>
            {data.total > data.pageSize && (
              <>
                <Button variant="outlined" size="small" color="inherit" disabled={data.page === 1} onClick={() => goTo(data.page - 1)}>
                  Previous
                </Button>
                <Button variant="outlined" size="small" color="inherit" disabled={data.page * data.pageSize >= data.total} onClick={() => goTo(data.page + 1)}>
                  Next
                </Button>
              </>
            )}
          </Box>
        </>
      )}
      {dialog}
    </Page>
  )
}

const lowerFirst = (text: string) => text.charAt(0).toLowerCase() + text.slice(1)

function withValue(params: URLSearchParams, name: string, value: string) {
  const next = new URLSearchParams(params)
  if (value) next.set(name, value)
  else next.delete(name)
  return next
}

interface ListProps {
  items: ApplicationListItem[]
  onMove: (item: ApplicationListItem, to: ApplicationStatus) => void
  onDeleted: () => void
}

const CLOSED: ApplicationStatus[] = ['Rejected', 'Withdrawn']

/** The deadline matters only until the application is sent. */
const deadlineIsClose = (item: ApplicationListItem) => item.status === 'Saved' && item.deadlineOn !== null && isClose(item.deadlineOn)

interface Column {
  id: string
  label: string
  /** The name of its order on the server, with the direction of the first click. Without it the heading is plain text. */
  sort?: readonly [by: string, dir: 'asc' | 'desc']
  width: number
  cell: (item: ApplicationListItem) => ReactNode
}

const dash = <Box component="span" sx={{ color: 'muted' }}>–</Box>

/** The columns after Role and Company. The last two start hidden. */
const COLUMNS: Column[] = [
  { id: 'status', label: 'Status', sort: ['status', 'asc'], width: 128, cell: (item) => <StatusPill status={item.status} /> },
  {
    id: 'salary',
    label: 'Salary / month',
    sort: ['salary', 'desc'],
    width: 140,
    cell: (item) => {
      const pay = formatPay(item.salaryMin, item.salaryMax, item.currency)
      return pay ? <Box component="span" sx={{ fontWeight: 600 }}>{pay}</Box> : <Box component="span" sx={{ color: 'muted' }}>Not given</Box>
    },
  },
  { id: 'added', label: 'Added', sort: ['added', 'desc'], width: 88, cell: (item) => formatShort(localDate(new Date(item.createdAtUtc))) },
  { id: 'applied', label: 'Applied', sort: ['applied', 'desc'], width: 88, cell: (item) => (item.appliedOn ? formatShort(item.appliedOn) : dash) },
  {
    id: 'deadline',
    label: 'Deadline',
    sort: ['deadline', 'asc'],
    width: 96,
    cell: (item) => (item.deadlineOn ? <Box component="span" sx={deadlineIsClose(item) ? { color: 'error.main', fontWeight: 600 } : {}}>{formatShort(item.deadlineOn)}</Box> : dash),
  },
  { id: 'source', label: 'Source', width: 130, cell: (item) => SOURCE_LABELS[item.source] },
  { id: 'cv', label: 'CV', width: 130, cell: (item) => item.cvVersionName ?? (item.hasOwnCv ? 'Own CV' : dash) },
]

/** The columns this person switched off. This browser remembers them. */
function useHiddenColumns() {
  const [hidden, setHidden] = useState<string[]>(() => (localStorage.getItem(HIDDEN_COLUMNS_KEY) ?? 'source,cv').split(','))
  const save = (next: string[]) => {
    localStorage.setItem(HIDDEN_COLUMNS_KEY, next.join(','))
    setHidden(next)
  }
  return [hidden, save] as const
}

function ColumnsMenu({ hidden, onChange }: { hidden: string[]; onChange: (hidden: string[]) => void }) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)
  return (
    <>
      <Button variant="outlined" color="inherit" aria-haspopup="menu" aria-expanded={anchor !== null} startIcon={<Icon name="columns" size={16} />} onClick={(e) => setAnchor(e.currentTarget)}>
        Columns
      </Button>
      <Menu anchorEl={anchor} open={anchor !== null} onClose={() => setAnchor(null)}>
        {COLUMNS.map(({ id, label }) => {
          const shown = !hidden.includes(id)
          return (
            <MenuItem key={id} role="menuitemcheckbox" aria-checked={shown} onClick={() => onChange(shown ? [...hidden, id] : hidden.filter((other) => other !== id))}>
              <Box component="span" sx={{ display: 'flex', color: 'primary.main', visibility: shown ? 'visible' : 'hidden' }}>
                <Icon name="check" size={17} />
              </Box>
              {label}
            </MenuItem>
          )
        })}
      </Menu>
    </>
  )
}

function ApplicationTable({ items, hidden, sort, dir, onSort, onMove, onDeleted }: ListProps & { hidden: string[]; sort: string; dir: string; onSort: (by: string, dir: string) => void }) {
  const columns = COLUMNS.filter(({ id }) => !hidden.includes(id))
  const width = columns.reduce((sum, column) => sum + column.width, 0) + 80
  const heading = (label: string, by: string, first: string) => <SortHeading label={label} by={by} first={first} sort={sort} dir={dir} onSort={onSort} />

  return (
    <Box sx={{ ...cardSx, overflowX: 'auto' }}>
      <Table sx={{ tableLayout: 'fixed', minWidth: width + 380 }}>
        <TableHead>
          <TableRow>
            {heading('Role', 'role', 'asc')}
            {heading('Company', 'company', 'asc')}
            {columns.map((column) =>
              column.sort ? (
                <SortHeading key={column.id} label={column.label} by={column.sort[0]} first={column.sort[1]} width={column.width} sort={sort} dir={dir} onSort={onSort} />
              ) : (
                <TableCell key={column.id} sx={{ width: column.width }}>
                  {column.label}
                </TableCell>
              ),
            )}
            <TableCell sx={{ width: 80 }}>Actions</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {items.map((item) => (
            <TableRow key={item.id} sx={{ position: 'relative', '&:hover': { bgcolor: 'side' }, '&:last-child > *': { borderBottom: 0 } }}>
              <TableCell component="th" scope="row">
                <CoverLink id={item.id}>{item.role}</CoverLink>
                <Box sx={{ fontSize: 13, lineHeight: '18px', fontWeight: 400, color: 'muted' }}>
                  {[item.workModel && WORK_MODEL_LABELS[item.workModel], item.jobType && JOB_TYPE_LABELS[item.jobType]].filter(Boolean).join(', ')}
                </Box>
              </TableCell>
              <TableCell>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.125 }}>
                  <CompanyMark company={item.company} />
                  <Box component="span" sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>
                    {item.company}
                  </Box>
                </Box>
              </TableCell>
              {columns.map((column) => (
                <TableCell key={column.id} sx={{ overflowWrap: 'anywhere' }}>
                  {column.cell(item)}
                </TableCell>
              ))}
              <TableCell align="center">
                <ActionsMenu item={item} onMove={(to) => onMove(item, to)} onDeleted={onDeleted} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Box>
  )
}

/** A heading that sorts. A second click turns the order around. */
function SortHeading({ label, by, first, width, sort, dir, onSort }: { label: string; by: string; first: string; width?: number; sort: string; dir: string; onSort: (by: string, dir: string) => void }) {
  const active = sort === by
  return (
    <TableCell aria-sort={active ? (dir === 'asc' ? 'ascending' : 'descending') : undefined} sx={{ width }}>
      <ButtonBase
        onClick={() => onSort(by, active ? (dir === 'asc' ? 'desc' : 'asc') : first)}
        sx={{ font: 'inherit', gap: 0.25, minHeight: 24, borderRadius: '5px', color: active ? 'tint.text' : 'inherit', '&:hover': { color: 'text.primary' } }}
      >
        {label}
        <Icon name={active ? (dir === 'asc' ? 'up' : 'down') : 'sort'} size={14} />
      </ButtonBase>
    </TableCell>
  )
}

const ApplicationGrid = ({ items, onMove, onDeleted }: ListProps) => (
  <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 230px), 1fr))', gap: 1.5 }}>
    {items.map((item) => (
      <JobCard key={item.id} job={item} date={dateOf(item)} aside={<StatusLabel status={item.status} />} onMove={(to) => onMove(item, to)} onDeleted={onDeleted} />
    ))}
  </Box>
)

function dateOf(item: ApplicationListItem): CardDate {
  if (item.appliedOn) return { icon: 'send', text: `Applied ${formatShort(item.appliedOn)}` }
  if (item.deadlineOn && !CLOSED.includes(item.status)) return { icon: 'clock', text: `Deadline ${formatShort(item.deadlineOn)}`, close: deadlineIsClose(item) }
  return { icon: 'clock', text: 'No deadline' }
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
        startIcon={<Icon name="download" size={16} />}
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
