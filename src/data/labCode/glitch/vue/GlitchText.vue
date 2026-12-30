<!-- A word on a broken screen: coloured ghosts, tears and static, drawn on a canvas. No packages needed. -->
<script setup>
import { ref, watchEffect } from 'vue'
import { startGlitch } from './startGlitch'

const props = defineProps({
  text: { type: String, default: 'GLITCH' },
  damage: { type: Number, default: 50 },                         // 0 is a clean text, 100 is full static
  size: { type: Number, default: 120 },                          // px, a long text shrinks to fit
  font: { type: String, default: 'Courier New, monospace' },
  color: { type: String, default: '#ffffff' },
  split: { type: Array, default: () => ['#ff0040', '#00ffff'] }, // the two ghosts, the first one glows too
  background: { type: String, default: '#0a0a0a' },
})

const canvas = ref(null)

// Starts again when a setting changes. 'post' waits until the canvas is on the page.
watchEffect((onCleanup) => {
  const glitch = startGlitch(canvas.value, { ...props })
  onCleanup(glitch.stop)
}, { flush: 'post' })
</script>

<template>
  <!-- What stands inside a canvas isn't shown, but screen readers find it. -->
  <canvas ref="canvas" class="glitch">{{ text }}</canvas>
</template>

<style scoped>
/* @include core/GlitchText.module.css */
</style>
