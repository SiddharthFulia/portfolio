// Red-black tree: a search tree that keeps itself flat. Three rules do it: the top is
// black, a red node has no red child, and every way down meets the same number of black
// nodes. So no way is more than twice as long as another, and insert and has are
// O(log n), even for values that arrive in order.
const LEFT = 0
const RIGHT = 1

type Node = { value: number; red: boolean; parent: Node | null; child: (Node | null)[] }

export class RedBlackTree {
  root: Node | null = null

  has(value: number): boolean {
    let node = this.root
    while (node && node.value !== value) node = node.child[value < node.value ? LEFT : RIGHT]
    return node !== null
  }

  insert(value: number): void {
    let parent: Node | null = null
    let node = this.root
    while (node) {
      if (value === node.value) return
      parent = node
      node = node.child[value < node.value ? LEFT : RIGHT]
    }
    // New nodes are red: the count of black ones stays right, only the second rule can break.
    const added: Node = { value, red: true, parent, child: [null, null] }
    if (parent) parent.child[value < parent.value ? LEFT : RIGHT] = added
    else this.root = added
    this.repair(added)
  }

  repair(node: Node): void {
    while (node.parent?.red) {
      const parent = node.parent
      const grand = parent.parent! // it exists, because the top is never red
      const side = parent === grand.child[LEFT] ? LEFT : RIGHT
      const uncle = grand.child[1 - side]
      if (uncle?.red) {
        // Red uncle: three new colours are enough here, but the question moves up.
        parent.red = false
        uncle.red = false
        grand.red = true
        node = grand
      } else {
        // Black uncle: turn a bent line straight first, then turn the straight one over.
        if (node === parent.child[1 - side]) this.rotate(parent, side)
        grand.child[side]!.red = false
        grand.red = true
        this.rotate(grand, 1 - side)
        break
      }
    }
    this.root!.red = false
  }

  /** The node goes down to that side, and its child from the other side takes its place. */
  rotate(node: Node, side: number): void {
    const up = node.child[1 - side]!
    const between = up.child[side] // the values between the two change hands
    node.child[1 - side] = between
    if (between) between.parent = node
    up.child[side] = node
    up.parent = node.parent
    if (!node.parent) this.root = up
    else node.parent.child[node === node.parent.child[LEFT] ? LEFT : RIGHT] = up
    node.parent = up
  }

  height(node: Node | null = this.root): number {
    return node ? 1 + Math.max(this.height(node.child[LEFT]), this.height(node.child[RIGHT])) : 0
  }

  *walk(node: Node | null = this.root): Generator<string> {
    if (!node) return
    yield* this.walk(node.child[LEFT])
    yield node.value + (node.red ? 'r' : 'b')
    yield* this.walk(node.child[RIGHT])
  }
}

const tree = new RedBlackTree()
for (let value = 1; value <= 15; value++) tree.insert(value)
console.log(...tree.walk()) // the values in order, r for red and b for black
console.log(tree.has(7), tree.has(70)) // true false
console.log(`height ${tree.height()}`) // a plain search tree would be 15 high
