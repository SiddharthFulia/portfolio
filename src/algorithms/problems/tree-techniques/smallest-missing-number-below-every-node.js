const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const said = (list) => (list.length < 2 ? `${list[0]}` : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
const many = (n, word) => `${n} ${word}${n === 1 ? '' : word.endsWith('x') ? 'es' : 's'}`
// Which boxes lie directly in each one, and everything that lies in it in any depth
function attic(above) {
  const below = above.map(() => []), top = above.indexOf(-1), order = top < 0 ? [] : [top]
  above.forEach((p, i) => below[p]?.push(i))
  for (const v of order) for (const w of below[v]) order.push(w)
  const inside = (v) => [v, ...below[v].flatMap(inside)]
  return { below, top, order, inside }
}
const firstMissing = (cards) => { const met = new Set(cards); let x = 1; while (met.has(x)) x++; return x }
const drawn = (above, card) => { const { below, top } = attic(above), cells = range(0, above.length); return (tone = {}) => ({ cells, kids: below, root: top, notes: card, tone }) }
// The cards 1, 2, 3 ... as a row: a place is filled when its card was met
const shelf = (n, met, tone = {}) => ({ rows: [range(1, n + 2).map((x) => (met.has(x) ? x : ''))], top: range(1, n + 2), tone })
const TREE = { type: 'tree', label: 'below each box: its card' }
// n boxes: on(i) says in which earlier one the i-th lies, the cards are given in the same order
const packed = (n, names, on, cards) => { const above = Array(n).fill(-1), card = Array(n); for (let i = 0; i < n; i++) { if (i) above[names[i]] = names[on(i)]; card[names[i]] = cards[i] } return { above, card } }

export default {
  rank: 14019,
  title: 'Smallest missing number below every node',
  also: ['mex of every subtree', 'smallest missing value in each subtree', 'first missing positive in a tree'],
  level: 'hard',
  sections: ['hashing'],
  parts: { 'tree-techniques': 'subtrees' },
  tags: ['tree', 'depth-first search', 'counting', 'simulation'],
  topics: ['trees', 'hash-tables'],
  about: 'Boxes lie inside boxes, and each holds a card with a number. Which is the smallest number that is missing in each box?',

  task: [
    'In an attic boxes lie inside boxes. `above[i]` is the box in which box `i` lies directly. One box holds all the others, and there stands -1. The boxes are numbered from 0.',
    'Each box also holds one card of its own. `card[i]` is the number on the card of box `i`. The numbers are whole and begin with 1, and no number occurs twice. But some can be missing, and some can be larger than the number of boxes.',
    'You open box `i` and everything in it, in any depth. Which is the smallest whole number from 1 on that is on none of these cards? Its own card counts too. Return this number for each box.',
  ],
  call: {
    name: 'smallestMissing',
    takes: {
      above: { type: 'int[]', label: 'Box i lies in box', min: -1, max: 99999, least: 1, upTo: 100000, most: 8 },
      card: { type: 'int[]', label: 'Number on its card', min: 1, max: 1000000, least: 1, upTo: 100000, most: 8 },
    },
    gives: 'int[]',
    valid({ above, card }) {
      if (above.length !== card.length) return 'Both rows need the same length, one entry for each box.'
      if (above.filter((p) => p === -1).length !== 1) return 'Exactly one box holds all the others. Write -1 there.'
      if (above.some((p) => p >= above.length)) return `The boxes have the numbers 0 to ${above.length - 1}.`
      if (attic(above).order.length < above.length) return 'Some boxes lie inside each other in a circle.'
      if (new Set(card).size < card.length) return 'No two cards may have the same number.'
      return undefined
    },
  },
  examples: [
    { in: { above: [5, 5, 0, -1, 6, 3, 3, 0], card: [4, 3, 2, 7, 5, 9, 12, 1] }, out: [3, 1, 1, 6, 1, 5, 1, 2], why: 'Box 0 holds boxes 2 and 7. Their cards and its own are 2, 1 and 4, so 3 is missing. Box 5 holds the card 3 as well, and there 5 is missing. Without card 1 the answer is always 1.' },
    { in: { above: [-1, 0, 1], card: [2, 3, 1] }, out: [4, 2, 2], why: 'Box 2 only has card 1. Box 1 has 1 and 3, so 2 is missing. In box 0 are all three, and the next number is 4.' },
    { in: { above: [1, -1, 1], card: [2, 6, 3] }, out: [1, 1, 1], why: 'Card 1 is nowhere in the attic.' },
  ],
  limits: [
    { is: '1 to 100,000 boxes', so: 'They may all lie inside each other. To look through each one anew takes 5 billion steps.' },
    { is: '`card[i]` from 1 to 1,000,000', so: 'Numbers above the count of boxes never matter: with n cards the smallest missing number is n + 1 at most.' },
  ],
  hints: [
    'For how many boxes do you know the answer at once? Think of the card with the 1.',
    'The boxes that hold card 1 lie inside each other. What can you say about their answers if you go from the innermost to the outermost?',
    'On this way outwards new cards only come in, and none goes out. So neither the cards seen nor the number reached have to be begun anew. Which boxes do you still have to look into at each step?',
  ],
  asks: {
    views: { tree: TREE, set: { type: 'set', label: 'cards in the open box' } },
    *steps({ above, card }) {
      const tree = drawn(above, card), { inside } = attic(above), cards = (v) => inside(v).map((w) => card[w]).sort((a, b) => a - b)
      yield { say: 'Eight boxes, box 3 holds all the others. What lies in a box is drawn below it.', tree: tree({ now: [3] }), set: { cells: [] } }
      yield { say: 'Open box 0. In it lie boxes 2 and 7. The cards are 1, 2 and 4, so 3 is the smallest missing number.', tree: tree({ now: inside(0) }), set: { cells: cards(0) } }
      yield { say: 'Open box 5. Now 3 and 9 are there too. 1 to 4 are complete, and 5 is missing.', tree: tree({ now: inside(5) }), set: { cells: cards(5) } }
      yield { say: 'Open box 6. It has the cards 5 and 12. Already 1 is missing.', tree: tree({ bad: inside(6) }), set: { cells: cards(6) } }
      yield { say: 'Return the smallest missing number for each of the eight boxes.', tree: tree(), set: { cells: [] } }
    },
  },
  hidden: [
    { name: 'One box with card 1', in: { above: [-1], card: [1] }, breaks: 'Looking only at what lies inside and forgetting the card of the box itself. The answer is 2.', catches: ['Forgets the card of the box itself'] },
    { name: 'One box with a large number', in: { above: [-1], card: [1000000] }, breaks: 'A list of cards seen that is only as long as there are boxes. Card 1,000,000 has no place there and needs none.', catches: ['Counts the cards and adds one', 'Takes one more than the largest card'] },
    { name: 'No card 1 anywhere', in: { above: [1, 2, -1, 2], card: [3, 2, 4, 5] }, breaks: 'Beginning at the box with the smallest card if there is no 1. The answer is 1 everywhere.', catches: ['Takes the first gap after the smallest card'] },
    { name: 'Card 1 lies on top', in: { above: [1, 3, 1, -1, 3], card: [4, 2, 5, 1, 7] }, breaks: 'Looking only at the boxes from card 1 up to the outermost. That is box 3 alone here, but card 2 lies in it too, and 3 is missing.', catches: ['Looks only at the boxes around card 1'] },
    { name: 'The missing card comes from the side', in: { above: [3, 0, 3, -1, 2], card: [6, 1, 3, 4, 2] }, breaks: 'Leaving out side boxes, in which the cards 2 and 3 lie. Box 0 lacks 2, and box 3 only lacks 5.', catches: ['Looks only at the boxes around card 1'] },
    { name: 'A gap far down', in: { above: [-1, 0, 1, 2], card: [3, 5, 4, 1] }, breaks: 'Counting the cards, which gives 5 for the outermost box. But 2 is missing, and it stays missing.', catches: ['Counts the cards and adds one', 'Takes one more than the largest card'] },
    { name: 'Largest size, all in one box', size: 100000, make: (r, n) => ({ above: range(-1, n - 1).map((p) => Math.min(p, 0)), card: range(1, n + 1) }), want: ({ above: { length: n } }) => [n + 1, ...Array(n - 1).fill(1)], breaks: 'A box with 99,999 others directly in it. Only the outermost has card 1.', catches: ['Looks only at the boxes around card 1'] },
    { name: 'Largest size, one inside the other', size: 100000, make: (r, n) => ({ above: range(-1, n - 1), card: range(1, n + 1).reverse() }), want: ({ above: { length: n } }) => range(2, n + 2).reverse(), breaks: 'Looking through each box anew, 5 billion cards. Also counting from 1 again for each box. A recursion would go 100,000 boxes deep.', catches: ['look-into-every-box'] },
    { name: 'Largest size, no card 1', size: 100000, make: (r, n) => ({ above: [...range(1, n), -1], card: r.shuffle(range(2, n + 2)) }), want: ({ above: { length: n } }) => Array(n).fill(1), breaks: 'Looking through every box although nothing is to be found. Here the answer is known without a look.', catches: ['look-into-every-box'] },
    { name: 'Largest size, side boxes on a long way', size: 100000, make: (r, n) => { const names = r.shuffle(range(0, n)), last = (n - 1) - ((n - 1) % 4), cards = r.shuffle(range(1, n + 1)), at = cards.indexOf(1); [cards[at], cards[last]] = [cards[last], cards[at]]; return packed(n, names, (i) => (i % 4 ? i - 1 : i - 4), cards) }, breaks: 'A long way outwards with three more boxes at each step. Whoever looks into all of them again at every step never comes to an end.', catches: ['look-into-every-box'] },
  ],
  random(r, n = r.int(1, 8)) {
    const near = r.chance(0.5), most = r.chance(0.7) ? n : n + 3, cards = r.shuffle(range(1, most + 1)).slice(0, n), one = cards.indexOf(1)
    if (one >= 0 && r.chance(0.6)) [cards[one], cards[n - 1]] = [cards[n - 1], cards[one]]
    return packed(n, r.shuffle(range(0, n)), (i) => r.int(near ? Math.max(0, i - 2) : 0, i - 1), cards)
  },
  worst: (n) => ({ above: range(-1, n - 1), card: range(1, n + 1).reverse() }),

  approaches: [
    {
      id: 'look-into-every-box',
      name: 'Look through every box',
      time: 'O(n²)', space: 'O(n)',
      cost: 'Each box is looked through with all that lies in it. If 100,000 boxes lie inside each other, these are 50,000 cards on average, 5 billion in all.',
      idea: [
        'Open a box, take out everything in it in any depth, and put all numbers into a set. Then count up from 1 until a number is not in the set.',
        'Do that for each box.',
      ],
      right: 'The set holds exactly the numbers in the box, its own card among them. Counting up from 1 stops at the first number that is not there, and all smaller ones were there. That is what is asked for.',
      use: 'If only one or a few boxes are asked for, or if no box lies deep inside others.',
      views: { tree: TREE, set: { type: 'set', label: 'cards in this box' }, answer: { type: 'row', label: 'smallest missing number' } },
      *steps({ above, card }) {
        const tree = drawn(above, card), { inside } = attic(above), n = above.length, answer = Array(n).fill('')
        for (let v = 0; v < n; v++) {
          const all = inside(v), cards = all.map((w) => card[w]).sort((a, b) => a - b), missing = firstMissing(cards)
          answer[v] = missing
          yield { at: missing > 1 ? ['put', 'count', 'write'] : ['put', 'write'], say: `Box ${v}: ${many(all.length, 'card')}. ${missing === 1 ? 'There is no 1 among them, so the answer is 1.' : `${missing === 2 ? '1 is' : `1 to ${missing - 1} are`} there, ${missing} is missing.`}`, vars: { box: v, missing }, tree: tree({ now: all }), set: { cells: cards, tone: { good: cards.filter((c) => c < missing) } }, answer: { cells: [...answer], tone: { now: [v] } } }
        }
        yield { at: 'end', say: `All boxes are done. ${n > 1 ? 'The cards of the inner ones were taken out again and again.' : ''}`.trim(), vars: {}, tree: tree(), set: { cells: [] }, answer: { cells: [...answer], tone: { good: range(0, n) } } }
        return answer
      },
      code: {
        python: `
def smallest_missing(above, card):
    below = [[] for _ in above]
    for box, outer in enumerate(above):
        if outer >= 0:
            below[outer].append(box)
    answer = []
    for box in range(len(above)):
        seen, waiting = set(), [box]
        while waiting:
            v = waiting.pop()
            seen.add(card[v])                     #@ put
            waiting.extend(below[v])
        missing = 1
        while missing in seen:
            missing += 1                          #@ count
        answer.append(missing)                    #@ write
    return answer                                 #@ end
`,
        js: `
function smallestMissing(above, card) {
  const below = above.map(() => []);
  above.forEach((outer, box) => { if (outer >= 0) below[outer].push(box); });
  const answer = [];
  for (let box = 0; box < above.length; box++) {
    const seen = new Set(), waiting = [box];
    while (waiting.length > 0) {
      const v = waiting.pop();
      seen.add(card[v]);                          //@ put
      for (const w of below[v]) waiting.push(w);
    }
    let missing = 1;
    while (seen.has(missing)) missing++;          //@ count
    answer.push(missing);                         //@ write
  }
  return answer;                                  //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] smallestMissing(int[] above, int[] card) {
    int n = above.length;
    List<List<Integer>> below = new ArrayList<>();
    for (int i = 0; i < n; i++) below.add(new ArrayList<>());
    for (int i = 0; i < n; i++) if (above[i] >= 0) below.get(above[i]).add(i);
    int[] answer = new int[n];
    for (int box = 0; box < n; box++) {
      Set<Integer> seen = new HashSet<>();
      Deque<Integer> waiting = new ArrayDeque<>(List.of(box));
      while (!waiting.isEmpty()) {
        int v = waiting.pop();
        seen.add(card[v]);                        //@ put
        for (int w : below.get(v)) waiting.push(w);
      }
      int missing = 1;
      while (seen.contains(missing)) missing++;   //@ count
      answer[box] = missing;                      //@ write
    }
    return answer;                                //@ end
  }
}
`,
        cpp: `
#include <unordered_set>
#include <vector>
using namespace std;

vector<int> smallestMissing(const vector<int>& above, const vector<int>& card) {
  int n = above.size();
  vector<vector<int>> below(n);
  for (int i = 0; i < n; i++) if (above[i] >= 0) below[above[i]].push_back(i);
  vector<int> answer(n);
  for (int box = 0; box < n; box++) {
    unordered_set<int> seen;
    vector<int> waiting = {box};
    while (!waiting.empty()) {
      int v = waiting.back();
      waiting.pop_back();
      seen.insert(card[v]);                       //@ put
      for (int w : below[v]) waiting.push_back(w);
    }
    int missing = 1;
    while (seen.count(missing)) missing++;        //@ count
    answer[box] = missing;                        //@ write
  }
  return answer;                                  //@ end
}
`,
      },
    },
    {
      id: 'outwards-from-card-one',
      name: 'Go outwards from card 1',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each box is opened at most once, and the missing number only goes up, to 100,001 at most. Together about 300,000 small steps.',
      idea: [
        'A box without card 1 has the answer 1. That holds for nearly all of them. Only the box with card 1, the box around it, the one around that and so on up to the outermost have another answer. These boxes form a single way.',
        'Walk this way from the inside outwards. Each box on it holds all the cards of the one before, and some more. So note once and for all which cards you have seen, and open only what is new: the next box itself and the other boxes in it.',
        'The missing number does not begin at 1 again either. What was there before is still there, so go on counting from where you stopped.',
      ],
      right: 'All boxes that hold card 1 in any depth lie around it, so they are the ones on this way, and all others have the answer 1. After each step the cards seen are exactly those in the current box: its own, those of the box before, and those of the other boxes in it. All numbers below the last answer are among them, so counting on finds the smallest missing one.',
      use: 'When the answer is the same everywhere but on one way to the root. Look for the one node that makes a difference, and begin there.',
      views: { tree: TREE, seen: { type: 'grid', label: 'cards seen so far, from 1 on' }, answer: { type: 'row', label: 'smallest missing number' } },
      *steps({ above, card }) {
        const tree = drawn(above, card), { below, inside } = attic(above), n = above.length, answer = Array(n).fill(1), met = new Set(), one = card.indexOf(1), way = []
        for (let v = one; v >= 0; v = above[v]) way.push(v)
        yield { at: 'ones', say: 'Write 1 for every box. That is right for all boxes without card 1 in them.', vars: {}, tree: tree(), seen: shelf(n, met), answer: { cells: [...answer] } }
        yield { at: 'start', say: one < 0 ? 'No box has card 1. So nothing is to be changed.' : `Card 1 is in box ${one}. ${way.length > 1 ? `Around it ${way.length > 2 ? 'are' : 'is'} ${said(way.slice(1))}.` : 'It lies in no other box.'} Only ${way.length > 1 ? 'these boxes get' : 'this box gets'} another answer.`, vars: {}, tree: tree(one < 0 ? {} : { now: [one], pair: way.slice(1) }), seen: shelf(n, met), answer: { cells: [...answer], tone: { pair: way } } }
        let missing = 1, before = -1
        const old = []
        for (const v of way) {
          const fresh = [v, ...below[v].filter((w) => w !== before).flatMap(inside)], small = fresh.map((w) => card[w]).filter((c) => c <= n).sort((a, b) => a - b), start = missing
          for (const w of fresh) met.add(card[w])
          while (met.has(missing)) missing++
          answer[v] = missing
          yield { at: ['open', ...(small.length ? ['seen'] : []), ...(missing > start ? ['count'] : []), 'write'], say: `Box ${v}: new ${fresh.length === 1 ? 'is card' : 'are cards'} ${said(fresh.map((w) => card[w]))}. ${missing > start ? `Count on from ${start}: the next one missing is ${missing}.` : `${missing} is still missing.`}`, vars: { box: v, missing }, tree: tree({ now: fresh, kept: [...old] }), seen: shelf(n, met, { good: range(1, missing).map((x) => [0, x - 1]), now: [[0, missing - 1]] }), answer: { cells: [...answer], tone: { now: [v] } } }
          old.push(...fresh); before = v
        }
        yield { at: 'end', say: one < 0 ? 'The answer is 1 everywhere.' : 'The outermost box is done, and no box was opened twice.', vars: {}, tree: tree(way.length ? { good: way } : {}), seen: shelf(n, met), answer: { cells: [...answer], tone: { good: way.length ? way : range(0, n) } } }
        return answer
      },
      code: {
        python: `
def smallest_missing(above, card):
    n = len(above)
    below = [[] for _ in above]
    for box, outer in enumerate(above):
        if outer >= 0:
            below[outer].append(box)
    answer = [1] * n                              #@ ones
    box = card.index(1) if 1 in card else -1      #@ start
    seen = [False] * (n + 2)
    missing, before = 1, -1
    while box >= 0:
        waiting = [box]                           #@ open
        while waiting:
            v = waiting.pop()
            if card[v] <= n:
                seen[card[v]] = True              #@ seen
            for w in below[v]:
                if w != before:
                    waiting.append(w)
        while seen[missing]:
            missing += 1                          #@ count
        answer[box] = missing                     #@ write
        before, box = box, above[box]
    return answer                                 #@ end
`,
        js: `
function smallestMissing(above, card) {
  const n = above.length;
  const below = above.map(() => []);
  above.forEach((outer, box) => { if (outer >= 0) below[outer].push(box); });
  const answer = Array(n).fill(1);                //@ ones
  const seen = Array(n + 2).fill(false);
  let box = card.indexOf(1);                      //@ start
  let missing = 1, before = -1;
  while (box >= 0) {
    const waiting = [box];                        //@ open
    while (waiting.length > 0) {
      const v = waiting.pop();
      if (card[v] <= n) {
        seen[card[v]] = true;                     //@ seen
      }
      for (const w of below[v]) {
        if (w !== before) waiting.push(w);
      }
    }
    while (seen[missing]) missing++;              //@ count
    answer[box] = missing;                        //@ write
    before = box;
    box = above[box];
  }
  return answer;                                  //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] smallestMissing(int[] above, int[] card) {
    int n = above.length, box = n - 1;
    List<List<Integer>> below = new ArrayList<>();
    for (int i = 0; i < n; i++) below.add(new ArrayList<>());
    for (int i = 0; i < n; i++) if (above[i] >= 0) below.get(above[i]).add(i);
    int[] answer = new int[n];
    Arrays.fill(answer, 1);                       //@ ones
    while (box >= 0 && card[box] != 1) box--;     //@ start
    boolean[] seen = new boolean[n + 2];
    int missing = 1, before = -1;
    while (box >= 0) {
      Deque<Integer> waiting = new ArrayDeque<>();
      waiting.push(box);                          //@ open
      while (!waiting.isEmpty()) {
        int v = waiting.pop();
        if (card[v] <= n) {
          seen[card[v]] = true;                   //@ seen
        }
        for (int w : below.get(v)) {
          if (w != before) waiting.push(w);
        }
      }
      while (seen[missing]) missing++;            //@ count
      answer[box] = missing;                      //@ write
      before = box;
      box = above[box];
    }
    return answer;                                //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> smallestMissing(const vector<int>& above, const vector<int>& card) {
  int n = above.size(), box = n - 1;
  vector<vector<int>> below(n);
  for (int i = 0; i < n; i++) if (above[i] >= 0) below[above[i]].push_back(i);
  vector<int> answer(n, 1);                       //@ ones
  while (box >= 0 && card[box] != 1) box--;       //@ start
  vector<bool> seen(n + 2);
  int missing = 1, before = -1;
  while (box >= 0) {
    vector<int> waiting = {box};                  //@ open
    while (!waiting.empty()) {
      int v = waiting.back();
      waiting.pop_back();
      if (card[v] <= n) {
        seen[card[v]] = true;                     //@ seen
      }
      for (int w : below[v]) {
        if (w != before) waiting.push_back(w);
      }
    }
    while (seen[missing]) missing++;              //@ count
    answer[box] = missing;                        //@ write
    before = box;
    box = above[box];
  }
  return answer;                                  //@ end
}
`,
      },
    },
  ],
  wrong: [
    ...[
      ['Counts the cards and adds one', 'cards.length + 1'],
      ['Takes one more than the largest card', 'cards.reduce((a, b) => Math.max(a, b)) + 1'],
      ['Forgets the card of the box itself', 'first(cards.slice(1), 1)'],
      ['Takes the first gap after the smallest card', 'first(cards, cards.reduce((a, b) => Math.min(a, b)))'],
    ].map(([name, rule]) => ({
      name,
      js: `
function smallestMissing(above, card) {
  const below = above.map(() => []);
  above.forEach((p, i) => { if (p >= 0) below[p].push(i); });
  const first = (cards, x) => { const seen = new Set(cards); while (seen.has(x)) x++; return x; };
  return above.map((_, box) => {
    const all = [box];
    for (const v of all) for (const w of below[v]) all.push(w);
    const cards = all.map((v) => card[v]);
    return ${rule};
  });
}
`,
    })),
    {
      name: 'Looks only at the boxes around card 1',
      js: `
function smallestMissing(above, card) {
  const answer = above.map(() => 1), seen = new Set();
  let missing = 1;
  for (let box = card.indexOf(1); box >= 0; box = above[box]) {
    seen.add(card[box]);
    while (seen.has(missing)) missing++;
    answer[box] = missing;
  }
  return answer;
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting instead of looking', text: 'With three cards the answer is 4 only if they are exactly 1, 2 and 3. The numbers can have gaps, and they can be larger than the number of boxes. So you have to know which ones are there.', wrong: 'Counts the cards and adds one', shows: { above: [-1, 0, 0], card: [8, 1, 3] } },
    { title: 'Leaving out the side boxes', text: 'The way from card 1 to the outermost box only says which answers are not 1. The cards for it also come from the other boxes that lie in those on the way, in any depth.', wrong: 'Looks only at the boxes around card 1', shows: { above: [3, 0, 3, -1, 2], card: [6, 1, 3, 4, 2] } },
    { title: 'Opening the inner box again', text: 'On the way outwards the box you come from lies in the next one. Whoever goes into it again counts all its cards once more at each step, and the time grows with the square. So remember where you come from and leave it out.' },
    { title: 'Beginning at the smallest card', text: 'If card 1 is nowhere, somebody begins at card 2 and counts up from there. But then 1 itself is missing, in every box. There is nothing left to do.', wrong: 'Takes the first gap after the smallest card', shows: { above: [1, -1, 1], card: [2, 6, 3] } },
  ],
  questions: [
    { q: 'Why may the answer never go down on the way outwards?', a: 'Because a box holds all the cards of the one inside it. What was there stays there, so no smaller number can become a missing one. That is why counting on is enough, and why all the counting together takes at most n steps.' },
    { q: 'What if numbers could occur twice?', a: 'For the set that makes no difference. But if the 1 occurs in several boxes, the boxes with another answer no longer form a single way. Then you need to join sets, always the smaller into the larger one.' },
    { q: 'How would that work in general?', a: 'Each box keeps a set and its missing number. For the outer box take the largest set from inside, pour the others into it, take the largest of the missing numbers and count on from there. That takes O(n log n) steps together.' },
    { q: 'Is it allowed to leave out cards above n?', a: 'Yes. In n boxes there are n cards at most, so one of the numbers 1 to n + 1 is always missing. A card with a larger number can never fill that gap.' },
  ],
  related: ['different-colours-below-every-node', 'size-of-every-subtree', 'is-one-node-above-the-other'],
}
