// The games one can open a room for. Light on purpose: the lobby and the server's
// doors need no rules. The rules of a game are in <id>.js beside this file.
//
//   kind     live: steps on the server's clock, binary   turns: a move at a time, JSON
//   v        goes up when old pages can't talk to new rules any more
//   seats    how many can play, the first is the usual number
//   hz       pictures of the state a second, at most
//   options  what the host can choose, the first value is the usual one
//   late     somebody may take a free seat while a match runs
//   idle     seconds without an input after which a seat is given up

export const GAMES = {
  'glass-hockey': {
    name: 'Glass Hockey', kind: 'live', v: 1, goal: 'Knock the puck into the goal at the other end.',
    seats: [2, 4], hz: 64, options: { goals: [7, 5, 11] }, late: false, idle: 45,
  },
  'thin-floor': {
    name: 'Thin Floor', kind: 'live', v: 1, goal: 'The floor falls away under your feet. Be the last one standing.',
    seats: [4, 2, 3, 5, 6, 7, 8], hz: 64, options: { map: ['harbour', 'orchard', 'clockwork'], rounds: [3, 1, 5] }, late: false, idle: 45,
  },
  'ribbon-arena': {
    name: 'Ribbon Arena', kind: 'live', v: 1, goal: 'Grow your ribbon and let the others run into it.',
    seats: [4, 2, 3, 5, 6, 7, 8], hz: 32, options: { minutes: [3, 2, 5] }, late: true, idle: 45,
  },
  'wet-paint': {
    name: 'Wet Paint', kind: 'live', v: 1, goal: 'Roll your colour over more of the floor than the other team.',
    seats: [4, 2, 3, 5, 6, 7, 8], hz: 32, options: { seconds: [120, 90, 180] }, late: true, idle: 45,
  },
  'tin-tanks': {
    name: 'Tin Tanks', kind: 'live', v: 1, goal: 'Marbles come back from the walls. Be the last tank in the sandbox.',
    seats: [4, 2, 3, 5, 6], hz: 64, options: { wins: [3, 5] }, late: true, idle: 45,
  },
  'row-rush': {
    name: 'Row Rush', kind: 'live', v: 1, goal: 'Weave whole rows, and two at once send grey wool to somebody else. The last loom wins.',
    seats: [2, 3, 4, 5, 6], hz: 32, options: {}, late: false, idle: 45,
  },
  'marigold-mile': {
    name: 'Marigold Mile', kind: 'live', v: 1, goal: 'Run, jump and slide over the roofs, and be the first at the marigold gate.',
    seats: [4, 2, 3, 5, 6, 7, 8], hz: 32, options: {}, late: false, idle: 45,
  },
  chess: {
    name: 'Chess', kind: 'turns', v: 1, goal: 'Check the king so that no move saves it.',
    seats: [2], options: { clock: ['5+3', '3+2', '10+5', '15+10'] }, late: false,
  },
  'connect-four': {
    name: 'Connect Four', kind: 'turns', v: 1, goal: 'Four of your discs in a row, in any direction.',
    seats: [2], options: { clock: ['2+3', '1+2', '5+5'] }, late: false,
  },
  reversi: {
    name: 'Reversi', kind: 'turns', v: 1, goal: 'Own more discs than the other when the board is full.',
    seats: [2], options: { clock: ['5+3', '2+2', '10+5'] }, late: false,
  },
  checkers: {
    name: 'Checkers', kind: 'turns', v: 1, goal: 'Capture all pieces of the other or leave them no move.',
    seats: [2], options: { clock: ['5+3', '2+2', '10+5'] }, late: false,
  },
  'chinese-checkers': {
    name: 'Chinese Checkers', kind: 'turns', v: 1, goal: 'Bring your ten marbles to the point across, first. If others still stand in it when it is full, six of yours are enough.',
    seats: [2, 3, 4, 5, 6], options: { clock: ['5+5', '3+3', '10+5'] }, late: false,
  },
  'nine-mens-morris': {
    name: 'Nine Men\'s Morris', kind: 'turns', v: 1, goal: 'Three in a row take a stone. Leave the other one with two.',
    seats: [2], options: { clock: ['5+3', '2+2', '10+5'] }, late: false,
  },
};

/** The choices of a host, cleaned: every option of the game with a value it allows. */
export function cleanOptions(id, given) {
  const out = {};
  for (const [name, values] of Object.entries(GAMES[id].options)) out[name] = values.includes(given?.[name]) ? given[name] : values[0];
  return out;
}
