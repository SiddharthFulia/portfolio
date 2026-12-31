// A sheet of silk that hangs from its top edge, sways and gives way to the pointer. Angular 20 or newer, no packages needed.
import { ChangeDetectionStrategy, Component, ElementRef, afterRenderEffect, input, viewChild } from '@angular/core'
import { startSilk } from './startSilk'

@Component({
  selector: 'app-silk',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<canvas #canvas class="silk" aria-hidden="true"></canvas>`,
  styles: `
    /* @include core/Silk.module.css */
  `,
})
export class Silk {
  readonly color = input('#2b2536')              // of the cloth
  readonly shine = input(['#ffe6c4', '#c04bff']) // a light from the left and one from the right
  readonly fold = input(110)                     // px, how wide a fold is
  readonly wind = input(1)                       // 0 is still air

  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas')

  constructor() {
    // Runs once the canvas is on the page, only in a browser, and again when a setting changes.
    afterRenderEffect((onCleanup) => {
      const cloth = startSilk(this.canvas().nativeElement, {
        color: this.color(),
        shine: this.shine(),
        fold: this.fold(),
        wind: this.wind(),
      })
      onCleanup(cloth.stop)
    })
  }
}
