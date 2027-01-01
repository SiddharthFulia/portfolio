// One endpoint, opened: when it was called, what is known about it, what it wants to be told, and a
// real request to try it with.
import { createContext, useContext, useState } from 'react'
import { Modal } from 'antd'
import { CheckOutlined, CopyOutlined, PlayCircleOutlined, WarningOutlined } from '@ant-design/icons'
import { Button } from '../../ui'
import { readAnswer } from '../../../lib/plainError'
import Columns from './charts/Columns'
import { Hits, Page } from './Words'
import { FEW, SPANS, calls, find, keep, number, percent, share, wait } from './guide'

/** The figures of the chosen time, from figures() in guide.js. A context, so that only what is open is drawn again. */
export const Shown = createContext(null)

const BE_URL = import.meta.env.VITE_BE_URL || 'http://localhost:4001'

/** Sends the example. The vault's key goes along when there is one, as on every request of the site. */
async function send(method, address, params) {
  const headers = { 'Content-Type': 'application/json' }
  try { const t = localStorage.getItem('sid-vault-token'); if (t) headers.Authorization = `Bearer ${t}` } catch { /* storage is off */ }
  const body = method === 'GET' ? undefined : JSON.stringify(Object.fromEntries(params.filter((p) => p.source === 'body' && p.example != null).map((p) => [p.name, p.example])))
  const from = performance.now(), res = await fetch(BE_URL + address, { method, headers, body, signal: AbortSignal.timeout(15000) }), took = performance.now() - from
  const text = (res.headers.get('content-type') || '').includes('application/json') ? JSON.stringify(await readAnswer(res), null, 2) : await res.text()
  return { ok: res.ok, status: res.status, took, text: text.length > 4000 ? `${text.slice(0, 4000)}\n…` : text }
}

function Try({ method, part }) {
  const [busy, setBusy] = useState(false), [got, setGot] = useState(null), [copied, setCopied] = useState(false)
  const address = part.example || part.route, ready = !/\/:/.test(address)
  const run = async () => {
    setBusy(true)
    try { setGot(await send(method, address, part.params)) } catch (err) { setGot({ ok: false, status: 0, text: err.message || 'No answer' }) } finally { setBusy(false) }
  }
  // Anything but a GET can write or delete real data, so ask first.
  const ask = () => (method === 'GET' ? run() : Modal.confirm({
    title: `Send a real ${method}?`, content: `This sends ${method} ${address} to the server that is live, with the example values. It may change or delete something.`,
    okText: 'Send it', okButtonProps: { danger: true, className: '!min-h-[44px]' }, cancelButtonProps: { className: '!min-h-[44px]' }, focusable: { autoFocusButton: 'cancel' }, centered: true, onOk: () => { run() },
  }))
  const copy = async () => { try { await navigator.clipboard.writeText(BE_URL + address); setCopied(true); setTimeout(() => setCopied(false), 1600) } catch { /* the address can be selected by hand */ } }
  return (
    <div className="ag-try">
      <h4>Example</h4>
      <div className="ag-try-line">
        <code>{address}</code>
        <Button className="!min-h-[44px]" icon={copied ? <CheckOutlined /> : <CopyOutlined />} onClick={copy}>{copied ? 'Copied' : 'Copy'}</Button>
        {ready && <Button className="!min-h-[44px]" icon={<PlayCircleOutlined />} loading={busy} onClick={ask}>Try it</Button>}
      </div>
      <div role="status">
        {got && <p className="ag-answer">{got.ok ? null : <WarningOutlined aria-hidden className="ag-bad" />} {got.status ? `Answer ${got.status}, after ${wait(got.took)}` : 'No answer'}</p>}
      </div>
      {got?.text && <pre tabIndex={0} aria-label="The answer" data-lenis-prevent>{got.text}</pre>}
    </div>
  )
}

export default function ApiDetailPane({ row, words }) {
  const shown = useContext(Shown), f = shown?.of(row), one = row.parts.length === 1 ? row.parts[0] : null
  const rest = f && { value: calls(f.calls), words: SPANS[shown.span].over }
  const facts = [
    f?.calls && f.avg != null && ['An answer takes', `${wait(f.avg)} on average${f.max ? `, ${wait(f.max)} at most` : ''}`],
    f?.calls && ['Errors', f.errors ? `${number(f.errors)} of ${number(f.calls)}, ${share(f.errors / f.calls)}` : 'None'],
    f?.calls && f.cached > 0 && ['Answered from memory', percent(f.cached)],
    row.cache > 0 && ['An answer is kept for', keep(row.cache)],
    one?.service && ['The service behind it', one.service],
  ].filter(Boolean)
  const asked = one?.params ?? []
  const some = words ? find([{ title: '', rows: row.parts.map((p) => ({ part: p, words: `${p.what} ${p.route} ${p.service}`.toLowerCase() })) }], words, 'all')[0]?.rows.map((r) => r.part) : null
  return (
    <div className="ag-detail">
      {(f?.calls > 0 || facts.length > 0) && (
        <div className="ag-detail-top" data-plain={!f?.calls || undefined}>
          {f?.calls > 0 && f.series.length > 0 && <Columns small at={shown.at} values={f.series} span={shown.span} rest={rest} label={`Calls of ${row.method} ${row.address}`} />}
          {facts.length > 0 && <dl className="ag-facts">{facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>}
        </div>
      )}
      {!shown?.minutes && row.shared && f?.calls > 0 && <p className="ag-note">Hours are counted for the address: all its methods together.</p>}
      {row.pages.length > FEW && (
        <>
          <h4>Pages that use it</h4>
          <p className="ag-meta">{row.pages.map((page) => <Page key={page} page={page} words={words} />)}</p>
        </>
      )}
      {asked.length > 0 && (
        <>
          <h4>What it wants to be told</h4>
          <ul className="ag-params">{asked.map((p) => <li key={p.name}><code>{p.name}</code><span>{[p.required && 'needed', p.helper, p.example != null && `such as ${typeof p.example === 'object' ? JSON.stringify(p.example) : p.example}`].filter(Boolean).join(', ') || p.type}</span></li>)}</ul>
        </>
      )}
      {!one && (
        <ul className="ag-parts">
          {(some ?? row.parts).map((p) => <li key={p.route}><p><Hits text={p.what} words={words} /></p><p><code><Hits text={p.route} words={words} /></code>{p.service && <span><Hits text={p.service} words={words} /></span>}{p.limit && <span>{p.limit}</span>}</p></li>)}
        </ul>
      )}
      {one && /^(GET|POST|PUT|PATCH|DELETE)$/.test(row.method) && row.who !== 'worker' && <Try method={row.method} part={one} />}
      {row.method === 'SOCKET' && <p className="ag-note">A line stays open (WebSocket). What travels over it isn't counted as calls, only that it was opened.</p>}
    </div>
  )
}
