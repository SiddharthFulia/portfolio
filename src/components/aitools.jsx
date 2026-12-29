// Shared AI tool components, embedded by the Summarizer page.

import { useState, useRef, useEffect } from 'react'
import { Input } from 'antd'
import { Button } from './ui'
import {
  PictureOutlined, FileTextOutlined, EyeOutlined,
  CopyOutlined, CheckOutlined,
} from '@ant-design/icons'
import { geminiVision, summarizeText } from '../api/ai'
import ReactMarkdown from 'react-markdown'
import CameraCapture from './CameraCapture'
import { notice } from '../lib/notice'
import { aiError } from '../lib/aiError'
import { Result, Roll } from './redesign/motion'
import Wave from './redesign/motion/Wave'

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

// Counts from the length of the original down to the length of the summary.
function Shorter({ from, to }) {
  const [n, setN] = useState(from)
  useEffect(() => { setN(to) }, [to])
  return <Roll quiet value={n.toLocaleString()} />
}

const words = (s) => s.trim().split(/\s+/).filter(Boolean).length
const sentences = (s) => s.match(/[^.!?\n]*[.!?\n]+\s*|[^.!?\n]+$/g) || [s]

// ─── Summarizer ───
export function Summarizer() {
  const [text, setText] = useState('')
  const [summary, setSummary] = useState('')
  const [cutAt, setCutAt] = useState(0)
  const [length, setLength] = useState(0) // words of the text that was sent
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [copied, setCopied] = useState(false)

  const summarize = async () => {
    if (!text.trim()) return
    setLoading(true); setError(null); setSummary(''); setLength(words(text))
    const { data, error: err } = await summarizeText(text.trim())
    if (err) setError(err)
    else if (data?.summary) { setSummary(data.summary); setCutAt(data.truncated ? data.readChars : 0) }
    else setError('The model sent no summary back. Try again.')
    setLoading(false)
  }

  const copy = async () => {
    try { await navigator.clipboard.writeText(summary) }
    catch { notice.error('Could not copy — select the text and copy it by hand'); return }
    setCopied(true); setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="space-y-5">
      <Input.TextArea value={text} onChange={e => setText(e.target.value)}
        placeholder="Paste a long article or text to summarize…"
        autoSize={{ minRows: 5, maxRows: 10 }} />
      <Button variant="primary" onClick={summarize} loading={loading} disabled={!text.trim()}
        icon={<FileTextOutlined />}>
        {loading ? 'Summarizing…' : 'Summarize'}
      </Button>
      {error && <div role="alert" className="mo-unfold p-4 bg-accent-rose/10 border border-accent-rose/40 rounded-xl text-rose-brand text-sm">{aiError(error)}</div>}
      {summary && (
        <div className="mo-unfold p-4 bg-surface-1 border border-line-strong rounded-xl">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-ink-3 font-semibold uppercase">
              Summary
              <span className="font-normal normal-case tabular-nums"> · <Shorter from={length} to={words(summary)} /> words from {length.toLocaleString()}</span>
            </span>
            <Button size="small" icon={copied ? <CheckOutlined className="mo-pop" /> : <CopyOutlined />} onClick={copy}>
              {copied ? 'Copied' : 'Copy'}
            </Button>
          </div>
          {/* Sentence by sentence. */}
          <Result on={summary} how="lines">
            <p className="text-ink-1 text-sm leading-relaxed whitespace-pre-wrap break-words">{sentences(summary).map((s, i) => <span key={i}>{s}</span>)}</p>
          </Result>
          {cutAt > 0 && <p className="text-ink-3 text-xs mt-3">This covers only the first {cutAt.toLocaleString()} characters of your text.</p>}
        </div>
      )}
    </div>
  )
}
