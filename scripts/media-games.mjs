// How each game of /codex is played to a good moment for its card. Used by
// capture-media.mjs, which films it from there on: the still and the clip come
// out of the same round, and the clip begins with the still.
//
//   GAMES=1 FILTER==codex-galaga node scripts/capture-media.mjs
//
// Time and chance belong to the camera (clockwork below): a frame is 1/60 s
// however long it takes, and Math.random() starts from `seed`, so a round goes
// the same way every time. A new picture of the same game: another seed.
//
//   peek    how the state of a round begins in the built code, after its `{`.
//           The player then gets that state as `s`; without it, `s` starts
//           as {} and keeps what play() writes into it
//   store   what the browser remembers from before: levels, difficulty
//   seed    1 if not said
//   play(s, hand, n)   before every frame n
//             hand.key('ArrowLeft', down) · hand.tap('Space')
//             hand.mouse('move' | 'down' | 'up', x, y)   on the 1600 x 1000 picture
//   ready(s, n)        true: the filming starts with this frame
//   after   so many frames later, 0 if not said
//   still   which of the 150 frames of the clip is the picture on the card
//   rest    real milliseconds a frame waits, for games that think in a worker

import { PICTURES } from '../src/pages/arcade/Nonogram/pictures.js'
import { STAGE_ONLY } from './media-shots.mjs'

const MODE = (slug, mode) => ({ [`codex.${slug}.difficulty`]: JSON.stringify(mode) })

export const GAME_SHOTS = {
  breakout: {
    seed: 8,
    peek: /cfg:\w+,any:/,
    store: { ...MODE('breakout', 'Easy'), 'codex.breakout.levels': JSON.stringify({ open: 20, last: 12, stars: {} }) },
    play: (s, hand, n) => {
      const ball = s.balls.filter((b) => b.vy > 0 && b.y > 250 && b.y < 575).sort((a, b) => b.y - a.y)[0], gift = s.powers.find((q) => q.y > 300)
      const x = ball && (ball.y > 420 || !gift) ? ball.x + 40 * Math.sin(n / 23) : gift ? gift.x : 400 + 150 * Math.sin(n / 40)
      hand.mouse('move', 800 + (x - 400) * 1.54, 900)
      if (n % 40 === 20) { hand.mouse('down', 800 + (x - 400) * 1.54, 900); hand.mouse('up', 800, 900) }
    },
    ready: (s) => s.balls.length > 2 && s.left < 56,
    after: 190,
    still: 51,
  },
  'connect-four': {
    store: MODE('connect-four', 'Easy'),
    rest: 12,
    play: (s, hand) => {
      s.moves ??= [...'3313141453300022'].map(Number)
      const cols = document.querySelector('.cf-cols'), box = cols.getBoundingClientRect(), hole = box.width / 7.6
      if (cols.dataset.wait || !s.moves.length) { s.since = 0; return }
      s.x = (s.x ?? 3) + (s.moves[0] - (s.x ?? 3)) * 0.16
      const at = [box.left + hole * (0.8 + s.x), box.top + hole * 2]
      hand.mouse('move', ...at)
      s.since = (s.since ?? 0) + 1
      if (s.since > 38) { hand.mouse('down', ...at); hand.mouse('up', ...at); s.moves.shift(); s.since = 0 }
    },
    ready: (s) => s.moves.length === 4,
    after: 22,
    still: 106,
  },
  flappy: {
    peek: /cfg:\w+,rand:/,
    play: (s, hand) => {
      const gate = s.gates.find((g) => g.at - s.far + 68 > 112), low = gate ? gate.low - 18 - Math.min(26, (gate.low - gate.top) * 0.14) : 270
      if (!s.time || (s.y + s.vy * 0.016 > low && s.vy > -60)) hand.tap('Space')
    },
    ready: (s) => s.score >= 5,
    still: 92,
  },
  'doodle-jump': {
    peek: /cfg:\w+,rand:/,
    play: (s, hand) => {
      if (!s.time) hand.tap('ArrowRight')
      const peak = s.vy < 0 ? (s.vy * s.vy) / (2 * s.cfg.gravity) : 0
      const near = s.bugs.find((m) => m.alive && Math.abs(m.y - s.y) < 90 && Math.abs(m.x - s.x) < 46 && !(s.vy > 0 && s.y < m.y - 20))
      const next = s.leaves.filter((l) => l.alive && l.type !== 'breakable' && l.y > s.y - peak + 10 && !s.bugs.some((m) => Math.abs(m.x - l.x - 34) < 44 && m.y < l.y + 10 && l.y - m.y < 60)).sort((a, b) => a.y - b.y)[0]
      const way = near ? (near.x > s.x ? -99 : 99) : next ? next.x + 34 - s.x : 0
      hand.key('ArrowLeft', way < -10)
      hand.key('ArrowRight', way > 10)
    },
    ready: (s) => s.score > 440,
    after: 60,
    still: 13,
  },
  galaga: {
    peek: /cfg:\w+,any:/,
    play: (s, hand, n) => {
      if (n === 5) hand.tap('Space')
      const x = s.ship.x, drop = s.drops.find((d) => d.y > 400 && Math.abs(d.x - x) < 26), ram = s.enemies.find((e) => e.state === 'attacking' && e.y > 420 && Math.abs(e.x - x) < 36)
      const aim = s.enemies.filter((e) => e.y > 60).sort((a, b) => (b.state === 'attacking') - (a.state === 'attacking') || Math.abs(a.x - x) - Math.abs(b.x - x))[0], from = drop ?? ram
      const way = from ? (x > from.x === x < 440 || x < 40 ? 99 : -99) : aim ? aim.x - x : 0
      hand.key('ArrowLeft', way < -5)
      hand.key('ArrowRight', way > 5)
      hand.key('Space', Math.abs(way) < 40 && (s.stage < 3 || !s.queue.length || Boolean(ram)))
    },
    ready: (s) => s.stage > 2 && !s.queue.length && s.enemies.length > 24 && s.enemies.length < 36 && s.enemies.filter((e) => e.state === 'attacking').length > 1,
    still: 98,
  },
  // The last rows of the fox, then it gets its colours.
  nonogram: {
    peek: /\.\.\.\w+,name:/,
    store: { ...MODE('nonogram', 'Medium'), 'codex.nonogram.coach': 'done', 'codex.nonogram.seen.Medium': JSON.stringify(PICTURES.Medium.flatMap((p, i) => (p.startsWith('Fox') ? [] : [i]))) },
    play: (s, hand, n) => {
      s.runs ??= [...s.art.matchAll(/[A-Z]+/g)].flatMap(({ index: from, 0: { length } }) => Array.from({ length }, (_, k) => from + k)).reduce((runs, i) => {
        if (runs.at(-1)?.at(-1) === i - 1 && i % s.w) runs.at(-1).push(i)
        else runs.push([i])
        return runs
      }, [])
      if (n % 3) return
      const box = document.querySelector('.ng-field').getBoundingClientRect(), at = (i) => [box.left + ((i % s.w) + 0.5) * box.width / s.w, box.top + (Math.floor(i / s.w) + 0.5) * box.height / s.h]
      if (s.k === undefined && s.runs.length) { hand.mouse('down', ...at(s.runs[0][0])); s.k = 0 } else if (s.k + 1 < s.runs[0]?.length) hand.mouse('move', ...at(s.runs[0][++s.k]))
      else if (s.runs.length) { hand.mouse('up', ...at(s.runs.shift().at(-1))); s.k = undefined }
    },
    ready: (s) => s.runs.length === 10,
    after: 22,
    still: 78,
  },
  'space-invaders': {
    seed: 2,
    peek: /cfg:\w+,any:/,
    play: (s, hand, n) => {
      if (n === 5) hand.tap('Space')
      const x = s.gun.x + 23, bomb = s.bombs.find((b) => b.y > 420 && Math.abs(b.x - x) < 34), aim = s.ufo ?? s.aliens.filter((a) => a.alive).sort((a, b) => b.y - a.y || Math.abs(a.x - x) - Math.abs(b.x - x))[0]
      const way = bomb ? x - bomb.x || 1 : (s.ufo ? s.ufo.x + s.ufo.vx * 55 : (aim?.x ?? 0) + 21) - x
      hand.key('ArrowLeft', way < -5)
      hand.key('ArrowRight', way > 5)
      hand.key('Space', true)
    },
    ready: (s) => {
      const left = s.aliens.filter((a) => a.alive), side = Math.min(...left.map((a) => a.x))
      return s.ufo && Math.abs(s.ufo.x - 400) < 330 && left.length < 44 && side > 90 && side < 200
    },
    still: 4,
  },
}

/** Opens a game, plays it to its good moment and stops the clock there. */
export async function openGame(browser, base, slug) {
  const { seed = 1, store = {}, peek, play, ready, after = 0, rest } = GAME_SHOTS[slug]
  const ctx = await browser.newContext({ viewport: { width: 1600, height: 1000 }, reducedMotion: 'no-preference' })
  try {
    await ctx.addInitScript((kept) => { for (const [k, v] of Object.entries(kept)) localStorage.setItem(k, v) }, { 'sid-theme': 'dark', ...store })
    await ctx.addInitScript(clockwork, seed)
    await ctx.route((url) => url.hostname !== 'localhost' && !/^fonts\.(googleapis|gstatic)\.com$/.test(url.hostname), (r) => r.abort())
    const page = await ctx.newPage()
    page.on('pageerror', (e) => console.warn(`  ! ${e.message}`))
    let found = !peek
    if (peek) await page.route(/\/assets\/.*\.js$/, async (r) => {
      const res = await r.fetch(), code = await res.text(), open = code.replace(new RegExp(`\\{(?=${peek.source})`), ' window.__round={')
      if (open !== code) found = true
      await r.fulfill({ response: res, body: open })
    })
    await page.goto(`${base}/codex/${slug}`, { timeout: 30000 })
    await page.waitForSelector('.game-play > *', { state: 'attached' })
    await page.addStyleTag({ content: STAGE_ONLY })
    await page.evaluate(() => document.fonts.ready)
    await page.waitForTimeout(1500)
    if (!found) throw new Error(`nothing like ${peek} in the code of the page`)
    await page.evaluate((shot) => window.camera.hold(shot), { play: `${play}`, ready: `${ready}`, rest })
    const frames = await page.evaluate(() => window.camera.wind(60 * 240))
    if (!frames) throw new Error(`the good moment never came: ${JSON.stringify(await page.evaluate(() => window.__round), (k, v) => (Array.isArray(v) ? v.length : v))}`)
    await page.evaluate((n) => window.camera.tick(n), after)
    return { page, second: ((frames + after) / 60).toFixed(1) }
  } catch (err) {
    await ctx.close()
    throw err
  }
}

/** Runs before the page's own code: the page's clock follows the real one until hold(), then only tick() moves it. */
export function clockwork(seed) {
  const paint = requestAnimationFrame.bind(window), real = performance.now.bind(performance), day = Date.now(), RealDate = Date
  const later = new Map(), frames = new Map(), known = new WeakSet()
  let now = 0, id = 0, live = true, a = seed
  Math.random = () => {
    a = (a + 0x6D2B79F5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  performance.now = () => now
  window.Date = class extends RealDate { constructor(...when) { super(...(when.length ? when : [day + now])) } static now() { return day + now } }
  window.requestAnimationFrame = (f) => (frames.set(++id, f), id)
  window.cancelAnimationFrame = (n) => frames.delete(n)
  window.setTimeout = (f, ms = 0, ...more) => (later.set(++id, { at: now + Math.max(0, +ms || 0), f, more }), id)
  window.setInterval = (f, ms = 0, ...more) => (later.set(++id, { at: now + ms, every: Math.max(4, ms), f, more }), id)
  window.clearTimeout = window.clearInterval = (n) => later.delete(n)
  // Only a real pointer can be captured; the hands of a player are not.
  const capture = Element.prototype.setPointerCapture
  Element.prototype.setPointerCapture = function (n) { try { capture.call(this, n) } catch { /* a player's hand */ } }

  const run = (to) => {
    const gone = to - now
    now = to
    for (const [n, t] of [...later].sort((x, y) => x[1].at - y[1].at)) {
      if (t.at > now || !later.has(n)) continue
      if (t.every) t.at = now + t.every
      else later.delete(n)
      t.f(...t.more)
    }
    const due = [...frames.values()]
    frames.clear()
    for (const f of due) f(now)
    if (live) return
    for (const x of document.getAnimations()) {
      if (x.timeline !== document.timeline || x.playState === 'finished') continue
      if (!known.has(x)) { known.add(x); x.pause() }
      const end = x.effect.getComputedTiming().endTime, at = (x.currentTime ?? 0) + gone * x.playbackRate
      if (at >= end) x.finish()
      else x.currentTime = at
    }
  }
  const beat = () => { if (live) { run(real()); paint(beat) } }
  paint(beat)

  const held = {}, KEY = { Space: ' ' }
  const hand = {
    key(code, down = true) {
      if (Boolean(held[code]) === down) return
      held[code] = down
      window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, key: KEY[code] ?? code.replace(/^(Key|Digit)/, '').replace(/^[A-Z]$/, (c) => c.toLowerCase()), bubbles: true, cancelable: true }))
    },
    tap(code) { hand.key(code, false); hand.key(code); hand.key(code, false) },
    mouse(what, x, y) {
      const type = `pointer${what}`, on = document.elementFromPoint(x, y) ?? document.body
      on.dispatchEvent(new PointerEvent(type, { clientX: x, clientY: y, pointerId: 1, pointerType: 'mouse', isPrimary: true, button: what === 'move' ? -1 : 0, buttons: what === 'up' ? 0 : 1, bubbles: true, cancelable: true }))
    },
  }
  const door = new MessageChannel()
  const breathe = (ms) => new Promise((go) => { if (ms) { const end = real() + ms, wait = () => (real() < end ? paint(wait) : go()); wait() } else { door.port1.onmessage = go; door.port2.postMessage(0) } })
  let n = 0, play = null, ready = null, rest = 0
  const tick = async () => { play(window.__round ??= {}, hand, n++); run(now + 1000 / 60); await breathe(rest) }
  window.camera = {
    hold(shot) { live = false; play = new Function(`return ${shot.play}`)(); ready = new Function(`return ${shot.ready}`)(); rest = shot.rest ?? 0 },
    async wind(most) { while (n < most) { await tick(); if (ready(window.__round ??= {}, n)) return n } return 0 },
    async tick(frames) { for (let i = 0; i < frames; i++) await tick() },
  }
}
