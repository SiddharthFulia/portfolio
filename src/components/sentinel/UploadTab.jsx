// Upload mode: drag a video in → it plays at once from the disk while it goes
// up in 4MB chunks → start processing → both pictures side by side (original
// left, worker-annotated feed right) → recording summary with a replay link. Public lane — no vault needed, the BE
// forces faces off for public sessions anyway (contract §3).

import { useEffect, useRef, useState } from 'react'
import { Upload } from 'antd'
import {
  UploadOutlined, PlayCircleOutlined, StopOutlined, ReloadOutlined, VideoCameraOutlined,
} from '@ant-design/icons'
import { Button, WorkerPulse } from '../ui'
import LuxeLoader from '../loaders/LuxeLoader'
import { notice } from '../../lib/notice'
import { createSentinelSocket, createCanvasFeed } from '../../lib/sentinel'
import { createSession, startSession, stopSession, uploadChunk } from './api'
import { Bench, Stage } from '../vision/Stage'
import { Fill, Roll } from '../redesign/motion'
import Watching from './Watching'
import { Finished, Pair } from './Views'

const CHUNK_SIZE = 4 * 1024 * 1024
const MAX_BYTES = 2 * 1024 ** 3   // the server stops there too

const isVideoFile = (f) => f.type?.startsWith('video/') || /\.(mp4|webm|mov|mkv|avi)$/i.test(f.name || '')

const fmtBytes = (n) => {
  if (!n) return '—'
  const mb = n / (1024 * 1024)
  return mb < 1024 ? `${mb.toFixed(1)} MB` : `${(mb / 1024).toFixed(2)} GB`
}

export default function UploadTab({ preset, budgetMs, detect, custom, faces, workerOnline, feed, onSessionActive, onWorkerStatus, settings, stats }) {
  // idle → uploading → assembled → starting → processing → saving → done
  const [phase, setPhase] = useState('idle')
  const [file, setFile] = useState(null)
  const [progress, setProgress] = useState(0)
  const [videoUrl, setVideoUrl] = useState(null)
  const [local, setLocal] = useState(null)       // the picked file, playable before it is up
  const [unplayable, setUnplayable] = useState(false)
  const [over, setOver] = useState(false)        // a file hangs over the picture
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

  useEffect(() => () => { if (local) URL.revokeObjectURL(local) }, [local])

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
      notice.error('That file is not a video. Try an mp4, webm or mov.')
      return
    }
    if (f.size > MAX_BYTES) {
      notice.error(`That video is ${fmtBytes(f.size)}. One video can be up to 2 GB.`)
      return
    }
    const run = ++runRef.current
    setFile(f)
    setLocal(URL.createObjectURL(f))
    setUnplayable(false)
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
      setLocal(null)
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
            notice.error('The live connection dropped. Your recording is still being saved.')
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
    setLocal(null)
    setVideoUrl(null)
    setEndInfo(null)
    setProgress(0)
    feed.reset()
    setPhase('idle')
  }

  const drop = {
    onDragOver: (e) => { e.preventDefault(); setOver(true) },
    onDragLeave: (e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOver(false) },
    onDrop: (e) => { e.preventDefault(); setOver(false); const f = e.dataTransfer.files?.[0]; if (f) handleFile(f) },
  }

  if (phase === 'idle') {
    return (
      <Bench
        wide
        panel={settings()}
        stage={
          <Stage ratio='16 / 10' className='film' data-over={over || undefined} {...drop} dock={
            <>
              <Upload accept='video/*' multiple={false} showUploadList={false} beforeUpload={(f) => { handleFile(f); return false }}>
                <Button variant='primary' size='large' icon={<UploadOutlined />}>Choose a video</Button>
              </Upload>
              <span className='hidden text-[15px] text-ink-2 sm:inline'>or drop one on the picture</span>
              <WorkerPulse source='sentinel' className='wp-wrap sm:ml-auto' labels={{
                online: 'My PC is on. Ready for your video.',
                offline: "My PC is off. Upload now, start when it's back.",
              }} />
            </>
          }>
            <Watching custom={custom} preset={preset}>
              {over && <div className='film-drop'>Let go to use this video</div>}
            </Watching>
          </Stage>
        }
      />
    )
  }

  if (phase === 'uploading' || phase === 'assembled') {
    return (
      <Bench
        wide
        panel={settings(true)}
        stage={
          <Stage ratio='16 / 10' className='film' dock={phase === 'uploading' ? (
            <>
              <Button size='large' onClick={resetAll}>Cancel upload</Button>
              <p className='text-[15px] text-ink-2'>Uploading, <b className='font-semibold tabular-nums text-ink-1'><Roll quiet value={progress} />%</b> of {fmtBytes(file?.size)}</p>
            </>
          ) : (
            <>
              <Button variant='primary' size='large' onClick={start} disabled={!workerOnline} icon={<PlayCircleOutlined />}>Start processing</Button>
              <Button size='large' onClick={resetAll} icon={<ReloadOutlined />}>Pick another video</Button>
              <WorkerPulse source='sentinel' className='wp-wrap sm:ml-auto' labels={{
                online: 'My PC is on. Ready to watch it.',
                offline: "My PC is off. Your video is saved, the button unlocks when it's back.",
              }} />
            </>
          )}>
            {unplayable
              ? <div className='sight-fill grid place-items-center'><VideoCameraOutlined aria-hidden className='text-[44px] text-white/50' /></div>
              : <video src={local} muted autoPlay loop playsInline className='object-contain' onError={() => setUnplayable(true)} aria-label='Your video' />}
            <p className='sight-note max-w-[70%] truncate' title={file?.name}>{file?.name}</p>
            {phase === 'uploading' && <div className='film-progress'><Fill pct={progress} /></div>}
          </Stage>
        }
      />
    )
  }

  if (phase === 'done' && endInfo) {
    return (
      <div className='space-y-4 lg:space-y-5'>
        <Finished info={endInfo} picture={videoUrl && <video src={videoUrl} controls muted playsInline preload='metadata' aria-label='Your video' />}>
          <Button size='large' onClick={resetAll} icon={<ReloadOutlined />}>Watch another video</Button>
        </Finished>
        {stats(true)}
      </div>
    )
  }

  return (
    <div className='space-y-4 lg:space-y-5'>
      <Pair
        leftName='Your video'
        rightName='What my graphics card sees'
        left={<video src={videoUrl} controls muted autoPlay playsInline />}
        right={
          <>
            <canvas ref={canvasRef} width={640} height={360} />
            {phase === 'starting' && (
              <div className='sight-fill grid place-items-center bg-black/40'>
                <LuxeLoader variant='reactor' size='md' label='Waking my PC' />
              </div>
            )}
          </>
        }
        dock={phase === 'saving' ? (
          <>
            <span className='inline-flex items-center gap-2.5 text-[15px] text-ink-2'>
              <LuxeLoader variant='generic' size='sm' /> Saving. It will also be under Recordings.
            </span>
            <Button size='large' onClick={resetAll} icon={<ReloadOutlined />} className='sm:ml-auto'>Don&apos;t wait</Button>
          </>
        ) : (
          <>
            <Button variant='danger' size='large' onClick={stop} icon={<StopOutlined />}>Stop and save</Button>
            <span className='min-w-0 truncate text-[15px] text-ink-2' title={file?.name}>{file?.name}</span>
            <WorkerPulse source='sentinel' busy={phase === 'processing'} className='sm:ml-auto' />
          </>
        )}
      />
      {stats()}
    </div>
  )
}
