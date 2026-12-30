'use client'

// Pictures and words that open as they come into view. No packages needed.
// The server sends the page as it is at the end. So use it below the first screen: what a visitor
// sees before the script has loaded would close again to open.
import { type ReactNode, useEffect, useRef } from 'react'
import { startReveal } from './startReveal'
import styles from './ScrollReveal.module.css'

type Props = {
  from?: 'bottom' | 'top' | 'left' | 'right' | 'middle' // the side pictures open from
  seconds?: number // for one of them
  gap?: number     // ms between two that arrive together
  zoom?: number    // how much too large a picture is at first
  children?: ReactNode
}

// `from` is for a picture that opens from a side of its own.
const Picture = ({ art, name, wide, from = '' }: { art: string; name: string; wide?: boolean; from?: string }) => (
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

export default function ScrollReveal({ from = 'bottom', seconds = 1.2, gap = 90, zoom = 1.25, children = <Gallery /> }: Props) {
  const page = useRef<HTMLDivElement>(null)

  useEffect(() => startReveal(page.current!, { from, seconds, gap, zoom }).stop, [from, seconds, gap, zoom])

  return <div ref={page} className={styles.page}>{children}</div>
}
