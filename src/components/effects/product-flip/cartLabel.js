// Draws everything printed on the cartridge from the registry entry:
// front label, facts sticker on the back, title strip on the top edge.
import { artFor } from './art'
import { DRAW_ONCE } from './cart'
import { paletteFor, sealFor } from './palettes'

export const LABEL = { w: 1024, h: 872, band: 232 }
const SANS = '"Work Sans", Geist, system-ui, sans-serif'
const MONO = '"Geist Mono", ui-monospace, monospace'

const surface = (w, h) => {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h
  return [cv, cv.getContext('2d', DRAW_ONCE)]
}
// Largest size that fits the width (and one or two lines).
function fit(c, words, maxW, sizes) {
  for (const { size, lines } of sizes) {
    c.font = `800 ${size}px ${SANS}`
    if (lines === 1) { if (c.measureText(words.join(' ')).width <= maxW) return { size, rows: [words.join(' ')] }; continue }
    for (let i = 1; i < words.length; i++) {
      const rows = [words.slice(0, i).join(' '), words.slice(i).join(' ')]
      if (rows.every((r) => c.measureText(r).width <= maxW)) return { size, rows }
    }
  }
  return { size: 64, rows: [words.join(' ')] }
}
const wrap = (c, str, maxW) => str.split(' ').reduce((rows, word) => {
  const next = rows.length ? `${rows[rows.length - 1]} ${word}` : word
  if (rows.length && c.measureText(next).width <= maxW) rows[rows.length - 1] = next
  else rows.push(word)
  return rows
}, [])

export function drawFront(game, no, width = LABEL.w) {
  const p = paletteFor(game.slug)
  const k = width / LABEL.w
  const [cv, c] = surface(width, Math.round(LABEL.h * k))
  c.scale(k, k)
  c.fillStyle = p.hi; c.fillRect(0, 0, LABEL.w, LABEL.h)

  c.save()
  c.translate(0, LABEL.band); c.scale(LABEL.w / 100, LABEL.w / 100)
  c.beginPath(); c.rect(0, 0, 100, 64); c.clip()
  artFor(game.slug).art(c, p)
  c.restore()

  c.fillStyle = p.ink; c.fillRect(0, LABEL.band - 9, LABEL.w, 9)
  const { size, rows } = fit(c, game.title.toUpperCase().split(' '), 770, [
    { size: 168, lines: 1 }, { size: 140, lines: 1 }, { size: 118, lines: 1 }, { size: 98, lines: 2 }, { size: 84, lines: 2 }, { size: 104, lines: 1 }, { size: 90, lines: 1 },
  ])
  c.textAlign = 'left'; c.textBaseline = 'middle'; c.letterSpacing = `${-size * 0.035}px`
  c.font = `800 ${size}px ${SANS}`
  rows.forEach((r, i) => c.fillText(r, 42, LABEL.band / 2 + size * 0.04 + (i - (rows.length - 1) / 2) * size * 0.93))
  c.letterSpacing = '0px'

  // number seal
  c.fillStyle = sealFor(p); c.beginPath(); c.arc(918, LABEL.band / 2 - 4, 70, 0, 7); c.fill()
  c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = `800 66px ${SANS}`; c.fillText(String(no).padStart(2, '0'), 918, LABEL.band / 2)
  return cv
}

export function drawBack(game) {
  const p = paletteFor(game.slug)
  const [cv, c] = surface(768, 520)
  c.fillStyle = p.hi; c.fillRect(0, 0, 768, 520)
  c.strokeStyle = p.ink; c.lineWidth = 8; c.strokeRect(22, 22, 724, 476)
  c.fillStyle = p.ink; c.textBaseline = 'alphabetic'; c.textAlign = 'left'
  c.font = `800 62px ${SANS}`; c.fillText('Game facts', 48, 98); c.fillRect(46, 118, 676, 14)
  const facts = [['Title', game.title], ['Category', game.category], ['Difficulty', null], ['A round takes', `about ${game.estMinutes} min`]]
  facts.forEach(([k, v], i) => {
    const y = 178 + i * 58
    c.fillStyle = p.ink; c.textAlign = 'left'; c.font = `500 34px ${SANS}`; c.fillText(k, 48, y)
    c.textAlign = 'right'; c.font = `800 34px ${SANS}`
    if (v) c.fillText(v, 720, y)
    else for (let d = 0; d < 5; d++) { c.fillStyle = d < game.difficulty ? p.shell : `${p.ink}26`; c.fillRect(562 + d * 33, y - 27, 25, 30) }
    c.fillStyle = `${p.ink}40`; c.fillRect(46, y + 16, 676, 3)
  })
  c.fillStyle = p.ink; c.textAlign = 'left'; c.font = `500 29px ${SANS}`
  wrap(c, game.desc, 670).slice(0, 2).forEach((r, i) => c.fillText(r, 48, 432 + i * 38))
  return cv
}

export function drawSpine(game, no) {
  const p = paletteFor(game.slug)
  const [cv, c] = surface(768, 84)
  c.fillStyle = p.hi; c.fillRect(0, 0, 768, 84)
  c.fillStyle = p.ink; c.textBaseline = 'middle'; c.font = `800 46px ${SANS}`; c.fillText(game.title.toUpperCase(), 28, 45, 600)
  c.textAlign = 'right'; c.font = `500 34px ${MONO}`; c.fillText(String(no).padStart(2, '0'), 742, 45)
  return cv
}

// Labels are painted once, so wait (briefly) for the page's own fonts.
export const fontsReady = () => Promise.race([
  Promise.all([document.fonts?.load(`800 60px ${SANS}`), document.fonts?.load(`500 30px ${SANS}`)]).catch(() => {}),
  new Promise((r) => setTimeout(r, 1500)),
])
