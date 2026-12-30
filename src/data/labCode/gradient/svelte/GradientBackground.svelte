<!-- A box with a gradient that wanders slowly behind its content, or stands still. Svelte 5, no packages needed. -->
<script>
  let { moving = true, children } = $props()
</script>

<div class={['box', { moving }]}>
  {#if children}{@render children()}{:else}Any content{/if}
</div>

<style>
  /* @include core/GradientBackground.module.css */
</style>
