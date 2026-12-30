"""Binary heap: a queue that always gives the smallest value next, or the largest.

The tree needs no pointers. It is a plain list, and the children of place i stand
at 2i + 1 and 2i + 2. push and pop: O(log n), looking at the top: O(1).
For real work Python brings one along: the module heapq.
"""
from operator import gt, lt


class Heap:
    def __init__(self, largest_first: bool = False) -> None:
        self.items: list[int] = []
        self.before = gt if largest_first else lt

    def __len__(self) -> int:
        return len(self.items)

    @property
    def top(self) -> int:
        return self.items[0]

    def push(self, value: int) -> None:
        # It joins at the end and climbs while it comes before its parent.
        self.items.append(value)
        i = len(self.items) - 1
        while i > 0 and self.before(self.items[i], self.items[(i - 1) // 2]):
            parent = (i - 1) // 2
            self._swap(i, parent)
            i = parent

    def pop(self) -> int:
        top, last = self.items[0], self.items.pop()
        if not self.items:
            return top
        # The last one fills the gap at the top and sinks below the better child.
        self.items[0] = last
        i = 0
        while True:
            first = i
            for child in (2 * i + 1, 2 * i + 2):
                if child < len(self.items) and self.before(self.items[child], self.items[first]):
                    first = child
            if first == i:
                return top
            self._swap(i, first)
            i = first

    def _swap(self, i: int, j: int) -> None:
        self.items[i], self.items[j] = self.items[j], self.items[i]


if __name__ == "__main__":
    heap = Heap(largest_first=False)
    for number in [10, 20, 15, 40, 30, 50, 25]:
        heap.push(number)
    # Taking everything out one by one is a sort: heapsort.
    print(*[heap.pop() for _ in range(len(heap))])
