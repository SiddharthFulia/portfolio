// A card of glass: it cracks where you press it and falls in pieces, and the next one stands behind it. Angular 17.1 or newer, no packages needed.
import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core'
import { shatter } from './shatter'

// @include core/cards.js

@Component({
  selector: 'app-shatter-card',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button type="button" class="card" [style.background]="card().look" (click)="press($event)">
      <strong>{{ card().title }}</strong>
      <span>{{ card().line }}</span>
    </button>
  `,
  styles: `
    /* @include core/ShatterCard.module.css */
  `,
})
export class ShatterCard {
  readonly cracks = input(10)    // that run from the hit to the edges
  readonly gravity = input(2600) // px a second, every second
  readonly spin = input(160)     // degrees a second
  readonly cards = input(CARDS)

  private readonly at = signal(0)
  protected readonly card = computed(() => this.cards()[this.at() % this.cards().length])

  // The pieces are copies of the card as it is now, so the next one can take its place at once.
  protected press(event: MouseEvent) {
    const settings = { cracks: this.cracks(), gravity: this.gravity(), spin: this.spin() }
    shatter(event.currentTarget as HTMLElement, event, settings)
    this.at.update((at) => at + 1)
  }
}
