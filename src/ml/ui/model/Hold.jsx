// What breaks inside stays inside: the rest of the page goes on. `of`: with something new
// to show (another run), it is tried again.
import { Component } from 'react'

export default class Hold extends Component {
  state = { lost: false }
  static getDerivedStateFromError() { return { lost: true } }
  componentDidCatch(e) { console.error('ml/model:', e) }
  componentDidUpdate(before) { if (this.state.lost && before.of !== this.props.of) this.setState({ lost: false }) }
  render() { return this.state.lost ? <p className="ml-small mlm-lost" role="status">This part could not be shown. Everything else on the page still works.</p> : this.props.children }
}
