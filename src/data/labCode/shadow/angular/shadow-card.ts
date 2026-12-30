// A card with a stack of shadows. Angular 18 or newer, no packages needed. The shadows are the first line of the styles.
import { ChangeDetectionStrategy, Component, input } from '@angular/core'

@Component({
  selector: 'app-shadow-card',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="card" [style.--shadows]="shadows()?.join(', ')"><ng-content>Any content</ng-content></div>
  `,
  styles: `
    /* @include core/ShadowCard.module.css */
  `,
})
export class ShadowCard {
  // For one card that needs others than the rest: a string for each layer.
  readonly shadows = input<string[]>()
}
