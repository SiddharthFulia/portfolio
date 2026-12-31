// Tower Defense: what the rules window says, the difficulties, and what Custom can set.

export const RULES = [
  { heading: 'Goal', body: 'Beetles come up out of the ground and follow the road to the castle. Everyone who gets in costs a life, a stag beetle costs five. At zero of 20 the round is over. The windows of the castle show how much is left.\nHold the castle for 10 waves on Easy or 20 on Medium and Hard and you have won. Then you can go on for as long as you like.' },
  { heading: 'Controls', body: 'Pick a tower, then click a free place in the grass. With a finger, hold to see how far it reaches and let go to build. Click a tower that stands to improve or sell it.\nWith keys: 1 to 4 pick a tower, the arrows move over the map, Enter builds or opens a tower, U improves, S sells, Esc closes. Space calls the next wave, and as long as you hold it one follows the other. F plays twice as fast, P pauses.' },
  { heading: 'Towers', body: 'Arrow: fast, one target, cheap. Good from the first wave on.\nCannon: slow, its shell hits everyone around.\nFrost: hurts little, but slows down a whole group.\nLightning: jumps from one beetle to the next, to two, three or four of them.\nEvery tower has three stages. A tower aims at whoever is furthest along the road.' },
  { heading: 'Gold', body: 'Every beetle that falls pays gold, more in later waves. So does every wave you get through. Selling a tower gives back 65 % of what it cost.' },
  { heading: 'Beetles', body: 'Red beetle: the common one.\nYellow runner: quick, but frail. From wave 3.\nGrey woodlouse: slow and very hard to stop. From wave 5.\nViolet scarab: a drop of dew takes 40 % off every hit. From wave 8.\nStag beetle: comes with every tenth wave, takes a great deal and pays a great deal.' },
  { heading: 'Waves', body: 'Ten waves are one day, and the stag beetle comes at night. From wave to wave the beetles get tougher. After a wave the next one starts by itself. Call it early and you get 2 gold for every second you did not wait.' },
  { heading: 'Difficulty', body: 'Easy: 300 gold to start, weaker beetles, 12 seconds between waves, cheaper towers. Medium: 180 gold, 8 seconds, and the beetles get tougher the fastest. Hard: 100 gold, beetles that are strong from the start, 5 seconds, dearer towers, so the first towers have to stand well. Custom lets you set all of it.' },
]

export const DIFFICULTIES = {
  Easy:   { startGold: 300, hpScale: 0.6, waveInterval: 12, upgradeMult: 0.75, growth: 10,   goal: 10 },
  Medium: { startGold: 180, hpScale: 1.0, waveInterval: 8,  upgradeMult: 1.0,  growth: 18.5, goal: 20 },
  Hard:   { startGold: 100, hpScale: 1.5, waveInterval: 5,  upgradeMult: 1.25, growth: 14,   goal: 20 },
}

export const CUSTOM_SCHEMA = {
  startGold:    { label: 'Starting gold',   min: 80,  max: 400, step: 10, default: 180 },
  hpScale:      { label: 'Strength of the beetles',  min: 0.5, max: 2.0, step: 0.1, default: 1.0 },
  waveInterval: { label: 'Seconds between waves', min: 3, max: 20,  step: 1,  default: 8 },
  upgradeMult:  { label: 'Price of towers', min: 0.5, max: 1.5, step: 0.05, default: 1.0 },
  growth:       { label: 'Tougher with each wave, in %', min: 0, max: 30, step: 1, default: 0 },
  goal:         { label: 'Waves to hold', min: 5, max: 50, step: 5, default: 20 },
}
