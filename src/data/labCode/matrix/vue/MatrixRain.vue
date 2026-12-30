<!-- Glyphs that fall like rain and fade behind themselves, on one canvas. No packages needed. -->
<script setup>
import { ref, watchEffect } from 'vue'
import { startMatrixRain } from './startMatrixRain'

const props = defineProps({
  color: { type: String, default: '#00ff41' }, // of the trails, the tips are white
  size: { type: Number, default: 14 },         // px, one glyph
  speed: { type: Number, default: 20 },        // rows a second
})

const canvas = ref(null)

// Starts again when a setting changes. 'post' waits until the canvas is on the page.
watchEffect((onCleanup) => {
  const rain = startMatrixRain(canvas.value, { ...props })
  onCleanup(rain.stop)
}, { flush: 'post' })
</script>

<template>
  <canvas ref="canvas" class="rain" aria-hidden="true" />
</template>

<style scoped>
/* @include core/MatrixRain.module.css */
</style>
