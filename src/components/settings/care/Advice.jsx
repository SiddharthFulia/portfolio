// Settings → Storage, at the top: how much can go, what it is and why, and the disk before and
// after as one bar. Everything recommended is chosen already, and one button asks for the rest.
// What decides and every sentence is in unused.js. While a cleaning runs, the same rows say how
// far it is, on every device that has the page open.
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { Checkbox } from 'antd'
import { Check, CircleCheck, X } from 'lucide-react'
import { Bone, Button } from '../../ui'
import { ago, fillsSays, goSays, lastUsed } from './unused'
import { count, size } from './rules'
import '../house/house.css'
import './care.css'
import './advice.css'

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches

const MB = 1024 ** 2
/** The number and its unit. On its way to nothing it says 0, not 'under 1'. */
const parts = (bytes) => size(bytes < MB ? 0 : Math.round(bytes)).split(' ')

/** A number that runs to its new value. */
function useRun(to) {
  const [shown, setShown] = useState(to), at = useRef(to)
  useEffect(() => {
    const from = at.current, began = performance.now()
    if (from === to) return undefined
    if (calm() || from == null || to == null) { at.current = to; setShown(to); return undefined }
    let frame = requestAnimationFrame(function step(now) {
      const t = Math.min(1, Math.max(0, now - began) / 480)
      at.current = from + (to - from) * (1 - (1 - t) ** 3); setShown(at.current)
      if (t < 1) frame = requestAnimationFrame(step)
    })
    return () => cancelAnimationFrame(frame)
  }, [to])
  return shown
}

/** What stands below doesn't jump when the first look is over: the card never gets lower than it was, and grows slowly. */
function useSteady(stand) {
  const box = useRef(null), last = useRef({ stand, height: 0 })
  useLayoutEffect(() => {
    const el = box.current, was = last.current
    if (!el) return
    if (was.stand !== stand && was.stand === 'looking' && was.height) {
      el.style.minHeight = `${was.height}px`
      const height = el.offsetHeight
      if (height > was.height && !calm()) el.animate([{ height: `${was.height}px`, overflow: 'clip' }, { height: `${height}px`, overflow: 'clip' }], { duration: 420, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' })
    }
    last.current = { stand, height: el.offsetHeight }
  })
  useEffect(() => {
    const free = () => { if (box.current) box.current.style.minHeight = '' }
    window.addEventListener('resize', free)
    return () => window.removeEventListener('resize', free)
  }, [])
  return box
}

function Figure({ name, bytes, strong }) {
  const [n, unit] = parts(useRun(bytes))
  return <div data-strong={strong || undefined}><dt>{name}</dt><dd>{n} <span>{unit}</span></dd></div>
}

/** One bar is the whole disk: what stays, what goes, what is free. */
function DiskBar({ bar, idle }) {
  const part = (name, bytes) => bytes > 0 && <span key={name} data-part={name} style={{ width: `${(bytes / bar.all) * 100}%` }} />
  const goes = bar.after - bar.free
  return (
    <div className="ad-disk">
      <dl className="ad-figures"><Figure name="Free now" bytes={bar.free} />{!idle && <Figure name="Free afterwards" bytes={bar.after} strong />}</dl>
      <div className="ad-bar" role="img" aria-label={`Of ${size(bar.all)}, ${size(bar.stays)} ${idle ? 'are used' : `stay used, ${size(goes)} can go`} and ${size(bar.free)} are free.`}>
        {part('stays', bar.stays)}{part('unused', bar.unused)}{part('back', bar.back)}{part('own', bar.own)}
      </div>
      <ul className="ad-legend" aria-hidden>
        <li data-part="stays">{idle ? 'Used' : 'Stays'}</li>
        {bar.unused > 0 && <li data-part="unused">Not used</li>}{bar.back > 0 && <li data-part="back">Fills up again</li>}{bar.own > 0 && <li data-part="own">Chosen by you</li>}
        <li data-part="free">Free</li>
      </ul>
    </div>
  )
}

const STATE = { waits: 'It is next in line.', now: 'It is being removed.', gone: 'Gone.', stays: 'It stays.' }

function Row({ row: { item, step, say }, on, busy, onChoose }) {
  const id = useId(), used = !step && lastUsed(item.advice)
  const words = (
    <>
      <span className="ad-name"><b>{item.label}</b><span className="ad-size">{size(item.sizeBytes)}</span></span>
      <span id={id} className="ad-why">{step ? (say || STATE[step]) : item.advice.why}{used && <span className="ad-used">{used}</span>}</span>
    </>
  )
  return (
    <li className="ad-row" data-step={step || undefined}>
      {step ? <div className="ad-line"><span aria-hidden className="ad-sign">{step === 'gone' ? <Check size={14} strokeWidth={3} /> : step === 'stays' ? <X size={14} strokeWidth={2.5} /> : <i />}</span><span className="ad-words">{words}</span></div>
        : <Checkbox className="ad-line" checked={on} disabled={busy} aria-label={`${item.label}, ${size(item.sizeBytes)}`} aria-describedby={id} onChange={(e) => onChoose(item.id, e.target.checked)}><span className="ad-words">{words}</span></Checkbox>}
    </li>
  )
}

function Group({ name, part, text, rows, ...rest }) {
  if (!rows.length) return null
  const left = rows.filter((r) => r.step !== 'gone' && r.step !== 'stays').reduce((n, r) => n + (r.item.sizeBytes ?? 0), 0)
  return (
    <section className="ad-group" aria-label={name}>
      <div className="ad-group-head"><h3 data-part={part}>{name}</h3>{left > 0 && <p className="ad-size">{size(left)}</p>}<p>{text}</p></div>
      <ul>{rows.map((r) => <Row key={r.item.id} row={r} on={rest.chosen.has(r.item.id)} busy={rest.busy} onChoose={rest.onChoose} />)}</ul>
    </section>
  )
}

function Hero({ bytes, children }) {
  const [n, unit] = parts(useRun(bytes))
  return <p className="hs-hero ad-hero">{n}<span><b>{unit}</b> {children}</span></p>
}

/** How many minutes the first look has been on show. */
function useLong(on) {
  const [long, setLong] = useState(false)
  useEffect(() => { setLong(false); if (!on) return undefined; const t = setTimeout(() => setLong(true), 120_000); return () => clearTimeout(t) }, [on])
  return long
}

//   stand     standOf() in unused.js, or 'asking': the server hasn't answered yet
//   rows      [{ item, step, say }]   step: how far a cleaning is with it, null: none is at work on it
//   bar       barOf() in unused.js    picks   what can go    chosen   the ids that are ticked
//   free      the words on the button, null: nothing is chosen
//   done      bytes, when a cleaning that ended just now left nothing to recommend    kept   something stayed
//   notes     sentences for the foot of the card
//   onSight   hears whether the button can be seen
export default function Advice({ stand, rows, names, bar, picks, chosen, free, busy, done, kept, lookedAt, looking, notes, onChoose, onAll, onGo, onAgain, onSight }) {
  const box = useSteady(stand === 'asking' ? 'looking' : stand), go = useRef(null), long = useLong(stand === 'looking')
  const some = stand === 'some' || rows.length > 0, first = stand === 'looking' || stand === 'asking'
  const sight = useRef(onSight); sight.current = onSight
  useEffect(() => {
    if (!some || !go.current) { sight.current(false); return undefined }
    const eye = new IntersectionObserver((seen) => sight.current(seen.at(-1).isIntersecting), { threshold: 0.9 })
    eye.observe(go.current)
    return () => eye.disconnect()
  }, [some])
  const bytes = picks.reduce((n, i) => n + i.sizeBytes, 0)
  const unused = rows.filter((r) => r.item.advice.verdict === 'remove'), back = rows.filter((r) => r.item.advice.verdict === 'fine')
  const foot = [lookedAt && `Looked at ${ago(lookedAt)}${looking ? ', and being looked at again' : ''}.`, some && bytes > 0 && 'Right before anything goes, it is looked at once more.'].filter(Boolean).join(' ')

  const foots = (notes.length > 0 || foot) && <div className="ad-foot">{notes.map((n) => <p key={n}>{n}</p>)}{foot && <p>{foot}</p>}</div>

  return (
    <section aria-label="What can go" aria-busy={first || undefined} className="hs ad" data-stand={some ? 'some' : stand}>
      <div ref={box} className="hs-panel ad-panel">
        {first ? (
          <>
            <div className="ad-lead">
              <div>
                <h2 className="text-h3 text-ink-1">Make room</h2>
                <div className="ad-first"><span aria-hidden className="cr-sign"><i /></span><p role="status"><b>{stand === 'asking' ? 'Asking the server' : 'Looking for what nobody uses'}</b> <span>{long ? 'This takes longer than usual. Everything below works meanwhile.' : 'The server looks at its programs, services and timers. That can take a minute.'}</span></p></div>
              </div>
              {bar ? <DiskBar bar={bar} idle /> : <div className="ad-disk" aria-hidden><Bone className="h-10 w-2/3" /><Bone className="mt-4 h-4" /></div>}
            </div>
            <ul className="ad-wait">{(names.length ? names : [null, null, null, null]).map((i, n) => <li key={i?.id ?? n}>{i ? <span className="ad-name"><b>{i.label}</b><span className="ad-size">{i.sizeBytes != null && size(i.sizeBytes)}</span></span> : <Bone className="h-4 w-1/2" />}<Bone className="mt-2 h-3 w-4/5" /></li>)}</ul>
          </>
        ) : some ? (
          <>
            <div className="ad-lead">
              <div>
                <h2 className="text-h3 text-ink-1">{done ? 'Room made' : 'Make room'}</h2>
                {(done || bytes > 0) && <Hero bytes={done || bytes}>{done ? 'got free' : 'can go'}</Hero>}
                <p className="ad-says">{bytes > 0 ? goSays(picks) : kept ? 'Nothing more can go right now. What stayed says why.' : busy ? 'The last of it is on its way out.' : 'Nothing else of any size is left that nobody uses.'}</p>
                <div ref={go} className="ad-do">
                  {bytes > 0 && <><Button size="large" variant="primary" disabled={busy || !free} onClick={onGo}>{free ?? 'Nothing chosen'}</Button>
                    <Button size="large" variant="subtle" disabled={busy} onClick={onAll}>{chosen.size ? 'Choose none' : 'Choose all'}</Button></>}
                </div>
              </div>
              {bar && <DiskBar bar={bar} idle={!bytes} />}
            </div>
            <div className="ad-groups">
              <Group name="Not used" part="unused" text="Nothing on the server uses these. They don't fill up again." rows={unused} chosen={chosen} busy={busy} onChoose={onChoose} />
              <Group name="Fills up again" part="back" text={fillsSays(back.map((r) => r.item))} rows={back} chosen={chosen} busy={busy} onChoose={onChoose} />
            </div>
          </>
        ) : (
          <div className="ad-small">
            {stand === 'nothing' && <CircleCheck aria-hidden size={30} strokeWidth={1.5} />}
            <div><h2 className="text-h3 text-ink-1">{stand === 'nothing' ? 'Nothing to clear' : 'What can go isn\'t known right now'}</h2><p>{stand === 'nothing' ? 'The server found nothing on this disk that it would remove.' : 'The server couldn\'t look for what nobody uses. Until it has, nothing is recommended.'}</p>{foots}</div>
            {stand === 'unknown' && <Button size="large" onClick={onAgain}>Look again</Button>}
          </div>
        )}
        {some && !first && foots}
        <p role="status" className="sr-only">{some && !busy && !done ? `${count(chosen.size, 'thing', 'things')} chosen${bar ? `, ${size(bar.after)} free afterwards` : ''}` : ''}</p>
      </div>
    </section>
  )
}

/** The same button at the lower edge, while the one of the card is out of sight. */
export function Edge({ picked, free, onGo }) {
  return <div className="cr-pick ad-edge"><p aria-live="polite"><b>{count(picked.length, 'thing', 'things')}</b> chosen</p><Button variant="primary" size="large" onClick={onGo}>{free}</Button></div>
}
