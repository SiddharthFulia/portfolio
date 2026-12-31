'use client'

// A card of glass: it cracks where you press it and falls in pieces, and the next one stands behind it. No packages needed.
import { type MouseEvent, useState } from 'react'
import { shatter } from './shatter'
import styles from './ShatterCard.module.css'

type Props = {
  cracks?: number  // that run from the hit to the edges
  gravity?: number // px a second, every second
  spin?: number    // degrees a second
  cards?: typeof CARDS
}

// @include core/cards.js

export default function ShatterCard({ cracks = 10, gravity = 2600, spin = 160, cards = CARDS }: Props) {
  const [at, setAt] = useState(0)
  const card = cards[at % cards.length]

  // The pieces are copies of the card as it is now, so the next one can take its place at once.
  const press = (event: MouseEvent<HTMLButtonElement>) => {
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
