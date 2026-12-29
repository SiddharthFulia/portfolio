// What one frame looks like: sizes, light and camera for a place on the way.
// Used by the live version and by scripts/photo-spiral.mjs for the stills.
import { FLARE, LIP, camera, middle, mix, project, smooth, clamp } from './shape.js';

// round: pictures per turn. arms: rows that wind down side by side.
export const PLANS = {
  large: { round: 20, arms: 9, length: 13, out: 1.75, bends: [7, 4], anisotropy: 8 },
  small: { round: 14, arms: 6, length: 10, out: 1.35, bends: [6, 3], anisotropy: 4 },
};
export const range = (plan) => ({ round: plan.round, arms: plan.arms, from: -plan.length, to: LIP + plan.out });

// tone: exposure, light left in the deep, hairline, lift of dark pictures.
// fog: where pictures start to go and are gone, at the mouth and inside.
// grout is --bg from tokens.css.
const LOOKS = {
  dark: { tone: [1.12, 0.3, 0.2, 1.3], glow: [0.98, 0.55, 0.2], grout: [10 / 255, 10 / 255, 14 / 255], fog: [6, 11.5, 3.4, 9] },
  light: { tone: [1, 0.74, 0.06, 1.05], glow: [1, 0.99, 0.97], grout: [247 / 255, 245 / 255, 242 / 255], fog: [6, 13, 4, 15] },
};

export function frameAt(p, { plan, width, height, theme, spin = 0, look = [0, 0], rise = 0 }) {
  const aspect = width / height, tall = 1 - smooth(0.6, 1.25, aspect);
  const fov = mix(60, 66, tall) * Math.PI / 180;
  const cam = camera(p, { length: plan.length, tall, look, rise });
  const inside = smooth(0.08, 0.34, p), { fog } = LOOKS[theme];
  const end = -plan.length - FLARE, [x, z] = middle(end);
  return {
    ...cam, fov, aspect,
    view: project(cam, fov, aspect),
    spin: spin - p * 2.4,
    fog: [mix(fog[0], fog[2], inside), mix(fog[1], fog[3], inside)],
    ends: [-plan.length, LIP + plan.out],
    tone: LOOKS[theme].tone,
    grout: LOOKS[theme].grout,
    glow: [...LOOKS[theme].glow, smooth(0.3, 0.6, p)],
    far: [x, end, z],
    swap: 0, show: 0, edge: 0, dim: 1, lifted: [],
  };
}

// World → CSS px in the stage, with the distance along the view, or null behind the eye.
export function toScreen(m, [x, y, z], width, height) {
  const w = m[3] * x + m[7] * y + m[11] * z + m[15];
  if (w < 0.05) return null;
  return [
    ((m[0] * x + m[4] * y + m[8] * z + m[12]) / w * 0.5 + 0.5) * width,
    (0.5 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / w * 0.5) * height,
    w,
  ];
}

export { clamp };
