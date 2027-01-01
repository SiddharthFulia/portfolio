// A real run of every way to train, for comparing them: on the data, the settings and the
// seed of the run above, with one clock for all. They begin when somebody gets there.
import { useCallback, useEffect, useRef, useState } from 'react'
import { Training } from '../run/training'
import { Together } from './together'

const SETTLE = 400
export function useWayRuns({ page, model }, data, { set, drawn, seed, params }) {
  const [runs] = useState(() => model.ways.map(() => new Training()))
  const [all, setAll] = useState(null), [wanted, setWanted] = useState(false), ran = useRef(null)
  const ready = !(model.needs || model.worlds) || data?.id === set, key = JSON.stringify([set, drawn, seed, params])
  const want = useCallback(() => setWanted(true), [])
  useEffect(() => {
    if (!wanted || !ready || ran.current === key) return undefined
    const t = setTimeout(() => {
      ran.current = key
      model.ways.forEach((w, i) => runs[i].start({ slug: page.slug, data, way: w.id, params, seed, show: page.stage.show }, { play: false }))
      setAll((old) => { old?.end(); return new Together(runs) })
    }, ran.current ? SETTLE : 0)
    return () => clearTimeout(t)
  }, [wanted, ready, key, runs, page, model, data, params, seed])
  useEffect(() => () => runs.forEach((r) => r.end()), [runs])
  return { runs, all, want }
}

/** Calls `want` when `box` comes near the screen for the first time. */
export function useNear(box, want) {
  useEffect(() => {
    const io = new IntersectionObserver((list) => { if (list.at(-1).isIntersecting) { io.disconnect(); want() } }, { rootMargin: '300px' })
    io.observe(box.current)
    return () => io.disconnect()
  }, [box, want])
}
/** Something that plays only while `box` is on the screen. */
export function usePlaysIn(box, run) {
  useEffect(() => {
    if (!run) return undefined
    const io = new IntersectionObserver((list) => run.setSeen(list.at(-1).isIntersecting && !document.hidden)), tab = () => run.setSeen(!document.hidden)
    io.observe(box.current); document.addEventListener('visibilitychange', tab)
    return () => { io.disconnect(); document.removeEventListener('visibilitychange', tab) }
  }, [box, run])
}
