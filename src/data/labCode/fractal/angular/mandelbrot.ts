// The Mandelbrot set. A click falls into it, a drag moves it. Angular 20 or newer, no packages needed.
import { ChangeDetectionStrategy, Component, ElementRef, afterRenderEffect, viewChild } from '@angular/core'
import { startMandelbrot } from './startMandelbrot'

@Component({
  selector: 'app-mandelbrot',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="fractal">
      <canvas #canvas>The Mandelbrot set</canvas>
      <div class="buttons">
        <button type="button" (click)="fractal?.closer()">Zoom in</button>
        <button type="button" (click)="fractal?.back()">Zoom out</button>
        <button type="button" (click)="fractal?.home()">Start again</button>
      </div>
    </div>
  `,
  styles: `
    /* @include core/Mandelbrot.module.css */
  `,
})
export class Mandelbrot {
  protected fractal?: ReturnType<typeof startMandelbrot>
  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas')

  constructor() {
    // Runs once the canvas is on the page, only in a browser.
    afterRenderEffect((onCleanup) => {
      const started = startMandelbrot(this.canvas().nativeElement)
      this.fractal = started
      onCleanup(started.stop)
    })
  }
}
