// What happened, in a few words, and what would help.

const between = (v, a, b) => v > Math.min(a, b) && v < Math.max(a, b)

export function whatHappened(ride, level) {
  const [fx] = level.flag ?? [Infinity], dir = level.left ? -1 : 1
  if (ride.dropped && ['fell', 'hard', 'slow', 'head'].includes(ride.why)) return 'Too slow for the loop. Give him more run-up, or draw it smaller.'
  switch (ride.why) {
    case 'hard': return 'Too hard a landing. Let the line run the way he falls.'
    case 'wall': return ride.from && !ride.on ? 'He came in too low and hit the edge.' : 'Straight into a wall. He needs a way over it.'
    case 'head': return 'He hit his head. Keep the line further from the rock.'
    case 'spikes': return 'The ice spikes got him. Keep further away from them.'
    case 'mover': return 'The hammer hit him. Let him arrive earlier or later.'
    case 'gate': return 'The gate was still shut. The bell comes first.'
    case 'slow': return 'He ran out of speed. Start steeper and climb less.'
    default:
  }
  const passed = level.flag && (ride.x - fx) * dir > 0 && ride.best > (fx - level.start[0]) * dir
  if (passed) return 'He flew past the flag. Less speed, or aim lower.'
  if (ride.why === 'out') return 'He left the picture. Turn him, or slow him down.'
  if (!ride.lines && !ride.touched) return 'There was no line under him. Begin it at the end of the ramp.'
  if (ride.from && (level.warm || []).some(([x, , w]) => between(x + w / 2, ride.from[0], ride.x) && Math.abs(x + w / 2 - level.start[0]) > 60)) return 'He did not get across. More speed, or a little ramp at the edge.'
  if ((level.wind || []).length) return 'The wind did not carry him far enough. Try another speed.'
  return 'He fell past the end of the line. Take it further, or catch him there.'
}
