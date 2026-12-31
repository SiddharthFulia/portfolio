<!-- Eight planets around the sun, in three.js. Drag to look around. Svelte 5. Needs three 0.180 or newer: npm install three -->
<script>
  import { startSolarSystem } from './startSolarSystem'

  let box
  let system

  $effect(() => {
    system = startSolarSystem(box)
    return system.stop
  })
</script>

<div class="solar">
  <div bind:this={box} class="space" role="img" aria-label="The solar system"></div>
  <div class="buttons">
    <button type="button" aria-label="Zoom out" onclick={() => system.zoom(1 / 1.3)}>−</button>
    <button type="button" aria-label="Zoom in" onclick={() => system.zoom(1.3)}>+</button>
  </div>
</div>

<style>
  /* @include core/SolarSystem.module.css */
</style>
