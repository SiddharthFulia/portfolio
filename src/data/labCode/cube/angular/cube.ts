// A cube that turns by itself. Drag it and it spins on for a while. Angular 17.3 or newer, no packages needed.
import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, afterNextRender, inject, input, viewChild } from '@angular/core'
import { startCube } from './startCube'

type Face = { name: string; from: string; to: string }

// front, back, right, left, top, bottom
const FACES: Face[] = [
  { name: 'React', from: '#0d9488', to: '#06b6d4' },
  { name: 'Node.js', from: '#16a34a', to: '#4ade80' },
  { name: 'Python', from: '#ca8a04', to: '#facc15' },
  { name: 'MongoDB', from: '#15803d', to: '#22c55e' },
  { name: 'Next.js', from: '#6366f1', to: '#a78bfa' },
  { name: 'Docker', from: '#0369a1', to: '#38bdf8' },
]

@Component({
  selector: 'app-cube',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div #scene class="scene">
      <div class="cube">
        @for (face of faces(); track face.name) {
          <div class="face" [style.--from]="face.from" [style.--to]="face.to">{{ face.name }}</div>
        }
      </div>
    </div>
  `,
  styles: `
    /* @include core/Cube.module.css */
  `,
})
export class Cube {
  readonly faces = input(FACES)
  readonly speed = input(18) // degrees a second

  private readonly scene = viewChild.required<ElementRef<HTMLElement>>('scene')
  private cube?: ReturnType<typeof startCube>

  constructor() {
    // Only in the browser, once the scene is there.
    afterNextRender(() => { this.cube = startCube(this.scene().nativeElement, { speed: this.speed() }) })
    inject(DestroyRef).onDestroy(() => this.cube?.stop())
  }
}
