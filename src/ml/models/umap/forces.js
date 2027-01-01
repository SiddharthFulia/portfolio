// The second half of UMAP: the loss between the fuzzy graph and the map, its slope over all pairs, and the quick way with a few drawn pairs.
// On the map two rows with the squared distance s hold together with v = 1/(1 + a·s^b).

/** Σ over all pairs of −w·log v − h·log(1 − v) for i in [from, to), i < j. push(i, j): the weight h, without the threads. Adds the slope to grad. */
export function pushAll(Y, n, a, b, h, from, to, grad) {
  const loga = Math.log(a);
  let loss = 0;
  for (let i = from; i < to; i++) {
    const x = Y[2 * i], y = Y[2 * i + 1], hi = h ? h[i] : 0;
    let gx = 0, gy = 0;
    for (let j = i + 1, o = 2 * i + 2; j < n; j++, o += 2) {
      const u = x - Y[o], v = y - Y[o + 1], s = u * u + v * v + 1e-12, l = b * Math.log(s), q = 1 / (1 + a * Math.exp(l)), c = h ? hi + h[j] : 1;
      loss -= c * (l + loga + Math.log(q));              // 1 − v = a·s^b·v
      if (grad) { const g = -2 * c * b * q / s, gu = g * u, gv = g * v; gx += gu; gy += gv; grad[o] -= gu; grad[o + 1] -= gv; }
    }
    if (grad) { grad[2 * i] += gx; grad[2 * i + 1] += gy; }
  }
  return loss;
}
/** The part of the threads: −w·log v, and with `whole` the push is made weaker by w, as the cross entropy has it. */
export function pullThreads(Y, { n, start, to, w }, a, b, whole, grad) {
  const loga = Math.log(a);
  let loss = 0;
  for (let i = 0; i < n; i++) {
    const x = Y[2 * i], y = Y[2 * i + 1];
    let gx = 0, gy = 0;
    for (let e = start[i]; e < start[i + 1]; e++) {
      const o = 2 * to[e], u = x - Y[o], v = y - Y[o + 1], s = u * u + v * v + 1e-12, l = b * Math.log(s), p = a * Math.exp(l), q = 1 / (1 + p), lq = Math.log(q), we = w[e];
      loss -= we * lq;
      if (whole) loss += we * (l + loga + lq);
      if (grad) { const g = ((2 * b * we * q) / s) * (whole ? p + 1 : p), gu = g * u, gv = g * v; gx += gu; gy += gv; grad[o] -= gu; grad[o + 1] -= gv; }
    }
    if (grad) { grad[2 * i] += gx; grad[2 * i + 1] += gy; }
  }
  return loss;
}
