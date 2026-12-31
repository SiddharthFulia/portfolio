"""Selection sort: look for the smallest one that is left and put it in front.

Time O(n^2), memory O(1). It never needs more than n - 1 swaps.
"""


def selection_sort(values: list) -> list:
    a = list(values)
    for start in range(len(a) - 1):
        smallest = min(range(start, len(a)), key=a.__getitem__)
        a[start], a[smallest] = a[smallest], a[start]
    return a


if __name__ == "__main__":
    print(selection_sort([5, 2, 9, 1, 5, 6]))  # [1, 2, 5, 5, 6, 9]
