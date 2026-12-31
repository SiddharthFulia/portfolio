<!-- A sheet of silk that hangs from its top edge, sways and gives way to the pointer. No packages needed. -->
<script setup>
import { ref, watchEffect } from 'vue'
import { startSilk } from './startSilk'

const props = defineProps({
  color: { type: String, default: '#2b2536' },                   // of the cloth
  shine: { type: Array, default: () => ['#ffe6c4', '#c04bff'] }, // a light from the left and one from the right
  fold: { type: Number, default: 110 },                          // px, how wide a fold is
  wind: { type: Number, default: 1 },                            // 0 is still air
})

const canvas = ref(null)

// Starts again when a setting changes. 'post' waits until the canvas is on the page.
watchEffect((onCleanup) => {
  const cloth = startSilk(canvas.value, { ...props })
  onCleanup(cloth.stop)
}, { flush: 'post' })
</script>

<template>
  <canvas ref="canvas" class="silk" aria-hidden="true" />
</template>

<style scoped>
/* @include core/Silk.module.css */
</style>
