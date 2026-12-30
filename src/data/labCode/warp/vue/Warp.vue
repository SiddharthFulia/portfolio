<!-- Stars that stretch into light at the press of a button. No packages needed. -->
<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { startWarp } from './startWarp'

const props = defineProps({
  stars: { type: Number, default: 1000 },
  cruise: { type: Number, default: 4 }, // speed before the button is pressed
  warp: { type: Number, default: 50 },  // and after
})

const canvas = ref(null)
const engaged = ref(false)
let flight

onMounted(() => { flight = startWarp(canvas.value, props) })
onBeforeUnmount(() => flight.stop())
watch(engaged, (on) => flight.engage(on))
</script>

<template>
  <div class="warp">
    <canvas ref="canvas" />
    <button type="button" class="button" @click="engaged = !engaged">
      {{ engaged ? 'Drop out of warp' : 'Engage warp drive' }}
    </button>
  </div>
</template>

<style scoped>
/* @include core/Warp.module.css */
</style>
