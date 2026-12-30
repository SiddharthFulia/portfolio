// The rules of the mine, without a picture.
//
//   newMine(gold)   opened(raw, cfg, now) → mine with `away`, the gold mined while one was gone
//   perSecond(mine)   perSwing(mine)   costOf(tier, owned, growth)
//   swing(mine) → gold   buy(mine, id, cfg) → price or 0   tick(mine, dt)
//   gainNow(mine, cfg)   gainAt(mine, cfg)   prestige(mine, cfg) → gain or 0
//   reached(mine, now) → the achievements that are new     fmt(n)   rate(n)
export const TIERS = [
  { id: 'wooden', name: 'Wooden Pickaxe', short: 'Wooden', base: 15, cps: 0.1 },
  { id: 'stone', name: 'Stone Pickaxe', short: 'Stone', base: 100, cps: 1 },
  { id: 'iron', name: 'Iron Pickaxe', short: 'Iron', base: 1100, cps: 8 },
  { id: 'gold', name: 'Gold Pickaxe', short: 'Gold', base: 12000, cps: 47 },
  { id: 'diamond', name: 'Diamond Pickaxe', short: 'Diamond', base: 130000, cps: 260 },
  { id: 'shaft-1', name: 'Small Shaft Crew', short: 'Small crew', base: 1.4e6, cps: 1400 },
  { id: 'shaft-2', name: 'Big Shaft Crew', short: 'Big crew', base: 20e6, cps: 7800 },
  { id: 'shaft-3', name: 'Mining Rig', short: 'Rig', base: 330e6, cps: 44000 },
  { id: 'drill', name: 'Auto-Drill', short: 'Drill', base: 5.1e9, cps: 260000 },
  { id: 'quarry', name: 'Quarry', short: 'Quarry', base: 75e9, cps: 1.6e6 },
  { id: 'refinery', name: 'Refinery', short: 'Refinery', base: 1e12, cps: 10e6 },
  { id: 'core', name: 'Planetary Core', short: 'Core', base: 14e12, cps: 65e6 },
]
export const ACHIEVEMENTS = [
  { id: 'first-swing', name: 'First Swing', desc: 'Strike the rock once', check: (s) => s.totalClicks >= 1 },
  { id: 'first-pickaxe', name: 'Iron Grip', desc: 'Buy something', check: (s) => s.totalBought >= 1 },
  { id: 'thousand', name: 'Making Bank', desc: 'Mine 1,000 gold in all', check: (s) => s.totalEarned >= 1e3 },
  { id: 'million', name: 'Millionaire', desc: 'Mine 1 million in all', check: (s) => s.totalEarned >= 1e6 },
  { id: 'billion', name: 'Billionaire', desc: 'Mine 1 billion in all', check: (s) => s.totalEarned >= 1e9 },
  { id: 'first-prestige', name: 'Reset & Rise', desc: 'Prestige once', check: (s) => s.prestiges >= 1 },
  { id: 'auto-100', name: 'Automation', desc: '100 gold a second', check: (s) => perSecond(s) >= 100 },
  { id: 'auto-1m', name: 'Industrial', desc: '1 million a second', check: (s) => perSecond(s) >= 1e6 },
  { id: 'all-tiers', name: 'Completionist', desc: 'Own every tool at least once', check: (s) => TIERS.every((t) => (s.owned[t.id] || 0) >= 1) },
]

export const newMine = (gold) => ({ gold, totalEarned: 0, totalClicks: 0, totalBought: 0, owned: {}, prestigeMult: 1, prestiges: 0, unlocked: {} })
export const perSecond = (m) => TIERS.reduce((n, t) => n + (m.owned[t.id] || 0) * t.cps, 0) * m.prestigeMult
export const perSwing = (m) => Math.max(1, m.prestigeMult)
export const costOf = (tier, owned, growth) => Math.ceil(tier.base * growth ** owned)

export function opened(raw, cfg, now) {
  const number = (v, or = 0) => (Number.isFinite(v) ? v : or), object = (v) => (v && typeof v === 'object' ? v : {})
  const mine = { gold: number(raw.gold), totalEarned: number(raw.totalEarned), totalClicks: number(raw.totalClicks), totalBought: number(raw.totalBought), owned: { ...object(raw.owned) }, prestigeMult: number(raw.prestigeMult) || 1, prestiges: number(raw.prestiges), unlocked: { ...object(raw.unlocked) } }
  const gone = Math.min(cfg.offlineCap * 3600, Math.max(0, now - (raw.lastTs || now)) / 1000), away = perSecond(mine) * gone
  mine.gold += away; mine.totalEarned += away
  return { mine, away, gone }
}
const earn = (m, gold) => { m.gold += gold; m.totalEarned += gold; return gold }
export const tick = (m, dt) => earn(m, perSecond(m) * dt)
export const swing = (m) => { m.totalClicks += 1; return earn(m, perSwing(m)) }
export function buy(m, id, cfg) {
  const have = m.owned[id] || 0, cost = costOf(TIERS.find((t) => t.id === id), have, cfg.costMult)
  if (m.gold < cost) return 0
  m.gold -= cost; m.owned = { ...m.owned, [id]: have + 1 }; m.totalBought += 1
  return cost
}
// What was mined in all stays, so what earlier prestiges paid out comes off.
export const gainNow = (m, cfg) => Math.max(0, Math.floor(Math.sqrt(m.totalEarned / 10 ** cfg.prestigeThreshold)) - (m.prestigeMult - 1))
export const gainAt = (m, cfg) => Math.max(1, m.prestigeMult) ** 2 * 10 ** cfg.prestigeThreshold
export function prestige(m, cfg) {
  const gain = gainNow(m, cfg)
  if (gain < 1) return 0
  Object.assign(m, { prestigeMult: m.prestigeMult + gain, prestiges: m.prestiges + 1, gold: 0, owned: {}, totalBought: 0, totalClicks: 0 })
  return gain
}
export function reached(m, now) {
  const fresh = ACHIEVEMENTS.filter((a) => !m.unlocked[a.id] && a.check(m))
  if (fresh.length) m.unlocked = { ...m.unlocked, ...Object.fromEntries(fresh.map((a) => [a.id, now])) }
  return fresh
}

const UNITS = ['K', 'M', 'B', 'T', 'Q', 'Qi', 'Sx', 'Sp']
export function fmt(n) {
  if (!isFinite(n)) return '∞'
  if (n < 1000) return Math.floor(n).toString()
  let u = -1
  while (n >= 1000 && u < UNITS.length - 1) { n /= 1000; u += 1 }
  return `${n.toFixed(n < 10 ? 2 : n < 100 ? 1 : 0)}${UNITS[u]}`
}
export const rate = (n) => (n < 10 && n % 1 ? n.toFixed(1) : fmt(n))
export const spell = (s) => (s < 60 ? `${Math.max(1, Math.ceil(s))} s` : s < 3600 ? `${Math.ceil(s / 60)} min` : s < 86400 * 2 ? `${Math.ceil(s / 3600)} h` : s < 86400 * 400 ? `${Math.ceil(s / 86400)} days` : null)
