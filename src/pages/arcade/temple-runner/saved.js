// What stays in this browser: the best distance and what missions have earned.
import { MAX_SPEED_BONUS } from './rules'

const BEST = 'arcade.temple.best', EARNED = 'arcade.temple.upgrades'

export const readBest = () => { try { return parseInt(localStorage.getItem(BEST) || '0', 10) || 0 } catch { return 0 } }
export const writeBest = (v) => { try { localStorage.setItem(BEST, String(v)) } catch { /* private mode */ } }

// { speedBonus, gems }: `gems` counts missions, its name is from the first version.
export const readEarned = () => {
  try {
    const up = JSON.parse(localStorage.getItem(EARNED) || '{}') || {}
    return { ...up, speedBonus: Math.min(MAX_SPEED_BONUS, up.speedBonus || 0) }
  } catch { return {} }
}
export const earn = () => {
  const up = readEarned()
  up.speedBonus = Math.min(MAX_SPEED_BONUS, (up.speedBonus || 0) + 0.02)
  up.gems = (up.gems || 0) + 1
  try { localStorage.setItem(EARNED, JSON.stringify(up)) } catch { /* private mode */ }
  return up
}
