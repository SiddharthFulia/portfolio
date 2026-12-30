import java.util.ArrayList;
import java.util.List;

/**
 * Red-black tree: a search tree that keeps itself flat. Three rules do it: the top is
 * black, a red node has no red child, and every way down meets the same number of black
 * nodes. So no way is more than twice as long as another, and insert and has are
 * O(log n), even for values that arrive in order.
 */
public class RedBlackTree {
    private static final int LEFT = 0, RIGHT = 1;

    private static class Node {
        final int value;
        // New nodes are red: the count of black ones stays right, only the second rule can break.
        boolean red = true;
        Node parent;
        final Node[] child = new Node[2];

        Node(int value, Node parent) {
            this.value = value;
            this.parent = parent;
        }

        int sideOf(int other) {
            return other < value ? LEFT : RIGHT;
        }
    }

    private Node root;

    public boolean has(int value) {
        Node node = root;
        while (node != null && node.value != value) node = node.child[node.sideOf(value)];
        return node != null;
    }

    public void insert(int value) {
        Node parent = null, node = root;
        while (node != null) {
            if (value == node.value) return;
            parent = node;
            node = node.child[node.sideOf(value)];
        }
        Node added = new Node(value, parent);
        if (parent == null) root = added;
        else parent.child[parent.sideOf(value)] = added;
        repair(added);
    }

    private void repair(Node node) {
        while (isRed(node.parent)) {
            Node parent = node.parent;
            Node grand = parent.parent; // it exists, because the top is never red
            int side = parent == grand.child[LEFT] ? LEFT : RIGHT;
            Node uncle = grand.child[1 - side];
            if (isRed(uncle)) {
                // Red uncle: three new colours are enough here, but the question moves up.
                parent.red = false;
                uncle.red = false;
                grand.red = true;
                node = grand;
            } else {
                // Black uncle: turn a bent line straight first, then turn the straight one over.
                if (node == parent.child[1 - side]) rotate(parent, side);
                grand.child[side].red = false;
                grand.red = true;
                rotate(grand, 1 - side);
                break;
            }
        }
        root.red = false;
    }

    private static boolean isRed(Node node) {
        return node != null && node.red;
    }

    /** The node goes down to that side, and its child from the other side takes its place. */
    private void rotate(Node node, int side) {
        Node up = node.child[1 - side];
        Node between = up.child[side]; // the values between the two change hands
        node.child[1 - side] = between;
        if (between != null) between.parent = node;
        up.child[side] = node;
        up.parent = node.parent;
        if (node.parent == null) root = up;
        else node.parent.child[node == node.parent.child[LEFT] ? LEFT : RIGHT] = up;
        node.parent = up;
    }

    public int height() {
        return height(root);
    }

    private static int height(Node node) {
        return node == null ? 0 : 1 + Math.max(height(node.child[LEFT]), height(node.child[RIGHT]));
    }

    private static void walk(Node node, List<String> out) {
        if (node == null) return;
        walk(node.child[LEFT], out);
        out.add(node.value + (node.red ? "r" : "b"));
        walk(node.child[RIGHT], out);
    }

    public static void main(String[] args) {
        RedBlackTree tree = new RedBlackTree();
        for (int value = 1; value <= 15; value++) tree.insert(value);
        List<String> all = new ArrayList<>();
        walk(tree.root, all);
        System.out.println(String.join(" ", all)); // the values in order, r for red and b for black
        System.out.println(tree.has(7) + " " + tree.has(70)); // true false
        System.out.println("height " + tree.height()); // a plain search tree would be 15 high
    }
}
