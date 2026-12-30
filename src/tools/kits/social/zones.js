// Where the buttons and names of an app cover a picture, as shares of it.
// Instagram and Facebook: the ads guide of Meta. Pinterest: its ad specifications,
// given for 1080 by 1920. A video pin keeps more free at the bottom than an idea ad.
export const ZONES = {
  reel: ["Instagram or Facebook reel", { top: 0.14, bottom: 0.35, left: 0.06, right: 0.06 }, "Meta asks to keep about 14% at the top, 35% at the bottom and 6% at each side free."],
  story: ["Instagram or Facebook story", { top: 0.14, bottom: 0.2, left: 0.06, right: 0.06 }, "Meta asks to keep about 14% at the top and 20% at the bottom free."],
  pin: ["Pinterest", { top: 270 / 1920, bottom: 790 / 1920, left: 65 / 1080, right: 195 / 1080 }, "For a video pin Pinterest names 270 pixels at the top, 790 at the bottom, 65 on the left and 195 on the right. For an idea ad 440 at the bottom are enough."],
};
/** The strictest of all, for a video that goes everywhere. */
const sides = ["top", "bottom", "left", "right"];
ZONES.all = ["All at once", Object.fromEntries(sides.map((s) => [s, Math.max(...Object.values(ZONES).map((z) => z[1][s]))])), "What is free in all of them. A careful guess for other apps too: they do not all publish numbers."];
export const safeBox = (id, W = 1080, H = 1920) => { const z = ZONES[id][1]; const up = (n) => Math.ceil(n - 1e-6), x = up(W * z.left), y = up(H * z.top); return { x, y, w: W - x - up(W * z.right), h: H - y - up(H * z.bottom) }; };
