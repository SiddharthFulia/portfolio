// What the engine did on its last search. One quiet line; the full set of
// numbers opens below it. Fields come with every best-move / analyze answer:
//   nodes     — positions searched
//   nps       — nodes per second
//   depth     — search depth reached
//   seldepth  — max selective depth (incl. extensions)
//   hashfull  — 0-1000 per-mille of the hash table currently used
//   elapsedMs — wall-clock time the request took

import { useState } from 'react'
import { ChevronDown } from 'lucide-react'

const DEFAULT_HASH_MB = 16   // the engine's own default (we don't override it)

const fmt = (n) => {
  if (n == null) return '–'
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`
  if (n >= 1_000) return `${(n / 1_000).toFixed(0)}K`
  return String(n)
}

export default function EnginePanel({ telemetry, where }) {
  const [open, setOpen] = useState(false)
  const rows = [
    ['Depth', telemetry?.depth ? `${telemetry.depth}${telemetry.seldepth ? ` / ${telemetry.seldepth}` : ''}` : '–'],
    ['Positions', fmt(telemetry?.nodes)],
    ['Per second', telemetry?.nps ? fmt(telemetry.nps) : '–'],
    ['Time', telemetry?.elapsedMs ? `${telemetry.elapsedMs} ms` : '–'],
    ['Memory', `${DEFAULT_HASH_MB} MB`],
    ['Memory used', telemetry?.hashfull != null ? `${(telemetry.hashfull / 10).toFixed(1)}%` : '–'],
  ]
  return (
    <div className="border-t border-line px-3 py-1">
      <button type="button" onClick={() => setOpen(o => !o)} aria-expanded={open}
        className="flex min-h-[32px] w-full items-center justify-between gap-2 text-left text-[12px] text-ink-2 transition-colors hover:text-ink-1 [@media(pointer:coarse)]:min-h-[44px]">
        <span className="truncate tabular-nums">
          {telemetry
            ? `Depth ${telemetry.depth ?? '–'}, ${fmt(telemetry.nodes)} positions read`
            : `Engine ${where}`}
        </span>
        <ChevronDown size={14} aria-hidden className={`shrink-0 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <dl className="gb-rise grid grid-cols-2 gap-x-4 gap-y-1 pb-2">
          {rows.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-2 text-[12px]">
              <dt className="text-ink-2">{k}</dt>
              <dd className="font-mono tabular-nums text-ink-1">{v}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  )
}
