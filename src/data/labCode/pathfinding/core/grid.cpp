// S start, G goal, # wall. The rows are read as one long line of cells, so a cell
// is a single number: one more is a step right, one row width more a step down.
const std::vector<std::string> MAP = {
    "S..#....",
    ".#.#.##.",
    ".#......",
    ".####.#.",
    "......#G",
};
constexpr int NOWHERE = -1;

std::vector<int> neighbours(const std::string& cells, int width, int cell) {
    const int size = static_cast<int>(cells.size());
    std::vector<int> next;
    if ((cell + 1) % width != 0 && cells[cell + 1] != '#') next.push_back(cell + 1);
    if (cell + width < size && cells[cell + width] != '#') next.push_back(cell + width);
    if (cell % width != 0 && cells[cell - 1] != '#') next.push_back(cell - 1);
    if (cell >= width && cells[cell - width] != '#') next.push_back(cell - width);
    return next;
}

// Goes back from the goal to the start and turns that around.
std::vector<int> trace(const std::unordered_map<int, int>& from, int goal) {
    std::vector<int> path;
    for (int cell = goal; cell != NOWHERE; cell = from.at(cell)) path.push_back(cell);
    std::reverse(path.begin(), path.end());
    return path;
}
