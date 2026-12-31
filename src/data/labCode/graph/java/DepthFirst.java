import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Deque;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Depth-first: always on to the next node nobody has seen, and back only at a dead end.
 * Good for finding cycles, parts that hang together or an order of tasks.
 * Time O(nodes + lines).
 */
public class DepthFirst {
    // @include core/Graph.java

    static List<String> depthFirst(Map<String, List<String>> graph, String start) {
        Set<String> seen = new LinkedHashSet<>(); // remembers the order
        Deque<String> stack = new ArrayDeque<>();
        stack.push(start);
        while (!stack.isEmpty()) {
            String node = stack.pop(); // the newest one, where breadth-first takes the oldest
            if (!seen.add(node)) continue;
            // From the last to the first, so that the first neighbour ends up on top.
            List<String> neighbours = graph.get(node);
            for (int i = neighbours.size() - 1; i >= 0; i--) {
                if (!seen.contains(neighbours.get(i))) stack.push(neighbours.get(i));
            }
        }
        return new ArrayList<>(seen);
    }

    public static void main(String[] args) {
        String start = "A";
        System.out.println(String.join(" ", depthFirst(GRAPH, start)));
    }
}
