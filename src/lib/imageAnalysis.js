// imageAnalysis.js — thin helpers for the QR Vision + Tattoo studios.
//
// Deep vision (caption, tags, subjects, OCR, palette, faces, depth) is now
// handled by the BE. This module used to run the full client-side vision
// pipeline (k-means colour extraction, edge-based metadata, Tesseract.js OCR);
// those have been removed. What's left is a small collection of helpers the
// FE still needs on the preview / rendering path.

// Turn a File / Blob / data-URL / http-URL into an HTMLImageElement.
export function loadImage(source) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.decoding = 'async'
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('Could not load image'))
    if (source instanceof Blob) {
      img.src = URL.createObjectURL(source)
    } else if (typeof source === 'string') {
      img.src = source
    } else {
      reject(new Error('Unsupported image source'))
    }
  })
}

// Small helper: build a same-size canvas so callers can display an image
// they've already loaded without re-decoding. Used for the Vision Studio
// preview + PNG export path.
export function toDataUrl(img, maxSide = 1200, mime = 'image/jpeg', q = 0.92) {
  const w = img.naturalWidth || img.width
  const h = img.naturalHeight || img.height
  const scale = Math.min(1, maxSide / Math.max(w, h))
  const cw = Math.max(1, Math.round(w * scale))
  const ch = Math.max(1, Math.round(h * scale))
  const canvas = document.createElement('canvas')
  canvas.width = cw
  canvas.height = ch
  const ctx = canvas.getContext('2d')
  ctx.drawImage(img, 0, 0, cw, ch)
  return canvas.toDataURL(mime, q)
}

// Hex helpers used by the QR editor state derivation below.
export function hexToRgb(hex) {
  const s = String(hex || '').replace('#', '')
  if (!s) return [0, 0, 0]
  const n = parseInt(s.length === 3 ? s.split('').map((c) => c + c).join('') : s, 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

// Derive a full editor state (matching QRCompiler's setters) from a
// BE-returned palette + optional aesthetic hints. Reused by Vision Studio
// and the Tattoo Studio to preserve the "Use this style" affordance.
//
// palette: [{ hex, weight }]  — sorted by weight desc
// aesthetic: { busyness?, saturation?, brightness? } — optional; drives
//            the cell / eye shape choice (busy = square, calm = rounded).
export function paletteToEditorState(palette, aesthetic = {}) {
  // Empty palette → safe default (charcoal + amber) so the caller still
  // gets a working style. Guarded downstream too, but this stops callers
  // from having to null-check every time.
  if (!palette || palette.length === 0) {
    return {
      cellShape: 'Rounded',
      eyeShape: 'Rounded',
      eyeInnerShape: 'Rounded',
      fgColor: '#0a0a0e',
      fgColor2: '#f59e0b',
      bgColor: '#ffffff',
      gradientOn: true,
      gradientType: 'linear',
      gradientAngle: 135,
      ecc: 'H',
    }
  }
  // Compute relative luminance per WCAG (0..1). QR scanners need the dark
  // modules ≤ ~40% luminance against a white background, otherwise the
  // decoder rejects the finder patterns as "not enough contrast".
  const rgbOf = (c) => c.rgb || hexToRgb(c.hex)
  const lum01 = (c) => {
    const rgb = rgbOf(c)
    return (0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2]) / 255
  }
  // Pick the DARKEST palette colour as the foreground. If nothing in the
  // palette is dark enough for a scannable QR (all-warm skin tones on the
  // tattoo image were the trigger for this fix), replace fg with a safe
  // near-black — the accent still comes from the palette so the QR still
  // "feels" like the image, just with a scannable primary.
  const bg = { hex: '#ffffff' }
  const darkest = [...palette].sort((a, b) => lum01(a) - lum01(b))[0]
  const DARK_ENOUGH = 0.40
  const fg = lum01(darkest) <= DARK_ENOUGH ? darkest : { hex: '#0a0a0e' }
  // Accent = brightest palette entry that isn't fg, darkened if it would
  // vanish on white. Falls back to amber for a one-colour palette.
  const accent = [...palette]
    .sort((a, b) => lum01(b) - lum01(a))
    .find((c) => c.hex !== fg.hex) || { hex: '#f59e0b' }

  const busy = Number(aesthetic?.busyness) || 0
  const cellShape = busy > 0.35 ? 'Square' : 'Rounded'
  const eyeShape  = busy > 0.35 ? 'Rounded' : 'Circle'

  return {
    cellShape,
    eyeShape,
    eyeInnerShape: eyeShape,
    fgColor: fg.hex,
    fgColor2: scannableOnWhite(accent.hex),
    bgColor: bg.hex,
    gradientOn: true,
    gradientType: 'linear',
    gradientAngle: 135,
    ecc: 'H',
  }
}

// Darken a colour, keeping its hue, until it reads as a dark module on white.
export function scannableOnWhite(hex, maxLum = 0.42) {
  const rgb = hexToRgb(hex)
  if (!rgb || rgb.some(Number.isNaN)) return '#0a0a0e'
  const lum = (0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2]) / 255
  if (lum <= maxLum) return hex
  return '#' + rgb.map((v) => Math.round((v * maxLum) / lum).toString(16).padStart(2, '0')).join('')
}
