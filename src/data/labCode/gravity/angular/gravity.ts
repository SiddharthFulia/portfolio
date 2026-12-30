// Bodies that pull on each other. A click adds one more. Angular 20 or newer, no packages needed.
import { ChangeDetectionStrategy, Component, ElementRef, afterRenderEffect, input, signal, viewChild } from '@angular/core'
import { startGravity } from './startGravity'

@Component({
  selector: 'app-gravity',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="gravity">
      <canvas #canvas>Bodies that pull on each other</canvas>
      <div class="buttons">
        <button type="button" (click)="toggle()">{{ paused() ? 'Go on' : 'Pause' }}</button>
        <button type="button" (click)="sky?.restart()">Start again</button>
      </div>
    </div>
  `,
  styles: `
    /* @include core/Gravity.module.css */
  `,
})
export class Gravity {
  readonly pull = input(500) // how strong gravity is
  readonly most = input(12)  // bodies at the same time

  protected readonly paused = signal(false)
  protected sky?: ReturnType<typeof startGravity>
  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas')

  constructor() {
    // Runs once the canvas is on the page, only in a browser, and again when a setting changes.
    afterRenderEffect((onCleanup) => {
      const started = startGravity(this.canvas().nativeElement, { pull: this.pull(), most: this.most() })
      this.sky = started
      this.paused.set(started.paused)
      onCleanup(started.stop)
    })
  }

  protected toggle() {
    this.sky?.pause(!this.paused())
    this.paused.set(!this.paused())
  }
}
