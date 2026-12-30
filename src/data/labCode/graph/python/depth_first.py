"""Depth-first: always on to the next node nobody has seen, and back only at a dead end.
Good for finding cycles, parts that hang together or an order of tasks.
Time O(nodes + lines).
"""

# @include core/graph.py


def depth_first(graph: dict[str, list[str]], start: str) -> list[str]:
    seen = {}  # a dict remembers the order, a set does not
    stack = [start]
    while stack:
        node = stack.pop()  # the newest one, where breadth-first takes the oldest
        if node in seen:
            continue
        seen[node] = True
        # Turned around, so that the first neighbour ends up on top.
        stack += [step for step in reversed(graph[node]) if step not in seen]
    return list(seen)


if __name__ == "__main__":
    print(*depth_first(GRAPH, start="A"))
