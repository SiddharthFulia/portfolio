import java.util.Arrays;
import java.util.concurrent.ThreadLocalRandom;

/**
 * Quicksort: split the array around one value, then do the same with both sides.
 * Time O(n log n) on average, O(n²) in the worst case. Memory O(log n) for the calls.
 */
public class QuickSort {
    static void sort(int[] a) {
        sort(a, 0, a.length - 1);
    }

    private static void sort(int[] a, int low, int high) {
        if (low >= high) return;
        int middle = split(a, low, high);
        sort(a, low, middle - 1);
        sort(a, middle + 1, high);
    }

    /** Moves everything up to the pivot to the left and returns the pivot's final place. */
    private static int split(int[] a, int low, int high) {
        // A random pivot: with the last value, a sorted array would be the worst case.
        swap(a, ThreadLocalRandom.current().nextInt(low, high + 1), high);
        int pivot = a[high];
        int next = low;
        for (int i = low; i < high; i++) {
            if (a[i] <= pivot) swap(a, i, next++);
        }
        swap(a, next, high);
        return next;
    }

    private static void swap(int[] a, int i, int j) {
        int held = a[i];
        a[i] = a[j];
        a[j] = held;
    }

    public static void main(String[] args) {
        int[] numbers = {5, 2, 9, 1, 5, 6};
        sort(numbers);
        System.out.println(Arrays.toString(numbers)); // [1, 2, 5, 5, 6, 9]
    }
}
