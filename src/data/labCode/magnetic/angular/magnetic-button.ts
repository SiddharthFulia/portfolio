// A button that leans towards the pointer, in a field of needles that point at it. Angular 18 or newer, no packages needed.
import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, afterNextRender, inject, input, output, signal, viewChild } from '@angular/core'
import { startMagnet } from './startMagnet'

@Component({
  selector: 'app-magnetic-button',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div #stage class="stage">
      <canvas aria-hidden="true"></canvas>
      <div class="frame" [class.near]="near()">
        <button type="button" class="button" (click)="click()"><ng-content>Come closer</ng-content></button>
      </div>
    </div>
  `,
  styles: `
    /* @include core/MagneticButton.module.css */
  `,
})
export class MagneticButton {
  readonly reach = input(190) // px around the button where it starts to lean
  readonly pull = input(0.35) // 0 to 1, how far it goes along
  readonly gap = input(34)    // px between two needles
  readonly press = output()

  protected readonly near = signal(false)
  private readonly stage = viewChild.required<ElementRef<HTMLElement>>('stage')
  private magnet?: ReturnType<typeof startMagnet>

  constructor() {
    // Only in the browser, once the stage is there.
    afterNextRender(() => {
      const settings = { reach: this.reach(), pull: this.pull(), gap: this.gap() }
      this.magnet = startMagnet(this.stage().nativeElement, { ...settings, onNear: (is) => this.near.set(is) })
    })
    inject(DestroyRef).onDestroy(() => this.magnet?.stop())
  }

  protected click() {
    this.magnet?.ripple()
    this.press.emit()
  }
}
