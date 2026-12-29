// The top of the liquid: a row of springs, each pulled along by its neighbours.
// Heights are in pixels, up is positive.
const GAP = 6;       // px between two springs
const STEP = 1 / 120;
const SPEED = 420;   // px/s a wave travels
const PULL = 10;     // back to level
const DRAG = 0.7;
const SMOOTH = 70;   // takes the fine ripples out first

export function createSurface() {
  let n = 0, dx = GAP, h = null, v = null, owed = 0;
  return {
    get count() { return n; },
    get gap() { return dx; },
    at(i) { return h[i]; },
    speed(i) { return v[i]; },
    heightAt(x) { return h[Math.min(n - 1, Math.max(0, Math.round(x / dx)))]; },
    resize(width) {
      const count = Math.max(24, Math.ceil(width / GAP) + 1);
      dx = width / (count - 1);
      if (count === n) return;
      n = count; h = new Float32Array(n); v = new Float32Array(n);
    },
    // Adds `speed` (px/s) around x, fading out over `reach` px.
    push(x, speed, reach) {
      const from = Math.max(0, Math.floor((x - reach * 2) / dx)), to = Math.min(n - 1, Math.ceil((x + reach * 2) / dx));
      for (let i = from; i <= to; i++) { const d = (i * dx - x) / reach; v[i] += speed * Math.exp(-d * d * 1.6); }
    },
    // One wide wave over the whole width, as when a glass is moved.
    rock(speed, phase) {
      for (let i = 0; i < n; i++) { const x = i / (n - 1); v[i] += speed * (Math.cos(Math.PI * (2 * x + phase)) + 0.6 * Math.cos(Math.PI * (5 * x - phase * 1.7))); }
    },
    run(dt) {
      const c = (SPEED / dx) ** 2, s = SMOOTH / dx ** 2;
      for (owed += dt; owed >= STEP; owed -= STEP) {
        let left = h[0], leftV = v[0];
        for (let i = 0; i < n; i++) {
          const right = h[i + 1] ?? h[i], rightV = v[i + 1] ?? v[i], now = h[i], nowV = v[i];
          v[i] += (c * (left + right - 2 * now) - PULL * now + s * (leftV + rightV - 2 * nowV) - DRAG * nowV) * STEP;
          left = now; leftV = nowV;
        }
        for (let i = 0; i < n; i++) h[i] = Math.max(-90, Math.min(90, h[i] + v[i] * STEP));
      }
    },
  };
}
