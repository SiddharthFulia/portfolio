const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const spoken = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const size = ([w, h]) => `${w} by ${h}`
const cardsOf = (n) => (n === 1 ? '1 card' : `${n} cards`)
const fits = (a, b) => a[0] < b[0] && a[1] < b[1]
const links = (chain, tone) => chain.slice(1).map((c, k) => [chain[k], c, tone])

export default {
  rank: 337,
  title: 'Longest row of nested cards',
  also: ['russian doll envelopes', 'two-dimensional longest increasing subsequence', 'stack of boxes'],
  level: 'hard',
  sections: ['sorting', 'binary-search'],
  tags: ['dynamic programming', 'sorting', 'binary search'],
  topics: ['dp-lis', 'sorting'],
  about: 'A card can lie on another one if it is both narrower and lower. Build the tallest stack of cards with a rim showing everywhere.',

  task: [
    'You make greeting cards by gluing sheets of coloured paper on top of each other. `cards` lists the sheets as `[width, height]`. A sheet may only go onto one that is both wider and higher, so that a rim of the lower one shows on all four sides.',
    'Return how many sheets the largest stack can have. The sheets have a pattern and must not be turned: 2 by 5 stays 2 by 5. The order in the list means nothing, you may take the sheets as you like.',
  ],
  call: {
    name: 'mostCards',
    takes: { cards: { type: 'int[][]', label: 'Cards as [width, height]', min: 1, max: 100000, least: 1, upTo: 5000, most: 7 } },
    gives: 'int',
    valid: ({ cards }) => (cards.some((c) => c.length !== 2) ? 'Each card needs two numbers, its width and its height.' : undefined),
  },
  examples: [
    { in: { cards: [[6, 7], [2, 3], [5, 4], [3, 8], [6, 5], [4, 6]] }, out: 3, why: 'For example 2 by 3 on 5 by 4 on 6 by 7. The two cards of width 6 do not fit onto each other.' },
    { in: { cards: [[4, 4], [4, 6], [4, 5]] }, out: 1, why: 'All are equally wide, so none leaves a rim at the sides.' },
    { in: { cards: [[2, 5], [6, 3], [7, 8]] }, out: 2, why: '2 by 5 could only go onto 6 by 3 if you turned one of them, and that is forbidden.' },
  ],
  limits: [
    { is: '1 to 5,000 cards', so: 'Comparing each card with each other one takes up to 12.5 million steps once they are sorted. Trying all stacks is hopeless.' },
    { is: 'Sides from 1 to 100,000', so: 'Only which one is larger matters. The sizes themselves never have to be added or multiplied.' },
  ],
  hints: [
    'In which order would you have to look at the cards, so that everything that could lie on a card has been seen before it?',
    'Sort by width. Then only the heights still have to rise. Which problem about a list of numbers is that?',
    'Two cards of the same width are a trap: one after the other, their heights may rise, and still they do not fit. How can you sort them so that this never happens?',
  ],
  asks: {
    views: { cards: { type: 'plane', label: 'cards: width to the right, height upwards' } },
    *steps({ cards }) {
      const draw = (say, tone = {}, lines = []) => ({ say, cards: { points: cards, tone, lines } })
      yield draw('Six sheets of paper. Each point is one: the further right, the wider, and the further up, the higher.')
      yield draw('2 by 3 fits onto 5 by 4, for it is narrower and lower. In the picture: further left and further down.', { good: [1, 2] }, [[1, 2, 'good']])
      yield draw('4 by 6 does not fit onto 5 by 4. It is narrower, but higher.', { bad: [5, 2] }, [[5, 2, 'bad']])
      yield draw('6 by 5 does not fit onto 6 by 7 either. They are equally wide, and no rim would show at the sides.', { bad: [4, 0] }, [[4, 0, 'bad']])
      yield draw('The longest way that always goes to the right and up has 3 points. Return 3.', { good: [1, 2, 0] }, [[1, 2, 'good'], [2, 0, 'good']])
    },
  },
  cases: [
    { name: 'One card', in: { cards: [[3, 3]] } },
    { name: 'Two equal cards', in: { cards: [[4, 5], [4, 5]] } },
    { name: 'All fit into each other', in: { cards: [[5, 5], [1, 1], [4, 4], [2, 2], [3, 3]] } },
    { name: 'Wider means lower', in: { cards: [[1, 9], [3, 7], [5, 5], [7, 3]] } },
    { name: 'Same height, different width', in: { cards: [[1, 4], [2, 4], [3, 4], [4, 6]] } },
    { name: 'Same width, rising heights', in: { cards: [[1, 1], [3, 2], [3, 3], [3, 4], [5, 5]] } },
    { name: 'A large card that blocks many', in: { cards: [[9, 2], [1, 1], [4, 5], [5, 6], [6, 7]] } },
    { name: 'A narrow one that is too high', in: { cards: [[1, 5], [2, 3], [3, 4]] } },
    { name: 'The largest sizes', in: { cards: [[100000, 1], [99999, 99999], [3, 2], [100000, 100000]] } },
    { name: 'Turning would help', in: { cards: [[1, 4], [5, 2], [3, 6], [7, 4]] } },
  ],
  large: [500, 5000],
  random(r, n = null) {
    if (!n) { const top = r.pick([4, 6, 9]); return { cards: range(0, r.int(1, 7)).map(() => [r.int(1, top), r.int(1, top)]) } }
    return { cards: range(0, n).map(() => { const w = r.int(1, Math.ceil(n / 4)); return [w, r.int(w, w + n)] }) }
  },
  worst: (n) => ({ cards: range(0, n).map((i) => [((i * 7919) % n) + 1, ((i * 7919) % n) + 1]) }),

  approaches: [
    {
      id: 'lay-on-whatever-fits',
      name: 'Lay on whatever fits',
      time: 'O(n · 2ⁿ)', space: 'O(n)',
      cost: 'If all cards fit into each other, every choice of cards is a stack, and all of them are built. For each stack all n cards are looked at once. The space is for the stack in hand.',
      idea: [
        'Take any card as the lowest one. Then lay on each card that fits, one after the other, and from there go on in the same way.',
        'The function returns how many cards a stack on this card can have at most, the card itself included. The best start of all is the answer.',
      ],
      right: 'Every stack has a lowest card, on it a second one, and so on, and each of these is among the cards that are tried at its place. So all stacks are built and the largest one is among them. It ends, because each card laid on is smaller than the one below.',
      use: 'To understand the question, and to check a faster way with few cards.',
      views: { cards: { type: 'plane', label: 'cards: width and height' } },
      *steps({ cards }) {
        const asked = cards.map(() => 0)
        let best = 0, met = 0
        const draw = (at, say, vars, stack = [], tone = 'good') => ({ at, say, vars: { ...vars, best }, cards: { points: cards, tone: { [tone]: stack }, lines: links(stack, tone) } })
        yield draw('begin', 'How many cards can lie on each other? Take each card as the lowest one and lay on everything that fits.', {})
        function* on(stack) {
          const c = stack.at(-1), more = stack.length > best
          asked[c]++
          met++
          best = Math.max(best, stack.length)
          const say = stack.length > 1 ? `Lay ${size(cards[c])} onto ${size(cards[stack.at(-2)])}. That is a stack of ${cardsOf(stack.length)}.` : `${size(cards[c])} is the lowest card now.`
          yield draw(stack.length > 1 ? 'lay' : 'begin', `${say} ${more ? 'That is the most so far.' : `The most stays ${best}.`}`, { stack: stack.length }, stack, more ? 'good' : 'pair')
          let above = 0
          for (const d of range(0, cards.length)) if (fits(cards[d], cards[c])) above = Math.max(above, yield* on([...stack, d]))
          return above + 1
        }
        let answer = 0
        for (const c of range(0, cards.length)) answer = Math.max(answer, yield* on([c]))
        const again = range(0, cards.length).filter((c) => cards.some((d) => fits(d, cards[c]))).sort((a, b) => asked[b] - asked[a])[0]
        yield draw('end', `The most is ${cardsOf(answer)}. ${met === 1 ? 'One stack was' : `${met} stacks were`} built.${asked[again] > 1 ? ` What can lie on ${size(cards[again])} was tried ${asked[again] === 2 ? 'twice' : `${asked[again]} times`}, with the same result each time.` : ''}`, {})
        return answer
      },
      code: {
        python: `
def most_cards(cards):
    def stack_on(card):
        above = 0
        for other in cards:
            if other[0] < card[0] and other[1] < card[1]:   #@ lay
                above = max(above, stack_on(other))  #@ lay
        return above + 1

    return max(stack_on(card) for card in cards)     #@ begin end
`,
        js: `
function mostCards(cards) {
  function stackOn(card) {
    let above = 0;
    for (const other of cards) {
      if (other[0] < card[0] && other[1] < card[1]) {   //@ lay
        above = Math.max(above, stackOn(other));     //@ lay
      }
    }
    return above + 1;
  }
  let best = 0;
  for (const card of cards) best = Math.max(best, stackOn(card));   //@ begin
  return best;                                       //@ end
}
`,
        java: `
class Solution {
  static int mostCards(int[][] cards) {
    int best = 0;
    for (int[] card : cards) best = Math.max(best, stackOn(cards, card));   //@ begin
    return best;                                     //@ end
  }

  static int stackOn(int[][] cards, int[] card) {
    int above = 0;
    for (int[] other : cards) {
      if (other[0] < card[0] && other[1] < card[1]) {   //@ lay
        above = Math.max(above, stackOn(cards, other));   //@ lay
      }
    }
    return above + 1;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int stackOn(const vector<vector<int>>& cards, const vector<int>& card) {
  int above = 0;
  for (const vector<int>& other : cards) {
    if (other[0] < card[0] && other[1] < card[1]) {  //@ lay
      above = max(above, stackOn(cards, other));     //@ lay
    }
  }
  return above + 1;
}

int mostCards(const vector<vector<int>>& cards) {
  int best = 0;
  for (const vector<int>& card : cards) best = max(best, stackOn(cards, card));   //@ begin
  return best;                                       //@ end
}
`,
      },
    },
    {
      id: 'sort-and-look-back',
      name: 'Sort by width and look back',
      time: 'O(n²)', space: 'O(n)',
      cost: 'Sorting is quick. After it each card is compared with all cards before it, n · (n - 1) / 2 times.',
      idea: [
        'Sort the cards by width. Now everything that can lie on a card stands before it in the list, and nothing after it matters.',
        'Write a number under each card: `best[i]` is the most cards a stack can have whose lowest card is card i. Look at all cards before it that fit, take the largest of their numbers and add 1.',
      ],
      right: 'A stack on card i is the card itself and, on it, a stack on some smaller card. That one should be as large as possible, and its number is already there, because it is narrower. So no stack has to be built twice, and one number for each card is enough.',
      use: 'When a few thousand cards are the most you have, or when the rule for fitting is more complicated than two sides.',
      views: { cards: { type: 'plane', label: 'cards: width and height' }, table: { type: 'grid', label: 'sorted by width' } },
      *steps({ cards }) {
        const sorted = [...cards].sort((a, b) => a[0] - b[0]), n = sorted.length, best = sorted.map(() => ''), under = sorted.map(() => -1)
        const draw = (at, say, vars, tone = {}, look = {}, lines = []) => ({ at, say, vars, cards: { points: sorted, tone, lines }, table: { rows: [sorted.map((c) => c[0]), sorted.map((c) => c[1]), best], left: ['width', 'height', 'best'], top: range(0, n), tone: look } })
        yield draw('sort', 'Sorted by width, all cards that could lie on a card stand to the left of it. For each card ask: how many cards has the largest stack with this one at the bottom?', {})
        for (let i = 0; i < n; i++) {
          const small = range(0, i).filter((j) => fits(sorted[j], sorted[i])), from = small.reduce((x, j) => (x < 0 || best[j] > best[x] ? j : x), -1)
          best[i] = from < 0 ? 1 : best[from] + 1
          under[i] = from
          const say = from < 0 ? `${size(sorted[i])}: ${i ? 'no card before it is narrower and lower' : 'nothing stands before it'}. It lies alone, 1 card.` : `${size(sorted[i])}: ${spoken(small.map((j) => size(sorted[j])))} fit${small.length > 1 ? '' : 's'} on it. ${small.length > 1 ? `The largest stack there has ${best[from]}` : `The stack there has ${best[from]}`}, so ${best[from]} + 1 = ${best[i]}.`
          yield draw(from < 0 ? ['look', 'write'] : ['look', 'higher', 'write'], say, { i, 'best[i]': best[i] }, { pair: small, now: [i] }, { now: [[0, i], [1, i]], pair: small.map((j) => [2, j]), kept: from < 0 ? [] : [[2, from]], good: [[2, i]] }, small.map((j) => [j, i, j === from ? 'good' : undefined]))
        }
        const answer = Math.max(...best), chain = []
        for (let i = best.indexOf(answer); i >= 0; i = under[i]) chain.push(i)
        yield draw('end', `The largest number is ${answer}.${answer > 1 ? ` Such a stack from the bottom up: ${chain.map((i) => size(sorted[i])).join(', then ')}.` : ' No card fits onto another one.'}`, { answer }, { good: chain }, { good: chain.map((i) => [2, i]) }, links(chain, 'good'))
        return answer
      },
      code: {
        python: `
def most_cards(cards):
    cards = sorted(cards)                            #@ sort
    best = []
    for i, (width, height) in enumerate(cards):
        above = 0
        for j in range(i):                           #@ look
            if cards[j][0] < width and cards[j][1] < height and best[j] > above:   #@ look
                above = best[j]                      #@ higher
        best.append(above + 1)                       #@ write
    return max(best)                                 #@ end
`,
        js: `
function mostCards(cards) {
  const sorted = [...cards].sort((a, b) => a[0] - b[0]);   //@ sort
  const best = [];
  for (let i = 0; i < sorted.length; i++) {
    const [width, height] = sorted[i];
    let above = 0;
    for (let j = 0; j < i; j++) {                    //@ look
      if (sorted[j][0] < width && sorted[j][1] < height) {   //@ look
        above = Math.max(above, best[j]);            //@ higher
      }
    }
    best.push(above + 1);                            //@ write
  }
  return Math.max(...best);                          //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int mostCards(int[][] cards) {
    int[][] sorted = cards.clone();                  //@ sort
    Arrays.sort(sorted, (a, b) -> a[0] - b[0]);      //@ sort
    int[] best = new int[sorted.length];
    int answer = 0;
    for (int i = 0; i < sorted.length; i++) {
      int above = 0;
      for (int j = 0; j < i; j++) {                  //@ look
        if (sorted[j][0] < sorted[i][0] && sorted[j][1] < sorted[i][1]) {   //@ look
          above = Math.max(above, best[j]);          //@ higher
        }
      }
      best[i] = above + 1;                           //@ write
      answer = Math.max(answer, best[i]);            //@ end
    }
    return answer;                                   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int mostCards(vector<vector<int>> cards) {
  sort(cards.begin(), cards.end());                  //@ sort
  vector<int> best;
  int answer = 0;
  for (size_t i = 0; i < cards.size(); i++) {
    int above = 0;
    for (size_t j = 0; j < i; j++) {                 //@ look
      if (cards[j][0] < cards[i][0] && cards[j][1] < cards[i][1]) {   //@ look
        above = max(above, best[j]);                 //@ higher
      }
    }
    best.push_back(above + 1);                       //@ write
    answer = max(answer, best[i]);                   //@ end
  }
  return answer;                                     //@ end
}
`,
      },
    },
    {
      id: 'only-the-heights-have-to-rise',
      name: 'Sort so that only the heights matter',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Sorting, and then one binary search for each card. The list holds at most one height for each card.',
      idea: [
        'Sort by width again, but put cards of the same width the other way round: the highest one first. Now a stack is the same as a choice of heights that rises from left to right.',
        'For each number of cards keep one height only: `ends[k]` is the smallest height that the bottom card of a stack of k + 1 cards can have. The smaller it is, the more of the later cards can go under it. A binary search finds the largest stack a new card can go under.',
      ],
      right: 'If the heights in a choice rise, the widths rise as well: they never fall because of the sorting, and two cards of equal width stand with falling heights, so they are never both chosen. The other way round, every stack appears as such a choice. And only the smallest end of each length has to be kept, because whatever fits under a higher one fits under it too.',
      use: 'When there are many cards. The trick with the order works whenever two things have to rise strictly at once.',
      views: { table: { type: 'grid', label: 'by width, equal widths highest first' }, ends: { type: 'row', label: 'ends: smallest height below k + 1 cards' } },
      *steps({ cards }) {
        const sorted = [...cards].sort((a, b) => a[0] - b[0] || b[1] - a[1]), n = sorted.length, ends = []
        const draw = (at, say, vars, tone = {}, look = {}) => ({ at, say, vars, table: { rows: [sorted.map((c) => c[0]), sorted.map((c) => c[1])], left: ['width', 'height'], top: range(0, n), tone }, ends: { cells: ends, tone: look } })
        const twice = range(1, n).filter((i) => sorted[i][0] === sorted[i - 1][0] && sorted[i][1] < sorted[i - 1][1])[0]
        yield draw('sort', `Which cards can be on each other? From left to right the widths do not fall, so only the heights have to rise.${twice ? ` ${size(sorted[twice])} stands behind ${size(sorted[twice - 1])}, so these two never rise.` : ''}`, {}, { pair: range(0, n).map((i) => [1, i]), ...(twice && { bad: [[1, twice - 1], [1, twice]] }) })
        for (let i = 0; i < n; i++) {
          const h = sorted[i][1], found = ends.findIndex((e) => e >= h), k = found < 0 ? ends.length : found, old = ends[k]
          ends[k] = h
          const under = k ? `The largest stack that fits on it has ${cardsOf(k)} and ends with height ${ends[k - 1]}.` : `${i ? 'No height in the list is lower' : 'It is the first card'}, so nothing lies on it.`
          const then = old === undefined ? `Now there is a stack of ${k + 1}, with ${h} at the bottom.` : old === h ? `A stack of ${k + 1} with height ${h} is known already.` : `A stack of ${k + 1} ended with ${old} before. ${h} is better, more cards are higher.`
          yield draw(['find', old === undefined ? 'more' : 'better'], `${size(sorted[i])}. ${under} ${then}`, { h, k }, { now: [[1, i]], gone: range(0, i).flatMap((j) => [[0, j], [1, j]]) }, { pair: range(0, k), good: [k] })
        }
        yield draw('end', `All cards are done. The list has ${ends.length} ${ends.length === 1 ? 'entry' : 'entries'}, so the largest stack has ${cardsOf(ends.length)}. The heights in the list need not belong to one stack.`, { answer: ends.length }, {}, { good: range(0, ends.length) })
        return ends.length
      },
      code: {
        python: `
from bisect import bisect_left

def most_cards(cards):
    ends = []
    for width, height in sorted(cards, key=lambda c: (c[0], -c[1])):   #@ sort
        k = bisect_left(ends, height)                #@ find
        if k == len(ends):                           #@ more better
            ends.append(height)                      #@ more
        else:                                        #@ better
            ends[k] = height                         #@ better
    return len(ends)                                 #@ end
`,
        js: `
function mostCards(cards) {
  const sorted = [...cards].sort((a, b) => a[0] - b[0] || b[1] - a[1]);   //@ sort
  const ends = [];
  for (const [, height] of sorted) {
    let low = 0, high = ends.length;                 //@ find
    while (low < high) {                             //@ find
      const mid = (low + high) >> 1;                 //@ find
      if (ends[mid] >= height) high = mid;           //@ find
      else low = mid + 1;                            //@ find
    }
    ends[low] = height;                              //@ more better
  }
  return ends.length;                                //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int mostCards(int[][] cards) {
    int[][] sorted = cards.clone();                  //@ sort
    Arrays.sort(sorted, (a, b) -> a[0] != b[0] ? a[0] - b[0] : b[1] - a[1]);   //@ sort
    int[] ends = new int[sorted.length];
    int count = 0;
    for (int[] card : sorted) {
      int low = 0, high = count;                     //@ find
      while (low < high) {                           //@ find
        int mid = (low + high) / 2;                  //@ find
        if (ends[mid] >= card[1]) high = mid;        //@ find
        else low = mid + 1;                          //@ find
      }
      ends[low] = card[1];                           //@ more better
      if (low == count) count++;                     //@ more
    }
    return count;                                    //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int mostCards(vector<vector<int>> cards) {
  sort(cards.begin(), cards.end(), [](const vector<int>& a, const vector<int>& b) {   //@ sort
    return a[0] != b[0] ? a[0] < b[0] : a[1] > b[1];   //@ sort
  });                                                //@ sort
  vector<int> ends;
  for (const vector<int>& card : cards) {
    auto place = lower_bound(ends.begin(), ends.end(), card[1]);   //@ find
    if (place == ends.end()) ends.push_back(card[1]);   //@ more
    else *place = card[1];                           //@ better
  }
  return ends.size();                                //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Sorts equal widths with rising heights',
      js: `
function mostCards(cards) {
  const ends = [];
  for (const [, h] of [...cards].sort((a, b) => a[0] - b[0] || a[1] - b[1])) {
    const k = ends.findIndex((e) => e >= h);
    ends[k < 0 ? ends.length : k] = h;
  }
  return ends.length;
}
`,
    },
    {
      name: 'Lets equal sides fit onto each other',
      js: `
function mostCards(cards) {
  const sorted = [...cards].sort((a, b) => a[0] - b[0] || a[1] - b[1]), best = [];
  sorted.forEach(([, h], i) => {
    let above = 0;
    for (let j = 0; j < i; j++) if (sorted[j][1] <= h) above = Math.max(above, best[j]);
    best.push(above + 1);
  });
  return Math.max(...best);
}
`,
    },
    {
      name: 'Turns the cards so that they fit',
      js: `
function mostCards(cards) {
  const ends = [];
  const turned = cards.map(([w, h]) => [Math.min(w, h), Math.max(w, h)]);
  for (const [, h] of turned.sort((a, b) => a[0] - b[0] || b[1] - a[1])) {
    const k = ends.findIndex((e) => e >= h);
    ends[k < 0 ? ends.length : k] = h;
  }
  return ends.length;
}
`,
    },
    {
      name: 'Begins with the smallest area and adds whatever fits next',
      js: `
function mostCards(cards) {
  let last = [0, 0], count = 0;
  for (const c of [...cards].sort((a, b) => a[0] * a[1] - b[0] * b[1])) {
    if (last[0] < c[0] && last[1] < c[1]) { last = c; count++; }
  }
  return count;
}
`,
    },
  ],
  mistakes: [
    { title: 'Sorting equal widths the wrong way', text: 'With 3 by 2 before 3 by 4 the heights rise, and a search for rising heights takes both. Put the higher one first, then this cannot happen.', wrong: 'Sorts equal widths with rising heights', shows: { cards: [[3, 2], [3, 4]] } },
    { title: 'Allowing equal sides', text: 'The rim has to show on all sides, so both numbers must be truly smaller. In the binary search this means looking for the first end that is not smaller than the height.', wrong: 'Lets equal sides fit onto each other', shows: { cards: [[1, 4], [2, 4]] } },
    { title: 'Turning the cards', text: 'If turning were allowed, you would lay the shorter side of each card across before you begin. Here that gives stacks that do not exist. Read the question twice.', wrong: 'Turns the cards so that they fit', shows: { cards: [[2, 5], [6, 3]] } },
    { title: 'Going by the area', text: 'A larger area does not mean that a card is larger in both directions. 8 by 1 is small and still blocks every card that is narrower than 9.', wrong: 'Begins with the smallest area and adds whatever fits next', shows: { cards: [[8, 1], [3, 4], [4, 5]] } },
  ],
  questions: [
    { q: 'Why may I throw the widths away after sorting?', a: 'Because the order remembers what matters about them. Of two cards in a rising choice of heights, the right one is at least as wide, and it cannot be equally wide since equal widths stand with falling heights. So it is wider.' },
    { q: 'Do the heights in `ends` form the stack?', a: 'No, they can come from different stacks. Only their number is right. To get the cards, remember for each card which one stood at the bottom of the stack it went under, and walk back from the last end.' },
    { q: 'What if turning were allowed?', a: 'Then turn each card first so that the smaller side is the width, and go on as before. If two turned cards fit in any way, they also fit in this one.' },
    { q: 'Does it work with three sides, for boxes?', a: 'Only the way with n² steps does without changes. After sorting by one side two others are left, and for these one list of ends is no longer enough. Faster ways need a tree for the second side.' },
  ],
  related: ['longest-increasing-subsequence', 'how-many-longest-rising-selections'],
}
