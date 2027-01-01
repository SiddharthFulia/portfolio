const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const words = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : String(list[0]))
const name = (q) => 'ABCDEFGH'[q]
const silence = (set) => { let x = 0; while (set.has(x)) x++; return x }
const stretch = ([first, last]) => (first === last ? `place ${first} alone` : `places ${first} to ${last}`)
const called = (n) => (n === 1 ? 'card 0' : `cards 0 to ${n - 1}`)
// The rounds as a table, one column each, in the order asked. `turns` says when a round is worked out
function table(rounds, answer, tone = {}, turns) {
  const rows = [rounds.map((r) => r[0]), rounds.map((r) => r[1]), ...(turns ? [turns] : []), answer]
  const columns = (list = []) => list.flatMap((q) => rows.map((_, r) => [r, q]))
  return { rows, top: rounds.map((_, q) => name(q)), left: ['first', 'last', ...(turns ? ['turn'] : []), 'answer'], tone: { now: columns(tone.now), good: (tone.good ?? []).map((q) => [rows.length - 1, q]) } }
}
const byLast = (rounds) => range(0, rounds.length).sort((a, b) => rounds[a][1] - rounds[b][1])
const turnsOf = (order) => { const turns = []; order.forEach((q, i) => { turns[q] = i + 1 }); return turns }

export default {
  rank: 622,
  title: 'Smallest missing number in a range',
  known: ['mex (minimum excluded value)', 'offline queries'],
  also: ['range mex queries', 'smallest number not in a subarray', 'mex of a segment'],
  level: 'very hard',
  sections: ['range-queries'],
  tags: ['offline queries', 'segment tree', 'sorting', 'hash set'],
  topics: ['segment-trees', 'sorting'],
  about: 'Children stand in a row, each with a number on a card. For many stretches of the row: how far can they count from 0 without a gap?',

  task: [
    'Children stand in a row, and child `i` holds up a card with the number `cards[i]`. In a round only the children from place `first` to place `last` play, both included. The leader calls 0, then 1, then 2 and so on, and everybody with this card shouts. The round ends with the first number for which nobody shouts.',
    'The list `rounds` holds the pairs `[first, last]`. Return for each round the number at which it ends. All rounds are known before the first one begins, and nobody changes the card or the place.',
    'Several children may hold the same number. If nobody in the round has a 0, it ends at 0.',
  ],
  call: {
    name: 'firstSilence',
    takes: {
      cards: { type: 'int[]', label: 'Cards, from left to right', min: 0, max: 1000000000, least: 1, upTo: 50000, most: 7 },
      rounds: { type: 'int[][]', label: 'Rounds: [first, last]', min: 0, max: 49999, least: 1, upTo: 50000, most: 5 },
    },
    gives: 'int[]',
    valid({ cards, rounds }) {
      for (const r of rounds) {
        if (r.length !== 2) return 'Rounds: each one needs two places, the first and the last.'
        if (r[0] > r[1]) return `Rounds: ${r[0]} to ${r[1]} ends before it begins.`
        if (r[1] >= cards.length) return `Rounds: there is no place ${r[1]}. The last one is ${cards.length - 1}.`
      }
    },
  },
  examples: [
    { in: { cards: [1, 0, 3, 0, 2, 1, 4], rounds: [[3, 6], [0, 3], [4, 6], [1, 4]] }, out: [3, 2, 0, 1], why: 'In the first round the cards 0, 2, 1 and 4 play. 0, 1 and 2 are called and answered, for 3 nobody shouts. In the third round nobody has a 0.' },
    { in: { cards: [0, 0, 1], rounds: [[0, 2], [0, 1], [2, 2]] }, out: [2, 1, 0], why: 'With all three children 0 and 1 are there, so 2 is the first silence. The number of children has nothing to do with it.' },
  ],
  limits: [
    { is: '1 to 50,000 children', so: 'A round of 50,000 children can never get beyond the number 50,000.' },
    { is: '1 to 50,000 rounds', so: 'Collecting the cards anew for each round takes up to 2.5 billion steps.' },
    { is: 'Cards from 0 to 1,000,000,000', so: 'A card with a number larger than the row is long never decides anything and can be skipped.' },
  ],
  hints: [
    'For one round: put the cards into a set and count up. Which part of this work do you repeat when two rounds end with the same child?',
    'Look only at rounds that end at place 6. The 0 is held up at the places 1 and 3. Which of the two places tells you, for every `first`, whether a 0 plays along?',
    'So keep one place for each card number and take the rounds by their last child. Now you look for the smallest number whose place lies before `first`. How could you skip a thousand numbers at once?',
  ],
  asks: {
    views: { cards: { type: 'row', label: 'cards of the children' }, called: { type: 'row', label: 'the numbers that are called', index: false }, rounds: { type: 'grid', label: 'rounds, in the order of the list' } },
    *steps({ cards, rounds }) {
      const out = [3, 2, 0, 1], calls = range(0, 5)
      const draw = (say, q, calledTone, known, tone, blank) => ({ say, vars: {}, cards: { cells: cards, span: q === null ? {} : { round: rounds[q] }, tone }, called: { cells: calls.map((x) => (blank ? null : x)), tone: calledTone }, rounds: table(rounds, out.map((x, i) => (known.includes(i) ? x : null)), q === null ? { good: known } : { now: [q], good: known.includes(q) ? [q] : [] }) })
      yield draw('Seven children in a row, each with a number on a card. Four rounds are to be played, A to D.', null, {}, [], {}, true)
      yield draw('In round A the children from place 3 to place 6 play. They hold the cards 0, 2, 1 and 4.', 0, {}, [], { pair: [3, 4, 5, 6] }, true)
      yield draw('The leader calls 0, 1 and 2. Each time somebody shouts. In which order they stand does not matter.', 0, { good: [0, 1, 2] }, [], { good: [3, 4, 5] })
      yield draw('Then comes 3, and nobody shouts. Round A ends at 3.', 0, { good: [0, 1, 2], bad: [3] }, [0], { good: [3, 4, 5] })
      yield draw('There is a 3 in the row, at place 2. But this child does not play in round A, so it does not count.', 0, { good: [0, 1, 2], bad: [3] }, [0], { good: [3, 4, 5], bad: [2] })
      yield draw('In round C nobody holds a 0. So it is over with the first call, although 1 and 2 are there.', 2, { bad: [0] }, [0, 2], { gone: [4, 5, 6] })
      yield draw('Asked for is the number at the end of each round, in the order of the list.', null, {}, [0, 1, 2, 3], {}, true)
    },
  },
  cases: [
    { name: 'One child with a 0', in: { cards: [0], rounds: [[0, 0]] } },
    { name: 'One child without a 0', in: { cards: [1000000000], rounds: [[0, 0]] } },
    { name: 'Everybody has the same card', in: { cards: [0, 0, 0, 0], rounds: [[0, 3], [1, 2], [3, 3]] } },
    { name: 'All numbers in order', in: { cards: [0, 1, 2, 3, 4, 5, 6], rounds: [[0, 6], [0, 3], [1, 6], [6, 6]] } },
    { name: 'All numbers from high to low', in: { cards: [6, 5, 4, 3, 2, 1, 0], rounds: [[0, 6], [3, 6], [0, 5], [5, 6]] } },
    { name: 'A number leaves and comes back', in: { cards: [0, 1, 2, 0, 1, 2, 0], rounds: [[1, 3], [2, 4], [2, 5], [3, 6], [1, 2]] } },
    { name: 'Only the first child has the 0', in: { cards: [0, 1, 2, 3], rounds: [[0, 3], [1, 3], [0, 1]] } },
    { name: 'Eight numbers without a gap', in: { cards: [3, 7, 1, 5, 0, 6, 2, 4], rounds: [[0, 7], [1, 7], [0, 6]] } },
    { name: 'Rounds with the same last child', in: { cards: [2, 0, 1, 0, 3], rounds: [[4, 4], [0, 4], [2, 4], [1, 4], [3, 4]] } },
  ],
  large: [1000, 50000],
  random(r, size) {
    const n = size ?? r.int(1, 7), top = size === undefined ? r.pick([2, 3, 5]) : Math.max(3, Math.round(size / r.pick([5, 20])))
    return {
      cards: r.list(n, () => (r.chance(0.06) ? r.int(0, size === undefined ? 99 : 1000000000) : r.int(0, top))),
      rounds: r.list(size ?? r.int(1, 5), () => { const a = r.int(0, n - 1), b = r.int(0, n - 1); return [Math.min(a, b), Math.max(a, b)] }),
    }
  },
  // Two times 0, 1, 2 … in a row of their own order, and all rounds long: every one counts up to a third of n
  worst(n) {
    const third = Math.max(1, Math.floor(n / 3))
    return { cards: range(0, n).map((i) => (i * 7) % third), rounds: range(0, n).map((q) => [q % Math.max(1, Math.floor(n / 9)), n - 1 - (q % Math.max(1, Math.floor(n / 11)))]) }
  },

  approaches: [
    {
      id: 'collect-for-each-round',
      name: 'Collect the cards for each round',
      time: 'O(n · q)', space: 'O(n)',
      cost: 'q is the number of rounds. Each of them walks past all its children, up to n, and then counts up to at most n.',
      idea: ['For a round put all cards from `first` to `last` into a set. Then begin with 0 and count up as long as the number is in the set. The first one that is not there is the answer.'],
      right: 'The set holds exactly the numbers that somebody in this round can answer. Every number below the result was found in it, and the result itself was not, so it is the smallest one missing.',
      use: 'For a few rounds, or for short ones. Nothing is prepared, so cards may change between two rounds.',
      views: { cards: { type: 'row', label: 'cards of the children' }, set: { type: 'set', label: 'numbers in this round' }, rounds: { type: 'grid', label: 'rounds, in the order of the list' } },
      *steps({ cards, rounds }) {
        const answer = rounds.map(() => null)
        yield { at: 'begin', say: 'Looked for: the first number nobody can answer. Take one round after the other, as they stand in the list.', vars: {}, cards: { cells: cards }, set: { cells: [] }, rounds: table(rounds, answer) }
        for (const [q, [first, last]] of rounds.entries()) {
          const here = new Set(cards.slice(first, last + 1)), x = silence(here)
          answer[q] = x
          yield { at: 'collect', say: `Round ${name(q)}, ${stretch(rounds[q])}. ${first === last ? 'One card goes' : `${last - first + 1} cards go`} into the set${here.size < last - first + 1 ? ', equal ones only once' : ''}.`, vars: { first, last }, cards: { cells: cards, span: { round: [first, last] }, tone: { now: range(first, last + 1) } }, set: { cells: here }, rounds: table(rounds, answer.map((y, i) => (i === q ? null : y)), { now: [q] }) }
          yield { at: ['count', 'save'], say: `${x ? `Count up: ${words(range(0, x))} ${x === 1 ? 'is' : 'are'} there, ${x} is not.` : 'Count up: already 0 is not there.'} Round ${name(q)} ends at ${x}.`, vars: { first, last, x }, cards: { cells: cards, span: { round: [first, last] } }, set: { cells: here, tone: { good: range(0, x) } }, rounds: table(rounds, answer, { now: [q], good: [q] }) }
        }
        const looks = rounds.reduce((s, [a, b]) => s + b - a + 1, 0)
        yield { at: 'end', say: `${looks === 1 ? 'One card was' : `${looks} cards were`} collected for a row of ${cards.length}. Children who play in many rounds were asked again each time.`, vars: {}, cards: { cells: cards }, set: { cells: [] }, rounds: table(rounds, answer, { good: range(0, rounds.length) }) }
        return answer
      },
      code: {
        python: `
def first_silence(cards, rounds):
    answer = []                                  #@ begin
    for first, last in rounds:
        here = set(cards[first:last + 1])        #@ collect
        x = 0
        while x in here:                         #@ count
            x += 1
        answer.append(x)                         #@ save
    return answer                                #@ end
`,
        js: `
function firstSilence(cards, rounds) {
  const answer = [];                             //@ begin
  for (const [first, last] of rounds) {
    const here = new Set();
    for (let i = first; i <= last; i++) here.add(cards[i]);   //@ collect
    let x = 0;
    while (here.has(x)) x++;                     //@ count
    answer.push(x);                              //@ save
  }
  return answer;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] firstSilence(int[] cards, int[][] rounds) {
    int[] answer = new int[rounds.length];       //@ begin
    for (int q = 0; q < rounds.length; q++) {
      Set<Integer> here = new HashSet<>();
      for (int i = rounds[q][0]; i <= rounds[q][1]; i++) here.add(cards[i]);   //@ collect
      int x = 0;
      while (here.contains(x)) x++;              //@ count
      answer[q] = x;                             //@ save
    }
    return answer;                               //@ end
  }
}
`,
        cpp: `
#include <unordered_set>
#include <vector>
using namespace std;

vector<int> firstSilence(const vector<int>& cards, const vector<vector<int>>& rounds) {
  vector<int> answer;                            //@ begin
  for (const vector<int>& r : rounds) {
    unordered_set<int> here(cards.begin() + r[0], cards.begin() + r[1] + 1);   //@ collect
    int x = 0;
    while (here.count(x)) x++;                   //@ count
    answer.push_back(x);                         //@ save
  }
  return answer;                                 //@ end
}
`,
      },
    },
    {
      id: 'last-place-of-each-card',
      name: 'Note only the last place of each number',
      time: 'O(n + q log q + q · m)', space: 'O(n + q)',
      cost: 'm is the largest answer. One walk along the row and one sort of the rounds, and then each round looks at as many places as its answer is large. That can be up to n.',
      idea: [
        'Think of all rounds that end with the same child, and of the number 0, which was held up at the places 1 and 3. If a round reaches back to place 1, then place 3 plays as well. So the older place tells you nothing new: for each number **only its last place counts**.',
        'This place is always the last one up to now, so the rounds have to come sorted by their last child. That is allowed, because all of them are known. Walk along the row once, write down the place of each card over the old one, and when all children of a round are there, count up: a number plays if its place is not before `first`.',
      ],
      right: 'When a round is answered, the notes hold for each number its last place among the children 0 to `last`. If this place is `first` or later, the number plays. If it lies before `first`, every other place of the number lies even further to the left, so it does not play. One comparison settles a number.',
      use: 'When the answers stay small, for example because low cards are rare. It needs one list and no tree.',
      views: { cards: { type: 'row', label: 'cards of the children' }, place: { type: 'row', label: 'last place so far of the cards 0, 1, 2 …' }, rounds: { type: 'grid', label: 'rounds as asked, and whose turn it is' } },
      *steps({ cards, rounds }) {
        const n = cards.length, place = Array(n + 1).fill(null), answer = rounds.map(() => null), order = byLast(rounds), turns = turnsOf(order)
        const draw = (at, say, i, more = {}) => ({ at, say, vars: { i, ...more.vars }, cards: { cells: cards, span: more.round ? { round: more.round } : {}, tone: more.own ?? {} }, place: { cells: place, tone: more.tone ?? {} }, rounds: table(rounds, answer, more.look, turns) })
        yield draw('order', `Looked for: the smallest number that does not play. Take the rounds by their last child: ${words(order.map(name))}. Then the row is walked only once.`, null)
        let turn = 0
        for (let i = 0; i < n; i++) {
          const x = cards[i], old = place[x] ?? null
          if (x <= n) {
            place[x] = i
            yield draw('note', `Place ${i} holds card ${x}. ${old === null ? `Note ${i} as the last place of ${x}.` : `${x} was seen at ${old}, but ${i} is further to the right. The old place goes.`}`, i, { own: { now: [i], gone: range(i + 1, n) }, tone: { now: [x] } })
          } else yield draw('skip', `Place ${i} holds card ${x}. With ${n === 1 ? 'one child' : `${n} children`} nobody can count that far, so skip it.`, i, { own: { bad: [i], gone: range(i + 1, n) } })
          while (turn < order.length && rounds[order[turn]][1] === i) {
            const q = order[turn++], [first, last] = rounds[q]
            let y = 0
            while (place[y] !== null && place[y] >= first) y++
            answer[q] = y
            yield draw(['count', 'save'], `Round ${name(q)}, ${stretch([first, last])}. ${y ? `The last ${y === 1 ? 'place' : 'places'} of ${words(range(0, y))} ${y === 1 ? 'is' : 'are'} ${words(place.slice(0, y))}, not before ${first}. ` : ''}${place[y] === null ? `${y} was never seen` : `${y} was last at ${place[y]}, too far left`}: the answer is ${y}.`, i, { vars: { first, y }, round: [first, last], own: { gone: range(i + 1, n) }, tone: { good: range(0, y), bad: [y] }, look: { now: [q], good: [q] } })
          }
        }
        yield draw('end', 'The row was walked once, for all rounds together. The answers stand where their rounds stand in the list.', null, { look: { good: range(0, rounds.length) } })
        return answer
      },
      code: {
        python: `
def first_silence(cards, rounds):
    n = len(cards)
    order = sorted(range(len(rounds)), key=lambda q: rounds[q][1])   #@ order
    place = [-1] * (n + 1)
    answer = [0] * len(rounds)
    turn = 0
    for i, card in enumerate(cards):
        if card <= n:                            #@ skip
            place[card] = i                      #@ note
        while turn < len(order) and rounds[order[turn]][1] == i:
            first, y = rounds[order[turn]][0], 0
            while place[y] >= first:             #@ count
                y += 1
            answer[order[turn]] = y              #@ save
            turn += 1
    return answer                                #@ end
`,
        js: `
function firstSilence(cards, rounds) {
  const n = cards.length, order = rounds.map((_, q) => q);
  order.sort((a, b) => rounds[a][1] - rounds[b][1]);   //@ order
  const place = Array(n + 1).fill(-1), answer = Array(rounds.length).fill(0);
  let turn = 0;
  for (let i = 0; i < n; i++) {
    if (cards[i] <= n) {                         //@ skip
      place[cards[i]] = i;                       //@ note
    }
    while (turn < order.length && rounds[order[turn]][1] === i) {
      const first = rounds[order[turn]][0];
      let y = 0;
      while (place[y] >= first) y++;             //@ count
      answer[order[turn++]] = y;                 //@ save
    }
  }
  return answer;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] firstSilence(int[] cards, int[][] rounds) {
    int n = cards.length;
    Integer[] order = new Integer[rounds.length];
    for (int q = 0; q < order.length; q++) order[q] = q;
    Arrays.sort(order, Comparator.comparingInt(q -> rounds[q][1]));   //@ order
    int[] place = new int[n + 1], answer = new int[rounds.length];
    Arrays.fill(place, -1);
    int turn = 0;
    for (int i = 0; i < n; i++) {
      if (cards[i] <= n) {                       //@ skip
        place[cards[i]] = i;                     //@ note
      }
      while (turn < order.length && rounds[order[turn]][1] == i) {
        int first = rounds[order[turn]][0], y = 0;
        while (place[y] >= first) y++;           //@ count
        answer[order[turn++]] = y;               //@ save
      }
    }
    return answer;                               //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <vector>
using namespace std;

vector<int> firstSilence(const vector<int>& cards, const vector<vector<int>>& rounds) {
  int n = cards.size();
  vector<int> order(rounds.size()), answer(rounds.size()), place(n + 1, -1);
  iota(order.begin(), order.end(), 0);
  sort(order.begin(), order.end(), [&](int a, int b) {
    return rounds[a][1] < rounds[b][1];          //@ order
  });
  size_t turn = 0;
  for (int i = 0; i < n; i++) {
    if (cards[i] <= n) {                         //@ skip
      place[cards[i]] = i;                       //@ note
    }
    while (turn < order.size() && rounds[order[turn]][1] == i) {
      int first = rounds[order[turn]][0], y = 0;
      while (place[y] >= first) y++;             //@ count
      answer[order[turn++]] = y;                 //@ save
    }
  }
  return answer;                                 //@ end
}
`,
      },
    },
    {
      id: 'tree-of-last-places',
      name: 'A segment tree over the last places',
      time: 'O((n + q) log n)', space: 'O(n + q)',
      cost: 'For 50,000 children the tree has 16 levels. A new card changes at most one note on each level, and a round goes down one step on each level.',
      idea: [
        'Counting up asks one number after the other. To skip many at once, put a tree over the last places: every node stands for a group of numbers and holds the **leftmost** of their last places. If even this one is not before `first`, the whole group plays.',
        'Take the rounds by their last child as before. For an answer start at the top and look at the lower half of the numbers. If all of them play, the missing one is in the upper half. If not, it is in the lower half, and the upper one does not matter. Go on like this until a single number is left.',
      ],
      right: 'A node holds the smallest of the places below it, so it is `first` or more exactly if all numbers below it play. The walk down keeps one thing true: every number left of the current node plays, and somebody below it is missing. It is true at the top, because the tree has room for one number more than there are children. At the bottom it says that this number is the smallest one missing.',
      use: 'When answers can be large. If rounds come one at a time, keep a new version of the changed nodes for each child, and the same walk down works on the version of the last child.',
      views: { cards: { type: 'row', label: 'cards of the children' }, tree: { type: 'tree', label: 'leftmost of the last places, below: the card' }, rounds: { type: 'grid', label: 'rounds as asked, and whose turn it is' } },
      *steps({ cards, rounds }) {
        const n = cards.length, answer = rounds.map(() => null), order = byLast(rounds), turns = turnsOf(order)
        let size = 1
        while (size <= n) size *= 2
        const tree = Array(2 * size).fill(-1), low = (x) => { while (x < size) x *= 2; return x - size }, high = (x) => { while (x < size) x = 2 * x + 1; return x - size }
        const group = (x) => (low(x) === high(x) ? `Card ${low(x)}` : `Cards ${low(x)} to ${high(x)}`), notes = Object.fromEntries(range(0, size).map((x) => [size - 1 + x, String(x)]))
        const draw = (at, say, i, more = {}) => ({ at, say, vars: { i, ...more.vars }, cards: { cells: cards, span: more.round ? { round: more.round } : {}, tone: more.own ?? {} }, tree: { cells: tree.slice(1), notes, tone: Object.fromEntries(Object.entries(more.tone ?? {}).map(([k, list]) => [k, list.map((x) => x - 1)])) }, rounds: table(rounds, answer, more.look, turns) })
        const below = (x) => (x >= size ? [x] : [x, ...below(2 * x), ...below(2 * x + 1)])
        yield draw('order', 'Looked for: the smallest number that does not play. A node holds the leftmost last place in its group of cards, and -1 means that one of them was never seen.', null)
        let turn = 0
        for (let i = 0; i < n; i++) {
          const x = cards[i]
          if (x <= n) {
            const path = [size + x]
            tree[size + x] = i
            for (let at = (size + x) >> 1; at; at >>= 1) { const least = Math.min(tree[2 * at], tree[2 * at + 1]); if (tree[at] === least) break; tree[at] = least; path.push(at) }
            const top = path.at(-1)
            yield draw(path.length > 1 ? ['note', 'up'] : 'note', `Place ${i} holds card ${x}, so its last place is ${i}. ${path.length > 1 ? `Each node above takes the smaller of its two places, so the ${group(top).toLowerCase()} now have ${tree[top]}.` : `The group above it still has a smaller place, ${tree[top >> 1]}, so nothing changes there.`}`, i, { own: { now: [i], gone: range(i + 1, n) }, tone: { now: path } })
          } else yield draw('skip', `Place ${i} holds card ${x}. With ${n === 1 ? 'one child' : `${n} children`} nobody can count that far, so skip it.`, i, { own: { bad: [i], gone: range(i + 1, n) } })
          while (turn < order.length && rounds[order[turn]][1] === i) {
            const q = order[turn++], [first, last] = rounds[q], there = [], out = []
            let at = 1
            while (at < size) {
              const left = 2 * at, all = tree[left] >= first, one = left >= size
              const head = at === 1 ? `Round ${name(q)}, ${stretch([first, last])}. ` : ''
              if (all) there.push(...below(left)); else out.push(...below(left + 1))
              at = all ? left + 1 : left
              if (at >= size) answer[q] = at - size
              const fact = `${group(left)}: ${tree[left] < 0 ? (one ? 'never seen' : 'one was never seen') : `${one ? 'last place' : 'leftmost place'} ${tree[left]}, ${all ? 'not before' : 'before'} ${first}`}.`
              const next = one ? (all ? `It plays, so ${at - size} is missing.` : `So ${at - size} is missing.`) : all ? 'All of them play, go to the right.' : 'So one of them is missing, go to the left.'
              yield draw(['look', all ? 'right' : 'left', ...(one ? ['save'] : [])], `${head}${fact} ${next}`, i, { vars: { first }, round: [first, last], own: { gone: range(i + 1, n) }, tone: { good: there, gone: out, now: one ? [] : [at], bad: one ? [at] : [] }, look: { now: [q], good: one ? [q] : [] } })
            }
            if (size === 1) answer[q] = 0
          }
        }
        yield draw('end', `The row was walked once. Each round took ${Math.log2(size)} ${size === 2 ? 'step' : 'steps'} down the tree, however large its answer is.`, null, { look: { good: range(0, rounds.length) } })
        return answer
      },
      code: {
        python: `
def first_silence(cards, rounds):
    n, size = len(cards), 1
    while size <= n:
        size *= 2
    order = sorted(range(len(rounds)), key=lambda q: rounds[q][1])   #@ order
    tree = [-1] * (2 * size)
    answer = [0] * len(rounds)
    turn = 0
    for i, card in enumerate(cards):
        if card <= n:                            #@ skip
            at = size + card
            tree[at] = i                         #@ note
            while at > 1:
                at //= 2
                low = min(tree[2 * at], tree[2 * at + 1])
                if tree[at] == low:
                    break
                tree[at] = low                   #@ up
        while turn < len(order) and rounds[order[turn]][1] == i:
            first, at = rounds[order[turn]][0], 1
            while at < size:
                at *= 2                          #@ left
                if tree[at] >= first:            #@ look
                    at += 1                      #@ right
            answer[order[turn]] = at - size      #@ save
            turn += 1
    return answer                                #@ end
`,
        js: `
function firstSilence(cards, rounds) {
  const n = cards.length, order = rounds.map((_, q) => q);
  order.sort((a, b) => rounds[a][1] - rounds[b][1]);   //@ order
  let size = 1;
  while (size <= n) size *= 2;
  const tree = Array(2 * size).fill(-1), answer = Array(rounds.length).fill(0);
  let turn = 0;
  for (let i = 0; i < n; i++) {
    if (cards[i] <= n) {                         //@ skip
      let at = size + cards[i];
      tree[at] = i;                              //@ note
      while (at > 1) {
        at >>= 1;
        const low = Math.min(tree[2 * at], tree[2 * at + 1]);
        if (tree[at] === low) break;
        tree[at] = low;                          //@ up
      }
    }
    while (turn < order.length && rounds[order[turn]][1] === i) {
      const first = rounds[order[turn]][0];
      let at = 1;
      while (at < size) {
        at *= 2;                                 //@ left
        if (tree[at] >= first) {                 //@ look
          at++;                                  //@ right
        }
      }
      answer[order[turn++]] = at - size;         //@ save
    }
  }
  return answer;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] firstSilence(int[] cards, int[][] rounds) {
    int n = cards.length, size = 1;
    while (size <= n) size *= 2;
    Integer[] order = new Integer[rounds.length];
    for (int q = 0; q < order.length; q++) order[q] = q;
    Arrays.sort(order, Comparator.comparingInt(q -> rounds[q][1]));   //@ order
    int[] tree = new int[2 * size], answer = new int[rounds.length];
    Arrays.fill(tree, -1);
    int turn = 0;
    for (int i = 0; i < n; i++) {
      if (cards[i] <= n) {                       //@ skip
        int at = size + cards[i];
        tree[at] = i;                            //@ note
        while (at > 1) {
          at /= 2;
          int low = Math.min(tree[2 * at], tree[2 * at + 1]);
          if (tree[at] == low) break;
          tree[at] = low;                        //@ up
        }
      }
      while (turn < order.length && rounds[order[turn]][1] == i) {
        int first = rounds[order[turn]][0], at = 1;
        while (at < size) {
          at *= 2;                               //@ left
          if (tree[at] >= first) {               //@ look
            at++;                                //@ right
          }
        }
        answer[order[turn++]] = at - size;       //@ save
      }
    }
    return answer;                               //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <vector>
using namespace std;

vector<int> firstSilence(const vector<int>& cards, const vector<vector<int>>& rounds) {
  int n = cards.size(), size = 1;
  while (size <= n) size *= 2;
  vector<int> order(rounds.size()), answer(rounds.size()), tree(2 * size, -1);
  iota(order.begin(), order.end(), 0);
  sort(order.begin(), order.end(), [&](int a, int b) {
    return rounds[a][1] < rounds[b][1];          //@ order
  });
  size_t turn = 0;
  for (int i = 0; i < n; i++) {
    if (cards[i] <= n) {                         //@ skip
      int at = size + cards[i];
      tree[at] = i;                              //@ note
      while (at > 1) {
        at /= 2;
        int low = min(tree[2 * at], tree[2 * at + 1]);
        if (tree[at] == low) break;
        tree[at] = low;                          //@ up
      }
    }
    while (turn < order.size() && rounds[order[turn]][1] == i) {
      int first = rounds[order[turn]][0], at = 1;
      while (at < size) {
        at *= 2;                                 //@ left
        if (tree[at] >= first) {                 //@ look
          at++;                                  //@ right
        }
      }
      answer[order[turn++]] = at - size;         //@ save
    }
  }
  return answer;                                 //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts how many different numbers play',
      js: `
function firstSilence(cards, rounds) {
  return rounds.map(([first, last]) => new Set(cards.slice(first, last + 1)).size);
}
`,
    },
    {
      name: 'Lets everybody up to the last child play, not only from `first` on',
      js: `
function firstSilence(cards, rounds) {
  return rounds.map(([, last]) => {
    const here = new Set(cards.slice(0, last + 1));
    let x = 0;
    while (here.has(x)) x++;
    return x;
  });
}
`,
    },
    {
      name: 'Begins to count at the smallest card of the round',
      js: `
function firstSilence(cards, rounds) {
  return rounds.map(([first, last]) => {
    const here = new Set(cards.slice(first, last + 1));
    let x = Math.min(...here);
    while (here.has(x)) x++;
    return x;
  });
}
`,
    },
    {
      name: 'Sends the first child of each round home',
      js: `
function firstSilence(cards, rounds) {
  const place = [], byEnd = rounds.map((r, q) => [r[1], r[0], q]).sort((a, b) => a[0] - b[0]), answer = [];
  let i = 0;
  for (const [last, first, q] of byEnd) {
    for (; i <= last; i++) place[cards[i]] = i;
    let x = 0;
    while (place[x] > first) x++;
    answer[q] = x;
  }
  return answer;
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking the number of different cards', text: 'Four different numbers do not have to be 0, 1, 2 and 3. As soon as one of the low numbers is missing, the count says too much.', wrong: 'Counts how many different numbers play', shows: { cards: [0, 5], rounds: [[0, 1]] } },
    { title: 'Forgetting the children before the round', text: 'The notes know every card since place 0. That a number was seen is not enough: its last place has to be `first` or later, otherwise the child stands outside.', wrong: 'Lets everybody up to the last child play, not only from `first` on', shows: { cards: [0, 1], rounds: [[1, 1]] } },
    { title: 'Being too strict at the left end', text: 'The child at place `first` plays along. So the test is `place >= first`, and with `>` its card gets lost whenever nobody further right holds the same number.', wrong: 'Sends the first child of each round home', shows: { cards: [0, 1], rounds: [[0, 1]] } },
    { title: 'Beginning with the smallest card', text: 'The leader always calls 0 first. If the smallest card is a 3, the round is over at once and does not begin at 3.', wrong: 'Begins to count at the smallest card of the round', shows: { cards: [3, 4], rounds: [[0, 1]] } },
    { title: 'A list as long as the largest card', text: 'Cards go up to a billion. Numbers above n can never be reached, because n children answer at most the numbers 0 to n - 1. Skip them, and lists with n + 1 places are enough.' },
  ],
  questions: [
    { q: 'What does mex mean?', a: 'It is short for minimum excluded value: the smallest whole number from 0 upwards that does not occur in a group of numbers. In the theory of games it gives every position a number out of the numbers of the positions one move away.' },
    { q: 'Why is one place for each number enough?', a: 'Because the rounds are sorted by their last child. All children seen so far stand left of that end, so a number plays exactly if its last place is not before `first`. Without the sorting there could be a place beyond the end, and one note would not do.' },
    { q: 'Could the counters of a moving window do it too?', a: 'Yes. Move one window from round to round and count each number in it. To find the smallest number with the counter 0, cut the numbers into blocks of √n and note how many of each block are there. That takes about (n + q) · √n steps.' },
    { q: 'What if the rounds come one at a time?', a: 'Then they cannot be sorted. Keep every version of the tree: a new card changes one node on each level, so copy only those and let them share the rest with the version before. A round then walks down the version of its last child.' },
    { q: 'What if a child changes the card in between?', a: 'Then the last place up to some child is no longer one number that only grows. The window from above still works when changes are treated as a third thing that moves, with blocks of a different size, but it gets a good deal slower.' },
  ],
  related: ['different-values-in-a-range', 'smallest-missing-positive-number'],
}
