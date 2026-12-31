<!-- A card of glass: it cracks where you press it and falls in pieces, and the next one stands behind it. No packages needed. -->
<script>
// @include core/cards.js
</script>

<script setup>
import { computed, ref } from 'vue'
import { shatter } from './shatter'

const props = defineProps({
  cracks: { type: Number, default: 10 },    // that run from the hit to the edges
  gravity: { type: Number, default: 2600 }, // px a second, every second
  spin: { type: Number, default: 160 },     // degrees a second
  cards: { type: Array, default: () => CARDS },
})

const at = ref(0)
const card = computed(() => props.cards[at.value % props.cards.length])

// The pieces are copies of the card as it is now, so the next one can take its place at once.
function press(event) {
  shatter(event.currentTarget, event, props)
  at.value += 1
}
</script>

<template>
  <button type="button" class="card" :style="{ background: card.look }" @click="press">
    <strong>{{ card.title }}</strong>
    <span>{{ card.line }}</span>
  </button>
</template>

<style scoped>
/* @include core/ShatterCard.module.css */
</style>
