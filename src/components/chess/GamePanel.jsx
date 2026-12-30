// The panel beside the board, in parts: what is happening, how the game is set
// up, walking through the moves, and the buttons.
import { useEffect, useRef, useState } from 'react'
import { Switch } from 'antd'
import {
  ArrowUpDown, ChevronFirst, ChevronLast, ChevronLeft, ChevronRight, Copy, Eye, EyeOff, Flag,
  Handshake, Maximize2, Plus, Save, Undo2, UserPlus,
} from 'lucide-react'
import { LOWEST, OWN_SCALE } from '../../lib/chessBeginner'
import { Button, Slider as BaseSlider } from '../ui'
import Segmented from './Segmented'
import TimeControlPicker from './TimeControl'

const ROUND = { handle: { borderRadius: '50%' } }
const Slider = (props) => <BaseSlider styles={ROUND} {...props} />

export const levelName = (elo) => (elo < 800 ? 'beginner' : elo < OWN_SCALE ? 'hobby player' : elo < 1500 ? 'casual player' : elo < 1800 ? 'club player' : elo < 2100 ? 'strong club player'
  : elo < 2400 ? 'expert' : elo < 2700 ? 'grandmaster' : 'beyond any human')

/** One line that always says whose turn it is; notices appear under it. */
export function Headline({ text, tone = 'plain', notice, action }) {
  const color = tone === 'busy' ? 'var(--cat-eng)' : tone === 'won' ? 'rgb(var(--accent-c))' : tone === 'lost' ? 'var(--rose)' : tone === 'go' ? 'var(--cat-game)' : 'rgb(var(--ink-3-c))'
  return (
    <div className="flex min-h-[56px] items-center gap-3 px-4 py-2" >
      <span aria-hidden className="h-2.5 w-2.5 shrink-0 rounded-full transition-colors duration-200" style={{ background: color, boxShadow: `0 0 0 4px color-mix(in srgb, ${color} 22%, transparent)` }} />
      <div className="min-w-0 flex-1" aria-live="polite">
        <p key={text} className="gb-rise truncate text-[15px] font-semibold leading-tight text-ink-1">{text}</p>
        {notice && (
          <p key={notice.id} className={`gb-rise mt-0.5 text-[12.5px] leading-snug ${
            notice.kind === 'error' ? 'text-[color-mix(in_srgb,theme(colors.accent.rose)_55%,rgb(var(--ink-1-c)))]' : 'text-ink-2'
          }`}>{notice.text}</p>
        )}
      </div>
      {action}
    </div>
  )
}

const Row = ({ label, value, children }) => (
  <div>
    <p className="mb-1.5 flex items-baseline justify-between gap-2 text-[12.5px] font-medium text-ink-2">
      <span>{label}</span>
      {value && <span className="font-semibold tabular-nums text-ink-1">{value}</span>}
    </p>
    {children}
  </div>
)

export function Setup({
  engineMode, playerColor, onSide, elo, setElo, depth, setDepth, lines, setLines,
  timeControl, setTimeControl, queens, setQueens, onStart,
}) {
  // The slider answers at once; the engine is only told when it rests.
  const [level, setLevel] = useState(elo)
  useEffect(() => setLevel(elo), [elo])
  return (
    <div className="gb-rise space-y-3.5 px-4 pb-4 pt-1">
      {engineMode === 'play' && (
        <>
          <Row label="You play">
            <Segmented label="Your side" value={playerColor} onChange={onSide}
              options={[{ value: 'white', label: 'White' }, { value: 'random', label: 'Random' }, { value: 'black', label: 'Black' }]} />
          </Row>
          <Row label="The engine plays like" value={`${level}, ${levelName(level)}`}>
            <Slider className="!mx-1.5 !my-1" min={LOWEST} max={3190} step={10} value={level} tooltip={{ open: false }}
              ariaLabelForHandle="Engine strength" onChange={setLevel} onChangeComplete={setElo} />
          </Row>
        </>
      )}
      {engineMode === 'analyze' ? (
        <>
          <Row label="Depth" value={`${depth} half-moves`}>
            <Slider className="!mx-1.5 !my-1" accent="cyan" min={6} max={22} value={depth} tooltip={{ open: false }}
              ariaLabelForHandle="Depth" onChange={setDepth} />
          </Row>
          <Row label="Best lines" value={lines}>
            <Slider className="!mx-1.5 !my-1" accent="violet" min={1} max={5} dots value={lines} tooltip={{ open: false }}
              ariaLabelForHandle="Number of best lines" onChange={setLines} />
          </Row>
        </>
      ) : (
        <Row label="Clock" value={timeControl.baseMs ? `${timeControl.label}, ${timeControl.short}` : null}>
          <TimeControlPicker value={timeControl} onChange={setTimeControl} />
        </Row>
      )}
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[12.5px] font-medium text-ink-2">
        <span>Always promote to a queen</span>
        <span className="flex items-center gap-3">
          {['white', 'black'].filter(c => engineMode !== 'play' || c === playerColor).map(c => (
            <label key={c} className="flex min-h-[32px] cursor-pointer items-center gap-2 [@media(pointer:coarse)]:min-h-[44px]">
              {engineMode !== 'play' && (c === 'white' ? 'White' : 'Black')}
              <Switch size="small" checked={queens[c]} onChange={v => setQueens(c, v)} aria-label={`Always promote to a queen for ${c}`} />
            </label>
          ))}
        </span>
      </div>
      {onStart && (
        <Button variant="primary" onClick={onStart} block className="!min-h-[44px] !rounded-xl !text-[14px] !font-semibold">Start the game</Button>
      )}
    </div>
  )
}

export function MoveNav({ ply, last, onPly }) {
  const steps = [
    ['First move', ChevronFirst, 0, ply === 0], ['One move back', ChevronLeft, ply - 1, ply === 0],
    ['One move on', ChevronRight, ply + 1, ply >= last], ['Latest move', ChevronLast, last, ply >= last],
  ]
  return (
    <div className="grid grid-cols-4 gap-1 px-3 py-1.5" role="group" aria-label="Walk through the game">
      {steps.map(([name, Icon, to, off]) => (
        <button key={name} type="button" aria-label={name} title={name} disabled={off} onClick={() => onPly(to)}
          className="grid h-9 place-items-center rounded-lg text-ink-2 transition-colors enabled:hover:bg-surface-2 enabled:hover:text-ink-1 disabled:opacity-30 [@media(pointer:coarse)]:h-11">
          <Icon size={18} aria-hidden />
        </button>
      ))}
    </div>
  )
}

export function Tool({ icon: Icon, label, onClick, disabled, active, confirm, title }) {
  const [armed, setArmed] = useState(false)
  const timer = useRef()
  useEffect(() => () => clearTimeout(timer.current), [])
  const press = () => {
    if (!confirm || armed) { clearTimeout(timer.current); setArmed(false); onClick(); return }
    setArmed(true)
    timer.current = setTimeout(() => setArmed(false), 3000)
  }
  return (
    <button type="button" onClick={press} disabled={disabled} aria-pressed={active} title={title || label}
      className={`flex h-[52px] flex-col items-center justify-center gap-1 rounded-xl px-0.5 text-[11px] font-medium leading-none transition-[background-color,color,transform] duration-150 active:scale-95 disabled:pointer-events-none disabled:opacity-35 ${
        armed ? 'bg-[#e11d48] text-white' : active ? 'bg-accent/15 text-accent' : 'text-ink-2 hover:bg-surface-2 hover:text-ink-1'
      }`}>
      <Icon size={18} strokeWidth={2} aria-hidden />
      <span className="whitespace-nowrap">{armed ? confirm : label}</span>
    </button>
  )
}

export function Toolbar({ onUndo, onDraw, onResign, onNew, onSave, onFlip, evalShown, onEval, onFullscreen, onCopy, onChallenge, playing, started }) {
  return (
    <div className="grid grid-cols-5 gap-1 px-3 py-2" role="toolbar" aria-label="Game">
      <Tool icon={Undo2} label="Take back" onClick={onUndo} disabled={!onUndo} />
      <Tool icon={Handshake} label="Draw" onClick={onDraw} disabled={!onDraw} confirm="Offer?" title="Offer a draw" />
      <Tool icon={Flag} label="Resign" onClick={onResign} disabled={!onResign} confirm="Give up?" />
      <Tool icon={Plus} label="New game" onClick={onNew} confirm={playing ? 'Sure?' : null} />
      <Tool icon={Save} label="Save" onClick={onSave} disabled={!started} />
      <Tool icon={ArrowUpDown} label="Flip" onClick={onFlip} title="Turn the board around" />
      <Tool icon={evalShown ? Eye : EyeOff} label="Evaluation" onClick={onEval} disabled={!onEval} active={!!evalShown} title="Show who is better" />
      <Tool icon={Maximize2} label="Full screen" onClick={onFullscreen} />
      <Tool icon={Copy} label="Copy PGN" onClick={onCopy} disabled={!started} />
      <Tool icon={UserPlus} label="Challenge" onClick={onChallenge} disabled={!onChallenge} title="Play a friend online" />
    </div>
  )
}
