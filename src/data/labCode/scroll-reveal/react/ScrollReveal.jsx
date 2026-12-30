// Pictures and words that open as they come into view. No packages needed.
import { useLayoutEffect, useRef } from 'react'
import { startReveal } from './startReveal'
import styles from './ScrollReveal.module.css'

// `from` is for a picture that opens from a side of its own.
const Picture = ({ art, name, wide, from = '' }) => (
  <div data-reveal={from} data-wide={wide} className={styles.picture}>
    <div role="img" aria-label={name} data-art={art} />
  </div>
)

const Gallery = () => (
  <>
    <h2 data-reveal="words">Scroll on</h2>
    <Picture art="dunes" name="Evening dunes" wide />
    <Picture art="peaks" name="Snowy peaks" />
    <Picture art="hills" name="Green hills" />
    <Picture art="sea" name="Night sea" />
    <h2 data-reveal="words">It opens as you arrive</h2>
    <Picture art="sea" name="Night sea" wide from="middle" />
  </>
)

export default function ScrollReveal({
  from = 'bottom', // the side pictures open from: bottom, top, left, right or middle
  seconds = 1.2,   // for one of them
  gap = 90,        // ms between two that arrive together
  zoom = 1.25,     // how much too large a picture is at first
  children = <Gallery />,
}) {
  const page = useRef(null)

  // Before the first paint, or what is on screen at the start would blink.
  useLayoutEffect(() => startReveal(page.current, { from, seconds, gap, zoom }).stop, [from, seconds, gap, zoom])

  return <div ref={page} className={styles.page}>{children}</div>
}
