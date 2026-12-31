import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.List;

/**
 * Binary heap: a queue that always gives the smallest value next, or the largest.
 * The tree needs no pointers. It is a plain list, and the children of place i stand
 * at 2i + 1 and 2i + 2. push and pop: O(log n), looking at the top: O(1).
 * For real work Java brings one along: java.util.PriorityQueue.
 */
public class Heap {
    private final List<Integer> items = new ArrayList<>();
    private final Comparator<Integer> order;

    public Heap(Comparator<Integer> order) {
        this.order = order;
    }

    public int size() {
        return items.size();
    }

    public int top() {
        return items.get(0);
    }

    public void push(int value) {
        // It joins at the end and climbs while it comes before its parent.
        items.add(value);
        int i = items.size() - 1;
        while (i > 0 && before(i, (i - 1) / 2)) {
            Collections.swap(items, i, (i - 1) / 2);
            i = (i - 1) / 2;
        }
    }

    public int pop() {
        int top = items.get(0);
        int last = items.remove(items.size() - 1);
        if (items.isEmpty()) return top;
        // The last one fills the gap at the top and sinks below the better child.
        items.set(0, last);
        int i = 0;
        while (true) {
            int first = i;
            for (int child = 2 * i + 1; child <= 2 * i + 2; child++) {
                if (child < items.size() && before(child, first)) first = child;
            }
            if (first == i) return top;
            Collections.swap(items, i, first);
            i = first;
        }
    }

    private boolean before(int i, int j) {
        return order.compare(items.get(i), items.get(j)) < 0;
    }

    public static void main(String[] args) {
        boolean largestFirst = false;
        Heap heap = new Heap(largestFirst ? Comparator.reverseOrder() : Comparator.naturalOrder());
        for (int value : new int[] {10, 20, 15, 40, 30, 50, 25}) heap.push(value);
        // Taking everything out one by one is a sort: heapsort.
        while (heap.size() > 0) System.out.print(heap.pop() + " ");
        System.out.println();
    }
}
