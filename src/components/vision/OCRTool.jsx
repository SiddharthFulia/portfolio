import { useState, useRef, useEffect, useCallback } from 'react'
import { createWorker } from 'tesseract.js'
import { ScanOutlined, UploadOutlined, VideoCameraOutlined, CopyOutlined } from '@ant-design/icons'
import { Button } from '../ui'
import CameraPermission from './CameraPermission'
import { Bench, Panel, Stage } from './Stage'
import SAMPLE from './samples/page.json'
import { notice } from '../../lib/notice'
import { Fill, Roll } from '../redesign/motion'

const SAMPLE_URL = '/samples/frankenstein.webp'
const LANGUAGES = [['eng', 'English'], ['hin', 'Hindi'], ['jpn', 'Japanese'], ['chi_sim', 'Chinese'], ['spa', 'Spanish'], ['fra', 'French'], ['deu', 'German']]

// The words of a reading with their places, line by line.
const wordsOf = (data) => (data.blocks || []).flatMap(b => b.paragraphs).flatMap(p => p.lines)
  .map(l => l.words.map(w => ({ t: w.text, c: Math.round(w.confidence), b: [w.bbox.x0, w.bbox.y0, w.bbox.x1 - w.bbox.x0, w.bbox.y1 - w.bbox.y0] })))

const OCRTool = () => {
  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const streamRef = useRef(null)
  const workerRef = useRef(null)
  const fileRef = useRef(null)

  const [started, setStarted] = useState(false)
  const [cameraError, setCameraError] = useState(null)
  const [text, setText] = useState('')
  const [loading, setLoading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [lang, setLang] = useState('eng')
  const [image, setImage] = useState(null)
  const [copied, setCopied] = useState(false)
  const [failed, setFailed] = useState('')
  const [scan, setScan] = useState(null)   // { width, height, lines } of the picture that was read
  const [word, setWord] = useState(null)   // "line-word" under the mouse, in the text or on the picture

  // Camera starts only after the user hits Start on the permission card.
  useEffect(() => {
    if (!started) return
    let cancelled = false
    async function start() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } }, audio: false })
        if (cancelled) { stream.getTracks().forEach(t => t.stop()); return }
        streamRef.current = stream
        if (videoRef.current) videoRef.current.srcObject = stream
      } catch (err) { setCameraError(err.message); setStarted(false) }   // false, so Try again restarts
    }
    start()
    return () => { cancelled = true; streamRef.current?.getTracks().forEach(t => t.stop()) }
  }, [started])

  // The preview unmounts while a scan is on screen, so the stream is attached
  // each time the <video> comes back (Clear), not only when the camera starts.
  const attachVideo = useCallback((el) => {
    videoRef.current = el
    if (el && streamRef.current) el.srcObject = streamRef.current
  }, [])

  const runOCR = useCallback(async (imgSrc) => {
    setLoading(true); setProgress(0); setText(''); setFailed(''); setScan(null); setWord(null)
    try {
      if (!workerRef.current) {
        workerRef.current = await createWorker(lang, 1, {
          logger: (m) => { if (m.status === 'recognizing text') setProgress(Math.round(m.progress * 100)) }
        })
      }
      const { data } = await workerRef.current.recognize(imgSrc, {}, { text: true, blocks: true })
      setText(data.text.trim())
      const pic = new Image()
      pic.src = imgSrc
      await pic.decode()
      setScan({ width: pic.naturalWidth, height: pic.naturalHeight, lines: wordsOf(data) })
    } catch (err) { setFailed(err?.message || 'The reader did not load.') }
    setLoading(false)
  }, [lang])

  const captureFromCamera = () => {
    const video = videoRef.current, canvas = canvasRef.current
    if (!video || !canvas || video.readyState < 2) return
    canvas.width = video.videoWidth; canvas.height = video.videoHeight
    canvas.getContext('2d').drawImage(video, 0, 0)
    const img = canvas.toDataURL('image/png')
    setImage(img); runOCR(img)
  }

  const handleUpload = (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''   // so the same file can be picked again
    if (!file) return
    if (!file.type.startsWith('image/')) { notice.error('Pick an image file'); return }
    const reader = new FileReader()
    reader.onload = () => { setImage(reader.result); runOCR(reader.result) }
    reader.readAsDataURL(file)
  }

  const copy = () => navigator.clipboard.writeText(text).then(
    () => { setCopied(true); setTimeout(() => setCopied(false), 2000) },
    () => notice.error('Could not copy — select the text and copy it by hand'))

  useEffect(() => () => { workerRef.current?.terminate() }, [])

  const live = started && !cameraError && !image
  const shown = image ? scan : live ? null : SAMPLE
  const found = !!shown?.lines.some(l => l.length)
  const clear = () => { setImage(null); setText(''); setScan(null); setFailed('') }
  const stop = () => { setStarted(false); clear() }
  const startCamera = () => { setCameraError(null); setStarted(true) }

  return (
    <Bench
      stage={
        <Stage
          aria-label={image ? 'Your picture' : live ? 'Your camera' : 'Example: the title page of Frankenstein'}
          dock={
            <>
              {live ? (
                <Button variant='primary' onClick={captureFromCamera} disabled={loading} icon={<ScanOutlined />} className='min-h-[48px] px-6 text-base font-semibold'>Read this</Button>
              ) : (
                <Button variant='primary' onClick={() => fileRef.current?.click()} disabled={loading} icon={<UploadOutlined />} className='min-h-[48px] px-6 text-base font-semibold'>Upload a picture</Button>
              )}
              {live ? (
                <>
                  <Button variant='secondary' onClick={() => fileRef.current?.click()} icon={<UploadOutlined />} className='min-h-[48px] px-5'>Upload</Button>
                  <Button variant='ghost' onClick={stop} className='min-h-[48px] px-4'>Stop camera</Button>
                </>
              ) : image ? (
                <Button variant='secondary' onClick={clear} disabled={loading} className='min-h-[48px] px-5'>Clear</Button>
              ) : (
                <Button variant='secondary' onClick={cameraError ? () => setCameraError(null) : startCamera} icon={<VideoCameraOutlined />} className='min-h-[48px] px-5'>{cameraError ? 'Back to the page' : 'Use the camera'}</Button>
              )}
              <input ref={fileRef} type='file' accept='image/*' onChange={handleUpload} className='hidden' />
              <label className='flex sm:ml-auto min-h-[48px] items-center gap-2 text-[14px] text-ink-2'>
                Language
                <select value={lang} disabled={loading}
                  onChange={e => { setLang(e.target.value); workerRef.current?.terminate(); workerRef.current = null }}
                  className='min-h-[48px] rounded-xl border border-line-strong bg-surface-2 px-3 text-[14px] font-medium text-ink-1 outline-none focus-visible:border-accent disabled:opacity-50'>
                  {LANGUAGES.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
                </select>
              </label>
              <p className='w-full px-1 text-[13px] leading-snug text-ink-3'>The reading happens in your browser. Pictures never leave this device.</p>
            </>
          }
        >
          {live ? (
            <video ref={attachVideo} autoPlay playsInline muted className='object-cover' />
          ) : (
            <img src={image || SAMPLE_URL} alt={image ? 'The picture that is read' : 'Title page of Frankenstein; or, The Modern Prometheus, London 1818'} className={image ? 'object-contain' : 'object-cover'} />
          )}
          {found && (
            <svg viewBox={`0 0 ${shown.width} ${shown.height}`} preserveAspectRatio={image ? 'xMidYMid meet' : 'xMidYMid slice'} aria-hidden className='sight-fill sight-words' data-word={word ? '' : undefined}>
              {shown.lines.map((line, i) => line.map((w, j) => (
                <rect key={`${i}-${j}`} x={w.b[0] - 5} y={w.b[1] - 5} width={w.b[2] + 10} height={w.b[3] + 10} rx='7'
                  data-lit={word === `${i}-${j}` || undefined} style={{ animationDelay: `${Math.min(900, i * 90 + j * 22)}ms` }}
                  onMouseEnter={() => setWord(`${i}-${j}`)} onMouseLeave={() => setWord(null)} />
              )))}
            </svg>
          )}
          {/* The line stands where the reader has got to. */}
          {image && loading && <div aria-hidden className='mo-reader' style={{ translate: `0 ${progress - 100}%` }} />}
          <canvas ref={canvasRef} className='hidden' />
          {cameraError && !image && <CameraPermission icon='face' error={cameraError} onStart={startCamera} />}
        </Stage>
      }
      panel={
        <Panel aria-label='Text'>
          <div className='flex items-center justify-between gap-3'>
            <h2 className='text-[22px] font-bold tracking-tight text-ink-1'>{loading ? 'Reading' : failed ? "That didn't work" : live ? 'Ready' : 'The text in it'}</h2>
            {image && text && !loading && (
              <Button variant={copied ? 'success' : 'secondary'} onClick={copy} icon={<CopyOutlined />} className='min-h-[44px] px-4'>{copied ? 'Copied' : 'Copy'}</Button>
            )}
          </div>

          {loading && (
            <div className='mt-5' role='status'>
              <p className='mb-2 flex justify-between text-[15px] text-ink-2'>
                {progress ? 'Going through the lines' : 'Loading the reader'} <span className='font-semibold text-ink-1'><Roll quiet value={progress} />%</span>
              </p>
              <div className='h-2 overflow-hidden rounded-full bg-surface-2'><Fill pct={progress} className='bg-accent' /></div>
            </div>
          )}
          {failed && !loading && <p role='alert' className='mt-4 text-[15px] leading-snug text-ink-2'>The picture could not be read: {failed}</p>}
          {live && !loading && <p className='mt-4 text-[15px] leading-snug text-ink-2'>Hold a page or a sign up to the camera, then press Read this.</p>}
          {image && !loading && !failed && scan && !found && <p className='mt-4 text-[15px] leading-snug text-ink-2'>No text found. A sharper or larger picture helps.</p>}

          {found && !loading && (
            <div data-lenis-prevent className='mt-4 max-h-[420px] flex-1 overflow-y-auto text-[17px] leading-[1.7] text-ink-1' onMouseLeave={() => setWord(null)}>
              {shown.lines.map((line, i) => (
                <p key={i}>{line.map((w, j) => (
                  <span key={j}><span className='sight-word' data-lit={word === `${i}-${j}` || undefined} data-weak={w.c < 60 || undefined} title={`${w.c}% sure`}
                    onMouseEnter={() => setWord(`${i}-${j}`)}>{w.t}</span>{' '}</span>
                ))}</p>
              ))}
            </div>
          )}

          {found && !loading && (
            <p className='mt-auto pt-5 text-[13px] leading-snug text-ink-3'>
              Point at a word to see where it stands. Words with a dotted line are a guess.
            </p>
          )}
          {!image && !live && !loading && (
            <Button variant='tonal' onClick={() => { setImage(SAMPLE_URL); runOCR(SAMPLE_URL) }} icon={<ScanOutlined />} className='mt-4 min-h-[44px] self-start px-5'>Run it on this page</Button>
          )}
        </Panel>
      }
    />
  )
}

export default OCRTool
