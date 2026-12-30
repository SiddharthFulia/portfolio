<!-- Text that is drawn at random until one letter after the other is right. No packages needed. -->
<script setup>
import { ref, watchPostEffect } from 'vue'
import { startScramble } from './startScramble'

const props = defineProps({
  text: { type: String, default: 'Hello World!' },
  pace: { type: Number, default: 80 }, // ms
})

const letters = ref([...props.text])
const solved = ref(props.text.length)

// Starts once the page is there, and again when the text changes.
watchPostEffect((onCleanup) => {
  onCleanup(startScramble(props.text, props.pace, (drawn, right) => {
    letters.value = drawn
    solved.value = right
  }))
})
</script>

<template>
  <p class="text">
    <span class="spoken">{{ text }}</span>
    <span class="letters" :style="{ '--count': letters.length }" aria-hidden="true">
      <span v-for="(letter, i) in letters" :key="i" class="letter" :class="{ right: i < solved }">{{ letter }}</span>
    </span>
  </p>
</template>

<style scoped>
/* @include scramble/AnimatedText.module.css */
</style>
