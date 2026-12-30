// Text that is drawn at random until one letter after the other is right. Angular 17.1 or newer, no packages needed.
import { ChangeDetectionStrategy, Component, DestroyRef, afterNextRender, computed, inject, input, signal } from '@angular/core'
import { startScramble } from './startScramble'

@Component({
  selector: 'app-animated-text',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <p class="text">
      <span class="spoken">{{ text() }}</span>
      <span class="letters" [style.--count]="letters().length" aria-hidden="true">
        @for (letter of letters(); track $index) {<span class="letter" [class.right]="$index < solved()">{{ letter }}</span>}
      </span>
    </p>
  `,
  styles: `
    /* @include scramble/AnimatedText.module.css */
  `,
})
export class AnimatedText {
  readonly text = input('Hello World!')
  readonly pace = input(80) // ms

  protected readonly solved = signal(0)
  private readonly drawn = signal<string[] | null>(null)
  protected readonly letters = computed(() => this.drawn() ?? [...this.text()])

  constructor() {
    let stop = () => {}
    // Only in the browser, once the letters are there.
    afterNextRender(() => {
      stop = startScramble(this.text(), this.pace(), (letters, solved) => {
        this.drawn.set(letters)
        this.solved.set(solved)
      })
    })
    inject(DestroyRef).onDestroy(() => stop())
  }
}
