"""Depth-first search on a grid: it follows one way to its end before it turns back.
It gets there, but rarely by a short way. Time and memory O(cells).
"""

# @include core/grid.py


def find_path(grid: list[str]) -> list[int] | None:
    cells, width = "".join(grid), len(grid[0])
    start, goal = cells.index("S"), cells.index("G")

    came_from = {}  # cell -> the cell it was reached from
    stack = [(start, None)]
    while stack:
        cell, before = stack.pop()  # the newest first: the only difference to breadth-first
        if cell in came_from:
            continue
        came_from[cell] = before
        if cell == goal:
            return trace(came_from, goal)
        stack += [(step, cell) for step in neighbours(cells, width, cell) if step not in came_from]
    return None


# @include core/end.py
