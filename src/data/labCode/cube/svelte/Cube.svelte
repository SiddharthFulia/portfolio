<!-- A cube that turns by itself. Drag it and it spins on for a while. Svelte 5, no packages needed. -->
<script>
  import { startCube } from './startCube'

  // front, back, right, left, top, bottom
  const FACES = [
    { name: 'React', from: '#0d9488', to: '#06b6d4' },
    { name: 'Node.js', from: '#16a34a', to: '#4ade80' },
    { name: 'Python', from: '#ca8a04', to: '#facc15' },
    { name: 'MongoDB', from: '#15803d', to: '#22c55e' },
    { name: 'Next.js', from: '#6366f1', to: '#a78bfa' },
    { name: 'Docker', from: '#0369a1', to: '#38bdf8' },
  ]

  let { faces = FACES, speed = 18 } = $props() // degrees a second

  let scene

  $effect(() => startCube(scene, { speed }).stop)
</script>

<div bind:this={scene} class="scene">
  <div class="cube">
    {#each faces as { name, from, to } (name)}
      <div class="face" style:--from={from} style:--to={to}>{name}</div>
    {/each}
  </div>
</div>

<style>
  /* @include core/Cube.module.css */
</style>
