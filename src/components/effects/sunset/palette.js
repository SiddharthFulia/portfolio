// The sky at every hour. Each row is a moment `at` of the evening, from 0 (the
// top of the page) through 0.5 (the sun touches the horizon) to 1 (the end).
//   sky     horizon, low, high, top
//   glow    light around the sun      sun     its disc
//   cloud   lit side, shaded side     land    the skyline
//   water   how the river tints what it mirrors
const DAY = [
  { at: 0,    sky: ['#fccf8c', '#fbe5c1', '#dee7ec', '#a9cae6'], glow: '#ffbf60', sun: '#fff7de', cloud: ['#fffaf0', '#dfdadd'], land: '#4f5b62', water: '#e9f0f2' },
  { at: 0.2,  sky: ['#fdbf6e', '#fbdcae', '#e6dcd3', '#aec4dc'], glow: '#ffb14e', sun: '#fff3d4', cloud: ['#fff1d8', '#d9c6c4'], land: '#5a5552', water: '#ecdccb' },
  { at: 0.36, sky: ['#fb9147', '#fbb87c', '#e2b9ab', '#a0a5c8'], glow: '#ff8a35', sun: '#ffe3a4', cloud: ['#ffd2a0', '#bd8f9c'], land: '#46343a', water: '#dcb7a4' },
  { at: 0.5,  sky: ['#f4592c', '#f58358', '#d08790', '#7c78a8'], glow: '#ff5a22', sun: '#ffc777', cloud: ['#ff9d6b', '#94607e'], land: '#2b1c29', water: '#c08a86' },
  { at: 0.6,  sky: ['#d3502f', '#a94a5c', '#5a3f70', '#2b2a57'], glow: '#d8432c', sun: '#ff7a45', cloud: ['#d2606a', '#3d2e58'], land: '#150f1e', water: '#9b7f96' },
  { at: 0.72, sky: ['#6f4a63', '#3a3d6b', '#1b2a56', '#0e1838'], glow: '#7a3a4a', sun: '#c8452f', cloud: ['#4f456f', '#1a2246'], land: '#080a16', water: '#8f98b4' },
  { at: 0.85, sky: ['#26304f', '#17244a', '#0c1632', '#070c20'], glow: '#2a2540', sun: '#7a2a20', cloud: ['#1f2b4e', '#0c142e'], land: '#04060d', water: '#8d98b6' },
  { at: 1,    sky: ['#121a30', '#0c1328', '#070b1a', '#03050d'], glow: '#10142a', sun: '#3a1410', cloud: ['#131b34', '#080d1d'], land: '#020308', water: '#8a96b8' },
]
// With the dark theme it starts at dusk.
const DUSK = [
  { at: 0,    sky: ['#cf5a34', '#8b3f55', '#2f2450', '#121533'], glow: '#d9502c', sun: '#ffae66', cloud: ['#b9525c', '#271f42'], land: '#0f0b18', water: '#8f7792' },
  { at: 0.5,  sky: ['#b9482f', '#6d3752', '#251f47', '#0d112b'], glow: '#c23c24', sun: '#ff7d45', cloud: ['#8d4157', '#1c193a'], land: '#0b0914', water: '#8a7894' },
  { at: 0.6,  sky: ['#7f3f45', '#40305a', '#171d42', '#0a0f27'], glow: '#7d3038', sun: '#d9482f', cloud: ['#553658', '#141733'], land: '#080812', water: '#8890ae' },
  DAY[6], DAY[7],
]

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
const flat = (row) => ({ at: row.at, c: [...row.sky, row.glow, row.sun, ...row.cloud, row.land, row.water].flatMap(rgb) })
const ROWS = { light: DAY.map(flat), dark: DUSK.map(flat) }

// Ten colours as 30 numbers, in the order sky, glow, sun, cloud, land, water.
export function coloursAt(theme, at, out) {
  const rows = ROWS[theme]
  let i = 1
  while (i < rows.length - 1 && rows[i].at < at) i++
  const a = rows[i - 1], b = rows[i], f = Math.min(1, Math.max(0, (at - a.at) / (b.at - a.at)))
  for (let k = 0; k < 30; k++) out[k] = a.c[k] + (b.c[k] - a.c[k]) * f
  return out
}
