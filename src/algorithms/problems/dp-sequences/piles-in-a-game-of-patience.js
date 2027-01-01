const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const piles = (n) => (n === 1 ? '1 pile' : `${n} piles`)

export default {
  rank: 145,
  title: 'How many piles in a game of patience',
  known: ['patience sorting'],
  also: ['patience card game piles', 'piles of cards'],
  level: 'easy',
  sections: ['binary-search'],
  tags: ['greedy', 'binary search', 'simulation'],
  topics: ['dp-lis', 'searching'],
  about: 'Put each card on the leftmost pile whose top card is not smaller, or open a new pile. Count the piles.',

  task: [
    'You take the `cards` one after another and lay them on piles that stand side by side. A card may go on a pile if the card on top of it is larger or equal. If several piles would do, take the leftmost one. If none does, open a new pile at the right end.',
    'Return how many piles there are after the last card.',
  ],
  call: {
    name: 'countPiles',
    takes: { cards: { type: 'int[]', label: 'Cards', min: 1, max: 1000000, least: 1, upTo: 50000, most: 9 } },
    gives: 'int',
  },
  examples: [
    { in: { cards: [8, 3, 9, 1, 5, 10, 6, 7] }, out: 4, why: 'The piles are 8, 3, 1 and 9, 5 and 10, 6 and 7. The cards 8, 9, 10 and 7 had to open a new one.' },
    { in: { cards: [6, 6, 2, 6] }, out: 2, why: 'The second 6 may lie on the first one, because equal is allowed. The last 6 cannot lie on the 2.' },
    { in: { cards: [9, 5, 4, 1] }, out: 1, why: 'Every card is smaller than the one before, so all go on one pile.' },
  ],
  limits: [
    { is: '1 to 50,000 cards', so: 'If every card opens a pile, looking at all piles each time takes 1.25 billion steps.' },
    { is: 'Card values from 1 to 1,000,000', so: 'The same value can come several times. Equal cards may lie on each other.' },
  ],
  hints: [
    'Which cards of a pile do you still have to look at? The ones below the top card never matter again.',
    'Write down only the top cards, from left to right, and watch them for a few cards. What do you notice about their order?',
    'If the top cards are in rising order, you need not look at all of them to find the first one that is large enough.',
  ],
  asks: {
    views: { cards: { type: 'row', label: 'cards' }, piles: { type: 'grid', label: 'piles on their side, top card on the right' } },
    *steps({ cards }) {
      const draw = (say, k, rows, tone = {}) => ({ say, cards: { cells: cards, tone: k === undefined ? {} : { gone: range(0, k), now: k < cards.length ? [k] : [] } }, piles: { rows, left: rows.map((_, i) => String(i)), tone } })
      yield draw('Eight cards are laid on piles, one after the other. The first one opens pile 0.', 0, [[8]], { good: [[0, 0]] })
      yield draw('3 may go on the 8, because the 8 is larger. That is the leftmost pile that fits.', 1, [[8, 3]], { good: [[0, 1]] })
      yield draw('9 may not go on the 3. It opens a new pile on the right.', 2, [[8, 3], [9]], { bad: [[0, 1]], good: [[1, 0]] })
      yield draw('You may not choose freely. 1 fits on both piles, so laying it on the 9 is wrong.', 3, [[8, 3], [9, 1]], { bad: [[1, 1]] })
      yield draw('It has to go on the leftmost one, on the 3.', 3, [[8, 3, 1], [9]], { good: [[0, 2]] })
      yield draw('After all eight cards there are 4 piles. Return this number.', 8, [[8, 3, 1], [9, 5], [10, 6], [7]], { good: [[0, 0], [1, 0], [2, 0], [3, 0]] })
    },
  },
  cases: [
    { name: 'One card', in: { cards: [5] } },
    { name: 'Rising cards', in: { cards: [1, 2, 3, 4, 5] } },
    { name: 'All cards equal', in: { cards: [4, 4, 4, 4] } },
    { name: 'Two piles are covered in turn', in: { cards: [5, 8, 3, 4, 6] } },
    { name: 'Low card, then up again', in: { cards: [2, 5, 9, 1, 6, 7] } },
    { name: 'Each value twice', in: { cards: [1, 1, 2, 2, 3, 3] } },
    { name: 'Smallest and largest card', in: { cards: [1000000, 1, 1000000, 1] } },
    { name: 'New cards after low ones', in: { cards: [7, 2, 8, 1, 3, 9, 4] } },
  ],
  large: [1000, 50000],
  random: (r, n = r.int(1, 9)) => ({ cards: r.ints(n, 1, n > 9 ? 1000000 : r.pick([4, 9, 30])) }),
  worst: (n) => ({ cards: range(1, n + 1) }),

  approaches: [
    {
      id: 'look-at-every-pile',
      name: 'Look at the piles from the left',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For each card up to all piles are looked at. In the worst case every card opens a pile, and then there are 1 + 2 + … + n looks.',
      idea: [
        'Do what the rule says. For each card go along the piles from the left until one has a top card that is not smaller, and put the card there. If you get past the last one, open a new pile.',
        'Of a pile you only ever need the top card. So a list `tops` with one number for each pile is enough, and putting a card on a pile means replacing that number.',
      ],
      right: 'The first pile that fits when you go from the left is the leftmost one that fits, which is what the rule asks for. Cards below the top can never decide anything again, so nothing is lost by forgetting them.',
      use: 'For a real deck of cards. With 52 cards nobody needs anything faster.',
      views: { cards: { type: 'row', label: 'cards' }, piles: { type: 'grid', label: 'piles on their side, top card on the right' } },
      *steps({ cards }) {
        const rows = []
        for (const [k, card] of cards.entries()) {
          let at = 0
          while (at < rows.length && rows[at].at(-1) < card) at++
          const small = range(0, at), fresh = at === rows.length, top = fresh ? 0 : rows[at].at(-1)
          const bad = small.map((r) => [r, rows[r].length - 1])
          if (fresh) rows.push([card]); else rows[at].push(card)
          const passed = small.length > 1 ? `The top cards ${small.map((r) => rows[r].at(-1)).join(', ')} are smaller than ${card}. ` : small.length ? `The top card ${rows[0].at(-1)} is smaller than ${card}. ` : ''
          yield { at: fresh ? ['look', 'open'] : ['look', 'put'], say: `${passed}${fresh ? `${k ? 'No pile fits, so open' : `${card} is the first card and opens`} pile ${at}.` : `${passed ? `Pile ${at}` : 'Pile 0'} shows ${top}, so ${card} goes there.`}`, vars: { card, pile: at }, cards: { cells: cards, tone: { gone: range(0, k), now: [k] } }, piles: { rows, left: rows.map((_, i) => String(i)), tone: { bad, good: [[at, rows[at].length - 1]] } } }
        }
        yield { at: 'end', say: `All cards are laid. There ${rows.length === 1 ? 'is' : 'are'} ${piles(rows.length)}.`, vars: { piles: rows.length }, cards: { cells: cards, tone: { gone: range(0, cards.length) } }, piles: { rows, left: rows.map((_, i) => String(i)), tone: { good: rows.map((_, r) => [r, 0]) } } }
        return rows.length
      },
      code: {
        python: `
def count_piles(cards):
    tops = []
    for card in cards:
        pile = 0
        while pile < len(tops) and tops[pile] < card:   #@ look
            pile += 1                                   #@ look
        if pile == len(tops):
            tops.append(card)                           #@ open
        else:
            tops[pile] = card                           #@ put
    return len(tops)                                    #@ end
`,
        js: `
function countPiles(cards) {
  const tops = [];
  for (const card of cards) {
    let pile = 0;
    while (pile < tops.length && tops[pile] < card) pile++;   //@ look
    if (pile === tops.length) {
      tops.push(card);                                  //@ open
    } else {
      tops[pile] = card;                                //@ put
    }
  }
  return tops.length;                                   //@ end
}
`,
        java: `
class Solution {
  static int countPiles(int[] cards) {
    int[] tops = new int[cards.length];
    int count = 0;
    for (int card : cards) {
      int pile = 0;
      while (pile < count && tops[pile] < card) pile++;   //@ look
      if (pile == count) {
        tops[count++] = card;                           //@ open
      } else {
        tops[pile] = card;                              //@ put
      }
    }
    return count;                                       //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int countPiles(const vector<int>& cards) {
  vector<int> tops;
  for (int card : cards) {
    size_t pile = 0;
    while (pile < tops.size() && tops[pile] < card) pile++;   //@ look
    if (pile == tops.size()) {
      tops.push_back(card);                             //@ open
    } else {
      tops[pile] = card;                                //@ put
    }
  }
  return tops.size();                                   //@ end
}
`,
      },
    },
    {
      id: 'halve-the-tops',
      name: 'The top cards are in order, so halve',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'One binary search for each card. With 50,000 piles that is 16 looks instead of up to 50,000.',
      idea: [
        'Write down the top cards from left to right: they always rise. So the piles that are too small stand on the left, those that fit on the right, and you look for the border between them.',
        'Look at the pile in the middle. If its top is smaller than the card, the border is further right, otherwise it is here or further left. Each look halves what is left.',
      ],
      right: 'The order never breaks. A card goes on the first top that is not smaller, so all tops on its left are smaller than the card. The top it covers was smaller than those on its right, and the card is not larger than it, so they stay larger. A new pile is only opened when all tops are smaller. That is why the search by halves finds the same pile as the walk from the left.',
      use: 'For long rows, and as the fast way to the length of the longest increasing subsequence, which is the same number.',
      views: { cards: { type: 'row', label: 'cards' }, tops: { type: 'row', label: 'tops: the top card of each pile' } },
      *steps({ cards }) {
        const tops = []
        const draw = (at, say, k, vars, inTops) => ({ at, say, vars, cards: { cells: cards, tone: { gone: range(0, k), now: k < cards.length ? [k] : [] } }, tops: { cells: tops, ...inTops } })
        for (const [k, card] of cards.entries()) {
          let low = 0, high = tops.length
          if (!tops.length) yield draw('start', `There is no pile yet, so there is nothing to search for ${card}.`, k, { card, low, high }, { at: {}, tone: {} })
          while (low < high) {
            const middle = (low + high) >> 1, small = tops[middle] < card
            const inside = range(low, high)
            yield draw([...(low === 0 && high === tops.length ? ['start'] : []), 'look', small ? 'right' : 'left'], `${card}: pile ${middle} shows ${tops[middle]}. ${small ? `That is smaller, so it is out, and all on its left too.` : `The card fits here. ${middle > low ? 'Is there one further left that fits as well?' : 'No pile further left is in question.'}`}`, k, { card, low, high }, { at: { middle }, tone: { kept: inside, gone: range(0, low).concat(range(high, tops.length)), [small ? 'bad' : 'good']: [middle] } })
            if (small) low = middle + 1; else high = middle
          }
          const fresh = low === tops.length, old = tops[low]
          tops[low] = card
          yield draw(fresh ? 'open' : 'put', fresh ? `${k ? `All tops are smaller than ${card}, so it` : `${card}`} opens pile ${low}.` : old === card ? `${card} goes on pile ${low}, which showed ${old} already.` : `${card} goes on pile ${low} and covers the ${old}. The tops still rise from left to right.`, k, { card, pile: low }, { at: {}, tone: { good: [low] } })
        }
        yield draw('end', `${tops.length === 1 ? 'There is 1 top card' : `There are ${tops.length} top cards`}, so ${piles(tops.length)}.`, cards.length, { piles: tops.length }, { at: {}, tone: { good: range(0, tops.length) } })
        return tops.length
      },
      code: {
        python: `
def count_piles(cards):
    tops = []
    for card in cards:
        low, high = 0, len(tops)                 #@ start
        while low < high:
            middle = (low + high) // 2 #@ look
            if tops[middle] < card: #@ look
                low = middle + 1                 #@ right
            else:
                high = middle                    #@ left
        if low == len(tops):
            tops.append(card)                    #@ open
        else:
            tops[low] = card                     #@ put
    return len(tops)                             #@ end
`,
        js: `
function countPiles(cards) {
  const tops = [];
  for (const card of cards) {
    let low = 0, high = tops.length;             //@ start
    while (low < high) {
      const middle = (low + high) >> 1; //@ look
      if (tops[middle] < card) low = middle + 1; //@ look right
      else high = middle;                        //@ left
    }
    if (low === tops.length) {
      tops.push(card);                           //@ open
    } else {
      tops[low] = card;                          //@ put
    }
  }
  return tops.length;                            //@ end
}
`,
        java: `
class Solution {
  static int countPiles(int[] cards) {
    int[] tops = new int[cards.length];
    int count = 0;
    for (int card : cards) {
      int low = 0, high = count;                 //@ start
      while (low < high) {
        int middle = (low + high) / 2; //@ look
        if (tops[middle] < card) low = middle + 1; //@ look right
        else high = middle;                      //@ left
      }
      if (low == count) {
        tops[count++] = card;                    //@ open
      } else {
        tops[low] = card;                        //@ put
      }
    }
    return count;                                //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int countPiles(const vector<int>& cards) {
  vector<int> tops;
  for (int card : cards) {
    int low = 0, high = tops.size();             //@ start
    while (low < high) {
      int middle = (low + high) / 2; //@ look
      if (tops[middle] < card) low = middle + 1; //@ look right
      else high = middle;                        //@ left
    }
    if (low == (int)tops.size()) {
      tops.push_back(card);                      //@ open
    } else {
      tops[low] = card;                          //@ put
    }
  }
  return tops.size();                            //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Tries only the newest pile and else opens a new one',
      js: `
function countPiles(cards) {
  let piles = 0, top = 0;
  for (const card of cards) {
    if (!piles || card > top) piles++;
    top = card;
  }
  return piles;
}
`,
    },
    {
      name: 'Does not let equal cards lie on each other',
      js: `
function countPiles(cards) {
  const tops = [];
  for (const card of cards) {
    const pile = tops.findIndex((top) => top > card);
    if (pile < 0) tops.push(card); else tops[pile] = card;
  }
  return tops.length;
}
`,
    },
    {
      name: 'Takes the rightmost pile that fits',
      js: `
function countPiles(cards) {
  const tops = [];
  for (const card of cards) {
    let pile = tops.length - 1;
    while (pile >= 0 && tops[pile] < card) pile--;
    if (pile < 0) tops.push(card); else tops[pile] = card;
  }
  return tops.length;
}
`,
    },
    {
      name: 'Counts how often a card is larger than all before it',
      js: `
function countPiles(cards) {
  let piles = 0, largest = 0;
  for (const card of cards) if (card > largest) { piles++; largest = card; }
  return piles;
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking any pile that fits', text: 'The rule says the leftmost one. If a card covers a large top further right, that top is gone, and a later card that needed it has to open a pile.', wrong: 'Takes the rightmost pile that fits', shows: { cards: [5, 8, 3, 6] } },
    { title: 'Trying only the newest pile', text: 'A card that is too large for the last pile laid on may still fit on another one. All piles stay open until the end.', wrong: 'Tries only the newest pile and else opens a new one', shows: { cards: [8, 3, 9, 1, 5] } },
    { title: 'Refusing equal cards', text: 'A 6 may lie on a 6. In the binary search that means: only a top that is really smaller sends you to the right, so the comparison is `<` and not `<=`.', wrong: 'Does not let equal cards lie on each other', shows: { cards: [6, 6] } },
    { title: 'Storing whole piles', text: 'The question is only how many piles there are. The cards under the tops cost memory and never matter again.' },
  ],
  questions: [
    { q: 'What has this to do with increasing subsequences?', a: 'The number of piles is the length of the longest strictly increasing subsequence. Two cards of one pile never rise in the order they came, so a rising row takes at most one card from each pile. And each card had a smaller top on the pile left of it when it was laid, so walking back along these gives a row with one card from every pile.' },
    { q: 'Why is it called patience sorting?', a: 'After laying out the piles you can sort the cards: take the smallest top card again and again. With a heap of the tops that takes n log n steps. The name comes from the card game for one person.' },
    { q: 'Why does the leftmost pile give the fewest piles?', a: 'A card on the leftmost pile that fits covers the smallest top that is large enough. The larger tops stay free for larger cards. If another player lays the cards differently, their tops, sorted, are never better than these.' },
    { q: 'Can I use the search function of my language?', a: 'In Python, C++ and Java, yes. `bisect_left` in Python and `lower_bound` in C++ return the first place whose value is not smaller, which is exactly the pile you need. `Arrays.binarySearch(tops, 0, count, card)` in Java returns the pile only if its top is equal to the card. Otherwise it returns a number p below 0, and the pile is -p - 1. JavaScript has no such function.' },
  ],
  related: ['longest-increasing-subsequence'],
}
