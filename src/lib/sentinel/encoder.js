// Camera-side encoder (CONTRACT §2 camera→worker frames, §9 signature).
//
// Preferred path: WebCodecs VideoEncoder producing H.264 Annex-B. Chrome
// supports `avc: { format: "annexb" }` natively (SPS/PPS arrive in-band on
// keyframes). Where only the default avcC format is supported we parse the
// decoderConfig description for SPS/PPS, rewrite each chunk's
// length-prefixed NALs to start codes, and prepend SPS/PPS to keyframes —
// the worker always receives decodable Annex-B either way.
//
// No WebCodecs at all (Safari < 16.4, Firefox without flag) → JPEG grabs
// at 12fps via canvas.toBlob. The worker treats both kinds per contract.

const KEYFRAME_INTERVAL_MS = 2000
const H264_BITRATE = 2_500_000
const JPEG_FPS = 12
const JPEG_QUALITY = 0.7
const MAX_ENCODE_QUEUE = 2

const even = (n) => Math.max(2, Math.floor(n / 2) * 2)

// avcC box layout: [0]=version [1..3]=profile/compat/level
// [4]&3+1 = NAL length field size, [5]&0x1f = SPS count, then
// (2-byte len + bytes) per SPS, 1-byte PPS count, same per PPS.
function parseAvcC(description) {
  const d = description instanceof ArrayBuffer
    ? new Uint8Array(description)
    : new Uint8Array(description.buffer, description.byteOffset, description.byteLength)
  const nalLenSize = (d[4] & 0x03) + 1
  const units = []
  let off = 5
  const numSps = d[off++] & 0x1f
  for (let i = 0; i < numSps; i++) {
    const len = (d[off] << 8) | d[off + 1]
    off += 2
    units.push(d.subarray(off, off + len))
    off += len
  }
  const numPps = d[off++]
  for (let i = 0; i < numPps; i++) {
    const len = (d[off] << 8) | d[off + 1]
    off += 2
    units.push(d.subarray(off, off + len))
    off += len
  }
  const total = units.reduce((n, u) => n + 4 + u.length, 0)
  const spsPps = new Uint8Array(total)
  let p = 0
  for (const u of units) {
    spsPps.set([0, 0, 0, 1], p)
    p += 4
    spsPps.set(u, p)
    p += u.length
  }
  return { spsPps, nalLenSize }
}

// Length-prefixed NALs → Annex-B start codes, optionally prefixed with
// SPS/PPS (keyframes only — decoders can then join mid-stream).
function toAnnexB(src, nalLenSize, prefix) {
  const parts = prefix ? [prefix] : []
  let off = 0
  let outLen = prefix ? prefix.length : 0
  while (off + nalLenSize <= src.length) {
    let len = 0
    for (let i = 0; i < nalLenSize; i++) len = (len << 8) | src[off + i]
    off += nalLenSize
    if (len <= 0 || off + len > src.length) break
    parts.push(src.subarray(off, off + len))
    off += len
    outLen += 4 + len
  }
  const out = new Uint8Array(outLen)
  let p = 0
  for (const part of parts) {
    if (part !== prefix) {
      out.set([0, 0, 0, 1], p)
      p += 4
    }
    out.set(part, p)
    p += part.length
  }
  return out
}

export function createCameraEncoder({ stream, fps = 15, onChunk } = {}) {
  const hasWebCodecs = typeof window !== 'undefined' && 'VideoEncoder' in window

  let started = false
  let stopped = false
  let seq = 0
  let encoder = null
  let reader = null
  let intervalId = null
  let grabVideoEl = null
  let grabCanvas = null

  const track = stream?.getVideoTracks?.()[0]
  const settings = track?.getSettings?.() || {}
  const width = even(settings.width || 640)
  const height = even(settings.height || 480)

  function makeGrabSurface(targetW, targetH) {
    grabVideoEl = document.createElement('video')
    grabVideoEl.srcObject = stream
    grabVideoEl.muted = true
    grabVideoEl.playsInline = true
    grabCanvas = document.createElement('canvas')
    grabCanvas.width = targetW
    grabCanvas.height = targetH
    return grabVideoEl.play().then(() => grabCanvas.getContext('2d'))
  }

  async function startH264() {
    const baseCfg = {
      codec: 'avc1.42E01F',
      width,
      height,
      framerate: fps,
      bitrate: H264_BITRATE,
      latencyMode: 'realtime',
    }
    let annexB = false
    try {
      const sup = await VideoEncoder.isConfigSupported({ ...baseCfg, avc: { format: 'annexb' } })
      annexB = !!sup?.supported
    } catch { /* probe only — fall through to avcC */ }
    if (!annexB) {
      try {
        const sup = await VideoEncoder.isConfigSupported({ ...baseCfg, avc: { format: 'avc' } })
        if (!sup?.supported) throw new Error('h264 unsupported')
      } catch {
        api.mode = 'jpeg'
        return startJpeg()
      }
    }

    let spsPps = null
    let nalLenSize = 4
    let basePtsUs = null

    encoder = new VideoEncoder({
      output: (chunk, meta) => {
        if (stopped) return
        const desc = meta?.decoderConfig?.description
        if (!annexB && desc) ({ spsPps, nalLenSize } = parseAvcC(desc))
        if (basePtsUs == null) basePtsUs = chunk.timestamp
        let data = new Uint8Array(chunk.byteLength)
        chunk.copyTo(data)
        const key = chunk.type === 'key'
        if (!annexB) data = toAnnexB(data, nalLenSize, key ? spsPps : null)
        onChunk?.(
          {
            kind: 'h264',
            seq: seq++,
            pts: Math.max(0, Math.round((chunk.timestamp - basePtsUs) / 1000)),
            key,
            w: width,
            h: height,
          },
          data
        )
      },
      error: () => { stopInternals() },
    })
    encoder.configure(annexB
      ? { ...baseCfg, avc: { format: 'annexb' } }
      : { ...baseCfg, avc: { format: 'avc' } })

    let lastKeyAt = 0
    const feed = (frame) => {
      const now = performance.now()
      if (encoder.encodeQueueSize > MAX_ENCODE_QUEUE) {
        frame.close()
        return
      }
      const keyFrame = now - lastKeyAt >= KEYFRAME_INTERVAL_MS
      if (keyFrame) lastKeyAt = now
      try { encoder.encode(frame, { keyFrame }) } catch { /* encoder torn down */ }
      frame.close()
    }

    if (typeof MediaStreamTrackProcessor === 'function' && track) {
      reader = new MediaStreamTrackProcessor({ track }).readable.getReader()
      ;(async () => {
        while (!stopped) {
          let result
          try { result = await reader.read() } catch { break }
          if (result.done || stopped) {
            result.value?.close?.()
            break
          }
          feed(result.value)
        }
      })()
      return
    }

    // No MSTP (Safari): grab via a hidden <video> → canvas → VideoFrame.
    const ctx = await makeGrabSurface(width, height)
    if (stopped) return
    const t0 = performance.now()
    intervalId = setInterval(() => {
      if (stopped || grabVideoEl.readyState < 2) return
      ctx.drawImage(grabVideoEl, 0, 0, width, height)
      let frame
      try {
        frame = new VideoFrame(grabCanvas, { timestamp: (performance.now() - t0) * 1000 })
      } catch {
        return
      }
      feed(frame)
    }, 1000 / fps)
  }

  async function startJpeg() {
    const ctx = await makeGrabSurface(width, height)
    if (stopped) return
    const t0 = performance.now()
    let busy = false
    intervalId = setInterval(() => {
      if (stopped || busy || grabVideoEl.readyState < 2) return
      busy = true
      ctx.drawImage(grabVideoEl, 0, 0, width, height)
      const pts = Math.round(performance.now() - t0)
      grabCanvas.toBlob(
        (blob) => {
          busy = false
          if (!blob || stopped) return
          onChunk?.({ kind: 'jpeg', seq: seq++, pts, w: width, h: height }, blob)
        },
        'image/jpeg',
        JPEG_QUALITY
      )
    }, 1000 / JPEG_FPS)
  }

  function stopInternals() {
    if (intervalId) {
      clearInterval(intervalId)
      intervalId = null
    }
    try { reader?.cancel() } catch { /* stream already gone */ }
    reader = null
    try {
      if (encoder && encoder.state !== 'closed') encoder.close()
    } catch { /* already closed */ }
    encoder = null
    if (grabVideoEl) {
      try {
        grabVideoEl.pause()
        grabVideoEl.srcObject = null
      } catch { /* detached */ }
      grabVideoEl = null
    }
    grabCanvas = null
  }

  const api = {
    mode: hasWebCodecs ? 'h264' : 'jpeg',
    start() {
      if (started || stopped) return
      started = true
      const run = api.mode === 'h264' ? startH264 : startJpeg
      run().catch(() => {
        // Last-resort fallback — a failed H.264 boot still yields frames.
        if (!stopped && api.mode === 'h264') {
          api.mode = 'jpeg'
          startJpeg().catch(() => {})
        }
      })
    },
    stop() {
      if (stopped) return
      stopped = true
      stopInternals()
    },
  }

  return api
}
