/**
 * The tree of squares of Barnes and Hut: a square with more than one point has four children. const tree = makeTree(n, theta);
 * tree.build(Y); tree.push(Y, out) adds Σ w²·(y_i − y_j) for every point and gives Σ w over all ordered pairs, w = 1/(1 + |y_i − y_j|²).
 * A square counts as one body in its middle of mass when side / distance < theta. The question is asked once for up to 32 points that lie
 * together, with the distance from the nearest place of their box: quicker than one by one, and a little more exact.
 */
export function makeTree(n, theta) {
  const TOGETHER = 32, next = new Int32Array(n), order = new Int32Array(n);
  let room = 4 * n + 64, size = 0, flat = 0, seen = 0, kid, count, sx, sy, body, F, skip, list;
  const grow = (more) => { const big = (A, T) => { const B = new T(more); if (A) B.set(A); return B; }; kid = big(kid, Int32Array); count = big(count, Int32Array); sx = big(sx, Float64Array); sy = big(sy, Float64Array); body = big(body, Int32Array); room = more; };
  grow(room);
  const build = (Y) => {
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (let i = 0; i < 2 * n; i += 2) { const x = Y[i], y = Y[i + 1]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    const half = Math.max(x1 - x0, y1 - y0, 1e-300) * 0.5000001, mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
    size = 1; kid[0] = 0; count[0] = 0; sx[0] = 0; sy[0] = 0; body[0] = -1;
    for (let i = 0; i < n; i++) {
      const x = Y[2 * i], y = Y[2 * i + 1];
      let node = 0, cx = mx, cy = my, h = half, deep = 0;
      next[i] = -1;
      for (;;) {
        const b = body[node], was = count[node];
        count[node] = was + 1; sx[node] += x; sy[node] += y;
        if (kid[node] === 0) {
          if (was === 0) { body[node] = i; break; }
          if ((Y[2 * b] === x && Y[2 * b + 1] === y) || deep > 50) { next[i] = next[b]; next[b] = i; break; }   // the very same place
          if (size + 4 > room) grow(room * 2);
          const first = size;
          size += 4; kid[node] = first;
          for (let c = first; c < size; c++) { kid[c] = 0; count[c] = 0; sx[c] = 0; sy[c] = 0; body[c] = -1; }
          const c = first + (Y[2 * b] >= cx ? 1 : 0) + (Y[2 * b + 1] >= cy ? 2 : 0);
          count[c] = was; sx[c] = was * Y[2 * b]; sy[c] = was * Y[2 * b + 1]; body[c] = b;
        }
        const right = x >= cx, top = y >= cy;
        node = kid[node] + (right ? 1 : 0) + (top ? 2 : 0);
        h /= 2; cx += right ? h : -h; cy += top ? h : -h; deep++;
      }
    }
    // the tree as one list, the children right behind their parent: walking through it needs no stack
    if (!F || skip.length < size) { const big = Math.max(size, room >> 1); F = new Float64Array(4 * big); skip = new Int32Array(big); list = new Float64Array(3 * big); }
    flat = 0; seen = 0;
    lay(0, (2 * half) / theta);
  };
  const lay = (node, open) => {
    const at = flat++, c = count[node];
    F[4 * at] = sx[node] / c; F[4 * at + 1] = sy[node] / c; F[4 * at + 2] = c;
    if (kid[node] === 0) { F[4 * at + 3] = 0; for (let b = body[node]; b >= 0; b = next[b]) order[seen++] = b; }
    else { F[4 * at + 3] = open * open; for (let k = kid[node], end = k + 4; k < end; k++) if (count[k]) lay(k, open / 2); }
    skip[at] = flat;
  };
  const push = (Y, out) => {
    const T = F, S = skip, L = list, end = flat;
    let sum = 0;
    for (let a = 0, low = 0; a < end;) {
      const m = T[4 * a + 2];
      if (m > TOGETHER && S[a] > a + 1) { a++; continue; }
      const high = low + m;
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, k = 0;
      for (let p = low; p < high; p++) { const i = order[p], x = Y[2 * i], y = Y[2 * i + 1]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, hx = (x1 - x0) / 2, hy = (y1 - y0) / 2;
      for (let b = 0; b < end;) {                        // the bodies that these points see
        const q = 4 * b;
        let u = Math.abs(T[q] - cx) - hx, v = Math.abs(T[q + 1] - cy) - hy;
        if (u < 0) u = 0;
        if (v < 0) v = 0;
        if (T[q + 3] <= u * u + v * v) { L[k] = T[q]; L[k + 1] = T[q + 1]; L[k + 2] = T[q + 2]; k += 3; b = S[b]; } else b++;
      }
      for (let p = low; p < high; p++) {
        const i = order[p], x = Y[2 * i], y = Y[2 * i + 1];
        let fx = 0, fy = 0, s = 0;
        for (let l = 0; l < k; l += 3) { const u = x - L[l], v = y - L[l + 1], w = 1 / (1 + u * u + v * v), c = L[l + 2] * w, f = c * w; s += c; fx += f * u; fy += f * v; }
        out[2 * i] += fx; out[2 * i + 1] += fy; sum += s;
      }
      low = high; a = S[a];
    }
    return sum - n;                                      // every point saw itself, with w = 1
  };
  return { build, push, get size() { return flat; } };
}
