<!-- Pictures and words that open as they come into view. Svelte 5, no packages needed. -->
<script>
  import { startReveal } from './startReveal'

  let {
    from = 'bottom', // the side pictures open from: bottom, top, left, right or middle
    seconds = 1.2,   // for one of them
    gap = 90,        // ms between two that arrive together
    zoom = 1.25,     // how much too large a picture is at first
    children,
  } = $props()

  let page

  $effect(() => startReveal(page, { from, seconds, gap, zoom }).stop)
</script>

<div bind:this={page} class="page">
  {#if children}{@render children()}{:else}
    <h2 data-reveal="words">Scroll on</h2>
    <div data-reveal data-wide class="picture"><div role="img" aria-label="Evening dunes" data-art="dunes"></div></div>
    <div data-reveal class="picture"><div role="img" aria-label="Snowy peaks" data-art="peaks"></div></div>
    <div data-reveal class="picture"><div role="img" aria-label="Green hills" data-art="hills"></div></div>
    <div data-reveal class="picture"><div role="img" aria-label="Night sea" data-art="sea"></div></div>
    <h2 data-reveal="words">It opens as you arrive</h2>
    <div data-reveal="middle" data-wide class="picture"><div role="img" aria-label="Night sea" data-art="sea"></div></div>
  {/if}
</div>

<style>
  /* @include core/ScrollReveal.module.css */
</style>
