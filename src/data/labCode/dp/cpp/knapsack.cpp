// The knapsack: which things are worth the most and still fit? Each is there once.
// best[i][w] is the answer for the first i things and room for w kilos: without the
// new one, or with it in the room that is left. Time and memory O(things · capacity).
#include <algorithm>
#include <iostream>
#include <string>
#include <vector>

struct Thing {
    std::string name;
    std::size_t weight;
    int value;
};

const std::vector<Thing> THINGS = {
    {"tent", 2, 6}, {"stove", 2, 10}, {"camera", 3, 12}, {"laptop", 5, 20}, {"rope", 1, 3},
};

struct Packed {
    int value;
    std::vector<Thing> things;
};

Packed pack(const std::vector<Thing>& things, std::size_t capacity) {
    std::vector<std::vector<int>> best(things.size() + 1, std::vector<int>(capacity + 1, 0));
    for (std::size_t i = 1; i <= things.size(); ++i) {
        const Thing& thing = things[i - 1];
        for (std::size_t room = 0; room <= capacity; ++room) {
            const int without = best[i - 1][room];
            best[i][room] = thing.weight <= room
                ? std::max(without, best[i - 1][room - thing.weight] + thing.value)
                : without;
        }
    }

    // Back through the table: where the number changed, that thing went in.
    std::vector<Thing> packed;
    std::size_t room = capacity;
    for (std::size_t i = things.size(); i > 0; --i) {
        if (best[i][room] == best[i - 1][room]) continue;
        packed.push_back(things[i - 1]);
        room -= things[i - 1].weight;
    }
    std::reverse(packed.begin(), packed.end());
    return {best[things.size()][capacity], packed};
}

int main() {
    const std::size_t capacity = 8;
    const Packed result = pack(THINGS, capacity);
    std::cout << result.value;
    for (const Thing& thing : result.things) std::cout << " " << thing.name;
    std::cout << "\n";
}
