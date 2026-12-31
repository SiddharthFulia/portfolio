<!-- Animated text, cut into letters. The movement is in the CSS. No packages needed.
     To play it again give it another key: <AnimatedText :key="turn" /> -->
<script setup>
import { computed } from 'vue'

const props = defineProps({
  text: { type: String, default: 'Hello World!' },
  pace: { type: Number, default: 80 }, // ms
})

const letters = computed(() => [...props.text])
</script>

<template>
  <p class="text" :style="{ '--pace': `${pace}ms` }">
    <span class="spoken">{{ text }}</span>
    <span class="letters" :style="{ '--count': letters.length }" aria-hidden="true">
      <span v-for="(letter, i) in letters" :key="i" class="letter" :style="{ '--i': i }">{{ letter }}</span>
    </span>
  </p>
</template>

<style scoped>
/* @include {effect}/AnimatedText.module.css */
</style>
