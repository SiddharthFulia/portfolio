// The worker of Sokoban: yellow helmet, orange vest, blue trousers. One tile is
// 100 units; the feet stand on y 88 of the tile, the helmet looks over its edge.
//
//   drawWorker(ctx, x, y, { way, stride, push, breath })
//     stride   0 to 1 through two steps, null when they stand still
//     push     0 to 1: how much they lean into a crate
const slab = (g, x, y, w, h, r = 0) => { g.beginPath(); g.roundRect(x, y, w, h, r) }
const SKIN = '#eab68d', VEST = '#ff7a24', SILVER = '#f3f6f4', TROUSERS = '#35558c', BOOT = '#2a2019', HELMET = '#ffc61f', GLOVE = '#f6efe0', INK = 'rgba(30,14,6,0.6)'
const limb = (g, x0, y0, x1, y1, wide, color) => { g.strokeStyle = INK; g.lineWidth = wide + 2.6; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.strokeStyle = color; g.lineWidth = wide; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke() }
const ball = (g, x, y, r, color) => { g.fillStyle = INK; g.beginPath(); g.arc(x, y, r + 1.3, 0, 7); g.fill(); g.fillStyle = color; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill() }

export function drawWorker(g, x, y, { way = 'down', stride = null, push = 0, breath = 0 }) {
  const step = stride === null ? 0 : Math.sin(stride * Math.PI * 2), lift = stride === null ? 0 : Math.abs(step), side = way === 'left' || way === 'right', bob = -lift * 2.6 + breath * 0.9
  g.save(); g.translate(x + 50, y + 88); g.lineCap = 'round'; g.lineJoin = 'round'
  g.fillStyle = 'rgba(4,4,12,0.3)'; g.beginPath(); g.ellipse(5, 2, 27, 9, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(4,4,12,0.34)'; g.beginPath(); g.ellipse(2, 1, 19, 6, 0, 0, 7); g.fill()
  if (way === 'left') g.scale(-1, 1)
  if (side) profile(g, step, push, bob); else upright(g, step, push, bob, way === 'up')
  g.restore()
}

// To the right.
function profile(g, step, push, bob) {
  const lean = push * 0.3, far = step * 12
  const boot = (x, up) => { g.fillStyle = INK; slab(g, x - 8, -9.4 - up, 21, 11, 5); g.fill(); g.fillStyle = BOOT; slab(g, x - 7, -8.4 - up, 19, 9, 4); g.fill() }
  limb(g, -2, -27 + bob, -far - push * 5, -7, 11, '#2b4674'); boot(-far - push * 5, Math.max(0, -step) * 3)
  g.save(); g.translate(0, -24 + bob); g.rotate(lean)
  limb(g, 2, -24, 13 + push * 14 - step * 9 * (1 - push), -11 - push * 10, 8, '#d9601a') // the arm behind
  g.restore()
  limb(g, 2, -27 + bob, far + push * 3, -7, 11, TROUSERS); boot(far + push * 3, Math.max(0, step) * 3)
  g.save(); g.translate(0, -24 + bob); g.rotate(lean)
  g.fillStyle = INK; slab(g, -14.3, -33.3, 29, 38.6, 11); g.fill(); g.fillStyle = VEST; slab(g, -13, -32, 26.4, 36, 10); g.fill()
  g.save(); g.clip(); g.fillStyle = 'rgba(120,34,0,0.3)'; g.fillRect(-13, -32, 7, 40); g.fillStyle = 'rgba(255,236,206,0.3)'; g.fillRect(6, -32, 5, 40); g.fillStyle = SILVER; g.fillRect(-13, -13.4, 28, 5); g.fillStyle = TROUSERS; g.fillRect(-13, -2.4, 28, 8); g.restore()
  head(g, 3, -44, 'side')
  const hx = 11 + push * 18 + step * 10 * (1 - push), hy = -8 - push * 13; limb(g, -1, -24, hx, hy, 8.6, '#ff8c3e'); ball(g, hx + 2, hy, 5.4, GLOVE)
  g.restore()
}

// Towards us, or away.
function upright(g, step, push, bob, away) {
  const s = away ? -1 : 1
  for (const [x, up] of [[-8.6, Math.max(0, step) * 5], [8.6, Math.max(0, -step) * 5]]) { limb(g, x * 0.9, -26 + bob, x, -8 - up, 11, x < 0 ? TROUSERS : '#2f4c80'); g.fillStyle = INK; slab(g, x - 8.4, -9.4 - up, 16.8, 11.4, 5); g.fill(); g.fillStyle = BOOT; slab(g, x - 7.2, -8.4 - up, 14.4, 9.4, 4); g.fill() }
  g.translate(0, bob + (away ? -push * 4 : push * 3))
  const arm = (x) => { const reach = away ? -46 - push * 20 : -31 + push * 17, swing = step * x * 0.32; limb(g, x, -49, push ? x * (0.92 - push * 0.12) + x * (1 - push) * 0.4 : x * 1.32, push ? -31 + (reach + 31) * push : -31 + swing, 8.6, x < 0 ? '#ff8c3e' : '#ee6c1c'); ball(g, push ? x * (0.92 - push * 0.12) + x * (1 - push) * 0.4 : x * 1.32, push ? -31 + (reach + 31) * push : -30 + swing, 5.4, GLOVE) }
  if (away) { arm(-15); arm(15) }
  g.fillStyle = INK; slab(g, -18.3, -58.3, 36.6, 37.6, 12); g.fill(); g.fillStyle = VEST; slab(g, -17, -57, 34, 35, 11); g.fill()
  g.save(); g.clip(); g.fillStyle = 'rgba(255,236,206,0.32)'; g.fillRect(-17, -57, 7, 40); g.fillStyle = 'rgba(120,34,0,0.3)'; g.fillRect(9, -57, 9, 40)
  if (!away) { g.fillStyle = '#3f6cae'; g.beginPath(); g.moveTo(-6, -58); g.lineTo(6, -58); g.lineTo(0, -45); g.fill(); g.fillStyle = 'rgba(80,24,0,0.5)'; g.fillRect(-0.7, -46, 1.4, 22) }
  g.fillStyle = SILVER; g.fillRect(-17, -38, 34, 5); g.fillRect(-12, -57, 4.4, 20); g.fillRect(7.6, -57, 4.4, 20); g.fillStyle = TROUSERS; g.fillRect(-17, -27, 34, 8); g.restore()
  if (!away) { arm(-15); arm(15) }
  head(g, 0, -69, away ? 'back' : 'front', s)
}

function head(g, x, y, from) {
  g.save(); g.translate(x, y)
  if (from !== 'back') {
    ball(g, 0, 0, 14.4, SKIN); g.fillStyle = 'rgba(170,84,40,0.28)'; g.beginPath(); g.arc(3, 3, 13.4, 0.1, 2.4); g.fill()
    if (from === 'front') {
      g.fillStyle = '#2a1a12'; for (const e of [-5.4, 5.4]) { g.beginPath(); g.ellipse(e, 0.6, 1.9, 2.5, 0, 0, 7); g.fill() } g.fillStyle = '#dc9c70'; g.beginPath(); g.arc(0, 4.4, 3, 0, 7); g.fill()
      g.fillStyle = '#6d3c1e'; g.beginPath(); g.moveTo(0, 6.4); g.quadraticCurveTo(-5, 4.4, -9, 9.4); g.quadraticCurveTo(-4, 11.6, 0, 9); g.quadraticCurveTo(4, 11.6, 9, 9.4); g.quadraticCurveTo(5, 4.4, 0, 6.4); g.fill()
    } else {
      g.fillStyle = '#2a1a12'; g.beginPath(); g.ellipse(8, 0.4, 1.8, 2.5, 0, 0, 7); g.fill(); ball(g, 14.4, 4, 2.6, '#dc9c70'); g.fillStyle = '#6d3c1e'; g.beginPath(); g.moveTo(13.6, 6.4); g.quadraticCurveTo(6, 5.4, 4, 10); g.quadraticCurveTo(9, 12, 13, 9.4); g.fill(); ball(g, -4, 3, 3, SKIN)
    }
  } else { ball(g, 0, 0, 14, '#6d3c1e'); g.fillStyle = SKIN; g.fillRect(-7, 7, 14, 6) }
  // The helmet with its ridge and brim.
  const brim = from === 'side' ? [-14, 22] : from === 'front' ? [-17, 17] : [-15.6, 15.6]
  g.fillStyle = INK; g.beginPath(); g.moveTo(-16.6, -3); g.bezierCurveTo(-17.6, -25.6, 17.6, -25.6, 16.6, -3); g.closePath(); g.fill(); g.fillStyle = HELMET; g.beginPath(); g.moveTo(-15.4, -4); g.bezierCurveTo(-16, -23.6, 16, -23.6, 15.4, -4); g.closePath(); g.fill()
  g.fillStyle = 'rgba(190,98,0,0.4)'; g.beginPath(); g.moveTo(15.4, -4); g.bezierCurveTo(15.8, -17, 9, -19, 5, -18.8); g.quadraticCurveTo(10, -12, 9, -4); g.fill(); g.fillStyle = 'rgba(255,255,255,0.75)'; g.beginPath(); g.ellipse(-7.4, -12.6, 3.6, 5, 0.6, 0, 7); g.fill()
  g.fillStyle = '#f0ad05'; slab(g, -2.6 + (from === 'side' ? 1 : 0), -20.6, 5.2, 15, 2.6); g.fill()
  g.fillStyle = INK; slab(g, brim[0] - 1.2, -6.4, brim[1] - brim[0] + 2.4, 6.4, 3.2); g.fill(); g.fillStyle = '#ffd44d'; slab(g, brim[0], -5.4, brim[1] - brim[0], 4.4, 2.2); g.fill()
  g.restore()
}
