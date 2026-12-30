import java.util.stream.IntStream;

/**
 * A tic-tac-toe player that never loses. Before each move it plays every possible rest
 * of the game to its end and takes the move that is best even against a perfect
 * opponent (minimax). Lines that can't change the result are skipped (alpha-beta).
 */
public class TicTacToe {
    static final int[][] LINES = {
        {0, 1, 2}, {3, 4, 5}, {6, 7, 8}, {0, 3, 6}, {1, 4, 7}, {2, 5, 8}, {0, 4, 8}, {2, 4, 6}
    };

    // A board is nine squares, row by row: 'X', 'O' or '.' for a free one.
    static char other(char player) {
        return player == 'X' ? 'O' : 'X';
    }

    static int[] free(char[] board) {
        return IntStream.range(0, 9).filter(i -> board[i] == '.').toArray();
    }

    static boolean won(char[] board, char player) {
        for (int[] line : LINES) {
            if (board[line[0]] == player && board[line[1]] == player && board[line[2]] == player) return true;
        }
        return false;
    }

    /** What the board is worth for the player whose turn it is: above 0 they win, 0 is a draw. */
    static int worth(char[] board, char player, int atLeast, int atMost) {
        int[] left = free(board);
        // Losing early is worse than losing late, so it holds out as long as it can.
        if (won(board, other(player))) return -1 - left.length;
        int best = left.length > 0 ? -10 : 0;
        for (int i : left) {
            board[i] = player;
            // What is good for the other one is bad for me: one method serves both sides.
            best = Math.max(best, -worth(board, other(player), -atMost, -Math.max(atLeast, best)));
            board[i] = '.';
            if (best >= atMost) break; // the other one would never let it come to this
        }
        return best;
    }

    static int bestMove(char[] board, char player) {
        int move = -1, best = Integer.MIN_VALUE;
        for (int i : free(board)) {
            board[i] = player;
            int worth = -worth(board, other(player), -10, 10);
            board[i] = '.';
            if (worth > best) {
                best = worth;
                move = i;
            }
        }
        return move;
    }

    public static void main(String[] args) {
        // X stands at 0 and 4 and would win at 8, so it has to block there.
        System.out.println("O takes " + bestMove("X...X..O.".toCharArray(), 'O'));

        // Two perfect players: always a draw.
        char[] board = ".........".toCharArray();
        char turn = 'X';
        while (free(board).length > 0 && !won(board, other(turn))) {
            board[bestMove(board, turn)] = turn;
            turn = other(turn);
        }
        boolean over = won(board, 'X') || won(board, 'O');
        System.out.println(new String(board) + (over ? " somebody won" : " draw"));
    }
}
