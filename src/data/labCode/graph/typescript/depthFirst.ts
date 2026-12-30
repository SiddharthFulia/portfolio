// Depth-first: always on to the next node nobody has seen, and back only at a dead end.
// Good for finding cycles, parts that hang together or an order of tasks.
// Time O(nodes + lines).

// @include core/graph.ts

export function depthFirst(graph: Graph, start: string): string[] {
  const seen = new Set<string>()
  const stack = [start]
  while (stack.length) {
    const node = stack.pop()! // the newest one, where breadth-first takes the oldest
    if (seen.has(node)) continue
    seen.add(node)
    // Turned around, so that the first neighbour ends up on top.
    for (const next of [...graph[node]].reverse()) {
      if (!seen.has(next)) stack.push(next)
    }
  }
  return [...seen] // a Set remembers the order
}

const start = 'A'
console.log(...depthFirst(GRAPH, start))
