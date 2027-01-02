import { useState, useEffect, useRef } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { Checkbox, Input, Select } from 'antd'
import { AudioOutlined, BulbOutlined, CloseOutlined, FolderOpenOutlined } from '@ant-design/icons'
import { notice } from '../lib/notice'
import { submitAudio, getAudioStatus, transcribeAudio, fileToDataUrl } from '../api/ai'
import { FAMILY_TIPS, PROMPT_SAMPLES } from '../components/PromptHelper'
import AudioLibrary, { saveAudio, stemsOf } from '../components/audio/AudioLibrary'
import QuickVoice from '../components/audio/QuickVoice'
import SoundDeck, { PickSound } from '../components/audio/SoundDeck'
import AudioRecorder from '../components/AudioRecorder'
import VoiceCloneAnalysis from '../components/VoiceCloneAnalysis'
import CategoryRail from '../components/redesign/ui/CategoryRail'
import { send } from '../components/redesign/motion'
import JobLog from '../components/studio/JobLog'
import Player from '../components/studio/Player'
import PromptCoach, { NO_COACH } from '../components/studio/PromptCoach'
import Studio, { Bench, Choices, Dial, Heading, More, bringUp, nudge } from '../components/studio/Studio'
import PcOff from '../components/ai/PcOff'
import { Button, WorkerPulse } from '../components/ui'
import {
  CLONE_LANGUAGES, GROUPS, HEARD_LANGUAGES, KINDS, SAMPLES, USUAL_VOICE, VOICES, durationRange, kindOf, kindsIn,
} from '../data/audioStudio'
import useQueryState from '../hooks/useQueryState'
import { watchJob } from '../lib/jobWatcher'
import { aiError } from '../lib/aiError'
import '../styles/picked.css'

const MB = 1024 * 1024
const search = (input, option) => (option?.label ?? '').toLowerCase().includes(input.toLowerCase())

// What the deck says while it waits for a file.
const INVITES = {
  stt: true,
  separate: { lanes: true, title: 'Drop a song', text: 'It comes back as four tracks: voice, drums, bass and the rest. Music videos work too, up to 37 MB.' },
  'voice-clone': { title: 'Drop a recording of the voice', text: '6 to 30 seconds of one person speaking, without music. Up to 8 MB.' },
  'voice-sing': { title: 'Drop a recording of the voice', text: '6 to 30 seconds of one person speaking, without music. Up to 8 MB.' },
}

export default function AudioStudio() {
  // ?kind= mirrors the active audio lane so refresh / shared URLs land
  // on the same tool. Default 'music' is omitted from the URL.
  const [kind, setKind] = useQueryState('kind', 'music', {
    allowed: KINDS.map(k => k.value),
  })
  // Mirrored to the URL so a refresh keeps the length and the voice.
  const [model, setModel]       = useQueryState('model', 'musicgen')
  const [prompt, setPrompt]     = useState('')
  const [duration, setDuration] = useQueryState('dur',   10, { parse: Number })
  const [voice, setVoice]       = useQueryState('voice', USUAL_VOICE)
  const [working, setWorking] = useState(null) // the kind that is being made
  const [job, setJob] = useState(null)
  const [done, setDone] = useState({}) // the last result of each kind
  const [error, setError] = useState(null)
  const [missing, setMissing] = useState(null) // 'prompt' | 'consent'
  const pollTimer = useRef(null)
  // A song or a recording, for "Write it down" and "Split a song".
  const [sttFile, setSttFile] = useState(null)
  const [sttDataUrl, setSttDataUrl] = useState('')
  const [sttLanguage, setSttLanguage] = useState('')
  // 'cloud' answers at once (a small Whisper), '5090' goes through the queue
  // (Whisper large-v3 on the graphics card, slower and more careful).
  const [sttProvider, setSttProvider] = useQueryState('sttProvider', 'cloud', { allowed: ['cloud', '5090'] })
  const [sepWithLyrics, setSepWithLyrics] = useState(true)
  // Voice clones: vcRef* is the voice, vcMelody* the optional tune to sing to.
  const [vcRefFile, setVcRefFile] = useState(null)
  const [vcRefDataUrl, setVcRefDataUrl] = useState('')
  const [vcMelodyFile, setVcMelodyFile] = useState(null)
  const [vcMelodyDataUrl, setVcMelodyDataUrl] = useState('')
  const [vcLanguage, setVcLanguage] = useState('en')
  const [vcConsent, setVcConsent] = useState(false)
  const [started, setStarted] = useState(null) // the sample that was picked; `plays` right after the click
  const [coachOpen, setCoachOpen] = useState(false)
  const [coach, setCoach] = useState(NO_COACH)
  const [logOpen, setLogOpen] = useState(false)
  const [libraryRefresh, setLibraryRefresh] = useState(0)
  const deck = useRef(null)
  const words = useRef(null)
  const consent = useRef(null)
  const shownKind = useRef(kind)
  shownKind.current = kind

  const k = kindOf(kind)
  const group = k.group
  const lastOf = useRef({})
  if (group) lastOf.current[group] = kind

  useEffect(() => () => { if (pollTimer.current) pollTimer.current() }, [])
  useEffect(() => {
    if (!group) return // on the way to the lip sync page
    setModel(k.model)
    // Every kind has its own length limits — keep the value inside them.
    const [min, max] = durationRange(kind)
    if (!(duration >= min && duration <= max)) setDuration(Math.min(max, Math.max(min, duration || 10)))
    setError(null); setMissing(null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind])
  useEffect(() => { setMissing(null) }, [prompt, vcConsent])

  if (kind === 'lipsync') return <Navigate to="/ai/video/lipsync" replace />

  const finish = (ran, result) => {
    pollTimer.current = null
    setWorking(null)
    setDone((all) => ({ ...all, [ran]: result }))
    setLibraryRefresh(n => n + 1)
    if (ran === 'stt') notice.success('Your text is ready')
    else if (ran === 'separate') notice.success('Your tracks are ready')
    else if (ran !== shownKind.current) notice.success(`Your ${kindOf(ran).label.toLowerCase()} is ready`)
  }

  // Said on the deck, or in a notice when another tool is open by now.
  const fail = (ran, reason) => {
    pollTimer.current = null
    setWorking(null)
    if (ran === shownKind.current) setError(reason)
    else notice.error(`${kindOf(ran).label}: ${aiError(reason)}`)
  }

  const startPolling = (jobId, ran) => {
    if (pollTimer.current) pollTimer.current()
    // SSE-first via watchJob, falls back to a 2s poll. pollTimer stores the
    // watcher's stop() function.
    pollTimer.current = watchJob(jobId, {
      fetchStatus: async (how) => {
        const { data, error: err } = await getAudioStatus(jobId, how)
        if (err) throw new Error(err)
        return data
      },
      pollMs: 2000,
      onUpdate: (data) => {
        if (!data) return
        setJob(data)
        if (data.status === 'completed') {
          const ms = data.completedAt && data.createdAt ? new Date(data.completedAt) - new Date(data.createdAt) : null
          finish(ran, { ...data, stems: stemsOf(data), elapsedMs: ms })
        } else if (data.status === 'failed') fail(ran, data.error || 'The machine gave no reason.')
      },
      onError: (msg) => fail(ran, msg),
    })
  }

  const isClone = kind === 'voice-clone' || kind === 'voice-sing'
  const listens = kind === 'stt' || kind === 'separate'
  const source = listens ? sttDataUrl : isClone ? vcRefDataUrl : ''
  const cap = { stt: 25, separate: 37 }[kind] || 8

  const generate = async () => {
    if (!listens && !prompt.trim()) {
      setMissing('prompt')
      words.current?.querySelector('textarea')?.focus()
      nudge(words.current)
      return
    }
    if (isClone && !vcConsent) { setMissing('consent'); nudge(consent.current); return }
    if (listens && sttFile?.size > cap * MB) { setError(`That file is too large for this. The limit is ${cap} MB.`); return }

    setError(null); setJob(null); setWorking(kind)
    setStarted((s) => s && { ...s, plays: false })
    setDone((all) => ({ ...all, [kind]: null }))
    bringUp(deck.current)

    // The cloud Whisper answers right away; everything else is a job in a queue.
    if (kind === 'stt' && sttProvider === 'cloud') {
      const { data, error: err } = await transcribeAudio({ dataUrl: sttDataUrl, language: sttLanguage })
      if (err) { fail('stt', err); return }
      finish('stt', { transcript: data?.text || '', chunks: data?.chunks, model: data?.model, elapsedMs: data?.elapsedMs })
      return
    }

    const payload =
      kind === 'stt' ? { kind, model: 'whisper-large-v3', audioDataUrl: sttDataUrl, language: sttLanguage }
      : kind === 'separate' ? { kind, model: 'htdemucs', audioDataUrl: sttDataUrl, withLyrics: sepWithLyrics }
      : isClone ? {
        kind, model, prompt: prompt.trim(), referenceAudioDataUrl: vcRefDataUrl, vcLanguage,
        ...(kind === 'voice-sing' && vcMelodyDataUrl ? { melodyAudioDataUrl: vcMelodyDataUrl } : {}),
      }
      : { kind, model, prompt: prompt.trim(), duration, ...(kind === 'tts' ? { voice } : {}) }
    const { data, error: err } = await submitAudio(payload)
    if (err) { fail(kind, err); return }
    setJob(data)
    startPolling(data.jobId, kind)
  }

  // A file for one of the three places that take one.
  const take = (limit, use) => async (file) => {
    if (!file) return false
    if (file.size > limit * MB) { notice.error(`That file is too large. The limit is ${limit} MB.`); return false }
    try { use(file, await fileToDataUrl(file)); setError(null) }
    catch { notice.error('Could not read that file') }
    return false // antd must not send it itself
  }
  const forget = (...kinds) => setDone((all) => ({ ...all, ...Object.fromEntries(kinds.map((x) => [x, null])) }))
  const setHeard = (file, url) => { setSttFile(file); setSttDataUrl(url); forget('stt', 'separate') }
  const setVoiceClip = (file, url) => { setVcRefFile(file); setVcRefDataUrl(url); forget('voice-clone', 'voice-sing') }
  const onFile = listens ? take(cap, setHeard) : isClone ? take(8, setVoiceClip) : undefined
  const onMelody = take(16, (file, url) => { setVcMelodyFile(file); setVcMelodyDataUrl(url) })

  const result = done[kind]
  const sample = kind === 'stt' ? SAMPLES[3] : started?.kind === kind ? started : SAMPLES.find((s) => s.kind === kind)
  const [min, max] = durationRange(kind)
  const waits = (listens || isClone) && !source

  const startFrom = (s, from) => {
    setKind(s.kind); setStarted({ ...s, plays: Date.now() }); setPrompt(s.text)
    forget(s.kind)
    send(from, words.current)
  }

  const choose = (next) => { setStarted(null); setKind(next) }

  const rail = (
    <div className="space-y-3">
      <CategoryRail label="What to do" options={kindsIn(group)} value={kind} onChange={choose} />
      {group === 'voice' && <Link to="/ai/video/lipsync" className="inline-flex min-h-[44px] items-center text-[15px] font-medium text-ink-2 underline decoration-line-strong underline-offset-4 hover:text-ink-1">Make a photo talk instead</Link>}
    </div>
  )

  return (
    <Studio hues={['var(--cat-ai)', 'var(--rose)', 'var(--cat-sim)']}>
      <Heading title="Text in, *sound out*"
        intro="Music, effects and voices from a line of text. Or bring a recording, and get its words or its separate tracks. Free, without an account." />

      <div className="mb-6 mt-7 flex flex-wrap items-center gap-3 sm:mb-8">
        <CategoryRail kind="tabs" label="Sound tools" options={GROUPS} value={group}
          onChange={(g) => choose(lastOf.current[g] || kindsIn(g)[0].key)} panelId="audio-panel" />
        <WorkerPulse source="sound" pill className="max-lg:order-first lg:ml-auto lg:[&_.wp]:ml-auto" />
      </div>

      <div id="audio-panel" role="tabpanel" aria-label={GROUPS.find((g) => g.key === group)?.label}>
        {kind === 'fast-tts' ? <QuickVoice rail={rail} /> : (
          <Bench deckRef={deck} deck={(
            <>
              <SoundDeck key={group}
                text={working ? (kindOf(working).group === 'listen' ? '' : job?.prompt || prompt.trim()) : result?.prompt}
                sample={INVITES[kind]?.title ? undefined : sample} autoPlay={!!started?.plays && sample === started}
                invite={INVITES[kind]} by={result ? made(result) : k.by}
                accept={listens ? 'audio/*,video/*' : 'audio/*'} onFile={onFile}
                onRecord={kind === 'separate' || !onFile ? undefined : (url) => (listens ? setHeard : setVoiceClip)(null, url)}
                recordFor={isClone ? 30 : 120}
                source={source} sourceName={(listens ? sttFile : vcRefFile)?.name || 'Your recording'}
                isVideo={listens && !!sttFile?.type?.startsWith('video/')}
                clearSource={() => (listens ? setHeard : setVoiceClip)(null, '')}
                result={result?.outputUrl} transcript={kind === 'stt' ? result?.transcript : undefined}
                stems={kind === 'separate' ? result?.stems : undefined} wantedLyrics={sepWithLyrics}
                onSave={(url, track) => saveAudio(url, [result?.jobId || 'audio', track].filter(Boolean).join('-'))}
                onReset={() => forget(kind)}
                working={!!working} sending={working === 'stt' && sttProvider === 'cloud'} job={working ? job : null} openLog={() => setLogOpen(true)}
                error={!working && error ? aiError(error) : null} onRetry={generate} onBack={() => setError(null)} />

              {(kind === 'music' || kind === 'sfx' || kind === 'tts') && !working && (
                <div className="st-tracks mt-4">
                  {SAMPLES.map((s) => (
                    <Button key={s.id} variant="subtle" className="picked-glass" aria-pressed={!result && sample.id === s.id} aria-label={`Play ${s.name} and start from it`} onClick={(e) => startFrom(s, e.currentTarget)}>
                      <i aria-hidden>{s.peaks.filter((_, i) => i % 4 === 0).map((p, i) => <u key={i} style={{ height: `${Math.max(9, p)}%` }} />)}</i>
                      <b>{s.name}</b>
                    </Button>
                  ))}
                </div>
              )}
              {kind === 'stt' && Array.isArray(result?.chunks) && result.chunks.length > 0 && (
                <div className="mt-4">
                  <More label="Times" note={`${result.chunks.length} parts`}>
                    <ul data-lenis-prevent className="max-h-72 space-y-2 overflow-y-auto">
                      {result.chunks.map((c, i) => (
                        <li key={i} className="flex gap-4 text-[15px] leading-relaxed">
                          <span className="w-24 shrink-0 tabular-nums text-ink-2">{(c.timestamp?.[0] ?? 0).toFixed(1)} to {(c.timestamp?.[1] ?? 0).toFixed(1)} s</span>
                          <span className="min-w-0 break-words">{c.text}</span>
                        </li>
                      ))}
                    </ul>
                  </More>
                </div>
              )}
              {isClone && result?.analysis && (
                <VoiceCloneAnalysis analysis={result.analysis} referenceUrl={result.sourceUrl} />
              )}
            </>
          )}>
            {rail}

            <div key={kind} className="mo-rise space-y-6">
              {kind === 'stt' && (
                <>
                  <Choices label="Who listens" value={sttProvider} onChange={setSttProvider} options={[
                    { value: 'cloud', label: 'Cloud', side: 'a few seconds', text: 'Good for most recordings.' },
                    { value: '5090', label: 'My graphics card', side: '5 to 15 s', text: 'Whisper large-v3, the more careful one. The file stays on my machine.' },
                  ]} />
                  <div>
                    <label className="st-label" htmlFor="heard-language">Spoken language</label>
                    <Select id="heard-language" className="mt-2.5 w-full" value={sttLanguage} onChange={setSttLanguage} options={HEARD_LANGUAGES} showSearch filterOption={search} />
                    <p className="st-note mt-2">Only needed for clips under ten seconds or with several languages.</p>
                  </div>
                </>
              )}

              {kind === 'separate' && (
                <Checkbox className="st-tick" checked={sepWithLyrics} onChange={(e) => setSepWithLyrics(e.target.checked)}>
                  <b>Write down the lyrics too</b>
                  <span>Takes 10 to 20 seconds more.</span>
                </Checkbox>
              )}

              {!listens && (
                <div ref={words}>
                  <label className="st-label" htmlFor="audio-prompt">{k.ask}</label>
                  <Input.TextArea id="audio-prompt" className="mt-2.5" value={prompt} onChange={e => setPrompt(e.target.value)}
                    autoSize={{ minRows: isClone ? 3 : 4, maxRows: 10 }} maxLength={2000} showCount placeholder={k.placeholder}
                    aria-invalid={missing === 'prompt' || undefined} aria-describedby="audio-prompt-note" />
                  {(missing === 'prompt' || k.note) && (
                    <p id="audio-prompt-note" className={`mt-2 text-[13px] leading-relaxed ${missing === 'prompt' ? 'st-bad' : 'text-ink-2'}`}>
                      {missing === 'prompt' ? 'Write a few words first.' : k.note}
                    </p>
                  )}
                  {(!isClone || prompt) && (
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      {!isClone && <Button className="min-h-[44px]" icon={<BulbOutlined />} onClick={() => setCoachOpen(true)}>Help me write</Button>}
                      {prompt && <Button variant="subtle" className="st-link" onClick={() => setPrompt('')}>Clear</Button>}
                    </div>
                  )}
                </div>
              )}

              {!listens && !isClone && (
                <Dial label="Length" min={min} max={max} value={duration} show={`${duration} seconds`} onChange={setDuration} />
              )}

              {kind === 'tts' && (
                <div>
                  <label className="st-label" htmlFor="audio-voice">Voice</label>
                  <Select id="audio-voice" className="mt-2.5 w-full" value={voice} onChange={setVoice} options={VOICES} showSearch filterOption={search} />
                  <p className="st-note mt-2">Pick a voice in the language of your text, or it comes out as nonsense.</p>
                </div>
              )}

              {isClone && (
                <div>
                  <label className="st-label" htmlFor="clone-language">Language of the text</label>
                  <Select id="clone-language" className="mt-2.5 w-full" value={vcLanguage} onChange={setVcLanguage} options={CLONE_LANGUAGES} showSearch filterOption={search} />
                </div>
              )}

              {kind === 'voice-sing' && (
                <Melody src={vcMelodyDataUrl} name={vcMelodyFile?.name} onFile={onMelody}
                  onRecord={(url) => { setVcMelodyFile(null); setVcMelodyDataUrl(url) }}
                  onClear={() => { setVcMelodyFile(null); setVcMelodyDataUrl('') }} />
              )}

              {isClone && (
                <div ref={consent}>
                  <Checkbox className="st-tick" checked={vcConsent} onChange={e => setVcConsent(e.target.checked)}>
                    <b>I may use this voice</b>
                    <span>It is mine, the person agreed, or it is free to use. No copies of public figures.</span>
                  </Checkbox>
                  {missing === 'consent' && <p role="alert" className="mt-2 text-[13px] st-bad">Tick this first.</p>}
                </div>
              )}

              <div className="st-goes">
                {waits && !working ? (
                  <>
                    <PickSound accept={listens ? 'audio/*,video/*' : 'audio/*'} onFile={onFile}><Button className="st-go">{k.button}</Button></PickSound>
                    <p className="st-note mt-3 text-center">Choose a {kind === 'separate' ? 'song' : 'recording'} first, then it can start.</p>
                  </>
                ) : (
                  <Button variant="primary" className="st-go" disabled={!!working} onClick={generate}>{working ? 'Working on it' : k.button}</Button>
                )}
                {!working && !(kind === 'stt' && sttProvider === 'cloud') && (
                  <PcOff source="sound" className="mt-3" ways={kind === 'stt'
                    ? [{ label: 'Let the cloud listen', go: () => setSttProvider('cloud') }]
                    : [{ label: 'Instant voice', go: () => choose('fast-tts') }, { label: 'Write down speech', go: () => { setSttProvider('cloud'); choose('stt') } }]} />
                )}
              </div>
            </div>
          </Bench>
        )}
      </div>

      <AudioLibrary refreshKey={libraryRefresh} />

      <PromptCoach open={coachOpen} onClose={() => setCoachOpen(false)}
        family={kind} tip={{ label: k.by, blurb: FAMILY_TIPS[kind] }} samples={PROMPT_SAMPLES[kind]}
        placeholder={{ sfx: 'A door in an old castle', tts: 'A friendly welcome for my channel' }[kind] || 'Something calm for studying at night'}
        current={prompt} coach={coach} setCoach={setCoach}
        onApply={(text) => { setPrompt(text); setCoachOpen(false) }}
        onAppend={(text) => { setPrompt(prompt.trim() ? `${prompt.trim()}, ${text}` : text); notice.success('Added') }} />
      <JobLog open={logOpen} onClose={() => setLogOpen(false)} id={job?.jobId} logs={job?.logs} />
    </Studio>
  )
}

const made = (r) => [r.model, r.duration ? `${r.duration} seconds` : null, r.elapsedMs ? `made in ${(r.elapsedMs / 1000).toFixed(1)} s` : null].filter(Boolean).join(', ')

/** The tune a cloned voice sings to. */
function Melody({ src, name, onFile, onRecord, onClear }) {
  const [recording, setRecording] = useState(false)
  return (
    <div>
      <p className="st-label">Melody <span className="font-normal text-ink-2">(optional)</span></p>
      {src ? (
        <div className="mt-2.5 rounded-2xl border border-line-strong p-3">
          <div className="flex items-center gap-2">
            <p className="min-w-0 flex-1 truncate pl-1 text-sm text-ink-2" title={name}>{name || 'Your recording'}</p>
            <PickSound onFile={onFile}><Button variant="subtle" className="st-link">Replace</Button></PickSound>
            <Button variant="subtle" className="st-tool" icon={<CloseOutlined />} aria-label="Remove the melody" title="Remove the melody" onClick={onClear} />
          </div>
          <Player src={src} label="the melody" />
        </div>
      ) : recording ? (
        <div className="mt-2.5"><AudioRecorder start maxSeconds={60} onComplete={onRecord} onClose={() => setRecording(false)} /></div>
      ) : (
        <>
          <p className="st-note mt-1">Hum or sing it, up to 16 MB. Without one the words are spoken, not sung.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <PickSound onFile={onFile}><Button className="min-h-[44px]" icon={<FolderOpenOutlined />}>Choose a file</Button></PickSound>
            <Button className="min-h-[44px]" icon={<AudioOutlined />} onClick={() => setRecording(true)}>Record</Button>
          </div>
        </>
      )}
    </div>
  )
}
