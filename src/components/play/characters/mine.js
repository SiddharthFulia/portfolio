// My characters: up to eight, in this browser and, through the rooms' connection,
// on the server under this browser's key.
//
// Who has changed nothing here is the one on their card (lib/player/card.js): its
// name, its figure in their own clothes. What changes on the card changes here. A name
// typed here stays here; another person put on here goes onto the card.
//
//   const { list, at, me } = useMine()      me = { name, look }
//   mine.wear({ name, look })               the one I am at the moment looks like this from now on
//   mine.pick(i)  mine.add()  mine.drop(i)
import { useEffect, useSyncExternalStore } from 'react'
import { notice } from '../../../lib/notice'
import { anyName, listen as onCard, wear as putOnCard, who } from '../../../lib/player/card'
import { anyLook, cleanLook, PEOPLE } from '../shared/look.js'
import { cleanName } from '../shared/names.js'
import { LIMITS } from '../shared/protocol.js'
import { rooms, useRooms } from '../net/link'

const KEY = 'sid-play-characters', MOST = LIMITS.characters
const fresh = (slot) => ({ slot, name: '', look: anyLook(Math.random) })
const known = (c) => ({ slot: c.slot, name: c.name, look: cleanLook(c.look) })

function read() {
  try {
    const { at = 0, list, gone = [], card } = JSON.parse(localStorage.getItem(KEY)) ?? {}
    const good = list.filter((c) => Number.isInteger(c?.slot)).slice(0, MOST).map((c) => ({ slot: c.slot, name: String(c.name ?? ''), look: cleanLook(c.look) }))
    if (good.length) return { at: Math.min(at, good.length - 1), list: good, gone, card, own: true }
  } catch { /* nothing saved yet, or no storage */ }
  return { at: 0, list: [{ slot: 0, name: '', look: cleanLook({ who: who().figure }) }], gone: [], own: false }
}

let instead = null // { of, name, say }: the tables don't take the name on the card
function nameAtTables() {
  const { name } = who()
  if (instead?.of !== name && cleanName(name).name) return name
  return (instead?.of === name ? instead : refuse(name)).name
}
const refuse = (of) => (instead = { of, name: anyName(of), say: true })

/** The hat and the bag somebody has of their own go with them. */
export const dressAs = (look, id) => cleanLook({ ...look, who: id, hat: look.hat === 'none' && PEOPLE[id].hat && !PEOPLE[look.who].hat ? 'own' : look.hat })

/** The card has the last word on the figure, and on every name that nobody typed here. */
function follow(s) {
  const { id = '', name, figure } = who(), before = s.card ?? {}, here = nameAtTables()
  const other = before.id !== undefined && before.id !== id // somebody has logged in or out: not the name of the person before
  const list = s.list.map((c, i) => {
    const next = !c.name || other || [before.name, before.here].includes(c.name) ? here : c.name
    const look = i !== s.at || !figure || c.look.who === figure ? c.look : s.own ? dressAs(c.look, figure) : cleanLook({ who: figure })
    return next === c.name && look === c.look ? c : { ...c, name: next, look }
  })
  return { ...s, list, card: { id, name, here } }
}

let state = null, saving = 0
const listeners = new Set()
const now = () => (state ??= withMe(follow(read())))
const withMe = (s) => ({ ...s, me: s.list[s.at] })
function set(next) {
  state = withMe(next)
  // Nothing is kept of somebody who is just the one on their card, neither here nor by the rooms.
  if (state.own) try { localStorage.setItem(KEY, JSON.stringify({ at: state.at, list: state.list, gone: state.gone, card: state.card })) } catch { /* private mode */ }
  listeners.forEach((f) => f())
}
function put(change) {
  set({ ...now(), ...change, own: true })
  putOnCard(state.me.look.who)
}
onCard(() => { if (state) set(follow(state)) })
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

/** The rooms have refused the name on the card (they may know a newer list than this page): another one, and one sentence about it. */
let heard = null
function refused(no) {
  if (no?.code !== 'NAME' || no === heard) return
  heard = no
  if (now().me.name !== who().name) return // typed here: the dressing room says why
  refuse(who().name)
  set(follow(state))
}

/** The rooms have this character just as it is here. */
export function isKept(c, chars) {
  const there = chars?.find((t) => t.slot === c.slot)
  return !!there && there.name === c.name && JSON.stringify(cleanLook(there.look)) === JSON.stringify(c.look)
}

/** Tells the rooms who I am, and brings both lists together once a connection stands. */
export function useMeInRooms() {
  const { me } = useMine(), { chars, unkept } = useRooms()
  useEffect(() => { const t = setTimeout(rooms.me, 250, me.name, me.look); return () => clearTimeout(t) }, [me])
  useEffect(() => refused(unkept), [unkept])
  useEffect(() => {
    if (!instead?.say) return
    instead.say = false
    notice.info(`“${instead.of}” can’t be used at the tables, so here you are ${instead.name}.`, { duration: 6 })
  }, [me.name])
  useEffect(() => {
    if (!chars) return
    // Nobody has chosen anything here: then those the rooms know from before are the right ones.
    if (chars.length && !now().own) { put({ at: 0, list: chars.slice(0, MOST).map(known) }); return }
    if (!now().own) return
    const { list, gone } = now(), missing = chars.filter((c) => !list.some((l) => l.slot === c.slot))
    for (const c of missing) if (gone.includes(c.slot)) rooms.drop(c.slot)
    const back = missing.filter((c) => !gone.includes(c.slot)).slice(0, MOST - list.length)
    if (back.length) put({ list: [...list, ...back.map(known)] })
    for (const l of list) if (l.name && !isKept(l, chars)) rooms.save(l)
  }, [chars])
}
