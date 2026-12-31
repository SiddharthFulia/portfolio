// QR Compiler — a proper Reed–Solomon ECC studio, not a toy generator.
//
// The whole page is a live experiment on QR codes. We build the matrix
// with `qrcode-generator` (kazuhikoarase, port of the Denso Wave spec),
// paint every cell by hand on a <canvas> (so shapes/eyes/gradients are
// ours to bend), then feed the ImageData back into `jsQR` to prove the
// thing still scans. Because RS ECC gives us a 7–30% pixel budget to
// throw away, we deliberately spend it — logos, image bake-ins, damage
// simulation. The scan-test panel keeps everyone honest.
//
// Shared vibe: PhysicsLab / Chernobyl / Atoms / Pathfinding — luxe-glass
// panels, KaTeX with hover tooltips at physics-major depth, mobile-safe.
//
// No BE. Everything runs in the browser.

import { useEffect, useMemo, useRef, useState, useCallback } from 'react'
import { Popconfirm, Switch, Tooltip, Input, InputNumber, Progress, Upload } from 'antd'
import { AutoLoad, Bone, Button, useAutoLoad } from '../components/ui'
import {
  ThunderboltFilled, ReloadOutlined, DownloadOutlined, PlusOutlined, CopyOutlined,
  CheckCircleFilled, CloseCircleFilled, DeleteOutlined,
} from '@ant-design/icons'
import katex from 'katex'
import qrcode, { applyMask, codewordMap, functionModules } from '../lib/qrcode'
import jsQR from 'jsqr'
import { Link, useLocation } from 'react-router-dom'
import {
  createQrSave, listQrSaves, deleteQrSave, patchQrSave, getQrSave,
} from '../api/qrSaves'
import { notice } from '../lib/notice'
import QRScenes3D from '../components/qr/QRScenes3D'
import TattooStudio from '../components/qr/TattooStudio'
import VisionStudio from '../components/qr/VisionStudio'
import useQueryState from '../hooks/useQueryState'
import { ROLE } from '../data/heads'
import AmbientBackdrop from '../components/redesign/ui/AmbientBackdrop'
import CategoryRail from '../components/redesign/ui/CategoryRail'
import { Roll } from '../components/redesign/motion'
import SplitHeading from '../components/redesign/motion/SplitHeading'
import { Colour, DamageCurve, Field, MiniCode, SaveButton, SliderNum, Tiles } from '../components/qr/parts'
import '../styles/bench.css'
import { beforeSweep } from '../components/qr/sweep'

// URL-safe slug helpers for the top-level tab + payload kind. Their
// keys include spaces / mixed-case — the URL wants kebab-case.
const TOP_TABS_LIST = ['2D Editor', '3D Scenes', 'Tattoo Studio', 'Vision Studio']
const slugTab   = (t) => t.toLowerCase().replace(/\s+/g, '-')
const unslugTab = (s) => TOP_TABS_LIST.find(t => slugTab(t) === s) || '2D Editor'
const PAYLOAD_TYPE_LIST = ['URL', 'Text', 'Wi-Fi', 'vCard', 'SMS', 'Email', 'Geo', 'UPI']
const slugPayload   = (t) => t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const unslugPayload = (s) => PAYLOAD_TYPE_LIST.find(t => slugPayload(t) === s) || 'URL'

// ─── KaTeX helpers (identical shape to PhysicsLab / Atoms) ─────────
function renderTex(src, opts = {}) {
  try {
    return katex.renderToString(src, {
      throwOnError: false,
      displayMode: !!opts.display,
      strict: 'ignore',
      output: 'html',
    })
  } catch (e) { return `<span class="text-rose-brand">${String(src)}</span>` }
}
function Tex({ src, display, className = '' }) {
  const html = useMemo(() => renderTex(src, { display }), [src, display])
  return (
    <span
      className={`katex-host ${display ? 'block overflow-x-auto' : 'inline-block'} ${className}`}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}
function Sym({ tex, help, className = '' }) {
  return (
    <Tooltip title={help} placement='top' styles={{ root: { maxWidth: 380 } }}>
      <span
        className={`katex-host inline-block cursor-help border-b border-dashed border-line-strong hover:border-accent ${className}`}
        dangerouslySetInnerHTML={{ __html: renderTex(tex) }}
      />
    </Tooltip>
  )
}function Term({ help, children }) {
  return (
    <Tooltip title={help} styles={{ root: { maxWidth: 380 } }}>
      <span tabIndex={0} className='cursor-help border-b border-dashed border-line-strong text-ink-1 hover:border-accent'>{children}</span>
    </Tooltip>
  )
}

// ─── Symbol glossary at physics-major depth ─────────────────────────
const HELP = {
  n:   'n — total codeword length in symbols (8-bit bytes over GF(2⁸)). Fixed by the QR version chosen: e.g. version 1 has n = 26 codewords, version 40 has n = 3706.',
  k:   'k — number of data (message) symbols in the codeword. Everything else is Reed–Solomon parity. The ratio k/n falls as ECC level rises.',
  t:   't — the guaranteed number of symbol errors an RS(n,k) code can correct. From the singleton bound: 2t = n − k, so t = (n − k)/2. QR further needs t ≥ e + 2s (e = erasures, s = errors).',
  gf:  'GF(2⁸) — the Galois field of 256 elements, built as GF(2)[x]/(x⁸+x⁴+x³+x²+1). Every RS symbol is an element of this field, so bytes multiply and add via polynomial arithmetic mod that primitive polynomial.',
  alpha: 'α — a primitive element (generator) of GF(2⁸). Every non-zero element of the field is some power αⁱ with 0 ≤ i ≤ 254. The RS generator polynomial has roots αᵇ, α^(b+1), …, α^(b+2t−1).',
  mask: 'f(i,j) — the mask pattern function. QR defines 8 formulas indexed 0–7 (e.g. mask 0: (i + j) mod 2 = 0). The chosen mask is XOR-ed onto the data + ECC bit matrix to break up long runs of same-colour modules (which confuse decoders).',
  L:   'L — Low ECC. ~7% of codewords are RS parity. Best data capacity, weakest damage tolerance.',
  M:   'M — Medium ECC. ~15% parity. Balanced.',
  Q:   'Q — Quartile ECC. ~25% parity. Recommended for anything with a logo overlay.',
  H:   'H — High ECC. ~30% parity. Densest QR, but survives severe defacement — the setting behind every artistic / branded QR you have seen.',
  ver: 'v — QR version, 1–40. Higher versions add 4 modules per side (v1 = 21×21, v40 = 177×177). Higher versions store more data, but the pixels are smaller per unit area.',
  budget: 'B — ECC "waste" budget. Roughly the fraction of modules you can overwrite before decoding fails. For H-level QRs, B ≈ 0.30, so a centred 30% logo is right at the ragged edge of decodability.',
  xor: '⊕ — XOR (mod-2 addition), the group operation of GF(2). QR masks the data + ECC bits by XOR-ing with the chosen mask matrix.',
  finder: 'Finder pattern — the three 7×7 concentric squares in the corners. The decoder locates them first (they have a fixed run-length signature 1:1:3:1:1) and uses them to establish the perspective transform.',
  alignment: 'Alignment pattern — the 5×5 concentric square(s) inserted from version 2 onwards. Anchors distortion correction across the QR body.',
  timing: 'Timing pattern — the horizontal and vertical strips of alternating black/white modules on row 6 / column 6. Establishes the module grid size.',
  quiet: 'Quiet zone — the mandatory white margin (≥ 4 modules per QR spec) around the QR. Skipping it drops readability sharply on real cameras.',
  halftone: 'Halftone / Floyd–Steinberg — a 1957 error-diffusion dithering algorithm. Each pixel is thresholded to 0/1 and the quantisation error is spread to the four neighbours (7/16 E, 3/16 SW, 5/16 S, 1/16 SE). Locally the average intensity is preserved, so a b/w picture reads as a grey image at a distance.',
}

// ─── Payload encoders — every one of the classic QR "types" ────────
// We ship the exact strings the QR spec / real-world scanners expect.
// A phone that reads WIFI:S:foo;T:WPA;P:bar;; will offer a "Connect" chip.
const PAYLOAD_TYPES = ['URL', 'Text', 'Wi-Fi', 'vCard', 'SMS', 'Email', 'Geo', 'UPI']

function encodePayload(kind, fields) {
  const esc = (s) => String(s || '').replace(/([\\;,":])/g, '\\$1')
  switch (kind) {
    case 'URL':   return String(fields.url || '').trim() || ''
    case 'Text':  return String(fields.text || '')
    case 'Wi-Fi': {
      const T = fields.auth || 'WPA'
      const S = esc(fields.ssid)
      const P = fields.auth === 'nopass' ? '' : esc(fields.password)
      const H = fields.hidden ? 'true' : 'false'
      return `WIFI:S:${S};T:${T};P:${P};H:${H};;`
    }
    case 'vCard': {
      const N = (fields.name || '').trim()
      return [
        'BEGIN:VCARD',
        'VERSION:3.0',
        `FN:${N}`,
        fields.org ? `ORG:${fields.org}` : null,
        fields.title ? `TITLE:${fields.title}` : null,
        fields.phone ? `TEL;TYPE=CELL:${fields.phone}` : null,
        fields.email ? `EMAIL:${fields.email}` : null,
        fields.url ? `URL:${fields.url}` : null,
        'END:VCARD',
      ].filter(Boolean).join('\n')
    }
    case 'SMS':   return `SMSTO:${fields.phone || ''}:${fields.message || ''}`
    case 'Email': return `MATMSG:TO:${fields.to || ''};SUB:${fields.subject || ''};BODY:${fields.body || ''};;`
    case 'Geo':   return `geo:${fields.lat || 0},${fields.lon || 0}${fields.zoom ? `?z=${fields.zoom}` : ''}`
    case 'UPI': {
      const p = new URLSearchParams()
      if (fields.pa) p.set('pa', fields.pa)
      if (fields.pn) p.set('pn', fields.pn)
      if (fields.am) p.set('am', fields.am)
      if (fields.tn) p.set('tn', fields.tn)
      p.set('cu', fields.cu || 'INR')
      return `upi://pay?${p.toString()}`
    }
    default: return ''
  }
}

// ─── Cell / eye shape enumerations ──────────────────────────────────
const CELL_SHAPES = ['Square', 'Rounded', 'Dot', 'Diamond', 'Cross', 'Star']
const EYE_SHAPES  = ['Square', 'Rounded', 'Leaf', 'Circle']
const ECC_BUDGET  = { L: 0.07, M: 0.15, Q: 0.25, H: 0.30 }
const BLEND_MODES = ['Normal', 'Multiply', 'Overlay', 'Screen']

const STUDIOS = [
  { key: '2D Editor', label: 'Editor' },
  { key: '3D Scenes', label: '3D scene' },
  { key: 'Tattoo Studio', label: 'From a tattoo' },
  { key: 'Vision Studio', label: 'From a picture' },
]
const KIND_NAMES = { URL: 'Link', vCard: 'Contact', Geo: 'Place' }
const STYLE_TABS = ['Shape', 'Colour', 'Pictures', 'Strength'].map((key) => ({ key, label: key }))
const DAMAGE_LEVELS = Array.from({ length: 21 }, (_, i) => i * 2)

// Ready-made looks. Every one of them reads at every error-correction level.
const LOOKS = [
  { name: 'Orchid', cellShape: 'Rounded', eyeShape: 'Rounded', eyeInnerShape: 'Rounded', fgColor: '#0a0a0e', fgColor2: '#d946ef', bgColor: '#ffffff', gradientOn: true, gradientType: 'linear', gradientAngle: 135, gap: 0.08, radius: 60 },
  { name: 'Print', cellShape: 'Square', eyeShape: 'Square', eyeInnerShape: 'Square', fgColor: '#0a0a0e', fgColor2: '#0a0a0e', bgColor: '#ffffff', gradientOn: false, gradientType: 'linear', gradientAngle: 135, gap: 0, radius: 0 },
  { name: 'Ember', cellShape: 'Dot', eyeShape: 'Circle', eyeInnerShape: 'Circle', fgColor: '#7c1d12', fgColor2: '#e11d48', bgColor: '#fff6ee', gradientOn: true, gradientType: 'linear', gradientAngle: 60, gap: 0.06, radius: 100 },
  { name: 'Lagoon', cellShape: 'Rounded', eyeShape: 'Leaf', eyeInnerShape: 'Circle', fgColor: '#0b7285', fgColor2: '#0b3558', bgColor: '#effcfb', gradientOn: true, gradientType: 'radial', gradientAngle: 135, gap: 0.04, radius: 100 },
  { name: 'Moss', cellShape: 'Rounded', eyeShape: 'Circle', eyeInnerShape: 'Leaf', fgColor: '#14532d', fgColor2: '#3f6212', bgColor: '#f7fbe9', gradientOn: true, gradientType: 'linear', gradientAngle: 90, gap: 0, radius: 100 },
  { name: 'Gilt', cellShape: 'Square', eyeShape: 'Leaf', eyeInnerShape: 'Leaf', fgColor: '#5b3408', fgColor2: '#a15c07', bgColor: '#fffaeb', gradientOn: true, gradientType: 'linear', gradientAngle: 200, gap: 0.1, radius: 0 },
]
const LOOK_KEYS = Object.keys(LOOKS[0]).filter((k) => k !== 'name')

// A finder pattern lives in the top-left, top-right, bottom-left 7×7 corner.
// The decoder needs those corners intact; we detect membership so we can
// draw the eye/inner-eye shapes differently from a body module.
function isFinderModule(r, c, N) {
  return (
    (r < 7 && c < 7) ||
    (r < 7 && c >= N - 7) ||
    (r >= N - 7 && c < 7)
  )
}
function isFinderRing(r, c, N) {
  // The outer 7×7 border ring of one of the three finder patterns.
  const inTL = r < 7 && c < 7
  const inTR = r < 7 && c >= N - 7
  const inBL = r >= N - 7 && c < 7
  if (!(inTL || inTR || inBL)) return false
  const [r0, c0] = inTL ? [0, 0] : inTR ? [0, N - 7] : [N - 7, 0]
  const dr = r - r0, dc = c - c0
  return dr === 0 || dr === 6 || dc === 0 || dc === 6
}
function isFinderInner(r, c, N) {
  const inTL = r < 7 && c < 7
  const inTR = r < 7 && c >= N - 7
  const inBL = r >= N - 7 && c < 7
  if (!(inTL || inTR || inBL)) return false
  const [r0, c0] = inTL ? [0, 0] : inTR ? [0, N - 7] : [N - 7, 0]
  const dr = r - r0, dc = c - c0
  return dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4
}

// ─── Reserved-cell guard for silhouette mode ────────────────────────
// The silhouette mask MUST NOT hide the QR's structural patterns —
// finders, alignment markers, timing rows/cols, and their separators.
// functionModules() marks every cell the mask must leave alone.
//
// - Finder patterns: 7×7 in TL / TR / BL corners plus a 1-cell separator
//   (so 8×8 blocks). This also covers the format-info strip that hugs
//   each finder.
// - Timing: row 6 + column 6, from module 8 to N-8.
// - Alignment + version info. See functionModules() in lib/qrcode.js.

// Sample a silhouette mask image to an N×N grid of 0/1. 1 = dark = paint.
// We draw the image into an offscreen canvas at N×N cover-fit, read out
// alpha + luminance, and threshold. Handles PNGs with transparent bg
// (alpha < 128 = not-mask) and solid-black-on-white PNGs (luma < 128 = mask).
function sampleMaskGrid(img, N) {
  const off = document.createElement('canvas')
  off.width = N; off.height = N
  const c = off.getContext('2d')
  // Transparent bg so alpha-only PNGs read correctly.
  c.clearRect(0, 0, N, N)
  const iw = img.width || img.naturalWidth
  const ih = img.height || img.naturalHeight
  // "Contain" fit — pad rather than crop, so the silhouette stays whole.
  const scale = Math.min(N / iw, N / ih)
  const w = iw * scale, h = ih * scale
  c.drawImage(img, (N - w) / 2, (N - h) / 2, w, h)
  const data = c.getImageData(0, 0, N, N).data
  const grid = new Uint8Array(N * N)
  for (let i = 0; i < N * N; i++) {
    const r = data[i * 4], g = data[i * 4 + 1], b = data[i * 4 + 2], a = data[i * 4 + 3]
    // Pixel is "mask" if it is visible AND darker than mid-grey. Alpha-only
    // silhouettes read as visible + black.
    if (a < 32) { grid[i] = 0; continue }
    const luma = (r * 299 + g * 587 + b * 114) / 1000
    grid[i] = luma < 128 ? 1 : 0
  }
  return grid
}

// ─── Deterministic PRNG for the damage sim ──────────────────────────
function mulberry32(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6D2B79F5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// ─── Build a QR matrix (0/1) from a payload + config ────────────────
// Returns { matrix, N, version, ecc } or null if the payload is empty
// or over-capacity.
function buildQR(payload, versionReq, ecc, mask = -1) {
  if (!payload) return null
  // versionReq = 0 → auto-fit
  try {
    const qr = qrcode(versionReq, ecc)
    qr.addData(payload)
    qr.make()
    const N = qr.getModuleCount()
    const matrix = new Uint8Array(N * N)
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        matrix[r * N + c] = qr.isDark(r, c) ? 1 : 0
      }
    }
    // Compute effective version from module count: N = 4v + 17.
    const version = (N - 17) / 4
    return { matrix: mask >= 0 ? applyMask(matrix, N, ecc, mask) : matrix, N, version, ecc }
  } catch (e) {
    return null
  }
}

// ─── Draw one module in the chosen shape ─────────────────────────────
function drawModule(ctx, x, y, s, shape, radius, gap) {
  const g = gap * s
  const pad = g / 2
  const sx = x + pad, sy = y + pad, ss = s - g
  if (ss <= 0) return
  switch (shape) {
    case 'Square':
      ctx.fillRect(sx, sy, ss, ss)
      break
    case 'Rounded': {
      const r = (radius / 100) * (ss / 2)
      roundRect(ctx, sx, sy, ss, ss, r); ctx.fill()
      break
    }
    case 'Dot': {
      ctx.beginPath()
      ctx.arc(sx + ss / 2, sy + ss / 2, ss / 2, 0, Math.PI * 2)
      ctx.fill()
      break
    }
    case 'Diamond': {
      const cx = sx + ss / 2, cy = sy + ss / 2, h = ss / 2
      ctx.beginPath()
      ctx.moveTo(cx, cy - h)
      ctx.lineTo(cx + h, cy)
      ctx.lineTo(cx, cy + h)
      ctx.lineTo(cx - h, cy)
      ctx.closePath()
      ctx.fill()
      break
    }
    case 'Cross': {
      const th = ss * 0.36
      const off = (ss - th) / 2
      ctx.fillRect(sx + off, sy, th, ss)
      ctx.fillRect(sx, sy + off, ss, th)
      break
    }
    case 'Star': {
      const cx = sx + ss / 2, cy = sy + ss / 2
      const rO = ss / 2, rI = rO * 0.42
      ctx.beginPath()
      for (let i = 0; i < 10; i++) {
        const ang = (Math.PI / 5) * i - Math.PI / 2
        const r = i % 2 === 0 ? rO : rI
        const px = cx + r * Math.cos(ang), py = cy + r * Math.sin(ang)
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py)
      }
      ctx.closePath()
      ctx.fill()
      break
    }
    default:
      ctx.fillRect(sx, sy, ss, ss)
  }
}

function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + rr, y)
  ctx.lineTo(x + w - rr, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr)
  ctx.lineTo(x + w, y + h - rr)
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h)
  ctx.lineTo(x + rr, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr)
  ctx.lineTo(x, y + rr)
  ctx.quadraticCurveTo(x, y, x + rr, y)
  ctx.closePath()
}

// Draw a whole finder eye at cell coords (r0,c0) size 7 in the given shape.
// `bg` fills the light ring between the frame and the core. It has to be painted:
// erasing to transparent reads as black to decoders and on dark viewers.
function drawEye(ctx, x, y, cell, shape, bg) {
  const size = 7 * cell
  ctx.save()
  if (shape === 'Circle') {
    ctx.beginPath()
    ctx.arc(x + size / 2, y + size / 2, size / 2, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = bg
    ctx.beginPath()
    ctx.arc(x + size / 2, y + size / 2, (5 / 7) * (size / 2), 0, Math.PI * 2)
    ctx.fill()
  } else if (shape === 'Rounded') {
    roundRect(ctx, x, y, size, size, size * 0.28); ctx.fill()
    ctx.fillStyle = bg
    roundRect(ctx, x + cell, y + cell, size - 2 * cell, size - 2 * cell, size * 0.22)
    ctx.fill()
  } else if (shape === 'Leaf') {
    const r = size * 0.5
    ctx.beginPath()
    ctx.moveTo(x + r, y)
    ctx.quadraticCurveTo(x + size, y, x + size, y + r)
    ctx.lineTo(x + size, y + size)
    ctx.lineTo(x + r, y + size)
    ctx.quadraticCurveTo(x, y + size, x, y + r)
    ctx.closePath()
    ctx.fill()
    ctx.fillStyle = bg
    const s2 = size - 2 * cell, xr = x + cell, yr = y + cell, r2 = s2 * 0.5
    ctx.beginPath()
    ctx.moveTo(xr + r2, yr)
    ctx.quadraticCurveTo(xr + s2, yr, xr + s2, yr + r2)
    ctx.lineTo(xr + s2, yr + s2)
    ctx.lineTo(xr + r2, yr + s2)
    ctx.quadraticCurveTo(xr, yr + s2, xr, yr + r2)
    ctx.closePath()
    ctx.fill()
  } else {
    ctx.fillRect(x, y, size, size)
    ctx.fillStyle = bg
    ctx.fillRect(x + cell, y + cell, size - 2 * cell, size - 2 * cell)
  }
  ctx.restore()
}
function drawEyeInner(ctx, x, y, cell, shape) {
  const size = 3 * cell
  if (shape === 'Circle') {
    ctx.beginPath()
    ctx.arc(x + size / 2, y + size / 2, size / 2, 0, Math.PI * 2)
    ctx.fill()
  } else if (shape === 'Rounded') {
    roundRect(ctx, x, y, size, size, size * 0.28); ctx.fill()
  } else if (shape === 'Leaf') {
    const r = size * 0.5
    ctx.beginPath()
    ctx.moveTo(x + r, y)
    ctx.quadraticCurveTo(x + size, y, x + size, y + r)
    ctx.lineTo(x + size, y + size)
    ctx.lineTo(x + r, y + size)
    ctx.quadraticCurveTo(x, y + size, x, y + r)
    ctx.closePath()
    ctx.fill()
  } else {
    ctx.fillRect(x, y, size, size)
  }
}

// ─── Renderer — the big one. Draws the entire QR to a canvas. ───────
function renderQR(canvas, cfg, matrixData, bgImg, logoImg) {
  const { N, matrix } = matrixData
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  const cssSize = cfg.pxSize
  const margin = 4 // 4-module quiet zone (spec minimum)
  const totalCells = N + margin * 2
  const cellSize = cssSize / totalCells

  canvas.width = cssSize * dpr
  canvas.height = cssSize * dpr
  canvas.style.width = cssSize + 'px'
  canvas.style.height = cssSize + 'px'
  const ctx = canvas.getContext('2d')
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

  // Background
  ctx.fillStyle = cfg.bgColor
  ctx.fillRect(0, 0, cssSize, cssSize)

  // Optional background image behind the QR — behaves like a lightbox
  // that the QR cells sit on top of. Blend mode segmented control.
  if (bgImg && cfg.bgImageOn) {
    ctx.save()
    ctx.globalAlpha = cfg.bgImageAlpha
    // Use the blend mode; canvas maps most CSS blend names directly.
    const bm = cfg.blendMode.toLowerCase()
    ctx.globalCompositeOperation = bm === 'normal' ? 'source-over' : bm
    // "cover" the canvas with the image, centred.
    const iw = bgImg.width, ih = bgImg.height
    const scale = Math.max(cssSize / iw, cssSize / ih)
    const w = iw * scale, h = ih * scale
    ctx.drawImage(bgImg, (cssSize - w) / 2, (cssSize - h) / 2, w, h)
    ctx.restore()
  }

  // Foreground fill — solid or gradient.
  let fgStyle
  if (cfg.gradientOn) {
    const cx = cssSize / 2, cy = cssSize / 2
    if (cfg.gradientType === 'radial') {
      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, cssSize / 2)
      grad.addColorStop(0, cfg.fgColor)
      grad.addColorStop(1, cfg.fgColor2)
      fgStyle = grad
    } else {
      const ang = (cfg.gradientAngle * Math.PI) / 180
      const x0 = cx + Math.cos(ang) * cssSize / 2
      const y0 = cy + Math.sin(ang) * cssSize / 2
      const x1 = cx - Math.cos(ang) * cssSize / 2
      const y1 = cy - Math.sin(ang) * cssSize / 2
      const grad = ctx.createLinearGradient(x0, y0, x1, y1)
      grad.addColorStop(0, cfg.fgColor)
      grad.addColorStop(1, cfg.fgColor2)
      fgStyle = grad
    }
  } else {
    fgStyle = cfg.fgColor
  }
  ctx.fillStyle = fgStyle

  // Precompute the image-bake mask if enabled. We accept a per-cell
  // 0/1 override array shipped in cfg.bakeMask; when set the module
  // will be drawn according to that instead of the QR matrix at those
  // positions. Only body cells (not finders/timing) are eligible.
  const bake = cfg.bakeMask || null

  // Silhouette mask — N×N grid of 0/1. When present, ONLY paint cells
  // whose corresponding mask pixel is dark; reserved cells (finder /
  // alignment / timing) always paint so decoding still works.
  const silhouetteGrid = cfg.silhouetteGrid || null
  // Diamond / Cross / Star cover too little of a module for decoders to lock on
  // to the timing and alignment patterns, so those keep full square modules.
  const sparse = ['Diamond', 'Cross', 'Star'].includes(cfg.cellShape)
  const reserved = silhouetteGrid || sparse ? functionModules(N) : null

  const originX = margin * cellSize
  const originY = margin * cellSize

  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      const idx = r * N + c
      let dark = matrix[idx] === 1
      if (bake && bake[idx] !== 0xff) {
        // Only touch body cells (finders / alignment / timing preserved
        // by the bake mask constructor).
        dark = bake[idx] === 1
      }
      if (!dark) continue

      const inFinderRing  = isFinderRing(r, c, N)
      const inFinderInner = isFinderInner(r, c, N)
      const inFinder      = isFinderModule(r, c, N)

      const x = originX + c * cellSize
      const y = originY + r * cellSize

      // Silhouette gate — outside the silhouette we still paint the cell
      // (so the QR remains scannable — every data module has to be
      // readable by jsQR / ZXing) but we shrink it so it reads visually
      // as "hollow" outside the tattoo shape while decoders still see a
      // dark centre and pass. Reserved structural cells (finder /
      // alignment / timing) always render full-size.
      //
      // Shrink is version-adaptive: high-version QRs (small modules) need
      // more coverage or jsQR's binariser averages the cell to light and
      // reads it as a light module. v1-5 → 55%; v6+ → 70%.
      if (silhouetteGrid && silhouetteGrid[idx] === 0 && !reserved[idx] && !inFinder) {
        const qrVersion = (N - 17) / 4
        const shrink = qrVersion >= 6 ? 0.7 : 0.55
        const smallS = cellSize * shrink
        const offset = (cellSize - smallS) / 2
        drawModule(ctx, x + offset, y + offset, smallS, cfg.cellShape, cfg.radius, cfg.gap)
        continue
      }

      if (sparse && reserved[idx] && !inFinder) {
        ctx.fillRect(x, y, cellSize, cellSize)
      } else if (inFinder) {
        // Skip individual modules of the finder ring/inner — we draw them
        // as whole shapes below.
        if (inFinderRing || inFinderInner) continue
        // Any other module inside the 7×7 finder frame is a "spacer" —
        // treat like a body cell (won't visually appear if we drew the
        // eye shape on top).
        drawModule(ctx, x, y, cellSize, cfg.cellShape, cfg.radius, cfg.gap)
      } else {
        drawModule(ctx, x, y, cellSize, cfg.cellShape, cfg.radius, cfg.gap)
      }
    }
  }

  // Draw the three finder patterns in the chosen "eye" shape. We erase
  // any body-drawn artifacts under them first so custom shapes look clean.
  const corners = [
    [0, 0],           // top-left
    [0, N - 7],       // top-right
    [N - 7, 0],       // bottom-left
  ]
  for (const [r0, c0] of corners) {
    const ex = originX + c0 * cellSize
    const ey = originY + r0 * cellSize
    // Clear under the eye first — cellSize*7
    ctx.fillStyle = cfg.bgColor
    ctx.fillRect(ex, ey, 7 * cellSize, 7 * cellSize)
    // Outer ring
    ctx.fillStyle = fgStyle
    drawEye(ctx, ex, ey, cellSize, cfg.eyeShape, cfg.bgColor)
    // Inner 3x3
    drawEyeInner(ctx, ex + 2 * cellSize, ey + 2 * cellSize, cellSize, cfg.eyeInnerShape)
  }

  // Logo overlay
  if (logoImg && cfg.logoOn) {
    const logoSize = (cfg.logoPct / 100) * cssSize
    const lx = (cssSize - logoSize) / 2
    const ly = (cssSize - logoSize) / 2
    if (cfg.logoPad) {
      ctx.save()
      const padSize = logoSize * 1.15
      const px = (cssSize - padSize) / 2
      const py = (cssSize - padSize) / 2
      ctx.fillStyle = cfg.bgColor
      if (cfg.logoRound) {
        roundRect(ctx, px, py, padSize, padSize, padSize * 0.18); ctx.fill()
      } else {
        ctx.fillRect(px, py, padSize, padSize)
      }
      ctx.restore()
    }
    ctx.save()
    if (cfg.logoRound) {
      roundRect(ctx, lx, ly, logoSize, logoSize, logoSize * 0.16)
      ctx.clip()
    }
    ctx.drawImage(logoImg, lx, ly, logoSize, logoSize)
    ctx.restore()
  }
}

// ─── Image bake-in: push the QR body toward a picture, paid for by ECC.
// Reed–Solomon repairs whole codewords (8 modules each), so one flipped module
// costs as much as eight. We therefore pick entire codewords — the ones where
// matching the image gains most — and make all their modules follow the image.
// The result is decoded once before use and trimmed until it scans.
function computeBakeMask(matrix, N, ecc, payload, grey, influence, logoHalf) {
  // grey: the image sampled to N×N luma (0..255). influence ∈ [0,1].
  // logoHalf: half the logo's width in modules, 0 without a logo.
  const map = codewordMap(N)
  const gain = []
  for (let i = 0; i < N * N; i++) {
    const cw = map[i]
    if (cw < 0) continue
    const desired = grey[i] < 128 ? 1 : 0
    gain[cw] = (gain[cw] || 0) + (desired === matrix[i] ? 0 : Math.abs(grey[i] - 128))
  }
  const ranked = [...gain.keys()].filter((cw) => gain[cw] > 0).sort((a, b) => gain[b] - gain[a])
  let use = Math.min(ranked.length, Math.floor(gain.length * ECC_BUDGET[ecc] * 0.9 * influence))

  // 0xff means "no override" (renderer uses the matrix cell).
  const bake = new Uint8Array(N * N)
  for (; use > 0; use = Math.floor(use * 0.85)) {
    const picked = new Set(ranked.slice(0, use))
    for (let i = 0; i < N * N; i++) bake[i] = picked.has(map[i]) ? (grey[i] < 128 ? 1 : 0) : 0xff
    if (matrixDecodes(matrix, bake, N, payload, logoHalf)) return bake
  }
  return null
}

// Plain 4 px-per-module render → jsQR. Modules under the logo count as wrong,
// because the logo spends the same ECC budget.
function matrixDecodes(matrix, bake, N, payload, logoHalf) {
  const px = 4, margin = 4
  const size = (N + margin * 2) * px
  const data = new Uint8ClampedArray(size * size * 4).fill(255)
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const r = Math.floor(y / px) - margin, c = Math.floor(x / px) - margin
    if (r < 0 || c < 0 || r >= N || c >= N) continue
    const i = r * N + c
    const underLogo = Math.abs(r + 0.5 - N / 2) < logoHalf && Math.abs(c + 0.5 - N / 2) < logoHalf
    const dark = underLogo ? !matrix[i] : bake[i] === 0xff ? matrix[i] : bake[i]
    if (dark) data.fill(0, (y * size + x) * 4, (y * size + x) * 4 + 3)
  }
  return jsQR(data, size, size, { inversionAttempts: 'dontInvert' })?.data === payload
}

// Sample an image to N×N greyscale by drawing to a small offscreen canvas.
function sampleImageGreyscale(img, N) {
  const off = document.createElement('canvas')
  off.width = N; off.height = N
  const c = off.getContext('2d')
  c.fillStyle = '#fff'
  c.fillRect(0, 0, N, N)
  // Cover
  const iw = img.width, ih = img.height
  const scale = Math.max(N / iw, N / ih)
  const w = iw * scale, h = ih * scale
  c.drawImage(img, (N - w) / 2, (N - h) / 2, w, h)
  const data = c.getImageData(0, 0, N, N).data
  const out = new Uint8ClampedArray(N * N)
  for (let i = 0; i < N * N; i++) {
    const r = data[i * 4], g = data[i * 4 + 1], b = data[i * 4 + 2]
    out[i] = (r * 299 + g * 587 + b * 114) / 1000
  }
  return out
}

// ─── Scan test: dump canvas ImageData → jsQR → decoded string. ──────
function scanCanvas(canvas) {
  if (!canvas) return { ok: false, ms: 0 }
  const w = canvas.width, h = canvas.height
  const ctx = canvas.getContext('2d')
  const img = ctx.getImageData(0, 0, w, h)
  const t0 = performance.now()
  const res = jsQR(img.data, w, h, { inversionAttempts: 'attemptBoth' })
  const ms = performance.now() - t0
  return { ok: !!res, data: res?.data || '', ms }
}

// A second look for what the first one misses: half the size, where gaps
// between cells close the way they do in a camera picture, then that turned
// by 90, 180 and 270 degrees.
function scanCanvasRobust(canvas) {
  const first = scanCanvas(canvas)
  if (first.ok) return { ...first, tries: 1 }
  const side = Math.round(canvas.width / 2)
  for (let turn = 0; turn < 4; turn++) {
    const c = document.createElement('canvas')
    c.width = side; c.height = side
    const ctx = c.getContext('2d')
    ctx.imageSmoothingQuality = 'high'
    ctx.translate(side / 2, side / 2)
    ctx.rotate((turn * Math.PI) / 2)
    ctx.drawImage(canvas, -side / 2, -side / 2, side, side)
    const r = scanCanvas(c)
    if (r.ok) return { ...r, tries: 2 + turn }
  }
  return { ...first, tries: 5 }
}

// ─── Damage sim: paint N random blobs of alternating colour ────────
// Blobs stay off the three finder eyes: ECC does not cover those, so a single
// hit there would end the scan and say nothing about the ECC budget.
function applyDamage(canvas, pct, seed, N) {
  if (pct <= 0) return
  const w = canvas.width, h = canvas.height
  const eye = (w / (N + 8)) * 12   // quiet zone + 7 modules + separator
  const ctx = canvas.getContext('2d')
  const rng = mulberry32(seed)
  const targetArea = (pct / 100) * (w * h)
  let painted = 0
  let guard = 0
  while (painted < targetArea && guard < 2000) {
    const cx = rng() * w
    const cy = rng() * h
    const r  = 6 + rng() * 24
    guard++
    const left = cx - r < eye, right = cx + r > w - eye
    const top = cy - r < eye, bottom = cy + r > h - eye
    if ((top && (left || right)) || (bottom && left)) continue
    ctx.fillStyle = rng() < 0.5 ? '#000' : '#fff'
    ctx.beginPath()
    ctx.arc(cx, cy, r, 0, Math.PI * 2)
    ctx.fill()
    painted += Math.PI * r * r
  }
}

// ─── Helpers for the download row ────────────────────────────────────
// SVG twins of drawModule / drawEye. Fill comes from the parent <g>.
function svgModule(x, y, cell, shape, radius, gap) {
  const s = cell * (1 - gap)
  const x0 = x + (cell - s) / 2, y0 = y + (cell - s) / 2
  const cx = x + cell / 2, cy = y + cell / 2, h = s / 2
  if (shape === 'Dot') return `<circle cx='${cx}' cy='${cy}' r='${h}'/>`
  if (shape === 'Diamond') return `<path d='M${cx} ${cy - h}L${cx + h} ${cy}L${cx} ${cy + h}L${cx - h} ${cy}Z'/>`
  if (shape === 'Cross') {
    const t = s * 0.36, off = (s - t) / 2
    return `<path d='M${x0 + off} ${y0}h${t}v${s}h${-t}Z M${x0} ${y0 + off}h${s}v${t}h${-s}Z'/>`
  }
  if (shape === 'Star') {
    const pts = Array.from({ length: 10 }, (_, i) => {
      const a = (Math.PI / 5) * i - Math.PI / 2, r = i % 2 ? h * 0.42 : h
      return `${cx + r * Math.cos(a)},${cy + r * Math.sin(a)}`
    })
    return `<polygon points='${pts.join(' ')}'/>`
  }
  const rx = shape === 'Rounded' ? (radius / 100) * h : 0
  return `<rect x='${x0}' y='${y0}' width='${s}' height='${s}' rx='${rx}'/>`
}
function svgEye(x, y, size, shape, round = 0) {
  if (shape === 'Circle') return `<circle cx='${x + size / 2}' cy='${y + size / 2}' r='${size / 2}'/>`
  if (shape === 'Leaf') {
    const r = size / 2, x1 = x + size, y1 = y + size
    return `<path d='M${x + r} ${y}Q${x1} ${y} ${x1} ${y + r}V${y1}H${x + r}Q${x} ${y1} ${x} ${y + r}Q${x} ${y} ${x + r} ${y}Z'/>`
  }
  return `<rect x='${x}' y='${y}' width='${size}' height='${size}' rx='${shape === 'Rounded' ? size * round : 0}'/>`
}

function downloadDataURL(dataUrl, name) {
  const a = document.createElement('a')
  a.href = dataUrl
  a.download = name
  document.body.appendChild(a); a.click(); a.remove()
}

function fileToImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => resolve(img)
      img.onerror = reject
      img.src = reader.result
    }
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

// ─── Pictures of the choices ────────────────────────────────────────
const Art = ({ svg, size = 30, box = 30 }) => (
  <svg viewBox={`0 0 ${box} ${box}`} width={size} height={size} fill='currentColor' aria-hidden dangerouslySetInnerHTML={{ __html: svg }} />
)
const PATCH = [[0, 0], [0, 2], [1, 0], [1, 1], [2, 1], [2, 2]]
const cellTiles = (radius) => CELL_SHAPES.map((s) => ({
  value: s, label: s, art: <Art svg={PATCH.map(([r, c]) => svgModule(c * 10, r * 10, 10, s, radius, 0.08)).join('')} />,
}))
const EYE_TILES = EYE_SHAPES.map((s) => ({
  value: s, label: s,
  art: <Art svg={`<mask id='eye-${s}'><g fill='#fff'>${svgEye(0, 0, 30, s, 0.28)}</g><g fill='#000'>${svgEye(4.5, 4.5, 21, s, 0.3)}</g></mask><rect width='30' height='30' mask='url(#eye-${s})'/>`} />,
}))
const CORE_TILES = EYE_SHAPES.map((s) => ({ value: s, label: s, art: <Art size={20} svg={svgEye(0, 0, 30, s, 0.28)} /> }))

// The eight patterns of the standard, drawn from their own formulas.
const MASKS = [
  (i, j) => (i + j) % 2, (i) => i % 2, (i, j) => j % 3, (i, j) => (i + j) % 3,
  (i, j) => ((i >> 1) + Math.floor(j / 3)) % 2, (i, j) => ((i * j) % 2) + ((i * j) % 3),
  (i, j) => (((i * j) % 2) + ((i * j) % 3)) % 2, (i, j) => (((i + j) % 2) + ((i * j) % 3)) % 2,
]
const MASK_TILES = [
  { value: -1, label: 'Best fit', art: <ThunderboltFilled className='text-lg' /> },
  ...MASKS.map((f, n) => ({
    value: n, label: String(n),
    art: <Art box={12} svg={Array.from({ length: 144 }, (_, k) => (f(Math.floor(k / 12), k % 12) === 0 ? `<rect x='${k % 12}' y='${Math.floor(k / 12)}' width='1' height='1'/>` : '')).join('')} />,
  })),
]
const ECC_TILES = [['L', 'Low'], ['M', 'Medium'], ['Q', 'Strong'], ['H', 'Highest']].map(([value, label]) => ({
  value, label, art: <span className='text-xl font-semibold tabular-nums'>{Math.round(ECC_BUDGET[value] * 100)}%</span>,
}))

// A saved code without a stored picture is drawn from its settings.
function SavedCode({ row }) {
  const paint = useCallback((canvas) => {
    const st = row.styleConfig || {}
    const md = buildQR(row.payload, 0, ECC_BUDGET[st.ecc] ? st.ecc : 'H')
    if (md) renderQR(canvas, { ...LOOKS[0], ...st, pxSize: 120, bgImageOn: false, logoOn: false }, md, null, null)
  }, [row])
  return <MiniCode paint={paint} />
}

// One picture that can go into the code: a slot to fill, then its settings.
function PictureSlot({ title, note, image, on, onToggle, upload, onClear, children }) {
  return (
    <div className={`flex gap-4 sm:gap-5 ${image ? 'md:col-span-2' : ''}`}>
      <Upload {...upload}>
        <Button
          variant='bare' aria-label={`${image ? 'Change' : 'Choose'} the picture for: ${title}`}
          className='grid h-[88px] w-[88px] place-items-center overflow-hidden rounded-2xl bg-surface-1 text-xl text-ink-2 shadow-[inset_0_0_0_1px_var(--line-strong)] transition-colors hover:bg-surface-2 hover:text-accent'
        >
          {image ? <img src={image.src} alt='' className='h-full w-full object-cover' /> : <PlusOutlined />}
        </Button>
      </Upload>
      <div className='min-w-0 flex-1'>
        <div className='flex min-h-[32px] items-center gap-3'>
          <h3 className='text-base font-semibold text-ink-1'>{title}</h3>
          {image && onToggle && <Switch checked={on} onChange={onToggle} aria-label={`Show: ${title}`} />}
          {image && <Button variant='subtle' className='ml-auto !w-11 !px-0 max-sm:!min-h-[44px]' icon={<DeleteOutlined />} aria-label={`Remove: ${title}`} onClick={onClear} />}
        </div>
        {!image && <p className='text-sm leading-snug text-ink-2'>{note}</p>}
        {image && <div className='mo-unfold space-y-3 pt-1'>{children}</div>}
      </div>
    </div>
  )
}

// ─── History — BE-backed via /api/qr-saves ──────────────────────────
// Was localStorage-only; moved to a real store so users can share saved
// QRs at /qr/s/:id. Nothing else in this module knows about the network:
// the client + owner-key helpers live in src/api/qrSaves.js and
// src/lib/qrOwnerKey.js. This map bridges the FE kinds
// (`URL`, `Wi-Fi`, `vCard`) with the BE's lowercase kind column.
const KIND_TO_BE = {
  URL: 'url', Text: 'text', 'Wi-Fi': 'wifi', vCard: 'vcard',
  SMS: 'sms', Email: 'email', Geo: 'geo', UPI: 'upi',
}
const KIND_FROM_BE = Object.fromEntries(
  Object.entries(KIND_TO_BE).map(([fe, be]) => [be, fe])
)

// ─── Main component ────────────────────────────────────────────────
export default function QRCompiler() {
  // Top-level tab — 2D editor (all the classic controls) vs 3D scenes.
  // Payload input is shared, so switching tabs keeps whatever was typed.
  // topTab + payloadKind + ecc mirror into ?tab= / ?payload= / ?ecc= so
  // reloading (and shared deep-links) land on the same tab + payload kind.
  const [styleTab, setStyleTab] = useState('Shape')
  const [pngScale, setPngScale] = useState(1)
  const [topTab, setTopTab] = useQueryState('tab', '2D Editor', {
    parse: unslugTab,
    serialize: slugTab,
  })

  // Payload
  const [payloadKind, setPayloadKind] = useQueryState('payload', 'URL', {
    parse: unslugPayload,
    serialize: slugPayload,
  })
  const [fields, setFields] = useState({
    url:  'https://siddharthfulia.com/qr',
    text: 'Hello — this is a Reed-Solomon-safe QR playground.',
    ssid: 'MyNet',
    password: 'hunter2!@',
    auth: 'WPA',
    hidden: false,
    name: 'Siddharth Fulia',
    org:  'Sid Labs',
    title: ROLE,
    phone: '+919876543210',
    email: 'hello@example.com',
    to:    'hello@example.com',
    subject: 'Re: QR studio',
    body:  'Just tested your artistic QR — the H-level ECC held up beautifully at 25% damage!',
    message: 'Hi from the QR compiler',
    lat: 12.9716,
    lon: 77.5946,
    zoom: 15,
    pa: 'merchant@upi',
    pn: 'Sid Coffee',
    am: '199.00',
    tn: 'Cold brew',
    cu: 'INR',
  })
  const payload = useMemo(() => encodePayload(payloadKind, fields), [payloadKind, fields])

  // QR params
  const [version, setVersion] = useState(0)   // 0 = auto
  const [ecc, setEcc]         = useQueryState('ecc', 'H', { allowed: ['L', 'M', 'Q', 'H'] })
  // -1 = let the encoder pick; 0-7 forces that pattern.
  const [maskChoice, setMaskChoice] = useState(-1)

  // Style
  const [cellShape, setCellShape]         = useState('Rounded')
  const [eyeShape, setEyeShape]           = useState('Rounded')
  const [eyeInnerShape, setEyeInnerShape] = useState('Rounded')
  const [fgColor, setFgColor]     = useState('#0a0a0e')
  const [bgColor, setBgColor]     = useState('#ffffff')
  const [gradientOn, setGradientOn]     = useState(true)
  const [gradientType, setGradientType] = useState('linear')
  const [gradientAngle, setGradientAngle] = useState(135)
  const [fgColor2, setFgColor2] = useState('#d946ef')
  const [gap, setGap]           = useState(0.08)   // 0..0.30
  const [radius, setRadius]     = useState(60)     // 0..100
  const [bgImageOn, setBgImageOn] = useState(false)
  const [bgImageAlpha, setBgImageAlpha] = useState(0.35)
  const [blendMode, setBlendMode] = useState('Multiply')
  const [bgImage, setBgImage] = useState(null)   // HTMLImageElement
  const [logoOn, setLogoOn]     = useState(false)
  const [logoImg, setLogoImg]   = useState(null)
  const [logoPct, setLogoPct]   = useState(18)   // 5..40
  const [logoPad, setLogoPad]   = useState(true)
  const [logoRound, setLogoRound] = useState(true)

  // Image bake-in
  const [bakeImg, setBakeImg] = useState(null)
  const [bakeInfluence, setBakeInfluence] = useState(60) // 0..100 (%)

  // Silhouette mode — the extracted subject silhouette (from Vision Studio
  // or Tattoo Studio's parallel subject-extract call) becomes the OUTLINE
  // of the QR. Modules only render where the mask is dark; finder +
  // alignment + timing cells always render so decoding still works.
  // `silhouetteMask` is a data URL. `silhouetteMaskGrid` is the sampled
  // N×N array of 0/1 built once per matrix version.
  const [silhouetteMask, setSilhouetteMask] = useState(null)
  const [silhouetteOn, setSilhouetteOn]     = useState(false)
  // `subjectThumbnail` is the RGBA data URL of the subject on transparent bg,
  // returned by BE /api/vision/extract-subject as subject_thumbnail_url. Fed
  // to the 3D "Ink Relief" theme where it textures the background plane with
  // a real-photo tattoo cutout, displaced by the mask.
  const [subjectThumbnail, setSubjectThumbnail] = useState(null)
  // Dominant palette from the last vision / tattoo analysis. Kept as
  // [{ hex, weight }] (BE shape) so downstream components can pick their
  // own semantic slots — the 3D "Tattoo Bloom" theme, for instance, picks
  // brightest = skin, darkest = ink, most-saturated = bloom tint.
  const [tattooPalette, setTattooPalette] = useState(null)

  // Damage sim
  const [damagePct, setDamagePct] = useState(0)
  const [damageSeed, setDamageSeed] = useState(1337)

  // Scan result
  const [scan, setScan] = useState({ ok: false, data: '', ms: 0, tries: 0 })
  const [sweep, setSweep] = useState([])   // damage sweep points

  // Optimizer
  const [optRunning, setOptRunning] = useState(false)
  const [optProgress, setOptProgress] = useState(0)
  const [optBest, setOptBest] = useState(null)   // { ok } says whether it reads

  // Canvas
  const canvasRef = useRef(null)
  const drawnRef  = useRef([])     // what the picture on screen was made of

  // History — BE-backed: the caller's rows from /api/qr-saves. `saving`
  // disables the Save-to-Library button while a request is in flight.
  const saves = useAutoLoad({
    key: 'saves', size: 30,
    load: async ({ page, limit }) => {
      const data = await listQrSaves({ limit, offset: (page - 1) * limit })
      return { items: data?.items || [], total: data?.total }
    },
  })
  const { refresh: refreshHistory } = saves
  const [saving, setSaving] = useState(false)

  // Canvas size — responsive within 320..640
  const [pxSize, setPxSize] = useState(520)
  useEffect(() => {
    const on = () => {
      const w = window.innerWidth
      setPxSize(Math.max(320, Math.min(600, w < 768 ? w - 48 : 520)))
    }
    on()
    window.addEventListener('resize', on)
    return () => window.removeEventListener('resize', on)
  }, [])

  // Build the QR matrix from the current payload + params.
  const matrixData = useMemo(() => {
    if (!payload) return null
    // qrcode-generator: version 0 = auto-pick.
    return buildQR(payload, version || 0, ecc, maskChoice)
  }, [payload, version, ecc, maskChoice])

  // Compute the bake mask if we have a bake image + matrix.
  const logoHalf = logoOn && logoImg && matrixData
    ? ((logoPct / 100) * (logoPad ? 1.15 : 1) * (matrixData.N + 8)) / 2
    : 0
  const bakeMask = useMemo(() => {
    if (!bakeImg || !matrixData) return null
    if (bakeInfluence <= 0) return null
    const grey = sampleImageGreyscale(bakeImg, matrixData.N)
    return computeBakeMask(matrixData.matrix, matrixData.N, ecc, payload, grey, bakeInfluence / 100, logoHalf)
  }, [bakeImg, matrixData, bakeInfluence, ecc, payload, logoHalf])

  // Decode the silhouette mask data URL once into an HTMLImageElement, then
  // sample to an N×N grid whenever the QR module count changes. Guarded so
  // an empty / broken mask silently disables the toggle instead of throwing.
  const [silhouetteImg, setSilhouetteImg] = useState(null)
  useEffect(() => {
    if (!silhouetteMask) { setSilhouetteImg(null); return }
    const img = new Image()
    img.onload = () => setSilhouetteImg(img)
    img.onerror = () => setSilhouetteImg(null)
    img.src = silhouetteMask
  }, [silhouetteMask])
  const silhouetteGrid = useMemo(() => {
    if (!silhouetteOn || !silhouetteImg || !matrixData) return null
    try {
      const grid = sampleMaskGrid(silhouetteImg, matrixData.N)
      // Edge case: mask that's all-black or all-white against reserved
      // cells will render either a full QR (mask all 1s → same as off) or
      // ONLY the finder patterns (mask all 0s → unscannable). We fall back
      // to a no-op when the coverage is degenerate on either end.
      let ones = 0
      for (let i = 0; i < grid.length; i++) if (grid[i] === 1) ones++
      const frac = ones / grid.length
      if (frac < 0.03 || frac > 0.97) return null
      return grid
    } catch { return null }
  }, [silhouetteOn, silhouetteImg, matrixData])

  // Renderer — re-draws canvas + runs scan test on every relevant change.
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    if (!matrixData) {
      // Placeholder — "Enter a payload"
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = pxSize * dpr; canvas.height = pxSize * dpr
      canvas.style.width = pxSize + 'px'; canvas.style.height = pxSize + 'px'
      const ctx = canvas.getContext('2d')
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.fillStyle = bgColor
      ctx.fillRect(0, 0, pxSize, pxSize)
      ctx.fillStyle = 'rgba(120,120,140,0.6)'
      ctx.font = '14px system-ui, sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(payload ? 'Too long for this version' : 'Type something to begin', pxSize / 2, pxSize / 2)
      setScan({ ok: false, data: '', ms: 0, tries: 0 })
      return
    }
    const cfg = {
      pxSize,
      cellShape, eyeShape, eyeInnerShape,
      fgColor, bgColor, gradientOn, gradientType, gradientAngle, fgColor2,
      gap, radius,
      bgImageOn, bgImageAlpha, blendMode,
      logoOn, logoPct, logoPad, logoRound,
      bakeMask,
      silhouetteGrid,
    }
    // A new code is scanned in; a new colour or size simply shows.
    const made = [matrixData, cellShape, eyeShape, eyeInnerShape, bakeMask, canvas]
    const turned = made.some((x, i) => x !== drawnRef.current[i])
    drawnRef.current = made
    const scanIn = turned ? beforeSweep(canvas) : null
    renderQR(canvas, cfg, matrixData, bgImage, logoImg)
    if (damagePct > 0) applyDamage(canvas, damagePct, damageSeed, matrixData.N)
    const result = scanCanvasRobust(canvas)
    setScan(result)
    scanIn?.(matrixData.N, bgColor, result.ok)
  }, [
    matrixData, payload, pxSize,
    cellShape, eyeShape, eyeInnerShape,
    fgColor, bgColor, gradientOn, gradientType, gradientAngle, fgColor2,
    gap, radius,
    bgImageOn, bgImageAlpha, blendMode, bgImage,
    logoOn, logoPct, logoPad, logoRound, logoImg,
    bakeMask,
    silhouetteGrid,
    damagePct, damageSeed,
    topTab, // the canvas is a new one after a visit to another tab
  ])

  // Diagnostic reason for a broken scan.
  const brokenReason = useMemo(() => {
    if (scan.ok) return ''
    if (!payload) return 'Type something to put into the code.'
    if (!matrixData) {
      return version > 0
        ? `The content does not fit version ${version} at this strength. Set the version to 0, pick a higher one, or lower the strength.`
        : `The content is too long for a QR code at this strength. Shorten it or lower the strength.`
    }
    const budget = ECC_BUDGET[ecc] * 100
    if (logoOn && logoImg && logoPct > budget) {
      return `Logo covers ${logoPct}% of the QR, more than the ${budget.toFixed(0)}% this strength can repair. Raise the strength or shrink the logo.`
    }
    if (damagePct > budget) {
      return `${damagePct}% simulated damage is more than the ${budget.toFixed(0)}% this strength can repair.`
    }
    if (damagePct > 0) {
      return `This ${damagePct}% damage pattern hit more than this strength can repair. Lower it or try new scratches.`
    }
    if (bgImageOn && bgImage && bgImageAlpha > 0.55) {
      return `Background image opacity (${(bgImageAlpha * 100).toFixed(0)}%) hides the cells. Lower it, or blend with Screen.`
    }
    return 'The decoder could not read this design. Raise the contrast between foreground and background, or pick a fuller cell shape and a smaller gap.'
  }, [scan.ok, payload, version, matrixData, ecc, logoOn, logoImg, logoPct, damagePct, bgImageOn, bgImage, bgImageAlpha])

  // ─── Damage curve ─────────────────────────────────────────────────
  // The current design is scratched at every level from 0 to 40 percent, twice
  // each with different scratches, and read back. One level per tick, so the
  // page stays responsive. It runs while the chart is on screen and starts
  // again when the design changes.
  const sweepBox = useRef(null)
  const [sweepSeen, setSweepSeen] = useState(false)
  const sweptFor = useRef(null)
  const sweepRun = useRef(0)
  const runSweep = useCallback(async () => {
    if (!matrixData) { setSweep([]); return }
    const run = ++sweepRun.current
    const off = document.createElement('canvas')
    const cfg = {
      pxSize: 360,
      cellShape, eyeShape, eyeInnerShape,
      fgColor, bgColor, gradientOn, gradientType, gradientAngle, fgColor2,
      gap, radius,
      bgImageOn: false, bgImageAlpha, blendMode,
      logoOn, logoPct, logoPad, logoRound,
      bakeMask,
      silhouetteGrid,
    }
    const points = []
    for (const d of DAMAGE_LEVELS) {
      const tries = d ? 2 : 1
      let ok = 0
      for (let k = 0; k < tries; k++) {
        renderQR(off, cfg, matrixData, null, logoImg)
        if (d) applyDamage(off, d, damageSeed + d + k * 97, matrixData.N)
        ok += scanCanvasRobust(off).ok ? 1 : 0
        await new Promise((r) => setTimeout(r, 0))
        if (run !== sweepRun.current) return
      }
      points.push({ d, ok: ok / tries })
      setSweep([...points])
    }
  }, [
    matrixData, cellShape, eyeShape, eyeInnerShape,
    fgColor, bgColor, gradientOn, gradientType, gradientAngle, fgColor2,
    gap, radius, bgImageAlpha, blendMode, logoOn, logoPct, logoPad, logoRound,
    logoImg, bakeMask, silhouetteGrid, damageSeed,
  ])
  useEffect(() => {
    if (!sweepBox.current) return
    const io = new IntersectionObserver((entries) => setSweepSeen(entries.at(-1).isIntersecting))
    io.observe(sweepBox.current)
    return () => io.disconnect()
  }, [topTab])
  useEffect(() => {
    if (!sweepSeen || sweptFor.current === runSweep) return
    const t = setTimeout(() => { sweptFor.current = runSweep; runSweep() }, 350)
    return () => clearTimeout(t)
  }, [sweepSeen, runSweep])
  useEffect(() => () => { sweepRun.current++ }, [])
  const safeUpTo = useMemo(() => {
    if (sweep.length < DAMAGE_LEVELS.length) return null
    const first = sweep.findIndex((p) => p.ok < 1)
    return first < 0 ? 40 : first === 0 ? -1 : sweep[first - 1].d
  }, [sweep])

  // ─── Auto-optimize — brute grid search over the levers that matter.
  const runOptimize = useCallback(async () => {
    if (!payload) return
    setOptRunning(true)
    setOptProgress(0)
    setOptBest(null)
    const versions = [0, 5, 8, 12]                          // 0 = auto
    const eccs     = ['Q', 'H']                             // logos need Q/H
    const shapes   = ['Rounded', 'Dot', 'Square']
    const grads    = [false, true]
    const trials   = []
    for (const v of versions) for (const e of eccs)
      for (const sh of shapes) for (const gr of grads) trials.push({ v, e, sh, gr })

    let best = null
    const off = document.createElement('canvas')
    for (let i = 0; i < trials.length; i++) {
      const t = trials[i]
      const md = buildQR(payload, t.v, t.e)
      if (!md) { setOptProgress(((i + 1) / trials.length) * 100); continue }
      const cfg = {
        pxSize: 300,
        cellShape: t.sh,
        eyeShape, eyeInnerShape, fgColor, bgColor,
        gradientOn: t.gr, gradientType, gradientAngle, fgColor2,
        gap, radius,
        bgImageOn: false, bgImageAlpha: 0.3, blendMode: 'Multiply',
        logoOn, logoPct, logoPad, logoRound,
        bakeMask: null,
      }
      renderQR(off, cfg, md, null, logoImg)
      const cleanScan = scanCanvasRobust(off)
      // Damage stress-test at 20%
      applyDamage(off, 20, 42, md.N)
      const damScan = scanCanvasRobust(off)
      const score =
        (cleanScan.ok ? 1 : 0) * 100 +
        (damScan.ok ? 1 : 0)   * 60 +
        (t.gr ? 5 : 0) +
        (t.sh === 'Rounded' ? 3 : t.sh === 'Dot' ? 2 : 0) +
        (md.version === 0 ? 1 : Math.max(0, 8 - md.version))    // prefer smaller
      if (!best || score > best.score) best = { ...t, ok: cleanScan.ok, score, N: md.N, version: md.version, ecc: t.e }
      setOptProgress(((i + 1) / trials.length) * 100)
      // Yield periodically so React updates the progress bar.
      if (i % 4 === 0) await new Promise((r) => setTimeout(r, 4))
    }
    setOptBest(best)
    if (best?.ok) {
      setVersion(best.v)
      setEcc(best.e)
      setCellShape(best.sh)
      setGradientOn(best.gr)
    }
    setOptRunning(false)
  }, [
    payload, logoOn, logoPct, logoPad, logoRound, logoImg,
    eyeShape, eyeInnerShape, fgColor, bgColor, gradientType, gradientAngle, fgColor2, gap, radius,
  ])

  // ─── Downloads ─────────────────────────────────────────────────────
  const downloadPNG = useCallback((scaleMul = 1) => {
    if (!matrixData) return
    const off = document.createElement('canvas')
    const bigSize = pxSize * scaleMul
    const cfg = {
      pxSize: bigSize,
      cellShape, eyeShape, eyeInnerShape,
      fgColor, bgColor, gradientOn, gradientType, gradientAngle, fgColor2,
      gap, radius,
      bgImageOn, bgImageAlpha, blendMode,
      logoOn, logoPct, logoPad, logoRound,
      bakeMask,
      silhouetteGrid,
    }
    renderQR(off, cfg, matrixData, bgImage, logoImg)
    downloadDataURL(off.toDataURL('image/png'), `qr-${Date.now()}-${scaleMul}x.png`)
  }, [
    matrixData, pxSize, cellShape, eyeShape, eyeInnerShape,
    fgColor, bgColor, gradientOn, gradientType, gradientAngle, fgColor2,
    gap, radius, bgImageOn, bgImageAlpha, blendMode, bgImage,
    logoOn, logoPct, logoPad, logoRound, logoImg, bakeMask, silhouetteGrid,
  ])

  const downloadSVG = useCallback(() => {
    if (!matrixData) return
    const { N, matrix } = matrixData
    const margin = 4
    const size = 1000
    const cell = size / (N + margin * 2)
    const at = (n) => (margin + n) * cell

    let defs = ''
    let fg = fgColor
    if (gradientOn) {
      const mid = size / 2
      const a = (gradientAngle * Math.PI) / 180
      const dx = Math.cos(a) * mid, dy = Math.sin(a) * mid
      const stops = `<stop offset='0' stop-color='${fgColor}'/><stop offset='1' stop-color='${fgColor2}'/>`
      defs = gradientType === 'radial'
        ? `<defs><radialGradient id='fg' gradientUnits='userSpaceOnUse' cx='${mid}' cy='${mid}' r='${mid}'>${stops}</radialGradient></defs>`
        : `<defs><linearGradient id='fg' gradientUnits='userSpaceOnUse' x1='${mid + dx}' y1='${mid + dy}' x2='${mid - dx}' y2='${mid - dy}'>${stops}</linearGradient></defs>`
      fg = 'url(#fg)'
    }

    const sparse = ['Diamond', 'Cross', 'Star'].includes(cellShape)
    const reserved = functionModules(N)
    let cells = ''
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        const idx = r * N + c
        if (isFinderModule(r, c, N)) continue
        const dark = bakeMask && bakeMask[idx] !== 0xff ? bakeMask[idx] : matrix[idx]
        if (!dark) continue
        cells += sparse && reserved[idx]
          ? svgModule(at(c), at(r), cell, 'Square', 0, 0)
          : svgModule(at(c), at(r), cell, cellShape, radius, gap)
      }
    }
    const eyes = [[0, 0], [0, N - 7], [N - 7, 0]].map(([r, c]) =>
      svgEye(at(c), at(r), 7 * cell, eyeShape, 0.28) +
      `<g fill='${bgColor}'>${eyeShape === 'Circle'
        ? svgEye(at(c + 1), at(r + 1), 5 * cell, 'Circle')
        : svgEye(at(c + 1), at(r + 1), 5 * cell, eyeShape, 0.308)}</g>` +
      svgEye(at(c + 2), at(r + 2), 3 * cell, eyeInnerShape, 0.28)
    ).join('')

    const svg = `<?xml version='1.0' encoding='UTF-8'?>
<svg xmlns='http://www.w3.org/2000/svg' width='${size}' height='${size}' viewBox='0 0 ${size} ${size}'>
${defs}<rect width='${size}' height='${size}' fill='${bgColor}'/>
<g fill='${fg}'>${cells}${eyes}</g>
</svg>`
    downloadDataURL('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg), `qr-${Date.now()}.svg`)
  }, [
    matrixData, bakeMask, bgColor, fgColor, fgColor2, gradientOn, gradientType, gradientAngle,
    gap, radius, cellShape, eyeShape, eyeInnerShape,
  ])

  // ─── Save to library (BE-backed) ──────────────────────────────────
  // Bakes the current canvas to a small PNG (≤ 500 KB per BE cap), posts
  // it along with the style config, then refreshes the list. Returns the
  // public share URL so the caller can copy-link.
  const bakePreviewDataUrl = useCallback((maxKb = 480) => {
    if (!matrixData) return null
    const off = document.createElement('canvas')
    const cfg = {
      pxSize: 480,
      cellShape, eyeShape, eyeInnerShape,
      fgColor, bgColor, gradientOn, gradientType, gradientAngle, fgColor2,
      gap, radius,
      bgImageOn, bgImageAlpha, blendMode,
      logoOn, logoPct, logoPad, logoRound,
      bakeMask,
      silhouetteGrid,
    }
    renderQR(off, cfg, matrixData, bgImage, logoImg)
    // Try PNG first; if we blow the size cap, fall back to JPEG.
    let url = off.toDataURL('image/png')
    if (url.length > maxKb * 1024) {
      // 480×480 JPEG @ q=0.8 lands well under 100 KB for most designs.
      url = off.toDataURL('image/jpeg', 0.82)
    }
    return url
  }, [
    matrixData, cellShape, eyeShape, eyeInnerShape,
    fgColor, bgColor, gradientOn, gradientType, gradientAngle, fgColor2,
    gap, radius, bgImageOn, bgImageAlpha, blendMode, bgImage,
    logoOn, logoPct, logoPad, logoRound, logoImg, bakeMask, silhouetteGrid,
  ])

  const styleConfigSnapshot = useCallback(() => ({
    version, ecc, maskChoice,
    cellShape, eyeShape, eyeInnerShape,
    fgColor, bgColor,
    gradientOn, gradientType, gradientAngle, fgColor2,
    gap, radius,
    logoOn, logoPct, logoPad, logoRound,
    bgImageOn, bgImageAlpha, blendMode,
    payloadKind, payload, fields,
  }), [
    version, ecc, maskChoice, cellShape, eyeShape, eyeInnerShape,
    fgColor, bgColor, gradientOn, gradientType, gradientAngle, fgColor2,
    gap, radius, logoOn, logoPct, logoPad, logoRound,
    bgImageOn, bgImageAlpha, blendMode, payloadKind, payload, fields,
  ])

  const saveToLibrary = useCallback(async (name = '') => {
    if (!payload) { notice.warning('Nothing to save yet. Type something first.'); return }
    const title = name.trim().slice(0, 120)
    setSaving(true)
    try {
      const png = bakePreviewDataUrl()
      const res = await createQrSave({
        title,
        payload,
        payload_kind: KIND_TO_BE[payloadKind] || 'text',
        style_config: styleConfigSnapshot(),
        png_data_url: png,
        public: true,
      })
      const shareUrl = `${window.location.origin}/qr/s/${res.id}`
      const copied = await navigator.clipboard.writeText(shareUrl).then(() => true, () => false)
      notice.success(copied ? 'Saved. Share link copied.' : 'Saved to your library.')
      await refreshHistory()
    } catch (e) {
      notice.error(e.message || 'Could not save')
    } finally { setSaving(false) }
  }, [payload, payloadKind, bakePreviewDataUrl, styleConfigSnapshot, refreshHistory])

  // Restore a saved row into the current editor state. `h` is the BE
  // shape — style_config lives under `styleConfig` (see api/qrSaves.js).
  const restoreHistory = (h) => {
    const s = h.styleConfig || {}
    let feKind = KIND_FROM_BE[h.payloadKind] || 'URL'
    if (feKind === 'URL')  setFields((f) => ({ ...f, url:  h.payload }))
    else if (feKind !== 'Text' && s.fields) setFields((f) => ({ ...f, ...s.fields }))
    else {
      // Rows saved before `fields` was stored: keep the exact payload as text.
      feKind = 'Text'
      setFields((f) => ({ ...f, text: h.payload }))
    }
    setPayloadKind(feKind)
    if (s.version != null) setVersion(s.version)
    if (s.ecc)     setEcc(s.ecc)
    setMaskChoice(s.maskChoice ?? -1)
    if (s.cellShape)     setCellShape(s.cellShape)
    if (s.eyeShape)      setEyeShape(s.eyeShape)
    if (s.eyeInnerShape) setEyeInnerShape(s.eyeInnerShape)
    if (s.fgColor)  setFgColor(s.fgColor)
    if (s.bgColor)  setBgColor(s.bgColor)
    if (typeof s.gradientOn === 'boolean') setGradientOn(s.gradientOn)
    if (s.gradientType)  setGradientType(s.gradientType)
    if (s.gradientAngle != null) setGradientAngle(s.gradientAngle)
    if (s.fgColor2) setFgColor2(s.fgColor2)
    if (s.gap    != null) setGap(s.gap)
    if (s.radius != null) setRadius(s.radius)
    if (typeof s.logoOn === 'boolean') setLogoOn(s.logoOn)
    if (s.logoPct != null) setLogoPct(s.logoPct)
    const lostArt = (s.logoOn && !logoImg) || (s.bgImageOn && !bgImage)
    notice.info(`Restored: ${h.title || 'Untitled'}${lostArt ? '. Logo and background pictures are not stored, so upload them again.' : ''}`)
  }
  // Round-trip from the share page — QRShare's "Open in editor" navigates
  // here with { state: { restoreId } }. Fetch that row once and hydrate
  // the editor through the same restore path the library cards use.
  const location = useLocation()
  const restoredIdRef = useRef(null)
  useEffect(() => {
    const rid = location.state?.restoreId
    if (!rid || restoredIdRef.current === rid) return
    restoredIdRef.current = rid
    ;(async () => {
      try {
        const data = await getQrSave(rid)
        if (data?.item) restoreHistory(data.item)
        else notice.error('Could not load the saved QR')
      } catch (e) {
        notice.error(e.message || 'Could not load the saved QR')
      }
    })()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.state])

  const deleteHistory = async (id) => {
    try {
      await deleteQrSave(id)
      saves.remove(id)
      notice.success('Deleted')
    } catch (e) { notice.error(e.message || 'Could not delete') }
  }
  const togglePublicHistory = async (id, next) => {
    try {
      const res = await patchQrSave(id, { public: next })
      const isPublic = res?.item?.public ?? next
      saves.change(id, { public: isPublic })
      notice.success(isPublic ? 'Now public' : 'Now private')
    } catch (e) { notice.error(e.message || 'Could not update') }
  }
  const copyShareLink = async (id) => {
    const url = `${window.location.origin}/qr/s/${id}`
    try {
      await navigator.clipboard.writeText(url)
      notice.success('Share link copied')
    } catch { notice.error('Could not copy') }
  }

  // ─── What goes into the code ───────────────────────────────────────
  const put = (key) => (e) => { const v = e?.target ? e.target.value : e ?? 0; setFields((f) => ({ ...f, [key]: v })) }
  const line = (key, label, placeholder, more = {}) => {
    const { note, className, area, ...props } = more
    const Box = area ? Input.TextArea : props.password ? Input.Password : Input
    delete props.password
    return (
      <Field label={label} note={note} className={className}>
        <Box size='large' value={fields[key]} onChange={put(key)} placeholder={placeholder} aria-label={label} {...(area ? { autoSize: { minRows: 3, maxRows: 8 } } : {})} {...props} />
      </Field>
    )
  }
  const number = (key, label, props = {}) => (
    <Field label={label}>
      <InputNumber size='large' className='!w-full' value={fields[key]} onChange={put(key)} step={0.0001} aria-label={label} {...props} />
    </Field>
  )
  const renderPayloadFields = () => {
    switch (payloadKind) {
      case 'URL':
        return line('url', 'Address', 'https://siddharthfulia.com', { inputMode: 'url' })
      case 'Text':
        return line('text', 'Text', 'Anything you like', { area: true, note: 'Longer text makes a denser code. It starts to look crowded at about 1,500 characters.' })
      case 'Wi-Fi':
        return (
          <div className='grid gap-5 sm:grid-cols-2'>
            {line('ssid', 'Network name', 'Home')}
            {line('password', 'Password', 'Password', { password: true, disabled: fields.auth === 'nopass' })}
            <Field label='Security'>
              <CategoryRail small cell={56} label='Security' value={fields.auth} onChange={put('auth')} options={[{ key: 'WPA', label: 'WPA' }, { key: 'WEP', label: 'WEP' }, { key: 'nopass', label: 'Open' }]} />
            </Field>
            <Field label='Hidden network' note='Only if the router does not show its name.'>
              <Switch checked={fields.hidden} onChange={(v) => setFields((f) => ({ ...f, hidden: v }))} aria-label='Hidden network' />
            </Field>
          </div>
        )
      case 'vCard':
        return (
          <div className='grid gap-5 sm:grid-cols-2'>
            {line('name', 'Name', 'Full name')}
            {line('org', 'Company', 'Company')}
            {line('title', 'Job title', 'Job title')}
            {line('phone', 'Phone', '+91…', { inputMode: 'tel' })}
            {line('email', 'Email', 'name@example.com', { inputMode: 'email' })}
            {line('url', 'Website', 'https://…', { inputMode: 'url' })}
          </div>
        )
      case 'SMS':
        return (
          <div className='grid gap-5 sm:grid-cols-2'>
            {line('phone', 'Phone', '+91…', { inputMode: 'tel', note: 'With the country code.' })}
            {line('message', 'Message', 'What the text says')}
          </div>
        )
      case 'Email':
        return (
          <div className='grid gap-5 sm:grid-cols-2'>
            {line('to', 'To', 'name@example.com', { inputMode: 'email' })}
            {line('subject', 'Subject', 'Subject')}
            {line('body', 'Message', 'What the mail says', { area: true, className: 'sm:col-span-2' })}
          </div>
        )
      case 'Geo':
        return (
          <div className='grid gap-5 sm:grid-cols-3'>
            {number('lat', 'Latitude')}
            {number('lon', 'Longitude')}
            {number('zoom', 'Zoom', { step: 1, min: 0, max: 22 })}
          </div>
        )
      case 'UPI':
        return (
          <div className='grid gap-5 sm:grid-cols-2'>
            {line('pa', 'UPI address', 'merchant@upi')}
            {line('pn', 'Name', 'Merchant name')}
            {line('am', 'Amount in rupees', '199.00', { inputMode: 'decimal', note: 'Leave it empty and the payer chooses.' })}
            {line('tn', 'Note', 'What it is for')}
          </div>
        )
      default: return null
    }
  }

  // Utility for antd Upload — grab file and route to setter.
  const uploadHandler = (setter) => ({
    beforeUpload: async (file) => {
      try {
        setter(await fileToImage(file))
      } catch { notice.error(`Could not read ${file.name} as an image`) }
      return false // prevent default upload
    },
    showUploadList: false,
    accept: 'image/*',
  })

  // ─── Ready-made looks ──────────────────────────────────────────────
  const now = { cellShape, eyeShape, eyeInnerShape, fgColor, fgColor2, bgColor, gradientOn, gradientType, gradientAngle, gap, radius }
  const wearing = LOOKS.find((l) => LOOK_KEYS.every((k) => l[k] === now[k]))?.name
  const lookTiles = useMemo(() => LOOKS.map((l) => ({
    ...l,
    paint: (canvas) => { if (matrixData) renderQR(canvas, { ...l, pxSize: 120 }, matrixData, null, null) },
  })), [matrixData])
  const wear = (l) => {
    setCellShape(l.cellShape); setEyeShape(l.eyeShape); setEyeInnerShape(l.eyeInnerShape)
    setFgColor(l.fgColor); setFgColor2(l.fgColor2); setBgColor(l.bgColor)
    setGradientOn(l.gradientOn); setGradientType(l.gradientType); setGradientAngle(l.gradientAngle)
    setGap(l.gap); setRadius(l.radius)
  }

  // Tattoo Studio and Vision Studio hand over a style, a content and pictures.
  const applyStudioStyle = (state, opts, kindOf) => {
    if (state.cellShape)     setCellShape(state.cellShape)
    if (state.eyeShape)      setEyeShape(state.eyeShape)
    if (state.eyeInnerShape) setEyeInnerShape(state.eyeInnerShape)
    if (state.fgColor)       setFgColor(state.fgColor)
    if (state.fgColor2)      setFgColor2(state.fgColor2)
    if (state.bgColor)       setBgColor(state.bgColor)
    if (typeof state.gradientOn === 'boolean') setGradientOn(state.gradientOn)
    if (state.gradientType)  setGradientType(state.gradientType)
    if (state.gradientAngle != null) setGradientAngle(state.gradientAngle)
    if (state.ecc)           setEcc(state.ecc)
    if (opts?.payload) {
      setPayloadKind(kindOf(opts.payload))
      setFields((f) => ({ ...f, url: opts.payload, text: opts.payload }))
    }
    // The picture goes in twice: as the logo in the middle, and woven into
    // the cells through the spare error correction.
    if (opts?.image) {
      const img = new Image()
      img.onload = () => {
        setLogoOn(true)
        setLogoImg(img)
        setLogoPct(22)
        setLogoRound(true)
        setLogoPad(true)
        setBakeImg(img)
        setBakeInfluence(55)
      }
      img.src = opts.image
    }
    // With a silhouette the code takes the shape of the subject.
    if (opts?.silhouetteMask) {
      setSilhouetteMask(opts.silhouetteMask)
      setSilhouetteOn(true)
    } else {
      setSilhouetteOn(false)
    }
    if (opts?.subjectThumbnail) setSubjectThumbnail(opts.subjectThumbnail)
    if (Array.isArray(opts?.palette)) setTattooPalette(opts.palette)
    setTopTab(opts?.jumpTo === '3D Scenes' ? '3D Scenes' : '2D Editor')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const copyPayload = async () => {
    try { await navigator.clipboard.writeText(payload); notice.success('Copied') } catch { notice.error('Could not copy') }
  }

  const contents = (
    <section aria-labelledby='qr-content'>
      <h2 id='qr-content' className='mb-4 text-panel font-semibold text-ink-1'>What it <span className='serif-accent text-grad'>says</span></h2>
      <CategoryRail
        label='Kind of content' value={payloadKind} onChange={setPayloadKind} small
        options={PAYLOAD_TYPES.map((key) => ({ key, label: KIND_NAMES[key] || key }))}
      />
      <div key={payloadKind} className='mo-rise mt-6'>{renderPayloadFields()}</div>
      {payloadKind !== 'URL' && payloadKind !== 'Text' && (
        <div className='mt-5 flex items-start gap-2'>
          <p data-lenis-prevent className='max-h-24 min-w-0 flex-1 overflow-y-auto whitespace-pre-wrap break-all font-mono text-sm leading-relaxed text-ink-2'>{payload}</p>
          <Button variant='subtle' className='!min-h-[44px] !w-11 !px-0' icon={<CopyOutlined />} onClick={copyPayload} aria-label='Copy the encoded text' />
        </div>
      )}
    </section>
  )

  const styleControls = {
    Shape: (
      <>
        <Field label='Cells' help='How each dark cell is drawn. A reader only looks at the middle of a cell, so the shape is yours. Cross and star cover less: use them with the highest strength.'>
          <Tiles label='Cells' value={cellShape} onChange={setCellShape} options={cellTiles(radius)} />
        </Field>
        <div className='grid gap-8 md:grid-cols-2'>
          <Field label='Corners' help='The three large squares a reader looks for first. They may bend, but must stand out clearly from the background.'>
            <Tiles label='Corners' value={eyeShape} onChange={setEyeShape} options={EYE_TILES} className='grid-cols-4 lg:max-xl:grid-cols-[repeat(4,auto)]' />
          </Field>
          <Field label='Corner centres'>
            <Tiles label='Corner centres' value={eyeInnerShape} onChange={setEyeInnerShape} options={CORE_TILES} className='grid-cols-4 lg:max-xl:grid-cols-[repeat(4,auto)]' />
          </Field>
          <Field label='Space between cells' help='Above about 15 percent some readers begin to miss cells.'>
            <SliderNum label='Space between cells' min={0} max={30} value={Math.round(gap * 100)} onChange={(v) => setGap(v / 100)} accent='rose' unit='%' />
          </Field>
          <Field label='Roundness' note={cellShape === 'Rounded' ? undefined : 'Works with rounded cells.'}>
            <SliderNum label='Roundness' min={0} max={100} value={radius} onChange={setRadius} accent='violet' unit='%' />
          </Field>
        </div>
      </>
    ),
    Colour: (
      <>
        <div className='grid gap-3 sm:grid-cols-3'>
          <Colour label='Cells' value={fgColor} onChange={setFgColor} />
          <Colour label='Second colour' value={fgColor2} onChange={setFgColor2} disabled={!gradientOn} />
          <Colour label='Background' value={bgColor} onChange={setBgColor} />
        </div>
        <div className='grid gap-8 md:grid-cols-2'>
          <Field label='Blend the two colours' help='What counts for a reader is the difference in brightness to the background, so keep both colours dark or both light.'>
            <div className='flex items-center gap-4'>
              <Switch checked={gradientOn} onChange={setGradientOn} aria-label='Blend the two colours' />
              <CategoryRail small label='Kind of blend' value={gradientOn ? gradientType : null} onChange={(v) => { setGradientType(v); setGradientOn(true) }}
                options={[{ key: 'linear', label: 'Straight' }, { key: 'radial', label: 'From the centre' }]} />
            </div>
          </Field>
          <Field label='Direction' note={gradientOn && gradientType === 'linear' ? undefined : 'Works with a straight blend.'}>
            <SliderNum label='Direction' min={0} max={360} value={gradientAngle} onChange={setGradientAngle} accent='fuchsia' unit='°' />
          </Field>
        </div>
      </>
    ),
    Pictures: (
      <div className='grid gap-x-10 gap-y-9 md:grid-cols-2'>
        <PictureSlot
          title='Logo in the middle' note={`Safe up to about ${(ECC_BUDGET[ecc] * 100).toFixed(0)}% of the width at this strength.`}
          image={logoImg} on={logoOn} onToggle={setLogoOn} onClear={() => { setLogoImg(null); setLogoOn(false) }}
          upload={uploadHandler((img) => { setLogoImg(img); setLogoOn(true) })}
        >
          <SliderNum label='Logo size' min={5} max={40} value={logoPct} onChange={setLogoPct} unit='%' />
          <div className='flex flex-wrap gap-x-6 gap-y-2 text-sm text-ink-1'>
            <label className='flex min-h-[32px] cursor-pointer items-center gap-2'><Switch size='small' checked={logoPad} onChange={setLogoPad} /> Border</label>
            <label className='flex min-h-[32px] cursor-pointer items-center gap-2'><Switch size='small' checked={logoRound} onChange={setLogoRound} /> Rounded</label>
          </div>
        </PictureSlot>
        <PictureSlot
          title='Behind the cells' note='A photo that shines through the code.'
          image={bgImage} on={bgImageOn} onToggle={setBgImageOn} onClear={() => { setBgImage(null); setBgImageOn(false) }}
          upload={uploadHandler((img) => { setBgImage(img); setBgImageOn(true) })}
        >
          <SliderNum label='How strongly the picture shows' min={0} max={100} value={Math.round(bgImageAlpha * 100)} onChange={(v) => setBgImageAlpha(v / 100)} accent='cyan' unit='%' />
          <CategoryRail small cell={64} label='How the picture mixes with the colours' value={blendMode} onChange={setBlendMode} options={BLEND_MODES.map((key) => ({ key, label: key }))} />
        </PictureSlot>
        <PictureSlot
          title='Woven into the cells' note='The cells themselves turn into the picture, as far as error correction allows.'
          image={bakeImg} onClear={() => setBakeImg(null)} upload={uploadHandler(setBakeImg)}
        >
          <SliderNum label='How much of the picture' min={0} max={100} value={bakeInfluence} onChange={setBakeInfluence} accent='fuchsia' unit='%' />
          <p className='text-sm text-ink-2'>The highest strength leaves the most room for it.</p>
        </PictureSlot>
        <div className='flex gap-4'>
          <span className='grid h-[88px] w-[88px] shrink-0 place-items-center overflow-hidden rounded-2xl bg-surface-1 shadow-[inset_0_0_0_1px_var(--line)]'>
            {silhouetteMask ? <img src={silhouetteMask} alt='Cut-out shape' className='h-full w-full object-contain' /> : <Art size={40} svg={svgEye(3, 1, 24, 'Leaf')} />}
          </span>
          <div className='min-w-0 flex-1'>
            <div className='flex min-h-[32px] items-center gap-3'>
              <h3 className='text-base font-semibold text-ink-1'>Cut to a shape</h3>
              <Switch checked={silhouetteOn} onChange={setSilhouetteOn} disabled={!silhouetteMask} aria-label='Cut to a shape' />
              {silhouetteMask && <Button variant='subtle' className='ml-auto !w-11 !px-0 max-sm:!min-h-[44px]' icon={<DeleteOutlined />} aria-label='Remove the shape' onClick={() => { setSilhouetteMask(null); setSilhouetteOn(false) }} />}
            </div>
            <p className='text-sm leading-snug text-ink-2'>
              {silhouetteMask ? 'The code takes the outline of the subject. The parts a reader needs always stay.' : 'Load a photo under From a tattoo or From a picture first. Its outline arrives here.'}
            </p>
          </div>
        </div>
      </div>
    ),
    Strength: (
      <>
        <Field label='How much damage it can repair' help={HELP.budget}>
          <Tiles label='Strength' value={ecc} onChange={setEcc} options={ECC_TILES} className='grid-cols-4' />
        </Field>
        <div className='grid gap-8 md:grid-cols-2'>
          <Field label='Size of the grid' help={HELP.ver} note={version ? undefined : 'At 0 the smallest version that fits is used.'}>
            <SliderNum label='Version' min={0} max={40} value={version} onChange={setVersion} accent='emerald' />
          </Field>
          <Field label='Let it choose' note={optBest && !optBest.ok ? 'None of them reads with these colours. Raise the contrast and try again.' : optBest ? `Picked ${optBest.sh.toLowerCase()} cells, strength ${optBest.e}, ${optBest.gr ? 'with' : 'without'} a blend, ${optBest.N} × ${optBest.N}.` : 'Tries 48 designs, damages each one and keeps the toughest.'}>
            <div className='flex min-h-[44px] items-center gap-4'>
              <Button icon={<ThunderboltFilled />} className='!min-h-[44px]' loading={optRunning} disabled={!payload || optRunning} onClick={runOptimize}>Find the toughest</Button>
              {optRunning && <Progress percent={Math.round(optProgress)} strokeColor='var(--accent)' railColor='rgb(var(--surface-2-c))' className='!m-0 flex-1' />}
            </div>
          </Field>
        </div>
        <Field label='Mask' help={HELP.mask}>
          <Tiles label='Mask' value={maskChoice} onChange={setMaskChoice} options={MASK_TILES} className='grid-cols-3 sm:grid-cols-9' />
        </Field>
      </>
    ),
  }

  const glow = gradientOn ? fgColor2 : fgColor
  const stage = (
    <div className='relative lg:sticky lg:top-24'>
      <div className='relative mx-auto w-full max-w-[420px] lg:max-w-[min(420px,46vh)]'>
        {/* The code lights the page in its own colour. */}
        <div aria-hidden className='absolute -inset-10 rounded-full opacity-40 blur-3xl transition-colors duration-500' style={{ background: `radial-gradient(closest-side, ${glow}, transparent)` }} />
        <div className='relative overflow-hidden rounded-3xl p-2 shadow-[0_40px_80px_-32px_rgb(0_0_0/0.7),inset_0_0_0_1px_rgb(var(--ink-1-c)/0.14)] sm:p-3' style={{ background: bgColor }}>
          <canvas ref={canvasRef} role='img' aria-label={`QR code: ${payload || 'empty'}`} className='block !h-auto !w-full' />
        </div>
      </div>

      <div className='mx-auto mt-6 max-w-[420px]'>
        <div className='flex items-start justify-between gap-4' aria-live='polite'>
          <div className='min-w-0'>
            <div key={scan.ok} className='mo-pop flex origin-left items-center gap-2.5 text-xl font-semibold text-ink-1'>
              {scan.ok ? <CheckCircleFilled style={{ color: 'var(--cat-game)' }} /> : <CloseCircleFilled style={{ color: 'var(--rose)' }} />}
              {scan.ok ? 'It scans' : 'It does not scan'}
            </div>
            {scan.ok
              ? <p className='truncate text-sm text-ink-2' title={scan.data}>Reads “{scan.data}”</p>
              : <p className='text-sm leading-snug text-ink-2'>{brokenReason}</p>}
          </div>
          {matrixData && (
            <p className='shrink-0 text-right text-sm leading-relaxed tabular-nums text-ink-2'>
              <Roll quiet value={matrixData.N} /> × <Roll quiet value={matrixData.N} /> cells<br />
              {scan.ok ? <>read in {scan.ms.toFixed(0)} ms{scan.tries > 1 ? `, try ${scan.tries}` : ''}</> : <>version <Roll quiet value={matrixData.version} /></>}
            </p>
          )}
        </div>

        <Field
          label='Scratch it' className='mt-5'
          aside={<Button variant='subtle' size='small' className='max-sm:!min-h-[44px]' icon={<ReloadOutlined />} disabled={!damagePct} onClick={() => setDamageSeed((s) => s + 1)}>New scratches</Button>}
        >
          <SliderNum label='Damage' min={0} max={40} value={damagePct} onChange={setDamagePct} accent='rose' unit='%' />
        </Field>

        <div className='mt-5 flex flex-wrap items-stretch gap-2'>
          <Button variant='primary' className='!min-h-[48px] flex-1 !px-5 !text-base' icon={<DownloadOutlined />} onClick={() => downloadPNG(pngScale)} disabled={!matrixData}>PNG</Button>
          <Button className='!min-h-[48px] !px-5' onClick={downloadSVG} disabled={!matrixData} title='Lines instead of pixels. Without logo, photo and cut-out.'>SVG</Button>
          <SaveButton className='!min-h-[48px] !px-5' saving={saving} disabled={!payload || saving} onSave={saveToLibrary}>Save</SaveButton>
        </div>
        <div className='mt-3 flex items-center justify-between gap-3'>
          <span className='text-sm text-ink-2'>PNG, {pxSize * pngScale} px wide</span>
          <CategoryRail small label='PNG size' value={pngScale} onChange={setPngScale} options={[1, 2, 4, 8].map((n) => ({ key: n, label: `${n}×` }))} />
        </div>
      </div>
    </div>
  )

  // ─── Render ───────────────────────────────────────────────────────
  return (
    <div className='bench relative min-h-screen overflow-x-clip bg-bg text-ink-1'>
      <AmbientBackdrop hues={['var(--cat-tool)', 'var(--fuchsia)', 'var(--accent)']} />

      <div className='relative mx-auto grid max-w-container grid-cols-1 gap-x-16 gap-y-10 px-4 pb-24 page-top sm:px-6 lg:grid-cols-12 lg:grid-rows-[auto_1fr]'>
      <header className={topTab === '2D Editor' ? 'lg:col-span-7' : 'lg:col-span-12'}>
        <SplitHeading as='h1' text='Compile a *scannable* QR' className='text-title font-semibold text-ink-1' />
        <p className='mt-3 max-w-xl text-body text-ink-2'>Design a QR code with your own shapes, colours and pictures. A real reader checks after every change that it still scans. Free, without an account.</p>
        <div className='mt-7'>
          <CategoryRail label='Ways to make a code' kind='tabs' panelId='qr-studio' value={topTab} onChange={setTopTab} options={STUDIOS} />
        </div>
      </header>

        {topTab === '3D Scenes' && (
          <div id='qr-studio' role='tabpanel' className='mo-from-right lg:col-span-12'>
            <QRScenes3D
              matrixData={matrixData}
              ecc={ecc}
              payload={payload}
              silhouetteMask={silhouetteMask}
              subjectThumbnail={subjectThumbnail}
              palette={tattooPalette}
              contents={contents}
            />
          </div>
        )}

        {topTab === 'Tattoo Studio' && (
          <div id='qr-studio' role='tabpanel' className='mo-from-right space-y-16 lg:col-span-12'>
            <TattooStudio
              currentPayload={payload}
              onApplyStyle={(state, opts) => applyStudioStyle(state, opts, () => 'URL')}
              onUsePayload={(p) => {
                // Just swap the content without switching tabs.
                setPayloadKind('URL')
                setFields((f) => ({ ...f, url: p, text: p }))
              }}
            />
            <div className='max-w-3xl'>{contents}</div>
          </div>
        )}

        {topTab === 'Vision Studio' && (
          <div id='qr-studio' role='tabpanel' className='mo-from-right space-y-16 lg:col-span-12'>
            <VisionStudio
              currentPayload={payload}
              // Text read from a picture may be anything; a web address still goes in as one.
              onApplyStyle={(state, opts) => applyStudioStyle(state, opts, (p) => (/^https?:\/\//i.test(p) ? 'URL' : 'Text'))}
            />
            <div className='max-w-3xl'>{contents}</div>
          </div>
        )}

        {topTab === '2D Editor' && (
          <>
              <div className='pt-2 lg:col-span-5 lg:col-start-8 lg:row-span-2 lg:row-start-1'>{stage}</div>
              <div id='qr-studio' role='tabpanel' className='min-w-0 space-y-14 lg:col-span-7 lg:row-start-2'>
                {contents}
                <section aria-labelledby='qr-style'>
                  <h2 id='qr-style' className='mb-4 text-panel font-semibold text-ink-1'>How it <span className='serif-accent text-grad'>looks</span></h2>
                  <div className='grid grid-cols-3 gap-3 sm:grid-cols-6'>
                    {lookTiles.map((l) => (
                      <Button key={l.name} variant='bare' aria-pressed={wearing === l.name} onClick={() => wear(l)} className='group text-center'>
                        <span
                          className={`block overflow-hidden rounded-xl p-1 transition-[transform,box-shadow] duration-200 group-hover:-translate-y-1 motion-reduce:transform-none
                            ${wearing === l.name ? 'shadow-[0_0_0_2px_var(--bg),0_0_0_4px_var(--accent)]' : 'shadow-[0_0_0_1px_var(--line)]'}`}
                          style={{ background: l.bgColor }}
                        >
                          <MiniCode paint={l.paint} />
                        </span>
                        <span className={`mt-2.5 block text-sm ${wearing === l.name ? 'font-medium text-ink-1' : 'text-ink-2'}`}>{l.name}</span>
                      </Button>
                    ))}
                  </div>
                  <div className='mt-8'>
                    <CategoryRail label='Style settings' kind='tabs' panelId='qr-style-panel' small value={styleTab} onChange={setStyleTab} options={STYLE_TABS} />
                  </div>
                  <div id='qr-style-panel' role='tabpanel' key={styleTab} className='mo-rise mt-7 space-y-8'>{styleControls[styleTab]}</div>
                </section>
                <section ref={sweepBox} aria-labelledby='qr-damage'>
                  <h2 id='qr-damage' className='text-panel font-semibold text-ink-1'>How much can it <span className='serif-accent text-grad'>lose?</span></h2>
                  <div className='mb-7 mt-2 flex flex-wrap items-center justify-between gap-x-6 gap-y-3'>
                    <p className='max-w-md text-body text-ink-2' aria-live='polite'>
                      {safeUpTo == null ? 'Scratching your design and reading it back, level by level.'
                        : safeUpTo < 0 ? 'This design does not read even without a scratch.'
                        : safeUpTo >= 40 ? 'Your design still reads with 40% of it scratched.'
                        : `Your design reads safely with up to ${safeUpTo}% of it scratched. Press a bar to try it on the code.`}
                    </p>
                    <Button className='!min-h-[44px]' icon={<ReloadOutlined />} onClick={() => setDamageSeed((s) => s + 1)} disabled={!matrixData}>Test again</Button>
                  </div>
                  <DamageCurve points={sweep} levels={DAMAGE_LEVELS} value={damagePct} onPick={setDamagePct} />
                </section>
              </div>

            <section aria-labelledby='qr-theory' className='mt-14 lg:col-span-12'>
              <h2 id='qr-theory' className='text-h2 font-semibold text-ink-1'>Why a broken code still <span className='serif-accent text-grad'>reads</span></h2>
              <div className='mt-8 grid gap-x-16 gap-y-10 text-body leading-relaxed text-ink-2 md:grid-cols-2'>
                <div>
                  <h3 className='mb-2 text-h3 font-semibold text-ink-1'>Spare bytes</h3>
                  A code carries more than your text. For every <Sym tex='2t' help={HELP.t} /> spare bytes a reader can repair <Sym tex='t' help={HELP.t} /> wrong ones, wherever they sit. This is Reed–Solomon coding, with sums in <Sym tex='GF(2^8)' help={HELP.gf} />.
                  <Tex src='n = k + 2t' display className='mt-4 text-ink-1' />
                </div>
                <div>
                  <h3 className='mb-2 text-h3 font-semibold text-ink-1'>A budget to spend</h3>
                  Level <Sym tex='L' help={HELP.L} /> keeps 7% spare, level <Sym tex='H' help={HELP.H} /> keeps 30%. Everything on this page that breaks the rules, a logo, a photo, a scratch, is paid from that <Term help={HELP.budget}>budget</Term>.
                  <Tex src='\tfrac{k}{n} \approx 0.93 \;\to\; 0.70' display className='mt-4 text-ink-1' />
                </div>
                <div>
                  <h3 className='mb-2 text-h3 font-semibold text-ink-1'>Why the logo sits in the middle</h3>
                  A reader first finds the three <Term help={HELP.finder}>corner squares</Term> and straightens the picture with them. They are not covered by the repair, so nothing may touch them. The middle is the safest place to lose.
                </div>
                <div>
                  <h3 className='mb-2 text-h3 font-semibold text-ink-1'>How a photo gets in</h3>
                  The picture is reduced to the <Sym tex='N \times N' help='The grid of cells. Version 8, for example, has 49 × 49.' /> cells. The bytes that look least like it are rewritten to match, up to 90% of the budget, and the result is read back once. A <Term help={HELP.mask}>mask</Term> on top only keeps large areas from turning one colour.
                </div>
              </div>
            </section>

            {/* Saved codes live on the server, each with a page at /qr/s/:id. This
                browser's key decides who may change or delete them. */}
            <section aria-labelledby='qr-library' className='mt-14 lg:col-span-12'>
              <div className='mb-7 flex flex-wrap items-end justify-between gap-4'>
                <div>
                  <h2 id='qr-library' className='text-h2 font-semibold text-ink-1'>Your <span className='serif-accent text-grad'>library</span></h2>
                  <p className='mt-1 text-body text-ink-2'>Every saved code gets its own page to share. Only you can change or delete it.</p>
                </div>
                <div className='flex gap-2'>
                  <Button variant='subtle' className='!min-h-[44px]' icon={<ReloadOutlined />} onClick={() => refreshHistory()}>Refresh</Button>
                  <SaveButton className='!min-h-[44px]' icon={<PlusOutlined />} saving={saving} disabled={!payload || saving} onSave={saveToLibrary}>Save this one</SaveButton>
                </div>
              </div>
              <AutoLoad
                feed={saves} unit={['QR code', 'QR codes']} first={3} className='grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3'
                skeleton={<div className='flex gap-4'><Bone className='h-28 w-28' /><div className='flex-1 space-y-2.5'><Bone className='h-4 w-3/5' /><Bone className='h-3 w-full' /><Bone className='h-3 w-2/5' /></div></div>}
                empty={
                  <div className='flex items-center gap-6 py-4'>
                    <span className='block h-24 w-24 shrink-0 rotate-[-4deg] overflow-hidden rounded-2xl p-1.5 opacity-90 shadow-luxe' style={{ background: lookTiles[2].bgColor }}><MiniCode paint={lookTiles[2].paint} /></span>
                    <p className='max-w-sm text-body text-ink-2'>Nothing here yet. Save the design above and it lands here, ready to share or to change later.</p>
                  </div>
                }
              >
                {saves.items.map((h) => (
                  <article key={h.id} className='flex flex-col gap-4 rounded-3xl bg-surface-1 p-4 shadow-[inset_0_0_0_1px_var(--line)]'>
                    <div className='flex gap-4'>
                      <Link to={`/qr/s/${h.id}`} className='block h-28 w-28 shrink-0 overflow-hidden rounded-2xl bg-white transition-transform duration-200 hover:scale-[1.03] motion-reduce:transform-none' aria-label={`Open ${h.title || 'Untitled'}`}>
                        {h.hasPng && h.pngDataUrl ? <img src={h.pngDataUrl} alt='' className='h-full w-full object-cover' /> : <SavedCode row={h} />}
                      </Link>
                      <div className='min-w-0'>
                        <h3 className='line-clamp-2 text-base font-semibold leading-snug text-ink-1' title={h.title || 'Untitled'}>{h.title || 'Untitled'}</h3>
                        <p className='mt-1 line-clamp-2 break-all text-sm leading-snug text-ink-2'>{h.payload}</p>
                        <p className='mt-1.5 text-sm tabular-nums text-ink-2'>
                          {KIND_NAMES[KIND_FROM_BE[h.payloadKind]] || KIND_FROM_BE[h.payloadKind] || h.payloadKind}, {h.views} view{h.views === 1 ? '' : 's'}, {new Date(h.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <div className='mt-auto flex flex-wrap items-center gap-1.5'>
                      <Button className='max-sm:!min-h-[44px]' onClick={() => { restoreHistory(h); window.scrollTo({ top: 0, behavior: 'smooth' }) }}>Edit</Button>
                      <Button className='max-sm:!min-h-[44px]' variant='subtle' onClick={() => copyShareLink(h.id)}>Copy link</Button>
                      <label className='ml-auto flex min-h-[32px] cursor-pointer items-center gap-2 text-sm text-ink-2'>
                        <Switch size='small' checked={h.public} onChange={(v) => togglePublicHistory(h.id, v)} /> Public
                      </label>
                      <Popconfirm title='Delete this code?' description='Its page stops working too.' okText='Delete' cancelText='Keep' okButtonProps={{ danger: true }} onConfirm={() => deleteHistory(h.id)}>
                        <Button variant='subtle' className='!w-9 !px-0 max-sm:!min-h-[44px] max-sm:!w-11' icon={<DeleteOutlined />} aria-label={`Delete ${h.title || 'Untitled'}`} />
                      </Popconfirm>
                    </div>
                  </article>
                ))}
              </AutoLoad>
            </section>
          </>
        )}
      </div>
    </div>
  )
}
