// A net of drifting particles that opens around the pointer. Angular 20 or newer, no packages needed.
import { ChangeDetectionStrategy, Component, ElementRef, afterRenderEffect, input, viewChild } from '@angular/core'
import { startNet } from './startNet'

@Component({
  selector: 'app-particle-net',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<canvas #canvas class="net" aria-hidden="true"></canvas>`,
  styles: `
    /* @include core/ParticleNet.module.css */
  `,
})
export class ParticleNet {
  readonly count = input(140) // particles
  readonly reach = input(130) // px, closer ones are joined by a line
  readonly push = input(120)  // px around the pointer that stay empty

  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas')

  constructor() {
    // Runs once the canvas is on the page, only in a browser, and again when a setting changes.
    afterRenderEffect((onCleanup) => {
      const net = startNet(this.canvas().nativeElement, { count: this.count(), reach: this.reach(), push: this.push() })
      onCleanup(net.stop)
    })
  }
}
