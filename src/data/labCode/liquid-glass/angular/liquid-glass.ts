// A lens of glass that bends the page under it. Drag it, or use the arrow keys. Angular 19 or newer, no packages needed.
// It bends in Chrome, Edge and Opera. Firefox and Safari can't do that yet and show frosted glass.
import { ChangeDetectionStrategy, Component, ElementRef, afterRenderEffect, input, viewChild } from '@angular/core'
import { startGlass } from './startGlass'

@Component({
  selector: 'app-liquid-glass',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page" [style.--width]="width() + 'px'" [style.--height]="height() + 'px'">
      <ng-content>
        <h2>Glass bends what lies under it</h2>
        <p>Drag the lens, or move it with the arrow keys.</p>
      </ng-content>
      <button #lens type="button" class="lens" aria-label="Glass lens, the arrow keys move it"></button>
    </div>
  `,
  styles: `
    /* @include core/LiquidGlass.module.css */
  `,
})
export class LiquidGlass {
  readonly width = input(280) // px, of the lens
  readonly height = input(170)
  readonly zoom = input(1.4)  // how much larger things are in the middle
  readonly rim = input(45)    // px over which that ends: less looks thicker

  private readonly lens = viewChild.required<ElementRef<HTMLElement>>('lens')

  constructor() {
    // Runs once the lens is on the page, only in a browser, and again when a setting changes.
    afterRenderEffect((onCleanup) => {
      onCleanup(startGlass(this.lens().nativeElement, { zoom: this.zoom(), rim: this.rim() }).stop)
    })
  }
}
