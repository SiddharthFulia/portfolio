import { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Input } from 'antd'
import { Button } from '../ui'
import PcOff from '../ai/PcOff'
import { CameraOutlined, UploadOutlined, DownloadOutlined, ReloadOutlined } from '@ant-design/icons'
import { generateImage, geminiVision } from '../../api/ai'
import { analyzeFace } from '../../api/face'
import useImageTools from '../../hooks/useImageTools'
import CategoryRail from '../redesign/ui/CategoryRail'
import CameraPermission from './CameraPermission'
import Compare from './Compare'
import { Bench, Panel, Stage } from './Stage'
import { drawFilter, headSquare } from './faceFilters'
import SAMPLE from './samples/face.json'

const SAMPLE_URL = '/samples/pearl.webp'
const IMAGE_PROVIDERS = [
  { key: 'cloudflare', label: 'Fast' },
  { key: 'huggingface', label: 'Finer, a little slower' },
]
const TABS = [
  { key: 'filter', label: 'Filters', hue: 'var(--cat-game)' },
  { key: 'style', label: 'New style', hue: 'var(--cat-tool)' },
]

const STYLES = [
  { id: 'anime', label: 'Anime', prompt: 'Convert this person into anime style art, keep the same face features, hair, and expression. Studio Ghibli style, detailed, vibrant colors.' },
  { id: 'pixar', label: 'Pixar 3D', prompt: 'Convert this person into a Pixar 3D character, same face features and expression, rendered in Pixar animation style, bright lighting.' },
  { id: 'sketch', label: 'Pencil sketch', prompt: 'Convert this photo into a detailed pencil sketch drawing, same face, artistic, on white paper, charcoal shading.' },
  { id: 'oil', label: 'Oil painting', prompt: 'Convert this photo into a classical oil painting, renaissance style, dramatic lighting, same face and expression.' },
  { id: 'cyberpunk', label: 'Cyberpunk', prompt: 'Convert this person into cyberpunk style, neon lights, futuristic, same face, cyber implants, dark city background.' },
  { id: 'old', label: 'Old age', prompt: 'Show how this person would look at 80 years old, add wrinkles, grey hair, but keep the same face structure and features.' },
  { id: 'young', label: 'As a child', prompt: 'Show how this person would look as a 5 year old child, keep similar face features, cute, baby face.' },
  { id: 'zombie', label: 'Zombie', prompt: 'Convert this person into a zombie, scary, pale skin, dark eyes, torn clothes, same face structure, horror style.' },
  { id: 'superhero', label: 'Superhero', prompt: 'Convert this person into a Marvel superhero, wearing a superhero suit, dramatic pose, same face, epic background.' },
  { id: 'professional', label: 'Headshot', prompt: 'Make this into a professional corporate headshot, studio lighting, neutral background, same person, sharp, LinkedIn ready.' },
]

const FILTERS = [
  { id: 'none', label: 'Plain' },
  { id: 'sunglasses', label: 'Sunglasses' },
  { id: 'mustache', label: 'Mustache' },
  { id: 'crown', label: 'Crown' },
  { id: 'hearts', label: 'Heart eyes' },
  { id: 'devil', label: 'Horns' },
  { id: 'halo', label: 'Halo' },
  { id: 'tears', label: 'Tears' },
  { id: 'blush', label: 'Blush' },
  { id: 'pixelate', label: 'Pixels' },
]

const FaceLab = () => {
  const [image, setImage] = useState(null)       // null: the painting is on the stage
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [selectedStyle, setSelectedStyle] = useState('anime')
  const [selectedFilter, setSelectedFilter] = useState('sunglasses')   // on the painting; a new photo starts plain
  const [faceData, setFaceData] = useState(null)
  const [faceError, setFaceError] = useState('')
  const [description, setDescription] = useState(null)
  const [describing, setDescribing] = useState(false)
  const [imageProvider, setImageProvider] = useState('cloudflare')
  const navigate = useNavigate()
  const { make, check } = useImageTools()
  const speeds = IMAGE_PROVIDERS.filter((p) => make.providers.includes(p.key))
  const provider = speeds.some((p) => p.key === imageProvider) ? imageProvider : speeds[0]?.key
  const fileRef = useRef(null)
  const videoRef = useRef(null)
  const captureCanvasRef = useRef(null)
  const streamRef = useRef(null)
  const filterCanvasRef = useRef(null)
  const [cameraOn, setCameraOn] = useState(false)
  const [cameraError, setCameraError] = useState(null)
  const [tab, setTab] = useState('filter')

  const startCamera = async () => {
    setError(null); setCameraError(null)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } }, audio: false })
      streamRef.current = stream
      setCameraOn(true)
    } catch (err) { setCameraError(err.message) }
  }

  // Attach stream to video element after it mounts (cameraOn flips true)
  useEffect(() => {
    if (cameraOn && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current
    }
  }, [cameraOn])

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach(t => t.stop())
    streamRef.current = null
    if (videoRef.current) videoRef.current.srcObject = null
    setCameraOn(false)
  }

  const take = (photo) => {
    setImage(photo); setResult(null); setFaceData(null); setDescription(null); setCameraError(null); setSelectedFilter('none')
  }

  const capturePhoto = () => {
    const video = videoRef.current
    if (!video || video.readyState < 2) return
    const canvas = captureCanvasRef.current || document.createElement('canvas')
    canvas.width = video.videoWidth; canvas.height = video.videoHeight
    canvas.getContext('2d').drawImage(video, 0, 0)
    take(canvas.toDataURL('image/jpeg', 0.8))
    stopCamera()
  }

  const handleUpload = (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''   // so the same file can be picked again
    if (!file) return
    setError(null)
    const reader = new FileReader()
    reader.onload = () => {
      // Compress image to max 640px to avoid 400 errors from large images
      const img = new Image()
      img.onload = () => {
        const canvas = document.createElement('canvas')
        const maxSize = 800
        let w = img.width, h = img.height
        if (w > maxSize || h > maxSize) {
          const scale = maxSize / Math.max(w, h)
          w = Math.round(w * scale); h = Math.round(h * scale)
        }
        canvas.width = w; canvas.height = h
        canvas.getContext('2d').drawImage(img, 0, 0, w, h)
        take(canvas.toDataURL('image/jpeg', 0.9))
      }
      img.onerror = () => setError('That file is not an image this browser can open.')
      img.src = reader.result
    }
    reader.readAsDataURL(file)
  }

  // Describe face with Gemini-Vision (auto on image change). Groq has no
  // image-out equivalent — when Gemini is disabled on BE the call returns
  // 503 and we surface a clear offline hint instead of a raw error.
  const describeFace = async () => {
    if (!image) return
    setDescribing(true); setError(null)
    const { data, error: err } = await geminiVision(image, 'You are describing a person for an AI portrait generator. Write a single paragraph with ONLY physical attributes. Format: "[ethnicity] [gender], [age]yo, [skin tone] skin, [hair description], [face shape], [eye details], [nose], [lips], [expression], wearing [clothing]". Example: "South Asian male, 24yo, medium brown skin, short black straight hair, oval face, dark brown eyes, medium nose, full lips, slight smile, wearing dark blue t-shirt". Be extremely specific about skin color. NO generic descriptions. NO bullet points. Just one detailed sentence.')
    if (err) setError(err)
    else setDescription(data?.reply || '')
    setDescribing(false)
  }

  // Generate styled portrait — uses (possibly user-edited) description.
  // If Gemini is offline, we still allow generation by falling back to a
  // generic "a person" prompt so the page never feels broken — users can
  // type their own description into the editor too.
  const generateStyled = async () => {
    if (!image) return
    setLoading(true); setError(null); setResult(null)

    let desc = description
    if (!desc) {
      const { data, error: visionErr } = await geminiVision(image, 'Describe this person in one sentence for an AI art generator: ethnicity, skin tone, gender, age, hair, face shape, expression, clothing. Be specific about skin color. Example: "South Asian male, 24yo, brown skin, short black hair, oval face, slight smile, blue shirt"')
      desc = data?.reply || (visionErr ? 'a person (vision description offline — type your own above for a closer match)' : 'a person')
      setDescription(desc)
    }

    const { data, error: err } = await generateImage(portrait(desc), { provider })
    if (data?.image) setResult(data.image)
    else { setError(err || 'The model sent no image back. Try again.'); check() }
    setLoading(false)
  }

  const portrait = (desc) => {
    const style = STYLES.find(s => s.id === selectedStyle)
    return `Portrait of a person who looks exactly like this: ${desc.slice(0, 600)}. Style: ${style.prompt}. IMPORTANT: match the skin tone, ethnicity, and facial features exactly as described.`
  }
  // The same words on the graphics card, under "Make one".
  const onCard = () => navigate('/ai/image?tab=t2i', { state: { words: portrait(description || 'a person') } })

  // Detect face for filters
  const detectForFilters = async () => {
    if (!image) return
    setFaceError('')
    const { data, error: err } = await analyzeFace(image)
    if (err) setFaceError('The face service is offline, so filters cannot find your face right now.')
    else if (!data?.faces?.length) setFaceError('No face found in this photo. Try one where the face is larger and looks at the camera.')
    else setFaceData(data)
  }

  const src = image || SAMPLE_URL
  const face = (image ? faceData : SAMPLE)?.faces?.[0]

  // The picture itself, loaded once for the filter and its buttons.
  const [pic, setPic] = useState(null)
  useEffect(() => {
    let gone = false
    const img = new Image()
    img.onload = () => { if (!gone) setPic(img) }
    img.src = src
    return () => { gone = true }
  }, [src])
  const ready = pic && pic.src.endsWith(src) && face

  useEffect(() => {
    if (ready && filterCanvasRef.current) drawFilter(filterCanvasRef.current, pic, face, selectedFilter)
  }, [ready, pic, face, selectedFilter])

  // Auto-detect face + auto-describe when image changes
  useEffect(() => {
    if (image) {
      detectForFilters()
      describeFace()
    }
  }, [image])

  const download = (src, name) => {
    const a = document.createElement('a')
    a.href = src; a.download = name || 'face-lab.png'; a.click()
  }


  useEffect(() => () => { streamRef.current?.getTracks().forEach(t => t.stop()) }, [])

  const reset = () => { setImage(null); setResult(null); setFaceData(null); setDescription(null); setError(null); setFaceError(''); setSelectedFilter('sunglasses') }
  const filtered = selectedFilter !== 'none' && !!ready
  const offline = error && /503|disabled|unavailable|GEMINI_DISABLED|not configured/i.test(error)
  const style = STYLES.find(s => s.id === selectedStyle)

  const dock = cameraOn ? (
    <>
      <Button variant="primary" onClick={capturePhoto} icon={<CameraOutlined />} className="min-h-[48px] px-6 text-base font-semibold">Take the photo</Button>
      <Button variant="ghost" onClick={stopCamera} className="min-h-[48px] px-4">Cancel</Button>
    </>
  ) : (
    <>
      {result ? (
        <Button variant="primary" onClick={() => download(result, `face-${selectedStyle}.png`)} icon={<DownloadOutlined />} className="min-h-[48px] px-6 text-base font-semibold">Save the portrait</Button>
      ) : image && filtered ? (
        <Button variant="primary" onClick={() => download(filterCanvasRef.current?.toDataURL('image/png'), `face-${selectedFilter}.png`)} icon={<DownloadOutlined />} className="min-h-[48px] px-6 text-base font-semibold">Save the photo</Button>
      ) : null}
      {image ? (
        <Button variant="secondary" onClick={reset} disabled={loading} className="min-h-[48px] px-5">New photo</Button>
      ) : (
        <>
          <Button variant="primary" onClick={() => fileRef.current?.click()} icon={<UploadOutlined />} className="min-h-[48px] px-6 text-base font-semibold">Upload a photo</Button>
          <Button variant="secondary" onClick={startCamera} icon={<CameraOutlined />} className="min-h-[48px] px-5">Take one</Button>
          <p className="px-1 text-[13px] text-ink-3">Or try the filters on her.</p>
        </>
      )}
    </>
  )

  return (
    <Bench
      stage={
        <Stage aria-label={image ? 'Your photo' : 'Example picture'} dock={dock}>
          {cameraOn ? (
            <video ref={videoRef} autoPlay playsInline muted className="object-cover" style={{ transform: 'scaleX(-1)' }} />
          ) : result ? (
            <Compare before={image} after={result} altBefore="Your photo" altAfter={`The portrait as ${style?.label}`} />
          ) : (
            <>
              <img src={src} alt={image ? 'Your photo' : 'Girl with a Pearl Earring by Johannes Vermeer'} className="object-contain" />
              <canvas ref={filterCanvasRef} aria-hidden hidden={!filtered} className="sight-fill object-contain" />
            </>
          )}
          {loading && <div aria-hidden className="mo-sweep sight-fill" />}
          {loading && <p role="status" className="sight-note">Painting a new portrait. This takes a few seconds.</p>}
          {cameraError && <CameraPermission icon="face" error={cameraError} onStart={startCamera} />}
          <input ref={fileRef} type="file" accept="image/*" onChange={handleUpload} className="hidden" />
          <canvas ref={captureCanvasRef} className="hidden" />
        </Stage>
      }
      panel={
        <Panel aria-label="What to do with the face">
          <CategoryRail kind="tabs" small marks={false} label="Filters or a new style" panelId="face-lab-panel" options={TABS} value={tab} onChange={setTab} />
          <div id="face-lab-panel" role="tabpanel" className="flex flex-1 flex-col pt-5">
            {tab === 'filter' ? (
              <>
                {ready ? (
                  <ul className="grid grid-cols-3 gap-2.5 sm:grid-cols-5 lg:grid-cols-4">
                    {FILTERS.map(f => (
                      <li key={f.id}>
                        <FilterButton filter={f} pic={pic} face={face} on={selectedFilter === f.id} onPick={() => { setSelectedFilter(f.id); setResult(null) }} />
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="flex flex-1 flex-col items-start gap-4" role="status">
                    <p className="text-[15px] leading-snug text-ink-2">{faceError || 'Looking for the face…'}</p>
                    {faceError && <Button variant="secondary" onClick={detectForFilters} icon={<ReloadOutlined />} className="min-h-[44px] px-5">Try again</Button>}
                  </div>
                )}
              </>
            ) : (
              <>
                <p id="lab-style" className="text-[15px] text-ink-2">Paint it as</p>
                <CategoryRail small marks={false} cell={128} label="Style" options={STYLES.map(s => ({ key: s.id, label: s.label }))} value={selectedStyle} onChange={setSelectedStyle} className="mt-2" />

                <div className="mt-5 flex items-center justify-between gap-3">
                  <label htmlFor="lab-words" className="text-[15px] text-ink-2">What the painter is told</label>
                  <Button variant="subtle" icon={<ReloadOutlined />} loading={describing} disabled={!image} onClick={describeFace} className="min-h-[44px] !px-3">Describe again</Button>
                </div>
                <Input.TextArea
                  id="lab-words"
                  value={description || ''}
                  onChange={e => setDescription(e.target.value)}
                  placeholder={describing ? 'Looking at the photo…' : 'Hair, skin, glasses, clothes. Your words shape the portrait.'}
                  autoSize={{ minRows: 3, maxRows: 7 }}
                  disabled={describing}
                  className="!mt-1 !rounded-2xl !p-4 !text-[15px]"
                />
                {speeds.length > 1 && <CategoryRail small marks={false} label="Speed" options={speeds} value={provider} onChange={setImageProvider} className="mt-4" />}
                {!make.ok && !error && (
                  <p role="status" className="mo-unfold mt-4 rounded-2xl bg-accent/10 px-4 py-3 text-[15px] leading-snug text-ink-1">
                    {make.kind === 'allowance' ? 'The free pictures are used up for now.' : 'The hosted painter is out of service right now.'} My own graphics card can paint it instead, under Make one. The words go along, and the result is shown in the public library.
                  </p>
                )}
                {offline && <p role="status" className="mo-unfold mt-4 rounded-2xl bg-accent/10 px-4 py-3 text-[15px] leading-snug text-ink-1">The automatic description is offline. Write a few words about the person yourself and it still works.</p>}

                <div className="mt-auto pt-5">
                  {image && !make.ok && !loading ? (
                    <Button variant="primary" block onClick={onCard} disabled={describing} className="min-h-[48px] text-base font-semibold">Paint it on my graphics card</Button>
                  ) : (
                    <Button variant="primary" block onClick={image ? generateStyled : () => take(SAMPLE_URL)} loading={loading} disabled={describing} className="min-h-[48px] text-base font-semibold">
                      {loading ? 'Painting' : image ? `Paint it as ${style?.label}` : 'Use this painting'}
                    </Button>
                  )}
                  {image && !make.ok && !loading && <PcOff source="picture" className="mt-3" />}
                  <p className="mt-2 text-[13px] leading-snug text-ink-3">The portrait is painted from the description, so it looks like the person but is not an exact copy.</p>
                </div>
              </>
            )}
            {error && !offline && <p role="alert" className="mo-unfold mt-4 rounded-2xl bg-accent-rose/10 px-4 py-3 text-[15px] leading-snug text-ink-1">{error}</p>}
          </div>
        </Panel>
      }
    />
  )
}

/** A filter as a small picture of itself on the face that is on the stage. */
function FilterButton({ filter, pic, face, on, onPick }) {
  const canvas = useRef(null)
  useEffect(() => {
    if (canvas.current) drawFilter(canvas.current, pic, face, filter.id, headSquare(face, pic.naturalWidth, pic.naturalHeight))
  }, [filter.id, pic, face])
  return (
    <Button variant="subtle" aria-pressed={on} onClick={onPick} className="sight-filter">
      <canvas ref={canvas} width="176" height="176" aria-hidden />
      <span>{filter.label}</span>
    </Button>
  )
}

export default FaceLab
