<!-- A row of badges that never stops. Hovering holds it. No packages needed. -->
<script setup>
defineProps({
  badges: {
    type: Array,
    default: () => [
      { name: 'React', color: '#61dafb' },
      { name: 'Next.js', color: '#ffffff' },
      { name: 'Node.js', color: '#68a063' },
      { name: 'Python', color: '#3776ab' },
      { name: 'TypeScript', color: '#3178c6' },
      { name: 'MongoDB', color: '#47a248' },
      { name: 'PostgreSQL', color: '#4169e1' },
    ],
  },
  seconds: { type: Number, default: 30 }, // one full round
  gap: { type: Number, default: 16 },     // px between two badges
  reverse: { type: Boolean, default: false },
})
</script>

<template>
  <div class="marquee" :style="{ '--seconds': `${seconds}s`, '--gap': `${gap}px` }">
    <div class="track" :class="{ reverse }">
      <ul v-for="copy in 2" :key="copy" class="list" :aria-hidden="copy === 2">
        <li v-for="{ name, color } in badges" :key="name" class="badge" :style="{ '--color': color }">{{ name }}</li>
      </ul>
    </div>
  </div>
</template>

<style scoped>
/* @include core/Marquee.module.css */
</style>
