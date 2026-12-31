import java.util.ArrayList;
import java.util.List;

/**
 * Binary search tree: smaller values hang on the left, larger ones on the right,
 * so every step of a search leaves one whole side behind.
 * insert, has, remove: O(height). That is O(log n) for values in random order, but
 * O(n) if they arrive sorted, because the tree is then a chain.
 */
public class SearchTree {
    private static class Node {
        int value;
        Node left, right;

        Node(int value) {
            this.value = value;
        }
    }

    private Node root;

    public void insert(int value) {
        root = insert(root, value);
    }

    public void remove(int value) {
        root = remove(root, value);
    }

    public boolean has(int value) {
        Node node = root;
        while (node != null && node.value != value) node = value < node.value ? node.left : node.right;
        return node != null;
    }

    public int height() {
        return height(root);
    }

    public List<Integer> sorted() {
        List<Integer> out = new ArrayList<>();
        walk(root, out);
        return out;
    }

    // insert and remove return the side of the tree as it is afterwards, so the caller hangs it back in.
    private static Node insert(Node node, int value) {
        if (node == null) return new Node(value);
        if (value < node.value) node.left = insert(node.left, value);
        if (value > node.value) node.right = insert(node.right, value);
        return node;
    }

    private static Node remove(Node node, int value) {
        if (node == null) return null;
        if (value < node.value) {
            node.left = remove(node.left, value);
        } else if (value > node.value) {
            node.right = remove(node.right, value);
        } else if (node.left == null) {
            return node.right;
        } else if (node.right == null) {
            return node.left;
        } else {
            // Two children: the next larger value moves up here and leaves its old place.
            Node next = node.right;
            while (next.left != null) next = next.left;
            node.value = next.value;
            node.right = remove(node.right, next.value);
        }
        return node;
    }

    private static int height(Node node) {
        return node == null ? 0 : 1 + Math.max(height(node.left), height(node.right));
    }

    // Left side, node, right side: that is the sorted order. With the middle line first
    // it is pre-order (good for copying a tree), with the middle line last post-order.
    private static void walk(Node node, List<Integer> out) {
        if (node == null) return;
        walk(node.left, out);
        out.add(node.value);
        walk(node.right, out);
    }

    public static void main(String[] args) {
        SearchTree tree = new SearchTree();
        for (int value : new int[] {50, 30, 70, 20, 40, 60, 80}) tree.insert(value);
        System.out.println(tree.sorted());                       // [20, 30, 40, 50, 60, 70, 80]
        System.out.println(tree.has(60) + " " + tree.has(65));   // true false
        tree.remove(50);
        System.out.println(tree.sorted());                       // [20, 30, 40, 60, 70, 80]
        System.out.println("height " + tree.height());           // height 3
    }
}
