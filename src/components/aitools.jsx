// VisionAI, which explains a picture. Not shown at the moment, see ImageEnhancer.jsx.

import { useState, useRef } from 'react'
import { Input } from 'antd'
import { Button } from './ui'
import { PictureOutlined, EyeOutlined } from '@ant-design/icons'
import { geminiVision } from '../api/ai'
import ReactMarkdown from 'react-markdown'
import CameraCapture from './CameraCapture'

const P = 'animate-pulse bg-surface-2 rounded-xl'

// ─── Vision AI (Gemini Vision) ───
// Gemini image-out is the only model that performs vision-to-text here;
// Groq has no equivalent. When BE returns 503 / disabled, the panel
// surfaces a "feature offline" hint instead of a raw error string.
export function VisionAI() {
  const [image, setImage] = useState(null)
  const [prompt, setPrompt] = useState('Describe this image in detail.')
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const fileRef = useRef(null)

  const handleUpload = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => setImage(reader.result)
    reader.readAsDataURL(file)
  }

  const analyze = async () => {
    if (!image) return
    setLoading(true); setError(null); setResult(null)
    const { data, error: err } = await geminiVision(image, prompt)
    if (err) setError(err)
    else if (data?.reply) setResult(data.reply)
    setLoading(false)
  }

  const isOffline = !!error && /503|disabled|unavailable|GEMINI_DISABLED|not configured/i.test(error)

  return (
    <div className="space-y-5">
      <div className="flex gap-2">
        <Input value={prompt} onChange={e => setPrompt(e.target.value)}
          placeholder="What do you want to know about this image?"
          className="flex-1" size="large" />
        <Button variant="primary" onClick={analyze} loading={loading} disabled={!image}
          icon={<EyeOutlined />} size="large">Analyze</Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          {image ? (
            <div className="rounded-xl overflow-hidden border border-line-strong">
              <img src={image} alt="Upload" className="w-full max-h-80 object-contain bg-bg" />
              <div className="p-2 flex justify-between">
                <Button size="small" onClick={() => fileRef.current?.click()}>Change</Button>
                <Button size="small" onClick={() => { setImage(null); setResult(null) }}>Clear</Button>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="h-48 rounded-xl border-2 border-dashed border-line-strong flex items-center justify-center cursor-pointer hover:border-ink-3/60 transition-colors"
                onClick={() => fileRef.current?.click()}>
                <div className="text-center text-ink-3"><PictureOutlined style={{ fontSize: 40 }} /><p className="text-sm mt-2">Click to upload image</p></div>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex-1 h-px bg-surface-2" />
                <span className="text-[10px] uppercase tracking-wider text-ink-3">or snap</span>
                <div className="flex-1 h-px bg-surface-2" />
              </div>
              <CameraCapture accentColor="#22d3ee" onSnap={(dataUrl) => setImage(dataUrl)} />
            </div>
          )}
          <input ref={fileRef} type="file" accept="image/*" onChange={handleUpload} className="hidden" />
        </div>

        <div>
          {loading && <div className={`${P} h-64`} />}
          {isOffline && (
            <div className="p-4 bg-amber-900/20 border border-amber-700/40 rounded-xl">
              <p className="text-amber-300 text-sm font-semibold">Image vision is offline</p>
              <p className="text-ink-2 text-xs mt-1 leading-relaxed">
                The image-vision lane is currently disabled. Use the
                <span className="text-cyan-300"> AI Chat</span> page and pick a Studio Pro
                vision model (Qwen2.5-VL, Llama Vision) for image Q&amp;A — Groq alternatives
                handle text-based image guidance.
              </p>
            </div>
          )}
          {error && !isOffline && <div role="alert" className="p-4 bg-accent-rose/10 border border-accent-rose/40 rounded-xl text-rose-brand text-sm">{error}</div>}
          {result && (
            <div className="p-4 bg-surface-1 border border-line-strong rounded-xl max-h-80 overflow-y-auto">
              <div className="text-sm text-ink-1 leading-relaxed">
                <ReactMarkdown>{result}</ReactMarkdown>
              </div>
            </div>
          )}
          {!result && !loading && !error && (
            <div className="h-64 rounded-xl border border-line bg-surface-1/50 flex items-center justify-center text-ink-3 text-sm">
              Upload an image and click Analyze
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
