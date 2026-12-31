// Pictures and words that open as they come into view. Angular 20 or newer, no packages needed.
import { ChangeDetectionStrategy, Component, ElementRef, afterRenderEffect, input, viewChild } from '@angular/core'
import { startReveal } from './startReveal'

@Component({
  selector: 'app-scroll-reveal',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div #page class="page">
      <ng-content>
        <h2 data-reveal="words">Scroll on</h2>
        <div data-reveal data-wide class="picture"><div role="img" aria-label="Evening dunes" data-art="dunes"></div></div>
        <div data-reveal class="picture"><div role="img" aria-label="Snowy peaks" data-art="peaks"></div></div>
        <div data-reveal class="picture"><div role="img" aria-label="Green hills" data-art="hills"></div></div>
        <div data-reveal class="picture"><div role="img" aria-label="Night sea" data-art="sea"></div></div>
        <h2 data-reveal="words">It opens as you arrive</h2>
        <div data-reveal="middle" data-wide class="picture"><div role="img" aria-label="Night sea" data-art="sea"></div></div>
      </ng-content>
    </div>
  `,
  styles: `
    /* @include core/ScrollReveal.module.css */
  `,
})
export class ScrollReveal {
  readonly from = input('bottom') // the side pictures open from: bottom, top, left, right or middle
  readonly seconds = input(1.2)   // for one of them
  readonly gap = input(90)        // ms between two that arrive together
  readonly zoom = input(1.25)     // how much too large a picture is at first

  private readonly page = viewChild.required<ElementRef<HTMLElement>>('page')

  constructor() {
    // Runs once the page is there, only in a browser, and again when a setting changes.
    afterRenderEffect((onCleanup) => {
      const settings = { from: this.from(), seconds: this.seconds(), gap: this.gap(), zoom: this.zoom() }
      onCleanup(startReveal(this.page().nativeElement, settings).stop)
    })
  }
}
