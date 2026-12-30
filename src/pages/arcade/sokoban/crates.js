// What is pushed: a pine crate, a tea chest, a box of fish on ice, a ship's crate.
// Each shows its top and its front inside one tile of 100 units.
//
//   drawCrate(ctx, stamp, kind, x, y, home, i)     x, y: the corner of its tile
import { glow, seeded } from '../../../components/arcade/canvasArt.js'

const slab = (g, x, y, w, h, r = 0) => { g.beginPath(); g.roundRect(x, y, w, h, r) }
const disc = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 7) }
const fade = (g, x0, y0, x1, y1, ...stops) => { const l = g.createLinearGradient(x0, y0, x1, y1); stops.forEach((c, i) => l.addColorStop(i / (stops.length - 1), c)); return l }
const X = 7, W = 86, TOP = 3, LID = 55, LOW = 95 // the lid from TOP to LID, the front from there to LOW

function planks(g, any, x, y, w, h, many, tones, line, upright = false) {
  const step = (upright ? w : h) / many
  for (let i = 0; i < many; i++) {
    const [px, py, pw, ph] = upright ? [x + i * step, y, step, h] : [x, y + i * step, w, step]
    g.fillStyle = tones[Math.floor(any() * tones.length)]; g.fillRect(px, py, pw, ph)
    for (let k = 0; k < 3; k++) { g.fillStyle = `rgba(${line},${0.1 + any() * 0.16})`; if (upright) g.fillRect(px + 2 + any() * (pw - 4), py, 0.9, ph); else g.fillRect(px, py + 2 + any() * (ph - 4), pw, 0.9) }
    g.fillStyle = `rgba(${line},0.6)`; if (upright) g.fillRect(px + pw - 1.2, py, 1.2, ph); else g.fillRect(px, py + ph - 1.2, pw, 1.2)
    g.fillStyle = 'rgba(255,248,226,0.2)'; if (upright) g.fillRect(px, py, 0.9, ph); else g.fillRect(px, py, pw, 0.9)
  }
}
// A board of the frame, raised above the planks.
function batten(g, x, y, w, h, tone, line) {
  g.fillStyle = 'rgba(0,0,0,0.32)'; g.fillRect(x + 1.2, y + 1.8, w, h); g.fillStyle = tone; g.fillRect(x, y, w, h)
  g.fillStyle = 'rgba(255,250,232,0.4)'; g.fillRect(x, y, w, 1.2); if (h > w) g.fillRect(x, y, 1.1, h); g.fillStyle = `rgba(${line},0.5)`; g.fillRect(x, y + h - 1.2, w, 1.2)
}
const nail = (g, x, y) => { g.fillStyle = 'rgba(0,0,0,0.55)'; disc(g, x, y, 1.7); g.fill(); g.fillStyle = 'rgba(255,255,255,0.65)'; disc(g, x - 0.4, y - 0.5, 0.8); g.fill() }

const KINDS = {
  pine(g, any) {
    const line = '92,48,12', tones = ['#dda258', '#d3964c', '#e4ac64', '#d99d54'], bar = '#efbd78'
    planks(g, any, X, TOP, W, LID - TOP, 5, tones, line); planks(g, any, X, LID, W, LOW - LID, 3, tones, line)
    g.fillStyle = 'rgba(70,30,4,0.36)'; g.fillRect(X, LID, W, LOW - LID)
    g.save(); g.beginPath(); g.rect(X, TOP, W, LID - TOP); g.clip(); g.translate(50, 29); g.rotate(-0.545); batten(g, -56, -5.4, 112, 10.8, bar, line); g.restore()
    for (const y of [TOP, LID - 10.5]) batten(g, X, y, W, 10.5, bar, line); for (const x of [X, X + W - 11]) batten(g, x, TOP, 11, LID - TOP, bar, line)
    for (const x of [X, X + W - 11]) batten(g, x, LID, 11, LOW - LID, '#c58a48', line); batten(g, X, LID, W, 8.5, '#cd9450', line); batten(g, X, LOW - 8.5, W, 8.5, '#bd8242', line)
    for (const x of [X + 5.5, X + W - 5.5]) for (const y of [TOP + 5.4, LID - 5.4, LID + 4.4, LOW - 4.4]) nail(g, x, y)
  },
  tea(g, any) {
    const line = '96,66,24', tones = ['#ead7ab', '#e3cd9d', '#efdeb6']
    planks(g, any, X, TOP, W, LID - TOP, 3, tones, line, true); planks(g, any, X, LID, W, LOW - LID, 1, tones, line); g.fillStyle = 'rgba(74,42,6,0.32)'; g.fillRect(X, LID, W, LOW - LID)
    // Tin along all edges, nailed.
    const tin = (x, y, w, h) => { g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(x + 1, y + 1.4, w, h); g.fillStyle = w > h ? fade(g, 0, y, 0, y + h, '#f4f7f7', '#9aa8ab', '#c9d3d4') : fade(g, x, 0, x + w, 0, '#f4f7f7', '#9aa8ab', '#c9d3d4'); g.fillRect(x, y, w, h) }
    for (const [x, y, w, h] of [[X, TOP, W, 7], [X, TOP, 7, LID - TOP], [X + W - 7, TOP, 7, LID - TOP], [X, LID - 4, W, 8], [X, LID, 7, LOW - LID], [X + W - 7, LID, 7, LOW - LID], [X, LOW - 6, W, 6]]) tin(x, y, w, h)
    g.fillStyle = 'rgba(30,40,44,0.75)'; for (let x = X + 3.5; x < X + W; x += 11.3) for (const y of [TOP + 3.4, LID, LOW - 3]) { disc(g, x, y, 1); g.fill() }
    // A leaf, stencilled in green, on the lid and small on the front.
    const leaf = (cx, cy, s) => { g.save(); g.translate(cx, cy); g.rotate(-0.5); g.fillStyle = '#2d6b3c'; for (const [a, k] of [[0, 1], [-0.85, 0.72], [0.85, 0.72]]) { g.save(); g.rotate(a); g.beginPath(); g.moveTo(0, s * 0.35); g.bezierCurveTo(-s * 0.55 * k, -s * 0.05, -s * 0.38 * k, -s * 0.8 * k, 0, -s * 1.05 * k); g.bezierCurveTo(s * 0.38 * k, -s * 0.8 * k, s * 0.55 * k, -s * 0.05, 0, s * 0.35); g.fill(); g.strokeStyle = '#e9d8ad'; g.lineWidth = s * 0.07; g.beginPath(); g.moveTo(0, s * 0.2); g.lineTo(0, -s * 0.78 * k); g.stroke(); g.restore() } g.restore() }
    leaf(50, 33, 16); leaf(50, 78, 8.6); g.fillStyle = 'rgba(45,107,60,0.85)'; g.fillRect(23, 75.6, 14, 2); g.fillRect(63, 75.6, 14, 2)
  },
  fish(g, any) {
    // A plastic box, open, full of ice, with two fish on it.
    g.fillStyle = '#d95f1e'; slab(g, X, LID - 6, W, LOW - LID + 6, 6); g.fill(); g.fillStyle = fade(g, 0, LID, 0, LOW, 'rgba(255,220,180,0.28)', 'rgba(80,16,0,0.42)'); slab(g, X, LID - 6, W, LOW - LID + 6, 6); g.fill()
    for (const x of [17, 33, 61, 77]) { g.fillStyle = 'rgba(70,14,0,0.4)'; slab(g, x, LID + 7, 6, 27, 2.4); g.fill(); g.fillStyle = 'rgba(255,214,170,0.35)'; g.fillRect(x + 6, LID + 8, 1.3, 25) } g.fillStyle = '#5c1c04'; slab(g, 42, LID + 10, 16, 8, 4); g.fill()
    g.fillStyle = '#ff8636'; slab(g, X, TOP, W, LID - TOP + 3, 8); g.fill(); g.strokeStyle = 'rgba(255,232,200,0.8)'; g.lineWidth = 1.5; slab(g, X + 1, TOP + 1, W - 2, LID - TOP + 1, 7); g.stroke()
    g.fillStyle = '#8f3208'; slab(g, X + 7, TOP + 6, W - 14, LID - TOP - 10, 5); g.fill()
    g.save(); slab(g, X + 8.4, TOP + 9, W - 16.8, LID - TOP - 14, 4); g.clip(); g.fillStyle = '#d3e9f4'; g.fillRect(0, 0, 100, 60)
    for (let i = 0; i < 70; i++) { const x = 14 + any() * 72, y = 10 + any() * 42, s = 4 + any() * 5; g.save(); g.translate(x, y); g.rotate(any() * 3); g.fillStyle = ['#ffffff', '#b9dbec', '#e8f6fd', '#9cc8de'][i % 4]; slab(g, -s / 2, -s / 2, s, s * 0.8, 1); g.fill(); g.restore() }
    for (const [y, turn, tone] of [[25, 0.1, '#6f8fa8'], [39, -0.07, '#7f9db2']]) { g.save(); g.translate(50, y); g.rotate(turn); g.fillStyle = 'rgba(20,50,74,0.35)'; g.beginPath(); g.ellipse(-2, 2.4, 25, 6, 0, 0, 7); g.fill(); g.fillStyle = tone; g.beginPath(); g.moveTo(-28, 0); g.quadraticCurveTo(-8, -11, 19, -1); g.lineTo(30, -7); g.quadraticCurveTo(26, 0, 30, 7); g.lineTo(19, 1.6); g.quadraticCurveTo(-8, 10, -28, 0); g.fill(); g.fillStyle = 'rgba(236,247,252,0.85)'; g.beginPath(); g.moveTo(-27, 1); g.quadraticCurveTo(-8, 9.4, 18, 1.8); g.quadraticCurveTo(-6, 4, -27, 1); g.fill(); g.fillStyle = '#0f2231'; disc(g, -21, -0.8, 1.6); g.fill(); g.strokeStyle = 'rgba(15,34,49,0.5)'; g.lineWidth = 1; g.beginPath(); g.arc(-12, 0, 5, -1, 1); g.stroke(); g.restore() }
    g.restore()
  },
  ship(g, any) {
    const line = '4,34,38', tones = ['#2f8c8c', '#2a8183', '#359696']
    planks(g, any, X, TOP, W, LID - TOP, 4, tones, line, true); planks(g, any, X, LID, W, LOW - LID, 4, tones, line, true); g.fillStyle = 'rgba(2,24,34,0.42)'; g.fillRect(X, LID, W, LOW - LID)
    for (let i = 0; i < 16; i++) { g.fillStyle = 'rgba(224,196,160,0.42)'; g.fillRect(X + any() * W, TOP + any() * (LOW - TOP), 1 + any() * 6, 1 + any() * 1.6) } // paint that came off
    for (const [y, h] of [[TOP, 8], [LID - 8, 8]]) batten(g, X, y, W, h, '#3fa3a2', line); for (const x of [X, X + W - 9]) batten(g, x, TOP, 9, LID - TOP, '#3fa3a2', line); batten(g, X, LID, W, 7, '#267476', line); batten(g, X, LOW - 7, W, 7, '#226a6c', line)
    // An anchor in white, and a rope around it all.
    g.strokeStyle = '#f7f0e2'; g.lineWidth = 4; g.lineCap = 'round'; disc(g, 50, 16.6, 3.6); g.stroke(); g.beginPath(); g.moveTo(50, 21); g.lineTo(50, 43); g.moveTo(41.6, 26); g.lineTo(58.4, 26); g.moveTo(35.4, 34); g.quadraticCurveTo(37, 45, 50, 45.6); g.quadraticCurveTo(63, 45, 64.6, 34); g.stroke(); g.lineCap = 'butt'
    for (const x of [22.5, 77.5]) { g.fillStyle = 'rgba(0,14,20,0.42)'; g.fillRect(x - 1.6, TOP, 6.4, LOW - TOP); g.fillStyle = '#dcb987'; g.fillRect(x - 3, TOP, 6, LOW - TOP); g.fillStyle = 'rgba(94,56,18,0.6)'; for (let y = TOP; y < LOW; y += 5) { g.beginPath(); g.moveTo(x - 3, y + 3.4); g.lineTo(x + 3, y); g.lineTo(x + 3, y + 1.5); g.lineTo(x - 3, y + 4.9); g.fill() } }
  },
}

const PAD = 20
export function drawCrate(ctx, stamp, kind, x, y, home, i = 0) {
  stamp(ctx, `crate ${kind} ${i % 3} ${home ? 1 : 0}`, x - PAD, y - PAD, 100 + PAD * 2, 100 + PAD * 2, (g) => {
    g.translate(PAD, PAD)
    for (const [d, a] of [[12, 0.12], [8, 0.17], [4, 0.24]]) { g.fillStyle = `rgba(4,4,12,${a})`; slab(g, X + d * 0.75, 40 + d * 0.8, W, 55, 6); g.fill() }
    g.save(); slab(g, X, TOP, W, LOW - TOP, 4); g.clip(); KINDS[kind](g, seeded(31 + (i % 3) * 57))
    g.fillStyle = fade(g, X, TOP, X + W, LID, 'rgba(255,248,222,0.32)', 'rgba(255,248,222,0.02)', 'rgba(0,0,0,0.14)'); g.fillRect(X, TOP, W, LID - TOP)
    g.fillStyle = 'rgba(0,0,0,0.4)'; g.fillRect(X, LID - 0.6, W, 1.8); g.fillRect(X, LOW - 3, W, 3); g.fillStyle = 'rgba(255,252,238,0.55)'; g.fillRect(X, TOP, W, 1.5)
    g.restore(); g.strokeStyle = 'rgba(8,4,2,0.55)'; g.lineWidth = 1.5; slab(g, X, TOP, W, LOW - TOP, 4); g.stroke()
    if (!home) return
    // It stands right: a green seal with a tick.
    glow(g, 50, 30, 44, '#38e07c', 0.55); g.fillStyle = 'rgba(0,0,0,0.42)'; disc(g, 51.5, 32.5, 21.5); g.fill(); g.fillStyle = '#ffffff'; disc(g, 50, 29.5, 21.5); g.fill(); g.fillStyle = '#12924a'; disc(g, 50, 29.5, 18.4); g.fill()
    g.strokeStyle = '#ffffff'; g.lineWidth = 5.6; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(41, 30.4); g.lineTo(47.6, 37); g.lineTo(59.6, 22.6); g.stroke()
  })
}
