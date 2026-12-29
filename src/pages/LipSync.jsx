import { useState, useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { Upload, Input, Select, Modal, Alert } from 'antd'
import { notice } from '../lib/notice'
import { UploadOutlined, SoundOutlined, ThunderboltOutlined, ReloadOutlined, DownloadOutlined, CheckOutlined, DeleteOutlined, SyncOutlined } from '@ant-design/icons'
import { submitLipsync, getLipsyncStatus, fileToDataUrl, listLipsyncJobs, lipsyncBulkAction } from '../api/ai'
import StudioLibrary, { SelectCheckbox } from '../components/StudioLibrary'
import AudioRecorder from '../components/AudioRecorder'
import CameraCapture from '../components/CameraCapture'
import useQueryState from '../hooks/useQueryState'
import { watchJob } from '../lib/jobWatcher'
import { Button, NearVideo, WorkerPulse, WorkerWait } from '../components/ui'
import saveVideo from '../components/aiVideo/saveVideo'
import { TOUCH } from '../components/aiVideo/touch'
import AmbientBackdrop from '../components/redesign/ui/AmbientBackdrop'
import { Result } from '../components/redesign/motion'
import Wave from '../components/redesign/motion/Wave'

const MODELS = [
  { value: 'latentsync',   label: 'LatentSync 1.5',  blurb: 'Best mouth detail. ByteDance. ~1-3min for a 10s clip on 5090.' },
  { value: 'musetalk',     label: 'MuseTalk',         blurb: '2× faster than LatentSync. Slightly softer mouth shapes. ~30-60s.' },
  { value: 'liveportrait', label: 'LivePortrait (puppet)', blurb: 'Driver-video mode — upload a VIDEO instead of audio. The portrait mimics the driver\'s expressions.' },
]

export default function LipSync() {
  const [audioFile, setAudioFile] = useState(null)
  const [audioDataUrl, setAudioDataUrl] = useState('')
  const [portraitFile, setPortraitFile] = useState(null)
  const [portraitDataUrl, setPortraitDataUrl] = useState('')
  // Model card mirrored to URL so refresh keeps the same engine selected.
  const [model, setModel] = useQueryState('model', 'latentsync', { allowed: ['latentsync', 'musetalk', 'liveportrait'] })
  // When switching to/from LivePortrait, clear the upload — audio and
  // video file inputs are mutually incompatible. Otherwise the file from
  // before the switch silently submits to the new model and breaks.
  // LatentSync and MuseTalk both take audio, so moving between those keeps it.
  const needsVideo = model === 'liveportrait'
  useEffect(() => {
    setAudioFile(null); setAudioDataUrl('')
  }, [needsVideo])
  const [working, setWorking] = useState(false)
  const [job, setJob] = useState(null)
  const [error, setError] = useState(null)
  const pollTimer = useRef(null)
  const portraitRef = useRef(null) // lights up with the voice while it is played
  const [libraryRefresh, setLibraryRefresh] = useState(0)

  useEffect(() => () => { if (pollTimer.current) pollTimer.current() }, [])

  // both files travel as base64 in one 50 MB request
  const tooBig = (f) => f.size > 18 * 1024 * 1024 && (notice.error(`${f.name} is too large. Keep each file under 18 MB.`), true)
  const handleAudio = async (f) => {
    if (tooBig(f)) return false
    try { const d = await fileToDataUrl(f); setAudioFile(f); setAudioDataUrl(d); setError(null) }
    catch { notice.error('Could not read audio') }
    return false
  }
  const handlePortrait = async (f) => {
    if (tooBig(f)) return false
    try { const d = await fileToDataUrl(f); setPortraitFile(f); setPortraitDataUrl(d); setError(null) }
    catch { notice.error('Could not read image') }
    return false
  }

  const startPolling = (jobId) => {
    if (pollTimer.current) pollTimer.current()
    // SSE-first via watchJob — falls back to the original 2s poll.
    // pollTimer now stores the watcher's stop() function.
    pollTimer.current = watchJob(jobId, {
      fetchStatus: async () => {
        const { data, error: err } = await getLipsyncStatus(jobId)
        if (err) throw new Error(err)
        return data
      },
      pollMs: 2000,
      onUpdate: (data) => {
        if (!data) return
        setJob(data)
        if (data.status === 'completed') {
          pollTimer.current = null; setWorking(false)
          setLibraryRefresh(k => k + 1)
        } else if (data.status === 'failed') {
          pollTimer.current = null; setWorking(false)
          setError(data.error || 'Lip sync failed')
        }
      },
      onError: (msg) => {
        pollTimer.current = null; setWorking(false)
        setError(msg)
      },
    })
  }

  const generate = async () => {
    if (!audioDataUrl) { setError('Upload an audio clip'); return }
    if (!portraitDataUrl) { setError('Upload a portrait'); return }
    setError(null); setJob(null); setWorking(true)
    const { data, error: err } = await submitLipsync({
      audioDataUrl, portraitDataUrl, model,
    })
    if (err) { setWorking(false); setError(err); return }
    setJob(data)
    startPolling(data.jobId)
  }

  const doReset = () => {
    setAudioFile(null); setAudioDataUrl('')
    setPortraitFile(null); setPortraitDataUrl('')
    setJob(null); setError(null); setWorking(false)
    if (pollTimer.current) pollTimer.current()
  }

  // Clear is destructive — both inputs go away + any in-flight job stops
  // polling. Modal.confirm with red OK + cancel auto-focused so a phone
  // mistap doesn't nuke an audio recording the user just made.
  const reset = () => {
    if (!audioDataUrl && !portraitDataUrl && !job) { doReset(); return }
    Modal.confirm({
      title: 'Clear everything?',
      content: working
        ? 'This stops polling the in-flight job (the BE keeps rendering, but you won\'t see the result here) and removes both uploads.'
        : 'This removes the audio + portrait + any result on screen. The library entry is kept.',
      okText: 'Clear',
      okType: 'danger',
      okButtonProps: { danger: true },
      cancelText: 'Keep',
      autoFocusButton: 'cancel',
      centered: true,
      onOk: doReset,
    })
  }

  return (
    <section className={`relative min-h-screen bg-bg text-ink-1 page-top pb-16 px-4 sm:px-6 overflow-hidden ${TOUCH}`}>
      <AmbientBackdrop hues={["var(--cat-ai)", "var(--rose)"]} />
      <div aria-hidden className="ambient-orb ambient-orb-cool -top-32 left-1/2 -translate-x-1/2" />
      <div aria-hidden className="ambient-orb -bottom-40 -right-32" />
      <div className="relative max-w-5xl mx-auto min-w-0">
        <header className="mb-10">
          <div className="flex items-center gap-3 min-w-0">
            <SoundOutlined className="text-accent text-2xl shrink-0" />
            <h1 className="text-4xl sm:text-5xl font-semibold tracking-tight leading-tight text-ink-1 break-words">
              Make a portrait <span className="serif-accent text-grad">speak</span>
            </h1>
          </div>
          <p className="mt-3 text-[15px] text-ink-2 max-w-2xl leading-relaxed">
            Drop an audio clip + a portrait. Get a talking-head video where the
            mouth tracks the audio perfectly. Runs LatentSync on the 5090 — no
            cloud, no watermark.
          </p>
          <WorkerPulse pill className="mt-4" />
        </header>

        {/* mb-8 (was mb-6) — gives the recorder button below the dropzone
            breathing room before the "Lip-sync model" picker. On phones the
            grid collapses to a single column and the recorder used to sit
            flush against the next heading. */}
        <section className="grid sm:grid-cols-2 gap-4 mb-8">
          {/* Source audio — relabelled "driver video" when LivePortrait is picked */}
          <div className="rounded-card border border-dashed border-line-strong hover:border-accent/40 transition-colors p-4 bg-surface-1 flex flex-col gap-2 min-w-0">
            <p className="eyebrow text-[10px]">
              {model === 'liveportrait' ? 'Driver video' : 'Source audio'}
            </p>
            {audioDataUrl ? (
              <div className="space-y-2">
                {model === 'liveportrait'
                  ? <video controls src={audioDataUrl} className="w-full max-h-[40vh] rounded-lg" />
                  : <Wave src={audioDataUrl} onLevel={(v) => portraitRef.current?.style.setProperty('--loud', v.toFixed(2))}><audio controls src={audioDataUrl} className="w-full" /></Wave>}
                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="text-[10px] text-ink-3 font-mono truncate" title={audioFile?.name || 'recorded audio'}>{audioFile?.name || 'recorded audio'}</span>
                  <button onClick={() => { setAudioFile(null); setAudioDataUrl('') }}
                    className="inline-flex min-h-[44px] items-center gap-1 text-[11px] font-semibold px-3 py-1 rounded-lg border border-accent-rose/40 hover:border-accent-rose bg-accent-rose/10 hover:bg-accent-rose/20 text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))] hover:text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))] transition-colors">
                    <SyncOutlined className="text-[9px]" /> Replace
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                <Upload.Dragger multiple={false} showUploadList={false}
                  accept={model === 'liveportrait' ? 'video/*' : 'audio/*,video/*'}
                  beforeUpload={handleAudio}
                  style={{ background: 'transparent', borderColor: 'transparent', padding: '12px 0' }}>
                  <UploadOutlined className="text-3xl text-accent mb-2" />
                  <p className="text-sm text-ink-2">
                    {model === 'liveportrait'
                      ? 'Drop driver video — the portrait will mimic its expressions'
                      : 'Drop audio or click to upload'}
                  </p>
                  <p className="text-[10px] text-ink-3 mt-1">
                    {model === 'liveportrait' ? 'mp4 / webm · short clip recommended' : 'mp3 / wav / m4a · max 60s'}
                  </p>
                </Upload.Dragger>
                {/* Mic record — only for audio-driven models. LivePortrait
                    wants a driver VIDEO, so no record option for it. The
                    block is wrapped in its own div with extra bottom padding
                    so the button doesn't visually crowd the next section's
                    heading on narrow viewports. */}
                {model !== 'liveportrait' && (
                  <div className="pt-1">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="flex-1 h-px bg-surface-2" />
                      <span className="text-[10px] uppercase tracking-wider text-ink-3 whitespace-nowrap">or speak now</span>
                      <div className="flex-1 h-px bg-surface-2" />
                    </div>
                    <AudioRecorder accentColor="#34d399" maxSeconds={60} compact
                      onComplete={(d) => { setAudioDataUrl(d); setAudioFile(null); setError(null) }} />
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Source portrait */}
          <div ref={portraitRef} className="mo-loud rounded-card border border-dashed border-line-strong hover:border-accent/40 transition-colors p-4 bg-surface-1 min-w-0">
            <p className="eyebrow text-[10px] mb-2">Portrait image</p>
            {portraitDataUrl ? (
              <div className="relative">
                <Result on={portraitDataUrl} how="focus"><img src={portraitDataUrl} alt="portrait" className="w-full max-h-72 object-contain rounded-lg" /></Result>
                <button onClick={() => { setPortraitFile(null); setPortraitDataUrl('') }}
                  className="absolute top-2 right-2 inline-flex min-h-[44px] items-center gap-1 text-[11px] font-semibold px-3 py-1 rounded-lg bg-bg/80 hover:bg-accent-rose text-ink-2 hover:text-ink-1 border border-line transition-colors">
                  <SyncOutlined className="text-[9px]" /> Replace
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                <Upload.Dragger multiple={false} showUploadList={false}
                  accept="image/*" beforeUpload={handlePortrait}
                  style={{ background: 'transparent', borderColor: 'transparent', padding: '20px 0' }}>
                  <UploadOutlined className="text-3xl text-accent mb-2" />
                  <p className="text-sm text-ink-2">Drop portrait or click to upload</p>
                  <p className="text-[10px] text-ink-3 mt-1">Single face, front-facing works best</p>
                </Upload.Dragger>
                <div className="flex items-center gap-2">
                  <div className="flex-1 h-px bg-surface-2" />
                  <span className="text-[10px] uppercase tracking-wider text-ink-3">or snap</span>
                  <div className="flex-1 h-px bg-surface-2" />
                </div>
                <CameraCapture accentColor="#22d3ee"
                  onSnap={(dataUrl) => { setPortraitDataUrl(dataUrl); setPortraitFile(null) }} />
              </div>
            )}
          </div>
        </section>

        <section className="mb-6 space-y-2">
          <label className="eyebrow text-[10px]">Lip-sync model</label>
          <div data-mo-tabs="frame" className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 [perspective:1200px]">
            {MODELS.map(m => (
              <ModelCard key={m.value} model={m} active={model === m.value}
                onSelect={() => setModel(m.value)} />
            ))}
          </div>
        </section>

        {/* Result */}
        <section className="rounded-card border border-line bg-surface-1 p-4 mb-6 min-w-0">
          <p className="eyebrow text-[10px] mb-2">Output</p>
          {job?.outputUrl ? (
            <>
              <Result on={job.outputUrl} how="letterbox"><video src={job.outputUrl} controls className="w-full max-h-96 rounded-lg" /></Result>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <Link to={`/ai/video/lipsync/${encodeURIComponent(job.jobId)}`} className="inline-flex min-h-[44px] items-center break-all text-xs text-ink-2 underline-offset-4 hover:underline">Job page</Link>
                <Button variant="success" size="large" icon={<DownloadOutlined />}
                  onClick={() => saveVideo(job.outputUrl, `${job.jobId}.mp4`).catch((e) => notice.error(e.message))}>
                  Download
                </Button>
              </div>
            </>
          ) : working ? (
            <div className="py-6 flex flex-col items-center gap-2">
              {job?.jobId ? (
                <WorkerWait working={job.status === 'processing'} sign={job.logs?.length} />
              ) : (
                <>
                  <div className="w-8 h-8 rounded-full border-2 border-accent-emerald/30 border-t-accent-emerald motion-safe:animate-spin" />
                  <p className="text-[color-mix(in_srgb,theme(colors.accent.emerald)_55%,rgb(var(--ink-1-c)))] text-sm font-semibold">Sending…</p>
                </>
              )}
              {job?.jobId && (
                <Link to={`/ai/video/lipsync/${encodeURIComponent(job.jobId)}`} className="inline-flex min-h-[44px] items-center text-xs text-ink-2 underline underline-offset-4">
                  Open the job page
                </Link>
              )}
              {Array.isArray(job?.logs) && job.logs.length > 0 && (
                <ul className="mt-3 w-full max-h-40 overflow-y-auto bg-bg/40 rounded-lg p-2 space-y-0.5">
                  {job.logs.slice(-10).map((l, i) => (
                    <li key={i} className="text-[10px] font-mono text-[color-mix(in_srgb,theme(colors.accent.emerald)_55%,rgb(var(--ink-1-c)))] break-all">{l.msg}</li>
                  ))}
                </ul>
              )}
            </div>
          ) : error ? (
            <Alert className="mo-unfold"
              type="error"
              showIcon
              title="Lip sync failed"
              description={error}
              action={
                <button onClick={generate} disabled={!audioDataUrl || !portraitDataUrl}
                  className="min-h-[44px] text-[11px] font-semibold px-3 py-1.5 rounded-lg border border-accent-emerald/40 bg-accent-emerald/10 text-[color-mix(in_srgb,theme(colors.accent.emerald)_55%,rgb(var(--ink-1-c)))] hover:bg-accent-emerald/20 inline-flex items-center gap-1">
                  <ReloadOutlined /> Retry
                </button>
              }
            />
          ) : (
            <p className="text-sm text-ink-3 text-center py-8">Result will appear here</p>
          )}
        </section>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-end gap-2">
          {(audioDataUrl || portraitDataUrl) && (
            <button onClick={reset}
              className="tap-44 px-4 text-sm text-ink-2 hover:text-ink-1 border border-line hover:border-line-strong rounded-lg transition-colors">
              Clear
            </button>
          )}
          <button onClick={generate}
            disabled={working || !audioDataUrl || !portraitDataUrl}
            className={`tap-44 luxe-btn luxe-btn-primary !min-h-[48px] ${
              working || !audioDataUrl || !portraitDataUrl
                ? 'opacity-50 cursor-not-allowed'
                : ''
            }`}>
            <ThunderboltOutlined />
            {working ? 'Working…' : 'Generate lip-sync'}
          </button>
        </div>

        {/* Library — every lipsync you've generated, with bulk delete. */}
        <StudioLibrary
          refreshKey={libraryRefresh}
          title="Your Lip Syncs"
          listFn={({ status, page, limit }) => listLipsyncJobs({ status, page, limit })}
          bulkFn={lipsyncBulkAction}
          getId={(it) => it.jobId}
          bulkAccent="emerald"
          renderCard={(it, { selectMode, checked, onToggleSelect, onDelete }) => (
            <LipsyncCard key={it.jobId} item={it}
              selectMode={selectMode} checked={checked}
              onToggleSelect={onToggleSelect} onDelete={onDelete} />
          )}
        />
      </div>
    </section>
  )
}

// Library card for a finished (or in-flight) lipsync job
function LipsyncCard({ item, selectMode, checked, onToggleSelect, onDelete }) {
  const url = item.outputUrl
  const handleClick = (e) => {
    if (selectMode) { e.preventDefault(); onToggleSelect?.() }
  }
  // Completed → open the mp4 in a new tab. In-flight / failed → land on the
  // detail page so the user can watch logs / read the failure / share the
  // URL while it's still rendering.
  const isActive = item.status !== 'completed'
  const href = isActive ? `/ai/video/lipsync/${encodeURIComponent(item.jobId)}` : (url || '#')
  const Linker = isActive ? Link : 'a'
  const linkerProps = isActive
    ? { to: href }
    : { href, target: '_blank', rel: 'noopener' }
  return (
    <div title={item.model} className={`group relative aspect-video rounded-lg overflow-hidden border transition-colors bg-surface-1/40 ${
      checked
        ? 'border-accent-emerald ring-2 ring-accent-emerald/40'
        : 'border-line hover:border-accent-emerald/50'
    }`}>
      <Linker {...linkerProps} onClick={handleClick} aria-label={selectMode ? 'Toggle selection' : url ? 'Open video' : 'Open job page'}
        className={`block w-full h-full ${selectMode ? 'cursor-pointer' : ''}`}>
        {url ? (
          <NearVideo src={url} muted playsInline preload="metadata"
            className={`w-full h-full object-cover ${selectMode && !checked ? 'opacity-60' : ''}`} />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-bg">
            <span className="text-xs uppercase tracking-wider text-ink-3 font-mono">
              {item.status === 'failed' ? 'failed' : item.status === 'processing' ? 'rendering' : 'queued'}
            </span>
          </div>
        )}
      </Linker>
      {selectMode && <SelectCheckbox checked={checked} onToggle={onToggleSelect} />}
      <div className="pointer-events-none absolute top-1.5 left-1.5 max-w-[calc(100%-5.75rem)] line-clamp-2 break-words px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider bg-bg/60 text-ink-1 border border-line">
        {item.model || 'lip'}
      </div>
      {item.status !== 'completed' && (
        <div className={`pointer-events-none absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded text-[9px] font-bold uppercase ${
          item.status === 'failed' ? 'bg-accent-rose/80 text-ink-1'
          : item.status === 'processing' ? 'bg-accent-cyan/80 text-ink-1'
          : 'bg-accent/80 text-accent-ink'
        }`}>{item.status}</div>
      )}
      {!selectMode && onDelete && (
        <button onClick={(e) => { e.preventDefault(); e.stopPropagation(); onDelete() }}
          title="Delete" aria-label="Delete"
          className="absolute bottom-1.5 right-1.5 w-11 h-11 sm:w-8 sm:h-8 flex items-center justify-center rounded-lg bg-bg/70 hover:bg-accent-rose text-ink-2 hover:text-ink-1 [@media(hover:hover)]:opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity">
          <DeleteOutlined className="text-xs" />
        </button>
      )}
    </div>
  )
}

// Flat model picker card
function ModelCard({ model: m, active, onSelect }) {
  return (
    <button type="button" aria-pressed={active} onClick={onSelect}
      className={`relative p-3 rounded-lg text-left border-2 transition-colors overflow-hidden group ${
        active
          ? 'border-accent/70 bg-accent/10'
          : 'border-line bg-surface-1 hover:border-line-strong hover:bg-surface-2'
      }`}>
      {active && (
        <span aria-hidden className="mo-pop absolute -top-2 -right-2 w-6 h-6 rounded-lg bg-accent flex items-center justify-center text-accent-ink z-10">
          <CheckOutlined className="text-[10px] font-bold" />
        </span>
      )}
      <div className="relative">
        <p className={`text-sm font-bold ${active ? 'text-ink-1' : 'text-ink-2'}`}>{m.label}</p>
        <p className={`text-[10px] mt-0.5 leading-snug ${active ? 'text-ink-2' : 'text-ink-3'}`}>{m.blurb}</p>
      </div>
    </button>
  )
}
