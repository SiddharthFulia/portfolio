// The rider: a sled, a red jacket and a long scarf that flies behind him, and
// the snow he throws up. All of it is for the eye, the ride knows nothing of it.
import { TICK } from './ride'

const TAU = Math.PI * 2
const JACKET = '#f0483a', SHADE = '#b92c2c', SCARF = '#ffc93c', HAT = '#24407c'

export function makeRider() {
  let scarf = null, turn = 1, lean = 0, squash = 0

  // sx, sy: where the scarf is tied
  const follow = (sx, sy, vx, vy, calm) => {
    if (!scarf || Math.abs(scarf[0].x - sx) + Math.abs(scarf[0].y - sy) > 60) scarf = Array.from({ length: 7 }, (_, i) => ({ x: sx - i * 4 * turn, y: sy + i, px: sx - i * 4 * turn, py: sy + i }))
    scarf[0].x = sx; scarf[0].y = sy
    if (calm) return
    for (let i = 1; i < scarf.length; i++) {
      const p = scarf[i], dx = (p.x - p.px) * 0.86, dy = (p.y - p.py) * 0.86
      p.px = p.x; p.py = p.y
      p.x += dx - vx * TICK * 0.035; p.y += dy + 0.075 - vy * TICK * 0.02 + Math.sin(performance.now() / 90 + i) * 0.05 * Math.min(1, Math.abs(vx) / 200)
    }
    for (let k = 0; k < 4; k++) for (let i = 1; i < scarf.length; i++) {
      const a = scarf[i - 1], b = scarf[i], dx = b.x - a.x, dy = b.y - a.y, d = Math.sqrt(dx * dx + dy * dy) || 1, off = (d - 4.4) / d
      b.x -= dx * off; b.y -= dy * off
    }
  }

  return {
    reset() { scarf = null; turn = 1; lean = 0; squash = 0 },
    land(hard) { squash = Math.min(1, 0.25 + hard) },
    // One step of what trails behind.
    step(ride) {
      const speed = Math.sqrt(ride.vx ** 2 + ride.vy ** 2)
      turn += (ride.face - turn) * 0.2
      lean += (Math.min(1, speed / 420) - lean) * 0.08
      squash *= 0.86
      const hx = ride.x + ride.ux * 23, hy = ride.y + ride.uy * 23
      follow(hx, hy, ride.vx, ride.vy)
    },
    draw(ctx, ride, size = 1, cheer = 0) {
      const { x, y, ux, uy } = ride, f = turn === 0 ? 0.01 : turn
      if (!scarf) follow(x + ux * 23, y + uy * 23, 0, 0, true)
      ctx.lineCap = 'round'; ctx.lineJoin = 'round'
      // the scarf is in the world, not on him
      for (const [c, w] of [['#8a5a00', 5.4], [SCARF, 3.4]]) {
        ctx.strokeStyle = c; ctx.lineWidth = w * size
        ctx.beginPath(); ctx.moveTo(x + (scarf[0].x - x) * size, y + (scarf[0].y - y) * size)
        for (let i = 1; i < scarf.length - 1; i++) { const p = scarf[i], n = scarf[i + 1]; ctx.quadraticCurveTo(x + (p.x - x) * size, y + (p.y - y) * size, x + ((p.x + n.x) / 2 - x) * size, y + ((p.y + n.y) / 2 - y) * size) }
        ctx.stroke()
      }
      ctx.save()
      ctx.translate(x, y)
      ctx.transform(-uy, ux, -ux, -uy, 0, 0)
      ctx.scale(f * size * (1 + squash * 0.1), size * (1 - squash * 0.16))
      ctx.translate(0, -3.4)
      // the sled
      ctx.strokeStyle = '#3a1d0c'; ctx.lineWidth = 3.4; ctx.beginPath(); ctx.moveTo(-15, 0.8); ctx.lineTo(12, 0.8); ctx.quadraticCurveTo(19, 0.8, 17.6, -6.6); ctx.stroke()
      ctx.strokeStyle = '#ffd36b'; ctx.lineWidth = 1.7; ctx.beginPath(); ctx.moveTo(-15, 0.5); ctx.lineTo(12, 0.5); ctx.quadraticCurveTo(18, 0.5, 17.2, -6.2); ctx.stroke()
      ctx.strokeStyle = '#5a2f14'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(-10, -4.5); ctx.moveTo(8, 0); ctx.lineTo(8, -4.5); ctx.stroke()
      ctx.strokeStyle = '#3a1d0c'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-14.5, -5.6); ctx.lineTo(12.5, -5.6); ctx.stroke()
      ctx.strokeStyle = '#c67b3c'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-14.5, -5.8); ctx.lineTo(12.5, -5.8); ctx.stroke()
      // legs and boots
      ctx.strokeStyle = '#1b2b52'; ctx.lineWidth = 6.4; ctx.beginPath(); ctx.moveTo(-6, -10); ctx.quadraticCurveTo(1, -15.4, 7, -10.6); ctx.stroke()
      ctx.strokeStyle = '#34508f'; ctx.lineWidth = 4.2; ctx.beginPath(); ctx.moveTo(-6, -10.2); ctx.quadraticCurveTo(1, -15.4, 7, -10.8); ctx.stroke()
      ctx.fillStyle = '#241712'; ctx.beginPath(); ctx.roundRect(6, -14.4, 6, 8.6, 2.4); ctx.fill(); ctx.beginPath(); ctx.roundRect(6, -9, 8.6, 3.6, 1.6); ctx.fill()
      // body, leaning into the ride
      ctx.save(); ctx.translate(-6.5, -9); ctx.rotate(0.06 + lean * 0.3 - cheer * 0.14)
      ctx.fillStyle = SHADE; ctx.beginPath(); ctx.roundRect(-6.4, -16.6, 13, 18.4, 5.6); ctx.fill()
      ctx.fillStyle = JACKET; ctx.beginPath(); ctx.roundRect(-5.4, -16, 11.2, 16.6, 5); ctx.fill()
      ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fillRect(-5.4, -7.2, 11.2, 1.9)
      // head
      ctx.save(); ctx.translate(1.2, -21.6); ctx.rotate(-lean * 0.22)
      ctx.fillStyle = '#e8a878'; ctx.beginPath(); ctx.arc(0, 0, 7, 0, TAU); ctx.fill()
      ctx.fillStyle = '#ffd3ae'; ctx.beginPath(); ctx.arc(0.5, -0.2, 6.2, 0, TAU); ctx.fill()
      ctx.fillStyle = HAT; ctx.beginPath(); ctx.arc(0, -1.6, 7.3, Math.PI * 1.02, Math.PI * 1.98); ctx.quadraticCurveTo(4, -11.6, -1, -11.4); ctx.fill()
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-7.6, -3.6, 15.2, 3, 1.5); ctx.fill(); ctx.beginPath(); ctx.arc(-3.4, -10.6, 2.9, 0, TAU); ctx.fill()
      ctx.fillStyle = '#1b1512'; ctx.beginPath(); ctx.arc(3.6, 1.2, 1.05, 0, TAU); ctx.fill()
      ctx.strokeStyle = '#8c3b22'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(3, 2.6, 1.9, 0.15, 1.5); ctx.stroke()
      ctx.restore()
      ctx.strokeStyle = '#8a5a00'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-4, -15.2); ctx.lineTo(5, -14.8); ctx.stroke()
      ctx.strokeStyle = SCARF; ctx.lineWidth = 3.4; ctx.beginPath(); ctx.moveTo(-4, -15.4); ctx.lineTo(5, -15); ctx.stroke()
      // arms: on the rope, up in the air when he has made it
      const hand = [13 - cheer * 9, -5 - cheer * 24], elbow = [7 + cheer * 1, -6 - cheer * 8]
      for (const [c, w] of [[SHADE, 5], ['#ff6a58', 3.4]]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(1.5, -12); ctx.quadraticCurveTo(elbow[0], elbow[1], hand[0], hand[1]); ctx.stroke() }
      ctx.fillStyle = HAT; ctx.beginPath(); ctx.arc(hand[0], hand[1], 2.7, 0, TAU); ctx.fill()
      ctx.restore()
      if (cheer < 0.4) { ctx.strokeStyle = 'rgba(58,29,12,0.8)'; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.moveTo(8 + lean * 3, -15.6); ctx.quadraticCurveTo(14, -12, 17.4, -6); ctx.stroke() }
      ctx.restore()
    },
    // After a fall: rider and sled each on their own.
    drawFall(ctx, [man, sled], size) {
      ctx.lineCap = 'round'; ctx.lineJoin = 'round'
      ctx.save(); ctx.translate(sled.x, sled.y - 4); ctx.rotate(sled.a); ctx.scale(size * Math.sign(turn || 1), size)
      ctx.strokeStyle = '#3a1d0c'; ctx.lineWidth = 3.4; ctx.beginPath(); ctx.moveTo(-15, 3); ctx.lineTo(12, 3); ctx.quadraticCurveTo(19, 3, 17.6, -4.4); ctx.moveTo(-10, 3); ctx.lineTo(-10, -2); ctx.moveTo(8, 3); ctx.lineTo(8, -2); ctx.stroke()
      ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-14.5, -3); ctx.lineTo(12.5, -3); ctx.stroke()
      ctx.strokeStyle = '#c67b3c'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-14.5, -3); ctx.lineTo(12.5, -3); ctx.stroke()
      ctx.restore()
      ctx.save(); ctx.translate(man.x, man.y - 5); ctx.rotate(man.a); ctx.scale(size * Math.sign(turn || 1), size)
      ctx.strokeStyle = '#34508f'; ctx.lineWidth = 4.6; ctx.beginPath(); ctx.moveTo(-2, 5); ctx.lineTo(-7, 13); ctx.moveTo(2, 5); ctx.lineTo(8, 12); ctx.stroke()
      ctx.strokeStyle = JACKET; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, -4); ctx.lineTo(-11, -9); ctx.moveTo(0, -4); ctx.lineTo(11, -8); ctx.stroke()
      ctx.fillStyle = SHADE; ctx.beginPath(); ctx.roundRect(-6.4, -7.4, 13, 15, 5.4); ctx.fill(); ctx.fillStyle = JACKET; ctx.beginPath(); ctx.roundRect(-5.4, -7, 11.2, 13.6, 5); ctx.fill()
      ctx.strokeStyle = SCARF; ctx.lineWidth = 3.6; ctx.beginPath(); ctx.moveTo(-4, -8); ctx.lineTo(4, -8); ctx.moveTo(-4, -8); ctx.quadraticCurveTo(-12, -6, -16, -12); ctx.stroke()
      ctx.fillStyle = '#ffd3ae'; ctx.beginPath(); ctx.arc(0, -14, 6.4, 0, TAU); ctx.fill()
      ctx.fillStyle = HAT; ctx.beginPath(); ctx.arc(0, -15.4, 7, Math.PI, 0); ctx.fill(); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-7.4, -17, 14.8, 2.9, 1.4); ctx.fill(); ctx.beginPath(); ctx.arc(-1, -23.4, 2.8, 0, TAU); ctx.fill()
      ctx.restore()
    },
  }
}

// Snow, sparks and paper: short-lived bits, at most a few hundred.
export function makeBits() {
  let bits = []
  const add = (x, y, vx, vy, life, r, colour, heavy = 1) => { if (bits.length < 260) bits.push({ x, y, vx, vy, life, all: life, r, colour, heavy }) }
  const ran = (a) => (Math.random() - 0.5) * a
  return {
    clear() { bits = [] },
    spray(ride, night) {
      const speed = Math.abs(ride.v)
      if (!ride.on || speed < 70 || ride.kind === 'wood') return
      const n = speed > 260 ? 2 : Math.random() < 0.75 ? 1 : 0, colour = { fast: '#ffb08a', bounce: '#d9c8ff', slow: '#a8f0c8' }[ride.kind] || (night ? '#dfeaff' : '#ffffff')
      const back = Math.sign(ride.vx) || 1
      for (let i = 0; i < n; i++) add(ride.x - back * 10 + ran(6), ride.y - 1, ride.vx * 0.28 + ran(40), ride.vy * 0.28 - 20 - Math.random() * speed * 0.16, 26 + Math.random() * 16, 0.8 + Math.random() * 1.7, colour)
    },
    puff(x, y, hard, night) { for (let i = 0; i < 8 + hard * 16; i++) add(x + ran(18), y, ran(150), -Math.random() * (50 + hard * 90), 26 + Math.random() * 20, 1.1 + Math.random() * 2.2, night ? '#dfeaff' : '#ffffff') },
    sparks(x, y) { for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; add(x, y, Math.cos(a) * (60 + Math.random() * 60), Math.sin(a) * (60 + Math.random() * 60), 30 + Math.random() * 12, 1.4 + Math.random() * 1.4, i % 3 ? '#ffd257' : '#fff6d6', 0.35) } },
    paper(x, y) { for (let i = 0; i < 70; i++) add(x + ran(14), y - 30, ran(300), -120 - Math.random() * 210, 80 + Math.random() * 50, 2 + Math.random() * 1.6, ['#ffc93c', '#f0483a', '#4fc3f7', '#a880ff', '#3fcf83', '#ffffff'][i % 6], 0.8) },
    step() {
      for (const b of bits) { b.vy += 300 * TICK * b.heavy; b.vx *= 0.985; if (b.heavy === 0.8) b.vy *= 0.955; b.x += b.vx * TICK; b.y += b.vy * TICK; b.life-- }
      bits = bits.filter((b) => b.life > 0)
    },
    draw(ctx) {
      for (const b of bits) {
        ctx.globalAlpha = Math.min(1, (b.life / b.all) * 1.6); ctx.fillStyle = b.colour
        if (b.heavy === 0.8) { ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.life * 0.17 + b.r * 9); ctx.fillRect(-b.r, -b.r * 0.55 * Math.cos(b.life * 0.2), b.r * 2, b.r * 1.1 * Math.cos(b.life * 0.2)); ctx.restore() } else { ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, TAU); ctx.fill() }
      }
      ctx.globalAlpha = 1
    },
    any: () => bits.length > 0,
  }
}
