"""A tic-tac-toe player that never loses. Before each move it plays every possible rest
of the game to its end and takes the move that is best even against a perfect
opponent (minimax). Lines that can't change the result are skipped (alpha-beta).
"""

LINES = [(0, 1, 2), (3, 4, 5), (6, 7, 8), (0, 3, 6), (1, 4, 7), (2, 5, 8), (0, 4, 8), (2, 4, 6)]

# A board is a list of nine squares, row by row: "X", "O" or "." for a free one.
OTHER = {"X": "O", "O": "X"}


def free(board: list[str]) -> list[int]:
    return [i for i, square in enumerate(board) if square == "."]


def won(board: list[str], player: str) -> bool:
    return any(all(board[i] == player for i in line) for line in LINES)


def worth(board: list[str], player: str, at_least: int = -10, at_most: int = 10) -> int:
    """What the board is worth for the player whose turn it is: above 0 they win, 0 is a draw."""
    left = free(board)
    # Losing early is worse than losing late, so it holds out as long as it can.
    if won(board, OTHER[player]):
        return -1 - len(left)
    best = -10 if left else 0
    for i in left:
        board[i] = player
        # What is good for the other one is bad for me: one function serves both sides.
        best = max(best, -worth(board, OTHER[player], -at_most, -max(at_least, best)))
        board[i] = "."
        if best >= at_most:  # the other one would never let it come to this
            break
    return best


def best_move(board: list[str], player: str) -> int:
    def after(i: int) -> int:
        return -worth(board[:i] + [player] + board[i + 1:], OTHER[player])
    return max(free(board), key=after)


if __name__ == "__main__":
    # X stands at 0 and 4 and would win at 8, so it has to block there.
    print("O takes", best_move(list("X...X..O."), "O"))

    # Two perfect players: always a draw.
    game, turn = ["."] * 9, "X"
    while free(game) and not won(game, OTHER[turn]):
        game[best_move(game, turn)] = turn
        turn = OTHER[turn]
    print("".join(game), "somebody won" if won(game, "X") or won(game, "O") else "draw")
