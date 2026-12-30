<!-- The Mandelbrot set. A click falls into it, a drag moves it. No packages needed. -->
<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { startMandelbrot } from './startMandelbrot'

const canvas = ref(null)
let fractal

onMounted(() => { fractal = startMandelbrot(canvas.value) })
onBeforeUnmount(() => fractal.stop())
</script>

<template>
  <div class="fractal">
    <canvas ref="canvas">The Mandelbrot set</canvas>
    <div class="buttons">
      <button type="button" @click="fractal.closer()">Zoom in</button>
      <button type="button" @click="fractal.back()">Zoom out</button>
      <button type="button" @click="fractal.home()">Start again</button>
    </div>
  </div>
</template>

<style scoped>
/* @include core/Mandelbrot.module.css */
</style>
