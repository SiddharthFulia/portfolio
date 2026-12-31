<!-- A card of glass: it cracks where you press it and falls in pieces, and the next one stands behind it. Svelte 5, no packages needed. -->
<script>
  import { shatter } from './shatter'

  // @include core/cards.js

  let {
    cracks = 10,    // that run from the hit to the edges
    gravity = 2600, // px a second, every second
    spin = 160,     // degrees a second
    cards = CARDS,
  } = $props()

  let at = $state(0)
  const card = $derived(cards[at % cards.length])

  // The pieces are copies of the card as it is now, so the next one can take its place at once.
  function press(event) {
    shatter(event.currentTarget, event, { cracks, gravity, spin })
    at += 1
  }
</script>

<button type="button" class="card" style:background={card.look} onclick={press}>
  <strong>{card.title}</strong>
  <span>{card.line}</span>
</button>

<style>
  /* @include core/ShatterCard.module.css */
</style>
