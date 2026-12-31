// What of a save goes along to the account. The server takes 64 KB for one key, and
// two keys can grow larger, both of Line Rider, where people draw as much as they
// like. Over 60 KB they travel like this:
//
//   linerider-levels   stars, open levels and the last place always go along. So do the
//                      drawings, except those of the first solved levels, as many as
//                      it takes: they stay on the device
//   linerider-track    the track of the free valley stays on the device as a whole
//
//   toSend(key, value, was)     what the account gets. `was` is what it has, null for
//                               nothing; the same again means there is nothing new
//   arrives(key, here, theirs)  what is written here when only the other side has
//                               changed something: a drawing never gives way to none
//   staysHere(key, value)       is a part of it on this device only?
//
// When both sides have changed something mergeSave is enough: it keeps every drawing.
import { mergeSave, text } from './saves.js'

export const ROOM = 60 * 1024
const LEVELS = 'linerider-levels', TRACK = 'linerider-track'
const bytes = (raw) => new TextEncoder().encode(raw).length
const large = (raw) => typeof raw === 'string' && raw.length > ROOM / 3 && bytes(raw) > ROOM
const plain = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : null)
const read = (raw) => { try { return plain(JSON.parse(raw)) } catch { return null } }
const drawings = (x) => Object.fromEntries(Object.entries(plain(x?.tracks) ?? {}).filter(([, t]) => Array.isArray(t) && t.some((s) => s?.pts?.length)))

// Solved levels first, from the beginning; the ones still to solve only if that is not enough.
function light(x) {
  const tracks = drawings(x), solved = plain(x.stars) ?? {}
  const order = Object.keys(tracks).sort((a, b) => Object.hasOwn(solved, b) - Object.hasOwn(solved, a) || a - b)
  for (let size = bytes(JSON.stringify({ ...x, tracks })); size > ROOM && order.length;) {
    const i = order.shift()
    size -= bytes(JSON.stringify(tracks[i])) + i.length + 4
    delete tracks[i]
  }
  return { ...x, tracks }
}

export const staysHere = (key, value) => (key === LEVELS || key === TRACK) && large(value)

export function toSend(key, value, was = null) {
  if (!staysHere(key, value)) return value
  if (key === TRACK) return was
  const x = read(value)
  if (!x) return value
  // Another device may have room for a drawing that has none here. That is no reason
  // to send, or the two would take turns for ever.
  const small = light(x), old = read(was), has = drawings(old)
  const known = old && text({ ...small, tracks: 0 }) === text({ ...old, tracks: 0 }) && Object.entries(small.tracks).every(([i, t]) => text(t) === text(has[i]))
  return known ? was : JSON.stringify(small)
}

export function arrives(key, here, theirs) {
  if (key !== LEVELS && key !== TRACK) return theirs
  if (key === TRACK || theirs === null) return large(here) ? mergeSave(key, here, theirs) : theirs
  const mine = read(here), got = read(theirs)
  if (!mine || !got) return theirs
  const had = drawings(mine), sent = large(here) ? light(mine).tracks : had, came = drawings(got), stay = {}
  for (const [i, t] of Object.entries(had)) {
    if (!came[i]) stay[i] = t
    // One that never left this device: nobody has changed it, theirs is another one.
    else if (!sent[i]) stay[i] = JSON.parse(mergeSave(TRACK, JSON.stringify(t), JSON.stringify(came[i])))
  }
  return Object.keys(stay).length ? JSON.stringify({ ...got, tracks: { ...got.tracks, ...stay } }) : theirs
}
