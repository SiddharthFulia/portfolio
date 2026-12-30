// Stars that stretch into light at the press of a button. Angular 20 or newer, no packages needed.
import { ChangeDetectionStrategy, Component, ElementRef, afterRenderEffect, input, signal, viewChild } from '@angular/core'
import { startWarp } from './startWarp'

@Component({
  selector: 'app-warp',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="warp">
      <canvas #canvas></canvas>
      <button type="button" class="button" (click)="toggle()">
        {{ engaged() ? 'Drop out of warp' : 'Engage warp drive' }}
      </button>
    </div>
  `,
  styles: `
    /* @include core/Warp.module.css */
  `,
})
export class Warp {
  readonly stars = input(1000)
  readonly cruise = input(4) // speed before the button is pressed
  readonly warp = input(50)  // and after

  protected readonly engaged = signal(false)
  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas')
  private flight?: ReturnType<typeof startWarp>

  constructor() {
    // Runs once the canvas is on the page, only in a browser, and again when a setting changes.
    afterRenderEffect((onCleanup) => {
      const flight = startWarp(this.canvas().nativeElement, { stars: this.stars(), cruise: this.cruise(), warp: this.warp() })
      this.flight = flight
      onCleanup(() => flight.stop())
    })
  }

  protected toggle() {
    this.engaged.update((on) => !on)
    this.flight?.engage(this.engaged())
  }
}
