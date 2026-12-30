const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const nodesOf = (n) => Array.from({ length: n }, (_, i) => i)

export default {
  rank: 137,
  title: 'Does the order break a rule',
  known: ['topological order', 'precedence constraints'],
  also: ['verify a topological sort', 'check an order against prerequisites'],
  level: 'easy',
  tags: ['graph', 'topological order'],
  topics: ['topological-sort', 'graphs'],
  about: 'You read the chapters of a textbook in your own order. The preface says which ones have to come before others.',

  task: [
    'A textbook has `n` chapters, numbered from 0 to `n - 1`. You have made a plan: the list `order` names every chapter once, in the order in which you want to read them.',
    'The preface gives `rules`. The rule `[a, b]` means that chapter `a` has to be read some time before chapter `b`. Other chapters may come in between.',
    'Return the place in `rules` of the first rule that your order breaks, counted from 0. If it breaks none, return -1.',
  ],
  call: {
    name: 'firstBrokenRule',
    takes: {
      order: { type: 'int[]', label: 'Your order', min: 0, max: 49999, least: 1, upTo: 50000, most: 8 },
      rules: { type: 'int[][]', label: 'Rules (first, later)', min: 0, max: 49999, least: 0, upTo: 50000, most: 9 },
    },
    gives: 'int',
    valid({ order, rules }) {
      const n = order.length, seen = new Set(order)
      if (seen.size < n || order.some((x) => x >= n)) return `With ${n} chapters the order has to name each number from 0 to ${n - 1} once.`
      if (rules.some((r) => r.length !== 2)) return 'Each rule needs two chapters, such as [0, 3].'
      const far = rules.flat().find((x) => x >= n)
      if (far !== undefined) return `There is no chapter ${far}. With ${n} chapters the last one is ${n - 1}.`
      const same = rules.find(([a, b]) => a === b)
      if (same) return `[${same.join(', ')}]: a rule needs two different chapters.`
    },
  },
  examples: [
    { in: { order: [2, 0, 3, 1, 5, 4], rules: [[0, 1], [2, 3], [0, 3], [4, 5], [3, 5], [1, 4]] }, out: 3, why: 'The rules 0, 1 and 2 are kept. Rule 3 says that chapter 4 comes before 5, but in your order it comes after it.' },
    { in: { order: [3, 1, 0, 2], rules: [[3, 0], [1, 2], [3, 2]] }, out: -1, why: '3 comes before 0 and before 2, and 1 before 2. That others stand in between is no problem.' },
    { in: { order: [1, 2, 0], rules: [[0, 1], [0, 2]] }, out: 0, why: 'Both rules are broken, because 0 comes last. The first of them stands at place 0.' },
  ],
  limits: [
    { is: '1 to 50,000 chapters', so: 'To find a chapter by searching the order can take 50,000 steps each time.' },
    { is: '0 to 50,000 rules', so: 'For each rule you need the places of two chapters, so 100,000 times you ask where a chapter stands.' },
    { is: 'The rules need not make sense together', met: ({ rules }) => { const seen = new Set(rules.map(([a, b]) => `${a} ${b}`)); return rules.some(([a, b]) => seen.has(`${b} ${a}`)) } },
  ],
  hints: [
    'What do you have to know about the chapters `a` and `b` to say whether the rule `[a, b]` is kept?',
    'The order tells you which chapter stands at a place. You need it the other way round: at which place does a chapter stand?',
    'Go through the order once and write down that other direction. After that every rule is a comparison of two numbers.',
  ],
  asks: {
    views: { book: { type: 'graph', label: 'an arrow leads from the earlier chapter', directed: true }, order: { type: 'row', label: 'your order' } },
    *steps({ order, rules }) {
      const at = (x) => order.indexOf(x)
      const draw = (say, tone = {}, paths = {}) => ({ say, book: { nodes: nodesOf(order.length), edges: rules, tone, paths }, order: { cells: order, tone: Object.fromEntries(Object.entries(tone).map(([k, xs]) => [k, xs.map(at)])) } })
      yield draw('Six chapters and six rules, drawn as arrows. Below them is the order in which you want to read.')
      yield draw('Rule 0 is [0, 1]. In the order 0 comes before 1, though not directly. The rule is kept.', { good: [0, 1] }, { good: [[0, 1]] })
      yield draw('The rules 1 and 2 are about 2, 0 and 3. Both 2 and 0 come before 3, so these are kept too.', { good: [2, 0, 3] }, { good: [[2, 3], [0, 3]] })
      yield draw('Rule 3 is [4, 5]. But 4 comes after 5, so this rule is broken. The answer is its place, 3.', { bad: [4, 5] }, { bad: [[4, 5]] })
      yield draw('What comes after the first broken rule does not matter any more.', {}, { bad: [[4, 5]], gone: [[3, 5], [1, 4]] })
    },
  },
  cases: [
    { name: 'One chapter', in: { order: [0], rules: [] } },
    { name: 'No rules', in: { order: [2, 0, 1], rules: [] } },
    { name: 'The order of the book itself', in: { order: [0, 1, 2, 3, 4], rules: [[0, 1], [1, 2], [2, 3], [3, 4], [0, 4]] } },
    { name: 'The book from back to front', in: { order: [4, 3, 2, 1, 0], rules: [[4, 3], [3, 1], [4, 0], [2, 0]] } },
    { name: 'Two broken rules', in: { order: [0, 1, 2, 3], rules: [[0, 3], [2, 1], [1, 3], [3, 0]] } },
    { name: 'The two are far from each other', in: { order: [5, 1, 2, 3, 4, 0], rules: [[1, 2], [3, 4], [0, 5], [2, 4]] } },
    { name: 'Rules that contradict each other', in: { order: [1, 0, 2], rules: [[1, 0], [0, 1], [1, 2], [0, 1]] } },
    { name: 'Only the last rule is broken', in: { order: [3, 0, 2, 1], rules: [[3, 0], [0, 2], [3, 1], [2, 1], [1, 0]] } },
    { name: 'All kept, but none directly', in: { order: [0, 4, 1, 5, 2, 3], rules: [[0, 1], [4, 5], [1, 2], [5, 3]] } },
  ],
  large: [2000, 50000],
  random(r, size) {
    const n = size ?? r.int(2, 8), order = r.shuffle(nodesOf(n)), clean = size || r.chance(0.5)
    const rules = r.list(size ?? r.int(1, 9), () => { const [i, j] = [r.int(0, n - 1), r.int(0, n - 2)], [a, b] = [i, j < i ? j : j + 1]; return clean || r.chance(0.7) ? [order[Math.min(a, b)], order[Math.max(a, b)]] : [order[a], order[b]] })
    if (size) rules[size - 1].reverse()
    return { order, rules }
  },
  worst: (n) => ({ order: nodesOf(n), rules: nodesOf(n - 1).map((i) => [i, i + 1]) }),

  approaches: [
    {
      id: 'search-the-order-for-each-rule',
      name: 'Search the order for each rule',
      time: 'O(n · m)', space: 'O(1)',
      cost: 'With m rules: for each of them you walk along the order until both chapters are found, which can take all n places.',
      idea: [
        'Take the rules one after the other. For the rule `[a, b]` walk along the order from the front until you meet one of the two chapters.',
        'If it is `a`, the rule is kept. If it is `b`, it is broken, and since you go through the rules from the first to the last, this is the answer.',
      ],
      right: 'Both chapters stand in the order exactly once. Whichever you meet first is read first. Every rule before the answer was tested and kept, so no earlier one is broken.',
      use: 'For a few rules, or when you check a single one by eye. No preparation and no memory are needed.',
      views: { book: { type: 'graph', label: 'rules: from the earlier chapter to the later', directed: true }, order: { type: 'row', label: 'your order' } },
      *steps({ order, rules }) {
        const nodes = nodesOf(order.length), kept = []
        const draw = (at, say, tone = {}, paths = {}, i = {}, vars = {}) => ({ at, say, vars, book: { nodes, edges: rules, tone, paths: { good: kept, ...paths } }, order: { cells: order, tone: Object.fromEntries(Object.entries(tone).map(([k, xs]) => [k, xs.map((x) => order.indexOf(x))])), at: i } })
        for (const [k, [a, b]] of rules.entries()) {
          yield draw('rule', `Rule ${k}: ${a} has to come before ${b}. Walk along the order from the front.`, { now: [a, b] }, { now: [[a, b]] }, { i: 0 }, { rule: k })
          const i = order.findIndex((x) => x === a || x === b)
          if (order[i] === b) {
            yield draw('broken', `At place ${i} you meet ${b}, and ${a} has not come yet. Rule ${k} is broken, so the answer is ${k}.`, { bad: [a, b] }, { bad: [[a, b]] }, { i }, { rule: k })
            return k
          }
          kept.push([a, b])
          yield draw('kept', `At place ${i} you meet ${a} first. The rule is kept.`, { good: [a], now: [b] }, {}, { i }, { rule: k })
        }
        yield draw('end', rules.length ? 'All rules are tested, and none is broken. The answer is -1.' : 'There are no rules, so none can be broken. The answer is -1.')
        return -1
      },
      code: {
        python: `
def first_broken_rule(order, rules):
    for k, (a, b) in enumerate(rules):         #@ rule
        for chapter in order:                  #@ rule
            if chapter == a:                   #@ kept
                break                          #@ kept
            if chapter == b:                   #@ broken
                return k                       #@ broken
    return -1                                  #@ end
`,
        js: `
function firstBrokenRule(order, rules) {
  for (let k = 0; k < rules.length; k++) {     //@ rule
    const [a, b] = rules[k];                   //@ rule
    for (const chapter of order) {             //@ rule
      if (chapter === a) break;                //@ kept
      if (chapter === b) return k;             //@ broken
    }
  }
  return -1;                                   //@ end
}
`,
        java: `
class Solution {
  static int firstBrokenRule(int[] order, int[][] rules) {
    for (int k = 0; k < rules.length; k++) {   //@ rule
      for (int chapter : order) {              //@ rule
        if (chapter == rules[k][0]) break;     //@ kept
        if (chapter == rules[k][1]) return k;  //@ broken
      }
    }
    return -1;                                 //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int firstBrokenRule(const vector<int>& order, const vector<vector<int>>& rules) {
  for (int k = 0; k < (int)rules.size(); k++) {   //@ rule
    for (int chapter : order) {                //@ rule
      if (chapter == rules[k][0]) break;       //@ kept
      if (chapter == rules[k][1]) return k;    //@ broken
    }
  }
  return -1;                                   //@ end
}
`,
      },
    },
    {
      id: 'read-and-tick-off',
      name: 'Read along and tick off the chapters',
      time: 'O(n + m)', space: 'O(n + m)',
      cost: 'Each chapter is opened once, and each of the m rules is looked at once, when its later chapter comes. The rules are sorted by that chapter beforehand.',
      idea: [
        'Do as if you were reading. Before you open a chapter, look at all rules that have it as the later one. If the chapter that should have come first is not ticked off yet, the rule is broken. Then tick off the chapter you are at.',
        'The rules turn up in the order of your reading, not in the order of the list. So remember the smallest place of a broken rule and go on to the end.',
      ],
      right: 'When it is the turn of `b`, exactly the chapters before it are ticked off. So the rule `[a, b]` is kept if and only if `a` has its tick at this moment. Every rule is looked at, and of the broken ones the smallest place is kept.',
      use: 'When the order comes in piece by piece, for example if you want to warn a reader before they open a chapter too early.',
      views: { book: { type: 'graph', label: 'green chapters are ticked off', directed: true }, order: { type: 'row', label: 'your order' } },
      *steps({ order, rules }) {
        const nodes = nodesOf(order.length), read = [], bad = []
        let broken = null
        const draw = (at, say, tone = {}, paths = {}, i) => ({ at, say, vars: { broken: broken ?? 'none' }, book: { nodes, edges: rules, tone: { good: read, ...tone }, paths: { bad, ...paths } }, order: { cells: order, tone: { good: read.map((_, k) => k), ...(i !== undefined && { now: [i] }) } } })
        yield draw('begin', 'Sort the rules by their later chapter. Nothing is read yet.')
        for (const [i, chapter] of order.entries()) {
          const mine = rules.map((r, k) => [...r, k]).filter((r) => r[1] === chapter), late = mine.filter(([a]) => !read.includes(a))
          for (const [a, b, k] of late) { broken = Math.min(broken ?? k, k); bad.push([a, b]) }
          const before = [...new Set(mine.map(([a]) => a))]
          yield draw(late.length ? ['look', 'broken'] : 'look', !mine.length ? `Open ${chapter}. No rule asks for another chapter before it.` : late.length ? `Open ${chapter}. Rule ${list(late.map((r) => r[2]))} ${late.length === 1 ? 'asks' : 'ask'} for ${list([...new Set(late.map((r) => r[0]))])} first, and there is no tick yet. Broken.` : `Open ${chapter}. Before it ${list(before)} had to be read, and ${before.length === 1 ? 'that is' : before.length === 2 ? 'both are' : 'all of these are'} ticked off.`, { now: [chapter], ...(late.length && { bad: late.map((r) => r[0]) }) }, { now: mine.filter((r) => !late.includes(r)).map(([a, b]) => [a, b]) }, i)
          read.push(chapter)
        }
        yield draw('end', broken === null ? 'You are through, and no rule was broken. The answer is -1.' : `You are through. The smallest place of a broken rule is ${broken}.`)
        return broken ?? -1
      },
      code: {
        python: `
def first_broken_rule(order, rules):
    asks = [[] for _ in order]                 #@ begin
    for k, (a, b) in enumerate(rules):         #@ begin
        asks[b].append(k)                      #@ begin

    read = [False] * len(order)                #@ begin
    broken = len(rules)                        #@ begin
    for chapter in order:                      #@ look
        for k in asks[chapter]:                #@ look
            if not read[rules[k][0]]:          #@ look
                broken = min(broken, k)        #@ broken
        read[chapter] = True                   #@ look

    return broken if broken < len(rules) else -1   #@ end
`,
        js: `
function firstBrokenRule(order, rules) {
  const asks = order.map(() => []);            //@ begin
  rules.forEach(([a, b], k) => asks[b].push(k));   //@ begin

  const read = order.map(() => false);         //@ begin
  let broken = rules.length;                   //@ begin
  for (const chapter of order) {               //@ look
    for (const k of asks[chapter]) {           //@ look
      if (!read[rules[k][0]]) {                //@ look
        broken = Math.min(broken, k);          //@ broken
      }
    }
    read[chapter] = true;                      //@ look
  }

  return broken < rules.length ? broken : -1;  //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int firstBrokenRule(int[] order, int[][] rules) {
    List<List<Integer>> asks = new ArrayList<>();   //@ begin
    for (int i = 0; i < order.length; i++) asks.add(new ArrayList<>());   //@ begin
    for (int k = 0; k < rules.length; k++) asks.get(rules[k][1]).add(k);   //@ begin

    boolean[] read = new boolean[order.length];   //@ begin
    int broken = rules.length;                 //@ begin
    for (int chapter : order) {                //@ look
      for (int k : asks.get(chapter)) {        //@ look
        if (!read[rules[k][0]]) {              //@ look
          broken = Math.min(broken, k);        //@ broken
        }
      }
      read[chapter] = true;                    //@ look
    }

    return broken < rules.length ? broken : -1;   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int firstBrokenRule(const vector<int>& order, const vector<vector<int>>& rules) {
  int n = order.size(), m = rules.size();
  vector<vector<int>> asks(n);                 //@ begin
  for (int k = 0; k < m; k++) asks[rules[k][1]].push_back(k);   //@ begin

  vector<bool> done(n, false);                 //@ begin
  int broken = m;                              //@ begin
  for (int chapter : order) {                  //@ look
    for (int k : asks[chapter]) {              //@ look
      if (!done[rules[k][0]]) {                //@ look
        broken = min(broken, k);               //@ broken
      }
    }
    done[chapter] = true;                      //@ look
  }

  return broken < m ? broken : -1;             //@ end
}
`,
      },
    },
    {
      id: 'note-the-place-of-each-chapter',
      name: 'Note the place of each chapter first',
      time: 'O(n + m)', space: 'O(n)',
      cost: 'One pass over the n chapters to note their places. Then each of the m rules is a single comparison, and it stops at the first broken one.',
      idea: [
        'The order answers the question “what stands at place i”. For the rules you need the opposite: “where does chapter x stand”. So turn the list round once: go along the order and write into `place[x]` where you met `x`.',
        'Now a rule `[a, b]` is kept if `place[a]` is smaller than `place[b]`. Test the rules from the first to the last and stop at the first broken one.',
      ],
      right: 'Each chapter stands in the order once, so `place` has exactly one number for each. The smaller number is read earlier, and just that is what a rule is about. As the rules are tested in their order, the first broken one ends the search.',
      use: 'Almost always. Turning a list round like this helps whenever you search for positions again and again.',
      views: { book: { type: 'graph', label: 'rules: from the earlier chapter to the later', directed: true }, order: { type: 'row', label: 'your order' }, place: { type: 'row', label: 'for each chapter: its place in the order' } },
      *steps({ order, rules }) {
        const nodes = nodesOf(order.length), place = Array(order.length).fill(null), kept = []
        const draw = (at, say, tone = {}, paths = {}) => ({ at, say, book: { nodes, edges: rules, tone, paths: { good: kept, ...paths } }, order: { cells: order, tone: Object.fromEntries(Object.entries(tone).map(([k, xs]) => [k, xs.map((x) => order.indexOf(x))])) }, place: { cells: place.map((x) => x ?? '–'), tone } })
        yield draw('begin', 'First note for each chapter at which place it stands. Nothing is noted yet.')
        for (const [i, chapter] of order.entries()) {
          place[chapter] = i
          yield draw('note', `At place ${i} stands chapter ${chapter}. Write ${i} into the box of ${chapter}.`, { now: [chapter] })
        }
        for (const [k, [a, b]] of rules.entries()) {
          if (place[a] > place[b]) {
            yield draw(['rule', 'broken'], `Rule ${k}: ${a} before ${b}. Their places are ${place[a]} and ${place[b]}, the wrong way round. The answer is ${k}.`, { bad: [a, b] }, { bad: [[a, b]] })
            return k
          }
          yield draw('rule', `Rule ${k}: ${a} before ${b}. Their places are ${place[a]} and ${place[b]}. Kept.`, { good: [a, b] }, { now: [[a, b]] })
          kept.push([a, b])
        }
        yield draw('end', rules.length ? 'Every rule is kept. The answer is -1.' : 'No rules, so nothing can be broken. The answer is -1.')
        return -1
      },
      code: {
        python: `
def first_broken_rule(order, rules):
    place = [0] * len(order)                   #@ begin
    for i, chapter in enumerate(order):        #@ note
        place[chapter] = i                     #@ note

    for k, (a, b) in enumerate(rules):         #@ rule
        if place[a] > place[b]:                #@ rule
            return k                           #@ broken
    return -1                                  #@ end
`,
        js: `
function firstBrokenRule(order, rules) {
  const place = Array(order.length);           //@ begin
  for (let i = 0; i < order.length; i++) {     //@ note
    place[order[i]] = i;                       //@ note
  }

  for (let k = 0; k < rules.length; k++) {     //@ rule
    const [a, b] = rules[k];                   //@ rule
    if (place[a] > place[b]) {                 //@ rule
      return k;                                //@ broken
    }
  }
  return -1;                                   //@ end
}
`,
        java: `
class Solution {
  static int firstBrokenRule(int[] order, int[][] rules) {
    int[] place = new int[order.length];       //@ begin
    for (int i = 0; i < order.length; i++) {   //@ note
      place[order[i]] = i;                     //@ note
    }

    for (int k = 0; k < rules.length; k++) {   //@ rule
      if (place[rules[k][0]] > place[rules[k][1]]) {   //@ rule
        return k;                              //@ broken
      }
    }
    return -1;                                 //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int firstBrokenRule(const vector<int>& order, const vector<vector<int>>& rules) {
  vector<int> place(order.size());             //@ begin
  for (int i = 0; i < (int)order.size(); i++) {   //@ note
    place[order[i]] = i;                       //@ note
  }

  for (int k = 0; k < (int)rules.size(); k++) {   //@ rule
    if (place[rules[k][0]] > place[rules[k][1]]) {   //@ rule
      return k;                                //@ broken
    }
  }
  return -1;                                   //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the order itself for the list of places',
      js: `
function firstBrokenRule(order, rules) {
  return rules.findIndex(([a, b]) => order[a] > order[b]);
}
`,
    },
    {
      name: 'Wants the two chapters directly one after the other',
      js: `
function firstBrokenRule(order, rules) {
  const place = [];
  order.forEach((chapter, i) => { place[chapter] = i; });
  return rules.findIndex(([a, b]) => place[b] !== place[a] + 1);
}
`,
    },
    {
      name: 'Compares only chapters that stand side by side',
      js: `
function firstBrokenRule(order, rules) {
  const wrongWay = new Set();
  for (let i = 1; i < order.length; i++) wrongWay.add(order[i] + ' ' + order[i - 1]);
  return rules.findIndex(([a, b]) => wrongWay.has(a + ' ' + b));
}
`,
    },
    {
      name: 'Returns the last broken rule',
      js: `
function firstBrokenRule(order, rules) {
  const place = [];
  order.forEach((chapter, i) => { place[chapter] = i; });
  let broken = -1;
  rules.forEach(([a, b], k) => { if (place[a] > place[b]) broken = k; });
  return broken;
}
`,
    },
  ],
  mistakes: [
    { title: 'Mixing up places and chapters', text: '`order[a]` is the chapter at place `a`, not the place of chapter `a`. Both are numbers from 0 to `n - 1`, so nothing crashes, and the answer is wrong all the same. Good names such as `place` help.', wrong: 'Takes the order itself for the list of places', shows: { order: [1, 2, 0], rules: [[1, 0]] } },
    { title: 'Reading “before” as “directly before”', text: 'A rule only says which of the two comes earlier. Any number of chapters may lie between them.', wrong: 'Wants the two chapters directly one after the other', shows: { order: [0, 1, 2], rules: [[0, 2]] } },
    { title: 'Looking only at chapters side by side', text: 'If two chapters are in the wrong order, there may be others in between that no rule mentions. Then every pair of neighbours looks fine, and still the rule is broken.', wrong: 'Compares only chapters that stand side by side', shows: { order: [2, 1, 0], rules: [[0, 2]] } },
    { title: 'Going on after the first broken rule', text: 'Without a return, each later broken rule overwrites the answer. Stop at the first one, or keep the smallest place.', wrong: 'Returns the last broken rule', shows: { order: [1, 0], rules: [[0, 1], [0, 1]] } },
  ],
  questions: [
    { q: 'What is such an order called?', a: 'If it breaks no rule, it is a topological order of the graph whose arrows are the rules. Most graphs have many of them, and this problem checks one that somebody gives you.' },
    { q: 'Why is checking so much easier than finding an order?', a: 'To check, you look at each rule by itself. To find one, all rules have to fit together. Here both can be done in a time that grows with n + m, but for many other problems checking is fast and finding is not.' },
    { q: 'Is there always an order that keeps all rules?', a: 'No. If the rules run in a circle, such as 0 before 1, 1 before 2 and 2 before 0, every order breaks at least one of them.' },
    { q: 'What if the chapters have names instead of numbers?', a: 'Then `place` becomes a map from the name to the place. The rest stays the same, and a lookup still takes about one step.' },
    { q: 'How would a test for my own sorting use this?', a: 'Several orders are right, so you cannot compare with one fixed answer. Check two things instead: every point stands in the order exactly once, and no rule is broken.' },
  ],
  related: ['order-tasks-by-what-they-need', 'is-there-a-circle-of-arrows', 'fewest-rounds-for-all-tasks', 'neighbour-lists-from-links'],
}
