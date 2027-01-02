const range = (n) => Array.from({ length: n }, (_, i) => i)
// How many places the drawing needs, and a number as its row of zeros and ones
const widthOf = (cards) => Math.max(1, Math.max(...cards).toString(2).length)
const row = (x, width) => x.toString(2).padStart(width, '0')
const table = (cards, width, tone = {}) => ({ rows: cards.map((x) => [...row(x, width)].map(Number)), top: range(width).map((c) => width - 1 - c), left: cards.map((_, i) => `card ${i}`), tone })
// The places of a pattern that hold a one, as cells of one row of the table
const holes = (r, x, width) => [...row(x, width)].flatMap((c, j) => (c === '1' ? [[r, j]] : []))
// A table that says for each pattern which card fits into it, after all places are done
function fitting(cards, width) {
  const fits = Array(2 ** width).fill(-1)
  cards.forEach((card, i) => { fits[card] = i })
  for (let bit = 1; bit < fits.length; bit *= 2) for (let p = 0; p < fits.length; p++) if (p & bit && fits[p] < 0) fits[p] = fits[p - bit]
  return fits
}
const anyOther = (i, n) => (n < 2 ? -1 : i ? 0 : 1)
const put = (i) => (i < 0 ? '–' : `${i}`)

export default {
  rank: 27010,
  title: 'Two cards that let no light through',
  also: ['two numbers that do not share a one', 'compatible numbers', 'pairs with bitwise and zero', 'bitwise and equals zero', 'disjoint bitmasks', 'sum over subsets'],
  level: 'hard',
  sections: ['hashing', 'dp-advanced'],
  parts: { bits: 'bitmasks', hashing: 'two-sum', 'dp-advanced': 'bitmask-dp' },
  tags: ['bitmask', 'dynamic programming', 'bit tricks'],
  topics: [],
  about: 'Punched cards with up to 18 holes: find for each of 200,000 cards another one that covers all of its holes.',

  task: [
    'A box is full of punched cards. Each one has 18 places, numbered 0 to 17, and at each place there is a hole or not. A card is kept as one number: a hole at place 0 counts 1, at place 1 it counts 2, at place 2 it counts 4, and so on. These numbers are the list `cards`.',
    'Lay two cards on top of each other and hold them against a lamp. Light comes through wherever both have a hole.',
    'Return a list with one entry for each card: the place in the list, counted from 0, of **another** card with which no light comes through at all, or -1 if there is none. If several cards fit, name any of them.',
  ],
  call: {
    name: 'darkPartners',
    takes: { cards: { type: 'int[]', label: 'Holes of each card', min: 0, max: 262143, least: 1, upTo: 200000, most: 6 } },
    gives: 'int[]',
  },
  same: (got, want, { cards }) => Array.isArray(got) && got.length === cards.length && got.every((j, i) => (want[i] < 0 ? j === -1 : Number.isInteger(j) && j >= 0 && j < cards.length && j !== i && (cards[i] & cards[j]) === 0)),
  examples: [
    { in: { cards: [6, 1, 5, 4] }, out: [1, 0, -1, 1], why: 'In base two the cards are 110, 001, 101 and 100. Card 1 covers the holes of card 0 and those of card 3. For card 2 the other one may have a hole at place 1 only, and there is no such card. For card 1 the answer 3 is right as well.' },
    { in: { cards: [0, 7, 0] }, out: [2, 0, 0], why: 'A card without holes covers everything. But it has to be another card, so the first one cannot name itself.' },
    { in: { cards: [9, 9, 12] }, out: [-1, -1, -1], why: 'All three have a hole at place 3, so light comes through any two of them.' },
  ],
  limits: [
    { is: '1 to 200,000 cards', so: 'Comparing each card with all others can take 40 billion comparisons.' },
    { is: 'Each number between 0 and 262,143', so: 'With 18 places there are 262,144 different cards. A table with one entry for each of them is small.' },
  ],
  hints: [
    'Turn a card round in your head: write a 1 where it has no hole. What has to be true for the holes of the second card, compared with this pattern?',
    'The partner need not have a hole at every place where the first card is closed. Any part of this pattern will do. How many parts can there be at most?',
    'Ask the question for every pattern at once: is there a card whose holes all lie inside it? A card that fits into a pattern also fits into the one with one more place. So hand it on, one place after the other.',
  ],
  asks: {
    views: { cards: { type: 'grid', label: 'a 1 is a hole' } },
    *steps({ cards }) {
      const draw = (say, tone = {}) => ({ say, cards: table(cards, 3, tone) })
      yield draw('Four cards with three places. Card 0 is the 6: in base two 110, with holes at the places 2 and 1.')
      yield draw('Cards 0 and 2 on top of each other: at place 2 both have a hole, and light comes through.', { bad: [[0, 0], [2, 0]] })
      yield draw('Cards 0 and 1 have no hole in common. So card 1 is an answer for card 0, and card 0 for card 1.', { good: [[0, 0], [0, 1], [1, 2]] })
      yield draw('Card 3 has only one hole. Card 1 covers it, although place 1 is closed on both.', { good: [[3, 0], [1, 2]], kept: [[3, 1], [1, 1]] })
      yield draw('Card 2 would need a card with no hole at 2 and 0. There is none. Return [1, 0, -1, 1].', { now: [[2, 0], [2, 2]] })
    },
  },
  hidden: [
    { name: 'One card without holes', in: { cards: [0] }, breaks: 'Laying a card on itself. It would let no light through, but the partner has to be another card.', catches: ['Takes the card itself'] },
    { name: 'Only one without holes', in: { cards: [0, 12, 10] }, breaks: 'The same mistake with more cards. The first one may name card 1 or card 2, but not itself.', catches: ['Takes the card itself'] },
    { name: 'The first card is the only partner', in: { cards: [4, 3, 1] }, breaks: 'Using 0 to say that an entry of the table is empty. 0 is also the first card of the list, and it is the partner of both others.', catches: ['Takes card 0 for an empty entry'] },
    { name: 'Far fewer holes than there is room', in: { cards: [16, 15, 1] }, breaks: 'Asking for the exact opposite. For card 2 the partner 16 has three closed places more than it would need.', catches: ['Looks only for the exact opposite', 'Allows one closed place more at most'] },
    { name: 'Equal cards', in: { cards: [5, 5, 5, 5] }, breaks: 'A partner that is a copy of the card itself. Two equal cards with holes let light through at every hole.' },
    { name: 'Two cards', in: { cards: [3, 4] }, breaks: 'Returning the number of the partner. Asked for is its place in the list, and with two cards there are only the places 0 and 1.', catches: ['Writes the number of the card, not its place'] },
    { name: 'Nearly everything punched', in: { cards: [262143, 1, 262140, 0] }, breaks: 'Handing cards on to smaller patterns. Into the small ones no card with many holes fits, and here every partner has hardly any hole.', catches: ['Hands on to the smaller patterns', 'Takes the card itself'] },
    { name: 'The highest place', in: { cards: [131072, 196608, 65536, 131071] }, breaks: 'A table with only 17 places. The first two cards have a hole at place 17, the other two have none there.', catches: ['Looks only for the exact opposite'] },
    { name: 'Five hundred cards, nine places', size: 500, make: (r, n) => ({ cards: r.ints(n, 0, 511).map((x, i) => (i % 5 ? x | r.int(0, 511) : x)) }), breaks: 'Anything that is right for small cards only. Some of these have one partner among hundreds, some have none.', catches: ['Looks only for the exact opposite', 'Allows one closed place more at most', 'Hands on to the smaller patterns'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Comparing with all others. Cards with many holes find a partner late, or look through the whole box for nothing.', catches: ['each-with-each: python', 'Looks only for the exact opposite', 'Allows one closed place more at most'], near: ['each-with-each: js, java, cpp'] },
    { name: 'Largest size, many holes', size: 200000, make: (r, n) => ({ cards: r.ints(n, 0, 262143).map((x) => x | r.int(0, 262143)) }), breaks: 'Comparing with all others. Most cards have no partner here, and each of those is laid on 199,999 others.', catches: ['each-with-each', 'Looks only for the exact opposite'] },
    { name: 'Largest size, few holes', size: 200000, make: (r, n) => ({ cards: [...r.list(Math.max(1, n - 1), () => 1 + 2 * (1 << r.int(0, 16)) + (r.chance(0.5) ? 0 : 4)), 2].map((x) => x & 262143) }), want: ({ cards }) => cards.map((x, i) => (i === cards.length - 1 ? cards.findIndex((y) => !(y & 2)) : x & 2 ? -1 : cards.length - 1)), breaks: 'Going through all parts of the opposite pattern. With so few holes it has more than 30,000 parts, and only the very last ones are in the box.', catches: ['each-with-each', 'parts-of-the-opposite', 'Allows one closed place more at most'] },
    { name: 'Largest size, partners well hidden', size: 200000, make: (r, n) => { const gap = Math.max(2, Math.floor(n / 17)), at = (i) => Math.floor(i / gap); return { cards: range(n).map((i) => (i % gap === gap - 1 && at(i) < 17 ? 262142 - (2 << at(i)) : 1 + 2 * ((i * 7919) % 131072))) } }, want: ({ cards }) => { const open = cards.flatMap((x, i) => (x & 1 ? [] : [i])); return cards.map((x) => (x & 1 ? open.find((j) => !(cards[j] & x)) ?? -1 : cards.findIndex((y) => !(y & x)))) }, breaks: 'Laying each card only on those with few holes. Here all but 17 cards have a hole at place 0, and the 17 have holes nearly everywhere else.', catches: ['each-with-each', 'Looks only for the exact opposite'], near: ['parts-of-the-opposite: python'] },
  ],
  random: (r, n) => ({ cards: n ? r.ints(n, 0, 262143) : r.ints(r.int(1, 6), 0, r.pick([3, 7, 15])) }),
  worst: (n) => ({ cards: Array.from({ length: n }, (_, i) => 1 + 2 * (i % 131072)) }),

  approaches: [
    {
      id: 'each-with-each',
      name: 'Lay each card on all others',
      time: 'O(n²)', space: 'O(n)',
      cost: 'One AND says whether light comes through. A card without a partner is laid on all n − 1 others, so with 200,000 cards it can be 40 billion ANDs.',
      idea: [
        'The AND of two numbers keeps a one only where both have one, so it shows the places where light comes through. If it is 0, the two cards fit.',
        'So take one card after the other, and lay it on each of the others until one fits. If none does, write down -1.',
      ],
      right: 'Each card is compared with every other one, unless a fitting one has been found before. Nothing is left out, so -1 is written only when there really is none. And the card itself is skipped, which matters for a card without holes.',
      use: 'For some thousand cards, and to check the quick way.',
      views: { cards: { type: 'grid', label: 'a 1 is a hole' }, partners: { type: 'row', label: 'partner of each card' } },
      *steps({ cards }) {
        const width = widthOf(cards), partners = cards.map(() => '')
        yield { at: [], say: `${cards.length === 1 ? 'There is only one card' : `${cards.length} cards`}, and no partner has been found yet.`, vars: {}, cards: table(cards, width), partners: { cells: [...partners] } }
        for (const [i, card] of cards.entries()) {
          let partner = -1
          const tried = []
          for (const [j, other] of cards.entries()) { if (i === j) continue; if ((card & other) === 0) { partner = j; break } tried.push(j) }
          partners[i] = partner
          const why = tried.length ? `${tried.length === 1 ? `card ${tried[0]} lets` : `the cards ${tried.slice(0, -1).join(', ')} and ${tried.at(-1)} let`} light through` : ''
          yield {
            at: [...(cards.length > 1 ? ['lay'] : []), ...(partner >= 0 ? ['fits'] : []), 'keep'],
            say: partner >= 0 ? `Card ${i}: ${why ? `${why}, but with` : 'with'} card ${partner} the AND is 0. So ${partner} is the partner.` : `Card ${i}: ${why || 'there is no other card'}. No partner, so −1.`,
            vars: { i, partner },
            cards: table(cards, width, { now: holes(i, card, width), ...(partner >= 0 ? { good: holes(partner, cards[partner], width) } : {}), bad: tried.flatMap((j) => holes(j, card & cards[j], width)) }),
            partners: { cells: [...partners], tone: { [partner >= 0 ? 'good' : 'bad']: [i] } },
          }
        }
        yield { at: 'end', say: 'Every card has its entry.', vars: {}, cards: table(cards, width), partners: { cells: [...partners] } }
        return partners
      },
      code: {
        python: `
def dark_partners(cards):
    partners = []
    for i, card in enumerate(cards):
        partner = -1
        for j, other in enumerate(cards):
            if i != j and card & other == 0:     #@ lay
                partner = j                      #@ fits
                break
        partners.append(partner)                 #@ keep
    return partners                              #@ end
`,
        js: `
function darkPartners(cards) {
  const partners = [];
  for (let i = 0; i < cards.length; i++) {
    let partner = -1;
    for (let j = 0; j < cards.length; j++) {
      if (i !== j && (cards[i] & cards[j]) === 0) {  //@ lay
        partner = j;                             //@ fits
        break;
      }
    }
    partners.push(partner);                      //@ keep
  }
  return partners;                               //@ end
}
`,
        java: `
class Solution {
  static int[] darkPartners(int[] cards) {
    int[] partners = new int[cards.length];
    for (int i = 0; i < cards.length; i++) {
      int partner = -1;
      for (int j = 0; j < cards.length; j++) {
        if (i != j && (cards[i] & cards[j]) == 0) {  //@ lay
          partner = j;                           //@ fits
          break;
        }
      }
      partners[i] = partner;                     //@ keep
    }
    return partners;                             //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> darkPartners(const vector<int>& cards) {
  const int n = cards.size();
  vector<int> partners;
  for (int i = 0; i < n; i++) {
    int partner = -1;
    for (int j = 0; j < n; j++) {
      if (i != j && (cards[i] & cards[j]) == 0) {  //@ lay
        partner = j;                             //@ fits
        break;
      }
    }
    partners.push_back(partner);                 //@ keep
  }
  return partners;                               //@ end
}
`,
      },
    },
    {
      id: 'parts-of-the-opposite',
      name: 'Try all parts of the opposite pattern',
      time: 'O(n · 2ᵇ)', space: 'O(n + 2ᵇ)', growth: false,
      cost: 'b is the number of places. A card with k holes has an opposite with b − k ones, and that has 2 to the power of b − k parts. Cards with many holes are done at once, one with a single hole may need 131,072 looks.',
      idea: [
        'Which cards fit at all? They must be closed wherever this card has a hole. So turn the card round: ones become zeros and zeros ones. All holes of the partner have to lie inside this opposite pattern.',
        'Put down for each of the 262,144 possible cards where it lies in the box. Then go through the parts of the opposite, from the largest down, and look each one up. The step `(part − 1) & opposite` leads to the next smaller part.',
      ],
      right: 'Two cards share no hole exactly when the second has its holes only where the first is closed, and that means: only inside the opposite. The step visits every part of a pattern once, in falling order, down to the empty one. So if there is a partner, its number comes up. A card with holes is never inside its own opposite. Only the one without holes is, so it gets any other card.',
      use: 'When the cards have many holes, or when there are so many places that no table of all patterns can be filled, but few of them are free.',
      views: { cards: { type: 'grid', label: 'a 1 is a hole' }, parts: { type: 'row', label: 'parts of the opposite, in order', index: false }, partners: { type: 'row', label: 'partner of each card' } },
      *steps({ cards }) {
        const width = widthOf(cards), full = 2 ** width - 1, place = Array(full + 1).fill(-1), partners = cards.map(() => '')
        cards.forEach((card, i) => { place[card] = i })
        yield { at: 'note', say: 'For each possible card the table says where it lies in the box, or that there is none.', vars: {}, cards: table(cards, width), parts: { cells: [''] }, partners: { cells: [...partners] } }
        for (const [i, card] of cards.entries()) {
          if (card === 0) {
            partners[i] = anyOther(i, cards.length)
            yield { at: 'empty', say: cards.length > 1 ? `Card ${i} has no holes. It fits to every other card, so card ${partners[i]} will do.` : 'The only card has no holes, and there is no other one. So −1.', vars: { i, card }, cards: table(cards, width, { now: range(width).map((c) => [i, c]) }), parts: { cells: [''] }, partners: { cells: [...partners], tone: { [partners[i] < 0 ? 'bad' : 'good']: [i] } } }
            continue
          }
          const opposite = full - card, tried = [opposite]
          while (tried.at(-1) > 0 && place[tried.at(-1)] < 0) tried.push((tried.at(-1) - 1) & opposite)
          const part = tried.at(-1), partner = place[part], shown = tried.slice(0, 7), last = shown.length < tried.length ? [...shown, '…', part] : shown
          partners[i] = partner
          yield {
            at: ['turn', ...(tried.length > 1 ? ['step'] : []), 'keep'],
            say: `The opposite of ${row(card, width)} is ${row(opposite, width)}. ${partner >= 0 ? `${tried.length === 1 ? 'That is' : `${tried.length === 2 ? 'The next part' : `Its part ${row(part, width)}`} is`} card ${partner}.` : `${tried.length === 1 ? 'It has no holes, and there is no such card' : `None of its ${tried.length} parts is in the box`}, so −1.`}`,
            vars: { i, card, opposite }, cards: table(cards, width, { now: holes(i, card, width), ...(partner >= 0 ? { good: holes(partner, cards[partner], width) } : {}) }),
            parts: { cells: last.map((x) => (x === '…' ? x : row(x, width))), tone: { bad: range(last.length - (partner >= 0 ? 1 : 0)).filter((k) => last[k] !== '…'), ...(partner >= 0 ? { good: [last.length - 1] } : {}) } },
            partners: { cells: [...partners], tone: { [partner < 0 ? 'bad' : 'good']: [i] } },
          }
        }
        yield { at: 'end', say: 'All cards have been looked up.', vars: {}, cards: table(cards, width), parts: { cells: [''] }, partners: { cells: [...partners] } }
        return partners
      },
      code: {
        python: `
def dark_partners(cards):
    full = (1 << max(cards).bit_length()) - 1
    place = [-1] * (full + 1)
    for i, card in enumerate(cards):
        place[card] = i                          #@ note
    partners = []
    for i, card in enumerate(cards):
        if card == 0:
            other = 0 if i > 0 else 1
            partners.append(other if len(cards) > 1 else -1)  #@ empty
            continue
        opposite = full - card                   #@ turn
        part = opposite                          #@ turn
        while part > 0 and place[part] < 0:
            part = (part - 1) & opposite         #@ step
        partners.append(place[part])             #@ keep
    return partners                              #@ end
`,
        js: `
function darkPartners(cards) {
  let full = 0;
  for (const card of cards) while (full < card) full = 2 * full + 1;
  const place = new Int32Array(full + 1).fill(-1), partners = [];
  for (let i = 0; i < cards.length; i++) place[cards[i]] = i;  //@ note
  for (let i = 0; i < cards.length; i++) {
    if (cards[i] === 0) {
      const other = i > 0 ? 0 : 1;
      partners.push(cards.length > 1 ? other : -1);  //@ empty
      continue;
    }
    const opposite = full - cards[i];            //@ turn
    let part = opposite;                         //@ turn
    while (part > 0 && place[part] < 0) {
      part = (part - 1) & opposite;              //@ step
    }
    partners.push(place[part]);                  //@ keep
  }
  return partners;                               //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int[] darkPartners(int[] cards) {
    int full = 0, n = cards.length;
    for (int card : cards) while (full < card) full = 2 * full + 1;
    int[] place = new int[full + 1], partners = new int[n];
    Arrays.fill(place, -1);
    for (int i = 0; i < n; i++) place[cards[i]] = i;  //@ note
    for (int i = 0; i < n; i++) {
      if (cards[i] == 0) {
        int other = i > 0 ? 0 : 1;
        partners[i] = n > 1 ? other : -1;        //@ empty
        continue;
      }
      int opposite = full - cards[i];            //@ turn
      int part = opposite;                       //@ turn
      while (part > 0 && place[part] < 0) {
        part = (part - 1) & opposite;            //@ step
      }
      partners[i] = place[part];                 //@ keep
    }
    return partners;                             //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> darkPartners(const vector<int>& cards) {
  const int n = cards.size();
  int full = 0;
  for (int card : cards) while (full < card) full = 2 * full + 1;
  vector<int> place(full + 1, -1), partners;
  for (int i = 0; i < n; i++) place[cards[i]] = i;  //@ note
  for (int i = 0; i < n; i++) {
    if (cards[i] == 0) {
      int other = i > 0 ? 0 : 1;
      partners.push_back(n > 1 ? other : -1);    //@ empty
      continue;
    }
    int opposite = full - cards[i];              //@ turn
    int part = opposite;                         //@ turn
    while (part > 0 && place[part] < 0) {
      part = (part - 1) & opposite;              //@ step
    }
    partners.push_back(place[part]);             //@ keep
  }
  return partners;                               //@ end
}
`,
      },
    },
    {
      id: 'one-card-for-every-pattern',
      name: 'Find one card for every pattern at once',
      time: 'O(2ᵇ · b + n)', space: 'O(2ᵇ + n)', growth: false,
      cost: 'For each of the 18 places one walk over the 262,144 patterns: about 4.7 million short steps, however the holes are spread. Then each card takes one look.',
      idea: [
        'Many cards ask about the same parts again and again. So answer the question for all patterns beforehand: which card fits into this one, that is, has all its holes inside it?',
        'At first a pattern knows only the card that is exactly like it. Then take place 0: a pattern with a one there that still has no card takes over the card of the same pattern with a zero there. After that place 1, and so on.',
        'One card for each pattern is enough, because any partner is right. So an entry that is filled stays as it is. In the end look up the opposite of each card.',
      ],
      right: 'Take a pattern and a card inside it. They differ at some places, where the pattern has a one and the card a zero. Going through the places in order, the card, or another one that fits as well, is handed on at each of these places and so reaches the pattern. And nothing wrong arrives: a card that fits into a pattern fits into the one with one more place, too. So an entry is empty in the end only if no card fits.',
      use: 'Always when there are up to about 20 places. The same walk answers how many cards fit, or which one is the best, if the entries are added up or compared.',
      views: { cards: { type: 'grid', label: 'a 1 is a hole' }, fits: { type: 'grid', look: 'table', label: 'a card that fits, place by place' } },
      *steps({ cards }) {
        const width = widthOf(cards), full = 2 ** width - 1, final = fitting(cards, width), fits = Array(full + 1).fill(-1), partners = []
        cards.forEach((card, i) => { fits[card] = i })
        const drawn = full < 8 ? range(full + 1) : range(full + 1).filter((p) => final[p] >= 0).slice(0, 8), lines = [['=', drawn.map((p) => fits[p])]]
        const grid = (tone = {}, arrows = []) => ({ rows: drawn.map((_, k) => lines.map((l) => put(l[1][k]))), top: lines.map((l) => l[0]), left: drawn.map((p) => row(p, width)), tone, arrows })
        yield { at: 'own', say: `At first each pattern knows only the card that is exactly like it. ${row(cards[0], width)} is card ${fits[cards[0]]}.`, vars: {}, cards: table(cards, width), fits: grid({ now: drawn.flatMap((p, k) => (fits[p] >= 0 ? [[k, 0]] : [])) }) }
        for (let place = 0; place < width; place++) {
          const bit = 2 ** place, moved = []
          for (let p = 0; p <= full; p++) if (p & bit && fits[p] < 0 && fits[p - bit] >= 0) { fits[p] = fits[p - bit]; moved.push(p) }
          lines.push([`+${place}`, drawn.map((p) => fits[p])])
          if (lines.length > 5) lines.shift()
          const c = lines.length - 1, seen = moved.filter((p) => drawn.includes(p) && drawn.includes(p - bit)).map((p) => [drawn.indexOf(p), drawn.indexOf(p - bit)])
          yield { at: ['look', ...(moved.length ? ['hand'] : [])], say: moved.length ? `Place ${place}: ${row(moved[0], width)} has no card yet. Without this place it is ${row(moved[0] - bit, width)}, and card ${fits[moved[0]]} fits there. So it fits here too.` : `Place ${place}: no empty pattern finds a card when this place is taken away.`, vars: { bit }, fits: grid({ now: seen.map(([k]) => [k, c]) }, seen.map(([k, from]) => [[from, c - 1], [k, c]])) }
        }
        const c = lines.length - 1
        for (const [i, card] of cards.entries()) {
          const opposite = full - card, partner = card ? fits[opposite] : anyOther(i, cards.length), k = drawn.indexOf(opposite)
          partners.push(partner)
          yield { at: card ? 'keep' : 'empty', say: !card ? (cards.length > 1 ? `Card ${i} has no holes and would find itself. Any other card fits, so take ${partner}.` : 'The only card has no holes, and there is no other one. So −1.') : `Card ${i}: the opposite of ${row(card, width)} is ${row(opposite, width)}. ${partner >= 0 ? `Card ${partner} fits into it.` : 'No card fits into it, so −1.'}`, vars: { i, card }, cards: table(cards, width, { now: holes(i, card, width), ...(partner >= 0 ? { good: holes(partner, cards[partner], width) } : {}) }), fits: grid(card && k >= 0 ? { [partner >= 0 ? 'good' : 'bad']: [[k, c]] } : {}) }
        }
        yield { at: 'end', say: `The list is complete: ${partners.length > 8 ? `${partners.length} entries` : partners.map((x) => `${x}`.replace('-', '−')).join(', ')}.`, vars: {}, cards: table(cards, width), fits: grid() }
        return partners
      },
      code: {
        python: `
def dark_partners(cards):
    full = (1 << max(cards).bit_length()) - 1
    fits = [-1] * (full + 1)
    for i, card in enumerate(cards):
        fits[card] = i                           #@ own
    bit = 1
    while bit <= full:
        for p in range(full + 1):
            if p & bit and fits[p] < 0:          #@ look
                fits[p] = fits[p - bit]          #@ hand
        bit *= 2
    partners = []
    for i, card in enumerate(cards):
        if card == 0:
            other = 0 if i > 0 else 1
            partners.append(other if len(cards) > 1 else -1)  #@ empty
        else:
            partners.append(fits[full - card])   #@ keep
    return partners                              #@ end
`,
        js: `
function darkPartners(cards) {
  let full = 0;
  for (const card of cards) while (full < card) full = 2 * full + 1;
  const fits = new Int32Array(full + 1).fill(-1), partners = [];
  for (let i = 0; i < cards.length; i++) fits[cards[i]] = i;  //@ own
  for (let bit = 1; bit <= full; bit *= 2) {
    for (let p = 0; p <= full; p++) {
      if (p & bit && fits[p] < 0) {              //@ look
        fits[p] = fits[p - bit];                 //@ hand
      }
    }
  }
  for (let i = 0; i < cards.length; i++) {
    if (cards[i] === 0) {
      const other = i > 0 ? 0 : 1;
      partners.push(cards.length > 1 ? other : -1);  //@ empty
    } else {
      partners.push(fits[full - cards[i]]);      //@ keep
    }
  }
  return partners;                               //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int[] darkPartners(int[] cards) {
    int full = 0, n = cards.length;
    for (int card : cards) while (full < card) full = 2 * full + 1;
    int[] fits = new int[full + 1], partners = new int[n];
    Arrays.fill(fits, -1);
    for (int i = 0; i < n; i++) fits[cards[i]] = i;  //@ own
    for (int bit = 1; bit <= full; bit *= 2) {
      for (int p = 0; p <= full; p++) {
        if ((p & bit) != 0 && fits[p] < 0) {     //@ look
          fits[p] = fits[p - bit];               //@ hand
        }
      }
    }
    for (int i = 0; i < n; i++) {
      if (cards[i] == 0) {
        int other = i > 0 ? 0 : 1;
        partners[i] = n > 1 ? other : -1;        //@ empty
      } else {
        partners[i] = fits[full - cards[i]];     //@ keep
      }
    }
    return partners;                             //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> darkPartners(const vector<int>& cards) {
  const int n = cards.size();
  int full = 0;
  for (int card : cards) while (full < card) full = 2 * full + 1;
  vector<int> fits(full + 1, -1), partners;
  for (int i = 0; i < n; i++) fits[cards[i]] = i;  //@ own
  for (int bit = 1; bit <= full; bit *= 2) {
    for (int p = 0; p <= full; p++) {
      if ((p & bit) && fits[p] < 0) {            //@ look
        fits[p] = fits[p - bit];                 //@ hand
      }
    }
  }
  for (int i = 0; i < n; i++) {
    if (cards[i] == 0) {
      int other = i > 0 ? 0 : 1;
      partners.push_back(n > 1 ? other : -1);    //@ empty
    } else {
      partners.push_back(fits[full - cards[i]]);  //@ keep
    }
  }
  return partners;                               //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Looks only for the exact opposite',
      js: `
function darkPartners(cards) {
  let full = 0;
  for (const card of cards) while (full < card) full = 2 * full + 1;
  const place = new Map(cards.map((card, i) => [card, i]));
  return cards.map((card, i) => (card === 0 ? (cards.length > 1 ? (i ? 0 : 1) : -1) : place.get(full - card) ?? -1));
}
`,
    },
    {
      name: 'Takes the card itself',
      js: `
function darkPartners(cards) {
  const fits = new Int32Array(262144).fill(-1);
  cards.forEach((card, i) => { if (fits[card] < 0) fits[card] = i; });
  for (let bit = 1; bit < 262144; bit *= 2) {
    for (let p = 0; p < 262144; p++) if (p & bit && fits[p] < 0) fits[p] = fits[p - bit];
  }
  return cards.map((card) => (card === 0 ? fits[0] : fits[262143 - card]));
}
`,
    },
    {
      name: 'Takes card 0 for an empty entry',
      js: `
function darkPartners(cards) {
  const fits = new Int32Array(262144);
  cards.forEach((card, i) => { fits[card] = i; });
  for (let bit = 1; bit < 262144; bit *= 2) {
    for (let p = 0; p < 262144; p++) if (p & bit && !fits[p]) fits[p] = fits[p - bit];
  }
  return cards.map((card, i) => (card === 0 ? (cards.length > 1 ? (i ? 0 : 1) : -1) : fits[262143 - card] || -1));
}
`,
    },
    {
      name: 'Hands on to the smaller patterns',
      js: `
function darkPartners(cards) {
  const fits = new Int32Array(262144).fill(-1);
  cards.forEach((card, i) => { fits[card] = i; });
  for (let bit = 1; bit < 262144; bit *= 2) {
    for (let p = 0; p < 262144; p++) if (!(p & bit) && fits[p] < 0) fits[p] = fits[p + bit];
  }
  return cards.map((card, i) => (card === 0 ? (cards.length > 1 ? (i ? 0 : 1) : -1) : fits[262143 - card]));
}
`,
    },
    {
      name: 'Allows one closed place more at most',
      js: `
function darkPartners(cards) {
  let full = 0;
  for (const card of cards) while (full < card) full = 2 * full + 1;
  const place = new Int32Array(full + 1).fill(-1);
  cards.forEach((card, i) => { place[card] = i; });
  return cards.map((card, i) => {
    if (card === 0) return cards.length > 1 ? (i ? 0 : 1) : -1;
    const opposite = full - card;
    let partner = place[opposite];
    for (let bit = 1; bit <= full; bit *= 2) if (partner < 0 && opposite & bit) partner = place[opposite - bit];
    return partner;
  });
}
`,
    },
    {
      name: 'Writes the number of the card, not its place',
      js: `
function darkPartners(cards) {
  const fits = new Int32Array(262144).fill(-1);
  cards.forEach((card) => { fits[card] = card; });
  for (let bit = 1; bit < 262144; bit *= 2) {
    for (let p = 0; p < 262144; p++) if (p & bit && fits[p] < 0) fits[p] = fits[p - bit];
  }
  return cards.map((card, i) => (card === 0 ? (cards.length > 1 ? cards[i ? 0 : 1] : -1) : fits[262143 - card]));
}
`,
    },
  ],
  mistakes: [
    { title: 'Asking for a card that fills every gap', text: 'The partner may be closed where this card is closed too. Only the places with a hole matter. So every part of the opposite pattern is fine, not just the whole of it.', wrong: 'Looks only for the exact opposite', shows: { cards: [1, 4, 8] } },
    { title: 'The card without holes', text: 'For 0 the opposite is the pattern with all places, and the card itself fits into that one. It is the only card that finds itself. Treat it on its own: every other card is right for it.', wrong: 'Takes the card itself', shows: { cards: [0, 3] } },
    { title: 'Zero as the sign for “nothing”', text: 'The places of the list begin at 0, so 0 is a real answer. Mark empty entries with -1, and compare with that, not with a bare `if (entry)`.', wrong: 'Takes card 0 for an empty entry', shows: { cards: [2, 5] } },
    { title: 'Handing on the wrong way round', text: 'A card that fits into a small pattern fits into every larger one, and not the other way. So an entry is filled from the pattern with one place less, never from the one with more.', wrong: 'Hands on to the smaller patterns', shows: { cards: [7, 1, 4] } },
  ],
  questions: [
    { q: 'Does it matter which loop is the outer one?', a: 'Not here, as long as the patterns go upwards: an entry only asks whether there is a card, and hearing of the same card twice does no harm. When the cards are counted it does matter. Then each one has to arrive exactly once, and the places must be the outer loop.' },
    { q: 'Why may a filled entry stay as it is?', a: 'Because any fitting partner is a right answer. One card for each pattern says all that is needed. If you wanted the smallest or the newest one, you would have to compare the two cards at this point.' },
    { q: 'How do I find the opposite of a number?', a: 'Subtract it from the number that has a one at all 18 places, 262,143. The sign `~` turns over all 32 places, also those in front, so the result is negative and has to be cut with an AND.' },
    { q: 'What if there were 60 places?', a: 'A table of all patterns is impossible then. No way is known that is always much quicker than comparing the cards in pairs. This is a famous open question, known as the problem of orthogonal vectors.' },
  ],
  related: ['sum-over-all-subsets', 'two-words-without-common-letters', 'all-patterns-inside-a-pattern', 'write-down-a-set-as-one-number', 'count-selections-by-their-and'],
}
