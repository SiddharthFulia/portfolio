const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const outside = (lo, hi, n) => [...range(0, lo), ...range(hi + 1, n)]

export default {
  rank: 234,
  title: 'Smallest number of a turned list',
  also: ['find minimum in rotated sorted array', 'how often was a sorted list rotated', 'pivot of a rotated list'],
  level: 'medium',
  tags: ['binary search', 'divide and conquer', 'recursion'],
  topics: ['searching', 'divide-conquer'],
  about: 'A sorted list was turned by some places, so that its start now stands in the middle. Find the smallest number quickly.',

  task: [
    'Customer cards hang on a drum, sorted by number all the way round, and no number is there twice. Somebody has turned the drum. You read the cards from the top, once round, and get the list `cards`.',
    'So the numbers rise, drop once from the largest to the smallest and rise again. If the drum came to rest just where it was, there is no drop at all. Return the smallest number.',
  ],
  call: {
    name: 'lowestCard',
    takes: { cards: { type: 'int[]', label: 'Cards from the top', min: 0, max: 1000000, least: 1, upTo: 100000, most: 10 } },
    gives: 'int',
    valid: ({ cards }) => cards.filter((x, i) => x >= cards[(i + 1) % cards.length]).length > 1 ? 'Cards from the top: the numbers have to rise all the way round, with one drop at most and no number twice.' : undefined,
  },
  examples: [
    { in: { cards: [17, 23, 28, 4, 9, 11, 14] }, out: 4, why: 'After 28 the numbers drop to 4. That is where the sorted order begins.' },
    { in: { cards: [6, 10, 13, 21] }, out: 6, why: 'This drum was not turned. The numbers only rise, so the first card is the smallest.' },
    { in: { cards: [32, 40, 47, 55, 8] }, out: 8, why: 'The smallest card is the very last one.' },
  ],
  limits: [
    { is: '1 to 100,000 cards', so: 'Reading all of them takes 100,000 steps. Every comparison with the last card can rule out half of what is left, so 17 are enough.' },
    { is: 'Numbers from 0 to 1,000,000, none twice', so: 'With equal numbers a comparison could end in a draw and say nothing about the side to go to.' },
  ],
  hints: [
    'Draw the numbers as bars. You see two rising parts. What do you know about every number of the first part, compared with every number of the second?',
    'Take the card in the middle. How do you find out in one comparison whether it hangs in the first part or in the second?',
    'If the middle is larger than the last card, the drop is still to come. If it is not, the middle may be the smallest card itself, so do not throw it away.',
  ],
  asks: {
    views: { cards: { type: 'row', bars: true, label: 'cards' } },
    *steps({ cards }) {
      const draw = (say, tone = {}) => ({ say, cards: { cells: cards, tone } })
      yield draw('Seven cards, read once round from the top of the drum.')
      yield draw('They rise from 17 to 28 and then from 4 to 14. These are two sorted parts.', { kept: range(0, 3), pair: range(3, 7) })
      yield draw('Round the drum the order goes on: 14, the last one, is followed by 17, the first one.', { now: [0, 6] })
      yield draw('17 is on top, but that is only where the drum stopped. It is not the smallest.', { bad: [0] })
      yield draw('The smallest is 4, right after the drop. Return the number 4, not its place 3.', { good: [3] })
    },
  },
  hidden: [
    { name: 'One card', in: { cards: [9] }, breaks: 'Code that waits for a drop and has no answer without one.', catches: ['Waits for a drop and has no answer without one'] },
    { name: 'Two cards, turned', in: { cards: [8, 3] }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'Two cards, not turned', in: { cards: [3, 8] }, breaks: 'Code that compares the middle with the left end.', catches: ['Compares the middle with the left end', 'Waits for a drop and has no answer without one'] },
    { name: 'Turned by one card', in: { cards: [50, 2, 7, 15, 33] }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'Smallest exactly in the middle', in: { cards: [30, 41, 5, 12, 26] }, breaks: 'Code that throws the middle away when it goes left.', catches: ['Throws the middle away when it goes left'] },
    { name: 'Smallest just behind the middle', in: { cards: [12, 14, 19, 25, 1, 3, 6, 10] }, breaks: 'Code that compares the middle with the left end.', catches: ['Compares the middle with the left end'] },
    { name: 'Ten cards that only rise', in: { cards: [2, 3, 5, 8, 13, 21, 34, 55, 89, 144] }, breaks: 'Code that waits for a drop and has no answer without one, or that compares the middle with the left end.', catches: ['Compares the middle with the left end', 'Waits for a drop and has no answer without one'] },
    { name: 'Smallest and largest number', in: { cards: [999999, 1000000, 0, 1] }, breaks: 'Code that compares the middle with the left end.', catches: ['Compares the middle with the left end'] },
    { name: 'Random, size 100,000', size: 100000, make: 'random', breaks: 'Code that throws the middle away when it goes left.', catches: ['Throws the middle away when it goes left'] },
    { name: 'Hardest, size 100,000', size: 100000, make: 'worst', breaks: 'Work that grows faster than it has to, on the input that makes the most of it.' },
  ],
  random(r, n = r.int(1, 9)) {
    let x = r.int(0, 8)
    const sorted = r.list(n, () => (x += r.int(1, n > 10 ? 10 : 6))), cut = r.int(0, n - 1)
    return { cards: [...sorted.slice(cut), ...sorted.slice(0, cut)] }
  },
  // The drop comes as late as possible
  worst: (n) => ({ cards: [...range(1, n), 0] }),

  approaches: [
    {
      id: 'wait-for-the-drop',
      name: 'Read on until the numbers drop',
      time: 'O(n)', space: 'O(1)',
      cost: 'One comparison for each card up to the drop. When the smallest card hangs at the end or the drum was not turned, all cards are read.',
      idea: ['Compare each card with the one before it. The first card that is smaller than the one before is the smallest of all. If no such card comes, the drum was not turned, and the first card is the answer.'],
      right: 'The numbers rise everywhere except at one place, where the largest is followed by the smallest. So a card that is smaller than the one before it can only be the smallest. Without such a place the whole list rises and begins with its smallest number.',
      use: 'For short lists, and when the numbers come one after the other, so that you cannot jump into the middle.',
      views: { cards: { type: 'row', bars: true, label: 'cards' } },
      *steps({ cards }) {
        yield { at: 'begin', say: `Look for the place where the numbers drop. Start with the first card, ${cards[0]}. If no drop comes, it is the smallest.`, vars: {}, cards: { cells: cards, at: { i: 0 }, tone: { now: [0] } } }
        for (let i = 1; i < cards.length; i++) {
          const drop = cards[i] < cards[i - 1]
          yield { at: drop ? 'drop' : 'look', say: drop ? `${cards[i]} is smaller than ${cards[i - 1]}. This is the drop, so ${cards[i]} is the smallest card.` : `${cards[i]} is larger than ${cards[i - 1]}. The numbers still rise, so read on.`, vars: { i }, cards: { cells: cards, at: { i }, tone: drop ? { pair: [i - 1], good: [i] } : { gone: range(0, i - 1), pair: [i - 1], now: [i] } } }
          if (drop) return cards[i]
        }
        yield { at: 'none', say: `All cards are read, and there was no drop. The first card is the smallest: ${cards[0]}.`, vars: {}, cards: { cells: cards, tone: { good: [0] } } }
        return cards[0]
      },
      code: {
        python: `
def lowest_card(cards):
    for i in range(1, len(cards)):            #@ begin
        if cards[i] < cards[i - 1]:           #@ look
            return cards[i]                   #@ drop
    return cards[0]                           #@ none
`,
        js: `
function lowestCard(cards) {
  for (let i = 1; i < cards.length; i++) {    //@ begin
    if (cards[i] < cards[i - 1]) {            //@ look
      return cards[i];                        //@ drop
    }
  }
  return cards[0];                            //@ none
}
`,
        java: `
class Solution {
  static int lowestCard(int[] cards) {
    for (int i = 1; i < cards.length; i++) {  //@ begin
      if (cards[i] < cards[i - 1]) {          //@ look
        return cards[i];                      //@ drop
      }
    }
    return cards[0];                          //@ none
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int lowestCard(const vector<int>& cards) {
  for (int i = 1; i < (int)cards.size(); i++) {   //@ begin
    if (cards[i] < cards[i - 1]) {            //@ look
      return cards[i];                        //@ drop
    }
  }
  return cards[0];                            //@ none
}
`,
      },
    },
    {
      id: 'ask-both-halves',
      name: 'Ask both halves, sorted ones answer at once',
      time: 'O(log n)', space: 'O(log n)',
      cost: 'Of two halves at most one contains the drop, the other answers after one comparison. So each level costs two calls, and there are about log n levels. The open calls take as much memory.',
      idea: [
        'A part whose first card is not larger than its last one has no drop. Its smallest card is the first one, and nothing else has to be read.',
        'Any other part is cut into two halves. Each half gives its smallest card in the same way, and the smaller of both is the answer for the part.',
      ],
      right: 'A part that rises gives its first card, which is right. Of any other part every card lies in one of the two halves, so the smaller of both answers is the smallest of all. Each cut makes the parts shorter, and a single card always counts as sorted.',
      use: 'When you want the version that explains itself: no pointer has to move, and there is no question which end to compare with. It is a good way to check the loop below.',
      views: { cards: { type: 'row', label: 'cards' }, calls: { type: 'tree', label: 'the parts, and the smallest of each' } },
      *steps({ cards }) {
        const cells = ['']; cells[0] = `0-${cards.length - 1}`
        const kids = [[]], notes = {}, n = cards.length
        const draw = (at, say, node, lo, hi, vars, tone) => ({ at, say, vars: { lo, hi, ...vars }, cards: { cells: cards, span: { part: [lo, hi] }, tone: { gone: outside(lo, hi, n), ...tone } }, calls: { cells, kids, notes, tone: { kept: Object.keys(notes).map(Number).filter((k) => k !== node), now: [node] } } })
        const add = (parent, lo, hi) => { const i = cells.push(`${lo}-${hi}`) - 1; kids.push([]); kids[parent].push(i); return i }
        function* smallest(node, lo, hi) {
          if (cards[lo] <= cards[hi]) {
            notes[node] = `${cards[lo]}`
            yield draw('sorted', lo === hi ? `Only place ${lo} is in this part. Its smallest card is ${cards[lo]}.` : `Places ${lo} to ${hi}: from ${cards[lo]} to ${cards[hi]} it goes up, so there is no drop. The smallest card is the first one, ${cards[lo]}.`, node, lo, hi, {}, { good: [lo], pair: lo === hi ? [] : [hi] })
            return cards[lo]
          }
          const middle = (lo + hi) >> 1, left = add(node, lo, middle), right = add(node, middle + 1, hi)
          yield draw('cut', `Places ${lo} to ${hi}: ${cards[lo]} at the start is larger than ${cards[hi]} at the end, so the drop is in here. Cut behind place ${middle}.`, node, lo, hi, { middle }, { bad: [lo, hi] })
          const a = yield* smallest(left, lo, middle), b = yield* smallest(right, middle + 1, hi)
          notes[node] = `${Math.min(a, b)}`
          yield draw('smaller', `The halves say ${a} and ${b}. The smaller one, ${Math.min(a, b)}, is the smallest card of places ${lo} to ${hi}.`, node, lo, hi, {}, { good: [cards.indexOf(Math.min(a, b))] })
          return Math.min(a, b)
        }
        yield draw('begin', `Which is the smallest card from place 0 to ${n - 1}? Compare the first card of this part with the last one.`, 0, 0, n - 1, {}, { pair: [0, n - 1] })
        return yield* smallest(0, 0, n - 1)
      },
      code: {
        python: `
def lowest_card(cards):
    def smallest(lo, hi):
        if cards[lo] <= cards[hi]:
            return cards[lo]                  #@ sorted
        middle = (lo + hi) // 2               #@ cut
        left = smallest(lo, middle)
        right = smallest(middle + 1, hi)
        return min(left, right)               #@ smaller

    return smallest(0, len(cards) - 1)        #@ begin
`,
        js: `
function lowestCard(cards) {
  function smallest(lo, hi) {
    if (cards[lo] <= cards[hi]) return cards[lo];   //@ sorted
    const middle = (lo + hi) >> 1;            //@ cut
    const left = smallest(lo, middle);
    const right = smallest(middle + 1, hi);
    return Math.min(left, right);             //@ smaller
  }
  return smallest(0, cards.length - 1);       //@ begin
}
`,
        java: `
class Solution {
  static int lowestCard(int[] cards) {
    return smallest(cards, 0, cards.length - 1);   //@ begin
  }

  static int smallest(int[] cards, int lo, int hi) {
    if (cards[lo] <= cards[hi]) return cards[lo];   //@ sorted
    int middle = (lo + hi) / 2;               //@ cut
    int left = smallest(cards, lo, middle);
    int right = smallest(cards, middle + 1, hi);
    return Math.min(left, right);             //@ smaller
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int smallest(const vector<int>& cards, int lo, int hi) {
  if (cards[lo] <= cards[hi]) return cards[lo];   //@ sorted
  int middle = (lo + hi) / 2;                 //@ cut
  int left = smallest(cards, lo, middle);
  int right = smallest(cards, middle + 1, hi);
  return min(left, right);                    //@ smaller
}

int lowestCard(const vector<int>& cards) {
  return smallest(cards, 0, cards.size() - 1);   //@ begin
}
`,
      },
    },
    {
      id: 'compare-with-the-end',
      name: 'Compare the middle with the right end',
      time: 'O(log n)', space: 'O(1)',
      cost: 'One comparison in each round, and half of what is left goes. For 100,000 cards that is 17 rounds at most, without any memory.',
      idea: [
        'Keep the part from `lo` to `hi` in which the smallest card must be. Compare the middle card with the one at `hi`.',
        'If the middle one is larger, the drop lies between them, and the smallest card comes after the middle. If it is smaller, the cards rise from the middle to `hi`, so nothing behind the middle can be the smallest. The middle itself can, and it stays.',
      ],
      right: 'The part always contains the smallest card. A middle card larger than the end cannot be the smallest, and neither can the cards from `lo` up to it, because the drop comes later. In the other case each card behind the middle is larger than the middle. So only cards that cannot be the answer go, and the last one left is the answer.',
      use: 'For long lists in memory. The place where it stops also tells by how many places the list was turned.',
      views: { cards: { type: 'row', bars: true, label: 'cards' } },
      *steps({ cards }) {
        const n = cards.length
        let lo = 0, hi = n - 1
        const draw = (at, say, vars, more) => ({ at, say, vars: { lo, hi, ...vars }, cards: { cells: cards, ...more } })
        yield draw('begin', n > 1 ? `Look for the smallest card. It can hang at any place from lo = 0 to hi = ${hi}. Compare the middle one with the one at hi.` : 'There is only one card, so nothing has to be compared.', {}, { at: { lo, hi }, tone: {} })
        while (lo < hi) {
          const middle = (lo + hi) >> 1, x = cards[middle], end = cards[hi], was = { lo, middle, hi }, later = x > end
          if (later) lo = middle + 1; else hi = middle
          yield draw(later ? 'later' : 'here', later ? `${x} in the middle is larger than ${end} at hi, so the numbers drop between them. All up to place ${middle} are larger than what comes after the drop: lo moves to ${lo}.` : `${x} in the middle is smaller than ${end} at hi, so from here on the numbers rise. Nothing behind ${x} can be the smallest: hi moves to ${hi}.`, { middle }, { at: { lo, middle, hi }, tone: { gone: outside(was.lo, was.hi, n), pair: [was.hi], now: [middle], bad: later ? range(was.lo, middle) : range(middle + 1, was.hi) } })
        }
        yield draw('done', `Only place ${lo} is left. The smallest card is ${cards[lo]}.`, {}, { at: { lo }, tone: { gone: outside(lo, lo, n), good: [lo] } })
        return cards[lo]
      },
      code: {
        python: `
def lowest_card(cards):
    lo, hi = 0, len(cards) - 1                #@ begin
    while lo < hi:
        middle = (lo + hi) // 2
        if cards[middle] > cards[hi]:
            lo = middle + 1                   #@ later
        else:
            hi = middle                       #@ here
    return cards[lo]                          #@ done
`,
        js: `
function lowestCard(cards) {
  let lo = 0, hi = cards.length - 1;          //@ begin
  while (lo < hi) {
    const middle = (lo + hi) >> 1;
    if (cards[middle] > cards[hi]) lo = middle + 1;   //@ later
    else hi = middle;                         //@ here
  }
  return cards[lo];                           //@ done
}
`,
        java: `
class Solution {
  static int lowestCard(int[] cards) {
    int lo = 0, hi = cards.length - 1;        //@ begin
    while (lo < hi) {
      int middle = (lo + hi) / 2;
      if (cards[middle] > cards[hi]) lo = middle + 1;   //@ later
      else hi = middle;                       //@ here
    }
    return cards[lo];                         //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int lowestCard(const vector<int>& cards) {
  int lo = 0, hi = (int)cards.size() - 1;     //@ begin
  while (lo < hi) {
    int middle = (lo + hi) / 2;
    if (cards[middle] > cards[hi]) lo = middle + 1;   //@ later
    else hi = middle;                         //@ here
  }
  return cards[lo];                           //@ done
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Compares the middle with the left end',
      js: `
function lowestCard(cards) {
  let lo = 0, hi = cards.length - 1;
  while (lo < hi) {
    const middle = (lo + hi) >> 1;
    if (cards[middle] >= cards[lo]) lo = middle + 1; else hi = middle;
  }
  return cards[lo];
}
`,
    },
    {
      name: 'Throws the middle away when it goes left',
      js: `
function lowestCard(cards) {
  let lo = 0, hi = cards.length - 1;
  while (lo < hi) {
    const middle = (lo + hi) >> 1;
    if (cards[middle] > cards[hi]) lo = middle + 1; else hi = middle - 1;
  }
  return cards[lo];
}
`,
    },
    {
      name: 'Waits for a drop and has no answer without one',
      js: `
function lowestCard(cards) {
  for (let i = 1; i < cards.length; i++) if (cards[i] < cards[i - 1]) return cards[i];
  return -1;
}
`,
    },
  ],
  mistakes: [
    { title: 'Comparing with the left end', text: 'If the middle is larger than the left end, the drop may come later, or there may be none in this part and the left end is the smallest. One comparison cannot tell these two apart. With the right end each result has only one meaning.', wrong: 'Compares the middle with the left end', shows: { cards: [2, 5, 7] } },
    { title: 'Throwing the middle away', text: 'A middle card that is smaller than the end may be the very one you look for. `hi = middle` keeps it. `hi = middle - 1` is right only in searches that test the middle for a hit first.', wrong: 'Throws the middle away when it goes left', shows: { cards: [7, 1, 4] } },
    { title: 'Forgetting the drum that was not turned', text: 'A list that rises from start to end has no drop. A loop that only looks for the drop runs through and needs an answer for this case: the first card.', wrong: 'Waits for a drop and has no answer without one', shows: { cards: [4, 6, 9] } },
    { title: 'Returning the place instead of the number', text: 'At the end `lo` is a place on the drum. The number that hangs there is `cards[lo]`. The place is worth having too: it says by how many cards the drum was turned.' },
  ],
  questions: [
    { q: 'How do I find out by how many places the list was turned?', a: 'Return `lo` instead of `cards[lo]`. The smallest number would stand at place 0 in the sorted list, so its place now is the number of cards that were moved to the front.' },
    { q: 'What if numbers may occur twice?', a: 'Then the middle can be equal to the end, and you do not know on which side the smallest is. In this case only the end may go, `hi = hi - 1`, because its twin in the middle stays. With many equal numbers this takes n steps.' },
    { q: 'How do I find the largest number?', a: 'It stands right before the smallest. Take the place before `lo`, and the last place when `lo` is 0.' },
    { q: 'Why does the loop use `lo < hi` and not `lo <= hi`?', a: 'There is no wanted number to compare with, so the search is over when one place is left. With `lo <= hi` the step `hi = middle` would change nothing in the end, and the loop would not stop.' },
    { q: 'Do I need the smallest number to search in a turned list?', a: 'It is one way: find the smallest first, then search in the sorted part that can hold the number. It can also be done in a single search, by asking in every round which half is sorted.' },
  ],
  related: ['find-a-number-in-a-turned-list', 'find-a-peak', 'first-yes-after-all-the-nos'],
}
