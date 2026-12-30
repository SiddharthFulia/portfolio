<!-- Northern lights over a dark ridge, painted with CSS alone. No packages needed.
     What you put inside stands in front of the sky. -->
<script setup>
defineProps({
  brightness: { type: Number, default: 1 }, // 0.5 is faint, 1.5 is a storm
  pace: { type: Number, default: 1 },       // 2 is twice as fast
})
</script>

<template>
  <div class="sky" :style="{ '--brightness': brightness, '--pace': pace }">
    <div class="stars" />
    <div class="lights"><i v-for="band in 5" :key="band" /></div>
    <div class="ridge" />
    <div class="content"><slot /></div>
  </div>
</template>

<style scoped>
/* @include core/Aurora.module.css */
</style>
