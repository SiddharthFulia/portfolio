<!-- Pictures on a spiral, seen from inside. It turns by itself, with the scroll and with a drag. Svelte 5, no packages needed. -->
<script>
  import { PICTURES } from './pictures'
  import { startSpiral } from './startSpiral'

  const ROWS = 8 // of pictures, from the front into the light

  let {
    round = 14,        // pictures in one turn
    speed = 1,         // of its own slow movement, 0 is none
    light = '#ffd9a0', // at the far end
  } = $props()

  let stage

  // Starts again when a setting changes. The old one stops first, and the last one at the end.
  $effect(() => {
    const spiral = startSpiral(stage, { round, speed, repeat: PICTURES.length })
    return spiral.stop
  })
</script>

<div bind:this={stage} class="stage" style:--light={light} aria-hidden="true">
  <div class="tube">
    {#each { length: round * ROWS }, i}
      <div style:background={PICTURES[i % PICTURES.length]}></div>
    {/each}
  </div>
</div>

<style>
  /* @include core/PhotoSpiral.module.css */
</style>
