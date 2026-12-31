<!-- A cube that turns by itself. Drag it and it spins on for a while. No packages needed. -->
<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { startCube } from './startCube'

const props = defineProps({
  // front, back, right, left, top, bottom
  faces: {
    type: Array,
    default: () => [
      { name: 'React', from: '#0d9488', to: '#06b6d4' },
      { name: 'Node.js', from: '#16a34a', to: '#4ade80' },
      { name: 'Python', from: '#ca8a04', to: '#facc15' },
      { name: 'MongoDB', from: '#15803d', to: '#22c55e' },
      { name: 'Next.js', from: '#6366f1', to: '#a78bfa' },
      { name: 'Docker', from: '#0369a1', to: '#38bdf8' },
    ],
  },
  speed: { type: Number, default: 18 }, // degrees a second
})

const scene = ref(null)
let cube

onMounted(() => { cube = startCube(scene.value, { speed: props.speed }) })
onBeforeUnmount(() => cube.stop())
</script>

<template>
  <div ref="scene" class="scene">
    <div class="cube">
      <div v-for="{ name, from, to } in faces" :key="name" class="face" :style="{ '--from': from, '--to': to }">{{ name }}</div>
    </div>
  </div>
</template>

<style scoped>
/* @include core/Cube.module.css */
</style>
