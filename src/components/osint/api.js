// Asking the sources. Everything goes through our server except ipify (it would
// name the server's address) and the name services once the server's share is used up.
//
//   osintGet('/iss')                  the live feeds
//   lookUp(tool, inputs)              one lookup: { data, took, left }
//   fails with an Error that has      kind   'limit' 'down' 'none' 'wrong' 'key' 'server' 'offline'
//                                     wait   seconds until the source answers again, if it said so
//
// An answer is kept for a few minutes, so Back, the report of a clue and the
// single lookup show the same one without asking again. Answers about names are
// kept for a month: those sources allow ten a day, and names don't change.
export const BE_URL = import.meta.env.VITE_BE_URL || 'http://localhost:4001'

export async function osintGet(path, signal) {
  const res = await fetch(`${BE_URL}/api/osint${path}`, { headers: { Accept: 'application/json' }, signal })
  const type = res.headers.get('content-type') || ''
  const body = type.includes('application/json') ? await res.json().catch(() => null) : null
  if (!res.ok) throw Object.assign(new Error(body?.error || `HTTP ${res.status}`), { status: res.status, body })
  return body
}

const failure = (kind, message, more) => Object.assign(new Error(message || kind), { kind, ...more })

async function direct(url, signal) {
  let res
  try { res = await fetch(url, { signal }) } catch (e) { throw e.name === 'AbortError' ? e : failure('down') }
  const wait = +res.headers.get('x-rate-limit-reset') || null
  if (res.status === 429) throw failure('limit', '', { wait })
  if (res.status === 404 || res.status === 422) throw failure('none')
  if (!res.ok) throw failure('down', `answered ${res.status}`)
  const left = res.headers.get('x-rate-limit-remaining')
  return { data: await res.json(), left: left == null ? null : +left }
}

// Some sources answer 200 and say no inside.
const LIMIT = /rate|limit|quota|too many/i
const listOf = { wikidata: 'search', urban: 'list', urlscan: 'results', fdic: 'data', nationalize: 'country', randomuser: 'results' }
function check(id, d) {
  if (id === 'ipwho' && d?.success === false) throw failure(LIMIT.test(d.message) ? 'limit' : 'none')
  if (id === 'ipapi-lite' && d?.error) throw failure(LIMIT.test(d.reason) ? 'limit' : 'none')
  const list = listOf[id] ? d?.[listOf[id]] : id === 'nominatim' || id === 'picsum' ? d : null
  const empty = d == null || (Array.isArray(list) ? !list.length : listOf[id])
    || (id === 'binlist' && d.Status !== 'SUCCESS')
    || (id === 'waqi' && d.status !== 'ok')
    || (id === 'bgpview' && !d.data?.holder)
    || (id === 'peeringdb' && !d.data?.length)
    || (id === 'mxrecords' && d.Status === 3)
    || (id === 'openlibrary' && !Object.keys(d).length)
    || (id === 'genderize' && !d.gender)
    || (id === 'agify' && d.age == null)
  if (empty) throw failure('none')
}

/** The question as the server reads it. What stays in the browser is not part of it. */
export const pathOf = (tool, inputs) => {
  const known = tool.fields.filter((f) => !f.ours)
  const parts = known.filter((f) => f.path).map((f) => inputs[f.key]).filter(Boolean).map(encodeURIComponent)
  const query = new URLSearchParams()
  const inPath = new Set(known.filter((f) => f.path).map((f) => f.key))
  const ours = new Set(tool.fields.filter((f) => f.ours).map((f) => f.key))
  for (const [k, v] of Object.entries(inputs)) if (v !== '' && v != null && !inPath.has(k) && !ours.has(k)) query.set(k, v)
  const asked = query.toString()
  return `/tool/${[tool.id, ...parts].join('/')}${asked ? `?${asked}` : ''}`
}

async function ask(tool, inputs, signal) {
  if (tool.id === 'ipify') return direct('https://api.ipify.org?format=json', signal)
  try {
    const body = await osintGet(pathOf(tool, inputs), signal)
    return { data: body?.data ?? body }
  } catch (e) {
    if (e.name === 'AbortError') throw e
    if (e.status === 429 && tool.names) return direct(`${tool.by[1].replace('://', '://api.')}/?name=${encodeURIComponent(inputs.name.toLowerCase())}`, signal)
    if (e.status === 429) throw failure('limit', '')
    if (e.status === 404 || e.status === 422) throw failure('none', '', { said: e.body?.detail })
    if (e.status === 400) throw failure('wrong', e.message)
    if (e.status === 501) throw failure('key')
    if (e.status) throw failure('down', e.message)
    throw failure(navigator.onLine === false ? 'offline' : 'server')
  }
}

const FEW_MINUTES = 5 * 60_000
const MONTH = 30 * 24 * 60 * 60_000
const kept = new Map()
const NAMES = 'osint:names'
const stored = () => { try { return JSON.parse(localStorage.getItem(NAMES)) || {} } catch { return {} } }

function store(key, data) {
  try {
    const all = Object.entries({ ...stored(), [key]: { at: Date.now(), data } }).filter(([, v]) => Date.now() - v.at < MONTH)
    localStorage.setItem(NAMES, JSON.stringify(Object.fromEntries(all.slice(-60))))
  } catch { /* private window */ }
}

/** What is still known about it, without asking. */
export function known(tool, inputs) {
  const key = pathOf(tool, inputs).toLowerCase()
  const hit = kept.get(key)
  if (hit && (Date.now() - hit.at < FEW_MINUTES)) return hit
  const name = tool.names && stored()[key]
  return name ? { ...name, took: 0, stored: true } : null
}

export async function lookUp(tool, inputs, { again = false, signal } = {}) {
  const key = pathOf(tool, inputs).toLowerCase()
  const had = !again && known(tool, inputs)
  if (had) return had
  const start = performance.now()
  const { data, left } = await ask(tool, inputs, signal)
  check(tool.id, data)
  const answer = { data, left, took: performance.now() - start, at: Date.now() }
  if (kept.size > 80) kept.delete(kept.keys().next().value)
  // A made-up person stays the same on Back, a new run brings the next one.
  kept.set(key, answer)
  if (tool.names) store(key, data)
  return answer
}
