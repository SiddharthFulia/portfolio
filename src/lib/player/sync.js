// Keeps the progress in this browser and the progress in the account the same.
// Loaded only for somebody who is logged in. Nothing in here touches the browser
// itself, so a test can run two devices against one account.
//
//   const sync = makeSync({ box, ask, of, isSave, mergeSave, onlyBetter, toSend, arrives })
//   await sync.run()        fetches, merges, sends     { ok, changed: [keys that are new here] } or { ok: false, why }
//   await sync.push()       only sends
//   sync.waiting()          what this browser has and the account doesn't
//   sync.news()             is there something that wasn't offered yet?
//   sync.refused()          what of it the account doesn't take: [{ why: 'KEY' | 'SIZE' | 'FULL', say }]
//
// For every key it remembers the value both sides had last ('sid-sync'). So it can
// tell who has changed something: what only one side changed takes the place of the
// old value, what both changed is merged. A value that can only get better is
// merged in any case: a second tab may still hold an old one in its memory.
// What is too large for the account goes along in part (travel.js): then it has the
// last of what was sent, and not what lies here.
// `of` says which account it is, and an ID alone doesn't: it can be deleted and taken
// again. Then what the old one had would look like something deleted on another device.
import { RESULTS, SYNC } from './keys.js'

const PART = 300_000        // characters in one request
const LAST_BREATH = 55_000  // what a browser still sends for a page that is being closed
const read = (raw) => { try { return JSON.parse(raw) } catch { return null } }

export function makeSync({ box, ask, of, isSave, mergeSave, onlyBetter, toSend, arrives, lock = (work) => work() }) {
  const no = new Map() // key → { value, why, say }: the server didn't take it, so it isn't offered again before it changes
  let changed = new Set()
  let full = 0, fullSay // so many results at the front of the list found no room, and what the server said

  // { key: [number of the version, value] }
  const load = () => { const all = read(box.get(SYNC)); return all?.of === of && all.base ? all.base : {} }
  const keep = (base) => { try { box.set(SYNC, JSON.stringify({ of, base })) } catch { /* no room: then everything is compared once more next time */ } }
  const put = (key, value) => {
    if (box.get(key) === value) return
    if (value === null) box.drop(key); else box.set(key, value)
    changed.add(key)
  }

  function waiting() {
    const base = load(), out = []
    for (const key of new Set([...box.keys().filter(isSave), ...Object.keys(base)])) {
      const [rev, was] = base[key] ?? [0, null]
      let value = toSend(key, box.get(key), was)
      if (value === was) continue
      if (onlyBetter(key)) {
        const best = mergeSave(key, value, was)
        if (best !== value) put(key, value = best)
        if (value === was) continue
      }
      if (no.get(key)?.value !== value || !no.has(key)) out.push({ key, value, rev })
    }
    return out
  }

  /** Both have changed it. */
  function meet(base, key, theirs) {
    const mine = box.get(key)
    put(key, mergeSave(key, mine, theirs.value))
    if (theirs.value === null) delete base[key]; else base[key] = [theirs.rev, theirs.value]
  }

  async function push({ closing = false } = {}) {
    let room = closing ? LAST_BREATH : Infinity
    for (let round = 0; round < 6; round++) {
      const all = waiting()
      if (!all.length) return { ok: true }
      while (all.length) {
        const part = []
        for (let size = 0; all.length && (!part.length || size + (all[0].value?.length ?? 0) < PART);) { size += all[0].value?.length ?? 0; part.push(all.shift()) }
        const size = JSON.stringify(part).length
        if (size > room) return { ok: false, why: 'LATER' }
        room -= size
        const { data, error, say } = await ask('saves', { method: 'PUT', body: { changes: part }, keepalive: closing })
        if (error) return { ok: false, why: error }
        const base = load()
        for (const { key, value } of part) {
          const rev = data.saved[key], theirs = data.conflicts[key]
          if (theirs) meet(base, key, theirs)
          else if (rev) base[key] = [rev, value]
          else if (rev === 0) delete base[key] // it is gone on both sides
          if (theirs || rev !== undefined) no.delete(key)
          else no.set(key, { value, why: data.refused?.[key], say })
        }
        keep(base)
      }
      if (closing) return { ok: true }
    }
    return { ok: !waiting().length, why: 'LATER' } // another device changes the same thing all the time
  }

  async function pull() {
    no.clear(); full = 0 // there may be room again
    // Taken before asking: what a game writes while the answer is on its way
    // comes from its memory and is not a step forward.
    const before = load(), had = Object.fromEntries(box.keys().filter(isSave).map((key) => [key, box.get(key)]))
    const untouched = (key) => { const was = before[key]?.[1] ?? null; return toSend(key, had[key] ?? null, was) === was }
    const { data, error } = await ask('saves')
    if (error) return { ok: false, why: error }
    const base = load()
    for (const [key, theirs] of Object.entries(data.saves)) {
      if (!isSave(key) || theirs.rev === base[key]?.[0]) continue
      if (untouched(key) && !onlyBetter(key)) { put(key, arrives(key, box.get(key), theirs.value)); base[key] = [theirs.rev, theirs.value] } else meet(base, key, theirs)
    }
    for (const key of Object.keys(base)) {
      if (Object.hasOwn(data.saves, key)) continue
      if (untouched(key) && !onlyBetter(key)) put(key, arrives(key, box.get(key), null))
      delete base[key]
    }
    keep(base)
    return { ok: true }
  }

  const list = () => { const all = read(box.get(RESULTS)); return Array.isArray(all) ? all : [] }
  async function results() {
    let many = 200
    while (list().length > full) {
      const part = list().slice(full, full + many)
      const { data, error, say } = await ask('results', { method: 'PUT', body: { results: part } })
      if (error === 'VALIDATION' && many > 1) { many = 1; continue } // one of them is broken: only that one is dropped
      if (error && error !== 'VALIDATION') return
      // On its first day an account takes fewer. Those wait at the front, for tomorrow.
      const now = list(), wait = part.filter((_, i) => data?.refused?.[i] === 'FULL')
      const rest = [...now.slice(0, full), ...wait, ...now.slice(full + part.length)] // more may have come in
      if (rest.length) box.set(RESULTS, JSON.stringify(rest)); else box.drop(RESULTS)
      full += wait.length
      if (wait.length) fullSay = say
    }
  }

  const during = (work) => lock(async () => {
    changed = new Set()
    const done = await work()
    return { ...done, changed: [...changed] }
  })
  return {
    waiting,
    news: () => waiting().length > 0 || list().length > full,
    refused: () => { const base = load(); return [...[...no].filter(([key, { value }]) => toSend(key, box.get(key), base[key]?.[1] ?? null) === value).map(([, not]) => not), ...(full ? [{ why: 'FULL', say: fullSay }] : [])] },
    push: (how) => during(async () => { const done = await push(how); if (done.ok && !how?.closing) await results(); return done }),
    run: () => during(async () => { const got = await pull(); if (!got.ok) return got; const done = await push(); if (done.ok) await results(); return done }),
  }
}
