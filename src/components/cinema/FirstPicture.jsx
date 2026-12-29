import { useEffect, useRef, useState } from 'react'
import { Input, Modal } from 'antd'
import { BulbOutlined, DeleteOutlined, PictureOutlined, UploadOutlined } from '@ant-design/icons'
import { enhanceImage, getImageStatus, promptCoach } from '../../api/ai'
import { notice } from '../../lib/notice'
import JobLogsAgentPlan from '../JobLogsAgentPlan'
import { Button } from '../ui'
import { Result } from '../redesign/motion'
import { TOUCH } from '../aiVideo/touch'

// ── HeroImagePanel ────────────────────────────────────────────────
// The card that owns the master first-frame for a Cinema render.
// Three ways in:
//   1) Generate from text — picks Flux Schnell (default, ~8s) /
//      Flux Dev / SDXL JuggernautXL, polls until done, sets URL.
//   2) Upload from disk    — existing flow, kept.
//   3) Toggle off entirely — chain falls back to T2V on shot 1.
//
// Prompt assist: "Suggest with AI" feeds the continuity bible + first
// shot action into Groq's /api/ai/prompt-coach (flux or sdxl family
// based on the picked model) and pastes the polished result into the
// prompt textarea — user can still hand-edit before generating.
const HERO_T2I_MODELS = [
  { id: 'flux-schnell',  label: 'Flux Schnell',  blurb: '4-step distilled · ~8s · fastest',  family: 'flux', defaults: { steps: 4,  cfg: 1.0 } },
  { id: 'flux-dev-t2i',  label: 'Flux Dev',      blurb: 'Flux.1 [dev] · ~40s · top photoreal', family: 'flux', defaults: { steps: 28, cfg: 3.5 } },
  { id: 'sdxl-t2i',      label: 'SDXL (Juggernaut)', blurb: 'JuggernautXL v9 · ~30s · photo-real',  family: 'sdxl', defaults: { steps: 25, cfg: 5.0 } },
]

// Aspect → (width, height) for the T2I workflows. All Flux/SDXL
// workflows on the worker pad to square if width/height aren't sent,
// so explicit is better.
function _heroDims(aspect) {
  if (aspect === '9:16')  return { width: 768,  height: 1344 }
  if (aspect === '16:9')  return { width: 1344, height: 768  }
  if (aspect === '21:9')  return { width: 1536, height: 640  }
  return { width: 1024, height: 1024 }
}

export default function FirstPicture({
  heroImageUrl, setHeroImageUrl,
  heroUploading, onPickFile, fileInputRef,
  bible, firstShotPrompt, aspectRatio, masterPrompt,
}) {
  // useHero = true means the panel is enabled. When false, we hide
  // the generator/upload UI and (if URL was set) clear it. Pure-FE
  // boolean — when off the row's heroImageUrl is empty so the chain
  // T2Vs shot 1 naturally; no extra BE column needed.
  const [useHero, setUseHero] = useState(true)
  const [genOpen, setGenOpen] = useState(false)
  const [model, setModel] = useState('flux-schnell')
  const [prompt, setPrompt] = useState('')
  const [coaching, setCoaching] = useState(false)
  const [generating, setGenerating] = useState(false)
  // Track the running image-enhance imageId + its latest status so the
  // JobLogsAgentPlan can subscribe to /api/job-logs/image/:imageId.
  // We don't paint a progress bar anymore — the agentic log tree
  // shows real per-step activity (sampler X/Y · upload · done).
  const [genImageId, setGenImageId] = useState(null)
  const [genJobStatus, setGenJobStatus] = useState(null)
  // Lightbox for click-to-enlarge on the hero preview.
  const [lightboxOpen, setLightboxOpen] = useState(false)
  // Bumped to end the current poll loop: cancel, a new run, or leaving the page.
  const runRef = useRef(0)
  useEffect(() => () => { runRef.current += 1 }, [])

  const composeBaseIdea = () => {
    // Compose the "starter prompt" from the bible + first shot. The
    // user can edit before generating — this is just a sensible
    // pre-fill so they don't stare at an empty textarea.
    const bibleLine = ['subject', 'wardrobe', 'environment', 'lighting', 'camera', 'palette']
      .map(k => (bible?.[k] || '').trim()).filter(Boolean).join(', ')
    const shot = (firstShotPrompt || masterPrompt || '').trim()
    if (bibleLine && shot) return `${bibleLine}. ${shot}`
    return bibleLine || shot || ''
  }

  const openGenerator = () => {
    setPrompt(composeBaseIdea())
    setGenOpen(true)
  }

  // Polish the auto-composed prompt via Groq → /api/ai/prompt-coach.
  // The `family` param tunes the system prompt (flux vs sdxl).
  const suggestWithAI = async () => {
    const idea = (prompt.trim() || composeBaseIdea())
    if (!idea) { notice.warning('Type a starter idea first'); return }
    setCoaching(true)
    const family = HERO_T2I_MODELS.find(m => m.id === model)?.family || 'flux'
    const { data, error: err } = await promptCoach({ idea, family })
    setCoaching(false)
    if (err) { notice.error(`Suggest failed: ${err}`); return }
    const polished = (data?.prompt || data?.coached || data?.text || '').trim()
    if (polished) { setPrompt(polished); notice.success('Prompt polished — review and Generate.') }
  }

  const startGenerate = async () => {
    const p = prompt.trim()
    if (!p) { notice.warning('Add a prompt first'); return }
    setGenerating(true)
    setGenImageId(null)
    setGenJobStatus('queued')
    const run = ++runRef.current
    const wf = HERO_T2I_MODELS.find(m => m.id === model) || HERO_T2I_MODELS[0]
    const dims = _heroDims(aspectRatio)
    const { data, error: err } = await enhanceImage({
      type: 't2i',
      engine: 'atelier',
      workflow: wf.id,
      prompt: p,
      steps: wf.defaults.steps,
      cfg: wf.defaults.cfg,
      width: dims.width,
      height: dims.height,
    })
    if (runRef.current !== run) return
    if (err || !data?.imageId) {
      setGenerating(false)
      setGenJobStatus(null)
      notice.error(err || 'Failed to start hero generation')
      return
    }
    const imageId = data.imageId
    setGenImageId(imageId)
    // Poll status only (no log scraping — JobLogsAgentPlan does that
    // directly via /api/job-logs/image/:imageId, same as the AI Video
    // detail page). We just watch for completed/failed transitions
    // to capture the outputUrl + close the modal cleanly.
    for (let i = 0; i < 240; i++) {  // 240 × 2s = 8min cap
      await new Promise(r => setTimeout(r, 2000))
      if (runRef.current !== run) return
      const { data: row } = await getImageStatus(imageId)
      if (runRef.current !== run) return
      if (!row) continue
      setGenJobStatus(row.status)
      if (row.status === 'completed' && row.outputUrl) {
        setHeroImageUrl(row.outputUrl)
        setGenerating(false)
        setGenOpen(false)
        notice.success('Hero image ready — will anchor shot 1.')
        return
      }
      if (row.status === 'failed') {
        notice.error(`Hero generation failed: ${row.error || 'unknown'}`)
        setGenerating(false)
        return
      }
    }
    notice.error('Hero generation timed out')
    setGenerating(false)
  }
  const cancelGenerate = () => { runRef.current += 1; setGenerating(false); setGenJobStatus('cancelled') }

  const clearHero = () => setHeroImageUrl('')
  const toggleUseHero = (next) => {
    setUseHero(next)
    if (!next && heroImageUrl) clearHero()   // turning off clears the URL → chain T2Vs shot 1
  }

  return (
    <div className="luxe-card p-3 border-line">
      <div className="flex items-center justify-between mb-1.5">
        <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-ink-2">
          <PictureOutlined /> Hero image
        </p>
        <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={useHero}
            onChange={(e) => toggleUseHero(e.target.checked)}
            className="accent-amber-400"
          />
          <span className={`text-[10px] font-mono ${useHero ? 'text-[color-mix(in_srgb,theme(colors.accent.emerald)_55%,rgb(var(--ink-1-c)))]' : 'text-ink-3'}`}>
            {useHero ? 'ON' : 'off'}
          </span>
        </label>
      </div>

      {!useHero ? (
        <p className="text-[11px] text-ink-3">
          Hero disabled — shot 1 will text-to-video from the bible + first shot prompt. Other shots still chain from last-frame.
        </p>
      ) : heroImageUrl ? (
        <div className="space-y-1.5">
          {/* Click the thumb → opens the lightbox modal with the
              full-size image. Cursor-zoom + subtle ring on hover so
              the user knows it's clickable; pointer aria for screen
              readers. */}
          <button type="button" onClick={() => setLightboxOpen(true)}
            aria-label="Enlarge hero image"
            className="block w-full rounded border border-line hover:border-amber-400/60 hover:ring-2 hover:ring-amber-400/20 transition cursor-zoom-in">
            <Result on={heroImageUrl} how="develop"><img src={heroImageUrl} alt="hero"
              className="w-full aspect-video object-cover rounded" /></Result>
          </button>
          <div className="flex items-center gap-1.5 flex-wrap">
            <button type="button" onClick={openGenerator}
              className="text-[10px] flex-1 px-2 py-1 rounded border border-amber-400/40 bg-amber-500/10 text-accent hover:bg-amber-500/20">
              ↻ Regenerate
            </button>
            <button type="button" onClick={() => fileInputRef.current?.click()} disabled={heroUploading}
              className="text-[10px] flex-1 px-2 py-1 rounded border border-line hover:border-line-strong text-fg-muted disabled:opacity-50">
              {heroUploading ? 'Uploading…' : 'Replace'}
            </button>
            <button type="button" onClick={clearHero} aria-label="Remove hero image"
              className="text-[10px] px-2 py-1 rounded border border-rose-500/40 text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))] hover:bg-rose-500/10">
              <DeleteOutlined />
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-1.5">
          <button type="button" onClick={openGenerator}
            className="w-full text-[11px] py-3 rounded border-2 border-dashed border-amber-400/40 hover:border-amber-400 hover:bg-amber-500/5 text-accent inline-flex items-center justify-center gap-1.5">
            ✨ Generate hero image
          </button>
          <button type="button" onClick={() => fileInputRef.current?.click()} disabled={heroUploading}
            className="w-full text-[11px] py-2 rounded border border-line hover:border-line-strong text-fg-muted inline-flex items-center justify-center gap-1.5">
            {heroUploading ? 'Uploading…' : <><UploadOutlined /> Or upload a frame</>}
          </button>
        </div>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={(e) => { onPickFile(e.target.files?.[0]); e.target.value = '' }}
        className="hidden"
      />
      {useHero && (
        <p className="text-[10px] text-ink-3 mt-1">
          Becomes shot 1's source image. Anchors the look so the chain is I2V→I2V→… instead of T2V→I2V→…
        </p>
      )}

      {/* Generator modal — model picker + prompt textarea + AI assist */}
      <Modal
        title="Generate hero image"
        open={genOpen}
        onCancel={() => { if (!generating) setGenOpen(false) }}
        footer={null}
        centered
        width={620}
        mask={{ closable: !generating }}
        className={TOUCH}
      >
        <div className="space-y-3">
          <div>
            <p className="text-[10px] font-mono uppercase tracking-wider text-ink-3 mb-1.5">Model</p>
            <div data-mo-tabs="frame" className="grid grid-cols-1 gap-1.5">
              {HERO_T2I_MODELS.map(m => (
                <button key={m.id} type="button"
                  aria-pressed={model === m.id}
                  onClick={() => !generating && setModel(m.id)}
                  disabled={generating}
                  className={`text-left p-2 rounded-md border ${
                    model === m.id
                      ? 'border-amber-400/60 bg-amber-500/10 ring-1 ring-amber-400/40'
                      : 'border-line bg-surface-1/40 hover:border-gray-700'
                  }`}>
                  <p className="text-xs font-semibold text-ink-1">{m.label}</p>
                  <p className="text-[10px] text-ink-2">{m.blurb}</p>
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <p className="text-[10px] font-mono uppercase tracking-wider text-ink-3">
                Prompt — auto-filled from bible + first shot
              </p>
              <button type="button" onClick={suggestWithAI} disabled={generating || coaching}
                className="text-[10px] font-semibold inline-flex items-center gap-1 px-2 py-0.5 rounded border border-amber-400/40 bg-amber-500/10 text-accent hover:bg-amber-500/20 disabled:opacity-50">
                <BulbOutlined /> {coaching ? 'Polishing…' : 'Suggest with AI'}
              </button>
            </div>
            <Input.TextArea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              disabled={generating}
              autoSize={{ minRows: 3, maxRows: 8 }}
              className="!font-mono !text-[12px]"
            />
          </div>

          {generating && genImageId && (
            // Agentic AI log tree — same component the per-shot Cinema
            // accordion uses, just pointed at lane='image' for the
            // T2I job. Replaces the old "% bar + raw text log tail"
            // pair; this surfaces sampler-step + upload + done lines
            // in the same Setup / Generate / Post-process buckets
            // the rest of the app already uses.
            <JobLogsAgentPlan
              lane="image"
              jobId={genImageId}
              status={genJobStatus}
            />
          )}

          <div className="flex justify-end gap-2 pt-1">
            {generating ? (
              <Button variant="secondary" onClick={cancelGenerate}>Cancel</Button>
            ) : (
              <>
                <Button variant="secondary" onClick={() => setGenOpen(false)}>Close</Button>
                <Button variant="primary" onClick={startGenerate} disabled={!prompt.trim()}>Generate</Button>
              </>
            )}
          </div>
        </div>
      </Modal>

      {/* Lightbox — click the hero thumb to see it at full size.
          Centered Modal with the chrome stripped so the image is the
          subject; click anywhere outside or hit Escape to close. */}
      <Modal
        open={lightboxOpen}
        onCancel={() => setLightboxOpen(false)}
        footer={null}
        centered
        width="auto"
        styles={{
          content: { background: 'transparent', boxShadow: 'none', padding: 0 },
          body: { padding: 0 },
          mask: { backdropFilter: 'blur(8px)', background: 'rgba(0,0,0,0.7)' },
          header: { display: 'none' },
        }}
        closeIcon={null}
      >
        {heroImageUrl && (
          <img src={heroImageUrl} alt="hero (large)"
            className="block max-w-[90vw] max-h-[85vh] object-contain rounded-lg"
            onClick={() => setLightboxOpen(false)} />
        )}
      </Modal>
    </div>
  )
}
