// The game of life. Draw cells with the pointer, press play and see what survives. Angular 20 or newer, no packages needed.
import { ChangeDetectionStrategy, Component, ElementRef, afterRenderEffect, input, signal, viewChild } from '@angular/core'
import { startLife } from './startLife'

@Component({
  selector: 'app-game-of-life',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="life">
      <canvas #canvas>Board of the game of life</canvas>
      <div class="buttons">
        <button type="button" (click)="play(!playing())">{{ playing() ? 'Pause' : 'Play' }}</button>
        <button type="button" (click)="step()">One step</button>
        <button type="button" (click)="board?.shuffle()">Random</button>
        <button type="button" (click)="clear()">Clear</button>
      </div>
    </div>
  `,
  styles: `
    /* @include core/GameOfLife.module.css */
  `,
})
export class GameOfLife {
  readonly columns = input(90)
  readonly rows = input(68)
  readonly speed = input(10) // generations a second
  readonly color = input('#22d3ee')

  protected readonly playing = signal(false)
  protected board?: ReturnType<typeof startLife>
  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas')

  constructor() {
    // Runs once the canvas is on the page, only in a browser, and again when a setting changes.
    afterRenderEffect((onCleanup) => {
      const started = startLife(this.canvas().nativeElement, {
        columns: this.columns(),
        rows: this.rows(),
        speed: this.speed(),
        color: this.color(),
      })
      this.board = started
      this.playing.set(started.playing)
      onCleanup(started.stop)
    })
  }

  protected play(on: boolean) {
    this.board?.play(on)
    this.playing.set(on)
  }

  protected step() {
    this.play(false)
    this.board?.step()
  }

  protected clear() {
    this.play(false)
    this.board?.clear()
  }
}
