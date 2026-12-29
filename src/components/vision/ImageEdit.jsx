import { useState, useRef, useEffect } from 'react'
import { Input } from 'antd'
import { Button, Slider } from '../ui'
import { CameraOutlined, UploadOutlined, DownloadOutlined, EditOutlined } from '@ant-design/icons'
import { editImage } from '../../api/ai'
import { Result, send } from '../redesign/motion'
import CameraPermission from './CameraPermission'
import Compare from './Compare'
import { Bench, Panel, Stage } from './Stage'

const SAMPLE_URL = '/samples/pearl.webp'

const PROMPT_PRESETS = [
  ['Sunglasses', 'add sunglasses'],
  ['Beach at sunset', 'change background to a beach at sunset'],
  ['Oil painting', 'make it look like an oil painting'],
  ['Christmas hat', 'add a Christmas hat'],
  ['Watercolor', 'turn it into a watercolor sketch'],
  ['Tuxedo', 'change clothing to a tuxedo'],
  ['Neon light', 'add neon cyberpunk lighting'],
  ['3D cartoon', 'make it look like a Pixar 3D render'],
]

const ImageEdit = () => {
  const [image, setImage] = useState(null)
  const [prompt, setPrompt] = useState('')
  const [strength, setStrength] = useState(0.7)
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [cameraOn, setCameraOn] = useState(false)
  const [cameraError, setCameraError] = useState(null)
  const fileRef = useRef(null)
  const videoRef = useRef(null)
  const captureCanvasRef = useRef(null)
  const streamRef = useRef(null)

  // Release the camera when leaving the tab
  useEffect(() => () => streamRef.current?.getTracks().forEach(t => t.stop()), [])

  const startCamera = async () => {
    setError(null); setCameraError(null)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      })
      streamRef.current = stream
      setCameraOn(true)
      // Attach stream after the video element mounts
      setTimeout(() => {
        if (videoRef.current) videoRef.current.srcObject = stream
      }, 0)
    } catch (err) { setCameraError(err.message) }
  }

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach(t => t.stop())
    streamRef.current = null
    if (videoRef.current) videoRef.current.srcObject = null
    setCameraOn(false)
  }

  const capturePhoto = () => {
    const video = videoRef.current
    if (!video || video.readyState < 2) return
    const canvas = captureCanvasRef.current || document.createElement('canvas')
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    canvas.getContext('2d').drawImage(video, 0, 0)
    setImage(canvas.toDataURL('image/jpeg', 0.85))
    stopCamera()
  }

  // Compress to max 768px to keep payload small + speed up CF inference
  const take = (src) => {
    const img = new Image()
    img.onload = () => {
      const canvas = document.createElement('canvas')
      const max = 768
      let w = img.width, h = img.height
      if (w > max || h > max) {
        const scale = max / Math.max(w, h)
        w = Math.round(w * scale); h = Math.round(h * scale)
      }
      canvas.width = w; canvas.height = h
      canvas.getContext('2d').drawImage(img, 0, 0, w, h)
      setImage(canvas.toDataURL('image/jpeg', 0.85)); setResult(null)
    }
    img.onerror = () => setError('That file is not an image this browser can open.')
    img.src = src
  }

  const handleUpload = (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''   // so the same file can be picked again
    if (!file) return
    setError(null); setCameraError(null)
    const reader = new FileReader()
    reader.onload = () => take(reader.result)
    reader.readAsDataURL(file)
  }

  const generate = async () => {
    if (!image || !prompt.trim()) return
    setLoading(true); setError(null); setResult(null)
    const { data, error: err } = await editImage(image, prompt.trim(), { strength })
    if (err) setError(err)
    else if (data?.image) setResult(data.image)
    else setError('The model sent no image back. Try again or reword the edit.')
    setLoading(false)
  }

  const download = (src, name) => {
    if (!src) return
    const a = document.createElement('a')
    a.href = src; a.download = name || 'edited.png'; a.click()
  }

  const reset = () => {
    setImage(null); setResult(null); setPrompt(''); setError(null)
  }

  const upload = () => fileRef.current?.click()
  const dock = cameraOn ? (
    <>
      <Button variant="primary" onClick={capturePhoto} icon={<CameraOutlined />} className="min-h-[48px] px-6 text-base font-semibold">Take the photo</Button>
      <Button variant="ghost" onClick={stopCamera} className="min-h-[44px] px-4">Cancel</Button>
    </>
  ) : image ? (
    <>
      {result && (
        <Button variant="primary" onClick={() => download(result, 'edited.png')} icon={<DownloadOutlined />} className="min-h-[48px] px-6 text-base font-semibold">Save the edit</Button>
      )}
      <Button variant="secondary" onClick={reset} disabled={loading} className="min-h-[44px] px-5">New photo</Button>
      {result && <p className="px-1 text-[13px] text-ink-3">Drag the line to compare.</p>}
    </>
  ) : (
    <>
      <Button variant="primary" onClick={upload} icon={<UploadOutlined />} className="min-h-[48px] px-6 text-base font-semibold">Upload a photo</Button>
      <Button variant="secondary" onClick={startCamera} icon={<CameraOutlined />} className="min-h-[44px] px-5">Take one</Button>
      <Button variant="ghost" onClick={() => take(SAMPLE_URL)} className="min-h-[44px] px-4">Use this painting</Button>
    </>
  )

  return (
    <Bench
      stage={
        <Stage aria-label={result ? 'Before and after' : image ? 'Your photo' : 'Example picture'} dock={dock}>
          {cameraOn ? (
            <video ref={videoRef} autoPlay playsInline muted className="object-cover" style={{ transform: 'scaleX(-1)' }} />
          ) : result ? (
            <Compare before={image} after={result} altBefore="Your photo" altAfter="The edited photo" />
          ) : (
            <Result on={image || SAMPLE_URL} how="focus" quiet>
              <img src={image || SAMPLE_URL} alt={image ? 'Your photo' : 'Girl with a Pearl Earring by Johannes Vermeer'} className={image ? 'object-contain' : 'object-cover'} />
            </Result>
          )}
          {loading && <div aria-hidden className="mo-sweep sight-fill" />}
          {loading && <p role="status" className="sight-note">Repainting. This takes a few seconds.</p>}
          {!image && !cameraOn && !cameraError && <p className="sight-note">{prompt.trim() ? `“${prompt.trim()}”` : 'What would you change about her?'}</p>}
          {cameraError && <CameraPermission icon="face" error={cameraError} onStart={startCamera} />}
          <input ref={fileRef} type="file" accept="image/*" onChange={handleUpload} className="hidden" />
          <canvas ref={captureCanvasRef} className="hidden" />
        </Stage>
      }
      panel={
        <Panel aria-label="The change">
          <label htmlFor="edit-prompt" className="text-[22px] font-bold tracking-tight text-ink-1">What should change?</label>
          <Input.TextArea
            id="edit-prompt"
            value={prompt}
            onChange={e => setPrompt(e.target.value)}
            placeholder="Add sunglasses and a beach behind her"
            autoSize={{ minRows: 3, maxRows: 6 }}
            className="!mt-3 !rounded-2xl !p-4 !text-[16px]"
          />
          <ul className="mt-3 flex flex-wrap gap-2" aria-label="Ideas">
            {PROMPT_PRESETS.map(([name, p]) => (
              <li key={name}>
                <Button variant="subtle" onClick={(e) => { setPrompt(p); send(e.currentTarget, document.getElementById('edit-prompt'), { nudge: false }) }}
                  className="min-h-[40px] !rounded-full !bg-ink-1/[0.06] !px-3.5 !text-[14px] hover:!bg-ink-1/[0.12]">
                  {name}
                </Button>
              </li>
            ))}
          </ul>

          <div className="mt-6">
            <div className="flex items-baseline justify-between gap-3 text-[15px]">
              <span id="edit-strength" className="text-ink-2">How much may change</span>
              <span className="font-semibold tabular-nums text-ink-1">{Math.round(strength * 100)}%</span>
            </div>
            <Slider min={0.1} max={0.95} step={0.05} value={strength} onChange={setStrength} ariaLabelledByForHandle="edit-strength"
              tooltip={{ formatter: v => `${Math.round(v * 100)}%` }} />
            <p className="flex justify-between text-[13px] text-ink-3"><span>Stays close to the photo</span><span>Free hand</span></p>
          </div>

          {error && <p role="alert" className="mo-unfold mt-5 rounded-2xl bg-accent-rose/10 px-4 py-3 text-[15px] leading-snug text-ink-1">{error}</p>}

          <div className="mt-auto pt-6">
            <Button variant={image ? 'primary' : 'secondary'} block icon={<EditOutlined />} onClick={generate}
              loading={loading} disabled={!image || !prompt.trim()} className="min-h-[48px] text-base font-semibold">
              {loading ? 'Repainting' : 'Repaint the photo'}
            </Button>
            {!image && <p className="mt-2 text-center text-[13px] text-ink-3">Pick a photo first.</p>}
          </div>
        </Panel>
      }
    />
  )
}

export default ImageEdit
