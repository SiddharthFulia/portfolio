// The concert in motion: discs of light fall through the beams onto the drums,
// exactly when the band plays their note. One clock runs the picture, the band
// and the judging of the hits.
import fillCanvas from '../../../components/arcade/fillCanvas'
import { pick } from '../../../components/arcade/scenery'
import * as music from './music'
import { KEYS, TRAVEL, accuracy, fitTrack, hitsOf, newRun, pass, tap, times } from './rules'
import {
  HEAD, LANES, drawFilm, laneAt, layStage, paintBeam, paintCrowd, paintDrum, paintBoxes, paintGrid, paintNote, paintPool, paintSign, paintStage, paintText, speakers,
} from './stage'

const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
const SAY = { perfect: ['Perfect', '#fff3b8'], great: ['Great', '#b9ffd9'], good: ['Good', '#c4dcff'], miss: ['Missed', '#ff9c9c'] }
const AHEAD = 140 // ms of music that is already on its way

export default function makeBoard(canvas, host) {
  const ctx = canvas.getContext('2d')
  let lay = null, k = 1, raf = 0, art = null, look = '', mode = 'ready'
  let track = null, run = null, band = null, startAt = 0, stoppedAt = 0, heard = 0, idle = 0, wonAt = 0
  let hits = [], down = [], flying = [], said = null, told = ''

  // ── Pictures that stay ──
  const paint = () => {
    const { track: t, cfg, keyed } = host.current
    look = `${t.id}/${cfg.laneCount}/${keyed}/${canvas.width}x${canvas.height}`
    lay = layStage(canvas.clientWidth, canvas.clientHeight, cfg.laneCount)
    const each = lay.lanes.map((_, i) => i)
    art = {
      stage: paintStage(lay, k, t.id), grid: paintGrid(lay, k), boxes: speakers(lay).length ? paintBoxes(lay, k) : null, rows: [0, 1].map((r) => paintCrowd(lay, k, r, t.id)),
      drums: each.map((i) => paintDrum(lay, k, i, keyed ? KEYS[i].toUpperCase() : '')), beams: each.map((i) => paintBeam(lay, k, i)), notes: each.map((i) => paintNote(lay, k, i)), pools: each.map((i) => paintPool(lay, k, i)), sign: paintSign(lay, k, t.name), words: new Map(),
    }
  }
  const stop = fillCanvas(canvas, (w, h, sharp) => { k = sharp; if (raf) { paint(); draw(at()) } })

  // ── The game ──
  const at = () => (mode === 'playing' ? performance.now() - startAt : stoppedAt)
  const set = (m) => { if (m !== mode) { mode = m; host.current.onMode(m) } }
  const tell = () => {
    const n = run ? { score: run.score, combo: run.combo, times: times(run), hits: hitsOf(run) } : { score: 0, combo: 0, times: 1, hits: 0 }
    const key = `${n.score}/${n.combo}`
    if (key !== told) { told = key; host.current.onCount(n) }
  }
  function begin() {
    track = fitTrack(host.current.track, host.current.cfg)
    run = newRun(track, host.current.cfg)
    band = music.compose(track)
    startAt = performance.now()
    heard = 0
    hits = []; down = []; flying = []; said = null; wonAt = 0
    set('playing')
    tell()
  }
  function judge({ note, judge: how, pts }) {
    const now = performance.now()
    said = { how, lane: note.lane, at: now, pts }
    if (how === 'miss') { music.lost(); return }
    hits[note.lane] = { at: now, power: how === 'perfect' ? 1 : how === 'great' ? 0.8 : 0.55 }
    if (!calm.matches) for (let i = 0; i < (how === 'perfect' ? 14 : how === 'great' ? 8 : 4); i++) flying.push({ lane: note.lane, at: now, vx: (Math.random() - 0.5) * 1.9, vy: -0.6 - Math.random() * 1.5, r: 0.012 + Math.random() * 0.022 })
  }
  function hit(lane) {
    if (mode !== 'playing') return
    down[lane] = performance.now()
    const got = tap(run, lane, at())
    if (!got) { music.empty(); return }
    if (got.judge !== 'miss') band.tune(got.note, got.judge)
    judge(got)
    if (!wonAt && hitsOf(run) >= run.goal) { wonAt = performance.now(); music.cheer() }
    tell()
  }
  function toReady() {
    run = null
    track = null
    stoppedAt = 0
    flying = []; hits = []; said = null; wonAt = 0
    set('ready')
    tell()
  }
  const pause = () => {
    if (mode === 'playing') { stoppedAt = at(); set('paused') } else if (mode === 'paused') {
      // On again from the last half beat, so the band and the notes stay together.
      const half = 30000 / track.bpm, from = Math.floor(stoppedAt / half) * half
      startAt = performance.now() - from
      heard = from
      set('playing')
    }
  }

  // ── Picture ──
  function draw(t) {
    if (!art) return
    const now = performance.now(), still = calm.matches, live = mode === 'playing', bpm = track?.bpm ?? host.current.track.bpm
    const beat = (live || mode === 'paused' ? t : idle) / (60000 / bpm), push = live ? band.push(t) : 0, { r, line, lanes, h, w } = lay
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1
    ctx.drawImage(art.stage, 0, 0)
    ctx.setTransform(k, 0, 0, k, 0, 0)
    drawFilm(ctx, lay, host.current.track.id, { beat, push: still ? 0 : push, t: live || mode === 'paused' ? t : idle, still, k })
    ctx.drawImage(art.grid, lay.wall.x, lay.wall.y, lay.wall.w, lay.wall.h)
    if (art.boxes) { ctx.drawImage(art.boxes, 0, 0, w, h); cones(still ? 0 : push) }
    // Beams: they wait half lit, and flare up with a hit.
    ctx.globalCompositeOperation = 'screen'
    lanes.forEach((x, i) => {
      const flare = hits[i] ? Math.exp(-(now - hits[i].at) / 190) * hits[i].power : 0, b = art.beams[i], pool = art.pools[i]
      ctx.globalAlpha = Math.min(1, 0.42 + (still ? 0 : flare * 0.58))
      ctx.drawImage(b.pic, x - b.w / 2, lay.top + Math.min(r * 0.29, h * 0.027), b.w, b.h)
      ctx.drawImage(pool.pic, x - pool.w / 2, line + lay.tall + r * 0.3 - pool.h / 2, pool.w, pool.h)
    })
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1
    row(now)
    lanes.forEach((x, i) => drum(x, i, now, still))
    if (run) notes(t)
    sparks(now)
    word(now, still)
    if (wonAt && !still) paper((now - wonAt) / 1000)
    crowd(beat, still)
    title(t)
  }
  const drum = (x, i, now, still) => {
    const d = art.drums[i], { r, line } = lay, age = hits[i] ? now - hits[i].at : 9999, dip = still ? 0 : Math.exp(-age / 60) * r * 0.05 * (hits[i]?.power ?? 0), held = down[i] ? Math.exp(-(now - down[i]) / 90) : 0
    ctx.drawImage(d.pic, x + d.dx, line + d.dy + dip, d.w, d.h)
    ctx.save(); ctx.translate(x, line + dip); ctx.scale(1, HEAD)
    const hue = LANES[i].join(','), glow = Math.max(held * 0.35, Math.exp(-age / 200) * (hits[i]?.power ?? 0))
    if (glow > 0.02) { const l = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 0.95); l.addColorStop(0, `rgba(255,255,255,${glow})`); l.addColorStop(0.5, `rgba(${hue},${glow * 0.9})`); l.addColorStop(1, `rgba(${hue},${glow * 0.35})`); ctx.fillStyle = l; ctx.beginPath(); ctx.arc(0, 0, r * 0.95, 0, 7); ctx.fill() }
    if (age < 420 && !still) for (let q = 0; q < 2; q++) { const v = Math.max(0, age / 420 - q * 0.18); ctx.strokeStyle = `rgba(${hue},${(1 - v) * 0.8})`; ctx.lineWidth = r * 0.06 * (1 - v); ctx.beginPath(); ctx.arc(0, 0, r * (0.2 + v * 0.74), 0, 7); ctx.stroke() }
    ctx.restore()
  }
  const notes = (t) => {
    const { line, top, lanes, r } = lay, lamp = Math.min(r * 0.4, lay.h * 0.038) / (r * 0.86)
    for (let i = run.notes.length - 1; i >= 0; i--) {
      const n = run.notes[i]
      if (n.judge || n.t - t > TRAVEL || t - n.t > 400) continue
      const p = Math.min(1, 1 - (n.t - t) / TRAVEL), late = Math.max(0, t - n.t), s = lamp + (1 - lamp) * Math.min(1, 0.12 + p * 0.98), a = art.notes[n.lane], y = top + (line - top) * p
      ctx.globalAlpha = (0.35 + Math.min(1, p * 3) * 0.65) * (1 - Math.min(0.72, late / 240))
      ctx.drawImage(a.pic, lanes[n.lane] - (a.w * s) / 2, y + a.dy * s, a.w * s, a.h * s)
    }
    ctx.globalAlpha = 1
  }
  const sparks = (now) => {
    flying = flying.filter((f) => now - f.at < 620)
    for (const f of flying) {
      const s = (now - f.at) / 1000, x = lay.lanes[f.lane] + f.vx * s * lay.r * 2.4, y = lay.line + (f.vy * s + 2.1 * s * s) * lay.r * 2.4
      ctx.globalAlpha = 1 - s / 0.62; ctx.fillStyle = `rgb(${LANES[f.lane].map((v) => Math.round(v + (255 - v) * 0.55)).join(',')})`; ctx.beginPath(); ctx.arc(x, y, f.r * lay.r * 2, 0, 7); ctx.fill()
    }
    ctx.globalAlpha = 1
  }
  const text = (s, x, y, size, color, a = 1, grow = 1) => {
    const key = `${s}/${color}/${Math.round(size)}`
    if (!art.words.has(key)) { if (art.words.size > 80) art.words.clear(); art.words.set(key, paintText(String(s), size, color, k)) }
    const p = art.words.get(key)
    ctx.globalAlpha = a; ctx.drawImage(p.pic, x - (p.w * grow) / 2, y - (p.h * grow) / 2, p.w * grow, p.h * grow); ctx.globalAlpha = 1
  }
  const word = (now, still) => {
    if (!said || now - said.at > 620) return
    const v = (now - said.at) / 620, size = Math.max(15, Math.min(lay.r * 0.42, 34)), [s, color] = SAY[said.how]
    text(s, lay.lanes[said.lane], lay.line - lay.r * (0.72 + (still ? 0 : v * 0.35)), size, color, v > 0.6 ? (1 - v) / 0.4 : 1, still ? 1 : 1 + 0.25 * Math.max(0, 1 - v * 6))
  }
  // The run of hits stands large on the wall.
  const row = (now) => {
    if (!run || run.combo < 4) return
    const { wall } = lay, size = Math.min(wall.h * 0.3, wall.w * 0.16), jump = calm.matches || !said ? 1 : 1 + 0.09 * Math.exp(-(now - said.at) / 70), n = times(run)
    text(run.combo, lay.w / 2, wall.y + wall.h * 0.3, size, '#ffffff', 0.94, jump)
    text(n > 1 ? `in a row, points ×${n}` : 'in a row', lay.w / 2, wall.y + wall.h * 0.3 + size * 0.68, Math.max(14, size * 0.24), n > 1 ? '#ffe08a' : '#e4e6f4', 0.94)
  }
  const cones = (push) => {
    for (const { x, y, b } of speakers(lay)) {
      const R = b * 0.36, cone = ctx.createRadialGradient(x, y, 0, x, y, R)
      cone.addColorStop(0, '#0d0d12'); cone.addColorStop(0.55 + push * 0.12, '#3a3b45'); cone.addColorStop(0.86, '#16161c'); cone.addColorStop(1, '#30313a')
      ctx.fillStyle = cone; ctx.beginPath(); ctx.arc(x, y, R, 0, 7); ctx.fill()
      ctx.strokeStyle = `rgba(255,255,255,${0.1 + push * 0.16})`; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x, y, R * (0.84 + push * 0.05), 0, 7); ctx.stroke()
      const cap = ctx.createRadialGradient(x - R * 0.1, y - R * 0.12, 0, x, y, R * (0.34 + push * 0.06)); cap.addColorStop(0, '#8d909d'); cap.addColorStop(1, '#1b1b22'); ctx.fillStyle = cap; ctx.beginPath(); ctx.arc(x, y, R * (0.32 + push * 0.06), 0, 7); ctx.fill()
    }
  }
  // The song is won: paper in the colours of the drums comes down once.
  const paper = (s) => {
    if (s > 6) return
    const size = Math.max(6, lay.r * 0.13)
    for (let i = 0; i < 60; i++) {
      const y = lay.top + (s - pick(i) * 1.6) * lay.h * (0.2 + pick(i + 60) * 0.16)
      if (y < lay.top || y > lay.h) continue
      ctx.save(); ctx.translate(pick(i + 120) * lay.w + Math.sin(s * 2 + i) * size * 1.6, y); ctx.rotate(s * (1 + pick(i) * 2) + i); ctx.scale(1, 0.25 + 0.75 * Math.abs(Math.sin(s * 3 + i)))
      ctx.globalAlpha = Math.min(1, 6 - s); ctx.fillStyle = `rgb(${LANES[i % LANES.length].join(',')})`; ctx.fillRect(-size / 2, -size * 0.32, size, size * 0.64)
      ctx.restore()
    }
    ctx.globalAlpha = 1
  }
  const crowd = (beat, still) => art.rows.forEach((c, i) => {
    const v = (beat + i * 0.5) % 1, up = still || mode === 'ready' ? 0 : Math.abs(Math.sin(v * Math.PI)) * c.s * 0.34
    ctx.drawImage(c.pic, -c.s * (1.2 + pick(i) * 1.4), lay.h - c.h * (i ? 0.56 : 0.72) - up, c.w, c.h)
  })
  const title = (t) => {
    const { pic, x, y, w, h, bar } = art.sign
    ctx.drawImage(pic, x, y, w, h)
    if (run) { ctx.fillStyle = '#ffd98a'; ctx.fillRect(x + bar[0], y + bar[1], bar[2] * Math.min(1, t / track.duration), bar[3]) }
  }

  // ── Clock ──
  let last = 0
  const frame = (stamp) => {
    raf = requestAnimationFrame(frame)
    const gone = Math.min(100, stamp - last), { track: t, cfg, keyed } = host.current
    last = stamp
    if (look !== `${t.id}/${cfg.laneCount}/${keyed}/${canvas.width}x${canvas.height}`) paint()
    if (mode === 'paused') return
    if (mode === 'playing') {
      const now = at()
      if (now + AHEAD > heard) { band.play(heard, now + AHEAD, now); heard = now + AHEAD }
      const lost = pass(run, now)
      if (lost.length) { lost.forEach(judge); tell() }
      if (now > track.duration) {
        stoppedAt = track.duration
        host.current.onEnd({ score: run.score, counts: { ...run.counts }, most: run.most, accuracy: accuracy(run), hits: hitsOf(run), goal: run.goal, all: run.notes.length })
        if (wonAt) { music.cheer(); music.bravo(track.root) }
        set('over')
      }
    } else if (!calm.matches) idle += gone * 0.5
    draw(at())
  }
  const press = (e) => { if (e.button) return; e.preventDefault(); const r = canvas.getBoundingClientRect(); hit(laneAt(lay, ((e.clientX - r.left) / r.width) * lay.w)) }
  const hide = () => { if (document.hidden && mode === 'playing') pause() }
  canvas.addEventListener('pointerdown', press)
  document.addEventListener('visibilitychange', hide)
  raf = requestAnimationFrame((stamp) => { last = stamp; paint(); frame(stamp) })
  document.fonts?.ready.then(() => { look = '' })

  return {
    begin, pause, toReady,
    press(key) { const i = KEYS.indexOf(key); if (i >= 0 && i < host.current.cfg.laneCount) hit(i) },
    close() { cancelAnimationFrame(raf); stop(); canvas.removeEventListener('pointerdown', press); document.removeEventListener('visibilitychange', hide) },
  }
}
