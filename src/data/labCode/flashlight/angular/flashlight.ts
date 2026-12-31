// The light is out, and a torch follows the pointer or the finger. Angular 20 or newer, no packages needed.
import { ChangeDetectionStrategy, Component, ElementRef, afterRenderEffect, input, signal, viewChild } from '@angular/core'
import { startTorch } from './startTorch'

@Component({
  selector: 'app-flashlight',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(window:keydown.escape)': 'out.set(false)' },
  template: `
    <div
      #room
      class="room"
      [class.out]="out()"
      [style.--radius]="radius() + 'px'"
      [style.--darkness]="darkness()"
      [style.--color]="color()"
    >
      <ng-content>
        <h2>Who turned off the light?</h2>
        <p>Look around. Escape or the button brings it back.</p>
      </ng-content>
      <button type="button" class="switch" (click)="out.set(!out())">{{ out() ? 'Light on' : 'Light out' }}</button>
      <div class="dark" aria-hidden="true"></div>
    </div>
  `,
  styles: `
    /* @include core/Flashlight.module.css */
  `,
})
export class Flashlight {
  readonly radius = input(190)      // px of light
  readonly lag = input(90)          // ms the light is behind the hand
  readonly darkness = input(1)      // 0.8 lets you guess what is there
  readonly color = input('#ffd08a') // of the bulb

  protected readonly out = signal(true)
  private readonly room = viewChild.required<ElementRef<HTMLElement>>('room')

  constructor() {
    // Runs once the room is on the page, only in a browser, and again when the lag changes.
    afterRenderEffect((onCleanup) => {
      onCleanup(startTorch(this.room().nativeElement, { lag: this.lag() }).stop)
    })
  }
}
