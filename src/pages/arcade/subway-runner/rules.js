// SubwayRunner — rules copy + difficulty presets + custom-mode schema.
// What the numbers do is in engine.js.

export const RULES = [
  { heading: 'Goal', body: 'Run down the whole line: Subway, Bridge, Tunnel, and back into the Subway. That is 15,000 m. On Easy you have made it after one trip, on Medium and Custom after two, on Hard after three. Then the run goes on for as long as you like, and the score is the distance in metres. Any collision with an obstacle ends the run, unless a shield takes it. There are no lives.' },
  { heading: 'Controls', body: '← → / A D / swipe — switch lanes.\n↑ / W / Space / swipe up — jump.\n↓ / S / swipe down — slide under high barriers.\nP pauses; R restarts.' },
  { heading: 'Obstacles', body: 'Low striped barriers can be jumped, hanging signs with yellow arrows can be slid under, and both can be dodged by switching lane. When two lanes are blocked, the third is always free.' },
  { heading: 'Coins and power-ups', body: 'Coins have their own counter and appear in lines and jumping arcs. There are three power-ups, and each lasts 6 seconds:\n• Magnet: pulls in the coins of all three lanes.\n• Shield: takes one crash for you.\n• Boost: you run 25% faster, and the score grows as fast.\nThey work together: with a magnet and a shield you are safe and pull in coins at the same time. The same one again adds 6 seconds, up to 12. A second shield takes a second crash. When the ring turns white, 1.5 seconds are left.' },
  { heading: 'Levels', body: 'Every 5,000 m you reach the next level and enter another world: Subway, then Bridge, then Tunnel, then back to Subway. The level shows how many worlds you have run through.' },
  { heading: 'Speed ramp', body: 'You start at a jog and reach top speed within the first level. Obstacles move closer together at the same time.' },
  { heading: 'Difficulty', body: 'Easy = slower start, fewer obstacles, dense coins, common pickups. Hard = faster start, packed obstacles, sparse coins, rare pickups. Custom exposes base speed, spawn interval, coin density and pickup rate.' },
]

// One level per world.
export const LEVEL_M = 5000
export const levelAt = (metres) => 1 + Math.floor(metres / LEVEL_M)
export const PLACE_NAMES = ['Subway', 'Bridge', 'Tunnel']

// Won is a run that has been through all three places, on the harder levels more than once.
export const goalOf = ({ trips = 2 }) => trips * PLACE_NAMES.length * LEVEL_M

export const DIFFICULTIES = {
  Easy:   { baseSpeed: 170, spawnInterval: 32, coinDensity: 1.4, powerupChance: 0.30, trips: 1 },
  Medium: { baseSpeed: 220, spawnInterval: 25, coinDensity: 1.0, powerupChance: 0.20, trips: 2 },
  Hard:   { baseSpeed: 280, spawnInterval: 18, coinDensity: 0.6, powerupChance: 0.10, trips: 3 },
}

export const CUSTOM_SCHEMA = {
  baseSpeed:     { label: 'Base speed',       min: 130, max: 360, step: 10, default: 220 },
  spawnInterval: { label: 'Obstacle spacing', min: 12,  max: 40,  step: 1,  default: 25 },
  coinDensity:   { label: 'Coin density',     min: 0.3, max: 2.0, step: 0.1, default: 1.0 },
  powerupChance: { label: 'Powerup rate',     min: 0.0, max: 0.5, step: 0.02, default: 0.20 },
}
