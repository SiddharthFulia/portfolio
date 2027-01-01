// A small tree as the `tree` view: a question in each node, the answer in each leaf.
import { say } from '../../core/fit.js';

const signed = (v) => (v > 0 ? `+${say(v)}` : say(v));
/** value(t) gives the number of node t, label(t) its text; share and tone are for classes. Trees of more than `most` nodes show their upper part. */
export function treeView(tree, columns, { title, label = null, value = null, share = null, tone = null, most = 63 } = {}) {
  const nodes = [], size = Math.min(tree.size, most);
  for (let t = 0; t < tree.size && nodes.length < size; t++) {
    const cut = tree.feature[t] >= 0, v = value ? value(t) : tree.value[t * tree.width];
    const node = { id: t, label: cut ? columns[tree.feature[t]] : label ? label(t) : signed(v), n: tree.n[t] };
    if (t > 0) node.parent = tree.parent[t];
    if (cut) node.split = `≤ ${say(tree.cut[t])}`;
    if (!share) node.value = v; else node.share = share(t);
    if (tone) node.tone = tone(t);
    nodes.push(node);
  }
  return { title, lit: null, nodes };
}
