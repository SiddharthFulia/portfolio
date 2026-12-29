import { useState, useEffect, useRef } from 'react'
import { Modal, Pagination, InputNumber } from 'antd'
import { notice } from '../lib/notice'
import { DeleteOutlined, CheckOutlined, AppstoreOutlined, ReloadOutlined, CheckSquareOutlined } from '@ant-design/icons'
import useQueryState from '../hooks/useQueryState'
import EmptyState from './redesign/studio/EmptyState'
import { Button } from './ui'
import { Arrive, Roll } from './redesign/motion'

const PAGE_SIZE_OPTIONS = ['10', '20', '30', '50', '100']
const DEFAULT_PAGE_SIZE = 24

// Reusable page-size picker — antd's Pagination dropdown plus a Custom
// InputNumber (1..1000) for the times when the user wants to see all
// 243 items at once. Same component the Combine + Mesh libraries use,
// extracted here so the pattern stays consistent across every library.
function PageSizeStrip({ pageSize, setPageSize }) {
  const [draft, setDraft] = useState(pageSize)
  useEffect(() => { setDraft(pageSize) }, [pageSize])
  const apply = () => {
    const n = Math.max(1, Math.min(1000, parseInt(draft, 10) || pageSize))
    setPageSize(n)
  }
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="text-[10px] uppercase tracking-wider text-ink-3">Custom</span>
      <InputNumber size="small" min={1} max={1000} value={draft}
        onChange={setDraft} onPressEnter={apply}
        style={{ width: 80 }} />
      <button onClick={apply} aria-label="Apply page size"
        className="text-[10px] px-2 py-1 min-h-[32px] max-md:min-h-[44px] max-md:min-w-[44px] rounded border border-line hover:border-line-strong text-ink-2 inline-flex items-center justify-center">
        <CheckOutlined />
      </button>
    </span>
  )
}

// Cheap structural compare: same length, same id order, same status per item.
// Used so the library doesn't repaint card by card when polling returns the
// exact same data. Caller's `getId` would be ideal but happens BEFORE that
// runs, so we sniff common id fields (jobId / projectId / videoId / id).
function _itemKey(it) { return it?.jobId || it?.projectId || it?.videoId || it?.id || '' }
function sameList(a, b) {
  if (!a || !b) return false
  if (a.total !== b.total || a.page !== b.page) return false
  const ai = a.items || [], bi = b.items || []
  if (ai.length !== bi.length) return false
  for (let i = 0; i < ai.length; i++) {
    if (_itemKey(ai[i]) !== _itemKey(bi[i])) return false
    if ((ai[i]?.status || '') !== (bi[i]?.status || '')) return false
    if ((ai[i]?.outputUrl || '') !== (bi[i]?.outputUrl || '')) return false
  }
  return true
}

// Reusable library + bulk-delete component for Lip Sync / Audio / Cinema.
// Same UX as the image-enhance library but lane-agnostic.
//
// Props:
//   refreshKey      — bump from parent to force a reload after a new submit
//   title           — section heading
//   listFn          — async ({ status, page, limit }) => { data: { items, total, pages, counts } }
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
  // Filter + page + size mirrored to URL so refresh keeps the user on
  // page 3 of failed lipsync jobs (or whatever they were looking at).
  // `sl` (studio library) prefix avoids collisions with parent state.
  const [filter, setFilter]     = useQueryState('slFilter', 'completed')
  const [page, setPage]         = useQueryState('slPage',   1, { parse: Number })
  const [pageSize, setPageSize] = useQueryState('slSize',   DEFAULT_PAGE_SIZE, { parse: Number })
  const [data, setData] = useState({ items: [], total: 0, pages: 1 })
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [selectMode, setSelectMode] = useState(false)
  const [selected, setSelected] = useState(() => new Set())
  const [bulkBusy, setBulkBusy] = useState(false)
  const [internalReload, setInternalReload] = useState(0)
  const asked = `${filter}|${page}|${pageSize}`
  const [answered, setAnswered] = useState(asked)

  // Keep listFn out of the effect's dep array — parents (LipSync, Audio, Cinema)
  // pass an inline arrow fn, so its reference flips every render. While a job
  // polls every 2s, the parent re-renders → new listFn ref → refetch → skeleton
  // → cards flicker even though nothing changed. Mirror listFn in a ref so the
  // effect always calls the latest fn but the effect itself only re-runs on
  // intentional triggers (filter, page, refreshKey, internalReload).
  const listFnRef = useRef(listFn)
  useEffect(() => { listFnRef.current = listFn }, [listFn])

  useEffect(() => { setSelected(new Set()) }, [filter, refreshKey])
  useEffect(() => { if (!selectMode) setSelected(new Set()) }, [selectMode])

  useEffect(() => {
    let cancelled = false
    // Only show the skeleton on the very first fetch (when no items yet).
    // Subsequent silent refetches keep existing cards on screen and just swap
    // them when the data actually differs — no flash, no flicker.
    setLoading(prev => (data.items.length === 0 ? true : prev))
    listFnRef.current({ status: filter, page, limit: pageSize }).then(({ data: result, error }) => {
      if (cancelled) return
      setLoadError(result ? '' : error || 'No answer from the server')
      if (result) {
        // Shallow-diff: if the items array is logically identical (same ids in
        // same order with same status), keep the existing reference so React
        // skips re-rendering child cards. Cuts unnecessary repaints on every
        // 2-second poll tick.
        setData(prev => sameList(prev, result) ? prev : result)
      }
      setLoading(false)
      setAnswered(`${filter}|${page}|${pageSize}`)
    })
    return () => { cancelled = true }
  }, [filter, page, pageSize, refreshKey, internalReload])

  const toggleSelect = (id) => {
    setSelected(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id); else next.add(id)
      return next
    })
  }
  const selectAllOnPage = () => setSelected(new Set(data.items.map(getId)))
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
        setInternalReload(n => n + 1)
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
        const { data: result, error: err } = await bulkFn('delete', ids)
        setBulkBusy(false)
        if (err) { notice.error(`Failed: ${err}`); return }
        notice.success(`Deleted ${result?.affected ?? ids.length}`)
        setSelected(new Set())
        setSelectMode(false)
        setInternalReload(n => n + 1)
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
          <span className="text-[10px] font-mono text-ink-3">(<Roll quiet value={data.total} />)</span>
        </h2>
        <div className="flex items-center gap-2 flex-wrap">
          <button onClick={() => setInternalReload(n => n + 1)}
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
              <button onClick={selectAllOnPage}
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
              <button key={v} aria-pressed={active} onClick={() => { setFilter(v); setPage(1) }}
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

      {loadError && !loading && data.items.length > 0 && (
        <p role="status" className="mb-3 flex items-center gap-3 flex-wrap text-xs text-ink-2">
          Couldn't refresh the list: {loadError}
          <Button size="small" className="max-md:!min-h-[44px]" onClick={() => setInternalReload(n => n + 1)}>Try again</Button>
        </p>
      )}

      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {[1,2,3,4,5,6,7,8].map(i => (
            <div key={i} className="aspect-video rounded-xl bg-surface-1/40 motion-safe:animate-pulse" />
          ))}
        </div>
      ) : loadError && data.items.length === 0 ? (
        <EmptyState icon={<AppstoreOutlined />} title="Couldn't load the library" hint={loadError}
          action={<Button size="large" onClick={() => { setLoading(true); setInternalReload(n => n + 1) }}>Try again</Button>} />
      ) : data.items.length === 0 ? (
        <EmptyState
          icon={<AppstoreOutlined />}
          title={filter === 'all' || filter === 'completed' ? 'The library is empty — for now' : `Nothing ${filter} right now`}
          hint={filter === 'failed'
            ? 'Good news: no failures on record. Jobs that error out land here with their worker transcript.'
            : 'Kick off a generation above — finished jobs appear here with thumbnails, status and timestamps, and survive refreshes.'}
          example={filter === 'failed' || filter === 'processing' || filter === 'queued' ? undefined : 'Try: "a slow dolly through a neon market at dusk"'}
        />
      ) : (
        <Arrive how="photo" watch={data.items}>
        <div data-mo-wait={answered !== asked} className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {data.items.map(it => {
            const id = getId(it)
            return renderCard(it, {
              selectMode,
              checked: selected.has(id),
              onToggleSelect: () => toggleSelect(id),
              onDelete: () => askDelete(it),
            })
          })}
        </div>
        </Arrive>
      )}

      {/* Sticky-bottom delete bar removed — the inline "Delete N" button
          on the header row (right next to Select) is the only delete
          control now. The floating bar was duplicating it AND making the
          user scroll past every card to reach it. */}

      {/* Pagination + custom page-size strip — same pattern Combine and
          Mesh libraries use. Lets the user blow through hundreds of past
          items without overloading the BE per request. */}
      {data.total > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 mt-4 pt-3 border-t border-line">
          <Pagination
            current={page}
            pageSize={pageSize}
            total={data.total}
            showSizeChanger
            pageSizeOptions={PAGE_SIZE_OPTIONS}
            size="small"
            showQuickJumper
            showTotal={(t, [a, b]) => `${a}-${b} of ${t.toLocaleString()}`}
            onChange={(p, s) => { setPage(p); if (s !== pageSize) setPageSize(s) }}
            onShowSizeChange={(_p, s) => { setPageSize(s); setPage(1) }}
          />
          <PageSizeStrip pageSize={pageSize} setPageSize={(n) => { setPageSize(n); setPage(1) }} />
        </div>
      )}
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
