<!-- Northern lights over a dark ridge, painted with CSS alone. Svelte 5, no packages needed.
     What you put inside stands in front of the sky. -->
<script>
  let {
    brightness = 1, // 0.5 is faint, 1.5 is a storm
    pace = 1,       // 2 is twice as fast
    children,
  } = $props()
</script>

<div class="sky" style:--brightness={brightness} style:--pace={pace}>
  <div class="stars"></div>
  <div class="lights"><i></i><i></i><i></i><i></i><i></i></div>
  <div class="ridge"></div>
  <div class="content">{@render children?.()}</div>
</div>

<style>
  /* @include core/Aurora.module.css */
</style>
