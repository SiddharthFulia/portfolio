// The instant voice: the browser reads the text out itself, or Google's voices
// send back a file. No queue and no graphics card.
import { useEffect, useRef, useState } from 'react'
import { Input, Select } from 'antd'
import { DownloadOutlined } from '@ant-design/icons'
import { textToSpeech } from '../../api/ai'
import { CLOUD_VOICES } from '../../data/audioStudio'
import { notice } from '../../lib/notice'
import CategoryRail from '../redesign/ui/CategoryRail'
import Player from '../studio/Player'
import { Bench, Dial } from '../studio/Studio'
import { Button } from '../ui'
import Says from './Says'
import { Deck, Guessing } from './SoundDeck'

const MODES = [{ key: 'browser', label: 'Your browser' }, { key: 'cloud', label: 'Cloud' }]
const FIRST = 'Type a line and hear it right away.'

export default function QuickVoice({ rail }) {
  const [text, setText] = useState('')
  const [mode, setMode] = useState('browser')
  const [speaking, setSpeaking] = useState(false)
  const [voices, setVoices] = useState([])
  const [selectedVoice, setSelectedVoice] = useState('')
  const [rate, setRate] = useState(1)
  const [pitch, setPitch] = useState(1)
  const [cloudVoice, setCloudVoice] = useState('en-US-Standard-D')
  const [audio, setAudio] = useState(null) // { src, text }
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const deck = useRef(null)
  const says = useRef(null)
  const heard = useRef('')

  useEffect(() => {
    const loadVoices = () => {
      const v = window.speechSynthesis?.getVoices() || []
      setVoices(v)
      if (v.length) setSelectedVoice((was) => was || v[0].name)
    }
    loadVoices()
    window.speechSynthesis?.addEventListener('voiceschanged', loadVoices)
    return () => window.speechSynthesis?.removeEventListener('voiceschanged', loadVoices)
  }, [])

  // Leaving the page must not leave the voice talking
  useEffect(() => () => window.speechSynthesis?.cancel(), [])

  const stop = () => { window.speechSynthesis?.cancel(); setSpeaking(false) }
  const switchMode = (m) => { stop(); setMode(m) }
  const line = text.trim() || FIRST

  const speakBrowser = () => {
    if (!window.speechSynthesis) { notice.error('This browser has no voice of its own. Use the cloud instead.'); return }
    window.speechSynthesis.cancel()
    const u = new SpeechSynthesisUtterance(line)
    const voice = voices.find(v => v.name === selectedVoice)
    if (voice) u.voice = voice
    u.rate = rate; u.pitch = pitch
    heard.current = line
    u.onstart = () => setSpeaking(true)
    u.onboundary = (e) => says.current?.at(Math.min(1, (e.charIndex + 1) / line.length))
    u.onend = () => { setSpeaking(false); says.current?.at(0) }
    u.onerror = () => { setSpeaking(false); says.current?.at(0) }
    window.speechSynthesis.speak(u)
  }

  const speakCloud = async () => {
    setLoading(true); setError(null); setAudio(null)
    const { data, error: err } = await textToSpeech(line.slice(0, 200), { voice: cloudVoice })
    if (err) setError(err)
    else if (data?.audio) setAudio({ src: data.audio, text: line.slice(0, 200) })
    else setError('No sound came back.')
    setLoading(false)
  }

  const save = () => { const a = document.createElement('a'); a.href = audio.src; a.download = 'speech.mp3'; a.click() }
  const cloud = mode === 'cloud'
  const played = cloud && audio && !loading
  const shown = speaking ? heard.current : played ? audio.text : line

  return (
    <Bench deck={(
      <Deck deckRef={deck} shows={loading ? 'work' : speaking ? 'speak' : 'idle'}>
        <div data-lenis-prevent className="st-deck-scroll"><Says ref={says} text={shown} /></div>
        {cloud && error && !loading ? (
          <div role="alert" className="st-invite mo-nudge">
            <p className="st-invite-title">The cloud did not answer</p>
            <p className="break-words">{error}</p>
            <div>
              <Button variant="primary" className="min-h-[48px] !px-5 font-semibold" onClick={speakCloud}>Try again</Button>
              <Button className="min-h-[48px] !px-5" onClick={() => switchMode('browser')}>Use your browser</Button>
            </div>
          </div>
        ) : played ? (
          <Player key={audio.src.length} size="lg" autoPlay src={audio.src} label="the voice"
            onTime={(done) => says.current?.at(done)} onLevel={(v) => deck.current?.style.setProperty('--loud', v.toFixed(3))}>
            <Button className="min-h-[48px] !px-5 font-semibold" icon={<DownloadOutlined />} onClick={save}>Download MP3</Button>
          </Player>
        ) : <Guessing />}
      </Deck>
    )}>
      {rail}
      <div>
        <label className="st-label" htmlFor="quick-text">What should it say?</label>
        <Input.TextArea id="quick-text" className="mt-2.5" value={text} onChange={e => setText(e.target.value)}
          placeholder={FIRST} autoSize={{ minRows: 4, maxRows: 9 }}
          maxLength={cloud ? 200 : undefined} showCount={cloud} />
      </div>
      <CategoryRail small label="Who speaks" options={MODES} value={mode} onChange={switchMode} />
      {cloud ? (
        <div>
          <label className="st-label" htmlFor="quick-cloud">Voice</label>
          <Select id="quick-cloud" className="mt-2.5 w-full" value={cloudVoice} onChange={setCloudVoice} options={CLOUD_VOICES} />
          <p className="st-note mt-2">Up to 200 characters. You can keep the file.</p>
        </div>
      ) : (
        <>
          <div>
            <label className="st-label" htmlFor="quick-voice">Voice</label>
            <Select id="quick-voice" className="mt-2.5 w-full" value={selectedVoice || undefined} onChange={setSelectedVoice} placeholder="The usual voice"
              showSearch filterOption={(input, option) => (option?.label ?? '').toLowerCase().includes(input.toLowerCase())}
              options={voices.map(v => ({ value: v.name, label: `${v.name} (${v.lang})` }))} />
          </div>
          <div className="grid grid-cols-2 gap-6">
            <Dial label="Speed" min={0.5} max={2} step={0.1} value={rate} show={`${rate}x`} onChange={setRate} />
            <Dial label="Pitch" min={0.5} max={2} step={0.1} value={pitch} onChange={setPitch} />
          </div>
        </>
      )}
      {speaking
        ? <Button className="st-go" onClick={stop}>Stop</Button>
        : <Button variant="primary" className="st-go" disabled={loading} onClick={cloud ? speakCloud : speakBrowser}>{loading ? 'Making the sound' : 'Say it'}</Button>}
    </Bench>
  )
}
