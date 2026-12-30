import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.PriorityQueue;

/**
 * A* on a grid: it tries the cell first for which the way so far plus a guess of the
 * rest is smallest. The guess is never too long, so the way it finds is a shortest one.
 * Time O(cells · log cells), memory O(cells).
 */
public class AStar {
    record Entry(int rank, int cell) {}

    static List<Integer> findPath(String[] map) {
        String cells = String.join("", map);
        int width = map[0].length();
        int start = cells.indexOf('S'), goal = cells.indexOf('G');

        Map<Integer, Integer> from = new HashMap<>(); // cell → the cell it was reached from
        Map<Integer, Integer> cost = new HashMap<>(); // cell → steps from the start
        PriorityQueue<Entry> open = new PriorityQueue<>(Comparator.comparingInt(Entry::rank));
        from.put(start, NOWHERE);
        cost.put(start, 0);
        open.add(new Entry(guess(start, goal, width), start));
        while (!open.isEmpty()) {
            int cell = open.remove().cell();
            if (cell == goal) return trace(from, goal);
            int steps = cost.get(cell) + 1;
            for (int next : neighbours(cells, width, cell)) {
                if (steps >= cost.getOrDefault(next, Integer.MAX_VALUE)) continue;
                cost.put(next, steps);
                from.put(next, cell);
                open.add(new Entry(steps + guess(next, goal, width), next));
            }
        }
        return List.of();
    }

    /** Steps to the goal if there were no walls. */
    static int guess(int cell, int goal, int width) {
        return Math.abs(cell % width - goal % width) + Math.abs(cell / width - goal / width);
    }

    // @include core/Grid.java
}
