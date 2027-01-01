// Settings → Agents tab: the System Oracle, a chat about the server itself.
//
//   • Above: the conversation. The server gives the model a fresh picture of its processes, queues,
//            tables and cron jobs with every question; the answer comes piece by piece and can be stopped.
//   • Below: that picture, for whoever wants to see it. It is only asked for when it is opened.
//
// The conversation stays while this browser tab is open, the chosen model stays for good.
import { memo, useEffect, useRef, useState } from 'react'
import { Input } from 'antd'
import { ArrowRightOutlined, ArrowUpOutlined, DownOutlined, EditOutlined } from '@ant-design/icons'
import useMedia from '../../hooks/useMedia'
import { notice } from '../../lib/notice'
import { plain } from '../../lib/plainError'
import CategoryRail from '../redesign/ui/CategoryRail'
import { Button } from '../ui'
import Answer from './agents/Answer'
import { askOracle } from './agents/askOracle'
import Snapshot from './agents/Snapshot'
import { count, number } from './house/say'
import './house/house.css'
import './house/parts.css'
import './agents/oracle.css'

const THREAD = 'sid-oracle-thread-v1', MODEL = 'sid-oracle-model-v1'
// As in ALLOWED_MODELS of the server (services/agents/systemOracle.js): with another name it takes its usual one.
const MODELS = [
  { key: 'openai/gpt-oss-120b', label: 'GPT-OSS 120B', title: 'The most thorough one' },
  { key: 'openai/gpt-oss-20b', label: 'GPT-OSS 20B', title: 'Quicker' },
  { key: 'qwen/qwen3.8-27b', label: 'Qwen 27B', title: 'For a second opinion' },
]
const SUGGESTED = ['What tables exist?', 'Which queues have a backlog?', 'What cron jobs are scheduled?', 'How is the memory looking?', 'Which processes are running?', 'What crashed recently?']
const STOPPED = '_Stopped._'

const newId = () => `m_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`
const savedModel = () => { try { const m = localStorage.getItem(MODEL); return MODELS.some((x) => x.key === m) ? m : MODELS[0].key } catch { return MODELS[0].key } }
function savedThread() {
  try {
    const list = JSON.parse(sessionStorage.getItem(THREAD))
    // The page was left in the middle of an answer: it won't come any more.
    return Array.isArray(list) ? list.map((m) => (m.role === 'assistant' && !m.content ? { ...m, content: STOPPED } : m)) : []
  } catch { return [] }
}

function About({ meta = {} }) {
  const read = [meta.tables && count(meta.tables, 'table', 'tables'), meta.queues && count(meta.queues, 'queue', 'queues'), meta.crons && count(meta.crons, 'cron job', 'cron jobs')].filter(Boolean)
  const own = [MODELS.find((m) => m.key === meta.model)?.label ?? meta.model, meta.tokens && count(meta.tokens, 'token', 'tokens'), meta.elapsedMs && `${(meta.elapsedMs / 1000).toFixed(1)} s`].filter(Boolean)
  return own.length ? <p className="or-about">{own.join(', ')}{read.length > 0 && `. It read ${read.length > 1 ? `${read.slice(0, -1).join(', ')} and ${read.at(-1)}` : read[0]}`}.</p> : null
}

const Said = memo(function Said({ m, going }) {
  if (m.role === 'user') return <div className="or-mine"><p>{m.content}</p></div>
  return (
    <div className="or-its">
      <span aria-hidden className="hs-letter">O</span>
      <div className="or-words" data-failed={m._failed || undefined} data-going={going || undefined}>
        {m.content ? <Answer text={m.content} going={going} /> : <p className="or-thinking">Reading the server</p>}
        {!going && m.content && <About meta={m.meta} />}
      </div>
    </div>
  )
})

export default function AgentsTab() {
  const [model, setModel] = useState(savedModel), [messages, setMessages] = useState(savedThread), [input, setInput] = useState('')
  const [going, setGoing] = useState(null) // the id of the answer that is being written
  const stopper = useRef(null), thread = useRef(null), stays = useRef(true), field = useRef(null), questions = useRef(null), roomy = useMedia('(min-width: 640px)')

  useEffect(() => { try { localStorage.setItem(MODEL, model) } catch { /* it stays for this visit */ } }, [model])
  useEffect(() => { try { sessionStorage.setItem(THREAD, JSON.stringify(messages)) } catch { /* the same */ } }, [messages])
  useEffect(() => () => stopper.current?.abort(), [])
  // The newest words stay in view, unless somebody has scrolled up to read.
  useEffect(() => { const el = thread.current; if (el && messages.length && stays.current) el.scrollTop = el.scrollHeight }, [messages])
  const scrolled = ({ currentTarget: el }) => { stays.current = el.scrollHeight - el.scrollTop - el.clientHeight < 60 }

  const send = async (raw) => {
    const text = (raw ?? input).trim()
    if (!text || going) return
    const id = newId(), started = Date.now(), stop = new AbortController()
    const change = (what) => setMessages((all) => all.map((m) => (m.id === id ? { ...m, ...what(m) } : m)))
    const history = messages.filter((m) => m.content && !m._failed).map(({ role, content }) => ({ role, content }))
    stopper.current = stop
    stays.current = true
    setInput('')
    setGoing(id)
    setMessages((all) => [...all, { id: newId(), role: 'user', content: text, ts: started }, { id, role: 'assistant', content: '', ts: started }])
    try {
      const meta = await askOracle({ message: text, model, history, signal: stop.signal, onText: (more) => change((m) => ({ content: m.content + more })) })
      change((m) => ({ content: m.content || '_It gave no answer._', meta: { ...meta, elapsedMs: Date.now() - started } }))
    } catch (e) {
      if (stop.signal.aborted) change((m) => ({ content: m.content || STOPPED }))
      else {
        const why = plain(e?.message || 'The Oracle did not answer.')
        notice.error(why)
        change((m) => ({ content: m.content ? `${m.content}\n\n_It broke off: ${why}_` : why, _failed: true }))
      }
    } finally {
      setGoing(null)
      if (stopper.current === stop) stopper.current = null
    }
  }
  const onKeyDown = (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent?.isComposing) { e.preventDefault(); send() } }
  const anew = () => { if (going) return; setMessages([]); field.current?.focus() }

  const more = <div>{SUGGESTED.map((q) => <Button key={q} variant="subtle" disabled={!!going} onClick={() => { if (questions.current) questions.current.open = false; send(q) }}>{q}</Button>)}</div>
  return (
    <div className="hs or">
      <section aria-label="System Oracle" className="hs-panel or-talk" data-begun={messages.length > 0 || undefined}>
        <header className="or-top">
          <div><h2 className="text-h3 text-ink-1">System Oracle</h2><p>It looks at the server anew before every answer.</p></div>
          <CategoryRail small label="Model" marks={false} value={model} onChange={setModel} options={MODELS} />
          <Button variant="subtle" className="hs-icon" aria-label="Start anew" title="Start anew" disabled={!!going || !messages.length} icon={<EditOutlined />} onClick={anew} />
        </header>

        <div ref={thread} className="or-thread show-scrollbar" role="log" aria-label="The conversation" aria-busy={!!going} tabIndex={0} onScroll={scrolled} data-lenis-prevent>
          {messages.length ? messages.map((m) => <Said key={m.id} m={m} going={m.id === going} />) : (
            <div className="or-begin">
              <p className="hs-state-head">What would you like to know?</p>
              <ul>{SUGGESTED.map((q) => <li key={q}><Button variant="bare" onClick={() => send(q)}>{q}<ArrowRightOutlined aria-hidden /></Button></li>)}</ul>
            </div>
          )}
        </div>

        <footer className="or-foot">
          {messages.length > 0 && (roomy ? <div className="or-more" role="group" aria-label="More questions">{more}</div>
            : <details ref={questions} className="or-more"><summary className="hs-rest"><DownOutlined aria-hidden className="hs-turn" />More questions</summary>{more}</details>)}
          <div className="or-field">
            <Input.TextArea ref={field} variant="borderless" value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={onKeyDown} aria-label="Your question" placeholder={going ? 'It is answering' : 'Ask about processes, queues, tables, cron jobs'} autoSize={{ minRows: 1, maxRows: 6 }} disabled={!!going} />
            {going ? <Button className="or-send" onClick={() => stopper.current?.abort()}>Stop</Button>
              : <Button variant="primary" className="or-send" aria-label="Ask" title="Ask" disabled={!input.trim()} icon={<ArrowUpOutlined />} onClick={() => send()} />}
          </div>
          <p className="sr-only">{number(messages.length)} messages. Enter sends, Shift and Enter begins a new line.</p>
        </footer>
      </section>
      <Snapshot />
    </div>
  )
}
