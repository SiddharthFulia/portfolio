// The name hangs in the sky behind the house: everything below the line of the
// roof is cut away from it, and that line moves with the house.
import { frame, isTall, ramp } from './camera';
import { HOUSE, ROOF } from './rooms';
import { shownOf } from './views';

const FAR = 26; // how far away the letters are

// Lays the roof line over the stage. Returns nothing; only on a new size.
let cut = '';
function cutRoof(sky, W, H, f) {
  const key = `${W} ${H}`;
  if (cut === key && sky.style.clipPath) return;
  cut = key;
  const at = ROOF.map(([x, y]) => `${(f.x + (x - 0.5) * f.size).toFixed(1)}px ${(f.y + (y - 0.5) * f.size).toFixed(1)}px`);
  const [first, last] = [ROOF[0], ROOF[ROOF.length - 1]].map(([, y]) => (f.y + (y - 0.5) * f.size).toFixed(1));
  sky.style.clipPath = `polygon(-3000px -3000px, ${W + 3000}px -3000px, ${W + 3000}px ${last}px, ${at.reverse().join(', ')}, -3000px ${first}px)`;
}

export function moveTitle(sky, name, intro, p, out, cam, { W, H }) {
  const there = out ? 1 - ramp(p, 0.05, 0.2) : 0;
  const words = 1 - ramp(p, 0, 0.07);
  for (const [el, a] of [[sky, there], [intro, out ? words : 0]]) {
    if (el.shown === a) continue;
    el.shown = a;
    el.style.opacity = a;
    el.style.visibility = a > 0 ? 'visible' : 'hidden';
  }
  if (!there || !cam) return;
  const f = frame({ shown: shownOf(HOUSE, isTall(W, H) ? 'tall' : 'wide') }, W, H, false);
  cutRoof(sky, W, H, f);
  // A flat thing `z` away: how much it has grown and where its corner went.
  const seen = (z) => {
    const [ex, ey, ez] = cam.eye, k = z / (z + ez), t = cam.view.deep[0], u = f.size / 2 / t;
    const x = f.x - (ex / (z + ez)) * u - Math.tan(cam.yaw) * u, y = f.y + (ey / (z + ez)) * u;
    return { k, x: x - f.x * k, y: y - f.y * k };
  };
  const house = seen(HOUSE.far), far = seen(FAR);
  sky.style.transform = `matrix(${house.k}, 0, 0, ${house.k}, ${house.x}, ${house.y})`;
  const r = 1 / house.k;
  name.style.transform = `matrix(${far.k * r}, 0, 0, ${far.k * r}, ${(far.x - house.x) * r}, ${(far.y - house.y - p * H * 0.5) * r})`;
}
