// A model that makes fewer columns: where the rows lie in the new ones, how much each of them keeps, what it is made of, whether neighbours stay
// neighbours, and what a copy loses. The numbers come from the saved model, see fewer.js.
import { useMemo, useRef, useState } from 'react'
import { Select } from 'antd'
import { Button } from '../../../components/ui'
import { num } from '../../stage/fmt.js'
import { Mark } from '../../stage/marks.jsx'
import View from '../../stage/View.jsx'
import * as F from './fewer.js'
import { walks } from './open.js'
import * as S from './say.js'
import { Chapter, Say, WithNumbers, Working } from './parts.jsx'
import { useWork } from './use.js'

/** The model of a run that is only remembered is gone: said once, the same way, in each chapter. */
export const Gone = ({ title, w }) => <Chapter title={title} say="The trained model is no longer at hand, so this part stays empty. Train it once more to see it." aside={<Button className="mla-start !min-h-[44px]" onClick={w.start}>Try again</Button>} />
export const Busy = ({ w, children }) => (w.state === 'idle' ? <Button className="mla-start !min-h-[44px]" onClick={w.start}>Work it out</Button> : <Working of={w} onStop={w.stop}>{children}</Working>)

/** What the colours of a number mean, as the picture of the stage mixes them: one colour that grows, or two that meet at 0. */
function Scale({ v, name }) {
  let lo = Infinity, hi = -Infinity
  for (const e of v) if (Number.isFinite(e)) { if (e < lo) lo = e; if (e > hi) hi = e }
  if (!(hi > lo)) return null
  const most = Math.max(-lo, hi), side = (e, tone) => `color-mix(in srgb, var(--ml-${tone}) ${Math.round((Math.abs(e) / most) ** 0.85 * 100)}%, var(--mla-zero))`
  const fill = lo < 0 && hi > 0 ? `linear-gradient(90deg, ${side(lo, 'cool')}, var(--mla-zero) ${(-lo / (hi - lo)) * 100}%, ${side(hi, 'warm')})` : undefined
  return <p className="mla-key"><span>{S.bare(name)}</span><span>{S.value(lo, name)}<i data-scale style={fill && { background: fill }} />{S.value(hi, name)}</span></p>
}

const mapView = (m, { name, marks, v }, axes) => ({ title: `Coloured by ${S.bare(name)}`, points: { x: m.places.on.filter((_, i) => !(i % 2)), y: m.places.on.filter((_, i) => i % 2), ...(marks ? { c: marks.c } : { v }) }, ...(marks?.none ? { none: marks.none } : {}), axes: { x: axes[0], y: m.places.k > 1 ? axes[1] : '' } })
/** The names of the classes as buttons: one that is pressed, or only pointed at, lifts its rows out of the others. list: the classes in the picture by number. */
function Names({ marks, list, held, onHeld, onOver, name }) {
  const freed = useRef(null) // the one that was just released stays down until the mouse has left it
  const press = (c) => { const was = held.includes(c); freed.current = was ? c : null; if (was) onOver(null); onHeld(was ? held.filter((e) => e !== c) : [...held, c]) }
  // A page that scrolls under a resting mouse points at nothing: only a mouse that moves does.
  const point = (e, c) => { if (e.pointerType === 'mouse' && (e.movementX || e.movementY) && freed.current !== c) onOver(c) }
  return (
    <div className="mla-names" role="group" aria-label={`Lift rows out by ${name}`}>
      {list.map((c) => (
        <Button key={c} variant="bare" aria-pressed={held.includes(c)} onClick={() => press(c)} onPointerMove={(e) => point(e, c)} onPointerLeave={() => { freed.current = null; onOver(null) }}
          onFocus={(e) => e.target.matches(':focus-visible') && onOver(c)} onBlur={() => onOver(null)}><Mark i={c} /><span>{marks.classes[c]}</span></Button>
      ))}
      {marks.none && <span><Mark tone="quiet" />{marks.none}</span>}
      <Button variant="bare" data-all disabled={!held.length} onClick={() => { onHeld([]); onOver(null) }}>Show all</Button>
    </div>
  )
}
export function RowsMap({ f, run }) {
  const title = 'The rows in the new columns', w = useWork(() => walks.map(f, run), f.result), m = w.value, [pick, setPick] = useState(null), [held, setHeld] = useState([]), [over, setOver] = useState(null)
  const at = pick ?? m?.best ?? 0, hue = useMemo(() => { const h = m?.hues[at]; if (!h) return null; const v = h.v ?? Float64Array.from(m.places.rows, h.of), a = h.a ?? F.alike(m.near, v, h.classes?.length); return { ...h, v, a, marks: h.classes && F.folded(v, h.classes, S.mostMixed(a)) } }, [m, at])
  const axes = F.newNames(f, 2), all = useMemo(() => hue && mapView(m, hue, axes), [m, hue]) // eslint-disable-line react-hooks/exhaustive-deps
  const list = useMemo(() => (hue?.marks ? hue.marks.classes.map((_, c) => c).filter((c) => hue.marks.c.includes(c)) : []), [hue]), view = useMemo(() => { const only = over === null || held.includes(over) ? held : [...held, over]; return only.length ? { ...all, only } : all }, [all, held, over])
  if (w.state === 'failed') return <Gone title={title} w={w} />
  return (
    <Chapter title={title} say={hue ? S.onMap(hue.a, hue, m.near.K) : 'Each row gets its place in the new columns.'} note={hue && S.join(S.aboutMap(m.places, f.slug), list.length > 1 && 'Choose a name over the picture to lift its rows out.')}
      aside={m?.hues.length > 1 && <label className="mla-pick"><span>Coloured by</span><Select aria-label="What the rows are coloured by" value={at} onChange={(i) => { setPick(i); setHeld([]); setOver(null) }} showSearch={m.hues.length > 8} optionFilterProp="label" options={m.hues.map((h, i) => ({ value: i, label: S.bare(h.name) }))} /></label>}>
      {!m ? <Busy w={w}>Finding the places of the rows</Busy> : view && <><View id="plane" view={view} names={hue.marks ? { classes: hue.marks.classes, class: S.bare(hue.name) } : { v: S.bare(hue.name) }} head high="auto" legend={list.length > 1 ? <Names marks={hue.marks} list={list} held={held} onHeld={setHeld} onOver={setOver} name={S.bare(hue.name)} /> : null} />{!hue.classes && <Scale v={hue.v} name={hue.name} />}</>}
    </Chapter>
  )
}

/** The view of what the new columns keep. */
export function keepsView({ values, k }) {
  let sum = 0
  const x = values.map((_, i) => i + 1), all = values.map((v) => (sum += v))
  return { title: 'Share of the differences that is kept', x, whole: true, lines: [{ label: 'Together with those before', y: all, tone: 'main' }, { label: 'This one alone', y: values, tone: 'a' }, { label: '90%', y: x.map(() => 0.9), tone: 'quiet', dash: true }], range: [0, 1], at: k, axes: { x: 'New columns', y: 'Kept' } }
}
export function Keeps({ f, run }) {
  // two works: while the longer one goes on, and when it is stopped, the numbers of the first one stand
  const title = 'How much the new columns keep', w = useWork(() => walks.keeps(f, run), f.result), long = useWork(() => walks.keeps(f, run, true), f.result, { auto: false }), m = long.value ?? w.value, view = useMemo(() => m?.values.length > 1 && keepsView(m), [m]), busy = long.state === 'working'
  if (w.state === 'failed') return <Gone title={title} w={w} />
  if (w.state === 'done' && !m) return null
  return (
    <Chapter title={title} say={m ? S.keeps(m) : 'Each new column keeps a part of what tells the rows apart, the first one the most.'} note={m && (f.slug === 'pca' ? 'The differences are the variance of all columns together. The upright line is where this model stopped.' : 'The differences are measured as the kernel sees them. The upright line is where this model stopped.')}
      aside={m?.more && !busy && <>{long.state === 'failed' && <p className="ml-small" role="status">That could not be worked out here.</p>}<Button className="mla-start !min-h-[44px]" onClick={long.start}>{long.state === 'failed' ? 'Try again' : 'Find out how many it takes'}</Button></>}>
      {w.state !== 'done' && <Busy w={w}>Working out what each column keeps</Busy>}
      {busy && <Working of={long} onStop={long.stop}>Working out more new columns</Working>}
      {view && <WithNumbers name="the new columns" table={() => { let sum = 0; return { head: ['New column', 'Keeps', 'Together'], rows: m.values.slice(0, 100).map((v, i) => [`Component ${i + 1}`, S.percent(v), S.percent((sum += v))]) } }}><View id="series" view={view} head high="auto" /></WithNumbers>}
    </Chapter>
  )
}

/** A picture whose points have a worth: one colour that grows, or two sides of 0. */
export function Cells({ v, size: [h, w], words, two = false, tell = num }) {
  const top = Math.max(...Array.from(v, Math.abs), 1e-12)
  return <svg className="mla-heat" viewBox={`0 0 ${w} ${h}`} role="img" aria-label={words}>{Array.from({ length: h * w }, (_, j) => <rect key={j} x={(j % w) + 0.04} y={Math.floor(j / w) + 0.04} width={0.92} height={0.92} rx={0.12} style={{ fill: `color-mix(in oklab, ${two ? `var(--ml-${v[j] < 0 ? 'cool' : 'warm'})` : 'rgb(var(--accent-c))'} ${Math.round((Math.abs(v[j]) / top) ** 0.8 * 100)}%, var(--mla-none))` }}><title>{`Row ${Math.floor(j / w) + 1}, column ${(j % w) + 1}: ${tell(v[j])}`}</title></rect>)}</svg>
}
export function Ties({ f, run }) {
  const title = f.slug === 'independent-components' ? 'Which columns a signal is in' : 'What the new columns are made of', w = useWork(() => walks.ties(f, run), f.result), T = w.value, { data } = f, photo = F.photo(data)
  const [pick, setPick] = useState(0), names = F.newNames(f, T?.k ?? 0), cols = useMemo(() => (T ? F.tiedMost(T) : []), [T])
  if (w.state === 'failed') return <Gone title={title} w={w} />
  const more = T && T.of > T.k ? ` The first ${T.k} of ${num(T.of)} new columns.` : '', bent = f.slug === 'kernel-pca' || f.slug === 'autoencoder' ? ' A new column can follow an old one on a bent path too, which is not seen here.' : '', open = cols.length > 0 && names.length > 4
  if (photo) return (
    <Chapter title={title} say={T ? `${names[pick]} makes some points of the picture brighter and others darker. Two rows that differ in it differ there.` : 'Every new column changes the picture in its own way.'} note={T && `Orange points get brighter as it grows, blue ones darker.${more}${bent}`}
      aside={T?.k > 1 && <label className="mla-pick"><span>New column</span><Select aria-label="Which new column" value={pick} onChange={setPick} options={names.map((label, value) => ({ value, label }))} /></label>}>
      {!T ? <Busy w={w}>Comparing old and new columns</Busy> : <Cells v={Float64Array.from({ length: data.d }, (_, j) => T.pull[j * T.k + pick])} size={data.picture} two words={`${names[pick]}: where it makes the picture brighter and darker`} tell={(v) => num(v, 2)} />}
    </Chapter>
  )
  return (
    <Chapter title={title} wide={open} say={T ? S.ties(T, f.columns, names) : 'The new columns are mixed from the old ones.'} note={T && `1: both rise together. −1: one falls as the other rises. 0: no straight tie between them.${data.d > cols.length ? ` The ${cols.length} columns with the strongest ties, out of ${num(data.d)}.` : ''}${more}${bent}`}>
      {!T ? <Busy w={w}>Comparing old and new columns</Busy> : (
        <div className="mla-cross mla-traits" tabIndex={0} role="region" aria-label="Ties between old and new columns">
          <table style={{ '--k': T.k }}>
            <caption className="sr-only">Rows are the old columns, columns are the new ones</caption>
            <thead><tr><td />{names.map((n) => <th key={n} scope="col"><span>{n}</span></th>)}</tr></thead>
            <tbody>{cols.map((j) => <tr key={j}><th scope="row" title={f.columns[j]}><span>{S.bare(f.columns[j])}</span></th>{names.map((n, c) => { const v = T.r[j * T.k + c]; return <td key={n} style={{ background: `color-mix(in oklab, var(--ml-${v < 0 ? 'cool' : 'warm'}) ${Math.round(Math.abs(v) ** 1.2 * 80)}%, var(--mla-none))` }}>{S.tie(v)}</td> })}</tr>)}</tbody>
          </table>
        </div>
      )}
    </Chapter>
  )
}

export const nearView = (t) => { const x = Array.from(t.share, (_, i) => i + 1); return { title: 'Neighbours that stay neighbours', x, whole: true, lines: [{ label: 'On this map', y: Array.from(t.share), tone: 'main' }, { label: 'By chance', y: Array.from(t.chance), tone: 'quiet', dash: true }], range: [0, 1], at: t.K, axes: { x: 'Nearest rows that are compared', y: 'Share that stays' } } }
export function Near({ f, run }) {
  const title = 'Do neighbours stay neighbours?', w = useWork(() => walks.near(f, run), f.result), t = w.value, view = useMemo(() => t && nearView(t), [t])
  if (w.state === 'failed') return <Gone title={title} w={w} />
  if (w.state === 'done' && !t) return null
  return (
    <Chapter title={title} say={t ? S.stays(t) : 'For each row its nearest rows in the table are compared with its nearest rows on the map.'} note={t && S.trusted(t, t.of)}>
      {!t ? <Busy w={w}>Comparing the neighbours</Busy> : <View id="series" view={view} head high="auto" />}
    </Chapter>
  )
}

export function Rebuilt({ f, run }) {
  const photo = F.photo(f.data), title = photo ? 'Where the copies go wrong' : 'Which columns it rebuilds worst', w = useWork(() => walks.copies(f, run), f.result), m = w.value
  if (w.state === 'failed') return <Gone title={title} w={w} />
  const from = m && (m.held ? `Measured on ${S.count(m.n)} it has not seen.` : `Measured on ${S.count(m.n)} it learned from.`), list = m?.columns ?? [], top = Math.max(1, ...list.map((c) => c.share)), { worst, share } = m && photo ? F.spots(m) : {}
  return (
    <Chapter title={title} say={!m ? 'Each row goes through the narrow middle and is rebuilt. What is missing afterwards shows what the middle left out.' : photo ? S.copiesOfPictures(Math.floor(worst / f.data.picture[1]), worst % f.data.picture[1], share) : S.copies(list)} note={m && `${photo ? 'The stronger a point is lit, the more of it is lost.' : 'A column of which everything is lost is as good as not there: its copy always says the mean.'} ${from}`}>
      {!m ? <Busy w={w}>Rebuilding the rows</Busy> : photo ? <Cells v={m.lost.map((v) => v / (m.sum || 1))} size={f.data.picture} words="What the copies lose at each point of the picture" tell={(v) => `${S.percent(v)} of all that is lost`} /> : list.length > 0 && (
        <div className="mla-classes mla-lost-in">
          <dl>{list.slice(0, 12).map((c) => <div key={c.j}><dt title={c.name}><Say as="span">{S.bare(c.name)}</Say></dt><dd><span className="mla-len"><i style={{ width: `${(c.share / top) * 100}%`, '--tone': 'rgb(var(--accent-c))' }} /></span><strong>{S.percent(c.share, 0)}</strong></dd></div>)}</dl>
          {list.length > 12 && <Say className="ml-small">{`The 12 worst of ${num(list.length)} columns.`}</Say>}
        </div>
      )}
    </Chapter>
  )
}
