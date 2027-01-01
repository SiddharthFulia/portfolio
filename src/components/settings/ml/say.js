// How Settings, Machine learning says what something is, whose it is, and what goes when it is deleted.
// No JSX and no server in here, so that scripts/ml/test-owner.mjs can read every sentence.
import { MODELS } from '../../../ml/list.js'
import { time, when } from '../../../ml/ui/flow/fmt.js'

export const number = (n) => Math.round(n ?? 0).toLocaleString('en-GB')
export const count = (n, one, many = `${one}s`) => `${number(n)} ${n === 1 ? one : many}`
export function size(bytes = 0) {
  const b = Math.max(0, bytes ?? 0)
  if (b < 1024) return count(Math.round(b), 'byte')
  const [n, unit] = b < 1024 ** 2 ? [b / 1024, 'KB'] : b < 1024 ** 3 ? [b / 1024 ** 2, 'MB'] : [b / 1024 ** 3, 'GB']
  return `${n.toLocaleString('en-GB', { maximumFractionDigits: n < 10 ? 1 : 0 })} ${unit}`
}
/** ['a', 'b', 'c'] -> 'a, b and c' */
export const listed = (words) => (words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} and ${words.at(-1)}`)

const TITLE = Object.fromEntries(MODELS.map((m) => [m.slug, m.title]))
export const titleOf = (slug) => TITLE[slug] ?? String(slug).replaceAll('-', ' ').replace(/^./, (c) => c.toUpperCase())
export const MODEL_OPTIONS = MODELS.map((m) => ({ value: m.slug, label: m.title })).sort((a, b) => a.label.localeCompare(b.label))

export const PLACE = { server: 'Server', gpu: 'Graphics card' }
export const ON = { server: 'on the server', gpu: 'on the graphics card' }
export const KIND = {
  runs: { tab: 'Runs', one: 'run', many: 'runs' },
  datasets: { tab: 'Tables', one: 'table', many: 'tables' },
  models: { tab: 'Models', one: 'model', many: 'models' },
  people: { tab: 'People', one: 'person', many: 'people' },
}
export const STATE = { queued: 'Waits', running: 'At work', paused: 'Rests', done: 'Done', failed: 'Went wrong', stopped: 'Stopped', gone: 'Deleted' }
export const goesOn = (run) => ['queued', 'running', 'paused'].includes(run.status)
/** What it is called: by the visitor, or else by its model. */
export const nameOf = (kind, x) => (kind === 'people' ? x.name : x.name || titleOf(x.model))

/** '40 of 200 steps', '12 of 80 pieces', or '' while nobody knows. And the part that is done, from 0 to 1. */
export function wayOf({ pieces, step, of }) {
  if (pieces?.all) return { words: `${number(pieces.done)} of ${number(pieces.all)} pieces`, part: pieces.done / pieces.all }
  return of > 1 ? { words: `${number(step)} of ${number(of)} steps`, part: Math.min(1, (step ?? 0) / of) } : { words: '', part: null }
}

/** One sentence about a place. */
export function placeWords(where, p, now) {
  if (p.closed) return `Closed for new runs ${since(p.closed.at, now)}${p.closed.why ? `: ${p.closed.why}` : '.'}`
  if (where === 'gpu' && !p.on) return p.seenAt ? `Its PC is off. Seen ${when(p.seenAt, now)}.` : 'Its PC was not there since the server started.'
  if (where === 'gpu' && p.busy === 'other') return 'Its PC works on something else right now.'
  if (where === 'gpu' && p.warm) return `Too warm for a new run${p.temperature == null ? '' : `, ${Math.round(p.temperature)} °C`}. It waits until it is cooler.`
  const free = p.slots - p.working.length
  if (!p.working.length) return 'Ready. Nobody is training.'
  return free > 0 ? `Room for ${count(free, 'more run')}.` : `Full, with ${count(p.working.length, 'run')} at work.`
}
const since = (at, now) => { const w = when(at, now); return /ago$/.test(w) ? w : `since ${w.replace(/^today /, '')}` }

/** 'Nobody is waiting.' or how many, for how long, and when it would be somebody's turn. */
export function lineWords(p) {
  const wait = p.waiting ? `${count(p.waiting, 'run waits', 'runs wait')}, ${p.waiting > 1 ? 'the first ' : ''}for ${time(p.longestMs)}` : 'Nobody is waiting'
  return `${wait}.${p.waiting && p.estimateMs && !p.closed ? ` A new one would begin in about ${time(p.estimateMs)}.` : ''}`
}
export function todayWords({ done, failed, stopped, ms }) {
  const parts = [done && `${number(done)} done`, failed && `${number(failed)} went wrong`, stopped && `${number(stopped)} stopped`].filter(Boolean)
  return parts.length ? `Today ${listed(parts)}, ${time(ms)} of work.` : 'No run has ended here today.'
}

/** The open connections that keep pages up to date: how many, and how often a page was sent away because there were too many. */
export const watchWords = ({ open, tabs, most, mostTabs, turnedAway }) => ({
  open: `${number(open)} of ${number(most)} live connections ${open === 1 ? 'was' : 'were'} open when this was counted. Pages that only watch had ${number(tabs)} of the ${number(mostTabs)} they may have.`,
  away: turnedAway > 0 ? `Too many at once: a page was asked to come back later ${turnedAway === 1 ? 'once' : `${number(turnedAway)} times`} since the server started.` : '',
})
/** Limits that the server was given by hand. The numbers stand as they are, because only the name says what they count. */
export const settingsWords = (n) => `${n === 1 ? 'One limit on this server is' : `${number(n)} limits on this server are`} not the usual:`

/* ── What goes ── */

const whose = (p) => (p.kind === 'guest' ? 'a guest' : p.name)
/** One line for each of them in the question. */
export function lineOf(kind, x) {
  const name = nameOf(kind, x)
  if (kind === 'people') return `${name}: ${holds(x)}`
  return `${name}, of ${x.person.name}`
}
/** '4 tables, 12 runs and 9 models, together 35 MB' */
export function holds({ datasets = 0, runs = 0, models = 0, bytes = 0 }) {
  const parts = [datasets && count(datasets, 'table'), runs && count(runs, 'run'), models && count(models, 'model')].filter(Boolean)
  return parts.length ? `${listed(parts)}, ${parts.length > 1 || datasets + runs + models > 1 ? 'together ' : ''}${size(bytes)}` : 'nothing'
}
const sum = (list, field) => list.reduce((n, x) => n + (x[field] ?? 0), 0)

/** The question before something is deleted: { title, says, names, ok, keep }. It names exactly what goes. */
export function questionOf(kind, items) {
  const { one, many } = KIND[kind], n = items.length, [x] = items, alone = n === 1
  const working = kind === 'runs' ? items.filter(goesOn).length : 0
  const title = !alone ? (kind === 'people' ? `Delete everything of ${number(n)} people?` : `Delete ${number(n)} ${many}?`)
    : kind === 'people' ? `Delete everything of ${x.name}?` : `Delete the ${one} "${nameOf(kind, x)}" of ${x.person.name}?`
  const end = 'It can\'t be brought back.'
  const says = {
    runs: () => {
      const kept = items.filter((r) => r.modelBytes != null)
      const first = !working ? '' : alone ? 'It is stopped first. ' : working === n ? 'None of them is over yet, so they are stopped first. ' : working === 1 ? 'One of them is not over yet and is stopped first. ' : `${number(working)} of them are not over yet and are stopped first. `
      const with_ = kept.length ? `, and ${alone ? 'the trained model' : count(kept.length, 'trained model')} (${size(sum(kept, 'modelBytes'))})` : ''
      return `${first}${alone ? 'Its' : 'Their'} curves and scores go too${with_}. ${end}`
    },
    datasets: () => {
      const runs = sum(items, 'runs'), models = sum(items, 'models')
      const too = runs ? `${alone ? 'With it' : 'With them'} ${runs === 1 ? 'goes the run' : `go the ${number(runs)} runs`} trained on ${alone ? 'it' : 'them'}${models ? `, and ${models === 1 ? 'one trained model' : `${number(models)} trained models`}` : ''}.` : `No run was trained on ${alone ? 'it' : 'them'}.`
      return `${size(sum(items, 'bytes'))}. ${too} ${end}`
    },
    models: () => `${size(sum(items, 'bytes'))}. The ${alone ? 'run it came from stays' : 'runs they came from stay'}, with curves and scores. ${end}`,
    people: () => `${alone ? `This is ${holds(x)}. ` : ''}What is at work is stopped first. ${alone ? (x.kind === 'guest' ? 'The guest can go on using the site' : 'The account itself stays') : 'Accounts themselves stay'}. ${end}`,
  }[kind]()
  return { title, says, names: alone ? [] : items.map((i) => lineOf(kind, i)), ok: alone ? (kind === 'people' ? 'Delete all of it' : `Delete the ${one}`) : `Delete ${number(n)} ${many}`, keep: alone ? 'Keep it' : 'Keep them' }
}
/** What came of it, as the server counted it. */
export function goneWords({ deleted, missing = 0 }) {
  const parts = [deleted.datasets && count(deleted.datasets, 'table'), deleted.runs && count(deleted.runs, 'run'), deleted.models && count(deleted.models, 'model')].filter(Boolean)
  if (!parts.length) return 'That was gone already.'
  return `Deleted: ${listed(parts)}. ${size(deleted.bytes)} ${deleted.bytes === 1 ? 'is' : 'are'} free again.${missing ? ` ${missing === 1 ? 'One was' : `${number(missing)} were`} gone already.` : ''}`
}
/** One line of the log of presses. */
export function pressWords({ what, kind, many }) {
  if (what === 'on') return `${PLACE[kind] ?? kind}: takes runs again`
  if (what === 'off') return `${PLACE[kind] ?? kind}: closed for new runs`
  if (what === 'stop') return `Stopped ${count(many, 'run')}`
  if (kind === 'people') return `Deleted everything of ${count(many, 'person', 'people')}`
  return `Deleted ${count(many, KIND[kind]?.one ?? kind, KIND[kind]?.many)}`
}
export const stopWords = (run) => ({
  title: `Stop the run "${nameOf('runs', run)}" of ${run.person.name}?`,
  says: run.status === 'queued' ? 'It has not begun yet, so there is nothing to keep but its place in the line.' : `It ends ${run.where ? ON[run.where] : 'there'} within a few seconds. What it has learned by then stays with ${whose(run.person)}.`,
})
