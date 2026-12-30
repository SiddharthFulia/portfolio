"""Insertion sort: each value slides back to its place, as with cards in your hand.

Time O(n^2), but O(n) when the list is almost sorted. Memory O(1).
"""


def insertion_sort(values: list) -> list:
    a = list(values)
    for i in range(1, len(a)):
        card = a[i]
        gap = i
        while gap > 0 and a[gap - 1] > card:
            a[gap] = a[gap - 1]  # larger ones move one place to the right
            gap -= 1
        a[gap] = card
    return a


if __name__ == "__main__":
    print(insertion_sort([5, 2, 9, 1, 5, 6]))  # [1, 2, 5, 5, 6, 9]
