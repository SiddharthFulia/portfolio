"""Breadth-first search on a grid: it spreads out evenly like water, so the first
way it finds is a shortest one. Time and memory O(cells).
"""
from collections import deque

# @include core/grid.py


def find_path(grid: list[str]) -> list[int] | None:
    cells, width = "".join(grid), len(grid[0])
    start, goal = cells.index("S"), cells.index("G")

    came_from = {start: None}  # cell -> the cell it was reached from
    queue = deque([start])
    while queue:
        cell = queue.popleft()
        if cell == goal:
            return trace(came_from, goal)
        for step in neighbours(cells, width, cell):
            if step not in came_from:
                came_from[step] = cell
                queue.append(step)
    return None


# @include core/end.py
