// Bubble sort: neighbours swap until nothing is out of place.
// Time O(n^2), memory O(1). Good for learning and for lists that are almost sorted.
#include <iostream>
#include <utility>
#include <vector>

void bubble_sort(std::vector<int>& a) {
    for (std::size_t end = a.size(); end > 1; --end) {
        bool swapped = false;
        for (std::size_t i = 1; i < end; ++i) {
            if (a[i - 1] > a[i]) {
                std::swap(a[i - 1], a[i]);
                swapped = true;
            }
        }
        // The largest one is at the end now. A round without a swap means all are in place.
        if (!swapped) return;
    }
}

int main() {
    std::vector<int> numbers = {5, 2, 9, 1, 5, 6};
    bubble_sort(numbers);
    for (int n : numbers) std::cout << n << " "; // 1 2 5 5 6 9
    std::cout << "\n";
}
