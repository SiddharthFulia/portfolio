const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const spoken = (xs, last = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}`)
const kidsOf = (parent) => { const kids = parent.map(() => []); parent.forEach((p, v) => p >= 0 && kids[p].push(v)); return kids }
const leavesOf = (parent) => { const kids = kidsOf(parent); return upTo(parent.length).filter((v) => !kids[v].length) }
const KIND = { H: 'highest', L: 'lowest' }
// What each office passes on when the leaves hold these numbers
const passedOn = (parent, rule, at) => {
  const value = upTo(parent.length).map((v) => at.get(v))
  for (let v = parent.length - 1; v > 0; v--) { const p = parent[v]; if (value[p] === undefined || (rule[p] === 'H' ? value[v] > value[p] : value[v] < value[p])) value[p] = value[v] }
  return value
}
const TREE = { type: 'tree', label: 'offices, H hands on the highest, L the lowest' }
const draw = (parent, rule, cells, tone = {}, notes = {}) => { const kids = kidsOf(parent); return { cells: cells.map((c, v) => c ?? (kids[v].length ? rule[v] : '')), kids, tone, notes: { ...Object.fromEntries(upTo(parent.length).filter((v) => kids[v].length && cells[v] !== undefined && cells[v] !== rule[v]).map((v) => [v, rule[v]])), ...notes } } }

export default {
  rank: 23029,
  title: 'Arrange the leaves for the best result',
  also: ['max and min nodes in a tree', 'assign numbers to leaves', 'maximize the root value', 'min max tree with free leaves', 'how many large numbers a subtree needs'],
  level: 'hard',
  sections: ['tree-techniques', 'binary-trees'],
  parts: { games: 'minimax' },
  tags: ['tree', 'dynamic programming', 'game theory'],
  topics: ['trees'],
  about: 'Every office hands on the highest or the lowest mark it gets. Deal the marks out below: how low and how high can the one at the top be?',

  task: [
    'In a large company marks are handed up from office to office. Office 0 is at the top, and `parent[v]` is the office to which office v reports. It always has a smaller number than v, and for office 0 it is −1.',
    'Offices to which nobody reports write a mark themselves. If there are k of them, they use the marks 1 to k, each exactly once, and you decide who writes which. Every other office looks at the marks it gets and hands on only one: the highest if its letter in `rule` is H, the lowest if it is L. The letters of the offices that write a mark themselves mean nothing.',
    'Return two numbers, `[low, high]`: the lowest and the highest mark that can arrive at office 0, each with the marks dealt out as well as possible for it.',
  ],
  call: {
    name: 'lowestAndHighest',
    takes: {
      parent: { type: 'int[]', label: 'Office above each office', min: -1, max: 199998, least: 1, upTo: 200000, most: 11 },
      rule: { type: 'string', label: 'H or L for each office', letters: 'HL', lettersSay: 'only H and L', least: 1, upTo: 200000, most: 11 },
    },
    gives: 'int[]',
    valid({ parent, rule }) {
      if (parent.length !== rule.length) return 'Each office needs a parent and a letter.'
      if (parent[0] !== -1 || parent.some((p, v) => v && (p < 0 || p >= v))) return 'Office 0 has the parent -1, and each other office one with a smaller number.'
    },
  },
  examples: [
    { in: { parent: [-1, 0, 0, 1, 1, 1, 2, 2, 6, 6], rule: 'HLLHHHHHHH' }, out: [2, 5], why: 'Six offices write marks. With 5 and 6 at the offices 7 and 8 a 5 arrives at the top. And office 0 always gets two different marks and takes the higher one, so it never ends with a 1.' },
    { in: { parent: [-1, 0, 0, 0, 1, 1], rule: 'LHLLHH' }, out: [1, 2], why: 'Offices 2, 3, 4 and 5 write. At the top the lowest of three marks counts, so at best the 4 and the 3 go to offices 2 and 3, and the 2 to office 4.' },
    { in: { parent: [-1, 0, 1], rule: 'LHL' }, out: [1, 1], why: 'Only office 2 writes a mark, and that is the 1. Everybody above just hands it on.' },
  ],
  limits: [
    { is: '1 to 200,000 offices', so: 'With 100,000 marks there are more ways to deal them out than anybody can write down. Each office can be looked at a few times, not more.' },
    { is: 'The tree may be one single way', met: ({ parent }) => parent.length > 1000 && parent.every((p, v) => p === v - 1), so: 'Then a function that calls itself goes 200,000 calls deep. A loop from the last office to the first needs no calls.' },
  ],
  hints: [
    'Ask an easier question first: can at least a 5 arrive at the top? Then only one thing matters about each mark, whether it is 5 or more. How many such high marks are there?',
    'An office with H is high as soon as one of those below is high. An office with L needs all of them. So how many high marks does each office need, if the ones below need 3, 1 and 2?',
    'If the top needs h high marks, give it the h highest ones. What is the lowest of these? For the other end, count in the same way how many low marks are needed to make an office low.',
  ],
  asks: {
    views: { tree: TREE },
    *steps({ parent, rule }) {
      const show = (say, at, tone) => ({ say, tree: draw(parent, rule, at ? passedOn(parent, rule, new Map(at)) : upTo(parent.length).map(() => undefined), tone) })
      const first = [[3, 1], [4, 2], [5, 3], [7, 4], [8, 5], [9, 6]], best = [[3, 1], [4, 2], [5, 3], [7, 5], [8, 6], [9, 4]], low = [[3, 2], [4, 3], [5, 4], [7, 1], [8, 5], [9, 6]]
      yield show('Ten offices. The six at the ends write the marks 1 to 6, each mark once. You deal them out.')
      yield show('Dealt like this, the office with L on the right gets 6 and 4 and hands on the lower one.', first, { now: [2], pair: [6, 7] })
      yield show('The top has an H. It gets 1 and 4, so the 4 arrives there.', first, { now: [0], pair: [1, 2] })
      yield show('Two sixes are not allowed. Each mark is written once.', [[3, 6], [4, 6], [5, 6], [7, 1], [8, 2], [9, 3]], { bad: [3, 4, 5] })
      yield show('The best way to deal them out brings a 5 to the top. A 6 is never possible.', best, { good: [0, 7, 8] })
      yield show('The lowest mark that can arrive is a 2. So return [2, 5].', low, { good: [0, 3, 7] })
    },
  },
  hidden: [
    { name: 'One office', in: { parent: [-1], rule: 'L' }, breaks: 'Code that expects somebody below office 0. It writes the 1 itself.' },
    { name: 'All report to the top', in: { parent: [-1, 0, 0, 0, 0, 0, 0], rule: 'HHLHLLH' }, breaks: 'Mixing up the two letters. With H at the top the 6 arrives for certain, high and low are both 6.', catches: ['Mixes up the two letters', 'Uses one number for both ends'] },
    { name: 'L over two L', in: { parent: [-1, 0, 0, 1, 1, 2, 2], rule: 'LLLHHHH' }, breaks: 'Counting the offices that report to an L instead of what they need. All four marks have to be high here.', catches: ['Counts who reports to an L'] },
    { name: 'L over two H', in: { parent: [-1, 0, 0, 1, 1, 1, 2, 2], rule: 'LHHLLLLL' }, breaks: 'Asking for all marks below an L. Each H needs only one high mark, so two of the five are enough.', catches: ['Wants every mark below an L'] },
    { name: 'Two branches of different size', in: { parent: [-1, 0, 0, 1, 1, 2, 2, 2, 2], rule: 'LLLHHHHHL' }, breaks: 'Taking the larger need at an L. Both branches have to be high at once, so their needs are added.', catches: ['Takes the larger need at an L'] },
    { name: 'Letters that mean nothing', in: { parent: [-1, 0, 0, 2, 2], rule: 'HLHLL' }, breaks: 'Reading the letter of an office that writes its own mark. Office 1 has an L, but nobody reports to it.' },
    { name: 'One long way', size: 200000, make: (r, n) => ({ parent: upTo(n).map((v) => v - 1), rule: r.word(n, 'HL') }), want: () => [1, 1], breaks: 'A function that calls itself for the offices below. 200,000 open calls are too many.' },
    { name: 'Everybody reports to the top', size: 200000, make: (r, n) => ({ parent: upTo(n).map((v) => (v ? 0 : -1)), rule: 'H'.repeat(n) }), want: ({ parent }) => [parent.length - 1, parent.length - 1], breaks: 'Trying to deal the marks out. 199,999 offices write one, and high and low are the same anyway.', catches: ['deal-out-in-every-way', 'only-high-or-low'] },
    { name: 'A way with a mark at each step', size: 200000, make: (r, n) => ({ parent: upTo(n).map((v) => (v ? (v - 1) & ~1 : -1)), rule: upTo(n).map((v) => (v % 4 ? 'L' : 'H')).join('') }), want: ({ parent }) => (parent.length % 2 ? [2, (parent.length + 1) / 2] : undefined), breaks: 'Looking through the whole branch at every office. The tree is 100,000 offices deep.', catches: ['deal-out-in-every-way', 'only-high-or-low', 'Uses one number for both ends'] },
    { name: 'Most offices, by chance', size: 200000, make: 'random', breaks: 'Any rule that only looks at the letter of the top office. The needs grow over many levels here.', catches: ['deal-out-in-every-way', 'only-high-or-low', 'Wants every mark below an L', 'Counts who reports to an L'] },
    { name: 'Most offices, two below each', size: 200000, make: (r, n) => ({ parent: upTo(n).map((v) => (v ? (v - 1) >> 1 : -1)), rule: upTo(n).map((v) => (Math.floor(Math.log2(v + 1)) % 2 ? 'H' : 'L')).join('') }), breaks: 'Taking the larger need at each L. In 17 levels the needs double at every second one, and that is lost.', catches: ['deal-out-in-every-way', 'only-high-or-low', 'Takes the larger need at an L'] },
  ],
  random: (r, n) => {
    if (n) return { parent: upTo(n).map((v) => (v ? r.int(Math.max(0, v >> 1), v - 1) : -1)), rule: r.word(n, 'HL') }
    for (let tries = 0; tries < 30; tries++) { const m = r.int(1, 10), parent = upTo(m).map((v) => (v ? r.int(0, v - 1) : -1)); if (leavesOf(parent).length < 7) return { parent, rule: r.word(m, 'HL') } }
    return { parent: [-1, 0, 0, 1, 1], rule: r.word(5, 'HL') }
  },
  worst: (n) => ({ parent: upTo(n).map((v) => (v ? (v - 1) >> 1 : -1)), rule: 'HL'.repeat(n).slice(0, n) }),

  approaches: [
    {
      id: 'deal-out-in-every-way',
      name: 'Deal the marks out in every way',
      time: 'O(k! · n)', space: 'O(n)', growth: false,
      cost: 'k marks can be dealt out in 1 · 2 · 3 · … · k ways, and each one is handed up through all n offices. For 6 marks that is 720 ways, for 12 already 479 million.',
      idea: [
        'Put the marks into an order and give them to the writing offices from left to right. Then play the whole thing through once: hand the marks up, office by office, and see what arrives at the top.',
        'Do this for every order of the marks, and remember the lowest and the highest result. The next order is made by swapping: each mark in turn takes the next free place, and the rest is filled in the same way.',
      ],
      right: 'Every way to deal out the marks is one order of 1 to k, and no order is left out. For each one the top gets exactly what the rules say, so the lowest and the highest of all results are what was asked for.',
      use: 'For up to 8 or 9 writing offices, and to compare with a quicker way.',
      views: { tree: TREE },
      *steps({ parent, rule }) {
        const leaves = leavesOf(parent), k = leaves.length, marks = upTo(k).map((i) => i + 1)
        let low = k + 1, high = 0, ways = 0
        yield { at: 'begin', say: `${k === 1 ? 'One office writes a mark, so there is 1 way.' : `${k} offices write a mark. That makes ${upTo(k).reduce((x, i) => x * (i + 1), 1)} ways to deal them out.`}`, vars: {}, tree: draw(parent, rule, upTo(parent.length).map(() => undefined), { now: leaves }) }
        function* deal(i) {
          if (i === k) {
            ways++
            const value = passedOn(parent, rule, new Map(leaves.map((v, j) => [v, marks[j]]))), lower = value[0] < low, higher = value[0] > high
            if (lower) low = value[0]
            if (higher) high = value[0]
            if (lower || higher) yield { at: ['hand', ...(lower ? ['low'] : []), ...(higher ? ['high'] : [])], say: `Way number ${ways}: a ${value[0]} arrives at the top. ${lower && higher ? 'The first result is both the lowest and the highest so far.' : `That is the ${lower ? 'lowest' : 'highest'} so far.`}`, vars: { low, high }, tree: draw(parent, rule, value, { good: upTo(parent.length).filter((v) => value[v] === value[0]) }) }
            return
          }
          for (let j = i; j < k; j++) { [marks[i], marks[j]] = [marks[j], marks[i]]; yield* deal(i + 1); [marks[i], marks[j]] = [marks[j], marks[i]] }
        }
        yield* deal(0)
        yield { at: 'end', say: `All ${ways === 1 ? 'is' : `${ways} ways are`} tried. Between ${low} and ${high} can arrive at the top.`.replace('All is tried', 'The only way is tried'), vars: { low, high } }
        return [low, high]
      },
      code: {
        python: `
def lowest_and_highest(parent, rule):
    inner = set(parent)
    leaves = [v for v in range(len(parent)) if v not in inner]   #@ begin
    marks = list(range(1, len(leaves) + 1))          #@ begin
    low, high = len(leaves) + 1, 0

    def deal(i):
        nonlocal low, high
        if i == len(marks):
            value = [0] * len(parent)
            for v, mark in zip(leaves, marks):
                value[v] = mark
            for v in range(len(parent) - 1, 0, -1):  #@ hand
                p = parent[v]
                pick = max if rule[p] == "H" else min
                value[p] = pick(value[p], value[v]) if value[p] else value[v]   #@ hand
            if value[0] < low:
                low = value[0]                       #@ low
            if value[0] > high:
                high = value[0]                      #@ high
            return
        for j in range(i, len(marks)):
            marks[i], marks[j] = marks[j], marks[i]
            deal(i + 1)
            marks[i], marks[j] = marks[j], marks[i]

    deal(0)
    return [low, high]                               #@ end
`,
        js: `
function lowestAndHighest(parent, rule) {
  const inner = new Set(parent), leaves = [];
  for (let v = 0; v < parent.length; v++) if (!inner.has(v)) leaves.push(v);   //@ begin
  const marks = leaves.map((_, i) => i + 1);         //@ begin
  let low = leaves.length + 1, high = 0;
  function deal(i) {
    if (i === marks.length) {
      const value = Array(parent.length).fill(0);
      leaves.forEach((v, j) => { value[v] = marks[j]; });
      for (let v = parent.length - 1; v > 0; v--) {  //@ hand
        const p = parent[v];
        const better = rule[p] === 'H' ? value[v] > value[p] : value[v] < value[p];
        if (!value[p] || better) value[p] = value[v];   //@ hand
      }
      if (value[0] < low) low = value[0];            //@ low
      if (value[0] > high) high = value[0];          //@ high
      return;
    }
    for (let j = i; j < marks.length; j++) {
      [marks[i], marks[j]] = [marks[j], marks[i]];
      deal(i + 1);
      [marks[i], marks[j]] = [marks[j], marks[i]];
    }
  }
  deal(0);
  return [low, high];                                //@ end
}
`,
        java: `
class Solution {
  static int[] parent, leaves, marks;
  static String rule;
  static int low, high;

  static void swap(int i, int j) {
    int mark = marks[i];
    marks[i] = marks[j];
    marks[j] = mark;
  }

  static void deal(int i) {
    if (i == marks.length) {
      int[] value = new int[parent.length];
      for (int j = 0; j < leaves.length; j++) value[leaves[j]] = marks[j];
      for (int v = parent.length - 1; v > 0; v--) {  //@ hand
        int p = parent[v];
        boolean better = rule.charAt(p) == 'H' ? value[v] > value[p] : value[v] < value[p];
        if (value[p] == 0 || better) value[p] = value[v];   //@ hand
      }
      if (value[0] < low) low = value[0];            //@ low
      if (value[0] > high) high = value[0];          //@ high
      return;
    }
    for (int j = i; j < marks.length; j++) {
      swap(i, j);
      deal(i + 1);
      swap(i, j);
    }
  }

  static int[] lowestAndHighest(int[] above, String letters) {
    parent = above;
    rule = letters;
    boolean[] inner = new boolean[parent.length];
    for (int v = 1; v < parent.length; v++) inner[parent[v]] = true;
    int k = 0;
    for (boolean b : inner) if (!b) k++;
    leaves = new int[k];
    marks = new int[k];
    low = k + 1;
    high = 0;
    for (int v = parent.length - 1; v >= 0; v--) if (!inner[v]) leaves[--k] = v;   //@ begin
    for (int i = 0; i < marks.length; i++) marks[i] = i + 1;   //@ begin
    deal(0);
    return new int[] {low, high};                    //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

struct Office {
  const vector<int>& parent;
  const string& rule;
  vector<int> leaves, marks;
  int low = 0, high = 0;

  void deal(size_t i) {
    if (i == marks.size()) {
      vector<int> value(parent.size(), 0);
      for (size_t j = 0; j < leaves.size(); j++) value[leaves[j]] = marks[j];
      for (int v = (int)parent.size() - 1; v > 0; v--) {   //@ hand
        int p = parent[v];
        bool better = rule[p] == 'H' ? value[v] > value[p] : value[v] < value[p];
        if (value[p] == 0 || better) value[p] = value[v];  //@ hand
      }
      if (value[0] < low) low = value[0];            //@ low
      if (value[0] > high) high = value[0];          //@ high
      return;
    }
    for (size_t j = i; j < marks.size(); j++) {
      swap(marks[i], marks[j]);
      deal(i + 1);
      swap(marks[i], marks[j]);
    }
  }
};

vector<int> lowestAndHighest(const vector<int>& parent, const string& rule) {
  Office top{parent, rule, {}, {}};
  vector<bool> inner(parent.size(), false);
  for (size_t v = 1; v < parent.size(); v++) inner[parent[v]] = true;
  for (size_t v = 0; v < parent.size(); v++) {
    if (!inner[v]) top.leaves.push_back(v);          //@ begin
    if (!inner[v]) top.marks.push_back(top.leaves.size());   //@ begin
  }
  top.low = top.leaves.size() + 1;
  top.deal(0);
  return {top.low, top.high};                        //@ end
}
`,
      },
    },
    {
      id: 'only-high-or-low',
      name: 'Tell marks apart only as high and low',
      time: 'O(2ᵏ · n)', space: 'O(n)', growth: false,
      cost: 'Each of the k writing offices is high or low, which makes 2ᵏ cases with one walk over n offices each. That is enough for about 20 marks.',
      idea: [
        'Choose some of the writing offices and call them high, all others low. An office with H is high if one below it is high, an office with L if all are. Nothing else about the marks is needed to see what the top is.',
        'If s offices are high and the top is high too, hand the s highest marks to them. Then at least the lowest of these arrives, which is k + 1 − s. So look for the smallest s with a high top.',
        'The other end works with the same cases. If the top is low although s offices are high, the k − s lowest marks can be dealt so that at most k − s arrives. So look for the largest s with a low top.',
      ],
      right: 'Say the mark x can arrive at the top. Call all marks from x on high, and this case makes the top high with k + 1 − x high offices, so the search finds it or a smaller set. The other way round, each set with a high top gives a way to deal the marks out that reaches the promised mark. The same holds for the low end, and hence both bounds are met exactly.',
      use: 'To see the idea behind the fast way: compare with a bound, not with each other.',
      views: { tree: TREE },
      *steps({ parent, rule }) {
        const leaves = leavesOf(parent), k = leaves.length
        let fewest = k, most = 0
        yield { at: 'begin', say: `${k === 1 ? 'One office writes a mark' : `${k} offices write a mark`}. Each can be high (1) or low (0), which makes ${2 ** k} cases.`, vars: { fewest, most }, tree: draw(parent, rule, upTo(parent.length).map(() => undefined), { now: leaves }) }
        for (let chosen = 0; chosen < 2 ** k; chosen++) {
          const value = passedOn(parent, rule, new Map(leaves.map((v, i) => [v, (chosen >> i) & 1]))), s = leaves.filter((_, i) => (chosen >> i) & 1).length, top = value[0]
          const better = top ? s < fewest : s > most
          if (!better) continue
          if (top) fewest = s; else most = s
          yield { at: ['try', top ? 'fewest' : 'most'], vars: { fewest, most }, say: top ? `With ${s === 1 ? '1 high office' : `${s} high offices`} the top is high, fewer than before. So a ${k + 1 - s} can arrive there.` : `${s === 1 ? '1 office is' : `${s} offices are`} high and the top is still low. So no more than a ${k - s} has to arrive.`, tree: draw(parent, rule, value, { good: upTo(parent.length).filter((v) => value[v]), gone: upTo(parent.length).filter((v) => !value[v]) }) }
        }
        yield { at: 'end', say: `At least ${fewest} high ${fewest === 1 ? 'office makes' : 'offices make'} the top high, and ${most} ${most === 1 ? 'does' : 'do'} not always. Return [${k - most}, ${k + 1 - fewest}].`, vars: { fewest, most } }
        return [k - most, k + 1 - fewest]
      },
      code: {
        python: `
def lowest_and_highest(parent, rule):
    inner = set(parent)
    leaves = [v for v in range(len(parent)) if v not in inner]
    k = len(leaves)
    fewest, most = k, 0                              #@ begin
    for chosen in range(1 << k):
        value = [None] * len(parent)
        for i, v in enumerate(leaves):
            value[v] = chosen >> i & 1
        for v in range(len(parent) - 1, 0, -1):      #@ try
            p = parent[v]
            if value[p] is None:
                value[p] = value[v]                  #@ try
            elif rule[p] == "H":
                value[p] |= value[v]                 #@ try
            else:
                value[p] &= value[v]                 #@ try
        s = bin(chosen).count("1")
        if value[0]:
            fewest = min(fewest, s)                  #@ fewest
        else:
            most = max(most, s)                      #@ most
    return [k - most, k + 1 - fewest]                #@ end
`,
        js: `
function lowestAndHighest(parent, rule) {
  const inner = new Set(parent), leaves = [];
  for (let v = 0; v < parent.length; v++) if (!inner.has(v)) leaves.push(v);
  const k = leaves.length, value = Array(parent.length);
  let fewest = k, most = 0;                          //@ begin
  for (let chosen = 0; chosen < 2 ** k; chosen++) {
    let s = 0;
    value.fill(-1);
    for (let i = 0; i < k; i++) s += value[leaves[i]] = Math.floor(chosen / 2 ** i) % 2;
    for (let v = parent.length - 1; v > 0; v--) {    //@ try
      const p = parent[v];
      if (value[p] < 0) value[p] = value[v];         //@ try
      else if (rule[p] === 'H') value[p] |= value[v];   //@ try
      else value[p] &= value[v];                     //@ try
    }
    if (value[0]) fewest = Math.min(fewest, s);      //@ fewest
    else most = Math.max(most, s);                   //@ most
  }
  return [k - most, k + 1 - fewest];                 //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int[] lowestAndHighest(int[] parent, String rule) {
    int n = parent.length, k = 0;
    boolean[] inner = new boolean[n], high;
    for (int v = 1; v < n; v++) inner[parent[v]] = true;
    for (boolean b : inner) if (!b) k++;
    high = new boolean[k + 1];
    int fewest = k, most = 0;                        //@ begin
    int[] value = new int[n];
    while (!high[k]) {
      int s = 0, next = 0;
      for (int v = 0; v < n; v++) {
        value[v] = inner[v] ? -1 : high[next++] ? 1 : 0;
        if (value[v] == 1) s++;
      }
      for (int v = n - 1; v > 0; v--) {              //@ try
        int p = parent[v];
        if (value[p] < 0) value[p] = value[v];       //@ try
        else if (rule.charAt(p) == 'H') value[p] |= value[v];   //@ try
        else value[p] &= value[v];                   //@ try
      }
      if (value[0] == 1) fewest = Math.min(fewest, s);   //@ fewest
      else most = Math.max(most, s);                 //@ most
      int i = 0;
      while (high[i]) high[i++] = false;
      high[i] = true;
    }
    return new int[] {k - most, k + 1 - fewest};     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

vector<int> lowestAndHighest(const vector<int>& parent, const string& rule) {
  const int n = parent.size();
  vector<char> inner(n, 0);
  for (int v = 1; v < n; v++) inner[parent[v]] = 1;
  const int k = count(inner.begin(), inner.end(), 0);
  int fewest = k, most = 0;                          //@ begin
  vector<char> high(k + 1, 0);
  vector<int> value(n);
  while (!high[k]) {
    int s = 0, next = 0;
    for (int v = 0; v < n; v++) {
      value[v] = inner[v] ? -1 : high[next++];
      if (value[v] == 1) s++;
    }
    for (int v = n - 1; v > 0; v--) {                //@ try
      int p = parent[v];
      if (value[p] < 0) value[p] = value[v];         //@ try
      else if (rule[p] == 'H') value[p] |= value[v]; //@ try
      else value[p] &= value[v];                     //@ try
    }
    if (value[0]) fewest = min(fewest, s);           //@ fewest
    else most = max(most, s);                        //@ most
    int i = 0;
    while (high[i]) high[i++] = 0;
    high[i] = 1;
  }
  return {k - most, k + 1 - fewest};                 //@ end
}
`,
      },
    },
    {
      id: 'count-the-marks-needed',
      name: 'Hand up how many marks are needed',
      time: 'O(n)', space: 'O(n)',
      cost: 'One walk from the last office to the first. Each office adds or compares two small numbers at the one above it.',
      idea: [
        'Which mark arrives depends on all marks, and that cannot be handed up. But this can: how many **high** marks an office needs below it so that it hands on a high one. A writing office needs 1, its own.',
        'An office with H is content with one good branch, so it takes the smallest need below it. An office with L wants all branches high at the same time, so it takes the sum.',
        'For **low** marks it is the other way round: an L takes the smallest need, an H the sum. If the top needs h high marks and l low ones, the answer is `[l, k + 1 - h]`.',
      ],
      right: 'Different branches share no writing office, so their needs add up when all of them are wanted, and the cheapest one is enough when one is wanted. With h high marks needed, deal the h highest ones to the right offices: the lowest of them is k + 1 − h, and at least that arrives. To get more, all marks from k + 2 − h on would have to do, and these are only h − 1, too few. The low end is the same picture upside down.',
      use: 'Whenever values are compared only with each other. What is counted upwards is then not the value but the price for passing a bound.',
      views: { tree: TREE },
      *steps({ parent, rule }) {
        const n = parent.length, kids = kidsOf(parent), leaves = leavesOf(parent), k = leaves.length, high = Array(n).fill(0), low = Array(n).fill(0), done = new Set(leaves), none = upTo(n).map(() => undefined)
        const notes = () => Object.fromEntries([...done].map((v) => [v, `↑${high[v]} ↓${low[v]}`]))
        for (const v of leaves) high[v] = low[v] = 1
        yield { at: 'begin', say: 'For each office count how many high marks make it high (↑), and how many low marks make it low (↓).', vars: {}, tree: draw(parent, rule, none) }
        yield { at: 'leaf', say: `${leaves.length === 1 ? 'The office that writes' : 'An office that writes'} its own mark needs one of each kind: ↑1 and ↓1.`, vars: {}, tree: draw(parent, rule, none, { now: leaves }, notes()) }
        for (let v = n - 1; v >= 0; v--) {
          if (!kids[v].length) continue
          const up = kids[v].map((c) => high[c]), down = kids[v].map((c) => low[c]), sum = (x) => x.reduce((a, b) => a + b, 0), H = rule[v] === 'H'
          high[v] = H ? Math.min(...up) : sum(up); low[v] = H ? sum(down) : Math.min(...down)
          done.add(v)
          const added = (x) => (x.length > 1 ? `${x.join(' + ')} = ${sum(x)}` : `${x[0]}`), least = (x) => (x.length > 1 ? `the smallest of ${spoken(x)}` : `${x[0]}`)
          yield { at: H ? 'H' : 'L', say: H ? `Office ${v} hands on the highest. High: one branch is enough, ${least(up)}. Low: all have to be low, ${added(down)}.` : `Office ${v} hands on the lowest. High: all have to be high, ${added(up)}. Low: one branch is enough, ${least(down)}.`, vars: {}, tree: draw(parent, rule, none, { now: [v], pair: kids[v] }, notes()) }
        }
        yield { at: 'end', say: `The top needs ${high[0]} high ${high[0] === 1 ? 'mark' : 'marks'} out of ${k}, so ${k} + 1 − ${high[0]} = ${k + 1 - high[0]} can arrive. It needs ${low[0]} low ${low[0] === 1 ? 'one' : 'ones'}, so ${low[0]} is the lowest.`, vars: { k }, tree: draw(parent, rule, none, { good: [0] }, notes()) }
        return [low[0], k + 1 - high[0]]
      },
      code: {
        python: `
def lowest_and_highest(parent, rule):
    n = len(parent)
    high, low, k = [0] * n, [0] * n, 0               #@ begin
    for v in range(n - 1, -1, -1):
        if high[v] == 0:
            high[v] = low[v] = 1                     #@ leaf
            k += 1
        if v == 0:
            break
        p = parent[v]
        if rule[p] == "H":
            high[p] = min(high[p] or n, high[v])     #@ H
            low[p] += low[v]                         #@ H
        else:
            high[p] += high[v]                       #@ L
            low[p] = min(low[p] or n, low[v])        #@ L
    return [low[0], k + 1 - high[0]]                 #@ end
`,
        js: `
function lowestAndHighest(parent, rule) {
  const n = parent.length, high = Array(n).fill(0), low = Array(n).fill(0);   //@ begin
  let k = 0;                                         //@ begin
  for (let v = n - 1; v >= 0; v--) {
    if (high[v] === 0) {
      high[v] = low[v] = 1;                          //@ leaf
      k++;
    }
    if (v === 0) break;
    const p = parent[v];
    if (rule[p] === 'H') {
      high[p] = Math.min(high[p] || n, high[v]);     //@ H
      low[p] += low[v];                              //@ H
    } else {
      high[p] += high[v];                            //@ L
      low[p] = Math.min(low[p] || n, low[v]);        //@ L
    }
  }
  return [low[0], k + 1 - high[0]];                  //@ end
}
`,
        java: `
class Solution {
  static int[] lowestAndHighest(int[] parent, String rule) {
    int n = parent.length, k = 0;                    //@ begin
    int[] high = new int[n], low = new int[n];       //@ begin
    for (int v = n - 1; v >= 0; v--) {
      if (high[v] == 0) {
        high[v] = low[v] = 1;                        //@ leaf
        k++;
      }
      if (v == 0) break;
      int p = parent[v];
      if (rule.charAt(p) == 'H') {
        high[p] = Math.min(high[p] == 0 ? n : high[p], high[v]);   //@ H
        low[p] += low[v];                            //@ H
      } else {
        high[p] += high[v];                          //@ L
        low[p] = Math.min(low[p] == 0 ? n : low[p], low[v]);   //@ L
      }
    }
    return new int[] {low[0], k + 1 - high[0]};      //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

vector<int> lowestAndHighest(const vector<int>& parent, const string& rule) {
  const int n = parent.size();
  vector<int> high(n, 0), low(n, 0);                 //@ begin
  int k = 0;                                         //@ begin
  for (int v = n - 1; v >= 0; v--) {
    if (high[v] == 0) {
      high[v] = low[v] = 1;                          //@ leaf
      k++;
    }
    if (v == 0) break;
    const int p = parent[v];
    if (rule[p] == 'H') {
      high[p] = min(high[p] ? high[p] : n, high[v]); //@ H
      low[p] += low[v];                              //@ H
    } else {
      high[p] += high[v];                            //@ L
      low[p] = min(low[p] ? low[p] : n, low[v]);     //@ L
    }
  }
  return {low[0], k + 1 - high[0]};                  //@ end
}
`,
      },
    },
  ],
  wrong: [
    ['Takes the larger need at an L', "rule[v] === 'H' ? least(up) : most(up)", "rule[v] === 'H' ? most(down) : least(down)", '[low[0], k + 1 - high[0]]'],
    ['Mixes up the two letters', "rule[v] === 'H' ? sum(up) : least(up)", "rule[v] === 'H' ? least(down) : sum(down)", '[low[0], k + 1 - high[0]]'],
    ['Counts who reports to an L', "rule[v] === 'H' ? least(up) : up.length", "rule[v] === 'H' ? down.length : least(down)", '[low[0], k + 1 - high[0]]'],
    ['Wants every mark below an L', "rule[v] === 'H' ? least(up) : all[v]", "rule[v] === 'H' ? all[v] : least(down)", '[low[0], k + 1 - high[0]]'],
    ['Uses one number for both ends', "rule[v] === 'H' ? least(up) : sum(up)", "rule[v] === 'H' ? sum(down) : least(down)", '[Math.min(high[0], k + 1 - high[0]), k + 1 - high[0]]'],
  ].map(([name, high, low, end]) => ({
    name,
    js: `
function lowestAndHighest(parent, rule) {
  const n = parent.length, kids = parent.map(() => []), high = [], low = [], all = [];
  const sum = (x) => x.reduce((a, b) => a + b, 0);
  const least = (x) => x.reduce((a, b) => (b < a ? b : a)), most = (x) => x.reduce((a, b) => (b > a ? b : a));
  for (let v = 1; v < n; v++) kids[parent[v]].push(v);
  for (let v = n - 1; v >= 0; v--) {
    if (!kids[v].length) { high[v] = low[v] = all[v] = 1; continue; }
    const up = kids[v].map((c) => high[c]), down = kids[v].map((c) => low[c]);
    all[v] = sum(kids[v].map((c) => all[c]));
    high[v] = ${high};
    low[v] = ${low};
  }
  const k = all[0];
  return ${end};
}
`,
  })),
  mistakes: [
    { title: 'Taking the larger need at an L', text: 'The lowest of all marks is high only if every branch is high at the same time. A mark given to one branch is gone for the others, so the needs add up. The larger one is only the price for one of them.', wrong: 'Takes the larger need at an L', shows: { parent: [-1, 0, 0], rule: 'LHH' } },
    { title: 'Mixing up H and L', text: 'The highest mark is easy to push up: one good branch is enough. That is the smallest need, not the sum. It helps to say the sentence aloud with “one” or “all” before you write the line.', wrong: 'Mixes up the two letters', shows: { parent: [-1, 0, 0, 0], rule: 'HLLL' } },
    { title: 'Counting all marks below an L', text: 'Only the branches have to be high, not each mark in them. If an H stands below the L, one high mark is enough for its whole branch.', wrong: 'Wants every mark below an L', shows: { parent: [-1, 0, 0, 1, 1, 1], rule: 'LHHLLL' } },
    { title: 'Getting the low end from the high end', text: 'The two ends have different prices. Below an H at the top one high mark may do, but all branches have to be low before a low mark gets through. So count both, with the roles of H and L exchanged.', wrong: 'Uses one number for both ends', shows: { parent: [-1, 0, 0, 0], rule: 'HHHH' } },
  ],
  questions: [
    { q: 'What has this to do with games?', a: 'A tree in which levels with the highest and the lowest value take turns is the tree of a game for two: one player wants much, the other little. Here you may choose the results at the ends, and ask how many good ends a player needs to make sure of a good game.' },
    { q: 'How do I find a way to deal the marks out?', a: 'Go down from the top again. At an H follow only the branch with the smallest need, at an L follow all of them. The writing offices you reach get the highest marks, in any order, and the others get the rest.' },
    { q: 'Can every mark between low and high arrive?', a: 'Yes. Swap two neighbouring marks such as 3 and 4, and what arrives changes by one at most. A row of such swaps leads from the way with the lowest result to the one with the highest, and on it each mark between them comes up.' },
    { q: 'Why does the walk go from the last office to the first?', a: 'Each office reports to one with a smaller number. So when you come to an office, everybody below it has already handed in what is needed. No order has to be worked out, and no function has to call itself.' },
  ],
  related: ['value-of-a-game-tree', 'fewest-turned-leaves-for-the-wished-result', 'leave-out-branches-that-cannot-matter', 'depth-of-a-binary-tree'],
}
