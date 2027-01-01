// The PC with the graphics card, as the settings show it: what each state means and what can
// be done in it. No browser and no React in here (scripts/test-care-work.mjs).
import { count, size } from './rules.js'
import { since } from './pcLines.js'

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

/** The script runs, but only its small starter is heard, as for a moment after this server began anew. How the programs are, nobody knows then. */
export const unheard = (pc) => pc.on && !pc.watcher && pc.script?.state === 'running'
export const stateOf = (p) => { const [word, tone] = STATE[p.state] ?? ['Not known', 'open']; return [p.state === 'waiting' && WAITS[p.waitsFor] ? `Waits ${WAITS[p.waitsFor]}` : word, tone] }
export const workSays = (p) => (p.work ?? []).map((w) => `${KIND[w.kind] ?? 'Something'}${w.progress != null ? `, ${Math.round(w.progress * 100)}%` : ''}`).join(' and ')

const UP = new Set(['running', 'starting', 'waiting', 'failed'])
/** The verbs that make sense right now. Without the window of the programs there is nothing to stop. */
export function canDo(pc, p) {
  if (!pc.on || p.state === 'off' || unheard(pc)) return []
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

/* ── The script as a whole ── the window on the PC that takes all jobs for the card and keeps the programs running. */
export const SCRIPT = { name: 'The program on the PC', does: 'The script that takes every job for the graphics card and keeps the programs below running' }
/** [word, tone, more] of it. An older server or an older script doesn't tell, and without a connection the head of the panel says what is known: null. */
export function scriptOf(pc, now = Date.now()) {
  const { state, since: at, starter } = pc.script ?? {}
  if (!pc.on || !state) return null
  switch (state) {
    case 'running': return ['Running', 'good', null]
    case 'stopping': return ['Shutting down', 'now', null]
    case 'stopped': return [`Shut down${at ? ` since ${since(Date.parse(at), now)}` : ''}`, 'open', starter === false ? 'It can only be started with start.bat at the PC.' : 'It can be started from here.']
    default: return ['Doesn\'t answer', 'bad', starter === true ? 'Its window is open, but it says nothing. Force it to restart.' : 'Its window is open, but it says nothing. Without its small starter it can only be ended at the PC.']
  }
}
export function scriptCan(pc) {
  const { state, starter, job } = pc.script ?? {}
  if (!pc.on || job) return []
  return state === 'running' ? ['restart', 'stop'] : state === 'stopped' && starter !== false ? ['start'] : state === 'silent' && starter === true ? ['restart', 'stop'] : []
}
/** What an order for it came to. The server only says that it is done. */
export const cameTo = (verb, force) => ({ restart: 'It runs again.', start: 'It runs.', stop: force ? 'Everything was ended at once.' : 'Everything ended in order.' })[verb]
/** Can it be started again from here whatever happens after a shutdown, also when Windows was restarted? */
export const comesBack = (pc) => pc.startsWithWindows === true && pc.script?.starter === true
const FORCE = { restart: 'Everything ends at once and starts again, also when it hangs. What was at work is cut off.', stop: 'Everything ends at once, also when it hangs. What was at work is cut off.' }
const WHOLE = {
  restart: [['normal', 'Restart', 'What is at work gets up to 2 minutes to finish. What needs longer goes back in line.'], ['force', 'Force restart', FORCE.restart]],
  stop: [['normal', 'Shut down', 'What is at work gets up to 2 minutes to finish. What needs longer goes back in line.'], ['force', 'Force shutdown', FORCE.stop]],
}
const CUT = (w) => (w.kind === 'training' ? 'It is cut off, and goes on from what it last kept on the disk.' : 'It is cut off, goes back in line and begins again from its start.')
const ENDS = (w) => (w.kind === 'training' ? 'What it has learned is kept, and it goes on from there.' : 'It gets time to finish, or goes back in line.')
function scriptOrder(verb, mode, pc) {
  // In order it can't be done when it doesn't answer, nor once more while an order is at work.
  const silent = pc.script.state === 'silent', only = silent || !!pc.script.job, force = verb !== 'start' && (only || mode === 'force'), stop = verb === 'stop', back = comesBack(pc)
  const modes = only ? null : WHOLE[verb], ok = verb === 'start' ? 'Start' : WHOLE[verb][force ? 1 : 0][1]
  const work = verb === 'start' ? [] : pc.programs.flatMap((p) => (p.work ?? []).map((w, i) => ({ key: `${p.name}${i}`, name: workSays({ work: [w] }), note: (force ? CUT : ENDS)(w), bad: force })))
  return {
    pc: { do: verb, program: 'script', mode: force ? 'force' : 'normal' }, names: ['script'], modes, mode: force ? 'force' : 'normal', ok,
    title: verb === 'start' ? 'Start the program on the PC?' : force ? `Force the program on the PC to ${stop ? 'shut down' : 'restart'}?` : `${stop ? 'Shut down' : 'Restart'} the program on the PC?`,
    look: force || stop ? 'danger' : 'primary', word: stop && !back ? 'shut down' : null, instead: stop && !back ? 'Restart instead' : null,
    list: work, none: verb === 'start' ? 'Its window opens on the PC, with the programs that ran last.' : silent ? 'What is at work there can\'t be known right now.' : 'Nothing is at work there right now.',
    after: `${force && only ? `${FORCE[verb]} ` : ''}${force ? 'Only what wasn\'t saved yet is lost. ' : ''}${!stop ? (verb === 'start' ? 'It takes up to a few minutes until the models are loaded.' : 'The programs that run now come back by themselves. New jobs wait in line until then.')
      : back ? 'It can be started again from here: its small starter goes on listening on the PC. New jobs wait in line until then.'
        : pc.startsWithWindows === true ? 'Its small starter isn\'t heard right now. If it can\'t be woken before the shutdown, somebody has to open start.bat at the PC to start it again.'
          : 'Its small starter isn\'t set up on the PC. Once the PC was off or Windows has restarted, somebody has to open start.bat there to start it again.'}`,
  }
}

/** How the PC stands: what to say, and what to do once. */
export function standing(pc, when) {
  // Ended in order and without a connection are two things. Which one it is, is said only when the PC has told it itself.
  if (!pc.on && pc.script?.state === 'stopped') return { head: `Shut down${pc.script.since ? ` since ${since(Date.parse(pc.script.since))}` : ''}`, text: 'The program on the PC ended in order. Its small starter isn\'t heard right now either: the PC is off, asleep or without internet. As soon as it is heard again, the program can be started from here. At the PC, start.bat starts it.', once: pc.startsWithWindows === false }
  if (!pc.on && pc.script !== undefined && pc.seenAt) return { head: `No connection since ${since(Date.parse(pc.seenAt))}`, text: 'The PC is off, asleep or without internet. From here it can\'t be known which one it is. If its program still runs, it goes on with its work, and it shows up here by itself as soon as it is back.', once: pc.startsWithWindows === false }
  if (!pc.on) {
    return pc.seenAt ? { head: 'The PC is off or asleep', text: `It was last heard of on ${when(pc.seenAt)}. As soon as it is on, it shows up here by itself.`, once: pc.startsWithWindows === false }
      : { head: 'Nothing has been heard of the PC yet', text: 'It is off or asleep, or an older version of its program runs there. That one does its work as before, and the buttons come with the next version. Once that is there, double-click install-starter.bat in the folder of the worker: from then on the PC can be started from here whenever Windows is running.', once: false }
  }
  if (unheard(pc)) return { head: 'The PC is on', text: 'Its program hasn\'t said anything for a moment. How the programs below are shows up here as soon as it does.', once: false }
  if (!pc.watcher) return { head: 'The PC is on', text: pc.script ? null : 'None of its programs is running. They can be started from here.', once: false }
  return { head: 'The PC is on', text: pc.startsWithWindows === false ? 'Everything works as long as its window stays open.' : null, once: pc.startsWithWindows === false }
}
export const ONCE = 'Once on the PC: open the folder of the worker and double-click install-starter.bat. From then on the PC can be started from here whenever Windows is running.'

export const MODES = {
  stop: [['normal', 'Stop', 'What is at work gets up to 2 minutes to finish. What needs longer goes back in line.'], ['force', 'Stop at once', 'Everything ends this second. Its work comes again from its line.']],
  restart: [['normal', 'Restart', 'What is at work gets up to 2 minutes to finish. What needs longer goes back in line.'], ['force', 'Restart at once', 'Everything ends this second. Its work comes again from its line.']],
}
const VERB = { start: 'Start', stop: 'Stop', restart: 'Restart' }
export function pcOrder(verb, program, mode, pc) {
  if (program === 'script') return scriptOrder(verb, mode, pc)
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
