// The four kinds of light. Each has its own colours, its own way to cross from
// hand to hand and its own sparks; hum.js gives each its own chord.
//
// strands(beam, u, add): one beam as the threads it is drawn with. u: how big
// the hand is on the screen, 1 at about 150 px from wrist to knuckle. Every
// thread starts and ends exactly in the two fingertips; only the way bends.
const linear = (hex) => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2)

export const WAVE = 0, FIRE = 1, SILK = 2, BOLT = 3
const thread = { core: 1.6, halo: 5, amp: 0, freq: 1, speed: 1, seed: 0, gain: 1, white: 1, kind: WAVE, flow: 0 }

const LOOKS = [
  {
    key: 'prism', label: 'Prism', hue: '#ff3d7f',
    tips: ['#ffa726', '#ff3d7f', '#8f5bff', '#1fb6ff', '#1fe39a'],
    dust: { rate: 16, near: 70, fall: 0, drag: 2.2, life: 0.8, speed: 60, size: 1.1 },
    strands({ finger: f, near, long, size }, u, add) {
      const calm = Math.min(long, size * 4)
      add({ core: (1.5 + 1.8 * near) * u, halo: (5 + 7 * near) * u, amp: calm * 0.018, freq: 1.2, speed: 1.6, seed: f * 1.3, gain: 0.8 + 0.9 * near, white: 0.85 + 1.3 * near, flow: 2.2 })
      // Two fine threads beside it that carry the neighbours' colours: the light falls apart like in glass.
      for (const s of [-1, 1]) add({ core: 0.8 * u, halo: 2.6 * u, amp: s * calm * (0.05 - 0.02 * near), freq: 0.5, speed: 0.7, seed: f * 1.3 + 1.2, gain: 0.5, white: 0.12, shift: s })
    },
  },
  {
    key: 'ember', label: 'Ember', hue: '#ff7a1f',
    tips: ['#ffc14d', '#ff9425', '#ff6a14', '#ff430f', '#ff2a1c'],
    dust: { rate: 46, near: 150, fall: 280, drag: 0.9, life: 1.2, speed: 100, size: 1.7 },
    strands({ finger: f, near, long, size }, u, add) {
      const wild = Math.min(long, size * 3)
      for (let i = 0; i < 3; i++) add({ core: (i ? 0.9 : 1.7 + 1.6 * near) * u, halo: (i ? 3 : 7 + 6 * near) * u, amp: wild * (0.055 + 0.05 * i), freq: 2 + i * 0.7, speed: 1.3 + i * 0.5, seed: f * 7.1 + i * 3.7, gain: (i ? 0.5 : 0.85) + 0.5 * near, white: i ? 0.2 : 0.5 + 1.1 * near, kind: FIRE, flow: 3.4 })
    },
  },
  {
    key: 'silk', label: 'Silk', hue: '#38c6ff',
    tips: ['#6ff5dc', '#35d0ff', '#4a90ff', '#7f73ff', '#c08cff'],
    dust: { rate: 7, near: 26, fall: -26, drag: 1.6, life: 1.9, speed: 22, size: 1.5 },
    strands({ finger: f, near, long, size }, u, add) {
      const wide = Math.min(long * 0.11, size * 0.42)
      for (let i = 0; i < 6; i++) add({ core: 0.75 * u, halo: 2.4 * u, amp: wide * (0.35 + 0.65 * Math.cos(i * 1.05)), freq: 2, speed: 0.8, seed: f * 0.9 + i * 0.46, gain: 0.36 + 0.5 * near, white: 0.1 + 0.6 * near, kind: SILK, flow: 1.5 })
    },
  },
  {
    key: 'storm', label: 'Storm', hue: '#8a7bff',
    tips: ['#7fd4ff', '#86a3ff', '#8a7bff', '#a869ff', '#d45cff'],
    dust: { rate: 5, near: 90, fall: 40, drag: 3, life: 0.45, speed: 190, size: 1 },
    strands({ finger: f, near, long, size }, u, add) {
      const wild = Math.min(long, size * 3.2)
      add({ core: (1.1 + 1.5 * near) * u, halo: (4.5 + 5 * near) * u, amp: wild * 0.1, freq: 5, speed: 3.2, seed: f * 11.3, gain: 0.75 + 0.8 * near, white: 0.8 + 1.4 * near, kind: BOLT })
      add({ core: 0.7 * u, halo: 2.2 * u, amp: wild * 0.14, freq: 7, speed: 2.3, seed: f * 11.3 + 5.1, gain: 0.5, white: 0.35, kind: BOLT })
      if (near > 0.12) add({ core: 0.8 * u, halo: 2.4 * u, amp: wild * 0.2, freq: 6, speed: 4.6, seed: f * 11.3 + 8.4, gain: 0.7 * near, white: near, kind: BOLT })
    },
  },
]
for (const look of LOOKS) {
  look.colors = look.tips.map(linear)
  look.strands = ((own) => (beam, u, each) => own(beam, u, (more) => each({ ...thread, ...more })))(look.strands)
}
/** The veins of a hand without a picture: the same in every look, a pulse runs to the fingertip. */
export const VEIN = { ...thread, core: 0.9, halo: 3.6, gain: 0.34, white: 0.16, flow: 1.5 }
export default LOOKS
export const lookOf = (key) => LOOKS.find((l) => l.key === key) ?? LOOKS[0]
