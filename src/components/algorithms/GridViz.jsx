// GridViz — 2D grid used by DP tables and matrix algorithms.
//
// Data model:
//   cells   — 2D array; each cell is a primitive (rendered as-is) or a
//             { value, state?, hint? } object.
//   rowLabels / colLabels — optional headers rendered along the top/left
//   highlight    — [{ row, col, kind }] overlay ring/pulse markers used
//                  to show "current" / "backtrack" / etc.
//   maxWidth     — cap in px (default 640)
//
// Use for: 0/1 Knapsack DP table, LCS, LIS backtrack, Floyd–Warshall
// dist matrix, prefix-sum tables.

import { useMemo } from 'react'

export const GRID_STATE_COLORS = {
  idle:      'bg-ink-1/[0.02]  border-line  text-ink-2',
  filled:    'bg-ink-1/[0.05]  border-line-strong  text-ink-1',
  computing: 'bg-amber-500/20  border-amber-400/70 text-[color-mix(in_srgb,theme(colors.accent.amber)_55%,rgb(var(--ink-1-c)))]',
  current:   'bg-fuchsia-500/25 border-fuchsia-400/80 text-[color-mix(in_srgb,theme(colors.accent.fuchsia)_55%,rgb(var(--ink-1-c)))]',
  chosen:    'bg-emerald-500/20 border-emerald-400/60 text-[color-mix(in_srgb,theme(colors.accent.emerald)_55%,rgb(var(--ink-1-c)))]',
  discarded: 'bg-rose-500/15   border-rose-400/40 text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))]',
  path:      'bg-cyan-500/20   border-cyan-400/60  text-[color-mix(in_srgb,theme(colors.accent.cyan)_55%,rgb(var(--ink-1-c)))]',
  frontier:  'bg-violet-500/20 border-violet-400/60 text-[color-mix(in_srgb,theme(colors.violet.400)_55%,rgb(var(--ink-1-c)))]',
}

function normalize(cell) {
  if (cell == null) return { value: '', state: 'idle', hint: null }
  if (typeof cell === 'object' && !Array.isArray(cell)) {
    return { value: cell.value ?? '', state: cell.state || 'idle', hint: cell.hint || null }
  }
  return { value: cell, state: 'idle', hint: null }
}

export default function GridViz({
  cells = [],
  rowLabels,
  colLabels,
  highlight = [],
  cellSize = 44,
  maxWidth = 640,
  title,
  legend,
  className = '',
  emptyLabel = 'Grid is empty — reset to start.',
}) {
  const rows = cells.length
  const cols = cells[0]?.length || 0
  const highlightMap = useMemo(() => {
    const m = new Map()
    for (const h of highlight || []) m.set(`${h.row}-${h.col}`, h.kind || 'ring')
    return m
  }, [highlight])

  const showRowHeader = !!rowLabels?.length
  const showColHeader = !!colLabels?.length
  const gridColsCount = cols + (showRowHeader ? 1 : 0)
  const templateCols = `${showRowHeader ? 'min-content ' : ''}repeat(${cols}, minmax(0, 1fr))`
  const computedWidth = Math.min(maxWidth, gridColsCount * cellSize + (showRowHeader ? 40 : 0))

  return (
    <div className={`luxe-card rounded-2xl border border-line bg-ink-1/[0.02] p-4 sm:p-5 ${className}`}>
      {(title || legend) && (
        <div className="flex items-center justify-between mb-3">
          {title && <p className="text-[11px] uppercase tracking-[0.2em] font-bold text-ink-1">{title}</p>}
          {legend && <div className="text-[10px] font-mono text-ink-3">{legend}</div>}
        </div>
      )}
      {rows === 0 ? (
        <p className="text-sm text-ink-3 italic py-6 text-center">{emptyLabel}</p>
      ) : (
        <div className="overflow-x-auto">
          <div
            className="grid gap-1 mx-auto"
            style={{ gridTemplateColumns: templateCols, width: computedWidth, maxWidth: '100%' }}
          >
            {showColHeader && (
              <>
                {showRowHeader && <div />}
                {colLabels.map((l, i) => (
                  <div
                    key={`ch-${i}`}
                    className="text-[10px] font-mono text-ink-3 text-center pb-1 uppercase tracking-wider"
                  >
                    {l}
                  </div>
                ))}
              </>
            )}
            {cells.map((row, r) => (
              <>
                {showRowHeader && (
                  <div key={`rh-${r}`} className="text-[10px] font-mono text-ink-3 text-right pr-2 flex items-center justify-end uppercase tracking-wider">
                    {rowLabels[r]}
                  </div>
                )}
                {row.map((raw, c) => {
                  const cell = normalize(raw)
                  const cls = GRID_STATE_COLORS[cell.state] || GRID_STATE_COLORS.idle
                  const hk = highlightMap.get(`${r}-${c}`)
                  const ring =
                    hk === 'ring' ? 'ring-2 ring-amber-400/70' :
                    hk === 'path' ? 'ring-2 ring-cyan-400/70' :
                    hk === 'pulse' ? 'ring-2 ring-fuchsia-400/70 animate-pulse' :
                    ''
                  return (
                    <div
                      key={`c-${r}-${c}`}
                      className={`rounded-md border font-mono text-[12px] font-semibold flex items-center justify-center transition-colors ${cls} ${ring}`}
                      style={{ minWidth: cellSize, minHeight: cellSize }}
                      title={cell.hint || undefined}
                    >
                      {cell.value === '' || cell.value === null ? (
                        <span className="text-ink-3">·</span>
                      ) : cell.value}
                    </div>
                  )
                })}
              </>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
