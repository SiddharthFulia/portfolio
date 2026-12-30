const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const cardsOf = (n) => `${n} ${n === 1 ? 'card' : 'cards'}`
const sumOf = (list) => list.reduce((a, b) => a + b, 0)
const plus = (list) => list.map((x, i) => (x < 0 ? `${i ? '− ' : '−'}${-x}` : `${i ? '+ ' : ''}${x}`)).join(' ') || '0'
const minus = (x) => (x < 0 ? `−${-x}` : `${x}`)

export default {
  rank: 210,
  title: 'Best k cards from both ends',
  also: ['maximum points you can obtain from cards', 'take k elements from the left or right end'],
  level: 'medium',
  tags: ['sliding window', 'recursion'],
  topics: ['arrays'],
  about: 'From a row of cards you take exactly k, each time the first or the last one. Find the largest total of points.',

  task: [
    'Cards lie face up in a row, and `cards` gives the points on each of them. Some have points below 0. You take exactly `k` cards, one after the other. Each time you may take only the first or the last card of those that still lie there.',
    'Return the largest total of points that you can collect.',
  ],
  call: {
    name: 'bestCards',
    takes: {
      cards: { type: 'int[]', label: 'Points on the cards', min: -1000, max: 1000, least: 1, upTo: 100000, most: 9 },
      k: { type: 'int', label: 'Cards to take k', min: 1, max: 100000, most: 3 },
    },
    gives: 'int',
    valid: ({ cards, k }) => (k > cards.length ? `Cards to take k: there ${cards.length === 1 ? 'is only 1 card' : `are only ${cards.length} cards`}, so k can be ${cards.length} at most.` : undefined),
  },
  examples: [
    { in: { cards: [4, 3, -1, 2, 9, 1], k: 3 }, out: 14, why: 'Take the 4 in front and the 1 and the 9 at the back. Whoever always takes the larger end gets 4, 3 and 1, and never comes to the 9.' },
    { in: { cards: [1, 2, 0, 8], k: 2 }, out: 9, why: 'One from each end, 1 + 8. The 2 and the 8 are the largest cards, but the 2 lies behind the 1.' },
    { in: { cards: [0, 2, 1, 8], k: 2 }, out: 9, why: 'Both cards from the back, 8 + 1. You need not take anything from the front.' },
    { in: { cards: [-3, -1, -5, -2], k: 2 }, out: -4, why: 'You have to take two cards, and all of them cost points. −3 and −1 cost the least.' },
  ],
  limits: [
    { is: '1 to 100,000 cards, k from 1 to their number', so: 'With two choices for each of 50,000 cards, nobody can go through all orders.', met: ({ cards, k }) => cards.length === 100000 && k === 50000 },
    { is: 'Points from -1,000 to 1,000', so: 'The best total can lie below 0. It is at most 100,000,000 and fits into 32 bits.' },
  ],
  hints: [
    'Take two cards from the front and one from the back, in three different orders. What changes, and what does not?',
    'So only one number matters: how many of the k cards come from the front. How many possible answers are there?',
    'Compare “i cards from the front” with “i − 1 cards from the front”. Which two cards make the difference?',
  ],
  asks: {
    views: { cards: { type: 'row', label: 'points on the cards' } },
    *steps({ cards }) {
      const draw = (say, tone = {}, vars = {}) => ({ say, vars, cards: { cells: cards, tone } })
      yield draw('Six cards with points on them, one of them below 0. You take exactly three and want as many points as possible.')
      yield draw('Only the first and the last card can be taken, now the 4 or the 1.', { now: [0, 5] })
      yield draw('Say you take the 4. Then the 3 is the first one, and you choose between the 3 and the 1.', { good: [0], now: [1, 5] }, { points: 4 })
      yield draw('The 9 cannot be taken as long as the 1 lies behind it. Picking the three best cards is not allowed.', { good: [0], bad: [4], now: [1, 5] }, { points: 4 })
      yield draw('So take the 1 first, although it brings little, and then the 9.', { good: [0, 5, 4], now: [1, 3] }, { points: 14 })
      yield draw('4 + 1 + 9 = 14 is the best total for three cards. That is the answer.', { good: [0, 5, 4], gone: [1, 2, 3] }, { answer: 14 })
    },
  },
  cases: [
    { name: 'One card', in: { cards: [-7], k: 1 } },
    { name: 'All cards have to be taken', in: { cards: [3, -8, 2, 4], k: 4 } },
    { name: 'The best ones lie in front', in: { cards: [9, 8, 1, 1, 1], k: 2 } },
    { name: 'The best ones lie at the back', in: { cards: [1, 1, 1, 8, 9], k: 2 } },
    { name: 'A large card out of reach', in: { cards: [1, 1, 2, 99, 1, 1, 1], k: 3 } },
    { name: 'A bad card in front of a good one', in: { cards: [4, 4, 0, 0, 20, -9], k: 3 } },
    { name: 'All cards alike', in: { cards: [5, 5, 5, 5, 5], k: 3 } },
    { name: 'Every total lies below 0', in: { cards: [-2, -9, -4, -4, -6, -1], k: 5 } },
    { name: 'Smallest and largest points', in: { cards: [1000, -1000, 1000, -1000], k: 3 } },
  ],
  large: [100000],
  random: (r, n = r.int(1, 8)) => ({ cards: r.ints(n, n > 10 ? -1000 : -4, n > 10 ? 1000 : 9), k: n > 10 ? n >> 2 : r.int(1, Math.min(3, n)) }),
  worst: (n) => ({ cards: Array.from({ length: n }, (_, i) => ((i * 37) % 201) - 100), k: Math.max(1, n >> 1) }),

  approaches: [
    {
      id: 'try-every-order',
      name: 'Try front and back each time',
      time: 'O(2ᵏ)', space: 'O(k)',
      cost: 'Each card taken doubles the number of ways: 8 for three cards, over a million for 20. The calls go k deep.',
      idea: [
        'Play it through. For the next card there are two choices, the first one or the last one. Try both, and after each choice go on in the same way with the rest of the row.',
        'When `k` cards are taken, the total is fixed. Each choice reports the better of its two results back, so the best total arrives at the beginning.',
      ],
      right: 'Every order in which you can take the cards is a way down in this tree, and each of them is walked. At every fork the better side is kept, so the best of all ways cannot get lost.',
      use: 'For k up to about 20, and to see what is wasted: many ways in the tree end with the very same cards.',
      views: { cards: { type: 'row', label: 'points on the cards' }, tree: { type: 'tree', label: 'total after each choice, front card to the left' } },
      *steps({ cards, k }) {
        const n = cards.length, size = 2 ** (k + 1) - 1, cells = Array(size).fill('?'), kids = range(0, size).map((i) => (2 * i + 2 < size ? [2 * i + 1, 2 * i + 2] : []))
        const draw = (at, say, id, left, right, tree, more = {}) => ({ at, say, vars: { left, right, togo: k - Math.floor(Math.log2(id + 1)) }, cards: { cells: cards, at: { left, right }, tone: { good: [...range(0, left), ...range(right + 1, n)], ...more } }, tree: { cells, kids, root: 0, tone: tree } })
        function* walk(id, left, right, togo, sum) {
          cells[id] = sum
          const f = cards[left], b = cards[right]
          if (togo === 1) {
            cells[2 * id + 1] = sum + f
            cells[2 * id + 2] = sum + b
            const top = Math.max(sum + f, sum + b)
            yield draw(['none', 'front', 'back', 'better'], `${id ? `With ${minus(sum)} so far, one card is missing` : 'Only one card is to be taken'}. ${minus(f)} from the front makes ${minus(sum + f)}, ${minus(b)} from the back makes ${minus(sum + b)}. Report ${minus(top)}.`, id, left, right, { now: [id], good: [f >= b ? 2 * id + 1 : 2 * id + 2] }, { now: [...new Set([left, right])] })
            return top
          }
          yield draw('front', `${id ? `${minus(sum)} so far` : 'Nothing is taken yet'}, ${togo} cards to go. Try the front card first, the ${minus(f)}.`, id, left, right, { now: [id], pair: [2 * id + 1] }, { now: [left] })
          const a = yield* walk(2 * id + 1, left + 1, right, togo - 1, sum + f)
          yield draw('back', `The front card leads to ${minus(a)} at best. Put it back and try the last card, the ${minus(b)}.`, id, left, right, { now: [id], pair: [2 * id + 2] }, { now: [right] })
          const c = yield* walk(2 * id + 2, left, right - 1, togo - 1, sum + b)
          yield draw('better', `From here it is ${minus(a)} with the front card and ${minus(c)} with the last one. Report ${minus(Math.max(a, c))}.`, id, left, right, { now: [id], good: [a >= c ? 2 * id + 1 : 2 * id + 2] })
          return Math.max(a, c)
        }
        const best = yield* walk(0, 0, n - 1, k, 0)
        const leaves = cells.slice(size >> 1)
        yield { at: 'better', say: `All ${2 ** k} orders are done. ${new Set(leaves).size < leaves.length ? 'Some totals stand there more than once, because only the order was another. ' : ''}The best total is ${minus(best)}.`, vars: { best }, cards: { cells: cards }, tree: { cells, kids, root: 0, tone: { good: [(size >> 1) + leaves.indexOf(best)] } } }
        return best
      },
      code: {
        python: `
def best_cards(cards, k):
    def best(left, right, togo, total):
        if togo == 0:                            #@ none
            return total                         #@ none
        front = best(left + 1, right, togo - 1, total + cards[left])    #@ front
        back = best(left, right - 1, togo - 1, total + cards[right])    #@ back
        return max(front, back)                  #@ better

    return best(0, len(cards) - 1, k, 0)
`,
        js: `
function bestCards(cards, k) {
  const best = (left, right, togo, total) => {
    if (togo === 0) return total;                //@ none
    const front = best(left + 1, right, togo - 1, total + cards[left]);   //@ front
    const back = best(left, right - 1, togo - 1, total + cards[right]);   //@ back
    return Math.max(front, back);                //@ better
  };
  return best(0, cards.length - 1, k, 0);
}
`,
        java: `
class Solution {
  static int best(int[] cards, int left, int right, int togo, int total) {
    if (togo == 0) return total;                 //@ none
    int front = best(cards, left + 1, right, togo - 1, total + cards[left]);   //@ front
    int back = best(cards, left, right - 1, togo - 1, total + cards[right]);   //@ back
    return Math.max(front, back);                //@ better
  }

  static int bestCards(int[] cards, int k) {
    return best(cards, 0, cards.length - 1, k, 0);
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int best(const vector<int>& cards, int left, int right, int togo, int total) {
  if (togo == 0) return total;                   //@ none
  int front = best(cards, left + 1, right, togo - 1, total + cards[left]);   //@ front
  int back = best(cards, left, right - 1, togo - 1, total + cards[right]);   //@ back
  return max(front, back);                       //@ better
}

int bestCards(const vector<int>& cards, int k) {
  return best(cards, 0, cards.size() - 1, k, 0);
}
`,
      },
    },
    {
      id: 'cheapest-middle',
      name: 'Look at the cards that stay',
      time: 'O(n)', space: 'O(1)',
      cost: 'One walk for the sum of all cards and one for the window of those that stay. How large k is does not matter.',
      idea: [
        'Whatever you do, the cards that stay lie side by side: n − k neighbours somewhere in the row. And what you have is the sum of all cards less the sum of these.',
        'So leave the cheapest middle. Slide a window of n − k cards from the front to the back, keep its sum up to date, and remember the smallest one.',
      ],
      right: 'Taking from the two ends always leaves one block of n − k neighbours. The other way round, each such block can be left: take what lies before it from the front and the rest from the back, k cards in all. All cards together have a fixed sum, so the largest total belongs to the smallest middle.',
      use: 'When you think in windows, or when k is nearly n, so that only few cards stay.',
      views: { cards: { type: 'row', label: 'points on the cards' } },
      *steps({ cards, k }) {
        const n = cards.length, rest = n - k, total = sumOf(cards)
        const draw = (at, say, from, vars, tone) => ({ at, say, vars, cards: { cells: cards, span: rest ? { stays: [from, from + rest - 1] } : {}, tone: tone ?? { good: range(0, n).filter((i) => i < from || i >= from + rest) } } })
        yield { at: 'total', say: `All cards together have ${minus(total)} points. ${rest ? `${cardsOf(rest)} will stay, so we look for the cheapest ${rest === 1 ? 'one' : `${rest} neighbours`}.` : 'None of them will stay.'}`, vars: { total, rest }, cards: { cells: cards } }
        let middle = sumOf(cards.slice(0, rest)), cheapest = middle, place = 0
        yield draw('first', rest ? `First the window stands in front: ${plus(cards.slice(0, rest))} = ${minus(middle)}. That means taking all ${k} from the back, ${minus(total - middle)} points.` : 'The window is empty and has the sum 0.', 0, { total, middle, cheapest })
        for (let i = rest; i < n; i++) {
          const out = cards[i - rest], from = i - rest + 1
          middle += cards[i] - out
          const less = middle < cheapest
          if (less) { cheapest = middle; place = from }
          if (!rest) continue
          yield draw(['slide', 'keep'], `The ${minus(cards[i])} comes in and the ${minus(out)} goes out: the middle has ${minus(middle)}. You would have ${minus(total)} ${middle < 0 ? `+ ${-middle}` : `− ${middle}`} = ${minus(total - middle)}${less ? ', the best so far.' : `, the best stays ${minus(total - cheapest)}.`}`, from, { total, middle, cheapest }, { [less ? 'good' : 'pair']: range(0, n).filter((j) => j < from || j > i) })
        }
        yield draw('end', rest ? `The cheapest middle has ${minus(cheapest)}. ${minus(total)} ${cheapest < 0 ? `+ ${-cheapest}` : `− ${cheapest}`} = ${minus(total - cheapest)} is the largest total.` : `You take everything, so the answer is ${minus(total)}.`, place, { total, cheapest })
        return total - cheapest
      },
      code: {
        python: `
def best_cards(cards, k):
    rest = len(cards) - k
    total = sum(cards)                           #@ total
    middle = sum(cards[:rest])                   #@ first
    cheapest = middle                            #@ first
    for i in range(rest, len(cards)):
        middle += cards[i] - cards[i - rest]     #@ slide
        cheapest = min(cheapest, middle)         #@ keep
    return total - cheapest                      #@ end
`,
        js: `
function bestCards(cards, k) {
  const rest = cards.length - k;
  let total = 0, middle = 0;
  for (const points of cards) total += points;   //@ total
  for (let i = 0; i < rest; i++) middle += cards[i];   //@ first
  let cheapest = middle;                         //@ first
  for (let i = rest; i < cards.length; i++) {
    middle += cards[i] - cards[i - rest];        //@ slide
    cheapest = Math.min(cheapest, middle);       //@ keep
  }
  return total - cheapest;                       //@ end
}
`,
        java: `
class Solution {
  static int bestCards(int[] cards, int k) {
    int rest = cards.length - k, total = 0, middle = 0;
    for (int points : cards) total += points;    //@ total
    for (int i = 0; i < rest; i++) middle += cards[i];   //@ first
    int cheapest = middle;                       //@ first
    for (int i = rest; i < cards.length; i++) {
      middle += cards[i] - cards[i - rest];      //@ slide
      cheapest = Math.min(cheapest, middle);     //@ keep
    }
    return total - cheapest;                     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int bestCards(const vector<int>& cards, int k) {
  int n = cards.size(), rest = n - k, total = 0, middle = 0;
  for (int points : cards) total += points;      //@ total
  for (int i = 0; i < rest; i++) middle += cards[i];   //@ first
  int cheapest = middle;                         //@ first
  for (int i = rest; i < n; i++) {
    middle += cards[i] - cards[i - rest];        //@ slide
    cheapest = min(cheapest, middle);            //@ keep
  }
  return total - cheapest;                       //@ end
}
`,
      },
    },
    {
      id: 'exchange-one-by-one',
      name: 'From all in front to all at the back',
      time: 'O(k)', space: 'O(1)',
      cost: 'k additions for the start and k exchanges. The cards in the middle are never looked at.',
      idea: [
        'The order does not matter, only how many of the k cards come from the front. That can be k, k − 1 and so on down to 0, so there are just k + 1 possible hands.',
        'Begin with the first k cards. To get to the next hand, lay the last card from the front back and take the next one from the back instead. Two numbers change, so the new total takes one step.',
        'Remember the best of the k + 1 totals.',
      ],
      right: 'A hand with i cards from the front has exactly the first i and the last k − i cards, in whatever order they were taken. So the k + 1 hands are all there are. Each exchange turns the hand for i into the hand for i − 1, and none is left out.',
      use: 'The shortest way, and the quickest when k is small and the row is long.',
      views: { cards: { type: 'row', label: 'points on the cards' } },
      *steps({ cards, k }) {
        const n = cards.length
        let sum = sumOf(cards.slice(0, k)), best = sum
        yield { at: 'front', say: `All ${k} from the front: ${plus(cards.slice(0, k))} = ${minus(sum)}. That is the first hand and the best so far.`, vars: { back: 0, sum, best }, cards: { cells: cards, tone: { good: range(0, k) } } }
        let top = 0
        for (let back = 1; back <= k; back++) {
          const out = k - back, into = n - back
          sum += cards[into] - cards[out]
          const more = sum > best
          if (more) { best = sum; top = back }
          const hand = [...range(0, out), ...range(into, n)]
          yield { at: ['swap', 'best'], say: `${out === into ? `Card ${out} is the only one left, so it is laid back and taken again.` : `Lay the ${minus(cards[out])} back and take the ${minus(cards[into])} from the back.`} ${out} from the front, ${back} from the back: ${minus(sum)}${more ? ', the best so far.' : `. The best stays ${minus(best)}.`}`, vars: { back, sum, best }, cards: { cells: cards, tone: { [more ? 'good' : 'pair']: hand, ...(out !== into && !hand.includes(out) && { bad: [out] }) } } }
        }
        yield { at: 'end', say: `All ${k + 1} hands were compared. The best one takes ${k - top} from the front and ${top} from the back and has ${minus(best)} points.`, vars: { best }, cards: { cells: cards, tone: { good: [...range(0, k - top), ...range(n - top, n)] } } }
        return best
      },
      code: {
        python: `
def best_cards(cards, k):
    total = sum(cards[:k])                       #@ front
    best = total                                 #@ front
    for back in range(1, k + 1):
        total += cards[-back] - cards[k - back]  #@ swap
        best = max(best, total)                  #@ best
    return best                                  #@ end
`,
        js: `
function bestCards(cards, k) {
  let sum = 0;
  for (let i = 0; i < k; i++) sum += cards[i];   //@ front
  let best = sum;                                //@ front
  for (let back = 1; back <= k; back++) {
    sum += cards[cards.length - back] - cards[k - back];   //@ swap
    best = Math.max(best, sum);                  //@ best
  }
  return best;                                   //@ end
}
`,
        java: `
class Solution {
  static int bestCards(int[] cards, int k) {
    int sum = 0;
    for (int i = 0; i < k; i++) sum += cards[i]; //@ front
    int best = sum;                              //@ front
    for (int back = 1; back <= k; back++) {
      sum += cards[cards.length - back] - cards[k - back];   //@ swap
      best = Math.max(best, sum);                //@ best
    }
    return best;                                 //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int bestCards(const vector<int>& cards, int k) {
  int n = cards.size(), sum = 0;
  for (int i = 0; i < k; i++) sum += cards[i];   //@ front
  int best = sum;                                //@ front
  for (int back = 1; back <= k; back++) {
    sum += cards[n - back] - cards[k - back];    //@ swap
    best = max(best, sum);                       //@ best
  }
  return best;                                   //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Always takes the larger of the two ends',
      js: `
function bestCards(cards, k) {
  let left = 0, right = cards.length - 1, sum = 0;
  while (k--) sum += cards[left] >= cards[right] ? cards[left++] : cards[right--];
  return sum;
}
`,
    },
    {
      name: 'Takes the k largest cards wherever they lie',
      js: `
function bestCards(cards, k) {
  return [...cards].sort((a, b) => b - a).slice(0, k).reduce((a, b) => a + b, 0);
}
`,
    },
    {
      name: 'Always takes at least one card from the front',
      js: `
function bestCards(cards, k) {
  let sum = 0;
  for (let i = 0; i < k; i++) sum += cards[i];
  let best = sum;
  for (let back = 1; back < k; back++) {
    sum += cards[cards.length - back] - cards[k - back];
    best = Math.max(best, sum);
  }
  return best;
}
`,
    },
    {
      name: 'Begins with 0 as the best total',
      js: `
function bestCards(cards, k) {
  let sum = 0, best = 0;
  for (let i = 0; i < k; i++) sum += cards[i];
  for (let back = 0; back <= k; back++) {
    if (back) sum += cards[cards.length - back] - cards[k - back];
    best = Math.max(best, sum);
  }
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking the larger end each time', text: 'A small card at the end may hide a large one. The step that looks best now can close the way to it, because every card taken counts towards the k.', wrong: 'Always takes the larger of the two ends', shows: { cards: [2, 2, 9, 1], k: 2 } },
    { title: 'Picking from the middle', text: 'Sorting the cards and adding the largest k ignores the rule. A card in the middle can only be had together with everything before it or everything behind it.', wrong: 'Takes the k largest cards wherever they lie', shows: { cards: [1, 7, 1, 1], k: 1 } },
    { title: 'Forgetting one of the two ends', text: 'There are k + 1 hands, not k: from “all from the front” to “none from the front”. A loop that stops one step early never looks at the last one.', wrong: 'Always takes at least one card from the front', shows: { cards: [1, 2, 9], k: 1 } },
    { title: 'Starting the best total at 0', text: 'If every card costs points, 0 is larger than any total you can reach, and it is returned although you have to take cards. Start with a real hand.', wrong: 'Begins with 0 as the best total', shows: { cards: [-3, -1, -5, -2], k: 2 } },
  ],
  questions: [
    { q: 'Why does the order of taking not matter?', a: 'Because a card from the front does not change what lies at the back, and the other way round. After two from the front and one from the back, the same three cards are gone, whichever came first.' },
    { q: 'Is this a sliding window at all?', a: 'It is two windows in one. The cards that stay are a window that slides through the row. And if you lay the row twice one behind the other, the cards you take are a window of length k around the seam.' },
    { q: 'What changes when two players take turns?', a: 'Then the order matters, because the other one takes what you leave. The exchange of single cards does not help there. You need a table with the best result for each piece of the row that can be left.' },
    { q: 'What if I may take at most k cards instead of exactly k?', a: 'Then add up the front cards and remember for each number of cards the best total up to there, and the same from the back. For each i, combine the best of at most i in front with the best of at most k − i at the back.' },
    { q: 'How do I find out which cards to take?', a: 'Remember the number of cards from the back whenever the best total grows. With `back` of them, take the first `k - back` cards and the last `back` cards.' },
  ],
  related: ['largest-sum-of-k-neighbours', 'rotate-a-list-by-k'],
}
