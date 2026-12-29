// Who made the parts this page stands on. The engine is other people's work
// under the GPL-3.0, so it is named here with a link to its source.
const LINK = 'font-medium text-ink-1 underline decoration-ink-3/50 underline-offset-2 transition-colors hover:text-accent hover:decoration-accent'

export default function Credits() {
  return (
    <p className="mx-auto mt-14 max-w-3xl text-center text-[12.5px] leading-relaxed text-ink-2">
      The engine is <a className={LINK} href="https://stockfishchess.org" target="_blank" rel="noreferrer">Stockfish</a>, free
      software under the <a className={LINK} href="https://www.gnu.org/licenses/gpl-3.0.html" target="_blank" rel="noreferrer">GPL-3.0</a>.
      The version in your browser is Stockfish 18 by{' '}
      <a className={LINK} href="https://github.com/nmrugg/stockfish.js" target="_blank" rel="noreferrer">stockfish.js (source)</a>.
      Board, variant rules, piece sets and puzzles come from <a className={LINK} href="https://github.com/lichess-org" target="_blank" rel="noreferrer">Lichess</a>.
    </p>
  )
}
