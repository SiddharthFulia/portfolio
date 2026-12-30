<!-- The light is out, and a torch follows the pointer or the finger. Svelte 5, no packages needed. -->
<script>
  import { startTorch } from './startTorch'

  let {
    radius = 190,      // px of light
    lag = 90,          // ms the light is behind the hand
    darkness = 1,      // 0.8 lets you guess what is there
    color = '#ffd08a', // of the bulb
    children,
  } = $props()

  let room
  let out = $state(true)

  $effect(() => startTorch(room, { lag }).stop)
</script>

<svelte:window onkeydown={(event) => { if (event.key === 'Escape') out = false }} />

<div
  bind:this={room}
  class={['room', { out }]}
  style:--radius="{radius}px"
  style:--darkness={darkness}
  style:--color={color}
>
  {#if children}{@render children()}{:else}
    <h2>Who turned off the light?</h2>
    <p>Look around. Escape or the button brings it back.</p>
  {/if}
  <button type="button" class="switch" onclick={() => (out = !out)}>{out ? 'Light on' : 'Light out'}</button>
  <div class="dark" aria-hidden="true"></div>
</div>

<style>
  /* @include core/Flashlight.module.css */
</style>
