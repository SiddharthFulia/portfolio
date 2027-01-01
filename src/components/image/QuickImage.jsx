// A picture in a moment, from a hosted model instead of the graphics card.
// Nothing is kept. When the hosted models are out, this says so before anybody
// types, and the words go along to "Make one".
import { useEffect, useRef, useState } from 'react'
import { Input } from 'antd'
import { DownloadOutlined } from '@ant-design/icons'
import { generateImage } from '../../api/ai'
import { QUICK } from '../../data/imageStudio'
import { isOut } from '../../hooks/useImageTools'
import { Result, send } from '../redesign/motion'
import { Bench, Choices, nudge } from '../studio/Studio'
import { Button } from '../ui'
import PcOff from '../ai/PcOff'
import { Made } from './ImageStage'

const PROVIDERS = [
  { value: 'cloudflare', label: 'Instant', text: 'For trying out words.' },
  { value: 'huggingface', label: 'More detail', text: 'Takes a little longer.' },
]
const TITLE = { busy: 'The model is busy', refused: 'The model declined this', lost: 'No answer', limit: 'That is enough for now', unknown: 'That did not work' }

/** hosted: `make` of useImageTools(); check() asks for it again. onCard(words) opens "Make one". */
export default function QuickImage({ prompt, setPrompt, hosted, check, onCard }) {
  const [image, setImage] = useState(null)
  const [made, setMade] = useState('') // the words the picture was made from
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null) // { text, kind }
  const [other, setOther] = useState('') // made by this one, because the chosen model did not answer
  const [provider, setProvider] = useState('cloudflare')
  const [samples, setSamples] = useState(QUICK) // the first one is on the stage
  const [ask, setAsk] = useState(false)
  const box = useRef(null)
  const [shown, ...others] = samples
  const ready = !!prompt.trim()
  const out = !hosted.ok
  const models = PROVIDERS.filter((p) => hosted.providers.includes(p.value))
  const asked = models.find((p) => p.value === provider) || models[0]

  useEffect(() => { if (ready) setAsk(false) }, [ready])

  // The clicked picture and the one on the stage change places.
  const startFrom = (sample, from) => {
    setSamples((was) => was.map((s) => (s === sample ? was[0] : s === was[0] ? sample : s)))
    setPrompt(sample.text)
    setImage(null); setError(null)
    send(from, box.current)
  }

  const generate = async () => {
    const words = prompt.trim()
    if (!words) {
      setAsk(true)
      box.current?.querySelector('textarea')?.focus()
      nudge(box.current)
      return
    }
    setLoading(true); setError(null); setImage(null)
    const { data, error: text, kind } = await generateImage(words, { provider: asked?.value })
    if (data?.image) {
      setImage(data.image); setMade(words)
      setOther(models.length > 1 && data.provider !== asked.value ? PROVIDERS.find((p) => p.value === data.provider)?.label || '' : '')
    } else {
      setError({ text: text || 'The model sent no picture back. Try again or use other words.', kind })
      check()
    }
    setLoading(false)
  }

  const download = () => {
    const a = document.createElement('a')
    a.href = image
    a.download = `ai-${Date.now()}.png`
    a.click()
  }

  const idle = !image && !loading && !error

  return (
    <Bench deck={(
      <>
        <div className="st-stage">
          {image && <img src={image} alt="" aria-hidden className="st-glow" />}
          <div className="st-room">
            {image ? (
              <Result on={image} how="scan"><img src={image} alt={made} /></Result>
            ) : loading ? (
              <div className="absolute inset-0" role="status" aria-label="Drawing"><span aria-hidden className="st-scan" /></div>
            ) : error ? (
              <div role="alert" className="mo-nudge max-w-[40ch] px-6 text-center">
                <p className="text-xl font-semibold tracking-tight">{isOut(error.kind) ? 'Not available right now' : TITLE[error.kind] || TITLE.unknown}</p>
                <p className="mt-2 break-words text-sm leading-relaxed text-ink-2">{error.text}</p>
                {!isOut(error.kind) && error.kind !== 'limit' && <Button className="mt-5 min-h-[44px] !px-5 font-semibold" onClick={generate}>Try again</Button>}
              </div>
            ) : (
              // The small one is there already and stands in until the large one is.
              <Result on={shown.id} how="focus">
                <img src={`/cards/image/${shown.id}.webp`} alt="" data-cover style={{ background: `url(/cards/image/${shown.id}-s.webp) center / cover` }} />
              </Result>
            )}
          </div>
          {idle && <p key={shown.id} className="st-words mo-rise">{shown.text}</p>}
          {image && (
            <div data-theme="dark" className="st-bar glass-surface">
              <span className="min-w-0 flex-1 truncate pl-3 text-sm" title={made}>{made}</span>
              <Button variant="primary" className="min-h-[44px] !px-5 font-semibold" icon={<DownloadOutlined />} onClick={download}>Download</Button>
            </div>
          )}
        </div>
        <Made items={others} onPick={startFrom} />
        {image && other && <p role="status" className="st-note mt-3">{asked.label} did not answer, so this one is from {other}.</p>}
        <p className="st-note mt-3">The samples were made on my own graphics card with {shown.by}. Quick itself asks a hosted model.</p>
      </>
    )}>
      {out && !error && (
        <p role="status" className="mo-unfold rounded-2xl bg-accent/10 px-4 py-3 text-[15px] leading-snug text-ink-1">
          {hosted.kind === 'allowance' ? 'The free pictures are used up for now.' : 'The hosted models are out of service right now.'} My own graphics card can make it instead, under Make one. Your words go along, and the result is shown in the public library.
        </p>
      )}
      <div ref={box}>
        <label className="st-label" htmlFor="quick-prompt">Describe the picture</label>
        <Input.TextArea id="quick-prompt" className="mt-2.5" value={prompt} onChange={(e) => setPrompt(e.target.value)}
          autoSize={{ minRows: 4, maxRows: 9 }} placeholder="A city at sunset, neon signs, wet streets"
          aria-invalid={ask || undefined} aria-describedby={ready ? undefined : 'quick-note'}
          onPressEnter={(e) => { if (!e.shiftKey && !loading) { e.preventDefault(); if (out) onCard(prompt.trim()); else generate() } }} />
      </div>
      {models.length > 1 && <div className="mo-rise"><Choices label="Model" options={models} value={asked.value} onChange={setProvider} /></div>}
      <div>
        {out && !loading
          ? <Button variant={ready ? 'primary' : 'secondary'} className="st-go" onClick={() => onCard(prompt.trim())}>Make it on my graphics card</Button>
          : <Button variant={ready || loading ? 'primary' : 'secondary'} className="st-go" loading={loading} onClick={generate}>{loading ? 'Drawing' : 'Make the picture'}</Button>}
        {out && !loading && <PcOff source="picture" className="mt-3" />}
        {!ready && !loading && !out && <p id="quick-note" className={`st-note mt-3 text-center ${ask ? 'st-bad' : ''}`}>Write a few words first, or pick a picture.</p>}
      </div>
    </Bench>
  )
}
