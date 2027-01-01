// The API is gone for 0.7, 5 and 20 seconds while somebody opens a list of Explore, a library or the
// page of a job, or comes back to a film that is still being made. Chrome, and a server that only pretends. Once it says 502 like the web server in front
// of the real one (without the headers a page may read, so the browser calls it "Failed to fetch"),
// once it cuts the line.
//
//   VITE_BE_URL=http://localhost:3171 npm run dev -- --port 3170   and then   node scripts/test-away-browser.mjs
//   ONLY='memes 5000|job'   only these
//   PAGE=http://localhost:3170   API=3171   SHOTS=some/folder
//
// About a minute and a half: a job is followed through the whole 20 seconds.
import { createServer } from 'node:http'
import { chromium } from 'playwright'

const PAGE = process.env.PAGE || 'http://localhost:3170', API = Number(process.env.API || 3171), SHOTS = process.env.SHOTS
const wait = (ms) => new Promise((go) => setTimeout(go, ms))

/* ── The server ── */
let away = null, answered = [], finished = false, missing = null, streams = null, refused = 0   // away: null | 'front' | 'cut'
const PICTURE = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><rect width="40" height="40" fill="#888"/></svg>')
const ANSWERS = {
  '/api/proxy/memes': () => ({ success: true, data: { memes: ['Old owl', 'Two cats', 'A long road'].map((name, i) => ({ id: `${i}`, name, url: PICTURE, width: 40, height: 40, box_count: 2 })) } }),
  '/api/proxy/rickmorty': () => ({ info: { count: 2, pages: 1 }, results: ['Rick Test', 'Morty Test'].map((name, i) => ({ id: i + 1, name, status: 'Alive', species: 'Human', gender: 'Male', origin: { name: 'Earth' }, location: { name: 'Earth' }, image: PICTURE, episode: ['a/1'] })) }),
  '/api/audio/list': () => ({ status: true, data: { items: [{ jobId: 'a1', kind: 'music', prompt: 'A quiet harbour at night', status: 'completed', outputUrl: PICTURE, createdAt: '2027-01-01T10:00:00Z' }], total: 1 } }),
  '/api/ai-video/status/v1': () => ({ status: true, data: { videoId: 'v1', status: 'processing', prompt: 'A lighthouse in the fog', progress: 30, createdAt: '2027-01-01T10:00:00Z' } }),
  '/api/cinema/status/c1': () => ({ status: true, data: { projectId: 'c1', status: 'planned', masterPrompt: 'A storm over the harbour', shotPrompts: [], shotCount: 3, mine: true } }),
  '/api/audio/status/a1': () => ({ status: true, data: { jobId: 'a1', kind: 'music', prompt: 'A quiet harbour at night', status: finished ? 'completed' : 'processing', outputUrl: finished ? PICTURE : null, createdAt: '2027-01-01T10:00:00Z' } }),
}
/** The next visit's server goes the moment it is first asked for `path`, and is back after `gone` ms. */
let trip = null, back = null
const leave = (how, gone) => { trip = null; away = how; back = setTimeout(() => { away = null }, gone) }
const server = createServer((req, res) => {
  if (trip && new URL(req.url, 'http://x').pathname === trip.path) leave(trip.how, trip.gone)
  if (away === 'cut') return req.socket.destroy()
  if (away) { if (req.method === 'OPTIONS') refused += 1; return res.writeHead(502, { 'Content-Type': 'text/html' }).end('<html><h1>502 Bad Gateway</h1></html>') }
  const path = new URL(req.url, 'http://x').pathname, cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*, Authorization, Content-Type, X-Client-Key, X-Workspace-Key, X-Player', 'Access-Control-Allow-Methods': '*' }
  if (req.method === 'OPTIONS') return res.writeHead(204, cors).end()
  answered.push(path)
  if (missing && path === missing) return res.writeHead(404, { ...cors, 'Content-Type': 'application/json' }).end(JSON.stringify({ status: false, message: path.includes('cinema') ? 'Cinema project not found' : 'Not found', data: null }))
  if (streams && path === '/api/events/job/a1') { res.writeHead(200, { ...cors, 'Content-Type': 'text/event-stream' }).write('event: hello\ndata: {}\n\n'); streams.add(res); return req.on('close', () => streams.delete(res)) }
  if (path.includes('/events/')) return res.writeHead(404, cors).end()
  return res.writeHead(200, { ...cors, 'Content-Type': 'application/json' }).end(JSON.stringify((ANSWERS[path] ?? (() => ({ status: true, data: {} })))()))
}).listen(API)

/* ── The visitor ── */
let fine = 0, wrong = 0
const ok = (what, yes, more = '') => { if (yes) fine += 1; else { wrong += 1; console.log(`FAIL ${what} ${more}`) } }
// Nothing leaves the machine. Not by page.route(): that answers the question before a request (the preflight) by itself, and here the server must.
const browser = await chromium.launch({ channel: 'chrome', args: ['--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE localhost'] })
/** A page whose server goes the moment it is first asked for `path`, and is back after `gone` ms. */
async function visit({ to, path, gone, how, owner = false, kept }) {
  clearTimeout(back); away = null; trip = gone ? { path, how, gone } : null // a timer of the last visit must not bring this one's server back
  const context = await browser.newContext({ viewport: { width: 1366, height: 768 } }), asked = [], page = await context.newPage(), said = []
  if (owner) await context.addInitScript(() => localStorage.setItem('sid-vault-token', 'stand-in'))
  if (kept) await context.addInitScript(([k, v]) => { if (!sessionStorage.getItem('begun')) { sessionStorage.setItem('begun', '1'); localStorage.setItem(k, v) } }, kept)
  let from = 0
  page.on('request', (r) => {
    const url = new URL(r.url()); if (url.port !== `${API}` || url.pathname !== path || r.method() !== 'GET') return
    from ||= Date.now()
    asked.push({ at: Date.now() - from, url: r.url(), r })
  })
  page.on('requestfailed', (r) => { const one = asked.find((a) => a.r === r); if (one) one.end = `${Date.now() - from} ${r.failure()?.errorText}` })
  page.on('pageerror', (e) => said.push(e.message))
  await page.goto(PAGE + to, { waitUntil: 'domcontentloaded', timeout: 60_000 })
  return { page, asked, said, since: () => Date.now() - from, end: () => context.close() }
}
const ONLY = new RegExp(process.env.ONLY || '.')
const LISTS = [
  { name: 'memes', to: '/explore/memes', path: '/api/proxy/memes', shows: 'Two cats' },
  { name: 'characters', to: '/explore/rickmorty', path: '/api/proxy/rickmorty', shows: 'Morty Test' },
  { name: 'library of sounds', to: '/ai/audio', path: '/api/audio/list', shows: 'A quiet harbour at night', owner: true },
]
try {
  for (const list of LISTS) for (const [gone, how] of [[700, 'front'], [700, 'cut'], [5000, 'front'], [20_000, 'front']]) {
    const name = `${list.name}, gone for ${gone / 1000} s (${how})`, v = ONLY.test(`${list.name} ${gone}`) && await visit({ ...list, gone, how }); if (!v) continue
    const there = v.page.getByText(list.shows).first(), stop = v.page.getByRole('button', { name: 'Try again' }).first()
    await v.page.waitForFunction((n) => document.body.innerText.length > n, 50, { timeout: 30_000 })
    if (list.owner) for (let y = 0; y < 12 && !v.asked.length; y += 1) { await v.page.mouse.wheel(0, 600); await wait(250) }
    await Promise.race([there.waitFor({ state: 'visible', timeout: 15_000 }), stop.waitFor({ state: 'visible', timeout: 15_000 })]).catch(() => {})
    const asked = v.asked.length
    ok(`${name}: asked at most three times`, asked >= 1 && asked <= 3, `${v.asked.map((a) => a.at)}`)
    if (gone < 2000) { ok(`${name}: the list is there`, await there.isVisible()); ok(`${name}: nobody has seen an error`, await stop.count() === 0) } else {
      ok(`${name}: it says so after the third time`, await stop.isVisible() && asked === 3, v.asked.map((a) => `${a.at} to ${a.end}`).join(', ')); ok(`${name}: and soon`, v.asked.at(-1)?.at < 3500, `${v.asked.at(-1)?.at}`)
      if (SHOTS && gone === 5000) await v.page.screenshot({ path: `${SHOTS}/away-${list.name.replaceAll(' ', '-')}.png` })
      if (gone === 5000) { await wait(Math.max(0, gone + 300 - v.since())); ok(`${name}: nothing was asked meanwhile`, v.asked.length === 3, `${v.asked.length}`); await stop.click(); ok(`${name}: one press and it is there`, await there.waitFor({ timeout: 5000 }).then(() => true, () => false)) }
    }
    ok(`${name}: no fault in the page`, !v.said.length, v.said.join(' | ')); await v.end(); away = null; await wait(100)
  }
  for (const [gone, how] of [[700, 'cut'], [5000, 'front'], [20_000, 'front']]) {
    const name = `a job, gone for ${gone / 1000} s (${how})`; finished = false; answered = []; if (!ONLY.test(`job ${gone}`)) continue
    const v = await visit({ to: '/ai/audio/a1', path: '/api/audio/status/a1', gone: 0 }); await v.page.waitForFunction(() => document.body.innerText.includes('A quiet harbour'), null, { timeout: 30_000 }); ok(`${name}: it isn't ready before`, await v.page.getByText('It is ready').count() === 0)
    const before = v.asked.length; away = how; await wait(gone); finished = true; away = null
    const over = await v.page.getByText('It is ready').first().waitFor({ timeout: 8000 }).then(() => true, () => false), text = await v.page.locator('body').innerText()
    ok(`${name}: it goes on by itself`, over, text.slice(0, 200)); ok(`${name}: no error was shown`, !/did not answer|reach the server|Failed to fetch|502/i.test(text)); ok(`${name}: and it didn't ask all the time`, v.asked.length - before <= gone / 1500 + 4, `${v.asked.length - before}`); await v.end()
  }
  // The line on which a job tells of itself breaks, and is answered with an error page until the server is back.
  if (ONLY.test('the line of a job')) {
    streams = new Set(); finished = false; const name = 'the line of a job', until = async (yes, ms) => { for (const end = Date.now() + ms; !yes() && Date.now() < end;) await wait(50); return yes() }
    const v = await visit({ to: '/ai/audio/a1', path: '/api/audio/status/a1', gone: 0 }); await v.page.waitForFunction(() => document.body.innerText.includes('A quiet harbour'), null, { timeout: 30_000 })
    ok(`${name}: it stands`, await until(() => streams.size === 1, 5000), `${streams.size}`); await wait(500); let n = v.asked.length; await wait(4000); ok(`${name}: and nothing is asked beside it`, v.asked.length === n, `${v.asked.length - n}`)
    away = 'front'; for (const s of streams) s.destroy(); await wait(5000); away = null
    ok(`${name}: it stands again after a restart`, await until(() => streams.size === 1, 11_000), `${streams.size}`); await wait(1000); n = v.asked.length; await wait(4000); ok(`${name}: and nothing is asked beside it again`, v.asked.length === n, `${v.asked.length - n}`)
    finished = true; for (const s of streams) s.write('event: complete\ndata: {}\n\n'); ok(`${name}: what it tells is on the page at once`, await v.page.getByText('It is ready').first().waitFor({ timeout: 1500 }).then(() => true, () => false))
    ok(`${name}: and at the end it is closed`, await until(() => streams.size === 0, 3000), `${streams.size}`); ok(`${name}: no fault in the page`, !v.said.length, v.said.join(' | ')); streams = null; finished = false; await v.end()
  }
  // Whoever comes back to a film that is being made while the server is away must find it again afterwards.
  for (const film of [
    { name: 'a film at work', to: '/ai/video', path: '/api/ai-video/status/v1', kept: ['sid-aivideo-inflight-job', 'v1'] },
    { name: 'a planned film', to: '/ai/video?tab=cinema', path: '/api/cinema/status/c1', kept: ['sid-cinema-active-project', 'c1'] },
  ]) {
    if (!ONLY.test(film.name)) continue
    const mark = (v) => v.page.evaluate((k) => localStorage.getItem(k), film.kept[0]), asks = async (v, n) => { for (let i = 0; i < 100 && v.asked.length < n; i += 1) await wait(150) }
    const v = await visit({ ...film, gone: 5000, how: 'front' }); await asks(v, 3); await wait(800)
    ok(`${film.name}, gone for 5 s: it was asked for`, v.asked.length === 3, `${v.asked.length}`); ok(`${film.name}, gone for 5 s: it isn't forgotten`, await mark(v) === film.kept[1], `${await mark(v)}`)
    await wait(Math.max(0, 5300 - v.since())); const before = v.asked.length; await v.page.reload({ waitUntil: 'domcontentloaded' }); await asks(v, before + 1); ok(`${film.name}: after a reload it is there again`, v.asked.length > before)
    ok(`${film.name}: and on the page`, await v.page.waitForFunction((cinema) => (cinema ? /Your draft is back/.test(document.body.innerText) : !!document.querySelector('[data-job], [aria-busy="true"], [role="progressbar"]') || /processing|rendering|at work|making/i.test(document.body.innerText)), film.name === 'a planned film', { timeout: 10_000 }).then(() => true, () => false)); await v.end()
    missing = film.path; const w = await visit({ ...film, gone: 0 }); await asks(w, 1); await wait(800); ok(`${film.name}, deleted meanwhile: it is forgotten`, w.asked.length === 1 && await mark(w) === null, `${w.asked.length} ${await mark(w)}`); missing = null; await w.end()
  }
} finally { await browser.close(); server.closeAllConnections(); server.close() }
if (ONLY.test('preflight')) ok('the question before a request was refused, too', refused > 0)
console.log(`${fine} checks are fine, ${wrong} are not.`)
process.exitCode = wrong ? 1 : 0
