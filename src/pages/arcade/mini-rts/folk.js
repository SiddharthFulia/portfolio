// The people of the canyon, seen from the side, looking right, their feet at (0, 0),
// about 24 units tall. Blue wear round hats and shields, red ones have points.
//
//   drawFolk(g, type, side, { walk, hit, carry })     walk 0 … 1 a pair of steps, or null; hit 0 … 1; carry gold | wood
//   FRAMES = { walk, hit }                            how many pictures of each are enough
const { PI, sin, cos, max } = Math
export const FRAMES = { walk: 8, hit: 6 }
export const TEAM = { player: { cloth: '#1fa39b', dark: '#0f5d66', light: '#7fe3d4', trim: '#f4efe0' }, enemy: { cloth: '#cf3b35', dark: '#6f1a2b', light: '#ff9a7c', trim: '#3a2a35' } }
const SKIN = '#c98d62', DARK = '#3c2530'
const poly = (g, pts, color) => { g.fillStyle = color; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill() }
const line = (g, pts, w, color) => { g.strokeStyle = color; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke() }
const disc = (g, x, y, r, color) => { g.fillStyle = color; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill() }

const legs = (g, walk, color, dark) => {
  const step = (off) => { if (walk === null) return [off ? 1.9 : -1.9, 0]; const a = (walk + off) * PI * 2; return [cos(a) * 4.2, max(0, -sin(a)) * 2.6] }
  for (const [off, c] of [[0.5, dark], [0, color]]) { const [x, up] = step(off); line(g, [[0, -9], [x * 0.5 + 0.9, -4.8 - up * 0.6], [x, -1.2 - up]], 2.7, c); line(g, [[x - 0.3, -0.9 - up], [x + 1.7, -0.9 - up]], 2, DARK) }
}
const body = (g, { cloth, dark, light }, long) => { // a tunic, lit from the left
  poly(g, [[-3.6, -17.4], [3.2, -17.4], [4.2, -10], [4.4 + (long ? 0.8 : 0), long ? -4.6 : -8], [-4.6, long ? -4.6 : -8], [-4.2, -11]], cloth)
  poly(g, [[0.8, -17.4], [3.2, -17.4], [4.2, -10], [4.4 + (long ? 0.8 : 0), long ? -4.6 : -8], [1.2, long ? -4.6 : -8]], dark); line(g, [[-3.2, -16.6], [-4, -10.6]], 0.9, light); line(g, [[-4.2, -10.4], [4.1, -10.4]], 1.5, DARK)
}
const head = (g, x = 0.8) => { disc(g, x, -20.2, 3.1, SKIN); poly(g, [[x + 2.6, -20.8], [x + 4.1, -19.7], [x + 2.6, -19.1]], SKIN); disc(g, x + 1.7, -20.5, 0.55, DARK) }
const arm = (g, from, to, color) => { line(g, [from, [(from[0] + to[0]) / 2 - 0.6, (from[1] + to[1]) / 2 + 1.4], to], 2.3, color); disc(g, ...to, 1.25, SKIN) }

const FOLK = {
  peasant(g, team, side, { walk, hit, carry }) {
    legs(g, walk, '#a97a4c', '#7a5236')
    if (carry) { g.save(); g.translate(-4.6, -14); poly(g, [[-4.4, -4.4], [2.2, -5], [3, 3.4], [-4, 4]], '#8a5d38'); if (carry === 'gold') { for (const [x, y] of [[-3, -5], [-0.4, -6.2], [1.6, -4.8]]) { disc(g, x, y, 1.9, '#d98f16'); disc(g, x - 0.4, y - 0.5, 1.2, '#ffd95c') } } else for (const y of [-6.4, -4.2]) { line(g, [[-6, y], [4, y - 0.6]], 2.3, '#9a6a40'); disc(g, 4, y - 0.6, 1.1, '#e4bd84') } g.restore() }
    body(g, team, false); head(g)
    if (side === 'player') { poly(g, [[-5.4, -21.6], [6.8, -21.6], [3.4, -23.4], [0.8, -26], [-2, -23.4]], '#ecc77a'); line(g, [[-2, -23], [3.6, -23]], 0.9, team.dark) } else { poly(g, [[-2.8, -20.4], [4.6, -22], [1.6, -28], [-2.4, -24]], team.cloth); poly(g, [[1.2, -21.2], [4.6, -22], [1.6, -28]], team.dark) }
    const a = hit === null ? -0.5 : -1.7 + hit * 2, hx = 4.2 + cos(a) * 1.6, hy = -13.4 + sin(a) * 2.4
    g.save(); g.translate(hx, hy); g.rotate(a); line(g, [[-2, 0], [8, 0]], 1.2, '#8a5d38'); g.strokeStyle = '#c9d0da'; g.lineWidth = 1.6; g.beginPath(); g.arc(4.6, 0, 4.6, -0.9, 0.9); g.stroke(); g.restore(); arm(g, [0.4, -15.6], [hx, hy], team.cloth)
  },
  sword(g, team, side, { walk, hit }) {
    legs(g, walk, '#6b6577', '#4a4557'); arm(g, [2, -15.6], [5.4, -12.4], team.dark)
    body(g, team, true); poly(g, [[-3.8, -17.8], [3.4, -17.8], [3.2, -13.2], [-3.9, -13.2]], '#b9c1cf'); poly(g, [[0.6, -17.8], [3.4, -17.8], [3.2, -13.2], [0.4, -13.2]], '#7f889b'); head(g)
    poly(g, [[-2.8, -19.4], [-2.6, -23], [0.6, -24.8], [4, -22.8], [4.2, -21], [0.6, -21.4], [0, -19.2]], '#aab4c6'); line(g, [[-2, -22.6], [0.6, -24.2], [2.8, -23]], 0.9, '#eef3fb')
    if (side === 'player') poly(g, [[-0.6, -24.4], [1.6, -24.6], [-2.6, -28.6], [-5.4, -27]], team.light); else { poly(g, [[-2.4, -23], [-0.8, -23.8], [-4.4, -28]], '#e8dccb'); poly(g, [[2.6, -23.8], [4, -22.8], [6, -27.6]], '#e8dccb') }
    const a = hit === null ? -1.15 : -2.1 + hit * 2.5, hx = 2.6 + cos(a) * 4, hy = -13.4 + sin(a) * 3.4; g.save(); g.translate(hx, hy); g.rotate(a); poly(g, [[0, -1], [11, -1], [13.4, 0], [11, 1], [0, 1]], '#e9eef7'); line(g, [[1, 0.5], [11, 0.5]], 0.7, '#97a2b6'); line(g, [[0.4, -2.2], [0.4, 2.2]], 1.3, '#d9a441'); g.restore(); arm(g, [-0.6, -15.4], [hx, hy], team.cloth)
    if (side === 'player') { disc(g, 5.6, -11.6, 4.3, team.trim); disc(g, 5.6, -11.6, 3.3, team.cloth); disc(g, 5.6, -11.6, 1.2, '#f2c14e') } else { poly(g, [[2, -16], [9.2, -16], [8.8, -10], [5.6, -6], [2.4, -10]], team.trim); poly(g, [[3.2, -15], [8, -15], [7.6, -10.4], [5.6, -7.8], [3.6, -10.4]], team.cloth) }
  },
  archer(g, team, side, { walk, hit }) {
    legs(g, walk, '#8f6d4a', '#654a35'); poly(g, [[-5.4, -17], [-3, -18], [-1.8, -9], [-4.6, -9]], '#6b4630'); for (const x of [-5, -4, -2.8]) line(g, [[x, -17], [x - 0.6, -20.6]], 0.8, team.light)
    body(g, team, true); head(g)
    if (side === 'player') { g.fillStyle = team.dark; g.beginPath(); g.arc(0.2, -20.8, 3.9, PI * 0.72, PI * 1.92); g.lineTo(0.8, -19.6); g.fill(); line(g, [[-2.6, -22.8], [0, -24.4], [2.6, -23.2]], 0.9, team.light) } else { poly(g, [[-3.4, -17.6], [-3.4, -22], [-5.6, -27], [0.4, -24.6], [4.2, -22.2], [0.6, -21]], team.dark) }
    const pull = hit === null ? 0 : hit < 0.7 ? hit / 0.7 : 0, bx = 7.4, by = -14.4
    g.strokeStyle = '#7a4a28'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(bx - 2.2, by - 7.6); g.quadraticCurveTo(bx + 3.4, by, bx - 2.2, by + 7.6); g.stroke(); line(g, [[bx - 2.2, by - 7.4], [bx - 2.2 - pull * 5.4, by], [bx - 2.2, by + 7.4]], 0.6, '#f3ead6')
    if (hit === null || pull > 0) line(g, [[bx - 2 - pull * 5.4, by], [bx + 4.4 - pull * 3, by]], 0.8, '#f3ead6')
    arm(g, [1.4, -15.6], [bx, by], team.dark); arm(g, [-0.6, -15.6], [bx - 2.6 - pull * 5.4, by], team.cloth)
  },
  cavalry(g, team, side, { walk, hit }) { // on a camel
    const go = walk ?? 0, up = walk === null ? 0 : sin(go * PI * 4) * 0.7, coat = side === 'player' ? '#f6ead6' : '#8a5d4c', shade = side === 'player' ? '#bf9a78' : '#5c3a36'
    const foot = (x, off, c) => { const a = (go + off) * PI * 2, s = walk === null ? 0 : cos(a) * 4, l = walk === null ? 0 : max(0, -sin(a)) * 2.4; line(g, [[x, -10 + up], [x + s * 0.4 + 0.6, -5.4 - l * 0.4], [x + s, -0.8 - l]], 2, c) }
    foot(-7, 0.5, shade); foot(6, 0, shade)
    g.save(); g.translate(0, up); g.fillStyle = coat; g.beginPath(); g.moveTo(-11, -13); g.quadraticCurveTo(-10, -18, -4, -17.4); g.quadraticCurveTo(-1, -23, 3, -17.6); g.quadraticCurveTo(8, -18, 9.4, -15); g.quadraticCurveTo(13.6, -14, 14, -22); g.lineTo(15, -25.6); g.quadraticCurveTo(18, -26.6, 20.6, -23.8); g.quadraticCurveTo(20.8, -21.8, 17.6, -21.8); g.quadraticCurveTo(17.4, -12, 9, -8.6); g.lineTo(-9.4, -8.6); g.quadraticCurveTo(-11.6, -10, -11, -13); g.fill()
    g.fillStyle = shade; g.beginPath(); g.moveTo(-9.4, -8.6); g.quadraticCurveTo(0, -11.4, 9, -8.6); g.quadraticCurveTo(14.6, -10.6, 16.4, -16); g.quadraticCurveTo(13.6, -11.6, 9, -11); g.quadraticCurveTo(0, -13.4, -11, -11.4); g.fill(); disc(g, 17.4, -24.2, 0.6, DARK); line(g, [[-11, -13], [-12.6, -8.6]], 1, shade)
    poly(g, [[-6, -18.4], [5, -18.4], [6.2, -9.4], [-6.6, -9.4]], team.cloth); poly(g, [[-6.4, -11.2], [6, -11.2], [6.2, -9.4], [-6.6, -9.4]], side === 'player' ? '#f2c14e' : team.trim); line(g, [[15.4, -22.6], [2, -20]], 0.7, team.dark)
    g.translate(-0.6, -9.6); poly(g, [[-3.2, -17.4], [2.8, -17.4], [3.6, -9.4], [-3.8, -9.4]], team.cloth); poly(g, [[0.4, -17.4], [2.8, -17.4], [3.6, -9.4], [0.6, -9.4]], team.dark); line(g, [[1.4, -10], [4.4, -6.4], [3.6, -3]], 2.4, '#6b6577'); head(g, 0.6)
    if (side === 'player') { g.fillStyle = team.trim; g.beginPath(); g.arc(0.3, -21.2, 3.7, PI * 0.9, PI * 2.04); g.fill(); poly(g, [[-3, -21], [-2, -18.6], [-6.4, -16.4], [-5.6, -19.8]], team.trim); line(g, [[-3, -21.6], [3.8, -21.6]], 1, team.cloth) } else { poly(g, [[-2.8, -19.4], [-2.8, -23], [0.6, -28.4], [4, -22], [0.6, -21.2]], '#8791a5'); poly(g, [[0.6, -28.4], [4, -22], [0.6, -21.2]], '#5a6276') }
    const reach = hit === null ? 0 : sin(hit * PI) * 7; line(g, [[-7 + reach, -15.4], [17 + reach, -13.4]], 1.3, '#8a5d38'); poly(g, [[16.4 + reach, -15], [22 + reach, -13], [16.4 + reach, -11.9]], '#e9eef7'); poly(g, [[13 + reach, -13.8], [16 + reach, -13.6], [12.6 + reach, -9.6]], team.light); arm(g, [0, -15.6], [4 + reach * 0.8, -14.5], team.cloth)
    g.restore(); foot(-9, 0, coat); foot(8, 0.5, coat)
  },
}
export function drawFolk(g, type, side, { walk = null, hit = null, carry = null } = {}) { FOLK[type](g, TEAM[side], side, { walk, hit, carry }) }
export const tallOf = (type) => (type === 'cavalry' ? 40 : 29)
