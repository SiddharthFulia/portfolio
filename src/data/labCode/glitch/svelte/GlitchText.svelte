<!-- A word on a broken screen: coloured ghosts, tears and static, drawn on a canvas. Svelte 5, no packages needed. -->
<script>
  import { startGlitch } from './startGlitch'

  const SPLIT = ['#ff0040', '#00ffff']

  let {
    text = 'GLITCH',
    damage = 50,   // 0 is a clean text, 100 is full static
    size = 120,    // px, a long text shrinks to fit
    font = 'Courier New, monospace',
    color = '#ffffff',
    split = SPLIT, // the two ghosts, the first one glows too
    background = '#0a0a0a',
  } = $props()

  let canvas

  // Starts again when a setting changes. The old one stops first, and the last one at the end.
  $effect(() => {
    const glitch = startGlitch(canvas, { text, damage, size, font, color, split, background })
    return glitch.stop
  })
</script>

<!-- What stands inside a canvas isn't shown, but screen readers find it. -->
<canvas bind:this={canvas} class="glitch">{text}</canvas>

<style>
  /* @include core/GlitchText.module.css */
</style>
