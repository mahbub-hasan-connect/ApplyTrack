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
import type { ApplicationList, ApplicationListItem, RoleArea } from '../api/types'
import { Icon } from '../components/Icon'
import { Page } from '../components/Page'
import { SelectField } from '../components/SelectField'
import { useToast } from '../components/Toast'
import { EmptyState, LoadError, Loading, StatusLabel } from '../components/ui'
import { formatDate, plural } from '../format'
import { JOB_TYPE_LABELS, ROLE_AREA_LABELS, SOURCE_LABELS, STATUSES, WORK_MODEL_LABELS, optionsOf, sameOptions, type Option } from '../labels'
import { useLoad } from '../useLoad'

const FILTERS = ['q', 'status', 'source', 'jobType', 'workModel', 'cvVersionId', 'roleArea']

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

  // On a phone the drop-down filters are behind a button, so the list keeps most of the screen.
  const [showFilters, setShowFilters] = useState(false)
  const onPhone = { xs: showFilters ? 'block' : 'none', md: 'block' }
  const chosen = FILTERS.filter((name) => name !== 'q' && name !== 'roleArea' && params.has(name)).length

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
      sx={{ display: onPhone, width: { xs: '100%', md: 'auto' }, maxWidth: { md: 156 } }}
    />
  )

  const tools = (
    <Box sx={{ display: 'grid', gap: 1 }}>
      <Box sx={{ display: { xs: 'grid', md: 'flex' }, gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 1 }}>
        <Box sx={{ gridColumn: '1 / -1', display: 'flex', gap: 1, flex: { md: '1 1 120px' }, minWidth: 0 }}>
          <SearchField value={params.get('q') ?? ''} onSearch={(q) => change({ q }, true)} />
          <Button variant="outlined" color="inherit" aria-expanded={showFilters} onClick={() => setShowFilters(!showFilters)} sx={{ display: { md: 'none' }, flex: 'none' }}>
            {chosen > 0 ? `Filters, ${chosen}` : 'Filters'}
          </Button>
        </Box>
        {filter('status', 'Status', 'Any status', sameOptions(STATUSES))}
        {filter('source', 'Source', 'Any source', optionsOf(SOURCE_LABELS))}
        {filter('jobType', 'Job type', 'Any type', optionsOf(JOB_TYPE_LABELS))}
        {filter('workModel', 'Work model', 'Any work model', optionsOf(WORK_MODEL_LABELS))}
        {filter('cvVersionId', 'CV version', 'Any CV', cvVersions.map((c) => [c.id, c.name]))}
      </Box>
      <Box sx={{ display: { xs: 'grid', md: 'flex' }, gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 1 }}>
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
          sx={{ display: onPhone, width: { xs: '100%', md: 'auto' }, flex: 'none' }}
        />
        <Box sx={{ display: onPhone, flex: 'none', '& > button': { width: '100%' } }}>
          <ExportMenu query={params} rows={data?.total ?? 0} />
        </Box>
        {data && <RoleAreaFilter counts={data.roleAreas} value={(params.get('roleArea') ?? '') as RoleArea | ''} onChange={(roleArea) => change({ roleArea })} />}
      </Box>
    </Box>
  )

  return (
    <Page title="Applications" tools={tools}>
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
          <ApplicationTable items={data.items} />
          <ApplicationCards items={data.items} />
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

/** One button per kind of work that the user has, with its count. More than fit in the row scroll sideways. */
function RoleAreaFilter({ counts, value, onChange }: { counts: ApplicationList['roleAreas']; value: RoleArea | ''; onChange: (area: RoleArea | '') => void }) {
  const all = counts.reduce((sum, { count }) => sum + count, 0)
  // The chosen kind stays in the row, also when the other filters leave nothing of it.
  const areas = value && !counts.some(({ area }) => area === value) ? [...counts, { area: value, count: 0 }] : counts
  const choices: [RoleArea | '', string, number][] = [['', 'All roles', all], ...areas.map(({ area, count }): [RoleArea, string, number] => [area, ROLE_AREA_LABELS[area], count])]

  return (
    <Box
      role="group"
      aria-label="Role type"
      sx={{ gridColumn: '1 / -1', flex: 1, minWidth: 0, minHeight: 44, mx: { xs: -2.5, md: 0 }, px: { xs: 2.5, md: 0.5 }, display: 'flex', alignItems: 'center', gap: 0.75, overflowX: 'auto', scrollbarWidth: 'thin' }}
    >
      {choices.map(([area, label, count]) => {
        const selected = area === value
        return (
          <Button
            key={area}
            color="inherit"
            aria-pressed={selected}
            onClick={() => onChange(area)}
            sx={{
              flex: 'none',
              height: 36,
              px: 1.5,
              gap: 0.75,
              borderRadius: 99,
              fontSize: 14,
              color: selected ? 'primary.contrastText' : 'text.secondary',
              bgcolor: selected ? 'primary.main' : 'raise',
              '&:hover': { bgcolor: selected ? 'primary.main' : 'divider' },
              '&:focus-visible': { outlineOffset: -4, outlineColor: selected ? 'currentColor' : undefined },
            }}
          >
            {label} <span>{count}</span>
          </Button>
        )
      })}
    </Box>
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
      sx={{ flex: 1, minWidth: 0 }}
    />
  )
}

const CompanyLink = ({ item }: { item: ApplicationListItem }) => (
  <>
    <Link component={RouterLink} to={`/applications/${item.id}`} underline="none" sx={{ fontWeight: 500, color: 'text.primary', '&:hover': { color: 'primary.main' } }}>
      {item.company}
    </Link>
    <Typography variant="body2" sx={{ mt: 0.25, color: 'muted' }}>
      {item.role}
    </Typography>
  </>
)

const ApplicationTable = ({ items }: { items: ApplicationListItem[] }) => (
  <Table sx={{ display: { xs: 'none', md: 'table' }, tableLayout: 'fixed', mt: -1.5 }}>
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
    {items.map((item) => (
      <Box key={item.id} sx={{ display: 'flex', justifyContent: 'space-between', gap: 1.5, py: 1.75, borderBottom: 1, borderColor: 'divider' }}>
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
