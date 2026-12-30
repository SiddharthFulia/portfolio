<!-- A neon sign that lights up letter by letter and flickers now and then. No packages needed. -->
<script setup>
import { computed } from 'vue'

const props = defineProps({
  text: { type: String, default: 'Full-Stack AI' },
  subtext: { type: String, default: 'Engineer' },
  color: { type: String, default: '#00ffff' },
  subcolor: { type: String, default: '#ff32a0' },
  glow: { type: Number, default: 1 },    // 0.5 is faint, 2 floods the wall
  flicker: { type: Number, default: 4 }, // seconds from one flicker to the next
})

// after: how many letters light up before this line does
const lines = computed(() => [
  { words: props.text, after: 0 },
  { words: props.subtext, after: props.text.length, sub: true },
])
</script>

<template>
  <div class="wall" :style="{ '--color': color, '--subcolor': subcolor, '--glow': glow, '--flicker': `${flicker}s` }">
    <p v-for="({ words, after, sub }, n) in lines" :key="n" class="line" :class="{ sub }">
      <span class="spoken">{{ words }}</span>
      <span aria-hidden="true">
        <span v-for="(letter, i) in [...words]" :key="i" class="letter" :style="{ '--i': after + i }">{{ letter }}</span>
      </span>
    </p>
  </div>
</template>

<style scoped>
/* @include core/Neon.module.css */
</style>
