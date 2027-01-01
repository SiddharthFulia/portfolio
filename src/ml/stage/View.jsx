// One picture of a run, alone: for cards, for the analysis, and inside the stage.
//
//   <View id="plane" frames={frames} at={at} />     or  <View id="series" view={{ x, lines }} />
//   small  nothing but the picture   ·   bare  to the very edge   ·   high  'fill' (default), 'auto' or a number of pixels
import { forwardRef, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { ScrollText } from 'lucide-react'
import { Button } from '../../components/ui'
import { readable } from '../core/fit.js'
import { label, told } from './fmt.js'
import { Host } from './host.js'
import { Mark } from './marks.jsx'
import { Fold } from './player.js'
import { fetchView, kindOf, NAMES, READY } from './views'
import './stage.css'

const room = () => Math.max(240, Math.min(560, window.innerHeight * 0.6))
const legendKey = (list) => list.map((l) => `${l.i ?? ''}${l.tone ?? ''}${l.text}`).join('|')

/** The bare element with a view in it. Its ref has show(view, ms, flat) and the host. */
export const Screen = forwardRef(function Screen({ id, high = 'fill', small = false, bare = false, names, opts, onPress, onMove, onView, className = '' }, out) {
  const kind = kindOf(id), box = useRef(null), host = useRef(null), last = useRef(null), [def, setDef] = useState(READY[kind])
  const look = useMemo(() => ({ bare, ...opts, onMove }), [bare, opts, onMove]), press = useRef(onPress)
  press.current = onPress
  useEffect(() => { let on = true; if (!READY[kind]) fetchView(kind).then((d) => { if (on) setDef(() => d) }, () => {}); else setDef(() => READY[kind]); return () => { on = false } }, [kind])

  useLayoutEffect(() => {
    if (!def) return undefined
    const el = box.current, h = (host.current = new Host(el, def, { small, names, opts: look, onPress: (i) => press.current?.(i) }))
    if (last.current) show(...last.current)
    else if (!small) try { size(undefined) } catch { /* a view whose height only its data know */ } // it keeps its place until the first picture comes
    return () => { h.end(); host.current = null }
    // names and look change below without building it anew
  }, [def, small]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { host.current?.set({ names: names ?? {}, opts: look }) }, [names, look])

  const size = (view) => {
    const el = box.current
    if (high === 'fill') { if (el.dataset.high) { delete el.dataset.high; el.style.height = ''; host.current?.measure() } return }
    if (!def) return
    const want = high === 'auto' ? Math.round(def.high(el.clientWidth || 320, room(), view, { small, opts: look })) : high
    if (want && el.dataset.high !== String(want)) { el.dataset.high = want; el.style.height = `${want}px`; host.current?.measure() }
  }
  const show = (view, ms, flat) => { last.current = [view, 0, false]; if (!host.current) return; size(view); host.current.show(view, ms, flat); onView?.(view, def) }
  useImperativeHandle(out, () => ({ show, get host() { return host.current }, get def() { return def } }))
  useLayoutEffect(() => { // another width asks for another height
    if (high === 'fill') { size(); return undefined }
    const see = new ResizeObserver(() => { if (last.current) size(last.current[0]) })
    see.observe(box.current)
    return () => see.disconnect()
  })
  return <div ref={box} className={`mls-box ${className}`} role="img" aria-label="Nothing to see yet" data-kind={kind} data-own={def?.own && high !== 'fill' ? '' : undefined} data-small={small || undefined} aria-hidden={small || undefined} />
})

/** The numbers of a picture as a table: what a picture can't say to everybody. */
export function Numbers({ def, view, names, most = 200 }) {
  const t = view && def?.table(view, names)
  if (!t || !t.count) return <p className="mls-none">No numbers yet.</p>
  const n = Math.min(most, t.count)
  return (
    <div className="mls-table" tabIndex={0} role="region" aria-label="The numbers of this picture">
      <table>
        <thead><tr>{t.head.map((h, i) => <th key={i} scope="col">{h}</th>)}</tr></thead>
        <tbody>{Array.from({ length: n }, (_, i) => <tr key={i}>{t.row(i).map((c, j) => { const text = def.raw ? c : told(c); return j ? <td key={j}>{text}</td> : <th key={j} scope="row">{text}</th> })}</tr>)}</tbody>
      </table>
      {t.count > n && <p className="mls-none">And {readable(t.count - n)} more rows.</p>}
    </div>
  )
}

/** The line over a picture: its name, what the marks mean (own: told by the page itself), and the button for the numbers. */
export function Head({ title, lead, legend = [], own = null, children, open, onOpen }) {
  const long = (title ?? '').length + legend.reduce((n, l) => n + l.text.length + 4, 0) > 60 // then what the marks mean gets a line of its own
  return (
    <div className="mls-head" data-lead={lead ? '' : undefined} data-long={own || (legend.length > 0 && long) ? true : undefined}>
      {lead ?? <span className="mls-title">{label(title)}</span>}
      {own ? <div className="mls-legend">{own}</div> : legend.length > 0 && <ul className="mls-legend">{legend.map((l) => <li key={`${l.text}${l.i ?? l.tone}`}><Mark {...l} text={undefined} />{label(l.text)}</li>)}</ul>}
      <span className="mls-acts">
        {children}
        {onOpen && <Button variant="subtle" className="mls-act" data-on={open || undefined} aria-pressed={open} onClick={onOpen} icon={<ScrollText size={17} />} aria-label={`The numbers of: ${title}`} title="As a table" />}
      </span>
    </div>
  )
}
/** The legend of a view, drawn again only when its words change. */
export function useLegend(names) {
  const [legend, setLegend] = useState([])
  const see = (view, def) => { const next = def?.legend?.(view, names) ?? []; setLegend((old) => (legendKey(old) === legendKey(next) ? old : next)) }
  return [legend, see]
}

const NONE = {}
export default function View({ id, frames, at = 0, view: given, names = NONE, small = false, bare = false, high = 'fill', glide = 420, title, head = false, legend: own = null, onMove, onSeek, options, className = '' }) {
  const screen = useRef(null), fold = useRef(null), before = useRef(null), [open, setOpen] = useState(false), [legend, see] = useLegend(names)
  fold.current ??= new Fold()
  const kind = kindOf(id), count = frames?.length ?? 0, here = Math.min(at, Math.max(0, count - 1))
  const view = given ?? (!count ? undefined : kind === 'values' ? { frames, count, at: here } : fold.current.at(frames, here)[id])
  useEffect(() => {
    const was = before.current
    if (!view || (was && was.view === view) || (was && kind === 'values' && was.at === here && was.count === count && was.frames === frames)) return
    const near = was && was.frames === frames && Math.abs(was.at - here) < 3, soon = was ? performance.now() - was.time : 1e9
    before.current = { view, at: here, count, frames, time: performance.now() }
    // Pictures that follow each other quickly run evenly into the next one, a single step eases out.
    screen.current.show(view, was && (near || given) ? Math.min(glide, Math.max(30, soon * 1.1)) : 0, soon < 300)
  })
  const shown = title ?? view?.title ?? NAMES[kind] ?? ''
  return (
    <div className={`mls-view ${className}`} data-high={high === 'fill' ? 'fill' : undefined}>
      {head && !small && <Head title={shown} legend={legend} own={own} open={open} onOpen={() => setOpen(!open)} />}
      <Screen ref={screen} id={id} small={small} bare={bare} high={high} names={names} opts={options} onMove={onMove} onPress={onSeek} onView={head ? see : undefined} />
      {open && <Numbers def={screen.current?.def} view={view} names={names} />}
    </div>
  )
}
/** The numbers of all frames over the steps. */
export const Curves = (props) => <View id="values" {...props} />
