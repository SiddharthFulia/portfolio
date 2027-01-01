import React, { useMemo, useState } from 'react'
import { createRoot } from 'react-dom/client'
import '../../../src/index.css'
import '../../../src/styles/tokens.css'
import '../../../src/styles/luxe.css'
import { Curves, Player, Stage, View } from '../../../src/ml/stage'
import { DEMOS } from './demos.js'

const ask = new URLSearchParams(location.search)
const which = ask.get('demo')?.split(',') ?? Object.keys(DEMOS)

function One({ name }) {
  const demo = useMemo(() => DEMOS[name](name === 'kmeans' && ask.get('n') ? { n: Number(ask.get('n')) } : {}), [name]), run = useMemo(() => new Player(demo.frames), [demo])
  window.runs = { ...window.runs, [name]: run }
  const stage = <Stage run={ask.get('auto') === '0' ? run : demo.frames} views={(ask.get('views')?.split(',') ?? demo.views).map((id, i) => (ask.get('long') && i ? { id, title: ['', 'Loss and accuracy', 'The network with its weights', 'Weights of the output layer'][i] } : id))} phases={demo.phases} math={demo.math} names={demo.names} fill={!!ask.get('fill')} label={name} />
  return (
    <section style={{ marginBottom: 40 }}>
      <h2 style={{ marginBottom: 12, fontWeight: 600 }}>{name}</h2>
      {ask.get('fill') ? <div style={{ height: Number(ask.get('fill')) }}>{stage}</div> : stage}
    </section>
  )
}
function Small() {
  const demo = useMemo(() => DEMOS.network(), []), [at, setAt] = useState(40)
  return (
    <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>
      <div style={{ height: 180 }}><View id="plane" frames={demo.frames} at={at} small bare /></div>
      <div style={{ height: 180 }}><Curves frames={demo.frames} at={at} small /></div>
      <div style={{ height: 180 }}><Curves frames={demo.frames} at={at} names={demo.names} onSeek={setAt} /></div>
      <div style={{ height: 180 }}><View id="bars:out" frames={demo.frames} at={at} small /></div>
      <button type="button" onClick={() => setAt((at + 13) % demo.frames.length)}>next</button>
    </section>
  )
}
// For scripts/ml/test-stage.mjs: draws whatever it is told to.
function Told() {
  const [what, set] = useState(null)
  window.tell = set; window.Player = Player
  if (!what) return null
  return what.frames !== undefined && !what.id
    ? <Stage key={what.key} run={what.frames} views={what.views} phases={what.phases} math={what.math} names={what.names} auto={false} />
    : <div key={what.key} style={{ height: what.high ?? undefined }}><View id={what.id} view={what.view} frames={what.frames} at={what.at} names={what.names} high={what.high ? 'fill' : 'auto'} head small={what.small} glide={what.glide ?? 60} onMove={what.move ? () => {} : undefined} options={what.options} /></div>
}
createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <main style={{ maxWidth: Number(ask.get('wide') ?? 1248), margin: '0 auto', padding: Number(ask.get('pad') ?? 16), background: 'rgb(var(--bg-c))', color: 'rgb(var(--ink-1-c))' }}>
      {which.filter((d) => DEMOS[d]).map((d) => <One key={d} name={d} />)}
      {which.includes('small') && <Small />}
      {which.includes('told') && <Told />}
    </main>
  </React.StrictMode>,
)
