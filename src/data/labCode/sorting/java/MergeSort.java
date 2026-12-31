import java.util.Arrays;

/**
 * Merge sort: cut the array in half, sort both halves, then zip them together.
 * Time O(n log n), always. Memory O(n). Equal values keep their order.
 */
public class MergeSort {
    static int[] sort(int[] a) {
        if (a.length < 2) return a.clone();
        int middle = a.length / 2;
        return merge(sort(Arrays.copyOfRange(a, 0, middle)), sort(Arrays.copyOfRange(a, middle, a.length)));
    }

    private static int[] merge(int[] left, int[] right) {
        int[] out = new int[left.length + right.length];
        int i = 0, j = 0;
        for (int k = 0; k < out.length; k++) {
            // <= and not <: that is what keeps equal values in their order.
            boolean takeLeft = j == right.length || (i < left.length && left[i] <= right[j]);
            out[k] = takeLeft ? left[i++] : right[j++];
        }
        return out;
    }

    public static void main(String[] args) {
        int[] numbers = {5, 2, 9, 1, 5, 6};
        System.out.println(Arrays.toString(sort(numbers))); // [1, 2, 5, 5, 6, 9]
    }
}
