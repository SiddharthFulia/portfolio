// How a stone ends: it crumbles. Pieces go on the way it had, dust stays
// behind; nothing burns out here. Ships leave their plates.
import { put } from '../../../components/arcade/sprite'
import { drawShard } from './art.js'
import { KINDS } from './stone.js'

const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
const PIECES = 130, CLOUDS = 46, any = (a) => (Math.random() - 0.5) * 2 * a
export default function makeDebris() {
  const bits = [], clouds = []
  const go = (list, n) => {
    for (let i = list.length - 1; i >= 0; i--) { const b = list[i]; b.t += n; b.x += b.vx * n; b.y += b.vy * n; b.turn += b.spin * n; if (b.t > b.life) { list[i] = list[list.length - 1]; list.pop() } }
  }
  return {
    get busy() { return bits.length > 0 || clouds.length > 0 },
    clear() { bits.length = clouds.length = 0 },
    piece(x, y, k, vx, vy, more) { if (bits.length < PIECES && !calm.matches) bits.push({ x, y, k, vx, vy, turn: any(3), spin: any(0.14), t: 0, life: 50 + Math.random() * 46, kind: Math.floor(Math.random() * KINDS), ...more }) },
    cloud(x, y, r, vx = 0, vy = 0, life = 60) { if (clouds.length < CLOUDS) clouds.push({ x, y, r, vx, vy, turn: any(3), spin: any(0.01), t: 0, life }) },
    move(n) { go(bits, n); go(clouds, n) },
    draw(ctx, art, stones) {
      for (const c of clouds) { const t = c.t / c.life, k = (c.r / 26) * (0.45 + 0.75 * (1 - (1 - t) ** 3)); ctx.save(); ctx.globalAlpha = (1 - t) ** 1.4; ctx.translate(c.x, c.y); ctx.rotate(c.turn); ctx.scale(k, k); put(ctx, art.dust, 0, 0); ctx.restore() }
      for (const b of bits) { ctx.globalAlpha = Math.min(1, (1 - b.t / b.life) * 2.4); if (b.shard) drawShard(ctx, b.shard, b.x, b.y, b.turn, b.k); else stones.draw(ctx, 1, b.kind, b.x, b.y, b.turn, b.k) }
      ctx.globalAlpha = 1
    },
  }
}
