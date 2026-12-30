// A row of badges that never stops. Hovering holds it. Angular 17.1 or newer, no packages needed.
import { ChangeDetectionStrategy, Component, input } from '@angular/core'

type Badge = { name: string; color: string }

const BADGES: Badge[] = [
  { name: 'React', color: '#61dafb' },
  { name: 'Next.js', color: '#ffffff' },
  { name: 'Node.js', color: '#68a063' },
  { name: 'Python', color: '#3776ab' },
  { name: 'TypeScript', color: '#3178c6' },
  { name: 'MongoDB', color: '#47a248' },
  { name: 'PostgreSQL', color: '#4169e1' },
]

@Component({
  selector: 'app-marquee',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="marquee" [style.--seconds]="seconds() + 's'" [style.--gap]="gap() + 'px'">
      <div class="track" [class.reverse]="reverse()">
        @for (copy of [false, true]; track copy) {
          <ul class="list" [attr.aria-hidden]="copy">
            @for (badge of badges(); track badge.name) {
              <li class="badge" [style.--color]="badge.color">{{ badge.name }}</li>
            }
          </ul>
        }
      </div>
    </div>
  `,
  styles: `
    /* @include core/Marquee.module.css */
  `,
})
export class Marquee {
  readonly badges = input(BADGES)
  readonly seconds = input(30) // one full round
  readonly gap = input(16)     // px between two badges
  readonly reverse = input(false)
}
