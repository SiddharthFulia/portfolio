// Space Launches — upcoming rocket launches from The Space Devs' LL2
// API, proxied via /api/proxy/launches. Each card shows the mission,
// provider, rocket, pad, and a live T-minus countdown.
//
// Note: the BE proxy is hard-locked to the `upcoming` endpoint (see
// sid-be/services/nasa.js). Previous launches aren't reachable without
// a BE change, so this UI is upcoming-only.
//
// The list loads itself 50 at a time while scrolling. Launch Library allows 15
// calls an hour, so the pages come out of the server's cache.

import { useState, useMemo, useSyncExternalStore } from 'react'
import { Tag, Modal, Descriptions, Input, Select } from 'antd'
import { RocketOutlined, SearchOutlined, ClockCircleOutlined } from '@ant-design/icons'
import { AutoLoad, Bone, useAutoLoad } from '../ui'
import AnimatedCard from './AnimatedCard'
import { Roll } from '../redesign/motion'
import { fetchLaunches } from '../../api/nasa'

const STATUS_COLORS = { 1: 'green', 2: 'orange', 3: 'blue', 4: 'red', 5: 'purple', 6: 'cyan' }

const formatDate = (d) => {
  if (!d) return '—'
  return new Date(d).toLocaleDateString('en-US', {
    weekday: 'short', month: 'short', day: 'numeric', year: 'numeric',
    hour: '2-digit', minute: '2-digit', timeZoneName: 'short',
  })
}

// T-minus formatter: returns { text, isImminent } where imminent = <24h.
const countdownParts = (target, now) => {
  if (!target) return null
  const diff = new Date(target) - now
  if (diff < 0) return null
  const days = Math.floor(diff / 86400000)
  const hours = Math.floor((diff % 86400000) / 3600000)
  const mins  = Math.floor((diff % 3600000) / 60000)
  const secs  = Math.floor((diff % 60000) / 1000)
  return {
    days, hours, mins, secs,
    text: days > 0
      ? `T-${days}d ${hours}h ${String(mins).padStart(2, '0')}m`
      : `T-${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`,
    isImminent: days === 0,
  }
}

// One clock for every countdown. A card is only drawn again when its own text
// changes, which for most launches is once a minute.
const watching = new Set()
let clock = Date.now()
let timer = null
const everySecond = (fn) => {
  watching.add(fn)
  clock = Date.now()
  timer ??= setInterval(() => { clock = Date.now(); watching.forEach((f) => f()) }, 1000)
  return () => {
    watching.delete(fn)
    if (!watching.size) { clearInterval(timer); timer = null }
  }
}
const Countdown = ({ net, children }) => {
  useSyncExternalStore(everySecond, () => countdownParts(net, clock)?.text ?? '')
  return children(countdownParts(net, clock))
}

const PAGE = 50
const loadLaunches = async ({ page, signal }) => {
  const offset = (page - 1) * PAGE
  const { data, error } = await fetchLaunches(offset ? { limit: PAGE, offset } : { limit: PAGE }, { signal })
  if (!data?.results) return { error: error || 'No answer' }
  // A server that does not pass `offset` on answers with the first page again.
  const again = offset > 0 && !data.previous
  return { items: again ? [] : data.results, total: data.count, done: again || !data.next }
}

const SpaceLaunches = () => {
  const [selected, setSelected] = useState(null)
  const [search, setSearch] = useState('')
  const [provider, setProvider] = useState(null)
  const feed = useAutoLoad({ key: 'upcoming', load: loadLaunches, gap: 1500 })
  const launches = feed.items

  const providers = useMemo(() => {
    const names = new Set(launches.map(l => l.launch_service_provider?.name).filter(Boolean))
    return [...names].sort().map(n => ({ value: n, label: n }))
  }, [launches])

  const filtered = useMemo(() => {
    let list = launches
    if (search) {
      const q = search.toLowerCase()
      list = list.filter(l =>
        l.name?.toLowerCase().includes(q) ||
        l.mission?.name?.toLowerCase().includes(q) ||
        l.rocket?.configuration?.full_name?.toLowerCase().includes(q) ||
        l.launch_service_provider?.name?.toLowerCase().includes(q)
      )
    }
    if (provider) list = list.filter(l => l.launch_service_provider?.name === provider)
    return list
  }, [launches, search, provider])

  const imminentCount = filtered.filter(l => countdownParts(l.net, Date.now())?.isImminent).length

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <Input
          placeholder="Search rocket, mission, or provider..."
          prefix={<SearchOutlined className="text-ink-3" />}
          allowClear size="large"
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="flex-1"
        />
        <Select
          placeholder="All providers"
          allowClear size="large"
          value={provider}
          onChange={setProvider}
          options={providers}
          style={{ minWidth: 200 }}
        />
      </div>
      <p className="text-xs text-ink-3 -mt-3">
        Countdowns tick live. Cards flip to red once T-minus falls under 24 hours.
      </p>

      {/* Stats strip */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
        <span className="flex items-center gap-1.5 text-ink-2">
          <RocketOutlined className="tone-eng" />
          {feed.total == null ? <Bone className="h-3 w-20" /> : filtered === launches
            ? <><Roll quiet value={feed.total} /> upcoming</>
            : <><Roll quiet value={filtered.length} /> found in the first {launches.length} of {feed.total}</>}
        </span>
        {imminentCount > 0 && (
          <span className="flex items-center gap-1.5 tone-rose">
            <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
            {imminentCount} within 24h
          </span>
        )}
      </div>

      {/* List */}
      <AutoLoad
        feed={feed} rows={filtered} how="row" className="grid gap-3" first={5} unit={['launch', 'launches']}
        skeleton={
          <div className="flex h-36 sm:h-40">
            <Bone className="h-full w-28 !rounded-none sm:w-40" />
            <div className="min-w-0 flex-1 space-y-3 p-4">
              <Bone className="h-4 w-3/5" />
              <Bone className="h-3 w-1/3" />
              <Bone className="h-5 w-2/5" />
              <Bone className="h-3 w-1/2" />
            </div>
          </div>
        }
        empty={
          <div className="rounded-xl border border-white/5 bg-ink-1/[0.02] p-10 text-center">
            <p className="text-ink-2 text-sm">No launches match those filters.</p>
          </div>
        }
      >
            {filtered.map(l => (
              <Countdown key={l.id} net={l.net}>{(cd) => {
              const img = l.image?.image_url || (typeof l.image === 'string' ? l.image : null)
              return (
                <AnimatedCard tiltAmount={6} effect="fire" onClick={() => setSelected(l)}
                  className="cursor-pointer rounded-xl border border-white/5 bg-ink-1/[0.02] overflow-hidden hover:border-white/20 transition-colors">
                  <div className="flex">
                  {img && img.startsWith('http') && (
                    <img src={img} alt="" className="w-28 sm:w-40 h-28 sm:h-40 object-cover shrink-0" loading="lazy" />
                  )}
                  <div className="p-4 flex-1 min-w-0">
                    <div className="flex flex-col items-start justify-between gap-x-2 gap-y-1 mb-1 sm:flex-row">
                      <h3 className="text-ink-1 text-sm font-bold break-words leading-tight">{l.name}</h3>
                      {cd && (
                        <span className={`shrink-0 px-2 py-0.5 text-[10px] font-mono font-bold rounded ${
                          cd.isImminent ? 'bg-rose-500/20 tone-rose ring-1 ring-rose-500/30' : 'bg-cyan-500/15 tone-eng ring-1 ring-cyan-500/25'
                        }`}><Roll quiet value={cd.text} /></span>
                      )}
                    </div>
                    <p className="text-ink-3 text-xs mb-2">{l.launch_service_provider?.name || '—'}</p>
                    <div className="flex flex-wrap gap-1.5">
                      <Tag color={STATUS_COLORS[l.status?.id] || 'default'} className="text-[10px] m-0">{l.status?.name || 'Unknown'}</Tag>
                      {l.pad?.location?.name && <Tag className="text-[10px] m-0 max-w-full !whitespace-normal leading-snug">{l.pad.location.name}</Tag>}
                    </div>
                    <div className="text-ink-3 text-[10px] mt-2 flex items-center gap-1">
                      <ClockCircleOutlined /> {formatDate(l.net)}
                    </div>
                  </div>
                  </div>
                </AnimatedCard>
              )
              }}</Countdown>
            ))}
      </AutoLoad>

      {/* Detail modal */}
      <Modal
        open={!!selected}
        onCancel={() => setSelected(null)}
        footer={null}
        width={640}
        centered
        destroyOnClose
      >
        {selected && (
          <div>
            {(() => {
              const img = selected.image?.image_url || (typeof selected.image === 'string' ? selected.image : null)
              return img ? (
                <img src={img} alt="" className="w-full h-56 object-cover rounded-lg mb-4" />
              ) : null
            })()}
            <div className="flex items-start justify-between gap-3 mb-3">
              <h2 className="text-xl font-bold text-ink-1">{selected.name}</h2>
              <Countdown net={selected.net}>{(cd) => (
                cd ? (
                  <span className={`shrink-0 px-2 py-1 text-xs font-mono font-bold rounded ${
                    cd.isImminent ? 'bg-rose-500/20 tone-rose' : 'bg-cyan-500/15 tone-eng'
                  }`}><Roll quiet value={cd.text} /></span>
                ) : null
              )}</Countdown>
            </div>
            <Descriptions column={1} size="small" bordered>
              <Descriptions.Item label="Provider">{selected.launch_service_provider?.name || '—'}</Descriptions.Item>
              <Descriptions.Item label="Rocket">{selected.rocket?.configuration?.full_name || '—'}</Descriptions.Item>
              <Descriptions.Item label="Status">{selected.status?.name || '—'}</Descriptions.Item>
              <Descriptions.Item label="NET">{formatDate(selected.net)}</Descriptions.Item>
              <Descriptions.Item label="Pad">{selected.pad?.name || '—'}</Descriptions.Item>
              <Descriptions.Item label="Location">{selected.pad?.location?.name || '—'}</Descriptions.Item>
              {selected.mission && (
                <Descriptions.Item label="Mission">
                  {selected.mission.name}{selected.mission.type ? ` — ${selected.mission.type}` : ''}
                </Descriptions.Item>
              )}
            </Descriptions>
            {selected.mission?.description && (
              <p className="text-ink-2 text-sm mt-4 leading-relaxed">{selected.mission.description}</p>
            )}
          </div>
        )}
      </Modal>
    </div>
  )
}

export default SpaceLaunches
