import java.util.ArrayDeque;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Queue;

/**
 * Breadth-first: first the start, then its neighbours, then theirs, ring by ring.
 * The first visit to a node is also the shortest way there. Time O(nodes + lines).
 */
public class BreadthFirst {
    // @include core/Graph.java

    static Map<String, Integer> breadthFirst(Map<String, List<String>> graph, String start) {
        Map<String, Integer> distance = new LinkedHashMap<>(); // also the list of what is already known
        Queue<String> queue = new ArrayDeque<>();
        distance.put(start, 0);
        queue.add(start);
        while (!queue.isEmpty()) {
            String node = queue.remove();
            for (String next : graph.get(node)) {
                // Mark it now and not when its turn comes, or it would be in the queue twice.
                if (distance.containsKey(next)) continue;
                distance.put(next, distance.get(node) + 1);
                queue.add(next);
            }
        }
        return distance;
    }

    public static void main(String[] args) {
        String start = "A";
        breadthFirst(GRAPH, start).forEach((node, steps) -> System.out.println(node + " " + steps));
    }
}
