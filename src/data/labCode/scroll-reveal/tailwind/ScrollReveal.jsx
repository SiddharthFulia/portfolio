// Pictures and words that open as they come into view. Needs Tailwind CSS 3.4 or 4.
import { useLayoutEffect, useRef } from 'react'
import { startReveal } from './startReveal'

const PAGE = 'grid grid-cols-3 gap-[clamp(10px,2vw,20px)] rounded-2xl bg-[#0d0d14] p-[clamp(20px,5vw,56px)] text-[#f4f1ea]'
const TITLE = 'col-span-full mb-2 mt-[clamp(20px,5vw,48px)] text-[clamp(34px,7vw,68px)] font-bold leading-[1.1]'
const PICTURE = 'overflow-hidden rounded-[14px] [&>*]:block [&>*]:h-full [&>*]:w-full [&>*]:object-cover'

// Drawn pictures, to have something to open. Put your own <img> in their place.
const ART = {
  dunes: `
    radial-gradient(75% 52% at 12% 108%, #6b2417 99%, transparent),
    radial-gradient(80% 58% at 92% 112%, #a8451f 99%, transparent),
    radial-gradient(95% 58% at 48% 106%, #dd7f3c 99%, transparent),
    radial-gradient(circle at 68% 34%, #fff4cf 8%, #ffe2a466 8.5% 14%, transparent 14.5%),
    linear-gradient(#f0567a, #ffb27a 75%)
  `,
  peaks: `
    conic-gradient(from 138deg at 64% 24%, #6472a8 42deg, #f3f5ff 0 86deg, transparent 0),
    conic-gradient(from 132deg at 20% 48%, #4b578c 48deg, #c3cbea 0 96deg, transparent 0),
    linear-gradient(#4338ca, #f0a6e8)
  `,
  hills: `
    radial-gradient(90% 40% at 10% 104%, #14532d 99%, transparent),
    radial-gradient(90% 52% at 100% 106%, #1f8a4c 99%, transparent),
    radial-gradient(120% 56% at 30% 104%, #7bd389 99%, transparent),
    linear-gradient(#38a3e0, #d9f3ff 70%)
  `,
  sea: `
    radial-gradient(circle at 50% 26%, #fbf6df 9%, #fbf6df2e 9.5% 17%, transparent 17.5%),
    repeating-linear-gradient(#ffffff1f 0 2px, transparent 2px 13px) 0 100% / 100% 42% no-repeat,
    linear-gradient(#0a1748, #2a5bb0 58%, #0d2c66 58%, #061234)
  `,
}

// `from` is for a picture that opens from a side of its own. On a phone the wide
// ones stay tall, or the whole page would fit on the screen.
const Picture = ({ art, name, wide, from = '' }) => (
  <div data-reveal={from} className={`${PICTURE} aspect-[4/5] ${wide ? 'col-span-full sm:aspect-video' : ''}`}>
    <div role="img" aria-label={name} style={{ background: ART[art] }} />
  </div>
)

const Gallery = () => (
  <>
    <h2 data-reveal="words" className={TITLE}>Scroll on</h2>
    <Picture art="dunes" name="Evening dunes" wide />
    <Picture art="peaks" name="Snowy peaks" />
    <Picture art="hills" name="Green hills" />
    <Picture art="sea" name="Night sea" />
    <h2 data-reveal="words" className={TITLE}>It opens as you arrive</h2>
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

  return <div ref={page} className={PAGE}>{children}</div>
}
