// The pieces all parts of the analysis are made of.
import { Component, useId, useRef, useState } from 'react'
import { Button } from '../../../components/ui'
import { ticksOf } from '../../stage/fmt.js'
import { useNear, useWidth } from './use.js'
import './analysis.css'

// A number and the word behind it stay on one line.
const together = (t) => t.replace(/(\d%?) (?=[a-zA-Zµ°²³/]+)/g, '$1\u00a0').replace(/\b(Group|Row|row|step) (?=\d)/g, '$1\u00a0').replace(/(\d) × (?=\d)/g, '$1\u00a0×\u00a0')
/** A sentence. Names of columns and classes that stand in “ ” are set apart by their weight; one with a comma keeps its marks. */
export function Say({ children, as: As = 'p', className = '' }) {
  if (!children) return null
  return <As className={className}>{together(String(children)).split(/(“[^”]*”)/).map((t, i) => (i % 2 ? <b key={i} className="mla-name">{t.includes(',') ? t : t.slice(1, -1)}</b> : t))}</As>
}

/** One question of the analysis: its words on the left, its picture on the right, one below the other where it is narrow. wide: the picture below the words. */
export function Chapter({ title, say, note, aside, wide = false, children }) {
  const id = useId()
  return (
    <section className="mla-ch" data-wide={wide || undefined} aria-labelledby={id}>
      <div className="mla-words">
        <h3 id={id} className="text-h3">{title}</h3>
        {say && <div aria-live="polite"><Say className="mla-say">{say}</Say></div>}
        {note && <Say className="ml-small">{note}</Say>}
        {aside}
      </div>
      {children && <div className="mla-pic">{children}</div>}
    </section>
  )
}
/** Around each chapter: when one breaks, only that one is missing. data-lost and the console say so, for the tests: a fault must not go unseen because the page lives on. */
export class Alone extends Component {
  state = { lost: false }
  static getDerivedStateFromError() { return { lost: true } }
  componentDidCatch(e) { console.error(`ml/analysis, ${this.props.name}:`, e) }
  render() { return this.state.lost ? <p className="ml-small mla-lost" role="status" data-lost={this.props.name}>This part could not be shown. The others still work.</p> : this.props.children }
}
/** A chapter that is worked out when it comes near the screen. Until then its heading keeps the place. */
export function Later({ title, high = 420, children }) {
  const ref = useRef(null), near = useNear(ref)
  return near ? children() : <section className="mla-ch" ref={ref} style={{ minHeight: high }}><h3 className="text-h3">{title}</h3></section>
}

/** Two or more lengths on one scale: the model against somebody who guesses. rows: [{ name, value, text, low?, high?, main? }], most: the end of the scale. */
export function Versus({ rows, most }) {
  const top = most ?? Math.max(...rows.map((r) => r.value), 0), at = (v) => (top > 0 ? `${Math.min(100, Math.max(0, (v / top) * 100))}%` : '0%')
  return (
    <dl className="mla-versus">
      {rows.map((r) => (
        <div key={r.name} data-main={r.main || undefined}>
          <dt><Say as="span">{r.name}</Say></dt>
          <dd><span className="mla-len"><i style={{ width: at(r.value) }} />{r.high > r.low && <em style={{ left: at(r.low), width: `calc(${at(r.high)} - ${at(r.low)})` }} />}</span><strong>{r.text}</strong></dd>
        </div>
      ))}
    </dl>
  )
}

/** Something is being worked out: how far it is, and a way to stop it. */
export function Working({ of: w, children, onStop }) {
  const share = w.now?.of ? w.now.done / w.now.of : 0
  return (
    <div className="mla-working" role="status">
      <span>{children}</span>
      <span className="mla-progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(share * 100)} aria-label={typeof children === 'string' ? children : 'Progress'}><i style={{ transform: `scaleX(${share})` }} /></span>
      {onStop && <Button variant="subtle" className="!min-h-[44px]" onClick={onStop}>Stop</Button>}
    </div>
  )
}
/** A plain table for the numbers behind a picture of our own. rows: lists of texts, the first one names the row. */
export function Numbers({ head, rows, label = 'The numbers of this picture' }) {
  return (
    <div className="mla-table" tabIndex={0} role="region" aria-label={label}>
      <table><thead><tr>{head.map((h, i) => <th key={i} scope="col">{h}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => (j ? <td key={j}>{c}</td> : <th key={j} scope="row">{c}</th>))}</tr>)}</tbody></table>
    </div>
  )
}
/** A button that opens the numbers of a picture, and the numbers. */
export function WithNumbers({ name, table, children }) {
  const [open, set] = useState(false)
  return <>{children}<Button variant="subtle" className="mla-more !min-h-[44px]" aria-expanded={open} onClick={() => set(!open)}>{open ? 'Hide the numbers' : 'Show the numbers'}<span className="sr-only"> of {name}</span></Button>{open && <Numbers {...table()} />}</>
}

/** The same, small and without words, beside a name. split: the counts of each class of the answer, drawn on top of each other. at: a share of the width to mark. */
export function Mini({ shape, split = null, tone = 'quiet', at = null, high = 28 }) {
  const list = split ?? [shape.counts], n = list[0].length, sum = Array.from({ length: n }, (_, i) => list.reduce((a, c) => a + c[i], 0)), top = Math.max(...sum) || 1, wide = 100 / n, gap = n > 30 ? 0 : 0.12 * wide
  return (
    <svg className="mla-mini" viewBox={`0 0 100 ${high}`} preserveAspectRatio="none" aria-hidden>
      {sum.map((s, i) => { let y = high; return list.map((c, g) => { const h = s && c[i] ? Math.max(split ? 0 : 1, (c[i] / top) * high) : 0; y -= h; return h ? <rect key={`${i}-${g}`} x={i * wide + gap / 2} width={wide - gap} y={y} height={h} style={{ fill: split ? `var(--ml-${'abcdefgh'[g % 8]})` : `var(--ml-${tone})` }} /> : null }) })}
      {at !== null && <line x1={at * 100} x2={at * 100} y1={0} y2={high} className="mla-mark" vectorEffect="non-scaling-stroke" />}
    </svg>
  )
}

/** Two groups on one scale, one upwards and one downwards, each as shares of its own rows. at: a place from 0 to 1 that counts now. */
export function Sides({ up, down = null, tones = ['main', 'quiet'], at = null, high = 44, inset = 0, lit = false }) {
  const share = (c) => { const s = c.reduce((a, v) => a + v, 0) || 1; return Array.from(c, (v) => v / s) }, a = share(up), b = down && share(down), n = a.length, top = Math.max(...a, ...(b ?? [0])) || 1, half = b ? 50 : 100, wide = 100 / n, gap = Math.min(0.16 * wide, 0.5)
  const bar = (v, i, side) => { const h = v ? Math.max(1.5, (v / top) * (half - 2)) : 0; return h ? <rect key={`${side}${i}`} x={i * wide + gap / 2} width={wide - gap} y={side ? half + 1 : half - h - (b ? 1 : 0)} height={h} style={{ fill: `var(--ml-${tones[side]})` }} opacity={lit && (i + 0.5) / n < at ? 0.4 : 1} /> : null }
  return (
    <div className="mla-sides" style={{ height: high, marginInline: inset }} aria-hidden>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none">{a.map((v, i) => bar(v, i, 0))}{b?.map((v, i) => bar(v, i, 1))}</svg>
      {at !== null && <i style={{ left: `${Math.min(100, Math.max(0, at * 100))}%` }} />}
    </div>
  )
}

/**
 * How values are spread, as columns side by side. shape: { edges, counts }.
 * line: [[x, y] …] a curve over it, y in rows. mark: an upright line at a value.
 */
export function Histogram({ shape, tone = 'main', high = 200, name = '', line = null, mark = null, words = '', total = null }) {
  const [box, w] = useWidth(), [over, set] = useState(-1), { edges, counts } = shape, top = Math.max(total ?? 0, ...counts, ...(line ?? []).map((p) => p[1])) || 1, n = counts.length
  const foot = name ? 42 : 24, left = 40, ph = high - foot - 10, pw = Math.max(1, w - left - 8), lo = edges[0], hi = edges[n], X = (v) => left + ((v - lo) / (hi - lo || 1)) * pw, Y = (v) => 10 + ph - (v / top) * ph
  const tx = ticksOf(lo, hi, Math.max(2, Math.round(pw / 80))), ty = ticksOf(0, top, 4), slot = pw / n, gap = Math.min(2, slot * 0.2)
  const point = (e) => { const r = e.currentTarget.getBoundingClientRect(), i = Math.floor(((e.clientX - r.left - left) / pw) * n); set(i >= 0 && i < n ? i : -1) }
  const write = (v) => ticksOf(lo, hi, 6).text.length && Math.abs(v) < 1e-12 ? '0' : Number(v.toPrecision(4)).toLocaleString('en-US')
  return (
    <div className="mla-hist" ref={box} style={{ height: high }}>
      {w > 0 && (
        <svg width={w} height={high} role="img" aria-label={words || `${name || 'Values'}: ${n} columns`} onPointerMove={point} onPointerLeave={() => set(-1)} style={{ color: `var(--ml-${tone})` }}>
          {ty.at.map((v, i) => <g key={v}><line x1={left} x2={left + pw} y1={Math.round(Y(v)) + 0.5} y2={Math.round(Y(v)) + 0.5} className="mla-hair" /><text x={left - 8} y={Y(v) + 4} textAnchor="end">{ty.text[i]}</text></g>)}
          {counts.map((c, i) => { const h = (c / top) * ph, x = left + i * slot + gap / 2, r = Math.min(4, (slot - gap) / 2, h); return c ? <path key={i} d={`M${x} ${10 + ph}v${r - h}q0 ${-r} ${r} ${-r}h${slot - gap - 2 * r}q${r} 0 ${r} ${r}v${h - r}z`} fill="currentColor" opacity={over < 0 || over === i ? 0.9 : 0.5} /> : null })}
          {line && <path d={`M${line.map(([x, y]) => `${X(x).toFixed(1)} ${Y(y).toFixed(1)}`).join('L')}`} className="mla-line" />}
          {mark !== null && <line x1={X(mark)} x2={X(mark)} y1={10} y2={10 + ph} className="mla-mark" />}
          {tx.at.map((v, i) => <text key={v} x={Math.min(w - 4, Math.max(left, X(v)))} y={10 + ph + 18} textAnchor="middle">{tx.text[i]}</text>)}
          {name && <text x={left + pw} y={high - 4} textAnchor="end">{name}</text>}
        </svg>
      )}
      {over >= 0 && <p className="mla-tip" style={{ left: `clamp(70px, ${left + (over + 0.5) * slot}px, calc(100% - 70px))` }}><b>{counts[over].toLocaleString('en-US')} {counts[over] === 1 ? 'row' : 'rows'}</b><span>{write(edges[over])} to {write(edges[over + 1])}</span></p>}
    </div>
  )
}
