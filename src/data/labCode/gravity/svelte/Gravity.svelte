<!-- Bodies that pull on each other. A click adds one more. Svelte 5, no packages needed. -->
<script>
  import { startGravity } from './startGravity'

  let { pull = 500, most = 12 } = $props()

  let canvas
  let sky
  let paused = $state(false)

  // Starts again when a setting changes. The old one stops first, and the last one at the end.
  $effect(() => {
    sky = startGravity(canvas, { pull, most })
    paused = sky.paused
    return sky.stop
  })

  function toggle() {
    sky.pause(!paused)
    paused = !paused
  }
</script>

<div class="gravity">
  <canvas bind:this={canvas}>Bodies that pull on each other</canvas>
  <div class="buttons">
    <button type="button" onclick={toggle}>{paused ? 'Go on' : 'Pause'}</button>
    <button type="button" onclick={() => sky.restart()}>Start again</button>
  </div>
</div>

<style>
  /* @include core/Gravity.module.css */
</style>
