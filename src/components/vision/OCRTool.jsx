import { useState, useRef, useEffect, useCallback } from 'react'
import { createWorker } from 'tesseract.js'
import { Button } from '../ui'
import CameraPermission from './CameraPermission'
import { notice } from '../../lib/notice'
import { Fill, Roll } from '../redesign/motion'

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
    setLoading(true); setProgress(0); setText('')
    try {
      if (!workerRef.current) {
        workerRef.current = await createWorker(lang, 1, {
          logger: (m) => { if (m.status === 'recognizing text') setProgress(Math.round(m.progress * 100)) }
        })
      }
      const { data } = await workerRef.current.recognize(imgSrc)
      setText(data.text || 'No text detected')
    } catch (err) { setText('OCR failed: ' + err.message) }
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

  return (
    <div className='flex flex-wrap justify-center gap-6 max-w-[900px] mx-auto'>
      {/* Camera / Image */}
      <div className='w-full max-w-[500px] flex-none'>
        <div className={`relative w-full rounded-card overflow-hidden border border-line-strong bg-surface-1 ${!image && (!started || cameraError) ? 'min-h-[32rem]' : ''}`} style={{ aspectRatio: '4/3' }}>
          {image ? (
            <img src={image} alt='OCR input' className='w-full h-full object-contain' />
          ) : (
            <video ref={attachVideo} autoPlay playsInline muted className='w-full h-full object-cover' />
          )}
          {/* The line stands where the reader has got to. */}
          {image && loading && <div aria-hidden className='mo-reader' style={{ translate: `0 ${progress - 100}%` }} />}
          <canvas ref={canvasRef} className='hidden' />

          {!image && (!started || cameraError) && (
            <CameraPermission
              icon='face'
              hue='var(--cat-sim)'
              title='Scan text with your camera'
              note='Tesseract.js runs entirely in your browser — images never leave your device. You can also upload an image instead.'
              buttonLabel='Start camera'
              error={cameraError}
              onStart={() => { setCameraError(null); setStarted(true) }}
            />
          )}
        </div>
        <div className='flex flex-wrap items-center gap-2 mt-3 justify-center'>
          <Button
            variant='primary'
            onClick={captureFromCamera}
            disabled={loading || !started || !!cameraError}
            className='min-h-[44px] rounded-full px-5 text-xs font-semibold'>
            Capture & Scan
          </Button>
          <Button
            onClick={() => fileRef.current?.click()}
            disabled={loading}
            className='min-h-[44px] rounded-full px-4 text-xs'>
            Upload Image
          </Button>
          <input ref={fileRef} type='file' accept='image/*' onChange={handleUpload} className='hidden' />
          {image && (
            <Button
              variant='ghost'
              onClick={() => { setImage(null); setText('') }}
              className='min-h-[44px] rounded-full px-4 text-xs'>
              Clear
            </Button>
          )}
          <label className='sr-only' htmlFor='ocr-lang'>OCR language</label>
          <select
            id='ocr-lang'
            value={lang}
            disabled={loading}
            onChange={e => { setLang(e.target.value); workerRef.current?.terminate(); workerRef.current = null }}
            className='min-h-[44px] px-3 rounded-full border border-line-strong bg-surface-1 text-ink-2 text-xs outline-none focus:border-accent disabled:opacity-50'>
            <option value='eng'>English</option>
            <option value='hin'>Hindi</option>
            <option value='jpn'>Japanese</option>
            <option value='chi_sim'>Chinese</option>
            <option value='spa'>Spanish</option>
            <option value='fra'>French</option>
            <option value='deu'>German</option>
          </select>
        </div>
      </div>

      {/* Results */}
      <div className='flex-1 basis-[280px] max-w-[380px] flex flex-col gap-3'>
        {loading && (
          <div className='glass-surface rounded-card p-4'>
            <div className='flex justify-between text-xs mb-2'>
              <span className='text-ink-2'>Processing...</span>
              <span className='font-semibold text-accent'><Roll quiet value={progress} />%</span>
            </div>
            <div className='h-1.5 rounded-full bg-surface-2 overflow-hidden'>
              <Fill pct={progress} className='bg-accent' />
            </div>
          </div>
        )}

        {text && !loading && (
          <div className='mo-unfold glass-surface rounded-card p-4'>
            <div className='flex justify-between items-center mb-2'>
              <span className='eyebrow font-mono text-[10px]'>Extracted Text</span>
              <Button
                variant={copied ? 'success' : 'subtle'}
                onClick={copy}
                className='min-h-[36px] rounded-full px-3 text-[11px]'>
                {copied ? 'Copied!' : 'Copy'}
              </Button>
            </div>
            <pre className='text-ink-1 text-xs leading-relaxed whitespace-pre-wrap max-h-[300px] overflow-y-auto bg-bg/60 border border-line p-3 rounded-lg font-mono'>{text}</pre>
          </div>
        )}

        {!image && !loading && (
          <div className='mo-rise glass-surface rounded-card p-6 text-center'>
            <div className='text-4xl mb-2' aria-hidden>📝</div>
            <p className='text-ink-3 text-[13px]'>Capture from camera or upload an image</p>
          </div>
        )}

        <div className='glass-surface rounded-card p-3'>
          <p className='text-ink-3 text-[11px] leading-relaxed'>Tesseract.js OCR. 100+ languages. Runs in browser.</p>
        </div>
      </div>
    </div>
  )
}

export default OCRTool
