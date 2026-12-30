<!-- Eight planets around the sun, in three.js. Drag to look around. Needs three 0.180 or newer: npm install three -->
<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { startSolarSystem } from './startSolarSystem'

const box = ref(null)
let system

onMounted(() => { system = startSolarSystem(box.value) })
onBeforeUnmount(() => system.stop())
</script>

<template>
  <div class="solar">
    <div ref="box" class="space" role="img" aria-label="The solar system" />
    <div class="buttons">
      <button type="button" aria-label="Zoom out" @click="system.zoom(1 / 1.3)">−</button>
      <button type="button" aria-label="Zoom in" @click="system.zoom(1.3)">+</button>
    </div>
  </div>
</template>

<style scoped>
/* @include core/SolarSystem.module.css */
</style>
