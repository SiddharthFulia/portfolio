"""A* on a grid: it tries the cell first for which the way so far plus a guess of the
rest is smallest. The guess is never too long, so the way it finds is a shortest one.
Time O(cells * log cells), memory O(cells).
"""
from heapq import heappop, heappush

# @include core/grid.py


def find_path(grid: list[str]) -> list[int] | None:
    cells, width = "".join(grid), len(grid[0])
    start, goal = cells.index("S"), cells.index("G")

    def guess(cell: int) -> int:
        """Steps to the goal if there were no walls."""
        return abs(cell % width - goal % width) + abs(cell // width - goal // width)

    came_from = {start: None}  # cell -> the cell it was reached from
    cost = {start: 0}          # cell -> steps from the start
    waiting = [(guess(start), start)]
    while waiting:
        _, cell = heappop(waiting)
        if cell == goal:
            return trace(came_from, goal)
        for step in neighbours(cells, width, cell):
            steps = cost[cell] + 1
            if steps < cost.get(step, float("inf")):
                cost[step] = steps
                came_from[step] = cell
                heappush(waiting, (steps + guess(step), step))
    return None


# @include core/end.py
