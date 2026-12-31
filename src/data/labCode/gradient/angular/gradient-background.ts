// A box with a gradient that wanders slowly behind its content, or stands still. Angular 18 or newer, no packages needed.
import { ChangeDetectionStrategy, Component, input } from '@angular/core'

@Component({
  selector: 'app-gradient-background',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="box" [class.moving]="moving()"><ng-content>Any content</ng-content></div>
  `,
  styles: `
    /* @include core/GradientBackground.module.css */
  `,
})
export class GradientBackground {
  readonly moving = input(true)
}
