// A word on a broken screen: coloured ghosts, tears and static, drawn on a canvas. Angular 20 or newer, no packages needed.
import { ChangeDetectionStrategy, Component, ElementRef, afterRenderEffect, input, viewChild } from '@angular/core'
import { startGlitch } from './startGlitch'

@Component({
  selector: 'app-glitch-text',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<canvas #canvas class="glitch">{{ text() }}</canvas>`,
  styles: `
    /* @include core/GlitchText.module.css */
  `,
})
export class GlitchText {
  readonly text = input('GLITCH')
  readonly damage = input(50)                    // 0 is a clean text, 100 is full static
  readonly size = input(120)                     // px, a long text shrinks to fit
  readonly font = input('Courier New, monospace')
  readonly color = input('#ffffff')
  readonly split = input(['#ff0040', '#00ffff']) // the two ghosts, the first one glows too
  readonly background = input('#0a0a0a')

  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas')

  constructor() {
    // Runs once the canvas is on the page, only in a browser, and again when a setting changes.
    afterRenderEffect((onCleanup) => {
      const glitch = startGlitch(this.canvas().nativeElement, {
        text: this.text(),
        damage: this.damage(),
        size: this.size(),
        font: this.font(),
        color: this.color(),
        split: this.split(),
        background: this.background(),
      })
      onCleanup(glitch.stop)
    })
  }
}
