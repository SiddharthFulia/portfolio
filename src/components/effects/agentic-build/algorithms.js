// The small, real algorithms behind the shapes.

// Weights follow the drawn distance, plus a little luck so the answer varies.
export function seededWeights(points, links) {
  return links.map((l) => {
    const [ax, ay] = points[l[0]], [bx, by] = points[l[1]];
    return Math.max(1, Math.round(Math.hypot((ax - bx) * 2, ay - by) * 7 + Math.random() * 5 - 1));
  });
}

// → { order: settled nodes, path: start…goal, via: node → link used, cost }
export function dijkstra(links, weights, start, goal) {
  const dist = { [start]: 0 }, via = {}, order = [], open = new Set([start]);
  while (open.size) {
    const u = [...open].reduce((a, b) => (dist[a] <= dist[b] ? a : b));
    open.delete(u); order.push(u);
    if (u === goal) break;
    links.forEach((l, i) => {
      if (!l.includes(u)) return;
      const v = l[0] === u ? l[1] : l[0];
      if (order.includes(v)) return;
      const d = dist[u] + weights[i];
      if (dist[v] === undefined || d < dist[v]) { dist[v] = d; via[v] = l; open.add(v); }
    });
  }
  const path = [goal];
  while (path[0] !== start) { const l = via[path[0]]; path.unshift(l[0] === path[0] ? l[1] : l[0]); }
  return { order, path, via, cost: dist[goal] };
}
