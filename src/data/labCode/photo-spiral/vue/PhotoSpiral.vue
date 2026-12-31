<!-- Pictures on a spiral, seen from inside. It turns by itself, with the scroll and with a drag. No packages needed. -->
<script setup>
import { ref, watchEffect } from 'vue'
import { PICTURES } from './pictures'
import { startSpiral } from './startSpiral'

const props = defineProps({
  round: { type: Number, default: 14 },        // pictures in one turn
  speed: { type: Number, default: 1 },         // of its own slow movement, 0 is none
  light: { type: String, default: '#ffd9a0' }, // at the far end
})

const ROWS = 8 // of pictures, from the front into the light
const stage = ref(null)

// Starts again when a setting changes. 'post' waits until the pictures are on the page.
watchEffect((onCleanup) => {
  const { round, speed } = props
  const spiral = startSpiral(stage.value, { round, speed, repeat: PICTURES.length })
  onCleanup(spiral.stop)
}, { flush: 'post' })
</script>

<template>
  <div ref="stage" class="stage" :style="{ '--light': light }" aria-hidden="true">
    <div class="tube">
      <div v-for="i in round * ROWS" :key="i" :style="{ background: PICTURES[(i - 1) % PICTURES.length] }" />
    </div>
  </div>
</template>

<style scoped>
/* @include core/PhotoSpiral.module.css */
</style>
