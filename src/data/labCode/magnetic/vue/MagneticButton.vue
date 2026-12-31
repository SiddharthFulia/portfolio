<!-- A button that leans towards the pointer, in a field of needles that point at it. No packages needed. -->
<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { startMagnet } from './startMagnet'

const props = defineProps({
  reach: { type: Number, default: 190 }, // px around the button where it starts to lean
  pull: { type: Number, default: 0.35 }, // 0 to 1, how far it goes along
  gap: { type: Number, default: 34 },    // px between two needles
})
const emit = defineEmits(['press'])

const stage = ref(null)
const near = ref(false)
let magnet

onMounted(() => {
  magnet = startMagnet(stage.value, { ...props, onNear: (is) => { near.value = is } })
})
onBeforeUnmount(() => magnet.stop())

function press() {
  magnet.ripple()
  emit('press')
}
</script>

<template>
  <div ref="stage" class="stage">
    <canvas aria-hidden="true" />
    <div class="frame" :class="{ near }">
      <button type="button" class="button" @click="press"><slot>Come closer</slot></button>
    </div>
  </div>
</template>

<style scoped>
/* @include core/MagneticButton.module.css */
</style>
