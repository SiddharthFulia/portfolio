// City Builder: what the rules window says, the difficulties, and what Custom can set.

export const RULES = [
  { heading: 'Goal', body: 'Make a metropolis out of open land, without running out of money. On the way it is a village at 80 people, a small town at 250, a town at 600, a city at 1,200, a large city at 2,500 and a metropolis at 5,000. Then you can build on for as long as you like. The score is the number of people who live there now, and the most there ever were is kept as your best. The city itself is kept in this browser too, one for every difficulty.' },
  { heading: 'Controls', body: 'Pick a tool below the map, then click a place or drag over many. A road follows your way, homes, shops and industry fill the whole block. The price stands beside it, and nothing is built before you let go. Esc drops it.\nWith a finger, rest a moment to move the glass to the right place, then let go.\nWith keys: 1 to 6 pick a tool, the arrows move over the map, Enter builds, and with Enter held the arrows build on. Minus and plus set the tax, Space pauses, R starts a new city.' },
  { heading: 'What a building needs', body: 'A road beside it, and power. A wind turbine brings power to everything joined to it by roads and buildings, up to 14 tiles away. A yellow sign means no power, a red one no road.' },
  { heading: 'Growing', body: 'Homes grow when there are shops and industry, shops and industry grow when there are homes. The dots beside the prices show how much each is wanted: three dots, and new ones grow tall. A full home has 60 people.' },
  { heading: 'Money', body: 'Every 6 seconds the city earns people × tax % × 0.05, and pays $0.20 for a road tile and $0.30 for a wind turbine. A tax above 7 % makes the city grow more slowly, below 7 % faster. Below −$3,000 the city is bankrupt.\nA city without money and without a way to earn any gets $2,000 from the state, once.' },
  { heading: 'Disasters', body: 'Once more than 40 people live in the city, something can happen every 25 to 50 seconds.\nFire: one building burns down.\nEarthquake: it hits 6 to 10 places anywhere on the map, and what stands there falls to rubble. Clear the rubble or build on it.' },
  { heading: 'Difficulty', body: 'Easy: $50,000 to start, people mind the tax less, few disasters, fast growth. Hard: $8,000, people mind the tax more, twice the disasters, slow growth. Custom lets you set all four.' },
]

export const DIFFICULTIES = {
  Easy:   { startFunds: 50000, taxElasticity: 0.4, disasterFreq: 0.4, popGrowth: 1.5 },
  Medium: { startFunds: 20000, taxElasticity: 1.0, disasterFreq: 1.0, popGrowth: 1.0 },
  Hard:   { startFunds: 8000,  taxElasticity: 1.8, disasterFreq: 2.0, popGrowth: 0.6 },
}

export const CUSTOM_SCHEMA = {
  startFunds:    { label: 'Money at the start',  min: 4000, max: 100000, step: 500, default: 20000 },
  taxElasticity: { label: 'People mind the tax', min: 0.2, max: 2.5, step: 0.1, default: 1.0 },
  disasterFreq:  { label: 'Disasters',           min: 0.1, max: 3.0, step: 0.1, default: 1.0 },
  popGrowth:     { label: 'Speed of growth',     min: 0.4, max: 2.5, step: 0.1, default: 1.0 },
}
