<!-- Layers of glowing waves, drawn on one canvas. Svelte 5, no packages needed. -->
<script>
  import { startWave } from './startWave'

  let {
    shape = 'sine', // sine, triangle, square or sawtooth
    amplitude = 90, // px from the middle to the top
    frequency = 2,  // more is narrower waves
    speed = 1.5,
    layers = 3,     // up to 5
    color = '#22d3ee',
    background = '#0a0a1a',
    grid = true,
  } = $props()

  let canvas

  // Starts again when a setting changes. The old one stops first, and the last one at the end.
  $effect(() => {
    const wave = startWave(canvas, { shape, amplitude, frequency, speed, layers, color, background, grid })
    return wave.stop
  })
</script>

<canvas bind:this={canvas} class="wave" aria-hidden="true"></canvas>

<style>
  /* @include core/Wave.module.css */
</style>
