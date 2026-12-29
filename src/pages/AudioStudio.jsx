import { useState, useEffect, useRef } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { Input, Select, Tooltip, Upload, Alert } from 'antd'
import { notice } from '../lib/notice'
import { CustomerServiceOutlined, ThunderboltOutlined, DownloadOutlined, ReloadOutlined, BulbOutlined, CheckOutlined, CloseOutlined, DeleteOutlined, UploadOutlined, CopyOutlined, SyncOutlined, SoundOutlined, AudioOutlined, EditOutlined, ScissorOutlined, VideoCameraOutlined, DesktopOutlined } from '@ant-design/icons'
import { submitAudio, getAudioStatus, listAudioJobs, audioBulkAction, transcribeAudio, fileToDataUrl } from '../api/ai'
import PromptHelper from '../components/PromptHelper'
import StudioLibrary, { SelectCheckbox } from '../components/StudioLibrary'
import AudioRecorder from '../components/AudioRecorder'
import VoiceCloneAnalysis from '../components/VoiceCloneAnalysis'
import { FastTTS } from '../components/aitools'
import useQueryState from '../hooks/useQueryState'
import { watchJob } from '../lib/jobWatcher'
import { aiError } from '../lib/aiError'
import { saveFile } from '../lib/saveFile'
import { Button, Slider, WorkerPulse, WorkerWait } from '../components/ui'
import AmbientBackdrop from '../components/redesign/ui/AmbientBackdrop'
import { Arrive } from '../components/redesign/motion'
import Wave from '../components/redesign/motion/Wave'

const KINDS = [
  { value: 'fast-tts',     label: 'Fast TTS',          icon: <ThunderboltOutlined />, blurb: 'Instant TTS via Browser voice or Cloud — no queue, sub-second.',       defaultModel: 'browser-or-cloud' },
  { value: 'music',        label: 'Music',             icon: <CustomerServiceOutlined />, blurb: 'Background tracks, soundtracks, loops. Best for video soundtracks.',  defaultModel: 'musicgen' },
  { value: 'sfx',          label: 'SFX / Ambience',    icon: <SoundOutlined />, blurb: 'One-shot effects, foley, drones, ambient textures.',                   defaultModel: 'stable-audio' },
  { value: 'tts',          label: 'Text → Speech',     icon: <AudioOutlined />, blurb: 'Heavy-duty multilingual TTS via Bark on 5090.',                       defaultModel: 'bark' },
  { value: 'stt',          label: 'Speech → Text',     icon: <EditOutlined />, blurb: 'Upload audio → transcript. Whisper, 99 languages, auto-detect.',      defaultModel: 'whisper' },
  { value: 'separate',     label: 'Stem Split',        icon: <ScissorOutlined />, blurb: 'Split a song into vocals / drums / bass / other. Demucs on 5090.',    defaultModel: 'htdemucs' },
  { value: 'voice-clone',  label: 'Voice Clone',       icon: <AudioOutlined />, blurb: 'Upload a 6-30s clip + text → speech in that voice (XTTS-v2, 5090).',  defaultModel: 'xtts-v2' },
  { value: 'voice-sing',   label: 'Cloned Singing',    icon: <CustomerServiceOutlined />, blurb: 'Voice clone rides a melody track to sing your lyrics (XTTS+RVC).',     defaultModel: 'xtts-v2+rvc' },
  // Lip sync has its own page (Mimic, in the Video studio). The card stays
  // here because people look for it under audio; picking it opens that page.
  { value: 'lipsync',      label: 'Lip Sync',          icon: <VideoCameraOutlined />, blurb: 'Audio + portrait → talking-head video. LatentSync · MuseTalk · LivePortrait.', defaultModel: 'latentsync' },
]

const MODELS = {
  music:       [{ value: 'musicgen',     label: 'MusicGen Small',        blurb: 'Meta MusicGen — fast, music-tuned. Up to 30s.' }],
  sfx:         [{ value: 'stable-audio', label: 'Stable Audio Open 1.0', blurb: 'Stability AI — best for non-music SFX up to 47s.' }],
  tts:         [{ value: 'bark',         label: 'Bark',                  blurb: 'Multilingual TTS with voice presets. Suno research.' }],
  stt:         [{ value: 'whisper',      label: 'Whisper large-v3',      blurb: 'Whisper transcription. Auto-detect 99 languages.' }],
  separate:    [{ value: 'htdemucs',     label: 'Demucs (htdemucs)',     blurb: 'SOTA 4-stem separator. Splits vocals / drums / bass / other.' }],
  'voice-clone': [{ value: 'xtts-v2',      label: 'XTTS-v2',               blurb: 'Coqui XTTS-v2 — 16-language voice clone from a single 6-30s reference clip.' }],
  'voice-sing':  [{ value: 'xtts-v2+rvc',  label: 'XTTS-v2 + RVC',         blurb: 'XTTS speech driven through RVC against your melody track. Falls back to flat speech if no melody.' }],
}

// Languages XTTS-v2 supports. Selected at submit time so the synth doesn't
// guess the wrong phoneme set for the user's lyrics.
const XTTS_LANGUAGES = [
  { value: 'en', label: '🇬🇧 English' },
  { value: 'hi', label: '🇮🇳 Hindi' },
  { value: 'es', label: '🇪🇸 Spanish' },
  { value: 'fr', label: '🇫🇷 French' },
  { value: 'de', label: '🇩🇪 German' },
  { value: 'it', label: '🇮🇹 Italian' },
  { value: 'pt', label: '🇵🇹 Portuguese' },
  { value: 'pl', label: '🇵🇱 Polish' },
  { value: 'tr', label: '🇹🇷 Turkish' },
  { value: 'ru', label: '🇷🇺 Russian' },
  { value: 'nl', label: '🇳🇱 Dutch' },
  { value: 'cs', label: '🇨🇿 Czech' },
  { value: 'ar', label: '🇸🇦 Arabic' },
  { value: 'zh-cn', label: '🇨🇳 Chinese' },
  { value: 'ja', label: '🇯🇵 Japanese' },
  { value: 'ko', label: '🇰🇷 Korean' },
]

// Optional language hint for Whisper. Empty string = auto-detect (Whisper
// gets this right ~95% of the time for clips ≥10s).
const STT_LANGUAGES = [
  { value: '',   label: 'Auto-detect' },
  { value: 'en', label: '🇬🇧 English' },
  { value: 'hi', label: '🇮🇳 Hindi' },
  { value: 'es', label: '🇪🇸 Spanish' },
  { value: 'fr', label: '🇫🇷 French' },
  { value: 'de', label: '🇩🇪 German' },
  { value: 'it', label: '🇮🇹 Italian' },
  { value: 'ja', label: '🇯🇵 Japanese' },
  { value: 'ko', label: '🇰🇷 Korean' },
  { value: 'zh', label: '🇨🇳 Chinese' },
  { value: 'pt', label: '🇵🇹 Portuguese' },
  { value: 'ru', label: '🇷🇺 Russian' },
  { value: 'ar', label: '🇸🇦 Arabic' },
  { value: 'tr', label: '🇹🇷 Turkish' },
  { value: 'nl', label: '🇳🇱 Dutch' },
]

// Bark ships ~150 official voice presets across 13 languages — these are
// the most usable curated picks. The Select groups them by language so the
// user can scan without scrolling 130 entries. Add more as needed; Bark
// just expects the `v2/<lang>_speaker_N` string.
const BARK_VOICES = [
  // English (UK + US)
  { value: 'v2/en_speaker_0', label: '🇺🇸 en_speaker_0 (male, neutral)' },
  { value: 'v2/en_speaker_1', label: '🇺🇸 en_speaker_1 (US, narration)' },
  { value: 'v2/en_speaker_2', label: '🇺🇸 en_speaker_2 (male, deep)' },
  { value: 'v2/en_speaker_3', label: '🇺🇸 en_speaker_3 (US, casual)' },
  { value: 'v2/en_speaker_4', label: '🇺🇸 en_speaker_4 (male, energetic)' },
  { value: 'v2/en_speaker_5', label: '🇬🇧 en_speaker_5 (female, calm)' },
  { value: 'v2/en_speaker_6', label: '🇬🇧 en_speaker_6 (male, clear)' },
  { value: 'v2/en_speaker_7', label: '🇬🇧 en_speaker_7 (male, husky)' },
  { value: 'v2/en_speaker_8', label: '🇬🇧 en_speaker_8 (male, smooth)' },
  { value: 'v2/en_speaker_9', label: '🇬🇧 en_speaker_9 (female, warm)' },
  // Hindi
  { value: 'v2/hi_speaker_0', label: '🇮🇳 hi_speaker_0 (Hindi, male)' },
  { value: 'v2/hi_speaker_2', label: '🇮🇳 hi_speaker_2 (Hindi, female)' },
  { value: 'v2/hi_speaker_5', label: '🇮🇳 hi_speaker_5 (Hindi, narration)' },
  { value: 'v2/hi_speaker_8', label: '🇮🇳 hi_speaker_8 (Hindi, casual)' },
  // Spanish
  { value: 'v2/es_speaker_0', label: '🇪🇸 es_speaker_0 (Spanish, male)' },
  { value: 'v2/es_speaker_8', label: '🇪🇸 es_speaker_8 (Spanish, female)' },
  // French
  { value: 'v2/fr_speaker_0', label: '🇫🇷 fr_speaker_0 (French, male)' },
  { value: 'v2/fr_speaker_5', label: '🇫🇷 fr_speaker_5 (French, female)' },
  // German
  { value: 'v2/de_speaker_3', label: '🇩🇪 de_speaker_3 (German, male)' },
  { value: 'v2/de_speaker_8', label: '🇩🇪 de_speaker_8 (German, female)' },
  // Italian
  { value: 'v2/it_speaker_0', label: '🇮🇹 it_speaker_0 (Italian, male)' },
  { value: 'v2/it_speaker_4', label: '🇮🇹 it_speaker_4 (Italian, female)' },
  // Japanese
  { value: 'v2/ja_speaker_0', label: '🇯🇵 ja_speaker_0 (Japanese, male)' },
  { value: 'v2/ja_speaker_4', label: '🇯🇵 ja_speaker_4 (Japanese, female)' },
  // Korean
  { value: 'v2/ko_speaker_0', label: '🇰🇷 ko_speaker_0 (Korean, male)' },
  { value: 'v2/ko_speaker_3', label: '🇰🇷 ko_speaker_3 (Korean, female)' },
  // Chinese
  { value: 'v2/zh_speaker_0', label: '🇨🇳 zh_speaker_0 (Mandarin, male)' },
  { value: 'v2/zh_speaker_6', label: '🇨🇳 zh_speaker_6 (Mandarin, female)' },
  // Portuguese
  { value: 'v2/pt_speaker_0', label: '🇵🇹 pt_speaker_0 (Portuguese, male)' },
  { value: 'v2/pt_speaker_4', label: '🇵🇹 pt_speaker_4 (Portuguese, female)' },
  // Russian
  { value: 'v2/ru_speaker_0', label: '🇷🇺 ru_speaker_0 (Russian, male)' },
  { value: 'v2/ru_speaker_5', label: '🇷🇺 ru_speaker_5 (Russian, female)' },
  // Turkish + Polish
  { value: 'v2/tr_speaker_0', label: '🇹🇷 tr_speaker_0 (Turkish, male)' },
  { value: 'v2/pl_speaker_0', label: '🇵🇱 pl_speaker_0 (Polish, male)' },
]

// Clip length limits in seconds, per kind.
const durationRange = (kind) => [kind === 'tts' ? 1 : 3, kind === 'sfx' ? 47 : kind === 'music' ? 30 : 20]

// Keep the real extension (Cloudinary URLs carry it) when saving a clip.
const saveAudio = (url, name) => saveFile(url, `${name}.${url.split('?')[0].match(/\.(\w{2,4})$/)?.[1] || 'wav'}`)

export default function AudioStudio() {
  // ?kind= mirrors the active audio lane so refresh / shared URLs land
  // on the same tool. Default 'music' is omitted from the URL.
  const [kind, setKind] = useQueryState('kind', 'music', {
    allowed: KINDS.map(k => k.value),
  })
  // Card / select selectors mirrored to URL via useQueryState so refresh
  // restores the same model + duration + voice combo the user picked.
  const [model, setModel]       = useQueryState('model', 'musicgen')
  const [prompt, setPrompt]     = useState('')
  const [duration, setDuration] = useQueryState('dur',   10, { parse: Number })
  const [voice, setVoice]       = useQueryState('voice', BARK_VOICES[0].value)
  const [working, setWorking] = useState(false)
  const [job, setJob] = useState(null)
  const [error, setError] = useState(null)
  const pollTimer = useRef(null)
  // STT-specific state (only used when kind === 'stt'). Keeps the form
  // simple — we don't reuse `prompt` for the file since transcription
  // doesn't take a prompt at all.
  const [sttFile, setSttFile] = useState(null)
  const [sttDataUrl, setSttDataUrl] = useState('')
  const [sttLanguage, setSttLanguage] = useState('')
  const [sttResult, setSttResult] = useState(null)
  // Provider: 'cloud' = synchronous via /api/stt (Whisper-small et al.,
  // sub-2s), '5090' = async via /api/audio queue (Whisper-large-v3 on the
  // 5090, ~5-15s but local + private + best quality).
  const [sttProvider, setSttProvider] = useQueryState('sttProvider', 'cloud', { allowed: ['cloud', '5090'] })
  // Stem-separation state (only used when kind === 'separate'). Reuses
  // sttFile/sttDataUrl for the upload (same input shape), but renders a
  // separate result panel built around the 4 stem URLs + lyrics.
  const [sepWithLyrics, setSepWithLyrics] = useState(true)
  const [sepResult, setSepResult] = useState(null)
  // Voice-clone state (kind === 'voice-clone' | 'voice-sing'). vcRef* is the
  // target-voice reference clip (6-30s clean speech), vcMelody* is the
  // optional sung/hummed melody for voice-sing. vcLanguage maps directly
  // to XTTS-v2's language code. vcConsent is the rights-attestation gate.
  const [vcRefFile, setVcRefFile] = useState(null)
  const [vcRefDataUrl, setVcRefDataUrl] = useState('')
  const [vcMelodyFile, setVcMelodyFile] = useState(null)
  const [vcMelodyDataUrl, setVcMelodyDataUrl] = useState('')
  const [vcLanguage, setVcLanguage] = useState('en')
  const [vcConsent, setVcConsent] = useState(false)
  // Prompt helper modal — state lives here so closing + reopening keeps the
  // last AI-generated prompt + idea
  const [helperOpen, setHelperOpen] = useState(false)
  const [coachIdea, setCoachIdea] = useState('')
  const [coachResult, setCoachResult] = useState(null)
  const [coachError, setCoachError] = useState('')
  const [libraryRefresh, setLibraryRefresh] = useState(0)

  useEffect(() => () => { if (pollTimer.current) pollTimer.current() }, [])
  useEffect(() => {
    const k = KINDS.find(k => k.value === kind)
    if (k) setModel(k.defaultModel)
    // Every kind has its own length limits — keep the value inside them.
    const [min, max] = durationRange(kind)
    if (!(duration >= min && duration <= max)) setDuration(Math.min(max, Math.max(min, duration || 10)))
    setError(null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind])

  const startPolling = (jobId) => {
    if (pollTimer.current) pollTimer.current()
    // SSE-first via watchJob — falls back to the original 2s poll.
    // pollTimer now stores the watcher's stop() function.
    pollTimer.current = watchJob(jobId, {
      fetchStatus: async () => {
        const { data, error: err } = await getAudioStatus(jobId)
        if (err) throw new Error(err)
        return data
      },
      pollMs: 2000,
      onUpdate: (data) => {
        if (!data) return
        setJob(data)
        if (data.status === 'completed') {
          pollTimer.current = null; setWorking(false)
          // STT jobs return text in `transcript`, not a URL. Promote it
          // into sttResult so the existing transcript renderer picks it up.
          if (data.kind === 'stt' && typeof data.transcript === 'string') {
            setSttResult({
              text: data.transcript,
              chunks: [],
              model: data.model || 'whisper-large-v3',
              elapsedMs: data.completedAt && data.createdAt
                ? new Date(data.completedAt) - new Date(data.createdAt) : null,
              provider: '5090',
            })
            notice.success('Transcript ready')
          }
          // Stem-separation jobs return a `stems` object — promote to sepResult.
          if (data.kind === 'separate' && data.stems && typeof data.stems === 'object') {
            setSepResult({
              stems: data.stems,
              model: data.model || 'htdemucs',
              elapsedMs: data.completedAt && data.createdAt
                ? new Date(data.completedAt) - new Date(data.createdAt) : null,
            })
            notice.success('Stems ready')
          }
          setLibraryRefresh(k => k + 1)
        } else if (data.status === 'failed') {
          pollTimer.current = null; setWorking(false)
          setError(data.error || 'Audio generation failed')
        }
      },
      onError: (msg) => {
        pollTimer.current = null; setWorking(false)
        setError(msg)
      },
    })
  }

  const generate = async () => {
    // STT path branches by provider:
    //   • 'cloud' → POST /api/stt — synchronous, sub-2s, smaller Whisper
    //   • '5090'  → POST /api/audio with kind=stt — async via queue,
    //               Whisper-large-v3 locally, ~5-15s. Polls /audio/status
    //               until transcript appears in the job row.
    if (kind === 'stt') {
      if (!sttDataUrl) { setError('Upload an audio file first'); return }
      setError(null); setJob(null); setSttResult(null); setWorking(true)

      if (sttProvider === 'cloud') {
        const { data, error: err } = await transcribeAudio({
          dataUrl: sttDataUrl, language: sttLanguage,
        })
        setWorking(false)
        if (err) { setError(err); return }
        setSttResult(data)
        notice.success('Transcript ready')
        return
      }

      // 5090 path: submitAudio({ kind: 'stt', audioDataUrl, language })
      // → returns a jobId. We piggy-back on the existing audio job polling
      // (startPolling) but treat the response's `transcript` field as the
      // result instead of `outputUrl`.
      const { data, error: err } = await submitAudio({
        kind: 'stt',
        model: 'whisper-large-v3',
        audioDataUrl: sttDataUrl,
        language: sttLanguage,
      })
      if (err) { setWorking(false); setError(err); return }
      setJob(data)
      startPolling(data.jobId)
      return
    }

    // Stem separation — async, runs Demucs on 5090. Reuses sttDataUrl as
    // the input slot (same audio upload UI) and polls the audio job until
    // `stems` is set. Always uses 5090 — no cloud demucs API on the free
    // tier worth wiring.
    if (kind === 'separate') {
      if (!sttDataUrl) { setError('Upload a song first'); return }
      setError(null); setJob(null); setSepResult(null); setWorking(true)
      const { data, error: err } = await submitAudio({
        kind: 'separate',
        model: 'htdemucs',
        audioDataUrl: sttDataUrl,
        withLyrics: sepWithLyrics,
      })
      if (err) { setWorking(false); setError(err); return }
      setJob(data)
      startPolling(data.jobId)
      return
    }

    // Voice-clone branches — both kinds share state. voice-sing optionally
    // ships a melody clip too; absence falls through to flat XTTS speech.
    if (kind === 'voice-clone' || kind === 'voice-sing') {
      if (!vcRefDataUrl)   { setError('Upload a 6-30s reference clip of the target voice'); return }
      if (!prompt.trim())  { setError(kind === 'voice-sing' ? 'Add the lyrics to sing' : 'Add the text to speak'); return }
      if (!vcConsent)      { setError('Confirm you have the right to use this voice'); return }
      setError(null); setJob(null); setWorking(true)
      const payload = {
        kind, model,
        prompt: prompt.trim(),
        referenceAudioDataUrl: vcRefDataUrl,
        vcLanguage,
        ...(kind === 'voice-sing' && vcMelodyDataUrl ? { melodyAudioDataUrl: vcMelodyDataUrl } : {}),
      }
      const { data, error: err } = await submitAudio(payload)
      if (err) { setWorking(false); setError(err); return }
      setJob(data)
      startPolling(data.jobId)
      return
    }

    if (!prompt.trim()) { setError('Add a prompt'); return }
    setError(null); setJob(null); setWorking(true)
    const payload = { kind, model, prompt: prompt.trim(), duration }
    if (kind === 'tts') payload.voice = voice
    const { data, error: err } = await submitAudio(payload)
    if (err) { setWorking(false); setError(err); return }
    setJob(data)
    startPolling(data.jobId)
  }

  // Voice-clone uploads — separate slots from sttFile so the user can swap
  // between kinds without losing state. 8 MB cap on each (XTTS reference
  // clips are typically <1 MB; melody tracks rarely exceed a few MB).
  const handleVcRefUpload = async (file) => {
    if (!file) return false
    if (file.size > 8 * 1024 * 1024) { notice.error('Reference clip too large (max 8 MB)'); return false }
    try {
      const d = await fileToDataUrl(file)
      setVcRefFile(file); setVcRefDataUrl(d); setError(null)
    } catch { notice.error('Could not read file') }
    return false
  }
  const handleVcMelodyUpload = async (file) => {
    if (!file) return false
    if (file.size > 16 * 1024 * 1024) { notice.error('Melody clip too large (max 16 MB)'); return false }
    try {
      const d = await fileToDataUrl(file)
      setVcMelodyFile(file); setVcMelodyDataUrl(d); setError(null)
    } catch { notice.error('Could not read file') }
    return false
  }

  // Audio (or video — Stem Split lane) → data URL. STT path is capped at
  // 25 MB because HF Whisper Inference rejects larger; Stem Split allows
  // up to 100 MB so users can drop full music videos / 3-minute mp4s.
  const handleSttUpload = async (file) => {
    if (!file) return false
    const cap = kind === 'separate' ? 100 * 1024 * 1024 : 25 * 1024 * 1024
    if (file.size > cap) {
      notice.error(`File too large (max ${Math.round(cap / 1024 / 1024)} MB)`)
      return false
    }
    try {
      const d = await fileToDataUrl(file)
      setSttFile(file); setSttDataUrl(d); setError(null); setSttResult(null); setSepResult(null)
    } catch {
      notice.error('Could not read file')
    }
    return false   // don't auto-POST via antd
  }

  const copyTranscript = async () => {
    if (!sttResult?.text) return
    try { await navigator.clipboard.writeText(sttResult.text); notice.success('Copied') }
    catch { notice.error('Could not copy — select the text and copy it by hand') }
  }

  const kindObj = KINDS.find(k => k.value === kind)

  return (
    <section className="relative min-h-screen bg-bg text-ink-1 page-top pb-16 px-4 sm:px-6 overflow-hidden">
      <AmbientBackdrop hues={["var(--cat-ai)", "var(--rose)"]} />
      <div aria-hidden className="ambient-orb -top-32 left-1/2 -translate-x-1/2" />
      <div aria-hidden className="ambient-orb ambient-orb-cool -bottom-40 -right-32" />
      <div className="relative max-w-4xl mx-auto min-w-0">
        <header className="mb-10">
          <div className="flex items-center gap-3 min-w-0">
            <CustomerServiceOutlined className="text-accent text-2xl shrink-0" />
            <h1 className="text-3xl sm:text-5xl font-semibold tracking-tight leading-tight text-ink-1 break-words">
              Text in, <span className="serif-accent text-grad">sound out</span>
            </h1>
          </div>
          <p className="mt-3 text-[15px] text-ink-2 max-w-2xl leading-relaxed">
            Generate music, sound effects, or voice from text prompts. MusicGen + Stable Audio Open + Bark TTS, all on the 5090.
          </p>
          <WorkerPulse pill className="mt-4" />
        </header>

        {/* Kind picker — 3D tilt cards. 4 kinds now (music/sfx/tts/stt) so
            use 4-col on sm+ to keep the row tight; falls back to 2-col + 1-col
            on smaller breakpoints. */}
        <section className="mb-6">
          <h2 className="eyebrow text-[10px] mb-2">Type</h2>
          <div data-mo-tabs="frame" className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 [perspective:1200px]">
            {KINDS.map(k => (
              <KindCard key={k.value} kind={k} active={kind === k.value}
                onSelect={() => setKind(k.value)} />
            ))}
          </div>
        </section>

        <Arrive watch={kind} plain>
        <section className="mb-6 space-y-4">
          {MODELS[kind] && <div>
            <label className="text-[10px] uppercase tracking-wider text-ink-3 mb-1 block">Model</label>
            <Select className="w-full" value={model} onChange={setModel}
              showSearch
              placeholder="Search model…"
              optionFilterProp="label"
              filterOption={(input, option) => (option?.label ?? '').toLowerCase().includes(input.toLowerCase())}
              options={MODELS[kind]} optionLabelProp="label"
              optionRender={(o) => (
                <div className="py-0.5">
                  <div className="text-[12px] font-semibold text-ink-1">{o.data.label}</div>
                  <div className="text-[10px] text-ink-3">{o.data.blurb}</div>
                </div>
              )}
            />
          </div>}

          {kind === 'fast-tts' ? (
            // Instant TTS via Browser SpeechSynthesis or Google Cloud.
            // No worker, no queue: renders inline, skips the backend pipelines.
            <FastTTS />
          ) : kind === 'lipsync' ? (
            <Navigate to="/ai/video/lipsync" replace />
          ) : kind === 'separate' ? (
            // Stem-separation form: upload song + optional lyrics toggle.
            // Always runs on the 5090 (Demucs needs the GPU); no cloud
            // alternative wired up.
            <>
              <div>
                <label className="text-[10px] uppercase tracking-wider text-ink-3 mb-1 block">Song</label>
                {sttDataUrl ? (
                  <div className="rounded-xl border border-line bg-surface-1 p-3 space-y-2">
                    {/* Show as <video> if we got a video file, else <audio>.
                        Sniffing by file.type is good enough — the worker
                        does proper magic-byte detection downstream. */}
                    {sttFile?.type?.startsWith('video/')
                      ? <video src={sttDataUrl} controls className="w-full max-h-48 rounded-lg" />
                      : <Wave src={sttDataUrl}><audio src={sttDataUrl} controls className="w-full" /></Wave>}
                    <div className="flex items-center justify-between gap-2 text-[10px] text-ink-3 font-mono">
                      <span className="truncate" title={sttFile?.name || 'uploaded song'}>{sttFile?.name || 'uploaded song'}</span>
                      <button onClick={() => { setSttFile(null); setSttDataUrl(''); setSepResult(null) }}
                        className="max-sm:min-h-[44px] inline-flex items-center gap-1 text-[10px] font-semibold px-2.5 py-1 rounded-lg border border-accent-rose/40 hover:border-accent-rose bg-accent-rose/10 hover:bg-accent-rose/20 text-accent-rose hover:text-accent-rose transition-colors">
                        <SyncOutlined className="text-[9px]" /> Replace
                      </button>
                    </div>
                  </div>
                ) : (
                  <Upload.Dragger multiple={false} showUploadList={false}
                    accept="audio/*,video/*"
                    beforeUpload={handleSttUpload}
                    style={{ background: 'transparent', borderColor: 'var(--luxe-border)', padding: '24px 0' }}>
                    <UploadOutlined className="text-3xl text-accent mb-2" />
                    <p className="text-sm text-ink-2">Drop a song or music video</p>
                    <p className="text-[10px] text-ink-3 mt-1">mp3 · wav · m4a · mp4 · webm · max 100 MB · audio track auto-extracted from video · runs on 5090</p>
                  </Upload.Dragger>
                )}
              </div>
              <label className="flex items-center justify-between gap-2 p-3 rounded-lg border border-line bg-surface-1 cursor-pointer">
                <span className="flex items-center gap-2">
                  <AudioOutlined className="text-base text-accent" />
                  <span className="text-xs font-semibold text-ink-2">Transcribe vocals → lyrics</span>
                  <span className="text-[10px] text-ink-3">+10-20s · Whisper on the vocals stem</span>
                </span>
                <input type="checkbox" checked={sepWithLyrics} onChange={e => setSepWithLyrics(e.target.checked)}
                  className="w-4 h-4 accent-accent" />
              </label>
              <p className="text-[10px] text-ink-3 leading-snug">
                Demucs splits the song into 4 audio stems: vocals, drums, bass, and everything else.
                Each comes back as a separate playable / downloadable file. Runs on the Studio Max
                RTX 5090 — results stream in live. First call downloads ~80 MB once.
              </p>
            </>
          ) : kind === 'stt' ? (
            // Speech-to-Text form: file upload + optional language hint.
            // No prompt, no duration slider, no voice picker — Whisper just
            // listens to the audio and returns text.
            <>
              {/* Provider toggle — cloud (fast, smaller model) vs 5090
                  (slower, Whisper-large-v3, fully local). We deliberately
                  don't name the cloud provider — keeps the brand neutral. */}
              <div>
                <label className="text-[10px] uppercase tracking-wider text-ink-3 mb-1 block">Engine</label>
                <div data-mo-tabs="frame" className="grid grid-cols-2 gap-2">
                  {[
                    { id: 'cloud', label: 'Cloud',     icon: <ThunderboltOutlined />, desc: 'Fast · sub-2s · Whisper auto-fallback' },
                    { id: '5090',  label: 'Studio Max', icon: <DesktopOutlined />,    desc: 'Local · ~5-15s · Whisper-large-v3 quality' },
                  ].map(p => {
                    const active = sttProvider === p.id
                    return (
                      <button key={p.id} type="button" aria-pressed={active} onClick={() => setSttProvider(p.id)}
                        className={`p-2.5 rounded-lg border text-left transition-colors ${
                          active
                            ? 'border-accent/60 bg-accent/10'
                            : 'border-line bg-surface-1 hover:border-line-strong hover:bg-surface-2'
                        }`}>
                        <div className={`text-xs font-semibold inline-flex items-center gap-1.5 ${active ? 'text-ink-1' : 'text-ink-2'}`}>{p.icon}{p.label}</div>
                        <div className={`text-[10px] leading-snug mt-0.5 ${active ? 'text-ink-1/70' : 'text-ink-3'}`}>{p.desc}</div>
                      </button>
                    )
                  })}
                </div>
                {sttProvider === '5090' && (
                  <p className="mo-unfold text-[10px] text-ink-3 mt-1.5 leading-snug">
                    Runs on the Studio Max RTX 5090 — best quality, fully local. First call downloads ~3 GB once.
                  </p>
                )}
              </div>
              <div>
                <label className="text-[10px] uppercase tracking-wider text-ink-3 mb-1 block">Audio</label>
                {sttDataUrl ? (
                  <div className="rounded-xl border border-line bg-surface-1 p-3 space-y-2">
                    <Wave src={sttDataUrl}><audio src={sttDataUrl} controls className="w-full" /></Wave>
                    <div className="flex items-center justify-between gap-2 text-[10px] text-ink-3 font-mono">
                      <span className="truncate" title={sttFile?.name || 'recorded audio'}>{sttFile?.name || 'recorded audio'}</span>
                      <button onClick={() => { setSttFile(null); setSttDataUrl(''); setSttResult(null) }}
                        className="max-sm:min-h-[44px] inline-flex items-center gap-1 text-[10px] font-semibold px-2.5 py-1 rounded-lg border border-accent-rose/40 hover:border-accent-rose bg-accent-rose/10 hover:bg-accent-rose/20 text-accent-rose hover:text-accent-rose transition-colors">
                        <SyncOutlined className="text-[9px]" /> Replace
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <Upload.Dragger multiple={false} showUploadList={false}
                      accept="audio/*,video/*"
                      beforeUpload={handleSttUpload}
                      style={{ background: 'transparent', borderColor: 'var(--luxe-border)', padding: '24px 0' }}>
                      <UploadOutlined className="text-3xl text-accent mb-2" />
                      <p className="text-sm text-ink-2">Drop audio or click to upload</p>
                      <p className="text-[10px] text-ink-3 mt-1">mp3 · wav · m4a · ogg · video (audio track) · max 25 MB</p>
                    </Upload.Dragger>
                    {/* Speak directly into the mic as an alternative to upload.
                        Whisper happily transcribes the webm/opus the recorder
                        produces — no transcode step needed. */}
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-px bg-surface-2" />
                      <span className="text-[10px] uppercase tracking-wider text-ink-3">or</span>
                      <div className="flex-1 h-px bg-surface-2" />
                    </div>
                    <AudioRecorder accentColor="#e879f9" maxSeconds={120}
                      onComplete={(d) => { setSttDataUrl(d); setSttFile(null); setSttResult(null); setError(null) }} />
                  </div>
                )}
              </div>
              <div>
                <label className="text-[10px] uppercase tracking-wider text-ink-3 mb-1 block">Language hint</label>
                <Select className="w-full" value={sttLanguage} onChange={setSttLanguage} options={STT_LANGUAGES} />
                <p className="text-[10px] text-ink-3 mt-1">
                  Auto-detect works well for clips ≥10s. Set a hint for short / mixed-language clips.
                </p>
              </div>
            </>
          ) : (kind === 'voice-clone' || kind === 'voice-sing') ? (
            // Voice-clone form — reference clip upload + lyrics + language +
            // (for voice-sing) optional melody track + consent gate.
            <>
              <div>
                <label className="text-[10px] uppercase tracking-wider text-ink-3 mb-1 block">
                  Reference voice clip · 6–30s of clean speech
                </label>
                {vcRefDataUrl ? (
                  <div className="rounded-xl border border-line bg-surface-1 p-3 space-y-2">
                    <Wave src={vcRefDataUrl}><audio src={vcRefDataUrl} controls className="w-full" /></Wave>
                    <div className="flex items-center justify-between gap-2 text-[10px] text-ink-3 font-mono">
                      <span className="truncate" title={vcRefFile?.name || 'recorded clip'}>{vcRefFile?.name || 'recorded clip'}</span>
                      <button onClick={() => { setVcRefFile(null); setVcRefDataUrl('') }}
                        className="max-sm:min-h-[44px] inline-flex items-center gap-1 text-[10px] font-semibold px-2.5 py-1 rounded-lg border border-accent-rose/40 hover:border-accent-rose bg-accent-rose/10 hover:bg-accent-rose/20 text-accent-rose hover:text-accent-rose transition-colors">
                        <SyncOutlined className="text-[9px]" /> Replace
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <Upload.Dragger multiple={false} showUploadList={false}
                      accept="audio/*"
                      beforeUpload={handleVcRefUpload}
                      style={{ background: 'transparent', borderColor: 'var(--luxe-border)', padding: '24px 0' }}>
                      <UploadOutlined className="text-3xl text-accent mb-2" />
                      <p className="text-sm text-ink-2">Drop a reference clip or click to upload</p>
                      <p className="text-[10px] text-ink-3 mt-1">mp3 · wav · m4a · ogg · max 8 MB · 6–30s ideal</p>
                    </Upload.Dragger>
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-px bg-surface-2" />
                      <span className="text-[10px] uppercase tracking-wider text-ink-3">or record</span>
                      <div className="flex-1 h-px bg-surface-2" />
                    </div>
                    <AudioRecorder accentColor="#e879f9" maxSeconds={30}
                      onComplete={(d) => { setVcRefDataUrl(d); setVcRefFile(null); setError(null) }} />
                  </div>
                )}
              </div>

              {kind === 'voice-sing' && (
                <div>
                  <label className="text-[10px] uppercase tracking-wider text-ink-3 mb-1 block">
                    Melody track <span className="text-ink-3 normal-case font-normal">(optional · falls back to flat speech if empty)</span>
                  </label>
                  {vcMelodyDataUrl ? (
                    <div className="rounded-xl border border-line bg-surface-1 p-3 space-y-2">
                      <Wave src={vcMelodyDataUrl}><audio src={vcMelodyDataUrl} controls className="w-full" /></Wave>
                      <div className="flex items-center justify-between gap-2 text-[10px] text-ink-3 font-mono">
                        <span className="truncate" title={vcMelodyFile?.name || 'hummed melody'}>{vcMelodyFile?.name || 'hummed melody'}</span>
                        <button onClick={() => { setVcMelodyFile(null); setVcMelodyDataUrl('') }}
                          className="max-sm:min-h-[44px] inline-flex items-center gap-1 text-[10px] font-semibold px-2.5 py-1 rounded-lg border border-accent-rose/40 hover:border-accent-rose bg-accent-rose/10 hover:bg-accent-rose/20 text-accent-rose hover:text-accent-rose transition-colors">
                          <SyncOutlined className="text-[9px]" /> Replace
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <Upload.Dragger multiple={false} showUploadList={false}
                        accept="audio/*"
                        beforeUpload={handleVcMelodyUpload}
                        style={{ background: 'transparent', borderColor: 'var(--luxe-border)', padding: '16px 0' }}>
                        <UploadOutlined className="text-2xl text-accent mb-1" />
                        <p className="text-xs text-ink-2">Upload a hummed / sung melody (max 16 MB)</p>
                      </Upload.Dragger>
                      <AudioRecorder accentColor="#fbbf24" maxSeconds={60}
                        onComplete={(d) => { setVcMelodyDataUrl(d); setVcMelodyFile(null); setError(null) }} />
                    </div>
                  )}
                </div>
              )}

              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label className="text-[10px] uppercase tracking-wider text-ink-3">
                    {kind === 'voice-sing' ? 'Lyrics' : 'Text to speak'}
                  </label>
                  {prompt && (
                    <button type="button" onClick={() => setPrompt('')}
                      className="max-sm:min-h-[44px] text-[10px] text-ink-3 hover:text-ink-2 transition-colors">clear</button>
                  )}
                </div>
                <Input.TextArea value={prompt} onChange={e => setPrompt(e.target.value)}
                  autoSize={{ minRows: 3, maxRows: 10 }}
                  placeholder={kind === 'voice-sing'
                    ? 'Lyrics, line by line. Hindi / English / Spanish / 13 more.'
                    : 'The text you want spoken in the cloned voice.'}
                  maxLength={2000} showCount
                />
              </div>

              <div>
                <label className="text-[10px] uppercase tracking-wider text-ink-3 mb-1 block">Language</label>
                <Select className="w-full" value={vcLanguage} onChange={setVcLanguage}
                  showSearch
                  placeholder="Search language…"
                  filterOption={(input, option) => (option?.label ?? '').toLowerCase().includes(input.toLowerCase())}
                  options={XTTS_LANGUAGES} />
                <p className="text-[10px] text-ink-3 mt-1">
                  Pick the language of the lyrics — XTTS chooses the phoneme set from this.
                </p>
              </div>

              <label className="flex items-start gap-2 p-3 rounded-lg border border-accent/30 bg-accent/[0.04] cursor-pointer">
                <input type="checkbox" checked={vcConsent}
                  onChange={e => setVcConsent(e.target.checked)}
                  className="mt-0.5 accent-accent" />
                <span className="text-[11px] text-accent/85 leading-relaxed">
                  I confirm I have the right to use this voice (my own, a consenting subject, or a licensed/public-domain source).
                  No real-person impersonation of public figures.
                </span>
              </label>
            </>
          ) : (
            <>
              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label className="text-[10px] uppercase tracking-wider text-ink-3">
                    {kind === 'tts' ? 'Text to speak' : 'Prompt'}
                  </label>
                  <div className="flex items-center gap-1.5">
                    <button type="button" onClick={() => setHelperOpen(true)}
                      title="AI prompt helper + sample prompts"
                      className="max-sm:min-h-[44px] flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-lg border border-accent/40 hover:border-accent bg-accent/12 hover:bg-accent/20 text-accent transition-colors">
                      <BulbOutlined className="text-[10px]" /> Help me write
                    </button>
                    {prompt && (
                      <button type="button" onClick={() => setPrompt('')}
                        className="max-sm:min-h-[44px] text-[10px] text-ink-3 hover:text-ink-2 transition-colors">
                        clear
                      </button>
                    )}
                  </div>
                </div>
                <Input.TextArea value={prompt} onChange={e => setPrompt(e.target.value)}
                  autoSize={{ minRows: 2, maxRows: 6 }}
                  placeholder={
                    kind === 'music' ? 'e.g. "upbeat synthwave with driving bass and warm pads"'
                    : kind === 'sfx' ? 'e.g. "thunderclap echoing in a cathedral, low rumble fade-out"'
                    : 'Hi, this is what I want you to say in this voice.'
                  }
                  maxLength={2000} showCount
                />
              </div>

              <div>
                <label className="text-[10px] uppercase tracking-wider text-ink-3 mb-1 block">
                  Duration · <span className="text-accent font-mono">{duration}s</span>
                </label>
                <Slider min={durationRange(kind)[0]} max={durationRange(kind)[1]}
                  value={duration} onChange={setDuration} />
              </div>

              {kind === 'tts' && (
                <div>
                  <label className="text-[10px] uppercase tracking-wider text-ink-3 mb-1 block">Voice</label>
                  <Select className="w-full" value={voice} onChange={setVoice}
                    showSearch
                    placeholder="Search voice…"
                    filterOption={(input, option) => (option?.label ?? '').toLowerCase().includes(input.toLowerCase())}
                    options={BARK_VOICES} />
                </div>
              )}
            </>
          )}
        </section>
        </Arrive>

        {/* Output — hidden for fast-tts and lipsync (those don't go through
            the audio queue). */}
        {!['fast-tts', 'lipsync'].includes(kind) && (
        <section className="bg-surface-1 border border-line rounded-card p-4 mb-6 min-w-0">
          <p className="eyebrow text-[10px] mb-2">Output</p>
          {/* Stem-separation result — 4 audio players + optional lyrics */}
          {kind === 'separate' && sepResult ? (
            <>
              <Arrive how="deal" watch={sepResult}>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-3">
                {[
                  { key: 'vocals', label: 'Vocals', tint: 'border-accent/40 bg-accent/5' },
                  { key: 'drums',  label: 'Drums',  tint: 'border-accent/40 bg-accent/5' },
                  { key: 'bass',   label: 'Bass',   tint: 'border-accent-emerald/40 bg-accent-emerald/5' },
                  { key: 'other',  label: 'Other',  tint: 'border-accent-cyan/40 bg-accent-cyan/5' },
                ].map(s => (
                  <div key={s.key} className={`rounded-lg border p-3 ${s.tint}`}>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="text-xs font-semibold text-ink-1">{s.label}</span>
                      {sepResult.stems?.[s.key] && (
                        <Button size="small" icon={<DownloadOutlined />}
                          onClick={() => saveAudio(sepResult.stems[s.key], `${job?.jobId || 'song'}-${s.key}`)}>Save</Button>
                      )}
                    </div>
                    {sepResult.stems?.[s.key] ? (
                      <Wave src={sepResult.stems[s.key]} className="h-10 mb-2"><audio src={sepResult.stems[s.key]} controls className="w-full" /></Wave>
                    ) : (
                      <p className="text-[10px] text-ink-3">not produced</p>
                    )}
                  </div>
                ))}
              </div>
              </Arrive>
              {sepResult.stems?.lyrics ? (
                <details className="rounded-lg border border-line bg-surface-elevated p-3 mb-3">
                  <summary className="text-xs font-semibold text-accent cursor-pointer inline-flex items-center gap-1.5">
                    <EditOutlined /> Lyrics (Whisper on vocals stem)
                  </summary>
                  <p className="mt-2 text-sm text-ink-1 leading-relaxed whitespace-pre-wrap">
                    {sepResult.stems.lyrics}
                  </p>
                </details>
              ) : sepWithLyrics ? (
                <p className="text-[10px] text-ink-3 mb-3">Lyrics transcription was requested but came back empty.</p>
              ) : null}
              <div className="flex items-center justify-between gap-2 text-[10px] text-ink-3 font-mono">
                <span>{sepResult.model}{sepResult.elapsedMs ? ` · ${(sepResult.elapsedMs/1000).toFixed(1)}s` : ''}</span>
                <span>{job?.jobId}</span>
              </div>
            </>
          ) :
          /* STT result — synchronous, no job row */
          kind === 'stt' && sttResult ? (
            <>
              <div className="mo-unfold rounded-lg bg-surface-elevated border border-line p-3 mb-3 max-h-72 overflow-y-auto">
                <p className="text-sm text-ink-1 leading-relaxed whitespace-pre-wrap">{sttResult.text || '(empty)'}</p>
              </div>
              {Array.isArray(sttResult.chunks) && sttResult.chunks.length > 0 && (
                <details className="mb-3">
                  <summary className="text-[10px] uppercase tracking-wider text-ink-3 cursor-pointer hover:text-ink-2">
                    Timestamps · {sttResult.chunks.length} segments
                  </summary>
                  <ul className="mt-2 space-y-0.5 max-h-40 overflow-y-auto bg-surface-elevated rounded p-2">
                    {sttResult.chunks.map((c, i) => (
                      <li key={i} className="text-[10px] font-mono text-ink-2">
                        <span className="text-accent">[{(c.timestamp?.[0] ?? 0).toFixed(1)}s → {(c.timestamp?.[1] ?? 0).toFixed(1)}s]</span> {c.text}
                      </li>
                    ))}
                  </ul>
                </details>
              )}
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-[10px] text-ink-3 font-mono">
                  {sttResult.model} · {sttResult.elapsedMs}ms
                </span>
                <Button icon={<CopyOutlined />} onClick={copyTranscript}>Copy transcript</Button>
              </div>
            </>
          ) : job?.outputUrl ? (
            <>
              <Wave src={job.outputUrl}><audio src={job.outputUrl} controls className="w-full" /></Wave>
              <div className="mt-3 flex items-center justify-between">
                <span className="text-[10px] text-ink-3 font-mono">{job.jobId}</span>
                <Button icon={<DownloadOutlined />} onClick={() => saveAudio(job.outputUrl, job.jobId || 'audio')}>Download</Button>
              </div>
              {/* Voice-clone analysis card — only renders when the row
                  carries an `analysis` JSON (i.e. voice-clone / voice-sing
                  kinds; music/sfx/tts/stt rows don't have it). */}
              {(job.kind === 'voice-clone' || job.kind === 'voice-sing') && job.analysis && (
                <VoiceCloneAnalysis
                  analysis={job.analysis}
                  referenceUrl={job.sourceUrl}
                  outputUrl={job.outputUrl}
                />
              )}
            </>
          ) : working ? (
            <div className="py-6 flex flex-col items-center gap-2">
              {job?.jobId ? (
                <WorkerWait working={job.status === 'processing'} sign={job.logs?.length} />
              ) : (
                <>
                  <div className="w-8 h-8 rounded-full border-2 border-accent/30 border-t-accent motion-safe:animate-spin" />
                  <p className="text-accent text-sm font-semibold">Sending…</p>
                </>
              )}
              {Array.isArray(job?.logs) && job.logs.length > 0 && (
                <ul className="mt-3 w-full max-h-40 overflow-y-auto bg-surface-elevated rounded-lg p-2 space-y-0.5">
                  {job.logs.slice(-10).map((l, i) => (
                    <li key={i} className="text-[10px] font-mono text-accent/80 break-all">{l.msg}</li>
                  ))}
                </ul>
              )}
            </div>
          ) : error ? (
            <Alert className="mo-unfold"
              type="error"
              showIcon
              message="Generation failed"
              description={aiError(error)}
              action={
                <button onClick={generate}
                  className="max-sm:min-h-[44px] text-[11px] font-semibold px-3 py-1.5 rounded-lg border border-accent/40 bg-accent/12 text-accent hover:bg-accent/20 inline-flex items-center gap-1">
                  <ReloadOutlined /> Retry
                </button>
              }
            />
          ) : (
            <p className="text-xs text-ink-3 text-center py-8">Output will appear here</p>
          )}
        </section>
        )}

        {!['fast-tts', 'lipsync'].includes(kind) && (
        <div className="flex justify-end">
          {(() => {
            const audioRequired = kind === 'stt' || kind === 'separate'
            const isVoiceClone = kind === 'voice-clone' || kind === 'voice-sing'
            const disabled = working
              || (audioRequired ? !sttDataUrl
                  : isVoiceClone ? (!vcRefDataUrl || !prompt.trim() || !vcConsent)
                  : !prompt.trim())
            const label = working
              ? 'Working…'
              : kind === 'stt'
                ? 'Transcribe'
                : kind === 'separate'
                  ? 'Split stems'
                  : kind === 'voice-clone'
                    ? 'Clone voice'
                    : kind === 'voice-sing'
                      ? 'Generate singing'
                      : `Generate ${kindObj?.label.toLowerCase().trim() || 'audio'}`
            return (
              <button onClick={generate} disabled={disabled}
                className={`luxe-btn luxe-btn-primary ${
                  disabled
                    ? 'opacity-50 cursor-not-allowed'
                    : ''
                }`}>
                <ThunderboltOutlined />
                {label}
              </button>
            )
          })()}
        </div>
        )}

        <StudioLibrary
          refreshKey={libraryRefresh}
          title="Your Audio"
          listFn={({ status, page, limit }) => listAudioJobs({ status, page, limit })}
          bulkFn={audioBulkAction}
          getId={(it) => it.jobId}
          bulkAccent="amber"
          renderCard={(it, { selectMode, checked, onToggleSelect, onDelete }) => (
            <AudioCard key={it.jobId} item={it}
              selectMode={selectMode} checked={checked}
              onToggleSelect={onToggleSelect} onDelete={onDelete} />
          )}
        />
      </div>

      <PromptHelper
        open={helperOpen} onClose={() => setHelperOpen(false)}
        family={kind} currentPrompt={prompt}
        idea={coachIdea} setIdea={setCoachIdea}
        coachResult={coachResult} setCoachResult={setCoachResult}
        coachError={coachError} setCoachError={setCoachError}
        onApply={(text) => { setPrompt(text); setHelperOpen(false) }}
        onAppend={(text) => setPrompt(prompt.trim() ? `${prompt.trim()}, ${text}` : text)}
      />
    </section>
  )
}

// Library card — audio is rendered as an inline player + metadata
function AudioCard({ item, selectMode, checked, onToggleSelect, onDelete }) {
  const handleClick = (e) => { if (selectMode) { e.preventDefault(); onToggleSelect?.() } }
  const kindIcon = item.kind === 'music' ? <CustomerServiceOutlined />
    : item.kind === 'sfx' ? <SoundOutlined />
    : item.kind === 'tts' ? <AudioOutlined />
    : item.kind === 'stt' ? <EditOutlined />
    : item.kind === 'separate' ? <ScissorOutlined />
    : item.kind === 'voice-clone' ? <AudioOutlined />
    : item.kind === 'voice-sing' ? <CustomerServiceOutlined />
    : <CustomerServiceOutlined />
  // Clicking a still-rendering card navigates to /ai/audio/<jobId> for the
  // full live-log view; completed cards just play in-place (the embedded
  // <audio> controls handle that without a redirect).
  const isActive = item.status !== 'completed'
  // BE already JSON-parses stems for getAudioStatus, but the list endpoint
  // returns raw rows — `stems` is still a string. Inflate here.
  const stemsObj = item.stems
    ? (typeof item.stems === 'string' ? (() => { try { return JSON.parse(item.stems) } catch { return null } })() : item.stems)
    : null
  return (
    <div className={`luxe-card-hover group relative rounded-lg overflow-hidden border transition-colors bg-surface-1/40 p-3 ${
      checked
        ? 'border-accent ring-2 ring-accent/40'
        : 'border-line hover:border-accent/50'
    }`} onClick={handleClick}>
      <div className="flex items-center gap-2 mb-2">
        <span className="text-base text-accent">{kindIcon}</span>
        <span className="min-w-0 truncate text-[10px] uppercase tracking-wider text-ink-3 font-mono" title={item.model}>{item.model}</span>
        <span className="text-[10px] text-ink-3 ml-auto whitespace-nowrap">
          {item.kind === 'separate' && stemsObj ? `${Object.keys(stemsObj).filter(k => k !== 'lyrics').length} stems`
           : item.kind === 'stt' && item.transcript ? `${item.transcript.length} ch`
           : item.duration ? `${item.duration}s`
           : ''}
        </span>
        {!selectMode && onDelete && (
          <button onClick={(e) => { e.preventDefault(); e.stopPropagation(); onDelete() }}
            title="Delete"
            className="relative -my-1 -mr-1 w-7 h-7 shrink-0 flex items-center justify-center rounded-lg hover:bg-accent-rose/15 text-ink-3 hover:text-accent-rose transition-colors after:absolute after:-inset-2 after:content-['']">
            <DeleteOutlined className="text-xs" />
          </button>
        )}
      </div>
      {/* Stem-split completed cards: 4 colour-coded mini players inline */}
      {item.kind === 'separate' && stemsObj ? (
        <div className="grid gap-1.5" onClick={e => e.stopPropagation()}>
          {[
            { key: 'vocals', tint: 'border-accent/40' },
            { key: 'drums',  tint: 'border-accent/40' },
            { key: 'bass',   tint: 'border-accent-emerald/40' },
            { key: 'other',  tint: 'border-accent-cyan/40' },
          ].map(s => stemsObj[s.key] ? (
            <div key={s.key} className={`rounded-md border ${s.tint} p-1 bg-surface-elevated`}>
              <div className="flex items-center gap-1 mb-0.5">
                <span className="text-[9px] uppercase text-ink-3 font-semibold">{s.key}</span>
              </div>
              <audio src={stemsObj[s.key]} controls className="w-full h-6" preload="none"
                style={{ height: '24px' }} />
            </div>
          ) : null)}
        </div>
      ) :
      /* STT completed cards: show the transcript snippet inline */
      item.kind === 'stt' && item.transcript ? (
        <div className="rounded-md border border-line bg-surface-elevated p-2 text-[11px] text-ink-2 leading-snug line-clamp-3" title={item.transcript}
          onClick={e => e.stopPropagation()}>
          {item.transcript}
        </div>
      ) :
      item.outputUrl ? (
        <audio src={item.outputUrl} controls className="w-full" onClick={e => e.stopPropagation()} />
      ) : isActive ? (
        <Link to={`/ai/audio/${encodeURIComponent(item.jobId)}`}
          onClick={(e) => e.stopPropagation()}
          className="h-10 flex flex-col items-center justify-center bg-bg rounded hover:bg-surface-1 transition-colors">
          <span className="text-xs text-accent font-semibold inline-flex items-center gap-1.5">
            {item.status === 'processing' ? <><ThunderboltOutlined /> Watch live logs</> : 'Open detail'}
          </span>
        </Link>
      ) : (
        <div className="h-10 flex items-center justify-center bg-bg rounded">
          <span className="text-xs uppercase tracking-wider text-ink-3 font-mono">failed</span>
        </div>
      )}
      {/* Lyrics teaser line on stem-split cards */}
      {item.kind === 'separate' && stemsObj?.lyrics && (
        <p className="text-[10px] text-accent/70 mt-2 line-clamp-2 leading-snug italic" title={stemsObj.lyrics}>
          <EditOutlined /> {stemsObj.lyrics.slice(0, 100)}{stemsObj.lyrics.length > 100 ? '…' : ''}
        </p>
      )}
      {!(item.kind === 'separate' || item.kind === 'stt') && (
        <p className="text-[10px] text-ink-3 mt-2 line-clamp-2 [overflow-wrap:anywhere] leading-snug" title={item.prompt}>{item.prompt}</p>
      )}
      {item.status === 'failed' && item.error && (
        <p className="text-[10px] text-rose-brand mt-1 line-clamp-2 leading-snug break-words" title={item.error}>{item.error}</p>
      )}
      {selectMode && <SelectCheckbox checked={checked} onToggle={onToggleSelect} />}
      {item.status !== 'completed' && (
        <p className={`mt-1 text-[9px] font-bold uppercase ${
          item.status === 'failed' ? 'text-rose-brand'
          : item.status === 'processing' ? 'text-accent-cyan'
          : 'text-accent'
        }`}>{item.status}</p>
      )}
    </div>
  )
}

// Flat audio-kind picker card.
function KindCard({ kind: k, active, onSelect }) {
  return (
    <button type="button" aria-pressed={active} onClick={onSelect}
      className={`relative p-3 rounded-lg text-left border-2 transition-colors overflow-hidden group ${
        active
          ? 'border-accent/70 bg-accent/10'
          : 'border-line bg-surface-1 hover:border-line-strong hover:bg-surface-2'
      }`}>
      {active && (
        <span aria-hidden className="mo-pop absolute top-0 right-0 w-5 h-5 rounded-bl-lg bg-accent flex items-center justify-center text-accent-ink z-10">
          <CheckOutlined className="text-[10px] font-bold" />
        </span>
      )}
      <div className="relative">
        <p className={`text-sm font-bold inline-flex items-center gap-2 ${active ? 'text-ink-1' : 'text-ink-2'}`}>
          {k.icon}{k.label}
        </p>
        <p className={`text-[10px] mt-0.5 leading-snug ${active ? 'text-ink-2' : 'text-ink-3'}`}>{k.blurb}</p>
      </div>
    </button>
  )
}
