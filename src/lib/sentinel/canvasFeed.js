// Live-view canvas sink for worker `aframe` JPEGs (CONTRACT §9).
//
// Coalescing: decode+draw are async, and frames can arrive faster than we
// can paint — when a draw is in flight we keep only the NEWEST buffer and
// drop the rest. Stale surveillance frames have zero value.

export function createCanvasFeed(canvasEl) {
  const ctx = canvasEl.getContext('2d')
  let destroyed = false
  let pendingBuf = null
  let drawing = false
  let sizedW = 0
  let sizedH = 0

  async function paint(buf) {
    let bitmap
    try {
      bitmap = await createImageBitmap(new Blob([buf], { type: 'image/jpeg' }))
    } catch {
      return
    }
    if (destroyed) {
      bitmap.close()
      return
    }
    const dpr = window.devicePixelRatio || 1
    const cw = canvasEl.clientWidth || bitmap.width
    const ch = canvasEl.clientHeight || bitmap.height
    // Re-size the backing store only when the CSS box actually changed —
    // touching canvas.width clears it and is expensive at 15fps.
    if (sizedW !== cw || sizedH !== ch) {
      canvasEl.width = Math.round(cw * dpr)
      canvasEl.height = Math.round(ch * dpr)
      sizedW = cw
      sizedH = ch
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    const scale = Math.min(cw / bitmap.width, ch / bitmap.height)
    const dw = bitmap.width * scale
    const dh = bitmap.height * scale
    ctx.fillStyle = '#000'
    ctx.fillRect(0, 0, cw, ch)
    ctx.drawImage(bitmap, (cw - dw) / 2, (ch - dh) / 2, dw, dh)
    bitmap.close()
  }

  async function pump() {
    drawing = true
    while (pendingBuf && !destroyed) {
      const buf = pendingBuf
      pendingBuf = null
      await paint(buf)
    }
    drawing = false
  }

  return {
    drawJpeg(arrayBuffer) {
      if (destroyed || !arrayBuffer) return
      pendingBuf = arrayBuffer
      if (!drawing) pump()
    },
    destroy() {
      destroyed = true
      pendingBuf = null
    },
  }
}
