"""Longest common subsequence: the most letters two words share in the same order, not
necessarily side by side. It is how diff tools find what stayed the same.

length[i][j] is the answer for the first i and the first j letters. Time and memory O(n * m).
"""


def longest_common(a: str, b: str) -> str:
    length = [[0] * (len(b) + 1) for _ in range(len(a) + 1)]
    for i, letter in enumerate(a, 1):
        for j, other in enumerate(b, 1):
            if letter == other:  # both words end on this letter
                length[i][j] = length[i - 1][j - 1] + 1
            else:                # leave out the last one of a or of b
                length[i][j] = max(length[i - 1][j], length[i][j - 1])

    # Back through the table: each step up and to the left on equal letters is one of the answer.
    common = []
    i, j = len(a), len(b)
    while i and j:
        if a[i - 1] == b[j - 1]:
            common.append(a[i - 1])
            i, j = i - 1, j - 1
        elif length[i - 1][j] > length[i][j - 1]:
            i -= 1
        else:
            j -= 1
    return "".join(reversed(common))


if __name__ == "__main__":
    first = "ABCBDAB"
    second = "BDCAB"
    print(longest_common(first, second))
