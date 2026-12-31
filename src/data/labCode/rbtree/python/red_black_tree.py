"""Red-black tree: a search tree that keeps itself flat. Three rules do it: the top is
black, a red node has no red child, and every way down meets the same number of black
nodes. So no way is more than twice as long as another, and insert and in are
O(log n), even for values that arrive in order.
"""
from __future__ import annotations

from collections.abc import Iterator

LEFT, RIGHT = 0, 1


class Node:
    def __init__(self, value: int, parent: Node | None) -> None:
        self.value = value
        # New nodes are red: the count of black ones stays right, only the second rule can break.
        self.red = True
        self.parent = parent
        self.child: list[Node | None] = [None, None]


class RedBlackTree:
    def __init__(self) -> None:
        self.root: Node | None = None

    def __contains__(self, value: int) -> bool:
        node = self.root
        while node and node.value != value:
            node = node.child[LEFT if value < node.value else RIGHT]
        return node is not None

    def insert(self, value: int) -> None:
        parent, node = None, self.root
        while node:
            if value == node.value:
                return
            parent, node = node, node.child[LEFT if value < node.value else RIGHT]
        added = Node(value, parent)
        if parent:
            parent.child[LEFT if value < parent.value else RIGHT] = added
        else:
            self.root = added
        self._repair(added)

    def _repair(self, node: Node) -> None:
        while node.parent and node.parent.red:
            parent = node.parent
            grand = parent.parent  # it exists, because the top is never red
            side = LEFT if parent is grand.child[LEFT] else RIGHT
            uncle = grand.child[1 - side]
            if uncle and uncle.red:
                # Red uncle: three new colours are enough here, but the question moves up.
                parent.red = uncle.red = False
                grand.red = True
                node = grand
            else:
                # Black uncle: turn a bent line straight first, then turn the straight one over.
                if node is parent.child[1 - side]:
                    self._rotate(parent, side)
                grand.child[side].red = False
                grand.red = True
                self._rotate(grand, 1 - side)
                break
        self.root.red = False

    def _rotate(self, node: Node, side: int) -> None:
        """The node goes down to that side, and its child from the other side takes its place."""
        up = node.child[1 - side]
        between = up.child[side]  # the values between the two change hands
        node.child[1 - side] = between
        if between:
            between.parent = node
        up.child[side] = node
        up.parent = node.parent
        if node.parent is None:
            self.root = up
        else:
            node.parent.child[LEFT if node is node.parent.child[LEFT] else RIGHT] = up
        node.parent = up

    def height(self) -> int:
        def of(node: Node | None) -> int:
            return 1 + max(of(node.child[LEFT]), of(node.child[RIGHT])) if node else 0
        return of(self.root)

    def __iter__(self) -> Iterator[str]:
        def walk(node: Node | None) -> Iterator[str]:
            if node:
                yield from walk(node.child[LEFT])
                yield f"{node.value}{'r' if node.red else 'b'}"
                yield from walk(node.child[RIGHT])
        return walk(self.root)


if __name__ == "__main__":
    tree = RedBlackTree()
    for number in range(1, 16):
        tree.insert(number)
    print(*tree)  # the values in order, r for red and b for black
    print(7 in tree, 70 in tree)  # True False
    print("height", tree.height())  # a plain search tree would be 15 high
