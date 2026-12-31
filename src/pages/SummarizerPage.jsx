import { useEffect, useMemo, useRef, useState } from 'react'
import { Input } from 'antd'
import { CheckOutlined, CopyOutlined, ReloadOutlined } from '@ant-design/icons'
import { summarizeText } from '../api/ai'
import { Result, Roll, still } from '../components/redesign/motion'
import Studio, { Heading, nudge } from '../components/studio/Studio'
import { Button } from '../components/ui'
import { EXAMPLE } from '../data/summaryExample'
import { aiError } from '../lib/aiError'
import { notice } from '../lib/notice'
import './summarizer.css'

const READS = 16000 // characters the server passes on to the model
const MOST = 420    // words drawn in the small page

const words = (s) => s.trim().split(/\s+/).filter(Boolean)
const sentences = (s) => s.match(/[^.!?\n]*[.!?\n]+\s*|[^.!?\n]+$/g) || [s]

// The text as a small page: one mark per word. While nobody has written
// anything it shows the idea on the example, most words go and a few stay.
function SmallPage({ text, kept }) {
  const marks = useMemo(() => {
    const keep = new Set()
    let at = 0
    for (const s of sentences(text)) {
      const n = words(s).length
      if (kept?.some((start) => s.trim().startsWith(start))) for (let i = 0; i < n; i++) keep.add(at + i)
      at += n
    }
    return words(text).slice(0, MOST).map((w, i) => [Math.min(12, w.length), keep.has(i)])
  }, [text, kept])
  return (
    <div aria-hidden className="sm-page" data-idea={kept ? '' : undefined}>
      {marks.map(([n, keep], i) => <i key={i} data-keep={keep || undefined} style={{ '--n': n, '--i': i }} />)}
    </div>
  )
}

// Counts from the length of the original down to the length of the summary.
function Shorter({ from, to }) {
  const [n, setN] = useState(from)
  useEffect(() => { setN(to) }, [to])
  return <Roll quiet value={n.toLocaleString()} />
}

// Paste a text, get two to five sentences. No account and no queue; nothing is kept.
export default function SummarizerPage() {
  const [text, setText] = useState('')
  const [summary, setSummary] = useState('')
  const [cutAt, setCutAt] = useState(0)
  const [length, setLength] = useState(0) // words of the text that was sent
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [copied, setCopied] = useState(false)
  const [ask, setAsk] = useState(false)
  const sheet = useRef(null)
  const out = useRef(null)

  const count = useMemo(() => words(text).length, [text])

  const change = (value) => { setText(value); setAsk(false) }

  const summarize = async () => {
    if (loading) return
    if (!text.trim()) {
      setAsk(true)
      nudge(sheet.current)
      sheet.current.querySelector('textarea').focus()
      return
    }
    setLoading(true); setError(null); setSummary(''); setLength(count)
    // On a phone the answer is below the text.
    const { top } = out.current.getBoundingClientRect()
    if (top > window.innerHeight * 0.6) out.current.scrollIntoView({ block: 'center', behavior: still() ? 'instant' : 'smooth' })
    const { data, error: err } = await summarizeText(text.trim())
    if (err) setError(err)
    else if (data?.summary) { setSummary(data.summary); setCutAt(data.truncated ? data.readChars : 0) }
    else setError('The model sent no summary back.')
    setLoading(false)
  }

  const copy = async () => {
    try { await navigator.clipboard.writeText(summary) }
    catch { notice.error('Could not copy. Select the text and copy it by hand.'); return }
    setCopied(true); setTimeout(() => setCopied(false), 2000)
  }

  const paste = async () => {
    try {
      const clip = await navigator.clipboard.readText()
      if (clip.trim()) change(clip)
      else notice.info('Nothing to paste')
    } catch { notice.info('Your browser does not allow it here. Use Ctrl or Cmd and V.') }
  }

  const short = words(summary).length
  const shows = loading ? 'work' : error ? 'error' : summary ? 'done' : 'idle'

  return (
    <Studio>
      <Heading title="Long read in, *short version* out"
        intro="Paste an article, a chat or your notes. A few seconds later you have the point of it in two to five sentences. Free, without an account." />

      <div className="mt-8 grid gap-4 sm:mt-10 lg:grid-cols-2 lg:gap-5">
        <section ref={sheet} className="st-panel sm-sheet" aria-labelledby="sum-in">
          <div className="flex min-h-[28px] items-baseline justify-between gap-3">
            <h2 id="sum-in"><label htmlFor="sum-text">Your text</label></h2>
            {count > 0 && <p className="text-sm tabular-nums text-ink-2">{count.toLocaleString()} {count === 1 ? 'word' : 'words'}{count > 345 ? `, ${Math.round(count / 230)} minutes to read` : ''}</p>}
          </div>
          <Input.TextArea id="sum-text" data-lenis-prevent className="sm-text" value={text} onChange={(e) => change(e.target.value)}
            placeholder="Paste or type it here" aria-invalid={ask || undefined} aria-describedby="sum-note"
            onKeyDown={(e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) summarize() }} />
          <p id="sum-note" className={`st-note ${ask ? 'st-bad' : ''}`}>
            {ask ? 'Paste a text first, or try the example.'
              : text.length > READS ? `Only the first ${READS.toLocaleString('en')} characters are read. This text has ${text.length.toLocaleString('en')}.`
                : ''}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {text ? <Button variant="subtle" className="st-link -ml-2" onClick={() => change('')}>Clear</Button> : (
              <>
                <Button className="min-h-[44px] !px-5 sm:min-h-[52px]" onClick={paste}>Paste</Button>
                <Button className="min-h-[44px] !px-5 sm:min-h-[52px]" onClick={() => change(EXAMPLE)}>Try an example</Button>
              </>
            )}
            <Button variant="primary" className="st-go sm:ml-auto sm:!w-auto sm:!px-8" disabled={loading} onClick={summarize}>{loading ? 'Reading' : 'Make it short'}</Button>
          </div>
        </section>

        <section ref={out} className="st-panel sm-sheet sm-out" data-shows={shows} aria-labelledby="sum-out" aria-live="polite">
          <div className="flex min-h-[28px] flex-wrap items-baseline justify-between gap-x-3">
            <h2 id="sum-out">The short version</h2>
            {shows === 'done' && (
              <p className="text-sm tabular-nums text-ink-2"><Shorter from={length} to={short} /> {short === 1 ? 'word' : 'words'} instead of {length.toLocaleString()}</p>
            )}
          </div>

          {shows === 'done' ? (
            <>
              <span aria-hidden className="sm-share"><i style={{ '--share': Math.min(1, short / Math.max(1, length)) }} /></span>
              {/* Sentence by sentence. */}
              <Result on={summary} how="lines">
                <p className="sm-summary">{sentences(summary).map((s, i) => <span key={i}>{s}</span>)}</p>
              </Result>
              {cutAt > 0 && <p className="st-note">This covers only the first {cutAt.toLocaleString()} characters of your text.</p>}
              <div className="mt-auto flex items-center gap-2 pt-2">
                <Button className="min-h-[48px] !px-5 font-semibold" icon={copied ? <CheckOutlined className="mo-pop" /> : <CopyOutlined />} onClick={copy}>{copied ? 'Copied' : 'Copy'}</Button>
              </div>
            </>
          ) : shows === 'error' ? (
            <div role="alert" className="mo-nudge my-auto">
              <p className="text-2xl font-semibold tracking-tight">That did not work</p>
              <p className="mt-2 max-w-[46ch] break-words leading-relaxed text-ink-2">{aiError(error)}</p>
              <Button className="mt-5 min-h-[48px] !px-5 font-semibold" icon={<ReloadOutlined />} onClick={summarize}>Try again</Button>
            </div>
          ) : (
            <>
              <div className="sm-frame">
                <SmallPage key={text.trim() ? 'own' : 'idea'} text={text.trim() || EXAMPLE} kept={text.trim() ? undefined : KEPT} />
                {loading && <span aria-hidden className="st-scan" />}
              </div>
              <p className="mt-auto text-[15px] leading-relaxed text-ink-2">
                {loading ? 'Reading it now.' : text.trim() ? 'Ready when you are.' : 'Most words go, the point stays.'}
              </p>
            </>
          )}
        </section>
      </div>
    </Studio>
  )
}

// The sentences of the example that stay lit in the small page.
const KEPT = ['Now we are engaged', 'The world will little note', 'It is for us the living']
