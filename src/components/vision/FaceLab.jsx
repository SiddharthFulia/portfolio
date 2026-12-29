import { useState, useRef, useEffect } from 'react'
import { Input, Tabs } from 'antd'
import { Button } from '../ui'
import { CameraOutlined, UploadOutlined, DownloadOutlined, ReloadOutlined } from '@ant-design/icons'
import { generateImage, geminiVision } from '../../api/ai'
import { analyzeFace } from '../../api/face'
import { Arrive, Result } from '../redesign/motion'

const IMAGE_PROVIDERS = [
  { id: 'cloudflare', label: '⚡ Instant', desc: 'Sub-second' },
  { id: 'huggingface', label: '🎨 Quality', desc: 'Slightly slower' },
]

const STYLES = [
  { id: 'anime', label: 'Anime / Cartoon', prompt: 'Convert this person into anime style art, keep the same face features, hair, and expression. Studio Ghibli style, detailed, vibrant colors.' },
  { id: 'pixar', label: 'Pixar 3D', prompt: 'Convert this person into a Pixar 3D character, same face features and expression, rendered in Pixar animation style, bright lighting.' },
  { id: 'sketch', label: 'Pencil Sketch', prompt: 'Convert this photo into a detailed pencil sketch drawing, same face, artistic, on white paper, charcoal shading.' },
  { id: 'oil', label: 'Oil Painting', prompt: 'Convert this photo into a classical oil painting, renaissance style, dramatic lighting, same face and expression.' },
  { id: 'cyberpunk', label: 'Cyberpunk', prompt: 'Convert this person into cyberpunk style, neon lights, futuristic, same face, cyber implants, dark city background.' },
  { id: 'old', label: 'Old Age', prompt: 'Show how this person would look at 80 years old, add wrinkles, grey hair, but keep the same face structure and features.' },
  { id: 'young', label: 'Young / Baby', prompt: 'Show how this person would look as a 5 year old child, keep similar face features, cute, baby face.' },
  { id: 'zombie', label: 'Zombie', prompt: 'Convert this person into a zombie, scary, pale skin, dark eyes, torn clothes, same face structure, horror style.' },
  { id: 'superhero', label: 'Superhero', prompt: 'Convert this person into a Marvel superhero, wearing a superhero suit, dramatic pose, same face, epic background.' },
  { id: 'professional', label: 'Professional Headshot', prompt: 'Make this into a professional corporate headshot, studio lighting, neutral background, same person, sharp, LinkedIn ready.' },
]

const FILTERS = [
  { id: 'none', label: 'None' },
  { id: 'sunglasses', label: 'Sunglasses' },
  { id: 'mustache', label: 'Mustache' },
  { id: 'crown', label: 'Crown' },
  { id: 'hearts', label: 'Heart Eyes' },
  { id: 'devil', label: 'Devil Horns' },
  { id: 'halo', label: 'Angel Halo' },
  { id: 'tears', label: 'Tears' },
  { id: 'blush', label: 'Blush' },
  { id: 'pixelate', label: 'Pixelate Face' },
]

const FaceLab = () => {
  const [image, setImage] = useState(null)
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [selectedStyle, setSelectedStyle] = useState('anime')
  const [selectedFilter, setSelectedFilter] = useState('none')
  const [faceData, setFaceData] = useState(null)
  const [faceError, setFaceError] = useState('')
  const [description, setDescription] = useState(null)
  const [describing, setDescribing] = useState(false)
  const [imageProvider, setImageProvider] = useState('cloudflare')
  const fileRef = useRef(null)
  const videoRef = useRef(null)
  const captureCanvasRef = useRef(null)
  const streamRef = useRef(null)
  const filterCanvasRef = useRef(null)
  const [cameraOn, setCameraOn] = useState(false)

  const startCamera = async () => {
    setError(null)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } }, audio: false })
      streamRef.current = stream
      setCameraOn(true)
    } catch { setError('Camera access denied. Allow it for this site in your browser, or upload a photo instead.') }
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

  const capturePhoto = () => {
    const video = videoRef.current
    if (!video || video.readyState < 2) return
    const canvas = captureCanvasRef.current || document.createElement('canvas')
    canvas.width = video.videoWidth; canvas.height = video.videoHeight
    canvas.getContext('2d').drawImage(video, 0, 0)
    setImage(canvas.toDataURL('image/jpeg', 0.8))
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
        setImage(canvas.toDataURL('image/jpeg', 0.9))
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

    const style = STYLES.find(s => s.id === selectedStyle)
    const prompt = `Portrait of a person who looks exactly like this: ${desc.slice(0, 600)}. Style: ${style.prompt}. IMPORTANT: match the skin tone, ethnicity, and facial features exactly as described.`

    const { data, error: err } = await generateImage(prompt, { provider: imageProvider })
    if (err) setError(err)
    else if (data?.image) setResult(data.image)
    else setError('The model sent no image back. Try again.')
    setLoading(false)
  }

  // Detect face for filters
  const detectForFilters = async () => {
    if (!image) return
    setFaceError('')
    const { data, error: err } = await analyzeFace(image)
    if (err) setFaceError('The face service is offline, so filters cannot find your face right now.')
    else if (!data?.faces?.length) setFaceError('No face found in this photo. Try one where the face is larger and looks at the camera.')
    else setFaceData(data)
  }

  // Draw filter on canvas
  useEffect(() => {
    if (!image || selectedFilter === 'none' || !faceData?.faces?.length) return
    const canvas = filterCanvasRef.current
    if (!canvas) return

    const img = new Image()
    img.onload = () => {
      canvas.width = img.width; canvas.height = img.height
      const ctx = canvas.getContext('2d')
      ctx.drawImage(img, 0, 0)

      const face = faceData.faces[0]
      const bb = face.boundingBox
      if (!bb) return

      const cx = bb.x + bb.width / 2
      const cy = bb.y + bb.height / 2

      ctx.font = `${bb.width * 0.4}px serif`
      ctx.textAlign = 'center'

      switch (selectedFilter) {
        case 'sunglasses':
          ctx.font = `${bb.width * 0.5}px serif`
          ctx.fillText('🕶️', cx, bb.y + bb.height * 0.4)
          break
        case 'mustache':
          ctx.font = `${bb.width * 0.3}px serif`
          ctx.fillText('🥸', cx, bb.y + bb.height * 0.65)
          break
        case 'crown':
          ctx.font = `${bb.width * 0.4}px serif`
          ctx.fillText('👑', cx, bb.y - bb.height * 0.05)
          break
        case 'hearts':
          ctx.font = `${bb.width * 0.25}px serif`
          ctx.fillText('❤️', bb.x + bb.width * 0.25, bb.y + bb.height * 0.35)
          ctx.fillText('❤️', bb.x + bb.width * 0.75, bb.y + bb.height * 0.35)
          break
        case 'devil':
          ctx.font = `${bb.width * 0.25}px serif`
          ctx.fillText('😈', bb.x + bb.width * 0.2, bb.y - bb.height * 0.05)
          ctx.fillText('😈', bb.x + bb.width * 0.8, bb.y - bb.height * 0.05)
          break
        case 'halo':
          ctx.font = `${bb.width * 0.3}px serif`
          ctx.fillText('😇', cx, bb.y - bb.height * 0.15)
          break
        case 'tears':
          ctx.font = `${bb.width * 0.15}px serif`
          ctx.fillText('💧', bb.x + bb.width * 0.3, bb.y + bb.height * 0.55)
          ctx.fillText('💧', bb.x + bb.width * 0.7, bb.y + bb.height * 0.55)
          break
        case 'blush':
          ctx.fillStyle = 'rgba(255,100,100,0.3)'
          ctx.beginPath(); ctx.ellipse(bb.x + bb.width * 0.2, bb.y + bb.height * 0.6, bb.width * 0.12, bb.width * 0.08, 0, 0, Math.PI * 2); ctx.fill()
          ctx.beginPath(); ctx.ellipse(bb.x + bb.width * 0.8, bb.y + bb.height * 0.6, bb.width * 0.12, bb.width * 0.08, 0, 0, Math.PI * 2); ctx.fill()
          break
        case 'pixelate': {
          const px = 10
          const region = ctx.getImageData(bb.x, bb.y, bb.width, bb.height)
          for (let y = 0; y < region.height; y += px) {
            for (let x = 0; x < region.width; x += px) {
              const i = (y * region.width + x) * 4
              const r = region.data[i], g = region.data[i+1], b = region.data[i+2]
              for (let dy = 0; dy < px && y+dy < region.height; dy++) {
                for (let dx = 0; dx < px && x+dx < region.width; dx++) {
                  const j = ((y+dy) * region.width + (x+dx)) * 4
                  region.data[j] = r; region.data[j+1] = g; region.data[j+2] = b
                }
              }
            }
          }
          ctx.putImageData(region, bb.x, bb.y)
          break
        }
      }
    }
    img.src = image
  }, [image, selectedFilter, faceData])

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

  return (
    <div className="space-y-6">
      {/* Image source */}
      {!image ? (
        <div className="space-y-4">
          {cameraOn ? (
            <div className="rounded-xl overflow-hidden border border-line-strong bg-bg relative mx-auto" style={{ width: '100%', maxWidth: 480 }}>
              <div style={{ position: 'relative', width: '100%', paddingBottom: '75%' }}>
                <video ref={videoRef} autoPlay playsInline muted
                  style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', objectFit: 'cover', transform: 'scaleX(-1)' }} />
              </div>
              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-2">
                <Button variant="primary" onClick={capturePhoto} icon={<CameraOutlined />}>Capture</Button>
                <Button onClick={stopCamera}>Cancel</Button>
              </div>
            </div>
          ) : (
            <div className="flex gap-3">
              <Button size="large" icon={<CameraOutlined />} onClick={startCamera}>Take Photo</Button>
              <Button size="large" icon={<UploadOutlined />} onClick={() => fileRef.current?.click()}>Upload Photo</Button>
            </div>
          )}
          <input ref={fileRef} type="file" accept="image/*" onChange={handleUpload} className="hidden" />
          <canvas ref={captureCanvasRef} className="hidden" />
        </div>
      ) : (
        <div className="space-y-4">
          {/* Original + result side by side */}
          <Arrive watch={!!result}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl overflow-hidden border border-line-strong bg-bg relative">
              {selectedFilter !== 'none' && faceData ? (
                <canvas ref={filterCanvasRef} className="w-full max-h-80 object-contain" />
              ) : (
                <img src={image} alt="Your photo" className="w-full max-h-80 object-contain" />
              )}
              <div className="absolute top-2 left-2 px-2 py-1 bg-black/60 rounded text-[10px] text-white">Original</div>
            </div>

            {result && (
              <div className="rounded-xl overflow-hidden border border-line-strong bg-bg relative">
                <Result on={result} how="scan"><img src={result} alt="AI Generated" className="w-full max-h-80 object-contain" /></Result>
                <div className="absolute top-2 left-2 px-2 py-1 bg-black/60 rounded text-[10px] text-white">AI Generated</div>
                <Button size="small" icon={<DownloadOutlined />} className="!absolute top-2 right-2"
                  onClick={() => download(result, `face-${selectedStyle}.png`)}>Save</Button>
              </div>
            )}
          </div>
          </Arrive>

          <div className="flex gap-2">
            <Button size="small" onClick={() => { setImage(null); setResult(null); setFaceData(null); setDescription(null); setError(null); setSelectedFilter('none') }}>
              New Photo
            </Button>
            {selectedFilter !== 'none' && faceData && (
              <Button size="small" icon={<DownloadOutlined />}
                onClick={() => download(filterCanvasRef.current?.toDataURL('image/png'), `face-${selectedFilter}.png`)}>
                Save Filtered
              </Button>
            )}
          </div>
        </div>
      )}

      {image && (
        <Tabs defaultActiveKey="style" items={[
          {
            key: 'style', label: 'AI Style Transfer',
            children: (
              <div className="space-y-4">
                {/* Editable AI description */}
                <div className="p-3 bg-surface-2/50 border border-line-strong rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-ink-3 text-[10px] font-semibold uppercase">AI Description (editable)</p>
                    <Button size="small" icon={<ReloadOutlined />} loading={describing} onClick={describeFace}>
                      Re-describe
                    </Button>
                  </div>
                  <Input.TextArea
                    value={description || ''}
                    onChange={e => setDescription(e.target.value)}
                    placeholder={describing ? 'Analyzing face...' : 'Description will appear here. Edit it to tweak skin tone, clothing, expression, etc.'}
                    autoSize={{ minRows: 3, maxRows: 8 }}
                    disabled={describing}
                  />
                  <p className="text-ink-3 text-[10px] mt-1.5">Tip: edit this text to control the output — change clothing color, hair style, expression, background, anything.</p>
                </div>

                {/* Style picker */}
                <div>
                  <p className="text-ink-3 text-[10px] font-semibold uppercase tracking-wider mb-2">Style</p>
                  <div data-mo-tabs className="flex flex-wrap gap-2">
                    {STYLES.map(s => (
                      <button key={s.id} aria-pressed={selectedStyle === s.id} onClick={() => setSelectedStyle(s.id)}
                        className={`px-3 py-1.5 min-h-[44px] sm:min-h-[36px] rounded-lg text-xs font-semibold transition-colors ${
                          selectedStyle === s.id ? 'bg-accent text-accent-ink' : 'bg-surface-2 text-ink-2 hover:bg-surface-1'
                        }`}>{s.label}</button>
                    ))}
                  </div>
                </div>

                {/* Provider picker */}
                <div>
                  <p className="text-ink-3 text-[10px] font-semibold uppercase tracking-wider mb-2">Provider</p>
                  <div data-mo-tabs="frame" className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {IMAGE_PROVIDERS.map(p => (
                      <button key={p.id} aria-pressed={imageProvider === p.id} onClick={() => setImageProvider(p.id)}
                        className={`p-2.5 rounded-lg border text-left transition-colors ${
                          imageProvider === p.id
                            ? 'border-accent bg-accent/10'
                            : 'border-line-strong bg-surface-2/40 hover:bg-surface-2'
                        }`}>
                        <div className={`text-xs font-semibold ${imageProvider === p.id ? 'text-accent' : 'text-ink-2'}`}>{p.label}</div>
                        <div className="text-[10px] text-ink-3 mt-0.5">{p.desc}</div>
                      </button>
                    ))}
                  </div>
                </div>

                <Button variant="primary" onClick={generateStyled} loading={loading} disabled={!image || describing}>
                  {loading ? 'Generating...' : `Generate ${STYLES.find(s => s.id === selectedStyle)?.label}`}
                </Button>

                <p className="text-ink-3 text-[10px]">Note: AI generates a new portrait inspired by the description. It won't be an exact copy of your face — think of it as "what would someone matching my description look like in this style".</p>
              </div>
            )
          },
          {
            key: 'filter', label: 'Face Filters',
            children: (
              <div className="space-y-4">
                <div data-mo-tabs className="flex flex-wrap gap-2">
                  {FILTERS.map(f => (
                    <button key={f.id} aria-pressed={selectedFilter === f.id} onClick={() => setSelectedFilter(f.id)} disabled={!faceData && f.id !== 'none'}
                      className={`px-3 py-1.5 min-h-[44px] sm:min-h-[36px] rounded-lg text-xs font-semibold transition-colors ${
                        selectedFilter === f.id ? 'bg-accent text-accent-ink' : 'bg-surface-2 text-ink-2 hover:bg-surface-1 disabled:opacity-40 disabled:cursor-not-allowed'
                      }`}>{f.label}</button>
                  ))}
                </div>
                {!faceData && (faceError ? (
                  <div className="flex flex-wrap items-center gap-3">
                    <p role="status" className="text-ink-2 text-xs">{faceError}</p>
                    <Button size="small" onClick={detectForFilters}>Try again</Button>
                  </div>
                ) : <p className="text-ink-3 text-xs">Detecting face...</p>)}
              </div>
            )
          },
        ]} />
      )}

      {error && (
        <div className="mo-unfold p-4 bg-surface-2/60 border border-line-strong rounded-xl">
          {/503|disabled|unavailable|GEMINI_DISABLED|not configured/i.test(error) ? (
            <>
              <p className="text-accent text-sm font-semibold">Auto face description is offline</p>
              <p className="text-ink-2 text-xs mt-1 leading-relaxed">
                The vision-to-text lane is currently disabled. You can still
                generate styled portraits — type a short description of yourself
                in the editor above (skin tone, hair, expression, outfit) and the
                style transfer will use that.
              </p>
            </>
          ) : (
            <p className="text-rose-brand text-sm">{error}</p>
          )}
        </div>
      )}
    </div>
  )
}

export default FaceLab
