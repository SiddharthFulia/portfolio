import { useState, useRef, useEffect } from 'react'
import { AudioOutlined } from '@ant-design/icons'
import { notice } from '../lib/notice'
import Player from './studio/Player'
import { Button } from './ui'

// Reusable mic recorder for STT / Lip Sync / voice clones. Uses the browser
// MediaRecorder API — no native deps, works on all evergreen browsers.
//
// Props:
//   onComplete(dataUrl, blob)  — fires when the user clicks "Use this"
//   maxSeconds                  — auto-stops after this many seconds (default 60)
//   compact                     — if true, renders inline (single row); else block layout
//   start, onClose              — records at once and says when it is done with, for a
//                                 caller with a button of its own
const BARS = 28

export default function AudioRecorder({ onComplete, maxSeconds = 60, compact = false, start: atOnce = false, onClose }) {
  const [state, setState] = useState('idle') // idle | recording | preview
  const [elapsed, setElapsed] = useState(0)
  const [dataUrl, setDataUrl] = useState('')
  const [blob, setBlob] = useState(null)
  const recorderRef = useRef(null)
  const chunksRef = useRef([])
  const startedAtRef = useRef(0)
  const tickRef = useRef(null)
  const streamRef = useRef(null)
  const aliveRef = useRef(true)
  const meter = useRef(null)
  const listen = useRef(null)

  // Stop any open stream when this component unmounts mid-record (route
  // change, parent unmounting, etc.) — otherwise the mic-active indicator
  // in the browser stays on indefinitely.
  useEffect(() => {
    aliveRef.current = true
    if (atOnce) start()
    return () => {
      aliveRef.current = false
      if (tickRef.current) clearInterval(tickRef.current)
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        try { recorderRef.current.stop() } catch {}
      }
      streamRef.current?.getTracks().forEach(t => t.stop())
      listen.current?.close().catch(() => {})
      listen.current = null
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // The bars show that the microphone really hears something.
  const watch = (stream) => {
    try {
      const ctx = new AudioContext()
      listen.current = ctx
      const ear = ctx.createAnalyser()
      ear.fftSize = 512
      ctx.createMediaStreamSource(stream).connect(ear)
      const data = new Uint8Array(ear.fftSize)
      const past = Array(BARS).fill(0)
      let last = 0
      const draw = (now) => {
        if (listen.current !== ctx) return
        requestAnimationFrame(draw)
        if (now - last < 70 || !meter.current) return
        last = now
        ear.getByteTimeDomainData(data)
        past.push(Math.min(1, Math.max(...data.map(v => Math.abs(v - 128))) / 70)); past.shift()
        past.forEach((v, i) => { meter.current.children[i].style.transform = `scaleY(${Math.max(0.08, v)})` })
      }
      requestAnimationFrame(draw)
    } catch { /* recording works without the bars */ }
  }

  const start = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      // Permission can arrive after the page was left
      if (!aliveRef.current) { stream.getTracks().forEach(t => t.stop()); return }
      streamRef.current = stream
      // Prefer audio/webm with opus codec where available — universally
      // decodable by Whisper and tiny on the wire. Fall back to whatever
      // the browser will give us.
      const mime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus' : ''
      const mr = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined)
      chunksRef.current = []
      mr.ondataavailable = (e) => { if (e.data?.size) chunksRef.current.push(e.data) }
      mr.onstop = () => {
        const finalBlob = new Blob(chunksRef.current, { type: mr.mimeType || 'audio/webm' })
        const reader = new FileReader()
        reader.onloadend = () => {
          if (!aliveRef.current) return
          setDataUrl(reader.result)
          setBlob(finalBlob)
          setState('preview')
        }
        reader.readAsDataURL(finalBlob)
        stream.getTracks().forEach(t => t.stop())
        streamRef.current = null
        listen.current?.close().catch(() => {})
        listen.current = null
      }
      recorderRef.current = mr
      mr.start(100)   // 100ms chunks so flush-on-stop is snappy
      startedAtRef.current = Date.now()
      setElapsed(0); setState('recording')
      watch(stream)
      tickRef.current = setInterval(() => {
        const e = Math.floor((Date.now() - startedAtRef.current) / 1000)
        setElapsed(e)
        // Auto-stop at maxSeconds so a forgotten recording doesn't grow
        // forever in memory.
        if (e >= maxSeconds) stop()
      }, 250)
    } catch (e) {
      notice.error(`Could not access mic: ${e.message}`)
      onClose?.()
    }
  }

  const stop = () => {
    if (tickRef.current) { clearInterval(tickRef.current); tickRef.current = null }
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      try { recorderRef.current.stop() } catch {}
    }
  }

  const reset = () => {
    setDataUrl(''); setBlob(null); setState('idle'); setElapsed(0)
  }

  const accept = () => {
    if (!dataUrl || !blob) return
    onComplete?.(dataUrl, blob)
    reset()
    onClose?.()
  }

  const box = `w-full min-w-0 ${compact ? '' : 'rounded-2xl border border-line bg-surface-1 p-4'}`

  if (state === 'recording') {
    return (
      <div className={`${box} flex items-center gap-4`}>
        <Button variant="danger" className="!h-14 !min-h-[56px] !w-14 !min-w-[56px] shrink-0 !rounded-full !p-0" onClick={stop} aria-label="Stop recording">
          <span aria-hidden className="block h-[18px] w-[18px] rounded-[5px] bg-current" />
        </Button>
        <span ref={meter} aria-hidden className="flex h-10 min-w-0 flex-1 items-center gap-[3px]">
          {Array.from({ length: BARS }, (_, i) => <i key={i} className="h-full flex-1 rounded-full bg-accent-rose" style={{ transform: 'scaleY(0.08)' }} />)}
        </span>
        <span role="status" className="shrink-0 text-sm tabular-nums text-ink-1">
          <span className="sr-only">Recording, </span>{elapsed} of {maxSeconds} s
        </span>
      </div>
    )
  }

  if (state === 'preview' && dataUrl) {
    return (
      <div className={`${box} space-y-4`}>
        <Player src={dataUrl} seconds={elapsed} label="your recording" />
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="primary" className="min-h-[44px] !px-5 font-semibold" onClick={accept}>Use this</Button>
          <Button className="min-h-[44px]" onClick={() => { reset(); start() }}>Record again</Button>
          {onClose && <Button variant="subtle" className="min-h-[44px]" onClick={() => { reset(); onClose() }}>Cancel</Button>}
        </div>
      </div>
    )
  }

  if (atOnce) return <p role="status" className={`${box} text-center text-sm text-ink-2`}>Waiting for the microphone</p>
  return (
    <Button className="min-h-[44px] w-full" icon={<AudioOutlined />} onClick={start}>Record</Button>
  )
}
