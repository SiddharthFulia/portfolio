// The picture and the clip of a game for several, out of a real match: for the tiles
// on /codex and /play. A match is played on a rooms server, a browser looks on.
//
//   BASE=http://localhost:3196 ROOMS=http://localhost:4199 FFMPEG=<path> \
//     node scripts/play-media.mjs chess            plays, films, and lays all of it out as a sheet
//   … node scripts/play-media.mjs chess cut 12.4   the five seconds from second 12.4 on become the clip
//   CROP=20,10,60 … cut 12.4                       comes closer: left, top and width in percent
//   STILL=2.1 … cut 12.4                           the picture is second 2.1 of the clip, else the first
//   LAST=40 SEATS=6 OPTIONS={"map":"orchard"}      seconds to film, and another match
//   FRAMES=<folder>                                where the frames lie between the two steps
//   BASE=<a dev server> … node scripts/play-media.mjs table        the empty table under its lamp, for a
//                                                  game that has no picture yet: play-table.webp
//
// BASE is a build that talks to ROOMS (VITE_BE_URL). At tables of turns everybody is
// played here by the rules' own computer, quickly at first and then at the pace of
// people. In live games one is, the others are the server's.
//
// Makes public/media/play-<id>.webp (800x500, 40 KB at most) and play-<id>.webm
// (640x400, 250 KB at most, goes round), and their entry in manifest.json. One for
// both themes: a match is a world of its own.
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import { Reader, Writer, patch } from '../src/components/play/shared/codec.js'
import { GAMES, cleanOptions } from '../src/components/play/shared/games/list.js'
import { anyLook } from '../src/components/play/shared/look.js'
import { BIN, PROTOCOL, wholeTick } from '../src/components/play/shared/protocol.js'

const [id, step = 'film', from = '0'] = process.argv.slice(2), game = GAMES[id]
if (!game && id !== 'table') { console.error(`Which game? ${Object.keys(GAMES).join(', ')}`); process.exit(1) }
const { BASE = 'http://localhost:4173', ROOMS = 'http://localhost:4199', FFMPEG = 'ffmpeg' } = process.env
const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public', 'media'), DIR = path.join(process.env.FRAMES || os.tmpdir(), `play-${id}`)
const ffmpeg = (args) => execFileSync(FFMPEG, ['-y', '-loglevel', 'error', ...args], { stdio: 'inherit' })
const FPS = 30, LONG = 5, FADE = 0.4, [W, H] = [960, 600]

// How a match gets to where it is worth seeing: the seats, the moves that are made
// quickly, and the seconds before the camera starts. `sharp` films a page so many times
// as large, for a game that is seen from far away and cut close: Chrome films in the
// pixels of the page, whatever the screen has.
const MATCHES = {
  'glass-hockey': { seats: 2, wait: 6 },
  'thin-floor': { seats: 6, wait: 9 },
  'ribbon-arena': { seats: 6, wait: 25 },
  'wet-paint': { seats: 4, wait: 20, sharp: 2 },
  'tin-tanks': { seats: 6, wait: 8, sharp: 2 },
  'row-rush': { seats: 4, wait: 14, sharp: 2 },
  'marigold-mile': { seats: 6, wait: 8, sharp: 2 },
  chess: { moves: 15 }, 'connect-four': { moves: 12 }, reversi: { moves: 18 }, checkers: { moves: 12 }, 'nine-mens-morris': { moves: 11 },
  'chinese-checkers': { seats: 4, moves: 44 },
}

/** Somebody at the table: answers with the moves of the rules' own computer. */
async function person(rules, n, tempo) {
  const { ticket } = (await (await fetch(`${ROOMS}/api/rooms/ticket`)).json()).data
  const ws = new WebSocket(`${ROOMS.replace(/^http/, 'ws')}/ws/rooms`, { protocols: ticket ? ['rooms', ticket] : ['rooms'], headers: { origin: BASE } })
  ws.binaryType = 'arraybuffer'
  const me = { room: null, begun: false, over: false }, mind = { level: 3, rand: 1 + n }, out = new Writer(64)
  const say = me.say = (t, more) => ws.readyState === 1 && ws.send(JSON.stringify({ t, ...more }))
  let dice = 11 + n * 7, tick = 0, bytes = null, tickAt = 0, moved = -1
  const rand = () => (dice = (dice * 16807) % 2147483647) / 2147483647
  const seat = () => me.room?.seats.findIndex((s) => s?.pid === me.room.you) ?? -1
  const HEARD = {
    room(m) { me.room = m; for (const a of m.asks ?? []) say('answer', { who: a.pid, yes: true }) },
    no(m) { console.log(`  ${n}: ${m.to} ${m.code} ${m.say}`) },
    begin(m) { me.begun = true; tick = m.at; bytes = null },
    end() { me.over = true },
    async table(m) {
      if (m.turn !== seat() || m.n === moved || m.turn < 0) return
      moved = m.n
      while (me.room?.status !== 'playing' && !me.over) await sleep(50) // the first board comes with the countdown
      const quick = m.n < tempo.moves, wait = quick ? 40 : 520 + 500 * rand(), t = Date.now()
      const move = rules.bot({ lot: 1, ...m.view }, m.turn, 3, quick ? 60 : 250)
      await sleep(Math.max(0, wait - (Date.now() - t)))
      if (move != null) say('move', { n: m.n, m: move })
    },
  }
  ws.onmessage = ({ data }) => {
    if (typeof data === 'string') { const m = JSON.parse(data); HEARD[m.t]?.(m); return }
    const r = new Reader(new Uint8Array(data)), kind = r.u8()
    if (kind !== BIN.FULL && kind !== BIN.DELTA) return
    tick = wholeTick(r.u16(), tick); tickAt = performance.now()
    bytes = kind === BIN.FULL ? r.take(r.left).slice() : bytes && patch(bytes, r)
  }
  const steer = game.kind === 'live' && setInterval(() => {
    if (!bytes || seat() < 0 || me.over) return
    const now = tick + Math.round((performance.now() - tickAt) * 0.128) + 6
    out.start().u8(BIN.INPUT).u16(now & 0xffff).u8(8)
    rules.input.write(rules.bot(rules.read(new Reader(bytes)), seat(), mind), out)
    ws.send(out.bytes().slice())
  }, 62)
  await new Promise((done, no) => { ws.onopen = done; ws.onerror = () => no(new Error('no line to the rooms')) })
  say('hello', { p: PROTOCOL, key: Array.from({ length: 40 }, () => Math.floor(rand() * 16).toString(16)).join(''), name: `Player ${n + 1}`, look: anyLook(rand), games: { [id]: game.v } })
  await sleep(300)
  me.leave = () => { clearInterval(steer); say('leave'); ws.close(1000) }
  return me
}

const until = async (what, ms, why) => { const end = Date.now() + ms; while (!(await what())) { if (Date.now() > end) throw new Error(why); await sleep(50) } }

// Only the match: no bar, no names, no clocks, no words.
const BARE = `
  .frame-bar, .frame-asks, .count, .tb-plate, .tb-aside, .tb-foot, .tb-others, .paint-map { display: none !important }
  .frame-game { position: fixed !important; inset: 0 !important }
  :has(> canvas):not(.tb *, .tb) > :not(canvas) { visibility: hidden !important }
  .tb-niche { height: 236px !important } .tb-place { justify-content: center }
  * { cursor: none !important }`

async function film() {
  const rules = (await import(`../src/components/play/shared/games/${id}.js`)).default
  const plan = { moves: 10, wait: 8, ...MATCHES[id] }, seats = Number(process.env.SEATS) || plan.seats || game.seats[0], live = game.kind === 'live'
  const options = cleanOptions(id, { ...plan.options, ...JSON.parse(process.env.OPTIONS || '{}') }), tempo = { moves: live ? 0 : plan.moves }
  const host = await person(rules, 0, tempo), people = [host], browser = await chromium.launch({ channel: 'chrome' })
  try {
    host.say('open', { game: id, options, seats, isOpen: false, watch: true })
    await until(() => host.room, 8000, 'no table was opened')
    for (let i = 1; i < seats; i++) {
      if (live) { host.say('bot', { add: 3 }); await sleep(160) } else { const p = await person(rules, i, tempo); people.push(p); p.say('join', { code: host.room.key }); await until(() => p.room, 8000, 'no seat for the next one') }
    }
    const big = plan.sharp ?? 1, page = await (await browser.newContext({ viewport: { width: W * big, height: H * big }, deviceScaleFactor: big > 1 ? 1 : 4 / 3, colorScheme: 'dark', serviceWorkers: 'block' })).newPage()
    await page.goto(`${BASE}/play/${host.room.key}?watch=1`)
    await page.locator('ul[aria-label="Seats"]').waitFor({ timeout: 30000 })
    await page.addStyleTag({ content: BARE })
    await sleep(1500)
    for (const p of people) p.say('ready', { on: true })
    await page.locator('.frame-game canvas, .tb-board').first().waitFor({ timeout: 30000 })
    await page.mouse.move(2, 2)
    if (live) { await until(() => host.begun, 9000, 'the match did not begin'); await sleep(3000 + plan.wait * 1000) } else await sleep(5000)
    await shoot(page, Number(process.env.LAST) || (live ? 40 : 25), () => host.over)
  } finally {
    for (const p of people.reverse()) p.leave()
    await sleep(200)
    await browser.close()
  }
  sheet()
}

/** Every picture the browser draws, with its time. */
async function shoot(page, seconds, over) {
  mkdirSync(DIR, { recursive: true })
  const cdp = await page.context().newCDPSession(page), frames = []
  cdp.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
    cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {})
    const file = `${String(frames.length).padStart(5, '0')}.jpg`
    writeFileSync(path.join(DIR, file), Buffer.from(data, 'base64'))
    frames.push([file, metadata.timestamp])
  })
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 93, maxWidth: 1920, maxHeight: 1200 })
  const end = Date.now() + seconds * 1000
  while (Date.now() < end && !over()) await sleep(100)
  await sleep(600)
  await cdp.send('Page.stopScreencast')
  const start = frames[0][1]
  writeFileSync(path.join(DIR, 'frames.json'), JSON.stringify(frames.map(([f, t]) => [f, +(t - start).toFixed(4)])))
  console.log(`${id}: ${frames.length} pictures in ${(frames.at(-1)[1] - start).toFixed(1)} s, in ${DIR}`)
}

const taken = () => JSON.parse(readFileSync(path.join(DIR, 'frames.json'), 'utf8'))
/** The pictures of some seconds as a list ffmpeg reads. */
function list(a, b) {
  const all = taken(), first = Math.max(0, all.findLastIndex(([, t]) => t <= a)), some = all.slice(first).filter(([, t], i) => !i || t < b)
  const line = ([f]) => `file '${path.join(DIR, f).replaceAll('\\', '/')}'`
  const file = path.join(DIR, 'list.txt')
  writeFileSync(file, [...some.map((f, i) => `${line(f)}\nduration ${Math.max(0.001, (some[i + 1]?.[1] ?? b) - Math.max(a, f[1])).toFixed(4)}`), line(some.at(-1))].join('\n'))
  return ['-f', 'concat', '-safe', '0', '-i', file]
}

/** One picture a second, eight in a row: second 0 at the upper left. */
function sheet() {
  const end = taken().at(-1)[1]
  ffmpeg([...list(0, end), '-vf', `fps=1:round=down,scale=320:-2,tile=8x${Math.ceil(Math.floor(end) / 8)}:padding=4`, '-frames:v', '1', path.join(DIR, 'sheet.jpg')])
  console.log(`one picture a second: ${path.join(DIR, 'sheet.jpg')}`)
}

/** A dev server gives out the scene of the lobby on its own: nobody there, no game on the table, the lamp burns. */
async function table() {
  const browser = await chromium.launch({ channel: 'chrome' }), page = await browser.newPage({ viewport: { width: 800, height: 500 }, deviceScaleFactor: 2 }), shot = path.join(os.tmpdir(), 'play-table.png')
  await page.goto(`${BASE}/robots.txt`)
  await page.setContent('<body style="margin:0;background:linear-gradient(#17101c,#2b1d2c 55%,#33212b 55.4%,#170f17)"><canvas style="display:block;width:800px;height:500px"></canvas>')
  await page.evaluate(async () => {
    const [{ default: makeTable }, { show }] = await Promise.all([import('/src/components/play/stage/table.js'), import('/src/components/play/stage/studio.js')])
    const set = makeTable({ game: '', seats: 4 })
    set.light(1)
    show(document.querySelector('canvas'), set, { live: true })
  })
  await page.waitForTimeout(4000)
  await page.screenshot({ path: shot })
  await browser.close()
  ffmpeg(['-i', shot, '-vf', 'scale=800:500:flags=lanczos', '-c:v', 'libwebp', '-preset', 'picture', '-compression_level', '6', '-quality', '84', path.join(OUT, 'play-table.webp')])
  console.log(`play-table.webp: ${Math.round(statSync(path.join(OUT, 'play-table.webp')).size / 1000)} KB`)
}

function cut() {
  const a = Number(from), [x, y, w] = (process.env.CROP || '0,0,100').split(',').map((v) => v / 100), still = Number(process.env.STILL) || 0
  const near = `crop=iw*${w}:ih*${w}:iw*${x}:ih*${y}`, picture = path.join(OUT, `play-${id}.webp`), clip = path.join(OUT, `play-${id}.webm`)
  const [frame] = taken().findLast(([, t]) => t <= a + FADE + still)
  for (const quality of [84, 76, 68, 60, 52, 44, 36, 28]) {
    ffmpeg(['-i', path.join(DIR, frame), '-vf', `${near},scale=800:500:flags=lanczos`, '-c:v', 'libwebp', '-preset', 'picture', '-compression_level', '6', '-quality', String(quality), picture])
    if (statSync(picture).size <= 40_000) { console.log(`  picture: quality ${quality}, ${Math.round(statSync(picture).size / 1000)} KB`); break }
  }
  // It goes round: the end fades into what came just before the beginning.
  const n = LONG * FPS, f = FADE * FPS
  const round = (width) => `[0:v]fps=${FPS},${near},scale=${width}:-2:flags=lanczos:out_range=tv,format=yuv420p,split[p][q];[p]trim=start_frame=${f}:end_frame=${n + f},setpts=PTS-STARTPTS[body];[q]trim=end_frame=${f},setpts=PTS-STARTPTS[head];`
    + `[body][head]xfade=transition=fade:duration=${FADE}:offset=${LONG - FADE},format=yuv420p`
  const encode = (width, rate, to) => ffmpeg([...list(a, a + LONG + FADE + 0.2), '-filter_complex', round(width), '-color_range', 'tv', '-an', '-c:v', 'libvpx-vp9', ...rate, '-g', '240', '-row-mt', '1', '-threads', '8', ...to])
  const size = () => Math.round(statSync(clip).size / 1000), fits = [34, 38, 42, 46, 50, 53, 56].find((crf) => { encode(640, ['-crf', String(crf), '-b:v', '0', '-cpu-used', '2'], [clip]); return size() <= 250 })
  if (fits) console.log(`  clip: 640 px wide, quality ${fits}, ${size()} KB`)
  else { // where the whole picture moves, as in a race: a little smaller, and in two rounds, which knows beforehand what is hard
    for (const pass of ['1', '2']) encode(560, ['-b:v', '385k', '-cpu-used', '1', '-pass', pass, '-passlogfile', path.join(DIR, 'rounds')], pass === '1' ? ['-f', 'null', '-'] : [clip])
    console.log(`  clip: 560 px wide, in two rounds, ${size()} KB`)
    if (size() > 250) throw new Error('the clip is too heavy for a tile')
  }
  const book = path.join(OUT, 'manifest.json'), manifest = existsSync(book) ? JSON.parse(readFileSync(book, 'utf8')) : {}
  manifest[`play-${id}`] = { title: game.name, poster: { dark: `/media/play-${id}.webp` }, video: `/media/play-${id}.webm` }
  writeFileSync(book, JSON.stringify(manifest, null, 2))
}

if (id === 'table') await table()
else if (step === 'cut') cut()
else { if (existsSync(DIR) && readdirSync(DIR).length) console.log(`  films over what is in ${DIR}`); await film() }
