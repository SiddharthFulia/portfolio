// One question to the System Oracle (POST /api/agents/system/stream) and its answer, piece by piece.
//
//   askOracle({ message, model, history, signal, onText }) -> { model, tokens, tables, queues, crons }
//
// The answer comes as events: `event: token`, `data: { "text": "…" }`, then a `context-summary` with what
// it has read. A server that answers in one piece, as plain JSON, is understood as well.
const BE_URL = import.meta.env.VITE_BE_URL || 'http://localhost:4001'

export function vaultHeaders() {
  try { const t = localStorage.getItem('sid-vault-token'); return t ? { Authorization: `Bearer ${t}` } : {} } catch { return {} }
}
/** What the server gives as its reason, or the number of its answer. */
export async function reasonOf(res) {
  try { const b = await res.json(); if (b?.message || b?.error) return b.message || b.error } catch { /* not JSON */ }
  return `Request failed: ${res.status}`
}
export const oracleUrl = (path) => `${BE_URL}/api/agents/system/${path}`

const typeOf = (said) => said.type || (said.delta ? 'token' : said.summary ? 'context-summary' : '')

export async function askOracle({ message, model, history, signal, onText }) {
  const res = await fetch(oracleUrl('stream'), {
    method: 'POST', signal, body: JSON.stringify({ message, model, history }),
    headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream', ...vaultHeaders() },
  })
  if (!res.ok || !res.body) throw new Error(await reasonOf(res))

  const reader = res.body.getReader(), decoder = new TextDecoder()
  let rest = '', summary = null, pieces = 0, events = false
  const take = (frame) => {
    const data = frame.split('\n').filter((l) => l.startsWith('data:')).map((l) => l.slice(5).trimStart()).join('\n')
    if (!data || data === '[DONE]') return
    events = true
    let said
    try { said = JSON.parse(data) } catch { said = { type: 'token', delta: data } } // plain words
    const type = /^event:\s*(\S+)/m.exec(frame)?.[1] || typeOf(said)
    if (type === 'error') throw new Error(said.error || said.message || 'The answer broke off.')
    if (type === 'token' || said.delta) { const text = said.delta || said.text || ''; if (text) { pieces += 1; onText(text) } }
    else if (type === 'context-summary' || type === 'summary') summary = said.summary || said
    else if (type === 'done' && said.summary) summary = said.summary
  }
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    rest += decoder.decode(value, { stream: true }).replace(/\r/g, '')
    for (let end = rest.indexOf('\n\n'); end >= 0; end = rest.indexOf('\n\n')) { const frame = rest.slice(0, end); rest = rest.slice(end + 2); take(frame) }
  }
  if (!events && rest.trim()) {
    let body
    try { body = JSON.parse(rest) } catch { throw new Error('The answer could not be read. Try again in a minute.') }
    const all = { ...body, ...body?.data }
    if (all.reply || all.content) onText(all.reply || all.content)
    summary = all.summary || summary
    pieces = all.tokens || pieces
  }
  return { model: summary?.model || model, tokens: summary?.tokensUsed || summary?.tokens || pieces || undefined, tables: summary?.tables || 0, queues: summary?.queues || 0, crons: summary?.crons || 0 }
}
