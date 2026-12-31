<!-- A net of drifting particles that opens around the pointer. No packages needed. -->
<script setup>
import { ref, watchEffect } from 'vue'
import { startNet } from './startNet'

const props = defineProps({
  count: { type: Number, default: 140 }, // particles
  reach: { type: Number, default: 130 }, // px, closer ones are joined by a line
  push: { type: Number, default: 120 },  // px around the pointer that stay empty
})

const canvas = ref(null)

// Starts again when a setting changes. 'post' waits until the canvas is on the page.
watchEffect((onCleanup) => {
  const net = startNet(canvas.value, { ...props })
  onCleanup(net.stop)
}, { flush: 'post' })
</script>

<template>
  <canvas ref="canvas" class="net" aria-hidden="true" />
</template>

<style scoped>
/* @include core/ParticleNet.module.css */
</style>
