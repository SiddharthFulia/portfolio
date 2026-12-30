// Runs in the page from its first frame (addInitScript, see smoke-effects.mjs)
// and compares, about 30 times a second, every letter of every headline on
// screen with the texts, buttons and fields around it.
//
// A letter counts as what is drawn of it: its ink, turned and cut off by masks as
// it is on screen. window.__heads holds
//   hits    "headline | neighbour" → how deep a letter was in it, when, how often
//   drift   how far, in px, the words of a headline moved inside it
//   jump    how far the headline itself moved or grew on the page
//   frames  how often it looked, and `ms` since it saw the first headline
//   turned  how often it found letters that follow the pointer; `follows`: some should
// The site gives up motion for good when frames get slow. Under test they are, so
// the tier is held: a page where nothing moves would pass without a test.
// It starts over by itself on another page; window.__headsFresh() does it by hand.
export function watchHeadlines() {
  new MutationObserver(() => { const root = document.documentElement; if (root && root.dataset.tier !== 'high') root.dataset.tier = 'high' }).observe(document, { subtree: true, attributes: true, attributeFilter: ['data-tier'] })
  const log = (window.__heads = {})
  let rests, places, since, path, last = 0
  window.__headsFresh = () => { path = location.pathname; Object.assign(log, { frames: 0, ms: 0, hits: {}, drift: 0, jump: 0, where: '', turned: 0, follows: false }); rests = new Map(); places = new Map(); since = 0 }
  window.__headsFresh()

  const HEADS = 'h1, [data-ft], h2:has([data-word])', FIELDS = 'button, input, select, textarea, [role="button"], [role="tab"]'
  const range = document.createRange(), pen = document.createElement('canvas').getContext('2d'), inks = new Map()
  const cut = (a, b) => ({ left: Math.max(a.left, b.left), top: Math.max(a.top, b.top), right: Math.min(a.right, b.right), bottom: Math.min(a.bottom, b.bottom) })
  const shown = (el) => el.checkVisibility({ opacityProperty: true, visibilityProperty: true, contentVisibilityAuto: true }) && !el.closest('.sr-only')
  // The fixed bar an element is part of, such as the header of the site or of a game. A tall pinned stage is none.
  const barOf = (el) => { for (; el; el = el.parentElement) if (/fixed|sticky/.test(getComputedStyle(el).position) && el.offsetHeight < innerHeight / 4) return el; return null }

  // Where the drawing of a letter lies inside its line box, each side as a part of the box.
  function ink(letter, look) {
    const font = `${look.fontStyle} ${look.fontWeight} 100px ${look.fontFamily}`, key = `${letter}|${font}|${document.fonts.size}|${document.fonts.status}`
    if (!inks.has(key)) {
      pen.font = font
      const m = pen.measureText(letter), high = m.fontBoundingBoxAscent + m.fontBoundingBoxDescent
      inks.set(key, { left: -m.actualBoundingBoxLeft / m.width, right: m.actualBoundingBoxRight / m.width, top: (m.fontBoundingBoxAscent - m.actualBoundingBoxAscent) / high, bottom: (m.fontBoundingBoxAscent + m.actualBoundingBoxDescent) / high })
    }
    return inks.get(key)
  }
  const inside = (r, i) => ({ left: r.left + (r.right - r.left) * i.left, right: r.left + (r.right - r.left) * i.right, top: r.top + (r.bottom - r.top) * i.top, bottom: r.top + (r.bottom - r.top) * i.bottom })

  // What clip-path and overflow around an element leave to be seen.
  function masks(el, last) {
    const all = []
    for (; el && el !== last.parentElement; el = el.parentElement) {
      const look = getComputedStyle(el), r = el.getBoundingClientRect(), inset = /^inset\(([^)]*?)( round.*)?\)$/.exec(look.clipPath)
      if (/hidden|clip/.test(look.overflowX + look.overflowY)) all.push(r)
      if (!inset) continue
      const [t, right = t, b = t, l = right] = inset[1].split(' ').map((v, i) => parseFloat(v) * (v.endsWith('%') ? (i % 2 ? r.width : r.height) / 100 : 1))
      all.push({ left: r.left + l, top: r.top + t, right: r.right - right, bottom: r.bottom - b })
    }
    return all
  }
  const seen = (box, clips) => { for (const c of clips) box = cut(box, c); return box.right - box.left > 0.5 && box.bottom - box.top > 0.5 ? box : null }

  function lettersOf(head) {
    const out = [], base = head.getBoundingClientRect(), pieces = head.querySelectorAll('.ft i')
    if (pieces.length) { // cut out and turning, see effects/follow-text
      const clips = masks(pieces[0].parentElement, head)
      for (const el of pieces) {
        const look = getComputedStyle(el), n = (name) => parseFloat(look[name]), x = n('left') + n('paddingLeft'), y = n('top') + n('paddingTop')
        const box = inside({ left: x, right: x + n('width'), top: y, bottom: y + n('lineHeight') }, ink(el.dataset.c, look))
        const ox = n('left') + (n('paddingLeft') + n('width') + n('paddingRight')) / 2, oy = n('top') + (n('paddingTop') + n('lineHeight') + n('paddingBottom')) / 2, turn = new DOMMatrix(look.transform)
        const at = [[box.left, box.top], [box.right, box.top], [box.left, box.bottom], [box.right, box.bottom]].map(([px, py]) => { const p = turn.transformPoint(new DOMPoint(px - ox, py - oy)); return [p.x / p.w + ox + base.left, p.y / p.w + oy + base.top] })
        const xs = at.map((p) => p[0]), ys = at.map((p) => p[1])
        const drawn = seen({ left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) }, clips)
        out.push({ letter: el.dataset.c, box: drawn, rest: y })
      }
      return out
    }
    const walk = document.createTreeWalker(head, NodeFilter.SHOW_TEXT)
    for (let node = walk.nextNode(); node; node = walk.nextNode()) {
      if (!node.data.trim() || node.parentElement.closest('.sr-only')) continue
      const look = getComputedStyle(node.parentElement), clips = masks(node.parentElement, head)
      for (const { 0: letter, index } of node.data.matchAll(/\S/gu)) {
        range.setStart(node, index); range.setEnd(node, index + letter.length)
        const r = range.getBoundingClientRect()
        out.push({ letter, box: seen(inside(r, ink(letter, look)), clips), rest: r.top - base.top })
      }
    }
    return out
  }

  function neighbours(head, near) {
    const out = [], scrolled = window.scrollY > 0, bar = scrolled && barOf(head)
    const add = (el, r, name) => {
      if (r.width < 2 || r.height < 2 || r.bottom < near.top || r.top > near.bottom || r.right < near.left || r.left > near.right) return
      if (head.contains(el) || el.contains(head) || !shown(el) || (scrolled && barOf(el) !== bar)) return // the page scrolls away under a bar
      const box = seen({ left: r.left, top: r.top, right: r.right, bottom: r.bottom }, masks(el, document.body))
      if (box) out.push({ box, name: name.replace(/\s+/g, ' ').trim().slice(0, 30) })
    }
    for (const el of document.querySelectorAll(FIELDS)) add(el, el.getBoundingClientRect(), `<${el.tagName.toLowerCase()}> ${el.getAttribute('aria-label') || el.textContent || el.placeholder || ''}`)
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
    for (let node = walk.nextNode(); node; node = walk.nextNode()) {
      if (!node.data.trim() || /^(SCRIPT|STYLE|NOSCRIPT|OPTION)$/.test(node.parentElement.tagName)) continue
      range.selectNodeContents(node)
      for (const r of range.getClientRects()) add(node.parentElement, r, node.data)
    }
    return out
  }

  // Right after a frame is painted: during it, an effect may not have caught up yet.
  const frame = (now) => { requestAnimationFrame(frame); setTimeout(look, 0, now) }
  const look = (now) => {
    if (now - last < 30) return
    last = now
    if (path !== location.pathname) window.__headsFresh()
    const heads = [...document.querySelectorAll(HEADS)].filter((h) => { const r = h.getBoundingClientRect(); return r.height > 4 && r.bottom > 0 && r.top < innerHeight && shown(h) })
    if (!heads.length) return
    since ||= now
    log.ms = Math.round(now - since)
    log.frames++
    for (const head of heads) {
      const r = head.getBoundingClientRect(), letters = lettersOf(head), name = head.textContent.trim().slice(0, 40)
      if (!letters.length) continue
      if ('ft' in head.dataset) log.follows = true
      if (head.dataset.ft === 'on') log.turned++
      // Late fonts move words for a good reason, so each state of the fonts has its own places.
      const key = `${name}|${document.fonts.size}|${document.fonts.status}`
      const place = [r.top + window.scrollY, r.height], first = places.get(key) ?? places.set(key, place).get(key), was = rests.get(key) ?? rests.set(key, letters.map((l) => l.rest)).get(key)
      const jump = Math.max(...place.map((v, i) => Math.abs(v - first[i]))), drift = Math.max(...letters.map((l, i) => Math.abs(l.rest - (was[i] ?? l.rest))))
      if (jump > log.jump) { log.jump = Math.round(jump); log.where = `${name} at ${log.ms} ms` }
      if (drift > log.drift) log.drift = Math.round(drift)
      for (const { box, name: other } of neighbours(head, { left: r.left - 100, right: r.right + 100, top: r.top - 100, bottom: r.bottom + 100 })) {
        let by = 0
        for (const l of letters) if (l.box && Math.min(l.box.right, box.right) - Math.max(l.box.left, box.left) > 0.5) by = Math.max(by, Math.min(l.box.bottom, box.bottom) - Math.max(l.box.top, box.top))
        if (by <= 0.5) continue
        const hit = (log.hits[`${name} | ${other}`] ??= { px: 0, frames: 0 })
        hit.frames++
        if (by > hit.px) Object.assign(hit, { px: Math.round(by * 10) / 10, ms: log.ms })
      }
    }
  }
  requestAnimationFrame(frame)
}
