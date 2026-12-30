// A field of glowing particles that you pull, push, spawn or trail with the pointer. Angular 20 or newer, no packages needed.
import { ChangeDetectionStrategy, Component, ElementRef, afterRenderEffect, input, viewChild } from '@angular/core'
import { startParticles } from './startParticles'

@Component({
  selector: 'app-particle-field',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<canvas #canvas class="field" aria-hidden="true"></canvas>`,
  styles: `
    /* @include core/ParticleField.module.css */
  `,
})
export class ParticleField {
  readonly mode = input<'attract' | 'repel' | 'spawn' | 'trail'>('attract')
  readonly colors = input(['#00ffff', '#ff00ff', '#ffff00', '#00ff00', '#ff6600'])
  readonly limit = input(800)   // particles at most
  readonly size = input(3)      // px
  readonly gravity = input(50)  // 0 to 200
  readonly lines = input(false) // between particles that are close

  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas')

  constructor() {
    // Runs once the canvas is on the page, only in a browser, and again when a setting changes.
    afterRenderEffect((onCleanup) => {
      const field = startParticles(this.canvas().nativeElement, {
        mode: this.mode(),
        colors: this.colors(),
        limit: this.limit(),
        size: this.size(),
        gravity: this.gravity(),
        lines: this.lines(),
      })
      onCleanup(field.stop)
    })
  }
}
