<!-- A net of drifting particles that opens around the pointer. Svelte 5, no packages needed. -->
<script>
  import { startNet } from './startNet'

  let {
    count = 140, // particles
    reach = 130, // px, closer ones are joined by a line
    push = 120,  // px around the pointer that stay empty
  } = $props()

  let canvas

  // Starts again when a setting changes. The old one stops first, and the last one at the end.
  $effect(() => {
    const net = startNet(canvas, { count, reach, push })
    return net.stop
  })
</script>

<canvas bind:this={canvas} class="net" aria-hidden="true"></canvas>

<style>
  /* @include core/ParticleNet.module.css */
</style>
