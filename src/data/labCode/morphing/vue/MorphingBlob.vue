<!-- A soft blob behind frosted glass that leans towards the pointer. No packages needed. -->
<script setup>
defineProps({
  colors: { type: Array, default: () => ['#25e2f4', '#8c2bee', '#e830ab', '#0d7ff2'] },
  hues: { type: Number, default: 36 },    // seconds for a walk through all hues, 0 keeps the colours
  size: { type: Number, default: 300 },   // px
  seconds: { type: Number, default: 15 }, // one round through the six shapes
})

// Takes a colour apart and turns its hue. A filter with hue-rotate() would be shorter, but it
// makes green and yellow dark. For browsers from 2024 on.
const turning = (color) => `hsl(from ${color} calc(h + var(--hue)) s l)`

// The pointer only leaves a note where it is. The transition in the CSS does the leaning.
function lean({ currentTarget: stage, clientX, clientY }) {
  const { left, top, width, height } = stage.getBoundingClientRect()
  stage.style.setProperty('--x', (clientX - left) / width - 0.5)
  stage.style.setProperty('--y', (clientY - top) / height - 0.5)
}
</script>

<template>
  <div
    class="stage"
    :style="{
      '--colors': colors.join(', '),
      '--turning': colors.map(turning).join(', '),
      '--hues': `${hues}s`,
      '--size': `${size}px`,
      '--seconds': `${seconds}s`,
    }"
    aria-hidden="true"
    @pointermove="lean"
    @pointerdown="lean"
  >
    <div class="blob" />
    <div class="glass" />
  </div>
</template>

<style scoped>
/* @include core/MorphingBlob.module.css */
</style>
