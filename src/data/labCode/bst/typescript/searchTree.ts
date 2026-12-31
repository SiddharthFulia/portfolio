// Binary search tree: smaller values hang on the left, larger ones on the right,
// so every step of a search leaves one whole side behind.
// insert, has, remove: O(height). That is O(log n) for values in random order, but
// O(n) if they arrive sorted, because the tree is then a chain.
type Node = { value: number; left: Node | null; right: Node | null }

export class SearchTree {
  root: Node | null = null

  insert(value: number): void {
    this.root = insert(this.root, value)
  }

  remove(value: number): void {
    this.root = remove(this.root, value)
  }

  has(value: number): boolean {
    let node = this.root
    while (node && node.value !== value) node = value < node.value ? node.left : node.right
    return node !== null
  }

  height(node: Node | null = this.root): number {
    return node ? 1 + Math.max(this.height(node.left), this.height(node.right)) : 0
  }

  // Left side, node, right side: that is the sorted order. With the middle line first
  // it is pre-order (good for copying a tree), with the middle line last post-order.
  *walk(node: Node | null = this.root): Generator<number> {
    if (!node) return
    yield* this.walk(node.left)
    yield node.value
    yield* this.walk(node.right)
  }
}

// Both return the side of the tree as it is afterwards, so the caller hangs it back in.
function insert(node: Node | null, value: number): Node {
  if (!node) return { value, left: null, right: null }
  if (value < node.value) node.left = insert(node.left, value)
  if (value > node.value) node.right = insert(node.right, value)
  return node
}

function remove(node: Node | null, value: number): Node | null {
  if (!node) return null
  if (value < node.value) node.left = remove(node.left, value)
  else if (value > node.value) node.right = remove(node.right, value)
  else if (!node.left) return node.right
  else if (!node.right) return node.left
  else {
    // Two children: the next larger value moves up here and leaves its old place.
    let next = node.right
    while (next.left) next = next.left
    node.value = next.value
    node.right = remove(node.right, next.value)
  }
  return node
}

const tree = new SearchTree()
for (const value of [50, 30, 70, 20, 40, 60, 80]) tree.insert(value)
console.log(...tree.walk())             // 20 30 40 50 60 70 80
console.log(tree.has(60), tree.has(65)) // true false
tree.remove(50)
console.log(...tree.walk())             // 20 30 40 60 70 80
console.log('height', tree.height())    // height 3
