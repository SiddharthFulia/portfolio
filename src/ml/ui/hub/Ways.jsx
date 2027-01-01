// Two short parts of the hub: five models for somebody who begins, and the way to own data.
import { Link } from 'react-router-dom'
import { ArrowRight, Cpu, Globe, Server } from 'lucide-react'
import { Button } from '../../../components/ui'
import { MODELS } from '../../list.js'

const FIRST = [['linear-regression', 'Predict a number'], ['logistic-regression', 'Choose between two'], ['decision-tree', 'Ask questions'], ['k-means', 'Find groups'], ['neural-network', 'Stack layers']]

export function Begin() {
  const list = FIRST.map(([slug, what]) => [MODELS.find((m) => m.slug === slug), what]).filter(([m]) => m)
  if (list.length < 3) return null
  return (
    <nav className="mlh-begin" aria-labelledby="begin-title">
      <p id="begin-title">New to this? This is a good order for the first {['three', 'four', 'five'][list.length - 3]}.</p>
      <ol>{list.map(([m, what]) => <li key={m.slug}><Link to={`/ml/${m.slug}`}><b>{what}</b><span>{m.title}</span></Link></li>)}</ol>
    </nav>
  )
}

const PLACES = [
  [Globe, 'This browser', 'While you train here, your rows stay on this device. Files of several gigabytes are read piece by piece.'],
  [Server, 'The server', 'Goes on when you close the page. You find the run again later.'],
  [Cpu, 'An RTX 5090', 'PyTorch on a graphics card, with its temperature and memory on show.'],
]
export function Own() {
  return (
    <section className="ml-part" aria-labelledby="own-title">
      <div className="ml-panel mlh-own">
        <div>
          <h2 id="own-title" className="text-h2">Now with your <span className="serif-accent text-grad">data</span></h2>
          <p className="ml-lead">Drop a file or paste cells from a spreadsheet. Choose the column to predict, press Train, and see how good the model is on rows it has never seen.</p>
          <Link to="/ml/studio" tabIndex={-1}><Button variant="primary" size="large" className="!min-h-[48px]" icon={<ArrowRight size={18} />} iconPlacement="end">Open the studio</Button></Link>
        </div>
        <ul>{PLACES.map(([Icon, name, say]) => <li key={name}><Icon size={22} strokeWidth={1.6} aria-hidden /><b>{name}</b><span>{say}</span></li>)}</ul>
      </div>
    </section>
  )
}
