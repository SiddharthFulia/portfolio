// Everything below the first screen, in its order and only what the model's page has.
// It is a file of its own in the build and comes after the picture.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { still } from '../../../components/redesign/motion'
import useMedia from '../../../hooks/useMedia'
import { Flow, WaysOf } from './Live'
import Part from './Part'
import { CodeOf, Cost, Derive, Fits, Idea, Maths, Mistakes, Related, Sources, Steps, useFirsts } from './Texts'
import Toc from './Toc'
import { useWayRuns } from './useWayRuns'
import { useRead } from '../run/training'
import Try, { boxesOf } from './live/Try'
import { namesOf } from './Desk'
import { MODELS } from '../../list.js'

/** Goes to a part and keeps it as the goal for a few seconds: what opens above it on the way makes the page
 * longer, and a scroll keeps the place it set out for. It ends as soon as the visitor does something else. */
function walkTo(el, behavior) {
  const go = () => el.scrollIntoView({ behavior, block: 'start' }), end = new AbortController(), all = el.closest('.ml') ?? el
  let high = all.offsetHeight
  const grown = new ResizeObserver(() => { if (all.offsetHeight !== high) { high = all.offsetHeight; go() } })
  grown.observe(all)
  const late = setTimeout(() => end.abort(), 4000)
  end.signal.addEventListener('abort', () => { grown.disconnect(); clearTimeout(late) })
  for (const e of ['wheel', 'touchstart', 'pointerdown', 'keydown']) window.addEventListener(e, () => end.abort(), { signal: end.signal, passive: true })
  go()
  return () => end.abort()
}

export default function Lower({ loaded, t, data, setup, setSetup, toStage }) {
  const { page, model } = loaded, fold = useMedia('(max-width: 767px)'), { hash } = useLocation()
  const ways = useWayRuns(loaded, data, setup), names = useMemo(() => namesOf(loaded, data), [loaded, data]), firsts = useFirsts(t)
  const on = useRead(t, (r) => r.job?.data) ?? data, onNames = useMemo(() => namesOf(loaded, on), [loaded, on]) // the run on show may still be one on other data
  const [open, setOpen] = useState(() => new Set(['try', 'idea']))
  const onShow = (i) => { t.pause(); t.seek(i); toStage() }

  const parts = [
    { id: 'try', name: 'Try it', title: 'Try it yourself', has: boxesOf(model, on).length, of: () => <Try loaded={loaded} t={t} data={on} names={onNames} /> },
    { id: 'idea', name: 'The idea', title: 'The idea', has: page.idea?.length, of: () => <Idea page={page} /> },
    { id: 'phases', name: 'Phases', title: 'What happens in each phase', has: page.phases?.length, of: () => <Steps page={page} way={setup.way} firsts={firsts} onShow={onShow} /> },
    { id: 'math', name: 'The math', title: 'The math', has: page.math?.length, of: () => <Maths page={page} firsts={firsts} onShow={onShow} /> },
    { id: 'derivation', name: 'Derivation', title: 'How the formula is found', has: page.derive?.length, of: () => <Derive page={page} /> },
    { id: 'flow', name: 'Differential equation', title: page.flow?.tex ? 'As a differential equation' : 'Is there a differential equation?', has: page.flow, of: () => <Flow page={page} model={model} t={t} ways={ways} names={names} /> },
    { id: 'ways', name: 'Ways to train', title: 'Ways to train', has: model.ways.length > 1, of: () => <WaysOf page={page} model={model} ways={ways} names={names} setup={setup} onTake={(way) => { setSetup((s) => ({ ...s, way, other: null })); toStage() }} /> },
    { id: 'cost', name: 'Cost', title: 'What it costs', has: page.cost, of: () => <Cost page={page} t={t} /> },
    { id: 'fits', name: 'When it fits', title: 'When it fits', has: page.good?.length || page.bad?.length, of: () => <Fits page={page} /> },
    { id: 'mistakes', name: 'Mistakes', title: 'Common mistakes', has: page.mistakes?.length, of: () => <Mistakes page={page} /> },
    { id: 'code', name: 'Code', title: 'The code', has: page.code, of: () => <CodeOf page={page} model={model} /> },
    { id: 'related', name: 'Related models', title: 'Related models', has: page.related?.some((s) => MODELS.some((m) => m.slug === s)), of: () => <Related page={page} /> },
    { id: 'sources', name: 'Sources', title: 'Sources', has: page.sources?.length, of: () => <Sources page={page} /> },
  ].filter((p) => p.has)

  const onWay = useRef(null)
  useEffect(() => () => onWay.current?.(), [])
  const go = useCallback((id, how = still() ? 'auto' : 'smooth') => {
    const part = document.getElementById(id)?.closest('.mlm-part')
    if (!part) return
    setOpen((o) => new Set(o).add(part.id))
    requestAnimationFrame(() => { const el = document.getElementById(id); if (!el) return; onWay.current?.(); onWay.current = walkTo(el, how); el.focus({ preventScroll: true }) })
  }, [])
  // A link to a part opens it, also one inside the page.
  useEffect(() => { if (hash.length > 1) go(decodeURIComponent(hash.slice(1)), 'auto') }, [hash, go])
  const press = (e) => { const a = e.target.closest('a[href^="#"]'); if (!a || e.defaultPrevented) return; e.preventDefault(); walk(a.getAttribute('href').slice(1)) }
  const walk = (id) => { window.history.replaceState(window.history.state, '', `#${id}`); go(id) }

  return (
    <div className="mlm-lower" onClick={press}>
      <Toc parts={parts} onGo={walk} />
      <div className="mlm-parts">
        {parts.map((p) => <Part key={p.id} id={p.id} title={p.title} fold={fold} open={open.has(p.id)} onToggle={(on) => setOpen((o) => { if (o.has(p.id) === on) return o; const n = new Set(o); if (on) n.add(p.id); else n.delete(p.id); return n })}>{p.of()}</Part>)}
      </div>
    </div>
  )
}
