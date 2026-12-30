// What the table games for two have in common. In a state, side 1 is who began
// and side 2 the other one: gold and red, slate and pearl, White and Black.

export const THINK_MS = 320; // a computer player answers within 400

export const sideOf = (s, seat) => (seat === s.first ? 1 : 2);
export const seatOf = (s, side) => (side === 1 ? s.first : 1 - s.first);

/** Why this seat may not move now, or null. `turn` is the seat that may, -1 for nobody. */
export const waits = (turn, seat) => (turn < 0 ? 'This game is over.' : seat === turn ? null : 'It is not your turn.');

/** A result. `seat` has won, -1 is a draw. `score` gives the number of a seat, without it a win counts 1 and a draw a half. */
export const ending = (seat, note, score = (s) => (seat < 0 ? 0.5 : Number(s === seat))) => ({
  places: [0, 1].map((s) => ({ seat: s, place: seat < 0 || s === seat ? 1 : 2, score: score(s) })), note,
});

export const isSquare = (i, below) => Number.isInteger(i) && i >= 0 && i < below;
