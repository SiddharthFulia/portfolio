// Binary search tree: smaller values hang on the left, larger ones on the right,
// so every step of a search leaves one whole side behind.
// insert, has, remove: O(height). That is O(log n) for values in random order, but
// O(n) if they arrive sorted, because the tree is then a chain.
#include <algorithm>
#include <iostream>
#include <memory>
#include <utility>

class SearchTree {
    struct Node {
        explicit Node(int v) : value(v) {}
        int value;
        std::unique_ptr<Node> left, right;
    };
    using Side = std::unique_ptr<Node>;
    Side root;

    // The place where the value is, or where it would hang.
    static Side& find(Side& side, int value) {
        if (!side || side->value == value) return side;
        return find(value < side->value ? side->left : side->right, value);
    }

    // Left side, node, right side: that is the sorted order. With the middle line first
    // it is pre-order (good for copying a tree), with the middle line last post-order.
    template <class Visit>
    static void walk(const Side& side, Visit visit) {
        if (!side) return;
        walk(side->left, visit);
        visit(side->value);
        walk(side->right, visit);
    }

    static int height(const Side& side) {
        return side ? 1 + std::max(height(side->left), height(side->right)) : 0;
    }

public:
    void insert(int value) {
        Side& side = find(root, value);
        if (!side) side = std::make_unique<Node>(value);
    }

    bool has(int value) { return find(root, value) != nullptr; }

    void remove(int value) {
        Side* side = &find(root, value);
        if (!*side) return;
        if ((*side)->left && (*side)->right) {
            // Two children: the next larger value moves up here and leaves its old place.
            Side* next = &(*side)->right;
            while ((*next)->left) next = &(*next)->left;
            (*side)->value = (*next)->value;
            side = next;
        }
        // One child at most now: it takes the place of the node.
        Side child = std::move((*side)->left ? (*side)->left : (*side)->right);
        *side = std::move(child);
    }

    int height() const { return height(root); }

    void print() const {
        walk(root, [](int value) { std::cout << value << " "; });
        std::cout << "\n";
    }
};

int main() {
    SearchTree tree;
    for (int value : {50, 30, 70, 20, 40, 60, 80}) tree.insert(value);
    tree.print();                                                    // 20 30 40 50 60 70 80
    std::cout << std::boolalpha << tree.has(60) << " " << tree.has(65) << "\n"; // true false
    tree.remove(50);
    tree.print();                                                    // 20 30 40 60 70 80
    std::cout << "height " << tree.height() << "\n";                 // height 3
}
