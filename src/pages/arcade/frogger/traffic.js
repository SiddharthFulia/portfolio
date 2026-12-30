// What goes along the road and the river. Everything faces right and stands on
// 0,0; the long ones take two to four cells, the others one.
//
//   const t = makeTraffic(k, sx, tint)      k: canvas pixels per unit, sx: how much the cells are stretched
//   t.draw(ctx, lane, item, x, y, now)      x: middle of the thing, y: the ground under it
const INK = '#2a1f33'
const shape = (g, fill, ink, path) => { g.beginPath(); path(g); g.fillStyle = fill; g.fill(); if (ink) { g.strokeStyle = INK; g.lineWidth = ink; g.stroke() } }
const poly = (...p) => (g) => { for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath() }
const box = (x, y, w, h, r = 0) => (g) => g.roundRect(x, y, w, h, r)
const disc = (x, y, rx, ry = rx, turn = 0) => (g) => g.ellipse(x, y, rx, ry, turn, 0, 7)
const line = (g, color, wide, ...p) => { g.strokeStyle = color; g.lineWidth = wide; g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke() }

/* ── The road ────────────────────────────────────── */
function wheel(g, x, r, hub = '#e8e2d4') { shape(g, '#2b2530', 0, disc(x, -r, r)); shape(g, '#4b4350', 0, disc(x, -r, r * 0.74)); shape(g, hub, 0, disc(x, -r, r * 0.42)) }
const spokes = (g, x, r, turn) => { g.strokeStyle = 'rgba(42,31,51,0.75)'; g.lineWidth = 1.5; g.beginPath(); for (let i = 0; i < 2; i++) { const a = turn + i * 1.571; g.moveTo(x - Math.cos(a) * r * 0.42, -r - Math.sin(a) * r * 0.42); g.lineTo(x + Math.cos(a) * r * 0.42, -r + Math.sin(a) * r * 0.42) } g.stroke() }

function rickshaw(g, n) {
  const low = ['#1f9d62', '#1f9d62', '#d8453d', '#2f7fc4'][n % 4]
  shape(g, INK, 0, poly(-25, -7, 28, -7, 28, -3, -25, -3))
  shape(g, '#41313f', 0, poly(-21, -31, 13, -33, 24, -9, -21, -9))
  shape(g, '#7a4b35', 0, disc(1, -25, 5)); shape(g, '#2a1f33', 0, (c) => c.arc(1, -26, 5.4, Math.PI, 0)); shape(g, '#c7a25c', 0, box(-5, -20, 13, 12, 5)); line(g, '#7a4b35', 3, 6, -17, 14, -16)
  shape(g, low, 2.2, (c) => { c.moveTo(-27, -7); c.lineTo(-27, -23); c.lineTo(-15, -23); c.lineTo(-13, -13); c.lineTo(9, -13); c.lineTo(17, -21); c.lineTo(25, -17); c.quadraticCurveTo(30, -13, 30, -5); c.lineTo(-24, -5); c.closePath() })
  shape(g, '#ffd23f', 0, box(-26, -11, 54, 2.6)); shape(g, '#ffffff', 0, disc(-20.4, -16.6, 3)); shape(g, low, 0, disc(-20.4, -16.6, 1.2))
  shape(g, 'rgba(190,235,240,0.85)', 1.6, poly(13, -33, 24, -19, 17, -20, 10, -31))
  shape(g, '#ffc42e', 2.2, (c) => { c.moveTo(-28, -21); c.lineTo(-28, -31); c.quadraticCurveTo(-28, -40, -17, -41); c.lineTo(6, -41); c.quadraticCurveTo(15, -40, 19, -30); c.lineTo(11, -31); c.quadraticCurveTo(9, -34, 4, -34); c.lineTo(-13, -34); c.lineTo(-14, -21); c.closePath() })
  shape(g, '#fff0a8', 0, box(-22, -39, 27, 2.4, 1.2))
  for (let i = 0; i < 6; i++) shape(g, i % 2 ? '#e23d6d' : '#17352c', 0, poly(-13 + i * 4, -34, -9 + i * 4, -34, -11 + i * 4, -30))
  shape(g, '#fff6c9', 1.4, disc(28, -14, 3)); wheel(g, -16, 7); wheel(g, 20, 7)
}
function taxi(g, n) {
  const [body, roof] = [['#fbf1dc', '#fbf1dc'], ['#3fa7b8', '#f7ead0'], ['#e4574a', '#f7ead0'], ['#f2b632', '#2f2a38']][n % 4]
  shape(g, '#41313f', 0, box(-26, -10, 52, 6, 3))
  shape(g, roof, 2.2, (c) => { c.moveTo(-19, -19); c.quadraticCurveTo(-16, -35, -6, -35.6); c.lineTo(5, -35.6); c.quadraticCurveTo(13, -35, 17, -19); c.closePath() })
  shape(g, '#a9dbe2', 1.4, (c) => { c.moveTo(-14.6, -20); c.quadraticCurveTo(-12.6, -31, -6, -31.4); c.lineTo(-2.4, -31.4); c.lineTo(-2.4, -20); c.closePath() })
  shape(g, '#a9dbe2', 1.4, (c) => { c.moveTo(1.4, -20); c.lineTo(1.4, -31.4); c.lineTo(4, -31.4); c.quadraticCurveTo(10, -31, 12.6, -20); c.closePath() })
  shape(g, '#5b3b33', 0, disc(6.6, -24, 3.4, 4)); line(g, 'rgba(255,255,255,0.8)', 1.6, -11, -22, -7, -29)
  shape(g, body, 2.2, (c) => { c.moveTo(-30, -8); c.quadraticCurveTo(-31, -20, -20, -20.6); c.lineTo(15, -20.6); c.quadraticCurveTo(29, -19.6, 30.4, -10); c.lineTo(30, -5.4); c.lineTo(-29, -5.4); c.closePath() })
  line(g, 'rgba(255,255,255,0.6)', 2, -23, -17.4, 14, -17.4); line(g, 'rgba(42,31,51,0.45)', 1.2, -0.6, -20, -0.6, -7); line(g, 'rgba(42,31,51,0.55)', 1.8, 3, -15, 7, -15)
  shape(g, '#e8e2d4', 1.2, box(25, -9.4, 7, 3.6, 1.8)); shape(g, '#e8e2d4', 1.2, box(-32, -9.4, 7, 3.6, 1.8)); shape(g, '#fff6c9', 1.4, disc(27, -14, 2.7)); shape(g, '#e23d3d', 0, disc(-28.4, -14, 1.9))
  if (n % 4 === 3) { shape(g, '#ffffff', 1.4, box(-6, -40, 11, 4.6, 1.6)) } else { line(g, '#c9beb0', 1.6, -12, -36.6, 10, -36.6); shape(g, '#b0673a', 1.4, box(-9, -42, 9, 5, 1)); shape(g, '#4c86b8', 1.4, box(1, -41, 7, 4, 1)) }
  wheel(g, -17, 7); wheel(g, 17, 7)
}
function scooter(g, n) {
  g.scale(0.94, 0.94)
  const [paint, shirt, hat] = [['#ff6f91', '#3f6fd8', '#ffd23f'], ['#2fc3b4', '#ff8a3c', '#e4574a'], ['#ffd23f', '#a347b8', '#ffffff']][n % 3]
  for (const [x, r] of [[-16, 6.6], [19, 6.6]]) wheel(g, x, r, '#f4efe4')
  const cans = n % 2
  if (cans) for (const x of [-26, -19]) { shape(g, '#cfd6dc', 1.6, box(x, -29, 8.4, 13, 2.4)); shape(g, '#eef2f4', 1.4, box(x + 2, -32, 4.4, 3.6, 1)) }
  else for (const [i, c] of ['#d6693a', '#e88a4c', '#d6693a'].entries()) shape(g, c, 1.6, disc(-20, -21 - i * 7, 7 - i * 1.3, 4.2))
  shape(g, paint, 2.2, (c) => { c.moveTo(-28, -8); c.quadraticCurveTo(-27, -18, -15, -18); c.lineTo(-2, -18); c.lineTo(1, -8); c.lineTo(10, -8); c.lineTo(15, -26); c.lineTo(19, -26); c.lineTo(22, -11); c.lineTo(16, -8); c.lineTo(11, -4); c.lineTo(-20, -4); c.closePath() })
  shape(g, '#ffffff', 0, disc(-15, -12, 4.4, 2.6)); shape(g, paint, 1.8, (c) => { c.arc(19, -7, 8.4, Math.PI * 1.02, Math.PI * 1.86); c.closePath() })
  shape(g, '#3b2f3c', 0, box(-20, -20.4, 19, 3.4, 1.7)); line(g, INK, 2.2, 15, -26, 11, -30); shape(g, '#fff6c9', 1.4, disc(20, -23.6, 3))
  line(g, INK, 7.4, -7, -20, 5, -18, 6, -8); line(g, '#4d4560', 4.6, -7, -20, 5, -18, 6, -8)
  shape(g, shirt, 1.8, (c) => { c.moveTo(-13, -19); c.quadraticCurveTo(-13, -36, -4, -37); c.quadraticCurveTo(3, -36, 2, -19); c.closePath() })
  line(g, INK, 5.8, -3, -32, 11, -29); line(g, shirt, 3.6, -3, -32, 8, -29.6); shape(g, '#9a6242', 0, disc(11, -29.4, 2))
  shape(g, '#9a6242', 1.6, disc(-1, -42, 5.8)); shape(g, hat, 1.8, (c) => { c.arc(-2, -43.4, 6.8, Math.PI * 0.9, Math.PI * 1.98); c.closePath() }); shape(g, INK, 0, disc(2, -40.8, 1))
}
function truck(g, n) {
  g.save(); g.translate(0, -8); g.scale(1, 0.8); g.translate(0, 8)
  const [bed, trim] = [['#2f77c9', '#ffd23f'], ['#d63f7f', '#ffe9b0'], ['#1f9d8b', '#ff9a3c']][n % 3]
  shape(g, '#3b2f3c', 0, box(-58, -13, 116, 7, 2))
  shape(g, bed, 2.4, box(-61, -45, 81, 35, 2))
  shape(g, trim, 0, box(-59.8, -44, 78.6, 5)); shape(g, trim, 0, box(-59.8, -15.6, 78.6, 4.4))
  for (let i = 0; i < 13; i++) { shape(g, i % 2 ? '#e4433d' : '#ffffff', 0, poly(-59 + i * 6, -39, -53 + i * 6, -39, -56 + i * 6, -35)); shape(g, i % 2 ? '#1f8f5f' : '#e4433d', 0, disc(-56 + i * 6, -13.4, 1.4)) }
  for (const x of [-48, -20.4, 7]) { // three panels: a lotus between two birds
    shape(g, '#fff4dc', 1.4, box(x - 11.6, -33.4, 23.2, 16, 5))
    if (x === -20.4) { for (const a of [-0.95, -0.5, 0, 0.5, 0.95]) { g.save(); g.translate(x, -20); g.rotate(a); shape(g, a ? '#ff86b4' : '#ff5fa2', 0, disc(0, -6.4, 2.6, 5.6)); g.restore() } shape(g, '#2fa35d', 0, box(x - 7, -20.6, 14, 1.9, 1)) }
    else { const d = x < -20 ? 1 : -1; shape(g, '#2a7fbe', 0, disc(x + d, -25, 4.8, 3.2, d * -0.3)); shape(g, '#2a7fbe', 0, disc(x + d * 5, -28.6, 2)); line(g, '#1f8f5f', 1.8, x - d * 2, -24, x - d * 9, -20); line(g, '#e8a020', 1.4, x - d * 2, -25, x - d * 9, -24); shape(g, '#e8a020', 0, poly(x + d * 6.6, -29, x + d * 9, -28, x + d * 6.6, -27.4)) }
  }
  shape(g, '#ff8a2b', 2.4, (c) => { c.moveTo(22, -8); c.lineTo(22, -44); c.lineTo(46, -44); c.quadraticCurveTo(52, -43, 54, -32); c.lineTo(60, -26); c.lineTo(61, -8); c.closePath() })
  shape(g, '#a9dbe2', 1.8, (c) => { c.moveTo(35, -40); c.lineTo(45, -40); c.quadraticCurveTo(49, -39, 50, -28); c.lineTo(35, -28); c.closePath() }); shape(g, '#5b3b33', 0, disc(42, -31, 3.6, 3.8)); shape(g, '#e4433d', 0, (c) => { c.arc(42, -32, 4, Math.PI, 0) })
  shape(g, '#ffe9b0', 0, box(23.4, -24, 36, 3)); for (let i = 0; i < 5; i++) shape(g, ['#e23d6d', '#2f77c9'][i % 2], 0, disc(27 + i * 6.6, -16.4, 2.1))
  shape(g, '#d63f7f', 2.2, (c) => { c.moveTo(20, -44); c.lineTo(18, -56); c.quadraticCurveTo(34, -51, 53, -54); c.lineTo(50, -44); c.closePath() }) // the painted board above the cab
  for (let i = 0; i < 4; i++) shape(g, i % 2 ? '#ffd23f' : '#ffffff', 0, disc(25.4 + i * 7, -48.4, 2))
  shape(g, '#fff6c9', 1.6, disc(58.6, -18, 3.2)); line(g, INK, 1.6, 57, -10, 57, -4); shape(g, '#17352c', 0, disc(57, -3, 2, 3))
  g.restore()
  for (const x of [-46, -31, 40]) wheel(g, x, 8, '#ffd23f')
}
// An elephant with its cloth, in one of its eight steps.
function elephant(g, n, i) {
  const a = i / 8 * 6.283, up = Math.abs(Math.sin(a)) * 1.6, SKIN = '#9a93a8', FAR = '#7d7690', cloth = ['#d6336c', '#7a3fc0', '#d6336c'][n % 3]
  const leg = (x, turn, color) => { const s = Math.sin(a + turn), foot = x + s * 8, lift = Math.max(0, Math.cos(a + turn)) * 4.4; shape(g, color, 2.4, (c) => { c.moveTo(x - 8, -30); c.lineTo(foot - 6.6, -2 - lift); c.quadraticCurveTo(foot, 1 - lift, foot + 6.6, -2 - lift); c.lineTo(x + 8, -30); c.closePath() }); g.fillStyle = '#efe6d8'; g.beginPath(); for (const d of [0.4, 3.6]) { g.moveTo(foot + d + 1.8, -2.4 - lift); g.arc(foot + d, -2.4 - lift, 1.7, 0, 7) } g.fill() }
  leg(-30, 1.6, FAR); leg(22, 4.7, FAR)
  g.save(); g.translate(0, -up)
  g.lineCap = 'round'; line(g, INK, 4.6, -49, -42, -56, -30 + Math.sin(a) * 2); line(g, SKIN, 2.4, -49, -42, -56, -30 + Math.sin(a) * 2)
  shape(g, SKIN, 2.4, (c) => { c.moveTo(-50, -36); c.bezierCurveTo(-50, -62, -20, -64, 0, -60); c.bezierCurveTo(24, -62, 40, -52, 38, -36); c.bezierCurveTo(37, -20, 14, -20, -8, -20); c.bezierCurveTo(-34, -19, -50, -20, -50, -36); c.closePath() })
  g.restore()
  leg(-37, -1.5, SKIN); leg(17, 1.6, SKIN)
  g.save(); g.translate(0, -up)
  shape(g, cloth, 2.2, (c) => { c.moveTo(-32, -61); c.quadraticCurveTo(-8, -65, 13, -61); c.lineTo(15, -28); c.lineTo(-34, -28); c.closePath() })
  shape(g, '#ffc93c', 0, box(-32.6, -34, 47, 4)); shape(g, '#ffc93c', 0, box(-31, -59, 43, 2.4)); for (let j = 0; j < 7; j++) shape(g, j % 2 ? '#ffffff' : '#ffc93c', 0, disc(-30 + j * 7, -26, 2.5, 3.2))
  for (const a2 of [0, 1.047, 2.094]) { g.save(); g.translate(-9.4, -46); g.rotate(a2); shape(g, '#ffe9b0', 0, disc(0, 0, 9, 2.7)); g.restore() } shape(g, '#ff8a2b', 0, disc(-9.4, -46, 3))
  const swing = Math.sin(a) * 3
  g.lineCap = 'round'
  for (const [c, w] of [[INK, 14], [SKIN, 9.4]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(52, -40); g.quadraticCurveTo(64, -32, 61 + swing * 0.6, -18); g.quadraticCurveTo(60 + swing, -8, 67 + swing, -8); g.stroke() }
  shape(g, SKIN, 2.4, disc(45, -46, 16, 17))
  line(g, INK, 6, 53, -31, 61, -26); line(g, '#fff8ea', 3.4, 53, -31, 60, -26.6)
  shape(g, cloth, 1.6, (c) => { c.moveTo(38, -62); c.quadraticCurveTo(50, -65, 57, -55); c.lineTo(52, -47); c.closePath() }); shape(g, '#ffc93c', 0, disc(51, -54, 2.6))
  shape(g, INK, 0, disc(51.6, -42.4, 2.2)); shape(g, '#ffffff', 0, disc(52.3, -43.1, 0.8)); shape(g, 'rgba(255,130,140,0.5)', 0, disc(47, -37, 3.6, 2.4))
  const flap = 0.12 + Math.sin(a * 2) * 0.12
  g.save(); g.translate(39, -52); g.rotate(flap); shape(g, '#8a839c', 2.4, (c) => { c.moveTo(1, -8); c.bezierCurveTo(-18, -14, -23, 4, -15, 16); c.bezierCurveTo(-9, 24, 2, 18, 3, 8); c.closePath() }); shape(g, '#c79aa8', 0, disc(-8.6, 4, 6, 9.6, 0.24)); g.restore()
  g.restore()
}

/* ── The river ───────────────────────────────────── */
// Afloat: L long, seen from above and a little from the front.
function raft(g, L) { // bamboo
  shape(g, 'rgba(6,40,46,0.35)', 0, box(-L / 2 + 2, -8, L, 20, 9))
  for (const [i, c] of ['#e6bf62', '#d8ab4b', '#eccb74', '#cf9f40'].entries()) {
    const y = -17 + i * 7
    shape(g, c, 2, box(-L / 2 + (i % 2) * 4, y, L - 5, 8, 4)); shape(g, 'rgba(255,246,200,0.55)', 0, box(-L / 2 + 6, y + 1.8, L - 18, 1.7, 0.8))
    for (let x = -L / 2 + 20 + i * 7; x < L / 2 - 8; x += 27) line(g, '#8a5f22', 1.6, x, y + 1, x, y + 7)
  }
  for (const x of [-L / 2 + 18, 0, L / 2 - 20]) { shape(g, '#b5413a', 1.6, box(x - 3, -18.6, 6, 30.6, 3)); line(g, '#ff9f8a', 1.2, x - 0.6, -15, x - 0.6, 9) }
}
function boat(g, L, n) { // long and narrow, painted, with flowers at the bow
  const paint = ['#e4574a', '#2f77c9', '#8a47c0'][n % 3], R = L / 2
  shape(g, 'rgba(6,40,46,0.35)', 0, disc(2, 5, R, 15))
  const hull = (c) => { c.moveTo(-R - 1, -9); c.quadraticCurveTo(-R + 16, -18, -R + 34, -18); c.lineTo(R - 36, -18); c.quadraticCurveTo(R - 12, -18, R + 7, -8); c.quadraticCurveTo(R - 8, 12, R - 36, 13); c.lineTo(-R + 30, 13); c.quadraticCurveTo(-R + 6, 12, -R - 1, -9); c.closePath() }
  shape(g, paint, 2.4, hull)
  shape(g, '#b5763f', 1.8, (c) => { c.moveTo(-R + 11, -8); c.quadraticCurveTo(-R + 24, -14.6, -R + 36, -14.6); c.lineTo(R - 38, -14.6); c.quadraticCurveTo(R - 20, -14, R - 9, -8); c.quadraticCurveTo(R - 24, 2.6, R - 40, 2.6); c.lineTo(-R + 34, 2.6); c.quadraticCurveTo(-R + 18, 2, -R + 11, -8); c.closePath() })
  for (let x = -R + 30; x < R - 26; x += 12) line(g, 'rgba(74,40,20,0.5)', 1.3, x, -14, x, 2)
  line(g, '#d99a5c', 1.6, -R + 24, -6, R - 26, -6)
  for (const x of [-R + 48, R - 52]) shape(g, '#e3a868', 1.6, box(x - 4, -16, 8, 20, 2))
  g.fillStyle = '#ffe9b0'; for (let x = -R + 26; x < R - 22; x += 13) { g.beginPath(); g.moveTo(x, 4.6); g.lineTo(x + 4.6, 7.8); g.lineTo(x, 11); g.lineTo(x - 4.6, 7.8); g.fill() }
  for (let i = 0; i < 7; i++) shape(g, i % 2 ? '#ffb01f' : '#ff7a1a', 0.9, disc(R - 24 + i * 1.6, -15 + i * 3.7, 2.8))
  shape(g, '#ffffff', 1.4, disc(R - 7, -5, 3, 3.4)); shape(g, INK, 0, disc(R - 6.2, -5, 1.4)) // the eye on the bow
}
function log(g, L, n) {
  shape(g, 'rgba(6,40,46,0.35)', 0, box(-L / 2 + 2, -6, L, 19, 9))
  shape(g, '#8f5a3c', 2.4, box(-L / 2, -16, L, 28, 13)); shape(g, '#a96e4a', 0, box(-L / 2 + 5, -13.6, L - 20, 9, 4.5)); shape(g, 'rgba(60,30,24,0.35)', 0, box(-L / 2 + 6, 3, L - 20, 6.6, 3.3))
  for (let i = 0; i < 7; i++) { const x = -L / 2 + 16 + ((i * 37 + n * 23) % 100) / 100 * (L - 52), y = -9 + (i * 5) % 14; line(g, 'rgba(58,32,30,0.6)', 1.6, x, y, x + 9 + i % 3 * 5, y + (i % 2 ? 0.8 : -0.8)) }
  for (const [x, y, r] of [[-L / 2 + 24 + n % 3 * 9, -14, 7], [L * 0.13, -15, 8.6], [L * 0.13 + 10, -13.4, 5.4]]) shape(g, '#7cae3a', 0, disc(x, y + 1.6, r, r * 0.46)) // moss
  shape(g, '#a8d255', 0, disc(L * 0.13 - 2, -14.6, 5, 1.9))
  shape(g, '#e0b07c', 2.2, disc(L / 2 - 8, -2, 8.4, 14)); shape(g, '#c98f5c', 0, disc(L / 2 - 8, -2, 5.4, 9.4)); shape(g, '#e0b07c', 0, disc(L / 2 - 8, -2, 3.2, 5.8)); shape(g, '#a96e4a', 0, disc(L / 2 - 8, -2, 1.4, 2.6))
}
// A carp seen from above, in one of its eight strokes. It is a cell long.
function carp(g, L, i, gold) {
  const a = i / 8 * 6.283, s = Math.sin(a), R = L / 2, [skin, mark, fin] = gold ? ['#ffcf4a', '#ff8a2b', '#ffe79a'] : ['#fff4e4', '#ff5a36', '#ffc7ab']
  shape(g, 'rgba(6,40,46,0.35)', 0, disc(1, 7, R * 0.86, 10))
  shape(g, fin, 2, (c) => { c.moveTo(-R * 0.52, -1 + s * 1.4); c.quadraticCurveTo(-R * 0.86, -8 + s * 6, -R * 1.12, -10 + s * 7); c.quadraticCurveTo(-R * 0.92, s * 6, -R * 1.12, 9 + s * 7); c.quadraticCurveTo(-R * 0.8, 6 + s * 5, -R * 0.52, 1 + s * 1.4); c.closePath() })
  for (const d of [-1, 1]) shape(g, fin, 1.8, (c) => { c.moveTo(R * 0.3, d * 8); c.quadraticCurveTo(R * 0.06, d * (19 + s * d), -R * 0.2, d * (17 + s * d)); c.quadraticCurveTo(-R * 0.06, d * 11, R * 0.02, d * 8); c.closePath() })
  const body = (c) => { c.moveTo(R * 0.98, 0); c.bezierCurveTo(R * 0.86, -12, R * 0.2, -14.6, -R * 0.2, -9.4 + s); c.quadraticCurveTo(-R * 0.5, -5 + s * 2, -R * 0.66, -2.4 + s * 3); c.lineTo(-R * 0.66, 2.4 + s * 3); c.quadraticCurveTo(-R * 0.5, 5 + s * 2, -R * 0.2, 9.4 + s); c.bezierCurveTo(R * 0.2, 14.6, R * 0.86, 12, R * 0.98, 0); c.closePath() }
  shape(g, skin, 0, body)
  g.save(); g.beginPath(); body(g); g.clip()
  shape(g, mark, 0, disc(R * 0.5, -5, R * 0.3, 8, 0.3)); shape(g, mark, 0, disc(-R * 0.08, 5, R * 0.28, 7, -0.2)); shape(g, mark, 0, disc(-R * 0.46, -2, R * 0.13, 5))
  shape(g, 'rgba(255,255,255,0.55)', 0, disc(R * 0.24, -7, R * 0.4, 1.7, 0.05)); g.restore()
  g.strokeStyle = INK; g.lineWidth = 2.2; g.beginPath(); body(g); g.stroke()
  shape(g, fin, 1.6, (c) => { c.moveTo(R * 0.22, -0.6); c.quadraticCurveTo(-R * 0.1, -4 + s, -R * 0.38, s * 1.6); c.quadraticCurveTo(-R * 0.1, 3 + s, R * 0.22, 0.6); c.closePath() })
  for (const d of [-1, 1]) { shape(g, '#ffffff', 1.4, disc(R * 0.72, d * 7, 2.9)); shape(g, INK, 0, disc(R * 0.76, d * 7.4, 1.4)); line(g, INK, 1.3, R * 0.95, d * 2, R * 1.1, d * 5.4) }
}

/* ── The pictures, each painted once ─────────────── */
const KINDS = { 8: 'elephant', 9: 'rickshaw', 10: 'taxi', 11: 'truck', 12: 'scooter', 2: 'raft', 3: 'carp', 4: 'boat', 5: 'gold', 6: 'log' }
const PAINT = { rickshaw, taxi, scooter, truck, elephant }
const SIZE = { rickshaw: 61, taxi: 63, scooter: 55, truck: 126, elephant: 122 }, SORTS = { rickshaw: 4, taxi: 4, scooter: 6, truck: 3, elephant: 3, boat: 3, log: 3, raft: 1, carp: 1, gold: 1 }
const WHEELS = { rickshaw: [[-16, 7], [20, 7]], taxi: [[-17, 7], [17, 7]], scooter: [[-15, 6.2], [17.9, 6.2]], truck: [[-46, 8], [-31, 8], [40, 8]], elephant: [] }

export function makeTraffic(k, sx, sy, tint) {
  const made = new Map(), cell = 40 * sx
  const picture = (key, w, h, foot, paint) => {
    let c = made.get(key)
    if (!c) {
      c = document.createElement('canvas'); c.width = Math.ceil(w * k); c.height = Math.ceil(h * k)
      const g = c.getContext('2d'); g.scale(k, k); g.translate(w / 2, foot); g.lineJoin = 'round'
      paint(g)
      if (tint) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = tint[1]; g.fillStyle = tint[0]; g.fillRect(0, 0, c.width, c.height) }
      made.set(key, c)
    }
    return c
  }
  const at = (ctx, c, x, y, w, h, foot, dir) => { ctx.save(); ctx.translate(x, y); if (dir < 0) ctx.scale(-1, 1); ctx.drawImage(c, -w / 2, -foot, w, h) }
  return {
    road(ctx, lane, item, x, y, now) {
      const kind = KINDS[lane.row], n = item.n % SORTS[kind], u = Math.min(1, (item.w * sx + 8) / SIZE[kind]), w = (SIZE[kind] + 40) * u // a little longer than the cells it takes
      const h = 76 * u, foot = 72 * u
      const i = kind === 'elephant' ? Math.floor((((item.x * lane.dir) / 9 + n * 3) % 8 + 8) % 8) : 0
      const c = picture(`${kind}${n}.${i}`, w, h, foot, (g) => { g.scale(u, u); shape(g, 'rgba(30,12,24,0.34)', 0, disc(3, 0.5, SIZE[kind] * 0.52, 5.4)); PAINT[kind](g, n, i) })
      const jolt = kind === 'elephant' ? 0 : Math.sin(now * 0.33 + n * 2 + lane.row) * 0.55
      at(ctx, c, x, y + jolt, w, h, foot, lane.dir)
      ctx.translate(0, -jolt); ctx.scale(u, u); for (const [wx, r] of WHEELS[kind]) spokes(ctx, wx, r, (item.x * lane.dir * sx) / (r * u))
      ctx.restore()
    },
    river(ctx, lane, item, x, y) {
      const kind = KINDS[lane.row], n = item.n % SORTS[kind], L = item.w * sx + 6, u = Math.min(1.12, 0.75 + sy * 0.25), w = L + 26, h = 52 * u, foot = 28 * u
      at(ctx, picture(kind + n, w, h, foot, (g) => { g.scale(1, u); (kind === 'raft' ? raft : kind === 'boat' ? boat : log)(g, L, n) }), x, y, w, h, foot, lane.dir); ctx.restore()
    },
    // `sunk` from 0 (its back is out of the water) to 1 (gone).
    carp(ctx, lane, x, y, sunk, now, i) {
      const kind = KINDS[lane.row], L = Math.min(cell * 0.98, 52), w = L + 22, h = 56, foot = 28, stroke = Math.floor((now * 0.14 + i * 2.4) % 8), small = 1 - sunk * 0.26
      ctx.globalAlpha = 1 - sunk * 0.8
      at(ctx, picture(`${kind}.${stroke}`, w, h, foot, (g) => carp(g, L, stroke, kind === 'gold')), x, y + sunk * 5, w * small, h * small, foot * small, lane.dir); ctx.restore()
      ctx.globalAlpha = 1
    },
    // Everything that will be needed, a few at a time.
    *all() {
      const blank = document.createElement('canvas').getContext('2d')
      for (const [row, kind] of Object.entries(KINDS)) for (let n = 0; n < SORTS[kind]; n++) for (let i = 0; i < (kind === 'elephant' || kind === 'carp' || kind === 'gold' ? 8 : 1); i++) {
        const lane = { row: +row, dir: 1 }, w = { truck: 80, elephant: 80, raft: 120, log: 120, boat: 160 }[kind] ?? 40
        if (row > 7) this.road(blank, lane, { n, w, x: kind === 'elephant' ? (i - n * 3) * 9 + 0.5 : 0 }, 0, 0, 0); else if (kind === 'carp' || kind === 'gold') this.carp(blank, lane, 0, 0, 0, i / 0.14 + 0.5, 0); else this.river(blank, lane, { n, w, x: 0 }, 0, 0)
        yield kind
      }
    },
  }
}
