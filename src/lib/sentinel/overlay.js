// Replay overlay — draws detection layers over a <video> from the events
// index, synced to video.currentTime (CONTRACT §9).
//
// Sync strategy: requestVideoFrameCallback when the browser has it
// (frame-accurate mediaTime, no wasted paints while paused) with
// seeked/setLayers redraws for the paused case; plain rAF loop otherwise.
//
// Coordinate mapping: boxes are in processed-frame pixel coords. We take
// source dims from the event itself (`w`/`h`) when the worker includes
// them, else fall back to videoWidth/videoHeight, then map through the
// video element's object-fit:contain rect so boxes stay glued to pixels
// at any element size, aspect, or devicePixelRatio.

const TRAIL_WINDOW_MS = 2000

const COLORS = {
  people: '#fbbf24', // accent.amber
  faces: '#fb7185', // accent.rose
  fire: '#ef4444',
  smoke: '#f97316',
  custom: '#a78bfa', // violet — YOLOE open-vocab detections (contract §4)
}

export function createOverlay(videoEl, canvasEl, eventsIndex) {
  const ctx = canvasEl.getContext('2d')
  let layers = { people: true, faces: true, fire: true, custom: true, trails: true }
  let destroyed = false
  let rafId = 0
  let vfcId = 0
  let sizedW = 0
  let sizedH = 0
  const hasVfc = typeof videoEl.requestVideoFrameCallback === 'function'

  function fitRect(srcW, srcH, cw, ch) {
    const scale = Math.min(cw / srcW, ch / srcH)
    const dw = srcW * scale
    const dh = srcH * scale
    return { x: (cw - dw) / 2, y: (ch - dh) / 2, sx: dw / srcW, sy: dh / srcH }
  }

  function drawBox(fit, box, color, label) {
    const [x1, y1, x2, y2] = box
    const x = fit.x + x1 * fit.sx
    const y = fit.y + y1 * fit.sy
    const w = (x2 - x1) * fit.sx
    const h = (y2 - y1) * fit.sy
    ctx.strokeStyle = color
    ctx.lineWidth = 2
    ctx.strokeRect(x, y, w, h)
    if (!label) return
    ctx.font = '600 11px ui-monospace, monospace'
    const tw = ctx.measureText(label).width
    ctx.fillStyle = color
    ctx.fillRect(x, Math.max(0, y - 16), tw + 10, 16)
    ctx.fillStyle = '#000'
    ctx.fillText(label, x + 5, Math.max(11, y - 4))
  }

  function drawTrails(fit, ptsMs) {
    const windowEvents = eventsIndex.range(ptsMs - TRAIL_WINDOW_MS, ptsMs)
    if (!windowEvents.length) return
    const byTrack = new Map()
    for (const ev of windowEvents) {
      for (const t of ev.people?.tracks || []) {
        if (t.id == null || !t.box) continue
        let pts = byTrack.get(t.id)
        if (!pts) byTrack.set(t.id, (pts = []))
        pts.push({
          x: fit.x + ((t.box[0] + t.box[2]) / 2) * fit.sx,
          y: fit.y + ((t.box[1] + t.box[3]) / 2) * fit.sy,
          age: ptsMs - ev.pts,
        })
      }
    }
    ctx.lineWidth = 2
    ctx.lineCap = 'round'
    for (const points of byTrack.values()) {
      for (let i = 1; i < points.length; i++) {
        ctx.globalAlpha = Math.max(0.05, 1 - points[i].age / TRAIL_WINDOW_MS)
        ctx.strokeStyle = COLORS.people
        ctx.beginPath()
        ctx.moveTo(points[i - 1].x, points[i - 1].y)
        ctx.lineTo(points[i].x, points[i].y)
        ctx.stroke()
      }
    }
    ctx.globalAlpha = 1
  }

  function draw(mediaTimeS) {
    if (destroyed) return
    const dpr = window.devicePixelRatio || 1
    const cw = canvasEl.clientWidth || videoEl.clientWidth
    const ch = canvasEl.clientHeight || videoEl.clientHeight
    if (!cw || !ch) return
    if (sizedW !== cw || sizedH !== ch) {
      canvasEl.width = Math.round(cw * dpr)
      canvasEl.height = Math.round(ch * dpr)
      sizedW = cw
      sizedH = ch
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, cw, ch)

    const ptsMs = (mediaTimeS != null ? mediaTimeS : videoEl.currentTime) * 1000
    const ev = eventsIndex.at(ptsMs)
    if (!ev) return

    const srcW = ev.w || videoEl.videoWidth
    const srcH = ev.h || videoEl.videoHeight
    if (!srcW || !srcH) return
    const fit = fitRect(srcW, srcH, cw, ch)

    if (layers.trails) drawTrails(fit, ptsMs)

    if (layers.people) {
      for (const t of ev.people?.tracks || []) {
        if (!t.box) continue
        drawBox(fit, t.box, COLORS.people, t.name ? `#${t.id} ${t.name}` : `#${t.id}`)
      }
    }

    if (layers.faces) {
      for (const f of ev.faces || []) {
        if (!f.box) continue
        const conf = f.conf != null ? ` ${Math.round(f.conf * 100)}%` : ''
        drawBox(fit, f.box, COLORS.faces, `${f.name || 'face'}${conf}`)
      }
    }

    if (layers.custom) {
      for (const c of ev.custom || []) {
        if (!c.box) continue
        const conf = c.conf != null ? ` ${Math.round(c.conf * 100)}%` : ''
        drawBox(fit, c.box, COLORS.custom, `${c.label || 'object'}${conf}`)
      }
    }

    if (layers.fire) {
      let banner = null
      for (const a of ev.alerts || []) {
        const color = COLORS[a.type] || COLORS.fire
        if (a.box) {
          drawBox(fit, a.box, color, `${a.type} ${Math.round((a.conf || 0) * 100)}%`)
        }
        if (!banner) banner = a
      }
      if (banner) {
        ctx.fillStyle = 'rgba(239,68,68,0.85)'
        ctx.fillRect(0, 0, cw, 26)
        ctx.fillStyle = '#fff'
        ctx.font = '700 12px ui-monospace, monospace'
        ctx.fillText(
          `${String(banner.type).toUpperCase()} DETECTED · ${Math.round((banner.conf || 0) * 100)}%`,
          10, 17
        )
      }
    }
  }

  function vfcLoop(_now, meta) {
    if (destroyed) return
    draw(meta?.mediaTime)
    vfcId = videoEl.requestVideoFrameCallback(vfcLoop)
  }

  function rafLoop() {
    if (destroyed) return
    draw()
    rafId = requestAnimationFrame(rafLoop)
  }

  const redraw = () => draw()

  if (hasVfc) {
    vfcId = videoEl.requestVideoFrameCallback(vfcLoop)
    // rVFC fires only on new frames — paused seeks/toggles need a manual poke.
    videoEl.addEventListener('seeked', redraw)
    videoEl.addEventListener('loadedmetadata', redraw)
  } else {
    rafId = requestAnimationFrame(rafLoop)
  }

  return {
    setLayers(next) {
      layers = { ...layers, ...next }
      draw()
    },
    destroy() {
      destroyed = true
      if (rafId) cancelAnimationFrame(rafId)
      if (vfcId && typeof videoEl.cancelVideoFrameCallback === 'function') {
        videoEl.cancelVideoFrameCallback(vfcId)
      }
      videoEl.removeEventListener('seeked', redraw)
      videoEl.removeEventListener('loadedmetadata', redraw)
      try { ctx.clearRect(0, 0, canvasEl.width, canvasEl.height) } catch { /* detached */ }
    },
  }
}
