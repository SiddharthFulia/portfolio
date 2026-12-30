// Breadth-first: first the start, then its neighbours, then theirs, ring by ring.
// The first visit to a node is also the shortest way there. Time O(nodes + lines).
#include <iostream>
#include <unordered_map>
#include <utility>
#include <vector>

// @include core/graph.cpp

std::vector<std::pair<char, int>> breadth_first(const Graph& graph, char start) {
    std::unordered_map<char, int> distance{{start, 0}}; // also the list of what is already known
    std::vector<std::pair<char, int>> order{{start, 0}};
    for (std::size_t i = 0; i < order.size(); ++i) { // the list is the queue: it grows while it is read
        const auto [node, steps] = order[i];
        for (char next : graph.at(node)) {
            // Mark it now and not when its turn comes, or it would be in the queue twice.
            if (distance.emplace(next, steps + 1).second) order.emplace_back(next, steps + 1);
        }
    }
    return order;
}

int main() {
    const char start = 'A';
    for (const auto& [node, steps] : breadth_first(GRAPH, start)) std::cout << node << " " << steps << "\n";
}
