// All levels of a game on one page: a trail per part, what is done, what is
// open. It lies over the board as GameShell's `overlay`.
//   parts: [{ name: 'The meadow', hue: '#55cdb7', levels: [{ name, done, locked, stars, note, art, time }] }]
//   here:  the level being played, counted through all parts
// `stars` (0 to 3) only for games that give them. `note` is a short word under
// a level that is done, for games that count something else: "2 under par".
// `time` is the best time of a level in milliseconds (lib/player/times.js).
// `art` is a small picture of the level in the place of its number, for games
// whose levels one knows by their shape; the number and the name then stand below it.
import { Fragment } from 'react'
import { Lock, Star, X } from 'lucide-react'
import { Button } from '../ui'
import { clockOf } from './scoreboard/boards'
import './level-map.css'

// How high each stop of the trail lies, in pixels.
const UP = [6, 0, 8, 2, 9, 3, 7, 1]

export default function LevelMap({ title = 'All levels', summary, parts, here, onPick, onClose, children }) {
  let count = 0
  return (
    <div className="lm" role="group" aria-label={title} data-lenis-prevent>
      <div className="lm-in">
        <div className="lm-head">
          <h2>{title}</h2>
          {summary && <p>{summary}</p>}
          <Button variant="ghost" icon={<X size={20} />} aria-label="Close the map" className="lm-close" onClick={onClose} />
        </div>
        <div className="lm-parts" data-one={parts.length === 1 || undefined}>
          {parts.map((part) => {
            const n = part.levels.length, first = count
            count += n
            return (
              <section key={part.name} className="lm-part" style={{ '--part': part.hue, '--n': n }}>
                <h3>{part.name}</h3>
                <ol>
                  <svg viewBox={`0 0 ${n * 100} 60`} preserveAspectRatio="none" aria-hidden="true"><path d={`M${part.levels.map((_, i) => `${50 + i * 100} ${22 + UP[i % UP.length]}`).join('L')}`} /></svg>
                  {part.levels.map((level, k) => {
                    const i = first + k, starred = level.stars !== undefined
                    const about = level.locked ? 'not open yet' : starred ? `${level.stars} of 3 stars` : level.done ? level.note || 'done' : ''
                    return (
                      <li key={level.name ?? i} style={{ '--up': `${UP[k % UP.length]}px` }}>
                        <Button
                          variant="bare" className="lm-stop" data-art={level.art ? true : undefined} disabled={level.locked} title={level.name}
                          aria-label={[`Level ${i + 1}`, level.name, about, level.time && `best time ${clockOf(level.time)}`].filter(Boolean).join(', ')}
                          aria-current={here === i ? 'step' : undefined} data-done={level.done || undefined}
                          onClick={() => onPick(i)}
                        >
                          {level.art
                            ? <><span className="lm-art">{level.art}{level.locked && <Lock size={16} aria-hidden="true" />}</span><span className="lm-num"><b>{i + 1}</b> <span>{level.name}</span></span></>
                            : <span className="lm-no">{level.locked ? <Lock size={16} aria-hidden="true" /> : i + 1}</span>}
                          {starred ? <span className="lm-stars" aria-hidden="true">{[0, 1, 2].map((s) => <Star key={s} size={11} fill={s < level.stars ? 'currentColor' : 'none'} data-on={s < level.stars || undefined} />)}</span>
                            : level.note || level.time ? <span className="lm-note" aria-hidden="true">{level.note || '\u00a0'}</span> : <Fragment />}
                          {level.time ? <span className="lm-time" aria-hidden="true">{clockOf(level.time)}</span> : null}
                        </Button>
                      </li>
                    )
                  })}
                </ol>
              </section>
            )
          })}
        </div>
        {children}
      </div>
    </div>
  )
}
