// Puts one view into an element: its colours, its size, when it is drawn, and the small card with the numbers of what is pointed at.
import { still } from '../../components/redesign/motion'
import { label, told } from './fmt.js'
import { readTheme } from './theme.js'
import { Track } from './ticker.js'

const all = new Set()
let watch, sizes, seen
// One observer of each kind for all pictures of a page.
function begin() {
  if (watch) return
  const again = () => { for (const h of all) h.recolour() }
  watch = new MutationObserver(again)
  watch.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
  document.fonts?.addEventListener?.('loadingdone', again)
  window.addEventListener('resize', () => { for (const h of all) h.measure() }) // zooming changes the density of the pixels
  sizes = new ResizeObserver((list) => { for (const e of list) e.target.host?.measure() })
  seen = new IntersectionObserver((list) => { for (const e of list) if (e.target.host) e.target.host.track.see(e.isIntersecting) }, { rootMargin: '80px' })
}

export class Host {
  constructor(box, def, { small = false, names = null, opts = null, onPress = null } = {}) {
    begin()
    this.box = box; this.def = def; this.onPress = onPress; this.view = null; this.tip = null; this.over = false
    this.env = { theme: readTheme(box), small, names: names ?? {}, opts: opts ?? {}, still }
    this.track = new Track((k) => this.safe(() => this.pane.draw(k)), () => this.#aim())
    this.pane = def.make(box, this.env, this)
    box.host = this
    all.add(this)
    this.measure()
    sizes.observe(box); seen.observe(box)
    if (!small) this.#listen()
  }
  /** One picture that fails must not take the page with it. */
  safe(f) { if (this.broken) return; try { f() } catch (e) { this.broken = true; this.box.dataset.broken = ''; if (import.meta.env?.DEV) console.error('ml/stage:', e) } }

  show(view, ms = 0, flat = false) {
    if (this.broken) { this.broken = false; delete this.box.dataset.broken }
    this.view = view
    const time = this.pane.ms = still() ? 0 : ms // a pane may want to know how long the change lasts
    this.safe(() => this.pane.to(view, this.track.at))
    this.track.run(time, flat)
    if (this.env.small) return
    // Described when it rests. A picture that never rests is described too: soon after its first change, then every two seconds.
    const now = performance.now()
    this.due ??= now + (this.described ? 2000 : 500)
    clearTimeout(this.later)
    this.later = setTimeout(() => this.#describe(), Math.max(0, Math.min(500, this.due - now)))
  }
  #describe() { this.due = null; this.described = true; this.safe(() => this.box.setAttribute('aria-label', told(this.def.words(this.view, this.env.names)))) }
  set(env) { Object.assign(this.env, env); this.safe(() => this.pane.look()); this.track.again() }
  recolour() { this.env.theme = readTheme(this.box); this.safe(() => this.pane.look()); this.track.again() }
  measure() {
    const w = this.box.clientWidth, h = this.box.clientHeight, dpr = Math.min(window.devicePixelRatio || 1, 3)
    if (!w || !h || (w === this.w && h === this.h && dpr === this.dpr)) return
    this.w = w; this.h = h; this.dpr = dpr
    this.safe(() => this.pane.size(w, h, dpr))
    this.hide()
    if (this.track.seen) this.safe(() => this.pane.draw(this.track.at)) // at once, or the picture is empty for a moment
    else this.track.again()
  }

  // ── Pointing ──
  #listen() {
    const b = this.box, { signal } = (this.gone = new AbortController()), on = (type, f, o) => b.addEventListener(type, f, { signal, ...o })
    const place = (e) => { const r = b.getBoundingClientRect(); this.px = ((e.clientX - r.left) / r.width) * b.clientWidth; this.py = ((e.clientY - r.top) / r.height) * b.clientHeight; this.touch = e.pointerType !== 'mouse' }
    let down = null
    on('pointermove', (e) => { if (e.pointerType === 'mouse') { place(e); this.over = true; this.#aim() } else if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 10) down = null })
    on('pointerleave', (e) => { if (e.pointerType === 'mouse') this.hide() })
    on('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY } })
    on('pointercancel', () => { down = null })
    on('pointerup', (e) => {
      if (!down) return
      down = null; place(e); this.over = true; this.#aim()
      if (this.found?.seek !== undefined) this.onPress?.(this.found.seek)
      if (this.found && this.touch) document.addEventListener('pointerdown', (o) => { if (!b.contains(o.target)) this.hide() }, { once: true, signal })
    })
  }
  #aim() {
    if (!this.over || this.broken || !this.pane.at) return
    let found = null
    this.safe(() => { found = this.pane.at(this.px, this.py, this.touch ? 30 : 20) })
    this.found = found
    if (!found) { if (this.pane.hover) { this.pane.hover = null; this.track.again() } if (this.tip) this.tip.hidden = true; return }
    const same = this.pane.hover && found.key && Object.keys(found.key).every((k) => this.pane.hover[k] === found.key[k])
    this.pane.hover = found.key
    this.#card(found)
    if (!same) { this.pane.point?.(); this.track.again() }
  }
  hide() { this.over = false; this.found = null; if (this.pane?.hover) { this.pane.hover = null; this.pane.point?.(); this.track.again() } if (this.tip) this.tip.hidden = true }
  #card({ x, y, title, rows, tone }) {
    const t = (this.tip ??= this.box.appendChild(Object.assign(document.createElement('div'), { className: 'mls-tip' })))
    const put = (tag, text, to) => { const e = document.createElement(tag); e.textContent = this.def.raw ? text : label(text); to.append(e); return e }
    t.replaceChildren()
    if (title) { const b = put('b', title, t); if (tone) b.style.setProperty('--tone', `var(--ml-${tone})`), (b.dataset.tone = '') }
    const list = document.createElement('dl')
    for (const [name, value] of rows ?? []) { const row = document.createElement('div'); put('dt', name, row); put('dd', value, row); list.append(row) }
    t.append(list)
    t.hidden = false
    const w = t.offsetWidth, h = t.offsetHeight, W = this.box.clientWidth, H = this.box.clientHeight
    const right = x + 18 + w <= W, left = x - 18 - w >= 0, tx = right ? x + 18 : left ? x - 18 - w : Math.max(0, Math.min(W - w, x - w / 2))
    const ty = right || left ? y - h / 2 : y - h - 22 >= 0 ? y - h - 22 : y + 24
    t.style.translate = `${Math.round(tx)}px ${Math.round(Math.max(4 - h / 2, Math.min(H - h - 2, ty)))}px`
  }
  end() {
    clearTimeout(this.later)
    this.gone?.abort(); this.track.end(); all.delete(this); sizes.unobserve(this.box); seen.unobserve(this.box)
    this.pane.end?.(); this.tip?.remove(); delete this.box.host
  }
}
