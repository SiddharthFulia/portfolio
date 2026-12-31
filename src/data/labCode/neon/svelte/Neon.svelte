<!-- A neon sign that lights up letter by letter and flickers now and then. Svelte 5, no packages needed. -->
<script>
  let {
    text = 'Full-Stack AI',
    subtext = 'Engineer',
    color = '#00ffff',
    subcolor = '#ff32a0',
    glow = 1,    // 0.5 is faint, 2 floods the wall
    flicker = 4, // seconds from one flicker to the next
  } = $props()
</script>

<!-- after: how many letters light up before this line does -->
{#snippet line(words, after, sub)}
  <p class={['line', { sub }]}>
    <span class="spoken">{words}</span>
    <span aria-hidden="true">
      {#each words as letter, i}<span class="letter" style:--i={after + i}>{letter}</span>{/each}
    </span>
  </p>
{/snippet}

<div class="wall" style:--color={color} style:--subcolor={subcolor} style:--glow={glow} style:--flicker="{flicker}s">
  {@render line(text, 0, false)}
  {@render line(subtext, text.length, true)}
</div>

<style>
  /* @include core/Neon.module.css */
</style>
