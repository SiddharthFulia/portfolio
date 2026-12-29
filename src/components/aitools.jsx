// Shared AI tool components, embedded by the Image, Audio and Summarizer pages.

import { useState, useRef, useEffect } from 'react'
import { Input, Select } from 'antd'
import { Button, Slider } from './ui'
import {
  PictureOutlined, SoundOutlined, FileTextOutlined, EyeOutlined,
  DownloadOutlined, CopyOutlined, CheckOutlined,
} from '@ant-design/icons'
import { generateImage, geminiVision, summarizeText, textToSpeech } from '../api/ai'
import ReactMarkdown from 'react-markdown'
import CameraCapture from './CameraCapture'
import { notice } from '../lib/notice'
import { aiError } from '../lib/aiError'
import { Result, Roll, send } from './redesign/motion'
import Wave from './redesign/motion/Wave'

const P = 'animate-pulse bg-surface-2 rounded-xl'

// ─── Fast Image Gen ───
// Two routing tiers — neutral labels keep the user from caring about
// which third-party host runs it. Internally still routed to Cloudflare
// and HuggingFace respectively (`id` stays the same), only the label
// the user sees changes.
const PROVIDERS = [
  { id: 'cloudflare',  label: '⚡ Instant',  desc: 'Sub-second · best for quick iterations' },
  { id: 'huggingface', label: '🎨 Quality',  desc: 'Slightly slower · richer detail' },
]

const BUSY = /429|rate.?limit|quota|too many/i

export function FastImageGen() {
  const [prompt, setPrompt] = useState('')
  const [image, setImage] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [provider, setProvider] = useState('cloudflare')

  const generate = async () => {
    if (!prompt.trim()) return
    setLoading(true); setError(null); setImage(null)
    const { data, error: err } = await generateImage(prompt.trim(), { provider })
    if (err) setError(err)
    else if (data?.image) setImage(data.image)
    else setError('The model sent no image back. Try again or reword the prompt.')
    setLoading(false)
  }

  const download = () => {
    if (!image) return
    const a = document.createElement('a')
    a.href = image; a.download = `ai-${Date.now()}.png`; a.click()
  }

  return (
    <div className="space-y-5">
      <div>
        <p className="text-ink-3 text-[10px] font-semibold uppercase tracking-wider mb-2">Provider</p>
        <div data-mo-tabs="frame" className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {PROVIDERS.map(p => (
            <button key={p.id} aria-pressed={provider === p.id} onClick={() => setProvider(p.id)}
              className={`p-3 rounded-lg border text-left transition-colors ${
                provider === p.id
                  ? 'border-fuchsia-500 bg-fuchsia-500/10'
                  : 'border-line-strong bg-surface-2/40 hover:bg-surface-2'
              }`}>
              <div className={`text-sm font-semibold ${provider === p.id ? 'text-[color-mix(in_srgb,theme(colors.accent.fuchsia)_55%,rgb(var(--ink-1-c)))]' : 'text-ink-2'}`}>{p.label}</div>
              <div className="text-[10px] text-ink-3 mt-0.5">{p.desc}</div>
            </button>
          ))}
        </div>
      </div>

      <div className="flex gap-2">
        <Input.TextArea id="fast-prompt" value={prompt} onChange={e => setPrompt(e.target.value)}
          placeholder="A futuristic city at sunset, cyberpunk style, neon lights..."
          autoSize={{ minRows: 2, maxRows: 4 }} className="flex-1" />
        <Button variant="primary" onClick={generate} loading={loading} disabled={!prompt.trim()}
          icon={<PictureOutlined />} style={{ height: 'auto', minHeight: 60 }}>
          {loading ? 'Generating…' : 'Generate'}
        </Button>
      </div>

      <div className="flex flex-wrap gap-2">
        {['A majestic dragon in space', 'Cute robot reading a book', 'Abstract colorful fluid art', 'Cyberpunk Tokyo street', 'Watercolor mountain landscape'].map(s => (
          <button key={s} onClick={(e) => { setPrompt(s); send(e.currentTarget, document.getElementById('fast-prompt'), { nudge: false }) }}
            className="max-sm:min-h-[44px] px-3 py-1.5 bg-surface-2 hover:bg-surface-1 text-ink-2 text-xs rounded-lg transition-colors">{s}</button>
        ))}
      </div>

      {error && (
        <div className="p-4 bg-surface-2/60 border border-line-strong rounded-xl">
          <p className="text-accent text-sm font-medium">
            {BUSY.test(error) ? 'High demand right now' : 'Generation failed'}
          </p>
          <p className="text-ink-3 text-xs mt-0.5">
            {error.includes('loading') ? 'The AI model is warming up. Please try again in 30 seconds.' :
             BUSY.test(error) ? 'Too many requests. Please wait a moment and try again.' : aiError(error)}
          </p>
        </div>
      )}

      {loading && <div className={`${P} h-80 w-full flex items-center justify-center`}><span className="text-ink-3 text-sm">Generating image…</span></div>}

      {image && (
        <div className="rounded-2xl overflow-hidden border border-line-strong">
          <Result on={image} how="scan"><img src={image} alt={prompt} className="w-full max-h-[500px] object-contain bg-bg" /></Result>
          <div className="flex items-center justify-between p-3 bg-surface-2/60">
            <span className="text-ink-2 text-xs truncate max-w-[70%]" title={prompt}>{prompt}</span>
            <Button icon={<DownloadOutlined />} onClick={download} size="small">Download</Button>
          </div>
        </div>
      )}

      {!image && !loading && !error && (
        <div className="h-64 rounded-2xl border border-line bg-surface-1/50 flex items-center justify-center">
          <div className="text-center text-ink-3"><PictureOutlined style={{ fontSize: 40 }} /><p className="text-sm mt-2">Type a prompt and click Generate</p></div>
        </div>
      )}
    </div>
  )
}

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

// ─── Fast TTS (Browser + Cloud) ───
const CLOUD_VOICES = [
  { value: 'en-US-Standard-A', label: 'US Female A' },
  { value: 'en-US-Standard-B', label: 'US Male B' },
  { value: 'en-US-Standard-C', label: 'US Female C' },
  { value: 'en-US-Standard-D', label: 'US Male D' },
  { value: 'en-GB-Standard-A', label: 'UK Female A' },
  { value: 'en-GB-Standard-B', label: 'UK Male B' },
  { value: 'en-IN-Standard-A', label: 'India Female A' },
  { value: 'en-IN-Standard-B', label: 'India Male B' },
  { value: 'hi-IN-Standard-A', label: 'Hindi Female' },
  { value: 'hi-IN-Standard-B', label: 'Hindi Male' },
]

export function FastTTS() {
  const [text, setText] = useState('')
  const [mode, setMode] = useState('browser')
  const [speaking, setSpeaking] = useState(false)
  const [voices, setVoices] = useState([])
  const [selectedVoice, setSelectedVoice] = useState('')
  const [rate, setRate] = useState(1)
  const [pitch, setPitch] = useState(1)
  const [cloudVoice, setCloudVoice] = useState('en-US-Standard-D')
  const [audio, setAudio] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    const loadVoices = () => {
      const v = window.speechSynthesis?.getVoices() || []
      setVoices(v)
      if (v.length && !selectedVoice) setSelectedVoice(v[0].name)
    }
    loadVoices()
    window.speechSynthesis?.addEventListener('voiceschanged', loadVoices)
    return () => window.speechSynthesis?.removeEventListener('voiceschanged', loadVoices)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Leaving the page must not leave the voice talking
  useEffect(() => () => window.speechSynthesis?.cancel(), [])

  const speakBrowser = () => {
    if (!text.trim()) return
    if (!window.speechSynthesis) { notice.error('This browser has no built-in voice. Use Cloud Voice instead.'); return }
    window.speechSynthesis.cancel()
    const u = new SpeechSynthesisUtterance(text.trim())
    const voice = voices.find(v => v.name === selectedVoice)
    if (voice) u.voice = voice
    u.rate = rate; u.pitch = pitch
    u.onstart = () => setSpeaking(true)
    u.onend = () => setSpeaking(false)
    u.onerror = () => setSpeaking(false)
    window.speechSynthesis.speak(u)
  }

  const speakCloud = async () => {
    if (!text.trim()) return
    setLoading(true); setError(null); setAudio(null)
    const { data, error: err } = await textToSpeech(text.trim(), { voice: cloudVoice })
    if (err) setError(err)
    else if (data?.audio) setAudio(data.audio)
    else setError('No audio came back')
    setLoading(false)
  }

  const switchMode = (m) => { stop(); setMode(m) }

  const stop = () => { window.speechSynthesis?.cancel(); setSpeaking(false) }

  return (
    <div className="space-y-5">
      <div className="flex gap-2">
        <Button size="small" variant={mode === 'browser' ? 'primary' : 'secondary'}
          onClick={() => switchMode('browser')}>🌐 Browser Voice</Button>
        <Button size="small" variant={mode === 'cloud' ? 'primary' : 'secondary'}
          onClick={() => switchMode('cloud')}>☁ Cloud Voice</Button>
      </div>

      <Input.TextArea value={text} onChange={e => setText(e.target.value)}
        placeholder="Type text to hear it spoken…"
        autoSize={{ minRows: 3, maxRows: 6 }}
        maxLength={mode === 'cloud' ? 200 : undefined}
        showCount={mode === 'cloud'} />

      {mode === 'browser' ? (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="text-xs text-ink-2 mb-1 block">Voice</label>
              <Select value={selectedVoice} onChange={setSelectedVoice} size="small" style={{ width: '100%' }}
                showSearch filterOption={(input, option) => (option?.label ?? '').toLowerCase().includes(input.toLowerCase())}
                options={voices.map(v => ({ value: v.name, label: `${v.name} (${v.lang})` }))} />
            </div>
            <div>
              <label className="text-xs text-ink-2 mb-1 block">Speed: {rate}×</label>
              <Slider accent="fuchsia" min={0.5} max={2} step={0.1} value={rate} onChange={setRate} />
            </div>
            <div>
              <label className="text-xs text-ink-2 mb-1 block">Pitch: {pitch}</label>
              <Slider accent="fuchsia" min={0.5} max={2} step={0.1} value={pitch} onChange={setPitch} />
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="primary" onClick={speakBrowser} disabled={!text.trim() || speaking}
              icon={<SoundOutlined />}>{speaking ? 'Speaking…' : 'Speak'}</Button>
            {speaking && <Button onClick={stop} variant="danger" className="mo-from-right">Stop</Button>}
          </div>
        </>
      ) : (
        <>
          <div>
            <label className="text-xs text-ink-2 mb-1 block">Voice</label>
            <Select value={cloudVoice} onChange={setCloudVoice} size="small" style={{ width: 220 }} options={CLOUD_VOICES} />
          </div>
          <Button variant="primary" onClick={speakCloud} loading={loading} disabled={!text.trim()}
            icon={<SoundOutlined />}>{loading ? 'Generating…' : 'Generate Audio'}</Button>
          {error && (
            <div className="p-4 bg-surface-2/60 border border-line-strong rounded-xl">
              <p className="text-accent text-sm font-medium">Cloud TTS unavailable</p>
              <p className="text-ink-3 text-xs mt-1 break-words">{error}</p>
              <p className="text-ink-3 text-xs mt-1">Browser Voice always works: instant, no setup.</p>
              <Button size="small" className="mt-2" onClick={() => setMode('browser')}>Switch to Browser Voice</Button>
            </div>
          )}
          {audio && (
            <div className="mo-unfold p-4 bg-surface-1 border border-line-strong rounded-xl">
              <Wave src={audio}><audio controls src={audio} className="w-full" /></Wave>
              <Button size="small" className="mt-2" icon={<DownloadOutlined />}
                onClick={() => { const a = document.createElement('a'); a.href = audio; a.download = 'speech.mp3'; a.click() }}>
                Download MP3
              </Button>
            </div>
          )}
        </>
      )}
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
