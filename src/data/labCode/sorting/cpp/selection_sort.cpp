// Selection sort: look for the smallest one that is left and put it in front.
// Time O(n^2), memory O(1). It never needs more than n - 1 swaps.
#include <algorithm>
#include <iostream>
#include <vector>

void selection_sort(std::vector<int>& a) {
    for (auto start = a.begin(); start != a.end(); ++start) {
        std::iter_swap(start, std::min_element(start, a.end()));
    }
}

int main() {
    std::vector<int> numbers = {5, 2, 9, 1, 5, 6};
    selection_sort(numbers);
    for (int n : numbers) std::cout << n << " "; // 1 2 5 5 6 9
    std::cout << "\n";
}
