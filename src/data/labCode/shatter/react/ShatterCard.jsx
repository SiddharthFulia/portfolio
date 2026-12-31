// A card of glass: it cracks where you press it and falls in pieces, and the next one stands behind it. No packages needed.
import { useState } from 'react'
import { shatter } from './shatter'
import styles from './ShatterCard.module.css'

// @include core/cards.js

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
    <button type="button" className={styles.card} style={{ background: card.look }} onClick={press}>
      <strong>{card.title}</strong>
      <span>{card.line}</span>
    </button>
  )
}
