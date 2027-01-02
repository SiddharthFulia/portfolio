// Settings → Storage: what the disk of the server is full of. One bar with every
// group, largest first, and a list that says for each whether it can go. The server
// measures only when asked, because that takes minutes (services/admin/diskUsage.js
// there). `usage` is missing from an older server; then the bar shows used and free.
// `care` (care/useCleaning.jsx) puts what can be cleaned into the rows, null: nothing can.

import { useEffect, useId, useRef, useState } from 'react'
import { ChevronDown, RotateCw, ScanSearch } from 'lucide-react'
import { notice } from '../../lib/notice'
import { adminDiskMeasure } from '../../api/ai'
import { Button } from '../ui'
import { rowMark } from './care/unused'
import CleanLines from './care/Clean'
import HomeFolder from './care/HomeFolder'
import Hidden from './care/Hidden'
import Mark from './care/Mark'
import { hiddenSays, itemsOf, keepsOpen, leftOver } from './care/rules'

const ASK_MS = 3000
const FEW = 8                  // groups that always have a row
const NEWS = 100 * 1024 * 1024 // a difference worth a line

// Whose it is. Groups that need a look and what has no owner share the grey.
const KINDS = [
  { id: 'data',   name: 'Saved on the site', color: 'var(--disk-data)' },
  { id: 'app',    name: 'What the site runs on', color: 'var(--disk-app)' },
  { id: 'system', name: 'The server itself', color: 'var(--disk-system)' },
  { id: 'go',     name: 'Can be deleted', color: 'var(--disk-go)' },
  { id: 'look',   name: 'Not clear', color: 'rgb(var(--ink-3-c))' },
]
const COLORS = '[--disk-data:#d97706] [--disk-app:#d946ef] [--disk-system:#0284c7] [--disk-go:#10b981] '
  + '[[data-theme=light]_&]:[--disk-app:#c026d3] [[data-theme=light]_&]:[--disk-system:#0369a1] [[data-theme=light]_&]:[--disk-go:#059669]'
const kindOf = (g) => KINDS.find((k) => k.id === g.kind) || KINDS[4]

const percent = (part, all) => {
  const p = all ? (part / all) * 100 : 0
  return p > 0 && p < 0.1 ? 'under 0.1%' : `${p.toFixed(1)}%`
}
function ago(iso) {
  const min = Math.floor((Date.now() - Date.parse(iso)) / 60_000)
  if (!(min >= 1)) return 'just now'
  const [n, unit] = min < 60 ? [min, 'minute'] : min < 2880 ? [Math.round(min / 60), 'hour'] : [Math.round(min / 1440), 'day']
  return `${n} ${unit}${n === 1 ? '' : 's'} ago`
}

const Swatch = ({ color }) => <span aria-hidden className="mt-[5px] h-2.5 w-2.5 shrink-0 rounded-[3px]" style={{ background: color }} />
const Path = ({ children }) => <span className="font-mono text-[11px] [overflow-wrap:anywhere]">{children}</span>

function Group({ g, used, size, on, care }) {
  const items = care ? itemsOf(g.id, care.items) : [], names = !!care && g.id === 'home' // a list of names needs the whole width
  const mark = care?.advised ? rowMark(g, items) : null // what nobody uses, where the server says so
  return (
    <li className={`border-t border-line py-1 ${names ? 'lg:col-span-2' : ''}`}>
      <div className={`-mx-2 flex h-full gap-2.5 rounded-lg px-2 py-2 transition-colors ${on ? 'bg-ink-1/[0.06]' : ''}`}>
        <Swatch color={kindOf(g).color} />
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-3">
            <h3 className="min-w-0 text-sm font-medium text-ink-1 [overflow-wrap:anywhere]">{g.label}</h3>
            <p className="shrink-0 whitespace-nowrap text-right text-sm text-ink-1">
              {g.closed.length && g.sizeBytes < NEWS ? <span className="text-ink-2">not readable</span> : size(g.sizeBytes)}
              <span className="ml-2 inline-block min-w-[3.2em] text-xs text-ink-3">{percent(g.sizeBytes, used)}</span>
            </p>
          </div>
          {mark && <p className="ad-under"><Mark mark={mark} /></p>}
          <p className="mt-0.5 max-w-prose text-[13px] leading-snug text-ink-2">{g.note}</p>
          {g.parts.length > 0 ? (
            <ul className="mt-1.5 space-y-0.5 text-ink-3">
              {g.parts.map((p) => (
                <li key={p.path || 'others'} className="flex items-baseline justify-between gap-3">
                  {p.path ? <Path>{p.path}</Path> : <span className="text-[11px]">{p.count === 1 ? 'One large item' : `${p.count} large items`}{!care && (p.count === 1 ? ', its name is not shown' : ', their names are not shown')}</span>}<span className="shrink-0 whitespace-nowrap text-[11px]">{size(p.sizeBytes)}</span>
                </li>
              ))}
            </ul>
          ) : g.paths.length > 0 && <p className="mt-1 text-ink-3"><Path>{g.paths.join(', ')}</Path></p>}
          {items.length > 0 && <CleanLines items={items} care={care} alone over={mark?.verdict} />}
          {names && <HomeFolder ask={care.order} busy={care.busy} turn={care.turn} renewed={care.renewed} />}
        </div>
      </div>
    </li>
  )
}

export default function DiskUsage({ disk, usage, size, onAsk, care = null }) {
  const [on, setOn] = useState(null)
  const [all, setAll] = useState(false)
  const [asking, setAsking] = useState(false)
  const listId = useId()
  const result = usage?.result
  const busy = asking || !!usage?.startedAt

  const ask = useRef(onAsk); ask.current = onAsk
  useEffect(() => {
    if (!usage?.startedAt) return undefined
    const t = setInterval(() => ask.current(), ASK_MS)
    return () => clearInterval(t)
  }, [usage?.startedAt])

  const measure = async () => {
    setAsking(true)
    const { error } = await adminDiskMeasure(!!result)
    if (error) notice.error(`Not measured: ${error}`)
    await onAsk()
    setAsking(false)
  }

  const groups = result ? result.groups.filter((g) => g.sizeBytes > 0) : []
  const rows = groups.filter((g, i) => i < FEW || g.id === 'unassigned' || g.sizeBytes >= result.usedBytes / 100 || (care && keepsOpen(g.id, care.items)))
  const rest = groups.filter((g) => !rows.includes(g))
  const whole = result?.totalBytes || disk.totalBytes
  const share = (bytes) => `${(bytes / whole) * 100}%`
  const pointed = groups.find((g) => g.id === on)
  const kinds = KINDS.map((k) => ({ ...k, bytes: groups.reduce((sum, g) => sum + (kindOf(g).id === k.id ? g.sizeBytes : 0), 0) })).filter((k) => k.bytes)
  const news = result ? disk.usedBytes - result.usedBytes : 0
  const missing = result ? result.groups.filter((g) => !g.measured) : []
  const others = care ? leftOver(groups.map((g) => g.id), care.items) : []

  return (
    <div className={`space-y-4 ${COLORS}`}>
      <div>
        <div
          role="img"
          aria-label={result ? `${groups.map((g) => `${g.label} ${size(g.sizeBytes)}`).join(', ')}, free ${size(result.freeBytes)}` : `${percent(disk.usedBytes, whole)} of the disk is used`}
          className="flex h-5 w-full gap-[2px] overflow-hidden rounded-[5px] bg-ink-1/[0.07]"
          onPointerMove={(e) => setOn(e.target.dataset.group || null)}
          onPointerDown={(e) => setOn(e.target.dataset.group || null)}
          onPointerLeave={(e) => { if (e.pointerType === 'mouse') setOn(null) }}
        >
          {result
            ? groups.map((g) => <span key={g.id} data-group={g.id} className={`h-full min-w-[2px] transition-opacity ${on && on !== g.id ? 'opacity-40' : ''}`} style={{ width: share(g.sizeBytes), background: kindOf(g).color }} />)
            : <span className="h-full" style={{ width: share(disk.usedBytes), background: 'var(--disk-data)' }} />}
        </div>
        <p className="mt-2 min-h-5 text-xs text-ink-2">
          {pointed ? `${pointed.label}, ${size(pointed.sizeBytes)}` : `${percent(disk.usedBytes, disk.totalBytes)} used, ${size(disk.freeBytes)} free`}
        </p>
      </div>

      {result && (
        <ul className="grid gap-x-6 gap-y-1.5 text-[13px] sm:grid-cols-2 lg:grid-cols-3">
          {kinds.map((k) => (
            <li key={k.id} className="flex items-start gap-2">
              <Swatch color={k.color} />
              <span className="min-w-0 flex-1 text-ink-2">{k.name}</span>
              <span className="shrink-0 whitespace-nowrap text-ink-1">{size(k.bytes)}</span>
            </li>
          ))}
        </ul>
      )}

      {usage && (usage.supported ? (
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-line pt-3">
          <p className="min-w-0 flex-1 basis-52 text-[13px] text-ink-2" aria-live="polite">
            {busy ? 'Measuring the whole disk. This takes a few minutes, and you can leave the page meanwhile.'
              : usage.error || (result ? `Measured ${ago(result.measuredAt)}.` : 'What fills it is not known yet. Measure the disk to see it.')}
          </p>
          <Button size="large" variant={result ? 'secondary' : 'primary'} loading={busy} onClick={measure} icon={result ? <RotateCw size={16} /> : <ScanSearch size={16} />} className="!min-h-11">
            {busy ? 'Measuring' : result ? 'Measure again' : 'Measure the disk'}
          </Button>
        </div>
      ) : <p className="border-t border-line pt-3 text-[13px] text-ink-2">What fills the disk can only be measured on the Linux server.</p>)}

      {result && (
        <div>
          {Math.abs(news) >= NEWS && <p className="mb-1 text-[13px] text-ink-2">Since then {size(Math.abs(news))} {news > 0 ? 'more is used' : 'became free'}.</p>}
          {missing.length > 0 && <p className="mb-1 text-[13px] text-ink-2">The time was up before everything was measured. Not finished: {missing.map((g) => g.label).join(', ')}. Their room counts as not assigned.</p>}
          <ul id={listId} className="grid gap-x-10 [grid-auto-flow:dense] lg:grid-cols-2">
            {(all ? groups : rows).map((g) => <Group key={g.id} g={g} used={result.usedBytes} size={size} on={g.id === on} care={care} />)}
          </ul>
          {rest.length > 0 && (
            <Button variant="subtle" onClick={() => setAll(!all)} aria-expanded={all} aria-controls={listId} icon={<ChevronDown size={16} className={all ? 'rotate-180' : ''} />} className="!min-h-11 !px-0">
              {all ? rest.length === 1 ? 'Hide the small one' : 'Hide the small ones' : `${rest.length === 1 ? 'One small one,' : `${rest.length} small ones, together`} ${size(rest.reduce((sum, g) => sum + g.sizeBytes, 0))}`}
            </Button>
          )}
          {hiddenSays(care?.hidden) ? <Hidden hidden={care.hidden} /> : result.unreadableCount > 0 && (
            <details className="group border-t border-line text-[13px] text-ink-2">
              <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 [&::-webkit-details-marker]:hidden"><ChevronDown aria-hidden size={16} className="shrink-0 group-open:rotate-180" /><span>{result.unreadableCount === 1 ? 'One folder' : `${result.unreadableCount} folders`} the site may not read, counted as not assigned</span></summary>
              <ul className="space-y-0.5 pb-1 pl-6 text-ink-3">{result.unreadable.map((p) => <li key={p.path}>{p.inside > 0 && <span className="text-[11px]">{p.inside} inside </span>}<Path>{p.path}</Path></li>)}</ul>
            </details>
          )}
        </div>
      )}

      {others.length > 0 && (
        <div className="border-t border-line pt-3">
          <h3 className="text-sm font-medium text-ink-1">{result ? 'Also to clean' : 'What can be cleaned'}</h3>
          {!result && <p className="mt-0.5 text-[13px] text-ink-2">Once the disk is measured, each of them shows what it frees.</p>}
          <CleanLines items={others} care={care} />
        </div>
      )}
    </div>
  )
}
