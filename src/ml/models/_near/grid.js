// Rows sorted into cells, so that the rows near a place are found without looking at all of them. Exact: a cell is at least as wide as the
// reach, so every row within reach lies in the cell of the place or in one that touches it. Only the three widest columns make cells. That is
// enough for an exact answer in any number of columns, because rows that are too far apart in one column are too far apart in all.

/**
 * makeGrid(Z, n, d, reach) → {
 *   order   row number of each place in the sorted table, P the sorted table itself
 *   cells   how many cells hold rows, start: where the rows of each cell begin in P (cells + 1 numbers)
 *   cellOf  cell of each place in P, cols: the columns that make the cells, side and low: width and beginning of the cells in them
 *   near(P, p, out) writes pairs of cells into out, all from the first to the last of a pair belong to the place at P[p …]; gives how many pairs
 * }
 * columns: 0 puts all rows into one cell, which is the same as comparing with every row.
 */
export function makeGrid(Z, n, d, reach, columns = 3) {
  const min = new Float64Array(d).fill(Infinity), max = new Float64Array(d).fill(-Infinity);
  for (let i = 0, p = 0; i < n; i++) for (let j = 0; j < d; j++, p++) { const v = Z[p]; if (v < min[j]) min[j] = v; if (v > max[j]) max[j] = v; }
  const cols = Array.from({ length: d }, (_, j) => j).filter((j) => max[j] - min[j] > reach).sort((a, b) => max[b] - min[b] - (max[a] - min[a]) || a - b).slice(0, columns);
  const m = cols.length, side = cols.map((j) => Math.max(reach * (1 + 1e-9), (max[j] - min[j]) / 131072)), low = cols.map((j) => min[j]), many = cols.map((j, a) => Math.floor((max[j] - min[j]) / side[a]) + 1);
  const keys = new Float64Array(n), sorted = new Uint32Array(n);
  for (let i = 0; i < n; i++) {
    let key = 0;
    for (let a = m - 1; a >= 0; a--) key = key * many[a] + Math.floor((Z[i * d + cols[a]] - low[a]) / side[a]);
    keys[i] = key; sorted[i] = i;
  }
  if (m) sorted.sort((a, b) => keys[a] - keys[b] || a - b);
  const order = Int32Array.from(sorted), P = new Float64Array(n * d), cellOf = new Int32Array(n), names = new Float64Array(n), first = new Int32Array(n + 1);
  let cells = 0;
  for (let r = 0; r < n; r++) {
    const i = order[r];
    for (let j = 0; j < d; j++) P[r * d + j] = Z[i * d + j];
    if (!r || keys[i] !== names[cells - 1]) { names[cells] = keys[i]; first[cells++] = r; }
    cellOf[r] = cells - 1;
  }
  first[cells] = n;
  const start = first.slice(0, cells + 1), index = names.slice(0, cells);
  // the first cell whose name is not below key
  const find = (key) => { let lo = 0, hi = cells; while (lo < hi) { const q = (lo + hi) >> 1; if (index[q] < key) lo = q + 1; else hi = q; } return lo; };
  function near(T, p, out) {
    if (!m) { out[0] = 0; out[1] = cells - 1; return cells ? 1 : 0; }
    const a = Math.floor((T[p + cols[0]] - low[0]) / side[0]), a0 = Math.max(0, a - 1), a1 = Math.min(many[0] - 1, a + 1);
    if (!(a0 <= a1)) return 0;
    const b = m > 1 ? Math.floor((T[p + cols[1]] - low[1]) / side[1]) : 0, c = m > 2 ? Math.floor((T[p + cols[2]] - low[2]) / side[2]) : 0;
    const b0 = m > 1 ? Math.max(0, b - 1) : 0, b1 = m > 1 ? Math.min(many[1] - 1, b + 1) : 0, c0 = m > 2 ? Math.max(0, c - 1) : 0, c1 = m > 2 ? Math.min(many[2] - 1, c + 1) : 0;
    let pairs = 0;
    for (let z = c0; z <= c1; z++) {
      for (let y = b0; y <= b1; y++) {
        const row = many[0] * (y + (m > 1 ? many[1] : 1) * z), from = find(row + a0);
        let to = from;
        while (to < cells && index[to] <= row + a1) to++;
        if (to > from) { out[pairs * 2] = from; out[pairs * 2 + 1] = to - 1; pairs++; }
      }
    }
    return pairs;
  }
  return { order, P, cells, start, cellOf, cols, side, low, near };
}
/** Room for the pairs that near() writes. */
export const pairs = () => new Int32Array(18);
