export const RULES = [
  { heading: 'Goal', body: 'Grow crops, sell them, and make an estate out of a kitchen garden. With 1,000 gold it is a small farm, with 2,500 a farm, with 5,000 a large farm, with 10,000 an estate. It keeps its name when you spend the gold, and goes on for as long as you like, also when you come back.' },
  { heading: 'Working a bed', body: 'Press a bed and it gets what it needs next: hoe the grass, water the soil, plant the picked seed, water again when it is dry, harvest when it is ripe.\nHold to go on with the same bed, or draw over many beds at once.\nClear turns a bed back into grass.' },
  { heading: 'Seeds', body: 'A seed is paid when it is planted. Old seeds in the bag are used first. Who has no seeds, no gold and nothing in the ground gets five seeds from a neighbour.\nTomato: 8 gold, sells for 22, 12 hours, spring and summer.\nCorn: 12, sells for 36, 18 hours, summer.\nWheat: 5, sells for 14, 8 hours, spring and autumn.\nPumpkin: 20, sells for 80, 30 hours, autumn.\nBlueberry: 14, sells for 40, 20 hours, summer and autumn.\nCarrot: 6, sells for 18, 10 hours, spring.\nSunflower: 10, sells for 30, 14 hours, summer.' },
  { heading: 'Water', body: 'A bed that is watered stays wet for about 33 hours of the farm. A blue drop shows a plant that is dry: it stops growing until it gets water, but it does not die.' },
  { heading: 'Seasons', body: 'Spring, summer, autumn and winter last five days each. Plants grow faster in summer and a little slower in autumn. In winter nothing grows, and you can let the farm sleep until spring.' },
  { heading: 'Weather', body: 'It changes with the day. Rain waters every bed. Under clouds everything grows 15 % slower.' },
  { heading: 'Difficulty', body: 'Easy: 500 gold to start, days of 12 seconds, mostly sun, all seven crops. Medium: 50 gold, days of 24 seconds. Hard: 20 gold, days of 60 seconds, wild weather, and only tomato, corn and wheat. Another difficulty keeps the farm you have.' },
]
export const DIFFICULTIES = {
  Easy: { startFunds: 500, dayLength: 12, weatherVariance: 0.2, cropCount: 7 },
  Medium: { startFunds: 50, dayLength: 24, weatherVariance: 1, cropCount: 7 },
  Hard: { startFunds: 20, dayLength: 60, weatherVariance: 2, cropCount: 3 },
}
export const CUSTOM_SCHEMA = {
  startFunds: { label: 'Gold at the start', min: 10, max: 800, step: 10, default: 50 },
  dayLength: { label: 'Seconds in a day', min: 8, max: 90, step: 2, default: 24 },
  weatherVariance: { label: 'Clouds and rain', min: 0.1, max: 3, step: 0.1, default: 1 },
  cropCount: { label: 'Kinds of crops', min: 2, max: 7, step: 1, default: 7 },
}
