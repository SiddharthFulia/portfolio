// Breadth-first: first the start, then its neighbours, then theirs, ring by ring.
// The first visit to a node is also the shortest way there. Time O(nodes + lines).

// @include core/graph.ts

export function breadthFirst(graph: Graph, start: string): Map<string, number> {
  const distance = new Map([[start, 0]]) // also the list of what is already known
  const queue = [start]
  for (const node of queue) { // the queue grows while it is read
    for (const next of graph[node]) {
      // Mark it now and not when its turn comes, or it would be in the queue twice.
      if (distance.has(next)) continue
      distance.set(next, distance.get(node)! + 1)
      queue.push(next)
    }
  }
  return distance
}

const start = 'A'
for (const [node, steps] of breadthFirst(GRAPH, start)) console.log(node, steps)
