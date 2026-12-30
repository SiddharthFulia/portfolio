import { memo } from 'react'
import { HALLS } from './halls'

// A level as a small map, for the list and for the editor.
const TONES = [['#6f5b48', '#b98a55', '#f0b765'], ['#2f5548', '#8d4d34', '#f0deb2'], ['#7fa5b8', '#e9f3f8', '#ff8636'], ['#574a5e', '#ab969d', '#43b3b1']] // floor, wall, crate

export default memo(function Mini({ level, hall }) {
  const { grid, boxes, player, cols, rows } = level, [floor, wall, crate] = TONES[hall]
  const tiles = (mark) => grid.map((row, y) => row.map((t, x) => (t === mark ? `M${x} ${y}h1v1h-1z` : '')).join('')).join('')
  return (
    <svg className="sk-mini" viewBox={`-0.1 -0.1 ${cols + 0.2} ${rows + 0.2}`} aria-hidden="true">
      <rect width={cols} height={rows} rx="0.3" fill={floor} />
      <path d={tiles('#')} fill={wall} stroke={wall} strokeWidth="0.05" />
      {grid.map((row, y) => row.map((t, x) => t === '.' && <circle key={`${x}-${y}`} cx={x + 0.5} cy={y + 0.5} r="0.26" fill="none" stroke={HALLS[hall].mark} strokeWidth="0.17" />))}
      {boxes.map(([x, y]) => <rect key={`${x}-${y}`} x={x + 0.1} y={y + 0.1} width="0.8" height="0.8" rx="0.12" fill={crate} stroke="rgba(20,10,4,0.55)" strokeWidth="0.07" />)}
      {player && <circle cx={player[0] + 0.5} cy={player[1] + 0.5} r="0.33" fill="#ffc61f" stroke="#3a1c08" strokeWidth="0.1" />}
    </svg>
  )
})
