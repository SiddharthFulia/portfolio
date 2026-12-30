import java.util.Arrays;

/**
 * Bubble sort: neighbours swap until nothing is out of place.
 * Time O(n²), memory O(1). Good for learning and for lists that are almost sorted.
 */
public class BubbleSort {
    static void sort(int[] a) {
        for (int end = a.length - 1; end > 0; end--) {
            boolean swapped = false;
            for (int i = 0; i < end; i++) {
                if (a[i] > a[i + 1]) {
                    int held = a[i];
                    a[i] = a[i + 1];
                    a[i + 1] = held;
                    swapped = true;
                }
            }
            // The largest one is at the end now. A round without a swap means all are in place.
            if (!swapped) return;
        }
    }

    public static void main(String[] args) {
        int[] numbers = {5, 2, 9, 1, 5, 6};
        sort(numbers);
        System.out.println(Arrays.toString(numbers)); // [1, 2, 5, 5, 6, 9]
    }
}
