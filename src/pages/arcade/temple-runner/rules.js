// Temple Runner: what the rules window says, the difficulties and their sliders.

export const RULES = [
  { heading: 'Goal', body: 'Run over the bridges of a ruined city until the sun comes up again, with a monkey behind you. That is 15,000 m on Easy. On Medium and Custom it is the second morning, at 30,000 m, on Hard the third, at 45,000 m. Then the run goes on for as long as you like. A missed corner ends the run at once, a hole does too unless a shield carries you over it, and so does stumbling twice while the monkey is close.' },
  { heading: 'Keys', body: '← → or A D: change lane, and turn at a corner.\n↑, W or Space: jump. ↓ or S: slide.\nHold Shift: sprint.' },
  { heading: 'Touch', body: 'Swipe left or right to change lane or to turn, up to jump, down to slide. A tap jumps too. Hold a finger still to sprint.' },
  { heading: 'Corners', body: 'You see a corner from afar: the path ends at a stone ring, and arrows on the ground show where it goes on. When the arrows turn green, press or swipe that way.' },
  { heading: 'In the way', body: 'Jump over holes and rocks, slide under hanging vines, or run past them on another lane. Whoever hits a rock or the vines stumbles and runs on, whoever steps into a hole is gone.' },
  { heading: 'Coins and gems', body: 'A gem adds 25 m. While the monkey is close, every coin drives it off a little, and a gem as much as ten coins.' },
  { heading: 'Magnet and shield', body: 'Now and then one of them lies on the path. Each lasts 10 seconds, and you can have both at once. The magnet, a dark horseshoe, pulls in coins and gems from every lane. The shield, a green disc of jade, takes one rock or one vine for you, so that you do not stumble, or carries you over one hole. Pick up the same one again and its time is added, up to 20 seconds, and a second shield holds twice. At a missed corner no shield helps.' },
  { heading: 'The monkey', body: 'One stumble and it is right behind you. Stumble again while it is close, and it has you. The orange arc beside the runner shows how long it stays: when the arc is empty, it gives up and goes back into the trees. On Easy that takes 5 seconds, on Medium 15, on Hard 20.' },
  { heading: 'Sprint', body: 'You are faster for as long as your breath lasts, and a monkey that is close gives up sooner. The green arc beside the runner shows how much is left. When it is empty, let go and wait.' },
  { heading: 'Missions', body: 'Every run has three missions, picked at random. Each one you complete makes you 2% faster in every later run, up to 30%. That is saved in this browser.' },
  { heading: 'Levels', body: 'Every 5,000 m is a new level: day turns to dusk, then night, then a new day.' },
  { heading: 'Difficulty', body: 'Easy starts slowly and never gets as fast as the others, with few corners and a strong sprint. Hard starts fast, with many corners, more in the way and a weaker sprint. Custom lets you set all four; the monkey stays as long as on Medium.' },
]

export const LEVEL_M = 5000
export const levelAt = (metres) => 1 + Math.floor(metres / LEVEL_M)

// Won is a run that has seen the morning, on the harder levels more than one:
// day, dusk and night are three levels.
export const goalOf = ({ mornings = 2 }) => mornings * 3 * LEVEL_M

// Missions make every later run faster. Past this it would be too fast to play.
export const MAX_SPEED_BONUS = 0.3

export const DIFFICULTIES = {
  Easy:   { baseSpeed: 210, topSpeed: 420, turnRate: 0.35, obstacleInterval: 28, sprintBonus: 1.6, monkeyStays: 5, mornings: 1 },
  Medium: { baseSpeed: 260, turnRate: 0.7, obstacleInterval: 22, sprintBonus: 1.4, monkeyStays: 15, mornings: 2 },
  Hard:   { baseSpeed: 320, turnRate: 1.1, obstacleInterval: 15, sprintBonus: 1.2, monkeyStays: 20, mornings: 3 },
}

export const CUSTOM_SCHEMA = {
  baseSpeed:        { label: 'Base speed',      min: 160, max: 400, step: 10, default: 260 },
  turnRate:         { label: 'Turn frequency',  min: 0.2, max: 1.5, step: 0.05, default: 0.7 },
  obstacleInterval: { label: 'Obstacle spacing', min: 12,  max: 40,  step: 1,  default: 22 },
  sprintBonus:      { label: 'Sprint multiplier', min: 1.1, max: 2.0, step: 0.05, default: 1.4 },
}
