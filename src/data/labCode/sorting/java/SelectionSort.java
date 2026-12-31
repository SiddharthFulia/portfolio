import java.util.Arrays;

/**
 * Selection sort: look for the smallest one that is left and put it in front.
 * Time O(n²), memory O(1). It never needs more than n - 1 swaps.
 */
public class SelectionSort {
    static void sort(int[] a) {
        for (int start = 0; start < a.length - 1; start++) {
            int smallest = start;
            for (int i = start + 1; i < a.length; i++) {
                if (a[i] < a[smallest]) smallest = i;
            }
            int held = a[start];
            a[start] = a[smallest];
            a[smallest] = held;
        }
    }

    public static void main(String[] args) {
        int[] numbers = {5, 2, 9, 1, 5, 6};
        sort(numbers);
        System.out.println(Arrays.toString(numbers)); // [1, 2, 5, 5, 6, 9]
    }
}
