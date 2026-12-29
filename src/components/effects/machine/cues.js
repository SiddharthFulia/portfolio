// The camera script. Every cue is pinned to a section of the page (`in`, at a
// share of its scroll way) and says what has to fit, in millimetres, not how far
// away the camera is. So one script works on a phone and on a wide screen.
//
//   fit      width and height in mm that must be visible
//   box      the part of the screen they get: centre x, centre y, width, height
//   polar    0 looks straight down on the fans, 90 along the board
//   turn     around the card, degrees
//   look     the point in the middle: x, y, height
//   apart    0 whole, 1 fully apart
//   spread   lifts the upper parts further, out of the picture
//   speed    of time: 1/12 is slow motion
//   run      1: the card has to be running here
//   veil     how much the picture steps back behind the words
// `tall` replaces values on upright screens, `low` on phones held sideways.
const BASE = { fit: [330, 190], box: [0.5, 0.5, 1, 1], polar: 45, turn: 0, look: [0, 0, 18], apart: 0, spread: 1, speed: 1, run: 0, veil: 0 };

const cue = (section, at, shot, tall, low) => ({ in: section, at, shot: { ...BASE, ...shot }, tall: { ...BASE, ...shot, ...tall }, low: { ...BASE, ...shot, ...low } });

export const CUES = [
  cue('hero', 0,
    { fit: [318, 235], box: [0.715, 0.53, 0.54, 0.86], polar: 47, turn: -33, look: [2, 0, 24] },
    { fit: [262, 250], box: [0.53, 0.285, 0.9, 0.38], polar: 44, turn: -52 },
    { box: [0.76, 0.57, 0.45, 0.76] }),
  cue('close', 0.12,
    { fit: [84, 84], box: [0.7, 0.52, 0.5, 0.9], polar: 34, turn: 24, look: [94, 3, 38], speed: 1 / 12, run: 1, veil: 1 },
    { fit: [96, 96], box: [0.5, 0.33, 1, 0.5] },
    { box: [0.77, 0.5, 0.46, 0.9] }),
  cue('close', 0.88,
    { fit: [74, 74], box: [0.7, 0.52, 0.5, 0.9], polar: 55, turn: 52, look: [90, -4, 38], speed: 1 / 12, run: 1, veil: 1 },
    { fit: [88, 88], box: [0.5, 0.33, 1, 0.5] },
    { box: [0.77, 0.5, 0.46, 0.9] }),
  cue('apart', 0.3,
    { fit: [345, 352], box: [0.5, 0.57, 0.56, 0.78], polar: 63, turn: -34, look: [0, 0, 122], apart: 1, speed: 0.4, run: 1 },
    { fit: [255, 385], box: [0.54, 0.49, 0.58, 0.7], polar: 64, turn: -64, look: [0, 0, 114] },
    { box: [0.5, 0.53, 0.5, 0.68] }),
  cue('apart', 0.78,
    { fit: [345, 352], box: [0.5, 0.57, 0.56, 0.78], polar: 66, turn: -24, look: [0, 0, 122], apart: 1, speed: 0.4, run: 1 },
    { fit: [255, 385], box: [0.54, 0.49, 0.58, 0.7], polar: 66, turn: -56, look: [0, 0, 114] },
    { box: [0.5, 0.53, 0.5, 0.68] }),
  // around it: the plug, the board, the chip, and back out
  cue('job', 0.08,
    { fit: [150, 130], box: [0.68, 0.5, 0.6, 0.9], polar: 58, turn: 150, look: [70, 22, 12], apart: 1, spread: 3, speed: 0.7, run: 1, veil: 1 },
    { fit: [150, 140], box: [0.5, 0.3, 1, 0.5] },
    { box: [0.77, 0.5, 0.46, 0.9] }),
  cue('job', 0.38,
    { fit: [170, 130], box: [0.68, 0.5, 0.6, 0.9], polar: 50, turn: 235, look: [-40, 0, 4], apart: 1, spread: 3, speed: 0.7, run: 1, veil: 1 },
    { fit: [150, 140], box: [0.5, 0.3, 1, 0.5] },
    { box: [0.77, 0.5, 0.46, 0.9] }),
  cue('job', 0.66,
    { fit: [66, 62], box: [0.68, 0.5, 0.6, 0.9], polar: 38, turn: 318, look: [0, 0, 20], apart: 1, spread: 3, speed: 0.7, run: 1, veil: 1 },
    { fit: [70, 66], box: [0.5, 0.3, 1, 0.5] },
    { box: [0.77, 0.5, 0.46, 0.9] }),
  cue('job', 0.96,
    { fit: [330, 240], box: [0.68, 0.5, 0.6, 0.9], polar: 60, turn: 334, look: [0, 0, 60], apart: 0.55, spread: 1, run: 1, veil: 0.8 },
    { fit: [250, 300], box: [0.5, 0.3, 1, 0.5], turn: 310 },
    { box: [0.77, 0.5, 0.46, 0.9] }),
  cue('whole', 0.5,
    { fit: [330, 150], box: [0.5, 0.37, 0.86, 0.5], polar: 36, turn: 360, look: [0, 0, 22], run: 1 },
    { fit: [250, 250], box: [0.5, 0.3, 1, 0.46], turn: 318, polar: 40 },
    { box: [0.74, 0.5, 0.48, 0.86] }),
];

const mix = (a, b, t) => (Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * t) : a + (b - a) * t);
export const blend = (a, b, t) => Object.fromEntries(Object.keys(a).map((k) => [k, mix(a[k], b[k], t)]));

/** The shot at a scroll position. `marks` are the scroll positions of the cues. */
export function shotAt(y, marks, kind) {
  let i = marks.findIndex((m) => m > y);
  if (i === 0) return CUES[0][kind];
  if (i < 0) return CUES.at(-1)[kind];
  const t = (y - marks[i - 1]) / Math.max(1, marks[i] - marks[i - 1]);
  return blend(CUES[i - 1][kind], CUES[i][kind], t * t * (3 - 2 * t));
}
