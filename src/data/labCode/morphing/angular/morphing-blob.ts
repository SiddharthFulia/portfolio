// A soft blob behind frosted glass that leans towards the pointer. Angular 17.1 or newer, no packages needed.
import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core'

@Component({
  selector: 'app-morphing-blob',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="stage"
      [style.--colors]="colors().join(', ')"
      [style.--turning]="turning()"
      [style.--hues]="hues() + 's'"
      [style.--size]="size() + 'px'"
      [style.--seconds]="seconds() + 's'"
      [style.--x]="at().x"
      [style.--y]="at().y"
      (pointermove)="lean($event)"
      (pointerdown)="lean($event)"
      aria-hidden="true"
    >
      <div class="blob"></div>
      <div class="glass"></div>
    </div>
  `,
  styles: `
    /* @include core/MorphingBlob.module.css */
  `,
})
export class MorphingBlob {
  readonly colors = input(['#25e2f4', '#8c2bee', '#e830ab', '#0d7ff2'])
  readonly hues = input(36)    // seconds for a walk through all hues, 0 keeps the colours
  readonly size = input(300)   // px
  readonly seconds = input(15) // one round through the six shapes

  // Takes a colour apart and turns its hue. A filter with hue-rotate() would be shorter, but it
  // makes green and yellow dark. For browsers from 2024 on.
  protected readonly turning = computed(() => this.colors().map((c) => `hsl(from ${c} calc(h + var(--hue)) s l)`).join(', '))

  // Where the pointer is, -0.5 to 0.5. The transition in the CSS does the leaning.
  protected readonly at = signal({ x: 0, y: 0 })

  protected lean(event: PointerEvent) {
    const { left, top, width, height } = (event.currentTarget as HTMLElement).getBoundingClientRect()
    this.at.set({ x: (event.clientX - left) / width - 0.5, y: (event.clientY - top) / height - 0.5 })
  }
}
