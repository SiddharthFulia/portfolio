import java.util.Arrays;

/**
 * Insertion sort: each value slides back to its place, as with cards in your hand.
 * Time O(n²), but O(n) when the list is almost sorted. Memory O(1).
 */
public class InsertionSort {
    static void sort(int[] a) {
        for (int i = 1; i < a.length; i++) {
            int card = a[i];
            int gap = i;
            while (gap > 0 && a[gap - 1] > card) {
                a[gap] = a[gap - 1]; // larger ones move one place to the right
                gap--;
            }
            a[gap] = card;
        }
    }

    public static void main(String[] args) {
        int[] numbers = {5, 2, 9, 1, 5, 6};
        sort(numbers);
        System.out.println(Arrays.toString(numbers)); // [1, 2, 5, 5, 6, 9]
    }
}
