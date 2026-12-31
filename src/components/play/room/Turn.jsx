// Turning the table on the own screen: a button while the game runs, a row of
// choices before it. Both show nothing for a game whose table has one way to lie.
import CategoryRail from '../../redesign/ui/CategoryRail'
import { Button } from '../../ui'
import { lying, TURNS, useLying, WAYS } from '../games/lying'

/** The table as it will lie after the press, and the way it gets there. */
const Sign = ({ upright }) => (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    {upright ? <><rect x="2" y="3.5" width="10" height="17" rx="2.5" /><path d="M2 12h10M21.5 17.5A9 9 0 0 0 16 6.5M19.5 4.5l-3.8 1.9 1.9 3.8" /></>
      : <><rect x="3.5" y="12" width="17" height="10" rx="2.5" /><path d="M12 12v10M6.5 2.5A9 9 0 0 1 17.5 8M19.5 4.5l-1.9 3.8-3.8-1.9" /></>}
  </svg>
)

export function TurnButton({ game }) {
  const { across } = useLying(game), what = across ? 'Turn the table upright' : 'Lay the table sideways'
  if (!TURNS.includes(game)) return null
  return <Button variant="bare" className="frame-button" aria-label={what} title={what} onClick={() => lying.choose(game, across ? 'upright' : 'across')}><Sign upright={across} /></Button>
}

export function YourView({ game }) {
  const { way } = useLying(game)
  if (!TURNS.includes(game)) return null
  return (
    <section className="luxe-card p-5" aria-label="Your view">
      <h2 className="text-h3 text-ink-1">Your view</h2>
      <p className="mb-3 mt-1 text-sm text-ink-2">How the table lies on your screen. Everybody has their own.</p>
      <CategoryRail label="Your view" small marks={false} value={way} onChange={(v) => lying.choose(game, v)} options={WAYS} cell={84} />
    </section>
  )
}
