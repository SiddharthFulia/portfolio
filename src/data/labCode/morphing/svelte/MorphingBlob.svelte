<!-- A soft blob behind frosted glass that leans towards the pointer. Svelte 5, no packages needed. -->
<script>
  let {
    colors = ['#25e2f4', '#8c2bee', '#e830ab', '#0d7ff2'],
    hues = 36,    // seconds for a walk through all hues, 0 keeps the colours
    size = 300,   // px
    seconds = 15, // one round through the six shapes
  } = $props()

  // Takes a colour apart and turns its hue. A filter with hue-rotate() would be shorter, but it
  // makes green and yellow dark. For browsers from 2024 on.
  const turning = (color) => `hsl(from ${color} calc(h + var(--hue)) s l)`

  // Where the pointer is, -0.5 to 0.5. The transition in the CSS does the leaning.
  let x = $state(0)
  let y = $state(0)

  function lean({ currentTarget, clientX, clientY }) {
    const { left, top, width, height } = currentTarget.getBoundingClientRect()
    x = (clientX - left) / width - 0.5
    y = (clientY - top) / height - 0.5
  }
</script>

<div
  class="stage"
  style:--colors={colors.join(', ')}
  style:--turning={colors.map(turning).join(', ')}
  style:--hues="{hues}s"
  style:--size="{size}px"
  style:--seconds="{seconds}s"
  style:--x={x}
  style:--y={y}
  onpointermove={lean}
  onpointerdown={lean}
  aria-hidden="true"
>
  <div class="blob"></div>
  <div class="glass"></div>
</div>

<style>
  /* @include core/MorphingBlob.module.css */
</style>
