import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { UploadOutlined, ReloadOutlined, DownloadOutlined, SyncOutlined } from '@ant-design/icons'
import { notice } from '../lib/notice'
import { submitLipsync, getLipsyncStatus, fileToDataUrl, listLipsyncJobs, lipsyncBulkAction } from '../api/ai'
import StudioLibrary from '../components/StudioLibrary'
import AudioRecorder from '../components/AudioRecorder'
import CameraCapture from '../components/CameraCapture'
import useQueryState from '../hooks/useQueryState'
import { watchJob } from '../lib/jobWatcher'
import { plain } from '../lib/plainError'
import PcOff from '../components/ai/PcOff'
import { Button, WorkerPulse, WorkerWait } from '../components/ui'
import DropFile from '../components/aiVideo/DropFile'
import FilmTile from '../components/aiVideo/FilmTile'
import { JobLog } from '../components/aiVideo/JobParts'
import OrderLog from '../components/order/OrderLog'
import Lips from '../components/aiVideo/Lips'
import { plainLog } from '../components/aiVideo/logText'
import Monitor from '../components/aiVideo/Monitor'
import saveVideo from '../components/aiVideo/saveVideo'
import { Modal } from 'antd'
import { TOUCH } from '../components/aiVideo/touch'
import AmbientBackdrop from '../components/redesign/ui/AmbientBackdrop'
import { Result } from '../components/redesign/motion'
import { useLenis } from '../components/redesign/motion/SmoothScroll'
import Wave from '../components/redesign/motion/Wave'
import '../styles/video-studio.css'
import '../styles/picked.css'
import { followText } from '../components/effects/follow-text'

const MODELS = [
  { value: 'latentsync',   label: 'LatentSync 1.5', time: '1 to 3 min',  blurb: 'The sharpest mouth.' },
  { value: 'musetalk',     label: 'MuseTalk',       time: '30 to 60 s',  blurb: 'Twice as fast, with a slightly softer mouth.' },
  { value: 'liveportrait', label: 'LivePortrait',   blurb: 'Takes a video of a face instead of a voice. The portrait copies its expressions.' },
]

export default function LipSync() {
  const navigate = useNavigate()
  const lenis = useLenis()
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
  const [missing, setMissing] = useState('')
  const [shape, setShape] = useState('1:1')   // of the portrait: the monitor's mattes slide to it
  const pollTimer = useRef(null)
  const stageRef = useRef(null)
  const portraitRef = useRef(null) // lights up with the voice while it is played
  const [libraryRefresh, setLibraryRefresh] = useState(0)

  useEffect(() => () => { if (pollTimer.current) pollTimer.current() }, [])

  // both files travel as base64 in one 50 MB request
  const tooBig = (f) => f.size > 18 * 1024 * 1024 && (notice.error(`${f.name} is too large. Keep each file under 18 MB.`), true)
  // a dropped file is not limited by the picker's filter; some have no type at all
  const wrongKind = (f, kinds, say) => f.type && !kinds.some((k) => f.type.startsWith(k)) && (notice.error(say), true)
  const handleAudio = async (f) => {
    if (!f || tooBig(f)) return
    if (needsVideo ? wrongKind(f, ['video/'], 'Pick a video') : wrongKind(f, ['audio/', 'video/'], 'Pick a sound file')) return
    try { const d = await fileToDataUrl(f); setAudioFile(f); setAudioDataUrl(d); setError(null); setMissing('') }
    catch { notice.error('This file could not be read') }
  }
  const handlePortrait = async (f) => {
    if (!f || tooBig(f) || wrongKind(f, ['image/'], 'Pick a picture')) return
    try { const d = await fileToDataUrl(f); setPortraitFile(f); setPortraitDataUrl(d); setError(null); setMissing('') }
    catch { notice.error('This file could not be read') }
  }

  const startPolling = (jobId) => {
    if (pollTimer.current) pollTimer.current()
    // SSE-first via watchJob — falls back to the original 2s poll.
    // pollTimer now stores the watcher's stop() function.
    pollTimer.current = watchJob(jobId, {
      fetchStatus: async (how) => {
        const { data, error: err } = await getLipsyncStatus(jobId, how)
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
    if (!portraitDataUrl) { setMissing('First add a portrait.'); return }
    if (!audioDataUrl) { setMissing(needsVideo ? 'First add a video of a face.' : 'First add a voice.'); return }
    setMissing(''); setError(null); setJob(null); setWorking(true)
    // on a phone the button sits below the picture
    requestAnimationFrame(() => {
      const el = stageRef.current
      if (!el || el.getBoundingClientRect().top > 0) return
      if (lenis) lenis.scrollTo(el, { offset: -130 })
      else el.scrollIntoView()
    })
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
    setJob(null); setError(null); setMissing(''); setWorking(false)
    if (pollTimer.current) pollTimer.current()
  }

  // Both inputs go away and a running job is no longer watched, so ask first,
  // with the harmless answer in focus: a recording can not be brought back.
  const reset = () => {
    if (!audioDataUrl && !portraitDataUrl && !job) { doReset(); return }
    Modal.confirm({
      title: 'Start over?',
      content: working
        ? 'Both files go away and this page stops watching. The film is still made and appears in the list below.'
        : 'Both files and what is on the screen go away. Finished films stay in the list below.',
      okText: 'Start over',
      okButtonProps: { danger: true },
      cancelText: 'Keep',
      focusable: { autoFocusButton: 'cancel' },
      centered: true,
      onOk: doReset,
    })
  }

  const film = !working && job?.outputUrl
  const chosen = MODELS.find((m) => m.value === model)
  const last = job?.logs?.[job.logs.length - 1]

  return (
    <section className={`relative min-h-screen bg-bg text-ink-1 page-top pb-24 px-4 sm:px-6 overflow-x-clip ${TOUCH}`}>
      <AmbientBackdrop hues={["var(--cat-ai)", "var(--rose)"]} />
      <div className="relative max-w-6xl mx-auto min-w-0">
        <header className="mb-8">
          <h1 ref={followText} className="text-h1 text-ink-1">
            Make a portrait <span className="serif-accent text-grad">speak</span>
          </h1>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-x-10 gap-y-3">
            <p className="max-w-[52ch] text-[17px] leading-relaxed text-ink-2">
              Give it a face and a voice. The mouth follows every word.
            </p>
            <WorkerPulse source="lipsync" />
          </div>
        </header>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,6fr)] lg:gap-x-8">
          {/* The face: it lights up and its lips move with the voice, and the film takes its place */}
          <div ref={stageRef} className="min-w-0 scroll-mt-32">
            <div ref={portraitRef} className="mo-loud rounded-[30px]">
              <Monitor aspect={film || !portraitDataUrl ? '1:1' : shape} stage={1} marks={!film}
                left={film ? 'Done' : working ? 'Your film' : portraitDataUrl ? portraitFile?.name || 'Your picture' : 'No portrait yet'}
                right={film ? null : chosen?.label}
                media={film
                  ? <Result on={film} how="letterbox"><video src={film} controls playsInline /></Result>
                  : portraitDataUrl && (
                    <Result on={portraitDataUrl} how="focus">
                      <img src={portraitDataUrl} alt="Your portrait" onLoad={(e) => setShape(`${e.currentTarget.naturalWidth}:${e.currentTarget.naturalHeight}`)} />
                    </Result>
                  )}>
                {!film && !working && !portraitDataUrl && (
                  <DropFile accept="image/*" label="Portrait picture" onFile={handlePortrait} className="lip-drop">
                    <Lips className="text-[clamp(38px,11vw,64px)]" />
                    <span className="mt-5 text-xl font-semibold tracking-tight text-ink-1 [text-wrap:balance] sm:text-2xl">Drop a portrait, or choose one</span>
                    <span className="mt-1.5 text-[15px] text-ink-2">One face, looking at the camera</span>
                  </DropFile>
                )}
                {!film && !working && portraitDataUrl && (
                  <div className="mon-note items-end">
                    {audioDataUrl && !needsVideo ? <Lips again={audioDataUrl} className="min-w-0 text-[22px] sm:text-[30px]" /> : <span />}
                    <Button size="large" className="shrink-0" icon={<SyncOutlined />} onClick={() => { setPortraitFile(null); setPortraitDataUrl('') }}>Replace</Button>
                  </div>
                )}
                {working && (
                  <div className="mon-over mon-dim text-center" role="status">
                    <div className="w-full max-w-md space-y-3">
                      {job?.jobId
                        ? <WorkerWait source="lipsync" working={job.status === 'processing'} sign={job.logs?.length} />
                        : <p className="text-lg font-semibold text-ink-1">Sending both files</p>}
                      {last && <p className="line-clamp-3 break-words text-[15px] leading-relaxed text-ink-1">{plainLog(last.msg)}</p>}
                    </div>
                  </div>
                )}
              </Monitor>
            </div>

            {!film && !working && !portraitDataUrl && (
              <div className="mt-4">
                <CameraCapture accentColor="#22d3ee"
                  onSnap={(dataUrl) => { setPortraitDataUrl(dataUrl); setPortraitFile(null); setMissing('') }} />
              </div>
            )}
            {job?.jobId && (film || working) && (
              <div className="mt-4 flex flex-wrap gap-2">
                {film && (
                  <Button variant="primary" size="large" icon={<DownloadOutlined />}
                    onClick={() => saveVideo(film, `${job.jobId}.mp4`).catch((e) => notice.error(e.message))}>
                    Save MP4
                  </Button>
                )}
                <Button size="large" onClick={() => navigate(`/ai/video/lipsync/${encodeURIComponent(job.jobId)}`)}>Job page</Button>
                {film && <Button size="large" onClick={() => setJob(null)}>Back to the portrait</Button>}
              </div>
            )}
          </div>

          <section aria-label="Voice and model" className="vs-panel min-w-0 lg:self-start">
            <div className="vs-part">
              <h2 className="mb-4 text-xl font-semibold text-ink-1">{needsVideo ? 'The face to copy' : 'The voice'}</h2>
              {audioDataUrl ? (
                <>
                  {needsVideo
                    ? <video controls playsInline src={audioDataUrl} className="w-full max-h-[40vh] rounded-2xl bg-black" />
                    : <Wave src={audioDataUrl} onLevel={(v) => portraitRef.current?.style.setProperty('--loud', v.toFixed(2))}><audio controls src={audioDataUrl} className="w-full" /></Wave>}
                  <div className="mt-3 flex items-center justify-between gap-3">
                    <span className="min-w-0 truncate text-sm text-ink-2" title={audioFile?.name}>{audioFile?.name || 'Your recording'}</span>
                    <Button size="large" className="shrink-0" icon={<SyncOutlined />} onClick={() => { setAudioFile(null); setAudioDataUrl('') }}>Replace</Button>
                  </div>
                </>
              ) : (
                <div className="space-y-3">
                  <DropFile accept={needsVideo ? 'video/*' : 'audio/*,video/*'} label={needsVideo ? 'Video of a face' : 'Voice file'} onFile={handleAudio}
                    className="vs-drop w-full !min-h-[148px] !rounded-[22px] !p-5">
                    <UploadOutlined className="text-2xl text-accent" />
                    <span className="mt-2 text-lg font-semibold text-ink-1">{needsVideo ? 'Drop a video, or choose one' : 'Drop a recording, or choose one'}</span>
                    <span className="mt-0.5 text-sm text-ink-2">{needsVideo ? 'MP4 or WebM, a short clip works best' : 'MP3, WAV or M4A, up to 60 seconds'}</span>
                  </DropFile>
                  {/* LivePortrait wants a video, so there is nothing to record for it */}
                  {!needsVideo && (
                    <AudioRecorder accentColor="#34d399" maxSeconds={60} compact
                      onComplete={(d) => { setAudioDataUrl(d); setAudioFile(null); setError(null); setMissing('') }} />
                  )}
                </div>
              )}
            </div>

            <div className="vs-part">
              <h2 className="mb-4 text-xl font-semibold text-ink-1">The model</h2>
              <div data-mo-tabs role="group" aria-label="Model" className="grid grid-cols-1 gap-2.5">
                {MODELS.map((m) => (
                  <button key={m.value} type="button" aria-pressed={model === m.value} onClick={() => setModel(m.value)} className="vs-pick picked-glass">
                    <span className="flex items-baseline justify-between gap-3">
                      <span className="text-base font-semibold text-ink-1">{m.label}</span>
                      {m.time && <span className="shrink-0 text-sm tabular-nums text-ink-1">{m.time}</span>}
                    </span>
                    <span className="mt-0.5 text-sm leading-snug text-ink-2">{m.blurb}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="vs-part space-y-3">
              {error && !working && (
                <div role="alert" className="mo-unfold rounded-[22px] bg-accent-rose/10 p-5">
                  <p className="text-base font-semibold text-ink-1">That did not work</p>
                  <p className="mt-1 break-words text-[15px] leading-relaxed text-ink-1">{plain(error)}</p>
                  <Button size="large" className="mt-3" icon={<ReloadOutlined />} onClick={generate}>Try again</Button>
                </div>
              )}
              {missing && <p role="status" className="text-[15px] font-semibold text-accent">{missing}</p>}
              <Button variant="primary" className="vs-go w-full" loading={working} onClick={generate}>
                {working ? 'Working' : 'Make it speak'}
              </Button>
              {!working && <PcOff source="lipsync" />}
              {(audioDataUrl || portraitDataUrl || job) && <Button size="large" variant="subtle" className="w-full" onClick={reset}>Start over</Button>}
            </div>
          </section>
        </div>

        {job?.jobId && <OrderLog className="mt-8" queue="lipsync" job={job.jobId} state={job.status} />}
        {job?.logs?.length > 0 && <div className="mt-8"><JobLog logs={job.logs} live={working} /></div>}

        <div className="mt-16">
          <StudioLibrary
            refreshKey={libraryRefresh}
            title="Talking portraits"
            large
            listFn={({ status, page, limit }) => listLipsyncJobs({ status, page, limit })}
            bulkFn={lipsyncBulkAction}
            getId={(it) => it.jobId}
            renderCard={(it, act) => <LipsyncCard key={it.jobId} item={it} {...act} />}
          />
        </div>
      </div>
    </section>
  )
}

const STATE = { queued: ['In line', 'var(--cat-ai)'], processing: ['Rendering', 'var(--cat-eng)'], failed: ['Failed', 'var(--rose)'] }

function LipsyncCard({ item, ...act }) {
  const name = MODELS.find((m) => m.value === item.model)?.label || item.model || 'Lip sync'
  const when = item.createdAt ? new Date(item.createdAt) : null
  const [word, hue] = STATE[item.status] || [item.status]
  return (
    <FilmTile film={item.outputUrl} to={`/ai/video/lipsync/${encodeURIComponent(item.jobId)}`}
      title={name} facts={when && !Number.isNaN(when.getTime()) ? when.toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' }) : ''}
      word={word} hue={hue} note={item.error ? plainLog(item.error) : ''}
      saveAs={`${item.jobId}.mp4`} {...act} />
  )
}
