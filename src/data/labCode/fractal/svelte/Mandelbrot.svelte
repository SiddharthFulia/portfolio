<!-- The Mandelbrot set. A click falls into it, a drag moves it. Svelte 5, no packages needed. -->
<script>
  import { startMandelbrot } from './startMandelbrot'

  let canvas
  let fractal

  $effect(() => {
    fractal = startMandelbrot(canvas)
    return fractal.stop
  })
</script>

<div class="fractal">
  <canvas bind:this={canvas}>The Mandelbrot set</canvas>
  <div class="buttons">
    <button type="button" onclick={() => fractal.closer()}>Zoom in</button>
    <button type="button" onclick={() => fractal.back()}>Zoom out</button>
    <button type="button" onclick={() => fractal.home()}>Start again</button>
  </div>
</div>

<style>
  /* @include core/Mandelbrot.module.css */
</style>
