const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const many = (n, what) => (n === 1 ? `1 ${what}` : `${n} ${what}s`)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
// The different numbers in order, and the place of each of them
const numbersOf = (cards) => [...new Set(cards.flat())].sort((a, b) => a - b)
const row = (cards) => cards.map(([a, b]) => `${a}|${b}`)

export default {
  rank: 15004,
  title: 'Pick one side of each card for the most numbers',
  known: ['union-find', 'pseudoforest'],
  also: ['maximum distinct numbers with two-sided cards', 'edges against vertices in each component', 'flip cards for most different values'],
  level: 'medium',
  sections: ['hashing', 'greedy'],
  parts: { 'graph-search': 'union-find', hashing: 'duplicates-and-sets' },
  tags: ['union-find', 'graph', 'counting'],
  topics: ['dsu', 'graphs'],
  about: 'Every card has two numbers but shows only one. Turn the cards so that as many different numbers as possible can be seen.',

  task: [
    'You pin cards to a wall. Each card has one number on its front and one on its back, and on the wall only one of the two sides can be seen.',
    'The list `cards` holds a pair `[front, back]` for each card. You decide for every card which side it shows.',
    'Return how many different numbers can be seen at most. Both sides of a card may have the same number, and several cards may be alike.',
  ],
  call: {
    name: 'mostNumbers',
    takes: { cards: { type: 'int[][]', label: 'Cards (front, back)', min: 1, max: 400000, least: 1, upTo: 200000, most: 8 } },
    gives: 'int',
    valid: ({ cards }) => (cards.some((c) => c.length !== 2) ? 'Each card needs two numbers, such as [5, 2].' : undefined),
  },
  examples: [
    { in: { cards: [[5, 2], [8, 2], [6, 1], [5, 8], [8, 5], [6, 9]] }, out: 5, why: 'Cards 0, 1 and 3 show 2, 8 and 5. Card 4 has nothing new to add. Cards 2 and 5 hold 1, 6 and 9, but two cards show only two of them. That makes 5 of the 6 numbers.' },
    { in: { cards: [[4, 4], [4, 7]] }, out: 2, why: 'The first card shows a 4 whichever side is up. So the second one is free to show the 7.' },
    { in: { cards: [[3, 12], [12, 3], [3, 12]] }, out: 2, why: 'Three cards, but only two different numbers on them.' },
  ],
  limits: [
    { is: '1 to 200,000 cards', so: 'Trying both sides of each card doubles the work with every card. Already 40 cards have a trillion arrangements.' },
    { is: 'Each number between 1 and 400,000', so: 'Small enough to keep one entry for every possible number.' },
  ],
  hints: [
    'Draw a point for each number and a line for each card, between its two numbers. A card then gives its light to one end of its line.',
    'Look at the points that hang together. What is the most that a group with 5 numbers and 4 cards can show? And with 5 numbers and 5 cards?',
    'Read the cards one by one. Each group of numbers keeps in mind whether one of them is still unseen. What does a new card do to that?',
  ],
  asks: {
    views: { cards: { type: 'grid', look: 'table', label: 'six cards, front and back' } },
    *steps({ cards }) {
      const draw = (say, tone = {}) => ({ say, cards: { rows: [cards.map((c) => c[0]), cards.map((c) => c[1])], left: ['front', 'back'], tone } })
      yield draw('Six cards. Each one has a number on its front and one on its back.')
      yield draw('With all fronts up you see 5, 8, 6, 5, 8 and 6. That is a poor choice: only three different numbers.', { now: range(0, 6).map((i) => [0, i]) })
      yield draw('You may turn each card on its own. But never both of its numbers can be seen.', { bad: [[0, 0], [1, 0]] })
      yield draw('Turn cards 0 and 5. Now 2, 8, 6, 5 and 9 can be seen. Card 4 shows the 8 once more, which does not count.', { good: [[1, 0], [0, 1], [0, 2], [0, 3], [1, 5]], gone: [[0, 4]] })
      yield draw('A sixth number is not possible here. Asked for is only how many there are: 5.', { good: [[1, 0], [0, 1], [0, 2], [0, 3], [1, 5]], gone: [[0, 4]] })
    },
  },
  hidden: [
    { name: 'A single card', in: { cards: [[9, 1]] }, breaks: 'Counting the numbers instead of what can be seen. There are two numbers, but one card shows only one.' },
    { name: 'One card with equal sides', in: { cards: [[5, 5]] }, breaks: 'Leaving out cards with two equal sides, or taking one less for every group. This card shows its 5 without any choice.', catches: ['Skips cards with two equal sides', 'Takes one less in every group'] },
    { name: 'The same card twice', in: { cards: [[3, 7], [3, 7]] }, breaks: 'Throwing out doubles first. Two equal cards can show both of their numbers, one alone cannot.', catches: ['Throws out cards that are alike', 'Takes one less in every group'] },
    { name: 'The third card meets two', in: { cards: [[2, 1], [3, 1], [2, 3]] }, breaks: 'Choosing once and for all. The first two cards take 2 and 3, and the third one finds both taken, although the 1 is unseen.', catches: ['Takes the first side that is not seen yet'] },
    { name: 'Many cards here, few there', in: { cards: [[1, 2], [2, 1], [1, 2], [6, 7]] }, breaks: 'Comparing all numbers with all cards at once. Two cards too many on 1 and 2 cannot help the 6 and the 7.', catches: ['Counts all numbers, at most as many as cards'] },
    { name: 'Two full groups meet', in: { cards: [[1, 1], [2, 2], [1, 2]] }, breaks: 'Believing that a card between two groups always brings a new number. Both numbers are seen before it comes.', catches: ['Counts every card that joins two groups'] },
    { name: 'A full group meets an open one', in: { cards: [[4, 4], [4, 6], [6, 8], [9, 8], [4, 9], [6, 9]] }, breaks: 'Forgetting after a join that a group is full. The cards 1 to 3 fill up 6, 8 and 9, so the last two bring nothing.', catches: ['Counts every card that joins two groups'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Comparing all numbers with all cards. Some groups have a card too many, and others have to leave a number out.', catches: ['Counts all numbers, at most as many as cards', 'Takes the first side that is not seen yet'] },
    { name: 'Largest size, one long row', size: 200000, make: (r, n) => ({ cards: range(0, Math.ceil(n / 20)).flatMap((b) => r.shuffle(range(20 * b + 1, Math.min(n, 20 * b + 20) + 1))).map((x) => (r.chance(0.5) ? [x, x + 1] : [x + 1, x])) }), want: ({ cards }) => cards.length, breaks: 'Walking through a group by recursion. All 200,001 numbers hang on one thread, and the stack is not that deep.', catches: ['Takes the first side that is not seen yet'] },
    { name: 'Largest size, a full ring, then more', size: 200000, make: 'worst', want: ({ cards }) => cards.length / 2, breaks: 'Turning cards until a place is free. 100,000 cards too many ask the whole ring of 100,000 numbers, all for nothing.', catches: ['turn-cards'] },
    { name: 'Largest size, all cards alike', size: 200000, make: (r, n) => ({ cards: Array.from({ length: n }, () => [400000, 1]) }), want: () => 2, breaks: 'One less for every group, or a count that goes by cards. Two numbers and far more than two cards: both can be seen.', catches: ['Takes one less in every group', 'Throws out cards that are alike'] },
  ],
  random(r, n = r.int(1, 8)) {
    const most = n > 8 ? Math.min(400000, 2 * n) : r.int(2, 9)
    return { cards: r.list(n, () => [r.int(1, most), r.int(1, most)]) }
  },
  worst(n) {
    const ring = Math.max(1, n >> 1)
    return { cards: range(0, n).map((i) => (i < ring ? [i + 1, ((i + 1) % ring) + 1] : [1, Math.min(2, ring)])) }
  },

  approaches: [
    {
      id: 'turn-cards',
      name: 'Turn the cards that stand in the way',
      time: 'O(n²)', space: 'O(n + V)',
      cost: 'V is the largest number. For one new card, every card on the wall may have to be asked. That is rare, but with 100,000 cards too many it adds up to billions of steps.',
      idea: [
        'Pin the cards up one after the other. If one of its numbers is not seen yet, the card shows it.',
        'If a number is seen already, ask the card that shows it whether it could show its other side instead. If that number is taken as well, ask the card there, and so on. Once a free number turns up, all cards on this way turn over, and the first number is free for the new card.',
        'There is never a choice on this way, because each card has just one other side. So it either ends at a free number or comes back to where it has been. Then try the other number of the new card, and if that fails too, the card is of no use.',
      ],
      right: 'Turning a whole way over loses nothing: every number that was seen is still seen, and one more. When both ways run into a circle, all numbers on them are seen, and each by a card whose other side is among these numbers too. So these cards together with the new one have fewer different numbers than there are cards. One of them has to be of no use in any arrangement, and it does not matter which.',
      use: 'When you also have to say which side each card shows. It is quick as long as few cards are of no use.',
      views: { cards: { type: 'row', label: 'cards' }, seen: { type: 'graph', directed: true, label: 'arrows: each card points to its number' } },
      *steps({ cards }) {
        const nodes = numbersOf(cards), at = new Map(nodes.map((x, i) => [x, i])), shownBy = new Map(), idle = []
        const arrow = (x) => { const [a, b] = cards[shownBy.get(x)]; return [at.get(a + b - x), at.get(x)] }
        const draw = (mark, say, i, tone = {}, hot = []) => ({
          at: mark, say, vars: { seen: shownBy.size },
          cards: { cells: row(cards), tone: { now: i >= 0 && i < cards.length ? [i] : [], kept: range(0, i).filter((k) => !idle.includes(k)), gone: [...idle] } },
          seen: { nodes, edges: [...shownBy.keys()].map(arrow), tone: { good: [...shownBy.keys()].map((x) => at.get(x)), ...tone }, paths: { now: hot } },
        })
        yield draw('begin', 'A point for each number. No card hangs on the wall yet, so no number is seen.', -1)
        for (const [i, card] of cards.entries()) {
          let done = false
          for (const side of card) {
            const way = [], tried = new Set()
            let x = side
            while (shownBy.has(x) && !tried.has(x)) { tried.add(x); way.push(x); const [a, b] = cards[shownBy.get(x)]; x = a + b - x }
            if (shownBy.has(x)) continue
            if (way.length) yield draw('follow', way.length > 1 ? `Card ${i}: ${side} is seen already. Ask the cards on the way, one after the other: ${list(way.slice(1))} ${way.length > 2 ? 'are' : 'is'} taken too, but ${x} is free.` : `Card ${i}: ${side} is seen already. But the card that shows it has a free number on its other side, the ${x}.`, i, { now: [at.get(x)], pair: way.map((y) => at.get(y)) }, way.map(arrow))
            let hand = i, y = side
            const turned = []
            while (hand !== undefined) { const old = shownBy.get(y); shownBy.set(y, hand); turned.push(y); hand = old; if (hand !== undefined) y = cards[hand][0] + cards[hand][1] - y }
            yield draw(way.length ? ['turn', 'show'] : 'show', way.length ? `Turn ${way.length > 1 ? `these ${way.length} cards` : 'this card'}. Now ${x} is seen, and the place at ${side} is free for card ${i}. ${shownBy.size} numbers.` : `Card ${i}: ${side}${side === card[0] ? '' : ` on its back`} is not seen yet. The card shows it.`, i, { now: [at.get(side)] }, turned.map(arrow))
            done = true
            break
          }
          if (!done) {
            idle.push(i)
            yield draw('stuck', `Card ${i}: from ${card[0] === card[1] ? card[0] : `${card[0]} and from ${card[1]}`} the arrows lead round in a circle. There all numbers are seen, so the card is of no use.`, i, { bad: [at.get(card[0]), at.get(card[1])] })
          }
        }
        yield draw('end', `All cards are on the wall. ${many(shownBy.size, 'different number')} can be seen.`, cards.length)
        return shownBy.size
      },
      code: {
        python: `
def most_numbers(cards):
    size = max(max(card) for card in cards) + 1
    shown_by = [-1] * size                   #@ begin
    tried = [-1] * size                      #@ begin
    seen = 0                                 #@ begin
    for i, card in enumerate(cards):
        for side in card:
            x = side
            while shown_by[x] >= 0 and tried[x] != i:    #@ follow
                tried[x] = i                 #@ follow
                x = sum(cards[shown_by[x]]) - x          #@ follow
            if shown_by[x] >= 0:             #@ stuck
                continue                     #@ stuck
            hand, x = i, side
            while hand >= 0:
                shown_by[x], hand = hand, shown_by[x]    #@ show
                if hand >= 0:
                    x = sum(cards[hand]) - x #@ turn
            seen += 1                        #@ show
            break
    return seen                              #@ end
`,
        js: `
function mostNumbers(cards) {
  const size = cards.reduce((most, [a, b]) => Math.max(most, a, b), 0) + 1;
  const shownBy = Array(size).fill(-1);              //@ begin
  const tried = Array(size).fill(-1);                //@ begin
  let seen = 0;                                      //@ begin
  for (let i = 0; i < cards.length; i++) {
    for (const side of cards[i]) {
      let x = side;
      while (shownBy[x] >= 0 && tried[x] !== i) {    //@ follow
        tried[x] = i;                                //@ follow
        const card = cards[shownBy[x]];              //@ follow
        x = card[0] + card[1] - x;                   //@ follow
      }
      if (shownBy[x] >= 0) continue;                 //@ stuck
      let hand = i;
      x = side;
      while (hand >= 0) {
        const old = shownBy[x];
        shownBy[x] = hand;                           //@ show
        hand = old;
        if (hand >= 0) x = cards[hand][0] + cards[hand][1] - x;    //@ turn
      }
      seen++;                                        //@ show
      break;
    }
  }
  return seen;                                       //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int mostNumbers(int[][] cards) {
    int size = 0;
    for (int[] card : cards) size = Math.max(size, Math.max(card[0], card[1]) + 1);
    int[] shownBy = new int[size], tried = new int[size];
    Arrays.fill(shownBy, -1);                          //@ begin
    Arrays.fill(tried, -1);                            //@ begin
    int seen = 0;                                      //@ begin
    for (int i = 0; i < cards.length; i++) {
      for (int side : cards[i]) {
        int x = side;
        while (shownBy[x] >= 0 && tried[x] != i) {     //@ follow
          tried[x] = i;                                //@ follow
          int[] card = cards[shownBy[x]];              //@ follow
          x = card[0] + card[1] - x;                   //@ follow
        }
        if (shownBy[x] >= 0) continue;                 //@ stuck
        int hand = i;
        x = side;
        while (hand >= 0) {
          int old = shownBy[x];
          shownBy[x] = hand;                           //@ show
          hand = old;
          if (hand >= 0) x = cards[hand][0] + cards[hand][1] - x;    //@ turn
        }
        seen++;                                        //@ show
        break;
      }
    }
    return seen;                                       //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int mostNumbers(const vector<vector<int>>& cards) {
  int size = 0;
  for (const auto& card : cards) size = max(size, max(card[0], card[1]) + 1);
  vector<int> shownBy(size, -1), tried(size, -1);    //@ begin
  int seen = 0;                                      //@ begin
  for (int i = 0; i < (int)cards.size(); i++) {
    for (int side : cards[i]) {
      int x = side;
      while (shownBy[x] >= 0 && tried[x] != i) {     //@ follow
        tried[x] = i;                                //@ follow
        const auto& card = cards[shownBy[x]];        //@ follow
        x = card[0] + card[1] - x;                   //@ follow
      }
      if (shownBy[x] >= 0) continue;                 //@ stuck
      int hand = i;
      x = side;
      while (hand >= 0) {
        int old = shownBy[x];
        shownBy[x] = hand;                           //@ show
        hand = old;
        if (hand >= 0) x = cards[hand][0] + cards[hand][1] - x;    //@ turn
      }
      seen++;                                        //@ show
      break;
    }
  }
  return seen;                                       //@ end
}
`,
      },
    },
    {
      id: 'count-each-group',
      name: 'Count numbers and cards in each group',
      time: 'O(n + V)', space: 'O(n + V)',
      cost: 'V is the largest number, 400,000 at most. Every number is entered once and every card is met from both of its sides, so about a million small steps in all.',
      idea: [
        'Take the numbers as points and the cards as lines between them. Numbers that hang together form a group, and no card belongs to two groups. So each group can be solved on its own.',
        'Inside a group there are two bounds. It cannot show more numbers than it has, and not more than it has cards. The smaller of the two can always be reached, so it is enough to count both.',
        'A group without any circle has one card less than numbers, and one number stays unseen. A single circle is enough, and all of them can be seen.',
      ],
      right: 'A group without a circle is a tree. Choose any number to stay unseen: each card can then show the end that lies farther away from it, and all other numbers are seen. If the group has a circle, let the cards of the circle show its numbers one after the other all the way round, and let the cards outside of it show the end that is farther from the circle. Then nothing stays unseen. Cards left over do no harm.',
      use: 'When all cards are known from the start. The two bounds are also the quickest way to explain the answer to somebody.',
      views: { graph: { type: 'graph', label: 'numbers, and the cards as lines' } },
      *steps({ cards }) {
        const nodes = numbersOf(cards), at = new Map(nodes.map((x, i) => [x, i])), edges = cards.map(([a, b]) => [at.get(a), at.get(b)]), reached = new Set(), full = [], left = []
        let seen = 0
        const draw = (mark, say, vars, now = []) => ({ at: mark, say, vars: { ...vars, seen }, graph: { nodes, edges, tone: { now, good: [...full], kept: [...left] } } })
        yield draw('near', `Each card is a line between its two numbers: ${many(cards.length, 'line')}, ${many(nodes.length, 'point')}.`, {})
        for (const start of nodes) {
          if (reached.has(start)) continue
          const group = [start], waiting = [start]
          reached.add(start)
          while (waiting.length) { const x = waiting.pop(); for (const [a, b] of cards) for (const [p, q] of [[a, b], [b, a]]) if (p === x && !reached.has(q)) { reached.add(q); group.push(q); waiting.push(q) } }
          const own = cards.filter(([a]) => group.includes(a)).length, can = Math.min(group.length, own), places = group.map((x) => at.get(x))
          yield draw('walk', group.length > 1 ? `Begin at ${start} and follow the lines. They lead to ${list(group.slice(1).sort((a, b) => a - b))}, and to no other number.` : `From ${start} no line leads to another number. It is a group of its own.`, { numbers: group.length, ends: 2 * own }, places)
          seen += can
          ;(own >= group.length ? full : left).push(...places)
          yield draw('count', `${many(group.length, 'number')} and ${many(own, 'card')}: ${own < group.length ? `each card shows one, so ${own ? `${can} can be seen and one is left over` : 'nothing can be seen'}.` : `enough for ${group.length > 1 ? `all ${group.length}` : 'it'}${own > group.length ? `, ${many(own - group.length, 'card')} too many` : ''}.`}`, { numbers: group.length, ends: 2 * own })
        }
        yield draw('end', `All groups together can show ${many(seen, 'different number')}.`, {})
        return seen
      },
      code: {
        python: `
def most_numbers(cards):
    size = max(max(card) for card in cards) + 1
    near = [[] for _ in range(size)]         #@ near
    for a, b in cards:                       #@ near
        near[a].append(b)                    #@ near
        near[b].append(a)                    #@ near

    reached = [False] * size
    seen = 0
    for start in range(size):
        if reached[start]:
            continue
        reached[start] = True                #@ walk
        waiting = [start]                    #@ walk
        numbers = ends = 0
        while waiting:                       #@ walk
            x = waiting.pop()                #@ walk
            numbers += 1                     #@ walk
            ends += len(near[x])             #@ walk
            for y in near[x]:                #@ walk
                if not reached[y]:
                    reached[y] = True
                    waiting.append(y)
        seen += min(numbers, ends // 2)      #@ count
    return seen                              #@ end
`,
        js: `
function mostNumbers(cards) {
  const size = cards.reduce((most, [a, b]) => Math.max(most, a, b), 0) + 1;
  const near = Array.from({ length: size }, () => []);    //@ near
  for (const [a, b] of cards) {                           //@ near
    near[a].push(b);                                      //@ near
    near[b].push(a);                                      //@ near
  }

  const reached = Array(size).fill(false);
  let seen = 0;
  for (let start = 0; start < size; start++) {
    if (reached[start]) continue;
    reached[start] = true;                                //@ walk
    const waiting = [start];                              //@ walk
    let numbers = 0, ends = 0;
    while (waiting.length > 0) {                          //@ walk
      const x = waiting.pop();                            //@ walk
      numbers++;                                          //@ walk
      ends += near[x].length;                             //@ walk
      for (const y of near[x]) {                          //@ walk
        if (!reached[y]) {
          reached[y] = true;
          waiting.push(y);
        }
      }
    }
    seen += Math.min(numbers, ends / 2);                  //@ count
  }
  return seen;                                            //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int mostNumbers(int[][] cards) {
    int size = 0;
    for (int[] card : cards) size = Math.max(size, Math.max(card[0], card[1]) + 1);
    List<List<Integer>> near = new ArrayList<>();         //@ near
    for (int x = 0; x < size; x++) near.add(new ArrayList<>(2));
    for (int[] card : cards) {                            //@ near
      near.get(card[0]).add(card[1]);                     //@ near
      near.get(card[1]).add(card[0]);                     //@ near
    }

    boolean[] reached = new boolean[size];
    int seen = 0;
    for (int start = 0; start < size; start++) {
      if (reached[start]) continue;
      reached[start] = true;                              //@ walk
      Deque<Integer> waiting = new ArrayDeque<>();        //@ walk
      waiting.push(start);                                //@ walk
      int numbers = 0, ends = 0;
      while (!waiting.isEmpty()) {                        //@ walk
        int x = waiting.pop();                            //@ walk
        numbers++;                                        //@ walk
        ends += near.get(x).size();                       //@ walk
        for (int y : near.get(x)) {                       //@ walk
          if (!reached[y]) {
            reached[y] = true;
            waiting.push(y);
          }
        }
      }
      seen += Math.min(numbers, ends / 2);                //@ count
    }
    return seen;                                          //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int mostNumbers(const vector<vector<int>>& cards) {
  int size = 0;
  for (const auto& card : cards) size = max(size, max(card[0], card[1]) + 1);
  vector<vector<int>> near(size);             //@ near
  for (const auto& card : cards) {            //@ near
    near[card[0]].push_back(card[1]);         //@ near
    near[card[1]].push_back(card[0]);         //@ near
  }

  vector<bool> reached(size, false);
  int seen = 0;
  for (int start = 0; start < size; start++) {
    if (reached[start]) continue;
    reached[start] = true;                    //@ walk
    vector<int> waiting{start};               //@ walk
    int numbers = 0, ends = 0;
    while (!waiting.empty()) {                //@ walk
      int x = waiting.back();                 //@ walk
      waiting.pop_back();                     //@ walk
      numbers++;                              //@ walk
      ends += near[x].size();                 //@ walk
      for (int y : near[x]) {                 //@ walk
        if (!reached[y]) {
          reached[y] = true;
          waiting.push_back(y);
        }
      }
    }
    seen += min(numbers, ends / 2);           //@ count
  }
  return seen;                                //@ end
}
`,
      },
    },
    {
      id: 'one-spare-number',
      name: 'Each group has one number to spare, or none',
      time: 'O(n + V)', space: 'O(V)',
      cost: 'Each card costs two short climbs, which are practically constant because small groups are hung below large ones. With V up to 400,000 that is about a million steps, and no list of neighbours is needed.',
      idea: [
        'Before the first card every number is a group of its own, and that one number is unseen: each group has **one to spare**.',
        'A card puts its two groups together, and their spare numbers as well. If there is at least one spare now, the card uses it up, and one more number is seen. If there is none, the card is of no use.',
        'So nobody has to know which card shows what. Union-find keeps the groups, and the top of each group remembers how many spare numbers are left. That is always 1 or 0.',
      ],
      right: 'What a group has to spare is the number of its members minus what its cards can show. A card between two groups adds both counts and takes one away, if there is anything to take. Two groups without a circle have 1 and 1 to spare, so 1 stays. Once a group has a circle its spare is 0 and never grows again, because everything can be seen there. So the total always equals the smaller of numbers and cards, added up over the groups.',
      use: 'When cards come in one after the other and you want the count after each of them.',
      views: { cards: { type: 'row', label: 'cards' }, groups: { type: 'sets', label: 'groups of numbers, with what they spare' } },
      *steps({ cards }) {
        const names = numbersOf(cards), at = new Map(names.map((x, i) => [x, i])), parent = range(0, names.length), size = parent.map(() => 1), spare = parent.map(() => 1), idle = []
        let seen = 0
        const draw = (mark, say, i, tone = {}) => ({
          at: mark, say, vars: { seen },
          cards: { cells: row(cards), tone: { now: i >= 0 && i < cards.length ? [i] : [], kept: range(0, i).filter((k) => !idle.includes(k)), gone: [...idle] } },
          groups: { parent, names, notes: Object.fromEntries(parent.flatMap((q, x) => (q === x ? [[x, spare[x] ? '1 spare' : 'all seen']] : []))), tone },
        })
        const top = (x) => { while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x] } return x }
        yield draw('begin', `${many(names.length, 'number')}, and no card shows one yet. Each is a group of its own with one number to spare.`, -1)
        for (const [i, [a, b]] of cards.entries()) {
          let p = top(at.get(a)), q = top(at.get(b))
          const marks = ['look'], had = spare[p] + (p === q ? 0 : spare[q]), two = p !== q
          if (two) { if (size[p] < size[q]) [p, q] = [q, p]; parent[q] = p; size[p] += size[q]; spare[p] += spare[q]; marks.push('join') }
          if (spare[p] > 0) { spare[p]--; seen++; marks.push('show') } else idle.push(i)
          const where = two ? `Card ${i} joins the groups of ${a} and ${b}` : a === b ? `Card ${i} has the ${a} on both sides` : `Card ${i}: ${a} and ${b} are in one group already`
          const then = had === 2 ? 'Two spare numbers, the card shows one, 1 stays.' : had === 1 ? (two ? 'Only one of them had a number to spare. The card shows it, and all are seen now.' : 'The card shows its last spare number. Now all are seen.') : 'Nothing is left to spare, so the card is of no use.'
          yield draw(marks, `${where}. ${then}`, i, { [had ? 'now' : 'bad']: [at.get(a), at.get(b)] })
        }
        yield draw('end', `${many(seen, 'card')} found a spare number, so ${many(seen, 'different number')} can be seen.`, cards.length)
        return seen
      },
      code: {
        python: `
def most_numbers(cards):
    most = max(max(card) for card in cards)
    parent = list(range(most + 1))           #@ begin
    size = [1] * (most + 1)                  #@ begin
    spare = [1] * (most + 1)                 #@ begin

    def top(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    seen = 0
    for a, b in cards:
        p, q = top(a), top(b)                #@ look
        if p != q:
            if size[p] < size[q]:
                p, q = q, p
            parent[q] = p                    #@ join
            size[p] += size[q]               #@ join
            spare[p] += spare[q]             #@ join
        if spare[p] > 0:
            spare[p] -= 1                    #@ show
            seen += 1                        #@ show
    return seen                              #@ end
`,
        js: `
function mostNumbers(cards) {
  const most = cards.reduce((m, [a, b]) => Math.max(m, a, b), 0);
  const parent = Array.from({ length: most + 1 }, (_, x) => x);    //@ begin
  const size = Array(most + 1).fill(1);                            //@ begin
  const spare = Array(most + 1).fill(1);                           //@ begin

  function top(x) {
    while (parent[x] !== x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  }

  let seen = 0;
  for (const [a, b] of cards) {
    let p = top(a), q = top(b);              //@ look
    if (p !== q) {
      if (size[p] < size[q]) [p, q] = [q, p];
      parent[q] = p;                         //@ join
      size[p] += size[q];                    //@ join
      spare[p] += spare[q];                  //@ join
    }
    if (spare[p] > 0) {
      spare[p]--;                            //@ show
      seen++;                                //@ show
    }
  }
  return seen;                               //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int[] parent;

  static int top(int x) {
    while (parent[x] != x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  }

  static int mostNumbers(int[][] cards) {
    int most = 0;
    for (int[] card : cards) most = Math.max(most, Math.max(card[0], card[1]));
    parent = new int[most + 1];
    for (int x = 0; x <= most; x++) parent[x] = x;    //@ begin
    int[] size = new int[most + 1], spare = new int[most + 1];
    Arrays.fill(size, 1);                             //@ begin
    Arrays.fill(spare, 1);                            //@ begin

    int seen = 0;
    for (int[] card : cards) {
      int p = top(card[0]), q = top(card[1]);         //@ look
      if (p != q) {
        if (size[p] < size[q]) {
          int t = p; p = q; q = t;
        }
        parent[q] = p;                                //@ join
        size[p] += size[q];                           //@ join
        spare[p] += spare[q];                         //@ join
      }
      if (spare[p] > 0) {
        spare[p]--;                                   //@ show
        seen++;                                       //@ show
      }
    }
    return seen;                                      //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <utility>
#include <vector>
using namespace std;

int top(vector<int>& parent, int x) {
  while (parent[x] != x) {
    parent[x] = parent[parent[x]];
    x = parent[x];
  }
  return x;
}

int mostNumbers(const vector<vector<int>>& cards) {
  int most = 0;
  for (const auto& card : cards) most = max(most, max(card[0], card[1]));
  vector<int> parent(most + 1), size(most + 1, 1);    //@ begin
  vector<int> spare(most + 1, 1);                     //@ begin
  iota(parent.begin(), parent.end(), 0);              //@ begin

  int seen = 0;
  for (const auto& card : cards) {
    int p = top(parent, card[0]), q = top(parent, card[1]);    //@ look
    if (p != q) {
      if (size[p] < size[q]) swap(p, q);
      parent[q] = p;                                  //@ join
      size[p] += size[q];                             //@ join
      spare[p] += spare[q];                           //@ join
    }
    if (spare[p] > 0) {
      spare[p]--;                                     //@ show
      seen++;                                         //@ show
    }
  }
  return seen;                                        //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the first side that is not seen yet',
      js: `
function mostNumbers(cards) {
  const seen = new Set();
  for (const [a, b] of cards) seen.add(seen.has(a) ? b : a);
  return seen.size;
}
`,
    },
    {
      name: 'Counts all numbers, at most as many as cards',
      js: `
function mostNumbers(cards) {
  const all = new Set();
  for (const [a, b] of cards) { all.add(a); all.add(b); }
  return Math.min(all.size, cards.length);
}
`,
    },
    {
      name: 'Takes one less in every group',
      js: `
function mostNumbers(cards) {
  const parent = new Map();
  const top = (x) => { while (parent.get(x) !== x) { parent.set(x, parent.get(parent.get(x))); x = parent.get(x); } return x; };
  let seen = 0;
  for (const [a, b] of cards) {
    if (!parent.has(a)) parent.set(a, a);
    if (!parent.has(b)) parent.set(b, b);
    const p = top(a), q = top(b);
    if (p !== q) { parent.set(q, p); seen++; }
  }
  return seen;
}
`,
    },
    {
      name: 'Counts every card that joins two groups',
      js: `
function mostNumbers(cards) {
  const parent = new Map(), full = new Set();
  const top = (x) => { while (parent.get(x) !== x) { parent.set(x, parent.get(parent.get(x))); x = parent.get(x); } return x; };
  let seen = 0;
  for (const [a, b] of cards) {
    if (!parent.has(a)) parent.set(a, a);
    if (!parent.has(b)) parent.set(b, b);
    const p = top(a), q = top(b);
    if (p !== q) { parent.set(q, p); seen++; }
    else if (!full.has(p)) { full.add(p); seen++; }
  }
  return seen;
}
`,
    },
    {
      name: 'Throws out cards that are alike',
      js: `
function mostNumbers(cards) {
  const parent = new Map(), spare = new Map(), known = new Set();
  const top = (x) => { while (parent.get(x) !== x) { parent.set(x, parent.get(parent.get(x))); x = parent.get(x); } return x; };
  let seen = 0;
  for (const [a, b] of cards) {
    const key = a < b ? a + ' ' + b : b + ' ' + a;
    if (known.has(key)) continue;
    known.add(key);
    for (const x of [a, b]) if (!parent.has(x)) { parent.set(x, x); spare.set(x, 1); }
    const p = top(a), q = top(b);
    let left = spare.get(p);
    if (p !== q) { parent.set(q, p); left += spare.get(q); }
    if (left > 0) { left--; seen++; }
    spare.set(p, left);
  }
  return seen;
}
`,
    },
    {
      name: 'Skips cards with two equal sides',
      js: `
function mostNumbers(cards) {
  const parent = new Map(), spare = new Map();
  const top = (x) => { while (parent.get(x) !== x) { parent.set(x, parent.get(parent.get(x))); x = parent.get(x); } return x; };
  let seen = 0;
  for (const [a, b] of cards) {
    if (a === b) continue;
    for (const x of [a, b]) if (!parent.has(x)) { parent.set(x, x); spare.set(x, 1); }
    const p = top(a), q = top(b);
    let left = spare.get(p);
    if (p !== q) { parent.set(q, p); left += spare.get(q); }
    if (left > 0) { left--; seen++; }
    spare.set(p, left);
  }
  return seen;
}
`,
    },
  ],
  mistakes: [
    { title: 'Deciding for each card at once', text: 'Which side is the better one can turn out only many cards later. Either allow cards on the wall to be turned again, or count what a group can show without deciding at all.', wrong: 'Takes the first side that is not seen yet', shows: { cards: [[2, 1], [3, 1], [2, 3]] } },
    { title: 'One bound for everything', text: 'The smaller of “how many numbers” and “how many cards” is right for one group, but not for all of them together. Cards that are too many in one group cannot help in another.', wrong: 'Counts all numbers, at most as many as cards', shows: { cards: [[1, 2], [1, 2], [2, 1], [6, 7]] } },
    { title: 'Overlooking the circles', text: 'A group of numbers loses one only as long as its cards form a tree. As soon as one card closes a circle, all of them can be seen.', wrong: 'Takes one less in every group', shows: { cards: [[3, 7], [7, 3]] } },
    { title: 'Losing the mark when groups join', text: 'That a group is full has to survive a join, and it has to be read from the top of the group. Two full groups with a card between them gain nothing.', wrong: 'Counts every card that joins two groups', shows: { cards: [[1, 1], [2, 2], [1, 2]] } },
    { title: 'Tidying up too much', text: 'Equal cards and cards with two equal sides look like noise. But a second copy can show the other number, and a card with the same number twice fills its group at once.', wrong: 'Skips cards with two equal sides', shows: { cards: [[4, 4], [4, 7]] } },
  ],
  questions: [
    { q: 'Why is a card a line and not a point?', a: 'A card has exactly two numbers, just as a line has two ends. So the numbers become the points, and everything known about groups, trees and circles can be used.' },
    { q: 'Is this not a matching problem?', a: 'Yes: each number looks for a card of its own. A general matching takes far longer. Here every card has only two numbers, and that makes counting the groups enough.' },
    { q: 'How do I get the side for each card, not only the count?', a: 'Take the first way, which always knows what each card shows. Or peel the groups: a number that only one card carries must be shown by it, so fix this card, take it away and go on. What is left at the end are circles and cards too many.' },
    { q: 'Why can a group never have two numbers to spare?', a: 'A connected group with k numbers has at least k − 1 cards, or it would fall apart. So at most one number stays without a card of its own.' },
    { q: 'What changes if a card has three numbers?', a: 'Then it is no line any more and the groups say too little. You need a real matching between cards and numbers, for example the one by Hopcroft and Karp.' },
  ],
  related: ['is-this-network-a-tree', 'most-pairs-between-two-sides', 'link-that-closes-a-circle', 'count-connected-groups'],
}
