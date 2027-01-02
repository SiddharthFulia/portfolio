// The parts of a problem file that need no running: are all fields there, in the
// right size, with names that exist, and written the way this site writes?
import { SECTIONS, SECTION_BY_ID, LEVELS, TECHNIQUES } from '../../src/algorithms/sections.js'
import { partList } from './files.mjs'
import { LANGUAGES, STANDARD, withoutMarks } from '../../src/algorithms/code/languages.js'
import { snake } from '../../src/algorithms/code/forms.js'
import { typeOf } from '../../src/algorithms/code/values.js'
import { checkViews } from '../../src/algorithms/scene/check.js'
import { TOPICS_BY_SLUG } from '../../src/components/algorithms/topics.js'

const PARTS = Object.fromEntries(await Promise.all(SECTIONS.map(async ({ id }) => [id, (await partList(id)) ?? []])))

// Words no function and no parameter can be called by, in at least one of the languages
const TAKEN = new Set(`and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield
  arguments case catch const debugger delete do enum eval export extends false function instanceof let new null super switch this throw true typeof var void
  abstract boolean byte char double final float goto implements int interface long native package private protected public short static strictfp synchronized throws transient volatile
  auto bool explicit extern friend inline mutable namespace operator register signed sizeof struct template typedef typeid typename union unsigned using virtual xor`.split(/\s+/))
const FIELDS = ['rank', 'title', 'known', 'also', 'means', 'level', 'sections', 'parts', 'tags', 'topics', 'about', 'task', 'asks', 'call', 'examples', 'limits', 'time', 'memory', 'hints', 'hidden', 'cases', 'large', 'same', 'random', 'worst', 'approaches', 'wrong', 'mistakes', 'questions', 'related']
const NEEDED = ['rank', 'title', 'level', 'tags', 'about', 'task', 'asks', 'call', 'examples', 'limits', 'hints', 'random', 'approaches', 'wrong', 'mistakes', 'questions']
const HIDDEN = ['name', 'in', 'size', 'make', 'want', 'breaks', 'catches', 'near']
const WAY = ['id', 'name', 'time', 'space', 'cost', 'idea', 'right', 'use', 'views', 'steps', 'code', 'growth']
const BASES = ['int', 'long', 'double', 'bool', 'string', 'char', 'tree', 'list', 'ring', 'calls']
const SITES = /leetcode|hackerrank|geeksforgeeks|codeforces|neetcode|interviewbit|lintcode|codechef|hackerearth|algoexpert/i
const ASKED = /\b(asked (at|by|in)|interviews? at|google|amazon|facebook|microsoft|netflix|bloomberg|uber)\b/i
// Names that are first of all titles on practice sites: for the search only, never on the page.
const TITLES = /\b(two|three|four|[234]) ?-?sum\b|\bmin stack\b|house robber|trapping rain|container with (the )?most water|number of islands|jump game|climbing stairs|rotting oranges|longest substring without|merge k sorted|network delay time|cheapest flights|graph valid tree|min cost to connect|coin change|word break|course schedule|unique paths|koko|asteroid collision|daily temperatures|valid parentheses|valid palindrome|valid anagram|group anagrams/i
const HYPE = /\b(simply|just simply|easily|obviously|of course|blazing|super|awesome|powerful|elegant|beautiful|magic(al)?|delve|leverage|seamless|crucial|ultimate|unleash)\b/i
// In a page these two look like a value that is missing. A text about them says so with
// means: ['NaN'], and scripts/check-heads.mjs lets the word pass on that page alone.
const HOLES = ['undefined', 'NaN']
export const holeIn = (p, t) => (/\[object /.test(t) ? '[object' : HOLES.find((w) => new RegExp(`\\b${w}\\b`).test(t) && !p.means?.includes(w)))
// Functions of the C++ library by header. A solution may have its own sort or count.
const FUNCTIONS = {
  algorithm: ['sort', 'reverse', 'min_element', 'max_element', 'lower_bound', 'upper_bound', 'nth_element', 'next_permutation', 'max', 'min', 'fill', 'find', 'count', 'unique', 'remove', 'all_of', 'any_of'],
  numeric: ['iota', 'accumulate', 'gcd', 'lcm', 'partial_sum'], cmath: ['sqrt', 'pow', 'floor', 'ceil', 'hypot', 'atan2'],
}
const NO_TYPE = /^(return|else|case|throw|new|delete|and|or|not|do|goto|co_return)$/
const madeHere = (cpp, name) => [...cpp.matchAll(new RegExp(`(?:\\b([A-Za-z_]\\w*)[&*]*|<(?:[^;(){}|&]|&(?!&))*>[&*]*)\\s+[&*]*${name}\\s*[(=;,{)[]`, 'g'))].some(([, word]) => !NO_TYPE.test(word ?? ''))
const callsLibrary = (cpp, name) => new RegExp(`\\bstd::${name}\\s*\\(`).test(cpp) || (new RegExp(`(?<![\\w:.])${name}\\s*\\(`).test(cpp) && !madeHere(cpp, name))
const HEADERS = { unordered_map: /\bunordered_map</, unordered_set: /\bunordered_set</, map: /(?<!unordered_)\b(multi)?map</, set: /(?<!unordered_)\b(multi)?set</, queue: /\b(priority_)?queue</, deque: /\bdeque</, stack: /\bstack</, string: /\bstring\b/, vector: /\bvector</, functional: /\b(function<|greater<|hash<)/, climits: /\b(INT|LONG|LLONG)_(MAX|MIN)\b/, tuple: /\btuple</, list: /(?<!\w)list</, array: /(?<!\w)array</, bitset: /\bbitset</, cstdint: /\bu?int(8|16|32|64)_t\b/, limits: /numeric_limits/, random: /\bmt19937/, memory: /\b(unique|shared)_ptr/, sstream: /stringstream/, optional: /\boptional</, utility: /\bpair</ }
const SAME = { utility: ['map', 'unordered_map', 'vector', 'queue', 'algorithm', 'set', 'unordered_set', 'string'], algorithm: [] }

export function checkText(p, slugs) {
  const out = [], bad = (t) => out.push(t)
  for (const f of NEEDED) if (p[f] === undefined) bad(`${f} is missing`)
  for (const f of Object.keys(p)) if (!FIELDS.includes(f) && !['slug', 'section', 'file'].includes(f)) bad(`"${f}" is no field`)
  if (!p.hidden && !p.cases) bad('hidden is missing')
  if (p.hidden && (p.cases || p.large)) bad('`hidden` takes the place of `cases` and `large`. Only one of the two forms')
  if (out.length) return out

  // Every text of the file with its name and its length limits
  const texts = []
  const text = (name, t, least, most) => {
    if (typeof t !== 'string') return bad(`${name} is missing`)
    texts.push([name, t])
    if (t.length < least || t.length > most) bad(`${name} has ${t.length} letters, ${least} to ${most} are asked for`)
  }
  const long = (name, list, least, most, each = 420) => {
    const parts = [list].flat()
    parts.forEach((t, i) => text(`${name}${parts.length > 1 ? ` ${i + 1}` : ''}`, t, 1, each))
    const n = parts.join('').length
    if (n < least || n > most) bad(`${name} has ${n} letters, ${least} to ${most} are asked for`)
  }
  if (!Number.isInteger(p.rank) || p.rank < 1) bad('rank must be the line number of the list')
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(p.slug) || p.slug.length > 60) bad('the file name must be short, small letters with hyphens')
  if (TOPICS_BY_SLUG[p.slug] || p.slug === 'problems') bad(`/algorithms/${p.slug} is taken by a topic page`)
  if (!SECTION_BY_ID[p.section]) bad(`there is no section "${p.section}"`)
  if (!LEVELS.some((l) => l.id === p.level)) bad(`level is "${p.level}"`)
  if (p.sections) {
    if (!Array.isArray(p.sections) || !p.sections.length || p.sections.length > 3) bad('sections names 1 to 3 more topics, or is left out')
    for (const id of [p.sections].flat()) if (!SECTION_BY_ID[id]) bad(`sections: there is no topic "${id}"`)
    if (p.sections.includes(p.section)) bad('sections: its own folder is its home and need not stand there')
    if (new Set(p.sections).size !== p.sections.length) bad('sections: a topic stands there twice')
  }
  if (p.parts) for (const [id, part] of Object.entries(p.parts)) {
    if (id !== p.section && !p.sections?.includes(id)) bad(`parts: it does not belong to the topic "${id}". Name that in sections`)
    const known = (PARTS[id] ?? []).map((x) => x.id)
    if (!known.includes(part)) bad(`parts: there is no part "${part}" in ${id}, only ${known.join(', ')}`)
  }
  for (const [f, least, most, of] of [['time', 500, 5000, 'ms, for C++'], ['memory', 64, 512, 'MB']]) if (p[f] !== undefined && !(Number.isInteger(p[f]) && p[f] >= least && p[f] <= most)) bad(`${f} is ${p[f]}, ${least} to ${most} (${of}) are possible`)
  for (const t of p.tags) if (!TECHNIQUES.includes(t)) bad(`tag "${t}" is not in TECHNIQUES of sections.js`)
  if (!p.tags.length || p.tags.length > 5) bad('1 to 5 tags')
  for (const t of p.topics ?? []) if (!TOPICS_BY_SLUG[t]) bad(`there is no topic page "${t}"`)
  text('title', p.title, 6, 60)
  if (/[.!?:]$/.test(p.title) || p.title === p.title.toUpperCase()) bad('the title is a name, not a sentence')
  if (TITLES.test(p.title)) bad('the title is that of a practice site. Say it in words of our own, and put the old name into `also`')
  text('about', p.about, 50, 155)
  long('task', p.task, 120, 900)
  ;(p.also ?? []).forEach((t) => text('also', t, 2, 60))
  ;(p.known ?? []).forEach((t) => {
    text('known', t, 2, 50)
    if (/[.,;:!?]$/.test(t)) bad(`known: “${t}” is a name, without a mark at the end`)
    if (TITLES.test(t)) bad(`known: “${t}” is mainly a title on practice sites. Put it into \`also\``)
    if ([p.title, ...(p.also ?? [])].some((x) => x.toLowerCase() === t.toLowerCase())) bad(`known: “${t}” is already the title or in \`also\``)
  })
  if (p.known && (!p.known.length || p.known.length > 3)) bad('known has 1 to 3 names, or is left out')
  if (p.limits.length < 1 || p.limits.length > 6) bad('1 to 6 limits')
  p.limits.forEach((l, i) => { text(`limit ${i + 1}`, l.is, 4, 100); if (l.so) text(`meaning of limit ${i + 1}`, l.so, 20, 160) })
  if (!p.limits.some((l) => l.so)) bad('at least one limit says with `so` what it means for the solution')
  if (p.hints.length < 2 || p.hints.length > 3) bad('2 or 3 hints')
  p.hints.forEach((t, i) => text(`hint ${i + 1}`, t, 40, 260))
  if (!p.asks?.views || !p.asks.steps) bad('asks needs views and steps')
  else checkViews(p.asks.views).forEach((t) => bad(`asks: ${t}`))
  if (p.cases) {
    if (p.cases.length < 3 || p.cases.length > 15) bad('3 to 15 cases')
    p.cases.forEach((c, i) => text(`name of case ${i + 1}`, c.name, 3, 40))
    if (new Set(p.cases.map((c) => c.name)).size !== p.cases.length) bad('two cases have the same name')
    if (p.large && (!p.large.length || p.large.length > 3)) bad('large has 1 to 3 sizes')
  } else checkHidden()
  function checkHidden() {
    const { hidden } = p, ids = p.approaches.map((a) => a.id), wrong = p.wrong.map((w) => w.name)
    // Where one small number is all there is, the examples and the hidden tests may try every one, and then five are enough.
    const [only, ...others] = Object.values(p.call.takes), tried = new Set([...p.examples, ...hidden].map((t) => JSON.stringify(t.in)))
    const allThere = !others.length && only.type === 'int' && tried.size === only.max - only.min + 1
    if (hidden.length < (allThere ? 5 : 6) || hidden.length > 15) bad(`${hidden.length} hidden tests, 6 to 15 are asked for`)
    if (new Set(hidden.map((h) => h.name)).size !== hidden.length) bad('two hidden tests have the same name')
    for (const [i, h] of hidden.entries()) {
      const at = `hidden test ${i + 1}`
      text(`name of ${at}`, h.name, 3, 40); text(`breaks of ${at}`, h.breaks, 20, 170)
      if (/^(Random|Sample) \d+$/.test(h.name)) bad(`${at}: the name "${h.name}" is taken by the page`)
      for (const f of Object.keys(h)) if (!HIDDEN.includes(f)) bad(`${at}: "${f}" is no field`)
      if (!h.in === !h.make) bad(`${at}: either \`in\`, the input itself, or \`make\`, which makes it`)
      if (h.make && !(typeof h.make === 'function' || h.make === 'random' || (h.make === 'worst' && p.worst))) bad(`${at}: make is a function (r, n) => input, 'random' or 'worst', and then there has to be one`)
      if (typeof h.make === 'string' && !h.size) bad(`${at}: make: '${h.make}' needs a size`)
      if (h.size !== undefined && (!h.make || !(Number.isInteger(h.size) && h.size > 0))) bad(`${at}: size is a whole number and goes with make`)
      if (h.want !== undefined && typeof h.want !== 'function') bad(`${at}: want is a function (input) => answer, for an answer that is known from how the input was made`)
      for (const c of h.catches ?? []) {
        const [, id, langs] = c.match(/^(.*?)(?:: ((?:\w+, )*\w+))?$/)
        if (!wrong.includes(c) && !ids.includes(id)) bad(`${at}: catches “${c}”, which is neither the name of a wrong answer nor the id of an approach`)
        else if (!wrong.includes(c)) for (const l of langs?.split(', ') ?? []) if (!STANDARD.includes(l)) bad(`${at}: “${l}” in catches is none of ${STANDARD.join(', ')}`)
      }
      for (const c of h.near ?? []) { const [, id, langs] = c.match(/^(.*?)(?:: ((?:\w+, )*\w+))?$/); if (!ids.slice(0, -1).includes(id) || langs?.split(', ').some((l) => !STANDARD.includes(l))) bad(`${at}: near “${c}” is none of the approaches before the last one`)
        else if (p.rank > FIRST && !p.hidden.some((x) => x.make && x.catches?.some((e) => e === id || e.startsWith(`${id}: `)))) bad(`${at}: near “${c}”, but no test is too much for this approach in any language. Make one that is`) }
      if (h.catches && !h.catches.length) bad(`${at}: catches is empty, leave it out`)
    }
    if (hidden.some((h) => h.in && hidden[hidden.indexOf(h) - 1]?.make)) bad('hidden: first the small ones with `in`, then those that are made, in the order of their size')
  }
  if (p.examples.length < 2 || p.examples.length > 5) bad('2 to 5 examples')
  p.examples.forEach((e, i) => text(`why of example ${i + 1}`, e.why, 20, 260))
  if (p.mistakes.length < 2 || p.mistakes.length > 6) bad('2 to 6 mistakes')
  p.mistakes.forEach((m, i) => {
    text(`title of mistake ${i + 1}`, m.title, 6, 70); text(`mistake ${i + 1}`, m.text, 50, 420)
    if (!m.wrong !== !m.shows) bad(`mistake ${i + 1}: \`wrong\` (the name of a wrong answer) and \`shows\` (an input) belong together`)
    if (m.wrong && !p.wrong.some((w) => w.name === m.wrong)) bad(`mistake ${i + 1}: there is no wrong answer “${m.wrong}”`)
  })
  if (p.wrong.length < 2 || p.wrong.length > 8) bad('2 to 8 wrong answers')
  if (new Set(p.wrong.map((w) => w.name)).size !== p.wrong.length) bad('two wrong answers have the same name')
  p.wrong.forEach((w, i) => {
    text(`name of wrong answer ${i + 1}`, w.name, 6, 70)
    if (w.why !== undefined) text(`why of wrong answer ${i + 1}`, w.why, 20, 200)
    for (const f of Object.keys(w)) if (!['name', 'js', 'why'].includes(f)) bad(`wrong answer ${i + 1}: "${f}" is no field`)
    if (!new RegExp(`\\b${p.call.name}\\b`).test(w.js)) bad(`wrong answer ${i + 1}: js has no ${p.call.name}`)
  })
  if (p.questions.length < 3 || p.questions.length > 7) bad('3 to 7 questions')
  p.questions.forEach((q, i) => { text(`question ${i + 1}`, q.q, 10, 120); if (!q.q.endsWith('?')) bad(`question ${i + 1} is no question`); text(`answer ${i + 1}`, q.a, 40, 480) })
  const related = p.related ?? []
  if (related.length > 6) bad('at most 6 related problems')
  for (const s of related) if (!slugs.has(s)) bad(`related: there is no problem "${s}"`)
  if (related.includes(p.slug)) bad('it is related to itself')

  const { call } = p
  const types = [...Object.values(call.takes).map((t) => t.type), call.gives, ...Object.values(call.does ?? {}).flatMap((d) => [...Object.values(d.takes ?? {}), d.gives])].filter((t) => t && t !== 'void')
  for (const t of types) if (!BASES.includes(typeOf(t).base)) bad(`type "${t}" is unknown`)
  if (types.some((t) => /^ring\[/.test(t)) || call.gives === 'ring') bad('ring is for a single argument only')
  if (!call.name || !Object.keys(call.takes).length || (!call.gives && call.kind !== 'class')) bad('call needs name, takes and gives')
  for (const [k, t] of Object.entries(call.takes)) { text(`label of ${k}`, t.label, 2, 32); if (/\[|tree|list|ring|string/.test(t.type) && t.most === undefined) bad(`${k} needs "most": how many fit into the diagram`); if (t.stays && (call.kind === 'class' || !/\[|tree|list|ring/.test(t.type))) bad(`${k}: stays is for lists and trees that a function takes`) }

  const named = [call.name, ...Object.keys(call.takes), ...Object.entries(call.does ?? {}).flatMap(([verb, d]) => [verb, ...Object.keys(d.takes ?? {})])]
  for (const n of named) if (TAKEN.has(n)) bad(`"${n}" is a word of one of the four languages and cannot be a name there. Take another one`)

  if (p.approaches.length < 2 || p.approaches.length > 4) bad('2 to 4 approaches')
  if (new Set(p.approaches.map((a) => a.id)).size !== p.approaches.length) bad('two approaches have the same id')
  for (const a of p.approaches) {
    const say = (t) => bad(`${a.id}: ${t}`)
    for (const f of Object.keys(a)) if (!WAY.includes(f)) say(`"${f}" is no field`)
    for (const f of WAY) if (f !== 'growth' && a[f] === undefined) say(`${f} is missing`)
    if (!a.code || !a.views || !a.steps) continue
    if (!/^[a-z0-9-]{3,40}$/.test(a.id)) say('the id goes into the address: small letters and hyphens')
    text(`${a.id}, name`, a.name, 6, 52)
    for (const f of ['time', 'space']) if (!/^O\(.+\)$/.test(a[f])) say(`${f} is "${a[f]}", not O(…)`)
    text(`${a.id}, cost`, a.cost, 40, 260)
    long(`${a.id}, idea`, a.idea, 100, 900)
    long(`${a.id}, right`, a.right, 100, 800, 600)
    text(`${a.id}, use`, a.use, 30, 260)
    checkViews(a.views).forEach(say)
    const marks = {}
    for (const lang of STANDARD) if (!a.code[lang]) say(`no code in ${lang}`)
    for (const [lang, code] of Object.entries(a.code)) {
      if (!LANGUAGES.some((l) => l.id === lang)) { say(`unknown language ${lang}`); continue }
      const { text: plain, lines } = withoutMarks(code)
      marks[lang] = lines
      if (/[#/]@/.test(plain)) say(`${lang}: a mark is not at the end of its line`)
      const lost = plain.match(/^.*\S\s*@ ?([a-z][\w -]*)$/m)
      if (lost) say(`${lang}: “@ ${lost[1]}” is no mark there and would be seen in the code. It needs ${lang === 'python' ? '#' : '//'} right before the @`)
      if (/\t/.test(plain)) say(`${lang}: tabs, use spaces`)
      const rows = plain.split('\n')
      if (rows.length > 90) say(`${lang}: ${rows.length} lines, at most 90`)
      rows.forEach((r, i) => { if (r.length > 92) say(`${lang}, line ${i + 1}: ${r.length} letters, at most 92`) })
      if (lang !== 'python' && /\s$/.test(rows.find((r) => /\S\s+$/.test(r)) ?? '')) say(`${lang}: spaces at the end of a line`)
      const name = call.kind === 'class' ? call.name : lang === 'python' ? snake(call.name) : call.name
      if (!new RegExp(`\\b${name}\\b`).test(plain)) say(`${lang}: ${name} is missing`)
      if (lang === 'java' && call.kind !== 'class' && !/class Solution\b/.test(plain)) say('java: the code belongs into class Solution')
      if (lang === 'cpp' && !plain.includes('bits/stdc++.h')) {
        const body = plain.replace(/#include.*|\/\/.*/g, '').replace(/(\.|->)\w+\(/g, '$1x(')
        const needed = [...Object.keys(HEADERS).filter((head) => HEADERS[head].test(body)), ...Object.keys(FUNCTIONS).filter((head) => FUNCTIONS[head].some((f) => callsLibrary(body, f)))]
        for (const head of needed) if (!plain.includes(`<${head}>`) && !(SAME[head] ?? []).some((h) => plain.includes(`<${h}>`))) say(`cpp: #include <${head}> is missing`)
      }
    }
    a.marks = marks
  }
  for (const [name, t] of texts) {
    if (/\p{Extended_Pictographic}/u.test(t.replace(/[©®™↔]/g, ''))) bad(`${name}: no emojis`)
    if (/!(?!=)/.test(t.replace(/`[^`]*`/g, '').replace(/\d!|\w!(?=\s*[)·,.])/g, ''))) bad(`${name}: no exclamation marks`)
    if (SITES.test(t)) bad(`${name}: names another site`)
    if (ASKED.test(t)) bad(`${name}: no company names`)
    if (HYPE.test(t)) bad(`${name}: leave out "${t.match(HYPE)[0]}"`)
    if (/—/.test(t)) bad(`${name}: a long dash, use a comma or a full stop`)
    if ((t.match(/`/g) ?? []).length % 2) bad(`${name}: a backtick is not closed`)
    if (/ {2}|\s$|^\s/.test(t)) bad(`${name}: spaces too many`)
    const hole = holeIn(p, t)
    if (hole) bad(`${name}: says ${hole}, which looks like a value that is missing${HOLES.includes(hole) ? `. If the text is about it, put means: ['${hole}'] into the file` : ''}`)
    else if (/^(title|about|known)$/.test(name) && HOLES.some((w) => t.includes(w))) bad(`${name}: stands on other pages too, where NaN and undefined look like a mistake`)
  }
  for (const w of p.means ?? []) if (!HOLES.includes(w)) bad(`means: only ${HOLES.join(' and ')} need it, not “${w}”`)
  p.texts = texts
  return out
}

// Two pages with the same sample. A short one such as a ring of three may be there too, but no second one with it.
export function sameSamples(problems, wanted) {
  const at = new Map(), out = [], short = new Map()
  for (const p of problems) for (const e of p.examples) for (const v of new Set([JSON.stringify(e.in), ...Object.values(e.in).map((v) => JSON.stringify(v)).filter((v) => v.length > 16)].filter((v) => v.length > 12))) at.set(v, new Set([...(at.get(v) ?? []), p.slug]))
  for (const [v, set] of at) {
    const slugs = [...set], own = slugs.find((s) => wanted.has(s)), both = slugs.join(' and ')
    if (slugs.length < 2 || !own) continue
    if (v.length > 30 || short.has(both)) out.push([own, `the sample ${v.slice(0, 60)}${short.has(both) ? ` and ${short.get(both).slice(0, 60)} stand` : ' stands'} in ${both}`])
    short.set(both, v)
  }
  return out
}

// Texts that say nearly the same in two places. The sentences about the tests of the first 806 questions are made from
// the names of the mistakes those tests find, so one mistake has one sentence there, wherever it is found.
const FIRST = 1000 // the ranks of all later ones are larger
const pieces = (t) => { const w = t.toLowerCase().replace(/[^\p{L}\p{N} ]/gu, ' ').split(/\s+/).filter(Boolean); return new Set(w.slice(4).map((_, i) => w.slice(i, i + 5).join(' '))) }
export function twins(problems, wanted) {
  const at = new Map(), all = []
  for (const p of problems) for (const [name, t] of p.texts ?? []) {
    // What a limit means is the same fact again and again: how many calls Python allows, what fits into 32 bits.
    if (t.length < 60 || /^(meaning of )?limit /.test(name) || (p.rank < FIRST && name.startsWith('breaks of '))) continue
    const i = all.push({ p, name, set: pieces(t) }) - 1
    for (const s of all[i].set) at.set(s, [...(at.get(s) ?? []), i])
  }
  // For what an approach is good and what a test finds may be said in the same words, but not word for word.
  const most = ({ name }) => (/, use$|^breaks of |^name of wrong/.test(name) ? 0.9 : 0.5)
  const out = []
  all.forEach((a, i) => {
    if (!wanted.has(a.p.slug)) return
    const shared = new Map()
    for (const s of a.set) for (const j of at.get(s)) if (j !== i) shared.set(j, (shared.get(j) ?? 0) + 1)
    for (const [j, n] of shared) { const b = all[j]; if ((j > i || !wanted.has(b.p.slug)) && (2 * n) / (a.set.size + b.set.size) > Math.max(most(a), most(b))) out.push([a.p.slug, `${a.name} says nearly the same as ${b.name} of ${b.p.slug}`]) }
  })
  return out
}
