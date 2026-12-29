// Upload mode: drag a video in → 4MB chunked upload → start processing →
// split view (original left, worker-annotated feed right) → recording
// summary with a replay link. Public lane — no vault needed, the BE
// forces faces off for public sessions anyway (contract §3).

import { useEffect, useRef, useState } from 'react'
import { Upload, Progress } from 'antd'
import {
  InboxOutlined, PlayCircleOutlined, StopOutlined, ReloadOutlined,
  CheckCircleOutlined, VideoCameraOutlined,
} from '@ant-design/icons'
import { Link } from 'react-router-dom'
import { Button, WorkerPanel, WorkerPulse } from '../ui'
import LuxeLoader from '../loaders/LuxeLoader'
import { notice } from '../../lib/notice'
import { createSentinelSocket, createCanvasFeed } from '../../lib/sentinel'
import { createSession, startSession, stopSession, uploadChunk } from './api'
import { fmtDuration, fmtPts } from './constants'
import { Roll } from '../redesign/motion'

const CHUNK_SIZE = 4 * 1024 * 1024

const isVideoFile = (f) => f.type?.startsWith('video/') || /\.(mp4|webm|mov|mkv|avi)$/i.test(f.name || '')

const fmtBytes = (n) => {
  if (!n) return '—'
  const mb = n / (1024 * 1024)
  return mb < 1024 ? `${mb.toFixed(1)} MB` : `${(mb / 1024).toFixed(2)} GB`
}

export default function UploadTab({ preset, budgetMs, detect, custom, faces, workerOnline, feed, onSessionActive, onWorkerStatus }) {
  // idle → uploading → assembled → starting → processing → saving → done
  const [phase, setPhase] = useState('idle')
  const [file, setFile] = useState(null)
  const [progress, setProgress] = useState(0)
  const [videoUrl, setVideoUrl] = useState(null)
  const [endInfo, setEndInfo] = useState(null)

  const sessionIdRef = useRef(null)
  const sockRef = useRef(null)
  const canvasRef = useRef(null)
  const canvasFeedRef = useRef(null)
  const runRef = useRef(0)           // bumps on cancel / leave so an upload loop stops
  const lostRef = useRef(false)      // one "connection lost" notice per drop
  const phaseRef = useRef('idle')
  phaseRef.current = phase

  const active = phase === 'starting' || phase === 'processing' || phase === 'saving'
  useEffect(() => { onSessionActive(active) }, [active, onSessionActive])

  const teardownSocket = () => {
    sockRef.current?.close()
    sockRef.current = null
    canvasFeedRef.current?.destroy()
    canvasFeedRef.current = null
  }

  // Leaving the tab mid-session: tell the worker to stop so it finalises
  // the recording instead of streaming into the void.
  useEffect(() => () => {
    runRef.current++
    if (sessionIdRef.current && ['starting', 'processing'].includes(phaseRef.current)) {
      stopSession(sessionIdRef.current).catch(() => {})
    }
    teardownSocket()
  }, [])

  const handleFile = async (f) => {
    if (!isVideoFile(f)) {
      notice.error('That file is not a video — drop an mp4 / webm / mov.')
      return
    }
    const run = ++runRef.current
    setFile(f)
    setPhase('uploading')
    setProgress(0)
    setEndInfo(null)
    try {
      const { sessionId } = await createSession({ mode: 'upload', preset, budgetMs, detect })
      if (run !== runRef.current) return
      if (!sessionId) throw new Error('No session id returned')
      sessionIdRef.current = sessionId

      const total = Math.max(1, Math.ceil(f.size / CHUNK_SIZE))
      for (let i = 0; i < total; i++) {
        const slice = f.slice(i * CHUNK_SIZE, Math.min((i + 1) * CHUNK_SIZE, f.size))
        const res = await uploadChunk(sessionId, slice, i, total, f.name)
        if (run !== runRef.current) return
        setProgress(Math.round(((i + 1) / total) * 100))
        if (res?.assembled) {
          setVideoUrl(res.videoUrl)
          setPhase('assembled')
          return
        }
      }
      // The last chunk should have flipped `assembled` — if the BE never
      // confirmed assembly, surface it instead of a silent dead-end.
      throw new Error('Upload finished but the server never assembled the file')
    } catch (e) {
      if (run !== runRef.current) return
      notice.error(e.message || 'Upload failed')
      setPhase('idle')
      setFile(null)
      sessionIdRef.current = null
    }
  }

  const start = async () => {
    const sid = sessionIdRef.current
    if (!sid) return
    feed.reset()
    setPhase('starting')
    try {
      sockRef.current = createSentinelSocket({
        sid,
        role: 'client',
        onEvent: (msg) => {
          if (!msg) return
          lostRef.current = false
          if (msg.t === 'log' || msg.t === 'progress') { feed.ingest(msg); return }
          if (msg.t === 'worker_status') { onWorkerStatus(!!msg.online); return }
          if (msg.t === 'ready') { setPhase('processing'); return }
          if (msg.t === 'event') { feed.ingest(msg); return }
          if (msg.t === 'end') {
            setEndInfo({ recording: msg.recording, dbId: msg.dbId })
            setPhase('done')
            teardownSocket()
            return
          }
          if (msg.t === 'error') {
            notice.error(msg.message || 'The worker hit an error')
            setPhase('assembled')
            teardownSocket()
          }
        },
        onFrame: (_header, buf) => { canvasFeedRef.current?.drawJpeg(buf) },
        onStatus: (s) => onWorkerStatus(typeof s === 'boolean' ? s : !!s?.online),
        onClose: () => {
          if (['starting', 'processing', 'saving'].includes(phaseRef.current) && !lostRef.current) {
            lostRef.current = true
            notice.error('Lost the live connection — the recording still finalises server-side.')
          }
        },
      })
      // Contract §3: custom rides the start body — empty labels +
      // everything:false is the explicit "unused" shape.
      await startSession(sid, {
        faces,
        custom: { labels: custom?.labels || [], everything: !!custom?.everything },
      })
    } catch (e) {
      notice.error(e.message || 'Could not start processing')
      setPhase('assembled')
      teardownSocket()
    }
  }

  // The annotated canvas mounts with the split view — bind the feed then.
  useEffect(() => {
    if ((phase === 'starting' || phase === 'processing' || phase === 'saving') && canvasRef.current && !canvasFeedRef.current) {
      canvasFeedRef.current = createCanvasFeed(canvasRef.current)
    }
  }, [phase])

  const stop = async () => {
    setPhase('saving')
    try {
      await stopSession(sessionIdRef.current)
    } catch (e) {
      notice.error(e.message || 'Stop failed')
      setPhase('processing')
    }
  }

  const resetAll = () => {
    runRef.current++
    teardownSocket()
    sessionIdRef.current = null
    setFile(null)
    setVideoUrl(null)
    setEndInfo(null)
    setProgress(0)
    feed.reset()
    setPhase('idle')
  }

  if (phase === 'idle') {
    return (
      <Upload.Dragger
        accept='video/*'
        multiple={false}
        showUploadList={false}
        beforeUpload={(f) => { handleFile(f); return false }}
        className='!bg-transparent'>
        <div className='py-10 px-4'>
          <InboxOutlined className='text-4xl text-accent mb-3' aria-hidden />
          <p className='text-base font-semibold text-ink-1'>Drop a video here, or tap to browse</p>
          <p className='text-xs text-ink-3 mt-1.5'>
            Uploads in 4MB chunks · the GPU decodes + annotates it live · everything becomes a replayable recording
          </p>
          <WorkerPulse source='sentinel' className='wp-wrap mt-4' labels={{
            online: '5090 online. Ready for your video.',
            offline: "5090 offline. You can upload now and start when it's back.",
          }} />
        </div>
      </Upload.Dragger>
    )
  }

  return (
    <div className='space-y-4'>
      <div className='glass-surface rounded-card p-4 flex flex-wrap items-center gap-x-4 gap-y-2'>
        <VideoCameraOutlined aria-hidden className='text-accent' />
        <span className='text-sm font-mono text-ink-1 truncate max-w-full sm:max-w-[24rem]' title={file?.name}>{file?.name}</span>
        <span className='text-[11px] font-mono text-ink-3 tabular-nums'>{fmtBytes(file?.size)}</span>
        {phase === 'done' && (
          <span className='mo-pop text-[11px] font-mono text-ink-2 inline-flex items-center gap-1'>
            <CheckCircleOutlined aria-hidden /> processed
          </span>
        )}
      </div>

      {phase === 'uploading' && (
        <div className='glass-surface rounded-card p-5'>
          <p className='text-[11px] uppercase tracking-wider text-ink-2 mb-2'>Uploading · <Roll quiet value={progress} />%</p>
          <Progress
            percent={progress}
            showInfo={false}
            strokeColor='var(--accent)'
            trailColor='rgb(var(--surface-2-c))'
          />
          <Button onClick={resetAll} className='mt-3 min-h-[44px]'>Cancel upload</Button>
        </div>
      )}

      {phase === 'assembled' && (
        <div className='mo-unfold glass-surface rounded-card p-5 space-y-5'>
          <WorkerPanel source='sentinel'
            online='Your upload is ready. It decodes the video and streams it back with the detections drawn in.'
            offline="Your upload is saved. The button unlocks when the 5090 is back, no need to reload." />
          <div className='flex flex-wrap items-center gap-3'>
            <Button
              variant='primary'
              onClick={start}
              disabled={!workerOnline}
              icon={<PlayCircleOutlined />}
              className='min-h-[44px] disabled:!opacity-40'>
              Start processing
            </Button>
            <Button onClick={resetAll} icon={<ReloadOutlined />} className='min-h-[44px]'>Pick another video</Button>
          </div>
        </div>
      )}

      {(phase === 'starting' || phase === 'processing' || phase === 'saving') && (
        <div className='space-y-4'>
          <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
            <figure className='glass-surface rounded-card p-3'>
              <figcaption className='text-[10px] uppercase tracking-wider text-ink-3 font-mono mb-2'>Original</figcaption>
              <video
                src={videoUrl}
                controls
                muted
                autoPlay
                playsInline
                className='w-full rounded-lg bg-black/40'
              />
            </figure>
            <figure className='glass-surface rounded-card p-3'>
              <figcaption className='text-[10px] uppercase tracking-wider text-ink-3 font-mono mb-2'>GPU annotated</figcaption>
              <div className='relative'>
                <canvas ref={canvasRef} className='w-full rounded-lg bg-black/40 aspect-video' />
                {phase === 'starting' && (
                  <div className='absolute inset-0 flex items-center justify-center'>
                    <LuxeLoader variant='reactor' size='md' label='Waking the 5090…' />
                  </div>
                )}
              </div>
            </figure>
          </div>

          <div className='flex flex-wrap items-center gap-3'>
            {phase === 'saving' ? (
              <>
                <span className='inline-flex items-center gap-2 text-sm text-ink-2'>
                  <LuxeLoader variant='generic' size='sm' /> Saving recording… it will also show up in Recordings.
                </span>
                <Button onClick={resetAll} icon={<ReloadOutlined />} className='min-h-[44px]'>Don&apos;t wait</Button>
              </>
            ) : (
              <Button variant='danger' onClick={stop} icon={<StopOutlined />} className='min-h-[44px]'>
                Stop
              </Button>
            )}
          </div>
        </div>
      )}

      {phase === 'done' && endInfo && (
        <div className='mo-unfold glass-surface rounded-card p-5 space-y-3'>
          <p className='text-[10px] uppercase tracking-wider text-ink-2 font-mono inline-flex items-center gap-1.5'>
            <CheckCircleOutlined aria-hidden /> Recording saved
          </p>
          <div className='flex flex-wrap gap-x-5 gap-y-1.5 text-[11px] font-mono text-ink-2 tabular-nums'>
            <span>{fmtDuration(endInfo.recording?.duration_s)}</span>
            <span>{endInfo.recording?.frames ?? '—'} frames</span>
            <span>peak {endInfo.recording?.peak_people ?? 0} people</span>
            <span>{endInfo.recording?.alertCount ?? 0} alerts</span>
          </div>
          {feed.alerts.length > 0 && (
            <p className='text-[11px] text-ink-3'>First alert at {fmtPts(feed.alerts[feed.alerts.length - 1]?.pts)}.</p>
          )}
          <div className='flex flex-wrap items-center gap-3'>
            {endInfo.dbId && (
              <Link to={`/ai/vision/sentinel/r/${endInfo.dbId}`}>
                <Button variant='primary' icon={<PlayCircleOutlined />} className='min-h-[44px]'>Open replay</Button>
              </Link>
            )}
            <Button onClick={resetAll} icon={<ReloadOutlined />} className='min-h-[44px]'>Process another video</Button>
          </div>
        </div>
      )}
    </div>
  )
}
