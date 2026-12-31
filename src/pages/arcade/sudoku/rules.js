// Sudoku: the words of the rule book, the difficulties and what Custom offers.

export const RULES = [
  { heading: 'Goal', body: 'Set a tile into every gap of the wall, so that every row, every column and each of the nine boxes holds 1 to 9 once. Every wall has exactly one solution.' },
  { heading: 'Controls', body: 'Choose a gap with a click, a tap or the arrow keys, then press 1 to 9 or one of the tiles on the shelf. 0, Backspace or Erase takes a tile out again. Z takes a move back, Y brings it back. Space pauses.' },
  { heading: 'Notes', body: 'With Notes on (P), a digit is only written into the gap in chalk. Use it for what may still go there. A tile covers the notes of its gap. Custom can write all of them at the start.' },
  { heading: 'Mistakes', body: 'When a digit already stands in the row, column or box, the tiles it clashes with are marked. A tile that is wrong cracks as soon as you choose another one. The tiles the wall starts with cannot be changed.' },
  { heading: 'Hints', body: 'A hint sets the right tile into the chosen gap, or into the next empty one. Easy has no limit, but a best time needs 6 hints or fewer. Medium has 3, Hard and Expert have 1.' },
  { heading: 'Time', body: 'There are no points, only the time. The best one is kept for each difficulty. Hard and Expert do not show the clock while you play.' },
  { heading: 'Difficulty', body: 'Easy starts with about 40 tiles and never needs more than looking: there is always a gap where only one digit fits, or a digit that fits in only one gap. Medium starts with 32, Hard with 26 and Expert with 23, or a few more when no such wall is found quickly. With Custom you choose the number of tiles, the hints, the clock and the notes.' },
]

export const MODES = ['Easy', 'Medium', 'Hard', 'Expert', 'Custom']

// endless: more hints than hintBudget may be taken, but not for a best time.
export const DIFFICULTIES = {
  Easy:   { clueCount: 40, hintBudget: 6, endless: true, timerVisible: true,  pencilAuto: false },
  Medium: { clueCount: 32, hintBudget: 3, timerVisible: true,  pencilAuto: false },
  Hard:   { clueCount: 26, hintBudget: 1, timerVisible: false, pencilAuto: false },
  Expert: { clueCount: 23, hintBudget: 1, timerVisible: false, pencilAuto: false },
}

export const CUSTOM_SCHEMA = {
  clueCount:    { label: 'Tiles at the start', min: 23, max: 45, step: 1, default: 32 },
  hintBudget:   { label: 'Hints',              min: 0,  max: 10, step: 1, default: 3 },
  timerVisible: { label: 'Show the clock',     min: 0,  max: 1,  step: 1, default: 1 },
  pencilAuto:   { label: 'Write the notes',    min: 0,  max: 1,  step: 1, default: 0 },
}

export const CONTROLS = [
  { key: '1-9', label: 'Set a tile' },
  { key: '0 / ⌫', label: 'Erase' },
  { key: 'P', label: 'Notes' },
  { key: 'H', label: 'Hint' },
  { key: 'Z / Y', label: 'Undo / Redo' },
  { key: '↑↓←→', label: 'Choose' },
]
