"""Fibonacci with a table: each number is the sum of the two before it, and both are
already worked out. The plain recursion asks for the same numbers again and again
and needs about 1.6 ** n calls. This needs n steps.
"""


def fibonacci(n: int) -> int:
    table = [0, 1]
    for i in range(2, n + 1):
        table.append(table[i - 1] + table[i - 2])
    return table[n]


def fibonacci_small(n: int) -> int:
    """Only the last two entries are ever read, so two variables are enough. Memory O(1)."""
    a, b = 0, 1
    for _ in range(n):
        a, b = b, a + b
    return a


if __name__ == "__main__":
    n = 12
    print(fibonacci(n), fibonacci_small(n))
