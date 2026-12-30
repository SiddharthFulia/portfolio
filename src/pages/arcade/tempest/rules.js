// The game itself, without a picture and without React, so that
// scripts/test-tempest.mjs can play it. The tube has LANES lanes around it and
// a depth z from 0, the far end, to 1, the rim. One step() is 1/60 second.
//
//   const s = newRun(cfg)          cfg: DIFFICULTIES.Medium, or a custom one
//   step(s, hands, tell)           hands: { left, right, to, fire, zap }
//                                  to: the lane to slide to, as fast as with the
//                                  keys; zap counts once a press
//   tell(what, …)                  what has just happened, for eyes and ears
export const LANES = 16, LIVES = 3, EXTRA_AT = 20000, RIM = 0.98
export const GOAL = 12 // so many levels are a win; then it goes on
export const PAYS = { flipper: 150, tanker: 100, spiker: 50, fuseball: 250, spike: 5, zap: 100 }

export const DIFFICULTIES = {
  Easy:   { enemySpeed: 0.6, superzapCd: 0.5, beamWidth: 3.5, superzaps: 3 },
  Medium: { enemySpeed: 1.4, superzapCd: 1.0, beamWidth: 2.0, superzaps: 1 },
  Hard:   { enemySpeed: 1.5, superzapCd: 2.0, beamWidth: 1.2, superzaps: 1 },
}
export const CUSTOM_SCHEMA = {
  enemySpeed:  { label: 'Enemy speed',    min: 0.4, max: 2.0, step: 0.1, default: 1.4 },
  superzapCd:  { label: 'Zap cooldown',   min: 0.2, max: 3.0, step: 0.1, default: 1.0 },
  beamWidth:   { label: 'Beam width',     min: 1.0, max: 5.0, step: 0.1, default: 2.0 },
  superzaps:   { label: 'Superzappers',   min: 0,   max: 5,   step: 1,   default: 1 },
}

const DT = 1 / 60, SLIDE = 6 * DT
export const lap = (n) => ((n % LANES) + LANES) % LANES
// The short way round from b to a.
export const apart = (a, b) => { const d = lap(a - b); return d > LANES / 2 ? d - LANES : d }
export const laneOf = (s) => Math.floor(s.at + 0.5) % LANES
export const toGo = (s) => Math.max(0, s.goal - s.kills)

export function newRun(cfg, any = Math.random) {
  return { cfg, any, at: 0, enemies: [], shots: [], spikes: new Map(), score: 0, lives: LIVES, level: 1, zaps: cfg.superzaps, zapWait: 0, spawnIn: 0, goal: 15, kills: 0, reload: 0, wait: 0, extra: false, over: false, won: false, held: false, fired: 0, hits: 0 }
}

const flipper = (lane, z, dir) => ({ kind: 'flipper', lane, z, vz: 0.003, flip: 0, dir })
function spawn(s) {
  const { any, level } = s, r = any(), one = (kind, vz) => ({ kind, lane: Math.floor(any() * LANES), z: 0.02, vz })
  if (level >= 4 && r < 0.12) return { ...one('fuseball', 0.003), wobble: 0 }
  if (level >= 3 && r < 0.28) return { ...one('spiker', 0.0022 + level * 0.00018), spiking: true }
  if (level >= 2 && r < 0.42) return one('tanker', 0.0012 + level * 0.0001)
  return { ...one('flipper', 0.0018 + level * 0.00015), flip: 0, dir: any() < 0.5 ? -1 : 1 }
}
const split = (s, e, z) => s.enemies.push(flipper(e.lane, z, 1), flipper((e.lane + 1) % LANES, z, -1))

function lose(s, tell, why) {
  s.lives--
  s.why = why
  tell('lose', why)
  if (s.lives <= 0) { s.over = true; return }
  s.enemies.length = s.shots.length = 0
  s.spikes.clear()
  s.wait = 40
}

function zap(s, tell) {
  if (s.zaps <= 0 || s.zapWait > 0) return
  s.zapWait = s.cfg.superzapCd
  s.zaps--
  s.score += PAYS.zap * s.enemies.length
  tell('zap', s.enemies)
  s.enemies = []
}

function shots(s, tell) {
  for (const b of s.shots) b.z -= 0.03
  s.shots = s.shots.filter((b) => b.z > 0)
  for (const spike of s.spikes.values()) spike.z = Math.min(spike.z + 0.002, 0.9)
  for (const b of s.shots) {
    const e = s.enemies.find((o) => o.lane === b.lane && Math.abs(o.z - b.z) < 0.025 * s.cfg.beamWidth + 0.01 && !o.dead)
    if (!e) continue
    e.dead = b.dead = true
    s.score += PAYS[e.kind]
    s.kills++
    s.hits++
    if (e.kind === 'tanker') split(s, e, e.z)
    tell('hit', e, PAYS[e.kind])
  }
  for (const b of s.shots) {
    const spike = s.spikes.get(b.lane)
    if (!spike || b.z > spike.z + 0.02) continue
    spike.z = Math.max(0, spike.z - 0.08)
    if (spike.z <= 0.01) s.spikes.delete(b.lane)
    b.dead = true
    s.score += PAYS.spike
    tell('spike', b.lane, spike.z)
  }
  s.enemies = s.enemies.filter((e) => !e.dead)
  s.shots = s.shots.filter((b) => !b.dead)
}

function climb(s, tell) {
  const { any, cfg, level } = s
  for (const e of s.enemies) {
    if (e.kind === 'flipper') {
      e.z += (e.vz + level * 0.00005) * cfg.enemySpeed
      e.flip += DT
      if (e.flip > 1.2) {
        e.flip = 0
        const from = e.lane
        e.lane = lap(e.lane + e.dir)
        if (any() < 0.3) e.dir *= -1
        tell('flips', e, from)
      }
    } else if (e.kind === 'tanker') e.z += e.vz * cfg.enemySpeed
    else if (e.kind === 'spiker') {
      e.z += e.vz * cfg.enemySpeed
      if (e.spiking && !s.spikes.has(e.lane)) s.spikes.set(e.lane, { z: 0 })
      if (e.z > 0.7) e.spiking = false
    } else {
      e.wobble += DT
      e.z += e.vz * (0.5 + Math.abs(Math.sin(e.wobble * 3)) * 0.8) * cfg.enemySpeed
      if (any() < 0.02) { const from = e.lane; e.lane = lap(e.lane + (any() < 0.5 ? -1 : 1)); tell('flips', e, from) }
    }
    if (e.z < RIM) continue
    e.dead = true
    if (e.kind === 'tanker') { split(s, e, 0.96); tell('splits', e) } else if (e.kind !== 'spiker' && Math.abs(apart(e.lane, s.at)) < 0.7) { lose(s, tell, e.kind); if (s.over) break } else tell('gone', e)
  }
  s.enemies = s.enemies.filter((e) => !e.dead)
}

export function step(s, hands, tell) {
  if (hands.zap && !s.held) zap(s, tell)
  s.held = hands.zap
  if (s.wait > 0) { s.wait--; return }
  s.reload = Math.max(0, s.reload - 1)
  if (hands.fire && !s.reload) { s.shots.push({ lane: laneOf(s), z: 0.98 }); s.reload = 6; s.fired++; tell('shoot') }
  s.zapWait = Math.max(0, s.zapWait - DT)
  if (hands.to !== null) s.at = lap(s.at + Math.max(-SLIDE, Math.min(SLIDE, apart(hands.to, s.at))))
  else {
    if (hands.left) s.at = (s.at - SLIDE + LANES) % LANES
    if (hands.right) s.at = (s.at + SLIDE) % LANES
  }

  shots(s, tell)
  if (!s.extra && s.score >= EXTRA_AT) { s.extra = true; s.lives++; tell('extra') }
  climb(s, tell)
  if (!s.over && s.spikes.get(laneOf(s))?.z > 0.85) lose(s, tell, 'spike')

  s.spawnIn -= DT
  if (s.spawnIn <= 0 && s.enemies.length < 6 + s.level && s.kills < s.goal) {
    const e = spawn(s)
    s.enemies.push(e)
    s.spawnIn = Math.max(0.5, 2.0 - s.level * 0.12)
    tell('comes', e)
  }
  if (s.kills >= s.goal && !s.enemies.length) {
    s.level++
    s.zaps++
    s.kills = 0
    s.goal = 15 + s.level * 3
    s.spikes.clear()
    s.wait = 60
    if (s.level > GOAL) s.won = true
    tell('level')
  }
  if (s.over) tell('over')
}
