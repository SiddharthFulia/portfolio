<!-- Glyphs that fall like rain and fade behind themselves, on one canvas. Svelte 5, no packages needed. -->
<script>
  import { startMatrixRain } from './startMatrixRain'

  let {
    color = '#00ff41', // of the trails, the tips are white
    size = 14,         // px, one glyph
    speed = 20,        // rows a second
  } = $props()

  let canvas

  // Starts again when a setting changes. The old one stops first, and the last one at the end.
  $effect(() => {
    const rain = startMatrixRain(canvas, { color, size, speed })
    return rain.stop
  })
</script>

<canvas bind:this={canvas} class="rain" aria-hidden="true"></canvas>

<style>
  /* @include core/MatrixRain.module.css */
</style>
