<!-- The game of life. Draw cells with the pointer, press play and see what survives. No packages needed. -->
<script setup>
import { ref, watchEffect } from 'vue'
import { startLife } from './startLife'

const props = defineProps({
  columns: { type: Number, default: 90 },
  rows: { type: Number, default: 68 },
  speed: { type: Number, default: 10 }, // generations a second
  color: { type: String, default: '#22d3ee' },
})

const canvas = ref(null)
const playing = ref(false)
let board

// Starts again when a setting changes. 'post' waits until the canvas is on the page.
watchEffect((onCleanup) => {
  board = startLife(canvas.value, { ...props })
  playing.value = board.playing
  onCleanup(board.stop)
}, { flush: 'post' })

function play(on) {
  board.play(on)
  playing.value = on
}
function step() {
  play(false)
  board.step()
}
function clear() {
  play(false)
  board.clear()
}
</script>

<template>
  <div class="life">
    <canvas ref="canvas">Board of the game of life</canvas>
    <div class="buttons">
      <button type="button" @click="play(!playing)">{{ playing ? 'Pause' : 'Play' }}</button>
      <button type="button" @click="step">One step</button>
      <button type="button" @click="board.shuffle()">Random</button>
      <button type="button" @click="clear">Clear</button>
    </div>
  </div>
</template>

<style scoped>
/* @include core/GameOfLife.module.css */
</style>
