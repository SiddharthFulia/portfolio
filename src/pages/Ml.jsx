// /ml, the hub of the machine learning section: something that learns while one looks,
// every model by family, and the way to train on own data.
import Hero from '../ml/ui/hub/Hero'
import Shelf from '../ml/ui/hub/Shelf'
import { Begin, Own } from '../ml/ui/hub/Ways'
import { MODELS } from '../ml/list.js'
import '../styles/bench.css'
import '../ml/ui/ml.css'
import '../ml/ui/hub/hub.css'

export default function Ml() {
  return (
    <div className="ml bench" style={{ paddingTop: 'var(--nav-bottom)', paddingBottom: 'var(--ml-gap)' }}>
      <div className="ml-wrap">
        <Hero count={MODELS.length} />
        <Begin />
        <Shelf />
        <Own />
      </div>
    </div>
  )
}
