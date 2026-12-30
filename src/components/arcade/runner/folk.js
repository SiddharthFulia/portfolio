// The ten people in numbers: how they are built (joints.js) and how they move
// (STYLE in moves.js). What they wear: people.js.
export const FOLK = {
  // Saffron jacket, a roll of plans across the back, a red scarf.
  ines: {
    body: { leg: 0.645, torso: 0.345 },
    style: { swing: 0.95, lean: 0.2, kick: 0.33, load: 0.3 },
  },
  // Tall and thin, white hair in the wind, tails and a violin case.
  anton: {
    body: { leg: 0.71, torso: 0.36, shW: 0.155, hipW: 0.075, upper: 0.2, fore: 0.185, neck: 0.06 },
    style: { swing: 0.55, elbow: 1.95, lean: 0.06, knee: 0.29, kick: 0.24, bob: 0.042, out: 0.12, pace: 0.96, jump: 'hurdle', smile: 0.1, chest: 0.18, load: 0.3 },
  },
  // Strong and broad, helmet with a lamp, orange vest, a belt full of tools.
  marta: {
    body: { leg: 0.565, brow: 0.047, torso: 0.365, shW: 0.19, hipW: 0.092, hand: 1.2, upper: 0.18, fore: 0.17 },
    style: { swing: 0.8, out: 0.42, wide: 0.085, roll: 0.13, chest: 0.36, sway: 0.03, bob: 0.03, lean: 0.14, kick: 0.24, knee: 0.17, pace: 1.02, elbow: 1.5, jump: 'tuck', smile: 0.45, toes: 0.12 },
  },
  // A cloud of curls with headphones, short jacket, wide trousers.
  noor: {
    body: { leg: 0.67, torso: 0.33, shW: 0.155, hipW: 0.082 },
    wide: 1.15, // dances with open arms
    style: { swing: 0.7, out: 0.38, elbow: 1.35, bob: 0.055, low: 0.035, lean: 0.1, kick: 0.36, knee: 0.27, hips: 0.3, chest: 0.36, roll: 0.1, pace: 0.93, jump: 'split', smile: 0.6, fist: 0.4, load: -0.2 },
  },
  // Round, white cap, apron strings behind, a basket with loaves.
  teo: {
    body: { leg: 0.545, brow: 0.047, torso: 0.375, shW: 0.175, hipW: 0.088, upper: 0.175, fore: 0.165, neck: 0.03 },
    style: { swing: 0.55, elbow: 1.8, out: 0.45, lean: 0.03, pace: 1.14, kick: 0.2, knee: 0.17, wide: 0.075, sway: 0.028, roll: 0.12, bob: 0.03, jump: 'tuck', smile: 0.55, toes: 0.2, hips: 0.15, twist: 0.5, load: 0.15 },
  },
  // Straw hat, long white plait, ferns growing out of the bag.
  hedda: {
    body: { leg: 0.6, torso: 0.335, shW: 0.152, hipW: 0.08, upper: 0.175, fore: 0.165 },
    style: { swing: 0.62, elbow: 1.75, out: 0.26, lean: 0.12, pace: 1.1, kick: 0.24, knee: 0.18, bob: 0.028, hips: 0.16, jump: 'hurdle', smile: 0.5, toes: 0.1, load: 0.4 },
  },
  // Long brick-red coat, locs tied back, map rolls at the side.
  kwame: {
    body: { leg: 0.715, torso: 0.365, shW: 0.182, hipW: 0.082, upper: 0.2, fore: 0.185, hand: 1.15, flat: true, neck: 0.055 },
    style: { swing: 0.75, lean: 0.13, kick: 0.3, knee: 0.24, pace: 0.9, bob: 0.044, out: 0.2, elbow: 1.5, jump: 'split', smile: 0.2, chest: 0.26, load: 0.35 },
  },
  // Bare arms, a pink rope over the shoulder, hair in a short knot.
  ayla: {
    body: { leg: 0.665, torso: 0.345, shW: 0.168, hipW: 0.08, upper: 0.19, fore: 0.175 },
    style: { swing: 1.12, elbow: 1.6, lean: 0.25, kick: 0.38, knee: 0.29, pace: 1.03, bob: 0.036, low: 0.06, hips: 0.26, chest: 0.36, jump: 'tuck', smile: 0.3, out: 0.17, load: 0.2 },
  },
  // A mountain of a bag: bedroll on top, pan and pot swinging, shorts and big calves.
  bruno: {
    body: { leg: 0.6, torso: 0.4, brow: 0.047, shW: 0.2, hipW: 0.098, upper: 0.195, fore: 0.18, hand: 1.28, big: 1.02, neck: 0.03 },
    style: { swing: 0.5, elbow: 1.9, out: 0.4, lean: 0.23, pace: 0.97, kick: 0.2, knee: 0.17, wide: 0.09, sway: 0.03, roll: 0.13, bob: 0.036, low: 0.065, jump: 'tuck', smile: 0.4, chest: 0.2, toes: 0.14, load: 0.45 },
  },
  // Slight, hair in a bun, a kite on the back whose tails fly along.
  lin: {
    body: { leg: 0.625, torso: 0.325, shW: 0.148, hipW: 0.076, upper: 0.175, fore: 0.165, eye: [0.039, 0.0415, 0.036] },
    style: { swing: 0.6, back: -0.5, out: 0.5, elbow: 0.95, flex: 0.25, twist: 0.05, fist: 0.25, lean: 0.24, bob: 0.05, low: 0.04, pace: 1.06, kick: 0.34, knee: 0.22, jump: 'split', smile: 0.55, wide: 0.035, load: 0.2 },
  },
}
