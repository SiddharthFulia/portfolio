import { useState, useEffect, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Modal } from 'antd'
import { CloseOutlined, LockOutlined, UnlockOutlined } from '@ant-design/icons'
import { notice } from '../lib/notice'
import { enhanceImage, getImageStatus, fileToDataUrl } from '../api/ai'
import {
  PRESET_TYPE, PROMPT_SAMPLES, FAMILY_TIPS, ATELIER_WORKFLOWS, MADE, PRESETS, QUICK, checkpointDefaults, checkpointMeta, resolvePromptFamily,
} from '../data/imageStudio'
import { VaultLoginPanel, getVaultToken, setVaultToken } from '../components/VaultGate'
import ImageLibrary from '../components/image/ImageLibrary'
import JobLog from '../components/studio/JobLog'
import ImageWorkspace from '../components/image/ImageWorkspace'
import QuickImage from '../components/image/QuickImage'
import PromptCoach, { NO_COACH } from '../components/studio/PromptCoach'
import Studio, { Heading } from '../components/studio/Studio'
import PhotoTrail from '../components/effects/photo-trail/PhotoTrail'
import useQueryState from '../hooks/useQueryState'
import { watchJob } from '../lib/jobWatcher'
import { saveFile } from '../lib/saveFile'
import { smallerPhoto } from '../lib/smallerPhoto'
import { plain } from '../lib/plainError'
import CategoryRail from '../components/redesign/ui/CategoryRail'
import { Button, WorkerPulse } from '../components/ui'
import { useWorkerBusy } from '../hooks/useWorkerStatus'
import useImageTools from '../hooks/useImageTools'

// localStorage key — persists the in-flight enhancement across refreshes
const INFLIGHT_KEY = 'sid-imgenh-inflight'

const TABS = [
  { key: 'generate', label: 'Fix a photo' },
  { key: 't2i', label: 'Make one' },
  { key: 'fastgen', label: 'Quick' },
  { key: 'library', label: 'Library' },
]
// The place in the header that shows the graphics card shows the hosted model while Quick is open.
const HOSTED = { checking: 'Checking the hosted model', online: 'Hosted model online', offline: 'Hosted model offline', unknown: 'Hosted model unknown' }
// The samples of the tabs below, small, for the trail behind the heading.
const TRAIL = [...MADE, ...QUICK].map(m => `/cards/image/${m.id}-s.webp`).concat('/cards/image/bear.webp')
const familyOf = (id) => ATELIER_WORKFLOWS.find(w => w.id === id)?.family

export default function ImageEnhancer() {
  // ?tab= mirrors the active Tabs key so a refresh / shared URL lands on
  // the same pane. Default 'generate' is omitted from the URL.
  const [tab, setTab] = useQueryState('tab', 'generate', {
    allowed: TABS.map(t => t.key),
  })
  // The photo and the words somebody brings along from /ai/vision.
  const { state: brought } = useLocation()
  const navigate = useNavigate()
  const hosted = useImageTools()
  const [quickPrompt, setQuickPrompt] = useState('')
  const [sourceDataUrl, setSourceDataUrl] = useState(brought?.photo || '')
  const [selectedPreset, setSelectedPreset] = useState(PRESETS[0].id)
  const [expandedPreset, setExpandedPreset] = useState(null)
  // Engine + workflow + family-filter mirrored to URL so refresh keeps
  // the user on the same Atelier / Cloud + workflow + filter combo.
  // Cloud (Gemini) is off to save cost, so Atelier is the default and the only
  // value a link can ask for. Add 'cloud' back here and set GEMINI_ENABLED=1 on
  // the server to re-enable it.
  const [engine, setEngine] = useQueryState('engine', 'atelier', { allowed: ['atelier'] })
  // Atelier-only state: which workflow + fine-tune knobs
  const [atelierWorkflow, setAtelierWorkflow] = useQueryState('workflow', ATELIER_WORKFLOWS[0].id)
  const [tunings, setTunings] = useState({ steps: 20, denoise: 0.2, cfg: 5.0, width: 1024, height: 1024 })
  const [atelierPrompt, setAtelierPrompt] = useState(brought?.words || '')
  // Optional negative prompt. Sent to BE as `negativePrompt` and forwarded to
  // ComfyUI's negative CLIPTextEncode in sdxl-polish / sdxl-t2i / custom-*.
  // Pony users normally paste their score_4..score_1 baseline here.
  const [negativePrompt, setNegativePrompt] = useState('')
  const [customModel, setCustomModel] = useState('')   // optional checkpoint override
  // Links from before the goals (?family=upscale) still open the right one.
  const [familyLink, setFamilyLink] = useQueryState('family', 'all')
  // Vault login state: small lock button in the header opens an Antd modal
  // with a password field. Once logged in, all outputs auto-route to the
  // private Vault library AND the NSFW filter is bypassed server-side.
  const [vaultLoginOpen, setVaultLoginOpen] = useState(false)
  const [isLoggedIn, setIsLoggedIn] = useState(!!getVaultToken())
  // NSFW rejection — BE returns 401 NSFW_BLOCKED; FE pops a friendly toast
  // and opens the login modal so user can unlock + retry.
  const [nsfwBlocked, setNsfwBlocked] = useState(null)
  const [logsModalOpen, setLogsModalOpen] = useState(false)
  // The writing help. Its idea and answer live here, so they are still there
  // when the dialog is opened again.
  const [promptHelperOpen, setPromptHelperOpen] = useState(false)
  const [coach, setCoach] = useState(NO_COACH)
  const [working, setWorking] = useState(false)
  const [job, setJob] = useState(null)                    // active or last-finished SQLite row
  const [jobSide, setJobSide] = useState('fix')           // 'fix' | 'make': the tab it was started in
  const [error, setError] = useState(null)
  const [refreshKey, setRefreshKey] = useState(0)
  const pollTimer = useRef(null)
  useWorkerBusy(working && job?.engine !== 'cloud' && job?.status === 'processing', `${job?.logs?.length}${job?.progressMessage}`, 'picture')

  // Another workflow brings its own settings; the shape of the picture stays.
  // A checkpoint it cannot load is let go.
  useEffect(() => {
    const wf = ATELIER_WORKFLOWS.find(w => w.id === atelierWorkflow)
    if (!wf) return
    if (wf.defaults) setTunings(t => ({ ...t, ...wf.defaults, width: t.width, height: t.height }))
    const flux = checkpointMeta(customModel)?.family === 'flux'
    if (customModel && (wf.family === 'upscale' || flux !== (wf.family === 'edit'))) setCustomModel('')
  }, [atelierWorkflow]) // eslint-disable-line react-hooks/exhaustive-deps

  // When the user types a known checkpoint into the custom Model field,
  // hydrate that checkpoint's sweet-spot tunings (e.g. Hyper variants need
  // 8 steps + CFG 1.5).
  useEffect(() => {
    const defs = checkpointDefaults(customModel)
    if (defs) setTunings(t => ({ ...t, ...defs }))
  }, [customModel])

  // Photo work and new pictures have their own workflows. A link can name one
  // without its tab, or a tab without one; each tab remembers its last.
  const lastFix = useRef(ATELIER_WORKFLOWS[0].id)
  const lastMake = useRef(ATELIER_WORKFLOWS.find(w => w.family === 't2i').id)
  const openTab = (next) => {
    const makes = familyOf(atelierWorkflow) === 't2i'
    if (next === 'generate' && makes) setAtelierWorkflow(lastFix.current)
    if (next === 't2i' && !makes) setAtelierWorkflow(lastMake.current)
    setTab(next)
  }
  useEffect(() => { (familyOf(atelierWorkflow) === 't2i' ? lastMake : lastFix).current = atelierWorkflow }, [atelierWorkflow])
  useEffect(() => {
    const makes = familyOf(atelierWorkflow) === 't2i'
    if (familyLink !== 'all') {
      const wanted = ATELIER_WORKFLOWS.find(w => w.family === familyLink)
      if (wanted?.family === 't2i' && !makes) { openTab('t2i') } else if (wanted && !makes && familyOf(atelierWorkflow) !== familyLink) setAtelierWorkflow(wanted.id)
      setFamilyLink('all')
    }
    if (tab === 't2i' && !makes) setAtelierWorkflow(lastMake.current)
    if (tab === 'generate' && makes) setTab('t2i')
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Stop watching the job when the page goes away
  useEffect(() => () => { if (pollTimer.current) pollTimer.current() }, [])

  // Resume an in-flight job after a page refresh
  useEffect(() => {
    let inflight
    let cancelled = false
    try { inflight = localStorage.getItem(INFLIGHT_KEY) } catch {}
    if (!inflight) return
    getImageStatus(inflight).then(({ data, error: err }) => {
      if (cancelled) return
      if (!data) {
        // Forget the job only when the server says it doesn't exist — a
        // failed request must not lose track of a running one.
        if (/not found/i.test(err || '')) { try { localStorage.removeItem(INFLIGHT_KEY) } catch {} }
        return
      }
      const side = (data.type || familyOf(data.workflow)) === 't2i' ? 'make' : 'fix'
      setJobSide(side)
      if (tab === 'generate' && side === 'make') openTab('t2i')
      if (['completed', 'failed'].includes(data.status)) {
        try { localStorage.removeItem(INFLIGHT_KEY) } catch {}
        setJob(data)
        if (data.status === 'failed') setError(data.error || 'Enhancement failed')
      } else {
        setJob(data); setWorking(true); startPolling(inflight)
      }
    })
    return () => { cancelled = true }
  }, [])

  const startPolling = (imageId) => {
    if (pollTimer.current) pollTimer.current()
    // SSE-first via watchJob — falls back to the original 1.5s poll.
    // pollTimer now stores the watcher's stop() function.
    pollTimer.current = watchJob(imageId, {
      fetchStatus: async (how) => {
        const { data, error: err } = await getImageStatus(imageId, how)
        if (err) throw new Error(err)
        return data
      },
      pollMs: 1500,
      maxMs: 300 * 1000,   // same ~5min cap as the old 200×1.5s attempts
      timeoutMessage: 'Timed out waiting for enhancement',
      onUpdate: (data) => {
        if (!data) return
        setJob(data)
        if (data.status === 'completed') {
          pollTimer.current = null
          try { localStorage.removeItem(INFLIGHT_KEY) } catch {}
          setWorking(false)
          setRefreshKey(k => k + 1)   // reload Library tab
        } else if (data.status === 'failed') {
          pollTimer.current = null
          try { localStorage.removeItem(INFLIGHT_KEY) } catch {}
          setWorking(false); setError(data.error || 'Enhancement failed')
        }
      },
      onError: (msg) => {
        pollTimer.current = null
        setWorking(false); setError(msg)
      },
    })
  }

  const handleFile = async (file) => {
    setError(null); setJob(null)
    if (!file?.type?.startsWith('image/')) { notice.error('That is not a picture'); return false }
    if (file.size > 8 * 1024 * 1024)        { notice.error('That picture is over 8 MB'); return false }
    try {
      const dataUrl = await fileToDataUrl(file)
      setSourceDataUrl(dataUrl)
    } catch {
      notice.error('Could not read the image')
    }
    return false
  }

  const enhance = async (engineOverride) => {
    const useEngine = engineOverride || engine
    const isAtelier = useEngine === 'atelier' || useEngine === 'local'
    if (engineOverride && engineOverride !== engine) setEngine(engineOverride)

    // Build the request body based on engine + workflow
    let body
    if (isAtelier) {
      const wf = ATELIER_WORKFLOWS.find(w => w.id === atelierWorkflow) || ATELIER_WORKFLOWS[0]
      if (wf.needsImage && !sourceDataUrl) { setError('Choose a photo first.'); return }
      if (wf.needsPrompt && !atelierPrompt.trim()) { setError('Write a few words first.'); return }
      body = {
        engine: 'atelier',
        workflow: wf.id,
        type: wf.family,
        prompt: atelierPrompt.trim() || wf.label,
        ...(sourceDataUrl ? { dataUrl: sourceDataUrl } : {}),
        ...(customModel.trim() ? { model: customModel.trim() } : {}),
        ...(negativePrompt.trim() ? { negativePrompt: negativePrompt.trim() } : {}),
        // Fine-tunes — BE only persists the relevant ones for the workflow's family
        steps: tunings.steps, denoise: tunings.denoise, cfg: tunings.cfg,
        width: tunings.width, height: tunings.height,
      }
    } else {
      const preset = PRESETS.find(p => p.id === selectedPreset)
      if (!preset) return
      if (!sourceDataUrl) { setError('Choose a photo first.'); return }
      body = {
        engine: 'cloud',
        dataUrl: sourceDataUrl,
        prompt: preset.prompt,
        presetId: preset.id,
        type: PRESET_TYPE[preset.id] || 'fast',
      }
    }

    setError(null); setJob(null); setNsfwBlocked(null); setWorking(true)
    setJobSide(body.type === 't2i' ? 'make' : 'fix')
    const { data, error: err } = await enhanceImage(body)
    if (err) {
      setWorking(false)
      // BE returns a `Looks NSFW —` message when the filter caught it.
      if (/NSFW|Looks NSFW/i.test(err)) {
        setNsfwBlocked(err)
        setVaultLoginOpen(true)
      } else {
        setError(plain(err))
      }
      return
    }
    setJob(data)
    try { localStorage.setItem(INFLIGHT_KEY, data.imageId) } catch {}
    startPolling(data.imageId)
  }

  const reset = () => {
    if (pollTimer.current) pollTimer.current()
    pollTimer.current = null
    try { localStorage.removeItem(INFLIGHT_KEY) } catch {}
    setSourceDataUrl('')
    setJob(null); setError(null); setWorking(false)
  }

  // The result goes away, the photo stays.
  const back = () => { if (!working) { setJob(null); setError(null) } }

  const downloadResult = () => {
    if (!job?.outputUrl) return
    saveFile(job.outputUrl, `enhanced-${job.presetId || job.imageId}-${Date.now()}.png`)
  }

  const wf = ATELIER_WORKFLOWS.find(w => w.id === atelierWorkflow) || ATELIER_WORKFLOWS[0]
  const family = resolvePromptFamily(wf, customModel)
  const shared = {
    engine, workflow: wf, setWorkflow: setAtelierWorkflow,
    preset: PRESETS.find(p => p.id === selectedPreset) || PRESETS[0], setPreset: setSelectedPreset, showPreset: setExpandedPreset,
    source: sourceDataUrl, setSource: setSourceDataUrl, onFile: handleFile, clear: reset, back,
    working, enhance, download: downloadResult,
    openLog: () => setLogsModalOpen(true), openCoach: () => setPromptHelperOpen(true),
    tunings, setTunings, prompt: atelierPrompt, setPrompt: setAtelierPrompt,
    negative: negativePrompt, setNegative: setNegativePrompt, checkpoint: customModel, setCheckpoint: setCustomModel,
  }
  // What a hosted model does at once while the graphics card is off, with the same words.
  const now = {
    make: hosted.make.ok && { text: 'Quick makes one at once.', label: 'Use Quick', go: () => { if (atelierPrompt.trim()) setQuickPrompt(atelierPrompt); openTab('fastgen') } },
    edit: hosted.edit.ok && { text: 'A hosted model edits it at once.', label: 'Use the quick editor', go: async () => {
      const photo = sourceDataUrl && await smallerPhoto(sourceDataUrl, 1024).catch(() => '')
      navigate('/ai/vision?tool=edit', { state: { photo, words: atelierPrompt } })
    } },
  }
  // A job is shown where it was started.
  const at = (side) => (jobSide === side ? { job, error } : { job: null, error: null })

  return (
    <Studio>
      <PhotoTrail pictures={TRAIL}>
        <Heading title="Fix a photo, *or make a new one*"
          intro="Upscale, polish or edit a picture, or describe one that doesn't exist yet. Quick asks a hosted model, the rest runs on my own graphics card. Free, without an account." />
      </PhotoTrail>

      <div className="relative mb-6 mt-7 flex flex-wrap items-center gap-3 sm:mb-8">
        <CategoryRail kind="tabs" label="Image tools" options={TABS} value={tab} onChange={openTab} panelId="image-panel" />
        <div className="flex items-center gap-3 max-lg:order-first max-lg:w-full lg:ml-auto">
          {tab === 'fastgen'
            ? <WorkerPulse key="hosted" pill className="lg:[&_.wp]:ml-auto" name="hosted model" labels={HOSTED} status={hosted.status === 'known' ? (hosted.make.ok ? 'online' : 'offline') : hosted.status} />
            : <WorkerPulse key="card" source="picture" pill className="lg:[&_.wp]:ml-auto" />}
          <Button className="min-h-[44px] !px-4 max-lg:ml-auto" icon={isLoggedIn ? <UnlockOutlined /> : <LockOutlined />}
            title={isLoggedIn ? 'The vault is open' : 'Open the vault'} onClick={() => setVaultLoginOpen(true)}>
            {isLoggedIn ? 'Vault open' : 'Vault'}
          </Button>
        </div>
      </div>

      <div id="image-panel" key={tab} className="mo-rise relative">
        {tab === 'generate' && <ImageWorkspace {...shared} {...at('fix')} instead={now.edit} />}
        {tab === 't2i' && <ImageWorkspace make {...shared} {...at('make')} instead={now.make} />}
        {tab === 'library' && <ImageLibrary refreshKey={refreshKey} onStart={() => openTab('generate')} />}
        {tab === 'fastgen' && (
          <QuickImage prompt={quickPrompt} setPrompt={setQuickPrompt} hosted={hosted.make} check={hosted.check}
            onCard={(words) => { if (words) setAtelierPrompt(words); openTab('t2i') }} />
        )}
      </div>

      <PresetText preset={PRESETS.find(p => p.id === expandedPreset)} onClose={() => setExpandedPreset(null)} />
      <JobLog open={logsModalOpen} onClose={() => setLogsModalOpen(false)} id={job?.imageId} logs={job?.logs} />
      <PromptCoach open={promptHelperOpen} onClose={() => setPromptHelperOpen(false)}
        family={family} model={customModel || wf.checkpoint} tip={FAMILY_TIPS[family]} samples={PROMPT_SAMPLES[family]}
        placeholder={{ flux: 'Swap the shirt for a navy blazer, keep the rest', pony: 'Anime girl with long silver hair at sunset' }[family] || 'A chef in a smoky kitchen at golden hour'}
        current={atelierPrompt} coach={coach} setCoach={setCoach}
        onApply={(text, neg) => { setAtelierPrompt(text); if (neg) setNegativePrompt(neg); setPromptHelperOpen(false) }}
        onAppend={(text) => { setAtelierPrompt(atelierPrompt.trim() ? `${atelierPrompt.trim()}, ${text}` : text); notice.success('Added') }}
        onApplyNegative={wf.family === 'edit' ? undefined : setNegativePrompt} />

      {/* Opened by the button in the header, or when the server turns a prompt
          down that only the vault may use. */}
      <Modal open={vaultLoginOpen} footer={null} closable={false} centered width={420}
        onCancel={() => { setVaultLoginOpen(false); setNsfwBlocked(null); setIsLoggedIn(!!getVaultToken()) }}
        styles={{ container: { background: 'transparent', padding: 0, boxShadow: 'none' }, body: { padding: 0 }, mask: { backdropFilter: 'blur(6px)', background: 'rgb(0 0 0 / 0.7)' } }}>
        {isLoggedIn ? (
          <div className="studio st-dialog st-panel !bg-surface-1 p-7 text-center">
            <span className="mo-pop mx-auto grid h-16 w-16 place-items-center rounded-3xl bg-accent/15 text-2xl text-accent" aria-hidden><UnlockOutlined /></span>
            <h2 className="mt-5">The vault is open</h2>
            <p className="st-note mx-auto mt-2 max-w-[36ch]">New pictures go into the vault, where only you see them, and the word filter is off.</p>
            <div className="mt-6 grid gap-2">
              <Button variant="primary" className="min-h-[48px] font-semibold" onClick={() => { setVaultLoginOpen(false); setNsfwBlocked(null) }}>Keep it open</Button>
              <Button className="min-h-[48px]" icon={<LockOutlined />} onClick={() => {
                setVaultToken(null)
                setIsLoggedIn(false)
                setNsfwBlocked(null)
                setVaultLoginOpen(false)
                setRefreshKey(k => k + 1)
                notice.success('The vault is locked')
              }}>Lock it on this device</Button>
            </div>
          </div>
        ) : (
          <>
            {nsfwBlocked && (
              <p className="mb-3 rounded-2xl bg-surface-1 px-5 py-4 text-center text-sm leading-relaxed text-ink-1">
                This prompt is only allowed in the vault. Unlock it and the picture is saved there.
              </p>
            )}
            <VaultLoginPanel label="Unlock vault" onUnlocked={() => setIsLoggedIn(true)} />
          </>
        )}
      </Modal>
    </Studio>
  )
}

/** The full words of a preset for the cloud engine. */
function PresetText({ preset, onClose }) {
  return (
    <Modal open={!!preset} onCancel={onClose} footer={null} closable={false} centered width={720}
      styles={{ container: { padding: 0, borderRadius: 24, overflow: 'hidden' }, body: { padding: 0 }, mask: { backdropFilter: 'blur(6px)' } }}>
      {preset && (
        <div className="studio st-dialog">
          <header className="flex items-start gap-3 p-5 sm:p-7">
            <div className="min-w-0 flex-1"><h2>{preset.name}</h2><p className="st-note mt-1">{preset.short}</p></div>
            <Button variant="subtle" className="st-tool -mr-2 -mt-2" icon={<CloseOutlined />} aria-label="Close" onClick={onClose} />
          </header>
          <p data-lenis-prevent className="max-h-[60dvh] overflow-y-auto whitespace-pre-wrap border-t border-line p-5 text-[15px] leading-relaxed text-ink-2 sm:p-7">{preset.prompt}</p>
        </div>
      )}
    </Modal>
  )
}
