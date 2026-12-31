// Depth-first: always on to the next node nobody has seen, and back only at a dead end.
// Good for finding cycles, parts that hang together or an order of tasks.
// Time O(nodes + lines).
#include <iostream>
#include <unordered_map>
#include <unordered_set>
#include <vector>

// @include core/graph.cpp

std::vector<char> depth_first(const Graph& graph, char start) {
    std::unordered_set<char> seen;
    std::vector<char> order;
    std::vector<char> stack{start};
    while (!stack.empty()) {
        const char node = stack.back(); // the newest one, where breadth-first takes the oldest
        stack.pop_back();
        if (!seen.insert(node).second) continue;
        order.push_back(node);
        // From the last to the first, so that the first neighbour ends up on top.
        const std::vector<char>& neighbours = graph.at(node);
        for (auto next = neighbours.rbegin(); next != neighbours.rend(); ++next) {
            if (!seen.count(*next)) stack.push_back(*next);
        }
    }
    return order;
}

int main() {
    const char start = 'A';
    for (char node : depth_first(GRAPH, start)) std::cout << node << " ";
    std::cout << "\n";
}
