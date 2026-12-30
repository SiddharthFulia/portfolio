/**
 * Longest common subsequence: the most letters two words share in the same order, not
 * necessarily side by side. It is how diff tools find what stayed the same.
 * length[i][j] is the answer for the first i and the first j letters. Time and memory O(n · m).
 */
public class LongestCommon {
    static String longestCommon(String a, String b) {
        int[][] length = new int[a.length() + 1][b.length() + 1];
        for (int i = 1; i <= a.length(); i++) {
            for (int j = 1; j <= b.length(); j++) {
                length[i][j] = a.charAt(i - 1) == b.charAt(j - 1)
                    ? length[i - 1][j - 1] + 1                       // both words end on this letter
                    : Math.max(length[i - 1][j], length[i][j - 1]);  // leave out the last one of a or of b
            }
        }

        // Back through the table: each step up and to the left on equal letters is one of the answer.
        StringBuilder common = new StringBuilder();
        int i = a.length(), j = b.length();
        while (i > 0 && j > 0) {
            if (a.charAt(i - 1) == b.charAt(j - 1)) {
                common.append(a.charAt(i - 1));
                i--;
                j--;
            } else if (length[i - 1][j] > length[i][j - 1]) {
                i--;
            } else {
                j--;
            }
        }
        return common.reverse().toString();
    }

    public static void main(String[] args) {
        String first = "ABCBDAB";
        String second = "BDCAB";
        System.out.println(longestCommon(first, second));
    }
}
