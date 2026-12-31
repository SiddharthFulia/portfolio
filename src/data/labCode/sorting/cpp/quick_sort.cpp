// Quicksort: split the list around one value, then do the same with both sides.
// Time O(n log n) on average, O(n^2) in the worst case. Memory O(log n) for the calls.
#include <iostream>
#include <random>
#include <utility>
#include <vector>

// Moves everything up to the pivot to the left and returns the pivot's final place.
int split(std::vector<int>& a, int low, int high) {
    // A random pivot: with the last value, a sorted list would be the worst case.
    static std::mt19937 random{std::random_device{}()};
    std::swap(a[std::uniform_int_distribution<int>(low, high)(random)], a[high]);
    int next = low;
    for (int i = low; i < high; ++i) {
        if (a[i] <= a[high]) std::swap(a[i], a[next++]);
    }
    std::swap(a[next], a[high]);
    return next;
}

void quick_sort(std::vector<int>& a, int low, int high) {
    if (low >= high) return;
    const int middle = split(a, low, high);
    quick_sort(a, low, middle - 1);
    quick_sort(a, middle + 1, high);
}

void quick_sort(std::vector<int>& a) {
    quick_sort(a, 0, static_cast<int>(a.size()) - 1);
}

int main() {
    std::vector<int> numbers = {5, 2, 9, 1, 5, 6};
    quick_sort(numbers);
    for (int n : numbers) std::cout << n << " "; // 1 2 5 5 6 9
    std::cout << "\n";
}
