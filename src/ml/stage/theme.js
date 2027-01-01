// What the canvases know about the look: the colours and fonts of the element they stand in, as numbers.
import './tones.css'

export const TONES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']
const NAMED = ['good', 'bad', 'quiet', 'main', 'warm', 'cool']

let probe
function rgb(text) {
  const t = text.trim()
  if (/^#[\da-f]{6}$/i.test(t)) return [1, 3, 5].map((i) => parseInt(t.slice(i, i + 2), 16))
  if (/^\d+ \d+ \d+$/.test(t)) return t.split(' ').map(Number)
  const plain = t.match(/^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)/)
  if (plain) return plain.slice(1, 4).map(Number)
  probe ??= Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true })
  probe.clearRect(0, 0, 1, 1); probe.fillStyle = '#808080'; probe.fillStyle = t; probe.fillRect(0, 0, 1, 1)
  return [...probe.getImageData(0, 0, 1, 1).data.slice(0, 3)]
}

export function readTheme(el) {
  const css = getComputedStyle(el), get = (name) => rgb(css.getPropertyValue(name) || '#808080')
  const ink = get('--ink-1-c'), ground = get('--surface-1-c')
  const theme = {
    dark: ground[0] + ground[1] + ground[2] < 380,
    ink1: ink, ink2: get('--ink-2-c'), ink3: get('--ink-3-c'), ground, deep: get('--bg-c'), line: get('--line-c'),
    font: css.getPropertyValue('--font-sans') || 'sans-serif', mono: css.getPropertyValue('--font-mono') || 'monospace',
    marks: new Map(),
  }
  for (const t of TONES) theme[t] = get(`--ml-${t}`)
  for (const t of NAMED) theme[t] = get(`--ml-${t}`)
  // Colour words are made once: a canvas that gets the same string again has nothing to read.
  const made = new Map()
  theme.css = (c, alpha = 1) => {
    const list = typeof c === 'string' ? theme[c] ?? theme.quiet : c, a = Math.round(alpha * 50)
    const key = ((list[0] << 16) | (list[1] << 8) | list[2]) * 64 + a
    let s = made.get(key)
    if (!s) { if (made.size > 4000) made.clear(); made.set(key, s = a >= 50 ? `rgb(${list[0]} ${list[1]} ${list[2]})` : `rgb(${list[0]} ${list[1]} ${list[2]} / ${a / 50})`) }
    return s
  }
  return theme
}

/** The tone of thing number i: after the eighth the colours come again with another shape (marks.jsx). */
export const toneOf = (i) => (i >= 0 ? TONES[i % 8] : 'quiet')
export const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k].map(Math.round)

/** One scale from nothing to much: the ground, then one hue that gets stronger. */
export function oneSided(theme, hue = 'main') {
  const c = theme[hue], g = theme.ground, high = theme.dark ? mix(c, [255, 255, 255], 0.12) : mix(c, [0, 0, 0], 0.25)
  return (k) => { const v = k < 0 ? 0 : k > 1 ? 1 : k; return v < 0.75 ? mix(g, c, 0.05 + (v / 0.75) * 0.9) : mix(mix(g, c, 0.95), high, (v - 0.75) * 4) }
}
/** Two hues that meet in the grey of nothing: k from −1 to 1. */
export function twoSided(theme) {
  const zero = mix(theme.ground, theme.ink3, 0.16)
  return (k) => mix(zero, k < 0 ? theme.cool : theme.warm, Math.min(1, Math.abs(k)) ** 0.85)
}
/** Words on a filled ground: the lighter or the darker ink. */
export const inkOn = (c) => ((c[0] * 299 + c[1] * 587 + c[2] * 114) / 1000 > 138 ? [16, 14, 20] : [250, 250, 252])
