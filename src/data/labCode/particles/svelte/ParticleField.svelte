<!-- A field of glowing particles that you pull, push, spawn or trail with the pointer. Svelte 5, no packages needed. -->
<script>
  import { startParticles } from './startParticles'

  const COLORS = ['#00ffff', '#ff00ff', '#ffff00', '#00ff00', '#ff6600']

  let {
    mode = 'attract', // what a press does: attract, repel, spawn or trail
    colors = COLORS,
    limit = 800,      // particles at most
    size = 3,         // px
    gravity = 50,     // 0 to 200
    lines = false,    // between particles that are close
  } = $props()

  let canvas

  // Starts again when a setting changes. The old one stops first, and the last one at the end.
  $effect(() => {
    const field = startParticles(canvas, { mode, colors, limit, size, gravity, lines })
    return field.stop
  })
</script>

<canvas bind:this={canvas} class="field" aria-hidden="true"></canvas>

<style>
  /* @include core/ParticleField.module.css */
</style>
