const listed = (xs, last = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}`)
const books = (k) => `${k} ${k === 1 ? 'book' : 'books'}`
const turnsSay = (k) => `${k} ${k === 1 ? 'turn' : 'turns'}`
const placeBySize = (sizes) => { const order = [...sizes].sort((a, b) => a - b); return sizes.map((s) => order.indexOf(s) + 1) }
const turn = (pile, k) => [...pile.slice(0, k).reverse(), ...pile.slice(k)]
const isWrong = (pile, i) => Math.abs(pile[i] - (pile[i + 1] ?? pile.length + 1)) !== 1
const wrongIn = (pile) => pile.map((_, i) => i).filter((i) => isWrong(pile, i))
// The large tests name the books by their place in size. These are their sizes:
const SIZES = [1, 15, 16, 18, 20, 21, 23, 24, 26, 27, 30, 31, 1000]
const real = (places) => ({ sizes: places.map((p) => SIZES[p - 1]) })
const PILE = { type: 'row', label: 'by size, then the table. Red: a wrong pair', bars: true }

export default {
  rank: 18026,
  title: 'Fewest turns of the top until the pile is in order',
  known: ['pancake sorting', 'iterative deepening'],
  also: ['pancake problem', 'prefix reversal', 'ida star', 'gap heuristic', 'burnt pancakes'],
  level: 'very hard',
  sections: ['sorting', 'graph-search'],
  parts: { backtracking: 'permutations', sorting: 'swaps-and-flips', 'graph-search': 'states-as-points' },
  tags: ['backtracking', 'sorting', 'breadth-first search', 'recursion'],
  topics: ['sorting', 'graph-traversal'],
  about: 'Turn a packet of books from the top upside down, again and again, until the pile is in order. Which row of turns is the shortest?',

  task: [
    'Books of different sizes lie in a pile. In one turn you take some of them from the top, as one packet, and put the packet back upside down. So its lowest book comes to the top.',
    'In the end the smallest book should lie on top, the next larger one below it, and so on down to the largest.',
    '`sizes` holds the sizes from top to bottom. Return a shortest row of turns that puts the pile in order. Each turn is given by the number of books in the packet. If several rows are equally short, any of them will do. A pile that is in order needs none, so return an empty list.',
  ],
  call: {
    name: 'fewestTurns',
    takes: { sizes: { type: 'int[]', label: 'Sizes, from the top', min: 1, max: 1000, least: 1, upTo: 13, most: 9 } },
    gives: 'int[]',
    valid: ({ sizes }) => (new Set(sizes).size < sizes.length ? 'No two books may have the same size.' : undefined),
  },
  same: (got, want, { sizes }) => {
    if (!Array.isArray(got) || got.length !== want.length || got.some((k) => !Number.isInteger(k) || k < 1 || k > sizes.length)) return false
    const end = got.reduce(turn, sizes)
    return end.every((s, i) => !i || end[i - 1] < s)
  },
  examples: [
    { in: { sizes: [21, 24, 18, 32, 29] }, out: [2, 4, 5, 4], why: 'The pile becomes 24 21 18 32 29, then 32 18 21 24 29, then 29 24 21 18 32, then 18 21 24 29 32. Three turns are not enough, and bringing down the largest book each time takes six.' },
    { in: { sizes: [30, 26, 14] }, out: [3], why: 'The whole pile is upside down, so turn all of it.' },
    { in: { sizes: [11, 19] }, out: [], why: 'The smaller book lies on top already.' },
  ],
  limits: [
    { is: '1 to 13 books', so: 'They can lie in 6,227,020,800 orders. You can neither walk through them nor remember which ones you have seen.' },
    { is: 'Sizes from 1 to 1,000, all different', so: 'Two books belong together if no other size lies between them, even if one is 31 and the other 1,000.' },
  ],
  hints: [
    'Look only at neighbours in the pile. In the finished pile, every book lies on the one that is next larger. How many pairs of neighbours does one turn change?',
    'A turn changes a single pair: the last book that is turned and the one below it. So if 5 pairs are wrong, at least 5 turns are needed. Do not forget the lowest book and the table.',
    'Allow only as many turns as there are wrong pairs, and search all rows of that length. If none works, allow one more. Where more pairs are wrong than turns are left, you need not go on.',
  ],
  asks: {
    views: { pile: { type: 'row', label: 'the pile, top book first', bars: true } },
    *steps({ sizes }) {
      const colours = (now, tone = {}) => ({ pile: { cells: now, tone } }), rows = [sizes, turn(sizes, 2)]
      yield { say: `Five books, from top to bottom ${listed(sizes)}. In the end 18 should lie on top and 32 at the bottom.`, ...colours(sizes) }
      yield { say: 'One turn: take the two books on top as a packet and put it back upside down. 24 is on top now.', ...colours(rows[1], { now: [0, 1] }) }
      yield { say: 'Two books cannot change places inside the pile. Every packet begins at the top.', ...colours(rows[1], { bad: [2, 3] }) }
      const second = turn(rows[1], 4), third = turn(second, 5)
      yield { say: 'The second turn takes 4 books.', ...colours(second, { now: [0, 1, 2, 3] }) }
      yield { say: 'The third one takes all 5.', ...colours(third, { now: [0, 1, 2, 3, 4] }) }
      yield { say: 'And the last one 4 again. The pile is in order after 4 turns, and no row is shorter. Return 2, 4, 5, 4.', ...colours(turn(third, 4), { good: [0, 1, 2, 3, 4] }) }
    },
  },
  hidden: [
    { name: 'A single book', in: { sizes: [500] }, breaks: 'Turning something anyway, or looking for a pair in a pile of one. The answer is the empty list.' },
    { name: 'Two books, upside down', in: { sizes: [1000, 1] }, breaks: 'Stopping when all neighbours fit together. They do here, but the large book lies on top.', catches: ['Stops when all neighbours fit'] },
    { name: 'Four books, upside down', in: { sizes: [52, 47, 33, 20] }, breaks: 'The same with four. No pair in the pile is wrong, only the lowest book does not belong on the table.', catches: ['Stops when all neighbours fit'] },
    { name: 'Sizes with gaps', in: { sizes: [7, 8, 10, 9, 400] }, breaks: 'Comparing the sizes instead of their order. 10 and 400 are next to each other in size, but 7 and 9 are not.', catches: ['Takes sizes for places'] },
    { name: 'The bound is not enough', in: { sizes: [60, 110, 30, 45, 95, 80] }, breaks: 'Allowing only turns that mend a pair. Here every shortest row has a turn that mends nothing.', catches: ['Allows only turns that mend a pair'] },
    { name: 'A waste that pays', in: { sizes: [40, 55, 9, 12, 31, 28] }, breaks: 'Wasting a turn only when nothing can be mended. One turn mends a pair at once, but every shortest row begins with another one.', catches: ['Wastes a turn only when no pair can be mended'] },
    { name: 'Nine books, 7 turns', make: () => real([8, 9, 2, 1, 4, 3, 6, 7, 5]), breaks: 'The rule that a turn may never leave more wrong pairs than before. It costs nothing for any pile of up to eight books, but here it costs an eighth turn.', catches: ['Never makes one more pair wrong'], near: ['wave-by-wave'] },
    { name: 'Nine books, 8 turns', make: () => real([1, 9, 7, 8, 5, 6, 3, 2, 4]), breaks: 'The same rule. Of 362,880 orders of nine books there are only three for which it fails, and this is another one of them.', catches: ['Never makes one more pair wrong', 'Brings the largest down each time'], near: ['wave-by-wave'] },
    { name: 'Thirteen books, nearly in order', make: () => real([5, 1, 2, 3, 4, 9, 10, 11, 12, 13, 8, 7, 6]),  breaks: 'Calling it far from done because most books are not in their place. But only 4 pairs are wrong, and a few turns mend them all.', catches: ['Counts books in the wrong place'] },
    { name: 'Twelve books, one more wrong pair', make: () => real([3, 5, 10, 4, 1, 7, 6, 9, 8, 12, 11, 2]), breaks: 'Turning only where the number of wrong pairs does not rise. 11 turns are enough, but with that rule it takes 12.', catches: ['wave-by-wave', 'Never makes one more pair wrong'] },
    { name: 'Twelve books, 13 turns', make: () => real([6, 3, 4, 1, 5, 2, 7, 9, 11, 10, 12, 8]), breaks: 'Remembering every order that came up. Twelve books have 479 million orders, and this pile is 13 turns away from the right one.', catches: ['wave-by-wave'] },
    { name: 'Thirteen books, two and two', make: () => real([1, 3, 2, 5, 4, 7, 6, 9, 8, 11, 10, 13, 12]), breaks: 'Searching rows of 13 turns without a bound, each with 12 choices. Only 7 pairs are wrong, and all limits from 7 to 12 fail before 13 works.', catches: ['wave-by-wave', 'Allows only turns that mend a pair'] },
    { name: 'Thirteen books, one left over', make: () => real([1, 4, 3, 6, 5, 8, 7, 10, 9, 12, 11, 13, 2]), breaks: 'Being lucky. For every limit that is too small the whole search has to fail, in whatever order the turns are tried.', catches: ['wave-by-wave'] },
    { name: 'Thirteen books by chance', size: 13, make: 'random', breaks: 'Bringing the largest book down each time, which takes up to two turns for each book.', catches: ['wave-by-wave', 'Brings the largest down each time'] },
  ],
  random: (r, n = r.int(1, 6)) => ({ sizes: r.shuffle(Array.from({ length: n }, (_, i) => 3 * i + r.int(1, 3))) }),

  approaches: [
    {
      id: 'wave-by-wave',
      name: 'All orders, wave by wave',
      time: 'O(n! · n²)', space: 'O(n! · n)',
      cost: 'In the worst case nearly every order of the books comes up, and each is turned in n - 1 ways. Nine books have 362,880 orders, which is fine. Twelve have 479 million, far too many to remember.',
      idea: [
        'Every order of the books is a place, and a turn leads from one place to another. Wanted is the shortest way from the pile to the order in which all sizes rise.',
        'So walk in waves: first all orders that one turn reaches, then those that need two, and so on. Remember each order that came up, so that none is looked at twice, and with which turn it was reached.',
        'When the right order comes up, walk back. A turn undoes itself, so turning the same number of books again leads to the order before.',
      ],
      right: 'A wave is finished before the next one begins. So every order is found with the fewest turns that lead to it, and the turn noted for it is the last one of such a shortest row.',
      use: 'For up to nine books, or when you want to know the fewest turns for all orders at once.',
      views: { pile: { type: 'row', label: 'an order of the books, by place in size', bars: true }, waves: { type: 'map', label: 'turns, and orders that need so many' } },
      *steps({ sizes }) {
        const start = placeBySize(sizes), n = sizes.length, goal = start.map((_, i) => i + 1).join()
        const came = new Map([[start.join(), 0]])
        let wave = [start]
        const waves = [[0, 1]], view = (pile, tone = {}, now = []) => ({ pile: { cells: pile, tone }, waves: { pairs: waves.map((w) => [...w]), tone: { now } } })
        yield { at: 'start', say: n === 1 ? 'A single book is always in order.' : `By size these are the books ${listed(start)}. This is the only order that needs no turn.`, vars: {}, ...view(start) }
        while (!came.has(goal)) {
          const next = []
          for (const pile of wave) for (let k = 2; k <= n; k++) { const turned = turn(pile, k); if (!came.has(turned.join())) { came.set(turned.join(), k); next.push(turned) } }
          waves.push([waves.length, next.length])
          const done = came.has(goal)
          yield { at: ['next', 'fresh'], say: `${next.length} new ${next.length === 1 ? 'order needs' : 'orders need'} ${turnsSay(waves.length - 1)}${done ? ', and the right one is among them.' : `, such as ${next[0].join(' ')}.`}`, vars: {}, ...view(done ? goal.split(',').map(Number) : next[0], done ? { good: start.map((_, i) => i) } : {}, [waves.length - 1]) }
          wave = next
        }
        const turns = []
        let pile = goal.split(',').map(Number)
        while (pile.join() !== start.join()) {
          const k = came.get(pile.join())
          pile = turn(pile, k)
          turns.unshift(k)
          yield { at: 'back', say: `Walk back: the ${turns.length === 1 ? 'last' : 'one before'} was a turn of ${k}. Before it, the pile was ${pile.join(' ')}.`, vars: {}, ...view(pile, { now: Array.from({ length: k }, (_, i) => i) }, [waves.length - 1 - turns.length]) }
        }
        yield { at: 'end', say: turns.length ? `That is the pile from the beginning. Return ${turns.join(', ')}.` : 'The pile is in order already, so return an empty list.', vars: {}, ...view(start) }
        return turns
      },
      code: {
        python: `
from collections import deque


def turn(pile, k):
    return pile[:k][::-1] + pile[k:]


def fewest_turns(sizes):
    order = sorted(sizes)
    start = "".join("abcdefghijklm"[order.index(size)] for size in sizes)   #@ start
    goal = "".join(sorted(start))
    came = {start: 0}              # the last turn that led to an order
    wave = deque([start])
    while goal not in came:
        pile = wave.popleft()                             #@ next
        for k in range(2, len(pile) + 1):
            turned = turn(pile, k)
            if turned not in came:
                came[turned] = k                          #@ fresh
                wave.append(turned)

    turns = []
    pile = goal
    while pile != start:
        turns.append(came[pile])                          #@ back
        pile = turn(pile, came[pile])
    return turns[::-1]                                    #@ end
`,
        js: `
function turn(pile, k) {
  return [...pile.slice(0, k)].reverse().join('') + pile.slice(k);
}

function fewestTurns(sizes) {
  const order = [...sizes].sort((a, b) => a - b);
  const start = sizes.map((size) => 'abcdefghijklm'[order.indexOf(size)]).join('');   //@ start
  const goal = [...start].sort().join('');
  const came = new Map([[start, 0]]);   // the last turn that led to an order
  const wave = [start];
  for (let i = 0; !came.has(goal); i++) {
    const pile = wave[i];                                 //@ next
    for (let k = 2; k <= pile.length; k++) {
      const turned = turn(pile, k);
      if (came.has(turned)) continue;
      came.set(turned, k);                                //@ fresh
      wave.push(turned);
    }
  }

  const turns = [];
  let pile = goal;
  while (pile !== start) {
    turns.push(came.get(pile));                           //@ back
    pile = turn(pile, came.get(pile));
  }
  return turns.reverse();                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static String turn(String pile, int k) {
    return new StringBuilder(pile.substring(0, k)).reverse() + pile.substring(k);
  }

  static int[] fewestTurns(int[] sizes) {
    int[] order = sizes.clone();
    Arrays.sort(order);
    StringBuilder letters = new StringBuilder();
    for (int size : sizes) letters.append((char) ('a' + Arrays.binarySearch(order, size)));
    String start = letters.toString();                    //@ start
    String goal = "abcdefghijklm".substring(0, sizes.length);
    Map<String, Integer> came = new HashMap<>();   // the last turn that led to an order
    came.put(start, 0);
    Deque<String> wave = new ArrayDeque<>(List.of(start));
    while (!came.containsKey(goal)) {
      String pile = wave.poll();                          //@ next
      for (int k = 2; k <= pile.length(); k++) {
        String turned = turn(pile, k);
        if (came.containsKey(turned)) continue;
        came.put(turned, k);                              //@ fresh
        wave.add(turned);
      }
    }

    LinkedList<Integer> turns = new LinkedList<>();
    String pile = goal;
    while (!pile.equals(start)) {
      turns.addFirst(came.get(pile));                     //@ back
      pile = turn(pile, came.get(pile));
    }
    return turns.stream().mapToInt(k -> k).toArray();     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <queue>
#include <string>
#include <unordered_map>
#include <vector>
using namespace std;

string turned(string pile, int k) {
  reverse(pile.begin(), pile.begin() + k);
  return pile;
}

vector<int> fewestTurns(const vector<int>& sizes) {
  vector<int> order = sizes;
  sort(order.begin(), order.end());
  string start;
  for (int size : sizes) {
    start += 'a' + (lower_bound(order.begin(), order.end(), size) - order.begin());   //@ start
  }
  string goal = start;
  sort(goal.begin(), goal.end());
  unordered_map<string, int> came{{start, 0}};   // the last turn that led to an order
  queue<string> wave({start});
  while (!came.count(goal)) {
    string pile = wave.front();                           //@ next
    wave.pop();
    for (int k = 2; k <= (int)pile.size(); k++) {
      string after = turned(pile, k);
      if (!came.emplace(after, k).second) continue;
      wave.push(after);                                   //@ fresh
    }
  }

  vector<int> turns;
  string pile = goal;
  while (pile != start) {
    int k = came[pile];
    turns.push_back(k);                                   //@ back
    pile = turned(pile, k);
  }
  reverse(turns.begin(), turns.end());
  return turns;                                           //@ end
}
`,
      },
    },
    {
      id: 'count-the-wrong-pairs',
      name: 'As many turns as wrong pairs, then one more',
      time: 'O(n · 2ᵈ · (d · n)ʷ)', space: 'O(n + d)',
      cost: 'For d turns, of which w mend no pair. From one pile at most two turns mend a pair, all others use up spare turns. Of all piles that were tried, the one with the most work needs 163,001 piles to be looked at, for 13 books and 13 turns.',
      idea: [
        'Number the books by size, and let the table be the next larger number. In the finished pile every number lies on its next one. Look at each place where that is not so and call it a wrong pair: two neighbours whose numbers do not differ by exactly 1.',
        'A turn puts a packet upside down. Inside it the same books stay next to each other. Only one pair changes, the lowest book of the packet and the one below it. So one turn mends one pair at most, and with 5 wrong pairs it takes 5 turns or more.',
        'So allow as many turns as there are wrong pairs, and go in depth. Before each turn count what would be wrong after it. If that is more than the turns that would be left, this branch can never come to an end in time, and nobody has to walk into it. If all branches fail, allow one turn more and begin again.',
      ],
      right: 'A branch is cut only if more pairs are wrong than turns are left, and since each turn mends one pair at most, it could not have been finished. So for each limit every row that works is still there. The limits grow by one, so the first row that is found is a shortest one. And when no pair is wrong, the lowest book fits to the table, so it is the largest, the next one lies on it, and so on up to the top: the pile is in order.',
      use: 'When all states together are far too many to remember, but you can tell quickly how many steps are needed at least. The better this number, the less is searched.',
      views: { pile: PILE, turns: { type: 'row', label: 'turns so far' } },
      *steps({ sizes }) {
        const n = sizes.length, start = placeBySize(sizes), first = wrongIn(start).length, events = []
        const turns = []
        const search = (pile, left) => {
          if (!wrongIn(pile).length) return true
          const fits = []
          for (let k = 2; k <= n; k++) if (wrongIn(turn(pile, k)).length < left) fits.push(k)
          for (const [i, k] of fits.entries()) {
            const turned = turn(pile, k)
            turns.push(k)
            events.push({ pile: turned, k, left: left - 1, turns: [...turns], choice: fits.length, first: !i })
            if (search(turned, left - 1)) return true
            turns.pop()
          }
          events.push({ stuck: true, pile, left, turns: [...turns], choice: fits.length })
          return false
        }
        const view = (pile, done, k = 0) => ({ pile: { cells: [...pile, n + 1], tone: { bad: wrongIn(pile), good: k && !isWrong(pile, k - 1) ? [k - 1, k].filter((i) => i === n || !isWrong(pile, i)) : [] } }, turns: { cells: done } })
        yield { at: ['rank', 'count'], say: `${n > 1 ? `By size these are the books ${listed(start)}` : 'One book'}, and the table is number ${n + 1}. ${first ? `${first} ${first === 1 ? 'pair is' : 'pairs are'} wrong, so it takes at least ${turnsSay(first)}.` : 'No pair is wrong.'}`, vars: { wrong: first }, ...view(start, []) }
        let limit = first
        for (;; limit++) {
          events.push({ limit })
          if (search(start, limit)) break
        }
        let shown = 0
        for (const [i, e] of events.entries()) {
          const end = i === events.length - 1
          if (shown > 34 && !end && !e.limit) continue
          if (e.limit === 0) continue
          shown++
          if (e.limit) yield { at: 'limit', say: `${e.limit > first ? `No row of ${turnsSay(e.limit - 1)} works. ` : ''}Allow ${turnsSay(e.limit)}.`, vars: { limit: e.limit }, ...view(start, []) }
          else if (e.stuck) yield { at: e.choice ? 'stuck' : ['bound', 'stuck'], say: e.choice ? `${e.choice === 1 ? 'The only choice has' : `All ${e.choice} choices have`} failed. ${e.turns.length ? 'Go back.' : 'Nothing is left to try.'}` : `${turnsSay(e.left)} left, and whatever is turned, at least ${e.left} ${e.left === 1 ? 'pair stays' : 'pairs stay'} wrong after it. ${e.turns.length ? 'Cut, and go back.' : 'Cut.'}`, vars: {}, ...view(e.pile, e.turns) }
          else { const wrong = wrongIn(e.pile).length; yield { at: ['bound', 'turn'], say: `${e.first ? `${e.choice} of ${n - 1} turns ${e.choice === 1 ? 'leaves' : 'leave'} few enough wrong pairs. Turn` : 'Next, turn'} ${e.k}. ${wrong ? `${wrong} ${wrong === 1 ? 'pair is' : 'pairs are'} wrong, ${turnsSay(e.left)} left.` : 'No pair is wrong any more.'}`, vars: {}, ...view(e.pile, e.turns, e.k) } }
        }
        yield { at: 'end', say: turns.length ? `The pile is in order after ${turnsSay(turns.length)}. Return ${turns.join(', ')}.` : 'Nothing has to be turned. Return an empty list.', vars: {}, pile: { cells: [...start.map((_, i) => i + 1), n + 1], tone: { good: start.map((_, i) => i) } }, turns: { cells: turns } }
        return turns
      },
      code: {
        python: `
def fewest_turns(sizes):
    n = len(sizes)
    order = sorted(sizes)
    pile = [order.index(size) + 1 for size in sizes] + [n + 1]   #@ rank

    def is_wrong(upper, lower):
        return abs(upper - lower) != 1

    turns = []

    def search(left, wrong):
        if wrong == 0:
            return True
        for k in range(2, n + 1):
            after = wrong - is_wrong(pile[k - 1], pile[k]) + is_wrong(pile[0], pile[k])   #@ bound
            if after > left - 1:
                continue
            pile[:k] = pile[:k][::-1]
            turns.append(k)                               #@ turn
            if search(left - 1, after):
                return True
            turns.pop()
            pile[:k] = pile[:k][::-1]
        return False                                      #@ stuck

    wrong = sum(is_wrong(pile[i], pile[i + 1]) for i in range(n))   #@ count
    limit = wrong                                         #@ limit
    while not search(limit, wrong):
        limit += 1                                        #@ limit
    return turns                                          #@ end
`,
        js: `
function fewestTurns(sizes) {
  const n = sizes.length;
  const order = [...sizes].sort((a, b) => a - b);
  const pile = [...sizes.map((size) => order.indexOf(size) + 1), n + 1];   //@ rank
  const isWrong = (upper, lower) => (Math.abs(upper - lower) !== 1 ? 1 : 0);
  const turns = [];

  function turn(k) {
    for (let i = 0, j = k - 1; i < j; i++, j--) {
      const book = pile[i];
      pile[i] = pile[j];
      pile[j] = book;
    }
  }

  function search(left, wrong) {
    if (wrong === 0) return true;
    for (let k = 2; k <= n; k++) {
      const after = wrong - isWrong(pile[k - 1], pile[k]) + isWrong(pile[0], pile[k]);   //@ bound
      if (after > left - 1) continue;
      turn(k);
      turns.push(k);                                      //@ turn
      if (search(left - 1, after)) return true;
      turns.pop();
      turn(k);
    }
    return false;                                         //@ stuck
  }

  let wrong = 0;
  for (let i = 0; i < n; i++) wrong += isWrong(pile[i], pile[i + 1]);   //@ count
  let limit = wrong;                                      //@ limit
  while (!search(limit, wrong)) limit++;                  //@ limit
  return turns;                                           //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int n;
  static int[] pile;
  static ArrayDeque<Integer> turns;

  static int isWrong(int upper, int lower) {
    return Math.abs(upper - lower) != 1 ? 1 : 0;
  }

  static void turn(int k) {
    for (int i = 0, j = k - 1; i < j; i++, j--) {
      int book = pile[i];
      pile[i] = pile[j];
      pile[j] = book;
    }
  }

  static boolean search(int left, int wrong) {
    if (wrong == 0) return true;
    for (int k = 2; k <= n; k++) {
      int after = wrong - isWrong(pile[k - 1], pile[k]) + isWrong(pile[0], pile[k]);   //@ bound
      if (after > left - 1) continue;
      turn(k);
      turns.addLast(k);                                   //@ turn
      if (search(left - 1, after)) return true;
      turns.removeLast();
      turn(k);
    }
    return false;                                         //@ stuck
  }

  static int[] fewestTurns(int[] sizes) {
    n = sizes.length;
    int[] order = sizes.clone();
    Arrays.sort(order);
    pile = new int[n + 1];
    for (int i = 0; i < n; i++) pile[i] = Arrays.binarySearch(order, sizes[i]) + 1;
    pile[n] = n + 1;                                      //@ rank
    turns = new ArrayDeque<>();

    int wrong = 0;
    for (int i = 0; i < n; i++) wrong += isWrong(pile[i], pile[i + 1]);   //@ count
    int limit = wrong;                                    //@ limit
    while (!search(limit, wrong)) limit++;                //@ limit
    return turns.stream().mapToInt(k -> k).toArray();     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <cstdlib>
#include <vector>
using namespace std;

vector<int> pile, turns;

int isWrong(int upper, int lower) {
  return abs(upper - lower) != 1 ? 1 : 0;
}

bool search(int left, int wrong) {
  if (wrong == 0) return true;
  for (int k = 2; k < (int)pile.size(); k++) {
    int after = wrong - isWrong(pile[k - 1], pile[k]) + isWrong(pile[0], pile[k]);   //@ bound
    if (after > left - 1) continue;
    reverse(pile.begin(), pile.begin() + k);
    turns.push_back(k);                                   //@ turn
    if (search(left - 1, after)) return true;
    turns.pop_back();
    reverse(pile.begin(), pile.begin() + k);
  }
  return false;                                           //@ stuck
}

vector<int> fewestTurns(const vector<int>& sizes) {
  int n = sizes.size();
  vector<int> order = sizes;
  sort(order.begin(), order.end());
  pile.clear();
  turns.clear();
  for (int size : sizes) {
    pile.push_back(lower_bound(order.begin(), order.end(), size) - order.begin() + 1);
  }
  pile.push_back(n + 1);                                  //@ rank

  int wrong = 0;
  for (int i = 0; i < n; i++) wrong += isWrong(pile[i], pile[i + 1]);   //@ count
  int limit = wrong;                                      //@ limit
  while (!search(limit, wrong)) limit++;                  //@ limit
  return turns;                                           //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Brings the largest down each time',
      js: `
function fewestTurns(sizes) {
  const pile = [...sizes], turns = [];
  const turn = (k) => {
    if (k < 2) return;
    pile.splice(0, k, ...pile.slice(0, k).reverse());
    turns.push(k);
  };
  for (let end = pile.length; end > 1; end--) {
    const at = pile.indexOf(Math.max(...pile.slice(0, end)));
    if (at === end - 1) continue;
    turn(at + 1);
    turn(end);
  }
  return turns;
}
`,
    },
    ...[
      ['Allows only turns that mend a pair', { cut: 'after > left - 1 || after >= wrong' }],
      ['Wastes a turn only when no pair can be mended', { cut: 'after > left - 1 || (mends && after >= wrong)', mends: true }],
      ['Stops when all neighbours fit', { last: 'n - 1' }],
      ['Takes sizes for places', { rank: 'size', table: 'Math.max(...sizes) + 1' }],
      ['Counts books in the wrong place', { place: true }],
      ['Never makes one more pair wrong', { cut: 'after > left - 1 || after > wrong' }],
    ].map(([name, { cut = 'after > left - 1', last = 'n', rank = 'order.indexOf(size) + 1', table = 'n + 1', place, mends }]) => ({
      name,
      js: `
function fewestTurns(sizes) {
  const n = sizes.length;
  const order = [...sizes].sort((a, b) => a - b);
  const pile = [...sizes.map((size) => ${rank}), ${table}];
  const turns = [];
  const turn = (k) => pile.splice(0, k, ...pile.slice(0, k).reverse());
  function countWrong() {
    let wrong = 0;
    for (let i = 0; i < ${last}; i++) if (${place ? 'pile[i] !== i + 1' : 'Math.abs(pile[i] - pile[i + 1]) !== 1'}) wrong++;
    return wrong;
  }
  function search(left) {
    const wrong = countWrong();
    if (wrong === 0) return true;
${mends ? `    let mends = false;
    for (let k = 2; k <= n; k++) {
      turn(k);
      if (countWrong() < wrong) mends = true;
      turn(k);
    }
` : ''}    for (let k = 2; k <= n; k++) {
      turn(k);
      const after = countWrong();
      if (!(${cut})) {
        turns.push(k);
        if (search(left - 1)) return true;
        turns.pop();
      }
      turn(k);
    }
    return false;
  }
  for (let limit = countWrong(); limit <= 2 * n; limit++) if (search(limit)) return turns;
  return [];
}
`,
    })),
  ],
  mistakes: [
    { title: 'Bringing down one book after the other', text: 'Turn the largest book to the top and then to the bottom, then the next one. That always works, with up to two turns for each book. But a good turn often brings two books together that are both in the middle of the pile.', wrong: 'Brings the largest down each time', shows: { sizes: [7, 6, 10, 2] } },
    { title: 'Trusting turns that mend something', text: 'Often there is no such turn, and then a turn must be wasted. Sometimes a wasted turn is right although another one would mend a pair. So every turn has to be tried as long as enough turns are left.', wrong: 'Allows only turns that mend a pair', shows: { sizes: [8, 3, 5, 1] } },
    { title: 'Forgetting the table', text: 'In a pile that is completely upside down all neighbours fit. What is wrong is the place where the lowest book meets the table. Count the table as the largest book of all.', wrong: 'Stops when all neighbours fit', shows: { sizes: [28, 17, 9] } },
    { title: 'A count that promises too much', text: 'Books that are not at their place make a bad measure. A single turn can bring all of them to their places. A number that is meant as “at least so many turns” must never be too large, or the shortest row is cut off.', wrong: 'Counts books in the wrong place', shows: { sizes: [5, 14, 11, 3] } },
    { title: 'A rule that holds for eight books', text: 'Why should a turn ever leave more wrong pairs than there were? For up to eight books there is always a shortest row in which their number never rises. For nine books three orders break this rule. Trying out small cases proves nothing about larger ones.', wrong: 'Never makes one more pair wrong', shows: { sizes: [8, 9, 2, 1, 4, 3, 6, 7, 5] } },
  ],
  questions: [
    { q: 'Is it not wasteful to begin anew with every limit?', a: 'Hardly. Each limit that is one larger costs about ten times as much for 13 books, so the last one is nearly all of the work. In return nothing has to be remembered but the current row, where the waves would need gigabytes.' },
    { q: 'How many turns can be necessary?', a: 'For 9 books never more than 10, for 10 books never more than 11, which a program finds out by walking through all orders. For any number of books there are bounds, but no formula. They lie between 15/14 and 18/11 times the number of books.' },
    { q: 'Why is a pair with the table needed?', a: 'Without it, a pile that is exactly upside down has no wrong pair and would count as finished. And the bound would be one too small for every pile whose largest book is not at the bottom.' },
    { q: 'Could both ends meet in the middle?', a: 'Yes. Walk in waves from the pile and from the finished order at the same time. For 13 turns each side goes through up to 12 · 12 · 12 · 12 · 12 · 12 orders, which is 3 million. It works, but it costs a lot of memory, and the bound is quicker.' },
  ],
  related: ['sort-by-flipping-the-front', 'slide-fifteen-tiles-into-order', 'turn-the-small-cube-back-in-order', 'shortest-way-to-a-power'],
}
