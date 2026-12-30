// Binary heap: a queue that always gives the smallest value next, or the largest.
// The tree needs no pointers. It is a plain list, and the children of place i stand
// at 2i + 1 and 2i + 2. push and pop: O(log n), looking at the top: O(1).
// For real work C++ brings one along: std::priority_queue.
#include <iostream>
#include <utility>
#include <vector>

class Heap {
    std::vector<int> items;
    bool largest_first;

    bool before(std::size_t i, std::size_t j) const {
        return largest_first ? items[i] > items[j] : items[i] < items[j];
    }

public:
    explicit Heap(bool largest) : largest_first(largest) {}

    std::size_t size() const { return items.size(); }
    int top() const { return items.front(); }

    void push(int value) {
        // It joins at the end and climbs while it comes before its parent.
        items.push_back(value);
        std::size_t i = items.size() - 1;
        while (i > 0 && before(i, (i - 1) / 2)) {
            std::swap(items[i], items[(i - 1) / 2]);
            i = (i - 1) / 2;
        }
    }

    int pop() {
        const int top = items.front();
        // The last one fills the gap at the top and sinks below the better child.
        items.front() = items.back();
        items.pop_back();
        std::size_t i = 0;
        while (true) {
            std::size_t first = i;
            for (std::size_t child : {2 * i + 1, 2 * i + 2}) {
                if (child < items.size() && before(child, first)) first = child;
            }
            if (first == i) return top;
            std::swap(items[i], items[first]);
            i = first;
        }
    }
};

int main() {
    const bool largest_first = false;
    Heap heap(largest_first);
    for (int value : {10, 20, 15, 40, 30, 50, 25}) heap.push(value);
    // Taking everything out one by one is a sort: heapsort.
    while (heap.size() > 0) std::cout << heap.pop() << " ";
    std::cout << "\n";
}
