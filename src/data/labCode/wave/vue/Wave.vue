<!-- Layers of glowing waves, drawn on one canvas. No packages needed. -->
<script setup>
import { ref, watchEffect } from 'vue'
import { startWave } from './startWave'

const props = defineProps({
  shape: { type: String, default: 'sine' }, // sine, triangle, square or sawtooth
  amplitude: { type: Number, default: 90 }, // px from the middle to the top
  frequency: { type: Number, default: 2 },  // more is narrower waves
  speed: { type: Number, default: 1.5 },
  layers: { type: Number, default: 3 },     // up to 5
  color: { type: String, default: '#22d3ee' },
  background: { type: String, default: '#0a0a1a' },
  grid: { type: Boolean, default: true },
})

const canvas = ref(null)

// Starts again when a setting changes. 'post' waits until the canvas is on the page.
watchEffect((onCleanup) => {
  const wave = startWave(canvas.value, { ...props })
  onCleanup(wave.stop)
}, { flush: 'post' })
</script>

<template>
  <canvas ref="canvas" class="wave" aria-hidden="true" />
</template>

<style scoped>
/* @include core/Wave.module.css */
</style>
