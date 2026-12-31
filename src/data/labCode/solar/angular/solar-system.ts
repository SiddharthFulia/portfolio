// Eight planets around the sun, in three.js. Drag to look around. Angular 20 or newer. Needs three 0.180 or newer: npm install three @types/three
import { ChangeDetectionStrategy, Component, ElementRef, afterRenderEffect, viewChild } from '@angular/core'
import { startSolarSystem } from './startSolarSystem'

@Component({
  selector: 'app-solar-system',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="solar">
      <div #box class="space" role="img" aria-label="The solar system"></div>
      <div class="buttons">
        <button type="button" aria-label="Zoom out" (click)="system?.zoom(1 / 1.3)">−</button>
        <button type="button" aria-label="Zoom in" (click)="system?.zoom(1.3)">+</button>
      </div>
    </div>
  `,
  styles: `
    /* @include core/SolarSystem.module.css */
  `,
})
export class SolarSystem {
  protected system?: ReturnType<typeof startSolarSystem>
  private readonly box = viewChild.required<ElementRef<HTMLDivElement>>('box')

  constructor() {
    // Runs once the element is on the page, only in a browser.
    afterRenderEffect((onCleanup) => {
      const started = startSolarSystem(this.box().nativeElement)
      this.system = started
      onCleanup(started.stop)
    })
  }
}
