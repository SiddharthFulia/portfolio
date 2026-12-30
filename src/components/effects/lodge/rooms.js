// The house and its rooms: what each one says, where it leads, and where the
// things are in its picture. Positions are [x, y, distance] in the square master
// picture, see camera.js. Every link is a page of data/routes.js. `apart`: on a
// tall screen the words stand on the left of the dot, away from the next one.
import { routeAt } from '../../../data/routes';

const page = (to) => ({ to, title: routeAt(to).title, what: routeAt(to).what });

export const HOUSE = {
  id: 'house',
  top: 0.245,           // where the wide cut begins in the square master
  frontCut: [0.302, 0.334, 0.4, 0.4],
  deep: [0.7, 1 / 60, 1], // tan of half the view, 1 / farthest, 1 / nearest
  far: 4,               // how far away the glass is
  door: [0.5, 0.6, 4],
  pane: [0.155, -0.46], // the pane you go through, seen from where you start
  shrink: 0.35,         // the room behind the glass moves this much less
};

// The line of the snowy roof, left to right: the name stands behind it.
export const ROOF = [[0.37, 0.527], [0.373, 0.514], [0.42, 0.465], [0.455, 0.426], [0.478, 0.4], [0.49, 0.39], [0.5, 0.387], [0.512, 0.39], [0.527, 0.402], [0.55, 0.427], [0.59, 0.472], [0.625, 0.51], [0.632, 0.527]];

// `ways`: how you get to the other rooms, through a door ({ at }) or with a turn
// of the head ({ turn }). `spots`: the labels on things in the picture.
export const ROOMS = [
  {
    id: 'lounge', name: 'lounge', short: 'Lounge',
    says: 'There is a game on the table, and plenty more on the shelf.',
    alt: 'A tall room with a glass gable, two sofas, a wood stove and a chess board, snow outside',
    links: [page('/chess'), page('/codex')],
    top: 0.295, sheet: [0, 0.17, 1, 0.75], deep: [0.8, 1 / 40, 1], fire: [0.505, 0.706, 0.022, 0.018],
    ways: { study: { at: [0.965, 0.6, 2.6] }, workshop: { turn: -1 }, attic: { at: [0.05, 0.56, 2.6] }, fire: { at: [0.6, 0.6, 3.6] } },
    spots: [
      { says: 'Chess', at: [0.515, 0.758, 1.9], to: '/chess' },
      { says: 'Games', at: [0.885, 0.7, 2.2], to: '/codex' },
      { says: 'Attic', at: [0.075, 0.69, 2.2], walk: 'attic' },
      { says: 'Study', at: [0.965, 0.6, 2.2], walk: 'study' },
      { says: 'Fire outside', at: [0.62, 0.655, 5], walk: 'fire' },
    ],
  },
  {
    id: 'study', name: 'study', short: 'Study',
    says: 'One screen shows what is finished. The other one is still thinking.',
    alt: 'A desk with two glowing screens between bookshelves, a snowy forest behind the glass',
    links: [page('/projects'), page('/ai')],
    top: 0.28, deep: [0.8, 1 / 40, 1],
    ways: { lounge: { turn: -1 }, workshop: { turn: 1 }, attic: { turn: 1 }, fire: { turn: -1 } },
    spots: [
      { says: 'Projects', at: [0.41, 0.645, 2.4], to: '/projects', apart: true },
      { says: 'AI', at: [0.602, 0.645, 2.4], to: '/ai' },
    ],
  },
  {
    id: 'workshop', name: 'workshop', short: 'Workshop',
    says: 'Small machines get taken apart here, and most of them get put back together.',
    alt: 'A heavy workbench with wood shavings and a clock under two lamps, spruce trees outside',
    links: [page('/tools'), page('/lab'), page('/algorithms')],
    top: 0.22, deep: [0.8, 1 / 40, 1],
    ways: { lounge: { turn: 1 }, study: { turn: -1 }, attic: { turn: 1 }, fire: { turn: 1 } },
    spots: [
      { says: 'Tools', at: [0.314, 0.42, 1.8], to: '/tools' },
      { says: 'Lab', at: [0.69, 0.42, 1.8], to: '/lab' },
      { says: 'Algorithms', at: [0.497, 0.625, 2.2], to: '/algorithms' },
    ],
  },
  {
    id: 'attic', name: 'attic', short: 'Attic',
    says: 'The sky is close up here: the largest things there are, and the smallest.',
    alt: 'A brass telescope under a steep wooden roof, mountains and first stars behind a tall window',
    links: [page('/science'), page('/atoms')],
    top: 0.3, deep: [0.8, 1 / 40, 1],
    ways: { lounge: { turn: -1 }, study: { turn: -1 }, workshop: { turn: -1 }, fire: { at: [0.42, 0.6, 3.6] } },
    spots: [
      { says: 'Cosmos', at: [0.47, 0.64, 2.2], to: '/science' },
      { says: 'Atoms', at: [0.757, 0.575, 2.2], to: '/atoms' },
    ],
  },
  {
    id: 'fire', name: 'fire outside', short: 'Fire',
    says: 'There is a second chair. Sit down and say hello.',
    alt: 'Two wooden chairs at a fire bowl on the shore of a frozen lake, mountains at dusk',
    links: [page('/contact'), page('/about')],
    top: 0.36, deep: [0.8, 1 / 50, 1], fire: [0.497, 0.68, 0.045, 0.055], flame: [0.5, 0.685, 2.6, 0.13],
    ways: { lounge: { turn: 1 }, study: { turn: 1 }, workshop: { turn: 1 }, attic: { turn: 1 } },
    spots: [
      { says: 'Say hello', at: [0.735, 0.73, 1.8], to: '/contact' },
      { says: 'About me', at: [0.545, 0.815, 1.6], to: '/about' },
    ],
  },
];
