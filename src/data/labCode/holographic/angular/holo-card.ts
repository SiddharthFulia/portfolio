// A foil trading card that tilts and shines under the pointer. Angular 17.1 or newer, no packages needed.
import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core'

type Stat = { name: string; value: number }

const STATS: Stat[] = [
  { name: 'Focus', value: 97 },
  { name: 'Night sight', value: 94 },
  { name: 'Hearing', value: 89 },
  { name: 'Patience', value: 92 },
  { name: 'Small talk', value: 41 },
]

@Component({
  selector: 'app-holo-card',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="holder"
      [class.held]="at()"
      [style.--x]="at()?.x"
      [style.--y]="at()?.y"
      (pointerdown)="move($event)"
      (pointermove)="move($event)"
      (pointerleave)="at.set(null)"
    >
      <article class="card">
        <p class="top"><span>Legendary</span> <span>1 of 1</span></p>
        <div class="seal" aria-hidden="true">{{ title()[0] }}</div>
        <h2 class="title">{{ title() }}</h2>
        <p class="kind">{{ kind() }}</p>
        <dl class="stats">
          @for (stat of stats(); track stat.name) {
            <div [style.--value]="stat.value" [style.--i]="$index">
              <dt>{{ stat.name }}</dt>
              <dd>{{ stat.value }}</dd>
            </div>
          }
        </dl>
      </article>
    </div>
  `,
  styles: `
    /* @include core/HoloCard.module.css */
  `,
})
export class HoloCard {
  readonly title = input('Night Owl')
  readonly kind = input('Keeper of the late hours')
  readonly stats = input(STATS)

  // Where the pointer is on the card, or null. The CSS makes the tilt, the foil and the light of it.
  protected readonly at = signal<{ x: number; y: number } | null>(null)

  protected move(event: PointerEvent) {
    const { left, top, width, height } = (event.currentTarget as HTMLElement).getBoundingClientRect()
    this.at.set({ x: (event.clientX - left) / width, y: (event.clientY - top) / height })
  }
}
