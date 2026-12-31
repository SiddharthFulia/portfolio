<!-- The light is out, and a torch follows the pointer or the finger. No packages needed. -->
<script setup>
import { onMounted, ref, watchEffect } from 'vue'
import { startTorch } from './startTorch'

const props = defineProps({
  radius: { type: Number, default: 190 },      // px of light
  lag: { type: Number, default: 90 },          // ms the light is behind the hand
  darkness: { type: Number, default: 1 },      // 0.8 lets you guess what is there
  color: { type: String, default: '#ffd08a' }, // of the bulb
})

const room = ref(null)
const out = ref(true)

onMounted(() => {
  // Again when the lag changes. What onCleanup gets runs before that, and at the end.
  watchEffect((onCleanup) => {
    onCleanup(startTorch(room.value, { lag: props.lag }).stop)
  })
  watchEffect((onCleanup) => {
    if (!out.value) return
    const onKey = (event) => { if (event.key === 'Escape') out.value = false }
    window.addEventListener('keydown', onKey)
    onCleanup(() => window.removeEventListener('keydown', onKey))
  })
})
</script>

<template>
  <div
    ref="room"
    class="room"
    :class="{ out }"
    :style="{ '--radius': `${radius}px`, '--darkness': darkness, '--color': color }"
  >
    <slot>
      <h2>Who turned off the light?</h2>
      <p>Look around. Escape or the button brings it back.</p>
    </slot>
    <button type="button" class="switch" @click="out = !out">{{ out ? 'Light on' : 'Light out' }}</button>
    <div class="dark" aria-hidden="true" />
  </div>
</template>

<style scoped>
/* @include core/Flashlight.module.css */
</style>
