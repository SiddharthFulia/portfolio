// Layers of glowing waves, drawn on one canvas. Angular 20 or newer, no packages needed.
import { ChangeDetectionStrategy, Component, ElementRef, afterRenderEffect, input, viewChild } from '@angular/core'
import { startWave } from './startWave'

@Component({
  selector: 'app-wave',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<canvas #canvas class="wave" aria-hidden="true"></canvas>`,
  styles: `
    /* @include core/Wave.module.css */
  `,
})
export class Wave {
  readonly shape = input<'sine' | 'triangle' | 'square' | 'sawtooth'>('sine')
  readonly amplitude = input(90) // px from the middle to the top
  readonly frequency = input(2)  // more is narrower waves
  readonly speed = input(1.5)
  readonly layers = input(3)     // up to 5
  readonly color = input('#22d3ee')
  readonly background = input('#0a0a1a')
  readonly grid = input(true)

  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas')

  constructor() {
    // Runs once the canvas is on the page, only in a browser, and again when a setting changes.
    afterRenderEffect((onCleanup) => {
      const wave = startWave(this.canvas().nativeElement, {
        shape: this.shape(),
        amplitude: this.amplitude(),
        frequency: this.frequency(),
        speed: this.speed(),
        layers: this.layers(),
        color: this.color(),
        background: this.background(),
        grid: this.grid(),
      })
      onCleanup(wave.stop)
    })
  }
}
