// The film at the top of the home page, tied to the scroll position.
//
// The stage stands still (position: sticky) over one short stretch of page.
// The film plays along that stretch, and from DOCK_FROM on it settles back into
// a rounded frame while the page comes up from below. The lower edge of the
// frame ends at the speed of the page, so when the stage lets go, the picture
// and the page are already moving as one.
//
// The layout says where the film comes to rest (`dock`) and how long the
// stretch is (`run`); this only moves between full screen and that box.
import { useEffect, useLayoutEffect, useRef } from 'react'

// The first 3 frames of the source mp4 were identical (static intro)
// and the source carried a small Gemini watermark in the lower-right.
// We dropped frames 1..3 and cropped the bottom off each frame
// (1280×720 → 1280×580) so the watermark is physically gone. Frame
// count + extract script reflect both edits.
export const FRAME_COUNT = 117
export const framePath = (n) => `/hero-frames/frame_${String(n).padStart(4, '0')}.webp`

const TIERS = {
  full:   { stride: 1, eager: 12, batch: 10 },
  mobile: { stride: 2, eager: 8,  batch: 6 },
}

// Shares of the stretch, 0..1
const DOCK_FROM = 0.44            // the film starts to settle into its frame
const TITLE_OUT = [0.27, 0.43]    // before that, the title flies past like the panels in the film
const LIQUID_OUT = [0.2, 0.38]    // the liquid lies on the full-screen picture only
const SHADE_OUT = [0.29, 0.43]    // the lights go up; from then on the frame holds just the picture
export const LIQUID_GONE = LIQUID_OUT[1]
const SIGN_OUT = 0.07
const RADIUS = 28
const AHEAD = 8                   // frames decoded ahead of the scroll, and
const KEPT = 12                   // how far away a decoded frame is let go

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const lerp = (a, b, t) => a + (b - a) * t
const show = (el, opacity) => { el.style.opacity = opacity; el.style.visibility = opacity > 0 ? '' : 'hidden' }
const ramp = (v, a, b) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t) }

// refs: track, stage, dock, run, canvas, liquid, title, sign, shades (list)
export default function useFilm({ mode, refs, progressRef, lenis }) {
  const framesRef = useRef([])
  const drawRef = useRef(() => {})
  const updateRef = useRef(() => {})
  const warmRef = useRef(async () => {})

  // ── Scroll position → picture ───────────────────────────────────
  useLayoutEffect(() => {
    if (mode === 'still') return undefined
    const { track, stage, dock, run, canvas, liquid, title, sign, shades } =
      Object.fromEntries(Object.entries(refs).map(([k, r]) => [k, r.current]))
    const ctx = canvas.getContext('2d')
    const leaving = [...title.querySelectorAll('[data-leaves]')], name = title.querySelector('h1')
    const decoded = new Map() // slot → ImageBitmap, or null while it is being made
    let g = null, q = -1, drawn = '', slot = 0, way = 1, dead = false

    const forget = () => { decoded.forEach((bitmap) => bitmap?.close()); decoded.clear() }

    const measure = () => {
      const W = stage.offsetWidth, H = stage.offsetHeight
      const d = { l: dock.offsetLeft, t: dock.offsetTop, w: dock.offsetWidth, h: dock.offsetHeight }
      const stretch = run.offsetHeight, end = d.t + d.h
      const wide = Math.max(W / H, d.w / d.h) // the widest view of the film on this screen
      if (g && wide !== g.wide) forget()
      g = {
        W, H, d, end, stretch, wide,
        top: track.getBoundingClientRect().top + window.scrollY,
        // the exponent at which the lower edge arrives at scrolling speed
        ease: clamp(((1 - DOCK_FROM) * stretch) / Math.max(1, H - end), 1.15, 2),
      }
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const w = Math.max(1, Math.round(W * dpr)), h = Math.max(1, Math.round(H * dpr))
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      drawn = ''
      q = -1
    }

    // The visible part of the stage at q: the whole of it, then the frame.
    const frameAt = (at) => {
      const p = clamp((at - DOCK_FROM) / (1 - DOCK_FROM)), side = ramp(p, 0, 1)
      const l = g.d.l * side, r = (g.W - g.d.l - g.d.w) * side, t = g.d.t * side
      const low = lerp(g.H, g.end, p ** g.ease)
      const b = Math.min(low, g.end + g.stretch * (1 - at)) // the page never runs into it
      return { p, l, t, w: g.W - l - r, h: b - t, r, b, round: RADIUS * clamp(p * 4) }
    }

    // Decoding a frame in the middle of drawing it holds a phone up for 25 ms.
    // So the next few are decoded beforehand, off the main thread, and only the
    // part of the picture this screen can show.
    const prepare = () => {
      const frames = framesRef.current
      for (const [i, bitmap] of decoded) if (Math.abs(i - slot) > KEPT) { bitmap?.close(); decoded.delete(i) }
      for (let k = -2; k <= AHEAD; k++) {
        const i = slot + k * way
        if (!frames[i] || decoded.has(i) || !window.createImageBitmap) continue
        decoded.set(i, null)
        const { src, naturalWidth: fw, naturalHeight: fh } = frames[i]
        const cut = Math.floor(Math.max(0, fw - fh * g.wide - 40) / 2)
        fetch(src, { cache: 'force-cache', priority: 'low' })
          .then((r) => r.blob()).then((b) => createImageBitmap(b, cut, 0, fw - 2 * cut, fh))
          .then((bitmap) => { if (dead || !decoded.has(i)) bitmap.close(); else decoded.set(i, bitmap) })
          .catch(() => {}) // the plain image is drawn then
      }
    }

    const draw = () => {
      const frames = framesRef.current, n = frames.length
      if (!g || !n) return
      let i = Math.round(progressRef.current * (n - 1))
      for (let k = 1; !frames[i] && k < n; k++) {
        if (frames[i - k]) i -= k
        else if (frames[i + k]) i += k
      }
      if (!frames[i]) return
      if (i !== slot) { way = Math.sign(i - slot); slot = i }
      prepare()
      const f = frameAt(progressRef.current)
      const key = `${i} ${f.l.toFixed(1)} ${f.b.toFixed(1)}`
      if (key === drawn) return
      drawn = key
      // object-fit: cover, for the frame as it is now
      const pic = decoded.get(i) || frames[i], pw = pic.naturalWidth || pic.width, ph = pic.naturalHeight || pic.height
      const s = Math.max(f.w / pw, f.h / ph), sw = f.w / s, sh = f.h / s
      ctx.drawImage(pic, (pw - sw) / 2, (ph - sh) / 2, sw, sh, f.l, f.t, f.w, f.h)
      if (f.p > 0 && ctx.roundRect) {
        ctx.beginPath()
        ctx.roundRect(f.l + 0.5, f.t + 0.5, f.w - 1, f.h - 1, f.round)
        ctx.strokeStyle = `rgba(255,255,255,${0.2 * clamp(f.p * 3)})`
        ctx.stroke()
      }
    }

    const update = () => {
      const next = clamp((window.scrollY - g.top) / g.stretch)
      if (next === q) return
      q = next
      progressRef.current = q
      const f = frameAt(q)
      stage.style.clipPath = f.p > 0
        ? `inset(${f.t.toFixed(2)}px ${f.r.toFixed(2)}px ${(g.H - f.b).toFixed(2)}px ${f.l.toFixed(2)}px round ${f.round.toFixed(1)}px)` : ''
      dock.style.opacity = ramp(f.p, 0.55, 1)
      const out = ramp(q, ...TITLE_OUT)
      title.style.pointerEvents = out > 0.5 ? 'none' : ''
      // The name comes towards the viewer, the rest dissolves around it. Piece by
      // piece: a see-through parent would switch off the frosted glass in it, and
      // moving frosted glass costs the graphics card a new blur at every size.
      name.style.transform = out ? `scale(${(1 + 0.35 * out).toFixed(4)})` : ''
      leaving.forEach((el) => { el.style.opacity = 1 - out })
      show(liquid, 1 - ramp(q, ...LIQUID_OUT))
      const shade = 1 - ramp(q, ...SHADE_OUT)
      shades.forEach((el) => show(el, shade * el.dataset.full))
      const gone = clamp(q / SIGN_OUT)
      // Not `hidden` like the others: bringing its layer back costs 150 ms on the way up.
      sign.style.opacity = 1 - gone
      sign.toggleAttribute('data-gone', gone === 1)
      sign.tabIndex = gone < 1 ? 0 : -1
      sign.style.transform = gone ? `translate(-50%,${(gone * 28).toFixed(1)}px)` : ''
      draw()
    }

    // The first time a layer is see-through, clipped or enlarged, the graphics
    // driver builds a program for it, and that can hold a frame for 50 ms or
    // more. So go through those states once, too faint to see, right after the
    // first paint, and not under the visitor's first scroll.
    const warm = async () => {
      const step = () => new Promise((done) => { requestAnimationFrame(() => requestAnimationFrame(done)) })
      const states = [
        () => { stage.style.clipPath = 'inset(0.5px round 2px)'; name.style.transform = 'scale(1.001)' },
        () => { [...leaving, liquid, sign].forEach((el) => { el.style.opacity = 0.99 }) },
        () => { shades.forEach((el) => { el.style.opacity = 0.99 * el.dataset.full }); dock.style.opacity = 0.01 },
      ]
      for (const state of states) {
        if (q !== 0) return
        state()
        await step()
      }
      if (q === 0) { q = -1; updateRef.current() }
    }

    drawRef.current = draw
    updateRef.current = update
    warmRef.current = warm
    const refit = () => { measure(); update() }
    refit()
    // Heights are in svh and lvh, so a phone's address bar sliding away changes nothing here.
    const sizes = new ResizeObserver(refit)
    ;[stage, dock, run].forEach((el) => sizes.observe(el))
    window.addEventListener('scroll', update, { passive: true })
    return () => {
      dead = true
      forget()
      sizes.disconnect()
      window.removeEventListener('scroll', update)
      drawRef.current = updateRef.current = warmRef.current = () => {}
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode])

  // Lenis moves the page inside its own frame; the scroll event for that comes
  // a frame later. Following Lenis directly keeps the film and the page in step.
  useEffect(() => lenis?.on('scroll', () => updateRef.current()), [lenis])

  // ── Frame loader ────────────────────────────────────────────────
  useEffect(() => {
    if (mode === 'still') return undefined
    const { stride, eager, batch } = TIERS[mode]
    const numbers = []
    for (let n = 1; n <= FRAME_COUNT; n += stride) numbers.push(n)
    const count = numbers.length
    framesRef.current = new Array(count).fill(null)
    let cancelled = false

    const loadOne = (slot) => new Promise((resolve) => {
      const img = new Image()
      img.decoding = 'async'
      img.onload  = () => { framesRef.current[slot] = img; resolve(true) }
      img.onerror = () => resolve(false)
      img.src = framePath(numbers[slot])
    })
    const draw = () => drawRef.current()

    ;(async () => {
      await loadOne(0)
      if (cancelled) return
      // Back on a page left further down: that picture first.
      if (progressRef.current > 0) await loadOne(Math.round(progressRef.current * (count - 1)))
      if (cancelled) return
      draw()
      requestAnimationFrame(() => setTimeout(() => warmRef.current(), 0))
      await Promise.all(Array.from({ length: eager - 1 }, (_, k) => loadOne(k + 1)))
      const scheduleNext = (cursor) => {
        if (cancelled || cursor >= count) return
        const cb = () => {
          const end = Math.min(cursor + batch, count)
          Promise.all(Array.from({ length: end - cursor }, (_, k) => loadOne(cursor + k)))
            .then(() => {
              if (cancelled) return
              draw()
              scheduleNext(end)
            })
        }
        if ('requestIdleCallback' in window) window.requestIdleCallback(cb, { timeout: 500 })
        else setTimeout(cb, 16)
      }
      scheduleNext(eager)
    })()
    return () => { cancelled = true }
  }, [mode, progressRef])
}
