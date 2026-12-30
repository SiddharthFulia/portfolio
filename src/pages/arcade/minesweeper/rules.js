// Minesweeper: the words of the rule book, the boards and what Custom offers.

export const RULES = [
  { heading: 'Goal', body: 'Lift every slab that has no mine under it. Flags are only notes for yourself: the board is won when every safe slab is gone.' },
  { heading: 'Mouse and touch', body: 'Click lifts a slab. Right-click goes from flag to question mark to nothing; on touch hold the slab, or choose Flag under the board and tap.\nWhen a number has as many flags around it as it says, open the rest around it in one go: press both mouse buttons on it, double-click it, or tap it on touch. A wrong flag costs you the game.\nOn a phone the larger boards are bigger than the screen: drag to move, pinch or use the buttons to zoom, or touch the small map to jump.' },
  { heading: 'Keyboard', body: 'Arrow keys move between slabs, Enter opens, F flags. Space pauses.' },
  { heading: 'Numbers', body: 'A number in the gravel says how many of the 8 places around it hide a mine. Without a number there is none, so everything around it opens by itself.' },
  { heading: 'First click', body: 'Mines are laid after your first click, never under it or right next to it. Easy, Medium and Hard boards can always be finished by logic, without guessing. On Easy it is enough to look at one number at a time.' },
  { heading: 'Best time', body: 'The faster you clear a board, the better. The best time for each difficulty is saved in this browser.' },
  { heading: 'Difficulty', body: 'Easy is 9×9 with 10 mines, Medium 16×16 with 40, Hard 30×16 with 99. Custom sets the board size, how many places are mines, how wide the safe zone around the first click is, and whether to look for a board that needs no guessing. Very dense boards may not have one.' },
]

const PRESETS = {
  Easy:   { w: 9,  h: 9,  mines: 10, simple: true },
  Medium: { w: 16, h: 16, mines: 40 },
  Hard:   { w: 30, h: 16, mines: 99 },
}

export const CUSTOM_SCHEMA = {
  boardW:       { label: 'Board width',       min: 6, max: 40, step: 1, default: 16 },
  boardH:       { label: 'Board height',      min: 6, max: 24, step: 1, default: 16 },
  mineDensity:  { label: 'Mine density %',    min: 5, max: 35, step: 1, default: 16 },
  safeRadius:   { label: 'Safe click radius', min: 0, max: 3,  step: 1, default: 1 },
  noGuess:      { label: 'Never needs a guess',    min: 0, max: 1,  step: 1, default: 0 },
}

// Under these names the best times have always been saved.
export const BEST_KEY = (mode) => `arcade.minesweeper.best.${{ Easy: 'beginner', Medium: 'intermediate', Hard: 'expert' }[mode] ?? 'custom'}`

export const sizeOf = (mode, own) => PRESETS[mode] ?? {
  w: own.boardW, h: own.boardH, mines: Math.max(1, Math.round((own.boardW * own.boardH * own.mineDensity) / 100)),
  safeRadius: own.safeRadius, noGuess: Boolean(own.noGuess),
}

export const CONTROLS = [
  { key: 'Click', label: 'Open' },
  { key: 'Right-click / hold', label: 'Flag / ?' },
  { key: 'Double-click', label: 'Open around a number' },
  { key: '← ↑ ↓ →', label: 'Move' },
  { key: 'Enter', label: 'Open' },
  { key: 'F', label: 'Flag' },
]
