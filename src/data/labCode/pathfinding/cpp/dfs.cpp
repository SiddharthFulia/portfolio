// Depth-first search on a grid: it follows one way to its end before it turns back.
// It gets there, but rarely by a short way. Time and memory O(cells).
#include <algorithm>
#include <iostream>
#include <numeric>
#include <string>
#include <unordered_map>
#include <utility>
#include <vector>

// @include core/grid.cpp

std::vector<int> find_path(const std::vector<std::string>& map) {
    const std::string cells = std::accumulate(map.begin(), map.end(), std::string{});
    const int width = static_cast<int>(map[0].size());
    const int start = static_cast<int>(cells.find('S')), goal = static_cast<int>(cells.find('G'));

    std::unordered_map<int, int> from; // cell → the cell it was reached from
    std::vector<std::pair<int, int>> stack{{start, NOWHERE}};
    while (!stack.empty()) {
        const auto [cell, before] = stack.back(); // the newest first: the only difference to breadth-first
        stack.pop_back();
        if (!from.emplace(cell, before).second) continue;
        if (cell == goal) return trace(from, goal);
        for (int next : neighbours(cells, width, cell)) {
            if (!from.count(next)) stack.emplace_back(next, cell);
        }
    }
    return {};
}

// @include core/end.cpp
