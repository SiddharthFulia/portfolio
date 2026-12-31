<!-- A lens of glass that bends the page under it. Drag it, or use the arrow keys. Svelte 5, no packages needed.
     It bends in Chrome, Edge and Opera. Firefox and Safari can't do that yet and show frosted glass. -->
<script>
  import { startGlass } from './startGlass'

  let {
    width = 280, // px, of the lens
    height = 170,
    zoom = 1.4,  // how much larger things are in the middle
    rim = 45,    // px over which that ends: less looks thicker
    children,
  } = $props()

  let lens

  $effect(() => startGlass(lens, { zoom, rim }).stop)
</script>

<div class="page" style:--width="{width}px" style:--height="{height}px">
  {#if children}{@render children()}{:else}
    <h2>Glass bends what lies under it</h2>
    <p>Drag the lens, or move it with the arrow keys.</p>
  {/if}
  <button bind:this={lens} type="button" class="lens" aria-label="Glass lens, the arrow keys move it"></button>
</div>

<style>
  /* @include core/LiquidGlass.module.css */
</style>
