// The place that picks itself: where is this run done first? Worked out again whenever the lines change, until somebody presses Train.
//
//   const auto = useAuto(job)          job as for <Where>; null while there is none
//     where   'browser' | 'server' | 'gpu'      can   false when no place can take it, with `fit` like a place of need.js
//     ms      until it is done, with the wait and the sending; null where nobody can say     say   what was picked and why, in a sentence or two     note   what goes there, or null
//   usePlaces(job)                     the same with what it was picked from: { status, places, auto }
//   t.start({ …, where: auto.where, auto: true })      away from this browser the server then takes the better of its two places, and may move the run while it waits
//
// A small table stays in the browser, whatever the lines are like: it is done there before it would have been sent, and that is
// what leaves room for everybody else. So does a file that is learned in pieces: elsewhere all of it is sent, once for each pass.
import { useEffect, useMemo, useState } from 'react'
import { loadNumbers } from '../load.js'
import { speed } from '../run/speed.js'
import { about, IN } from './fmt.js'
import { LONG, placeFor, placesFor } from './need.js'
import { useStatus } from './status.js'

const QUICK = 20_000           // so long nobody minds
const SOONER = 15_000          // less than that is not worth a journey
const UP = 1000, BACK = 1000   // bytes a millisecond on a usual line; ms for the order and the result
const cap = (t) => t.replace(/^./, (c) => c.toUpperCase())

/** Until it is done there: the wait, the sending and the work. What would be cut off counts twice. */
const until = ({ wait, need, cut }) => (!wait || wait.ms === null || need.ms === null ? Infinity : wait.ms + need.send / UP + BACK + need.ms * (cut ? 2 : 1))
const stays = (here) => here.can && (here.streams || here.need.ms === null || here.need.ms <= QUICK)

/** `before`: what was picked a moment ago. It only changes when the other one is clearly better, so that it does not go to and fro. */
export function choose(places, before = null) {
  const [here, ...far] = places, own = here.need.ms, time = own === null ? '' : `, ${about(own)}`
  const pick = (p, ms, say) => ({ where: p.id, can: true, ms, say, note: p.id === 'browser' ? null : p.sent && !p.sample && !p.cut ? 'The table is sent there for this run.' : p.say, fit: null })
  const stay = (why) => pick(here, own, `In this browser${time}${here.streams ? ', piece by piece' : ''}. ${why}`)
  if (stays(here)) return stay('Nothing has to be sent and there is no line.')
  const open = far.filter((p) => p.can && p.wait).map((p) => ({ p, ms: until(p) * (p.id === before ? 0.8 : 1) })).sort((a, b) => a.ms - b.ms), best = open[0]?.p, ms = best ? until(best) : Infinity
  const there = (why) => pick(best, ms === Infinity ? null : ms, `${cap(IN[best.id])}${ms === Infinity ? '' : `, ${about(ms)}${best.wait.ms > 1000 ? ' with the wait' : ''}`}. ${why}`)
  if (!here.can) {
    if (best) return there(here.code === 'TOO_BIG' ? 'It is too much for this browser.' : 'This browser can’t take it.')
    const nearest = [here, ...far].filter((p) => p.fit).sort((a, b) => b.fit.rows - a.fit.rows)[0] ?? here
    return { where: nearest.id, can: false, ms: null, say: `${far.some((p) => p.state.word === 'Asking') ? 'It is too much for this browser. Looking whether another place can take it.' : `No place can take it as it is. ${nearest.say ?? ''}`}`.trim(), note: null, fit: nearest.fit }
  }
  if (far.some((p) => p.state.word === 'Asking')) return stay('Looking whether another place would be quicker.')
  if (!best) return stay(far.every((p) => p.code === 'NO_MODEL') ? 'This model is only trained here.' : far.some((p) => p.state.word === 'No answer') ? 'The server does not answer right now.' : far.some((p) => ['TOO_BIG', 'PIECES_USED'].includes(p.code)) ? 'It is too much for the other places.' : 'No other place can take it right now.')
  if (ms === Infinity) return stay('It can begin at once. The wait elsewhere is not known.')
  if (best.wait.ms > LONG) return stay(`It can begin at once. Elsewhere the wait is ${about(best.wait.ms)}.`)
  const firm = before === 'browser' ? 0.85 : before ? 1.25 : 1 // what was picked stays until the other one is clearly better
  return ms < own * 0.6 * firm && own - ms > SOONER / firm ? there(`This browser would need ${about(own)}.`) : stay('Elsewhere it would not be done much sooner.')
}

/** The numbers of a model: given with the job, else loaded by its name. */
function useNumbers(job) {
  const [loaded, setLoaded] = useState(null), { model = null, slug } = job ?? {}
  useEffect(() => { let on = true; if (!model && slug) loadNumbers(slug).then((m) => on && setLoaded(m), () => {}); return () => { on = false } }, [model, slug])
  return model ?? (loaded?.slug === slug ? loaded : null)
}
// Two parts of a page that ask about the same run get the same answer, also when one of them came later.
let last = { key: null, where: null }
function chosen(job, places) {
  const key = JSON.stringify([job.slug, job.rows, job.columns, job.classes, job.params, job.way, Boolean(job.file || job.large), job.from?.set]), auto = choose(places, last.key === key ? last.where : null)
  last = { key, where: auto.where }
  return auto
}

/**
 * The place a page names beside the choice. While a run is at work (busy) that is where it is now (at), also when it has gone over to the other
 * place after it was ordered, until the visitor picks another one for the next run.
 */
export const placeShown = ({ picked, best, busy, ordered, at }) => {
  const byItself = picked === 'auto'
  return busy && (byItself || picked === ordered) ? at ?? ordered ?? best : byItself ? best : picked
}

const NONE = { where: 'browser', can: true, ms: null, say: null, note: null, fit: null }
export function useAuto(job) {
  const model = useNumbers(job), here = useMemo(() => (job && model ? placeFor('browser', job, model, null, speed()) : null), [job, model])
  const status = useStatus(Boolean(here) && !stays(here)) // nobody has to ask how the lines are for what stays here anyway
  return useMemo(() => (here ? chosen(job, stays(here) ? [here] : placesFor(job, model, status, speed())) : NONE), [job, model, here, status])
}
export function usePlaces(job) {
  const status = useStatus(), model = useNumbers(job)
  return useMemo(() => { const places = placesFor(job, model, status, speed()); return { status, places, auto: model ? chosen(job, places) : NONE } }, [job, model, status])
}
