// S start, G goal, # wall. The rows are read as one long line of cells, so a cell
// is a single number: one more is a step right, one row width more a step down.
static final String[] MAP = {
    "S..#....",
    ".#.#.##.",
    ".#......",
    ".####.#.",
    "......#G",
};
static final int NOWHERE = -1;

static List<Integer> neighbours(String cells, int width, int cell) {
    List<Integer> next = new ArrayList<>();
    if ((cell + 1) % width != 0) next.add(cell + 1);
    if (cell + width < cells.length()) next.add(cell + width);
    if (cell % width != 0) next.add(cell - 1);
    if (cell >= width) next.add(cell - width);
    next.removeIf(n -> cells.charAt(n) == '#');
    return next;
}

/** Goes back from the goal to the start and turns that around. */
static List<Integer> trace(Map<Integer, Integer> from, int goal) {
    List<Integer> path = new ArrayList<>();
    for (int cell = goal; cell != NOWHERE; cell = from.get(cell)) path.add(cell);
    Collections.reverse(path);
    return path;
}

public static void main(String[] args) {
    List<Integer> path = findPath(MAP);
    if (path.isEmpty()) {
        System.out.println("The walls leave no way");
        return;
    }
    int width = MAP[0].length();
    StringBuilder cells = new StringBuilder(String.join("", MAP));
    for (int cell : path.subList(1, path.size() - 1)) cells.setCharAt(cell, '*');
    System.out.println(path.size() - 1 + " steps");
    for (int i = 0; i < cells.length(); i += width) System.out.println(cells.substring(i, i + width));
}
