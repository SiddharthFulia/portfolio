<!-- A foil trading card that tilts and shines under the pointer. Svelte 5, no packages needed. -->
<script>
  const STATS = [
    { name: 'Focus', value: 97 },
    { name: 'Night sight', value: 94 },
    { name: 'Hearing', value: 89 },
    { name: 'Patience', value: 92 },
    { name: 'Small talk', value: 41 },
  ]

  let { title = 'Night Owl', kind = 'Keeper of the late hours', stats = STATS } = $props()

  // Where the pointer is on the card, or null. The CSS makes the tilt, the foil and the light of it.
  let at = $state(null)

  function move({ currentTarget, clientX, clientY }) {
    const { left, top, width, height } = currentTarget.getBoundingClientRect()
    at = { x: (clientX - left) / width, y: (clientY - top) / height }
  }
</script>

<div
  class={['holder', { held: at }]}
  style:--x={at?.x}
  style:--y={at?.y}
  onpointerdown={move}
  onpointermove={move}
  onpointerleave={() => (at = null)}
  role="presentation"
>
  <article class="card">
    <p class="top"><span>Legendary</span> <span>1 of 1</span></p>
    <div class="seal" aria-hidden="true">{title[0]}</div>
    <h2 class="title">{title}</h2>
    <p class="kind">{kind}</p>
    <dl class="stats">
      {#each stats as { name, value }, i (name)}
        <div style:--value={value} style:--i={i}>
          <dt>{name}</dt>
          <dd>{value}</dd>
        </div>
      {/each}
    </dl>
  </article>
</div>

<style>
  /* @include core/HoloCard.module.css */
</style>
