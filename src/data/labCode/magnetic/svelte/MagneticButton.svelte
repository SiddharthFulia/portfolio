<!-- A button that leans towards the pointer, in a field of needles that point at it. Svelte 5, no packages needed. -->
<script>
  import { startMagnet } from './startMagnet'

  let {
    reach = 190, // px around the button where it starts to lean
    pull = 0.35, // 0 to 1, how far it goes along
    gap = 34,    // px between two needles
    onclick,
    children,
  } = $props()

  let stage
  let magnet
  let near = $state(false)

  // Starts again when a setting changes; what it returns runs before that and at the end.
  $effect(() => {
    magnet = startMagnet(stage, { reach, pull, gap, onNear: (is) => (near = is) })
    return () => magnet.stop()
  })

  function press(event) {
    magnet.ripple()
    onclick?.(event)
  }
</script>

<div bind:this={stage} class="stage">
  <canvas aria-hidden="true"></canvas>
  <div class={['frame', { near }]}>
    <button type="button" class="button" onclick={press}>
      {#if children}{@render children()}{:else}Come closer{/if}
    </button>
  </div>
</div>

<style>
  /* @include core/MagneticButton.module.css */
</style>
