// Grain colours, mixed from the site's tokens so both themes stay in tune.
const read = (style, name) => {
  const v = style.getPropertyValue(name).trim()
  if (v.startsWith('#')) return [1, 3, 5].map((i) => parseInt(v.slice(i, i + 2), 16) / 255)
  return v.split(/[\s,]+/).map((x) => Number(x) / 255)
}
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)

export default function palette() {
  const root = document.documentElement
  const s = getComputedStyle(root)
  const bg = read(s, '--bg-c'), ink = read(s, '--ink-1-c'), accent = read(s, '--accent-c'), rose = read(s, '--rose')
  if (root.dataset.theme === 'light') {
    // On paper the body is drawn like a pencil study: shadow is ink, light is bare.
    const flame = [0.93, 0.47, 0.05]
    return {
      lit: mix(bg, ink, 0.2), dark: mix(bg, ink, 0.84), warm: mix(mix(bg, accent, 0.5), ink, 0.05),
      ember: mix(accent, rose, 0.35), hot: flame,
    }
  }
  return {
    lit: mix(ink, accent, 0.05), dark: mix(bg, ink, 0.12), warm: mix(accent, ink, 0.3),
    ember: mix(accent, rose, 0.4), hot: mix(accent, [1, 1, 1], 0.42),
  }
}
