// Animated text, cut into letters. The movement is in the CSS. Angular 17.1 or newer, no packages needed.
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'

@Component({
  selector: 'app-animated-text',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <p class="text" [style.--pace]="pace() + 'ms'">
      <span class="spoken">{{ text() }}</span>
      <span class="letters" [style.--count]="letters().length" aria-hidden="true">
        @for (letter of letters(); track $index) {<span class="letter" [style.--i]="$index">{{ letter }}</span>}
      </span>
    </p>
  `,
  styles: `
    /* @include {effect}/AnimatedText.module.css */
  `,
})
export class AnimatedText {
  readonly text = input('Hello World!')
  readonly pace = input(80) // ms

  protected readonly letters = computed(() => [...this.text()])
}
