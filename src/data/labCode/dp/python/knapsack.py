"""The knapsack: which things are worth the most and still fit? Each is there once.

best[i][w] is the answer for the first i things and room for w kilos: without the
new one, or with it in the room that is left. Time and memory O(things * capacity).
"""
from typing import NamedTuple


class Thing(NamedTuple):
    name: str
    weight: int
    value: int


THINGS = [
    Thing("tent", 2, 6),
    Thing("stove", 2, 10),
    Thing("camera", 3, 12),
    Thing("laptop", 5, 20),
    Thing("rope", 1, 3),
]


def pack(things: list[Thing], capacity: int) -> tuple[int, list[Thing]]:
    best = [[0] * (capacity + 1)]
    for thing in things:
        before = best[-1]
        best.append([
            max(without, before[room - thing.weight] + thing.value) if thing.weight <= room else without
            for room, without in enumerate(before)
        ])

    # Back through the table: where the number changed, that thing went in.
    packed = []
    room = capacity
    for i in range(len(things), 0, -1):
        if best[i][room] != best[i - 1][room]:
            packed.append(things[i - 1])
            room -= things[i - 1].weight
    return best[-1][capacity], packed[::-1]


if __name__ == "__main__":
    worth, chosen = pack(THINGS, capacity=8)
    print(worth, *[thing.name for thing in chosen])
