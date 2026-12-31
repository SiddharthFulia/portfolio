# S start, G goal, # wall. The rows are read as one long line of cells, so a cell
# is a single number: one more is a step right, one row width more a step down.
MAP = [
    "S..#....",
    ".#.#.##.",
    ".#......",
    ".####.#.",
    "......#G",
]


def neighbours(cells: str, width: int, cell: int) -> list[int]:
    steps = []
    if (cell + 1) % width:
        steps.append(cell + 1)
    if cell + width < len(cells):
        steps.append(cell + width)
    if cell % width:
        steps.append(cell - 1)
    if cell >= width:
        steps.append(cell - width)
    return [n for n in steps if cells[n] != "#"]


def trace(came_from: dict, goal: int) -> list[int]:
    """Go back from the goal to the start and turn that around."""
    path = [goal]
    while (before := came_from[path[-1]]) is not None:
        path.append(before)
    return path[::-1]


def draw(grid: list[str], path: list[int]) -> str:
    cells = list("".join(grid))
    for cell in path[1:-1]:
        cells[cell] = "*"
    width = len(grid[0])
    return "\n".join("".join(cells[i:i + width]) for i in range(0, len(cells), width))
