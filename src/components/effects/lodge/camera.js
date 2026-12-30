// Where the camera stands and what it sees. Positions in a picture are given in
// its square master, 0..1, y down; distances in rough metres from the camera.
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ramp = (v, a, b) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

export const isTall = (W, H) => W / H < 0.86;
const BOX = 0.74; // on a tall screen a room fills this much of the height; the card has the rest

// How a picture lies on the screen: its size and the place of its centre, in px.
export function frame({ shown }, W, H, room) {
  const over = 1.06; // spare edge, so a moving camera never shows the end of it
  const boxH = room && isTall(W, H) ? H * BOX : H;
  const size = Math.max(W / shown[2], boxH / shown[3]) * over;
  return { size, x: W / 2, y: boxH / 2 - (shown[1] + shown[3] / 2 - 0.5) * size };
}
export const mix = (a, b, t) => ({ size: lerp(a.size, b.size, t), x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) });
// Turned, moved aside or further back, a picture has to be larger, or you would
// see past its edge. Walking into it (eye[2] < 0) does that by itself.
export const covering = (f, { eye, yaw }, tan) => ({ ...f, size: f.size * (1 + (Math.abs(Math.tan(yaw)) + (eye[2] < 0 ? 0 : Math.abs(eye[0]) + eye[2])) / tan) });
export const fitOf = (f, W, H) => [f.size / W, f.size / H, (2 * f.x) / W - 1, 1 - (2 * f.y) / H];

export const still = () => ({ eye: [0, 0, 0], yaw: 0, pitch: 0 });

// Screen position of a point [x, y, distance], as 0..1 across and down.
export function onScreen({ deep }, { eye, yaw, pitch, fit }, [mx, my, z]) {
  const x = (mx * 2 - 1) * deep[0] * z - eye[0], y = (1 - my * 2) * deep[0] * z - eye[1], d = -z - eye[2];
  const x1 = x * Math.cos(yaw) + d * Math.sin(yaw), d1 = d * Math.cos(yaw) - x * Math.sin(yaw);
  const y1 = y * Math.cos(pitch) - d1 * Math.sin(pitch), w = -(d1 * Math.cos(pitch) + y * Math.sin(pitch));
  if (w < 0.05) return null;
  return [0.5 + 0.5 * ((x1 / deep[0] / w) * fit[0] + fit[2]), 0.5 - 0.5 * ((y1 / deep[0] / w) * fit[1] + fit[3])];
}

// ── The way to the house ─────────────────────────────────────────────
// `p` is the scroll, 0..1. The house grows at an even rate until you stand in
// front of it; then you walk on through the glass at the speed you have.
const NEAR = 0.62, GROW = 11;
export function distance(p, house) {
  if (p <= NEAR) return house * GROW ** (-p / NEAR);
  const speed = (house / GROW) * (Math.log(GROW) / NEAR);
  return house / GROW - speed * (p - NEAR);
}
/** The p at which you pass the glass. */
export const DOOR = NEAR + NEAR / Math.log(GROW);

// ── The walk between two rooms ───────────────────────────────────────
// 0..1 in time. The first room is left with growing speed, the second one is
// entered at that speed and slows down. They change places in the middle.
const LEAVE = 0.56, ENTER = 0.44;
export const doorOpen = (u) => clamp((u - ENTER) / (LEAVE - ENTER));

export function leaving(u, way, tan) {
  const a = clamp(u / LEAVE), go = a ** 2.3;
  if (way.turn) return { eye: [0, 0, -0.25 * go], yaw: way.turn * 1.15 * go, pitch: 0 };
  const side = (way.at[0] * 2 - 1) * tan, far = Math.min(way.at[2] * 0.6, 2.4);
  const step = Math.sin(a * Math.PI * 3) * 0.022 * a * (1 - a) * 4;
  return { eye: [side * far * go, step + ((1 - way.at[1] * 2) * tan * far * 0.35) * go, -far * go], yaw: Math.atan(side) * 0.8 * ramp(a, 0, 1) * a, pitch: 0 };
}

export function entering(u, way) {
  const b = clamp((u - ENTER) / (1 - ENTER)), rest = (1 - b) ** 3;
  const step = Math.sin(b * Math.PI * 3) * 0.018 * b * (1 - b) * 4;
  if (way.turn) return { eye: [0, step, 0], yaw: -way.turn * 0.6 * rest, pitch: 0 };
  const side = Math.sign(way.at[0] - 0.5) * Math.min(1, Math.abs(way.at[0] - 0.5) * 5);
  return { eye: [-side * 0.12 * rest, step, 0.3 * rest], yaw: -side * 0.3 * rest, pitch: 0 };
}
