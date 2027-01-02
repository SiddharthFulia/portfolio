// What a page says to a reader without JavaScript: link previews, many crawlers
// and AI search tools, and people who switched it off. The build puts it into the
// HTML of each address (page-heads.mjs), and the app replaces it when it starts.
//
// Nothing here is written for robots only: the words come from the lists and the
// page sources the visitor reads too. A new kind of page gets an entry in TEXT,
// built from p, list, section, table and code below.
import { existsSync, readFileSync } from 'node:fs'
import { build, transform } from 'esbuild'
import { PLAYABLE_GAMES } from '../src/components/arcade/gameRegistry.js'
import { TOPICS } from '../src/components/algorithms/topics.js'
import { AI_STUDIOS } from '../src/data/aiStudios.js'
import { COLLECTIONS, EXTRAS } from '../src/data/collections.js'
import { ROUTES, byCategory } from '../src/data/routes.js'
import { TOOL_CATEGORIES } from '../src/tools/categories.js'
import { moreFrom, relatedTo, toolAt, whereOf } from '../src/tools/registry.js'
import { toolNotes } from './tool-notes.mjs'
import { toolTexts } from './tool-text.mjs'
import { problemText, problemsOn, sectionText, topicOf } from './algorithms/text.mjs'
import { signs } from '../src/algorithms/scene/words.js'
import { modelText } from './ml/text.mjs'

const src = (file) => new URL(`../src/${file}`, import.meta.url)
const read = (file) => readFileSync(src(file), 'utf8').replaceAll('\r\n', '\n')

/* ── Pieces ─────────────────────────────────────────────────────────── */

class Html { constructor(s) { this.s = s } toString() { return this.s } }
export const esc = (s) => (s instanceof Html ? s.s : String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'))
export const link = (path, name) => new Html(`<a href="${esc(path)}">${esc(name)}</a>`)
export const p = (...words) => (words.some(String) ? `<p>${words.map(esc).join('')}</p>` : '')
export const list = (rows) => (!rows.length ? '' : `<ul>${rows.map((r) => `<li>${[r].flat().map(esc).join('')}</li>`).join('')}</ul>`)
/** What only leads to other pages is an <aside>: not what this page is about, and no news when it changes (changes.mjs). */
const ELSEWHERE = /^(Goes well with|More |Nearby|Go on with)/
export const section = (title, ...html) => { const all = `<h2>${esc(title)}</h2>${html.join('')}`; return ELSEWHERE.test(title) ? `<aside>${all}</aside>` : all }
export const table = (head, rows) => `<table><tr>${head.map((h) => `<th>${esc(h)}</th>`).join('')}</tr>${rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</table>`
/** { python: "…", cpp: "…" } → one block for each language, in the order of the page. */
export const code = (byLanguage) => Object.entries(LANGUAGES).filter(([key]) => byLanguage[key]).map(([key, name]) => `<h3>${name}</h3><pre><code>${esc(byLanguage[key].trim())}</code></pre>`).join('')
/** Entries of collections.js, routes.js or aiStudios.js as links, each with its sentence. */
export const entries = (items) => list(items.map((i) => [link(i.path, i.title ?? i.name), `: ${i.blurb}`]))
const names = (items) => list(items.map((i) => link(i.path, i.title ?? i.name)))
const inRow = (items) => items.flatMap((i, n) => [n ? ', ' : '', link(i.path, i.title)])
/** A text of the algorithm library, with `code` and **bold** in it. */
const rich = (text) => new Html(text.split(/(`[^`]*`|\*\*[^*]*\*\*)/).map((x, i) => (i % 2 === 0 ? esc(signs(x)) : x[0] === '`' ? `<code>${esc(x.slice(1, -1))}</code>` : `<strong>${esc(signs(x.slice(2, -2)))}</strong>`)).join(''))
const about = (items) => entries(items.map((i) => ({ ...i, blurb: i.about })))

const LANGUAGES = { pseudo: 'Pseudocode', c: 'C', cpp: 'C++', python: 'Python', js: 'JavaScript', java: 'Java', go: 'Go', rust: 'Rust' }

const SIGNS = { cdot: '·', alpha: 'α', pi: 'π', omega: 'ω', Sigma: 'Σ', sigma: 'σ', Omega: 'Ω', Theta: 'Θ', leq: '≤', le: '≤', geq: '≥', ge: '≥', infty: '∞', notin: '∉', times: '×', log: 'log ', min: 'min', max: 'max', sqrt: '√' }
/** The short formulas of the topic pages: O(n \log n) → O(n log n). */
export function maths(tex) {
  const plain = String(tex).replace(/\\text\{([^}]*)\}/g, '$1').replace(/\\(_|,| )/g, (_, c) => (c === '_' ? '_' : ' '))
    .replace(/\\([a-zA-Z]+) ?/g, (_, name) => SIGNS[name] ?? name)
    .replace(/ {2,}/g, ' ').replace(/log \(/g, 'log(')
  return new Html(esc(plain).replace(/\^\*/g, '*').replace(/\^(\{[^}]*\}|\w)/g, (_, x) => `<sup>${x.replace(/[{}]/g, '')}</sup>`)
    .replace(/(?<=[\w\]])_(\{[^}]*\}|\w)(?![a-z])/g, (_, x) => `<sub>${x.replace(/[{}]/g, '')}</sub>`).replace(/√\{([^}]*)\}/g, '√($1)'))
}

/* ── Reading the pages themselves ───────────────────────────────────── */

const app = read('App.jsx')
/** The source file of a page: its route in App.jsx, and what that route loads. */
function fileOf(slug, folder) {
  const route = app.match(new RegExp(`path=['"](?:/?${folder}/)?${slug}['"].*`))?.[0] ?? ''
  const file = [...route.matchAll(/<(\w+)/g)].map(([, name]) => app.match(new RegExp(`const ${name}\\s*=.*?import\\(["']\\./(pages/${folder === 'codex' ? 'arcade' : folder}/.*?)["']\\)`))?.[1]).find(Boolean)
  if (!file) throw new Error(`page-text.mjs finds no page for ${folder}/${slug} in App.jsx`)
  return [`${file}.jsx`, `${file}/index.jsx`, file].find((f) => existsSync(src(f)))
}

const value = (js) => new Function(`return ${js}`)()

function rulesOf(slug) {
  const file = fileOf(slug, 'codex')
  const own = read(file)
  const near = own.match(/import \{[^}]*\bRULES\b[^}]*\} from ['"]\.\/(.*?)['"]/)?.[1]
  const text = near ? read(`${file.replace(/[^/]*$/, '')}${near.replace(/(\.js)?$/, '.js')}`) : own
  const rules = text.match(/const RULES = (\[[\s\S]*?\n\])/)?.[1]
  if (!rules) throw new Error(`page-text.mjs finds no RULES for the game ${slug}`)
  return value(rules)
}

const TeX = ({ tex }) => maths(tex)
const h = (tag, props, ...children) => {
  if (typeof tag === 'function') return tag(props ?? {})
  const inside = children.flat(Infinity).filter((c) => c != null && c !== false).map(esc).join('')
  return new Html(tag === 'span' ? inside : `<${tag}>${inside}</${tag}>`)
}
/** The words between two tags of a page, as HTML. */
async function wordsIn(source, tag) {
  const inner = source.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`))[1]
  const { code: js } = await transform(`(<div>${inner}</div>)`, { loader: 'jsx', jsx: 'transform', jsxFactory: 'h' })
  return String(new Function('h', 'TeX', 'TeXInline', `return ${js}`)(h, TeX, TeX)).slice(5, -6)
}

/** The code a topic page shows, one entry for each algorithm on it. */
async function codeOf(source) {
  const file = source.match(/from ['"]\.\/(code\/\w+)(?:\.js)?['"]/)?.[1]
  const all = file ? await import(src(`pages/algorithms/${file}.js`).href) : { CODE: value(source.match(/const CODE = (\{[\s\S]*?`,?\n\})/)[1]) }
  return Object.entries(all).filter(([name]) => !/SAMPLES$/.test(name)).flatMap(([, x]) => (x.python ? [x] : Object.values(x)))
}

let facts
/** src/constants/index.js imports pictures, which Node cannot read. */
const constants = () => (facts ??= build({
  entryPoints: [new URL('../src/constants/index.js', import.meta.url).pathname.replace(/^\/(\w:)/, '$1')], bundle: true, write: false, format: 'esm',
  loader: Object.fromEntries(['.svg', '.png', '.jpg', '.jpeg', '.webp', '.avif', '.gif', '.glb'].map((x) => [x, 'empty'])),
}).then(({ outputFiles }) => import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)))

/* ── The pages ──────────────────────────────────────────────────────── */

const groupOf = (drawer, item) => COLLECTIONS[drawer].find((g) => g.items.some((i) => i.path === item.path))
const others = (items, item, n) => {
  const at = items.findIndex((i) => i.path === item.path)
  return [...items.slice(at + 1), ...items.slice(0, at)].slice(0, n)
}
/** `n` neighbours from the whole list, evenly apart: every entry is named by as many pages, and two pages next to each other name different ones. */
const apart = (items, item, n) => { const at = items.findIndex((i) => i.path === item.path), step = Math.max(1, Math.floor(items.length / (n + 1))); return Array.from({ length: Math.min(n, items.length - 1) }, (_, i) => items[(at + (i + 1) * step) % items.length]) }
/** The next few with their sentence, the others by name. */
const nextAndRest = (items, item, n) => { const all = others(items, item, items.length); return entries(all.slice(0, n)) + names(all.slice(n)) }
const LIBRARY = EXTRAS['/algorithms'].filter((i) => i.kind === 'Problems')
const groups = (all) => all.filter((g) => g.items.length).map((g) => section(g.label, entries(g.items))).join('')

/** A setting of a tool as a line: "Tip: 0 to 30%". */
const row = ([name, first, more]) => { const then = !name ? '' : name.includes(': ') ? ' → ' : ': '; return [name, first ? `${then}${first}` : '', more ? `, ${more}` : ''] }
/** Where a slider begins and ends. On a page of its own it says only where it stands. */
export const RANGE = /^-?[\d.]+ to -?[\d.]+[^.;]{0,24}(\. |$)/
const sentence = (s) => s.replace(/([^.!?])$/, '$1.')
const pre = (text) => `<pre>${esc(text)}</pre>`
/** The answer of a tool to the example it starts with (tool-text.mjs). */
const answer = (a) => (a.big ? p(a.big[0] && `${a.big[0]}: `, a.big[1], '. ', a.big[2] && sentence(a.big[2])) : '') + (a.text ? pre(a.text) : '')
  + (a.stats.length ? p(a.stats.map(([k, v]) => `${k}: ${v}`).join(', ')) : '') + (a.rows.length ? list(a.rows.map(row)) : '')
  + (a.table ? table(a.table.head, a.table.rows) : '') + (a.more.length ? list(a.more) : '') + p(a.note)
/** A part of the block below a tool (tool-notes.mjs), in the words the page shows. */
const note = (x) => (x.p ? p(x.p) : x.lines ? list(x.lines) : x.terms ? list(x.terms.map(row)) : x.rows ? list(x.rows.map(row)) : x.pre ? p(x.label) + pre(x.pre) : table(x.table.head, x.table.rows))
/** Words of a page of its own: sentences and lines one by one, names in a row. */
const wordsOf = (all) => { const long = (s) => /[.?!]$/.test(s) || s.split(' ').length > 6; return p(all.filter((s) => !long(s)).join(', ')) + (all.some(long) ? list(all.filter(long)) : '') }

/** Kind of an entry in collections.js → its text. The heading and the first sentence are there already. */
const TEXT = {
  Tool: async ({ item, about }) => {
    const tool = toolAt(item.icon), shelf = TOOL_CATEGORIES.find((c) => c.id === tool.cat), told = (await toolTexts()).get(tool.slug), notes = (await toolNotes()).get(tool.slug)
    const { kind, settings, seen, drop = [], example, tries, words } = told, form = kind === 'form'
    // the tool as it opens, then the block below it
    return p(about.includes(whereOf(tool)) ? '' : `${whereOf(tool)}. `, drop.map(sentence).join(' ')) + (words.join(' ').split(' ').length > 9 ? wordsOf(words) : '')
      + list((kind === 'page' ? settings.filter(([name]) => seen.includes(name)).map(([name, may]) => [name, may.replace(RANGE, '')]).filter(([, may]) => may) : form || kind === 'text' ? settings : []).map(row))
      + (example && (form || told.demo) ? p(example.from?.length && !tries.length ? `${example.from.join('. ')}.` : '') + (example.in ?? []).map(pre).join('') + answer(example) : '')
      + p((told.told && told.about) || '')
      + notes.map(({ title, parts }) => section(title, ...parts.map(note))).join('')
      + section('Goes well with it', entries(relatedTo(tool).map((t) => ({ path: t.path, title: t.name, blurb: t.about })))) + section(`More in ${shelf.label}`, names(moreFrom(tool).map((t) => ({ path: t.path, title: t.name }))))
  },
  Game: ({ item }) => {
    const game = PLAYABLE_GAMES.find((g) => `/codex/${g.slug}` === item.path)
    return p(`${game.category} game, difficulty ${game.difficulty} of 5, about ${game.estMinutes} minutes a round.`)
      + section('Rules', rulesOf(game.slug).map((r) => `<h3>${esc(r.heading)}</h3>${p(r.body)}`).join(''))
      + section(`More ${game.category} games`, entries(others(groupOf('codex', item).items, item, 8)))
  },
  Algorithm: async ({ item }) => {
    const at = TOPICS.findIndex((t) => `/algorithms/${t.slug}` === item.path)
    const topic = TOPICS[at]
    const source = read(fileOf(topic.slug, 'algorithms'))
    const problems = await problemsOn(topic.slug), home = await topicOf(topic.slug)
    const rows = value(source.match(/<ComplexityTable rows=\{(\[[\s\S]*?\n\s*\])\} \/>/)[1])
    return p(topic.summary, ` ${topic.category}, `, maths(topic.complexity), '.') + p(link(home.path, `${home.problems} problems in ${home.name}`))
      + section('How it works', await wordsIn(source, 'ExplanationBlock'))
      + section('What it costs', table(['Operation', 'Best', 'Average', 'Worst', 'Space'], rows.map((r) => [r.op ?? r.label, ...[r.best, r.avg ?? r.average, r.worst, r.space].map((x) => maths(x ?? ''))])))
      + section('Where you meet it', await wordsIn(source, 'RealWorldCard'))
      + section('Code', (await codeOf(source)).map(code).join(''))
      + (problems.length ? section('Problems to practise', about(problems)) : '')
      + section('More topics', entries([TOPICS[at - 1], TOPICS[at + 1]].filter(Boolean).map((t) => ({ path: `/algorithms/${t.slug}`, title: t.title, blurb: t.summary }))), names(others(groupOf('algorithms', item).items, item, 8)))
  },
  Problem: async ({ item }) => {
    const t = await problemText(item.path.split('/').at(-1))
    const texts = (list) => list.map((x) => p(rich(x))).join('')
    return p('Part of ', link(t.section.path, t.section.title), ...t.also.flatMap((s, i, all) => [i ? (i === all.length - 1 ? ' and ' : ', ') : '. It also belongs to ', link(s.path, s.title)]), `. Level: ${t.level.toLowerCase()}. Built on ${t.tags.join(', ')}.${t.known.length ? ` Also known as ${t.known.join(', ')}.` : ''}`)
      + section('The question', texts(t.task), '<h3>Limits</h3>', list(t.limits.map((l) => [rich(l.is), l.so ? ': ' : '', rich(l.so ?? '')])))
      + section('Samples', t.examples.map((e, i) => `<h3>Sample ${i + 1}</h3>${p('Input: ', rich(`\`${e.input}\``))}${p('Output: ', rich(`\`${e.output}\``))}${p(rich(e.why))}`).join(''))
      + section('The first sample, step by step', list(t.asked.map(rich)))
      + section('Hints', list(t.hints.map(rich)))
      + section('Solutions', table(['Approach', 'Time', 'Space', 'When to use it'], t.approaches.map((a) => [a.name, a.time, a.space, rich(a.use)])))
      + t.approaches.map((a) => section(a.name, texts(a.idea), '<h3>Why it is right</h3>', texts(a.right), '<h3>What it costs</h3>', p(`${a.time} time, ${a.space} space. `, rich(a.cost)), code(a.code))).join('')
      + section('Common mistakes', t.mistakes.map((m) => `<h3>${rich(m.title)}</h3>${p(rich(m.text))}${m.shows ? p('An input that shows it: ', rich(`\`${m.shows}\``)) : ''}`).join(''))
      + section('Questions and answers', t.questions.map((q) => `<h3>${rich(q.question)}</h3>${p(rich(q.answer))}`).join(''))
      + section('Go on with', about(t.related), t.topics.length ? p('Lessons on what it is built on: ', ...inRow(t.topics)) : '')
      + section(`More in ${t.section.title}`, names(apart(EXTRAS['/algorithms'].filter((i) => i.within === item.within), item, 5)))
  },
  Model: async ({ item }) => {
    const t = await modelText(item.path.split('/').at(-1)), say = (s) => rich(s.replace(/\$([^$]+)\$/g, '`$1`')), tex = (s) => `<p><code>${esc(s)}</code></p>`, points = (list) => `<ul>${list.map((x) => `<li>${say(x)}</li>`).join('')}</ul>`
    const signsOf = (x) => (x.signs?.length ? list(x.signs.map(([s, what]) => [new Html(`<code>${esc(s)}</code>`), `: ${what}`])) : '')
    return p(`${t.family}. Level: ${t.level.toLowerCase()}.${t.also.length ? ` Also known as ${t.also.join(', ')}.` : ''}`)
      + section('The idea', t.idea.map((x) => p(say(x))).join(''))
      + section('What happens while it trains', list(t.phases.map((x) => [`${x.title}: `, say(x.say)])))
      + section('The maths', t.math.map((x) => `<h3>${esc(x.title)}</h3>${tex(x.tex)}${p(say(x.say))}${signsOf(x)}`).join(''))
      + (t.derive.length ? section('How the formula comes about', `<ol>${t.derive.map((x) => `<li><code>${esc(x.tex)}</code> ${say(x.say)}</li>`).join('')}</ol>`) : '')
      + (t.flow ? section('Training as a differential equation', t.flow.tex ? tex(t.flow.tex) : '', p(say(t.flow.say)), signsOf(t.flow)) : '')
      + (t.ways.length ? section('Ways to train it', t.ways.map((w) => `<h3>${esc(w.title)}</h3>${p(say([w.say, w.good, w.bad].filter(Boolean).join(' ')))}`).join('')) : '')
      + (t.settings.length ? section('Settings', list(t.settings.map(([name, x]) => [name, x ? `: ${x}` : '']))) : '')
      + (t.cost ? section('What it costs', table(['Training', 'Predicting', 'Memory'], [[maths(t.cost.train ?? ''), maths(t.cost.predict ?? ''), maths(t.cost.memory ?? '')]]), p(say(t.cost.say ?? ''))) : '')
      + section('Good at', points(t.good)) + section('Bad at', points(t.bad)) + section('Common mistakes', points(t.mistakes.map((x) => (typeof x === 'string' ? x : `**${x.title}** ${x.say ?? x.text}`))))
      + section('Code in Python', [['From scratch, with NumPy', t.code.numpy], ['With a library', t.code.library]].filter(([, x]) => x).map(([name, x]) => `<h3>${name}</h3><pre><code>${esc(x.trim())}</code></pre>`).join(''))
      + (t.sources.length ? section('Sources', list(t.sources.map((s) => link(s.url, s.title)))) : '')
      + section('Go on with', about([...t.related, ...t.near.filter((n) => !t.related.some((r) => r.path === n.path))]), p('Or ', link('/ml/studio', 'train it on your own data'), '.'))
      + (t.row.length ? section(`More in ${t.family}`, names(t.row)) : '')
  },
  Problems: async ({ item }) => {
    const t = await sectionText(item.path.split('/').at(-1))
    // Not section(): a part may be called "More …", and is still what the page is about.
    return p(t.intro) + p('Lessons: ', ...inRow(t.topics))
      + t.parts.map((part) => `<h2>${esc(part.title)}</h2>${p(part.about)}${entries(part.problems.map((x) => ({ ...x, blurb: `${x.about} ${x.level}. Best time: ${x.time}.` })))}`).join('')
      + section('More problems', entries(others(LIBRARY, item, 8)))
  },
  NASA: ({ item }) => section('More from Cosmos', nextAndRest(COLLECTIONS.science.flatMap((g) => g.items), item, 3)),
  'Web toy': ({ item }) => section('More to play with', nextAndRest(COLLECTIONS.explore[0].items, item, 3)),
}

/** Sentences of pages whose list entry says little, word for word, some with their label: check-heads.mjs looks for each in the sources. */
export const SAYS = {
  '/': ['I build AI agents, the backends they run on, and the interfaces on top.'],
  '/contact': ['Write me a note and I will answer within 24 hours.', 'Everything here is free and without ads, made by one person. A coffee helps me keep it that way, and gives me time for the next tool.'],
  '/ai/chat': ['One agent answers. When a job is big, it brings in specialists who work on the parts at the same time.', ['Compare three note-taking apps', 'Three researchers, then an analyst'], ['Write a pitch, then tear it apart', 'A writer, a critic, the writer again'], ['Design a poster for a jazz night', 'A writer and an artist together']],
  '/ai/summarize': ['A few seconds later you have the point of it in two to five sentences.', 'Most words go, the point stays.', ['Your text', 'Paste or type it here']],
  '/ai/image': ['Quick asks a hosted model, the rest runs on my own graphics card.', ['Any photo', 'A good first try for everything.'], ['Sharper edges', 'For portraits and products.'], ['Faces', 'Brings back the texture of skin.'], ['Old or damaged', 'Rebuilds blurry photos, scans and squeezed JPEGs.']],
  '/ai/audio': ['Music, effects and voices from a line of text. Or bring a recording, and get its words or its separate tracks.', 'Say the style, the instruments, the speed and the mood.', ['Effects', 'One sound or one place works best.'], ['Instant', 'Type a line and hear it right away.'], ['Expressive', 'Commas, dots and question marks change how it is said.'], ['Clone', '6 to 30 seconds of one person speaking, without music.'], ['Sing', 'Hum or sing it, up to 16 MB. Without one the words are spoken, not sung.'], ['Split a song', 'It comes back as four tracks: voice, drums, bass and the rest.']],
  '/ai/3d': ['A few words become a scene of simple shapes.', 'Click a shape to edit it. Drag empty space to turn the scene.', 'Describe one object, and my PC makes a model of it that you can turn around and keep.', ['TripoSR', 'Draws a picture first. Good for things you know.'], ['Shap-E', 'From the words alone. Soft, simple forms.'], ['Your file', 'Look at a model of your own. It stays in your browser.'], 'GLB, GLTF, OBJ, STL or PLY.', ['Island', 'It used to open this site. Stop at a station to go there.'], ['Showcase', 'A robot from Spline that looks where you point.']],
  '/ai/3d/splat': ['A Gaussian splat is a place rebuilt from photos, out of millions of soft dots. You can stand anywhere in it.', 'It can select, crop, move, recolour and export. Your own PLY, SPLAT, KSPLAT and SPZ files stay in your browser.'],
  '/ai/3d/room': ['Six pictures from your video are searched for furniture. A language model then says what the room is missing.', 'Each piece comes with the reason it was suggested. Nothing goes in without you.', 'It has a will of its own, so the result can differ.'],
  '/ai/vision': ['Finds a face, its mood and which way it leans.', 'The age comes from the proportions of the face alone, so it is often wrong.', ['Image Edit', 'Repaints a photo the way you describe it.'], ['Object Detect', 'Finds and names 80 kinds of things.'], ['OCR', 'Reads the text in a picture, inside your browser.'], ['Face Lab', 'Dresses up a portrait or paints it in a new style.'], 'Small frames go to the server to be read. Nothing is stored.', 'Name one change at a time. The model keeps the rest as close to your photo as it can.'],
  '/ai/vision/sentinel': ['It counts people and spots fire.', ['People', 'Counted and followed. Always on.'], ['Fire and smoke', 'Raises an alert.'], 'Starts with the strongest model and steps down when it falls behind.', 'Name a thing and it is looked for in every second picture.'],
  '/ai/video/realism': ['The rewrite puts them into the prompt.', ['Start from a picture', 'The model moves your picture instead of inventing every pixel.'], ['Lens', '35 mm anamorphic'], ['Light', 'Golden hour'], ['Colour', 'Teal and orange'], ['Film', 'Kodak Vision3'], ['Camera move', 'Slow push in'], ['Wan 2.2', '5B, faster, text or picture'], ['LTX I2V', '2B, the quickest preview']],
  '/ai/video/lipsync': [['LatentSync 1.5', 'The sharpest mouth.'], ['MuseTalk', 'Twice as fast, with a slightly softer mouth.'], ['LivePortrait', 'Takes a video of a face instead of a voice. The portrait copies its expressions.']],
  '/pathfinding': ['Every street that lights up is one the search had to look at.', ['Dijkstra', 'Spreads evenly in every direction, like a ripple. Always the shortest way, but it looks at almost everything.'], ['A*', 'Dijkstra with a sense of direction: it prefers streets that lead towards the goal. Still always the shortest way.'], ['Bidi Dijkstra', 'Two ripples, one from each end. They meet in the middle after about half the work.'], ['Greedy Best-First', 'Always takes the street that points at the goal. Very fast, and often a detour.'], ['BFS', 'Goes crossing by crossing. The way with the fewest crossings, not the fewest kilometres.'], 'Click the map to place the start and the end. Drag to move it, scroll to zoom.', 'Same pins, at full speed, one after the other. Each way found is drawn in its own colour.'],
  '/physics': ['Sixty of them start a thousandth of a radian apart. For a few seconds you see one. Then they stop agreeing.', 'Falling turns height into movement and back. Without friction the sum stays flat, which also shows that the arithmetic holds.'],
  '/hand': ['The camera is only used to find your hand. Its picture never leaves this device.', ['Skeleton', 'Finds 21 points on every hand.'], ['Draw', 'Pinch to put the pen down, open the fingers to lift it. Every hand has its own pen.'], ['Cursor', 'Your fingertip moves a pointer, a pinch presses.'], ['Filters', '50 effects that follow your fingertip.'], ['Laser', 'Light runs from fingertip to fingertip, stronger the closer they come.'], 'The last point is the wrist. With the camera on, the drawn hand copies yours.'],
  '/yt-dl': ['Any YouTube video, or only its sound. The file leaves the server as soon as you have saved it.', '4K when YouTube has it. These files are large.'],
  '/machine': ['When you ask for a video, a picture or a 3D model here, a graphics card on my desk can do the work: an RTX 5090.', 'This is my drawing of such a card, made completely from code.', 'Three fans with eleven bent blades each. Neighbours turn against each other, so between them the air moves one way.', ['Shroud', 'Holds the fans and guides the air.'], ['Fin stack', 'Thin plates that hand the heat to the air.'], ['Vapour chamber', 'Spreads the heat of the chip.'], ['Heat pipes', 'Carry the heat to the far fins.'], ['Memory', 'Keeps the model close to the chip.'], ['Power stage', 'Turns the supply into what the chip can use.'], ['Circuit board', 'Every line leads to the chip.'], ['Backplate', 'Keeps the board straight.'], ['The PC asks for work', 'It looks into the queue on its own and takes the next job. Nothing can call it from outside. When it is switched off, the job waits and nothing is lost.'], 'No 3D models and no video files. The proportions are my own, and it is no copy of a real product.'],
  '/lodge': ['A cabin in the snow. Every room in it opens a part of this site.', ['Lounge', 'There is a game on the table, and plenty more on the shelf.'], ['Study', 'One screen shows what is finished. The other one is still thinking.'], ['Workshop', 'Small machines get taken apart here, and most of them get put back together.'], ['Attic', 'The sky is close up here: the largest things there are, and the smallest.'], ['Fire outside', 'There is a second chair. Sit down and say hello.'], 'The same five rooms and where they lead. Pick a page, or a picture to stand in that room.'],
  '/chess-classic': ['The engine on the board below plays Black. Depth 1 answers at once, depth 4 thinks for longer. Beside the board you see how many positions it looked at and what it makes of yours.', ['A Board of 120 Squares', 'The 64 squares lie inside a border of squares marked as off the board.'], ['Alpha-Beta Pruning', 'One reply that refutes a move is enough. The engine does not ask whether another reply would refute it even better.'], ['MVV-LVA Ordering', 'Most Valuable Victim, Least Valuable Attacker: the capture of the dearest piece is searched first.'], ['Iterative Deepening', 'It searches one move deep, then two, then three. Each search begins with the best move of the one before.'], ['Quiescence Search', 'Follow every exchange until the board is quiet.'], ['Piece-Square Tables', 'Knights love the centre, rooks the seventh row, and kings a corner at home.']],
  '/simple-game': ['Pause anywhere, step through, and inspect the state as the snake moves.', "arrows / WASD steer · snake can't reverse into itself", ['head = add(body[0], d)', 'New head position — current head plus direction vector.'], ['if off(head) or head in body:', 'Off-grid or self-collision → dead.'], ['body.appendleft(head)', 'Push the new head onto the front. Snake grows by one; we may pop the tail next.'], ['if head != food:', "If the head DIDN'T land on the food, we must shrink to keep length constant."], ['body.pop()', 'Drop the tail. Net effect: snake slides forward by one cell.']],
  '/atoms': ['Dense where the electron is likely to be. The two colours are the two signs of the wave.', ['Alpha', 'Emits an alpha (⁴He nucleus, 2p+2n). Z drops by 2, A by 4.'], ['Beta minus', 'A neutron in the nucleus converts to a proton via the weak force: n → p + e⁻ + ν̄. Z rises by 1, A unchanged.'], ['Beta plus', 'A proton converts to a neutron: p → n + e⁺ + ν.'], ['Gamma', 'Nucleus in an excited state relaxes to the ground state by emitting a high-energy photon.'], 'Energy that holds each nucleon in place, in MeV. Uranium sits lower than the two halves it breaks into, and the difference is what comes out.', 'Every heavy nucleus walks down until it reaches a lead that stays.', 'Half-lives from IAEA LiveChart and AME2020', 'The physics is a C++ program compiled to WebAssembly.'],
  '/qr': [['From a picture', 'The picture is described, its colours, text and subject are read, and a matching code is drawn from them.'], ['From a tattoo', 'Its subject, style, motifs and colours are read in about five seconds, and the code takes them on.'], ['3D scene', 'In 3D the cut-out becomes the ground and the code stands above it. Scan the view from above.'], 'A code carries more than your text.', ['Why the logo sits in the middle', 'The middle is the safest place to lose.'], ['How a photo gets in', 'The bytes that look least like it are rewritten to match, up to 90% of the budget, and the result is read back once.'], 'Every saved code gets its own page to share. Only you can change or delete it.'],
  '/chernobyl': ['Only the Soviet Union built this type: graphite to slow the neutrons, water to cool. Steam that speeds it up, few late neutrons and graphite tips on the rods made it fragile at low power.', ['Rods pulled out', '0 % is fully in, 100 % fully out. Above 90 % the graphite tips push the power up before the rods can brake it.'], ['Nine hours late', 'The grid dispatcher needs the electricity and postpones the test. The night shift gets it.'], ['Down to 30 MW', 'On the way down the power falls through the floor: 30 MW instead of 700, where this reactor must not be run.'], ['The test begins', 'The pumps run down and less water comes. More of it boils, and in this reactor steam speeds the reaction up. The power climbs on its own.'], 'Two people died in the night of the explosion, and 28 more of radiation sickness within three months. Pripyat was evacuated on 27 April.'],
  '/runner': [['Goal', 'Run through sea, gardens and northern light: once on Easy (1,200 m), twice on Medium and Classic (2,400 m), three times on Hard (3,600 m). After that the run goes on for as long as you like.'], ['Lives', 'Four on Easy, three on Medium and Classic, two on Hard. A hit takes one and clears the way for a moment.'], ['With your hand', 'The camera watches one hand. Hold it left, in the middle or right: the runner takes that lane. Lift it quickly to jump, lower it quickly to slide. The picture is looked at in your browser and goes nowhere else.'], ['What stands in the way', 'Amber with arrows up: jump over it. Blue with arrows down: slide under it. Rose with arrows to the sides: go round it. There is always a free lane.'], ['Points', 'One for every metre, 50 for a coin.'], ['What helps', 'A shield keeps every hit away for five seconds. A magnet draws in the coins of all three lanes for eight. Both work at the same time.'], ['Go on', 'Once in every run you can go on from where you fell, with a shield and one life. The list marks such runs.']],
  '/gesture-memes': [['Fist', 'Curl all four fingers.'], ['Rock star', 'Thumb and little finger out.'], ['One finger up', 'Only the index finger, away from your face.'], ['Shhh', 'Index finger to your lips.'], ['Fingertips', 'Touch your index fingers together.'], ['Hands on head', 'Both hands above your head.'], ['Crash out', 'Both hands beside your face.'], ['Hide your face', 'Open hand where your mouth was.'], ['High five', 'Open hand, all fingers out.'], ['Side eye', 'Turn your head to the side.']],
  '/gesture-hammy': ['Hands, head and arms all count.', ['Poker face', 'Do nothing at all.'], ['Thumbs up', 'Thumb up, away from your face.'], ['Thumbs down', 'Thumb down, away from your face.'], ['Lollipop', 'A fist beside your head.'], ['Glasses', 'Pinch thumb and index next to your eye.'], ['Finger to mouth', 'Index finger near your mouth.'], ['Nerd', 'Index finger up, away from your mouth.'], ['Bicep', 'Bend your elbow, wrist above the shoulder.'], ['Crossed arms', 'Both wrists together at your chest.'], ['Shy', 'One hand on each cheek.'], ['Thinking', 'Hands together at your chin.'], ['Hug', 'Hands together, below your face.'], ['Truck', 'Show both open hands.']],
  '/ai/video': [['Studio Turbo', 'Tuned for speed'], ['Studio Max', 'Pick the model'], ['ZSky AI', 'Runs in the cloud'], 'Studio Turbo and Studio Max run on this PC, in my home studio.', ['LTX-Video 2B', 'fast all-rounder • text + image-to-video'], ['SVD-XT 1.1', 'image-only animation, no prompt'], ['Cinema', 'Describe the film. It becomes a shot list, every shot is rendered and all of them are joined.'], ['Combine', 'Two to twelve clips, joined into one MP4 on the server.'], ['Jobs', 'Everything you generate shows up here while it is being made.'], 'It keeps rendering when you stop watching.'],
  '/ai/video/realism/library': ['Your first film will show up here by itself.', ['In line', 'Waiting for its turn'], ['Rendering', 'My graphics card is working']],
  '/ai/video/edit': ['Trim and join clips, add titles, music and effects, then download the finished film. Free, without an account or a watermark.', ['Drop your videos here', 'You can start cutting while they upload.'], ['Wide', 'YouTube, TV, laptops'], ['Tall', 'Reels, Shorts, Stories'], ['Square', 'Feeds and profiles'], ['Portrait', 'Feed posts on phones'], ['Your projects', 'Everything you start waits here for you.']],
  '/ai/video/edit/library': ['Export a project and the finished video waits here for you to download.', ['Saved edits', 'Videos you import in this browser.'], ['Import from device', 'Import any MP4 from your device (e.g. an Export from the timeline editor)']],
  '/ai/video/edit/advanced': ['Multi-track timeline', 'Cut · Split · Trim · Ripple-delete', 'Crop · Rotate · Scale · Keyframes', 'Transitions · Color grading · Chroma key', 'Audio mixing · Fades · EQ', 'Text overlays · Fonts · Effects', 'To keep it here, open My Library and choose Import from device.', ['The timeline editor needs a computer', 'It runs in a wide browser window on a laptop or desktop.']],
  '/ai/video/showreel': ['Flux paints one frame from a sentence. A frame is quick to redo, so this is where a shot gets settled.', 'LTX-Video is the quick one, so it is the model for trying ideas.', 'HunyuanVideo takes its time.', 'Wan 2.2 is the all-round one.', ['You write', 'One sentence and a few settings.'], ['It waits its turn', 'The job goes into a queue, so nothing gets lost.'], ['My graphics card draws', 'An RTX 5090 at home makes every frame.'], ['It comes back', 'The clip is stored and lands in your library.'], ['SVD-XT', 'Moves a picture without a prompt'], ['Flux Fill', 'Repaints one part of a frame'], ['Flux Kontext', 'Changes a frame, keeps the person']],
  '/science/apod': ["One picture of the universe a day, chosen and explained by NASA's astronomers since June 1995.", 'Click the picture to see it full size.'],
  '/science/epic': ["The whole sunlit side of our planet in one photo, taken a dozen or so times a day by NASA's camera on the DSCOVR spacecraft.", 'Drag the Earth to turn it.'],
  '/science/imagery': ['Any place on the planet as the Landsat satellites saw it on their last clear pass. Click the map to go there.', ['Your own place', 'Latitude goes from -90 to 90, longitude from -180 to 180.']],
  '/science/media': ['Photos and films from every NASA mission, telescope and centre, back to the first rockets.', ['Search NASA media library', 'Nebula, Hubble, Saturn, Apollo']],
  '/science/weather': ['What the Sun threw at us in the last 30 days: flares, clouds of gas, and the storms they set off here.', ['Solar flares', 'The Sun a few minutes ago, from NASA SDO. The rings mark where it flared.'], ['Geomagnetic storms', 'Where the aurora should be visible in the next half hour, from NOAA.'], ['Mass ejections', 'Gas streaming off the Sun, from SOHO. A disc covers the Sun itself; the white circle is its size.'], 'The last 30 days. Pick a day to see only that one.'],
  '/science/earth': ['Fires, volcanoes and storms that are still going on, on the Earth as satellites photographed it yesterday.', 'The list changes a few times a day.'],
  '/science/asteroids': ['Every known rock that came past the Earth in the last seven days, and how far it missed us.', ['hazardous class', 'Bigger than about 140 m on an orbit that can come within 7.5 million km'], 'Big and on an orbit that comes close: NASA keeps an eye on it.', 'Too small or too far off to worry about.', ['How far they passed', 'times the distance of the Moon']],
  '/science/fireballs': ['Rocks from space that burned up over our heads. The size of each light is the energy it let go, counted in tonnes of TNT.', 'The record starts in April 1988.'],
  '/science/satellites': ['The space station over the Earth as it is lit right now, and the next lap of any satellite you pick.', ['Pick a satellite', 'Name or number'], ['out of round', 'Eccentricity: 0 is a circle']],
  '/science/tech': ['Things NASA invented for space and now lets companies build. Search them by what they are for.', ['Search NASA tech portal', 'Engine, solar, propulsion, sensor']],
  '/science/mars': ['What the two working rovers saw last. Raw photos from their navigation cameras, put online by NASA as they arrive.', ['Curiosity', 'Gale Crater'], ['Perseverance', 'Jezero Crater'], 'The older rovers have gone quiet.'],
  '/explore/pokedex': ['The first 386, from Bulbasaur to Deoxys.', ['Search by name or number', 'Pikachu, or 25']],
  '/explore/rickmorty': ['Every character of the show, and where they were last seen.'],
  '/explore/launches': ['Every rocket that is about to fly, from every launch site on Earth.', ['Timetable', 'Rocket, mission or company']],
  '/explore/mtg': ['Draw a hand at random, or look for a card by its name, its type or the words on it.', ['Search cards', 'Dragon, or type:planeswalker']],
  '/explore/memes': ['Type on a picture and take it with you.', ['Your top line', 'So you tested it'], ['Your bottom line', 'On your machine?'], ['Pick a picture', 'Drake, cat, button']],
  '/explore/food': ['Dishes from many kitchens, each with its ingredients, the steps and often a video.', ['Search recipes', 'Curry, pie, pancakes']],
  '/explore/dogs': ['Photos of more than a hundred breeds. The collection began with the Stanford Dogs data set.', ['Guess the breed', 'Which breed is this?']],
  '/explore/countries': ['Touch the map to land somewhere, then walk from neighbour to neighbour.', ['Search countries', 'A country or its capital'], 'Capitals work too, such as Lima.', 'Outlines: Natural Earth for India, public domain'],
  '/explore/quotes': ['Lines worth keeping. Mark the ones you like with a heart.', ['Search quotes', 'A word or an author']],
}

// The site has two F1 numbers for the work at IIT Patna. Until the owner says which is right, neither is repeated here.
export const settled = (s) => s.replace(/(,| and) \d+(\.\d+)?% F1-score/, '')

const aiPages = (items) => entries(items.map((t) => ({ path: t.path, title: t.name, blurb: t.blurb })))

/** Pages that are not an entry in a collection. */
const PAGES = {
  '/algorithms': () => section('Problems to solve', entries(LIBRARY)) + groups(COLLECTIONS.algorithms),
  '/': () => byCategory.map((c) => section(c.label, entries(c.items))).join(''),
  '/about': async () => {
    const { experiences, publications, achievements, competitiveProgramming } = await constants()
    return section('Work', experiences.map((e) => `<h3>${esc(e.title)}, ${esc(e.company_name)}</h3>${p(e.date)}${list(e.points.map(settled))}`).join(''))
      + section('Research', publications.map((x) => `<h3>${x.link ? link(x.link, x.title) : esc(x.title)}</h3>${p(`${x.status}, ${x.conference}`)}${list(x.highlights)}`).join(''))
      + section('Competitions', list([...achievements.map((a) => `${a.title}: ${a.rank}. ${a.sub}`), ...competitiveProgramming.map((c) => [link(c.profileLink, c.platform), `: rating ${c.rating}, ${c.highlight} ${c.highlightSub}`])]))
  },
  '/projects': async () => {
    const { projects } = await constants()
    const row = (x) => [x.link ? link(x.link, x.name) : x.name, `: ${settled(x.description)}`]
    const main = projects.filter((x) => x.order != null).sort((a, b) => a.order - b.order)
    return section('Main projects', list(main.map(row))) + section('Open source', list(projects.filter((x) => x.order == null).map(row)))
  },
  '/tools': () => COLLECTIONS.tools.map((g) => section(g.label, p(TOOL_CATEGORIES.find((c) => c.id === g.id).about), names(g.items))).join(''),
  '/play': () => section('The games', entries(COLLECTIONS.codex[0].items.filter((i) => i.kind === 'Together'))),
  '/contact': () => list([link('https://www.linkedin.com/in/siddharth-fulia/', 'LinkedIn'), link('https://github.com/SiddharthFulia', 'GitHub')]),
  '/osint': () => section('Lookups', entries(EXTRAS['/osint'])),
  '/chess': () => section('Ways to play', entries(EXTRAS['/chess'])),
  '/ai': () => AI_STUDIOS.map((s) => section(s.name, p(s.blurb), aiPages(s.tools))).join(''),
}

/** Everything under the heading and the first sentence of a page, links to the pages around it included. */
export async function textOf(page) {
  if (page.item && !TEXT[page.item.kind]) throw new Error(`page-text.mjs has no text for the kind "${page.item.kind}" of ${page.path}: add it to TEXT`)
  const says = (SAYS[page.path] ?? []).map((s) => p([s].flat().join(': '))).join('')
  if (page.item) return says + await TEXT[page.item.kind](page)
  const own = await PAGES[page.path]?.()
  const drawer = COLLECTIONS[page.route?.drawer]
  const studio = AI_STUDIOS.find((s) => s.tools.some((t) => t.path === page.path))
  const near = studio ? section(`More in ${studio.name}`, aiPages(studio.tools.filter((t) => t.path !== page.path)))
    : page.route?.cat ? section('Nearby', entries(others(ROUTES.filter((r) => r.cat === page.route.cat), page, 6))) : ''
  return says + (own ?? (drawer ? groups(drawer) : '')) + (page.path === '/ai' ? '' : near)
}
