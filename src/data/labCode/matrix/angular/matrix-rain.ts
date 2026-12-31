// Glyphs that fall like rain and fade behind themselves, on one canvas. Angular 20 or newer, no packages needed.
import { ChangeDetectionStrategy, Component, ElementRef, afterRenderEffect, input, viewChild } from '@angular/core'
import { startMatrixRain } from './startMatrixRain'

@Component({
  selector: 'app-matrix-rain',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<canvas #canvas class="rain" aria-hidden="true"></canvas>`,
  styles: `
    /* @include core/MatrixRain.module.css */
  `,
})
export class MatrixRain {
  readonly color = input('#00ff41') // of the trails, the tips are white
  readonly size = input(14)         // px, one glyph
  readonly speed = input(20)        // rows a second

  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas')

  constructor() {
    // Runs once the canvas is on the page, only in a browser, and again when a setting changes.
    afterRenderEffect((onCleanup) => {
      const rain = startMatrixRain(this.canvas().nativeElement, { color: this.color(), size: this.size(), speed: this.speed() })
      onCleanup(rain.stop)
    })
  }
}
