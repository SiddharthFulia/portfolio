<!-- A field of glowing particles that you pull, push, spawn or trail with the pointer. No packages needed. -->
<script setup>
import { ref, watchEffect } from 'vue'
import { startParticles } from './startParticles'

const props = defineProps({
  mode: { type: String, default: 'attract' }, // what a press does: attract, repel, spawn or trail
  colors: { type: Array, default: () => ['#00ffff', '#ff00ff', '#ffff00', '#00ff00', '#ff6600'] },
  limit: { type: Number, default: 800 },      // particles at most
  size: { type: Number, default: 3 },         // px
  gravity: { type: Number, default: 50 },     // 0 to 200
  lines: { type: Boolean, default: false },   // between particles that are close
})

const canvas = ref(null)

// Starts again when a setting changes. 'post' waits until the canvas is on the page.
watchEffect((onCleanup) => {
  const field = startParticles(canvas.value, { ...props })
  onCleanup(field.stop)
}, { flush: 'post' })
</script>

<template>
  <canvas ref="canvas" class="field" aria-hidden="true" />
</template>

<style scoped>
/* @include core/ParticleField.module.css */
</style>
