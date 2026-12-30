// The quiet block below a tool: what it can be set to, an example with the real
// answer, and what is good to know. Built from what the kits say (tool-text.mjs) and
// from src/tools/goodToKnow.js. One list serves both sides, so they can't disagree:
//
//   /tool-notes/<slug>.json    the app loads it with the tool and shows it (src/tools/Notes.jsx)
//   the HTML of the tool       has the same words (page-text.mjs); check-heads.mjs compares them
//
// Only what the tool itself doesn't show when it opens: the settings of a calculator
// are on the screen already, those of a tool for files only come with the file.
// A tool with nothing to add has an empty list, and no block.
//
//   [{ title, parts: [ { p: "…" } | { lines: ["…"] } | { terms: [[name, words], …] }
//                    | { rows: [[name, value, note], …] } | { pre: "…", label } | { table: { head, rows } } ] }, …]
import NOTES from '../src/tools/goodToKnow.js'
import { OWN_TOOLS } from '../src/tools/registry.js'
import { toolTexts } from './tool-text.mjs'

export const NOTES_AT = 'tool-notes'
const SIGNS = 480, LINES = 14, ROWS = 6, LESS = [240, 8]

const RANGE = /^-?[\d.]+ to -?[\d.]+\D{0,24}$/

const inShort = (text, [signs, lines] = [SIGNS, LINES]) => {
  const cut = text.split('\n').slice(0, lines).join('\n').slice(0, signs)
  return cut.length < text.trimEnd().length ? `${cut.trimEnd()} …` : cut
}
const whole = (s) => s.replace(/([^.!?…])$/, '$1.')
/** "Bill: 86.40, People: 4", or with semicolons when there are commas in it. */
const inRow = (list) => whole(list.join(list.some((s) => s.includes(', ')) ? '; ' : ', '))
const some = (part) => { const [x] = Object.values(part); return x?.rows ? x.rows.length : x?.length }

function settings({ settings: all, seen, starts = [] }) {
  const names = new Map()
  for (const [name, words] of all) if (!seen.includes(name)) names.set(name, [...(names.get(name) ?? []), words].filter((w, i, list) => w && list.indexOf(w) === i))
  const terms = [...names].filter(([, words]) => words.length).map(([name, words]) => [name, words.join('. ')]), bare = [...names].filter(([, words]) => !words.length).map(([name]) => name)
  if (!terms.some(([, words]) => !RANGE.test(words))) return [] // "Strength: 0 to 100" alone says nothing
  return [{ terms }, { p: bare.length ? `Also: ${inRow(bare)}` : '' }, { p: starts.length ? `It starts with ${inRow(starts)}` : '' }]
}

const CHANGED = 'With one thing changed:'
function example({ example: e, tries = [], demo, labels }) {
  if (e?.from && tries.length) return [{ p: inRow(e.from) }, { rows: [e.big] }, { p: CHANGED }, { rows: tries }]
  // two that begin alike look the same here
  const shown = new Set([inShort(e?.text ?? '', LESS)]), more = tries.map(([label, text]) => ({ pre: inShort(text, LESS), label })).filter(({ pre }) => !shown.has(pre) && shown.add(pre))
  if (!e?.in || demo) return more
  const out = [{ rows: [...(e.big ? [e.big] : []), ...e.stats.map(([k, v]) => [k, v, '']), ...e.rows.map(([k, v, n = '']) => [k, v, n])].filter(([k, v]) => k && v).slice(0, ROWS) }, { pre: inShort(e.text), label: labels.out }, ...(e.table ? [{ table: { head: e.table.head, rows: e.table.rows.slice(0, ROWS) } }] : [])].filter(some)
  return out.length ? [...e.in.map((text, i) => ({ pre: inShort(text), label: labels.in[i] })), ...out, { p: e.note }, { p: more.length ? CHANGED : '' }, ...more] : []
}

const notesOf = (slug, text) => [
  ['What you can set', text.kind === 'form' || text.kind === 'text' ? [] : settings(text)],
  [text.demo ? 'The example with other settings' : 'An example', example(text)],
  ['Good to know', [{ lines: [...(text.about && !text.told ? [text.about] : []), ...(NOTES[slug] ?? [])] }]],
].map(([title, parts]) => ({ title, parts: parts.filter(some) })).filter(({ parts }) => parts.length)

let all
/** slug → its block, [] when there is none. */
export const toolNotes = () => (all ??= toolTexts().then((texts) => {
  const lost = Object.keys(NOTES).filter((slug) => !texts.has(slug))
  if (lost.length) throw new Error(`src/tools/goodToKnow.js has a text for a tool that does not exist: ${lost.join(', ')}`)
  return new Map(OWN_TOOLS.map(({ slug }) => [slug, notesOf(slug, texts.get(slug))]))
}))
