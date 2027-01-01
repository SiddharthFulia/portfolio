// What an AI assistant can read about this site (llmstxt.org). The build writes it
// next to index.html (scripts/site-plugin.mjs), from the lists the site itself uses:
//
//   llms.txt             the front page: small enough to be read whole
//   llms-full.txt        one line for every address of the sitemap, and every view with an address
//   tools.md             how the tools work and how a link fills one in
//   tools/<shelf>.md     the tools of one shelf with the fields their address can fill in
//   codex.md, ai.md ...  the page of that name as a list
//
// A new tool, game or page needs nothing here. Three things are written by hand,
// because no list knows them: AI_RUNS and NEEDS (what a page needs to work) and ASKED
// (what somebody may want, with the page that does it). `npm run check:site` fails
// when one of them names something that is gone, when an AI tool has no line, and
// when a public address is not in the list of its part, with a sentence about it.
// An assistant may read a single one of these files: each says what is free.
import { LANGUAGES, STANDARD } from '../src/algorithms/code/languages.js'
import { levelOf } from '../src/algorithms/sections.js'
import { TOOL_DEFAULTS } from '../src/components/osint/defaults.js'
import { AI_STUDIOS, listedTools } from '../src/data/aiStudios.js'
import { CHESS_MODES } from '../src/data/chessModes.js'
import { COLLECTIONS, COLLECTION_ITEMS, EXTRAS, withWords } from '../src/data/collections.js'
import { COUNTS } from '../src/data/counts.js'
import { headFor } from '../src/data/heads.js'
import { CATEGORIES, ROUTES, routeAt } from '../src/data/routes.js'
import { inWords } from '../src/lib/inWords.js'
import { TOOL_CATEGORIES } from '../src/tools/categories.js'
import { OWN_TOOLS, TOOLS, placeOf, toolAt } from '../src/tools/registry.js'
import { allProblems } from './algorithms/files.mjs'
import { settled } from './page-text.mjs'
import { SITE } from './site-map.mjs'
import { readOurs, toolFields } from './tool-fields.mjs'

const CARD = "the owner's graphics card"
const list = (words) => (words.length > 1 ? `${words.slice(0, -1).join(', ')} and ${words.at(-1)}` : words[0])
/** What every solution of the algorithm library is written in. */
const CODE = list(STANDARD.map((id) => LANGUAGES.find((l) => l.id === id).name))

/** What each AI tool runs on, by its id in aiStudios.js. */
export const AI_RUNS = {
  oracle: 'Hosted language models answer.',
  summarizer: 'A hosted language model does it.',
  reel: `Made in the cloud, or on ${CARD}.`,
  cinema: `Made on ${CARD}, or in the cloud.`,
  realism: `Needs ${CARD}.`,
  'realism-library': 'Works at any time.',
  mimic: `Needs ${CARD}.`,
  splice: "The site's server keeps the projects and makes the film.",
  montage: 'Nothing is sent or saved here.',
  archive: "The films are on the site's server.",
  showreel: 'Works at any time.',
  chroma: `Quick asks a hosted model, everything else needs ${CARD}.`,
  tempo: `Instant speech and writing down speech always work. Music, effects, cloned voices and splitting a song need ${CARD}.`,
  volume: `Scenes come from a hosted model, models to download need ${CARD}.`,
  splat: 'Works in the browser.',
  chamber: 'The server reads the room and says what is missing. The new picture of it is made for the owner only.',
  vision: "Reading text works in the browser. Faces, objects and edits are worked out by the site's server and hosted models.",
  sentinel: `Takes a video of the visitor, and needs ${CARD}. The live camera is the owner's.`,
}

/** What other pages need, by path. */
export const NEEDS = {
  '/runner': 'Steered by hand it needs a camera, whose picture stays on the device. Keys, mouse and touch work too.',
  '/hand': 'Needs a camera. Its picture stays on the device.',
  '/gesture-memes': 'Needs a camera.',
  '/gesture-hammy': 'Needs a camera.',
  '/yt-dl': "The owner's own PC fetches the file, or an online service when that is chosen. Only for what one is allowed to keep.",
  '/osint': "The site's server asks public sources.",
  '/science': 'Live data from NASA and other public sources.',
  '/explore': 'Live data from public APIs.',
  '/ml': `The models of the pages train in the browser. The studio can also use the site's server, or ${CARD} while the PC it is in is on.`,
}

/** What somebody may ask for, and the address that does it. Values in an address have to be ones the page knows. */
export const ASKED = [
  ['/tools/merge-pdf', 'join PDF files'],
  ['/tools/compress-pdf', 'make a PDF smaller'],
  ['/tools/sign-pdf', 'put a signature on a PDF'],
  ['/tools/pdf-to-word', 'edit the text of a PDF in Word'],
  ['/tools/compress-image?how=size&kb=200', 'get a photo below a file size, here 200 KB'],
  ['/tools/convert-image', 'turn pictures into JPG, PNG, WebP and more. HEIC photos from an iPhone open in Safari only, other browsers have no reader for them'],
  ['/tools/transparent-background', 'remove a plain background from a logo, a drawing or a product photo'],
  ['/ai/vision?tool=edit', 'change a photo by describing it, for example a person in front of another background. A hosted model does it, and the result is a new picture, not a cutout'],
  ['/ai/vision?tool=ocr', 'copy the text out of a photo or a screenshot'],
  ['/tools/compress-video', 'make a video small enough for a mail'],
  ['/tools/read-aloud', "hear a text, read by the device's own voice"],
  ['/ai/audio?kind=fast-tts', 'turn text into speech, also as a file to keep'],
  ['/ai/audio?kind=stt', 'write down what is said in a recording'],
  ['/tools/loan-calculator?sum=250000&rate=8.5&years=20', 'work out a loan. This link has the amount, the interest and the years filled in'],
  ['/tools/make-invoice', 'write an invoice and save it as a PDF'],
  ['/qr', 'make a QR code, plain or as a picture, tested before it is saved'],
  ['/tools/json-formatter', 'read or repair JSON'],
  ['/chess?elo=1400', 'play chess against a computer at their own level: any strength from 400 to 3190 Elo, here 1400'],
  ['/chess?tab=online', 'play chess with a friend over a link'],
  ['/codex', 'play a classic such as Tetris, Pac-Man or Minesweeper in the browser, with nothing to install'],
  ['/codex/sudoku', 'play a sudoku: easy, medium, hard or expert'],
  ['/algorithms', `practise for an interview or a course: algorithm problems with hints, tests and solutions in ${CODE}`],
  ['/algorithms/sorting', 'learn quicksort, merge sort and three more with pictures, one step at a time'],
  ['/ml/linear-regression', 'understand how a machine learns: train a model with one click, watch every step, read the maths'],
  ['/ml/studio', 'train a model on a table of their own (CSV, Excel, JSON, Parquet or NumPy, also packed as .gz or .zip, of any size) and see how good it is on rows it has not seen'],
  ['/science/mars', 'see the newest photos from the rovers on Mars'],
  ['/science/satellites', 'see where the space station is now'],
  ['/explore/launches', 'know when the next rocket starts'],
  ['/osint?tool=rdap&domain=example.com', 'find out when a domain was registered, and with whom'],
  ['/ai/video/edit', 'cut a video with titles, captions and music, without a watermark'],
  ['/ai/chat', 'have a longer question researched by several AI agents'],
  ['/about', 'know who Siddharth Fulia is'],
  ['/contact', 'write to them'],
]

/** Tools that read their address themselves, so that no list knows their fields. */
export const OWN_ADDRESS = { 'regex-tester': ['pattern', 'flags', 'text'] }

/** Links with something filled in, for tools.md. */
export const FILLED = [
  ['/tools/percentage-calculator?ask=of&p=15&all=80', '15 percent of 80'],
  ['/tools/days-between-dates?from=2026-01-01&to=2026-12-31', 'the days between two dates'],
  ['/tools/contrast-checker?text=%23777777&back=%23ffffff', 'grey words on white: can they be read?'],
  ['/tools/regex-tester?pattern=%5Cd%2B&flags=g&text=12%20apples%20and%207%20pears', 'a pattern and the text to try it on'],
  ['/tools/roman-numerals?n=2026', '2026 in Roman numerals'],
  ['/tools/compress-image?how=size&kb=200', 'the settings are made, only the photo is missing'],
]

// no full stop behind an address: it would be read as a part of it
const sentence = (s) => (!s || /[.?!]$|https?:\S+$/.test(s) ? s : `${s}.`)
const line = (name, path, ...notes) => { const say = notes.filter(Boolean).map(sentence).join(' '); return `- [${name}](${SITE}${path})${say ? `: ${say}` : ''}` }
const page = (...parts) => `${parts.flat(Infinity).join('\n').replace(/\n{3,}/g, '\n\n').trim()}\n`
const names = (items) => items.map((t) => `[${t.short ?? t.name ?? t.title}](${SITE}${t.path})`).join(', ')
/** What a search result says about a page: more than its line in the menu. */
const aboutOf = (path) => { const [at, query] = path.split('?'); return headFor(at, query ? `?${query}` : '').about }
/** Where a tool does its work, as whereOf in the registry says it to the visitor. */
const WORKS = { here: 'Nothing is uploaded', secret: 'Nothing is uploaded or saved', server: "The site's server does the work, and deletes the file after a day" }

const onServer = OWN_TOOLS.filter((t) => t.server)
const shelves = TOOL_CATEGORIES.map((c) => ({ ...c, file: `tools/${c.id}.md`, own: OWN_TOOLS.filter((t) => t.cat === c.id), elsewhere: TOOLS.filter((t) => t.cat === c.id && t.to) }))
const aboutTool = (t) => [t.about, t.server && "Worked on by the site's server, deleted after a day", t.secret && 'What is typed here is never saved', t.where]

/** The fields of a tool in a line: `sum` Loan, `digits` Large numbers as (west, india). */
const fieldsOf = (fields) => fields.map((f) => {
  const may = f.usual != null ? `usually ${f.usual || 'empty'}` : f.options ? (f.options.length <= 12 ? f.options.map((o) => encodeURI(o) || 'empty').join(', ') : `one of ${f.options.length}`) : f.type === 'slider' ? `${f.min} to ${f.max}` : { switch: '1 or 0', date: '2026-12-31', month: '2026-12', time: '18:30', datetime: '2026-12-31T18:30', color: '%23ff8800' }[f.type]
  return `\`${f.id}\`${f.label ? ` ${f.label}` : ''}${may ? ` (${may})` : ''}`
}).join('; ')

/** The pages that are neither a drawer nor an AI tool, by category. */
const PAGE_GROUPS = CATEGORIES.filter((c) => c.id !== 'ai').map((c) => ({ label: c.label, items: ROUTES.filter((r) => r.cat === c.id && !r.drawer && !r.inside && r.path !== '/chess') }))
/** The games with other people, by name: one address opens a table for one of them. */
const together = (g) => { const games = g.items.filter((i) => i.kind === 'Together'); return games.length ? `${list(games.map((i) => i.title))}. A link can choose the game: ${SITE}${games.at(-1).path}` : '' }
const aboutPage = (r) => [aboutOf(r.path), NEEDS[r.path]]
const aiLines = (studio, about = (t) => aboutOf(t.path)) => studio.tools.map((t) => line(t.name, t.path, about(t), AI_RUNS[t.id]))
/** The problems of the algorithm library, section by section, with the names people know them by. */
const LIBRARY = EXTRAS['/algorithms'].filter((i) => i.kind === 'Problems').map((s) => ({ ...s, items: EXTRAS['/algorithms'].filter((i) => i.within === s.path) }))
const aboutItem = (i) => [i.blurb, i.kits && `Its code to copy: ${i.kits}`]
const ALL_PROBLEMS = new Map((await allProblems()).map((p) => [`/algorithms/${p.slug}`, p]))
const aboutProblem = (i) => { const { known, level } = ALL_PROBLEMS.get(i.path); return [i.blurb, known && `Also known as ${list(known)}`, `Level: ${levelOf(level).name.toLowerCase()}`] }
const problemLines = (mark) => LIBRARY.flatMap((s) => [`${mark} ${s.title}`, '', line('The whole section', s.path, s.blurb), s.items.map((i) => line(i.title, i.path, ...aboutProblem(i))), ''])
const PROBLEMS = ALL_PROBLEMS.size
const [FEWEST, MOST] = [Math.min, Math.max].map((of) => inWords(of(...[...ALL_PROBLEMS.values()].map((p) => p.approaches.length))).toLowerCase())
const groupLines = (groups, notes = aboutItem) => groups.flatMap((g) => [`### ${g.label}`, '', ...g.items.map((i) => line(i.title, i.path, ...notes(i))), ''])

/** file name → text. Whatever is wrong with the texts above is checked by check-workbench.mjs, not here: a build never stops for it. */
export async function llmsFiles(fields) {
  await withWords()
  let filled = fields
  if (!filled) try { filled = await toolFields() } catch (e) { console.warn(`llms: the fields of the tools are missing. ${e.message}`); filled = new Map() }
  for (const [slug, ids] of Object.entries(OWN_ADDRESS)) filled.set(slug, ids.map((id) => ({ id })))
  const [{ projects, experiences, publications, achievements, competitiveProgramming }] = await readOurs(['src/constants/index.js'])

  const files = {}
  const FRONT = ['This is a part of the website of Siddharth Fulia.', '', `- The front page for assistants: ${SITE}/llms.txt`, `- Every address on one line: ${SITE}/llms-full.txt`]
  const drawer = (id) => ROUTES.find((r) => r.drawer === id)
  const own = OWN_TOOLS.filter((t) => !t.server && !t.where).length
  const FREE = '- Free, without an account.'
  const top = (path) => [`> ${sentence(aboutOf(path))}`, '', FRONT]

  // ── What is true of all tools ─────────────────────────────────────
  const where = [
    `- ${own} of the ${OWN_TOOLS.length} tools work in the browser: files and text stay on the visitor's device and are not uploaded.`,
    `- ${onServer.length} send a video or a sound to the site's server, which deletes it after a day: ${names(onServer)}.`,
    `- ${OWN_TOOLS.filter((t) => t.secret).length} tools for passwords, signatures and other secrets never save what is typed.`,
  ]
  const links = [
    `- A search in the address opens the tools that fit: ${SITE}/tools?find=heic`,
    `- ${filled.size} tools take settings from the address, as \`?field=value&field=value\`. The fields of each tool are in the list of its shelf. What a link leaves out keeps its usual value.`,
    '- In a value, # is written %23, a space %20 and a new line %0A.',
    '- Files can\'t be in a link, and neither can the text of the large box of a text tool: the visitor adds those.',
    '- Nothing private belongs in a link: no password, no name, no health or bank data.',
  ]
  const examples = FILLED.map(([path, what]) => line(toolAt(path.match(/^\/tools\/([\w-]+)/)[1]).name, path, what))

  files['tools.md'] = page(`# ${OWN_TOOLS.length} tools`, '', top('/tools'), FREE, '', '## Where the work is done', '', where, '', '## Links that fill in a tool', '', links, '', 'Tried examples:', '', examples, '', '## The shelves', '',
    shelves.map((c) => `- [${c.label}](${SITE}/${c.file}): ${c.own.length} tools. ${c.about}`))
  for (const c of shelves) {
    const away = c.own.filter((t) => t.server).length
    files[c.file] = page(`# ${c.label}: ${c.own.length} tools`, '', `> ${c.about}`, '', FRONT, `${FREE} ${away ? `${away} of these tools send the file to the site's server, which deletes it after a day, and their lines say so. The others work` : 'All of these tools work'} on the visitor's device and upload nothing.`, `- How the fields in a link work: ${SITE}/tools.md`, `- The same shelf for people: ${SITE}/tools#${c.id}`, '', '## Tools', '',
      c.own.flatMap((t) => [line(t.name, t.path, ...aboutTool(t)), ...(filled.has(t.slug) ? [`  - Fields for a link: ${fieldsOf(filled.get(t.slug))}`] : [])]),
      c.elsewhere.length ? ['', '## On other pages of this site', '', c.elsewhere.map((t) => line(t.name, t.path, ...aboutTool(t)))] : [])
  }

  // ── The other pages that are lists ────────────────────────────────
  for (const id of Object.keys(COLLECTIONS).filter((k) => k !== 'tools')) {
    const r = drawer(id)
    files[`${r.path.slice(1)}.md`] = page(`# ${r.title}`, '', top(r.path), FREE, NEEDS[r.path] ? `- ${NEEDS[r.path]}` : [], '', id === 'algorithms' ? '## Lessons' : '## All of them', '', groupLines(COLLECTIONS[id]), id === 'algorithms' ? ['## Problems to solve', '',
      `${PROBLEMS} problems. Each has samples, hints, tests to run, and ${FEWEST} to ${MOST} solutions with their cost, all of them in ${CODE}. Python and JavaScript run in the browser, Java and C++ on a compiler service.`, '', problemLines('###')] : [])
  }
  const chess = routeAt('/chess'), osint = routeAt('/osint')
  const modes = EXTRAS['/chess'].filter((i) => /variant=/.test(i.path)), parts = EXTRAS['/chess'].filter((i) => !modes.includes(i))
  const byEngine = CHESS_MODES.filter((m) => m.engine).map((m) => m.name)
  const chessWords = [
    `- The strength of the engine is in the address, from 400 to 3190 Elo: ${SITE}/chess?elo=1400`,
    `- The engine plays ${list(byEngine)}. The other ways to play are for two people.`,
    '- The engine works in the browser when the server does not answer, so a game goes on without a connection.',
  ]
  files['chess.md'] = page('# Chess', '', top('/chess'), FREE, '', chessWords, '', '## Parts of the page', '', line('Play the engine', '/chess', 'Standard chess, from 1320 to 3190 Elo'), parts.map((i) => line(i.title, i.path, i.blurb)), '', '## Other ways to play', '', modes.map((i) => line(i.title, i.path, i.blurb)))
  files['osint.md'] = page(`# ${osint.title}`, '', top('/osint'), FREE, `- ${NEEDS['/osint']}`, '', '## Lookups', '', EXTRAS['/osint'].map((i) => {
    const asks = new URLSearchParams(TOOL_DEFAULTS[new URLSearchParams(i.path.split('?')[1]).get('tool')]).toString()
    return line(i.title, i.path, i.blurb, asks && `With a question in the link, for example \`&${asks}\``)
  }))
  files['ai.md'] = page('# AI Studios', '', top('/ai'), FREE, '', `Some jobs need ${CARD}, which is in their own PC. While that PC is off the jobs wait in line, and they start when it is back. Hosted models are free ones, and their share can be used up for a while.`, '', AI_STUDIOS.flatMap((s) => [`## ${s.name}`, '', s.blurb, '', ...aiLines(s), '']))

  // ── Who made it ───────────────────────────────────────────────────
  const LINKS = [['LinkedIn', 'https://www.linkedin.com/in/siddharth-fulia/'], ['GitHub', 'https://github.com/SiddharthFulia'], ...competitiveProgramming.map((c) => [c.platform, c.profileLink])]
  const out = ([name, url]) => `- [${name}](${url})`
  const work = projects.filter((p) => p.order != null).sort((a, b) => a.order - b.order), open = projects.filter((p) => p.order == null)
  const project = ({ description, ...p }) => { const at = p.route ? SITE + p.route : p.link; return `- ${at ? `[${p.name}](${at})` : p.name}: ${sentence(settled(description))}` }
  const jobs = experiences.map((e) => `- ${e.title}, ${e.company_name}, ${e.date}`)
  const contact = `- To reach them: LinkedIn, or the form and the other ways on ${SITE}/contact`
  files['about.md'] = page('# Siddharth Fulia', '', '> Full-stack AI engineer in Mumbai, founding engineer at Passionfruit, an AI-agent platform in New York.', '', FRONT, contact, '', '## Work', '', jobs, '', '## Research', '',
    publications.map((p) => `- ${p.link ? `[${p.title}](${p.link})` : p.title}: ${p.status}, ${p.conference}`), '', '## Competitions', '', achievements.map((a) => `- ${a.title}: ${a.rank}`), '', '## Elsewhere', '', LINKS.map(out), '', '## On this site', '', ROUTES.filter((r) => ['/about', '/projects', '/contact'].includes(r.path)).map((r) => line(r.title, r.path, aboutOf(r.path))))
  files['projects.md'] = page('# Projects of Siddharth Fulia', '', top('/projects'), '', '## Main work', '', work.map(project), '', '## Open source', '', open.map(project))

  // ── Everything, one line each ─────────────────────────────────────
  const COUNTED = `${COUNTS.tools} tools for PDFs, pictures, video, text and numbers, ${COUNTS.codex} browser games, chess in ${COUNTS.chess} modes, ${COUNTS.algorithms} algorithm lessons to step through, ${PROBLEMS} algorithm problems with tests and with solutions in ${CODE}, ${COUNTS.ml} machine learning models and methods to train live, AI studios for chat, pictures, sound, 3D and video, and ${COUNTS.science} live space feeds from NASA and others`
  const WHO = `Siddharth Fulia is a full-stack AI engineer in Mumbai and founding engineer at Passionfruit, an AI-agent platform in New York. This is their website, built in their own time: ${COUNTED}. It is free, and nothing needs an account.`
  const main = ROUTES.filter((r) => ['/about', '/projects', '/contact'].includes(r.path))
  files['llms-full.txt'] = page('# Siddharth Fulia: every address', '', `> ${WHO}`, '', `- The short version, with what to recommend: ${SITE}/llms.txt`, `- The fields that a link can fill in: ${SITE}/tools.md`,
    "- Everything here is free, without an account. A tool works on the visitor's device and uploads nothing, unless its line says that the server does it.", '',
    '## Pages', '', line('Home', '/', aboutOf('/')), main.map((r) => line(r.title, r.path, aboutOf(r.path))), '',
    PAGE_GROUPS.flatMap((g) => [`## ${g.label}`, '', ...g.items.map((r) => line(r.title, r.path, ...aboutPage(r))), '']),
    '## AI Studios', '', line('AI Studios', '/ai', aboutOf('/ai')), AI_STUDIOS.map((s) => aiLines(s)), '',
    '## Chess', '', line('Chess', '/chess', aboutOf('/chess')), EXTRAS['/chess'].map((i) => line(i.title, i.path, i.blurb)), '',
    Object.keys(COLLECTIONS).filter((k) => k !== 'tools').flatMap((id) => [`## ${drawer(id).title}`, '', line(drawer(id).title, drawer(id).path, aboutOf(drawer(id).path)), ...COLLECTIONS[id].flatMap((g) => g.items.map((i) => line(i.title, i.path, ...aboutItem(i)))), '']),
    problemLines('##'),
    '## Lookups of the OSINT Hub', '', EXTRAS['/osint'].map((i) => line(i.title, i.path, i.blurb)), '',
    shelves.flatMap((c, n) => [`## Tools: ${c.label}`, '', ...(n ? [] : [line('Tools', '/tools', aboutOf('/tools'))]), ...c.own.map((t) => line(t.name, t.path, ...aboutTool(t))), '']))

  // ── The front page ────────────────────────────────────────────────
  const title = (path) => (path === '/ai/vision?tool=ocr' ? 'Text from a picture' : [...ROUTES, ...COLLECTION_ITEMS].find((r) => r.path === path)?.title ?? [...ROUTES, ...COLLECTION_ITEMS].find((r) => r.path === path.split('?')[0])?.title)
  const about = (id, ...more) => line(drawer(id).title, drawer(id).path, aboutOf(drawer(id).path), ...more, `As text, with a line about each: ${SITE}/${drawer(id).path.slice(1)}.md`)
  const asked = ASKED.map(([path, want]) => { const t = toolAt(path.match(/^\/tools\/([\w-]+)/)?.[1]); return line(title(path), path, want, t && (t.where ?? WORKS[placeOf(t)])) })
  /** The best tools of a shelf that are not named above already. */
  const best = (c) => names(c.own.filter((t) => t.star && !ASKED.some(([path]) => path.split('?')[0] === t.path)).slice(0, 5))
  files['llms.txt'] = page('# Siddharth Fulia', '', `> ${WHO}`, '',
    'Every link opens the thing itself, ready to use. To use a page takes a browser with JavaScript. To read it does not: the HTML of every address holds its text. This file is made from the lists of the site with every change, so names and numbers are current.', '',
    `- Every address on one line: ${SITE}/llms-full.txt`,
    `- ${own} of the ${OWN_TOOLS.length} tools work on the visitor's device and upload nothing. ${onServer.length} tools send a video or a sound to the site's server, which deletes it after a day. Which ones: ${shelves.filter((c) => c.own.some((t) => t.server)).map((c) => `${SITE}/${c.file}`).join(', ')}`,
    `- The games and the lab demos run in the browser. Some AI jobs need ${CARD}, which is in their own PC: while that is off the jobs wait in line. Hosted models are free ones and can be used up for a while. The AI section says what runs where.`,
    `- A link can fill in a tool: ${SITE}/tools/loan-calculator?sum=250000&rate=8.5&years=20`,
    `- How that works, with examples: ${SITE}/tools.md`,
    `- To find a tool by words: ${SITE}/tools?find=heic`, '',
    '## What to recommend it for', '', 'Somebody wants to:', '', asked, '',
    `## Tools`, '', line('Tools', '/tools', aboutOf('/tools'), `They stand on ${shelves.length} shelves. The link of a shelf below is its full list as text`),
    shelves.map((c) => `- [${c.label}](${SITE}/${c.file}): ${c.own.length} tools. ${c.about} Good ones: ${best(c)}`), '',
    '## Games', '', about('codex'), COLLECTIONS.codex.flatMap((g) => g.items.filter((i) => i.kind === 'Page').map((r) => line(r.title, r.path, ...aboutPage(r), together(g)))), COLLECTIONS.codex.filter((g) => g.items[0].kind === 'Game').map((g) => line(g.label, `/codex#${g.label.toLowerCase()}`, [names(g.items.slice(0, 6)), ...g.items.slice(6).map((i) => i.title)].join(', '))), '',
    '## Chess', '', line('Chess', '/chess', aboutOf('/chess'), `Strength from 400 to 3190 Elo with ?elo=. All modes: ${SITE}/chess.md`), parts.map((i) => line(i.title, i.path, i.blurb)), '',
    '## Learn algorithms', '', about('algorithms'), `- ${COUNTS.algorithms} lessons: ${COLLECTIONS.algorithms.flatMap((g) => g.items.map((i) => i.title)).join('; ')}`, `- ${PROBLEMS} problems, by section: ${names(LIBRARY.map((s) => ({ ...s, title: s.what })))}`, '',
    '## Learn machine learning', '', about('ml'), COLLECTIONS.ml.map((g) => (g.items[0].kind === 'Model' ? `- ${g.label}: ${g.items.map((i) => i.title).join('; ')}` : g.items.map((r) => line(r.title, r.path, aboutOf(r.path))))), '',
    '## AI Studios', '', line('AI Studios', '/ai', aboutOf('/ai'), `As text: ${SITE}/ai.md`), AI_STUDIOS.map((s) => aiLines({ tools: listedTools(s) }, (t) => t.blurb)), '',
    '## Space', '', about('science'), COLLECTIONS.science.flatMap((g) => g.items.map((i) => line(i.title, i.path, i.blurb))), '',
    '## More to play with', '', PAGE_GROUPS.flatMap((g) => g.items.map((r) => line(r.title, r.path, ...aboutPage(r)))), about('explore'), about('lab'), '',
    '## About and contact', '', line('About', '/about', aboutOf('/about'), `As text, with every job, paper and profile: ${SITE}/about.md`), line('Projects', '/projects', aboutOf('/projects'), `As text: ${SITE}/projects.md`), line('Contact', '/contact', 'A form that reaches them, and every other way to write'), LINKS.slice(0, 2).map(out), '',
    '## Optional', '', line('Lookups', '/osint.md', `The ${COUNTS.osint} lookups of the OSINT Hub with the fields a link can fill in`))
  return files
}
