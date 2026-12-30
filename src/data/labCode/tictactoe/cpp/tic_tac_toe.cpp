// A tic-tac-toe player that never loses. Before each move it plays every possible rest
// of the game to its end and takes the move that is best even against a perfect
// opponent (minimax). Lines that can't change the result are skipped (alpha-beta).
#include <algorithm>
#include <array>
#include <iostream>
#include <string>

constexpr std::array<std::array<std::size_t, 3>, 8> LINES = {{
    {0, 1, 2}, {3, 4, 5}, {6, 7, 8}, {0, 3, 6}, {1, 4, 7}, {2, 5, 8}, {0, 4, 8}, {2, 4, 6},
}};

// A board is nine squares, row by row: 'X', 'O' or '.' for a free one.
using Board = std::string;

char other(char player) { return player == 'X' ? 'O' : 'X'; }

int free_squares(const Board& board) { return static_cast<int>(std::count(board.begin(), board.end(), '.')); }

bool won(const Board& board, char player) {
    return std::any_of(LINES.begin(), LINES.end(), [&](const auto& line) {
        return std::all_of(line.begin(), line.end(), [&](std::size_t i) { return board[i] == player; });
    });
}

// What the board is worth for the player whose turn it is: above 0 they win, 0 is a draw.
int worth(Board& board, char player, int at_least = -10, int at_most = 10) {
    const int left = free_squares(board);
    // Losing early is worse than losing late, so it holds out as long as it can.
    if (won(board, other(player))) return -1 - left;
    int best = left > 0 ? -10 : 0;
    for (char& square : board) {
        if (square != '.') continue;
        square = player;
        // What is good for the other one is bad for me: one function serves both sides.
        best = std::max(best, -worth(board, other(player), -at_most, -std::max(at_least, best)));
        square = '.';
        if (best >= at_most) break; // the other one would never let it come to this
    }
    return best;
}

std::size_t best_move(Board board, char player) {
    std::size_t move = 0;
    int best = -100;
    for (std::size_t i = 0; i < board.size(); ++i) {
        if (board[i] != '.') continue;
        board[i] = player;
        const int value = -worth(board, other(player));
        board[i] = '.';
        if (value > best) {
            best = value;
            move = i;
        }
    }
    return move;
}

int main() {
    // X stands at 0 and 4 and would win at 8, so it has to block there.
    std::cout << "O takes " << best_move("X...X..O.", 'O') << "\n";

    // Two perfect players: always a draw.
    Board board(9, '.');
    char turn = 'X';
    while (free_squares(board) > 0 && !won(board, other(turn))) {
        board[best_move(board, turn)] = turn;
        turn = other(turn);
    }
    std::cout << board << (won(board, 'X') || won(board, 'O') ? " somebody won" : " draw") << "\n";
}
