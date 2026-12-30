<!-- A foil trading card that tilts and shines under the pointer. No packages needed. -->
<script setup>
import { ref } from 'vue'

defineProps({
  title: { type: String, default: 'Night Owl' },
  kind: { type: String, default: 'Keeper of the late hours' },
  stats: {
    type: Array,
    default: () => [
      { name: 'Focus', value: 97 },
      { name: 'Night sight', value: 94 },
      { name: 'Hearing', value: 89 },
      { name: 'Patience', value: 92 },
      { name: 'Small talk', value: 41 },
    ],
  },
})

// Where the pointer is on the card, or null. The CSS makes the tilt, the foil and the light of it.
const at = ref(null)

function move({ currentTarget, clientX, clientY }) {
  const { left, top, width, height } = currentTarget.getBoundingClientRect()
  at.value = { '--x': (clientX - left) / width, '--y': (clientY - top) / height }
}
</script>

<template>
  <div
    class="holder"
    :class="{ held: at }"
    :style="at"
    @pointerdown="move"
    @pointermove="move"
    @pointerleave="at = null"
  >
    <article class="card">
      <p class="top"><span>Legendary</span> <span>1 of 1</span></p>
      <div class="seal" aria-hidden="true">{{ title[0] }}</div>
      <h2 class="title">{{ title }}</h2>
      <p class="kind">{{ kind }}</p>
      <dl class="stats">
        <div v-for="({ name, value }, i) in stats" :key="name" :style="{ '--value': value, '--i': i }">
          <dt>{{ name }}</dt>
          <dd>{{ value }}</dd>
        </div>
      </dl>
    </article>
  </div>
</template>

<style scoped>
/* @include core/HoloCard.module.css */
</style>
