// A* on a grid: it tries the cell first for which the way so far plus a guess of the
// rest is smallest. The guess is never too long, so the way it finds is a shortest one.
// Time O(cells · log cells), memory O(cells).
#include <algorithm>
#include <cstdlib>
#include <functional>
#include <iostream>
#include <numeric>
#include <queue>
#include <string>
#include <unordered_map>
#include <utility>
#include <vector>

// @include core/grid.cpp

std::vector<int> find_path(const std::vector<std::string>& map) {
    const std::string cells = std::accumulate(map.begin(), map.end(), std::string{});
    const int width = static_cast<int>(map[0].size());
    const int start = static_cast<int>(cells.find('S')), goal = static_cast<int>(cells.find('G'));
    // Steps to the goal if there were no walls.
    const auto guess = [&](int cell) { return std::abs(cell % width - goal % width) + std::abs(cell / width - goal / width); };

    std::unordered_map<int, int> from{{start, NOWHERE}}; // cell → the cell it was reached from
    std::unordered_map<int, int> cost{{start, 0}};       // cell → steps from the start
    using Entry = std::pair<int, int>;                   // rank, cell
    std::priority_queue<Entry, std::vector<Entry>, std::greater<Entry>> open;
    open.emplace(guess(start), start);
    while (!open.empty()) {
        const int cell = open.top().second;
        open.pop();
        if (cell == goal) return trace(from, goal);
        const int steps = cost.at(cell) + 1;
        for (int next : neighbours(cells, width, cell)) {
            const auto known = cost.find(next);
            if (known != cost.end() && steps >= known->second) continue;
            cost[next] = steps;
            from[next] = cell;
            open.emplace(steps + guess(next), next);
        }
    }
    return {};
}

// @include core/end.cpp
