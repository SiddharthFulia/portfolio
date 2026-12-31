<!-- A row of badges that never stops. Hovering holds it. Svelte 5, no packages needed. -->
<script>
  const BADGES = [
    { name: 'React', color: '#61dafb' },
    { name: 'Next.js', color: '#ffffff' },
    { name: 'Node.js', color: '#68a063' },
    { name: 'Python', color: '#3776ab' },
    { name: 'TypeScript', color: '#3178c6' },
    { name: 'MongoDB', color: '#47a248' },
    { name: 'PostgreSQL', color: '#4169e1' },
  ]

  let { badges = BADGES, seconds = 30, gap = 16, reverse = false } = $props()
</script>

<div class="marquee" style:--seconds="{seconds}s" style:--gap="{gap}px">
  <div class={['track', { reverse }]}>
    {#each [false, true] as copy}
      <ul class="list" aria-hidden={copy}>
        {#each badges as { name, color } (name)}
          <li class="badge" style:--color={color}>{name}</li>
        {/each}
      </ul>
    {/each}
  </div>
</div>

<style>
  /* @include core/Marquee.module.css */
</style>
