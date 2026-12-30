"""Quicksort: split the list around one value, then do the same with both sides.

Time O(n log n) on average, O(n^2) in the worst case. Memory O(log n) for the calls.
"""
from random import randint


def quick_sort(values: list) -> list:
    a = list(values)

    def split(low: int, high: int) -> int:
        """Move everything up to the pivot to the left; return the pivot's final place."""
        # A random pivot: with the last value, a sorted list would be the worst case.
        pick = randint(low, high)
        a[pick], a[high] = a[high], a[pick]
        place = low
        for i in range(low, high):
            if a[i] <= a[high]:
                a[i], a[place] = a[place], a[i]
                place += 1
        a[place], a[high] = a[high], a[place]
        return place

    def sort(low: int, high: int) -> None:
        if low < high:
            middle = split(low, high)
            sort(low, middle - 1)
            sort(middle + 1, high)

    sort(0, len(a) - 1)
    return a


if __name__ == "__main__":
    print(quick_sort([5, 2, 9, 1, 5, 6]))  # [1, 2, 5, 5, 6, 9]
