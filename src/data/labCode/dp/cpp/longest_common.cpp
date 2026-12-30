// Longest common subsequence: the most letters two words share in the same order, not
// necessarily side by side. It is how diff tools find what stayed the same.
// length[i][j] is the answer for the first i and the first j letters. Time and memory O(n · m).
#include <algorithm>
#include <iostream>
#include <string>
#include <vector>

std::string longest_common(const std::string& a, const std::string& b) {
    std::vector<std::vector<int>> length(a.size() + 1, std::vector<int>(b.size() + 1, 0));
    for (std::size_t i = 1; i <= a.size(); ++i) {
        for (std::size_t j = 1; j <= b.size(); ++j) {
            length[i][j] = a[i - 1] == b[j - 1]
                ? length[i - 1][j - 1] + 1                        // both words end on this letter
                : std::max(length[i - 1][j], length[i][j - 1]);   // leave out the last one of a or of b
        }
    }

    // Back through the table: each step up and to the left on equal letters is one of the answer.
    std::string common;
    std::size_t i = a.size(), j = b.size();
    while (i > 0 && j > 0) {
        if (a[i - 1] == b[j - 1]) {
            common += a[i - 1];
            --i;
            --j;
        } else if (length[i - 1][j] > length[i][j - 1]) {
            --i;
        } else {
            --j;
        }
    }
    std::reverse(common.begin(), common.end());
    return common;
}

int main() {
    const std::string first = "ABCBDAB";
    const std::string second = "BDCAB";
    std::cout << longest_common(first, second) << "\n";
}
