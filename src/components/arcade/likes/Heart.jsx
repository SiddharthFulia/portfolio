// The heart of a game: one press likes it, the next takes it back. It answers at once
// and says so when the like could not be kept (store.js). Nobody needs an account.
//
//   <Heart game="tetris" title="Tetris" />            a button like those in the bar of a game
//   <Heart game="tetris" title="Tetris" look="card" />  on a picture. Lay it over the picture,
//                                                     not into the link: a button in a link is neither
//   <Heart game="play-tin-tanks" … />                 a game with other people
//   <EndHeart />                                      on the end card, knows its game from <HeartOf>
//
// `game` is what the server calls it: gameId(slug) in store.js. The number is only there
// when somebody likes the game.
import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { Button } from '../../ui'
import { press, useGame } from './store'
import { playedInWords, playsInWords, short } from './words'
import './heart.css'

const DRAWN = 'M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z'
// Enter and Space on the heart are not for the game as well, which listens on the window.
const keep = (e) => { if (e.key === 'Enter' || e.key === ' ') e.stopPropagation() }
// Pressed with the mouse it leaves the focus where it is: on "Play again", or with the game.
const stay = (e) => e.preventDefault()

export default function Heart({ game, title, look = 'bar', className = '' }) {
  const { on, likes, error } = useGame(game)
  const [moves, setMoves] = useState(null) // only a press moves it, not a number that arrives
  // A finger that wanted what stood here a moment ago (Pause, or the game itself) likes nothing.
  const since = useRef(0)
  useEffect(() => { since.current = performance.now() }, [game])
  const name = title ? `Like ${title}` : 'Like this game'
  return (
    <span className={`heart ${className}`} data-look={look}>
      <Button
        variant="bare"
        className="heart-press"
        aria-pressed={on}
        aria-label={likes ? `${name}, ${likes.toLocaleString('en')} ${likes === 1 ? 'like' : 'likes'}` : name}
        title={on ? 'You like this game' : 'Like this game'}
        data-on={on || undefined}
        data-moves={moves ?? undefined}
        onMouseDown={stay}
        onKeyDown={keep}
        onClick={() => { if (performance.now() - since.current > 350) { setMoves(on ? 'off' : 'on'); press(game) } }}
      >
        <span className="heart-in">
          <span className="heart-drawn" aria-hidden="true">
            <i />
            <svg viewBox="0 0 24 24"><path className="heart-line" d={DRAWN} /><path className="heart-full" d={DRAWN} /><path className="heart-glint" d="M5 8.6c0-1.5.9-2.5 2.2-2.7" /></svg>
          </span>
          {likes > 0 && <b key={moves ? likes : 'n'} aria-hidden="true">{short(likes)}</b>}
        </span>
      </Button>
      {error && <span role="alert" className="heart-said">{error}</span>}
    </span>
  )
}

/** The game a page is about, for the heart on its end card. */
export const HeartOf = createContext(null)

/** In the corner of the end card, with a line about how much it is played where there is room. */
export function EndHeart() {
  const game = useContext(HeartOf)
  return game && <EndOf game={game} />
}
function EndOf({ game }) {
  const words = playedInWords(useGame(game))
  return (
    <>
      <Heart game={game} look="end" />
      {words && <p className="heart-played">{words}</p>}
    </>
  )
}

/** On a card with a picture on top: the heart in the corner of the picture, and below it how often it was played, from ten plays on. */
export function CardHeart({ game, title }) {
  const plays = playsInWords(useGame(game).plays)
  return (
    <div className="heart-card">
      <Heart game={game} title={title} look="card" />
      {plays && <span className="heart-plays">{plays}</span>}
    </div>
  )
}
