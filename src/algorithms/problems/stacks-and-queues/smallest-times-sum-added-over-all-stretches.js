const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const M = 1000000007n, BILLION = 1000000000
const rest = (x) => Number(((BigInt(x) % M) + M) % M)
const say = (x) => (x < 1e6 ? `${x}` : x < 1e9 ? `${Math.round(x / 1e6)} million` : x < 1e12 ? `${Math.round(x / 1e9)} billion` : `${Math.round(x / 1e12)} trillion`)
const cellsOf = (a, b, c, d) => range(a, b).flatMap((i) => range(c, d).map((j) => [i, j]))
const below = (n) => range(0, n).flatMap((i) => range(0, i).map((j) => [i, j]))

// Each card i with its territory: l is the last place before it with a smaller card, r the next one behind it with a card that is not larger
function* settled(cards) {
  const waiting = []
  for (let r = 0; r <= cards.length; r++) {
    while (waiting.length && (r === cards.length || cards[waiting.at(-1)] >= cards[r])) {
      const i = waiting.pop()
      yield { i, l: waiting.at(-1) ?? -1, r, waiting: [...waiting] }
    }
    waiting.push(r)
    if (r < cards.length) yield { r, waiting: [...waiting] }
  }
}

export default {
  rank: 10023,
  title: 'Smallest times sum, added over all stretches',
  also: ['sum of total strength', 'sum of min times sum of all subarrays', 'prefix sum of prefix sums'],
  level: 'very hard',
  sections: ['arrays'],
  parts: { 'stacks-and-queues': 'monotonic-stack' },
  tags: ['monotonic stack', 'prefix sums', 'counting'],
  topics: ['stacks', 'arrays'],
  about: 'Each stretch of cards scores its smallest card times its sum. Add up the scores of all stretches without visiting them.',

  task: [
    'In a new card game the cards lie open in a row. A move takes some cards that lie next to each other, one card at least. It scores the smallest of these cards times the sum of all of them.',
    'The makers want to know how much an average move is worth, and for that they need the total. You get the `cards` in the order of the row. Add up the scores of all possible moves from this row.',
    'The total can have more than 30 digits. Return the remainder that is left when you divide it by 1,000,000,007.',
  ],
  call: {
    name: 'allScores',
    takes: { cards: { type: 'int[]', label: 'Cards in the row', min: 1, max: BILLION, least: 1, upTo: 200000, most: 7 } },
    gives: 'int',
  },
  examples: [
    { in: { cards: [4, 2, 5, 2, 3] }, out: 250, why: 'There are 15 moves. The one with 4, 2 and 5 scores 2 · 11 = 22, the 5 alone scores 5 · 5 = 25, all five cards together score 2 · 16 = 32.' },
    { in: { cards: [1, 3] }, out: 14, why: 'The cards alone score 1 and 9. Both together score 1 · 4 = 4.' },
    { in: { cards: [9000, 9000, 9000, 9000] }, out: 619999993, why: 'The ten scores add up to 1,620,000,000. Divided by 1,000,000,007 that leaves 619,999,993.' },
  ],
  limits: [
    { is: '1 to 200,000 cards', so: 'There are 20 billion moves then. Even a single step for each of them takes too long.' },
    { is: 'Each card between 1 and 1,000,000,000', so: 'A sum can have 15 digits and a product 24. Take remainders on the way, before 64 bits overflow.' },
  ],
  hints: [
    'Turn it round: take one card and look at all moves in which it is the smallest. How far can their left end go, and how far their right end? Every left end goes with every right end.',
    'Then you need the sums of all these moves at once. The sum of one move is a difference: what the cards add up to until its right end, minus what they add up to before its left end.',
    'Add all these differences up. Every right end brings the same number for each left end, and the other way round. So you need sums over neighbouring prefix sums, and there is a way to have any such sum in one step.',
  ],
  asks: {
    views: { cards: { type: 'row', bars: true, label: 'cards' } },
    *steps({ cards }) {
      const draw = (words, tone = {}, span = {}) => ({ say: words, cards: { cells: cards, tone, span } })
      yield draw('Five cards in a row. Every stretch of neighbouring cards is a possible move, 15 in all.')
      yield draw('Take 4, 2 and 5: the smallest is 2, the sum is 11. That scores 2 · 11 = 22.', { now: [1], good: [0, 2] }, { move: [0, 2] })
      yield draw('One card alone is a move too. The 5 scores 5 · 5 = 25.', { now: [2] }, { move: [2, 2] })
      yield draw('The 4 and the 5 without the 2 are no move. They do not lie next to each other.', { bad: [0, 2], gone: [1] })
      yield draw('All five cards: the smallest is 2, there twice, and it counts once. 2 · 16 = 32.', { now: [1, 3], good: [0, 2, 4] }, { move: [0, 4] })
      yield draw('The scores of all 15 moves add up to 250.')
    },
  },
  hidden: [
    { name: 'One small card', in: { cards: [7] }, breaks: 'Being one place off in the sums. There is one move, and it scores 7 · 7.' },
    { name: 'One very large card', in: { cards: [999999999] }, breaks: 'A product in ordinary JavaScript numbers. It has 18 digits, and only the first 16 are kept.', catches: ['Loses digits in large products'] },
    { name: 'Three equal cards', in: { cards: [4, 4, 4] }, breaks: 'Giving a stretch to each of its smallest cards. Here every card is the smallest one of everything it lies in.', catches: ['Gives a stretch to two equal cards', 'Leaves out stretches with two smallest cards'] },
    { name: 'Equal ones with a large one between', in: { cards: [2, 9, 2] }, breaks: 'Looking for equal cards only among neighbours. The whole row has two smallest cards, and it counts once.', catches: ['Gives a stretch to two equal cards', 'Leaves out stretches with two smallest cards'] },
    { name: 'Equal ones with a small one between', in: { cards: [5, 1, 5] }, breaks: 'Letting a card rule beyond a smaller one. Both 5 rule only themselves.', catches: ['Multiplies with the smallest card only'] },
    { name: 'Rising', in: { cards: [1, 2, 3, 4, 5] }, breaks: 'Forgetting the cards that are left on the stack. Nothing smaller ever comes here, so all five are still there at the end.', catches: ['Settles only one card at the end', 'Begins the rows one place too early'] },
    { name: 'Falling', in: { cards: [5, 4, 3, 2, 1] }, breaks: 'A left end that stops one card too early. Each card here rules over everything before it, back to the first card.', catches: ['Multiplies with the smallest card only'] },
    { name: 'Large ones and a 1', in: { cards: [BILLION, 1, BILLION, 999999999, BILLION] }, breaks: 'A difference of two remainders that falls below 0. It has to be lifted by 1,000,000,007 before it is returned.', catches: ['Loses digits in large products'] },
    { name: 'Largest size, all the same', size: 200000, make: (r, n) => ({ cards: Array(n).fill(BILLION) }), want: ({ cards }) => { const n = BigInt(cards.length), v = BigInt(cards[0]); return rest(v * v * (n * (n + 1n) * (n + 2n) / 6n)) }, breaks: 'Walking through the whole territory of each card. Here they reach back to the first card, 20 billion steps in all.', catches: ['move-by-move', 'count-each-card', 'Gives a stretch to two equal cards', 'Leaves out stretches with two smallest cards'] },
    { name: 'Largest size, rising all the way', size: 200000, make: 'worst', want: risingTotal, breaks: 'A table or a walk for each territory. They reach to the end of the row, and nothing leaves the stack before that.', catches: ['move-by-move', 'count-each-card', 'Settles only one card at the end', 'Loses digits in large products'] },
    { name: 'Largest size, few different cards', size: 200000, make: (r, n) => ({ cards: r.ints(n, 1, 3) }), breaks: 'Counting stretches with two smallest cards twice, or not at all. With three different cards nearly all stretches have several.', catches: ['move-by-move', 'count-each-card', 'Gives a stretch to two equal cards', 'Leaves out stretches with two smallest cards'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Sums that overflow before the remainder is taken. The sums of sums here reach 20 digits.', catches: ['move-by-move', 'Loses digits in large products', 'Multiplies with the smallest card only'] },
  ],
  random: (r, n = r.int(1, 7)) => ({ cards: r.ints(n, 1, n > 7 ? BILLION : r.pick([3, 9, 9, 30])) }),
  worst: (n) => ({ cards: range(1, n + 1).map((i) => 5000 * i) }),

  approaches: [
    {
      id: 'move-by-move',
      name: 'Go through all moves',
      time: 'O(n²)', space: 'O(1)',
      cost: 'From each left end the right end walks to the end of the row, n · (n + 1) / 2 moves in all. Smallest card and sum are carried along, so each move takes one step.',
      idea: [
        'Fix the left end and push the right end on, card by card. The sum grows by the new card, and the smallest card is the old one or the new one.',
        'So each move is scored from the one before it, and nothing has to be added up again.',
      ],
      right: 'Each move has exactly one left end and one right end, so it is met once. The smallest card and the sum are right for the first card alone, and each new card brings both up to date.',
      use: 'For a few thousand cards, and to check a quicker answer.',
      views: { cards: { type: 'row', label: 'cards' }, scores: { type: 'grid', look: 'table', label: 'score from left end (row) to right end (column)' } },
      *steps({ cards }) {
        const n = cards.length, rows = range(0, n).map(() => Array(n).fill(null))
        let total = 0n
        const table = (tone = {}) => ({ rows: rows.map((r) => [...r]), top: range(0, n), left: range(0, n), tone: { gone: below(n), ...tone } })
        yield { at: 'begin', say: 'Each field of the table is one move, from its left end to its right end.', vars: { total: 0 }, cards: { cells: cards }, scores: table() }
        for (let a = 0; a < n; a++) {
          let low = cards[a], sum = 0
          const parts = []
          for (let b = a; b < n; b++) { sum += cards[b]; low = Math.min(low, cards[b]); const score = BigInt(low) * BigInt(sum); rows[a][b] = Number(score); parts.push(score); total += score }
          const all = Number(parts.reduce((x, y) => x + y, 0n))
          yield { at: 'move', say: n - a === 1 ? `The last card alone scores ${say(cards[a])} · ${say(cards[a])} = ${say(all)}.` : `From index ${a} on there are ${n - a} moves. The longest scores ${say(low)} · ${say(sum)}, all together ${say(all)}.`, vars: { total: rest(total) }, cards: { cells: cards, at: { left: a }, span: { longest: [a, n - 1] } }, scores: table({ now: range(a, n).map((b) => [a, b]) }) }
        }
        yield { at: 'end', say: `All fields together make ${say(Number(total))}${total >= M ? ', and the remainder of that is returned' : ''}.`, vars: { total: rest(total) }, cards: { cells: cards }, scores: table() }
        return rest(total)
      },
      code: {
        python: `
def all_scores(cards):
    total = 0                                     #@ begin
    for left in range(len(cards)):
        smallest, sum_now = cards[left], 0        #@ move
        for right in range(left, len(cards)):     #@ move
            sum_now += cards[right]               #@ move
            if cards[right] < smallest:           #@ move
                smallest = cards[right]
            total += smallest * sum_now           #@ move
    return total % 1_000_000_007                  #@ end
`,
        js: `
const M = 1000000007;

function allScores(cards) {
  let total = 0;                                  //@ begin
  for (let left = 0; left < cards.length; left++) {
    let smallest = cards[left], sum = 0;          //@ move
    for (let right = left; right < cards.length; right++) {   //@ move
      sum += cards[right];                        //@ move
      if (cards[right] < smallest) smallest = cards[right];   //@ move
      total = (total + product(sum % M, smallest)) % M;       //@ move
    }
  }
  return total;                                   //@ end
}

function product(a, b) {
  return (((a * (b >>> 16)) % M) * 65536 + a * (b & 65535)) % M;
}
`,
        java: `
class Solution {
  static final long M = 1_000_000_007L;

  static int allScores(int[] cards) {
    long total = 0;                               //@ begin
    for (int left = 0; left < cards.length; left++) {
      long smallest = cards[left], sum = 0;       //@ move
      for (int right = left; right < cards.length; right++) {   //@ move
        sum += cards[right];                      //@ move
        if (cards[right] < smallest) smallest = cards[right];   //@ move
        total = (total + smallest * (sum % M)) % M;             //@ move
      }
    }
    return (int) total;                           //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int allScores(const vector<int>& cards) {
  const long long M = 1000000007;
  int n = cards.size();
  long long total = 0;                            //@ begin
  for (int left = 0; left < n; left++) {
    long long smallest = cards[left], sum = 0;    //@ move
    for (int right = left; right < n; right++) {  //@ move
      sum += cards[right];                        //@ move
      if (cards[right] < smallest) smallest = cards[right];   //@ move
      total = (total + smallest * (sum % M)) % M;             //@ move
    }
  }
  return total;                                   //@ end
}
`,
      },
    },
    {
      id: 'count-each-card',
      name: 'Give each card a territory and count its cards',
      time: 'O(n²)', space: 'O(n)',
      cost: 'The stack finds all territories in O(n). But then each territory is walked through, and in a row that only rises they reach to the end. In a shuffled row they are short, and this way is quick.',
      idea: [
        'Give every move to its smallest card. A card is the smallest from behind the last smaller card on its left until before the next smaller one on its right. That is its territory, and a stack finds both borders: a card waits there until one comes that is not larger.',
        'With equal cards the last one of them gets the move. So on the left only a really smaller card is a border, and on the right an equal one is a border too.',
        'The moves of a card are all stretches in its territory that contain it. Now count for each other card in how many of these moves it lies. Left of the ruler that is the number of left ends up to it times all right ends, and right of it the other way round.',
      ],
      right: 'A stretch with several smallest cards belongs to the last of them only, so each move is given away exactly once. The sums of all moves of one ruler contain a card as often as there are moves with both cards in them. So adding card times count gives the same as adding up all the sums.',
      use: 'When the cards are shuffled well, or as a step to the last way. It also shows how often a single card counts.',
      views: { cards: { type: 'row', bars: true, label: 'cards' }, count: { type: 'row', label: 'in how many moves of the ruler each card lies', index: false } },
      *steps({ cards }) {
        const n = cards.length, done = []
        let total = 0n
        yield { at: 'begin', say: 'Each move belongs to its smallest card. Look for the territory of each card, and for what its moves add up to.', vars: { total: 0 }, cards: { cells: cards }, count: { cells: Array(n).fill(null) } }
        for (const { i, l, r } of settled(cards)) {
          if (i === undefined) continue
          const count = range(0, n).map((j) => (j > l && j < r ? (Math.min(i, j) - l) * (r - Math.max(i, j)) : null))
          const inside = count.reduce((sum, c, j) => sum + BigInt(c ?? 0) * BigInt(cards[j]), 0n), moves = (i - l) * (r - i)
          total += inside * BigInt(cards[i])
          yield { at: ['rule', 'count', 'add'], say: `The ${say(cards[i])} at index ${i} rules ${r - l - 1 === 1 ? 'only its own place' : `from index ${l + 1} to ${r - 1}`}, with ${moves === 1 ? 'one move' : `${moves} moves`}. Card times count makes ${say(Number(inside))}, and that times ${say(cards[i])} is ${say(Number(inside) * cards[i])}.`, vars: { i, total: rest(total) }, cards: { cells: cards, at: { i }, span: { territory: [l + 1, r - 1] }, tone: { now: [i], kept: [...done] } }, count: { cells: count, tone: { now: [i] } } }
          done.push(i)
        }
        yield { at: 'end', say: `Every card has settled its moves. The total is ${say(Number(total))}.`, vars: { total: rest(total) }, cards: { cells: cards, tone: { kept: done } }, count: { cells: Array(n).fill(null) } }
        return rest(total)
      },
      code: {
        python: `
from operator import mul

def all_scores(cards):
    n, total, waiting = len(cards), 0, []                 #@ begin
    for r in range(n + 1):
        while waiting and (r == n or cards[waiting[-1]] >= cards[r]):   #@ rule
            i = waiting.pop()                             #@ rule
            l = waiting[-1] if waiting else -1            #@ rule
            left = sum(map(mul, cards[l + 1:i + 1], range(1, i - l + 1)))    #@ count
            right = sum(map(mul, cards[i + 1:r], range(r - i - 1, 0, -1)))   #@ count
            total += cards[i] * (left * (r - i) + right * (i - l))        #@ add
        waiting.append(r)
    return total % 1_000_000_007                          #@ end
`,
        js: `
const M = 1000000007;

function allScores(cards) {
  const n = cards.length, waiting = [];
  let total = 0;                                          //@ begin
  for (let r = 0; r <= n; r++) {
    while (waiting.length && (r === n || cards[waiting.at(-1)] >= cards[r])) {   //@ rule
      const i = waiting.pop();                            //@ rule
      const l = waiting.length ? waiting.at(-1) : -1;     //@ rule
      let left = 0, right = 0;                            //@ count
      for (let j = l + 1; j <= i; j++) left = (left + cards[j] * (j - l)) % M;    //@ count
      for (let j = i + 1; j < r; j++) right = (right + cards[j] * (r - j)) % M;   //@ count
      const inside = (product(left, r - i) + product(right, i - l)) % M;          //@ add
      total = (total + product(inside, cards[i])) % M;    //@ add
    }
    waiting.push(r);
  }
  return total;                                           //@ end
}

function product(a, b) {
  return (((a * (b >>> 16)) % M) * 65536 + a * (b & 65535)) % M;
}
`,
        java: `
class Solution {
  static final long M = 1_000_000_007L;

  static int allScores(int[] cards) {
    int n = cards.length, top = 0;
    int[] waiting = new int[n + 1];
    long total = 0;                                       //@ begin
    for (int r = 0; r <= n; r++) {
      while (top > 0 && (r == n || cards[waiting[top - 1]] >= cards[r])) {   //@ rule
        int i = waiting[--top];                           //@ rule
        int l = top > 0 ? waiting[top - 1] : -1;          //@ rule
        long left = 0, right = 0;                         //@ count
        for (int j = l + 1; j <= i; j++) left = (left + (long) cards[j] * (j - l)) % M;   //@ count
        for (int j = i + 1; j < r; j++) right = (right + (long) cards[j] * (r - j)) % M;   //@ count
        long inside = (left * (r - i) + right * (i - l)) % M;   //@ add
        total = (total + inside * cards[i]) % M;          //@ add
      }
      waiting[top++] = r;
    }
    return (int) total;                                   //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int allScores(const vector<int>& cards) {
  const long long M = 1000000007;
  int n = cards.size();
  vector<int> waiting;
  long long total = 0;                                    //@ begin
  for (int r = 0; r <= n; r++) {
    while (!waiting.empty() && (r == n || cards[waiting.back()] >= cards[r])) {   //@ rule
      int i = waiting.back();                             //@ rule
      waiting.pop_back();                                 //@ rule
      int l = waiting.empty() ? -1 : waiting.back();      //@ rule
      long long left = 0, right = 0;                      //@ count
      for (int j = l + 1; j <= i; j++) left = (left + 1LL * cards[j] * (j - l)) % M;    //@ count
      for (int j = i + 1; j < r; j++) right = (right + 1LL * cards[j] * (r - j)) % M;   //@ count
      long long inside = (left * (r - i) + right * (i - l)) % M;   //@ add
      total = (total + inside * cards[i]) % M;            //@ add
    }
    waiting.push_back(r);
  }
  return total;                                           //@ end
}
`,
      },
    },
    {
      id: 'sums-of-sums',
      name: 'Settle each territory with sums of sums',
      time: 'O(n)', space: 'O(n)',
      cost: 'One walk for the sums, one for the stack. Each card is put on the stack and taken off once, and its whole territory is settled in a few steps.',
      idea: [
        'Draw a table with the left ends as rows and the right ends as columns. Above each column write what all cards up to this right end add up to. Beside each row write what all cards before this left end add up to. The sum of a move is then column minus row.',
        'The moves of one ruler fill a rectangle in this table: some neighbouring rows, some neighbouring columns. In the rectangle each column number appears once for each row, and each row number once for each column. So its sum is rows times the column numbers, minus columns times the row numbers.',
        'These numbers stand next to each other in one list, the prefix sums. Add this list up once more, and the sum of any neighbours in it is one subtraction. So there are two levels of sums, and the second one serves the first.',
      ],
      right: [
        'As before, every move belongs to one ruler only: the last of its smallest cards. So the rectangles cover the table without a gap and without an overlap.',
        'With l and r as borders, the left ends go from l + 1 to i and the right ends from i to r − 1. A left end a has the prefix sum number a, a right end b has number b + 1. So the rows use the numbers l + 1 to i and the columns i + 1 to r. They meet without a gap, and three values of the second list are enough: at l + 1, at i + 1 and at r + 1.',
      ],
      use: 'Whenever something is wanted for all stretches in which one value rules. Ask first how each stretch splits into a part of its left end and a part of its right end.',
      views: { cards: { type: 'row', label: 'cards, blue ones wait' }, moves: { type: 'grid', look: 'table', label: 'sum of each move = column − row' }, deep: { type: 'row', label: 'deep: prefix sums, added up once more' } },
      *steps({ cards }) {
        const n = cards.length, prefix = [0], deep = [0], done = [], rows = range(0, n).map(() => Array(n).fill(null))
        for (const x of cards) prefix.push(prefix.at(-1) + x)
        for (const x of prefix) deep.push(deep.at(-1) + x)
        let total = 0n
        const table = (now = []) => ({ rows: rows.map((r) => [...r]), top: prefix.slice(1), left: prefix.slice(0, n), tone: { gone: below(n), kept: [...done], good: now } })
        yield { at: 'sums', say: 'Above each column: all cards up to this right end. Beside each row: all cards before this left end.', vars: { total: 0 }, cards: { cells: cards }, moves: table(), deep: { cells: Array(n + 2).fill(null) } }
        yield { at: 'sums', say: 'These prefix sums are added up once more. Then the sum of neighbouring columns or rows is one subtraction.', vars: { total: 0 }, cards: { cells: cards }, moves: table(), deep: { cells: deep } }
        for (const { i, l, r, waiting } of settled(cards)) {
          if (i === undefined) {
            yield { at: 'wait', say: waiting.length > 1 ? `The ${say(cards[waiting.at(-2)])} on the stack is smaller than the ${say(cards[r])}, so it goes on ruling. The ${say(cards[r])} waits on top of it.` : `Nothing smaller waits. The ${say(cards[r])} at index ${r} may rule back to the first card.`, vars: { r, total: rest(total) }, cards: { cells: cards, at: { r }, tone: { pair: waiting.slice(0, -1), now: [r] } }, moves: table(), deep: { cells: deep } }
            continue
          }
          const left = i - l, right = r - i, columns = deep[r + 1] - deep[i + 1], lines = deep[i + 1] - deep[l + 1], inside = left * columns - right * lines, now = cellsOf(l + 1, i + 1, i, r)
          for (const [a, b] of now) rows[a][b] = prefix[b + 1] - prefix[a]
          total += BigInt(inside) * BigInt(cards[i])
          yield { at: 'rule', say: `The ${say(cards[i])} at index ${i} rules ${left} ${left === 1 ? 'row' : 'rows'} and ${right} ${right === 1 ? 'column' : 'columns'}: ${left} · ${say(columns)} − ${right} · ${say(lines)} = ${say(inside)}. Times ${say(cards[i])} that is ${say(inside * cards[i])}.`, vars: { i, l, r, total: rest(total) }, cards: { cells: cards, at: { i, ...(r < n ? { r } : {}) }, tone: { pair: waiting, now: [i] } }, moves: table(now), deep: { cells: deep, tone: { good: [l + 1, i + 1, r + 1] } } }
          done.push(...now)
        }
        yield { at: 'end', say: `The rectangles fill the table without a gap. All scores together make ${say(Number(total))}.`, vars: { total: rest(total) }, cards: { cells: cards }, moves: table(), deep: { cells: deep } }
        return rest(total)
      },
      code: {
        python: `
def all_scores(cards):
    n, deep, prefix = len(cards), [0], 0                  #@ sums
    for x in cards + [0]:                                 #@ sums
        deep.append(deep[-1] + prefix)                    #@ sums
        prefix += x                                       #@ sums
    total, waiting = 0, []
    for r in range(n + 1):
        while waiting and (r == n or cards[waiting[-1]] >= cards[r]):   #@ rule
            i = waiting.pop()                             #@ rule
            l = waiting[-1] if waiting else -1            #@ rule
            columns = deep[r + 1] - deep[i + 1]           #@ rule
            rows = deep[i + 1] - deep[l + 1]              #@ rule
            inside = (i - l) * columns - (r - i) * rows   #@ rule
            total += cards[i] * inside                    #@ rule
        waiting.append(r)                                 #@ wait
    return total % 1_000_000_007                          #@ end
`,
        js: `
const M = 1000000007;

function allScores(cards) {
  const n = cards.length, deep = [0], waiting = [];
  let prefix = 0, total = 0;                              //@ sums
  for (let k = 0; k <= n; k++) {                          //@ sums
    deep.push((deep[k] + prefix) % M);                    //@ sums
    if (k < n) prefix = (prefix + cards[k]) % M;          //@ sums
  }
  for (let r = 0; r <= n; r++) {
    while (waiting.length && (r === n || cards[waiting.at(-1)] >= cards[r])) {   //@ rule
      const i = waiting.pop();                            //@ rule
      const l = waiting.length ? waiting.at(-1) : -1;     //@ rule
      const columns = deep[r + 1] - deep[i + 1];          //@ rule
      const rows = deep[i + 1] - deep[l + 1];             //@ rule
      const inside = ((i - l) * columns - (r - i) * rows) % M;      //@ rule
      total = (total + product((inside + M) % M, cards[i])) % M;    //@ rule
    }
    waiting.push(r);                                      //@ wait
  }
  return total;                                           //@ end
}

function product(a, b) {
  return (((a * (b >>> 16)) % M) * 65536 + a * (b & 65535)) % M;
}
`,
        java: `
class Solution {
  static final long M = 1_000_000_007L;

  static int allScores(int[] cards) {
    int n = cards.length, top = 0;
    long[] deep = new long[n + 2];
    long prefix = 0, total = 0;                           //@ sums
    for (int k = 0; k <= n; k++) {                        //@ sums
      deep[k + 1] = (deep[k] + prefix) % M;               //@ sums
      if (k < n) prefix = (prefix + cards[k]) % M;        //@ sums
    }
    int[] waiting = new int[n + 1];
    for (int r = 0; r <= n; r++) {
      while (top > 0 && (r == n || cards[waiting[top - 1]] >= cards[r])) {   //@ rule
        int i = waiting[--top];                           //@ rule
        int l = top > 0 ? waiting[top - 1] : -1;          //@ rule
        long columns = deep[r + 1] - deep[i + 1];         //@ rule
        long rows = deep[i + 1] - deep[l + 1];            //@ rule
        long inside = ((i - l) * columns - (r - i) * rows) % M;   //@ rule
        total = (total + (inside + M) % M * cards[i]) % M;        //@ rule
      }
      waiting[top++] = r;                                 //@ wait
    }
    return (int) total;                                   //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int allScores(const vector<int>& cards) {
  const long long M = 1000000007;
  int n = cards.size();
  vector<long long> deep = {0};
  long long prefix = 0, total = 0;                        //@ sums
  for (int k = 0; k <= n; k++) {                          //@ sums
    deep.push_back((deep[k] + prefix) % M);               //@ sums
    if (k < n) prefix = (prefix + cards[k]) % M;          //@ sums
  }
  vector<int> waiting;
  for (int r = 0; r <= n; r++) {
    while (!waiting.empty() && (r == n || cards[waiting.back()] >= cards[r])) {   //@ rule
      int i = waiting.back();                             //@ rule
      waiting.pop_back();                                 //@ rule
      int l = waiting.empty() ? -1 : waiting.back();      //@ rule
      long long columns = deep[r + 1] - deep[i + 1];      //@ rule
      long long rows = deep[i + 1] - deep[l + 1];         //@ rule
      long long inside = ((i - l) * columns - (r - i) * rows) % M;   //@ rule
      total = (total + (inside + M) % M * cards[i]) % M;  //@ rule
    }
    waiting.push_back(r);                                 //@ wait
  }
  return total;                                           //@ end
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Multiplies with the smallest card only', js: variant({ inside: 'BigInt((i - l) * (r - i)) * BigInt(cards[i])' }) },
    { name: 'Gives a stretch to two equal cards', js: variant({ left: 'cards[l] >= cards[i]', right: 'cards[r] >= cards[i]', walk: true }) },
    { name: 'Leaves out stretches with two smallest cards', js: variant({ left: 'cards[l] > cards[i]', right: 'cards[r] > cards[i]', walk: true }) },
    { name: 'Settles only one card at the end', js: variant({ loop: 'for (let once = true; waiting.length && (r === n ? once : cards[waiting.at(-1)] >= cards[r]); once = false)' }) },
    { name: 'Begins the rows one place too early', js: variant({ inside: 'BigInt(i - l) * (deep[r + 1] - deep[i + 1]) - BigInt(r - i) * (deep[i + 1] - deep[Math.max(l, 0)])' }) },
    { name: 'Loses digits in large products', js: variant({ score: 'BigInt((Number(inside % M) * cards[i]) % 1000000007)' }) },
  ],
  mistakes: [
    { title: 'Giving a stretch to two cards', text: 'When a stretch has two smallest cards, only one of them may have it. Let an equal card be a border on one side and not on the other. Which side you choose does not matter, as long as it is always the same.', wrong: 'Gives a stretch to two equal cards', shows: { cards: [2, 2] } },
    { title: 'Making an equal card a border on both sides', text: 'Then a stretch with two smallest cards belongs to nobody and is missing in the total. This goes unnoticed until a test contains equal cards.', wrong: 'Leaves out stretches with two smallest cards', shows: { cards: [3, 5, 3] } },
    { title: 'Being one place off', text: 'A left end a takes away the cards before it, which is prefix sum number a. A right end b brings the cards up to and with b, and that is number b + 1. Write this down before you put it into the second list of sums.', wrong: 'Begins the rows one place too early', shows: { cards: [1, 2, 3] } },
    { title: 'Leaving cards on the stack', text: 'A card for which nothing smaller comes still waits at the end. Its right border is the end of the row. One more round with an empty place settles all that are left.', wrong: 'Settles only one card at the end', shows: { cards: [1, 2] } },
    { title: 'Forgetting that remainders can fall', text: 'A later remainder can be smaller than an earlier one, so their difference can be negative. In Java, C++ and JavaScript `%` then gives a negative number. Add 1,000,000,007 before you go on.' },
  ],
  questions: [
    { q: 'Why does the order of the two subtractions matter so little?', a: 'Because the prefix sums of the rows and of the columns lie next to each other in the list. The rows end at number i, the columns begin at number i + 1. So one value of the second list, the one at i + 1, is the border for both.' },
    { q: 'Can I do it without sums of sums?', a: 'Yes. Count how often each card lies in the moves of the ruler. Left of it these counts rise by the same step from card to card, so you need the sum of the cards and the sum of place times card. Two lists of simple prefix sums give both.' },
    { q: 'How would the largest card times the sum work?', a: 'In the same way, with all comparisons turned round. Then the cards on the stack fall from bottom to top, and a larger card ends a territory.' },
    { q: 'And the smallest times the largest?', a: 'That does not work with one ruler, because a stretch then has two of them with different territories. Cut the row in the middle and look at all stretches across the cut, or keep both stacks and change a tree of sums for each right end.' },
    { q: 'Where is the remainder allowed?', a: 'After every addition, subtraction and multiplication, because the result has the same remainder either way. Not before a comparison: the stack has to compare the cards themselves. Cards below 1,000,000,007 are their own remainder anyway.' },
  ],
  related: ['sum-of-all-stretch-minimums', 'largest-rectangle-under-a-skyline', 'sum-of-all-stretches', 'pairs-of-towers-that-see-each-other'],
}

// Cards s, 2s, 3s …: from place a on the smallest is a, and the sums from a to b are differences of triangle numbers
function risingTotal({ cards }) {
  const s = BigInt(cards[0])
  let ends = 0n, total = 0n
  for (let a = BigInt(cards.length), many = 1n; a > 0n; a--, many++) {
    ends += a * (a + 1n) / 2n
    total += a * (ends - many * (a * (a - 1n) / 2n))
  }
  return rest(total * s * s)
}

// The quick answer with one place spoiled. `walk`: the borders are looked for card by card, so that both comparisons can be changed.
function variant({ inside = 'BigInt(i - l) * (deep[r + 1] - deep[i + 1]) - BigInt(r - i) * (deep[i + 1] - deep[l + 1])', score = 'inside * BigInt(cards[i])', loop = 'while (waiting.length && (r === n || cards[waiting.at(-1)] >= cards[r]))', walk = false, left = '', right = '' }) {
  return walk ? `
function allScores(cards) {
  const M = 1000000007n, n = cards.length, deep = [0n, 0n], before = [], behind = [];
  let prefix = 0n, total = 0n;
  for (const x of cards) deep.push(deep.at(-1) + (prefix += BigInt(x)));
  for (let i = 0; i < n; i++) {
    let l = i - 1;
    while (l >= 0 && ${left}) l = before[l];
    before[i] = l;
  }
  for (let i = n - 1; i >= 0; i--) {
    let r = i + 1;
    while (r < n && ${right}) r = behind[r];
    behind[i] = r;
    const l = before[i], inside = ${inside};
    total += ${score};
  }
  return Number(total % M);
}
` : `
function allScores(cards) {
  const M = 1000000007n, n = cards.length, deep = [0n, 0n], waiting = [];
  let prefix = 0n, total = 0n;
  for (const x of cards) deep.push(deep.at(-1) + (prefix += BigInt(x)));
  for (let r = 0; r <= n; r++) {
    ${loop} {
      const i = waiting.pop(), l = waiting.length ? waiting.at(-1) : -1;
      const inside = ${inside};
      total += ${score};
    }
    waiting.push(r);
  }
  return Number(total % M);
}
`
}
