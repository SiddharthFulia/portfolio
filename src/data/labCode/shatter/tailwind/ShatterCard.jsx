// A card of glass: it cracks where you press it and falls in pieces, and the next one stands behind it. Needs Tailwind CSS 3.4 or 4.
import { useState } from 'react'
import { shatter } from './shatter'

// @include core/cards.js

const CARD = [
  'flex aspect-[3/4] w-full max-w-80 cursor-pointer flex-col justify-end gap-1 rounded-[20px] p-6 text-left text-white',
  'focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-4 focus-visible:outline-amber-400',
].join(' ')

export default function ShatterCard({
  cracks = 10,    // that run from the hit to the edges
  gravity = 2600, // px a second, every second
  spin = 160,     // degrees a second
  cards = CARDS,
}) {
  const [at, setAt] = useState(0)
  const card = cards[at % cards.length]

  // The pieces are copies of the card as it is now, so the next one can take its place at once.
  const press = (event) => {
    shatter(event.currentTarget, event, { cracks, gravity, spin })
    setAt(at + 1)
  }

  return (
    <button type="button" className={CARD} style={{ background: card.look }} onClick={press}>
      <strong className="text-[32px] leading-[1.1]">{card.title}</strong>
      <span>{card.line}</span>
    </button>
  )
}
