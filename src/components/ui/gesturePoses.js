// The choreography behind GestureHint. at(t) says where everything is t seconds
// into a step: x, y what the thing does, hx, hy where the hand is, down whether
// it presses. Every step begins and ends with everything at rest.
const ramp = (t, a, b) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k < 0.5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2 }
// Let go: back past the middle a little, then still.
const settle = (t) => (t <= 0 ? 1 : Math.exp(-5.2 * t) * Math.cos(6.5 * t))
const PULL = 1.15 // the moment the hand lets go

const pull = (t, lift) => {
  const p = ramp(t, 0.35, 1.05)
  const held = t < PULL
  const k = held ? p : settle(t - PULL)
  const home = 1 - ramp(t, 1.45, 2.15) // the empty hand walks back
  const h = held ? p : home
  return { x: -k, y: -k * lift, hx: -h, hy: -h * lift + Math.sin(h * Math.PI) * lift * 0.5, down: t > 0.24 && held }
}

const SIGN = { '←': [1, 0], '→': [-1, 0], '↑': [0, 1], '↓': [0, -1] }
const BEAT = 0.95 // one key

export const POSES = {
  'drag-x': { secs: 2.4, at: (t) => pull(t, 0) },
  drag: { secs: 2.4, at: (t) => pull(t, 0.5) },
  // A stroke from left to right; x is how far it has come.
  draw: { secs: 2.4, at: (t) => { const p = ramp(t, 0.35, 1.45); const back = 1 - ramp(t, 1.75, 2.35); const k = t < 1.75 ? p : back; return { x: k, y: 0, hx: k, hy: 0, down: t > 0.24 && t < 1.55 } } },
  tap: { secs: 1.5, at: (t) => ({ x: 0, y: 0, hx: 0, hy: 0, down: t > 0.45 && t < 0.72, fire: t > 0.5 }) },
  sweep: { secs: 2.8, at: (t) => { const a = (t / 2.8) * Math.PI * 2; const x = Math.sin(a); const y = -Math.sin(a) * Math.cos(a); return { x, y, hx: x, hy: y } } },
  scroll: { secs: 2, at: (t) => { const y = ramp(t, 0.3, 0.85) * (1 - ramp(t, 1.1, 1.8)); return { x: 0, y, hx: 0, hy: y, down: t > 0.2 && t < 0.95 } } },
  zoom: { secs: 2, at: (t) => { const y = ramp(t, 0.3, 0.85) * (1 - ramp(t, 1.1, 1.8)); return { x: 0, y, hx: 0, hy: y, down: t > 0.2 && t < 1.8 } } },
  keys: {
    secs: BEAT * 2 + 0.3,
    at: (t, keys) => {
      const i = Math.min(keys.length - 1, Math.floor(t / ((BEAT * 2) / keys.length)))
      const u = t - i * ((BEAT * 2) / keys.length) - 0.12
      const k = ramp(u, 0, 0.22) * (1 - ramp(u, 0.28, 0.75))
      const [x, y] = SIGN[keys[i]] || [0, 0]
      return { x: x * k * 0.8, y: y * k * 0.8, hx: 0, hy: 0, key: u > 0 && u < 0.3 ? i : -1 }
    },
  },
}
