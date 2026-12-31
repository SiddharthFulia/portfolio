/**
 * Fibonacci with a table: each number is the sum of the two before it, and both are
 * already worked out. The plain recursion asks for the same numbers again and again
 * and needs about 1.6ⁿ calls. This needs n steps.
 */
public class Fibonacci {
    static long fibonacci(int n) {
        long[] table = new long[Math.max(2, n + 1)];
        table[1] = 1;
        for (int i = 2; i <= n; i++) table[i] = table[i - 1] + table[i - 2];
        return table[n];
    }

    /** Only the last two entries are ever read, so two variables are enough. Memory O(1). */
    static long fibonacciSmall(int n) {
        long a = 0, b = 1;
        for (int i = 0; i < n; i++) {
            long sum = a + b;
            a = b;
            b = sum;
        }
        return a;
    }

    public static void main(String[] args) {
        int n = 12; // from 93 on a long is too small: use BigInteger
        System.out.println(fibonacci(n) + " " + fibonacciSmall(n));
    }
}
