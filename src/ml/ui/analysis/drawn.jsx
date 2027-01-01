// The picture a model draws of itself, for paper: the stage draws it once more where nobody sees it, in light colours and finely, and it is kept as an image.
//
//   await drawnOf({ page, frames, names })   →  { src, w, h, title, legend: [{ label, tone, shape, dash }] } of the first view that shows something and has room beside the data, or null
import { createRoot } from 'react-dom/client'
import { View } from '../../stage'

const WIDTH = 340, HIGH = 400, FINE = 3, PAPER = { '--ink-1-c': '17 17 20', '--ink-2-c': '70 70 76', '--ink-3-c': '107 107 112', '--surface-1-c': '255 255 255', '--bg-c': '255 255 255', '--line-c': '220 220 224', '--accent-c': '154 91 0' }
const turn = (ms) => new Promise((r) => { setTimeout(r, ms) })

/** All layers of a picture on one white sheet. null when there is nothing on them. */
function sheetOf(box) {
  const { host } = box, at = box.getBoundingClientRect(), out = Object.assign(document.createElement('canvas'), { width: Math.round(at.width * FINE), height: Math.round(at.height * FINE) }), g = out.getContext('2d')
  host.pane.size(host.w, host.h, FINE); host.pane.draw(1)
  g.fillStyle = '#fff'; g.fillRect(0, 0, out.width, out.height)
  for (const c of box.querySelectorAll('canvas')) { const r = c.getBoundingClientRect(); if (c.width && c.height) g.drawImage(c, (r.left - at.left) * FINE, (r.top - at.top) * FINE, r.width * FINE, r.height * FINE) }
  const d = g.getImageData(0, 0, out.width, out.height).data, seen = new Set()
  for (let i = 0; i < d.length && seen.size < 4; i += 4 * 97) seen.add((d[i] >> 4) * 256 + (d[i + 1] >> 4) * 16 + (d[i + 2] >> 4))
  return seen.size < 3 ? null : { src: out.toDataURL('image/png'), w: Math.round(at.width), h: Math.round(at.height) }
}

export async function drawnOf({ page, frames, names }) {
  if (!frames?.some((f) => f.views)) return null // a run that sent its curves only has drawn nothing: every picture would be waited for in vain
  const el = document.createElement('div'), { views = [], names: own } = page?.stage ?? {}
  el.dataset.theme = 'light'; el.setAttribute('aria-hidden', 'true')
  el.style.cssText = `position:fixed;left:0;top:0;width:${WIDTH}px;opacity:0;z-index:-1;pointer-events:none`
  for (const [name, value] of Object.entries(PAPER)) el.style.setProperty(name, value)
  document.body.append(el)
  const root = createRoot(el)
  try {
    for (const id of views.filter((v) => v !== 'values').slice(0, 5)) {
      root.render(<View key={id} id={id} frames={frames} at={frames.length - 1} names={{ ...names, ...own }} head high="auto" />)
      let box = null
      for (let i = 0; i < 60 && !(box?.host?.view && box.host.w); i++) { await turn(50); box = el.querySelector('.mls-box') }
      if (!box?.host?.view || box.host.broken) continue
      await turn(60) // the legend comes one step after the picture
      const sheet = box.offsetHeight <= HIGH && sheetOf(box); if (!sheet) continue
      const legend = [...el.querySelectorAll('.mls-legend li')].slice(0, 10).map((li) => { const m = li.querySelector('svg'), d = m?.querySelector('path'); return { label: li.textContent, tone: m && getComputedStyle(m).color, shape: d?.hasAttribute('stroke') ? null : d?.getAttribute('d'), dash: !!d?.getAttribute('stroke-dasharray') } })
      return { ...sheet, title: el.querySelector('.mls-title')?.textContent ?? '', legend }
    }
    return null
  } finally { root.unmount(); el.remove() }
}
