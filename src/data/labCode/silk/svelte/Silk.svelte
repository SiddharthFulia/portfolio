<!-- A sheet of silk that hangs from its top edge, sways and gives way to the pointer. Svelte 5, no packages needed. -->
<script>
  import { startSilk } from './startSilk'

  const SHINE = ['#ffe6c4', '#c04bff']

  let {
    color = '#2b2536', // of the cloth
    shine = SHINE,     // a light from the left and one from the right
    fold = 110,        // px, how wide a fold is
    wind = 1,          // 0 is still air
  } = $props()

  let canvas

  // Starts again when a setting changes. The old one stops first, and the last one at the end.
  $effect(() => {
    const cloth = startSilk(canvas, { color, shine, fold, wind })
    return cloth.stop
  })
</script>

<canvas bind:this={canvas} class="silk" aria-hidden="true"></canvas>

<style>
  /* @include core/Silk.module.css */
</style>
