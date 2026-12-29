// The film as a strip: one frame per shot, in the chosen shape, with the second
// it starts at. Before there is a plan it holds an example.
//
//   <FilmStrip count={4} seconds={5} aspect="16:9" />
//   <FilmStrip count={4} seconds={5} aspect="16:9" shots={prompts} first={pictureUrl} onPick={(i) => …} />
import { Arrive } from '../redesign/motion'
import '../../styles/cinema.css'

const EXAMPLE = ['still-forest', 'samurai-walk', 'bamboo', 'still-samurai', 'samurai-turn', 'forest', 'wolves', 'neon', 'surfer', 'still-surfer', 'panda', 'still-forest']
const at = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

export default function FilmStrip({ count, seconds, aspect = '16:9', shots = null, first = '', onPick }) {
  const [w, h] = String(aspect).split(':').map(Number)
  return (
    <div data-theme="dark" className="strip" data-tall={h > w || undefined} style={{ '--ratio': w > 0 && h > 0 ? w / h : 16 / 9 }}
      tabIndex={0} role="group" aria-label={`${count} shots, ${count * seconds} seconds`}>
      <Arrive how="right" watch={count}>
        <ol className="strip-film">
          {Array.from({ length: count }, (_, i) => {
            const picture = shots ? (i === 0 ? first : '') : `/media/showreel/${EXAMPLE[i % EXAMPLE.length]}.webp`
            const Frame = onPick ? 'button' : 'div'
            return (
              <li key={i}>
                <Frame className="strip-frame" data-dim={!shots || undefined}
                  {...(onPick ? { type: 'button', onClick: () => onPick(i), 'aria-label': `Go to shot ${i + 1}` } : {})}>
                  {picture && <img src={picture} alt="" loading="lazy" />}
                  {shots && !picture && <span className="strip-text">{shots[i]}</span>}
                  <span className="strip-no"><b>{i + 1}</b><span>{at(i * seconds)}</span></span>
                </Frame>
              </li>
            )
          })}
        </ol>
      </Arrive>
    </div>
  )
}
