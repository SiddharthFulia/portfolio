// Where a run happens, as one switch: by itself (auto.js), this browser, the server, the graphics card.
//
//   <Where job={{ slug, rows, columns, classes?, bytes?, file?, large?, from?, dataset?, params, way, model? }}
//          value="auto | browser | server | gpu" onChange={(place) => …} onFit={({ rows, where }) => …} />
//
// Automatic says which place it takes now and why, and marks it. Each place says how things stand there, and what this run would need of what it can give.
// A place that can't take the run stays readable and says why; with `onFit` it offers the
// number of rows that would fit. `model`: the numbers of the model, else they are loaded by `slug`.
import { useId, useRef } from 'react'
import { Button } from '../../../components/ui'
import { PICTURE } from './art.jsx'
import { usePlaces } from './auto.js'
import { about, many, PLACE, rows, size, time } from './fmt.js'
import './flow.css'

function Need({ name, value, most, share }) {
  return (
    <span className="mlf-need">
      <span>{name}</span>
      <span className="ml-num">{value}{most && <i> of {most}</i>}</span>
      <span className="mlf-bar" data-open={share === null || undefined} data-over={share > 1 || undefined} aria-hidden="true">{share !== null && <b style={{ transform: `scaleX(${Math.min(1, Math.max(0.012, share))})` }} />}</span>
    </span>
  )
}

function Needs({ place: { id, need, most, can, cut, streams } }) {
  const share = (k) => (need[k] !== null && most[k] ? need[k] / most[k] : null)
  return (
    <span className="mlf-needs">
      {need.rows !== null && <Need name="Rows" value={many(need.rows)} most={most.rows ? many(most.rows) : null} share={share('rows')} />}
      <Need name="Memory" value={need.bytes ? size(need.bytes) : 'little'} most={size(most.bytes)} share={share('bytes')} />
      <Need name="Time" value={cut ? `up to ${time(most.ms)}` : need.ms !== null ? about(need.ms) : streams ? <i>shown once it learns</i> : 'not known yet'} most={most.ms && need.ms !== null && !cut ? time(most.ms) : null} share={need.ms === null ? null : cut ? 1 : share('ms')} />
      {!can || id !== 'browser' ? null : <span className="mlf-note">{streams ? 'A file of any size works here.' : 'No line, and no limit but your patience.'}</span>}
    </span>
  )
}

function Warmth({ gpu }) {
  if (!gpu?.on) return null
  const t = gpu.temperature
  return (
    <span className="mlf-warmth ml-num">
      {t !== null && t !== undefined && <span><i className="mlf-scale" aria-hidden="true"><b style={{ transform: `translateX(${Math.min(1, Math.max(0, (t - 30) / 60)) * 38}px)` }} /></i>{t} °C</span>}
      {gpu.memoryFree ? <span>{size(gpu.memoryFree)} free</span> : null}
    </span>
  )
}

function Place({ place, on, its, tab, gpu, onPick, onKey, onFit, join }) {
  const id = useId(), Picture = PICTURE[place.id], works = place.id === 'gpu' ? gpu?.busy || gpu?.waits : place.wait?.ahead > 0
  return (
    <div className="mlf-place" data-on={on || undefined} data-its={its || undefined} data-can={place.can || undefined}>
      <Button variant="bare" className="mlf-pick" role="radio" aria-checked={on} aria-disabled={!place.can} aria-labelledby={`${id}n ${id}s`} aria-describedby={`${id}d`} tabIndex={tab ? 0 : -1} ref={join}
        onClick={() => place.can && onPick(place.id)} onKeyDown={onKey} />
      <span className="mlf-place-head">
        <span className="mlf-pic"><Picture on={place.state.tone === 'good' || place.state.tone === 'warm'} works={Boolean(works) || undefined} /></span>
        <span className="mlf-name" id={`${id}n`}>{PLACE[place.id]}</span>
        <span className="mlf-state" id={`${id}s`} data-tone={place.state.tone}><i aria-hidden="true" />{place.state.word}</span>
        <span className="mlf-mark" aria-hidden="true" />
      </span>
      <span className="mlf-place-body" id={`${id}d`}>
        {place.say && <span className="mlf-say">{place.say}</span>}
        {(place.can || place.fit) && <Needs place={place} />}
        {place.id === 'gpu' && <Warmth gpu={gpu} />}
      </span>
      {place.fit && onFit && <Button variant="secondary" className="mlf-fit" onClick={() => onFit({ rows: place.fit.rows, where: place.id })}>Take {rows(place.fit.rows)} rows</Button>}
    </div>
  )
}

/** The first choice: a line of its own above the places it picks from. */
function Automatic({ auto, on, onPick, onKey, onFit, join }) {
  const id = useId(), { Automatic: Picture } = PICTURE
  return (
    <div className="mlf-place mlf-auto" data-on={on || undefined} data-can="">
      <Button variant="bare" className="mlf-pick" role="radio" aria-checked={on} aria-labelledby={`${id}n`} aria-describedby={`${id}d`} tabIndex={on ? 0 : -1} ref={join} onClick={onPick} onKeyDown={onKey} />
      <span className="mlf-pic"><Picture /></span>
      <span className="mlf-auto-words">
        <span className="mlf-name" id={`${id}n`}>Automatic</span>
        <span className="mlf-say" id={`${id}d`}>{auto.say ?? 'Takes the place where your model is ready first.'}{auto.note && <span className="mlf-goes"> {auto.note}</span>}</span>
      </span>
      <span className="mlf-mark" aria-hidden="true" />
      {on && !auto.can && auto.fit && onFit && <Button variant="secondary" className="mlf-fit" onClick={() => onFit({ rows: auto.fit.rows, where: 'auto' })}>Take {rows(auto.fit.rows)} rows</Button>}
    </div>
  )
}

export default function Where({ job, value = 'auto', onChange, onFit }) {
  const { status, places, auto } = usePlaces(job), box = useRef([]), at = places.findIndex((p) => p.id === value), all = ['auto', ...places.map((p) => p.id)]
  const key = (i) => (e) => {
    const by = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]
    if (!by) return
    e.preventDefault()
    const to = (i + by + all.length) % all.length
    box.current[to]?.focus()
    if (!to || places[to - 1].can) onChange?.(all[to])
  }
  const join = (i) => (el) => { box.current[i] = el }
  return (
    <div className="mlf-where">
      <div className="mlf-places" role="radiogroup" aria-label="Where to train" data-can={(at < 0 ? auto.can : places[at].can) || undefined} data-auto={at < 0 || undefined} style={{ '--at': Math.max(0, at) }}>
        <Automatic auto={auto} on={at < 0} onPick={() => onChange?.('auto')} onKey={key(0)} onFit={onFit} join={join(0)} />
        <span className="mlf-thumb" aria-hidden="true" />
        {places.map((p, i) => <Place key={p.id} place={p} on={i === at} its={at < 0 && auto.can && auto.where === p.id} tab={i === at} gpu={status?.gpu} onPick={(id) => onChange?.(id)} onKey={key(i + 1)} onFit={onFit} join={join(i + 1)} />)}
      </div>
    </div>
  )
}
