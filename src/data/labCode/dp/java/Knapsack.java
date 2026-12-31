import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

/**
 * The knapsack: which things are worth the most and still fit? Each is there once.
 * best[i][w] is the answer for the first i things and room for w kilos: without the
 * new one, or with it in the room that is left. Time and memory O(things · capacity).
 */
public class Knapsack {
    record Thing(String name, int weight, int value) {}

    static final List<Thing> THINGS = List.of(
        new Thing("tent", 2, 6),
        new Thing("stove", 2, 10),
        new Thing("camera", 3, 12),
        new Thing("laptop", 5, 20),
        new Thing("rope", 1, 3)
    );

    static int[][] fill(List<Thing> things, int capacity) {
        int[][] best = new int[things.size() + 1][capacity + 1];
        for (int i = 1; i <= things.size(); i++) {
            Thing thing = things.get(i - 1);
            for (int room = 0; room <= capacity; room++) {
                int without = best[i - 1][room];
                best[i][room] = thing.weight() <= room
                    ? Math.max(without, best[i - 1][room - thing.weight()] + thing.value())
                    : without;
            }
        }
        return best;
    }

    /** Back through the table: where the number changed, that thing went in. */
    static List<Thing> packed(int[][] best, List<Thing> things, int capacity) {
        List<Thing> packed = new ArrayList<>();
        int room = capacity;
        for (int i = things.size(); i > 0; i--) {
            if (best[i][room] == best[i - 1][room]) continue;
            packed.add(things.get(i - 1));
            room -= things.get(i - 1).weight();
        }
        Collections.reverse(packed);
        return packed;
    }

    public static void main(String[] args) {
        int capacity = 8;
        int[][] best = fill(THINGS, capacity);
        System.out.print(best[THINGS.size()][capacity]);
        for (Thing thing : packed(best, THINGS, capacity)) System.out.print(" " + thing.name());
        System.out.println();
    }
}
