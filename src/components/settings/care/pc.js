// The PC with the graphics card, as the settings show it: what each state means and what can
// be done in it. No browser and no React in here (scripts/test-care-work.mjs).
import { count, size } from './rules.js'

const STATE = {
  running: ['Running', 'good'], starting: ['Starting', 'now'], stopping: ['Stopping', 'now'], stopped: ['Stopped', 'open'], waiting: ['Waiting', 'now'],
  failed: ['Fell over, comes back by itself', 'bad'], off: ['Switched off on the PC', 'open'],
}
const KIND = { video: 'A video', picture: 'A picture', sound: 'A piece of sound', lipsync: 'A lip sync', model3d: 'A 3D model', face: 'A swapped face', room: 'The video of a room', download: 'A download', live: 'Live video', training: 'A training' }
const WAITS = { card: 'for the card to be free', memory: 'for enough memory', heat: 'for the card to cool down', comfyui: 'for ComfyUI', server: 'for the server', broker: 'for the line with its orders' }
/** What each of them is there for. */
export const DOES = {
  comfyui: 'Runs the models for pictures and videos', pictures: 'Pictures, videos, faces, lip sync, 3D and rooms', sound: 'Music and sounds',
  downloads: 'YouTube downloads', sentinel: 'Looks at live video', learning: 'Trains models on the card',
}

export const stateOf = (p) => { const [word, tone] = STATE[p.state] ?? ['Not known', 'open']; return [p.state === 'waiting' && WAITS[p.waitsFor] ? `Waits ${WAITS[p.waitsFor]}` : word, tone] }
export const workSays = (p) => (p.work ?? []).map((w) => `${KIND[w.kind] ?? 'Something'}${w.progress != null ? `, ${Math.round(w.progress * 100)}%` : ''}`).join(' and ')

const UP = new Set(['running', 'starting', 'waiting', 'failed'])
/** The verbs that make sense right now. Without the window of the programs there is nothing to stop. */
export function canDo(pc, p) {
  if (!pc.on || p.state === 'off') return []
  if (!pc.watcher || p.state === 'stopped') return ['start']
  return UP.has(p.state) ? ['restart', 'stop'] : []
}
export const canAll = (pc) => {
  if (!pc.on) return []
  const all = pc.programs.filter((p) => p.state !== 'off')
  if (!all.length) return []
  const verbs = new Set(all.flatMap((p) => canDo(pc, p)))
  return ['start', 'restart', 'stop'].filter((v) => verbs.has(v))
}

/** How the PC stands: what to say, and what to do once. */
export function standing(pc, when) {
  if (!pc.on) {
    return pc.seenAt ? { head: 'The PC is off or asleep', text: `It was last heard of on ${when(pc.seenAt)}. As soon as it is on, it shows up here by itself.`, once: pc.startsWithWindows === false }
      : { head: 'Nothing has been heard of the PC yet', text: 'It is off or asleep, or an older version of its program runs there. That one does its work as before, and the buttons come with the next version. Once that is there, double-click install-starter.bat in the folder of the worker: from then on the PC can be started from here whenever Windows is running.', once: false }
  }
  if (!pc.watcher) return { head: 'The PC is on', text: 'None of its programs is running. They can be started from here.', once: false }
  return { head: 'The PC is on', text: pc.startsWithWindows === false ? 'Everything works as long as its window stays open.' : null, once: pc.startsWithWindows === false }
}
export const ONCE = 'Once on the PC: open the folder of the worker and double-click install-starter.bat. From then on the PC can be started from here whenever Windows is running.'

export const MODES = {
  stop: [['normal', 'Stop', 'What is at work gets up to 2 minutes to finish. What needs longer goes back in line.'], ['force', 'Stop at once', 'Everything ends this second. Its work comes again from its line.']],
  restart: [['normal', 'Restart', 'What is at work gets up to 2 minutes to finish. What needs longer goes back in line.'], ['force', 'Restart at once', 'Everything ends this second. Its work comes again from its line.']],
}
const VERB = { start: 'Start', stop: 'Stop', restart: 'Restart' }
export function pcOrder(verb, program, mode, pc) {
  const all = program === 'all', some = pc.programs.filter((p) => p.state !== 'off' && (all || p.name === program)), force = mode === 'force' && verb !== 'start', what = all ? (some.length === 1 ? some[0].label : `all ${some.length} programs`) : some[0]?.label ?? 'this'
  return {
    pc: { do: verb, program, mode: force ? 'force' : 'normal' }, word: null, look: verb === 'start' ? 'primary' : force || verb === 'stop' ? 'danger' : 'primary',
    title: `${VERB[verb]} ${what}${force ? ' at once' : ''}?`, modes: MODES[verb], mode: force ? 'force' : 'normal', ok: `${VERB[verb]}${force ? ' at once' : ''}`,
    list: some.map((p) => ({ key: p.name, name: p.label, note: workSays(p) ? `At work: ${workSays(p)}` : p.state === 'stopped' || !pc.watcher ? 'It is not running.' : 'Nothing is at work there.' })),
    none: 'None of them is switched on.',
    after: verb === 'start' ? 'It takes up to a few minutes until the models are loaded.' : verb === 'stop' ? 'Orders for it wait in line until it runs again.' : null,
  }
}

/** What the card says about itself, only what is known. */
export function cardOf(card) {
  if (!card) return []
  const { temperature: t, memoryUsed: used, memoryTotal: total, load } = card
  return [
    t != null && { key: 'heat', name: 'Temperature', value: `${Math.round(t)} °C`, part: Math.min(1, t / 100), tone: t >= 83 ? 'bad' : t >= 75 ? 'now' : 'good' },
    used != null && { key: 'memory', name: 'Memory of the card', value: total ? `${size(used)} of ${size(total)}` : size(used), part: total ? used / total : null, tone: 'good' },
    load != null && { key: 'load', name: 'Load', value: `${Math.round(load)}%`, part: load / 100, tone: 'good' },
  ].filter(Boolean)
}
export const restartsSay = (n) => (n > 0 ? count(n, 'restart', 'restarts') : '')
