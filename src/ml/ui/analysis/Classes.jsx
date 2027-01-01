// A model that names classes: where it mixes them up, where to draw the line, and whether its probabilities are honest.
import { useMemo, useState } from 'react'
import { Select } from 'antd'
import * as A from '../../core/analysis.js'
import { Button, Slider } from '../../../components/ui'
import { Mark } from '../../stage/marks.jsx'
import View from '../../stage/View.jsx'
import * as S from './say.js'
import { Chapter, Say, Sides } from './parts.jsx'

const tone = (i) => 'abcdefgh'[i % 8], big = (n) => n.toLocaleString('en-US'), EDGE = [-0.03, 1.03] // room for a dot in a corner

/** The table of mix-ups: rows are what is true, columns what the model said. It is a real table, so it needs no other one behind it. */
function Crossing({ c, names }) {
  const { k } = c, tight = k > 7, upright = tight && names.some((n) => String(n).split(/[\s-]/).some((w) => w.length > 4)), long = big(Math.max(...c.counts)).length, moves = tight || 149 + 3 * k + k * Math.min(56, long * 10 + 4) > 288 // as in analysis.css, on a page of 320 px
  return (
    <div className="mla-cross" data-tight={tight || undefined} data-upright={upright || undefined} data-mix={!tight || undefined} tabIndex={moves ? 0 : undefined} role={moves ? 'region' : undefined} aria-label={moves ? 'Table of mix-ups' : undefined}>
      <table style={{ '--k': k, '--long': long }}>
        <caption className="sr-only">Rows are the true classes, columns what the model said</caption>
        <thead>
          <tr><th scope="col"><span>Really</span><span>The model says</span></th>{names.map((n, j) => <th key={j} scope="col" title={n}><span>{n}</span></th>)}<th scope="col"><span>Found</span></th></tr>
        </thead>
        <tbody>
          {c.each.map((e, i) => (
            <tr key={i}>
              <th scope="row" title={names[i]}><Mark i={i} /><span>{names[i]}</span></th>
              {names.map((n, j) => { const v = c.counts[i * k + j], share = e.rows ? v / e.rows : 0; return <td key={j} data-right={i === j || undefined} data-none={!v || undefined} style={{ '--share': `${Math.round((v ? 10 + 62 * share : 0))}%` }} title={v && i !== j ? `${big(v)} of ${big(e.rows)} that are ${names[i]}, taken for ${n}` : undefined}>{big(v)}</td> })}
              <td data-sum>{e.rows ? S.percent(e.recall, 0) : '–'}</td>
            </tr>
          ))}
        </tbody>
        <tfoot><tr><th scope="row">Right when it says so</th>{c.each.map((e, j) => <td key={j} data-sum>{e.said ? S.percent(e.precision, 0) : '–'}</td>)}<td data-sum data-all>{S.percent(c.accuracy, 0)}</td></tr></tfoot>
      </table>
    </div>
  )
}
/** More classes than a table can show: the pairs that are mixed up most often. */
const Pairs = ({ c, names }) => {
  const most = c.pairs[0]?.count || 1
  return <dl className="mla-versus">{c.pairs.slice(0, 12).map((p) => <div key={`${p.real}-${p.said}`}><dt><b className="mla-name">{names[p.real]}</b> taken for <b className="mla-name">{names[p.said]}</b></dt><dd><span className="mla-len"><i style={{ width: `${(p.count / most) * 100}%` }} /></span><strong>{big(p.count)}</strong></dd></div>)}</dl>
}
export function Mixups({ f }) {
  return <Chapter title="Where it mixes things up" say={S.mixups(f.c, f)} note={S.classScores(f.c, f)}>{f.k > 20 ? <Pairs c={f.c} names={f.classes} /> : <Crossing c={f.c} names={f.classes} />}</Chapter>
}

/** One class against the rest, and the probability from which on the model says it. Everything below hangs on the one slider. */
export function Threshold({ f }) {
  const { at, k, classes } = f
  const [cls, setCls] = useState(f.focus), [cut, setCut] = useState(0.5)
  const { T, up, down, best, roc, pr } = useMemo(() => {
    const score = A.probabilityOf(at.P, k, cls), yes = Uint8Array.from(at.y, (v) => +(v === cls)), T = A.thresholds(yes, score), up = new Float64Array(25), down = new Float64Array(25)
    for (let i = 0; i < score.length; i++) (yes[i] ? up : down)[Math.min(24, Math.floor(score[i] * 25))]++
    const some = (x, y) => { const on = A.corners(x, y); return [on.map((i) => x[i]), on.map((i) => y[i])] }
    return { T, up, down, best: A.bestThreshold(T), roc: some(T.fpr, T.tpr), pr: some(T.recall, T.precision) }
  }, [at, k, cls])
  const now = A.atThreshold(T, cut), name = classes[cls], who = S.named(name), all = now.tp + now.fn, line = tone(cls)
  const views = useMemo(() => ({
    roc: { title: 'Found against false alarms', x: roc[0], lines: [{ label: 'Found', y: roc[1], tone: line }], diagonal: true, span: EDGE, range: EDGE, axes: { x: 'False alarms', y: 'Found' } },
    pr: { title: 'Right against found', x: pr[0], lines: [{ label: 'Right when it says so', y: pr[1], tone: line }, { label: 'Guessing', x: [0, 1], y: [T.base, T.base], tone: 'quiet', dash: true }], span: EDGE, range: EDGE, axes: { x: 'Found', y: 'Right when it says so' } },
  }), [roc, pr, line, T.base])
  const withMark = (v, x, y) => (Number.isFinite(x + y) ? { ...v, mark: [x, y] } : v)
  const marked = useMemo(() => [withMark(views.roc, now.fpr, now.recall), withMark(views.pr, now.recall, now.precision)], [views, now.fpr, now.recall, now.precision])
  const round = (v) => Math.min(1, Math.max(0, Math.round(v * 100) / 100))
  return (
    <Chapter wide title="Where to draw the line" say={`The model gives a probability, and above a limit it says ${who}. Move the limit: a low one misses less, a high one raises fewer false alarms.`}
      note={k > 2 ? `With ${k} classes the model itself names the one with the highest probability, which can be under 0.5. So the numbers here can differ a little from the table of mix-ups.` : null}
      aside={k > 2 && <label className="mla-pick"><span>One class against the rest</span><Select aria-label="The class that is looked at" value={cls} onChange={setCls} options={classes.map((c, i) => ({ value: i, label: c, disabled: !f.near.each[i].rows }))} /></label>}>
      <div className="mla-cut">
        <div className="mla-cut-main">
          <p className="mla-key"><span><i style={{ '--tone': `var(--ml-${line})` }} />Really {name}</span><span><i style={{ '--tone': 'var(--ml-quiet)' }} />All others</span></p>
          <Sides up={up} down={down} tones={[line, 'quiet']} at={cut} high={170} inset={10} lit />
          <Slider min={0} max={1} step={0.01} value={cut} onChange={setCut} aria-label={`Probability from which on the model says ${name}`} tooltip={{ open: false }} />
          <div className="mla-cut-now"><output className="ml-num">{cut.toFixed(2)}</output><span>
            <Button variant="subtle" className="!min-h-[44px]" disabled={cut === 0.5} onClick={() => setCut(0.5)}>Back to 0.5</Button>
            <Button variant="subtle" className="!min-h-[44px]" disabled={round(best) === cut} onClick={() => setCut(round(best))}>Best balance, {round(best).toFixed(2)}</Button></span></div>
        </div>
        <div className="mla-four" aria-live="polite">
          <Say className="mla-say">{S.atCut(now, name)}</Say>
          <table>
            <caption className="sr-only">What happens at this limit</caption>
            <thead><tr><td /><th scope="col">says {who}</th><th scope="col">says not</th></tr></thead>
            <tbody>
              <tr><th scope="row">is {who}</th><td data-good>{big(now.tp)}<small>found</small></td><td data-bad={now.fn > 0 || undefined}>{big(now.fn)}<small>missed</small></td></tr>
              <tr><th scope="row">is not</th><td data-bad={now.fp > 0 || undefined}>{big(now.fp)}<small>false alarms</small></td><td data-good>{big(now.tn)}<small>rightly not</small></td></tr>
            </tbody>
          </table>
          <dl className="mla-small-figures"><div><dt>Found</dt><dd>{all ? S.percent(now.recall, 0) : '–'}</dd></div><div><dt>Right when it says so</dt><dd>{now.tp + now.fp ? S.percent(now.precision, 0) : '–'}</dd></div><div><dt>F1</dt><dd>{S.percent(now.f1, 0)}</dd></div></dl>
        </div>
      </div>
      <div className="mla-halves">
        <div><View id="series" view={marked[0]} head high="auto" /><Say className="ml-small">{S.roc(T, name)}</Say></div>
        <div><View id="series" view={marked[1]} head high="auto" /><p className="ml-small">The dot is the limit from above. A line that stays high up to the right end finds many and is seldom wrong.</p></div>
      </div>
    </Chapter>
  )
}

export function Calibration({ f }) {
  const { at, k } = f
  const { q, luck, view } = useMemo(() => {
    const { p, right } = A.certainty(at.y, at.P, k), how = { bins: Math.min(10, Math.max(3, Math.floor(p.length / 25))), by: 'rows' }, q = A.calibrationOf(right, p, how), luck = q.n >= 30 ? A.calibrationLuck(p, q.error, how) : 1, lo = Math.floor((1 / k) * 10) / 10, x = q.bins.map((b) => b.mean)
    return { q, luck, view: { title: 'Promise and truth', x, lines: [{ label: 'How often it was right', y: q.bins.map((b) => b.share), tone: 'main' }, { label: 'One step', y: q.bins.map((b) => b.share), tone: 'main', dots: true, mute: true }, { label: 'Perfectly honest', x: [lo, 1], y: [lo, 1], tone: 'quiet', dash: true }], band: { low: q.bins.map((b) => b.low), high: q.bins.map((b) => b.high), tone: 'main' }, span: [lo, 1.02], range: [0, 1.03], axes: { x: 'How\u00a0sure it\u00a0was', y: 'Right' } } }
  }, [at, k])
  return <Chapter title="Can its probabilities be trusted?" say={S.calibration(q, luck)} note="On the dashed line 80% sure means right in 80 of 100 cases. The band shows where the truth can lie with the rows there are in each step."><View id="series" view={view} head high="auto" /></Chapter>
}
