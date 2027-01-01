// Where a run happens, as one switch: this browser, the server, the graphics card.
//
//   <Where job={{ slug, rows, columns, classes?, bytes?, file?, large?, from?, dataset?, params, way, model? }}
//          value="browser | server | gpu" onChange={(place) => …} onFit={({ rows, where }) => …} />
//
// Each place says how things stand there, and what this run would need of what it can give.
// A place that can't take the run stays readable and says why; with `onFit` it offers the
// number of rows that would fit. `model`: the numbers of the model, else they are loaded by `slug`.
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { Button } from '../../../components/ui'
import { loadNumbers } from '../load.js'
import { speed } from '../run/speed.js'
import { PICTURE } from './art.jsx'
import { about, many, PLACE, rows, size, time } from './fmt.js'
import { placesFor } from './need.js'
import { useStatus } from './status.js'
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

function Place({ place, on, tab, gpu, onPick, onKey, onFit, join }) {
  const id = useId(), Picture = PICTURE[place.id], works = place.id === 'gpu' ? gpu?.busy : place.wait?.ahead > 0
  return (
    <div className="mlf-place" data-on={on || undefined} data-can={place.can || undefined}>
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

export default function Where({ job, value = 'browser', onChange, onFit }) {
  const status = useStatus(), [loaded, setLoaded] = useState(null), box = useRef([])
  const model = job.model ?? (loaded?.slug === job.slug ? loaded : null)
  useEffect(() => { let on = true; if (!job.model && job.slug) loadNumbers(job.slug).then((m) => on && setLoaded(m), () => {}); return () => { on = false } }, [job.model, job.slug])
  const places = useMemo(() => placesFor(job, model, status, speed()), [job, model, status])
  const at = Math.max(0, places.findIndex((p) => p.id === value))

  const key = (i) => (e) => {
    const by = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]
    if (!by) return
    e.preventDefault()
    const to = (i + by + places.length) % places.length
    box.current[to]?.focus()
    if (places[to].can) onChange?.(places[to].id)
  }
  return (
    <div className="mlf-where">
      <div className="mlf-places" role="radiogroup" aria-label="Where to train" data-can={places[at].can || undefined} style={{ '--at': at }}>
        <span className="mlf-thumb" aria-hidden="true" />
        {places.map((p, i) => <Place key={p.id} place={p} on={i === at} tab={i === at} gpu={status?.gpu} onPick={(id) => onChange?.(id)} onKey={key(i)} onFit={onFit} join={(el) => { box.current[i] = el }} />)}
      </div>
    </div>
  )
}
