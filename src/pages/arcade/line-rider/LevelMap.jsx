// The way up the mountain: four parts with six levels each, how many stars each
// one has, and the free valley below them.
import { Lock, Star, X } from 'lucide-react'
import { Button } from '../../../components/ui'
import { LEVELS, PARTS } from './levels'
import { VALLEY, allStars } from './progress'

const EACH = LEVELS.length / PARTS.length
// How high each stop of the trail lies, in pixels.
const UP = [6, 0, 8, 2, 9, 3]

export default function LevelMap({ progress, place, onPick, onClose }) {
  return (
    <div className="lr-map" role="group" aria-label="All levels" data-lenis-prevent>
      <div className="lr-map-in">
        <div className="lr-map-head">
          <h2>All levels</h2>
          <p><Star size={18} aria-hidden="true" /> {allStars(progress)} of {LEVELS.length * 3} stars</p>
          <Button variant="ghost" icon={<X size={20} />} aria-label="Close the map" className="lr-map-close" onClick={onClose} />
        </div>
        <div className="lr-parts">
          {PARTS.map((name, part) => (
            <section key={name} className="lr-part" data-part={part}>
              <h3>{name}</h3>
              <ol>
                <svg viewBox="0 0 600 60" preserveAspectRatio="none" aria-hidden="true"><path d={`M${UP.map((u, i) => `${50 + i * 100} ${22 + u}`).join('L')}`} /></svg>
                {LEVELS.slice(part * EACH, part * EACH + EACH).map((level, k) => {
                  const i = part * EACH + k, locked = i >= progress.open, stars = progress.stars[i]
                  return (
                    <li key={level.name} style={{ '--up': `${UP[k]}px` }}>
                      <Button
                        variant="bare" className="lr-stop" disabled={locked} title={level.name}
                        aria-label={`Level ${i + 1}, ${level.name}${locked ? ', not open yet' : stars === undefined ? '' : `, ${stars} of 3 stars`}`}
                        aria-current={place === i ? 'step' : undefined} data-done={stars !== undefined || undefined}
                        onClick={() => onPick(i)}
                      >
                        <span className="lr-stop-no">{locked ? <Lock size={16} aria-hidden="true" /> : i + 1}</span>
                        <span className="lr-stop-stars" aria-hidden="true">{[0, 1, 2].map((n) => <Star key={n} size={11} fill={n < stars ? 'currentColor' : 'none'} data-on={n < stars || undefined} />)}</span>
                      </Button>
                    </li>
                  )
                })}
              </ol>
            </section>
          ))}
        </div>
        <Button className="lr-valley" variant={place === VALLEY ? 'tonal' : 'secondary'} onClick={() => onPick(VALLEY)}>
          The free valley: draw as far as you like
        </Button>
      </div>
    </div>
  )
}
