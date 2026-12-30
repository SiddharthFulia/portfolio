// Merge sort: cut the list in half, sort both halves, then zip them together.
// Time O(n log n), always. Memory O(n). Equal values keep their order.
#include <iostream>
#include <vector>

// Sorts a[low, high). spare is as long as a and is used by every call.
void merge_sort(std::vector<int>& a, std::vector<int>& spare, std::size_t low, std::size_t high) {
    if (high - low < 2) return;
    const std::size_t middle = low + (high - low) / 2;
    merge_sort(a, spare, low, middle);
    merge_sort(a, spare, middle, high);

    std::size_t left = low, right = middle;
    for (std::size_t k = low; k < high; ++k) {
        // <= and not <: that is what keeps equal values in their order.
        const bool take_left = right == high || (left < middle && a[left] <= a[right]);
        spare[k] = take_left ? a[left++] : a[right++];
    }
    for (std::size_t k = low; k < high; ++k) a[k] = spare[k];
}

void merge_sort(std::vector<int>& a) {
    std::vector<int> spare(a.size());
    merge_sort(a, spare, 0, a.size());
}

int main() {
    std::vector<int> numbers = {5, 2, 9, 1, 5, 6};
    merge_sort(numbers);
    for (int n : numbers) std::cout << n << " "; // 1 2 5 5 6 9
    std::cout << "\n";
}
