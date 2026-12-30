// The name hangs in the sky behind the house: where the house stands it is cut
// away, and that cut moves with the house.
import { frame, isTall, ramp } from './camera';
import { HOUSE, ROOF } from './rooms';
import { shownOf } from './views';

const FAR = 26; // how far away the letters are
const homeOf = (W, H) => frame({ shown: shownOf(HOUSE, isTall(W, H) ? 'tall' : 'wide') }, W, H, false);

export function cutRoof(sky, W, H) {
  if (sky.cut === `${W} ${H}`) return;
  sky.cut = `${W} ${H}`;
  const f = homeOf(W, H), px = (v) => `${v.toFixed(1)}px`, X = (x) => px(f.x + (x - 0.5) * f.size), Y = (y) => px(f.y + (y - 0.5) * f.size);
  const [left, right] = [X(ROOF[0][0]), X(ROOF[ROOF.length - 1][0])];
  const roof = ROOF.map(([x, y]) => `${X(x)} ${Y(y)}`).reverse().join(', ');
  sky.style.clipPath = `polygon(-3000px -3000px, ${W + 3000}px -3000px, ${W + 3000}px 3000px, ${right} 3000px, ${roof}, ${left} 3000px, -3000px 3000px)`;
}

export function moveTitle(sky, name, intro, p, out, cam, { W, H }) {
  const there = out ? 1 - ramp(p, 0.05, 0.2) : 0;
  for (const [el, a] of [[sky, there], [intro, out ? 1 - ramp(p, 0, 0.07) : 0]]) {
    if (el.shown === a) continue;
    el.shown = a;
    el.style.opacity = a;
    if (el === intro) el.style.visibility = a > 0 ? 'visible' : 'hidden'; // its button is no Tab stop then
  }
  if (!there || !cam) return;
  cutRoof(sky, W, H);
  const f = homeOf(W, H);
  // A flat thing `z` away: how much it has grown and where its corner went.
  const seen = (z) => {
    const [ex, ey, ez] = cam.eye, k = z / (z + ez), t = cam.view.deep[0], u = f.size / 2 / t;
    const x = f.x - (ex / (z + ez)) * u - Math.tan(cam.yaw) * u, y = f.y + (ey / (z + ez)) * u;
    return { k, x: x - f.x * k, y: y - f.y * k };
  };
  const house = seen(HOUSE.far), far = seen(FAR), r = 1 / house.k;
  sky.style.transform = `matrix(${house.k}, 0, 0, ${house.k}, ${house.x}, ${house.y})`;
  name.style.transform = `matrix(${far.k * r}, 0, 0, ${far.k * r}, ${(far.x - house.x) * r}, ${(far.y - house.y - p * H * 0.5) * r})`;
}
