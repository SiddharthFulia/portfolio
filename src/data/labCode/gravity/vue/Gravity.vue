<!-- Bodies that pull on each other. A click adds one more. No packages needed. -->
<script setup>
import { ref, watchEffect } from 'vue'
import { startGravity } from './startGravity'

const props = defineProps({
  pull: { type: Number, default: 500 }, // how strong gravity is
  most: { type: Number, default: 12 },  // bodies at the same time
})

const canvas = ref(null)
const paused = ref(false)
let sky

// Starts again when a setting changes. 'post' waits until the canvas is on the page.
watchEffect((onCleanup) => {
  sky = startGravity(canvas.value, { ...props })
  paused.value = sky.paused
  onCleanup(sky.stop)
}, { flush: 'post' })

function toggle() {
  sky.pause(!paused.value)
  paused.value = !paused.value
}
</script>

<template>
  <div class="gravity">
    <canvas ref="canvas">Bodies that pull on each other</canvas>
    <div class="buttons">
      <button type="button" @click="toggle">{{ paused ? 'Go on' : 'Pause' }}</button>
      <button type="button" @click="sky.restart()">Start again</button>
    </div>
  </div>
</template>

<style scoped>
/* @include core/Gravity.module.css */
</style>
