// Live camera mode — the whole tab is Vault-gated (contract §12): the
// camera upstream socket itself requires the vault JWT at upgrade time,
// so a public lock screen here isn't cosmetic, it mirrors the BE rule.
//
// Flow: unlock → camera permission → session + two sockets (camera
// upstream with the JWT, client downstream for events/frames) → encoder
// pushes H.264/JPEG frames up, boxes stream back as JSON and get drawn
// on a canvas over the local preview; the worker's annotated feed runs
// beside it as ground truth.

import { useCallback, useEffect, useRef, useState } from 'react'
import { LockOutlined, VideoCameraOutlined, StopOutlined, ReloadOutlined } from '@ant-design/icons'
import { Button, WorkerPulse } from '../ui'
import LuxeLoader from '../loaders/LuxeLoader'
import { notice } from '../../lib/notice'
import { useVault } from '../../contexts/VaultContext'
import { createSentinelSocket, createCameraEncoder, createCanvasFeed } from '../../lib/sentinel'
import { createSession, startSession, stopSession } from './api'
import { CUSTOM_ACCENT } from './constants'
import { Bench, Stage } from '../vision/Stage'
import CameraPermission from '../vision/CameraPermission'
import Watching from './Watching'
import { Finished, Pair } from './Views'

// Contract §2: the camera loop must drop frames rather than queue when
// the upstream socket backs up past 1MB.
const CAMERA_BACKPRESSURE_BYTES = 1024 * 1024

export default function LiveTab({ preset, budgetMs, detect, custom, faces, workerOnline, feed, onSessionActive, onWorkerStatus, settings, stats }) {
  const { isUnlocked, token, requireUnlock } = useVault()

  // permission → starting → live → saving → done
  const [phase, setPhase] = useState('permission')
  const [endInfo, setEndInfo] = useState(null)
  const [latency, setLatency] = useState(null)
  const [encoderMode, setEncoderMode] = useState(null)
  const [cameraError, setCameraError] = useState(null)

  const streamRef = useRef(null)
  const sessionIdRef = useRef(null)
  const camSockRef = useRef(null)
  const clientSockRef = useRef(null)
  const encoderRef = useRef(null)
  const previewVideoRef = useRef(null)
  const overlayCanvasRef = useRef(null)
  const annotatedCanvasRef = useRef(null)
  const canvasFeedRef = useRef(null)
  const lostRef = useRef(false)      // one "connection lost" notice per drop
  const aliveRef = useRef(true)
  const phaseRef = useRef('permission')
  phaseRef.current = phase

  const active = phase === 'starting' || phase === 'live' || phase === 'saving'
  useEffect(() => { onSessionActive(active) }, [active, onSessionActive])

  const releaseHardware = useCallback(() => {
    encoderRef.current?.stop()
    encoderRef.current = null
    streamRef.current?.getTracks().forEach(t => t.stop())
    streamRef.current = null
    camSockRef.current?.close()
    camSockRef.current = null
    clientSockRef.current?.close()
    clientSockRef.current = null
    canvasFeedRef.current?.destroy()
    canvasFeedRef.current = null
  }, [])

  useEffect(() => {
    aliveRef.current = true
    return () => {
      aliveRef.current = false
      if (sessionIdRef.current && ['starting', 'live'].includes(phaseRef.current)) {
        stopSession(sessionIdRef.current).catch(() => {})
      }
      releaseHardware()
    }
  }, [releaseHardware])

  // Boxes arrive in source-frame coordinates — rescale to the rendered
  // element size so they hug the people regardless of CSS layout.
  const drawOverlay = useCallback((ev) => {
    const video = previewVideoRef.current
    const canvas = overlayCanvasRef.current
    if (!video || !canvas || !video.videoWidth) return
    const w = video.clientWidth
    const h = video.clientHeight
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h }
    // Boxes may be expressed in processed-frame dims (ev.w/ev.h, see B4's
    // REQUESTS entry) — fall back to the camera's native dims otherwise.
    const sx = w / (ev.w || video.videoWidth)
    const sy = h / (ev.h || video.videoHeight)
    const ctx = canvas.getContext('2d')
    ctx.clearRect(0, 0, w, h)
    ctx.font = 'bold 11px monospace'
    ctx.lineWidth = 2

    for (const t of ev.people?.tracks || []) {
      const [x1, y1, x2, y2] = t.box || []
      if (x2 == null) continue
      ctx.strokeStyle = '#f59e0b'
      ctx.strokeRect(x1 * sx, y1 * sy, (x2 - x1) * sx, (y2 - y1) * sy)
      ctx.fillStyle = '#f59e0b'
      ctx.fillText(`#${t.id}`, x1 * sx + 3, y1 * sy + 12)
      if (t.name) {
        ctx.fillStyle = '#fb7185'
        ctx.fillText(t.name, x1 * sx + 3, y1 * sy + 25)
      }
    }
    for (const f of ev.faces || []) {
      const [x1, y1, x2] = f.box || []
      if (x2 == null || !f.name) continue
      ctx.fillStyle = '#fb7185'
      ctx.fillText(f.name, x1 * sx + 3, Math.max(12, y1 * sy - 4))
    }
    for (const a of ev.alerts || []) {
      const [x1, y1, x2, y2] = a.box || []
      if (x2 == null) continue
      ctx.strokeStyle = '#ef4444'
      ctx.strokeRect(x1 * sx, y1 * sy, (x2 - x1) * sx, (y2 - y1) * sy)
      ctx.fillStyle = '#ef4444'
      ctx.fillText(`${a.type} ${Math.round((a.conf || 0) * 100)}%`, x1 * sx + 3, y1 * sy + 12)
    }
    for (const c of ev.custom || []) {
      const [x1, y1, x2, y2] = c.box || []
      if (x2 == null) continue
      ctx.strokeStyle = CUSTOM_ACCENT
      ctx.strokeRect(x1 * sx, y1 * sy, (x2 - x1) * sx, (y2 - y1) * sy)
      ctx.fillStyle = CUSTOM_ACCENT
      ctx.fillText(`${c.label || 'object'} ${Math.round((c.conf || 0) * 100)}%`, x1 * sx + 3, y1 * sy + 12)
    }
  }, [])

  const startCamera = async () => {
    setPhase('starting')
    setCameraError(null)
    setEndInfo(null)
    feed.reset()
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 1280, height: 720 } })
      // Left the tab while the permission prompt was open: switch the camera off.
      if (!aliveRef.current) { stream.getTracks().forEach(t => t.stop()); return }
      streamRef.current = stream

      const { sessionId } = await createSession({ mode: 'live', preset, budgetMs, detect })
      if (!sessionId) throw new Error('No session id returned')
      if (!aliveRef.current) return
      sessionIdRef.current = sessionId

      camSockRef.current = createSentinelSocket({
        sid: sessionId,
        role: 'camera',
        vaultJwt: token,
        onClose: () => {
          if (phaseRef.current === 'live' && !lostRef.current) {
            lostRef.current = true
            notice.error('The camera link dropped. Reconnecting.')
          }
        },
      })

      clientSockRef.current = createSentinelSocket({
        sid: sessionId,
        role: 'client',
        onEvent: (msg) => {
          if (!msg) return
          lostRef.current = false
          if (msg.t === 'log' || msg.t === 'progress') { feed.ingest(msg); return }
          if (msg.t === 'worker_status') { onWorkerStatus(!!msg.online); return }
          if (msg.t === 'ready') {
            encoderRef.current?.start()
            setEncoderMode(encoderRef.current?.mode || null)
            setPhase('live')
            return
          }
          if (msg.t === 'event') {
            setLatency(msg.latencyMs ?? null)
            feed.ingest(msg)
            drawOverlay(msg)
            return
          }
          if (msg.t === 'end') {
            setEndInfo({ recording: msg.recording, dbId: msg.dbId })
            setPhase('done')
            releaseHardware()
            return
          }
          if (msg.t === 'error') {
            notice.error(msg.message || 'The worker hit an error')
            stopAll()
          }
        },
        onFrame: (_header, buf) => { canvasFeedRef.current?.drawJpeg(buf) },
        onStatus: (s) => onWorkerStatus(typeof s === 'boolean' ? s : !!s?.online),
        onClose: () => {
          if (phaseRef.current === 'live' && !lostRef.current) {
            lostRef.current = true
            notice.error('The answers stopped coming. Reconnecting.')
          }
        },
      })

      encoderRef.current = createCameraEncoder({
        stream,
        fps: 15,
        onChunk: (header, payload) => {
          const sock = camSockRef.current
          if (!sock) return
          if (sock.bufferedAmount() > CAMERA_BACKPRESSURE_BYTES) return
          sock.sendBinary(header, payload)
        },
      })

      // Contract §3: custom rides the start body — empty labels +
      // everything:false is the explicit "unused" shape.
      await startSession(sessionId, {
        faces,
        custom: { labels: custom?.labels || [], everything: !!custom?.everything },
      })
    } catch (e) {
      // No camera: the picture itself says what to do. Anything else is a notice.
      if (!streamRef.current) setCameraError(e?.message || 'No camera')
      else notice.error(e.message || 'Could not start the live session')
      releaseHardware()
      sessionIdRef.current = null
      setPhase('permission')
    }
  }

  // Bind the preview <video> + annotated canvas once they mount.
  useEffect(() => {
    if ((phase === 'starting' || phase === 'live') && previewVideoRef.current && streamRef.current) {
      previewVideoRef.current.srcObject = streamRef.current
    }
    if ((phase === 'starting' || phase === 'live') && annotatedCanvasRef.current && !canvasFeedRef.current) {
      canvasFeedRef.current = createCanvasFeed(annotatedCanvasRef.current)
    }
  }, [phase])

  const stopAll = async () => {
    setPhase('saving')
    encoderRef.current?.stop()
    streamRef.current?.getTracks().forEach(t => t.stop())
    try {
      await stopSession(sessionIdRef.current)
    } catch (e) {
      notice.error(e.message || 'Stop failed')
      resetAll()   // the camera is already off, so there is nothing to go back to
    }
  }

  const resetAll = () => {
    releaseHardware()
    sessionIdRef.current = null
    setEndInfo(null)
    setLatency(null)
    feed.reset()
    setPhase('permission')
  }

  if (!isUnlocked || phase === 'permission') {
    return (
      <Bench
        wide
        panel={settings()}
        stage={
          <Stage ratio='16 / 10' className='film' dock={!isUnlocked ? (
            <>
              <Button variant='primary' size='large' icon={<LockOutlined />} onClick={() => requireUnlock()}>Unlock the Vault</Button>
              <p className='max-w-[46ch] text-[15px] leading-snug text-ink-2'>Live camera is private, because it can name people. Uploading a video is open to everyone.</p>
            </>
          ) : (
            <>
              <Button variant='primary' size='large' icon={<VideoCameraOutlined />} onClick={startCamera} disabled={!workerOnline}>Start camera</Button>
              <span className='hidden text-[15px] text-ink-2 xl:inline'>Every session is recorded</span>
              <WorkerPulse source='sentinel' className='wp-wrap sm:ml-auto' labels={{
                online: 'My PC is on. Start your camera.',
                offline: "My PC is off. The button unlocks when it's back.",
              }} />
            </>
          )}>
            {cameraError
              ? <CameraPermission error={cameraError} onStart={startCamera} />
              : <Watching custom={custom} preset={preset} />}
          </Stage>
        }
      />
    )
  }

  if (phase === 'done' && endInfo) {
    return (
      <div className='space-y-4 lg:space-y-5'>
        <Finished info={endInfo}>
          <Button size='large' onClick={resetAll} icon={<ReloadOutlined />}>Go live again</Button>
        </Finished>
        {stats(true)}
      </div>
    )
  }

  return (
    <div className='space-y-4 lg:space-y-5'>
      <Pair
        leftName='Your camera'
        rightName='What my graphics card sees'
        left={
          <>
            <video ref={previewVideoRef} muted autoPlay playsInline />
            <canvas ref={overlayCanvasRef} className='film-over' />
            {phase === 'starting' && (
              <div className='sight-fill grid place-items-center bg-black/40'>
                <LuxeLoader variant='reactor' size='md' label='Opening the link' />
              </div>
            )}
          </>
        }
        right={<canvas ref={annotatedCanvasRef} width={640} height={360} />}
        dock={phase === 'saving' ? (
          <>
            <span className='inline-flex items-center gap-2.5 text-[15px] text-ink-2'>
              <LuxeLoader variant='generic' size='sm' /> Saving. It will also be under Recordings.
            </span>
            <Button size='large' onClick={resetAll} icon={<ReloadOutlined />} className='sm:ml-auto'>Don&apos;t wait</Button>
          </>
        ) : (
          <>
            <Button variant='danger' size='large' onClick={stopAll} icon={<StopOutlined />}>Stop camera</Button>
            <span className='text-[15px] tabular-nums text-ink-2'>
              {latency != null ? `${latency} ms behind` : 'Waiting for the first answer'}{encoderMode && `, sent as ${encoderMode}`}
            </span>
            <WorkerPulse source='sentinel' busy={phase === 'live'} className='sm:ml-auto' />
          </>
        )}
      />
      {stats()}
    </div>
  )
}
