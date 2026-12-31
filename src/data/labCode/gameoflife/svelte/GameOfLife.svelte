<!-- The game of life. Draw cells with the pointer, press play and see what survives. Svelte 5, no packages needed. -->
<script>
  import { startLife } from './startLife'

  let { columns = 90, rows = 68, speed = 10, color = '#22d3ee' } = $props()

  let canvas
  let board
  let playing = $state(false)

  // Starts again when a setting changes. The old one stops first, and the last one at the end.
  $effect(() => {
    board = startLife(canvas, { columns, rows, speed, color })
    playing = board.playing
    return board.stop
  })

  function play(on) {
    board.play(on)
    playing = on
  }
  function step() {
    play(false)
    board.step()
  }
  function clear() {
    play(false)
    board.clear()
  }
</script>

<div class="life">
  <canvas bind:this={canvas}>Board of the game of life</canvas>
  <div class="buttons">
    <button type="button" onclick={() => play(!playing)}>{playing ? 'Pause' : 'Play'}</button>
    <button type="button" onclick={step}>One step</button>
    <button type="button" onclick={() => board.shuffle()}>Random</button>
    <button type="button" onclick={clear}>Clear</button>
  </div>
</div>

<style>
  /* @include core/GameOfLife.module.css */
</style>
