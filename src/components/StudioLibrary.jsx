import { useState, useEffect } from 'react'
import { Modal } from 'antd'
import { notice } from '../lib/notice'
import { bulk } from '../lib/bulk'
import { DeleteOutlined, CheckOutlined, AppstoreOutlined, ReloadOutlined, CheckSquareOutlined } from '@ant-design/icons'
import useQueryState from '../hooks/useQueryState'
import EmptyState from './redesign/studio/EmptyState'
import { AutoLoad, Bone, Button, useAutoLoad } from './ui'
import { Roll } from './redesign/motion'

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
//   bulkAccent      — Tailwind hue for the sticky bulk toolbar ('emerald'/'fuchsia'/'amber')
export default function StudioLibrary({
  refreshKey, title, listFn, bulkFn, getId, renderCard,
  statuses = ['completed', 'processing', 'queued', 'failed', 'all'],
  bulkAccent = 'cyan',
}) {
  // The filter is mirrored to the URL so refresh keeps the user where they were.
  // `sl` (studio library) prefix avoids collisions with parent state.
  const [filter, setFilter] = useQueryState('slFilter', 'completed')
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
    Modal.confirm({
      title: 'Delete this item?',
      content: <p className="text-sm text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))] font-medium">⚠ Removes the row + Cloudinary asset. Can't be undone.</p>,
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
    Modal.confirm({
      title: `Delete ${ids.length} item${ids.length === 1 ? '' : 's'}?`,
      content: <p className="text-sm text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))] font-medium">⚠ Removes rows + Cloudinary assets. Can't be undone.</p>,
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
      <div className="flex items-center justify-between gap-2 flex-wrap mb-3">
        <h2 className="text-xs uppercase tracking-wider text-ink-3 flex items-center gap-2">
          <AppstoreOutlined /> {title || 'Library'}
          <span className="text-[10px] font-mono text-ink-3">(<Roll quiet value={feed.total ?? 0} />)</span>
        </h2>
        <div className="flex items-center gap-2 flex-wrap">
          <button onClick={() => refresh()}
            className="text-[10px] text-ink-3 hover:text-ink-2 px-2 py-1 min-h-[32px] max-md:min-h-[44px] rounded border border-line hover:border-line-strong flex items-center gap-1">
            <ReloadOutlined /> Refresh
          </button>
          <button onClick={() => setSelectMode(s => !s)}
            className={`flex items-center gap-1 px-3 py-1 min-h-[32px] max-md:min-h-[44px] text-[10px] rounded-full border transition-[background-color,color,border-color] ${
              selectMode
                ? 'bg-accent/15 text-accent border-accent/50'
                : 'bg-surface-1/60 text-ink-2 border-line hover:border-line-strong hover:text-ink-1'
            }`}>
            <CheckSquareOutlined /> {selectMode ? `Selecting (${selCount})` : 'Select'}
          </button>
          {selectMode && (
            <>
              <button onClick={selectAll} title="Everything loaded so far"
                className="mo-from-right px-2 py-1 min-h-[32px] max-md:min-h-[44px] max-md:min-w-[44px] text-[10px] rounded-full bg-surface-1/60 text-ink-2 border border-line hover:text-ink-1">
                All
              </button>
              <button onClick={clearSelection}
                className="mo-from-right px-2 py-1 min-h-[32px] max-md:min-h-[44px] max-md:min-w-[44px] text-[10px] rounded-full bg-surface-1/60 text-ink-2 border border-line hover:text-ink-1">
                Clear
              </button>
              {/* Inline Delete — same row as Select. The sticky-bottom version
                  forced the user to scroll past every card to reach it; this
                  one is always visible right where they clicked Select. */}
              {selCount > 0 && (
                <button onClick={doBulkDelete} disabled={bulkBusy}
                  title={`Delete ${selCount} selected`}
                  className="mo-from-right flex items-center gap-1 text-[10px] px-3 py-1 min-h-[32px] max-md:min-h-[44px] rounded-full bg-accent-rose/10 hover:bg-accent-rose/20 text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))] border border-accent-rose/40 font-semibold disabled:opacity-50 transition-colors">
                  <DeleteOutlined /> Delete {selCount}
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {statuses.length > 0 && (
        <div data-mo-tabs className="flex items-center gap-2 flex-wrap mb-3">
          {statuses.map(v => {
            const active = filter === v
            return (
              <button key={v} aria-pressed={active} onClick={() => setFilter(v)}
                className={`flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] max-md:min-h-[44px] text-[11px] rounded-lg border transition-colors ${
                  active
                    ? 'bg-accent/10 text-accent border-accent/40'
                    : 'bg-surface-2/60 hover:bg-surface-2 text-ink-2 border-transparent hover:border-line-strong'
                }`}>
                <span className="capitalize">{v}</span>
              </button>
            )
          })}
        </div>
      )}

      {feed.stale && items.length > 0 && (
        <p role="status" className="mb-3 flex items-center gap-3 flex-wrap text-xs text-ink-2">
          Couldn't refresh the list: {feed.stale}
          <Button size="small" className="max-md:!min-h-[44px]" onClick={() => refresh()}>Try again</Button>
        </p>
      )}

      <AutoLoad
        feed={feed} how="photo" className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3"
        skeleton={<Bone className="aspect-video w-full !rounded-none" />}
        empty={
          <EmptyState
            icon={<AppstoreOutlined />}
            title={filter === 'all' || filter === 'completed' ? 'The library is empty — for now' : `Nothing ${filter} right now`}
            hint={filter === 'failed'
              ? 'Good news: no failures on record. Jobs that error out land here with their worker transcript.'
              : 'Kick off a generation above — finished jobs appear here with thumbnails, status and timestamps, and survive refreshes.'}
            example={filter === 'failed' || filter === 'processing' || filter === 'queued' ? undefined : 'Try: "a slow dolly through a neon market at dusk"'}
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
