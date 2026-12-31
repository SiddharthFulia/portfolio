// Who runs. Names and lines only, without three.js, so that a page can show
// them before the scene is there. How they look and move: people.js.
import { useCallback, useState } from 'react'

export const CASTS = {
  subway: [
    { id: 'ines', name: 'Ines', line: 'Bike courier. The bike is at the repair shop, the plans are due at nine.' },
    { id: 'anton', name: 'Anton', line: 'Violinist. The concert begins in ten minutes.' },
    { id: 'marta', name: 'Marta', line: 'Track mechanic. Knows every bolt on this line.' },
    { id: 'noor', name: 'Noor', line: 'Dancer. Hears the beat in the rails.' },
    { id: 'teo', name: 'Teo', line: 'Baker. The bread is still warm.' },
  ],
  temple: [
    { id: 'hedda', name: 'Hedda', line: 'Botanist. Looking for a fern nobody has drawn yet.' },
    { id: 'kwame', name: 'Kwame', line: 'Mapmaker. This corner of the map is still white.' },
    { id: 'ayla', name: 'Ayla', line: 'Climber. Goes up first and ties the rope.' },
    { id: 'bruno', name: 'Bruno', line: 'Expedition cook. The kitchen comes along.' },
    { id: 'lin', name: 'Lin', line: 'Kite maker. Came for the wind up here.' },
  ],
  hand: [
    { id: 'lin', name: 'Lin', line: 'Kite maker. Out here the wind never stops.' },
    { id: 'marta', name: 'Marta', line: 'Lamp keeper tonight. One of the great lamps has gone out.' },
    { id: 'kwame', name: 'Kwame', line: 'Mapmaker. No map shows this sea.' },
    { id: 'noor', name: 'Noor', line: 'Dancer. The path rings under her feet.' },
    { id: 'hedda', name: 'Hedda', line: 'Botanist. Somewhere above the clouds grows a garden.' },
  ],
}

const KEY = { subway: 'codex.subway-runner.figure', temple: 'codex.temple-runner.figure', hand: 'codex.hand-runner.figure' }

/** The chosen figure of a game, remembered: const [id, choose] = useFigure('subway') */
export function useFigure(game) {
  const [id, setId] = useState(() => {
    let saved = null
    try { saved = localStorage.getItem(KEY[game]) } catch { /* private mode */ }
    return CASTS[game].some((c) => c.id === saved) ? saved : CASTS[game][0].id
  })
  const choose = useCallback((next) => {
    setId(next)
    try { localStorage.setItem(KEY[game], next) } catch { /* private mode */ }
  }, [game])
  return [id, choose]
}
