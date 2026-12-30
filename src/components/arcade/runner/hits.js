// What can happen to a runner: by what was hit, and by what they were doing.
// A game says figure.update(dt, { move: 'trip', hit: { … } }) from the moment
// they touch it, and the figure does the rest from its own place: where it flies,
// lands and stops belongs to the move, the root stays where the touch was.
//
//   the run is over
//     trip    a foot caught on something low: flies over it, lands on hands and belly
//     flip    head or chest against something high: the feet fly on, lands on the back
//     splat   face-on: flat against it for a moment, slides down it, sits dazed
//     plow    slides into it feet first, folds up, spins to a stop
//     drop    stopped in the air, falls straight down
//     side    into the side of it while changing lane: thrown back sideways
//     caught  by the monkey: turns round, hands up
//   the run goes on, for `lasts` seconds
//     stub    a foot against a rock, hops on the other
//     smack   vines in the face
//   down
//     plunge  a hole: rows with arms and legs, looks down, looks up, gone
//     brink   past a corner: brakes, runs off the edge, hangs there a blink, then plunges
//
//   hit   side   -1 | 1: where it is, or which foot
//         top    how high it is over the ground, in metres: what they fly over
//         under  how high its lower edge hangs (flip)
//         wall   z of its front in the figure's own space, below 0 is ahead:
//                no part of the figure goes past it (splat, plow, drop, side: x)
//         deep   from its front to its back (trip: they land behind it)
//         high   how high the root was when it happened (drop, splat); the game lets
//                the root come down to 0, or leaves that to the move: `falls`
//         speed  metres a second they had
//
// `card`: seconds from the touch until all has been seen and the card may come.
export const HITS = {
  trip: { card: 1.4 }, flip: { card: 1.4 }, splat: { card: 1.5 }, plow: { card: 1.35 }, drop: { card: 1.3 }, side: { card: 1.3 },
  caught: { card: 1.6 }, plunge: { card: 1.5 }, brink: { card: 1.6 },
  stub: { lasts: 0.9 }, smack: { lasts: 0.9 },
}
export const CALM_CARD = 0.9 // with reduced motion

/** The slow moment: how fast time goes `age` real seconds after the touch. */
export const slowly = (age, calm) => {
  if (calm || age < 0 || age > 0.34) return 1
  if (age < 0.2) return 0.16
  const t = (age - 0.2) / 0.14
  return 0.16 + 0.84 * t * t * (3 - 2 * t)
}
