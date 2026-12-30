<!-- A card with a stack of shadows. Svelte 5, no packages needed. The shadows are the first line of the style. -->
<script>
  // shadows: for one card that needs others than the rest, as an array with a string for each layer
  let { shadows, children } = $props()
</script>

<div class="card" style:--shadows={shadows?.join(', ')}>
  {#if children}{@render children()}{:else}Any content{/if}
</div>

<style>
  /* @include core/ShadowCard.module.css */
</style>
