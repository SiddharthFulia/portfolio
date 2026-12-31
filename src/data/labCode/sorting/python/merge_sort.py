"""Merge sort: cut the list in half, sort both halves, then zip them together.

Time O(n log n), always. Memory O(n). Equal values keep their order.
"""


def merge_sort(values: list) -> list:
    if len(values) < 2:
        return list(values)
    middle = len(values) // 2
    return merge(merge_sort(values[:middle]), merge_sort(values[middle:]))


def merge(left: list, right: list) -> list:
    out = []
    i = j = 0
    while i < len(left) and j < len(right):
        if left[i] <= right[j]:  # <= and not <: that is what keeps equal values in their order
            out.append(left[i])
            i += 1
        else:
            out.append(right[j])
            j += 1
    return out + left[i:] + right[j:]  # one of the two still has a rest


if __name__ == "__main__":
    print(merge_sort([5, 2, 9, 1, 5, 6]))  # [1, 2, 5, 5, 6, 9]
