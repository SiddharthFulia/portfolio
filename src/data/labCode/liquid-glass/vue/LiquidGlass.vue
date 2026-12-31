<!-- A lens of glass that bends the page under it. Drag it, or use the arrow keys. No packages needed.
     It bends in Chrome, Edge and Opera. Firefox and Safari can't do that yet and show frosted glass. -->
<script setup>
import { onMounted, ref, watchEffect } from 'vue'
import { startGlass } from './startGlass'

const props = defineProps({
  width: { type: Number, default: 280 }, // px, of the lens
  height: { type: Number, default: 170 },
  zoom: { type: Number, default: 1.4 },  // how much larger things are in the middle
  rim: { type: Number, default: 45 },    // px over which that ends: less looks thicker
})

const lens = ref(null)

onMounted(() => {
  // Again when a setting changes. What onCleanup gets runs before that, and at the end.
  watchEffect((onCleanup) => {
    onCleanup(startGlass(lens.value, { zoom: props.zoom, rim: props.rim }).stop)
  })
})
</script>

<template>
  <div class="page" :style="{ '--width': `${width}px`, '--height': `${height}px` }">
    <slot>
      <h2>Glass bends what lies under it</h2>
      <p>Drag the lens, or move it with the arrow keys.</p>
    </slot>
    <button ref="lens" type="button" class="lens" aria-label="Glass lens, the arrow keys move it" />
  </div>
</template>

<style scoped>
/* @include core/LiquidGlass.module.css */
</style>
