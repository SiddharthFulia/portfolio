// Live camera mode — the whole tab is Vault-gated (contract §12): the
// camera upstream socket itself requires the vault JWT at upgrade time,
// so a public lock screen here isn't cosmetic, it mirrors the BE rule.
//
// Flow: unlock → camera permission → session + two sockets (camera
// upstream with the JWT, client downstream for events/frames) → encoder
// pushes H.264/JPEG frames up, boxes stream back as JSON and get drawn
// on a canvas overlaying the local preview; the worker's annotated feed
// renders below as ground truth.

import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  LockOutlined, VideoCameraOutlined, StopOutlined, ReloadOutlined,
  CheckCircleOutlined, PlayCircleOutlined,
} from '@ant-design/icons'
import Button from '../ui/Button'
import LuxeLoader from '../loaders/LuxeLoader'
import { notice } from '../../lib/notice'
import { useVault } from '../../contexts/VaultContext'
import { createSentinelSocket, createCameraEncoder, createCanvasFeed } from '../../lib/sentinel'
import { createSession, startSession, stopSession } from './api'
import { fmtDuration, CUSTOM_ACCENT } from './constants'

// Contract §2: the camera loop must drop frames rather than queue when
// the upstream socket backs up past 1MB.
const CAMERA_BACKPRESSURE_BYTES = 1024 * 1024

export default function LiveTab({ preset, budgetMs, detect, custom, faces, workerOnline, feed, onSessionActive, onWorkerStatus }) {
  const { isUnlocked, token, requireUnlock } = useVault()

  // permission → starting → live → saving → done
  const [phase, setPhase] = useState('permission')
  const [endInfo, setEndInfo] = useState(null)
  const [latency, setLatency] = useState(null)
  const [encoderMode, setEncoderMode] = useState(null)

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
      const [x1, y1, x2, y2] = f.box || []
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
            notice.error('Camera uplink dropped — reconnecting…')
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
            notice.error('Lost the event stream — reconnecting…')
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
      const friendly = e?.name === 'NotAllowedError'
        ? 'Camera permission denied — allow it in the browser prompt to go live.'
        : e?.name === 'NotFoundError' ? 'No camera found on this device.'
        : (e.message || 'Could not start the live session')
      notice.error(friendly)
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

  if (!isUnlocked) {
    return (
      <div className='glass-surface rounded-card p-8 sm:p-10 text-center max-w-xl mx-auto'>
        <LockOutlined aria-hidden className='text-3xl text-ink-3 mb-3' />
        <h2 className='text-lg font-bold text-ink-1'>Live camera is Vault-only</h2>
        <p className='text-sm text-ink-2 mt-2 max-w-md mx-auto'>
          Streaming a webcam to the GPU — with face recognition against enrolled people — stays private.
          Public visitors can still run the Upload lane with people + fire detection.
        </p>
        <Button
          variant='primary'
          icon={<LockOutlined />}
          onClick={() => requireUnlock()}
          className='mt-5 min-h-[44px]'>
          Unlock the Vault
        </Button>
      </div>
    )
  }

  if (phase === 'permission') {
    return (
      <div className='glass-surface rounded-card p-8 sm:p-10 text-center max-w-xl mx-auto'>
        <VideoCameraOutlined aria-hidden className='text-3xl text-accent mb-3' />
        <h2 className='text-lg font-bold text-ink-1'>Go live from your camera</h2>
        <p className='text-sm text-ink-2 mt-2 max-w-md mx-auto'>
          1280×720 at 15fps streams to the RTX 5090; boxes, names and alerts come back in real time.
          Everything is recorded and replayable.
        </p>
        <Button
          variant='primary'
          icon={<VideoCameraOutlined />}
          onClick={startCamera}
          disabled={!workerOnline}
          className='mt-5 min-h-[44px]'>
          Start camera
        </Button>
        {!workerOnline && (
          <p className='text-[11px] text-rose-brand mt-3'>
            The GPU worker is offline — live sessions need it connected. Check back shortly.
          </p>
        )}
      </div>
    )
  }

  if (phase === 'done' && endInfo) {
    return (
      <div className='glass-surface rounded-card p-5 space-y-3'>
        <p className='text-[10px] uppercase tracking-wider text-ink-2 font-mono inline-flex items-center gap-1.5'>
          <CheckCircleOutlined aria-hidden /> Recording saved
        </p>
        <div className='flex flex-wrap gap-x-5 gap-y-1.5 text-[11px] font-mono text-ink-2 tabular-nums'>
          <span>{fmtDuration(endInfo.recording?.duration_s)}</span>
          <span>{endInfo.recording?.frames ?? '—'} frames</span>
          <span>peak {endInfo.recording?.peak_people ?? 0} people</span>
          <span>{endInfo.recording?.alertCount ?? 0} alerts</span>
        </div>
        <div className='flex flex-wrap items-center gap-3'>
          {endInfo.dbId && (
            <Link to={`/ai/vision/sentinel/r/${endInfo.dbId}`}>
              <Button variant='primary' icon={<PlayCircleOutlined />} className='min-h-[44px]'>Open replay</Button>
            </Link>
          )}
          <Button onClick={resetAll} icon={<ReloadOutlined />} className='min-h-[44px]'>Go live again</Button>
        </div>
      </div>
    )
  }

  return (
    <div className='space-y-4'>
      <figure className='glass-surface rounded-card p-3'>
        <figcaption className='flex flex-wrap items-center justify-between gap-2 mb-2'>
          <span className='text-[10px] uppercase tracking-wider text-ink-3 font-mono'>Local preview · live boxes</span>
          <span className='text-[10px] font-mono text-ink-2 tabular-nums px-2 py-0.5 rounded-full border border-line bg-surface-1/60'>
            {latency != null ? `${latency}ms` : '…'} · {preset} · {encoderMode || 'negotiating'}
          </span>
        </figcaption>
        <div className='relative'>
          <video ref={previewVideoRef} muted autoPlay playsInline className='w-full rounded-lg bg-black/40' />
          <canvas ref={overlayCanvasRef} className='absolute inset-0 w-full h-full pointer-events-none' />
          {phase === 'starting' && (
            <div className='absolute inset-0 flex items-center justify-center bg-black/30 rounded-lg'>
              <LuxeLoader variant='reactor' size='md' label='Opening the uplink…' />
            </div>
          )}
        </div>
      </figure>

      <figure className='glass-surface rounded-card p-3'>
        <figcaption className='text-[10px] uppercase tracking-wider text-ink-3 font-mono mb-2'>GPU annotated feed</figcaption>
        <canvas ref={annotatedCanvasRef} className='w-full rounded-lg bg-black/40 aspect-video' />
      </figure>

      <div className='flex flex-wrap items-center gap-3'>
        {phase === 'saving' ? (
          <>
            <span className='inline-flex items-center gap-2 text-sm text-ink-2'>
              <LuxeLoader variant='generic' size='sm' /> Saving recording… it will also show up in Recordings.
            </span>
            <Button onClick={resetAll} icon={<ReloadOutlined />} className='min-h-[44px]'>Don&apos;t wait</Button>
          </>
        ) : (
          <Button variant='danger' onClick={stopAll} icon={<StopOutlined />} className='min-h-[44px]'>
            Stop camera
          </Button>
        )}
      </div>
    </div>
  )
}
