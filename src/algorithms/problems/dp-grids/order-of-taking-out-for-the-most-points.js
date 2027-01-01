const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const spoken = (xs, last = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}`)
const fenced = (cards) => [1, ...cards, 1]
// One line for each turn: the cards that still lie there, the one that is taken and its two neighbours
const turnsOf = (cards, order) => {
  const rows = [], left = [], good = [], pair = [], gains = [], lying = upTo(cards.length)
  order.forEach((i, turn) => {
    const at = lying.indexOf(i), beside = [lying[at - 1], lying[at + 1]].filter((x) => x !== undefined)
    rows.push(cards.map((x, c) => (lying.includes(c) ? x : '')))
    good.push([turn, i]); pair.push(...beside.map((c) => [turn, c]))
    gains.push(beside.reduce((p, c) => p * cards[c], cards[i])); left.push(`+${gains.at(-1)}`)
    lying.splice(at, 1)
  })
  while (rows.length < cards.length) { rows.push(rows.length === order.length ? cards.map((x, c) => (lying.includes(c) ? x : '')) : cards.map(() => '')); left.push('') }
  return { rows, left, tone: { good, pair }, gains }
}
const sumOf = (xs) => xs.reduce((a, b) => a + b, 0)
// most[l][r]: the most points from the cards strictly between two places. goes: which of them is the last one
const solve = (row) => {
  const n = row.length, most = row.map(() => Array(n).fill(0)), goes = row.map(() => Array(n).fill(-1))
  for (let wide = 2; wide < n; wide++) for (let l = 0; l + wide < n; l++) for (let k = l + 1; k < l + wide; k++) {
    const sum = most[l][k] + row[l] * row[k] * row[l + wide] + most[k][l + wide]
    if (goes[l][l + wide] < 0 || sum > most[l][l + wide]) { most[l][l + wide] = sum; goes[l][l + wide] = k }
  }
  return { most, goes }
}
const orderOf = (goes, l, r) => (r - l < 2 ? [] : [...orderOf(goes, l, goes[l][r]), ...orderOf(goes, goes[l][r], r), goes[l][r]])
const TURNS = { type: 'grid', label: 'the row before each turn, points on the left' }
const ROW = { type: 'row', label: 'the cards with a 1 at both ends' }
const TABLE = { type: 'grid', label: 'most between two places (down, across)' }
const gainOf = (row, l, k, r) => `${row[l]} · ${row[k]} · ${row[r]}`

export default {
  rank: 20018,
  title: 'Order of taking out for the most points',
  also: ['burst balloons', 'remove numbers for the largest sum of products'],
  known: ['interval dynamic programming'],
  level: 'hard',
  sections: ['dp-advanced'],
  parts: { 'dp-grids': 'matrix-chain-and-egg-drop' },
  tags: ['dynamic programming', 'memoization', 'recursion'],
  topics: [],
  about: 'A card brings its number times the two numbers beside it at that moment. Take all cards away in the order that brings the most.',

  task: [
    'Cards with numbers on them lie in a row. You take them away one by one, in any order you like, until none is left.',
    'For each card you get its number times the numbers of the two cards that lie beside it at that moment. Where no card lies on one side, a 1 counts there. After that the row is pushed together, so the two neighbours now lie side by side.',
    '`cards` holds the numbers from left to right. Return the most points you can get in all.',
  ],
  call: {
    name: 'mostPoints',
    takes: { cards: { type: 'int[]', label: 'Numbers on the cards', min: 0, max: 100, least: 1, upTo: 200, most: 5 } },
    gives: 'int',
  },
  examples: [
    { in: { cards: [4, 2, 6, 5, 3] }, out: 244, why: 'First the 2 for 4 · 2 · 6 = 48. Now the 6 lies between 4 and 5 and brings 120. Then the 5 brings 4 · 5 · 3 = 60, the 3 brings 12, and the 4 alone brings 4.' },
    { in: { cards: [2, 2, 2] }, out: 14, why: 'The middle card first, for 2 · 2 · 2 = 8. Then the other two bring 1 · 2 · 2 = 4 and 2. Begun at an end it would be 4 + 4 + 2 = 10.' },
    { in: { cards: [5, 0, 6] }, out: 36, why: 'The 0 brings nothing at any time. Once it is gone, 5 and 6 lie side by side: 30 + 6.' },
  ],
  limits: [
    { is: '1 to 200 cards', so: 'The number of orders for 200 cards has 375 digits. But the row has only 20,100 different pieces.' },
    { is: 'Each number from 0 to 100', so: 'One card brings at most a million points, so all of them together fit into an `int`.' },
  ],
  hints: [
    'Say you choose the card that goes first. Then its two neighbours move together, and the left part is no longer separate from the right part. Which card could you ask for instead?',
    'Ask for the card that goes last. Everything else is gone by then. Which two numbers does it stand between?',
    'The last card of a piece is there the whole time and keeps the left part away from the right part. So each part is the same question again, with two fixed numbers at its ends.',
  ],
  asks: {
    views: { turns: TURNS },
    *steps({ cards }) {
      const draw = (say, order) => { const { rows, left, tone } = turnsOf(cards, order); return { say, turns: { rows, left, tone } } }
      yield draw('Five cards. Each one can be taken first.', [])
      yield draw('Take the 5. It lies between 6 and 3, so it brings 6 · 5 · 3 = 90 points. Then the 6 and the 3 lie side by side.', [3])
      yield draw('Going on with 2, 6, 3 and 4 brings 48, 72, 12 and 4. Together that is 226.', [3, 1, 2, 4, 0])
      yield draw('Now the 2 first. That is only 48, but it puts the 6 between 4 and 5.', [1])
      yield draw('So the 6 brings 4 · 6 · 5 = 120. Then 60, 12 and 4 follow. Return 244, no order brings more.', [1, 2, 3, 4, 0])
    },
  },
  hidden: [
    { name: 'A single card', in: { cards: [7] }, breaks: 'Counting a missing neighbour as 0. The card lies alone and still brings 1 · 7 · 1 points.', catches: ['Counts a missing neighbour as 0'] },
    { name: 'A single zero', in: { cards: [0] }, breaks: 'Code that starts the best sum at −1 or takes a 0 for “not worked out yet”. The answer itself is 0.' },
    { name: 'The smallest in the middle', in: { cards: [9, 1, 8] }, breaks: 'Keeping the neighbours of the start. Without the 1 the 9 lies beside the 8, which is worth 72 points.', catches: ['Keeps the neighbours from the start'] },
    { name: 'All the same', in: { cards: [3, 3, 3, 3] }, breaks: 'Forgetting that the ends are worth less. The two in the middle bring 27 each, then 9 and 3 are left.', catches: ['Treats both parts as rows of their own'] },
    { name: 'Rising', in: { cards: [1, 2, 3, 4, 5] }, breaks: 'Taking the smallest card first. The 1 is worth more as a neighbour that is not there than as a card, but the 2 is not.', catches: ['Takes the smallest card first'] },
    { name: 'The largest gain is a trap', in: { cards: [4, 2, 5, 3] }, breaks: 'Taking the card that brings the most right now. It is a large one, and then it is missing as a neighbour.', catches: ['Takes the card with the largest gain'] },
    { name: 'A hundred between small ones', in: { cards: [1, 100, 2, 3] }, breaks: 'Taking the 100 too early. It should stay until the 3 and the 2 have been multiplied with it.', catches: ['Takes the card with the largest gain'] },
    { name: 'Two zeros', in: { cards: [6, 0, 0, 2, 7] }, breaks: 'Cutting the row at a zero. Both zeros go first, and then the 2 lies between 6 and 7.', catches: ['Keeps the neighbours from the start'] },
    { name: 'Largest size, every card 100', size: 200, make: (r, n) => ({ cards: Array(n).fill(100) }), want: () => 198010100, breaks: 'Trying every order. Here they are nearly all equally good, and none can be given up early.', catches: ['every-order'] },
    { name: 'Largest size, only zeros', size: 200, make: (r, n) => ({ cards: Array(n).fill(0) }), want: () => 0, breaks: 'A memory in which 0 stands for “not known yet”. Every result is 0 here, so nothing would ever be remembered.', catches: ['every-order'] },
    { name: 'Largest size, by chance', size: 200, make: 'random', breaks: 'Any rule that looks only at the cards of this moment, such as the smallest one or the one with the largest gain.', catches: ['Takes the smallest card first', 'Takes the card with the largest gain', 'every-order'] },
  ],
  random: (r, n = r.int(1, 5)) => ({ cards: r.ints(n, 0, n > 5 ? 100 : 9) }),
  worst: (n) => ({ cards: upTo(n).map((i) => 1 + ((i * 37) % 100)) }),

  approaches: [
    {
      id: 'every-order',
      name: 'Try every order',
      time: 'O(n · n!)', space: 'O(n²)',
      cost: 'n cards can be taken in 1 · 2 · 3 · … · n orders, and each time a shorter row is copied. With 10 cards that is 3.6 million orders, with 13 already 6,227 million.',
      idea: [
        'Take each card away once as the first one, count its points and push the rest together. What is left is the same game with one card less.',
        'The best of all these beginnings is the answer. For an empty row it is 0.',
      ],
      right: 'Some card has to be the first one, and the function tries each of them. After it, the best order for the shorter row is found in the same way. So no order is left out.',
      use: 'For up to 8 or 9 cards, and to check the faster ways on small rows.',
      views: { turns: TURNS },
      *steps({ cards }) {
        let best = -1, tried = 0
        const draw = (at, say, vars, order) => { const { rows, left, tone } = turnsOf(cards, order); return { at, say, vars, turns: { rows, left, tone } } }
        yield draw('take', cards.length === 1 ? 'Only one card lies there.' : 'Each card can be the first one. Begin with the one on the far left.', {}, [])
        function* go(order) {
          if (order.length === cards.length) {
            tried++
            const { gains } = turnsOf(cards, order), sum = sumOf(gains)
            if (sum > best) { best = sum; yield draw(['take', 'rest'], `Order ${tried}: ${spoken(order.map((i) => cards[i]))} bring ${gains.join(' + ')}${gains.length > 1 ? ` = ${sum}` : ''}. ${tried === 1 ? 'The first sum to beat.' : 'More than before.'}`, { tried, best }, order) }
          } else for (const i of upTo(cards.length)) if (!order.includes(i)) yield* go([...order, i])
        }
        yield* go([])
        yield draw('end', `${tried === 1 ? 'There is no other order' : `All ${tried} orders are tried`}. The most is ${best}.`, { tried, best }, [])
        return best
      },
      code: {
        python: `
def most_points(cards):
    best = 0
    for i in range(len(cards)):
        left = cards[i - 1] if i > 0 else 1
        right = cards[i + 1] if i + 1 < len(cards) else 1
        gain = left * cards[i] * right                     #@ take
        rest = cards[:i] + cards[i + 1:]                   #@ rest
        best = max(best, gain + most_points(rest))         #@ rest
    return best                                            #@ end
`,
        js: `
function mostPoints(cards) {
  let best = 0;
  for (let i = 0; i < cards.length; i++) {
    const left = cards[i - 1] ?? 1, right = cards[i + 1] ?? 1;
    const gain = left * cards[i] * right;                  //@ take
    const rest = [...cards.slice(0, i), ...cards.slice(i + 1)];   //@ rest
    best = Math.max(best, gain + mostPoints(rest));        //@ rest
  }
  return best;                                             //@ end
}
`,
        java: `
class Solution {
  static int mostPoints(int[] cards) {
    int best = 0, n = cards.length;
    for (int i = 0; i < n; i++) {
      int left = i > 0 ? cards[i - 1] : 1, right = i + 1 < n ? cards[i + 1] : 1;
      int gain = left * cards[i] * right;                  //@ take
      int[] rest = new int[n - 1];                         //@ rest
      System.arraycopy(cards, 0, rest, 0, i);              //@ rest
      System.arraycopy(cards, i + 1, rest, i, n - 1 - i);   //@ rest
      best = Math.max(best, gain + mostPoints(rest));      //@ rest
    }
    return best;                                           //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int mostPoints(const vector<int>& cards) {
  int best = 0, n = cards.size();
  for (int i = 0; i < n; i++) {
    int left = i > 0 ? cards[i - 1] : 1, right = i + 1 < n ? cards[i + 1] : 1;
    int gain = left * cards[i] * right;                    //@ take
    vector<int> rest = cards;                              //@ rest
    rest.erase(rest.begin() + i);                          //@ rest
    best = max(best, gain + mostPoints(rest));             //@ rest
  }
  return best;                                             //@ end
}
`,
      },
    },
    {
      id: 'ask-for-the-last',
      name: 'Ask for the last card and remember',
      time: 'O(n³)', space: 'O(n²)',
      cost: 'There are about n² / 2 pairs of places, and for each pair every card between them is tried once as the last one. For 200 cards that is 1.4 million tries.',
      idea: [
        'Turn the question round: which card goes last? When its turn comes, all others are gone, so it brings 1 · its number · 1. Put a 1 at both ends of the row to make this look like every other case.',
        'The last card lies there the whole time. What happens on its left never touches what happens on its right. So each side is a question of its own: the most points from the cards between two places that stay.',
        'Solve these questions by recursion, and write each answer down under its two places.',
      ],
      right: 'Look at the cards between two places that stay until all of them are gone. One of them goes last, and at that moment the two places are its neighbours. Before that it separates the cards on its left from those on its right, so the points of both sides add up, and each side can be taken in its own best order. Trying every card as the last one misses none.',
      use: 'When the recursion is clearer to you than the order in which a table has to be filled.',
      views: { row: ROW, known: TABLE },
      *steps({ cards }) {
        const row = fenced(cards), n = row.length, { most, goes } = solve(row), known = row.map(() => Array(n).fill(''))
        let count = 0
        const draw = (at, say, l, r, k, tone = {}) => ({ at, say, vars: { 'pairs known': count }, row: { cells: row, tone: { pair: [l, r], good: k ? [k] : [], gone: upTo(n).filter((i) => i < l || i > r) } }, known: { rows: known, top: upTo(n), left: upTo(n), tone } })
        yield draw('ends', `Put a 1 at both ends and count the places from 0. Ask for everything between places 0 and ${n - 1}. Each card is tried as the last one.`, 0, n - 1)
        function* between(l, r) {
          if (r - l < 2 || known[l][r] !== '') return
          for (let k = l + 1; k < r; k++) { yield* between(l, k); yield* between(k, r) }
          const k = goes[l][r], gain = row[l] * row[k] * row[r], sides = [k - l > 1 ? `${most[l][k]} on its left` : '', r - k > 1 ? `${most[k][r]} on its right` : ''].filter(Boolean)
          known[l][r] = most[l][r]; count++
          yield draw(['last', 'store'], `Between places ${l} and ${r} ${r - l === 2 ? 'there is only' : 'it is best to end with'} the ${row[k]}: ${gainOf(row, l, k, r)} = ${gain}${sides.length ? `, plus ${sides.join(' and ')}` : ''}. Write down ${most[l][r]}.`, l, r, k, { good: [[l, r]], pair: [[l, k], [k, r]].filter(([a, b]) => b - a > 1) })
        }
        yield* between(0, n - 1)
        yield draw('end', `${count === 1 ? 'One pair of places was' : `Only ${count} pairs of places were`} worked out. The whole row brings ${most[0][n - 1]}.`, 0, n - 1, 0, { good: [[0, n - 1]] })
        return most[0][n - 1]
      },
      code: {
        python: `
def most_points(cards):
    row = [1] + cards + [1]                                #@ ends
    known = {}

    def between(left, right):
        if right - left < 2:
            return 0
        if (left, right) in known:
            return known[left, right]
        most = 0
        for last in range(left + 1, right):
            gain = row[left] * row[last] * row[right]      #@ last
            most = max(most, between(left, last) + gain + between(last, right))   #@ last
        known[left, right] = most                          #@ store
        return most

    return between(0, len(row) - 1)                        #@ end
`,
        js: `
function mostPoints(cards) {
  const row = [1, ...cards, 1];                            //@ ends
  const known = row.map(() => new Array(row.length).fill(-1));
  function between(left, right) {
    if (right - left < 2) return 0;
    if (known[left][right] >= 0) return known[left][right];
    let most = 0;
    for (let last = left + 1; last < right; last++) {
      const gain = row[left] * row[last] * row[right];     //@ last
      most = Math.max(most, between(left, last) + gain + between(last, right));   //@ last
    }
    known[left][right] = most;                             //@ store
    return most;
  }
  return between(0, row.length - 1);                       //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int mostPoints(int[] cards) {
    int n = cards.length + 2;
    int[] row = new int[n];
    row[0] = row[n - 1] = 1;                               //@ ends
    System.arraycopy(cards, 0, row, 1, cards.length);      //@ ends
    int[][] known = new int[n][n];
    for (int[] line : known) Arrays.fill(line, -1);
    return between(row, known, 0, n - 1);                  //@ end
  }

  static int between(int[] row, int[][] known, int left, int right) {
    if (right - left < 2) return 0;
    if (known[left][right] >= 0) return known[left][right];
    int most = 0;
    for (int last = left + 1; last < right; last++) {
      int gain = row[left] * row[last] * row[right];       //@ last
      int sides = between(row, known, left, last) + between(row, known, last, right);   //@ last
      most = Math.max(most, sides + gain);                 //@ last
    }
    known[left][right] = most;                             //@ store
    return most;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int between(const vector<int>& row, vector<vector<int>>& known, int left, int right) {
  if (right - left < 2) return 0;
  if (known[left][right] >= 0) return known[left][right];
  int most = 0;
  for (int last = left + 1; last < right; last++) {
    int gain = row[left] * row[last] * row[right];         //@ last
    int sides = between(row, known, left, last) + between(row, known, last, right);   //@ last
    most = max(most, sides + gain);                        //@ last
  }
  known[left][right] = most;                               //@ store
  return most;
}

int mostPoints(const vector<int>& cards) {
  vector<int> row = cards;
  row.insert(row.begin(), 1);                              //@ ends
  row.push_back(1);                                        //@ ends
  int n = row.size();
  vector<vector<int>> known(n, vector<int>(n, -1));
  return between(row, known, 0, n - 1);                    //@ end
}
`,
      },
    },
    {
      id: 'short-pieces-first',
      name: 'Short pieces first, in a table',
      time: 'O(n³)', space: 'O(n²)',
      cost: 'The same 1.4 million tries for 200 cards, without any calls. The table has one line and one column for each place, and half of it is used.',
      idea: [
        'The answer for a piece needs only the answers for shorter pieces. So begin with two places that have one card between them, then two cards, and so on, until the two ones at the ends have the whole row between them.',
        'For each piece try every card as the last one: what the left part brings, plus the last card between its two places, plus what the right part brings.',
      ],
      right: 'When a piece is filled in, both parts beside its last card are shorter, so their numbers are final already. The formula covers every card that could go last, and the largest sum is kept. The final cell holds all cards between the two ones, which is the whole game.',
      use: 'The usual answer. The same table helps whenever a row is taken apart or put together piece by piece.',
      views: { row: ROW, most: TABLE },
      *steps({ cards }) {
        const row = fenced(cards), n = row.length, { most, goes } = solve(row), table = row.map((_, l) => row.map((_, r) => (r === l + 1 ? 0 : '')))
        const draw = (at, say, vars, l, r, k, tone = {}) => ({ at, say, vars, row: { cells: row, tone: { pair: [l, r], good: k, gone: upTo(n).filter((i) => i < l || i > r) } }, most: { rows: table, top: upTo(n), left: upTo(n), tone } })
        yield draw('ends', 'Put a 1 at both ends and count the places from 0. Two places side by side have nothing between them, so they bring 0.', {}, 0, n - 1, [], { kept: upTo(n - 1).map((l) => [l, l + 1]) })
        for (let wide = 2; wide < n; wide++) for (let l = 0; l + wide < n; l++) {
          const r = l + wide, k = goes[l][r], tries = upTo(wide - 1).map((d) => l + 1 + d), one = (x) => [most[l][x], row[l] * row[x] * row[r], most[x][r]].filter((v, i) => i === 1 || v).join(' + '), sum = (x) => most[l][x] + row[l] * row[x] * row[r] + most[x][r]
          table[l][r] = most[l][r]
          const says = wide === 2 ? `Only the ${row[k]} lies between places ${l} and ${r}: ${gainOf(row, l, k, r)} = ${most[l][r]}.`
            : `Places ${l} and ${r}. ${tries.length > 4 ? `Best with the ${row[k]} last: ${one(k)} = ${sum(k)}` : tries.map((x) => `Last the ${row[x]}: ${one(x)}${one(x) === `${sum(x)}` ? '' : ` = ${sum(x)}`}`).join('. ')}.${tries.length < 4 ? ` Keep ${most[l][r]}.` : ''}`
          yield draw(['wide', 'last'], says, { wide, left: l, right: r }, l, r, [k], { good: [[l, r]], pair: [[l, k], [k, r]] })
        }
        yield draw('end', `The whole row brings ${most[0][n - 1]}. ${cards.length > 1 ? `Going back through the table gives the order: ${spoken(orderOf(goes, 0, n - 1).map((i) => row[i]))}.` : ''}`.trimEnd(), {}, 0, n - 1, [], { good: [[0, n - 1]] })
        return most[0][n - 1]
      },
      code: {
        python: `
def most_points(cards):
    row = [1] + cards + [1]                                #@ ends
    n = len(row)
    most = [[0] * n for _ in range(n)]
    for wide in range(2, n):                               #@ wide
        for left in range(n - wide):
            right = left + wide
            ends = row[left] * row[right]
            most[left][right] = max(most[left][last] + row[last] * ends + most[last][right]   #@ last
                                    for last in range(left + 1, right))   #@ last
    return most[0][n - 1]                                  #@ end
`,
        js: `
function mostPoints(cards) {
  const row = [1, ...cards, 1], n = row.length;            //@ ends
  const most = row.map(() => new Array(n).fill(0));
  for (let wide = 2; wide < n; wide++) {                   //@ wide
    for (let left = 0; left + wide < n; left++) {
      const right = left + wide;
      for (let last = left + 1; last < right; last++) {
        const gain = row[left] * row[last] * row[right];   //@ last
        const sum = most[left][last] + gain + most[last][right];   //@ last
        most[left][right] = Math.max(most[left][right], sum);   //@ last
      }
    }
  }
  return most[0][n - 1];                                   //@ end
}
`,
        java: `
class Solution {
  static int mostPoints(int[] cards) {
    int n = cards.length + 2;
    int[] row = new int[n];
    row[0] = row[n - 1] = 1;                               //@ ends
    System.arraycopy(cards, 0, row, 1, cards.length);      //@ ends
    int[][] most = new int[n][n];
    for (int wide = 2; wide < n; wide++) {                 //@ wide
      for (int left = 0; left + wide < n; left++) {
        int right = left + wide;
        for (int last = left + 1; last < right; last++) {
          int gain = row[left] * row[last] * row[right];   //@ last
          int sum = most[left][last] + gain + most[last][right];   //@ last
          most[left][right] = Math.max(most[left][right], sum);   //@ last
        }
      }
    }
    return most[0][n - 1];                                 //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int mostPoints(const vector<int>& cards) {
  vector<int> row = cards;
  row.insert(row.begin(), 1);                              //@ ends
  row.push_back(1);                                        //@ ends
  int n = row.size();
  vector<vector<int>> most(n, vector<int>(n, 0));
  for (int wide = 2; wide < n; wide++) {                   //@ wide
    for (int left = 0; left + wide < n; left++) {
      int right = left + wide;
      for (int last = left + 1; last < right; last++) {
        int gain = row[left] * row[last] * row[right];     //@ last
        int sum = most[left][last] + gain + most[last][right];   //@ last
        most[left][right] = max(most[left][right], sum);   //@ last
      }
    }
  }
  return most[0][n - 1];                                   //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the smallest card first',
      js: `
function mostPoints(cards) {
  const row = [...cards];
  let points = 0;
  while (row.length) {
    const i = row.indexOf(Math.min(...row));
    points += (row[i - 1] ?? 1) * row[i] * (row[i + 1] ?? 1);
    row.splice(i, 1);
  }
  return points;
}
`,
    },
    {
      name: 'Takes the card with the largest gain',
      js: `
function mostPoints(cards) {
  const row = [...cards];
  let points = 0;
  while (row.length) {
    const gains = row.map((x, i) => (row[i - 1] ?? 1) * x * (row[i + 1] ?? 1)), most = Math.max(...gains);
    points += most;
    row.splice(gains.indexOf(most), 1);
  }
  return points;
}
`,
    },
    {
      name: 'Keeps the neighbours from the start',
      js: `
function mostPoints(cards) {
  return cards.reduce((points, x, i) => points + (cards[i - 1] ?? 1) * x * (cards[i + 1] ?? 1), 0);
}
`,
    },
    {
      name: 'Treats both parts as rows of their own',
      js: `
function mostPoints(cards) {
  const n = cards.length, most = Array.from({ length: n + 2 }, () => new Array(n + 2).fill(0));
  for (let size = 1; size <= n; size++) for (let i = 0; i + size <= n; i++) {
    const j = i + size - 1;
    for (let k = i; k <= j; k++) {
      const gain = (k > i ? cards[k - 1] : 1) * cards[k] * (k < j ? cards[k + 1] : 1);
      most[i + 1][j + 1] = Math.max(most[i + 1][j + 1], gain + (k > i ? most[i + 1][k] : 0) + (k < j ? most[k + 2][j + 1] : 0));
    }
  }
  return most[1][n];
}
`,
    },
    {
      name: 'Counts a missing neighbour as 0',
      js: `
function mostPoints(cards) {
  const row = [0, ...cards, 0], n = row.length;
  const most = row.map(() => new Array(n).fill(0));
  for (let wide = 2; wide < n; wide++) for (let left = 0; left + wide < n; left++) {
    for (let last = left + 1; last < left + wide; last++) most[left][left + wide] = Math.max(most[left][left + wide], most[left][last] + row[left] * row[last] * row[left + wide] + most[last][left + wide]);
  }
  return most[0][n - 1];
}
`,
    },
  ],
  mistakes: [
    { title: 'Splitting at the first card', text: 'After the first card is gone, its left and right neighbours lie side by side, and each part now depends on the other. Solving both parts alone forgets this. Split at the card that goes last.', wrong: 'Treats both parts as rows of their own', shows: { cards: [9, 1, 8] } },
    { title: 'Always the smallest one', text: 'Small cards should mostly go early, since large ones are good neighbours. But a small card at the end of the row has only one neighbour and can do more good by waiting, or a middle one is worth more.', wrong: 'Takes the smallest card first', shows: { cards: [3, 2, 5, 4] } },
    { title: 'Always the largest gain', text: 'A large gain now uses up a large card. Every card that comes later has to do without it as a neighbour.', wrong: 'Takes the card with the largest gain', shows: { cards: [4, 2, 6, 5, 3] } },
    { title: 'Leaving out the ones at the ends', text: 'Beyond the ends a 1 counts, not a 0. With a 0 there, the last card and every card at an edge would bring nothing.', wrong: 'Counts a missing neighbour as 0', shows: { cards: [2, 9] } },
    { title: 'A 0 for “not known yet”', text: 'Pieces with zeros in them can really bring 0 points. If 0 also means that a piece was not worked out yet, it is worked out again each time, and a row full of zeros never ends. Use −1.' },
  ],
  questions: [
    { q: 'Why does it help to ask for the last card?', a: 'The last card of a piece is there from beginning to end. So it is a wall: a card on its left never becomes the neighbour of one on its right. And its own two neighbours are known, because they are the two ends of the piece.' },
    { q: 'Could I remember the answer for each set of cards that is left?', a: 'Yes, and that is much better than every order. But n cards have 2ⁿ sets, which is a million for 20 cards and far too many for 40. A piece between two places is enough, and there are only about n² / 2 of them.' },
    { q: 'May I throw away all zeros at the beginning?', a: 'Yes. A zero never brings points itself, and as a neighbour it spoils everything. So nothing is lost by taking all zeros first. With many zeros this makes the row shorter, but it does not change the worst case.' },
    { q: 'How do I get the order and not only the points?', a: 'Keep for each piece which card was best as the last one. For the whole row that card comes at the very end. Before it come all cards of the left part and all of the right part, each found in the same way.' },
    { q: 'Which other questions have the same shape?', a: 'Raking piles together in a row, setting brackets in a long product, cutting a stick at marked places. Each time a piece is split at one place, and the price depends only on the ends of the piece and on this place.' },
  ],
  related: ['merge-neighbouring-piles', 'cheapest-order-to-multiply-tables', 'from-which-floor-does-it-break'],
}
