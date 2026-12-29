import { useEffect, useRef, useState } from 'react'
import { Input, Modal, Switch } from 'antd'
import { BulbOutlined, DeleteOutlined, PictureOutlined, ReloadOutlined, UploadOutlined } from '@ant-design/icons'
import { enhanceImage, getImageStatus, promptCoach } from '../../api/ai'
import { notice } from '../../lib/notice'
import JobLogsAgentPlan from '../JobLogsAgentPlan'
import { Button } from '../ui'
import { Result } from '../redesign/motion'
import { Field } from '../aiVideo/fields'
import '../../styles/video-studio.css'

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
  { id: 'flux-schnell',  label: 'Flux Schnell', blurb: 'About 8 seconds',            family: 'flux', defaults: { steps: 4,  cfg: 1.0 } },
  { id: 'flux-dev-t2i',  label: 'Flux Dev',     blurb: '40 seconds, the most real',  family: 'flux', defaults: { steps: 28, cfg: 3.5 } },
  { id: 'sdxl-t2i',      label: 'Juggernaut',   blurb: '30 seconds, like a photo',   family: 'sdxl', defaults: { steps: 25, cfg: 5.0 } },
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
    if (!idea) { notice.warning('First write what the picture shows'); return }
    setCoaching(true)
    const family = HERO_T2I_MODELS.find(m => m.id === model)?.family || 'flux'
    const { data, error: err } = await promptCoach({ idea, family })
    setCoaching(false)
    if (err) { notice.error(`The text could not be improved: ${err}`); return }
    const polished = (data?.prompt || data?.coached || data?.text || '').trim()
    if (polished) { setPrompt(polished); notice.success('Text improved') }
  }

  const startGenerate = async () => {
    const p = prompt.trim()
    if (!p) { notice.warning('First write what the picture shows'); return }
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
      notice.error(err || 'The picture could not be started')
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
        notice.success('The film now starts from this picture')
        return
      }
      if (row.status === 'failed') {
        notice.error(`The picture failed: ${row.error || 'no reason given'}`)
        setGenerating(false)
        return
      }
    }
    notice.error('The picture took too long')
    setGenerating(false)
  }
  const cancelGenerate = () => { runRef.current += 1; setGenerating(false); setGenJobStatus('cancelled') }

  const clearHero = () => setHeroImageUrl('')
  const toggleUseHero = (next) => {
    setUseHero(next)
    if (!next && heroImageUrl) clearHero()   // turning off clears the URL → chain T2Vs shot 1
  }

  const models = (
    <div data-mo-tabs="frame" role="group" aria-label="Model" className="grid gap-2 sm:grid-cols-3">
      {HERO_T2I_MODELS.map(m => (
        <button key={m.id} type="button" aria-pressed={model === m.id} onClick={() => !generating && setModel(m.id)} disabled={generating} className="vs-pick">
          <span className="text-[15px] font-semibold text-ink-1">{m.label}</span>
          <span className="mt-0.5 text-sm leading-snug text-ink-2">{m.blurb}</span>
        </button>
      ))}
    </div>
  )

  return (
    <section aria-label="First picture" className="vs-panel vs-part">
      <div className="flex items-center justify-between gap-4">
        <h3 className="text-xl font-semibold text-ink-1">First picture</h3>
        <Switch aria-label="Start from a picture" checked={useHero} onChange={toggleUseHero} />
      </div>

      {!useHero ? (
        <p className="mt-2 text-[15px] leading-relaxed text-ink-2">Off. The first shot is made from its words alone.</p>
      ) : heroImageUrl ? (
        <>
          <button type="button" onClick={() => setLightboxOpen(true)} aria-label="Enlarge the picture"
            className="vs-thumb mt-4 block w-full cursor-zoom-in overflow-hidden rounded-[20px]">
            <Result on={heroImageUrl} how="develop"><img src={heroImageUrl} alt="The picture the film starts from" className="aspect-video w-full object-cover" /></Result>
          </button>
          <div className="mt-3 flex gap-2">
            <Button size="large" className="flex-1" icon={<ReloadOutlined />} onClick={openGenerator}>Make another</Button>
            <Button size="large" className="flex-1" loading={heroUploading} icon={<UploadOutlined />} onClick={() => fileInputRef.current?.click()}>Replace</Button>
            <Button size="large" variant="subtle" className="!w-11 !px-0" onClick={clearHero} title="Remove the picture" aria-label="Remove the picture" icon={<DeleteOutlined />} />
          </div>
        </>
      ) : (
        <>
          <p className="mt-2 text-[15px] leading-relaxed text-ink-2">The film starts from this picture. It fixes the look before anything moves, so later shots drift less.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button size="large" variant="tonal" className="flex-1" icon={<PictureOutlined />} onClick={openGenerator}>Make one</Button>
            <Button size="large" className="flex-1" loading={heroUploading} icon={<UploadOutlined />} onClick={() => fileInputRef.current?.click()}>Upload</Button>
          </div>
        </>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        aria-label="Picture file"
        onChange={(e) => { onPickFile(e.target.files?.[0]); e.target.value = '' }}
        className="hidden"
      />

      <Modal
        title="Make the first picture"
        open={genOpen}
        onCancel={() => { if (!generating) setGenOpen(false) }}
        footer={null}
        centered
        width={720}
        mask={{ closable: !generating }}
      >
        <div className="space-y-5 pt-2">
          {models}
          <Field group label="What it shows">
            <Input.TextArea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              disabled={generating}
              aria-label="What the picture shows"
              autoSize={{ minRows: 4, maxRows: 9 }}
              className="!text-base"
            />
            <p className="mt-2 text-sm text-ink-2">Filled in from your facts and the first shot. Change what you like.</p>
          </Field>

          {generating && genImageId && (
            <div className="max-h-72 overflow-y-auto" data-lenis-prevent>
              <JobLogsAgentPlan lane="image" jobId={genImageId} status={genJobStatus} />
            </div>
          )}

          <div className="flex flex-wrap justify-end gap-2">
            <Button size="large" className="max-sm:w-full sm:mr-auto" icon={<BulbOutlined />} onClick={suggestWithAI} loading={coaching} disabled={generating}>Improve the text</Button>
            {generating ? (
              <Button size="large" onClick={cancelGenerate}>Cancel</Button>
            ) : (
              <>
                <Button size="large" className="max-sm:flex-1" onClick={() => setGenOpen(false)}>Close</Button>
                <Button size="large" className="max-sm:flex-1" variant="primary" onClick={startGenerate} disabled={!prompt.trim()}>Make the picture</Button>
              </>
            )}
          </div>
        </div>
      </Modal>

      {/* The picture alone, at full size. */}
      <Modal
        open={lightboxOpen}
        onCancel={() => setLightboxOpen(false)}
        footer={null}
        centered
        width="auto"
        styles={{
          content: { background: 'transparent', boxShadow: 'none', padding: 0 },
          container: { background: 'transparent', boxShadow: 'none', padding: 0 },
          body: { padding: 0 },
          mask: { backdropFilter: 'blur(8px)', background: 'rgba(0,0,0,0.7)' },
          header: { display: 'none' },
        }}
        closeIcon={null}
      >
        {heroImageUrl && (
          <img src={heroImageUrl} alt="The picture the film starts from, large"
            className="block max-w-[90vw] max-h-[85vh] object-contain rounded-2xl"
            onClick={() => setLightboxOpen(false)} />
        )}
      </Modal>
    </section>
  )
}
