// Breadth-first search on a grid: it spreads out evenly like water, so the first
// way it finds is a shortest one. Time and memory O(cells).
#include <algorithm>
#include <iostream>
#include <numeric>
#include <queue>
#include <string>
#include <unordered_map>
#include <vector>

// @include core/grid.cpp

std::vector<int> find_path(const std::vector<std::string>& map) {
    const std::string cells = std::accumulate(map.begin(), map.end(), std::string{});
    const int width = static_cast<int>(map[0].size());
    const int start = static_cast<int>(cells.find('S')), goal = static_cast<int>(cells.find('G'));

    std::unordered_map<int, int> from{{start, NOWHERE}}; // cell → the cell it was reached from
    std::queue<int> waiting({start});
    while (!waiting.empty()) {
        const int cell = waiting.front();
        waiting.pop();
        if (cell == goal) return trace(from, goal);
        for (int next : neighbours(cells, width, cell)) {
            if (from.emplace(next, cell).second) waiting.push(next);
        }
    }
    return {};
}

// @include core/end.cpp
