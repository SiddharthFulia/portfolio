// Pictures on a spiral, seen from inside. It turns by itself, with the scroll and with a drag. Angular 20 or newer, no packages needed.
import { ChangeDetectionStrategy, Component, ElementRef, afterRenderEffect, computed, input, viewChild } from '@angular/core'
import { PICTURES } from './pictures'
import { startSpiral } from './startSpiral'

const ROWS = 8 // of pictures, from the front into the light

@Component({
  selector: 'app-photo-spiral',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div #stage class="stage" [style.--light]="light()" aria-hidden="true">
      <div class="tube">
        @for (look of looks(); track $index) {
          <div [style.background]="look"></div>
        }
      </div>
    </div>
  `,
  styles: `
    /* @include core/PhotoSpiral.module.css */
  `,
})
export class PhotoSpiral {
  readonly round = input(14)        // pictures in one turn
  readonly speed = input(1)         // of its own slow movement, 0 is none
  readonly light = input('#ffd9a0') // at the far end

  protected readonly looks = computed(() => (
    Array.from({ length: this.round() * ROWS }, (_, i) => PICTURES[i % PICTURES.length])
  ))
  private readonly stage = viewChild.required<ElementRef<HTMLElement>>('stage')

  constructor() {
    // Runs once the pictures are on the page, only in a browser, and again when a setting changes.
    afterRenderEffect((onCleanup) => {
      const settings = { round: this.round(), speed: this.speed(), repeat: PICTURES.length }
      const spiral = startSpiral(this.stage().nativeElement, settings)
      onCleanup(spiral.stop)
    })
  }
}
