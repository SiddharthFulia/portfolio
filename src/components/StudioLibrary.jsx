import { useState, useEffect } from 'react'
import { notice } from '../lib/notice'
import { useDialog } from './aiVideo/StudioTheme'
import { bulk } from '../lib/bulk'
import { DeleteOutlined, CheckOutlined, AppstoreOutlined, ReloadOutlined } from '@ant-design/icons'
import useQueryState from '../hooks/useQueryState'
import EmptyState from './redesign/studio/EmptyState'
import CategoryRail from './redesign/ui/CategoryRail'
import CountRoll from './redesign/ui/CountRoll'
import { AutoLoad, Bone, Button, useAutoLoad } from './ui'

const PAGE_SIZE = 24

// Reusable library + bulk-delete component for Lip Sync / Audio / Cinema.
// Same UX as the image-enhance library but lane-agnostic. The list fills itself
// while scrolling; a new job or a deleted row never throws away what is loaded.
//
// Props:
//   refreshKey      — bump from parent to force a reload after a new submit
//   title           — section heading
//   listFn          — async ({ status, page, limit }) => { data: { items, total } }
//   bulkFn          — async (action, ids) => { data, error }
//   getId           — (item) => string  (jobId / projectId)
//   renderCard      — (item, { selectMode, checked, onToggleSelect, onDelete }) => JSX
//   statuses        — list of status filter chips: [{ v, label, count }]; pass [] to skip
//   large           — bigger cards, three in a row instead of four
//   bulkAccent      — Tailwind hue for the sticky bulk toolbar ('emerald'/'fuchsia'/'amber')
export default function StudioLibrary({
  refreshKey, title, listFn, bulkFn, getId, renderCard,
  statuses = ['completed', 'processing', 'queued', 'failed', 'all'],
  bulkAccent = 'cyan', large = false,
}) {
  // The filter is mirrored to the URL so refresh keeps the user where they were.
  // `sl` (studio library) prefix avoids collisions with parent state.
  const [filter, setFilter] = useQueryState('slFilter', 'completed')
  const dialog = useDialog()
  const [selectMode, setSelectMode] = useState(false)
  const [selected, setSelected] = useState(() => new Set())
  const [bulkBusy, setBulkBusy] = useState(false)
  // Back from a project or job page finds the list where it was left.
  const feed = useAutoLoad({
    key: filter, id: getId, size: PAGE_SIZE, again: refreshKey, remember: `library ${title}`,
    load: async ({ page, limit }) => {
      const { data, error } = await listFn({ status: filter, page, limit })
      return data ? { items: data.items || [], total: data.total } : { error: error || 'No answer from the server' }
    },
  })
  const { items, refresh } = feed

  useEffect(() => { setSelected(new Set()) }, [filter, refreshKey])
  useEffect(() => { if (!selectMode) setSelected(new Set()) }, [selectMode])

  const toggleSelect = (id) => {
    setSelected(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id); else next.add(id)
      return next
    })
  }
  const selectAll = () => setSelected(new Set(items.map(getId)))
  const clearSelection = () => setSelected(new Set())

  const askDelete = (item) => {
    dialog.confirm({
      title: 'Delete this for good?',
      content: 'The file goes too. It can not be brought back.',
      okText: 'Delete', okButtonProps: { danger: true }, cancelText: 'Keep', centered: true,
      onOk: async () => {
        const { error: err } = await bulkFn('delete', [getId(item)])
        if (err) { notice.error(`Delete failed: ${err}`); return }
        notice.success('Deleted')
        feed.remove(getId(item))
      },
    })
  }

  const doBulkDelete = () => {
    const ids = Array.from(selected)
    if (!ids.length) { notice.warning('Select at least one item'); return }
    dialog.confirm({
      title: `Delete ${ids.length} for good?`,
      content: 'The files go too. They can not be brought back.',
      okText: 'Delete', okButtonProps: { danger: true }, cancelText: 'Cancel', centered: true,
      onOk: async () => {
        setBulkBusy(true)
        const { data: result, error: err, done } = await bulk(bulkFn, 'delete', ids)
        setBulkBusy(false)
        feed.remove(done)
        if (err) { notice.error(`Failed: ${err}`); return }
        notice.success(`Deleted ${result?.affected ?? ids.length}`)
        setSelected(new Set())
        setSelectMode(false)
      },
    })
  }

  const selCount = selected.size
  const accentClasses = {
    emerald: 'border-emerald-500/40 shadow-emerald-500/10',
    fuchsia: 'border-fuchsia-500/40 shadow-fuchsia-500/10',
    amber:   'border-amber-500/40 shadow-amber-500/10',
    cyan:    'border-cyan-500/40 shadow-cyan-500/10',
  }[bulkAccent] || 'border-cyan-500/40'

  return (
    <section className="mt-10">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <h2 className="flex items-baseline gap-3 text-2xl font-semibold tracking-tight text-ink-1">
          {title || 'Library'}
          <CountRoll value={feed.total ?? 0} className="text-lg font-normal text-ink-2" />
        </h2>
        <div className="flex flex-wrap items-center gap-2">
          {selectMode && (
            <>
              {selCount > 0 && <Button size="large" variant="danger" className="mo-from-right" loading={bulkBusy} onClick={doBulkDelete} icon={<DeleteOutlined />}>Delete {selCount}</Button>}
              <Button size="large" className="mo-from-right" onClick={selectAll} title="Everything loaded so far">All</Button>
              <Button size="large" variant="subtle" className="mo-from-right" onClick={clearSelection} disabled={!selCount}>None</Button>
            </>
          )}
          {!selectMode && <Button size="large" variant="subtle" onClick={() => refresh()} icon={<ReloadOutlined />}>Refresh</Button>}
          <Button size="large" onClick={() => setSelectMode(s => !s)}>{selectMode ? 'Done' : 'Select'}</Button>
        </div>
      </div>

      {statuses.length > 0 && (
        <CategoryRail
          small
          className="mb-4"
          label="Status"
          options={statuses.map(v => ({ key: v, label: v[0].toUpperCase() + v.slice(1), hue: v === 'failed' ? 'var(--rose)' : undefined }))}
          value={filter}
          onChange={(v) => setFilter(v)}
        />
      )}

      {feed.stale && items.length > 0 && (
        <p role="status" className="mb-3 flex items-center gap-3 flex-wrap text-[15px] text-ink-1">
          The list could not be refreshed: {feed.stale}
          <Button size="large" onClick={() => refresh()}>Try again</Button>
        </p>
      )}

      <AutoLoad
        feed={feed} how="photo" className={large ? 'grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3' : 'grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3'}
        skeleton={large ? <><Bone className="aspect-video w-full !rounded-[22px]" /><Bone className="mt-3 h-4 w-full" /><Bone className="mt-2.5 h-4 w-1/2" /></> : <Bone className="aspect-video w-full !rounded-none" />}
        empty={
          <EmptyState
            icon={<AppstoreOutlined />}
            title={filter === 'all' || filter === 'completed' ? 'Nothing here yet' : `Nothing ${filter}`}
            hint={filter === 'failed' ? 'Jobs that stop with an error are listed here.' : 'What you make shows up here and stays.'}
          />
        }
      >
          {items.map(it => {
            const id = getId(it)
            return renderCard(it, {
              selectMode,
              checked: selected.has(id),
              onToggleSelect: () => toggleSelect(id),
              onDelete: () => askDelete(it),
            })
          })}
      </AutoLoad>

      {/* Sticky-bottom delete bar removed — the inline "Delete N" button
          on the header row (right next to Select) is the only delete
          control now. The floating bar was duplicating it AND making the
          user scroll past every card to reach it. */}
    </section>
  )
}

// Tiny shared select-mode checkbox overlay — drop on top of any media card
export function SelectCheckbox({ checked, onToggle }) {
  return (
    <button onClick={(e) => { e.preventDefault(); e.stopPropagation(); onToggle?.() }}
      aria-label={checked ? 'Unselect' : 'Select'} aria-pressed={!!checked}
      className={`absolute top-1.5 right-1.5 w-7 h-7 max-md:w-11 max-md:h-11 rounded-md flex items-center justify-center text-xs font-bold transition-colors z-20 ${
        checked
          ? 'bg-accent text-accent-ink'
          : 'bg-bg/70 text-ink-2 border border-line-strong hover:bg-bg/90 hover:text-ink-1'
      }`}>
      {checked ? <CheckOutlined className="mo-pop text-[11px]" /> : ''}
    </button>
  )
}
