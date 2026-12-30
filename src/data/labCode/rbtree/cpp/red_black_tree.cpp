// Red-black tree: a search tree that keeps itself flat. Three rules do it: the top is
// black, a red node has no red child, and every way down meets the same number of black
// nodes. So no way is more than twice as long as another, and insert and has are
// O(log n), even for values that arrive in order.
#include <algorithm>
#include <iostream>
#include <memory>
#include <vector>

class RedBlackTree {
    enum Side { LEFT, RIGHT };
    static Side opposite(Side side) { return side == LEFT ? RIGHT : LEFT; }

    struct Node {
        Node(int v, Node* above) : value(v), parent(above) {}
        int value;
        // New nodes are red: the count of black ones stays right, only the second rule can break.
        bool red = true;
        Node* parent;
        Node* child[2] = {nullptr, nullptr};

        Side side_of(int other) const { return other < value ? LEFT : RIGHT; }
    };

    std::vector<std::unique_ptr<Node>> nodes; // owns them; the pointers in the tree only point
    Node* root = nullptr;

    static bool is_red(const Node* node) { return node && node->red; }

    void repair(Node* node) {
        while (is_red(node->parent)) {
            Node* parent = node->parent;
            Node* grand = parent->parent; // it exists, because the top is never red
            const Side side = parent == grand->child[LEFT] ? LEFT : RIGHT;
            Node* uncle = grand->child[opposite(side)];
            if (is_red(uncle)) {
                // Red uncle: three new colours are enough here, but the question moves up.
                parent->red = uncle->red = false;
                grand->red = true;
                node = grand;
            } else {
                // Black uncle: turn a bent line straight first, then turn the straight one over.
                if (node == parent->child[opposite(side)]) rotate(parent, side);
                grand->child[side]->red = false;
                grand->red = true;
                rotate(grand, opposite(side));
                break;
            }
        }
        root->red = false;
    }

    // The node goes down to that side, and its child from the other side takes its place.
    void rotate(Node* node, Side side) {
        Node* up = node->child[opposite(side)];
        Node* between = up->child[side]; // the values between the two change hands
        node->child[opposite(side)] = between;
        if (between) between->parent = node;
        up->child[side] = node;
        up->parent = node->parent;
        if (!node->parent) root = up;
        else node->parent->child[node == node->parent->child[LEFT] ? LEFT : RIGHT] = up;
        node->parent = up;
    }

    static int height(const Node* node) {
        return node ? 1 + std::max(height(node->child[LEFT]), height(node->child[RIGHT])) : 0;
    }

    static void print(const Node* node) {
        if (!node) return;
        print(node->child[LEFT]);
        std::cout << node->value << (node->red ? "r " : "b ");
        print(node->child[RIGHT]);
    }

public:
    bool has(int value) const {
        const Node* node = root;
        while (node && node->value != value) node = node->child[node->side_of(value)];
        return node != nullptr;
    }

    void insert(int value) {
        Node* parent = nullptr;
        for (Node* node = root; node; node = node->child[node->side_of(value)]) {
            if (value == node->value) return;
            parent = node;
        }
        nodes.push_back(std::make_unique<Node>(value, parent));
        Node* added = nodes.back().get();
        if (parent) parent->child[parent->side_of(value)] = added;
        else root = added;
        repair(added);
    }

    int height() const { return height(root); }

    void print() const {
        print(root);
        std::cout << "\n";
    }
};

int main() {
    RedBlackTree tree;
    for (int value = 1; value <= 15; ++value) tree.insert(value);
    tree.print(); // the values in order, r for red and b for black
    std::cout << std::boolalpha << tree.has(7) << " " << tree.has(70) << "\n"; // true false
    std::cout << "height " << tree.height() << "\n"; // a plain search tree would be 15 high
}
