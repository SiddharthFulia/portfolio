// The languages and versions somebody can choose right now.
//
//   languagesNow()     at once: what the browser does by itself, and what the server said last
//   loadLanguages()    asks the server, then the same list; never throws
//
//   { id, name, versions: [{ id, name, default }], ready, where, run, soon }
//     where   where a Submit runs: 'server' ours · 'here' in the browser · 'service' the public compiler service
//     run     the same for Run: JavaScript and Python do the samples in the browser
//     ready   can be run at all right now
//     soon    nothing can run it yet: to be shown, not to be chosen
import { LANGUAGES, STANDARD } from '../code/languages.js'

const FRESH = 60_000
let known = null, at = 0, asking = null, lost = false

export const languagesNow = () => LANGUAGES.map(({ id, name, runs }) => {
  const there = known?.languages.find((l) => l.id === id), versions = there?.versions ?? [], on = !!known?.ready && !!there?.ready && versions.length > 0, here = runs === 'here', other = here ? 'here' : STANDARD.includes(id) ? 'service' : 'server'
  return { id, name, versions, where: on ? 'server' : other, run: here ? 'here' : on ? 'server' : other, ready: on || other !== 'server', ...(!on && other === 'server' && !versions.length && { soon: true }) }
})
/** Did the last question to the server stay without an answer? */
export const serverLost = () => lost
/** { waiting, running, slots } of the server, when it has said so. */
export const queueNow = () => known?.queue ?? null

const read = (d) => ({
  ready: d?.ready !== false, queue: d?.queue ?? null,
  languages: (Array.isArray(d?.languages) ? d.languages : []).map((l) => ({ id: l.id, ready: l.ready !== false, versions: (l.versions ?? []).map((v) => ({ id: String(v.id), name: String(v.name), default: !!v.default, ...(v.standard && { standard: v.standard }) })) })),
})
export function loadLanguages({ fresh = false } = {}) {
  if (!fresh && at && Date.now() - at < FRESH) return Promise.resolve(languagesNow())
  asking ??= import('./line.js').then((line) => line.languagesThere()).then((d) => { known = read(d); at = Date.now(); lost = false }, (e) => {
    lost = e.code !== 'OLD'
    // A server that is away for a moment still has what it had. One without a judge has nothing.
    if (e.code === 'OLD') { known = null; at = Date.now() } else if (known) known = { ...known, ready: false }
  }).then(languagesNow).finally(() => { asking = null })
  return asking
}
/** What a refused run has taught: the list is right before the next question is asked. */
export const notReady = () => { if (known) known = { ...known, ready: false }; at = 0 }
