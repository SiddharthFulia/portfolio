// What the parts of the analysis share: work that takes a while and can be stopped, seeing that a picture is near, and its width.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { drive } from '../../core/analysis.js'
import { still } from '../../../components/redesign/motion'

const IDLE = { state: 'idle', value: null, now: null, error: null }
/**
 * const w = useWork(() => importanceOf(…), key, { auto })  → { state: 'idle' | 'working' | 'done' | 'failed', value, now (the newest step), start, stop }
 * Begins again when `key` changes, by itself with auto. Steps are told at most eight times a second. The last value stays while the next one is worked out.
 */
export function useWork(make, key, { auto = true } = {}) {
  const [s, set] = useState(IDLE), turn = useRef(0), latest = useRef(make)
  latest.current = make
  const start = useCallback(async () => {
    const mine = ++turn.current
    let told = 0
    set((old) => ({ ...old, state: 'working', now: null, error: null }))
    try {
      const value = await drive(latest.current(), { stop: () => mine !== turn.current, onStep: (now) => { const t = performance.now(); if (t - told > 120 && mine === turn.current) { told = t; set((old) => ({ ...old, now })) } } })
      if (mine === turn.current) set({ state: 'done', value, now: null, error: null })
    } catch (e) { if (mine === turn.current) set((old) => ({ ...old, state: 'failed', error: String(e?.message ?? e) })) }
  }, [])
  const stop = useCallback(() => { turn.current++; set((old) => ({ ...old, state: old.value ? 'done' : 'idle', now: null })) }, [])
  const before = useRef(key)
  useEffect(() => {
    if (before.current !== key) { before.current = key; turn.current++; set(IDLE) }
    if (auto) start()
    return () => { turn.current++ }
  }, [key, auto, start])
  return { ...s, start, stop }
}

/**
 * Goes to a part of the page and gives it the focus. Parts on the way are worked out as they come near and grow, so the goal moves: it is
 * followed until the page rests. A wheel, a finger or a key ends that at once.
 */
export function goTo(el) {
  if (!el) return
  const way = (behavior) => el.scrollIntoView({ behavior, block: 'start' }), from = performance.now(), ends = ['wheel', 'touchstart', 'pointerdown', 'keydown']
  let on = true, last = null, rest = 0, mends = 0
  const end = () => { on = false; ends.forEach((e) => window.removeEventListener(e, end)) }
  const look = () => {
    if (!on) return
    const top = el.getBoundingClientRect().top, off = top - (parseFloat(getComputedStyle(el).scrollMarginTop) || 0)
    rest = last !== null && Math.abs(top - last) < 0.5 ? rest + 1 : 0
    last = top
    if (rest > 4 && Math.abs(off) > 3 && mends < 8) { way('auto'); mends++; rest = 0; last = null }
    if (rest > 50 || performance.now() - from > 5000) end(); else requestAnimationFrame(look)
  }
  way(still() ? 'auto' : 'smooth'); el.focus({ preventScroll: true })
  ends.forEach((e) => window.addEventListener(e, end, { passive: true })); requestAnimationFrame(look)
}

/** True from the moment the element comes near the screen. */
export function useNear(ref, margin = '240px') {
  const [near, set] = useState(false)
  useEffect(() => {
    if (near || !ref.current) return undefined
    const io = new IntersectionObserver((l) => { if (l.at(-1).isIntersecting) set(true) }, { rootMargin: margin })
    io.observe(ref.current)
    return () => io.disconnect()
  }, [near, ref, margin])
  return near
}
/** [ref, width in pixels], 0 until it is known. */
export function useWidth() {
  const ref = useRef(null), [w, set] = useState(0)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return undefined
    const see = () => set(Math.round(el.clientWidth))
    see()
    const ro = new ResizeObserver(see)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return [ref, w]
}
/** The same table as before when nothing in it changed, even if it was built anew for this drawing. */
export function useSame(data) {
  const last = useRef(data), a = last.current
  if (a !== data && !(a && data && a.n === data.n && a.d === data.d && list(a.X, data.X) && list(a.y, data.y) && (a.names ?? []).join('|') === (data.names ?? []).join('|') && list(a.missing, data.missing) && kinds(a) === kinds(data))) last.current = data
  return last.current
}
const kinds = (t) => (t.columns ?? []).map((c) => `${c?.kind}${c?.classes?.length ?? ''}`).join()
function list(a, b) {
  if (a === b) return true
  if (!a || !b || a.length !== b.length) return false
  for (let i = 0; i < a.length; i++) if (!Object.is(a[i], b[i])) return false
  return true
}
