// A set of problems: which ones are in it, in what order, and how all of that stands in
// the address. Without anything about a browser; scripts/test-algo-set.mjs checks it.
//
//   ?level=easy,very-hard&section=arrays,heaps&technique=two pointers&state=new&lang=python&order=steps&page=2
import { LANGUAGES } from '../../code/languages.js'
import { FAMILIES, LEVELS, SECTION_BY_ID, sectionsOf, TECHNIQUES } from '../../sections.js'

export const TOPICS = FAMILIES.flatMap((f) => f.topics)
export const STATES = [{ id: 'all', name: 'Solved or not' }, { id: 'new', name: 'Not solved yet' }, { id: 'tried', name: 'Tried, not solved' }, { id: 'solved', name: 'Solved' }, { id: 'starred', name: 'Starred' }]
export const ORDERS = [{ id: 'topic', name: 'Topic by topic' }, { id: 'steps', name: 'From easy to very hard' }, { id: 'turns', name: 'Topics take turns' }, { id: 'stars', name: 'Most stars first' }, { id: 'last', name: 'What I did last' }]
export const LANGS = LANGUAGES.map((l) => l.id)
export const PAGE = 25
const KEYS = ['level', 'section', 'technique', 'state', 'lang', 'order', 'page']
export const isFiltered = (f) => f.levels.length > 0 || f.topics.length > 0 || f.technique !== '' || f.state !== 'all' || f.lang !== ''

const listed = (text, allowed) => { const named = (text ?? '').split(',').map((x) => x.trim()); return allowed.filter((id) => named.includes(id)) }
const one = (value, allowed, usual) => (allowed.includes(value) ? value : usual)
/** What the address says. Anything it can't mean is left out. */
export function read(params) {
  const levels = (params.get('level') ?? '').replaceAll('very hard', 'very-hard')
  return {
    levels: listed(levels, LEVELS.map((l) => l.path)), topics: listed(params.get('section'), TOPICS), technique: one(params.get('technique'), TECHNIQUES, ''),
    state: one(params.get('state'), STATES.map((s) => s.id), 'all'), lang: one(params.get('lang'), LANGS, ''), order: one(params.get('order'), ORDERS.map((o) => o.id), 'topic'),
    page: Math.max(1, Math.floor(Number(params.get('page'))) || 1),
  }
}
/** The same address with something else chosen. A new choice begins at the first page. */
export function put(params, change) {
  const f = { ...read(params), page: 1, ...change }, now = new URLSearchParams(params)
  const said = { level: f.levels.join(','), section: f.topics.join(','), technique: f.technique, state: f.state === 'all' ? '' : f.state, lang: f.lang, order: f.order === 'topic' ? '' : f.order, page: f.page > 1 ? String(f.page) : '' }
  for (const key of KEYS) if (said[key]) now.set(key, said[key]); else now.delete(key)
  return now
}
export const toggle = (list, id, all) => (list.includes(id) ? list.filter((x) => x !== id) : all.filter((x) => x === id || list.includes(x)))

const PATH = Object.fromEntries(LEVELS.map((l) => [l.id, l.path])), STEP = Object.fromEntries(LEVELS.map((l, i) => [l.id, i])), PLACE = Object.fromEntries(TOPICS.map((id, i) => [id, i]))
export const pathOfLevel = (id) => PATH[id]
const has = Object.hasOwn
/** mine: { solved, tried, stars }, each by slug. `solved` may be only a time, or { langs } */
const IS = {
  levels: (p, f) => !f.levels.length || f.levels.includes(PATH[p.level]),
  topics: (p, f) => !f.topics.length || sectionsOf(p).some((id) => f.topics.includes(id)),
  technique: (p, f) => !f.technique || p.tags.includes(f.technique),
  state: (p, f, mine) => f.state === 'all' || (f.state === 'new' ? !mine.solved[p.slug] : f.state === 'solved' ? !!mine.solved[p.slug] : f.state === 'tried' ? has(mine.tried, p.slug) && !mine.solved[p.slug] : has(mine.stars, p.slug)),
  lang: (p, f, mine) => !f.lang || !!mine.solvedIn[p.slug]?.includes(f.lang),
}
/** The rows that fit; `but` leaves one filter out, for the numbers beside its own choices. */
export const fitting = (rows, f, mine, but) => { const all = Object.entries(IS).filter(([k]) => k !== but).map(([, is]) => is); return rows.filter((p) => all.every((is) => is(p, f, mine))) }

/** The topic a row stands under: its home, or the chosen one it also belongs to. */
export const topicIn = (p, f) => (!f.topics.length || f.topics.includes(p.section) ? p.section : sectionsOf(p).find((id) => f.topics.includes(id)) ?? p.section)

/** When somebody last did something with it: solved, tried or starred it. 0 for never. */
export const lastOf = (slug, mine) => Math.max(mine.solved?.[slug] ?? 0, mine.tried?.[slug]?.at ?? 0, mine.stars?.[slug] ?? 0)
/** → [{ key, name, level?, topic?, rows }] in the order that was chosen. `rows` come in the order of the parts.
    counts: how many stars everybody gave. */
export function arranged(rows, f, { counts = {}, ...mine } = {}) {
  const at = new Map(rows.map((p, i) => [p, i])), home = new Map(rows.map((p) => [p, topicIn(p, f)]))
  const place = (p) => PLACE[home.get(p)]
  if (f.order === 'stars' || f.order === 'last') {
    const worth = new Map(rows.map((p) => [p, f.order === 'stars' ? counts[p.slug] ?? 0 : lastOf(p.slug, mine)]))
    return rows.length ? [{ key: 'all', rows: [...rows].sort((a, b) => worth.get(b) - worth.get(a) || STEP[a.level] - STEP[b.level] || place(a) - place(b) || at.get(a) - at.get(b)) }] : []
  }
  if (f.order === 'topic') {
    const groups = new Map()
    for (const p of [...rows].sort((a, b) => place(a) - place(b) || STEP[a.level] - STEP[b.level] || at.get(a) - at.get(b))) { const id = home.get(p); if (!groups.has(id)) groups.set(id, []); groups.get(id).push(p) }
    return [...groups].map(([id, list]) => ({ key: id, topic: id, name: SECTION_BY_ID[id].name, rows: list }))
  }
  return LEVELS.map((l) => {
    const list = rows.filter((p) => p.level === l.id).sort((a, b) => place(a) - place(b) || at.get(a) - at.get(b))
    if (f.order === 'steps') return { key: l.path, level: l.id, name: l.name, rows: list }
    // One of each topic, then the second of each, so that no two neighbours are of one kind as long as there are others.
    const nth = {}, turn = new Map(list.map((p) => { const id = home.get(p); return [p, nth[id] = (nth[id] ?? 0) + 1] }))
    return { key: l.path, level: l.id, name: l.name, rows: list.sort((a, b) => turn.get(a) - turn.get(b) || place(a) - place(b)) }
  }).filter((g) => g.rows.length)
}

/** One page of the groups: { groups: [{ …, all: how many it has, rows }], pages, page } */
export function pageOf(groups, page, size = PAGE) {
  const total = groups.reduce((n, g) => n + g.rows.length, 0), pages = Math.max(1, Math.ceil(total / size)), now = Math.min(page, pages), from = (now - 1) * size
  let before = 0
  const shown = groups.map((g) => { const start = before; before += g.rows.length; return { ...g, all: g.rows.length, rows: g.rows.slice(Math.max(0, from - start), Math.max(0, from + size - start)) } }).filter((g) => g.rows.length)
  return { groups: shown, pages, page: now, total, from: total ? from + 1 : 0, to: Math.min(total, from + size) }
}
