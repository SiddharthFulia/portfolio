import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Queue;

/**
 * Breadth-first search on a grid: it spreads out evenly like water, so the first
 * way it finds is a shortest one. Time and memory O(cells).
 */
public class BreadthFirst {
    static List<Integer> findPath(String[] map) {
        String cells = String.join("", map);
        int width = map[0].length();
        int start = cells.indexOf('S'), goal = cells.indexOf('G');

        Map<Integer, Integer> from = new HashMap<>(); // cell → the cell it was reached from
        Queue<Integer> queue = new ArrayDeque<>();
        from.put(start, NOWHERE);
        queue.add(start);
        while (!queue.isEmpty()) {
            int cell = queue.remove();
            if (cell == goal) return trace(from, goal);
            for (int next : neighbours(cells, width, cell)) {
                if (from.putIfAbsent(next, cell) == null) queue.add(next);
            }
        }
        return List.of();
    }

    // @include core/Grid.java
}
