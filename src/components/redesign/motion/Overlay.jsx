// A hand-made dialog that opens from the picture that was clicked and leaves
// softly. Wraps the fixed backdrop and adds no markup:
//
//   <Overlay><div className="fixed inset-0 …"><div>panel with the picture</div></div></Overlay>
//
// The panel starts as the clicked card picture and grows into place; while the
// large file loads, the card's picture stands in for it, so nothing jumps.
import { Children, Component, cloneElement } from 'react'
import { clickedJustNow, lastClick, play, still } from './play'
import { flyFrom } from './Result'

function standIn(img, from) {
  if (img.tagName !== 'IMG' || (img.complete && img.naturalWidth) || !from.src || !from.ratio) return
  const kept = img.getAttribute('style') || ''
  img.style.aspectRatio = String(from.ratio)
  img.style.background = `center / contain no-repeat url("${from.src}")`
  const done = () => img.setAttribute('style', kept)
  img.addEventListener('load', done, { once: true })
  img.addEventListener('error', done, { once: true })
}

export default class Overlay extends Component {
  host = null

  // The dialog may have a ref of its own; cloneElement would replace it.
  setHost = (el) => {
    if (el) this.host = el
    const { ref } = Children.only(this.props.children)
    if (typeof ref === 'function') ref(el)
    else if (ref) ref.current = el
  }

  componentDidMount() {
    const { host } = this
    if (!host || still()) return
    const panel = host.querySelector('[role="dialog"], [data-mo-panel]') || [...host.children].find((el) => el.tagName === 'DIV')
    if (!panel) { play(host, [{ opacity: 0 }, { opacity: 1 }], { duration: 200 }); return }
    const from = lastClick.picture
    const part = panel.querySelector('img, video')
    if (from && part && clickedJustNow()) {
      // The page darkens behind the picture while it travels, solid all the way.
      play(host, [{ backgroundColor: 'transparent' }, {}], { duration: 300, easing: 'ease-out' })
      standIn(part, from)
      flyFrom(panel, from, { part })
    } else {
      play(host, [{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: 'ease-out' })
      play(panel, [{ opacity: 0, translate: '0 20px', scale: 0.97 }, { opacity: 1, translate: '0 0', scale: 1 }], { duration: 320 })
    }
  }

  componentWillUnmount() {
    const { host } = this
    if (!host || still()) return
    const parent = host.parentElement
    const copy = host.cloneNode(true)
    copy.setAttribute('aria-hidden', 'true')
    copy.setAttribute('data-mo-ghost', '')
    copy.inert = true
    copy.style.pointerEvents = 'none'
    // After React has finished: only when the dialog is really gone.
    queueMicrotask(() => {
      if (host.isConnected || !parent?.isConnected) return
      parent.append(copy)
      const run = copy.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 170, easing: 'ease-in', fill: 'forwards' })
      run.onfinish = () => copy.remove()
      run.oncancel = () => copy.remove()
    })
  }

  render() {
    return cloneElement(Children.only(this.props.children), { ref: this.setHost })
  }
}
