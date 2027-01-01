// What the server says about my PC (GET /api/ai-video/providers), for one kind of work: it runs there, the PC
// is on but the program for it isn't, or the PC is off. In the last two a job waits, so both are "offline" for
// whoever offers a faster way; only the words differ (`pcOn`). Nothing of the browser in here, for
// scripts/test-pc-work.mjs.

/** The kinds of work, as the server calls them in `pc.runs`. */
export const WORK = ['video', 'picture', 'sound', 'lipsync', 'model3d', 'face', 'room', 'download', 'live', 'training']
/** The kind behind a page of one job (components/JobDetailPage.jsx). */
export const WORK_OF = { video: 'video', image: 'picture', audio: 'sound', lipsync: 'lipsync' }

const word = (on) => (on ? 'online' : 'offline')
/** → { local, cloud, zsky, video, picture, … }, each 'online', 'idle' (on, without the program) or 'offline'. `local`: is the PC on at all? */
export function statesOf(data) {
  const { pc } = data, main = word(data.workers?.local?.online) // a server from before says only whether its main program runs
  const kind = (k) => (!pc ? main : !pc.on ? 'offline' : pc.runs?.[k] ? 'online' : 'idle')
  return {
    local: pc ? word(pc.on) : main,
    cloud: word(data.workers?.worker?.online ?? data.workerOnline),
    zsky: word(data.zsky?.usable),
    ...Object.fromEntries(WORK.map((k) => [k, kind(k)])),
  }
}

export const IDLE = 'My PC is on, but the program for this isn\'t running'
/** A sentence that begins with "My PC is off", for the case that only the program is missing. */
export const offWords = (text, pcOn) => (!pcOn || typeof text !== 'string' ? text : text.replace(/^My PC is off( right now)?/, IDLE).replace(/when (the|my) PC is back/, 'when it runs again').replace(/when my PC is on/, 'when its program runs'))
