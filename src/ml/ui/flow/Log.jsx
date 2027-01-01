// What has happened in a run, line by line, with the time in front. The same in all three places: run/facts.js has the facts, log.js the words.
//
//   <Log run={t} title="Random forest" phases={page?.phases} where={job.where} />
//     title    the name of the model, for the text that is copied or kept      phases   [{ id, title }] of its page
//     where    the place, as long as the run does not say it itself
//
// Draws nothing for a run without facts. The newest line is at the bottom and stays in view until somebody scrolls up.
// On a phone it is closed at first and shows its newest line. Five thousand lines are light: they lie in heaps, only the
// last of which changes, and the browser lays out those in view.
import { memo, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { ArrowDown, Check, ChevronDown, Copy, Download } from 'lucide-react'
import CategoryRail from '../../../components/redesign/ui/CategoryRail'
import { Button } from '../../../components/ui'
import { notice } from '../../../lib/notice'
import { saveBlob } from '../../../lib/saveFile'
import { useRead } from '../run/training.js'
import { IN, rows } from './fmt.js'
import { asText, clock, dayOf, groupOf, GROUPS, sayFact } from './log.js'
import { LINK } from './words.js'
import './flow.css'

const HEAP = 100, NEAR = 24 // lines in a heap; px from the end that still count as being there
const RAIL = GROUPS.map(([key, label]) => ({ key, label }))
const whole = (said) => said.replace(/(\d|loss) (?=[KMG]B\b|°C|s\b|min\b|h\b|\d)/g, (_, before) => `${before}\u00a0`) // a number stays in one line with what it is

/** Lines never change once they are there: the same first one and as many of them are the same heap. */
const Heap = memo(function Heap({ list, from, to, words }) {
  return (
    <ol className="mlf-log-heap">
      {list.slice(from, to).map((f, i) => {
        const before = list[from + i - 1], said = sayFact(f, words)
        return said && (
          <li key={i} data-kind={f.what === 'end' ? f.status : groupOf(f)} data-quiet={f.what === 'use' || undefined}>
            {before && dayOf(before.at) !== dayOf(f.at) && <b>{dayOf(f.at)}</b>}
            <time className="ml-num" dateTime={new Date(f.at).toISOString()}>{clock(f.at)}</time><i aria-hidden="true" /><span>{whole(said)}</span>
          </li>
        )
      })}
    </ol>
  )
}, (a, b) => a.first === b.first && a.to - a.from === b.to - b.from && a.words === b.words)

export default function Log({ run: t, title, phases, where }) {
  const [logged, place, state, cut] = useRead(t, (x) => [x.logged, x.remote?.where ?? where ?? x.job?.where ?? 'browser', x.remote?.status === 'paused' ? 'paused' : x.state, x.state === 'running' ? LINK[x.remote?.link] ?? null : null])
  const [open, setOpen] = useState(() => window.matchMedia('(min-width: 640px)').matches), [kind, setKind] = useState('all'), [left, setLeft] = useState(null), [copied, setCopied] = useState(false)
  const id = useId(), box = useRef(null), inner = useRef(null), last = useRef(0), follows = useRef(true)
  const words = useMemo(() => ({ where: place, titles: Object.fromEntries((phases ?? []).map((p) => [p.id, p.title])) }), [place, phases])
  const { log } = t, shown = useMemo(() => log.filter((f) => { const g = groupOf(f); return g && (kind === 'all' || g === 'all' || g === kind) }), [log, logged, kind]) // eslint-disable-line react-hooks/exhaustive-deps -- the list is the same one while it grows
  const newest = useMemo(() => { for (let i = log.length - 1; i >= 0; i--) { const said = sayFact(log[i], words); if (said) return [log[i], said] } return null }, [log, logged, words]) // eslint-disable-line react-hooks/exhaustive-deps

  // At the end it stays at the end, whatever grows: new lines, or old ones that turn out to be two lines high.
  const stay = () => { const el = box.current; if (el && follows.current) { el.scrollTop = el.scrollHeight; last.current = el.scrollTop } }
  const seen = useRef(0)
  useLayoutEffect(() => { if (logged < seen.current) { follows.current = true; setLeft(null) } seen.current = logged; stay() }, [shown, open]) // fewer lines than before: another run has begun
  const there = open && Boolean(newest ?? cut)
  useEffect(() => {
    if (!there) return undefined
    const size = new ResizeObserver(stay)
    size.observe(box.current); size.observe(inner.current)
    return () => size.disconnect()
  }, [there])
  const scrolled = () => {
    const el = box.current, up = el.scrollTop < last.current - 2
    last.current = el.scrollTop
    if (el.scrollHeight - el.scrollTop - el.clientHeight <= NEAR) { follows.current = true; setLeft(null) } else if (up && follows.current) { follows.current = false; setLeft(shown.at(-1)) }
  }
  const toEnd = () => { follows.current = true; setLeft(null); stay(); box.current?.focus({ preventScroll: true }) }
  const choose = (k) => { follows.current = true; setLeft(null); setKind(k) }

  if (!newest && !cut) return null
  const text = () => asText(shown, { ...words, title: `${title ?? 'A training'} ${IN[place] ?? ''}${kind === 'all' ? '' : `, only ${GROUPS.find(([k]) => k === kind)[1].toLowerCase()}`}` })
  const copy = async () => { try { await navigator.clipboard.writeText(text()); setCopied(true); setTimeout(() => setCopied(false), 1500) } catch { notice.error('The browser did not allow copying. Download the log instead.') } }
  const heaps = Array.from({ length: Math.ceil(shown.length / HEAP) }, (_, i) => i * HEAP), fresh = left === null ? 0 : shown.length - 1 - shown.lastIndexOf(left), gone = logged - log.length
  return (
    <section className="ml-panel mlf-log" aria-labelledby={`${id}t`} data-open={open || undefined}>
      <header>
        <h3 className="text-h3" id={`${id}t`}>
          <Button variant="bare" className="mlf-log-turn" aria-expanded={open} aria-controls={`${id}b`} onClick={() => { follows.current = true; setLeft(null); setOpen(!open) }}>Log<i data-live={state === 'running' || undefined} aria-hidden="true" /><ChevronDown size={18} aria-hidden="true" /></Button>
        </h3>
        {open && (
          <div className="mlf-log-tools">
            <CategoryRail kind="filter" label="Lines of the log" value={kind} onChange={choose} options={RAIL} marks={false} bare />
            <span>
              <Button variant="subtle" disabled={!shown.length} success={copied} icon={copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />} onClick={copy}>{copied ? 'Copied' : 'Copy'}</Button>
              <Button variant="subtle" disabled={!shown.length} icon={<Download size={16} aria-hidden="true" />} onClick={() => saveBlob(new Blob([text()], { type: 'text/plain' }), `log-${t.job?.slug ?? 'training'}.txt`)}>Download</Button>
            </span>
          </div>
        )}
        {!open && <p className="mlf-log-newest" role={cut ? 'status' : undefined}>{cut ?? <><time className="ml-num">{clock(newest[0].at)}</time> {whole(newest[1])}</>}</p>}
      </header>
      <div id={`${id}b`} className="mlf-log-body" hidden={!open}>
        {open && <>
          <div ref={box} className="mlf-log-box" data-follows={left === null || undefined} role="region" aria-label="Lines of the log" tabIndex={0} onScroll={scrolled}>
            <div ref={inner}>
              {gone > 0 && <p className="mlf-log-gone">The first {rows(gone)} lines are no longer listed.</p>}
              {heaps.map((from) => <Heap key={from} list={shown} first={shown[from]} from={from} to={Math.min(shown.length, from + HEAP)} words={words} />)}
              {!shown.length && !cut && <p className="mlf-log-gone">Nothing of this kind yet.</p>}
              {cut && <p className="mlf-log-gone" role="status">{cut}</p>}
            </div>
          </div>
          {left !== null && <Button variant="secondary" className="mlf-log-down" icon={<ArrowDown size={16} aria-hidden="true" />} onClick={toEnd}>{fresh > 0 ? `${rows(fresh)} new ${fresh === 1 ? 'line' : 'lines'}` : 'To the newest'}</Button>}
        </>}
      </div>
    </section>
  )
}
