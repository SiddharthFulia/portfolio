// The tools under the board (beside it on a phone held sideways), and the one
// big button.
import { Eraser, Eye, Map as MapIcon, Move, Pencil, Play, Redo2, Rewind, Save, Sparkles, Square, Trash2, Undo2 } from 'lucide-react'
import { Button } from '../../../components/ui'
import { INKS } from './world'
import { Ink } from './Panel'
import '../../../styles/picked.css'

export const KINDS = {
  snow:   ['Snow', 'Plain line'],
  fast:   ['Red', 'Red line: pushes him on'],
  bounce: ['Violet', 'Violet line: throws him back up'],
  slow:   ['Green', 'Green line: slows him down'],
}

// A short piece of the line, with the pattern it has on the board.
function Swatch({ kind }) {
  const { edge, fill, shine } = INKS[kind]
  return (
    <svg width="34" height="18" viewBox="0 0 34 18" fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {kind === 'slow' && <path d="M7 11V4M13 11V3M19 11V3M25 11V4" stroke={fill} strokeWidth="2" />}
      <path d="M4 12h26" stroke={edge || '#7f9cc8'} strokeWidth="9" /><path d="M4 12h26" stroke={fill} strokeWidth="5.6" />
      {kind === 'fast' && <path d="M8 9.8 11 12l-3 2.2M16 9.8l3 2.2-3 2.2M24 9.8l3 2.2-3 2.2" stroke={shine} strokeWidth="1.8" />}
      {kind === 'bounce' && <path d="M6 12c1-4 5-4 6 0M14 12c1-4 5-4 6 0M22 12c1-4 5-4 6 0" stroke={shine} strokeWidth="1.8" />}
    </svg>
  )
}

const Tool = ({ icon: Icon, children, ...rest }) => (
  <Button variant="bare" className="lr-tool picked-glass" {...rest}><Icon size={20} aria-hidden="true" /><span>{children}</span></Button>
)

export default function Dock({ valley, kinds, tool, kind, full, left, live, riding, empty, canUndo, canRedo, saved, ready, helps, wide, onKind, onTool, onUndo, onRedo, onClear, onMap, onSend, onStop, onShow, onHome, onDemo, onSave }) {
  const many = kinds.length > 1
  return (
    // A clicked button gives the keys back to the board; one reached by Tab keeps them.
    <div className="lr-dock" data-many={many || undefined} data-valley={valley || undefined} onClick={(e) => { if (e.detail > 0) e.target.closest('button')?.blur() }}>
      <div className="lr-tools">
        {many && (
          <div className="lr-kinds" role="group" aria-label="Lines">
            {kinds.map((k) => (
              <Button key={k} variant="bare" className="lr-kind picked-glass" style={{ '--pick': INKS[k].fill }} title={KINDS[k][1]} aria-label={KINDS[k][1]} aria-pressed={tool === 'draw' && kind === k} disabled={riding} onClick={() => onKind(k)}>
                <Swatch kind={k} /><span>{KINDS[k][0]}</span>
                {full[k] < Infinity && <Ink live={live} left={left[k]} full={full[k]} kind={k} />}
              </Button>
            ))}
          </div>
        )}
        <div className="lr-row" role="group" aria-label="Tools">
          {!many && <Tool icon={Pencil} aria-pressed={tool === 'draw'} disabled={riding} onClick={() => onTool('draw')}>Draw</Tool>}
          <Tool icon={Eraser} aria-pressed={tool === 'erase'} disabled={riding} onClick={() => onTool('erase')}>Erase</Tool>
          {valley && <Tool icon={Move} aria-pressed={tool === 'move'} disabled={riding} title="Move the picture" onClick={() => onTool('move')}>Move</Tool>}
          <Tool icon={Undo2} disabled={riding || !canUndo} onClick={onUndo}>Undo</Tool>
          <Tool icon={Redo2} disabled={riding || !canRedo} onClick={onRedo}>Redo</Tool>
          <Tool icon={Trash2} disabled={riding || empty} title="Clear the board" onClick={onClear}>Clear</Tool>
          {valley && <Tool icon={Rewind} disabled={riding} title="Back to the start" onClick={onHome}>Start</Tool>}
          {valley && <Tool icon={Sparkles} disabled={riding} title="A track to look at" onClick={onDemo}>Demo</Tool>}
          {valley && <Tool icon={Save} disabled={riding || empty} title="Save this track in the browser" onClick={onSave}>{saved ? 'Saved' : 'Save'}</Tool>}
          <Tool icon={MapIcon} title="All levels" onClick={onMap}>{wide ? 'Levels' : 'Map'}</Tool>
        </div>
      </div>
      <div className="lr-go">
        {helps && !riding && <Button size="large" className="lr-show" icon={<Eye size={20} aria-hidden="true" />} onClick={onShow}>Show me</Button>}
        {riding
          ? <Button size="large" variant="danger" className="lr-send" icon={<Square size={17} fill="currentColor" aria-hidden="true" />} onClick={onStop}>Stop</Button>
          : <Button size="large" variant="primary" className="lr-send" data-ready={ready || undefined} icon={<Play size={19} fill="currentColor" aria-hidden="true" />} onClick={onSend}>Send the rider</Button>}
      </div>
    </div>
  )
}
