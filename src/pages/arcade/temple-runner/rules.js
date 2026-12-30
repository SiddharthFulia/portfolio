// Temple Runner: what the rules window says, the difficulties and their sliders.

export const RULES = [
  { heading: 'Goal', body: 'Run as far as you can over the bridges of a ruined city, with a monkey behind you. Whoever misses a corner, a jump or a slide is out, and so is whoever the monkey catches.' },
  { heading: 'Keys', body: '← → or A D: change lane, and turn at a corner.\n↑, W or Space: jump. ↓ or S: slide.\nHold Shift: sprint.' },
  { heading: 'Touch', body: 'Swipe left or right to change lane or to turn, up to jump, down to slide. A tap jumps too. Hold a finger still to sprint.' },
  { heading: 'Corners', body: 'You see a corner from afar: the path ends at a stone ring, and arrows on the ground show where it goes on. When the arrows turn green, press or swipe that way. A corner pushes the monkey back.' },
  { heading: 'In the way', body: 'Jump over holes and rocks, slide under hanging vines, or run past them on another lane.' },
  { heading: 'Coins and gems', body: 'Every coin holds the monkey back a little. A gem holds it back as much as ten coins and adds 25 m.' },
  { heading: 'The monkey', body: 'It gains on you all the time. Far off you hear it in the trees, nearer it runs on the wall behind you, and close it reaches for you. Corners, coins, gems and sprinting push it back.' },
  { heading: 'Sprint', body: 'You are faster and the monkey falls behind for as long as your breath lasts. The green arc beside the runner shows how much is left. When it is empty, let go and wait.' },
  { heading: 'Missions', body: 'Every run has three missions, picked at random. Each one you complete makes you 2% faster in every later run, up to 30%. That is saved in this browser.' },
  { heading: 'Levels', body: 'Every 5,000 m is a new level: day turns to dusk, then night, then a new day.' },
  { heading: 'Difficulty', body: 'Easy starts slowly, with few corners and a strong sprint. Hard starts fast, with many corners, more in the way and a weaker sprint. Custom lets you set all four.' },
]

export const LEVEL_M = 5000
export const levelAt = (metres) => 1 + Math.floor(metres / LEVEL_M)

// Missions make every later run faster. Past this it would be too fast to play.
export const MAX_SPEED_BONUS = 0.3

export const DIFFICULTIES = {
  Easy:   { baseSpeed: 210, turnRate: 0.4, obstacleInterval: 28, sprintBonus: 1.6 },
  Medium: { baseSpeed: 260, turnRate: 0.7, obstacleInterval: 22, sprintBonus: 1.4 },
  Hard:   { baseSpeed: 320, turnRate: 1.1, obstacleInterval: 15, sprintBonus: 1.2 },
}

export const CUSTOM_SCHEMA = {
  baseSpeed:        { label: 'Base speed',      min: 160, max: 400, step: 10, default: 260 },
  turnRate:         { label: 'Turn frequency',  min: 0.2, max: 1.5, step: 0.05, default: 0.7 },
  obstacleInterval: { label: 'Obstacle spacing', min: 12,  max: 40,  step: 1,  default: 22 },
  sprintBonus:      { label: 'Sprint multiplier', min: 1.1, max: 2.0, step: 0.05, default: 1.4 },
}
