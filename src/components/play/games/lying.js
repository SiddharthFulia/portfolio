// How a long table lies on this screen: sideways, upright, or whichever suits the
// window. The one who looks chooses it. It is kept on this device and told to nobody.
//
//   const { way, across } = useLying('glass-hockey')     way: a key of WAYS, across: how it lies now
//   lying.choose(game, way)
//
// A game whose table can be turned stands in TURNS. Its scene asks how to lay it with
// lying.lay(game, w, h) → across, for the size of its picture, and hears of a new
// choice with lying.hear(fn) → stop.
import { useSyncExternalStore } from 'react'

export const TURNS = ['glass-hockey']
export const WAYS = [{ key: 'auto', label: 'Auto' }, { key: 'across', label: 'Sideways' }, { key: 'upright', label: 'Upright' }]

// By itself a phone shows the larger table of the two, so it follows how the phone is
// held. A computer keeps it sideways until the window is clearly taller than wide.
const hand = window.matchMedia('(pointer: coarse)')
const lies = (way, w, h) => (way === 'auto' ? w > h * (hand.matches ? 1.15 : 0.85) : way === 'across')

const key = (game) => `play.lies.${game}`, now = {}, ears = new Set()
const kept = (game) => { try { return WAYS.find((w) => w.key === localStorage.getItem(key(game)))?.key ?? 'auto' } catch { return 'auto' } }
const first = (way) => ({ way, across: lies(way, window.innerWidth, window.innerHeight) })
const of = (game) => (now[game] ??= first(kept(game)))
const set = (game, more) => { now[game] = { ...of(game), ...more }; ears.forEach((f) => f()) }

export const lying = {
  hear(fn) { ears.add(fn); return () => ears.delete(fn) },
  lay(game, w, h) {
    const across = lies(of(game).way, w, h)
    if (across !== of(game).across) set(game, { across })
    return across
  },
  choose(game, way) {
    try { localStorage.setItem(key(game), way) } catch { /* private mode: until the tab closes */ }
    set(game, first(way))
  },
}
export const useLying = (game) => useSyncExternalStore(lying.hear, () => of(game))
