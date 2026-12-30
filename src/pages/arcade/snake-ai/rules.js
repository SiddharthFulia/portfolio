export const RULES = [
  { heading: 'What is this?', body: 'Snakes that learn by themselves. Each has a small net of numbers in its head that looks at the board and says where to go. Nobody tells it how: the best of a generation are the parents of the next, with small random changes.' },
  { heading: 'What one sees', body: 'The small boxes are the training: the whole generation, each with its own apples. The one with the light frame has eaten most so far, a dark box is over.\nThe large box plays the best runs again, slow enough to follow: by turns the best of all and the best of the last generation. Press a small box and its snake comes into the large one.' },
  { heading: 'Its net', body: 'The star shows the eight ways it looks: a long light ray is a wall close by, a red dot an apple, a yellow dot its own body. Orange lines speak for a move, blue ones against it. The strongest of the four arrows wins.\nIn numbers: 24 inputs, 12 cells with tanh, 4 answers.' },
  { heading: 'How a generation follows', body: 'A run is over at a wall, at its own body, or after 220 steps without an apple. Then all are put in order: every apple counts double the one before, and a little is added for the steps.\nThe two best go on unchanged. The rest are children of the first six: a part of the net from one, a part from the other, and a few numbers changed at random.' },
  { heading: 'Controls', body: 'The slider sets the speed of the training, from half to 30 times; the large box keeps its pace. Next ends a generation at once. The eye shows or hides the lines of sight. Space pauses.\nWith keys: minus and plus for the speed, N for the next generation, V for the lines of sight, the arrows and Enter to pick a box, B for the best.' },
  { heading: 'Difficulty', body: 'Easy has 10 snakes with three apples each and few changes. Medium has 20 with one apple. Hard has 40 that see only eight fields far, with many changes. Custom sets all of it.' },
]

export const DIFFICULTIES = {
  Easy: { popSize: 10, mutationRate: 0.02, foodCount: 3, visionDist: 15 },
  Medium: { popSize: 20, mutationRate: 0.04, foodCount: 1, visionDist: 15 },
  Hard: { popSize: 40, mutationRate: 0.1, foodCount: 1, visionDist: 8 },
}

export const CUSTOM_SCHEMA = {
  popSize: { label: 'Snakes', min: 10, max: 50, step: 2, default: 20 },
  mutationRate: { label: 'Random changes', min: 0.01, max: 0.2, step: 0.01, default: 0.04 },
  foodCount: { label: 'Apples', min: 1, max: 5, step: 1, default: 1 },
  visionDist: { label: 'How far they see', min: 5, max: 20, step: 1, default: 15 },
}
