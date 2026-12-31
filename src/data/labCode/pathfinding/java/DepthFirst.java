import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Deque;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Depth-first search on a grid: it follows one way to its end before it turns back.
 * It gets there, but rarely by a short way. Time and memory O(cells).
 */
public class DepthFirst {
    record Step(int cell, int before) {}

    static List<Integer> findPath(String[] map) {
        String cells = String.join("", map);
        int width = map[0].length();
        int start = cells.indexOf('S'), goal = cells.indexOf('G');

        Map<Integer, Integer> from = new HashMap<>(); // cell → the cell it was reached from
        Deque<Step> stack = new ArrayDeque<>();
        stack.push(new Step(start, NOWHERE));
        while (!stack.isEmpty()) {
            Step step = stack.pop(); // the newest first: the only difference to breadth-first
            if (from.putIfAbsent(step.cell(), step.before()) != null) continue;
            if (step.cell() == goal) return trace(from, goal);
            for (int next : neighbours(cells, width, step.cell())) {
                if (!from.containsKey(next)) stack.push(new Step(next, step.cell()));
            }
        }
        return List.of();
    }

    // @include core/Grid.java
}
