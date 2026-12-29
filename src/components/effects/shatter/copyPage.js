// A copy of what is on screen, made so that each piece of glass can hold only
// the elements that lie on it.
//
// One walk reads the page and builds a tree: large boxes are taken apart, small
// ones (a card, a heading, a button) are kept whole with their own layout. Every
// box is then placed by numbers, so leaving out its neighbours moves nothing.
// The copy keeps the classes, so it looks right in both themes. It has no ids, no
// links, nothing typed and nothing that plays.
import { touches } from './cracks'

const SKIP = new Set(['SCRIPT', 'STYLE', 'LINK', 'TEMPLATE', 'NOSCRIPT', 'AUDIO', 'IFRAME', 'OBJECT', 'EMBED'])
const DROP = ['id', 'name', 'for', 'href', 'value', 'checked', 'tabindex', 'role', 'autofocus', 'contenteditable', 'src', 'poster', 'autoplay', 'loop', 'data-shatter']
// What an animation or the pointer may have changed. A copy has neither, so it gets the numbers.
const LIVE = ['opacity', 'transform', 'translate', 'rotate', 'scale', 'filter', 'clip-path', 'color', 'background-color', 'border-color', 'box-shadow', 'outline', 'outline-offset']
// antd takes its styles away with the last button of the old page.
const BUTTON = [...LIVE, 'border-width', 'border-style', 'border-radius', 'padding', 'font-size', 'font-weight', 'line-height', 'display', 'align-items', 'justify-content', 'gap']
const MOST_BOXES = 900

const near = (a, b) => Math.abs(a - b) < 0.001
const field = (el) => el.tagName === 'INPUT' || el.tagName === 'TEXTAREA'

// Decoration that waits for the pointer, such as the glow of a card. Taking it out moves nothing.
const unseen = (el) => { const css = getComputedStyle(el); return css.opacity === '0' && css.position === 'absolute' }

const again = (c) => {
  const n = c.cloneNode(false)
  if (c.width && c.height) n.getContext('2d').drawImage(c, 0, 0)
  return n
}

export function copyPage(link, deadline) {
  const w = document.documentElement.clientWidth, h = window.innerHeight
  const moving = new Set(document.getAnimations().map((a) => a.effect?.target))
  let boxes = 0

  const freeze = (el, copy) => {
    const antd = el.classList.contains('ant-btn')
    if (!antd && !moving.has(el) && !link.contains(el) && el !== document.activeElement) return
    const now = getComputedStyle(el)
    for (const p of antd ? BUTTON : LIVE) copy.style.setProperty(p, now.getPropertyValue(p))
  }

  const clean = (el, copy) => {
    for (const a of DROP) if (a !== 'src' || el.tagName !== 'IMG') copy.removeAttribute(a)
    if (field(el)) {
      if (el.value) copy.removeAttribute('placeholder')
      copy.value = ''
    }
    if (el.tagName === 'IMG') { copy.loading = 'eager'; copy.decoding = 'sync' }
    freeze(el, copy)
    return copy
  }

  // The picture a canvas or a film shows now. WebGL forgets it once it was on
  // screen: 'still' asks the effect to draw it again.
  const photo = (el) => {
    const film = el.tagName === 'VIDEO'
    const c = document.createElement('canvas')
    for (const { name, value } of el.attributes) c.setAttribute(name, value)
    if (!film) el.dispatchEvent(new Event('still'))
    c.width = film ? el.videoWidth : el.width
    c.height = film ? el.videoHeight : el.height
    if (c.width && c.height) c.getContext('2d').drawImage(el, 0, 0)
    return clean(el, c)
  }

  // A small box with everything in it.
  const whole = (el) => {
    if (SKIP.has(el.tagName)) return document.createElement('span')
    if (el.tagName === 'CANVAS' || el.tagName === 'VIDEO') return photo(el)
    if (el instanceof SVGElement) {
      const c = el.cloneNode(true)
      for (const part of [c, ...c.querySelectorAll('[id]')]) part.removeAttribute('id')
      freeze(el, c)
      return c
    }
    const c = clean(el, el.cloneNode(false))
    for (const n of el.childNodes) {
      if (n.nodeType === 3) c.append(n.data)
      else if (n.nodeType === 1 && !unseen(n)) c.append(whole(n))
    }
    if (el.tagName === 'SELECT') c.selectedIndex = -1
    return c
  }

  // `from` is where the parent's content box starts, `room` the part of the screen it leaves open.
  const read = (el, from, room) => {
    if (SKIP.has(el.tagName) || el.dataset?.shatterLayer !== undefined || el.dataset?.lamp !== undefined) return []
    if (el.checkVisibility && !el.checkVisibility({ opacityProperty: true }) && getComputedStyle(el).display !== 'contents') return []
    if (++boxes > MOST_BOXES || performance.now() > deadline) throw new Error('too much')
    const css = getComputedStyle(el), r = el.getBoundingClientRect()
    if (css.display === 'contents') return [...el.children].flatMap((k) => read(k, from, room))
    const box = { l: Math.max(r.left, room.l), t: Math.max(r.top, room.t), r: Math.min(r.right, room.r), b: Math.min(r.bottom, room.b) }
    const seen = box.l < box.r && box.t < box.b
    if (!seen && r.width && r.height) return []

    const m = css.transform === 'none' ? new DOMMatrix() : new DOMMatrix(css.transform)
    const straight = near(m.m11, 1) && near(m.m12, 0) && near(m.m21, 0) && near(m.m22, 1) && near(m.m13, 0) && near(m.m23, 0)
      && (css.rotate ?? 'none') === 'none' && (css.scale ?? 'none') === 'none'
    const kids = [...el.children]
    const large = r.width * r.height > w * h * 0.12 || r.bottom > h + 40 || r.top < -40 || el.getElementsByTagName('*').length > 40
    const apart = !seen || (large && straight && kids.length > 0 && !(el instanceof SVGElement)
      && ![...el.childNodes].some((n) => n.nodeType === 3 && n.data.trim())
      && !kids.some((k) => getComputedStyle(k).display.startsWith('inline')))

    const copy = apart ? clean(el, el.cloneNode(false)) : whole(el)
    // Turned or enlarged boxes are placed by their middle and keep their transform, without its shift.
    const [bw, bh] = straight ? [r.width, r.height] : [el.offsetWidth || r.width, el.offsetHeight || r.height]
    const x = r.left + (r.width - bw) / 2 - from[0], y = r.top + (r.height - bh) / 2 - from[1]
    m.m41 = 0; m.m42 = 0
    copy.style.cssText += `;position:absolute!important;left:${x}px!important;top:${y}px!important;right:auto!important;bottom:auto!important;`
      + `width:${bw + 0.05}px!important;height:${bh}px!important;min-width:0!important;max-width:none!important;min-height:0!important;max-height:none!important;`
      + `box-sizing:border-box!important;margin:0!important;grid-area:auto!important;translate:none!important;transform:${straight ? 'none' : m}!important;`
    if (!apart) return [{ copy, box, drawn: copy.tagName === 'CANVAS' && { x, y, w: bw, h: bh, l: r.left, t: r.top } }]

    const cut = css.overflowX !== 'visible' || css.overflowY !== 'visible'
    const start = [r.left + el.clientLeft, r.top + el.clientTop]
    const parts = kids.flatMap((k) => read(k, start, cut && seen ? box : room))
    if (!seen && !parts.length) return []
    // Children may stand out of their box.
    const all = parts.reduce((a, p) => ({ l: Math.min(a.l, p.box.l), t: Math.min(a.t, p.box.t), r: Math.max(a.r, p.box.r), b: Math.max(a.b, p.box.b) }), seen ? box : parts[0].box)
    return [{ copy, box: all, parts }]
  }

  const tree = [...document.body.children].flatMap((el) => read(el, [0, 0], { l: 0, t: 0, r: w, b: h }))

  const build = (node, poly, area) => {
    if (!touches(node.box, poly)) return null
    if (node.drawn) return crop(node, area)
    if (!node.parts) {
      const c = node.copy.cloneNode(true)
      const from = node.copy.getElementsByTagName('canvas')
      if (from.length) [...c.getElementsByTagName('canvas')].forEach((n, i) => n.replaceWith(again(from[i])))
      return c
    }
    const c = node.copy.cloneNode(false)
    for (const part of node.parts) { const k = build(part, poly, area); if (k) c.append(k) }
    return c
  }

  // A canvas: only the part that is on this piece.
  const crop = ({ copy, box, drawn }, area) => {
    const l = Math.max(area.l, box.l), t = Math.max(area.t, box.t)
    const wide = Math.min(area.r, box.r) - l, high = Math.min(area.b, box.b) - t
    if (wide <= 0 || high <= 0 || !copy.width || !copy.height) return null
    const kx = copy.width / drawn.w, ky = copy.height / drawn.h
    const c = copy.cloneNode(false)
    c.width = Math.ceil(wide * kx); c.height = Math.ceil(high * ky)
    c.getContext('2d').drawImage(copy, (drawn.l - l) * kx, (drawn.t - t) * ky)
    for (const [side, v] of [['left', drawn.x + l - drawn.l], ['top', drawn.y + t - drawn.t], ['width', wide], ['height', high]]) c.style.setProperty(side, `${v}px`, 'important')
    return c
  }

  return { w, h, piece: (poly, area) => tree.map((n) => build(n, poly, area)).filter(Boolean) }
}
