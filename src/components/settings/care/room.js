// The code runner: the closed room on the server in which programs of visitors run
// (services/judge in sid-be). What GET /admin/care/judge says becomes one way it stands, one
// sentence and the one button that helps. No browser and no React in here, so that node can
// test it (scripts/test-care-room.mjs).
import { count, day, inARow, size } from './rules.js'

const MB = 1024 ** 2, DAY = 86_400_000
/** So much stays free on the disk, else the setup changes nothing. And while it runs, it needs three times its largest download. */
const KEEPS = 2000 * MB, UNPACKS = 3
/** Days after which nothing runs any more, and after which the page says that it is time. */
export const ENDS = 90, TIME = 30

/* ── Languages ── */
const LANGUAGE = [[/^gcc/, 'C and C++'], [/^jdk/, 'Java'], [/^py/, 'Python'], [/^node/, 'JavaScript'], [/^ts\d/, 'TypeScript'], [/^rust/, 'Rust'], [/^go\d/, 'Go'], [/^dotnet/, 'C#'], [/^kotlin/, 'Kotlin']]
const NO_LANGUAGE = new Set(['base', 'gvisor', 'tstypes'])
const languageOf = (tool) => LANGUAGE.find(([is]) => is.test(tool.id))?.[1] ?? tool.label
const some = (tools) => tools.filter((t) => !NO_LANGUAGE.has(t.id))
const sum = (tools, of) => tools.reduce((n, t) => n + (t[of] ?? 0), 0)

/** What a choice brings: { languages, each, bytes, loadBytes, needs } */
export function whatOf(tools) {
  const found = new Map()
  for (const t of some(tools)) found.set(languageOf(t), (found.get(languageOf(t)) ?? 0) + 1)
  const most = Math.max(0, ...found.values()), bytes = sum(tools, 'bytes')
  return {
    languages: inARow([...found.keys()]), each: most > 1 ? `Up to ${most} versions of a language.` : found.size > 1 ? 'One version of each.' : undefined,
    bytes, loadBytes: sum(tools, 'loadBytes'), needs: bytes + UNPACKS * Math.max(0, ...tools.map((t) => t.loadBytes ?? 0)),
  }
}
/** The two choices, each with `short`: how much room is missing for it, 0 when it fits or nobody knows. */
export const choices = ({ tools, disk }) => [['small', 'Small'], ['all', 'All languages']]
  .map(([id, name]) => ({ id, name, ...whatOf(tools.filter((t) => t.sets.includes(id))) }))
  .filter((c) => c.bytes > 0).map((c) => ({ ...c, short: shortOf(disk, c.needs) }))
export const shortOf = (disk, needs) => (disk?.freeBytes == null ? 0 : Math.max(0, needs + KEEPS - disk.freeBytes))

const SPOKEN = { c: 'C', cpp: 'C++', java: 'Java', python: 'Python', js: 'JavaScript', ts: 'TypeScript', rust: 'Rust', go: 'Go', csharp: 'C#', kotlin: 'Kotlin' }
const VERSION = { c: (v) => v.replace(/^gcc(\d+)-.*/, 'GCC $1'), js: (v) => `Node.js ${v}`, rust: (v) => `Edition ${v}`, python: (v) => v.replace(/^pypy/, 'PyPy ') }
VERSION.cpp = VERSION.c
/** ['cpp/gcc15-23', 'cpp/gcc13-17'] -> [{ id: 'cpp', name: 'C++', versions: 'GCC 15 and 13', of: 2 }] */
export function works(list = []) {
  const all = new Map()
  for (const one of list) { const [id, v = ''] = one.split('/'); all.set(id, (all.get(id) ?? new Set()).add(VERSION[id]?.(v) ?? v)) }
  return [...all].map(([id, set]) => {
    const versions = [...set], word = /^(GCC|Node\.js|Edition) /.exec(versions[0])?.[0] ?? ''
    return { id, name: SPOKEN[id] ?? id, of: versions.length, versions: inARow(versions.map((v, i) => (i && word ? v.slice(word.length) : v))) }
  })
}
/** Which tool of the setup a version comes from. */
const TOOL = { c: (v) => v.split('-')[0], java: (v) => `jdk${v}`, python: (v) => (v.startsWith('pypy') ? v : `py${v}`), js: (v) => `node${v}`, ts: (v) => `ts${v}`, rust: () => 'rust', go: (v) => `go${v}`, csharp: () => 'dotnet10', kotlin: () => 'kotlin' }
TOOL.cpp = TOOL.c
/** The languages and versions that could still be added. */
export function missing({ tools, state }) {
  const there = new Set((state?.works ?? []).map((w) => { const [id, v = ''] = w.split('/'); return TOOL[id]?.(v).replaceAll('.', '') }))
  return some(tools).filter((t) => !there.has(t.id))
}
/** What belongs to the small set and isn't there, because the setup ran before it did: { tools, name: 'Rust', one, short }, or null. */
export function lacking(room) {
  const tools = room.state?.ready && room.state.works?.length ? missing(room).filter((t) => t.sets.includes('small')) : [], names = [...new Set(tools.map(languageOf))]
  return tools.length ? { tools, name: inARow(names), one: names.length === 1, short: shortOf(room.disk, whatOf(tools).needs) } : null
}

/* ── How it stands ── */
/** Since when nobody has looked for newer walls, in days. Without that it counts from the day on which all was tried. */
export const lookedFor = (state, now = Date.now()) => state?.lookedDays ?? (state?.at ? Math.max(0, Math.floor((now - Date.parse(state.at)) / DAY)) : null)
const MAY_NOT = 'The site has no administrator rights on this server. The code runner works all the same, with one lock less.'

/**
 * { kind, tone, word, says, press }   press: the one button that helps, as [what, its name]
 *   unknown  nothing there to go by     none  not set up     half  the setup stopped in the middle     wall  one doesn't hold
 *   behind   older than the site        old   nothing runs   empty no language works                   ready (with `soon`: it is time to renew, or with a language to add)
 */
export function standing(room, now = Date.now()) {
  const { state } = room
  if (!state) return { kind: 'unknown', tone: 'open', word: 'Not known', says: 'How the code runner is doing couldn\'t be found out just now.', press: ['again', 'Look again'] }
  if (!state.ready && state.at === undefined) {
    if (state.daily === undefined) return { kind: 'none', tone: 'open', word: 'Not set up', says: null, press: null }
    const press = ['go-on', 'Go on with the setup']
    return shortOf(room.disk, 0) ? { kind: 'half', tone: 'bad', word: 'Stopped halfway', says: `The setup stopped halfway, and the disk is too full to go on: 2 GB have to stay free. Clean something first.`, press: ['storage', 'Go to Storage'] }
      : { kind: 'half', tone: 'bad', word: 'Stopped halfway', says: /renewed/.test(state.why ?? '') ? 'Renewing it stopped halfway, so no program runs until that is finished.' : 'The setup stopped halfway. What is there stays, and it goes on from there.', press }
  }
  if (state.behind) return { kind: 'behind', tone: state.ready ? 'now' : 'bad', word: 'Not up to date', says: 'The site has become newer than its code runner. Until that is brought up to date, programs may not run.', press: ['update', 'Bring it up to date'] }
  if (!state.ready) return { kind: 'wall', tone: 'bad', word: 'Not closed', says: 'One of its walls doesn\'t hold, so no program runs.', press: ['check', 'Check everything again'] }
  const age = lookedFor(state, now)
  if (age >= ENDS) return { kind: 'old', tone: 'bad', word: 'Too old', says: `The walls haven't been renewed for ${count(age, 'day', 'days')}, so no program runs.`, press: ['renew', 'Renew'] }
  if (!state.works?.length) return { kind: 'empty', tone: 'bad', word: 'No language works', says: 'The walls hold, but none of the languages works.', press: ['check', 'Check everything again'] }
  const last = state.renewals?.at(-1), sad = last && last.end !== 'renewed' && !(Date.parse(state.looked) > Date.parse(last.at)) ? last : null
  const soon = age !== null && age >= TIME, more = soon || sad ? null : lacking(room)
  if (more) {
    const says = `${more.name} ${more.one ? 'is' : 'are'} still missing here, and the site has code in ${more.one ? 'it' : 'them'}.`
    return { kind: 'ready', tone: 'good', word: 'Ready', ...(more.short ? { says: `${says} For that, ${size(more.short)} more have to be free on the disk.`, press: ['storage', 'Go to Storage'] } : { says, press: ['add', `Add ${more.name}`] }) }
  }
  return {
    kind: 'ready', tone: soon ? 'now' : 'good', word: soon ? 'Renew it soon' : 'Ready', soon, press: soon || sad ? ['renew', sad ? 'Try to renew again' : 'Renew'] : null,
    says: sad ? `Renewing it on ${day(sad.at)} ${sad.end === 'back' ? 'was taken back, because with the newer walls not everything held' : 'didn\'t work'}. The walls from before are in use.`
      : soon ? `Its walls are getting old. Renew them within ${count(ENDS - age, 'day', 'days')}, after that no program runs.` : null,
  }
}
/** The three numbers over a code runner that is ready. */
export function figures(state, now = Date.now()) {
  const langs = works(state.works), all = langs.reduce((n, l) => n + l.of, 0), age = lookedFor(state, now), left = age === null ? null : Math.max(0, ENDS - age)
  return [
    { name: 'Languages', value: langs.length, note: all > langs.length ? `${all} versions together` : langs.length > 1 ? 'One version of each' : undefined },
    { name: 'Age of the walls', value: state.gvisorDays ?? 'Not known', unit: state.gvisorDays == null ? undefined : state.gvisorDays === 1 ? 'day' : 'days', note: 'They keep a program apart from the server.' },
    left === 0 ? { name: 'Renew them', value: 'Now', part: 0, note: 'Until then no program runs.' } : { name: 'Renew them within', value: left ?? 'Not known', unit: left === null ? undefined : left === 1 ? 'day' : 'days', part: left === null ? undefined : left / ENDS, note: 'After that no program runs.' },
  ]
}
export const rights = (room) => (room.supported && !room.root ? MAY_NOT : null)
/** For who wants to know it exactly. */
export function details(room) {
  const { state } = room, date = /^(\d{4})(\d\d)(\d\d)/.exec(state?.gvisor ?? '')
  return [
    state?.gvisor && ['Walls', `gVisor ${state.gvisor}${date ? `, made on ${day(`${date[1]}-${date[2]}-${date[3]}`)}` : ''}`],
    state?.mode && ['Runs as', state.mode === 'system' ? 'A user of its own, who may do nothing else' : 'The user of the site, because there are no administrator rights'],
    state?.at && ['Last tried', day(state.at)],
  ].filter(Boolean)
}
export const ENDED = { renewed: 'Renewed', back: 'Taken back', failed: 'Didn\'t work' }

/* ── Questions ── { kind: 'judge', ids, … } for Question.jsx */
const order = (ids, rest) => ({ kind: 'judge', ids, look: 'primary', word: null, list: [], ...rest })
const LONG = 'It runs for about 7 minutes, with a slow connection up to half an hour. You can leave this page meanwhile.'
const left = (disk, bytes) => (disk?.freeBytes == null ? [] : [{ key: 'left', name: 'Free on the disk afterwards', value: size(Math.max(0, disk.freeBytes - bytes)) }])
const brings = (what, disk) => [{ key: 'what', name: what.languages, note: what.each }, { key: 'size', name: 'Room on the disk', value: size(what.bytes) }, { key: 'load', name: 'To download', value: size(what.loadBytes) }, ...left(disk, what.bytes)]
export const installOrder = (choice, disk) => order(['install', choice.id], { title: 'Set up the code runner?', list: brings(choice, disk), after: `${LONG} Nothing else on the server is changed.`, ok: 'Set it up' })
export const addOrder = (tools, disk) => order(['install', 'all'], { title: 'Add more languages and versions?', list: brings(whatOf(tools), disk), after: `${LONG} What is there already stays.`, ok: 'Add them' })
export function orderFor(what, room) {
  const state = room?.state, more = what === 'add' ? lacking(room) : null
  switch (what) {
    case 'add': return more && order(['install', 'small'], { title: `Add ${more.name}?`, list: brings(whatOf(more.tools), room.disk), after: 'It takes some minutes, and you can leave this page meanwhile. What is there already stays.', ok: `Add ${more.one ? 'it' : 'them'}` })
    case 'go-on': return order(['install'], { title: 'Go on with the setup?', after: `It goes on where it stopped, and what is there already stays. ${LONG}`, ok: 'Go on' })
    case 'update': return order(['install'], { title: 'Bring the code runner up to date?', after: 'Only what has changed is put in place, then every wall and every language is tried again. Programs of visitors may have to wait meanwhile.', ok: 'Bring it up to date' })
    case 'renew': return order(['renew'], { title: 'Renew the walls?', after: 'The newest walls are downloaded and tried. They are only used when every one of them holds, otherwise the ones from before come back. For about a minute no program starts, and what waits keeps its place.', ok: 'Renew' })
    case 'check': return order(['check'], { title: 'Check everything?', after: 'Every wall and every language is tried once. That can take some minutes. Nothing is installed or deleted.', ok: 'Check' })
    case 'switch-on': return order(['switch-on'], { title: 'Renew once a day by itself?', after: 'Once a day the server looks for newer walls. It uses them only when every one of them holds.', ok: 'Switch it on' })
    case 'switch-off': return order(['switch-off'], { title: 'No longer renew by itself?', after: `Then you renew it here yourself. After ${ENDS} days without that, no program runs any more.`, ok: 'Switch it off' })
    case 'undo': return order(['undo'], { title: 'Remove the code runner?', look: 'danger', after: `${state?.ready ? 'Programs of visitors no longer run on this server. ' : ''}The room and all of its languages are deleted from the disk. Nothing else is touched, and it can be set up again at any time.`, ok: 'Remove it' })
    default: return null
  }
}
