// Fibonacci with a table: each number is the sum of the two before it, and both are
// already worked out. The plain recursion asks for the same numbers again and again
// and needs about 1.6ⁿ calls. This needs n steps.
#include <cstdint>
#include <iostream>
#include <utility>
#include <vector>

std::uint64_t fibonacci(unsigned n) {
    std::vector<std::uint64_t> table{0, 1};
    for (unsigned i = 2; i <= n; ++i) table.push_back(table[i - 1] + table[i - 2]);
    return table[n];
}

// Only the last two entries are ever read, so two variables are enough. Memory O(1).
std::uint64_t fibonacci_small(unsigned n) {
    std::uint64_t a = 0, b = 1;
    while (n-- > 0) a = std::exchange(b, a + b);
    return a;
}

int main() {
    const unsigned n = 12; // from 94 on 64 bits are too few
    std::cout << fibonacci(n) << " " << fibonacci_small(n) << "\n";
}
