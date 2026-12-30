"""Binary search tree: smaller values hang on the left, larger ones on the right,
so every step of a search leaves one whole side behind.

insert, remove, in: O(height). That is O(log n) for values in random order, but
O(n) if they arrive sorted, because the tree is then a chain.
"""
from __future__ import annotations

from collections.abc import Iterator
from dataclasses import dataclass


@dataclass
class Node:
    value: int
    left: Node | None = None
    right: Node | None = None


class SearchTree:
    def __init__(self) -> None:
        self.root: Node | None = None

    def insert(self, value: int) -> None:
        self.root = _insert(self.root, value)

    def remove(self, value: int) -> None:
        self.root = _remove(self.root, value)

    def __contains__(self, value: int) -> bool:
        node = self.root
        while node and node.value != value:
            node = node.left if value < node.value else node.right
        return node is not None

    def __iter__(self) -> Iterator[int]:
        return _walk(self.root)

    def height(self) -> int:
        def of(node: Node | None) -> int:
            return 1 + max(of(node.left), of(node.right)) if node else 0
        return of(self.root)


# Both return the side of the tree as it is afterwards, so the caller hangs it back in.
def _insert(node: Node | None, value: int) -> Node:
    if node is None:
        return Node(value)
    if value < node.value:
        node.left = _insert(node.left, value)
    elif value > node.value:
        node.right = _insert(node.right, value)
    return node


def _remove(node: Node | None, value: int) -> Node | None:
    if node is None:
        return None
    if value < node.value:
        node.left = _remove(node.left, value)
    elif value > node.value:
        node.right = _remove(node.right, value)
    elif node.left is None:
        return node.right
    elif node.right is None:
        return node.left
    else:
        # Two children: the next larger value moves up here and leaves its old place.
        node.value = next(_walk(node.right))
        node.right = _remove(node.right, node.value)
    return node


def _walk(node: Node | None) -> Iterator[int]:
    # Left side, node, right side: that is the sorted order. With the middle line first
    # it is pre-order (good for copying a tree), with the middle line last post-order.
    if node:
        yield from _walk(node.left)
        yield node.value
        yield from _walk(node.right)


if __name__ == "__main__":
    tree = SearchTree()
    for number in [50, 30, 70, 20, 40, 60, 80]:
        tree.insert(number)
    print(*tree)                   # 20 30 40 50 60 70 80
    print(60 in tree, 65 in tree)  # True False
    tree.remove(50)
    print(*tree)                   # 20 30 40 60 70 80
    print("height", tree.height())  # height 3
