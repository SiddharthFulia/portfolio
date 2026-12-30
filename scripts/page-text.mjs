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
import { onShelf, relatedTo, toolAt, whereOf } from '../src/tools/registry.js'
import { problemText, problemsOn, sectionText } from './algorithms/text.mjs'

const src = (file) => new URL(`../src/${file}`, import.meta.url)
const read = (file) => readFileSync(src(file), 'utf8').replaceAll('\r\n', '\n')

/* ── Pieces ─────────────────────────────────────────────────────────── */

class Html { constructor(s) { this.s = s } toString() { return this.s } }
export const esc = (s) => (s instanceof Html ? s.s : String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'))
export const link = (path, name) => new Html(`<a href="${esc(path)}">${esc(name)}</a>`)
export const p = (...words) => (words.some(String) ? `<p>${words.map(esc).join('')}</p>` : '')
export const list = (rows) => `<ul>${rows.map((r) => `<li>${[r].flat().map(esc).join('')}</li>`).join('')}</ul>`
export const section = (title, ...html) => `<h2>${esc(title)}</h2>${html.join('')}`
export const table = (head, rows) => `<table><tr>${head.map((h) => `<th>${esc(h)}</th>`).join('')}</tr>${rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</table>`
/** { python: "…", cpp: "…" } → one block for each language, in the order of the page. */
export const code = (byLanguage) => Object.entries(LANGUAGES).filter(([key]) => byLanguage[key]).map(([key, name]) => `<h3>${name}</h3><pre><code>${esc(byLanguage[key].trim())}</code></pre>`).join('')
/** Entries of collections.js, routes.js or aiStudios.js as links, each with its sentence. */
export const entries = (items) => list(items.map((i) => [link(i.path, i.title ?? i.name), `: ${i.blurb}`]))
const names = (items) => list(items.map((i) => link(i.path, i.title ?? i.name)))
const inRow = (items) => items.flatMap((i, n) => [n ? ', ' : '', link(i.path, i.title)])
/** A text of the algorithm library, with `code` and **bold** in it. */
const rich = (text) => new Html(esc(text).replace(/`([^`]*)`|\*\*([^*]*)\*\*/g, (_, x, bold) => (bold === undefined ? `<code>${x}</code>` : `<strong>${bold}</strong>`)))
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
  return Object.entries(all).filter(([name]) => /CODE$/.test(name)).flatMap(([, x]) => (x.python ? [x] : Object.values(x)))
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
const LIBRARY = EXTRAS['/algorithms'].filter((i) => i.kind === 'Problems')
const groups = (all) => all.filter((g) => g.items.length).map((g) => section(g.label, entries(g.items))).join('')
const FILES = { image: 'pictures', svg: 'SVG', pdf: 'PDF', audio: 'sound', video: 'video', text: 'text', csv: 'CSV', json: 'JSON', font: 'fonts', any: 'any file', zip: 'ZIP' }

/** Kind of an entry in collections.js → its text. The heading and the first sentence are there already. */
const TEXT = {
  Tool: ({ item, about }) => {
    const tool = toolAt(item.icon)
    const shelf = TOOL_CATEGORIES.find((c) => c.id === tool.cat)
    const next = relatedTo(tool).map((t) => ({ path: t.path, title: t.name, blurb: t.about }))
    const near = others(onShelf(tool.cat).map((t) => ({ path: t.path, title: t.name })), item, 12).filter((t) => !next.some((n) => n.path === t.path))
    const where = about.includes(whereOf(tool)) ? '' : `${whereOf(tool)}. `
    return p(where, tool.takes ? `Opens ${tool.takes.map((k) => FILES[k]).join(', ')}.` : '')
      + section('Related tools', entries(next)) + section(`More in ${shelf.label}`, p(shelf.about), names(near))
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
    const problems = await problemsOn(topic.slug)
    const rows = value(source.match(/<ComplexityTable rows=\{(\[[\s\S]*?\n\s*\])\} \/>/)[1])
    return p(topic.summary, ` ${topic.category}, `, maths(topic.complexity), '.')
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
    return p('Part of ', link(t.section.path, t.section.title), `. Level: ${t.level.toLowerCase()}. Built on ${t.tags.join(', ')}.${t.known.length ? ` Also known as ${t.known.join(', ')}.` : ''}`)
      + section('The question', texts(t.task), '<h3>Limits</h3>', list(t.limits.map((l) => [rich(l.is), l.so ? ': ' : '', rich(l.so ?? '')])))
      + section('Samples', t.examples.map((e, i) => `<h3>Sample ${i + 1}</h3>${p('Input: ', rich(`\`${e.input}\``))}${p('Output: ', rich(`\`${e.output}\``))}${p(rich(e.why))}`).join(''))
      + section('The first sample, step by step', list(t.asked.map(rich)))
      + section('Hints', list(t.hints.map(rich)))
      + section('Solutions', table(['Approach', 'Time', 'Space', 'When to use it'], t.approaches.map((a) => [a.name, a.time, a.space, rich(a.use)])))
      + t.approaches.map((a) => section(a.name, texts(a.idea), '<h3>Why it is right</h3>', texts(a.right), '<h3>What it costs</h3>', p(`${a.time} time, ${a.space} space. `, rich(a.cost)), code(a.code))).join('')
      + section('Common mistakes', t.mistakes.map((m) => `<h3>${rich(m.title)}</h3>${p(rich(m.text))}${m.shows ? p('An input that shows it: ', rich(`\`${m.shows}\``)) : ''}`).join(''))
      + section('Questions and answers', t.questions.map((q) => `<h3>${rich(q.question)}</h3>${p(rich(q.answer))}`).join(''))
      + section('Go on with', about(t.related), t.topics.length ? p('Lessons on what it is built on: ', ...inRow(t.topics)) : '')
  },
  Problems: async ({ item }) => {
    const t = await sectionText(item.path.split('/').at(-1))
    return p(t.intro) + p('Lessons: ', ...inRow(t.topics))
      + ['Easy', 'Medium', 'Hard'].map((level) => [level, t.problems.filter((x) => x.level === level)]).filter(([, of]) => of.length)
        .map(([level, of]) => section(level, entries(of.map((x) => ({ ...x, blurb: `${x.about} Best time: ${x.time}.` }))))).join('')
      + section('More problems', entries(others(LIBRARY, item, 8)))
  },
  NASA: ({ item }) => section('More from Cosmos', entries(others(COLLECTIONS.science.flatMap((g) => g.items), item, 10))),
  'Web toy': ({ item }) => section('More to play with', entries(others(COLLECTIONS.explore[0].items, item, 8))),
}

/** Sentences of pages whose list entry says little, word for word, some with their label: check-heads.mjs looks for each in the sources. */
export const SAYS = {
  '/': ['I build AI agents, the backends they run on, and the interfaces on top.'],
  '/contact': ['Write me a note and I will answer within 24 hours.', 'Everything here is free and without ads, made by one person. A coffee helps me keep it that way, and gives me time for the next tool.'],
  '/ai/chat': ['One agent answers. When a job is big, it brings in specialists who work on the parts at the same time.', ['Compare three note-taking apps', 'Three researchers, then an analyst'], ['Write a pitch, then tear it apart', 'A writer, a critic, the writer again'], ['Design a poster for a jazz night', 'A writer and an artist together']],
  '/ai/summarize': ['A few seconds later you have the point of it in two to five sentences.', 'Most words go, the point stays.'],
  '/ai/image': ['Quick asks a hosted model, the rest runs on my own graphics card.', ['Any photo', 'A good first try for everything.'], ['Sharper edges', 'For portraits and products.'], ['Faces', 'Brings back the texture of skin.'], ['Old or damaged', 'Rebuilds blurry photos, scans and squeezed JPEGs.']],
  '/ai/audio': ['Music, effects and voices from a line of text. Or bring a recording, and get its words or its separate tracks.', 'Say the style, the instruments, the speed and the mood.'],
  '/ai/3d': ['A few words become a scene of simple shapes.', 'Click a shape to edit it. Drag empty space to turn the scene.'],
  '/ai/3d/splat': ['A Gaussian splat is a place rebuilt from photos, out of millions of soft dots. You can stand anywhere in it.', 'It can select, crop, move, recolour and export. Your own PLY, SPLAT, KSPLAT and SPZ files stay in your browser.'],
  '/ai/3d/room': ['Six pictures from your video are searched for furniture. A language model then says what the room is missing.', 'Each piece comes with the reason it was suggested. Nothing goes in without you.', 'It has a will of its own, so the result can differ.'],
  '/ai/vision': ['Finds a face, its mood and which way it leans.', 'The age comes from the proportions of the face alone, so it is often wrong.'],
  '/ai/vision/sentinel': ['It counts people and spots fire.', ['People', 'Counted and followed. Always on.'], ['Fire and smoke', 'Raises an alert.'], 'Starts with the strongest model and steps down when it falls behind.', 'Name a thing and it is looked for in every second picture.'],
  '/ai/video/realism': ['The rewrite puts them into the prompt.'],
  '/ai/video/lipsync': [['LatentSync 1.5', 'The sharpest mouth.'], ['MuseTalk', 'Twice as fast, with a slightly softer mouth.'], ['LivePortrait', 'Takes a video of a face instead of a voice. The portrait copies its expressions.']],
  '/pathfinding': ['Every street that lights up is one the search had to look at.'],
  '/physics': ['Sixty of them start a thousandth of a radian apart. For a few seconds you see one. Then they stop agreeing.', 'Falling turns height into movement and back. Without friction the sum stays flat, which also shows that the arithmetic holds.'],
  '/hand': ['The camera is only used to find your hand. Its picture never leaves this device.'],
  '/yt-dl': ['Any YouTube video, or only its sound. The file leaves the server as soon as you have saved it.', '4K when YouTube has it. These files are large.'],
}

// The site has two F1 numbers for the work at IIT Patna. Until the owner says which is right, neither is repeated here.
const settled = (s) => s.replace(/(,| and) \d+(\.\d+)?% F1-score/, '')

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
  '/contact': () => list([link('https://www.linkedin.com/in/siddharth-fulia/', 'LinkedIn'), link('https://github.com/SiddharthFulia', 'GitHub')]),
  '/osint': () => section('Lookups', entries(EXTRAS['/osint'])),
  '/chess': () => section('Ways to play', entries(EXTRAS['/chess'])),
  '/ai': () => AI_STUDIOS.map((s) => section(s.name, p(s.blurb), aiPages(s.tools))).join(''),
}

/** Everything under the heading and the first sentence of a page, links to the pages around it included. */
export async function textOf(page) {
  if (page.item && !TEXT[page.item.kind]) throw new Error(`page-text.mjs has no text for the kind "${page.item.kind}" of ${page.path}: add it to TEXT`)
  if (page.item) return TEXT[page.item.kind](page)
  const says = (SAYS[page.path] ?? []).map((s) => p([s].flat().join(': '))).join('')
  const own = await PAGES[page.path]?.()
  const drawer = COLLECTIONS[page.route?.drawer]
  const studio = AI_STUDIOS.find((s) => s.tools.some((t) => t.path === page.path))
  const near = studio ? section(`More in ${studio.name}`, aiPages(studio.tools.filter((t) => t.path !== page.path)))
    : page.route?.cat ? section('Nearby', entries(others(ROUTES.filter((r) => r.cat === page.route.cat), page, 6))) : ''
  return says + (own ?? (drawer ? groups(drawer) : '')) + (page.path === '/ai' ? '' : near)
}
