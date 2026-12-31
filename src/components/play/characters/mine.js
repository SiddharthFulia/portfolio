// My characters: up to eight, in this browser and, through the rooms' connection,
// on the server under this browser's key. The first visit finds a random one.
//
//   const { list, at, me } = useMine()      me = { name, look }
//   mine.wear({ name, look })               the one I am at the moment looks like this from now on
//   mine.pick(i)  mine.add()  mine.drop(i)
import { useEffect, useSyncExternalStore } from 'react'
import { anyLook, cleanLook } from '../shared/look.js'
import { LIMITS } from '../shared/protocol.js'
import { rooms, useRooms } from '../net/link'

const KEY = 'sid-play-characters', MOST = LIMITS.characters
const fresh = (slot) => ({ slot, name: '', look: anyLook(Math.random) })
const known = (c) => ({ slot: c.slot, name: c.name, look: cleanLook(c.look) })

function read() {
  try {
    const { at = 0, list, gone = [] } = JSON.parse(localStorage.getItem(KEY)) ?? {}
    const good = list.filter((c) => Number.isInteger(c?.slot)).slice(0, MOST).map((c) => ({ slot: c.slot, name: String(c.name ?? ''), look: cleanLook(c.look) }))
    if (good.length) return { at: Math.min(at, good.length - 1), list: good, gone }
  } catch { /* nothing saved yet, or no storage */ }
  return { at: 0, list: [fresh(0)], gone: [] }
}

let state = null, saving = 0
const listeners = new Set()
const now = () => (state ??= withMe(read()))
const withMe = (s) => ({ ...s, me: s.list[s.at] })
function put(change) {
  state = withMe({ ...now(), ...change })
  try { localStorage.setItem(KEY, JSON.stringify({ at: state.at, list: state.list, gone: state.gone })) } catch { /* private mode */ }
  listeners.forEach((f) => f())
}
const listen = (f) => { listeners.add(f); return () => listeners.delete(f) }
export const useMine = () => useSyncExternalStore(listen, now)

export const mine = {
  wear({ name, look }) {
    const { list, at } = now(), next = { ...list[at], name, look }
    put({ list: list.map((c, i) => (i === at ? next : c)) })
    clearTimeout(saving) // while they still try things on, nothing goes to the server
    if (name) saving = setTimeout(rooms.save, 900, next)
  },
  pick(at) { put({ at }) },
  add() {
    const { list, gone } = now()
    if (list.length >= MOST) return
    const slot = Array.from({ length: MOST }, (_, i) => i).find((i) => !list.some((c) => c.slot === i))
    put({ list: [...list, { ...fresh(slot), name: now().me.name }], at: list.length, gone: gone.filter((s) => s !== slot) })
  },
  drop(i) {
    const { list, at, gone } = now(), { slot } = list[i]
    if (list.length < 2) return
    clearTimeout(saving)
    put({ list: list.filter((_, k) => k !== i), at: at > i || at === list.length - 1 ? at - 1 : at, gone: [...gone, slot] })
    rooms.drop(slot)
  },
}

/** The rooms have this character just as it is here. */
export function isKept(c, chars) {
  const there = chars?.find((t) => t.slot === c.slot)
  return !!there && there.name === c.name && JSON.stringify(cleanLook(there.look)) === JSON.stringify(c.look)
}

/** Tells the rooms who I am, and brings both lists together once a connection stands. */
export function useMeInRooms() {
  const { me } = useMine(), { chars } = useRooms()
  useEffect(() => { const t = setTimeout(rooms.me, 250, me.name, me.look); return () => clearTimeout(t) }, [me])
  useEffect(() => {
    if (!chars) return
    // Nobody has named the ones here: then those the rooms know from before are the right ones.
    if (chars.length && !now().list.some((c) => c.name)) { put({ at: 0, list: chars.slice(0, MOST).map(known) }); return }
    const { list, gone } = now(), missing = chars.filter((c) => !list.some((l) => l.slot === c.slot))
    for (const c of missing) if (gone.includes(c.slot)) rooms.drop(c.slot)
    const back = missing.filter((c) => !gone.includes(c.slot)).slice(0, MOST - list.length)
    if (back.length) put({ list: [...list, ...back.map(known)] })
    for (const l of list) if (l.name && !isKept(l, chars)) rooms.save(l)
  }, [chars])
}
