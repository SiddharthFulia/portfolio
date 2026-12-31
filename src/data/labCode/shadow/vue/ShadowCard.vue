<!-- A card with a stack of shadows. No packages needed. The shadows are the first line of the style. -->
<script setup>
defineProps({
  shadows: Array, // for one card that needs others than the rest: a string for each layer
})
</script>

<template>
  <div class="card" :style="shadows && { '--shadows': shadows.join(', ') }"><slot>Any content</slot></div>
</template>

<style scoped>
/* @include core/ShadowCard.module.css */
</style>
