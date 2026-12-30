// The house and its rooms: what each one says, where it leads, and where the
// things are in its picture. Positions are [x, y, distance] in the square master
// picture, see camera.js. Every link is a page of data/routes.js.
import { routeAt } from '../../../data/routes';

const page = (to, says) => ({ to, says, title: routeAt(to).title, what: routeAt(to).what });

export const HOUSE = {
  id: 'house',
  top: 0.245,
  frontCut: [0.302, 0.334, 0.4, 0.4],
  deep: [0.7, 1 / 60, 1],
  far: 4,               // how far away the glass is
  door: [0.5, 0.6, 4],
  pane: [0.155, -0.46], // the pane you go through, seen from where you start
  shrink: 0.35,         // the room behind the glass moves this much less
};

// The line of the snowy roof, left to right: the name stands behind it.
export const ROOF = [[0.37, 0.527], [0.373, 0.514], [0.42, 0.465], [0.455, 0.426], [0.478, 0.4], [0.49, 0.39], [0.5, 0.387], [0.512, 0.39], [0.527, 0.402], [0.55, 0.427], [0.59, 0.472], [0.625, 0.51], [0.632, 0.527]];

/** The labels on things: in their picture they lead to a page or to another room. */
const spot = (room, says, at, goes) => ({ key: `${room} ${says}`, room, says, at, ...goes });
export const SPOTS = [
  spot('lounge', 'Chess', [0.515, 0.758, 1.9], { to: '/chess' }),
  spot('lounge', 'Games', [0.895, 0.7, 2.2], { to: '/codex' }),
  spot('lounge', 'Attic', [0.075, 0.69, 2.2], { walk: 'attic' }),
  spot('lounge', 'Study', [0.968, 0.6, 2.2], { walk: 'study' }),
  spot('lounge', 'Fire outside', [0.62, 0.655, 5], { walk: 'fire' }),
  spot('study', 'Projects', [0.4, 0.645, 2.4], { to: '/projects' }),
  spot('study', 'AI studios', [0.6, 0.645, 2.4], { to: '/ai' }),
];

export const ROOMS = [
  {
    id: 'lounge', name: 'lounge', short: 'Lounge', top: 0.295, sheet: [0, 0.17, 1, 0.75],
    says: 'There is a game on the table, and plenty more on the shelf.',
    links: [page('/chess', 'Play chess'), page('/codex', 'Pick a game')],
    ways: { study: { at: [0.965, 0.6, 2.6], says: 'Into the study' }, attic: { at: [0.05, 0.56, 2.6], says: 'Up to the attic' }, fire: { at: [0.6, 0.6, 3.6], says: 'Out to the fire' }, workshop: { turn: -1, says: 'Down to the workshop' } },
    deep: [0.8, 1 / 40, 1],
    fire: [0.505, 0.706, 0.022, 0.018],
  },
  {
    id: 'study', name: 'study', short: 'Study', top: 0.28,
    says: 'One screen shows what is finished. The other one is still thinking.',
    links: [page('/projects', 'See the projects'), page('/ai', 'Open the AI studios')],
    ways: { lounge: { turn: -1, says: 'Back to the lounge' }, workshop: { turn: 1, says: 'On to the workshop' }, attic: { turn: 1, says: 'Up to the attic' }, fire: { turn: -1, says: 'Out to the fire' } },
    deep: [0.8, 1 / 40, 1],
  },
];
