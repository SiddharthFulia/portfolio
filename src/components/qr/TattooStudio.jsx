// TattooStudio — third top-level tab on /qr.
//
// Flow:
//   1. User drops a tattoo photo into the antd Upload.Dragger.
//   2. FE previews the thumbnail, POSTs to the tattoo analyse endpoint.
//   3. The service returns { subject, style, motifs, dominant_colors,
//      line_weight, complexity, energy, suggested_qr_payload,
//      suggested_qr_style, confidence }.
//   4. FE renders a rich analysis card — big subject line, style badge,
//      motif chips, five colour swatches, three little stat tiles, and a
//      confidence bar.
//   5. "Use this style" wires the suggested_qr_style values into
//      the parent QRCompiler's editor state and switches back to the 2D
//      Editor tab so the user immediately sees the live QR redraw.
//   6. "Use suggested payload" pre-fills the URL / text field with the
//      thematic payload the model suggested.
//   7. "Save this tattoo QR" hits /api/qr-saves with source_kind='tattoo'
//      and the full analysis as source_meta.
//   8. A gallery of past tattoo QRs sits below (server-filtered by
//      source_kind=tattoo).
//   9. If the primary analyser is unavailable, "Analyse with deep vision"
//      falls back to the general-purpose deep vision endpoint (same one
//      Vision Studio uses) so users still get palette + tags + caption.
//
// UX notes:
//   • Every panel title is bold (font-bold) with no leading em-dash.
//   • Every input surface has a helper caption underneath.
//   • Loading skeleton with a friendly "Reading the ink…" message.
//   • Framer Motion on the analysis card entry.
//   • Mobile: single column, upload zone full width.

import { useEffect, useMemo, useRef, useState } from 'react'
import { Upload, Progress, Tag } from 'antd'
import { AutoLoad, Bone, Button, useAutoLoad } from '../ui'
import {
  ExperimentOutlined, ThunderboltFilled,
  ReloadOutlined, DownloadOutlined, DeleteOutlined,
  CheckCircleFilled, CloseCircleFilled, InfoCircleOutlined,
  StarFilled, PictureOutlined,
} from '@ant-design/icons'
import { motion, AnimatePresence } from 'framer-motion'
import { analyzeTattoo, checkTattooHealth } from '../../api/tattoo'
import { createQrSave, listQrSaves, deleteQrSave } from '../../api/qrSaves'
import { deepAnalyzeImage, extractSubject } from '../../api/vision'
import { scannableOnWhite } from '../../lib/imageAnalysis'
import { notice } from '../../lib/notice'
import { LuxeLoader } from '../loaders'
import { Arrive, Result } from '../redesign/motion'

// FE-facing shape constants (mirror QRCompiler). Keep in sync manually if
// they ever change on the editor side.
const CELL_SHAPES = ['Square', 'Rounded', 'Dot', 'Diamond', 'Cross', 'Star']
const EYE_SHAPES  = ['Square', 'Rounded', 'Leaf', 'Circle']
const CELL_TO_FE  = { square: 'Square', rounded: 'Rounded', dot: 'Dot', diamond: 'Diamond' }
const EYE_TO_FE   = { square: 'Square', rounded: 'Rounded', leaf: 'Leaf', circle: 'Circle' }

// Small helper so the field captions read consistently with QRCompiler.
function FieldHelp({ children }) {
  return <p className='mt-1.5 text-sm leading-snug text-ink-2'>{children}</p>
}

// Convert File → data URL for preview (small enough — the endpoint caps at
// 8 MB and we throw away the data URL as soon as we get the analysis back).
function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(r.result)
    r.onerror = reject
    r.readAsDataURL(file)
  })
}

// Turn the BE's `suggested_qr_style` (lowercase enums, hex codes) into the
// parent QRCompiler's setter shape. We return an object the parent can
// spread into its own applyStyle() function.
function toEditorState(analysis) {
  if (!analysis || !analysis.suggested_qr_style) return null
  const s = analysis.suggested_qr_style
  const cell = CELL_TO_FE[String(s.cell_shape || '').toLowerCase()] || 'Rounded'
  const eye  = EYE_TO_FE[String(s.eye_shape || '').toLowerCase()]  || 'Rounded'
  return {
    cellShape: cell,
    eyeShape: eye,
    eyeInnerShape: eye,
    fgColor: scannableOnWhite(s.primary_color || '#0a0a0e'),
    fgColor2: scannableOnWhite(s.secondary_color || '#e879f9'),
    gradientOn: true,
    gradientType: 'linear',
    gradientAngle: Math.max(0, Math.min(360, Number(s.gradient_direction) || 135)),
    ecc: s.ecc_level || 'H',
  }
}

// Small human-friendly relative-time formatter for gallery cards.
function relTime(ms) {
  if (!ms) return ''
  const diff = Date.now() - ms
  const s = Math.floor(diff / 1000)
  if (s < 60) return 'just now'
  const m = Math.floor(s / 60)
  if (m < 60) return `${m}m ago`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h ago`
  const d = Math.floor(h / 24)
  if (d < 30) return `${d}d ago`
  return new Date(ms).toLocaleDateString()
}

export default function TattooStudio({ onApplyStyle, onUsePayload, currentPayload }) {
  const [file, setFile]           = useState(null)      // File / Blob from Upload
  const [preview, setPreview]     = useState('')        // data URL for thumbnail
  const [analyzing, setAnalyzing] = useState(false)
  const [analysis, setAnalysis]   = useState(null)      // BE analysis payload or deep-vision synthesis
  const [extraction, setExtraction] = useState(null)    // subject-extract response
  const [meta, setMeta]           = useState(null)      // { cached, elapsedMs, backend }
  const [error, setError]         = useState('')
  const [errorStatus, setErrorStatus] = useState(null)  // HTTP status of last analyze error
  const [usePayload, setUsePayload] = useState(true)
  const [saving, setSaving]       = useState(false)
  const [offlineRunning, setOfflineRunning] = useState(false)

  // Health probe — surfaces a friendly banner when the analyser isn't
  // available, so users don't spend time uploading only to hit a 503.
  const [health, setHealth] = useState(null)
  useEffect(() => {
    checkTattooHealth().then(setHealth).catch(() => setHealth({ ok: false, unreachable: true }))
  }, [])

  // Gallery — filtered on the BE side by source_kind=tattoo. See
  // api/qrSaves.js + the qrSaves controller.
  const gallery = useAutoLoad({
    key: 'tattoo', size: 30,
    load: async ({ page, limit }) => {
      const data = await listQrSaves({ limit, offset: (page - 1) * limit, source_kind: 'tattoo' })
      return { items: data?.items || [], total: data?.total }
    },
  })
  const { refresh: refreshGallery } = gallery

  // ─── Upload wiring ────────────────────────────────────────────
  const uploadProps = {
    name: 'image',
    multiple: false,
    accept: 'image/jpeg,image/png,image/webp',
    showUploadList: false,
    // beforeUpload:false suppresses antd's auto-POST; we do the fetch ourselves.
    beforeUpload: async (f) => {
      const maxBytes = 8 * 1024 * 1024
      if (f.size > maxBytes) {
        notice.error(`Image too large (${(f.size / 1024 / 1024).toFixed(1)} MB). Max 8 MB.`)
        return false
      }
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(f.type)) {
        notice.error('Only JPEG, PNG or WebP images are supported.')
        return false
      }
      setFile(f)
      setAnalysis(null)
      setExtraction(null)
      setMeta(null)
      setError('')
      try {
        const url = await fileToDataUrl(f)
        setPreview(url)
      } catch { setPreview('') }
      return false
    },
  }

  // ─── Analyze click ────────────────────────────────────────────
  const runAnalyze = async () => {
    if (!file) { notice.warning('Drop or pick a tattoo photo first'); return }
    setAnalyzing(true); setError(''); setErrorStatus(null); setExtraction(null)
    try {
      // Fire the tattoo analyse + subject-extract in parallel. The mask
      // flows through onApplyStyle so the QR takes the SHAPE of the tattoo.
      const [dataRes, extractRes] = await Promise.allSettled([
        analyzeTattoo(file),
        extractSubject(file),
      ])
      if (dataRes.status === 'rejected') throw dataRes.reason
      const data = dataRes.value
      setAnalysis(data.analysis)
      // The BE tags where the analysis came from, but users don't need
      // to see the plumbing — we only use `backend` internally.
      const backend = data.backend || data.analysis?.backend || 'primary'
      setMeta({
        cached: !!data.cached,
        elapsedMs: data.elapsedMs,
        backend,
      })
      if (extractRes.status === 'fulfilled' && extractRes.value?.mask?.png_data_url) {
        setExtraction(extractRes.value)
      }
      if (data.cached) notice.info('Loaded from cache')
      else notice.success('Analysis complete')
    } catch (e) {
      setError(e.message || 'Analysis failed')
      setErrorStatus(e.status || null)
      notice.error(e.message || 'Analysis failed')
    } finally { setAnalyzing(false) }
  }

  // ─── Deep-vision fallback ─────────────────────────────────────
  // When the primary tattoo endpoint is unavailable (503 = analyser not
  // configured, or network-level failure), we fall back to the general
  // deep-vision endpoint. Subject / style / motif classification runs on
  // the caption + tag output the deep vision service returns.
  const runOfflineAnalyze = async () => {
    if (!file) { notice.warning('Drop a photo first'); return }
    setOfflineRunning(true); setError(''); setErrorStatus(null); setExtraction(null)
    try {
      const [dataRes, extractRes] = await Promise.allSettled([
        deepAnalyzeImage(file),
        extractSubject(file),
      ])
      if (dataRes.status === 'rejected') throw dataRes.reason
      const data = dataRes.value
      if (extractRes.status === 'fulfilled' && extractRes.value?.mask?.png_data_url) {
        setExtraction(extractRes.value)
      }
      const palette = Array.isArray(data.palette) ? data.palette : []
      const primary   = palette[0]?.hex || '#0a0a0e'
      const secondary = palette[1]?.hex || '#e879f9'
      const caption   = (data.caption || '').trim()
      const ocrLines  = Array.isArray(data.ocr?.lines) ? data.ocr.lines : []
      const ocrText   = (data.ocr?.text || '').trim()
      const inferredSubject = (caption || ocrLines[0] || 'Ink reading').slice(0, 80)

      // Motifs = top-4 semantic tags, subjects = detected subjects.
      const tags = Array.isArray(data.tags) ? data.tags : []
      const subjects = Array.isArray(data.subjects) ? data.subjects : []
      const motifs = [
        ...tags.slice(0, 4).map((t) => t.label),
        ...subjects.slice(0, 2).map((s) => s.label),
      ].filter(Boolean)

      const suggestedPayload = caption
        ? caption.slice(0, 200)
        : (ocrText ? ocrText.slice(0, 200) : `Ink · ${primary}`)

      // Aesthetic hints from the BE seed the style heuristic — same
      // busy → square / calm → rounded rule as Vision Studio.
      const busy = Number(data.aesthetic?.busyness) || 0
      const saturation = Number(data.aesthetic?.saturation) || 0

      const synth = {
        subject: inferredSubject,
        style: 'deep vision',
        motifs,
        dominant_colors: palette.slice(0, 5).map((c) => c.hex),
        line_weight: busy > 0.4 ? 'bold' : 'fine',
        complexity: busy > 0.5 ? 'high' : busy > 0.25 ? 'medium' : 'low',
        energy: saturation > 0.5 ? 'high' : saturation > 0.25 ? 'medium' : 'calm',
        suggested_qr_payload: suggestedPayload,
        suggested_qr_style: {
          cell_shape: busy > 0.35 ? 'square' : 'rounded',
          eye_shape: busy > 0.35 ? 'rounded' : 'circle',
          primary_color: primary,
          secondary_color: secondary,
          gradient_direction: 135,
          ecc_level: 'H',
        },
        confidence: tags[0]?.score != null ? Math.max(0.5, tags[0].score) : 0.7,
        backend: 'deep-vision',
      }
      setAnalysis(synth)
      setMeta({ cached: false, elapsedMs: data.elapsedMs ?? null, backend: 'deep-vision' })
      if (Array.isArray(data.warnings) && data.warnings.length) {
        notice.warning(data.warnings.join(' · '))
      } else {
        notice.success('Analysis complete')
      }
    } catch (e) {
      const status = e?.status
      const msg =
        status === 429 ? 'Analysing too fast — try again in a minute' :
        status === 503 ? 'The analysis engine is warming up — try again in ~30s' :
        status === 502 ? 'Analysis is temporarily unavailable — try again in a moment' :
        (e?.message || 'Analysis failed')
      setError(msg)
      notice.error(msg)
    } finally { setOfflineRunning(false) }
  }

  // ─── Use this style ───────────────────────────────────
  const applyStyle = () => {
    const state = toEditorState(analysis)
    if (!state) return
    // dominant_colors on the analysis object is a plain hex array; the
    // parent expects the BE-style [{ hex, weight }] shape so the 3D
    // "Tattoo Bloom" theme can rank saturation / luminance. Wrap it here.
    const dominant = Array.isArray(analysis.dominant_colors)
      ? analysis.dominant_colors.map((hex, i) => ({
          hex,
          weight: Math.max(0.05, 1 - i * 0.15),
        }))
      : null
    onApplyStyle?.(state, {
      payload: usePayload ? analysis.suggested_qr_payload : null,
      image: preview || null,
      silhouetteMask: extraction?.mask?.png_data_url || null,
      subjectThumbnail: extraction?.subject_thumbnail_url || null,
      palette: dominant,
    })
    notice.success('Style + tattoo image pushed to editor')
  }

  // Ship silhouette + palette straight to 3D Scenes → Tattoo Bloom. No
  // logo pasted on the QR, the tattoo IS the 3D scene.
  const viewSilhouetteIn3D = () => {
    const mask = extraction?.mask?.png_data_url
    if (!mask) return
    const dominant = Array.isArray(analysis?.dominant_colors)
      ? analysis.dominant_colors.map((hex, i) => ({ hex, weight: Math.max(0.05, 1 - i * 0.15) }))
      : null
    onApplyStyle?.({}, {
      silhouetteMask: mask,
      subjectThumbnail: extraction?.subject_thumbnail_url || null,
      palette: dominant,
      jumpTo: '3D Scenes',
    })
    notice.success('Tattoo pushed to 3D — Ink Relief theme')
  }

  // Silhouette-only apply for users who want to stay in the 2D editor.
  const applySilhouetteOnly = () => {
    const mask = extraction?.mask?.png_data_url
    if (!mask) return
    onApplyStyle?.({}, {
      silhouetteMask: mask,
      subjectThumbnail: extraction?.subject_thumbnail_url || null,
    })
    notice.success('Silhouette applied — QR now traces the tattoo shape')
  }

  // ─── Use suggested payload (without switching tabs) ──────────
  const usePayloadNow = () => {
    if (!analysis?.suggested_qr_payload) return
    onUsePayload?.(analysis.suggested_qr_payload)
    notice.success('Payload updated')
  }

  // ─── Save this tattoo QR ────────────────────────────────────
  const saveTattooQr = async () => {
    if (!analysis) return
    const payload = usePayload
      ? analysis.suggested_qr_payload
      : (currentPayload || analysis.suggested_qr_payload)
    if (!payload) { notice.warning('No payload to save'); return }
    setSaving(true)
    try {
      const styleState = toEditorState(analysis)
      const styleConfig = {
        ecc: styleState.ecc,
        cellShape: styleState.cellShape,
        eyeShape: styleState.eyeShape,
        eyeInnerShape: styleState.eyeInnerShape,
        fgColor: styleState.fgColor,
        fgColor2: styleState.fgColor2,
        gradientOn: styleState.gradientOn,
        gradientType: styleState.gradientType,
        gradientAngle: styleState.gradientAngle,
        bgColor: '#ffffff',
        gap: 0.08,
        radius: 60,
        payloadKind: 'URL',
        payload,
      }
      const title = `Tattoo · ${analysis.subject.slice(0, 60)}`
      const res = await createQrSave({
        title,
        payload,
        payload_kind: /^https?:\/\//i.test(payload) ? 'url' : 'text',
        style_config: styleConfig,
        png_data_url: null,             // baked previews live in the 2D editor
        public: true,
        source_kind: 'tattoo',
        source_meta: analysis,
      })
      const shareUrl = `${window.location.origin}/qr/s/${res.id}`
      notice.success('Saved. Share link copied.')
      try { await navigator.clipboard.writeText(shareUrl) } catch {}
      await refreshGallery()
    } catch (e) {
      notice.error(e.message || 'Could not save')
    } finally { setSaving(false) }
  }

  const deleteGalleryItem = async (id) => {
    try {
      await deleteQrSave(id)
      gallery.remove(id)
      notice.success('Deleted')
    } catch (e) { notice.error(e.message || 'Could not delete') }
  }

  const hasEditorState = useMemo(() => !!toEditorState(analysis), [analysis])
  const usingOfflineBackend =
    meta?.backend === 'offline' || meta?.backend === 'offline-browser' || meta?.backend === 'deep-vision'

  // Health-derived banner state. `ok` is false when nothing on the BE can
  // read a photo; the deep-vision fallback runs on the same service.
  const showHealthBanner = health && !health.ok

  return (
    <div className='flex flex-col gap-16'>
      {/* Health banner — subtle amber, non-blocking. */}
      {showHealthBanner && (
        <div className='rounded-2xl bg-accent/10 p-4'>
          <div className='flex items-start gap-3'>
            <InfoCircleOutlined className='text-accent text-lg mt-0.5' />
            <div>
              <div className='font-bold text-sm text-ink-1'>Photo analysis is offline right now</div>
              <FieldHelp>
                The service that reads tattoo photos is not answering, so an analysis now will not describe your photo. Please try again later.
              </FieldHelp>
            </div>
          </div>
        </div>
      )}

      {/* Upload + Analyze */}
      <section aria-labelledby='tattoo-in'>
        <div className='grid gap-x-14 gap-y-8 lg:grid-cols-12'>
          <div className='lg:col-span-7'>
                <Upload.Dragger {...uploadProps} className='drop-zone' aria-label='Choose a picture'>
                  {preview
                    ? <Result on={preview} how='focus'><img src={preview} alt='Your tattoo' className='mx-auto max-h-[340px] max-w-full rounded-xl object-contain' /></Result>
                    : (
                      <span className='flex flex-col items-center gap-4 px-6 py-10'>
                        <span className='grid h-16 w-16 place-items-center rounded-2xl bg-accent/10 text-2xl text-accent'><PictureOutlined /></span>
                        <span className='text-h3 font-semibold text-ink-1'>Drop or choose a tattoo photo</span>
                        <span className='text-sm text-ink-2'>JPEG, PNG or WebP, up to 8 MB</span>
                      </span>
                    )}
                </Upload.Dragger>
          </div>
          <div className='lg:col-span-5'>
            <h2 id='tattoo-in' className='text-h2 font-semibold text-ink-1'>Ink in, <span className='serif-accent text-grad'>code</span> out</h2>
            <p className='mt-3 text-body text-ink-2'>
              Its subject, style, motifs and colours are read in about five seconds, and the code takes them on. The photo is kept for a day so a second try is instant, then it is gone.
            </p>
            <Button
              variant='primary'
              className='mt-6 !min-h-[52px] !px-7 !text-base'
              icon={<ThunderboltFilled />}
              loading={analyzing}
              disabled={!file || analyzing || offlineRunning}
              onClick={runAnalyze}>
              {analyzing ? 'Reading the ink…' : 'Read the tattoo'}
            </Button>
            {!file && <p className='mt-3 text-sm text-ink-2'>Choose a photo first. A sharp, straight one works best.</p>}
          </div>
        </div>

        {error && (
          <div role='alert' className='mo-unfold mt-5 rounded-2xl bg-rose-brand/10 p-4 text-sm'>
            <div className='flex items-start gap-2'>
              <CloseCircleFilled className='text-rose-brand mt-0.5' />
              <div className='min-w-0 flex-1'>
                <div>{error}</div>
                {/* Fallback path — hits the general deep-vision endpoint so
                    users still get palette + tags + caption when the primary
                    tattoo analyser is unavailable. */}
                {(errorStatus === 503 || errorStatus === 502 || errorStatus == null) && (
                  <div className='mt-3'>
                    <Button
                      size='small'
                      variant='ghost'
                      icon={<ExperimentOutlined />}
                      loading={offlineRunning}
                      disabled={!file || analyzing || offlineRunning}
                      onClick={runOfflineAnalyze}>
                      Analyse with deep vision
                    </Button>
                    <FieldHelp>
                      A general reading: colours and words are exact, style and subject are a guess.
                    </FieldHelp>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Loading state */}
      {(analyzing || offlineRunning) && (
        <div className='rounded-3xl bg-surface-1 p-6 shadow-[inset_0_0_0_1px_var(--line)] sm:p-8'>
          <div className='flex items-center gap-4 mb-4'>
            <LuxeLoader variant='tattoo' size='md' label='Analysing with deep vision…' />
            <div className='flex-1 min-w-0'>
              <div className='font-bold text-accent'>Analysing with deep vision…</div>
              <FieldHelp>Identifying subject, style, motifs, palette, complexity.</FieldHelp>
            </div>
          </div>
          <div className='grid grid-cols-1 md:grid-cols-2 gap-3'>
            <div className='h-20 rounded-lg bg-surface-2 animate-pulse' />
            <div className='h-20 rounded-lg bg-surface-2 animate-pulse' />
            <div className='h-14 rounded-lg bg-surface-2 animate-pulse' />
            <div className='h-14 rounded-lg bg-surface-2 animate-pulse' />
          </div>
        </div>
      )}

      {/* Analysis result */}
      <AnimatePresence>
        {analysis && !analyzing && (
          <motion.div
            key='analysis-card'
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.35, ease: 'easeOut' }}
            className='rounded-3xl bg-surface-1 p-5 shadow-[inset_0_0_0_1px_var(--line)] sm:p-8'>
            <div className='flex items-center justify-between mb-4'>
              <h2 className='text-h2 font-semibold text-ink-1'>What it <span className='serif-accent text-grad'>saw</span></h2>
              <div className='flex items-center gap-2 text-sm text-ink-2'>
                {meta?.cached && <span className='px-2 py-0.5 rounded-full bg-surface-2'>cached</span>}
                {usingOfflineBackend && (
                  <span className='px-2 py-0.5 rounded-full bg-accent-fuchsia/10 border border-accent-fuchsia/30 text-accent-fuchsia'>
                    deep vision
                  </span>
                )}
                {meta?.elapsedMs != null && <span>{(meta.elapsedMs / 1000).toFixed(1)}s</span>}
              </div>
            </div>

            {/* Subject */}
            <div className='mb-4'>
              <div className='text-sm font-semibold text-ink-1 mb-1'>Subject</div>
              <div className='text-2xl md:text-3xl font-bold text-grad leading-tight'>
                {analysis.subject}
              </div>
            </div>

            {/* Style + motifs */}
            <div className='grid grid-cols-1 md:grid-cols-2 gap-4 mb-4'>
              <div>
                <div className='text-sm font-semibold text-ink-1 mb-2'>Style</div>
                <Tag color='magenta' className='!text-sm !py-1 !px-3 !rounded-full'>
                  {analysis.style}
                </Tag>
                <FieldHelp>It decides the shape of cells and corners.</FieldHelp>
              </div>
              <div>
                <div className='text-sm font-semibold text-ink-1 mb-2'>Motifs</div>
                <div className='flex flex-wrap gap-1'>
                  {analysis.motifs.length
                    ? analysis.motifs.map((m, i) => (
                        <span key={i} className='px-2 py-0.5 rounded-full bg-surface-2 border border-line text-sm'>
                          {m}
                        </span>
                      ))
                    : <span className='text-xs text-ink-2'>None detected.</span>}
                </div>
                
              </div>
            </div>

            {/* Dominant colors */}
            <div className='mb-4'>
              <div className='text-sm font-semibold text-ink-1 mb-2'>Its colours</div>
              <Arrive how='deal' watch={analysis.dominant_colors.join()}>
              <div className='flex flex-wrap gap-3'>
                {analysis.dominant_colors.map((c, i) => (
                  <div key={i} className='flex items-center gap-2'>
                    <div
                      className='w-10 h-10 rounded-full shadow-inner ring-1 ring-line-strong'
                      style={{ background: c }}
                      title={c}
                    />
                    <span className='font-mono text-sm text-ink-2 uppercase'>{c}</span>
                  </div>
                ))}
              </div>
              </Arrive>
              <FieldHelp>The first two colour the code.</FieldHelp>
            </div>

            {/* Stats trio */}
            <div className='grid grid-cols-3 gap-2 mb-4'>
              <StatTile label='Line weight' value={analysis.line_weight} />
              <StatTile label='Complexity'  value={analysis.complexity} />
              <StatTile label='Energy'      value={analysis.energy} />
            </div>

            {/* Confidence bar */}
            <div className='mb-4'>
              <div className='flex items-center justify-between text-sm font-semibold text-ink-1 mb-2'>
                <span>How sure it is</span>
                <span>{Math.round((analysis.confidence || 0) * 100)}%</span>
              </div>
              <Progress
                percent={Math.round((analysis.confidence || 0) * 100)}
                showInfo={false}
                strokeColor={{ from: 'var(--accent)', to: 'var(--fuchsia)' }}
              />
              <FieldHelp>A low number often means a blurry or cropped photo.</FieldHelp>
            </div>

            {/* Extracted subject — silhouette + thumbnail from the parallel
                subject-extract pass. Feeds silhouette-mode rendering: QR
                modules take the SHAPE of the tattoo, not just its palette. */}
            {extraction?.mask?.png_data_url && (
              <div className='mb-4'>
                <div className='text-sm font-semibold text-ink-1 mb-2'>
                  Extracted subject
                  {extraction.mask.coverage != null && (
                    <span className='ml-2 text-ink-2 normal-case'>
                      {Math.round(extraction.mask.coverage * 100)}% coverage
                    </span>
                  )}
                </div>
                <div className='flex flex-wrap gap-3 items-start'>
                  {extraction.subject_thumbnail_url && (
                    <div className='flex flex-col items-center gap-1'>
                      <div className='rounded-lg border border-line bg-[repeating-conic-gradient(rgb(var(--surface-2-c))_0deg_90deg,rgb(var(--bg-c))_90deg_180deg)] bg-[length:12px_12px] overflow-hidden'>
                        <img
                          src={extraction.subject_thumbnail_url}
                          alt='Extracted subject on transparent background'
                          className='w-24 h-24 object-contain'
                        />
                      </div>
                      <span className='text-sm text-ink-2'>subject</span>
                    </div>
                  )}
                  <div className='flex flex-col items-center gap-1'>
                    <div className='rounded-lg border border-line bg-black/40 overflow-hidden'>
                      <img
                        src={extraction.mask.png_data_url}
                        alt='Binary silhouette mask'
                        className='w-24 h-24 object-contain'
                      />
                    </div>
                    <span className='text-sm text-ink-2'>outline</span>
                  </div>
                </div>
                <div className='flex flex-wrap gap-2 mt-3'>
                  <Button variant='primary' icon={<ThunderboltFilled />} onClick={viewSilhouetteIn3D}>
                    View as 3D scene
                  </Button>
                  <Button variant='ghost' icon={<PictureOutlined />} onClick={applySilhouetteOnly}>
                    Use in the editor
                  </Button>
                </div>
                <FieldHelp>In 3D the cut-out becomes the ground and the code stands above it. Scan the view from above.</FieldHelp>
              </div>
            )}

            {/* Suggested payload */}
            <div className='mb-4 rounded-lg border border-line bg-ink-1/[0.03] p-3'>
              <div className='text-sm font-semibold text-ink-1 mb-2'>What the code could say</div>
              <div className='font-mono text-sm break-all text-ink-1'>
                {analysis.suggested_qr_payload}
              </div>
              <FieldHelp>A short link or text that fits the tattoo.</FieldHelp>
              <label className='flex items-center gap-2 mt-3 text-sm cursor-pointer'>
                <input
                  type='checkbox'
                  checked={usePayload}
                  onChange={(e) => setUsePayload(e.target.checked)}
                  className='w-4 h-4 accent-[var(--accent)]'
                />
                Use it when I apply or save
              </label>
            </div>

            {/* Actions */}
            <div className='flex flex-wrap gap-2'>
              <Button
                variant='primary'
                icon={<CheckCircleFilled />}
                disabled={!hasEditorState}
                onClick={applyStyle}>
                Use this style
              </Button>
              <Button variant='ghost' onClick={usePayloadNow} disabled={!analysis.suggested_qr_payload}>
                Use this text now
              </Button>
              <Button
                variant='success'
                loading={saving}
                disabled={saving || !(usePayload ? analysis.suggested_qr_payload : (currentPayload || analysis.suggested_qr_payload))}
                onClick={saveTattooQr}>
                Save this tattoo QR
              </Button>
            </div>
            <FieldHelp>
              The style goes to the editor, where you see the code change.
            </FieldHelp>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Gallery */}
      <section aria-labelledby='tattoo-gallery'>
        <div className='mb-6 flex flex-wrap items-end justify-between gap-4'>
          <div>
            <h2 id='tattoo-gallery' className='text-h2 font-semibold text-ink-1'>Saved <span className='serif-accent text-grad'>ink</span></h2>
            <p className='mt-1 text-body text-ink-2'>The tattoo codes you saved from this browser.</p>
          </div>
          <Button
            variant='ghost'
            icon={<ReloadOutlined />}
            onClick={() => refreshGallery()}>
            Refresh
          </Button>
        </div>

        <AutoLoad
          feed={gallery} unit={['tattoo QR', 'tattoo QRs']} first={3} className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3'
          skeleton={<div className='space-y-2.5 p-3'><Bone className='h-2.5 w-1/5' /><Bone className='h-3.5 w-3/5' /><Bone className='h-3 w-full' /><Bone className='h-6 w-2/5' /></div>}
          empty={
            <div className='py-4 text-body text-ink-2'>
              Nothing here yet. Read a tattoo above and save the code it makes.
            </div>
          }
        >
          {gallery.items.map((g) => (
            <div key={g.id} className='flex flex-col gap-2 rounded-3xl bg-surface-1 p-4 shadow-[inset_0_0_0_1px_var(--line)]'>
              <div className='flex items-start justify-between gap-2'>
                <div className='min-w-0'>
                                    <div className='font-bold text-sm line-clamp-2 leading-tight' title={g.title || 'Untitled'}>
                    {g.title || 'Untitled'}
                  </div>
                </div>
                {g.hasPng && g.pngDataUrl && (
                  <img src={g.pngDataUrl} alt='' className='h-20 w-20 shrink-0 rounded-xl bg-white object-cover' />
                )}
              </div>
              {g.sourceMeta && (
                <>
                  <div className='text-sm text-ink-2 line-clamp-2'>
                    {g.sourceMeta.subject}
                  </div>
                  <div className='flex flex-wrap gap-1'>
                    {(g.sourceMeta.dominant_colors || []).slice(0, 5).map((c, i) => (
                      <span
                        key={i}
                        className='w-4 h-4 rounded-full ring-1 ring-line-strong'
                        style={{ background: c }}
                        title={c}
                      />
                    ))}
                  </div>
                </>
              )}
              <div className='font-mono text-sm break-all opacity-70 line-clamp-1'>
                {g.payload}
              </div>
              <div className='flex items-center justify-between text-sm text-ink-2'>
                <span>{g.views} view{g.views === 1 ? '' : 's'}</span>
                <span>{relTime(g.createdAt)}</span>
              </div>
              <div className='pt-1 flex flex-wrap gap-1'>
                <a href={`/qr/s/${g.id}`} target='_blank' rel='noreferrer'>
                  <Button size='small' variant='ghost'>Open</Button>
                </a>
                <Button
                  size='small'
                  variant='danger'
                  icon={<DeleteOutlined />}
                  onClick={() => deleteGalleryItem(g.id)}>
                  Delete
                </Button>
              </div>
            </div>
          ))}
        </AutoLoad>
      </section>
    </div>
  )
}

function StatTile({ label, value }) {
  return (
    <div className='rounded-2xl bg-ink-1/[0.04] p-4'>
      <div className='text-sm font-semibold text-ink-1'>{label}</div>
      <div className='mt-1 text-base font-semibold capitalize text-ink-1'>{value || '—'}</div>
    </div>
  )
}
