<!-- Stars that stretch into light at the press of a button. Svelte 5, no packages needed. -->
<script>
  import { startWarp } from './startWarp'

  let { stars = 1000, cruise = 4, warp = 50 } = $props()

  let canvas
  let flight
  let engaged = $state(false)

  // Starts again when a setting changes; what it returns runs before that and at the end.
  $effect(() => {
    flight = startWarp(canvas, { stars, cruise, warp })
    return () => flight.stop()
  })

  function toggle() {
    engaged = !engaged
    flight.engage(engaged)
  }
</script>

<div class="warp">
  <canvas bind:this={canvas}></canvas>
  <button type="button" class="button" onclick={toggle}>
    {engaged ? 'Drop out of warp' : 'Engage warp drive'}
  </button>
</div>

<style>
  /* @include core/Warp.module.css */
</style>
