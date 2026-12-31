<!-- Pictures and words that open as they come into view. No packages needed. -->
<script setup>
import { onMounted, ref, watchEffect } from 'vue'
import { startReveal } from './startReveal'

const props = defineProps({
  from: { type: String, default: 'bottom' }, // the side pictures open from: bottom, top, left, right or middle
  seconds: { type: Number, default: 1.2 },   // for one of them
  gap: { type: Number, default: 90 },        // ms between two that arrive together
  zoom: { type: Number, default: 1.25 },     // how much too large a picture is at first
})

const page = ref(null)

onMounted(() => {
  // Again when a setting changes. What onCleanup gets runs before that, and at the end.
  watchEffect((onCleanup) => {
    onCleanup(startReveal(page.value, { ...props }).stop)
  })
})
</script>

<template>
  <div ref="page" class="page">
    <slot>
      <h2 data-reveal="words">Scroll on</h2>
      <div data-reveal data-wide class="picture"><div role="img" aria-label="Evening dunes" data-art="dunes" /></div>
      <div data-reveal class="picture"><div role="img" aria-label="Snowy peaks" data-art="peaks" /></div>
      <div data-reveal class="picture"><div role="img" aria-label="Green hills" data-art="hills" /></div>
      <div data-reveal class="picture"><div role="img" aria-label="Night sea" data-art="sea" /></div>
      <h2 data-reveal="words">It opens as you arrive</h2>
      <div data-reveal="middle" data-wide class="picture"><div role="img" aria-label="Night sea" data-art="sea" /></div>
    </slot>
  </div>
</template>

<style scoped>
/* @include core/ScrollReveal.module.css */
</style>
