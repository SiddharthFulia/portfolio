<!-- Animated text, cut into letters. The movement is in the CSS. Svelte 5, no packages needed.
     To play it again put it into {#key turn} … {/key}. -->
<script>
  let { text = 'Hello World!', pace = 80 } = $props() // pace in ms

  const letters = $derived([...text])
</script>

<p class="text" style:--pace="{pace}ms">
  <span class="spoken">{text}</span>
  <span class="letters" style:--count={letters.length} aria-hidden="true">
    {#each letters as letter, i}<span class="letter" style:--i={i}>{letter}</span>{/each}
  </span>
</p>

<style>
  /* @include {effect}/AnimatedText.module.css */
</style>
