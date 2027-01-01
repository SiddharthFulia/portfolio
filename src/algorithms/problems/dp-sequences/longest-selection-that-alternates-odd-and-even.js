const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const t = (x) => `${x}`.replace('-', '−')
const isOdd = (x) => (x & 1) === 1
const kind = (x) => (isOdd(x) ? 'odd' : 'even')
const many = (n) => (n === 1 ? '1 card' : `${n} cards`)
const odds = (cards) => range(0, cards.length).filter((i) => isOdd(cards[i]))

export default {
  rank: 19008,
  title: 'Longest selection of odd and even in turn',
  also: ['longest alternating parity subsequence', 'longest subsequence of alternating odd and even numbers'],
  level: 'easy',
  sections: ['greedy'],
  parts: { 'dp-sequences': 'increasing-subsequences' },
  tags: ['greedy', 'dynamic programming', 'counting'],
  topics: [],
  about: 'Go along a row of number cards and pick some of them, so that odd and even ones take turns. How many can you get?',

  task: [
    'A row of cards lies on the table, each with a whole number on it. You go along the row once, from left to right, and may pick up cards. There is one rule: after an odd card you may only pick an even one, and after an even card only an odd one.',
    'You may leave out as many cards as you like, and you are free to begin with either kind. Return the largest number of cards you can pick. The numbers in `cards` can be negative: -3 is odd, and 0 is even.',
  ],
  call: {
    name: 'mostCards',
    takes: { cards: { type: 'int[]', label: 'Numbers on the cards', min: -1000000000, max: 1000000000, least: 1, upTo: 200000, most: 8 } },
    gives: 'int',
  },
  examples: [
    { in: { cards: [6, 3, -5, 8, 2, 7, 4, 4] }, out: 5, why: 'Pick 6, 3, 8, 7 and 4, for example. After the 3 you can’t take the −5, because both are odd, and only one of 8 and 2 can come next.' },
    { in: { cards: [-3, -7, 2, 9] }, out: 3, why: 'One of the two negative cards, then 2 and 9. Both −3 and −7 are odd.' },
    { in: { cards: [12, 4, 30] }, out: 1, why: 'All cards are even, so a second one is never allowed.' },
  ],
  limits: [
    { is: '1 to 200,000 cards', so: 'Comparing each card with all cards before it takes 20 billion steps. Once along the row is enough.' },
    { is: 'Numbers from -1,000,000,000 to 1,000,000,000', so: 'In Java, C++ and JavaScript -3 % 2 is -1. So ask whether the rest is 0, not whether it is 1.' },
  ],
  hints: [
    'Forget the numbers and write down only “odd” or “even” for each card. What is left of the task?',
    'Two odd cards side by side: can both of them be in a selection? Does it matter which one you take?',
    'So the row falls apart into blocks of the same kind. How many cards does each block give, and what comes after a block?',
  ],
  asks: {
    views: { cards: { type: 'row', index: false, label: 'the cards, odd ones in blue' } },
    *steps({ cards }) {
      const draw = (say, tone = {}) => ({ say, cards: { cells: cards, tone } })
      yield draw('Eight cards in a row. You go along once, from left to right.')
      yield draw('3, −5 and 7 are odd, and the others are even.', { pair: odds(cards) })
      yield draw('3 and then −5 is not allowed. Both are odd.', { bad: [1, 2] })
      yield draw('3, 2, 7 is fine: odd, even, odd. Cards in between may stay on the table.', { good: [1, 4, 5] })
      yield draw('6, 3, 8, 7, 4 is the best you can get. Return 5.', { good: [0, 1, 3, 5, 6] })
    },
  },
  hidden: [
    { name: 'A single card', in: { cards: [-8] }, breaks: 'Counting only the changes from one kind to the other. There is none here, but one card can be picked.' },
    { name: 'Nothing but zeros', in: { cards: [0, 0, 0] }, breaks: 'Testing with “not last card” whether one was picked. A 0 on the last card looks like none, and the next one is let in.', catches: ['Takes the card 0 for no card'] },
    { name: 'All odd', in: { cards: [7, 3, -5, 9] }, breaks: 'Taking a negative number for even. -5 is odd like the other three, so there is no turn at all.', catches: ['Takes only a rest of 1 for odd'] },
    { name: 'Negative and odd', in: { cards: [-1, 4, -3, 6] }, breaks: 'Testing with “the rest is 1”. For -1 and -3 the rest is -1 in most languages, and then every card looks even.', catches: ['Takes only a rest of 1 for odd'] },
    { name: 'Always two of a kind', in: { cards: [5, 9, 2, 6, 1, 3, 8, 4] }, breaks: 'Looking for neighbours that take turns. No three of them do here, but one card of each pair can be picked.', catches: ['Looks only at neighbours'] },
    { name: 'First all even, then all odd', in: { cards: [2, 4, 8, 3, 5, 7] }, breaks: 'Counting how many there are of each kind. Three even and three odd cards are no help when only one change is possible.', catches: ['Counts both kinds and forgets the order'] },
    { name: 'An even start', in: { cards: [4, 7, 2] }, breaks: 'Waiting for an odd card to begin with. All three can be picked when the 4 comes first.', catches: ['Waits for an odd card to begin'] },
    { name: 'Zeros', in: { cards: [0, 5, 0, 0, -5] }, breaks: 'Treating 0 as nothing. It is an even card like any other, so 0, 5, 0, −5 can be picked.', catches: ['Takes the card 0 for no card', 'Waits for an odd card to begin'] },
    { name: 'The largest numbers', in: { cards: [1000000000, -999999999, -1000000000, 999999999, 999999999] }, breaks: 'Looking at the sign or the size. Only odd or even counts, and here four cards take turns.', catches: ['Takes only a rest of 1 for odd'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Comparing with all cards before. That takes 20 billion steps, and about 100,000 changes are to be counted.', catches: ['against-all-before', 'Looks only at neighbours', 'Counts both kinds and forgets the order'] },
    { name: 'Largest size, always in turn', size: 200000, make: 'worst', want: ({ cards }) => cards.length, breaks: 'Slips at the two ends. Every single card can be picked here.', catches: ['against-all-before', 'Takes only a rest of 1 for odd'] },
    { name: 'Largest size, one change at the end', size: 200000, make: (r, n) => ({ cards: [...Array.from({ length: n - 1 }, (_, i) => (i % 9 ? 2 * r.int(-500000000, 500000000) : 0)), 7] }), want: () => 2, breaks: 'Stopping one card too early. Only the very last card is odd.', catches: ['against-all-before', 'Takes the card 0 for no card', 'Waits for an odd card to begin'] },
  ],
  random: (r, n = r.int(1, 8)) => ({ cards: r.ints(n, n > 8 ? -1000000000 : -9, n > 8 ? 1000000000 : 9) }),
  worst: (n) => ({ cards: range(0, n).map((i) => i - (n >> 1)) }),

  approaches: [
    {
      id: 'against-all-before',
      name: 'Compare each card with all before it',
      time: 'O(n²)', space: 'O(n)',
      cost: 'Card number i is compared with i - 1 others. For 200,000 cards that makes 20 billion comparisons.',
      idea: [
        'For each card ask: if it is the last one you pick, how many can you have? It follows some earlier card of the other kind. Among those, the one with the longest selection behind it is best.',
        'Add 1 for the card itself and write the number down below it. The largest number in the end is the answer.',
      ],
      right: 'A selection that ends with this card has some card in front of it, or none. Whichever it is, it has to be of the other kind, and everything up to it is a selection that ends there. The best length for that is already written down, because the card lies further to the left.',
      use: 'When the rule between two cards is more complicated, for example when the next card also has to be larger.',
      views: { table: { type: 'grid', label: 'longest selection that ends with each card' } },
      *steps({ cards }) {
        const n = cards.length, longest = [], from = []
        const draw = (at, say, vars, tone = {}, arrows = []) => ({ at, say, vars, table: { rows: [cards, range(0, n).map((i) => longest[i] ?? '')], left: ['card', 'length'], tone, arrows } })
        for (let i = 0; i < n; i++) {
          let before = 0, by = -1
          for (let j = 0; j < i; j++) if (isOdd(cards[j]) !== isOdd(cards[i]) && longest[j] > before) { before = longest[j]; by = j }
          longest.push(before + 1)
          from.push(by)
          const others = range(0, i).filter((j) => isOdd(cards[j]) !== isOdd(cards[i]))
          yield draw(by < 0 ? 'add' : ['find', 'add'], by < 0 ? `${i ? `No ${isOdd(cards[i]) ? 'even' : 'odd'} card lies in front of ${t(cards[i])}` : `${t(cards[i])} is the first card`}, so it stands alone: 1.` : `${t(cards[i])} is ${kind(cards[i])}. Of the ${isOdd(cards[i]) ? 'even' : 'odd'} cards in front, ${t(cards[by])} has the ${others.length > 1 ? 'longest selection' : 'selection'} with ${before}: ${before} + 1 = ${before + 1}.`, { before }, { now: [[0, i], [1, i]], pair: others.map((j) => [0, j]) }, by < 0 ? [] : [[[1, by], [1, i]]])
        }
        const best = Math.max(...longest), way = []
        for (let i = longest.indexOf(best); i >= 0; i = from[i]) way.unshift(i)
        yield draw('end', `The largest number in the row is ${best}.`, {}, { good: way.flatMap((i) => [[0, i], [1, i]]) })
        return best
      },
      code: {
        python: `
def most_cards(cards):
    longest = []
    for i in range(len(cards)):
        before = 0
        for j in range(i):
            if cards[j] % 2 != cards[i] % 2 and longest[j] > before:
                before = longest[j]                    #@ find
        longest.append(before + 1)                     #@ add
    return max(longest)                                #@ end
`,
        js: `
function mostCards(cards) {
  const longest = [];
  for (let i = 0; i < cards.length; i++) {
    let before = 0;
    for (let j = 0; j < i; j++) {
      if ((cards[j] & 1) !== (cards[i] & 1) && longest[j] > before) {
        before = longest[j];                           //@ find
      }
    }
    longest.push(before + 1);                          //@ add
  }
  return longest.reduce((a, b) => Math.max(a, b));     //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int mostCards(int[] cards) {
    int[] longest = new int[cards.length];
    for (int i = 0; i < cards.length; i++) {
      int before = 0;
      for (int j = 0; j < i; j++) {
        if ((cards[j] & 1) != (cards[i] & 1) && longest[j] > before) {
          before = longest[j];                         //@ find
        }
      }
      longest[i] = before + 1;                         //@ add
    }
    return Arrays.stream(longest).max().getAsInt();    //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int mostCards(const vector<int>& cards) {
  vector<int> longest;
  for (int i = 0; i < (int)cards.size(); i++) {
    int before = 0;
    for (int j = 0; j < i; j++) {
      if ((cards[j] & 1) != (cards[i] & 1) && longest[j] > before) {
        before = longest[j];                           //@ find
      }
    }
    longest.push_back(before + 1);                     //@ add
  }
  return *max_element(longest.begin(), longest.end());  //@ end
}
`,
      },
    },
    {
      id: 'two-counts',
      name: 'Keep one length for each kind',
      time: 'O(n)', space: 'O(1)',
      cost: 'One test and one addition for each card, so 200,000 cards take 200,000 rounds.',
      idea: [
        'For the next card it does not matter which card you picked last. It only matters whether that one was odd or even, and how many you have.',
        'So keep two numbers: the longest selection so far that ends with an odd card, and the longest that ends with an even one. An odd card goes behind the even selection, so the odd number becomes the even number plus 1. For an even card it is the other way round.',
      ],
      right: 'Each card can only change the number of its own kind. Writing over that number never loses anything: after the first card the two numbers differ by exactly 1, because each card sets one to the other plus 1. So the other number plus 1 is never smaller than what stood there.',
      use: 'Whenever only a few facts about the last pick matter. With a third kind you keep a third number.',
      views: { ends: { type: 'grid', label: 'longest selection that ends odd, ends even' } },
      *steps({ cards }) {
        const n = cards.length, rows = [Array(n).fill(''), Array(n).fill('')]
        const draw = (at, say, vars, tone = {}, arrows = []) => ({ at, say, vars, ends: { rows: rows.map((r) => [...r]), top: cards, left: ['odd', 'even'], tone, arrows } })
        let odd = 0, even = 0
        for (let i = 0; i < n; i++) {
          const mine = isOdd(cards[i]) ? 0 : 1, had = mine ? even : odd, other = mine ? odd : even
          if (mine) even = odd + 1
          else odd = even + 1
          rows[0][i] = odd
          rows[1][i] = even
          const now = other + 1
          yield draw(mine ? 'even' : 'odd', `${t(cards[i])} is ${kind(cards[i])}${other ? `, so it goes behind the ${mine ? 'odd' : 'even'} selection of ${other}` : ` and no ${mine ? 'odd' : 'even'} card came before, so it stands alone`}: ${now}.${had === now ? ' That is no gain, this number was there before.' : ''}`, { odd, even }, { now: [[mine, i]], gone: range(0, i - 1).flatMap((c) => [[0, c], [1, c]]) }, i ? [[[1 - mine, i - 1], [mine, i]]] : [])
        }
        const best = Math.max(odd, even)
        yield draw('end', `The row is over. The larger of ${odd} and ${even} is ${best}.`, { odd, even }, { good: [[odd >= even ? 0 : 1, n - 1]] })
        return best
      },
      code: {
        python: `
def most_cards(cards):
    odd = even = 0
    for card in cards:
        if card % 2 != 0:
            odd = even + 1                             #@ odd
        else:
            even = odd + 1                             #@ even
    return max(odd, even)                              #@ end
`,
        js: `
function mostCards(cards) {
  let odd = 0, even = 0;
  for (const card of cards) {
    if (card % 2 !== 0) odd = even + 1;                //@ odd
    else even = odd + 1;                               //@ even
  }
  return Math.max(odd, even);                          //@ end
}
`,
        java: `
class Solution {
  static int mostCards(int[] cards) {
    int odd = 0, even = 0;
    for (int card : cards) {
      if (card % 2 != 0) odd = even + 1;               //@ odd
      else even = odd + 1;                             //@ even
    }
    return Math.max(odd, even);                        //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int mostCards(const vector<int>& cards) {
  int odd = 0, even = 0;
  for (int card : cards) {
    if (card % 2 != 0) odd = even + 1;                 //@ odd
    else even = odd + 1;                               //@ even
  }
  return max(odd, even);                               //@ end
}
`,
      },
    },
    {
      id: 'count-blocks',
      name: 'Count the blocks of one kind',
      time: 'O(n)', space: 'O(1)',
      cost: 'Each card is compared with its left neighbour, 199,999 comparisons for 200,000 cards.',
      idea: [
        'Cut the row wherever an odd and an even card lie side by side. Each block now has cards of one kind only, and the block behind it is of the other kind.',
        'Out of one block you can never pick two cards in a row. But you can pick one out of every block, for example its first card. So the answer is the number of blocks.',
      ],
      right: 'Two cards you pick one after the other are of different kinds, so they lie in different blocks. That means no block gives more than one card. And taking the first card of every block is allowed, because neighbouring blocks are of different kinds. So the number of blocks can be reached, and it can’t be beaten.',
      use: 'Here it is the shortest way. The thought behind it is often useful: find groups that can give only one each, and show that one from each works.',
      views: { cards: { type: 'row', index: false, label: 'the cards, cut into blocks' }, picked: { type: 'row', index: false, label: 'one card from each block' } },
      *steps({ cards }) {
        const n = cards.length, picked = [0], shown = () => ({ cells: range(0, Math.min(n, 8)).map((k) => (k < picked.length ? cards[picked[k]] : '')) })
        const row = (i, tone) => ({ cells: cards, tone: { kept: picked.filter((p) => p !== i), gone: range(0, i).filter((k) => !picked.includes(k)), ...tone }, span: { block: [picked.at(-1), i] } })
        yield { at: 'begin', say: `The first block begins with ${t(cards[0])}. Pick this card.`, vars: { count: 1 }, cards: row(0, { good: [0] }), picked: { ...shown(), tone: { good: [0] } } }
        for (let i = 1; i < n; i++) {
          const cut = isOdd(cards[i]) !== isOdd(cards[i - 1])
          if (cut) picked.push(i)
          yield {
            at: ['look', ...(cut ? ['cut'] : [])],
            say: cut ? `${t(cards[i - 1])} is ${kind(cards[i - 1])} and ${t(cards[i])} is ${kind(cards[i])}: a new block. Pick its first card, that makes ${picked.length}.` : `${t(cards[i])} is ${kind(cards[i])} like its neighbour ${t(cards[i - 1])}. It is in the same block, and one card from there is enough.`,
            vars: { count: picked.length }, cards: row(i, cut ? { good: [i] } : { bad: [i] }), picked: { ...shown(), tone: cut ? { good: [picked.length - 1] } : {} },
          }
        }
        yield { at: 'end', say: `The row has ${picked.length === 1 ? '1 block' : `${picked.length} blocks`}, and each gives one card. Return ${picked.length}.`, vars: { count: picked.length }, cards: { cells: cards, tone: { good: picked, gone: range(0, n).filter((k) => !picked.includes(k)) } }, picked: { ...shown(), tone: { good: range(0, picked.length) } } }
        return picked.length
      },
      code: {
        python: `
def most_cards(cards):
    count = 1                                          #@ begin
    for i in range(1, len(cards)):
        if cards[i] % 2 != cards[i - 1] % 2:           #@ look
            count += 1                                 #@ cut
    return count                                       #@ end
`,
        js: `
function mostCards(cards) {
  let count = 1;                                       //@ begin
  for (let i = 1; i < cards.length; i++) {
    if ((cards[i] & 1) !== (cards[i - 1] & 1)) {       //@ look
      count++;                                         //@ cut
    }
  }
  return count;                                        //@ end
}
`,
        java: `
class Solution {
  static int mostCards(int[] cards) {
    int count = 1;                                     //@ begin
    for (int i = 1; i < cards.length; i++) {
      if ((cards[i] & 1) != (cards[i - 1] & 1)) {      //@ look
        count++;                                       //@ cut
      }
    }
    return count;                                      //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int mostCards(const vector<int>& cards) {
  int count = 1;                                       //@ begin
  for (int i = 1; i < (int)cards.size(); i++) {
    if ((cards[i] & 1) != (cards[i - 1] & 1)) {        //@ look
      count++;                                         //@ cut
    }
  }
  return count;                                        //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Looks only at neighbours',
      js: `
function mostCards(cards) {
  let length = 1, best = 1;
  for (let i = 1; i < cards.length; i++) {
    length = (cards[i] & 1) !== (cards[i - 1] & 1) ? length + 1 : 1;
    best = Math.max(best, length);
  }
  return best;
}
`,
    },
    {
      name: 'Takes only a rest of 1 for odd',
      js: `
function mostCards(cards) {
  let count = 1;
  for (let i = 1; i < cards.length; i++) {
    if ((cards[i] % 2 === 1) !== (cards[i - 1] % 2 === 1)) count++;
  }
  return count;
}
`,
    },
    {
      name: 'Takes the card 0 for no card',
      js: `
function mostCards(cards) {
  let last, count = 0;
  for (const card of cards) {
    if (!last || (card & 1) !== (last & 1)) {
      last = card;
      count++;
    }
  }
  return count;
}
`,
    },
    {
      name: 'Counts both kinds and forgets the order',
      js: `
function mostCards(cards) {
  const odd = cards.filter((card) => card & 1).length, even = cards.length - odd;
  return 2 * Math.min(odd, even) + (odd === even ? 0 : 1);
}
`,
    },
    {
      name: 'Waits for an odd card to begin',
      js: `
function mostCards(cards) {
  let count = 0;
  for (const card of cards) {
    if ((card & 1) === (count % 2 === 0 ? 1 : 0)) count++;
  }
  return Math.max(1, count);
}
`,
    },
  ],
  mistakes: [
    { title: 'Looking for a stretch of neighbours', text: 'Cards may stay on the table in between. Setting the count back to 1 when two neighbours are of the same kind answers another question, the one about neighbours.', wrong: 'Looks only at neighbours', shows: { cards: [5, 9, 2, 6, 1, 3, 8, 4] } },
    { title: 'Testing for odd with a rest of 1', text: 'In Java, C++ and JavaScript the rest takes the sign of the number, so -3 % 2 is -1. Compare the rest with 0, or look at the last bit with `& 1`. Python gives 1.', wrong: 'Takes only a rest of 1 for odd', shows: { cards: [-3, -7, 2, 9] } },
    { title: 'Counting the changes only', text: 'Between 5 blocks there are 4 changes. The first block has no change in front of it, so the count begins at 1.' },
    { title: 'Asking “not last” for the first card', text: 'If you keep the last card you picked, `!last` seems a handy test for “nothing picked yet”. It is also true when that card is a 0. Begin with the first card instead, and no such test is needed.', wrong: 'Takes the card 0 for no card', shows: { cards: [0, 0, 0] } },
    { title: 'Always beginning with the same kind', text: 'The first card of the row can always be picked, whatever it is. Waiting for an odd one gives a card away when the row begins with even ones.', wrong: 'Waits for an odd card to begin', shows: { cards: [4, 7, 2] } },
  ],
  questions: [
    { q: 'Why is it safe to take the first card of a block?', a: 'All cards of a block are of the same kind, so each of them fits equally well. The first one leaves the most cards behind it, and nothing in front of it is lost.' },
    { q: 'How do I get the cards themselves?', a: 'Put a card into a list whenever the count goes up, beginning with the very first card. These are the first cards of all blocks.' },
    { q: 'What changes when the cards have to lie side by side?', a: 'Then you look for the longest stretch. The count starts again at 1 wherever two neighbours are of the same kind, and you keep the largest count you have seen.' },
    { q: 'What if the sum of two neighbours in the selection has to be even instead?', a: 'Then all picked cards are of the same kind. Count the odd ones and the even ones, and take the larger number.' },
  ],
  related: ['longest-stretch-that-alternates-between-odd-and-even', 'longest-selection-in-zigzag', 'chains-without-three-alike-in-a-row', 'longest-selection-with-fixed-step'],
}
