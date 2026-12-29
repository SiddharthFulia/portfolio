// A picture in a moment, from a hosted model instead of the graphics card:
// Cloudflare first, Hugging Face for more detail. Nothing is kept.
import { useEffect, useRef, useState } from 'react'
import { Input } from 'antd'
import { DownloadOutlined } from '@ant-design/icons'
import { generateImage } from '../../api/ai'
import { QUICK } from '../../data/imageStudio'
import { aiError } from '../../lib/aiError'
import { Result, send } from '../redesign/motion'
import { Bench, Choices, nudge } from '../studio/Studio'
import { Button } from '../ui'
import { Made } from './ImageStage'

const PROVIDERS = [
  { value: 'cloudflare', label: 'Instant', text: 'For trying out words.' },
  { value: 'huggingface', label: 'More detail', text: 'Takes a little longer.' },
]
const BUSY = /429|rate.?limit|quota|too many/i

export default function QuickImage() {
  const [prompt, setPrompt] = useState('')
  const [image, setImage] = useState(null)
  const [made, setMade] = useState('') // the words the picture was made from
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [provider, setProvider] = useState('cloudflare')
  const [samples, setSamples] = useState(QUICK) // the first one is on the stage
  const [ask, setAsk] = useState(false)
  const box = useRef(null)
  const [shown, ...others] = samples
  const ready = !!prompt.trim()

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
    const { data, error: err } = await generateImage(words, { provider })
    if (err) setError(err)
    else if (data?.image) { setImage(data.image); setMade(words) }
    else setError('The model sent no picture back. Try again or use other words.')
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
                <p className="text-xl font-semibold tracking-tight">{BUSY.test(error) ? 'Too many requests right now' : 'That did not work'}</p>
                <p className="mt-2 break-words text-sm leading-relaxed text-ink-2">
                  {error.includes('loading') ? 'The model is warming up. Try again in half a minute.' : BUSY.test(error) ? 'Wait a moment, then try again.' : aiError(error)}
                </p>
                <Button className="mt-5 min-h-[44px] !px-5 font-semibold" onClick={generate}>Try again</Button>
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
        <p className="st-note mt-3">The samples were made on my own graphics card with {shown.by}. Quick itself asks a hosted model.</p>
      </>
    )}>
      <div ref={box}>
        <label className="st-label" htmlFor="quick-prompt">Describe the picture</label>
        <Input.TextArea id="quick-prompt" className="mt-2.5" value={prompt} onChange={(e) => setPrompt(e.target.value)}
          autoSize={{ minRows: 4, maxRows: 9 }} placeholder="A city at sunset, neon signs, wet streets"
          aria-invalid={ask || undefined} aria-describedby={ready ? undefined : 'quick-note'}
          onPressEnter={(e) => { if (!e.shiftKey && !loading) { e.preventDefault(); generate() } }} />
      </div>
      <Choices label="Model" options={PROVIDERS} value={provider} onChange={setProvider} />
      <div>
        <Button variant={ready || loading ? 'primary' : 'secondary'} className="st-go" loading={loading} onClick={generate}>{loading ? 'Drawing' : 'Make the picture'}</Button>
        {!ready && !loading && <p id="quick-note" className={`st-note mt-3 text-center ${ask ? 'st-bad' : ''}`}>Write a few words first, or pick a picture.</p>}
      </div>
    </Bench>
  )
}
