export const RULES = [
  { heading: 'Goal', body: 'Fill cells to uncover a small picture. When every row and column is right, it turns to colour.' },
  { heading: 'Numbers', body: 'The numbers beside a row, or above a column, are the lengths of its runs of filled cells, in order. 3 1 means three filled cells together, then at least one empty cell, then one filled cell.' },
  { heading: 'Where to start', body: 'Look for long runs. In a row of 10, a run of 8 covers the middle six cells wherever it goes. Cross out cells you know are empty: that shortens the room left for the other runs.' },
  { heading: 'Painting', body: 'Choose Fill or Cross, then tap a cell or drag along a row or column. Painting never changes cells that are already marked. Start on a marked cell to clear it instead.\nWith a mouse, the right button always crosses.' },
  { heading: 'Colours of the numbers', body: 'A number fades once its run is finished for certain. A line turns red when its marks can no longer match its numbers.' },
  { heading: 'Controls', body: 'Move with the arrow keys. Enter fills and X crosses, C swaps the Fill and Cross tools.\nZ undoes, Y redoes, H gives a hint, N deals a new picture.' },
  { heading: 'Difficulty', body: 'Easy is 8×8 and Medium 10×10: both can be solved one line at a time. Hard is 10×15 and most pictures need a “what if”: suppose a cell is filled, follow the lines, and see if one breaks. Every picture has exactly one solution.' },
]
