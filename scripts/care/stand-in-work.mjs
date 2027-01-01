// The second half of the stand-in (stand-in.mjs): what is at work on the server and what a
// restart makes of it, and the PC with the graphics card. All of it is made up, by the same
// interface as the real ones: services/care/work and services/pc in sid-be.
const MB = 1024 ** 2, GB = 1024 ** 3, iso = (at = Date.now()) => new Date(at).toISOString(), ago = (s) => iso(Date.now() - s * 1000)
const wait = (ms) => new Promise((go) => setTimeout(go, ms))

/* ── What is at work ── */
const HOME = { api: 'sid-be', rooms: 'sid-be', learning: 'sid-be', messages: 'sid-be-consumer', editor: 'sid-be-editor' }
export const freshWork = () => ({
  items: [
    { id: 'w1', kind: 'combine', label: 'Joining videos', where: 'api', startedAt: ago(95), progress: 0.62, normal: 'finishes', force: 'begins-again' },
    { id: 'w2', kind: 'cut', label: 'Cutting a video', where: 'api', startedAt: ago(11), progress: null, normal: 'finishes', force: 'ends' },
    { id: 'w3', kind: 'film', label: 'A film on the way to its next shot', where: 'api', startedAt: ago(1260), progress: null, normal: 'goes-on', force: 'goes-on' },
    { id: 'w4', kind: 'chat', label: 'An answer of the agents', where: 'messages', startedAt: ago(7), progress: null, normal: 'finishes', force: 'goes-back' },
    { id: 'w5', kind: 'export', label: 'Making a film in the editor', where: 'editor', startedAt: ago(140), progress: 0.18, normal: 'goes-back', force: 'goes-back' },
    { id: 'w6', kind: 'learning', label: 'A model that learns from a large file', where: 'learning', startedAt: ago(4100), progress: 0.41, normal: 'goes-on', force: 'goes-on' },
    { id: 'w7', kind: 'match', label: 'Matches of /play: 1 room, 2 players', where: 'rooms', startedAt: null, progress: null, normal: 'goes-on', force: 'goes-on' },
    { id: 'w8', kind: 'video', label: 'A video', where: 'pc', startedAt: ago(70), progress: 0.3, normal: 'goes-on', force: 'goes-on' },
  ],
  waiting: [{ queue: 'Videos', count: 3 }, { queue: 'Agent chat', count: 1 }], requests: { open: 2, slowest: [{ route: '/combine', ms: 4200 }] }, streams: 4, ending: null,
})
const PROCESSES = ['sid-be', 'sid-be-consumer', 'sid-be-editor', 'face-service']
const WITHOUT = { finishes: 'kept', 'goes-on': 'kept', 'begins-again': 'kept', 'goes-back': 'gave-back', ends: 'cut' }

/** Carries out a restart as care.sh and the three processes do together. `tell(line)` writes into its log. */
export async function restartWork({ job, work, tell, slow, offNet, away, hold, alive, stopped }) {
  const names = job.kind === 'deploy' ? PROCESSES.slice(0, 3) : job.ids[0] === 'all' ? PROCESSES : job.ids, mine = (i) => names.includes(HOME[i.where]), of = (i) => HOME[i.where]
  const list = work.items.filter(mine), still = new Set(list.map((i) => i.id)), shown = ({ id, kind, label, where, startedAt, progress, normal, force }) => ({ id, kind, label, where, startedAt, progress, normal, force })
  const say = (i, state) => { tell({ step: 'item', of: of(i), id: i.id, state }); if (['finished', 'done'].includes(state)) { still.delete(i.id); work.items = work.items.filter((x) => x !== i) } }
  const told = () => { for (const name of names.slice(0, 3)) tell({ step: 'affected', of: name, items: list.filter((i) => of(i) === name).map(shown) }) }, open = new Set(), deploy = job.kind === 'deploy'
  if (job.mode === 'force') { if (list.length) tell({ step: 'affected', items: list.map(shown) }); tell( /* one list for all, as the API writes it */{ step: 'force', say: 'Everything that is at work is ended now.' }) }
  if (job.mode !== 'force') {
    const until = Date.now() + 120_000
    work.ending = { since: iso(), until: iso(until) }
    tell({ step: 'wait', say: 'What is at work may end first. That takes two minutes at most.' })
    await wait(slow(300)); if (!alive()) return
    told()
    for (const i of list) if (i.normal === 'finishes') { open.add(i); say(i, 'finishing') }
    await wait(slow(700)); for (const i of list) if (i.normal === 'goes-back') say(i, 'gave-back'); else if (i.normal === 'goes-on') say(i, 'kept')
    for (const i of [...open].reverse()) { // one after the other gets done, the last of them takes `hold`
      const end = Date.now() + (i.id === 'w1' ? hold : slow(1200))
      while (Date.now() < end && !job.forced && alive()) await wait(60)
      if (!alive()) return
      if (job.forced) break
      open.delete(i); say(i, 'finished')
    }
    if (job.forced) tell({ step: 'affected', items: list.filter((i) => still.has(i.id)).map(shown) })
    if (job.forced) tell({ step: 'force', say: 'Everything that is at work is ended now.' })
  }
  for (const i of job.mode === 'force' || job.forced ? (job.forced ? [...open] : list) : []) say(i, WITHOUT[i.force])
  const gone = list.filter((i) => still.has(i.id)), cut = gone.filter((i) => i.force === 'ends' && (job.mode === 'force' || job.forced)), again = gone.filter((i) => !cut.includes(i))
  work.ending = null; work.items = work.items.filter((i) => !gone.includes(i))
  if (deploy) tell({ step: 'programs', say: 'The programs are restarted.' })
  for (const name of names) {
    if (name === stopped && names.length > 1) { tell({ step: name, say: 'It was stopped on purpose, so it stays that way.' }); continue }
    if (!deploy) tell({ step: name, say: 'It is being restarted.' })
    if (name === 'sid-be') { offNet(); await wait(away + 30) } else await wait(slow(700))
    if (!alive()) return
    tell({ step: name, say: name === 'sid-be' ? `It answers${deploy ? '' : ' again'}, after ${Math.max(1, Math.round(away / 1000))} seconds.` : deploy ? 'It runs.' : 'It runs again.', ok: true })
  }
  if (list.length) tell({ step: 'after', say: 'What was interrupted goes on by itself.' })
  for (const i of again) { await wait(slow(900)); if (!alive()) return; i.startedAt = iso(); work.items.push(i); say(i, 'picked-up') }
  await wait(slow(2500)); if (!alive()) return
  for (const i of again) if (['finishes', 'goes-back'].includes(i.normal)) { say(i, i.id === 'w5' && job.sad ? 'failed' : 'done'); work.items = work.items.filter((x) => x !== i) }
  for (const name of names.slice(0, 3)) tell({ step: 'settled', of: name, left: 0 })
}

/* ── The PC ── */
const LABEL = { comfyui: 'ComfyUI', pictures: 'Pictures and videos', sound: 'Sound', downloads: 'Downloads', sentinel: 'Live video', learning: 'Machine learning', all: 'All programs', script: 'The script' }
const VERB = { start: 'Start', stop: 'Stop', restart: 'Restart' }
/** how: 'on', 'manual' (nobody has set up the starter), 'starter' (only that listens), 'off' (was there), 'never' */
export function freshPc(how) {
  const up = how === 'on' || how === 'manual', program = (name, state, more = {}) => ({ name, label: LABEL[name], state: up ? state : 'stopped', since: up && state === 'running' ? ago(7300) : null, restarts: 0, memory: up && state === 'running' ? 900 * MB : null, work: [], waitsFor: null, job: null, ...(up && more) })
  return {
    on: !['off', 'never'].includes(how), seenAt: how === 'never' ? null : how === 'off' ? ago(5400) : iso(), watcher: up, startsWithWindows: how === 'never' ? null : how !== 'manual',
    card: up ? { temperature: 71, memoryUsed: 2.4 * GB, memoryTotal: 4 * GB, load: 96 } : null,
    programs: how === 'never' ? ['comfyui', 'pictures', 'sound', 'downloads', 'sentinel', 'learning'].map((n) => program(n, 'stopped')) : [
      program('comfyui', 'running', { memory: 2.1 * GB }), program('pictures', 'running', { work: [{ kind: 'video', progress: 0.3 }], restarts: 1 }), program('sound', 'stopped'),
      program('downloads', 'running', { memory: 64 * MB, work: [{ kind: 'download', progress: 0.72 }] }), program('sentinel', 'off'), program('learning', 'waiting', { waitsFor: 'card' }),
    ],
    log: up ? [{ at: ago(7300), name: null, step: 'hello', say: 'The PC is there.' }, { at: ago(70), name: 'pictures', step: 'work', say: 'Pictures and videos began a video.' }] : [],
  }
}
/** Carries out an order for the PC. */
export async function pcWork({ job, pc, tell, slow, alive }) {
  const names = job.ids[0] === 'all' ? pc.programs.filter((p) => p.state !== 'off').map((p) => p.name) : job.ids, each = names.map((n) => pc.programs.find((p) => p.name === n)), note = (say, name = null) => pc.log.push({ at: iso(), name, step: 'say', say })
  const item = (id, state, say) => tell({ step: 'item', id, state, say })
  each.forEach((p) => { p.job = job.id })
  tell({ step: 'affected', items: each.map((p) => ({ id: p.name, label: p.label, work: p.work })) })
  await wait(slow(500)); if (!alive() || job.over) return null
  tell({ step: 'taken', say: 'The PC has the order.' })
  if (!pc.watcher) {
    item(job.ids[0], 'handed-over', 'The starter opens the window of the programs.')
    await wait(slow(2500)); if (!alive() || job.over) return null
    pc.watcher = true; pc.card = { temperature: 44, memoryUsed: 0.3 * GB, memoryTotal: 4 * GB, load: 2 }
  } else if (job.do !== 'start') {
    for (const p of each) {
      if (p.state === 'stopped') continue
      if (job.mode !== 'force' && p.work.length) { item(p.name, 'finishing', `${p.label} may finish what it is doing.`); const end = Date.now() + slow(9000); while (Date.now() < end && !job.over && alive()) await wait(50) } else if (p.work.length) item(p.name, 'gave-back', `${p.label} gave its work back.`)
      if (!alive() || job.over) return null
      p.state = 'stopping'; await wait(slow(700)); Object.assign(p, { state: 'stopped', work: [], since: null, memory: null, waitsFor: null }); item(p.name, 'stopped', `${p.label} is stopped.`); note(`${p.label} was stopped.`, p.name)
    }
  }
  if (job.do !== 'stop') for (const p of each) { if (p.state === 'running') continue; p.state = 'starting'; await wait(slow(900)); if (!alive() || job.over) return null; Object.assign(p, { state: 'running', since: iso(), memory: 700 * MB }); item(p.name, 'started', `${p.label} is started.`); note(`${p.label} runs.`, p.name) }
  const what = LABEL[job.ids[0]], is = job.ids[0] === 'all' ? 'are' : 'is'
  return { end: 'done', code: null, say: job.do === 'stop' ? `${what} ${is} stopped.` : `${what} ${is === 'are' ? 'run' : 'runs'}.` }
}
export const pcTitle = ({ do: verb, program, mode }) => `${VERB[verb]}${mode === 'force' && verb !== 'start' ? ' at once' : ''}: ${LABEL[program]}`
