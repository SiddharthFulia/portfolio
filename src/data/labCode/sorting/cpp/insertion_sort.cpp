// Insertion sort: each value slides back to its place, as with cards in your hand.
// Time O(n^2), but O(n) when the list is almost sorted. Memory O(1).
#include <iostream>
#include <vector>

void insertion_sort(std::vector<int>& a) {
    for (std::size_t i = 1; i < a.size(); ++i) {
        const int card = a[i];
        std::size_t gap = i;
        while (gap > 0 && a[gap - 1] > card) {
            a[gap] = a[gap - 1]; // larger ones move one place to the right
            --gap;
        }
        a[gap] = card;
    }
}

int main() {
    std::vector<int> numbers = {5, 2, 9, 1, 5, 6};
    insertion_sort(numbers);
    for (int n : numbers) std::cout << n << " "; // 1 2 5 5 6 9
    std::cout << "\n";
}
