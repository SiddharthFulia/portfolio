const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const listed = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : `${xs[0]}`)
const partsOf = (x) => range(0, 31).map((i) => 2 ** i).filter((worth) => Math.floor(x / worth) % 2).reverse()
const sumOf = (x) => (partsOf(x).length > 1 ? `${x} is ${partsOf(x).join(' + ')}` : x ? `${x} is a single switch` : '0 has no switch on')

export default {
  rank: 397,
  title: 'Two numbers without a partner',
  also: ['single number iii', 'two elements that appear only once', 'two non-repeating elements'],
  level: 'medium',
  tags: ['bit tricks', 'hash map', 'sorting', 'counting'],
  topics: ['hash-tables', 'sorting'],
  about: 'All values of a list come in pairs, except for two that stand there alone. Find both of them.',

  task: [
    'In a game of pairs every picture is printed on two cards, and the number of the picture is on the back. After a birthday party two cards are missing, and they did not belong together. So two of the remaining cards have no partner any more.',
    'You get the numbers of the remaining cards as the list `cards`, in any order. Every number stands in it exactly twice, except for two different numbers that stand there once. Return these two numbers, in any order.',
  ],
  call: {
    name: 'lonelyCards',
    takes: { cards: { type: 'int[]', label: 'Numbers on the cards', min: 0, max: 1000000000, least: 2, upTo: 100000, most: 10 } },
    gives: 'int[]',
    valid({ cards }) {
      const seen = new Map()
      for (const x of cards) seen.set(x, (seen.get(x) ?? 0) + 1)
      const often = [...seen].find(([, n]) => n > 2)
      if (often) return `Numbers on the cards: ${often[0]} stands there ${often[1]} times, and there are only two cards of each.`
      const alone = [...seen].filter(([, n]) => n === 1).length
      if (alone !== 2) return `Numbers on the cards: exactly two numbers have to stand there once, here it is ${alone || 'none'}.`
    },
  },
  same: 'any order',
  examples: [
    { in: { cards: [6, 9, 10, 3, 10, 9, 3, 12] }, out: [6, 12], why: '3, 9 and 10 are there twice. The 6 and the 12 have lost their partners.' },
    { in: { cards: [7, 4] }, out: [7, 4], why: 'Only two cards are left, and they do not match.' },
    { in: { cards: [5, 0, 8, 1, 8, 1] }, out: [5, 0], why: 'The two cards with the 8 and the two with the 1 belong together. A picture may have the number 0.' },
  ],
  limits: [
    { is: '2 to 100,000 cards', so: 'Comparing each card with all others can take 5 billion comparisons. Aim for one or two passes.' },
    { is: 'Numbers from 0 to 1,000,000,000', so: 'Too large for a list with one place for each possible number. As bits they are short: 30 are enough.' },
  ],
  hints: [
    'With a map from number to count this is quickly done. Can you also do it without remembering all numbers?',
    'XOR all numbers: every pair cancels itself. What remains is the XOR of the two you are looking for. What does a 1 in it tell you about them?',
    'If you could split the cards into two heaps so that all pairs stay together and the two lonely cards are apart, each heap would be an easy problem.',
  ],
  asks: {
    views: { cards: { type: 'row', label: 'numbers on the cards' } },
    *steps({ cards }) {
      const draw = (say, tone) => ({ say, cards: { cells: cards, tone } })
      yield draw('Eight cards are left of the game. You get their numbers as a list.', { now: range(0, 8) })
      yield draw('The two cards with the 9 belong together. It does not matter where they lie.', { pair: [1, 5] })
      yield draw('The 10 and the 3 are complete as well. None of these is asked for.', { pair: [2, 4], kept: [3, 6], gone: [1, 5] })
      yield draw('The 6 and the 12 are there only once. Return both numbers, 6 and 12 or 12 and 6.', { good: [0, 7] })
    },
  },
  hidden: [
    { name: 'The 0 is alone', in: { cards: [3, 14, 3, 0] }, breaks: 'Code that leaves out the number 0.', catches: ['Always moves on by two in the sorted row', 'Leaves out the number 0'] },
    { name: 'The 0 is alone, the other one is odd', in: { cards: [0, 6, 6, 9] }, breaks: 'Code that always moves on by two in the sorted row, or that leaves out the number 0.', catches: ['Always moves on by two in the sorted row', 'Leaves out the number 0'] },
    { name: 'Both are even', in: { cards: [8, 5, 5, 2, 9, 9] }, breaks: 'Code that splits by even and odd instead of by a bit that differs.', catches: ['Splits by even and odd instead of by a bit that differs', 'Compares the result of & with 1', 'Always moves on by two in the sorted row'] },
    { name: 'Both are odd', in: { cards: [1, 1, 13, 2, 9, 2] }, breaks: 'Code that compares the result of & with 1.', catches: ['Splits by even and odd instead of by a bit that differs', 'Compares the result of & with 1'] },
    { name: 'Neighbouring numbers', in: { cards: [11, 40, 12, 40] }, breaks: 'Code that separates the cards by their highest binary digit: 11 and 12 have the same one.' },
    { name: 'The first and the last card', in: { cards: [100, 7, 9, 9, 7, 10] }, breaks: 'Code that splits by even and odd instead of by a bit that differs, or that compares the result of & with 1.', catches: ['Splits by even and odd instead of by a bit that differs', 'Compares the result of & with 1'] },
    { name: 'They differ only in the highest bit', in: { cards: [536870919, 20, 7, 20] }, breaks: 'Code that always moves on by two in the sorted row, or that splits by even and odd instead of by a bit that differs.', catches: ['Splits by even and odd instead of by a bit that differs', 'Compares the result of & with 1', 'Always moves on by two in the sorted row'] },
    { name: 'The largest numbers', in: { cards: [1000000000, 5, 999999999, 5] }, breaks: 'Keys made of 32-bit halves, or a list with a place for every possible number. Here the numbers go up to a billion.' },
    { name: 'Random, size 100,000', size: 100000, make: 'random', breaks: 'Code that always moves on by two in the sorted row.', catches: ['Always moves on by two in the sorted row'] },
    { name: 'Hardest, size 100,000', size: 100000, make: 'worst', breaks: 'Work that grows faster than it has to, on the input that makes the most of it.' },
  ],
  random(r, n) {
    const half = Math.max(1, Math.floor((n ?? r.int(2, 10)) / 2)), values = new Set()
    while (values.size <= half) values.add(n ? r.int(0, 1000000000) : r.int(0, 15))
    const all = [...values]
    return { cards: r.shuffle([...all, ...all.slice(2)]) }
  },
  // First every number once, then the pairs once more
  worst: (n) => { const half = Math.max(1, Math.floor(n / 2)); return { cards: [...range(0, half + 1), ...range(0, half - 1)] } },

  approaches: [
    {
      id: 'sort-and-compare',
      name: 'Sort and compare neighbours',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Sorting takes the most time, the walk afterwards is a single pass. The memory is for the sorted copy, so that your list stays as it is.',
      idea: [
        'Lay the cards out by number. The two cards of a pair then lie side by side.',
        'Walk along the row. If a card has the same number as the next one, step over both. If not, it is alone: write it down and move on by one.',
      ],
      right: 'After sorting, equal numbers stand next to each other. Everything before the current place is dealt with completely, so the partner of the current card can only be the next one. If that is a different number, there is no partner.',
      use: 'When the list is sorted already, or may be sorted. Then it takes no memory of its own.',
      views: { cards: { type: 'row', label: 'the cards, sorted' }, lonely: { type: 'row', label: 'without a partner', index: false } },
      *steps({ cards }) {
        const sorted = [...cards].sort((a, b) => a - b), lonely = [], alone = []
        const draw = (at, say, i, tone = {}) => ({ at, say, vars: { i }, cards: { cells: sorted, at: { i }, tone: { gone: range(0, i).filter((k) => !alone.includes(k)), good: [...alone], ...tone } }, lonely: { cells: lonely, tone: { good: range(0, lonely.length) } } })
        yield draw('sort', `Sort the ${cards.length} cards. Now a card with a partner has it right beside it. Look for the two that have none.`, 0)
        for (let i = 0; i < sorted.length;) {
          if (sorted[i] === sorted[i + 1]) {
            yield draw('pair', `The next card is ${sorted[i]} as well. That is a pair, so step over both.`, i, { pair: [i, i + 1] })
            i += 2
          } else {
            lonely.push(sorted[i])
            alone.push(i)
            yield draw('alone', `${i + 1 < sorted.length ? `The next card is ${sorted[i + 1]}, not ${sorted[i]}` : `There is no card after the ${sorted[i]}`}. So ${sorted[i]} is alone. Write it down and move on by one.`, i)
            i++
          }
        }
        yield draw('end', `The row is at its end. ${listed(lonely)} have no partner.`, sorted.length)
        return lonely
      },
      code: {
        python: `
def lonely_cards(cards):
    row = sorted(cards)                          #@ sort
    lonely = []
    i = 0
    while i < len(row):
        if i + 1 < len(row) and row[i] == row[i + 1]:
            i += 2                               #@ pair
        else:
            lonely.append(row[i])                #@ alone
            i += 1                               #@ alone
    return lonely                                #@ end
`,
        js: `
function lonelyCards(cards) {
  const row = [...cards].sort((a, b) => a - b);  //@ sort
  const lonely = [];
  let i = 0;
  while (i < row.length) {
    if (row[i] === row[i + 1]) {
      i += 2;                                    //@ pair
    } else {
      lonely.push(row[i]);                       //@ alone
      i++;                                       //@ alone
    }
  }
  return lonely;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] lonelyCards(int[] cards) {
    int[] row = cards.clone();
    Arrays.sort(row);                            //@ sort
    int[] lonely = new int[2];
    int found = 0, i = 0;
    while (i < row.length) {
      if (i + 1 < row.length && row[i] == row[i + 1]) {
        i += 2;                                  //@ pair
      } else {
        lonely[found++] = row[i];                //@ alone
        i++;                                     //@ alone
      }
    }
    return lonely;                               //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> lonelyCards(vector<int> row) {
  sort(row.begin(), row.end());                  //@ sort
  vector<int> lonely;
  size_t i = 0;
  while (i < row.size()) {
    if (i + 1 < row.size() && row[i] == row[i + 1]) {
      i += 2;                                    //@ pair
    } else {
      lonely.push_back(row[i]);                  //@ alone
      i++;                                       //@ alone
    }
  }
  return lonely;                                 //@ end
}
`,
      },
    },
    {
      id: 'count-in-a-map',
      name: 'Count each number in a map',
      time: 'O(n)', space: 'O(n)',
      cost: 'One pass over the cards and one over the map, a single step for each entry. The map holds more than half as many entries as there are cards.',
      idea: [
        'Keep a tally for each number: the first card with a number starts it at 1, the second one raises it to 2.',
        'When all cards are counted, go through the tally and take the two numbers that stand at 1.',
      ],
      right: 'At the end the tally says for each number how many cards have it. A number has no partner exactly when its count is 1. Before the end you cannot tell, because the partner may still come.',
      use: 'The usual way. It also works when some cards are there three or four times, or when more than two are alone. In Java `lonely` then has to be a list, because the array has only two places.',
      views: { cards: { type: 'row', label: 'numbers on the cards' }, times: { type: 'map', label: 'number → how many cards' } },
      *steps({ cards }) {
        const times = new Map(), lonely = []
        const draw = (at, say, i, tone, marked) => ({ at, say, vars: { lonely: [...lonely] }, cards: { cells: cards, at: { i }, tone }, times: { pairs: times, tone: marked } })
        for (const [i, card] of cards.entries()) {
          const before = times.get(card) ?? 0
          times.set(card, before + 1)
          yield draw('count', before ? `${card} is in the map already. This is its partner, so the count goes up to 2.` : i ? `${card} is new. It gets the count 1 for now.` : `Count how often each number comes. ${card} is new and gets the count 1 for now.`, i, { gone: range(0, i), now: [i] }, { now: [card] })
        }
        for (const [card, n] of times) {
          if (n !== 1) continue
          lonely.push(card)
          yield draw('alone', `Go through the map. ${card} has the count 1: no second card came.`, null, { good: lonely.map((x) => cards.indexOf(x)) }, { good: [...lonely] })
        }
        yield draw('end', `All other numbers have the count 2. The answer is ${listed(lonely)}.`, null, { good: lonely.map((x) => cards.indexOf(x)) }, { good: [...lonely], gone: [...times.keys()].filter((x) => times.get(x) > 1) })
        return lonely
      },
      code: {
        python: `
def lonely_cards(cards):
    times = {}
    for card in cards:
        times[card] = times.get(card, 0) + 1     #@ count
    lonely = []
    for card, n in times.items():
        if n == 1:
            lonely.append(card)                  #@ alone
    return lonely                                #@ end
`,
        js: `
function lonelyCards(cards) {
  const times = new Map();
  for (const card of cards) {
    times.set(card, (times.get(card) ?? 0) + 1); //@ count
  }
  const lonely = [];
  for (const [card, n] of times) {
    if (n === 1) lonely.push(card);              //@ alone
  }
  return lonely;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] lonelyCards(int[] cards) {
    Map<Integer, Integer> times = new HashMap<>();
    for (int card : cards) {
      times.merge(card, 1, Integer::sum);        //@ count
    }
    int[] lonely = new int[2];
    int found = 0;
    for (int card : times.keySet()) {
      if (times.get(card) == 1) lonely[found++] = card;   //@ alone
    }
    return lonely;                               //@ end
  }
}
`,
        cpp: `
#include <unordered_map>
#include <vector>
using namespace std;

vector<int> lonelyCards(const vector<int>& cards) {
  unordered_map<int, int> times;
  for (int card : cards) {
    times[card]++;                               //@ count
  }
  vector<int> lonely;
  for (const auto& [card, n] : times) {
    if (n == 1) lonely.push_back(card);          //@ alone
  }
  return lonely;                                 //@ end
}
`,
      },
    },
    {
      id: 'split-by-one-bit',
      name: 'Split the cards by one bit',
      time: 'O(n)', space: 'O(1)',
      cost: 'Two passes with one or two steps for each card. Only four numbers are kept in memory, however many cards there are.',
      idea: [
        'Read each number as a row of switches worth 1, 2, 4, 8 and so on. `^` (XOR) flips the switches of a number. Two equal numbers flip the same ones there and back, so after all cards `mix` is the XOR of the two lonely numbers.',
        'That is not the answer yet, but a clue: a switch that is on in `mix` is on in only one of the two. Take one such switch and split the cards by it, those that have it and those that do not. Then XOR each group on its own.',
      ],
      right: [
        'Two equal cards have the same switches, so a pair is never torn apart. It ends up in one group and cancels itself there. The two lonely cards differ in the chosen switch, so they end up in different groups.',
        'Each group therefore holds pairs and exactly one card without a partner. The XOR of the group is this card. There is always a switch to choose, because two different numbers differ in at least one.',
      ],
      use: 'When memory is short. It needs a list that can be read twice, and all others have to come an even number of times.',
      views: { cards: { type: 'row', label: 'numbers on the cards' }, bits: { type: 'grid', label: 'the switches and what they are worth' } },
      *steps({ cards }) {
        const width = Math.max(1, Math.max(...cards).toString(2).length), worth = range(0, width).map((c) => 2 ** (width - 1 - c))
        const row = (x) => worth.map((w) => (x === null ? '' : Math.floor(x / w) % 2)), ones = (r, x) => row(x).flatMap((b, c) => (b ? [[r, c]] : []))
        let mix = 0, bit = 0, one = null, other = null
        const has = (x) => Math.floor(x / bit) % 2 === 1
        const draw = (at, say, i, card, tone, cells = {}) => ({
          at, say, vars: { mix, ...(bit && { bit }), ...(one !== null && { one, other }) },
          cards: { cells: cards, at: { i }, tone: cells },
          bits: { rows: [row(card), row(mix), row(one), row(other)], top: worth.map(String), left: ['card', 'mix', 'one', 'other'], tone },
        })
        for (const [i, card] of cards.entries()) {
          mix ^= card
          yield draw('mix', `${i ? '' : 'Each card flips its switches in mix, and its partner will flip them back. '}${sumOf(card)}. ${card ? `Flip ${partsOf(card).length > 1 ? 'these switches' : 'it'}, and` : 'Nothing is flipped,'} mix is ${mix}.`, i, card, { now: ones(0, card), pair: ones(1, mix) }, { gone: range(0, i), now: [i] })
        }
        yield draw('mix', `All pairs have flipped their switches back. What is left in mix, ${mix}, comes from the two lonely cards together. It is not one of them.`, null, null, { pair: ones(1, mix) })
        bit = partsOf(mix).at(-1)
        const col = worth.indexOf(bit)
        one = 0
        other = 0
        yield draw('pick', `A 1 in mix means: only one of the two has this switch on. Take the lowest one, worth ${bit}, to tell them apart.`, null, null, { now: [[1, col]] }, { pair: cards.flatMap((x, i) => (has(x) ? [i] : [])) })
        for (const [i, card] of cards.entries()) {
          const on = has(card), before = on ? one : other
          if (on) one ^= card
          else other ^= card
          yield draw(on ? 'one' : 'other', `${card} has the switch ${bit} ${on ? 'on' : 'off'}, so it goes into ${on ? 'one' : 'other'}: ${before} ^ ${card} is ${on ? one : other}.`, i, card, { now: [[0, col]], pair: ones(on ? 2 : 3, on ? one : other) }, { pair: range(0, i).filter((k) => has(cards[k])), kept: range(0, i).filter((k) => !has(cards[k])), now: [i] })
        }
        yield draw('end', `In each group the pairs are gone. The lonely cards are ${one} and ${other}.`, null, null, { good: [...ones(2, one), ...ones(3, other)] }, { good: [cards.indexOf(one), cards.indexOf(other)] })
        return [one, other]
      },
      code: {
        python: `
def lonely_cards(cards):
    mix = 0
    for card in cards:
        mix ^= card                              #@ mix
    bit = mix & -mix                             #@ pick
    one = other = 0
    for card in cards:
        if card & bit:
            one ^= card                          #@ one
        else:
            other ^= card                        #@ other
    return [one, other]                          #@ end
`,
        js: `
function lonelyCards(cards) {
  let mix = 0;
  for (const card of cards) {
    mix ^= card;                                 //@ mix
  }
  const bit = mix & -mix;                        //@ pick
  let one = 0, other = 0;
  for (const card of cards) {
    if ((card & bit) !== 0) one ^= card;         //@ one
    else other ^= card;                          //@ other
  }
  return [one, other];                           //@ end
}
`,
        java: `
class Solution {
  static int[] lonelyCards(int[] cards) {
    int mix = 0;
    for (int card : cards) {
      mix ^= card;                               //@ mix
    }
    int bit = mix & -mix;                        //@ pick
    int one = 0, other = 0;
    for (int card : cards) {
      if ((card & bit) != 0) one ^= card;        //@ one
      else other ^= card;                        //@ other
    }
    return new int[] {one, other};               //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> lonelyCards(const vector<int>& cards) {
  int mix = 0;
  for (int card : cards) {
    mix ^= card;                                 //@ mix
  }
  int bit = mix & -mix;                          //@ pick
  int one = 0, other = 0;
  for (int card : cards) {
    if ((card & bit) != 0) one ^= card;          //@ one
    else other ^= card;                          //@ other
  }
  return {one, other};                           //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Splits by even and odd instead of by a bit that differs',
      js: `
function lonelyCards(cards) {
  let one = 0, other = 0;
  for (const card of cards) {
    if (card % 2) one ^= card;
    else other ^= card;
  }
  return [one, other];
}
`,
    },
    {
      name: 'Compares the result of & with 1',
      js: `
function lonelyCards(cards) {
  let mix = 0;
  for (const card of cards) mix ^= card;
  const bit = mix & -mix;
  let one = 0, other = 0;
  for (const card of cards) {
    if ((card & bit) === 1) one ^= card;
    else other ^= card;
  }
  return [one, other];
}
`,
    },
    {
      name: 'Always moves on by two in the sorted row',
      js: `
function lonelyCards(cards) {
  const row = [...cards].sort((a, b) => a - b), lonely = [];
  for (let i = 0; i < row.length; i += 2) {
    if (row[i] !== row[i + 1]) lonely.push(row[i], row[i + 1]);
  }
  return lonely.slice(0, 2);
}
`,
    },
    {
      name: 'Leaves out the number 0',
      js: `
function lonelyCards(cards) {
  const waiting = new Set();
  for (const card of cards) {
    if (!waiting.delete(card)) waiting.add(card);
  }
  return [...waiting].filter((card) => card);
}
`,
    },
  ],
  mistakes: [
    { title: 'Splitting by even and odd', text: 'That is the split by the switch worth 1. It works only if one of the two lonely numbers is even and the other one odd. Otherwise both land in the same group. The switch has to come out of `mix`.', wrong: 'Splits by even and odd instead of by a bit that differs', shows: { cards: [6, 9, 10, 3, 10, 9, 3, 12] } },
    { title: 'Expecting a 1 from the bit test', text: '`card & bit` is 0 or the value of the switch, such as 2 or 8. It is 1 only for the lowest switch. So compare with 0.', wrong: 'Compares the result of & with 1', shows: { cards: [8, 5, 5, 2, 9, 9] } },
    { title: 'Leaving out brackets around &', text: 'In Java, C++ and JavaScript `==` is worked out before `&`. So `card & bit == 0` compares `bit` with 0 first. Java refuses to compile it, C++ and JavaScript give a wrong answer without a word.' },
    { title: 'Walking on in steps of two', text: 'After the first lonely card the pairs no longer begin at even places of the sorted row. Move on by one there, and by two only after a real pair.', wrong: 'Always moves on by two in the sorted row', shows: { cards: [6, 9, 10, 3, 10, 9, 3, 12] } },
    { title: 'Taking 0 for “no card”', text: 'A picture can have the number 0. A filter that throws out empty values, or a test such as `if (one)`, loses it.', wrong: 'Leaves out the number 0', shows: { cards: [3, 14, 3, 0] } },
  ],
  questions: [
    { q: 'Why does mix & -mix give the lowest switch that is on?', a: 'A computer makes the negative of a number by flipping all bits and adding 1. The added 1 runs through the lowest zeros and stops at the lowest 1. Only there do both numbers have a 1: for 10, which is 1010, the result is 0010.' },
    { q: 'Does it have to be the lowest one?', a: 'No, every switch that is on in `mix` tells the two apart. The lowest one is just the easiest to get. With another one the two results may come out in the other order.' },
    { q: 'What if three numbers have no partner?', a: 'Then this split is not enough. The XOR of all three can even be 0, as with 1, 2 and 3, and gives no clue at all. Count with a map in that case.' },
    { q: 'Can sums do the same as XOR?', a: 'With more effort. Twice the sum of the different numbers minus the sum of all gives you the sum of the two, and the squares give a second equation in the same way. But you need a set for the different numbers, and large types for the squares.' },
  ],
  related: ['number-without-a-partner', 'lowest-one-of-a-number'],
}
