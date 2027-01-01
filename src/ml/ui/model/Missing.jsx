// An address under /ml that no model has: the search of the hub, and the names that come nearest.
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Input } from 'antd'
import { Search } from 'lucide-react'
import { Button } from '../../../components/ui'
import { followText } from '../../../components/effects/follow-text'
import { MODELS } from '../../list.js'

/** How many letters have to change to get from a to b. */
function apart(a, b) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) { const next = [i]; for (let j = 1; j <= b.length; j++) next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (a[i - 1] !== b[j - 1])); row = next }
  return row[b.length]
}
const EMPTY = new Set(['a', 'an', 'and', 'for', 'in', 'method', 'model', 'of', 'or', 'the', 'to', 'with'])
const plain = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
export function nearest(slug, models = MODELS, many = 3) {
  const said = plain(slug), parts = said.split(' ').filter((p) => p && !EMPTY.has(p))
  const far = (m) => Math.min(...[m.slug, m.title, ...m.also].map(plain).map((name) => {
    const met = name.split(' ').filter((n) => parts.some((p) => n === p || p.length > 2 && n.length > 2 && (n.startsWith(p) || p.startsWith(n)))).length
    return apart(said, name) / Math.max(said.length, name.length) - 0.35 * met
  }))
  return models.map((m) => [m, far(m)]).filter(([, d]) => d < 0.6).sort((a, b) => a[1] - b[1]).slice(0, many).map(([m]) => m)
}

export default function Missing({ slug }) {
  const [words, setWords] = useState(''), go = useNavigate(), near = nearest(slug)
  return (
    <div className="ml-wrap mlm-missing">
      <h1 ref={followText} className="text-title">There is no model <span className="serif-accent text-grad">here</span></h1>
      <p className="ml-lead">{slug.length > 40 ? 'No model has this address' : <>No model has the address <code>{slug}</code></>}. {near.length ? 'Did you mean one of these?' : 'Search for it, or look through all of them.'}</p>
      {near.length > 0 && <ul className="mlm-near">{near.map((m) => <li key={m.slug}><Link to={`/ml/${m.slug}`} className="ml-card"><b className="text-h3">{m.title}</b><span>{m.about}</span></Link></li>)}</ul>}
      <form role="search" onSubmit={(e) => { e.preventDefault(); go(words.trim() ? `/ml?q=${encodeURIComponent(words.trim())}` : '/ml') }}>
        <Input size="large" aria-label="Search the models" placeholder="Search the models" prefix={<Search size={17} aria-hidden />} value={words} onChange={(e) => setWords(e.target.value)} />
        <Button size="large" htmlType="submit">Search</Button>
      </form>
      <p><Link className="ml-link" to="/ml">All models</Link></p>
    </div>
  )
}
