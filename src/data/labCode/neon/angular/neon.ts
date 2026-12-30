// A neon sign that lights up letter by letter and flickers now and then. Angular 17.1 or newer, no packages needed.
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'

@Component({
  selector: 'app-neon',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="wall" [style.--color]="color()" [style.--subcolor]="subcolor()" [style.--glow]="glow()" [style.--flicker]="flicker() + 's'">
      @for (line of lines(); track line.sub) {
        <p class="line" [class.sub]="line.sub">
          <span class="spoken">{{ line.words }}</span>
          <span aria-hidden="true">
            @for (letter of line.letters; track $index) {<span class="letter" [style.--i]="line.after + $index">{{ letter }}</span>}
          </span>
        </p>
      }
    </div>
  `,
  styles: `
    /* @include core/Neon.module.css */
  `,
})
export class Neon {
  readonly text = input('Full-Stack AI')
  readonly subtext = input('Engineer')
  readonly color = input('#00ffff')
  readonly subcolor = input('#ff32a0')
  readonly glow = input(1)    // 0.5 is faint, 2 floods the wall
  readonly flicker = input(4) // seconds from one flicker to the next

  // after: how many letters light up before this line does
  protected readonly lines = computed(() => [
    { words: this.text(), letters: [...this.text()], after: 0, sub: false },
    { words: this.subtext(), letters: [...this.subtext()], after: this.text().length, sub: true },
  ])
}
