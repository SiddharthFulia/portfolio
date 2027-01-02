const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
// The cards in columns of two: the even places above, the odd ones below
const table = (cards) => [cards.filter((_, i) => i % 2 === 0), [...cards.filter((_, i) => i % 2), '']]
const column = (c) => [[0, c], [1, c]]
const columns = (a, b) => range(a, b).flatMap(column)
const heads = (cards) => range(0, (cards.length + 1) / 2).map((c) => 2 * c)
const columnsOf = (n) => (n === 1 ? '1 column' : `${n} columns`)

export default {
  rank: 719,
  title: 'Single value in a sorted list of pairs',
  also: ['single element in a sorted array', 'find the unpaired number in logarithmic time', 'one number without a pair, sorted'],
  level: 'medium',
  tags: ['binary search'],
  topics: ['searching'],
  about: 'Every value stands twice in a sorted list, only one stands alone. Even and odd places show on which side of it you are.',

  task: [
    'Before a memory game goes back into its box, somebody sorts the cards by the number of their picture. Every picture should be there twice. But one card has lost its partner.',
    'The list `cards` holds the numbers of the sorted cards, so two equal ones lie side by side. Return the number on the card without a partner.',
  ],
  call: {
    name: 'loneCard',
    takes: { cards: { type: 'int[]', label: 'Cards, sorted', min: 0, max: 1000000, least: 1, upTo: 99999, most: 13 } },
    gives: 'int',
    valid({ cards }) {
      if (cards.some((x, i) => i && cards[i - 1] > x)) return 'Cards, sorted: no number may be smaller than the one before it.'
      const often = new Map()
      for (const x of cards) often.set(x, (often.get(x) ?? 0) + 1)
      const counts = [...often.values()]
      if (counts.some((n) => n > 2) || counts.filter((n) => n === 1).length !== 1) return 'Cards, sorted: every number has to be there twice, and exactly one only once.'
    },
  },
  examples: [
    { in: { cards: [3, 3, 6, 6, 8, 11, 11, 14, 14] }, out: 8, why: 'The pictures 3, 6, 11 and 14 are there twice. Only the card with number 8 has no partner.' },
    { in: { cards: [2, 5, 5, 9, 9] }, out: 2, why: 'The very first card is alone.' },
    { in: { cards: [1, 1, 4, 4, 7] }, out: 7, why: 'The last card is alone, so there is nothing behind it to compare it with.' },
  ],
  limits: [
    { is: '1 to 99,999 cards', so: 'Going from pair to pair takes up to 50,000 comparisons. Halving needs 16.' },
    { is: 'Exactly one number is there once, all others twice', so: 'So the number of cards is always odd, and there always is an answer.', met: ({ cards }) => cards.length % 2 === 1 },
    { is: 'Numbers from 0 to 1,000,000, sorted', so: 'Because the list is sorted, partners lie side by side. That is what lets you tell a pair with one comparison.' },
  ],
  hints: [
    'Suppose no card were missing its partner. At which places would the pairs begin? What does the single card do to the pairs behind it?',
    'Before the single card every pair begins at an even place: 0, 2, 4. Behind it every pair begins at an odd one.',
    'So compare the cards at an even place and right after it. If they are equal, everything up to here is in order. If not, the single card lies here or further to the left.',
  ],
  asks: {
    views: { cards: { type: 'row', label: 'the sorted cards' } },
    *steps({ cards }) {
      const draw = (say, tone = {}, vars = {}) => ({ say, vars, cards: { cells: cards, tone } })
      yield draw('Nine cards of a memory game, sorted by the number of their picture.')
      yield draw('Two equal cards lie side by side: 3 and 3, 6 and 6.', { pair: [0, 1], now: [2, 3] })
      yield draw('11 and 11 are partners as well, and so are 14 and 14. A card with a partner is not what we look for.', { bad: [5, 6, 7, 8] })
      yield draw('Only the 8 has no partner on either side. Return its number, 8, and not its place.', { good: [4] }, { answer: 8 })
    },
  },
  hidden: [
    { name: 'A single card', in: { cards: [5] }, breaks: 'Code that forgets that the last card can be the single one.', catches: ['Forgets that the last card can be the single one'] },
    { name: 'Three cards, the first alone', in: { cards: [0, 7, 7] }, breaks: 'Code that compares the middle with its right neighbour, at odd places too.', catches: ['Compares the middle with its right neighbour, at odd places too'] },
    { name: 'Three cards, the last alone', in: { cards: [1, 1, 2] }, breaks: 'Code that takes the first card that differs from the next one.', catches: ['Takes the first card that differs from the next one', 'Forgets that the last card can be the single one'] },
    { name: 'Between two pairs', in: { cards: [2, 2, 3, 4, 4] }, breaks: 'Code that takes the first card that differs from the next one.', catches: ['Takes the first card that differs from the next one'] },
    { name: 'Second place from the front', in: { cards: [1, 1, 5, 6, 6, 7, 7, 8, 8, 9, 9] }, breaks: 'Code that compares the middle with its right neighbour, at odd places too.', catches: ['Compares the middle with its right neighbour, at odd places too', 'Takes the first card that differs from the next one'] },
    { name: 'Just before the last pair', in: { cards: [1, 1, 2, 2, 3, 3, 4, 4, 6, 9, 9] }, breaks: 'Code that compares the middle with its right neighbour, at odd places too.', catches: ['Compares the middle with its right neighbour, at odd places too', 'Takes the first card that differs from the next one'] },
    { name: 'Behind three of four pairs', in: { cards: [1, 1, 3, 3, 4, 4, 6, 8, 8] }, breaks: 'Code that takes the first card that differs from the next one.', catches: ['Compares the middle with its right neighbour, at odd places too', 'Takes the first card that differs from the next one'] },
    { name: 'Thirteen cards, the last alone', in: { cards: [1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7] }, breaks: 'Code that forgets that the last card can be the single one, or that takes the first card that differs from the next one.', catches: ['Takes the first card that differs from the next one', 'Forgets that the last card can be the single one'] },
    { name: 'Smallest and largest number', in: { cards: [0, 0, 1000000] }, breaks: 'Code that forgets that the last card can be the single one, or that takes the first card that differs from the next one.', catches: ['Takes the first card that differs from the next one', 'Forgets that the last card can be the single one'] },
    { name: 'Random, size 100,000', size: 100000, make: 'random', breaks: 'Code that compares the middle with its right neighbour, at odd places too.', catches: ['Compares the middle with its right neighbour, at odd places too', 'Takes the first card that differs from the next one'] },
    { name: 'Hardest, size 100,000', size: 100000, make: 'worst', breaks: 'Code that forgets that the last card can be the single one.', catches: ['Compares the middle with its right neighbour, at odd places too', 'Takes the first card that differs from the next one', 'Forgets that the last card can be the single one'] },
  ],
  random(r, n = 2 * r.int(0, 6) + 1) {
    const pairs = Math.floor((n - 1) / 2), alone = r.int(0, pairs), cards = []
    let x = r.int(0, 3)
    for (let i = 0; i <= pairs; i++) { cards.push(x); if (i !== alone) cards.push(x); x += r.int(1, 4) }
    return { cards }
  },
  // The last card is alone: the walk has to pass every pair
  worst: (n) => ({ cards: range(0, 2 * Math.floor((n - 1) / 2) + 1).map((i) => 2 * (i >> 1)) }),

  approaches: [
    {
      id: 'pair-by-pair',
      name: 'Go from pair to pair',
      time: 'O(n)', space: 'O(1)',
      cost: 'One comparison for every two cards. If the single card is the last one, all pairs are compared before it is found.',
      idea: [
        'Deal the cards into columns of two: places 0 and 1 make the first column, 2 and 3 the second, and so on. Go through the columns from the left.',
        'As long as the two cards of a column are equal, they are partners. In the first column where they differ, the upper card is the single one. If no column differs, it is the last card, which lies alone.',
      ],
      right: 'Partners lie side by side in the sorted list. As long as only complete pairs have passed, the next pair begins at the next even place, so it fills a whole column. The first column with two different cards therefore does not begin with a pair, and its upper card has no partner: the card before it belongs to a finished pair, and the one after it is different.',
      use: 'For short lists, or when the cards come in one after the other and you cannot jump to the middle.',
      views: { table: { type: 'grid', label: 'columns of two, places above' } },
      *steps({ cards }) {
        const n = cards.length, rows = table(cards), top = heads(cards)
        const draw = (at, say, vars, tone) => ({ at, say, vars, table: { rows, top, left: ['even', 'odd'], tone } })
        yield draw('begin', `Look for the card without a partner. Deal the ${n === 1 ? 'card' : `${n} cards`} into columns of two, an even place above an odd one.`, {}, {})
        for (let i = 0; i + 1 < n; i += 2) {
          const c = i / 2, same = cards[i] === cards[i + 1]
          if (!same) { yield draw(['look', 'found'], `Column ${i}: ${cards[i]} and ${cards[i + 1]} differ. All columns before it are pairs, so the upper card is alone. The answer is ${cards[i]}.`, { i }, { kept: columns(0, c), bad: [[1, c]], good: [[0, c]] }); return cards[i] }
          yield draw('look', `Column ${i}: ${cards[i]} and ${cards[i + 1]} are partners. Go on two places.`, { i }, { kept: columns(0, c), pair: column(c) })
        }
        yield draw('last', `${n === 1 ? 'There is no pair at all' : 'All columns were pairs'}. So the last card is the one without a partner. The answer is ${cards[n - 1]}.`, {}, { kept: columns(0, (n - 1) / 2), good: [[0, (n - 1) / 2]] })
        return cards[n - 1]
      },
      code: {
        python: `
def lone_card(cards):
    n = len(cards)                            #@ begin
    for i in range(0, n - 1, 2):
        if cards[i] != cards[i + 1]:          #@ look
            return cards[i]                   #@ found
    return cards[n - 1]                       #@ last
`,
        js: `
function loneCard(cards) {
  const n = cards.length;                     //@ begin
  for (let i = 0; i + 1 < n; i += 2) {
    if (cards[i] !== cards[i + 1]) {          //@ look
      return cards[i];                        //@ found
    }
  }
  return cards[n - 1];                        //@ last
}
`,
        java: `
class Solution {
  static int loneCard(int[] cards) {
    int n = cards.length;                     //@ begin
    for (int i = 0; i + 1 < n; i += 2) {
      if (cards[i] != cards[i + 1]) {         //@ look
        return cards[i];                      //@ found
      }
    }
    return cards[n - 1];                      //@ last
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int loneCard(const vector<int>& cards) {
  int n = cards.size();                       //@ begin
  for (int i = 0; i + 1 < n; i += 2) {
    if (cards[i] != cards[i + 1]) {           //@ look
      return cards[i];                        //@ found
    }
  }
  return cards[n - 1];                        //@ last
}
`,
      },
    },
    {
      id: 'halve-the-columns',
      name: 'Halve the columns',
      time: 'O(log n)', space: 'O(1)',
      cost: 'Each comparison rules out half of the columns. For 99,999 cards there are 50,000 columns, and 16 comparisons are enough.',
      idea: [
        'Deal the cards into columns of two again, but do not go through them. Look at the columns as a whole: up to the single card all hold two equal cards. The single card takes up one place, so from there on every pair is torn: its first half lies below, its second half at the top of the next column.',
        'So the columns are first equal, then different, and one look in the middle tells the side. Equal: the single card comes later, `lo` moves behind this column. Different: it is here or before, `hi` moves to this column. When one column is left, its upper card is the answer.',
      ],
      right: 'Before the single card there are only whole pairs, which is an even number of cards. So a pair there begins at an even place and fills a column. With the single card one more has passed, so every pair behind it begins at an odd place and lies in two columns. No column from there on can hold two equal cards. That is why one comparison speaks for all columns on one side.',
      use: 'Whenever the list is sorted and lies in memory. The same thought helps elsewhere: if something is missing or too many, all that follows is shifted by one, and you can see that at any place.',
      views: { table: { type: 'grid', label: 'columns of two, places above' } },
      *steps({ cards }) {
        const n = cards.length, rows = table(cards), top = heads(cards), all = (n + 1) / 2
        const draw = (at, say, vars, tone) => ({ at, say, vars, table: { rows, top, left: ['even', 'odd'], tone } })
        const left = (a, b) => ({ kept: columns(0, a), gone: columns(b + 1, all) })
        let lo = 0, hi = (n - 1) / 2
        yield draw('begin', `Look for the card without a partner. ${all === 1 ? 'There is only one card, so there is only one column' : `Dealt into ${all} columns of two, it is at the top of one of them`}. lo, hi and middle number the columns, from 0.`, { lo, hi }, {})
        const torn = range(0, all).find((c) => cards[2 * c] !== cards[2 * c + 1])
        if (all > 1) yield draw('begin', `The single card shifts all pairs behind it by one. ${torn ? 'Violet columns are equal, red ones are not' : 'So no column is equal'}. Find the first ${torn ? 'red' : 'unequal'} one.`, { lo, hi }, { kept: columns(0, torn), bad: columns(torn, all) })
        while (lo < hi) {
          const middle = (lo + hi) >> 1, a = cards[2 * middle], b = cards[2 * middle + 1], same = a === b, was = [lo, hi]
          yield draw('look', `Take the middle of ${columnsOf(hi - lo + 1)}, the one with places ${2 * middle} and ${2 * middle + 1}. It holds ${a} and ${b}.`, { lo, hi, middle }, { ...left(...was), now: column(middle) })
          if (same) lo = middle + 1; else hi = middle
          yield draw(same ? 'equal' : 'differ', same ? `Equal: this pair begins at an even place, so nothing is shifted yet. The single card comes later.` : `Different: here the pairs are shifted already. So the single card is the ${a} or lies further left.`, { lo, hi, middle }, { ...left(lo, hi), ...(same ? { kept: columns(0, lo) } : { bad: [[1, middle]], now: [[0, middle]] }) })
        }
        yield draw('done', `One column is left. Its upper card has no partner: the answer is ${cards[2 * lo]}.`, { lo, hi }, { ...left(lo, hi), good: [[0, lo]] })
        return cards[2 * lo]
      },
      code: {
        python: `
def lone_card(cards):
    lo, hi = 0, len(cards) // 2               #@ begin
    while lo < hi:
        middle = (lo + hi) // 2               #@ look
        if cards[2 * middle] == cards[2 * middle + 1]:   #@ look
            lo = middle + 1                   #@ equal
        else:
            hi = middle                       #@ differ
    return cards[2 * lo]                      #@ done
`,
        js: `
function loneCard(cards) {
  let lo = 0, hi = cards.length >> 1;         //@ begin
  while (lo < hi) {
    const middle = (lo + hi) >> 1;            //@ look
    if (cards[2 * middle] === cards[2 * middle + 1]) {   //@ look
      lo = middle + 1;                        //@ equal
    } else {
      hi = middle;                            //@ differ
    }
  }
  return cards[2 * lo];                       //@ done
}
`,
        java: `
class Solution {
  static int loneCard(int[] cards) {
    int lo = 0, hi = cards.length / 2;        //@ begin
    while (lo < hi) {
      int middle = (lo + hi) / 2;             //@ look
      if (cards[2 * middle] == cards[2 * middle + 1]) {   //@ look
        lo = middle + 1;                      //@ equal
      } else {
        hi = middle;                          //@ differ
      }
    }
    return cards[2 * lo];                     //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int loneCard(const vector<int>& cards) {
  int lo = 0, hi = cards.size() / 2;          //@ begin
  while (lo < hi) {
    int middle = (lo + hi) / 2;               //@ look
    if (cards[2 * middle] == cards[2 * middle + 1]) {   //@ look
      lo = middle + 1;                        //@ equal
    } else {
      hi = middle;                            //@ differ
    }
  }
  return cards[2 * lo];                       //@ done
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Compares the middle with its right neighbour, at odd places too',
      js: `
function loneCard(cards) {
  let lo = 0, hi = cards.length - 1;
  while (lo < hi) {
    const middle = (lo + hi) >> 1;
    if (cards[middle] === cards[middle + 1]) lo = middle + 2;
    else hi = middle;
  }
  return cards[lo];
}
`,
    },
    {
      name: 'Takes the first card that differs from the next one',
      js: `
function loneCard(cards) {
  for (let i = 0; i + 1 < cards.length; i++) {
    if (cards[i] !== cards[i + 1]) return cards[i];
  }
  return cards[cards.length - 1];
}
`,
    },
    {
      name: 'Forgets that the last card can be the single one',
      js: `
function loneCard(cards) {
  for (let i = 0; i + 1 < cards.length; i += 2) {
    if (cards[i] !== cards[i + 1]) return cards[i];
  }
  return -1;
}
`,
    },
  ],
  mistakes: [
    { title: 'Not minding whether the middle is even', text: '“Equal to the right neighbour” means opposite things at an even and at an odd place. Halve the columns, as here, or go one place back when the middle is odd. Otherwise the search runs off to the wrong side.', wrong: 'Compares the middle with its right neighbour, at odd places too', shows: { cards: [1, 4, 4, 8, 8] } },
    { title: 'Looking for two neighbours that differ', text: 'The second card of every pair differs from the card after it. So a difference alone says nothing. It counts only between an even place and the odd one right behind it.', wrong: 'Takes the first card that differs from the next one', shows: { cards: [1, 1, 4, 4, 7] } },
    { title: 'Falling off the end', text: 'If the single card is the last one, it has no right neighbour, and no column shows a difference. The walk needs an answer for this case. With halving it comes by itself, because the last column is never compared.', wrong: 'Forgets that the last card can be the single one', shows: { cards: [2, 2, 6] } },
    { title: 'Stopping at the first column that differs', text: 'When the middle column differs, the single card can still lie further left, for all columns behind it differ. Only the first of them holds the answer. So keep the column as `hi` and go on.' },
  ],
  questions: [
    { q: 'What is the trick with XOR 1?', a: 'For an even place `i`, `i ^ 1` is the next one, and for an odd place the one before. So `cards[i] == cards[i ^ 1]` compares every card with the partner it should have, wherever the middle falls. The search then needs no columns.' },
    { q: 'What if the cards are not sorted?', a: 'Then partners do not lie side by side, and halving has nothing to go by. XOR of all numbers still finds the single one in one walk, see the problem on the number without a partner.' },
    { q: 'What if a number may be there four times?', a: 'Going from pair to pair still works, for four cards are two pairs. Halving does not: behind the single card they lie as one half, a whole column and one half. That column is equal and sends the search the wrong way.' },
    { q: 'Why does the search never read past the last card?', a: 'The middle is always smaller than `hi`, and `hi` is at most the last column. So the compared column is never the last one, which holds only one card.' },
    { q: 'How would I find a card that is there three times instead of once?', a: 'In the same way. Its first two cards still fill a column, the third one shifts everything behind it. The first column that differs begins with this third card.' },
  ],
  related: ['number-without-a-partner', 'first-yes-after-all-the-nos', 'find-a-peak'],
}
