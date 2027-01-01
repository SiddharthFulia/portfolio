// What Settings → APIs shows, made from the server's answers. No React and no requests in here.
//
//   guide   GET /api/admin/api-guide  { sections, entries, flow }; an older server only has the entries (/api/api-catalog)
//   live    GET /api/admin/api-live   the last 60 minutes, by the minute
//   usage   GET /api/admin/api-usage  hours, kept for longer; counted for each address, whatever the method
export const WHO = {
  everyone: { one: 'Everyone', many: 'Everyone', title: 'Every visitor may call it' },
  player: { one: 'Players', many: 'Players', title: 'Only a browser that holds a slip for a match' },
  vault: { one: 'The vault', many: 'Vault', title: 'Only while the vault is open' },
  worker: { one: 'The PC at home', many: 'PC at home', title: 'Only the PC with the graphics card' },
}
export const SPANS = {
  60: { label: '60 minutes', over: 'in the last hour' },
  24: { label: '24 hours', over: 'in 24 hours' },
  168: { label: '7 days', over: 'in 7 days' },
}
const LINE = '/ws/rooms' // whoever has it is the section "With other people"
const NOWHERE = '/api/*' // with the method ANY: calls to addresses that don't exist, counted together
const OWN = '/api/admin/' // Settings itself: not what visitors do

// Headings for a server that doesn't send any. A category that isn't here is called by its name.
const OLDER = {
  osint: 'Lookups', nasa: 'NASA', proxy: 'Explore', ai: 'Texts and scenes', aiVideo: 'Video', qrSaves: 'QR codes', ytdl: 'YouTube downloads', gpuWorker: 'The graphics card at home', cityGraphs: 'City maps',
  agents: 'Agent chat', toolbox: 'Tools', editor: 'Video editor', edit: 'Clips', imageEnhance: 'Pictures', studio: 'Lip-sync, sound and cinema', admin: 'Settings', face: 'Seeing', health: 'The server itself', auth: 'The vault',
  events: 'News about jobs', meta: 'This list', games: 'Scoreboards', lab: 'Lab', tools: 'Pictures and voices',
}
const spaced = (id) => String(id).replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, (c) => c.toUpperCase())
const whoOf = (e) => (WHO[e.who] ? e.who : /worker/.test(e.auth_required) ? 'worker' : e.auth_required ? 'vault' : 'everyone')
/** "unlimited (fair use)" is said as "no limit", and what isn't a limit isn't said at all. */
const limited = (text) => (!text || /^n\/a/i.test(text) ? '' : /^unlimited/i.test(text) ? 'No limit' : `Limit: ${text}`)
const list = (v) => (v == null || v === '' ? [] : [v].flat())
const bare = (text) => String(text ?? '').toLowerCase()

/** The guide as sections with rows. Entries with the same method and address are one row; what they do each stands in its `parts`. */
export function arrange(guide) {
  const entries = Array.isArray(guide?.entries) ? guide.entries : [], told = Array.isArray(guide?.sections) && guide.sections.length ? guide.sections : null
  const rows = new Map()
  for (const e of entries) {
    if (!e?.endpoint) continue
    const method = String(e.method || 'GET').toUpperCase(), key = `${method} ${e.endpoint}`
    const part = { what: e.what || e.description || '', route: e.route_key || e.endpoint, limit: limited(e.limit ?? e.rate_limit), service: e.service || e.upstream_name || '', params: e.params ?? [], example: e.example_url || '' }
    const row = rows.get(key)
    if (row) { row.parts.push(part); row.pages = [...new Set([...row.pages, ...list(e.page)])]; continue }
    rows.set(key, { key, method, address: e.endpoint, section: told ? e.section : e.category, told: 'page' in e, pages: list(e.page), who: whoOf(e), cache: e.cache_ttl_sec ?? null, own: e.endpoint.startsWith(OWN), parts: [part] })
  }
  const all = [...rows.values()], paths = new Map(), known = all.length
  const site = told?.find((s) => s.id === 'site')
  if (site && !rows.has(`ANY ${NOWHERE}`)) all.push({ key: `ANY ${NOWHERE}`, method: 'ANY', address: NOWHERE, section: site.id, told: false, pages: [], who: 'everyone', cache: null, own: false, parts: [{ what: 'Addresses that don\'t exist, all together: a typing mistake, or a robot trying its luck.', route: NOWHERE, limit: '', service: '', params: [], example: '' }] })
  for (const r of all) paths.set(r.address, (paths.get(r.address) ?? 0) + 1)
  for (const r of all) {
    r.shared = paths.get(r.address) > 1
    r.pages.sort((a, b) => /[:*]/.test(a) - /[:*]/.test(b)) // those that can be opened first
    r.what = r.parts.length > 1 ? `${r.parts.length} lookups share this address, each under a name of its own.` : r.parts[0].what
    r.words = bare([r.method, r.address, r.what, ...r.pages, WHO[r.who].one, ...r.parts.flatMap((p) => [p.what, p.route, p.service])].join(' '))
  }
  const ids = [...new Set(all.map((r) => r.section))]
  const heads = told ? [...told].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)) : ids.map((id) => ({ id, title: OLDER[id] ?? spaced(id ?? 'Other'), about: '' }))
  for (const id of ids) if (!heads.some((h) => h.id === id)) heads.push({ id, title: spaced(id ?? 'Other'), about: '' })
  const sections = heads.map((h) => ({ id: h.id, title: h.title, about: h.about ?? '', rows: all.filter((r) => r.section === h.id) })).filter((s) => s.rows.length)
  return { sections, count: known, older: !told, flow: Array.isArray(guide?.flow) ? guide.flow : [], people: rows.get(`SOCKET ${LINE}`)?.section ?? null }
}

/** How many endpoints that are: what is counted for addresses that don't exist is none. */
export const endpoints = (rows) => rows.filter((r) => r.address !== NOWHERE).length

/** The rows that match every word, for whoever may call them: first those with the words in their address, then in their sentence, then the rest. */
export function find(sections, words, who) {
  const asked = bare(words).split(/\s+/).filter(Boolean)
  if (!asked.length && who === 'all') return sections
  const all = (text) => asked.every((w) => text.includes(w)), near = (r) => (all(bare(r.address)) ? 0 : all(bare(r.what ?? '')) ? 1 : 2)
  return sections.map((s) => {
    const rows = s.rows.filter((r) => (who === 'all' || r.who === who) && asked.every((w) => r.words.includes(w) || bare(s.title).includes(w)))
    return { ...s, rows: asked.length ? rows.map((r) => [near(r), r]).sort((a, b) => a[0] - b[0]).map(([, r]) => r) : rows }
  }).filter((s) => s.rows.length)
}

const sum = (nums) => nums.reduce((n, v) => n + (v || 0), 0)
const add = (series) => { const all = series.filter((s) => s?.length); return all.length ? all[0].map((_, i) => sum(all.map((s) => s[i]))) : [] }
const NONE = { calls: 0, errors: 0, avg: null, max: null, cached: null, series: [] }

/** Seven days in columns of six hours; the last one is still running. */
const SIX = 6
const inSix = (hours) => Array.from({ length: Math.ceil(hours.length / SIX) }, (_, i) => sum(hours.slice(i * SIX, i * SIX + SIX)))

/** The rows of a section in two parts: what was used, the most first, and the rest in the order of the guide. */
export function byUse(rows, shown) {
  if (!shown) return { used: [], rest: rows }
  const used = rows.filter((r) => shown.of(r).calls).sort((a, b) => shown.of(b).calls - shown.of(a).calls)
  return { used, rest: rows.filter((r) => !shown.of(r).calls) }
}

/** What is known for a stretch of time: `of(row)` and `ofSection(section)`, the columns of everything, and the busiest sections. */
export function figures(sections, span, { live, usage }) {
  const minutes = span === '60', source = minutes ? live : usage
  if (!source) return null
  const known = new Map((source.endpoints ?? []).map((e) => [minutes ? `${e.method} ${e.endpoint}` : e.endpoint, e]))
  const made = new Map()
  const of = (row) => {
    const key = minutes ? row.key : row.address
    if (!made.has(key)) {
      const e = known.get(key)
      made.set(key, !e ? NONE : minutes ? { calls: e.calls60 ?? 0, now: e.calls5 ?? 0, errors: e.errors60 ?? 0, avg: e.avgMs ?? null, max: e.maxMs ?? null, cached: null, series: e.minutes ?? [] }
        : { calls: e.calls_24h ?? 0, errors: e.errors_24h ?? 0, avg: e.avg_latency_ms ?? null, max: e.max_latency_ms ?? null, cached: e.cache_hit_rate ?? null, series: span === '168' ? inSix(e.hourly?.calls ?? []) : e.hourly?.calls ?? [] })
    }
    return made.get(key)
  }
  const once = (rows) => (minutes ? rows : [...new Map(rows.map((r) => [r.address, r])).values()]) // hours are counted for an address, not for its methods
  const total = (rows) => { const all = once(rows).map(of), calls = sum(all.map((f) => f.calls)); return { calls, now: sum(all.map((f) => f.now)), errors: sum(all.map((f) => f.errors)), avg: calls ? sum(all.map((f) => (f.avg ?? 0) * f.calls)) / calls : null, cached: minutes || !calls ? null : sum(all.map((f) => (f.cached ?? 0) * f.calls)) / calls, series: add(all.map((f) => f.series)) } }
  const parts = new Map(sections.map((s) => [s.id, { n: s.rows.length, f: total(s.rows) }]))
  // Of a section that a search has cut down, only what is still in it.
  const ofSection = ({ id, rows }) => { const part = parts.get(id); return !part ? NONE : !rows || rows.length === part.n ? part.f : total(rows) }
  // What Settings itself asks stands in its section, but isn't use by visitors.
  const theirs = sections.map((s) => ({ ...s, rows: s.rows.filter((r) => !r.own) })), whole = total(theirs.flatMap((s) => s.rows))
  const at = minutes ? (live.minutes ?? []).map((m) => new Date(m.at)) : (usage.hours ?? []).filter((_, i) => span !== '168' || i % SIX === 0).map((h) => new Date(h))
  const columns = minutes ? (live.minutes ?? []).map((m) => m.calls ?? 0) : whole.series.length ? whole.series : at.map(() => 0)
  const bad = minutes ? (live.minutes ?? []).map((m) => m.errors ?? 0) : null
  const by = minutes ? 'now' : 'calls'
  const busiest = theirs.map((s) => ({ id: s.id, title: s.title, n: total(s.rows)[by] })).filter((s) => s.n).sort((a, b) => b.n - a.n).slice(0, 4)
  return { span, minutes, of, ofSection, whole: { ...whole, ...(minutes && { calls: sum(columns), errors: sum(bad), now: sum(columns.slice(-5)) }) }, at, columns, bad, busiest }
}

// ── How numbers and times are said ──
export const number = (n) => Math.round(n ?? 0).toLocaleString('en-GB')
export const count = (n, one, many) => `${number(n)} ${n === 1 ? one : many}`
export const calls = (n) => count(n, 'call', 'calls')
// The number and its unit stay on one line.
export const wait = (ms) => (ms == null ? '' : ms < 1000 ? `${Math.round(ms)}\u00a0ms` : `${(ms / 1000).toLocaleString('en-GB', { maximumFractionDigits: ms < 1e4 ? 1 : 0 })}\u00a0s`)
export const percent = (part) => `${(part * 100).toLocaleString('en-GB', { maximumFractionDigits: part && part < 0.1 ? 1 : 0 })} %`
/** What is there, but too little for a digit, isn't called nothing. */
export const share = (part) => (part > 0 && part < 0.001 ? 'under 0.1 %' : percent(part))
export const keep = (s) => (!s ? '' : s < 60 ? count(s, 'second', 'seconds') : s < 3600 ? count(Math.round(s / 60), 'minute', 'minutes') : s < 172800 ? count(Math.round(s / 3600), 'hour', 'hours') : count(Math.round(s / 86400), 'day', 'days'))
const clock = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' }), day = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric' }), short = new Intl.DateTimeFormat('en-GB', { weekday: 'short' })
export const time = (d) => clock.format(d)
export const weekday = (d) => short.format(d)
/** The name of one column: "21:04", "from 21:00 to 22:00", "Tue 29, from 18:00 to 00:00". */
export function when(d, span) {
  if (span === '60') return time(d)
  const long = span === '24' ? 1 : SIX, stretch = `from ${time(d)} to ${time(new Date(d.getTime() + long * 36e5))}`
  return span === '24' ? stretch : `${day.format(d)}, ${stretch}`
}
/** The pages for a row: as many as fit, those that were searched for first. */
export const FEW = 3
export function few(pages, words) {
  const asked = bare(words).split(/\s+/).filter((w) => w.length > 1), hit = (p) => asked.some((w) => bare(p).includes(w))
  return (asked.length ? [...pages.filter(hit), ...pages.filter((p) => !hit(p))] : pages).slice(0, FEW)
}
/** Cuts a text where one of the words stands: [{ text, hit }]. */
export function marked(text, words) {
  const asked = bare(words).split(/\s+/).filter((w) => w.length > 1).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  return asked.length ? String(text).split(new RegExp(`(${asked.join('|')})`, 'gi')).map((part, i) => ({ text: part, hit: i % 2 === 1 })) : [{ text, hit: false }]
}
