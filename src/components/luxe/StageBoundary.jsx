import { Component } from 'react'
import { CHUNK_RE } from '../../App'
import { Button } from '../ui'

// A 3D scene that can't be loaded leaves a sentence and a button on its stage
// instead of taking the page down. `onAgain` runs before the next try, to forget
// the failure where a loader remembers it.
export default class StageBoundary extends Component {
  state = { error: null }
  static getDerivedStateFromError(error) { return { error } }
  componentDidCatch(error) { console.error('[StageBoundary]', error) }
  again = () => { this.props.onAgain?.(); this.setState({ error: null }) }

  render() {
    const { error } = this.state
    if (!error) return this.props.children
    if (CHUNK_RE.test(String(error?.message || error))) throw error // an older page: the route boundary reloads it
    return (
      <div role="alert" className="mo-rise absolute inset-0 grid place-items-center bg-[#0a0a0e] px-6 text-center text-[#f4f4f6]">
        <div className="max-w-sm">
          <p className="text-[20px] font-bold">This scene did not load</p>
          <p className="mt-2 text-[16px] leading-relaxed text-[#c9c9d2]">Its file could not be fetched just now. It is mostly back within a minute.</p>
          <Button variant="ghost" className="on-stage mt-5" onClick={this.again}>Try again</Button>
        </div>
      </div>
    )
  }
}
