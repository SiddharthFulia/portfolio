// Northern lights over a dark ridge, painted with CSS alone. Angular 17.1 or newer, no packages needed.
// What you put inside stands in front of the sky.
import { ChangeDetectionStrategy, Component, input } from '@angular/core'

@Component({
  selector: 'app-aurora',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="sky" [style.--brightness]="brightness()" [style.--pace]="pace()">
      <div class="stars"></div>
      <div class="lights"><i></i><i></i><i></i><i></i><i></i></div>
      <div class="ridge"></div>
      <div class="content"><ng-content /></div>
    </div>
  `,
  styles: `
    /* @include core/Aurora.module.css */
  `,
})
export class Aurora {
  readonly brightness = input(1) // 0.5 is faint, 1.5 is a storm
  readonly pace = input(1)       // 2 is twice as fast
}
