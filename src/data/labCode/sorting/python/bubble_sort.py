"""Bubble sort: neighbours swap until nothing is out of place.

Time O(n^2), memory O(1). Good for learning and for lists that are almost sorted.
"""


def bubble_sort(values: list) -> list:
    a = list(values)
    for end in range(len(a) - 1, 0, -1):
        swapped = False
        for i in range(end):
            if a[i] > a[i + 1]:
                a[i], a[i + 1] = a[i + 1], a[i]
                swapped = True
        # The largest one is at the end now. A round without a swap means all are in place.
        if not swapped:
            break
    return a


if __name__ == "__main__":
    print(bubble_sort([5, 2, 9, 1, 5, 6]))  # [1, 2, 5, 5, 6, 9]
