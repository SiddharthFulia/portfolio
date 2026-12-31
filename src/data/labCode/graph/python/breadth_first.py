"""Breadth-first: first the start, then its neighbours, then theirs, ring by ring.
The first visit to a node is also the shortest way there. Time O(nodes + lines).
"""
from collections import deque

# @include core/graph.py


def breadth_first(graph: dict[str, list[str]], start: str) -> dict[str, int]:
    distance = {start: 0}  # also the list of what is already known
    queue = deque([start])
    while queue:
        node = queue.popleft()
        for step in graph[node]:
            # Mark it now and not when its turn comes, or it would be in the queue twice.
            if step not in distance:
                distance[step] = distance[node] + 1
                queue.append(step)
    return distance


if __name__ == "__main__":
    for name, steps in breadth_first(GRAPH, start="A").items():
        print(name, steps)
