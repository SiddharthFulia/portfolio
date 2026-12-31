<!-- A box with a gradient that wanders slowly behind its content, or stands still. No packages needed. -->
<script setup>
defineProps({
  moving: { type: Boolean, default: true },
})
</script>

<template>
  <div class="box" :class="{ moving }"><slot>Any content</slot></div>
</template>

<style scoped>
/* @include core/GradientBackground.module.css */
</style>
