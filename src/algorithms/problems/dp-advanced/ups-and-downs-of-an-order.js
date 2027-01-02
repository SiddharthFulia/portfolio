const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const many = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`
const wordOf = (cards, i) => (cards[i] > cards[i - 1] ? 'H' : 'L')
const say = (w) => (w === 'H' ? 'higher' : 'lower')
// The words up to card `upto`, each under the card it is said at. The first card has none
const wordsOf = (cards, upto = cards.length - 1) => cards.map((_, i) => (i && i <= upto ? wordOf(cards, i) : ''))
const CARDS = { type: 'row', label: 'cards, in the order they are turned up', index: false }
const WORDS = { type: 'row', label: 'said at this card: H higher, L lower', index: false }

export default {
  rank: 21014,
  title: 'Ups and downs of an order',
  known: ['up-down signature'],
  also: ['longest run of equal signs', 'descents of a permutation', 'longest monotone stretch'],
  level: 'easy',
  sections: ['arrays'],
  parts: { 'dp-advanced': 'counting-permutations', arrays: 'all-stretches' },
  tags: ['counting'],
  topics: ['arrays'],
  about: 'Cards are turned up one by one, and at each you say “higher” or “lower”. How often do you say the same word in a row?',

  task: [
    'A pack has the cards 1 to n, each of them once. `cards` tells in which order they are turned up. At each card but the first you compare it with the one turned up just before and say “higher” or “lower”.',
    'Return how many times in a row you say the same word at most. With a single card you say nothing, so the answer is 0.',
  ],
  call: {
    name: 'longestSeries',
    takes: { cards: { type: 'int[]', label: 'Cards, as they are turned up', min: 1, max: 200000, least: 1, upTo: 200000, most: 8 } },
    gives: 'int',
    valid: ({ cards }) => (new Set(cards).size === cards.length && cards.every((c) => c <= cards.length) ? undefined : `With ${cards.length} cards each number from 1 to ${cards.length} has to come exactly once.`),
  },
  examples: [
    { in: { cards: [3, 5, 8, 6, 4, 2, 7, 1] }, out: 3, why: 'You say higher, higher, lower, lower, lower, higher, lower. Three times “lower” in a row is the most.' },
    { in: { cards: [2, 1, 3, 4, 5] }, out: 3, why: 'After one “lower” you say “higher” until the cards run out.' },
    { in: { cards: [4, 3, 2, 1] }, out: 3, why: 'Four cards, and three times “lower”.' },
    { in: { cards: [1] }, out: 0, why: 'There is nothing to compare the only card with.' },
  ],
  limits: [
    { is: '1 to 200,000 cards', so: 'If all cards rise, looking on from every card takes 20 billion steps. Once through the pack is enough.' },
    { is: 'Each number from 1 to n once', so: 'Two cards are never equal, so there are only two words.' },
  ],
  hints: [
    'Forget the cards and write down only the words. What is asked for in this row of two different words?',
    'Go through the cards once and count how often the present word has been said in a row. What happens to this count when the word changes? It does not become 0.',
  ],
  asks: {
    views: { cards: CARDS, words: WORDS },
    *steps({ cards }) {
      yield { say: `${cards.length} cards are turned up in this order. At the first one you say nothing.`, cards: { cells: cards, tone: { now: [0] } }, words: { cells: wordsOf(cards, 0) } }
      yield { say: '5 after 3: higher. 8 after 5: higher again. The word is about the card just before, not about the first one.', cards: { cells: cards, tone: { now: [0, 1, 2] } }, words: { cells: wordsOf(cards, 2), tone: { now: [1, 2] } } }
      yield { say: '6 after 8: lower. 4 and 2 are lower as well. That is the same word three times in a row.', cards: { cells: cards, tone: { now: [2, 3, 4, 5] } }, words: { cells: wordsOf(cards, 5), tone: { now: [3, 4, 5] } } }
      yield { say: 'Then higher, and lower once more. This last “lower” does not belong to the three, another word is between them.', cards: { cells: cards }, words: { cells: wordsOf(cards), tone: { bad: [7] } } }
      yield { say: 'The longest series has 3 words, on 4 cards. The words count, so return 3.', cards: { cells: cards }, words: { cells: wordsOf(cards), tone: { good: [3, 4, 5] } } }
    },
  },
  hidden: [
    { name: 'Two cards', in: { cards: [2, 1] }, breaks: 'Counting the cards. Two cards make one word.', catches: ['Counts the cards, not the words', 'Hears only “higher”'] },
    { name: 'Always the other word', in: { cards: [2, 5, 1, 6, 3, 7, 4] }, breaks: 'Adding up words that are not next to each other. Each word is a series of one here.', catches: ['Counts each word over the whole pack', 'Counts the cards, not the words'] },
    { name: 'The longest series comes last', in: { cards: [5, 6, 4, 3, 1, 2, 7, 8, 9] }, breaks: 'Comparing a series with the best one only when the word changes. The last series ends with the pack.', catches: ['Forgets the last series'] },
    { name: 'The longest series comes first', in: { cards: [9, 8, 6, 5, 3, 4, 1, 2, 7] }, breaks: 'Returning the last count instead of the largest one. And here the longest series is “lower”.', catches: ['Hears only “higher”', 'Counts the cards, not the words'] },
    { name: 'Two series, equally long', in: { cards: [4, 5, 6, 3, 2, 1] }, breaks: 'Two turning points in one. The 6 ends one series and begins the next, but each word belongs to one of them only.', catches: ['Starts a new series with 0', 'Counts the cards, not the words'] },
    { name: 'Two long series with a short break', in: { cards: [1, 2, 3, 5, 4, 6, 7, 8] }, breaks: 'Adding up all “higher” of the pack. The 4 interrupts them.', catches: ['Counts each word over the whole pack', 'Counts the cards, not the words'] },
    { name: 'Most cards, rising', size: 200000, make: (r, n) => ({ cards: range(1, n + 1) }), want: ({ cards }) => cards.length - 1, breaks: 'Looking on from every card until the word changes. Here it never does.', catches: ['from-every-card', 'Forgets the last series'] },
    { name: 'Most cards, falling after a rise', size: 200000, make: (r, n) => ({ cards: [...range(0, n >> 2).map((i) => n - (n >> 2) + 1 + i), ...range(0, n - (n >> 2)).map((i) => n - (n >> 2) - i)] }), want: ({ cards }) => cards.length - (cards.length >> 2), breaks: 'The same, downwards. The first falling word is said at the card right after the largest one.', catches: ['from-every-card', 'Hears only “higher”'] },
    { name: 'Most cards, well shuffled', size: 200000, make: 'random', breaks: 'Many short series, and a single one of them is the longest.', catches: ['Counts each word over the whole pack', 'Counts the cards, not the words'] },
  ],
  random: (r, n) => ({ cards: r.shuffle(range(1, (n || r.int(1, 8)) + 1)) }),
  worst: (n) => ({ cards: range(1, n + 1) }),

  approaches: [
    {
      id: 'from-every-card',
      name: 'Look on from every card',
      time: 'O(n²)', space: 'O(1)',
      cost: 'From each card you look on until the word changes. In a well shuffled pack that is soon, but if the cards rise all the way, it is n − 1, n − 2, n − 3 … words.',
      idea: [
        'A series begins somewhere. So take each card as a possible beginning, listen to the first word after it, and go on as long as the same word is said.',
        'Keep the longest series you found.',
      ],
      right: 'The longest series begins at some card. When this card has its turn, the series is counted to its end, and none of the others can be longer.',
      use: 'For a handful of cards. It counts the same words again and again.',
      views: { cards: CARDS, words: WORDS },
      *steps({ cards }) {
        const n = cards.length
        let best = 0
        yield { at: 'begin', say: n === 1 ? 'A single card, and nothing is said.' : 'Each card is tried as the beginning of a series.', vars: { best }, cards: { cells: cards }, words: { cells: wordsOf(cards) } }
        for (let from = 0; from + 1 < n; from++) {
          const word = wordOf(cards, from + 1)
          let to = from + 1
          while (to + 1 < n && wordOf(cards, to + 1) === word) to++
          const count = to - from, better = count > best
          best = Math.max(best, count)
          yield { at: ['first', ...(count > 1 ? ['on'] : []), ...(better ? ['best'] : [])], say: `From ${cards[from]} on: “${say(word)}” ${count === 1 ? 'once' : count === 2 ? 'twice' : `${count} times`}, ${to + 1 < n ? `then ${cards[to + 1]} is ${say(wordOf(cards, to + 1))}` : 'then the pack ends'}. ${better ? 'The longest so far.' : `Not longer than ${best}.`}`, vars: { count, best }, cards: { cells: cards, tone: { now: range(from, to + 1) } }, words: { cells: wordsOf(cards), tone: { now: range(from + 1, to + 1) } } }
        }
        yield { at: 'end', say: `Return ${best}.`, vars: { best }, cards: { cells: cards }, words: { cells: wordsOf(cards) } }
        return best
      },
      code: {
        python: `
def longest_series(cards):
    n = len(cards)
    best = 0                                   #@ begin
    for start in range(n - 1):
        higher = cards[start + 1] > cards[start]   #@ first
        end = start + 1
        while end + 1 < n and (cards[end + 1] > cards[end]) == higher:
            end += 1                           #@ on
        if end - start > best:
            best = end - start                 #@ best
    return best                                #@ end
`,
        js: `
function longestSeries(cards) {
  const n = cards.length;
  let best = 0;                                //@ begin
  for (let start = 0; start + 1 < n; start++) {
    const higher = cards[start + 1] > cards[start];   //@ first
    let end = start + 1;
    while (end + 1 < n && cards[end + 1] > cards[end] === higher) {
      end++;                                   //@ on
    }
    if (end - start > best) {
      best = end - start;                      //@ best
    }
  }
  return best;                                 //@ end
}
`,
        java: `
class Solution {
  static int longestSeries(int[] cards) {
    int n = cards.length;
    int best = 0;                              //@ begin
    for (int start = 0; start + 1 < n; start++) {
      boolean higher = cards[start + 1] > cards[start];   //@ first
      int end = start + 1;
      while (end + 1 < n && cards[end + 1] > cards[end] == higher) {
        end++;                                 //@ on
      }
      if (end - start > best) {
        best = end - start;                    //@ best
      }
    }
    return best;                               //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int longestSeries(vector<int>& cards) {
  int n = cards.size();
  int best = 0;                                //@ begin
  for (int start = 0; start + 1 < n; start++) {
    bool higher = cards[start + 1] > cards[start];   //@ first
    int end = start + 1;
    while (end + 1 < n && (cards[end + 1] > cards[end]) == higher) {
      end++;                                   //@ on
    }
    if (end - start > best) {
      best = end - start;                      //@ best
    }
  }
  return best;                                 //@ end
}
`,
      },
    },
    {
      id: 'once-through-the-pack',
      name: 'Count along once through the pack',
      time: 'O(n)', space: 'O(1)',
      cost: 'One comparison for each card, and three values to remember: the last word, its count and the best count.',
      idea: [
        'While the cards are turned up, count how often the present word has been said in a row. If the next word is the same, add 1.',
        'If the word changes, a new series begins. It has one word already, so the count becomes 1 and not 0.',
        'Compare the count with the best one at every card. Then no series can be forgotten, not even the last.',
      ],
      right: 'After each card the count is the length of the series that ends right there. Every series ends at some card, and at this card its full length is compared with the best.',
      use: 'For every question about the longest stretch of equal things in a row. The row of words is also the first step to a harder one: how many orders of the cards lead to exactly these words?',
      views: { cards: CARDS, words: WORDS },
      *steps({ cards }) {
        const n = cards.length
        let best = 0, count = 0, last = ''
        yield { at: 'begin', say: 'The first card is turned up. Nothing has been said, so both counts are 0.', vars: { count, best }, cards: { cells: cards, tone: { now: [0], gone: range(1, n) } }, words: { cells: wordsOf(cards, 0) } }
        for (let i = 1; i < n; i++) {
          const word = wordOf(cards, i), same = word === last
          count = same ? count + 1 : 1
          const better = count > best
          best = Math.max(best, count)
          yield { at: [same ? 'same' : 'new', 'best'], say: `${cards[i]} after ${cards[i - 1]}: ${say(word)}. ${same ? `The same word again, that is ${count} in a row.` : last ? 'Another word, so a new series begins with 1.' : 'The first word, a series of 1.'}${better && count > 1 ? ' The longest so far.' : ''}`, vars: { count, best }, cards: { cells: cards, tone: { now: [i], pair: [i - 1], gone: range(i + 1, n) } }, words: { cells: wordsOf(cards, i), tone: { now: range(i - count + 1, i + 1) } } }
          last = word
        }
        const to = range(1, n).find((i) => i >= best && range(i - best + 1, i + 1).every((j) => wordOf(cards, j) === wordOf(cards, i)))
        yield { at: 'end', say: n === 1 ? 'There are no more cards. Return 0.' : `The pack is through. The longest series has ${many(best, 'word')}. Return ${best}.`, vars: { best }, cards: { cells: cards }, words: { cells: wordsOf(cards), tone: to ? { good: range(to - best + 1, to + 1) } : {} } }
        return best
      },
      code: {
        python: `
def longest_series(cards):
    best = count = 0                           #@ begin
    last = None
    for i in range(1, len(cards)):
        higher = cards[i] > cards[i - 1]
        if higher == last:
            count += 1                         #@ same
        else:
            count = 1                          #@ new
        last = higher
        best = max(best, count)                #@ best
    return best                                #@ end
`,
        js: `
function longestSeries(cards) {
  let best = 0, count = 0, last = null;        //@ begin
  for (let i = 1; i < cards.length; i++) {
    const higher = cards[i] > cards[i - 1];
    if (higher === last) {
      count++;                                 //@ same
    } else {
      count = 1;                               //@ new
    }
    last = higher;
    best = Math.max(best, count);              //@ best
  }
  return best;                                 //@ end
}
`,
        java: `
class Solution {
  static int longestSeries(int[] cards) {
    int best = 0, count = 0;                   //@ begin
    boolean last = false;
    for (int i = 1; i < cards.length; i++) {
      boolean higher = cards[i] > cards[i - 1];
      if (count > 0 && higher == last) {
        count++;                               //@ same
      } else {
        count = 1;                             //@ new
      }
      last = higher;
      best = Math.max(best, count);            //@ best
    }
    return best;                               //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int longestSeries(vector<int>& cards) {
  int best = 0, count = 0;                     //@ begin
  bool last = false;
  for (size_t i = 1; i < cards.size(); i++) {
    bool higher = cards[i] > cards[i - 1];
    if (count > 0 && higher == last) {
      count++;                                 //@ same
    } else {
      count = 1;                               //@ new
    }
    last = higher;
    best = max(best, count);                   //@ best
  }
  return best;                                 //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Counts the cards, not the words',
      js: `
function longestSeries(cards) {
  let best = 0, count = 1, last = null;
  for (let i = 1; i < cards.length; i++) {
    const higher = cards[i] > cards[i - 1];
    count = higher === last ? count + 1 : 2;
    last = higher;
    best = Math.max(best, count);
  }
  return best;
}
`,
    },
    {
      name: 'Forgets the last series',
      js: `
function longestSeries(cards) {
  let best = 0, count = 0, last = null;
  for (let i = 1; i < cards.length; i++) {
    const higher = cards[i] > cards[i - 1];
    if (higher === last) count++;
    else {
      best = Math.max(best, count);
      count = 1;
    }
    last = higher;
  }
  return best;
}
`,
    },
    {
      name: 'Hears only “higher”',
      js: `
function longestSeries(cards) {
  let best = 0, count = 0;
  for (let i = 1; i < cards.length; i++) {
    count = cards[i] > cards[i - 1] ? count + 1 : 0;
    best = Math.max(best, count);
  }
  return best;
}
`,
    },
    {
      name: 'Starts a new series with 0',
      js: `
function longestSeries(cards) {
  let best = 0, count = 0, last = null;
  for (let i = 1; i < cards.length; i++) {
    const higher = cards[i] > cards[i - 1];
    if (last === null || higher === last) count++;
    else count = 0;
    last = higher;
    best = Math.max(best, count);
  }
  return best;
}
`,
    },
    {
      name: 'Counts each word over the whole pack',
      js: `
function longestSeries(cards) {
  let higher = 0;
  for (let i = 1; i < cards.length; i++) if (cards[i] > cards[i - 1]) higher++;
  return Math.max(higher, cards.length - 1 - higher);
}
`,
    },
  ],
  mistakes: [
    { title: 'Cards or words', text: 'A series of 3 words lies on 4 cards, because each word needs a card before it. Count what the task asks for.', wrong: 'Counts the cards, not the words', shows: { cards: [1, 2, 3] } },
    { title: 'A new series begins with 1', text: 'The word that ends the old series is the first one of the new one. If the count goes back to 0, this word is lost.', wrong: 'Starts a new series with 0', shows: { cards: [2, 1, 3, 4] } },
    { title: 'The series at the end', text: 'If you look at the count only when the word changes, the last series is never looked at. Either compare at every card, or once more after the loop.', wrong: 'Forgets the last series', shows: { cards: [1, 2, 3, 4] } },
  ],
  questions: [
    { q: 'Do different orders lead to the same words?', a: 'Many do. 1 3 2 and 2 3 1 both give higher, lower. With n cards there are only 2 · 2 · 2 … rows of words, one factor for each card but the first, but far more orders. How many orders belong to a given row of words is a question for a table.' },
    { q: 'How long is the longest series in a shuffled pack?', a: 'Short. For k times the same word, k + 1 cards must lie in exactly the right order, and this has a chance of 1 in 1 · 2 · 3 … (k + 1). With 200,000 cards the longest series usually has 7 or 8 words.' },
    { q: 'What if two cards could be equal?', a: 'Then there is a third word, “equal”. Compare the words and not a yes or no: −1, 0 and 1 for lower, equal and higher.' },
  ],
  related: ['orders-that-follow-up-and-down-signs', 'longest-rising-stretch', 'orders-with-k-new-records'],
}
