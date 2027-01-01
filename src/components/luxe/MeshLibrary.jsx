// MeshLibrary — every model the 5090 has made, as a wall of the models
// themselves, filled while scrolling. A tile opens its model large (ModelRoom)
// with its words, its maker, the file and every setting it was made with.
//
// Jobs that still wait or run hang on the same wall and change by themselves:
// the server's events, and polling beside them, every 2 s while something is
// in flight and every 15 s otherwise. Nothing is asked while the tab is hidden.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Modal } from 'antd'
import { notice } from '../../lib/notice'
import { sseSupported, watchJobEvents, pollBeside } from '../../lib/jobWatcher'
import { listMeshJobs, deleteMeshJob } from '../../api/ai'
import notify from '../../utils/notify'
import useQueryState from '../../hooks/useQueryState'
import useWorkerStatus from '../../hooks/useWorkerStatus'
import CategoryRail from '../redesign/ui/CategoryRail'
import CountRoll from '../redesign/ui/CountRoll'
import { still as calm } from '../redesign/motion'
import { AutoLoad, Bone, Button, useAutoLoad } from '../ui'
import ModelTile from './ModelTile'
import ModelRoom from './ModelRoom'
import { BUST } from './MeshLook'
import { blockFor, forgetStill, openStudio, stillOf } from './modelStills'
import { isLive, waitsFor } from './modelWords'
import '../../styles/scene3d.css'
import '../../styles/wall.css'

const PAGE_SIZE = 20
const STATUSES = [
  { key: 'all', label: 'All', end: 'on the wall' },
  { key: 'completed', label: 'Ready', end: 'ready to turn' },
  { key: 'processing', label: 'Running', hue: 'var(--cat-eng)', end: 'being made', none: 'Nothing is being made right now' },
  { key: 'queued', label: 'Waiting', end: 'waiting', none: 'Nothing is waiting' },
  { key: 'failed', label: 'Failed', hue: 'var(--rose)', end: 'that failed', none: 'Nothing has failed' },
]
// Stands on the empty wall.
const EXAMPLE = { jobId: 'example-bust', glbUrl: BUST.url, bytes: 671000, prompt: 'a marble bust', status: 'completed' }

// Which model may turn: the one that is pointed at. A finger points at nothing,
// so there it is the one nearest the middle, once the page has come to rest.
function useTurning(host, count, on) {
  const [pointed, setPointed] = useState('')
  const [middle, setMiddle] = useState('')
  const [had, setHad] = useState('') // turned once already
  const onPoint = useCallback((id, yes) => setPointed((was) => (yes ? id : was === id ? '' : was)), [])
  const onTurned = useCallback((id) => setHad(id), [])
  useEffect(() => {
    if (!on || calm()) return undefined
    const finger = window.matchMedia('(hover: none)').matches
    const look = () => {
      const cells = [...(host.current?.querySelectorAll(':scope > [data-job]') || [])]
      const x = window.innerWidth / 2, y = window.innerHeight / 2
      let best = '', far = Infinity
      for (const el of finger ? cells : cells.slice(0, 1)) {
        const r = el.getBoundingClientRect()
        if (r.bottom < 60 || r.top > window.innerHeight - 60) continue
        const d = Math.hypot((r.left + r.right) / 2 - x, (r.top + r.bottom) / 2 - y)
        if (d < far) { far = d; best = el.dataset.job }
      }
      setMiddle(best)
    }
    let t = setTimeout(look, 500)
    const moved = () => { clearTimeout(t); t = setTimeout(look, 180) }
    window.addEventListener('scroll', moved, { passive: true })
    return () => { clearTimeout(t); window.removeEventListener('scroll', moved) }
  }, [host, count, on])
  const how = (id) => (!on || calm() ? '' : pointed ? (pointed === id ? 'on' : '') : middle === id && had !== id ? 'once' : '')
  return { how, onPoint, onTurned }
}

function Empty({ studio, onMake }) {
  return (
    <div className="wall-empty">
      <ul className="wall-one"><ModelTile row={EXAMPLE} studio={studio} turning={calm() ? '' : 'on'} onOpen={onMake} onPoint={() => {}} /></ul>
      <div>
        <h2>The wall is still <em className="serif-accent">empty</em></h2>
        <p>Describe one object, and my PC makes a model of it that you can turn around and keep.</p>
        <Button variant="primary" size="large" onClick={onMake}>Make the first one</Button>
      </div>
    </div>
  )
}

export default function MeshLibrary({ onPickRow, onMake, shown = true, refreshKey = 0 }) {
  // Status filter mirrored to URL so refresh keeps it. The prefix (libStatus)
  // avoids collisions with parent state on the same route (Dragon3D's `tab`, etc.).
  const [statusFilter, setStatusFilter] = useQueryState('libStatus', 'all', {
    allowed: ['all', 'queued', 'processing', 'completed', 'failed'],
  })
  // Consecutive refresh failures — one friendly message at 5 instead of
  // failing silently forever; resets on the next successful refresh.
  const failsRef = useRef(0)
  const feed = useAutoLoad({
    key: statusFilter, id: (r) => r.jobId, size: PAGE_SIZE, live: isLive, maxSize: 1000, again: refreshKey,
    load: async ({ page, limit }) => {
      const { data, error } = await listMeshJobs({ status: statusFilter, page, pageSize: limit })
      failsRef.current = error ? failsRef.current + 1 : 0
      if (failsRef.current === 5) notice.error("Can't reach the server. It is asked again by itself.")
      return error ? { error } : { items: Array.isArray(data?.items) ? data.items : [], total: Number(data?.total || 0) }
    },
  })
  const { items, refresh } = feed
  const load = useCallback(() => refresh({ quiet: true }), [refresh])

  // The renderer lives as long as the tab is open.
  const [studio, setStudio] = useState(null)
  useEffect(() => {
    if (!shown) return undefined
    const own = openStudio()
    setStudio(own)
    return () => { own.close(); setStudio(null) }
  }, [shown])

  // When SSE is available we also subscribe to each in-flight job's event
  // stream and refresh (debounced) on every event — so the fast interval
  // can relax from 2s → 15s; it stays only as a safety net.
  useEffect(() => {
    if (!shown) return undefined
    const live = items.filter(isLive)
    const anyLive = live.length > 0
    let pingId = null
    const ping = () => {
      if (pingId) clearTimeout(pingId)
      pingId = setTimeout(load, 300)
    }
    const subs = (anyLive && sseSupported())
      ? live.map(r => watchJobEvents(r.jobId, ping)).filter(Boolean)
      : []
    const stopPolling = pollBeside(subs, load, anyLive ? 2000 : 15000, 15000)
    return () => {
      stopPolling()
      if (pingId) clearTimeout(pingId)
      subs.forEach(stop => stop())
    }
  }, [items, load, shown])
  // Back on this tab: what happened meanwhile.
  const wasShown = useRef(shown)
  useEffect(() => {
    if (shown && !wasShown.current) load()
    wasShown.current = shown
  }, [shown, load])

  const { status: worker, pcOn } = useWorkerStatus(items.some((r) => r.status === 'queued') ? 'model3d' : '')
  const waits = useMemo(() => new Map(items.filter((r) => r.status === 'queued').map((r) => [r.jobId, waitsFor(r, items, worker, pcOn)])), [items, worker, pcOn])

  const [openId, setOpenId] = useState('')
  const open = shown && items.find((r) => r.jobId === openId)
  const close = useCallback(() => setOpenId(''), [])
  const { how, onPoint, onTurned } = useTurning(feed.host, items.length, shown && !open)

  const requestDelete = (row) => {
    Modal.confirm({
      title: `Delete this ${row.glbUrl ? 'model' : 'job'}?`,
      content: row.prompt,
      okText: 'Delete', okType: 'danger', okButtonProps: { danger: true },
      cancelText: 'Keep', focusable: { autoFocusButton: 'cancel' }, centered: true,
      onOk: async () => {
        const { error } = await deleteMeshJob(row.jobId)
        if (error) { notice.error(error); return }
        notify.success('Deleted')
        close()
        feed.remove(row.jobId)
        forgetStill(row.jobId)
      },
    })
  }

  const filter = STATUSES.find((s) => s.key === statusFilter) || STATUSES[0]
  const total = feed.old ? null : feed.total
  return (
    <section aria-label="Library">
      {!(total === 0 && statusFilter === 'all') && (
        <div className="mb-4 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <h2 className="wall-title">
            {total ? <><CountRoll value={total} /> {total === 1 ? 'model' : 'models'} </> : 'Models '}
            <em className="serif-accent">{filter.end}</em>
          </h2>
          <CategoryRail label="Which models" options={STATUSES} value={statusFilter} onChange={(s) => setStatusFilter(s)} className="min-w-0" />
        </div>
      )}

      <AutoLoad
        feed={feed} as="ul" how="photo" className="wall" first={9} unit={['model', 'models']}
        skeleton={<span className="wall-bones"><Bone className="h-4 w-2/3" /><Bone className="h-3 w-1/3" /></span>}
        empty={statusFilter === 'all'
          ? <Empty studio={studio} onMake={onMake} />
          : (
            <div className="mo-rise grid justify-items-center gap-4 py-16 text-center">
              <p className="text-[20px] font-semibold">{filter.none || 'No model is ready yet'}</p>
              <Button size="large" onClick={() => setStatusFilter('all')}>Show all models</Button>
            </div>
          )}
      >
        {items.map((row) => (
          <ModelTile key={row.jobId} row={row} studio={studio} turning={how(row.jobId)} waits={waits.get(row.jobId)}
            onOpen={setOpenId} onPoint={onPoint} onTurned={onTurned} />
        ))}
      </AutoLoad>

      {open && (
        <ModelRoom key={open.jobId} row={open} poster={(stillOf(open) || (!open.glbUrl && !open.imageUrl && stillOf(blockFor(open))))?.url} waits={waits.get(open.jobId)}
          onClose={close} onEdit={(row) => { close(); onPickRow?.(row) }} onDelete={requestDelete} />
      )}
    </section>
  )
}
