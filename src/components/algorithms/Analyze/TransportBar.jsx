// TransportBar — bottom control strip for the Analyze tab. Mirrors the
// pattern from src/components/algorithms/StepControls.jsx but wires
// against the Analyze player's frame index directly rather than the
// generic viz step engine.
//
// The step buttons with the play button between them, the speed, and the
// track of all recorded steps to drag along.

import { CaretRightFilled, FastBackwardOutlined, PauseOutlined, StepBackwardOutlined, StepForwardOutlined } from '@ant-design/icons'
import { Button, Slider } from '../../ui'
import CategoryRail from '../../redesign/ui/CategoryRail'

const SPEEDS = [0.25, 0.5, 1, 2, 4].map((v) => ({ key: v, label: `${v}×` }))

export default function TransportBar({
  playing,
  onPlay,
  onPause,
  onStepBack,
  onStepForward,
  onReset,
  onScrub,
  speed = 1,
  onSpeed,
  step = 0,
  total = 0,
  disabled = false,
  reducedMotion = false,
}) {
  const atStart = step <= 0
  const atEnd = total > 0 && step >= total - 1
  const scrubMax = Math.max(0, total - 1)

  const side = '!min-h-[48px] !min-w-[48px] !px-0'

  return (
    <div>
      <div className="flex items-center gap-4">
        <span className="w-32 shrink-0 text-sm font-medium">Step {total > 0 ? step + 1 : 0} / {total}</span>
        <div className="min-w-0 flex-1">
          <Slider
            min={0} max={scrubMax} step={1} accent="amber"
            value={Math.min(step, scrubMax)}
            onChange={v => onScrub?.(Number(v))}
            disabled={disabled || total <= 1}
            tooltip={{ open: false }} ariaLabelForHandle="Recorded step"
          />
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Button className={side} onClick={onReset} disabled={disabled || atStart} icon={<FastBackwardOutlined />} aria-label="Reset to first frame" title="To the start" />
        <Button className={side} onClick={onStepBack} disabled={disabled || atStart} icon={<StepBackwardOutlined />} aria-label="Step backward one frame" title="One step back" />
        <Button
          variant="primary" className="!min-h-[48px] min-w-[120px]"
          onClick={playing ? onPause : onPlay}
          disabled={disabled || (!playing && (atEnd || reducedMotion || total === 0))}
          icon={playing ? <PauseOutlined /> : <CaretRightFilled />}
          title={reducedMotion ? 'Your system asks for less motion. Use the step buttons.' : undefined}
        >
          {playing ? 'Pause' : 'Play'}
        </Button>
        <Button className={side} onClick={onStepForward} disabled={disabled || atEnd} icon={<StepForwardOutlined />} aria-label="Step forward one frame" title="One step on" />
        <CategoryRail className="ml-auto" label="Speed" options={SPEEDS} value={speed} onChange={onSpeed} marks={false} small />
      </div>
    </div>
  )
}
