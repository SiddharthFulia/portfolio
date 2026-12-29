// One player, above or below the board: who they are, what they are doing,
// what they have taken, and their clock. For the variants it also carries the
// count that decides the game.
import { InlineThinkOrb } from '../loaders/ThinkOrb'
import { Clock } from './Clocks'

const LETTER = { queen: 'Q', rook: 'R', bishop: 'B', knight: 'N', pawn: 'P' }

export default function PlayerStrip({
  color, name, note, isTurn, thinking, material, pieceSet = 'cburnett', clock, baseMs, tally, pocket, outcome,
}) {
  const other = color === 'white' ? 'black' : 'white'
  const taken = material?.lost[other] || []
  const lead = material ? (color === 'white' ? material.lead : -material.lead) : 0
  return (
    <div className="relative flex min-h-[40px] items-center gap-2.5 px-0.5">
      <span
        className={`relative grid h-8 w-8 shrink-0 place-items-center rounded-lg border transition-[border-color,box-shadow] duration-200 ${
          isTurn ? 'border-accent shadow-[0_0_0_3px_rgb(var(--accent-c)/0.22)]' : 'border-line-strong'
        } ${color === 'white' ? 'bg-[#f4ead7]' : 'bg-[#4a3a30]'}`}
        aria-hidden
      >
        <img src={`/piece/${pieceSet}/${color[0]}K.svg`} alt="" width="26" height="26" className="h-[26px] w-[26px]" />
      </span>

      <div className="min-w-0">
        <p className="flex items-center gap-2 text-[13px] font-semibold leading-tight text-ink-1">
          <span className="truncate">{name}</span>
          {thinking && (
            <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-ink-2">
              <InlineThinkOrb state="solving" aria-label="" /> thinking
            </span>
          )}
          {outcome && (
            <span className={`gb-pop rounded px-1.5 py-0.5 text-[11px] font-bold ${
              outcome === 'won' ? 'bg-accent text-accent-ink' : 'bg-surface-2 text-ink-2'
            }`}>{outcome === 'won' ? 'Won' : outcome === 'lost' ? 'Lost' : 'Draw'}</span>
          )}
        </p>
        <div className="flex h-[16px] items-center">
          {taken.length > 0 && !pocket ? (
            <span className="flex items-center" aria-label={`Has taken ${taken.length} pieces`}>
              {taken.map((role, i) => (
                <img key={`${role}-${i}`} src={`/piece/${pieceSet}/${other[0]}${LETTER[role]}.svg`} alt="" width="16" height="16"
                  className={`gb-pop h-4 w-4 rounded-[3px] ${i && taken[i - 1] === role ? '-ml-[9px]' : i ? '-ml-0.5' : ''} ${other === 'black' ? 'bg-[#d8c8ae]' : ''}`}
                  style={other === 'black' ? { background: 'none', filter: 'drop-shadow(0 0 0.6px rgb(255 255 255 / 0.9))' } : { filter: 'drop-shadow(0 0 0.6px rgb(0 0 0 / 0.7))' }} />
              ))}
              {lead > 0 && <span className="ml-1.5 text-[11px] font-semibold tabular-nums text-ink-2">+{lead}</span>}
            </span>
          ) : note && <span className="truncate text-[11px] text-ink-2">{note}</span>}
        </div>
      </div>

      <div className="ml-auto flex shrink-0 items-center gap-2">
        {tally}
        {pocket}
        {baseMs ? <Clock clock={clock} color={color} baseMs={baseMs} /> : null}
      </div>
      {thinking && <span className="gb-think rounded-full" aria-hidden />}
    </div>
  )
}

/** Three-check: one light per check given. */
export function CheckLights({ given }) {
  return (
    <span className="flex items-center gap-1" aria-label={`${given} of 3 checks given`}>
      {[0, 1, 2].map(i => (
        <i key={`${i}-${i < given}`} className={`block h-3.5 w-3.5 rounded-full border-2 ${
          i < given ? 'gb-pop border-[#f43f5e] bg-[#f43f5e] shadow-[0_0_10px_rgb(244_63_94/0.8)]' : 'border-line-strong'
        }`} />
      ))}
    </span>
  )
}

/** Horde / Antichess: pieces left. */
export function PiecesLeft({ count, label }) {
  return (
    <span className="flex items-baseline gap-1 text-[12px] text-ink-2">
      <b key={count} className="gb-pop inline-block text-base font-bold tabular-nums text-ink-1">{count}</b> {label}
    </span>
  )
}

/** Racing Kings: how far the king has come. */
export function RaceTrack({ rank }) {
  return (
    <span className="relative block h-2 w-20 overflow-hidden rounded-full bg-surface-2 sm:w-28" role="meter" aria-label="Rank reached" aria-valuemin={1} aria-valuemax={8} aria-valuenow={rank}>
      <i className="absolute inset-0 origin-left rounded-full bg-[#34d399] transition-transform duration-300 ease-out motion-reduce:transition-none"
        style={{ transform: `scaleX(${rank / 8})` }} />
    </span>
  )
}
