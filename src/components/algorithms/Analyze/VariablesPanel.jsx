// VariablesPanel — right rail of the Analyze tab. Renders the current
// frame's locals dictionary with a small type-aware chrome:
//   number/bool → fuchsia
//   string      → emerald
//   list/dict   → cyan, collapsed → click to expand
//   None/null   → grey italic
//
// Deltas: variables whose repr differs from the previous frame are
// highlighted amber for one render, so the eye tracks change.

import { useEffect, useMemo, useRef, useState } from 'react'
import { Button } from '../../ui'

const VALUE_KIND_RE = {
  bool: /^(True|False|true|false)$/,
  none: /^(None|null|undefined)$/,
  num:  /^-?\d+(\.\d+)?$/,
  str:  /^["'].*["']$/,
  list: /^\[.*\]$/,
  dict: /^\{.*\}$/,
}

function kindOf(repr) {
  if (!repr) return 'other'
  for (const [k, re] of Object.entries(VALUE_KIND_RE)) if (re.test(repr)) return k
  return 'other'
}

const KIND_COLOR = {
  bool:  'text-[color-mix(in_srgb,theme(colors.accent.fuchsia)_55%,rgb(var(--ink-1-c)))]',
  none:  'text-ink-2 italic',
  num:   'text-[color-mix(in_srgb,theme(colors.accent.fuchsia)_55%,rgb(var(--ink-1-c)))]',
  str:   'text-[color-mix(in_srgb,theme(colors.accent.emerald)_55%,rgb(var(--ink-1-c)))]',
  list:  'text-[color-mix(in_srgb,theme(colors.accent.cyan)_55%,rgb(var(--ink-1-c)))]',
  dict:  'text-[color-mix(in_srgb,theme(colors.accent.cyan)_55%,rgb(var(--ink-1-c)))]',
  other: 'text-ink-1',
}

function ValueChip({ repr, changed }) {
  const [expanded, setExpanded] = useState(false)
  const k = kindOf(repr)
  const long = repr && repr.length > 32
  const shown = expanded || !long ? repr : repr.slice(0, 30) + '…'
  const color = KIND_COLOR[k] || KIND_COLOR.other
  const cls = `w-full rounded-lg px-2 py-1 text-left font-mono text-sm transition-colors ${color} ${changed ? 'bg-accent/20' : 'bg-ink-1/[0.05]'}`
  const text = <span className="break-all">{shown || '·'}</span>
  if (!long) return <span className={`block ${cls}`}>{text}</span>
  return (
    <Button variant="bare" onClick={() => setExpanded(v => !v)} aria-expanded={expanded} title={expanded ? 'Shorten' : 'Show all of it'} className={`${cls} hover:bg-ink-1/[0.1]`}>
      {text}
    </Button>
  )
}

export default function VariablesPanel({
  locals = {},
  prevLocals = {},
  event = 'line',
  returnValue,
  exception,
  step = 0,
}) {
  const scrollRef = useRef(null)
  // Sort keys stably. Deltas (new + changed) float to the top; unchanged
  // vars sort alphabetically underneath.
  const rows = useMemo(() => {
    const keys = Object.keys(locals)
    return keys
      .map(k => ({
        key: k,
        repr: locals[k],
        changed: prevLocals[k] !== locals[k],
        isNew: !Object.hasOwn(prevLocals, k),
      }))
      .sort((a, b) => {
        if (a.changed !== b.changed) return a.changed ? -1 : 1
        return a.key.localeCompare(b.key)
      })
  }, [locals, prevLocals])

  // Scroll to top whenever the frame advances so the user sees the delta
  // rather than staying scrolled at the bottom of the last snapshot.
  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = 0
  }, [step])

  return (
    <div className="flex h-full flex-col rounded-2xl bg-ink-1/[0.035] p-4">
      <p className="flex items-baseline justify-between text-base font-semibold">
        Variables
        {event === 'call' && <span className="tone-eng text-sm font-medium">function starts</span>}
      </p>
      {event === 'return' && <p className="tone-game mt-2 break-all font-mono text-sm"><b className="font-medium">returns</b> {returnValue}</p>}
      {event === 'exception' && <p className="tone-rose mt-2 break-all font-mono text-sm"><b className="font-medium">error</b> {exception}</p>}

      <div ref={scrollRef} data-lenis-prevent className="mt-3 min-h-[8rem] flex-1 space-y-1.5 overflow-auto lg:max-h-[440px]">
        {rows.length === 0 ? (
          <p className="text-sm text-ink-2">None yet. Go on a step.</p>
        ) : (
          rows.map(r => (
            <div key={r.key} className="grid grid-cols-[minmax(0,0.6fr)_minmax(0,1fr)] items-start gap-3">
              <span className={`break-all pt-1 font-mono text-sm ${r.isNew ? 'font-medium text-accent' : 'text-ink-1'}`}>{r.key}</span>
              <ValueChip repr={r.repr} changed={r.changed} />
            </div>
          ))
        )}
      </div>
    </div>
  )
}
