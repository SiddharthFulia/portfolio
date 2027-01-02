const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const LETTERS = 'abcdefghijklmnopqrstuvwxyz'
const spaced = (bits) => [...bits].join(' ')
const five = (c) => LETTERS.indexOf(c).toString(2).padStart(5, '0')
// All that happens for each letter, with a picture of the row after every change. Places 1 and 2 are brothers, 3 and 4 too, and so on
function replay(text) {
  const count = [0], inside = ['new'], boss = [], spot = { new: 0 }, out = []
  const shot = () => ({ count: [...count], inside: [...inside], boss: [...boss] })
  const above = (p) => (p > 0 ? boss[(p - 1) >> 1] : -1), note = (p) => { if (typeof inside[p] === 'number') boss[inside[p]] = p; else spot[inside[p]] = p }
  for (const c of text) {
    const known = c in spot, path = []
    let p = known ? spot[c] : spot.new, way = ''
    for (let q = p; q >= 0; q = above(q)) { path.push(q); if (q > 0) way = (q % 2) + way }
    const one = { c, known, way, path, before: shot(), moves: [], stays: false }
    if (!known) { inside[p] = boss.length; boss.push(p); count.push(0, 0); inside.push(c, 'new'); note(count.length - 2); note(count.length - 1); p = count.length - 2; one.grown = shot() }
    const climb = []
    while (p >= 0) {
      let front = p
      while (front > 0 && count[front - 1] === count[p]) front--
      if (front < p && front === above(p)) { if (known) one.stays = true } else if (front < p) {
        const names = [named(shot(), p), named(shot(), front)];
        [inside[front], inside[p]] = [inside[p], inside[front]]; note(front); note(p)
        one.moves.push({ front, p, names, state: shot() }); p = front
      }
      count[p]++; climb.push(p); p = above(p)
    }
    out.push({ ...one, climb, after: shot() })
  }
  return out
}
// The letters below a node, and a plus if "new" is there as well. So a leaf and the node above it never look alike
function named(s, p) {
  const all = (q) => (typeof s.inside[q] === 'number' ? [...all(2 * s.inside[q] + 1), ...all(2 * s.inside[q] + 2)] : [s.inside[q]]), x = all(p)
  if (x.length === 1 || p === 0) return p === 0 && x.length > 1 ? 'all' : x[0]
  const letters = x.filter((c) => c !== 'new')
  return (letters.length > 3 ? `${letters[0]}..` : letters.join('')) + (letters.length < x.length ? '+' : '')
}
const START = { count: [0], inside: ['new'], boss: [] }
const treeOf = (s, tone = {}) => ({ cells: s.inside.map((x, i) => (typeof x === 'number' ? s.count[i] : x)), kids: s.inside.map((x) => (typeof x === 'number' ? [2 * x + 1, 2 * x + 2] : [])), root: 0, notes: Object.fromEntries(s.inside.flatMap((x, i) => (typeof x === 'number' ? [] : [[i, `${s.count[i]}`]]))), tone })
const rowOf = (s, tone = {}) => ({ rows: [s.inside.map((_, i) => named(s, i)), s.count], left: ['node', 'count'], top: range(0, s.count.length), tone: Object.fromEntries(Object.entries(tone).map(([k, ps]) => [k, ps.flatMap((p) => [[0, p], [1, p]])])) })
const sentOf = (frames, now) => ({ cells: frames.map((f) => `${f.way}${f.known ? '' : f.c}`), tone: now ? { now: [frames.length - 1] } : {} })
const VIEWS = {
  tree: { type: 'tree', label: 'tree, 1 to the left and 0 to the right' },
  row: { type: 'grid', label: 'the row, + means with "new" below' },
  sent: { type: 'row', label: 'sent, f is short for its five digits' },
}
// Both ways do the same to the tree. The second one speaks of places, because places are all it has
function* show(text, byPlace) {
  const frames = replay(text)
  const pic = (s, tone, sent) => ({ tree: treeOf(s, tone), row: rowOf(s, tone), sent })
  yield { at: 'begin', say: byPlace ? 'At first the row has one place, place 0. "new" stands there and counts 0.' : 'At first there is only one node. It is the leaf "new", and it counts 0.', vars: {}, ...pic(START, {}, { cells: [] }) }
  for (const [k, f] of frames.entries()) {
    const sent = sentOf(frames.slice(0, k + 1), true), vars = { c: f.c }, down = [...f.path].reverse().slice(1), last = f.after.count.length
    const places = `${down.length > 1 ? 'places' : 'place'} ${down.length > 1 ? `${down.slice(0, -1).join(', ')} and ${down.at(-1)}` : down[0]}`
    const way = !f.way ? `${f.c} is new, and "new" is the root. So only its five digits are sent, ${five(f.c)}.`
      : byPlace ? `${f.c} is ${f.known ? 'known. Its way' : 'new. The way to "new"'} leads over ${places}, odd is 1 and even is 0: ${spaced(f.way)}.${f.known ? '' : ` Then follows ${five(f.c)}.`}`
        : f.known ? `${f.c} is known. The way to its leaf is ${spaced(f.way)}.` : `${f.c} is new. The way to "new" is ${spaced(f.way)}, and then follow its five digits, ${five(f.c)}.`
    const counted = `${f.stays ? 'Its parent counts the same, but it stays. ' : ''}All on the way up count 1 more.`
    if (f.known && !f.moves.length) { yield { at: ['way', 'count'], say: `${way} ${f.stays ? '' : 'Nothing changes places. '}${counted}`, vars, ...pic(f.after, { now: f.climb }, sent) }; continue }
    yield { at: 'way', say: way, vars, ...pic(f.before, { now: f.path }, sent) }
    const two = byPlace ? `Places ${last - 2} and ${last - 1} are added below the old "new": ${f.c}, and the next "new".` : `"new" gets two children at the end of the row: ${f.c}, and behind it the next "new".`
    if (!f.known && !f.moves.length) yield { at: ['grow', 'count'], say: `${two} ${counted}`, vars, ...pic(f.after, { now: f.climb }, sent) }
    else if (!f.known) yield { at: 'grow', say: two, vars, ...pic(f.grown, { now: [last - 2, last - 1] }, sent) }
    for (const [i, m] of f.moves.entries()) {
      const end = i === f.moves.length - 1, s = end ? f.after : m.state, who = m.names[0] === f.c ? f.c : `The node above, ${m.names[0]},`
      const swap = byPlace ? `${who} goes from place ${m.p} to place ${m.front}, where its count begins, and ${m.names[1]} to place ${m.p}.` : `${who} changes places with ${m.names[1]}, the first one with the same count.`
      yield { at: ['swap', 'count'], say: `${swap} Then ${end ? 'all on the way up count' : 'it counts'} 1 more.`, vars, ...pic(s, { now: end ? f.climb.filter((p) => p !== m.front) : [], pair: [m.front, m.p] }, sent) }
    }
  }
  const sent = frames.map((f) => f.way + (f.known ? '' : five(f.c))).join('')
  yield { at: 'end', say: `That was the last letter. ${sent.length} digits were sent${sent.length < 60 ? `: ${sent}` : ''}.`, vars: {}, ...pic(frames.at(-1).after, {}, { ...sentOf(frames), tone: { good: range(0, frames.length) } }) }
  return sent
}
// Letters of which each comes about 1.6 times as often as the next one. That makes the deepest trees
function steep(r, n) { const names = r.shuffle([...LETTERS]), out = []; let a = 1, b = 1, i = 0; while (out.length < n && i < 26) { for (let k = 0; k < a && out.length < n; k++) out.push(names[i]); [a, b] = [b, a + b]; i++ } return r.shuffle(out).join('') }

export default {
  rank: 22011,
  title: 'Code that learns with every letter',
  known: ['Adaptive Huffman coding', 'FGK algorithm', 'Sibling property'],
  also: ['dynamic Huffman code', 'Faller Gallager Knuth', 'one-pass compression', 'code tree that updates itself'],
  level: 'very hard',
  sections: ['binary-trees', 'design'],
  parts: { greedy: 'best-first', 'binary-trees': 'flatten-and-rebuild', design: 'apps-and-games' },
  tags: ['greedy', 'tree', 'simulation', 'design'],
  topics: ['trees', 'greedy-intervals'],
  about: 'Frequent letters get short codes, although nobody has counted them before. The code tree changes after each letter by one fixed rule.',

  task: [
    'A diver sends a text through the water in high and low tones, written as 1 and 0. Frequent letters should get short codes, but nobody has counted them. So both sides keep the same tree and change it after each letter. At first it is only the leaf "new" with the count 0.',
    'All nodes stand in a row, the root first. On the way down, 1 leads to the front one of two children and 0 to the other. A known letter is sent as the way to its leaf, a new one as the way to "new" and five digits for its place in the alphabet, from 00000 for `a`. Then "new" gets two children at the end of the row, both with the count 0: first the letter, then the next "new".',
    'Now go from the letter\'s leaf up to the root. Each node first changes places, with all below it, with the first node of the same count, unless that is its parent. Then it counts 1 more, and its parent at the new place is next. Return all that is sent.',
  ],
  call: {
    name: 'sendText',
    takes: { text: { type: 'string', label: 'Text', least: 1, upTo: 100000, most: 10, letters: 'a-z', lettersSay: 'only small letters from a to z' } },
    gives: 'string',
  },
  examples: [
    { in: { text: 'referee' }, out: '100010001000000101111100', why: 'The first r is 10001, as r is number 17 if a is 0. Then e is 0 and 00100, and f is 00 and 00101. After that the codes are 11 for e, 11 for r, 0 for e and 0 for the last e.' },
    { in: { text: 'noon' }, out: '011010011100101', why: 'n is 01101 and o is 0 and 01110. The second o is 01. With that its leaf changes places with n, and so the last n is 01 as well.' },
    { in: { text: 'mmmm' }, out: '01100111', why: 'Once m is known, its leaf is right below the root, and 1 is enough.' },
  ],
  limits: [
    { is: '1 to 100,000 letters', so: 'Going through the text read so far for each letter would be 5 billion steps.' },
    { is: 'Only small letters', so: 'The row never has more than 53 nodes, and a way never more than 26 digits. Up to about 600,000 digits are sent, so join them at the end.' },
  ],
  hints: [
    'Write down the counts of the row after each letter of the first sample. What do you notice about their order?',
    'Two children always stand side by side, even after a change. So the place of a node already says whether it is a 1 or a 0.',
    'You only need two lists: what stands at each place, and at which place each thing stands. A change then swaps two entries, and all that hangs below moves along by itself.',
  ],
  asks: {
    views: VIEWS,
    *steps({ text }) {
      const f = replay(text), pic = (s, n, tone = {}, now = true) => ({ tree: treeOf(s, tone), row: rowOf(s, tone), sent: sentOf(f.slice(0, n), now && n > 0) })
      yield { say: 'The text is "referee". Nobody knows a letter yet, so r is sent as its five digits, 10001.', ...pic(f[0].before, 1, { now: [0] }) }
      yield { say: 'Now "new" has two children: r and the next "new". For e the way to "new" is 0, and then come its five digits.', ...pic(f[1].before, 2, { now: f[1].path }) }
      yield { say: 'After r, e and f the second e comes. The way down to it is 1 1, and that is all that is sent.', ...pic(f[3].before, 4, { now: f[3].path }) }
      yield { say: 'Before e counts 2, it changes places with the first node that counts 1 as well. It is nearer to the root now.', ...pic(f[3].after, 4, { pair: [f[3].moves[0].front, f[3].moves[0].p] }) }
      yield { say: 'At the end e has come four times, and its way has one digit. In all, 24 digits have been sent.', ...pic(f.at(-1).after, f.length, { good: [f.at(-1).after.inside.indexOf('e')] }, false) }
    },
  },
  hidden: [
    { name: 'A single letter', in: { text: 'z' }, breaks: 'Expecting a way to "new" at the beginning. The tree is only this leaf, so five digits are all that is sent.' },
    { name: 'Sent before the change', in: { text: 'baa' }, breaks: 'Changing the tree and sending afterwards, or writing the way from the leaf upwards. The second a is 01.', catches: ['Changes the tree before sending', 'Reads the code from the leaf upwards'] },
    { name: 'A branch moves up', in: { text: 'acba' }, breaks: 'Changing only leaves. When b comes, the node above it has to change places too, and with it a whole branch.', catches: ['Never changes places', 'Only the letter changes places'] },
    { name: 'Past several others', in: { text: 'cbba' }, breaks: 'Changing places with the neighbour. Three nodes count 1 when the second b comes, and it has to go to the very first of them.', catches: ['Changes with the next one only'] },
    { name: 'Another way up', in: { text: 'cbbaa' }, breaks: 'Going on above the place where the leaf was before. Then the counts do not add up any more.', catches: ['Changes with the next one only'] },
    { name: 'Equal counts', in: { text: 'bacba' }, breaks: 'Building a best tree from the counts each time. Several trees are equally good here, but only one of them follows from the rule.', catches: ['Builds the best tree anew each time'] },
    { name: 'The whole alphabet backwards', in: { text: 'zyxwvutsrqponmlkjihgfedcba' }, breaks: 'Sending only five digits for a new letter. The other side would take them for the codes of known ones.', catches: ['Sends new letters without the way'] },
    { name: 'In turns', in: { text: 'abcdabcdabcdabcdabcd' }, breaks: 'A mistake with equal counts that shows only later. All four letters overtake each other again and again.', catches: ['Changes with the next one only', 'Never changes places'] },
    { name: 'A few hundred letters', size: 300, make: 'random', breaks: 'Whatever goes wrong only in larger trees. Both ways have to send the same digits.', catches: ['Never changes places', 'Changes with the next one only', 'Only the letter changes places', 'Builds the best tree anew each time'] },
    { name: 'Largest size, by chance', size: 100000, make: (r, n) => ({ text: range(0, n).map(() => LETTERS[r.int(0, 25)]).join('') }), breaks: 'Joining the whole result anew for each letter. It gets 480,000 digits long.' },
    { name: 'Largest size, very uneven', size: 100000, make: (r, n) => ({ text: steep(r, n) }), breaks: 'Codes in a fixed number of digits. The rarest letters here have ways of more than 15 digits.' },
    { name: 'Largest size, one letter only', size: 100000, make: (r, n) => ({ text: 'q'.repeat(n) }), breaks: 'Going through all that was read so far. Each of the 100,000 letters is a single 1, except for the first.' },
    { name: 'Largest size, in long stretches', size: 100000, make: (r, n) => { const names = r.shuffle([...LETTERS]); return { text: range(0, n).map((i) => names[Math.floor((i * 26) / n)]).join('') } }, breaks: 'Believing that a known letter stays near the root. Each one is overtaken by those that come later.' },
  ],
  random(r, n = r.int(1, 10)) { const k = n > 10 ? 26 : r.int(1, 4), from = r.int(0, 26 - k); return { text: range(0, n).map(() => LETTERS[from + (r.chance(0.5) ? r.int(0, k - 1) : r.int(0, (k - 1) >> 1))]).join('') } },
  worst: (n) => ({ text: range(0, n).map((i) => LETTERS[(i * 7) % 26]).join('') }),

  approaches: [
    {
      id: 'nodes-with-links',
      name: 'Nodes that know their parent',
      time: 'O(n · k · d)', space: 'O(n + k)',
      growth: false,
      cost: 'k is the number of different letters and d the length of a way. For each node on the way the row is looked through from the front, and it has up to 53 nodes. For 100,000 mixed letters that is 7 to 8 million looks.',
      idea: [
        'Do what the rule says. Each node has a count, its place in the row, its parent and its two children. For each letter there is a link to its leaf.',
        'The way is read from the leaf upwards, so each digit goes in front of those found before. To find the first node of the same count, go through the row from the front.',
        'To change places, the two nodes swap their parents, their sides there, and their places in the row. What hangs below comes along, because those links do not change.',
      ],
      right: 'Every step of the rule is carried out as it stands there, in the same order. The other side does the same after reading a letter, so both trees are always equal, and the digits can be read again.',
      use: 'When the nodes carry more than a count, or when the tree exists already and the rule is added to it.',
      views: VIEWS,
      *steps({ text }) { return yield* show(text, false) },
      code: {
        python: `
class Node:
    def __init__(self, place, boss):
        self.count, self.place, self.boss, self.kids = 0, place, boss, []

def send_text(text):
    fresh = Node(0, None)                              #@ begin
    row, leaf, sent = [fresh], {}, []                  #@ begin
    for c in text:
        node = leaf.get(c, fresh)                      #@ way
        sent.append(way(node))                         #@ way
        if c not in leaf:
            sent.append(format(ord(c) - 97, "05b"))
            node.kids = [Node(len(row) + k, node) for k in range(2)]   #@ grow
            row += node.kids                           #@ grow
            leaf[c], fresh = node.kids                 #@ grow
            node = leaf[c]                             #@ grow
        while node:
            count = node.count
            for front in row:
                if front.count == count:
                    break
            if front is not node and front is not node.boss:
                swap(row, node, front)                 #@ swap
            node.count = count + 1                     #@ count
            node = node.boss                           #@ count
    return "".join(sent)                               #@ end

def way(node):
    code = ""
    while node.boss:
        code = ("1" if node is node.boss.kids[0] else "0") + code
        node = node.boss
    return code

def swap(row, a, b):
    i, j = a.boss.kids.index(a), b.boss.kids.index(b)
    a.boss.kids[i], b.boss.kids[j] = b, a
    a.boss, b.boss = b.boss, a.boss
    a.place, b.place = b.place, a.place
    row[a.place], row[b.place] = a, b
`,
        js: `
function sendText(text) {
  let fresh = { count: 0, place: 0, boss: null, kids: [] };   //@ begin
  const row = [fresh], leaf = new Map(), sent = [];    //@ begin
  for (const c of text) {
    let node = leaf.get(c) ?? fresh;                   //@ way
    sent.push(way(node));                              //@ way
    if (!leaf.has(c)) {
      sent.push((c.charCodeAt(0) - 97).toString(2).padStart(5, '0'));
      for (let k = 0; k < 2; k++) {                    //@ grow
        node.kids.push({ count: 0, place: row.length, boss: node, kids: [] });   //@ grow
        row.push(node.kids[k]);                        //@ grow
      }
      fresh = node.kids[1];                            //@ grow
      node = node.kids[0];                             //@ grow
      leaf.set(c, node);                               //@ grow
    }
    while (node) {
      const { count } = node, front = row.find((other) => other.count === count);
      if (front !== node && front !== node.boss) {
        swap(row, node, front);                        //@ swap
      }
      node.count++;                                    //@ count
      node = node.boss;                                //@ count
    }
  }
  return sent.join('');                                //@ end
}

function way(node) {
  let code = '';
  while (node.boss) {
    code = (node === node.boss.kids[0] ? '1' : '0') + code;
    node = node.boss;
  }
  return code;
}

function swap(row, a, b) {
  const i = a.boss.kids.indexOf(a), j = b.boss.kids.indexOf(b);
  a.boss.kids[i] = b;
  b.boss.kids[j] = a;
  [a.boss, b.boss] = [b.boss, a.boss];
  [a.place, b.place] = [b.place, a.place];
  row[a.place] = a;
  row[b.place] = b;
}
`,
        java: `
import java.util.*;

class Solution {
  static class Node {
    int count = 0, place;
    Node boss, one, zero;

    Node(int place, Node boss) {
      this.place = place;
      this.boss = boss;
    }
  }

  static String sendText(String text) {
    Node fresh = new Node(0, null);                    //@ begin
    Node[] leaf = new Node[26];                        //@ begin
    List<Node> row = new ArrayList<>(List.of(fresh));  //@ begin
    StringBuilder sent = new StringBuilder();          //@ begin
    for (char c : text.toCharArray()) {
      Node node = leaf[c - 'a'] != null ? leaf[c - 'a'] : fresh;   //@ way
      sent.append(way(node));                          //@ way
      if (leaf[c - 'a'] == null) {
        for (int bit = 4; bit >= 0; bit--) sent.append((c - 'a') >> bit & 1);
        node.one = new Node(row.size(), node);         //@ grow
        node.zero = new Node(row.size() + 1, node);    //@ grow
        row.addAll(List.of(node.one, node.zero));      //@ grow
        fresh = node.zero;                             //@ grow
        node = node.one;                               //@ grow
        leaf[c - 'a'] = node;                          //@ grow
      }
      while (node != null) {
        int k = 0;
        while (row.get(k).count != node.count) k++;
        Node front = row.get(k);
        if (front != node && front != node.boss) {
          swap(row, node, front);                      //@ swap
        }
        node.count++;                                  //@ count
        node = node.boss;                              //@ count
      }
    }
    return sent.toString();                            //@ end
  }

  static StringBuilder way(Node node) {
    StringBuilder code = new StringBuilder();
    while (node.boss != null) {
      code.append(node == node.boss.one ? '1' : '0');
      node = node.boss;
    }
    return code.reverse();
  }

  static void swap(List<Node> row, Node a, Node b) {
    Node p = a.boss, q = b.boss;
    boolean first = p.one == a, second = q.one == b;
    if (first) p.one = b;
    else p.zero = b;
    if (second) q.one = a;
    else q.zero = a;
    a.boss = q;
    b.boss = p;
    int place = a.place;
    a.place = b.place;
    b.place = place;
    row.set(a.place, a);
    row.set(b.place, b);
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <utility>
#include <vector>
using namespace std;

// Nodes are numbers here, and -1 is nobody.
struct Node {
  int count, place, boss, kids[2];
};

string way(const vector<Node>& nodes, int v) {
  string code;
  for (; nodes[v].boss >= 0; v = nodes[v].boss) {
    code += nodes[nodes[v].boss].kids[0] == v ? '1' : '0';
  }
  reverse(code.begin(), code.end());
  return code;
}

void change(vector<Node>& nodes, vector<int>& row, int a, int b) {
  int& x = nodes[nodes[a].boss].kids[nodes[nodes[a].boss].kids[1] == a];
  int& y = nodes[nodes[b].boss].kids[nodes[nodes[b].boss].kids[1] == b];
  swap(x, y);
  swap(nodes[a].boss, nodes[b].boss);
  swap(nodes[a].place, nodes[b].place);
  swap(row[nodes[a].place], row[nodes[b].place]);
}

string sendText(const string& text) {
  vector<Node> nodes = {{0, 0, -1, {-1, -1}}};         //@ begin
  vector<int> row = {0}, leaf(26, -1);                 //@ begin
  int fresh = 0;                                       //@ begin
  string sent;                                         //@ begin
  for (char c : text) {
    int& mine = leaf[c - 'a'];
    int v = mine >= 0 ? mine : fresh;                  //@ way
    sent += way(nodes, v);                             //@ way
    if (mine < 0) {
      for (int bit = 4; bit >= 0; bit--) sent += (c - 'a') >> bit & 1 ? '1' : '0';
      for (int k = 0; k < 2; k++) {                    //@ grow
        nodes[v].kids[k] = nodes.size();               //@ grow
        row.push_back(nodes.size());                   //@ grow
        nodes.push_back({0, (int)nodes.size(), v, {-1, -1}});   //@ grow
      }
      fresh = nodes[v].kids[1];                        //@ grow
      v = mine = nodes[v].kids[0];                     //@ grow
    }
    while (v >= 0) {
      int k = 0;
      while (nodes[row[k]].count != nodes[v].count) k++;
      const int front = row[k];
      if (front != v && front != nodes[v].boss) {
        change(nodes, row, v, front);                  //@ swap
      }
      nodes[v].count++;                                //@ count
      v = nodes[v].boss;                               //@ count
    }
  }
  return sent;                                         //@ end
}
`,
      },
    },
    {
      id: 'two-lists',
      name: 'Only the row, in two lists',
      time: 'O(n · k)', space: 'O(n + k)',
      growth: false,
      cost: 'k is the number of different letters. On the way up the steps to the front lead past equal counts only, and there are no more than 2k + 1 nodes. For 100,000 mixed letters that is less than a million small steps.',
      idea: [
        'The counts in the row **never rise** from front to back. So all nodes with the same count stand side by side, and the first of them is found by going forward a few places.',
        'Two children are added together at the end, and a change swaps only what stands at two places. So the places 1 and 2 always belong together, 3 and 4 as well, and so on. An odd place is a 1, an even one a 0, and nobody has to write down the sides.',
        'What is left are two lists. `inside` says what stands at a place: a letter, "new", or the node above a certain pair. `where` says the opposite, at which place each of these stands. A change swaps two entries in both.',
      ],
      right: [
        'The row stays in order: the node that counts one more is the first of its count, so whoever stands before it has at least one more already.',
        'And such a row always belongs to a best tree. The last two nodes have the smallest counts and are children of the same node, just as if one had melted the two lightest. Take them away, and the same is true for the rest. So at each moment the codes are as short as if all letters so far had been counted before.',
      ],
      use: 'For data that arrives without an end, where nobody can count first. Each letter costs only a few steps, and the lists stay small.',
      views: VIEWS,
      *steps({ text }) { return yield* show(text, true) },
      code: {
        python: `
def send_text(text):
    # 0 to 25 are the letters, 26 is "new", and 27 + j is the node above pair j
    count, inside, where, sent = [0], [26], [-1] * 26 + [0], []   #@ begin
    for c in text:
        x = ord(c) - 97
        place = where[x] if where[x] >= 0 else where[26]   #@ way
        code, p = "", place                            #@ way
        while p > 0:
            code = "01"[p % 2] + code
            p = where[27 + (p - 1) // 2]
        sent.append(code)                              #@ way
        if where[x] < 0:
            sent.append(format(x, "05b"))
            inside[place] = len(where)                 #@ grow
            where.append(place)                        #@ grow
            place = len(count)                         #@ grow
            where[x], where[26] = place, place + 1     #@ grow
            count += [0, 0]                            #@ grow
            inside += [x, 26]                          #@ grow
        while place >= 0:
            boss = where[27 + (place - 1) // 2] if place > 0 else -1
            front = place
            while front > 0 and count[front - 1] == count[place]:
                front -= 1
            if front != place and front != boss:
                a, b = inside[place], inside[front]    #@ swap
                inside[place], inside[front] = b, a    #@ swap
                where[a], where[b] = front, place      #@ swap
                place = front                          #@ swap
            count[place] += 1                          #@ count
            place = where[27 + (place - 1) // 2] if place > 0 else -1   #@ count
    return "".join(sent)                               #@ end
`,
        js: `
function sendText(text) {
  // 0 to 25 are the letters, 26 is "new", and 27 + j is the node above pair j
  const count = [0], inside = [26], where = [...Array(26).fill(-1), 0], sent = [];   //@ begin
  const above = (p) => (p > 0 ? where[27 + ((p - 1) >> 1)] : -1);   //@ begin
  for (const c of text) {
    const x = c.charCodeAt(0) - 97;
    let place = where[x] >= 0 ? where[x] : where[26], code = '';   //@ way
    for (let p = place; p > 0; p = above(p)) code = (p % 2) + code;   //@ way
    sent.push(code);                                   //@ way
    if (where[x] < 0) {
      sent.push(x.toString(2).padStart(5, '0'));
      inside[place] = where.length;                    //@ grow
      where.push(place);                               //@ grow
      place = count.length;                            //@ grow
      where[x] = place;                                //@ grow
      where[26] = place + 1;                           //@ grow
      count.push(0, 0);                                //@ grow
      inside.push(x, 26);                              //@ grow
    }
    while (place >= 0) {
      let front = place;
      while (front > 0 && count[front - 1] === count[place]) front--;
      if (front !== place && front !== above(place)) {
        const a = inside[place], b = inside[front];    //@ swap
        inside[place] = b;                             //@ swap
        inside[front] = a;                             //@ swap
        where[a] = front;                              //@ swap
        where[b] = place;                              //@ swap
        place = front;                                 //@ swap
      }
      count[place]++;                                  //@ count
      place = above(place);                            //@ count
    }
  }
  return sent.join('');                                //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static String sendText(String text) {
    // 0 to 25 are the letters, 26 is "new", and 27 + j is the node above pair j
    int[] count = new int[53], inside = new int[53], where = new int[53];   //@ begin
    Arrays.fill(where, -1);                            //@ begin
    inside[0] = 26;                                    //@ begin
    where[26] = 0;                                     //@ begin
    int size = 1;                                      //@ begin
    StringBuilder sent = new StringBuilder(), code = new StringBuilder();   //@ begin
    for (char c : text.toCharArray()) {
      int x = c - 'a', place = where[x] >= 0 ? where[x] : where[26];   //@ way
      code.setLength(0);                               //@ way
      for (int p = place; p > 0; p = above(where, p)) code.append(p % 2);   //@ way
      sent.append(code.reverse());                     //@ way
      if (where[x] < 0) {
        for (int bit = 4; bit >= 0; bit--) sent.append(x >> bit & 1);
        int node = 27 + (size - 1) / 2;                //@ grow
        inside[place] = node;                          //@ grow
        where[node] = place;                           //@ grow
        place = size;                                  //@ grow
        inside[size] = x;                              //@ grow
        where[x] = size++;                             //@ grow
        inside[size] = 26;                             //@ grow
        where[26] = size++;                            //@ grow
      }
      while (place >= 0) {
        int front = place;
        while (front > 0 && count[front - 1] == count[place]) front--;
        if (front != place && front != above(where, place)) {
          int a = inside[place], b = inside[front];    //@ swap
          inside[place] = b;                           //@ swap
          inside[front] = a;                           //@ swap
          where[a] = front;                            //@ swap
          where[b] = place;                            //@ swap
          place = front;                               //@ swap
        }
        count[place]++;                                //@ count
        place = above(where, place);                   //@ count
      }
    }
    return sent.toString();                            //@ end
  }

  static int above(int[] where, int p) {
    return p > 0 ? where[27 + (p - 1) / 2] : -1;
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

int above(const vector<int>& where, int p) {
  return p > 0 ? where[27 + (p - 1) / 2] : -1;
}

string sendText(const string& text) {
  // 0 to 25 are the letters, 26 is "new", and 27 + j is the node above pair j
  vector<int> count = {0}, inside = {26}, where(27, -1);   //@ begin
  where[26] = 0;                                       //@ begin
  string sent;                                         //@ begin
  for (char c : text) {
    const int x = c - 'a';
    int place = where[x] >= 0 ? where[x] : where[26];  //@ way
    string code;                                       //@ way
    for (int p = place; p > 0; p = above(where, p)) code += p % 2 ? '1' : '0';   //@ way
    sent.append(code.rbegin(), code.rend());           //@ way
    if (where[x] < 0) {
      for (int bit = 4; bit >= 0; bit--) sent += x >> bit & 1 ? '1' : '0';
      inside[place] = where.size();                    //@ grow
      where.push_back(place);                          //@ grow
      place = count.size();                            //@ grow
      where[x] = place;                                //@ grow
      where[26] = place + 1;                           //@ grow
      count.insert(count.end(), {0, 0});               //@ grow
      inside.insert(inside.end(), {x, 26});            //@ grow
    }
    while (place >= 0) {
      int front = place;
      while (front > 0 && count[front - 1] == count[place]) front--;
      if (front != place && front != above(where, place)) {
        swap(inside[place], inside[front]);            //@ swap
        where[inside[front]] = front;                  //@ swap
        where[inside[place]] = place;                  //@ swap
        place = front;                                 //@ swap
      }
      count[place]++;                                  //@ count
      place = above(where, place);                     //@ count
    }
  }
  return sent;                                         //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Never changes places',
      js: `
function sendText(text) {
  const count = [0], inside = [26], where = [...Array(26).fill(-1), 0];
  let sent = '';
  for (const c of text) {
    const x = c.charCodeAt(0) - 97, known = where[x] >= 0;
    let p = known ? where[x] : where[26], code = '';
    for (let q = p; q > 0; q = where[27 + ((q - 1) >> 1)]) code = (q % 2) + code;
    sent += code;
    if (!known) {
      sent += x.toString(2).padStart(5, '0');
      inside[p] = where.length;
      where.push(p);
      where[x] = count.length;
      where[26] = count.length + 1;
      count.push(0, 0);
      inside.push(x, 26);
      p = where[x];
    }
    while (p >= 0) {
      count[p]++;
      p = p > 0 ? where[27 + ((p - 1) >> 1)] : -1;
    }
  }
  return sent;
}
`,
    },
    {
      name: 'Changes with the next one only',
      js: `
function sendText(text) {
  const count = [0], inside = [26], where = [...Array(26).fill(-1), 0];
  let sent = '';
  for (const c of text) {
    const x = c.charCodeAt(0) - 97, known = where[x] >= 0;
    let p = known ? where[x] : where[26], code = '';
    for (let q = p; q > 0; q = where[27 + ((q - 1) >> 1)]) code = (q % 2) + code;
    sent += code;
    if (!known) {
      sent += x.toString(2).padStart(5, '0');
      inside[p] = where.length;
      where.push(p);
      where[x] = count.length;
      where[26] = count.length + 1;
      count.push(0, 0);
      inside.push(x, 26);
      p = where[x];
    }
    while (p >= 0) {
      let front = p;
      if (front > 0 && count[front - 1] === count[p]) front--;
      if (front < p && front !== where[27 + ((p - 1) >> 1)]) {
        [inside[front], inside[p]] = [inside[p], inside[front]];
        where[inside[front]] = front;
        where[inside[p]] = p;
        p = front;
      }
      count[p]++;
      p = p > 0 ? where[27 + ((p - 1) >> 1)] : -1;
    }
  }
  return sent;
}
`,
    },
    {
      name: 'Only the letter changes places',
      js: `
function sendText(text) {
  const count = [0], inside = [26], where = [...Array(26).fill(-1), 0];
  let sent = '';
  for (const c of text) {
    const x = c.charCodeAt(0) - 97, known = where[x] >= 0;
    let p = known ? where[x] : where[26], code = '';
    for (let q = p; q > 0; q = where[27 + ((q - 1) >> 1)]) code = (q % 2) + code;
    sent += code;
    if (!known) {
      sent += x.toString(2).padStart(5, '0');
      inside[p] = where.length;
      where.push(p);
      where[x] = count.length;
      where[26] = count.length + 1;
      count.push(0, 0);
      inside.push(x, 26);
      p = where[x];
    }
    const leaf = p;
    while (p >= 0) {
      let front = p;
      while (front > 0 && count[front - 1] === count[p]) front--;
      if (p === leaf && front < p && front !== where[27 + ((p - 1) >> 1)]) {
        [inside[front], inside[p]] = [inside[p], inside[front]];
        where[inside[front]] = front;
        where[inside[p]] = p;
        p = front;
      }
      count[p]++;
      p = p > 0 ? where[27 + ((p - 1) >> 1)] : -1;
    }
  }
  return sent;
}
`,
    },
    {
      name: 'Reads the code from the leaf upwards',
      js: `
function sendText(text) {
  const count = [0], inside = [26], where = [...Array(26).fill(-1), 0];
  let sent = '';
  for (const c of text) {
    const x = c.charCodeAt(0) - 97, known = where[x] >= 0;
    let p = known ? where[x] : where[26], code = '';
    for (let q = p; q > 0; q = where[27 + ((q - 1) >> 1)]) code += q % 2;
    sent += code;
    if (!known) {
      sent += x.toString(2).padStart(5, '0');
      inside[p] = where.length;
      where.push(p);
      where[x] = count.length;
      where[26] = count.length + 1;
      count.push(0, 0);
      inside.push(x, 26);
      p = where[x];
    }
    while (p >= 0) {
      let front = p;
      while (front > 0 && count[front - 1] === count[p]) front--;
      if (front < p && front !== where[27 + ((p - 1) >> 1)]) {
        [inside[front], inside[p]] = [inside[p], inside[front]];
        where[inside[front]] = front;
        where[inside[p]] = p;
        p = front;
      }
      count[p]++;
      p = p > 0 ? where[27 + ((p - 1) >> 1)] : -1;
    }
  }
  return sent;
}
`,
    },
    {
      name: 'Sends new letters without the way',
      js: `
function sendText(text) {
  const count = [0], inside = [26], where = [...Array(26).fill(-1), 0];
  let sent = '';
  for (const c of text) {
    const x = c.charCodeAt(0) - 97, known = where[x] >= 0;
    let p = known ? where[x] : where[26], code = '';
    for (let q = p; q > 0; q = where[27 + ((q - 1) >> 1)]) code = (q % 2) + code;
    if (known) sent += code;
    if (!known) {
      sent += x.toString(2).padStart(5, '0');
      inside[p] = where.length;
      where.push(p);
      where[x] = count.length;
      where[26] = count.length + 1;
      count.push(0, 0);
      inside.push(x, 26);
      p = where[x];
    }
    while (p >= 0) {
      let front = p;
      while (front > 0 && count[front - 1] === count[p]) front--;
      if (front < p && front !== where[27 + ((p - 1) >> 1)]) {
        [inside[front], inside[p]] = [inside[p], inside[front]];
        where[inside[front]] = front;
        where[inside[p]] = p;
        p = front;
      }
      count[p]++;
      p = p > 0 ? where[27 + ((p - 1) >> 1)] : -1;
    }
  }
  return sent;
}
`,
    },
    {
      name: 'Changes the tree before sending',
      js: `
function sendText(text) {
  const count = [0], inside = [26], where = [...Array(26).fill(-1), 0];
  let sent = '';
  for (const c of text) {
    const x = c.charCodeAt(0) - 97, known = where[x] >= 0;
    let p = known ? where[x] : where[26], code = '';
    if (!known) {
      for (let q = p; q > 0; q = where[27 + ((q - 1) >> 1)]) code = (q % 2) + code;
      sent += code;
    }
    if (!known) {
      sent += x.toString(2).padStart(5, '0');
      inside[p] = where.length;
      where.push(p);
      where[x] = count.length;
      where[26] = count.length + 1;
      count.push(0, 0);
      inside.push(x, 26);
      p = where[x];
    }
    while (p >= 0) {
      let front = p;
      while (front > 0 && count[front - 1] === count[p]) front--;
      if (front < p && front !== where[27 + ((p - 1) >> 1)]) {
        [inside[front], inside[p]] = [inside[p], inside[front]];
        where[inside[front]] = front;
        where[inside[p]] = p;
        p = front;
      }
      count[p]++;
      p = p > 0 ? where[27 + ((p - 1) >> 1)] : -1;
    }
    if (known) {
      for (let q = where[x]; q > 0; q = where[27 + ((q - 1) >> 1)]) code = (q % 2) + code;
      sent += code;
    }
  }
  return sent;
}
`,
    },
    {
      name: 'Builds the best tree anew each time',
      js: `
function sendText(text) {
  const count = new Map();
  let sent = '';
  for (const c of text) {
    const nodes = [...[...count].map(([name, n]) => ({ name, n })), { name: 'new', n: 0 }], code = new Map();
    while (nodes.length > 1) {
      nodes.sort((a, b) => b.n - a.n);
      const zero = nodes.pop(), one = nodes.pop();
      nodes.push({ n: zero.n + one.n, kids: [one, zero] });
    }
    const todo = [[nodes[0], '']];
    while (todo.length > 0) {
      const [node, way] = todo.pop();
      if (node.kids) todo.push([node.kids[0], way + '1'], [node.kids[1], way + '0']);
      else code.set(node.name, way);
    }
    sent += count.has(c) ? code.get(c) : code.get('new') + (c.charCodeAt(0) - 97).toString(2).padStart(5, '0');
    count.set(c, (count.get(c) ?? 0) + 1);
  }
  return sent;
}
`,
    },
  ],
  mistakes: [
    { title: 'Changing places with the neighbour', text: 'The node in front may have the same count, and so may the one before it. Only at the front of all equal ones a node can count one more and the row still falls.', wrong: 'Changes with the next one only', shows: { text: 'cbba' } },
    { title: 'Going on above the old place', text: 'After the change the node hangs below another parent. That one has gained a letter, so it has to count one more, and not the parent from before.' },
    { title: 'Writing the way backwards', text: 'From the leaf it is easy to go up, but the other side reads from the root down. Collect the digits and turn them round, or put each one in front.', wrong: 'Reads the code from the leaf upwards', shows: { text: 'baa' } },
    { title: 'Sending with the new tree', text: 'The other side learns the letter only from the code. It cannot know yet how the tree looks after it, so the code comes first and the change afterwards.', wrong: 'Changes the tree before sending', shows: { text: 'baa' } },
    { title: 'Moving the parent', text: 'The neighbour of "new" has a parent with the same count as itself. If these two changed places, the parent would hang below itself. It stays, and counts one more right afterwards.' },
  ],
  questions: [
    { q: 'How does the other side read it?', a: 'It has the same tree. It goes down from the root, digit by digit, until it stands on a leaf. If that is "new", the next five digits are the letter. Then it changes its tree by the same rule, and both trees are equal again.' },
    { q: 'Is the result as short as with counting first?', a: 'Nearly. The letters come without a list of codes, which would have to be sent before. In return, the first letters cost more, because the tree does not know much yet. In a long text both are about the same.' },
    { q: 'Why not build the best tree anew after each letter?', a: 'That would give codes that are just as short, if both sides treat equal counts alike. But it takes a whole building for each letter, and here a few changes along one way are enough.' },
    { q: 'What if the habits of the text change in the middle?', a: 'Old counts weigh as much as new ones, so the tree is slow to follow. Halving all counts from time to time helps. Then the row has to be put in order again, on both sides at the same moment.' },
  ],
  related: ['shortest-code-for-letters', 'shortest-code-with-a-limited-length', 'shorten-a-text-with-a-growing-word-list'],
}
