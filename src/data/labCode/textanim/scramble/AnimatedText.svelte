<!-- Text that is drawn at random until one letter after the other is right. Svelte 5, no packages needed. -->
<script>
  import { startScramble } from './startScramble'

  let { text = 'Hello World!', pace = 80 } = $props() // pace in ms

  let drawn = $state()
  let solved = $state(0)
  const letters = $derived(drawn ?? [...text])

  // Starts again when the text changes. What it returns ends the one before.
  $effect(() => startScramble(text, pace, (now, right) => {
    drawn = now
    solved = right
  }))
</script>

<p class="text">
  <span class="spoken">{text}</span>
  <span class="letters" style:--count={letters.length} aria-hidden="true">
    {#each letters as letter, i}<span class={['letter', { right: i < solved }]}>{letter}</span>{/each}
  </span>
</p>

<style>
  /* @include scramble/AnimatedText.module.css */
</style>
