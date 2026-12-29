// A picture in a moment, from a hosted model instead of the graphics card:
// Cloudflare first, Hugging Face for more detail. Nothing is kept.
import { useRef, useState } from 'react'
import { Input } from 'antd'
import { DownloadOutlined } from '@ant-design/icons'
import { generateImage } from '../../api/ai'
import { aiError } from '../../lib/aiError'
import { Result, send } from '../redesign/motion'
import { Choices } from '../studio/Studio'
import { Button } from '../ui'

const PROVIDERS = [
  { value: 'cloudflare', label: 'Instant', text: 'For trying out words.' },
  { value: 'huggingface', label: 'More detail', text: 'Takes a little longer.' },
]
const IDEAS = ['A majestic dragon in space', 'Cute robot reading a book', 'Abstract colorful fluid art', 'Cyberpunk Tokyo street', 'Watercolor mountain landscape']
const BUSY = /429|rate.?limit|quota|too many/i

export default function QuickImage() {
  const [prompt, setPrompt] = useState('')
  const [image, setImage] = useState(null)
  const [made, setMade] = useState('') // the words the picture was made from
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [provider, setProvider] = useState('cloudflare')
  const box = useRef(null)

  const generate = async () => {
    const words = prompt.trim()
    if (!words) { box.current?.querySelector('textarea')?.focus(); return }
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

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1.22fr)_minmax(0,1fr)] lg:gap-12">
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
            <ul className="st-ideas">
              {IDEAS.map((idea) => (
                <li key={idea}>
                  <Button variant="subtle" onClick={(e) => { setPrompt(idea); send(e.currentTarget, box.current) }}>{idea}</Button>
                </li>
              ))}
            </ul>
          )}
        </div>
        {image && (
          <div data-theme="dark" className="st-bar glass-surface">
            <span className="min-w-0 flex-1 truncate pl-3 text-sm" title={made}>{made}</span>
            <Button variant="primary" className="min-h-[44px] !px-5 font-semibold" icon={<DownloadOutlined />} onClick={download}>Download</Button>
          </div>
        )}
      </div>

      <div className="min-w-0 space-y-6">
        <div ref={box}>
          <label className="st-label" htmlFor="quick-prompt">Describe the picture</label>
          <Input.TextArea id="quick-prompt" className="mt-2.5" value={prompt} onChange={(e) => setPrompt(e.target.value)}
            autoSize={{ minRows: 4, maxRows: 9 }} placeholder="A city at sunset, neon signs, wet streets"
            onPressEnter={(e) => { if (!e.shiftKey && !loading) { e.preventDefault(); generate() } }} />
        </div>
        <Choices label="Model" options={PROVIDERS} value={provider} onChange={setProvider} />
        <Button variant="primary" className="st-go" loading={loading} onClick={generate}>{loading ? 'Drawing' : 'Make the picture'}</Button>
      </div>
    </div>
  )
}
