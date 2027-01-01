const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const sum = (list) => list.reduce((a, x) => a + x, 0)
const cardsOf = (n) => `${n} ${n === 1 ? 'card' : 'cards'}`
const newOf = (n) => `${n} new ${n === 1 ? 'card' : 'cards'}`
const and = (list) => (list.length < 2 ? `${list[0] ?? ''}` : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
// The row of cards wound up, k in each line
const wound = (cards, k) => range(0, Math.ceil(cards.length / k)).map((r) => cards.slice(r * k, (r + 1) * k))
const columnsOf = (cards, k) => range(0, k).map((c) => cards.filter((_, i) => i % k === c))
const counted = (column) => { const many = new Map(); for (const x of column) many.set(x, (many.get(x) ?? 0) + 1); return [...many].sort((a, b) => b[1] - a[1] || a[0] - b[0]) }
const place = (i, k) => [Math.floor(i / k), i % k]
const inColumn = (cards, k, c) => range(0, cards.length).filter((i) => i % k === c).map((i) => place(i, k))
const above = (cards) => { let all = 1; while (all <= Math.max(...cards)) all *= 2; return all }
// The table after each column: fewest new cards for every XOR
function tablesOf(cards, k) {
  const all = above(cards), tables = [range(0, all).map((x) => (x ? Infinity : 0))]
  for (const column of columnsOf(cards, k)) {
    const old = tables.at(-1), fresh = Array(all).fill(Math.min(...old) + column.length)
    for (const [value, many] of counted(column)) for (let x = 0; x < all; x++) fresh[x] = Math.min(fresh[x], old[x ^ value] + column.length - many)
    tables.push(fresh)
  }
  return tables
}
// What the map shows: every XOR that is cheaper than the rest, the cheapest first if there are many
function shown(table) {
  const rest = Math.max(...table), cheap = table.map((cost, x) => [x, cost]).filter(([, cost]) => cost < rest).sort((a, b) => a[1] - b[1] || a[0] - b[0]).slice(0, 8).sort((a, b) => a[0] - b[0])
  return [...cheap, ...(cheap.length < table.length ? [[cheap.length ? 'any other' : 'any', rest === Infinity ? 'never' : rest]] : [])]
}
// One best choice, read back from the last table
function choice(cards, k) {
  const tables = tablesOf(cards, k), columns = columnsOf(cards, k), out = []
  let x = 0
  for (let c = k - 1; c >= 0; c--) {
    const size = columns[c].length, kept = counted(columns[c]).find(([value, many]) => tables[c][x ^ value] + size - many === tables[c + 1][x])
    const value = kept ? kept[0] : range(0, tables[c].length).find((v) => tables[c][x ^ v] + size === tables[c + 1][x])
    out.unshift(value)
    x ^= value
  }
  return out
}
const result = (cards, k, chosen = choice(cards, k)) => { const fresh = cards.map((x, i) => i).filter((i) => cards[i] !== chosen[i % k]); return { rows: wound(cards.map((_, i) => chosen[i % k]), k), tone: { now: fresh.map((i) => place(i, k)), good: range(0, cards.length).filter((i) => !fresh.includes(i)).map((i) => place(i, k)) } } }

export default {
  rank: 4033,
  title: 'Fewest changes until every window has XOR 0',
  also: ['make the xor of all segments equal to zero', 'xor of every subarray of size k is zero', 'dp over xor values per residue class'],
  level: 'very hard',
  sections: ['bits', 'dp-grids'],
  parts: { 'sliding-window': 'window-with-a-table', bits: 'xor', 'dp-grids': 'knapsack' },
  tags: ['sliding window', 'dynamic programming', 'bit tricks', 'counting', 'remainders'],
  topics: ['arrays', 'dp-knapsack'],
  about: 'Change as few numbers as possible so that the XOR of every k neighbours is 0. Each window speaks about the next one.',

  task: [
    'Twelve lamps hang over a stage, and a row of cards switches them. Written in binary, each number in `cards` says which lamps its card switches: on if they are off, off if they are on. So two cards with the same number cancel each other, and the XOR of some cards tells which lamps have changed in the end.',
    'A show uses `k` neighbouring cards, and it may begin at any card that has enough cards behind it. After every possible show all lamps have to be as they were before: the XOR of its `k` numbers must be 0. Return how many cards have to be written anew at least. A new card may carry any number from 0 to 4095. `k` is never larger than the number of cards.',
  ],
  call: {
    name: 'fewestNewCards',
    takes: {
      cards: { type: 'int[]', label: 'Numbers on the cards', min: 0, max: 4095, least: 1, upTo: 2000, most: 12 },
      k: { type: 'int', label: 'Cards in a show, k', min: 1, max: 2000, most: 12 },
    },
    gives: 'int',
    valid: ({ cards, k }) => (k > cards.length ? `Cards in a show, k: there are only ${cardsOf(cards.length)}, so k can be ${cards.length} at most.` : undefined),
  },
  examples: [
    { in: { cards: [2, 7, 6, 5, 1, 4, 5, 1, 6, 5], k: 3 }, out: 4, why: 'With 5, 1, 4 again and again every show has XOR 0. For that the 2, the 7 and both 6 are written anew.' },
    { in: { cards: [6, 3, 9, 2], k: 4 }, out: 1, why: 'There is one show only. Its XOR is 14, and any one of the four cards can make up for that.' },
    { in: { cards: [3, 5, 6, 3, 5], k: 3 }, out: 0, why: 'In binary 011, 101 and 110 cancel each other, and the row goes on in the same way.' },
  ],
  limits: [
    { is: '1 to 2,000 cards, k from 1 to their number', so: 'Every card can be read many times, but trying all ways to choose the new ones is hopeless.' },
    { is: 'Numbers from 0 to 4095', so: 'The XOR of any cards stays in this range too. So a table with one entry for each XOR is small.' },
  ],
  hints: [
    'Compare two shows that begin one card apart. They share k − 1 cards. What does it mean for the other two if both shows have XOR 0?',
    'So card 1 and card k + 1 are equal, and so on: the whole row repeats itself after k cards. Write it in lines of k cards. Each column gets one number, and all k numbers together have XOR 0. What does it cost to give a column the number v?',
    'Go through the columns with a table: for each XOR so far, the fewest new cards. Most numbers do not occur in a column at all. What do all of those cost, and do you have to try them one by one?',
  ],
  asks: {
    views: { cards: { type: 'row', label: 'cards, a show takes three neighbours', index: false }, lines: { type: 'grid', label: 'the same cards in lines of three' } },
    *steps({ cards, k }) {
      const draw = (say, tone = {}, span = {}, lines = [], look = {}) => ({ say, cards: { cells: cards, tone, span }, lines: { rows: lines, tone: look } })
      yield draw('Ten cards. 5, 1 and 4 cancel each other: 101, 001 and 100 in binary.', { good: [3, 4, 5] }, { show: [3, 5] })
      yield draw('The next show gives the first 5 away and takes the next card in. Both shows have XOR 0 only if these two are equal, and here they are.', { now: [3, 6], pair: [4, 5] }, { show: [4, 6] })
      yield draw('So each card has to be equal to the one three places further on. In lines of three, each column needs one number.', {}, {}, wound(cards, k), { pair: inColumn(cards, k, 0) })
      yield draw('The most frequent numbers are 5, 1 and 6. They would cost three cards, but their XOR is 2, not 0.', {}, {}, wound(cards, k), { bad: [[0, 0], [0, 1], [1, 2]], good: [[1, 0], [2, 0], [3, 0], [1, 1], [2, 1], [0, 2], [2, 2]] })
      const end = result(cards, k)
      yield draw('5, 1 and 4 have XOR 0. That takes four new cards, and no choice takes fewer. Return 4.', {}, {}, end.rows, end.tone)
    },
  },
  hidden: [
    { name: 'One card', in: { cards: [9], k: 1 }, breaks: 'Taking a single number for harmless. A show of one card has XOR 9, and only 0 is allowed.', catches: ['Takes the most frequent number everywhere'] },
    { name: 'Shows of one card', in: { cards: [0, 7, 0, 2, 7, 7], k: 1 }, breaks: 'Going for the most frequent number, here 7. Every card has to be 0.', catches: ['Takes the most frequent number everywhere'] },
    { name: 'One show only', in: { cards: [12, 5, 9], k: 3 }, breaks: 'Changing more than one card. 12 XOR 5 is 9, so here nothing has to be changed at all.' },
    { name: 'A column with a number from outside', in: { cards: [8, 3, 5, 8, 3, 5, 8, 3, 5, 8], k: 3 }, breaks: 'Choosing only among numbers that occur in a column. No choice has XOR 0, so one column of three cards gets an 11 or a 13.', catches: ['Never brings in a number from outside', 'Takes the most frequent number everywhere'] },
    { name: 'Lines of different length', in: { cards: [8, 3, 5, 8], k: 3 }, breaks: 'Counting the same number of cards in each column. The first one has two cards, the others have one.', catches: ['Takes all columns to be of equal length'] },
    { name: 'The cheapest column is not the shortest', in: { cards: [1, 8, 4, 1, 9, 4, 1, 3, 4, 1, 7, 4, 1], k: 3 }, breaks: 'Writing the shortest column anew. The one in the middle keeps only one card anyway, so giving it up costs one more.', catches: ['Writes the shortest column anew'] },
    { name: 'Two small steps instead of one big one', in: { cards: [5, 1, 6, 5, 2, 7, 5, 1, 6, 5, 2, 7, 5, 1, 6], k: 3 }, breaks: 'Giving up a whole column as soon as the most frequent numbers do not fit. Two columns with their second choice are cheaper.', catches: ['Writes the shortest column anew'] },
    { name: 'Repairs that go too far', in: { cards: [1, 6, 6, 6, 6, 6], k: 2 }, breaks: 'Repairing one show after the other from the left. The 1 is wrong, but every card behind it would be changed.', catches: ['Repairs one show after the other'] },
    { name: 'Shows that overlap', in: { cards: [3, 3, 5, 5, 6, 6], k: 2 }, breaks: 'Looking only at cards 1 and 2, 3 and 4, 5 and 6. The show from card 2 to 3 has XOR 6.', catches: ['Looks only at shows side by side'] },
    { name: 'Largest size, pairs of equal cards', size: 2000, make: (r, n, k = n >> 1) => { const line = r.ints(k, 0, 4095); line[0] = line.slice(1).reduce((a, x) => a ^ x, 1); return { cards: [...line, ...line, ...line.slice(0, n - 2 * k)], k } }, want: () => 2, breaks: 'Choosing only among numbers that occur. Everything repeats, but the XOR is 1, and one column of two cards has to give way.', catches: ['all-numbers-in-each-column', 'Never brings in a number from outside', 'Takes the most frequent number everywhere'] },
    { name: 'Largest size, one long show', size: 2000, make: (r, n) => { const cards = r.ints(n, 0, 4095); cards[0] = cards.slice(1).reduce((a, x) => a ^ x, 4095); return { cards, k: n } }, want: () => 1, breaks: 'A table with all pairs: 2,000 columns of one card, and one of them has to change.', catches: ['all-numbers-in-each-column', 'Takes the most frequent number everywhere'] },
    { name: 'Largest size, few numbers', size: 2000, make: (r, n) => ({ cards: [...r.list(n - 1, () => r.pick([1, 1, 1, 2, 2, 4, 8])), 4095], k: Math.max(1, Math.floor(n / 2.5)) }), breaks: 'Small slips: many columns have equal counts, and the last line is not full.', catches: ['all-numbers-in-each-column'] },
    { name: 'Largest size, by chance', size: 2000, make: 'random', breaks: 'Trying all 4,096 numbers for every XOR in each of 700 columns. Only three of them occur in a column.', catches: ['all-numbers-in-each-column', 'Repairs one show after the other', 'Looks only at shows side by side'] },
  ],
  random: (r, n = r.int(1, 9)) => {
    if (n > 12) return { cards: r.ints(n, 0, 4095), k: Math.max(1, Math.floor(n * 0.35)) }
    const k = r.int(1, Math.min(n, 4)), line = r.ints(k, 0, 7)
    return { cards: range(0, n).map((i) => (r.chance(0.6) ? line[i % k] : r.int(0, 7))), k }
  },
  worst: (n) => ({ cards: range(0, n).map((i) => (i * 7919 + 13) % 4096), k: Math.max(1, n >> 1) }),

  approaches: [
    {
      id: 'all-numbers-in-each-column',
      name: 'Every number for every column',
      time: 'O(n + k · V²)', space: 'O(V)', growth: false,
      cost: 'V is 4,096 here. For each column all pairs of an XOR and a number are tried, 17 million of them. With 700 columns that makes 12 billion.',
      idea: [
        'Two shows one card apart share all but two cards. If both have XOR 0, these two are equal. So the row repeats itself after `k` cards: in lines of `k`, each column has one number.',
        'Giving the number v to a column costs as many new cards as the column has without v. Now choose one number for each column so that all of them have XOR 0 and the costs are lowest.',
        'For that, go from column to column with a table: `table[x]` is the fewest new cards so far if the numbers chosen have XOR x. For the next column try every number with every x.',
      ],
      right: [
        'If every column has one number and these k numbers have XOR 0, each show is fine: it takes one card out of each column. The other way round, two shows next to each other force the repetition, as seen. So both tasks are the same.',
        'For the rest of the columns only the XOR so far matters, not how it came about. So for each x the cheapest way is enough. Numbers larger than the next power of two above all cards are never needed: their upper lamps would have to cancel each other, so leave them out everywhere.',
      ],
      use: 'To understand the table. Quick enough if the numbers are small, such as below 64.',
      views: { lines: { type: 'grid', label: 'cards in lines of k' }, table: { type: 'map', label: 'XOR so far, fewest new cards' } },
      *steps({ cards, k }) {
        const tables = tablesOf(cards, k), columns = columnsOf(cards, k), lines = wound(cards, k), all = above(cards)
        yield { at: 'begin', say: `All numbers are below ${all}, so the table has ${all} entries. Without any column the XOR is 0 and costs nothing.`, vars: {}, lines: { rows: lines }, table: { pairs: shown(tables[0]) } }
        for (let c = 0; c < k; c++) {
          const counts = counted(columns[c]), size = columns[c].length
          yield { at: ['count', 'try'], say: `Column ${c + 1} has ${cardsOf(size)}. ${counts.slice(0, 3).map(([v, m], i) => `${i ? 'the' : 'The'} number ${v} costs ${size - m}`).join(', ')}, any number that is not in it ${size}. Each of them is joined with each XOR so far.`, vars: {}, lines: { rows: lines, tone: { now: inColumn(cards, k, c) } }, table: { pairs: shown(tables[c + 1]) } }
        }
        const best = tables[k][0], end = result(cards, k)
        yield { at: 'end', say: `XOR 0 costs ${newOf(best)}. Read backwards, the columns get ${and(choice(cards, k))}.`, vars: { best }, lines: end, table: { pairs: shown(tables[k]), tone: shown(tables[k]).some(([x]) => x === 0) ? { good: [0] } : {} } }
        return best
      },
      code: {
        python: `
def fewest_new_cards(cards, k):
    everything = 1                                   #@ begin
    while everything <= max(cards):                  #@ begin
        everything *= 2
    never = len(cards) + 1                           #@ begin
    table = [0] + [never] * (everything - 1)         #@ begin
    for column in range(k):
        mine = cards[column::k]                      #@ count
        counts = [0] * everything                    #@ count
        for card in mine:                            #@ count
            counts[card] += 1                        #@ count
        fresh = [never] * everything                 #@ try
        for x in range(everything):                  #@ try
            for number in range(everything):         #@ try
                cost = table[x ^ number] + len(mine) - counts[number]   #@ try
                fresh[x] = min(fresh[x], cost)       #@ try
        table = fresh                                #@ try
    return table[0]                                  #@ end
`,
        js: `
function fewestNewCards(cards, k) {
  const n = cards.length, highest = Math.max(...cards);  //@ begin
  let all = 1;                                       //@ begin
  while (all <= highest) all *= 2;                   //@ begin
  let table = new Array(all).fill(n + 1);            //@ begin
  table[0] = 0;                                      //@ begin
  for (let column = 0; column < k; column++) {
    const counts = new Array(all).fill(0);           //@ count
    let size = 0;                                    //@ count
    for (let i = column; i < n; i += k) {            //@ count
      counts[cards[i]]++;                            //@ count
      size++;                                        //@ count
    }
    const fresh = new Array(all).fill(n + 1);        //@ try
    for (let x = 0; x < all; x++) {                  //@ try
      for (let number = 0; number < all; number++) { //@ try
        const cost = table[x ^ number] + size - counts[number];  //@ try
        if (cost < fresh[x]) fresh[x] = cost;        //@ try
      }
    }
    table = fresh;                                   //@ try
  }
  return table[0];                                   //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int fewestNewCards(int[] cards, int k) {
    int n = cards.length, all = 1;                   //@ begin
    for (int card : cards) {                         //@ begin
      while (all <= card) all *= 2;                  //@ begin
    }
    int[] table = new int[all];                      //@ begin
    Arrays.fill(table, n + 1);                       //@ begin
    table[0] = 0;                                    //@ begin
    for (int column = 0; column < k; column++) {
      int[] counts = new int[all];                   //@ count
      int size = 0;                                  //@ count
      for (int i = column; i < n; i += k) {          //@ count
        counts[cards[i]]++;                          //@ count
        size++;                                      //@ count
      }
      int[] fresh = new int[all];                    //@ try
      Arrays.fill(fresh, n + 1);                     //@ try
      for (int x = 0; x < all; x++) {                //@ try
        for (int number = 0; number < all; number++) {  //@ try
          int cost = table[x ^ number] + size - counts[number];  //@ try
          if (cost < fresh[x]) fresh[x] = cost;      //@ try
        }
      }
      table = fresh;                                 //@ try
    }
    return table[0];                                 //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int fewestNewCards(const vector<int>& cards, int k) {
  int n = cards.size(), all = 1;                     //@ begin
  for (int card : cards) {                           //@ begin
    while (all <= card) all *= 2;                    //@ begin
  }
  vector<int> table(all, n + 1);                     //@ begin
  table[0] = 0;                                      //@ begin
  for (int column = 0; column < k; column++) {
    vector<int> counts(all, 0);                      //@ count
    int size = 0;                                    //@ count
    for (int i = column; i < n; i += k) {            //@ count
      counts[cards[i]]++;                            //@ count
      size++;                                        //@ count
    }
    vector<int> fresh(all, n + 1);                   //@ try
    for (int x = 0; x < all; x++) {                  //@ try
      for (int number = 0; number < all; number++) { //@ try
        fresh[x] = min(fresh[x], table[x ^ number] + size - counts[number]);  //@ try
      }
    }
    table = fresh;                                   //@ try
  }
  return table[0];                                   //@ end
}
`,
      },
    },
    {
      id: 'numbers-that-occur',
      name: 'Only numbers that occur, and one price for the rest',
      time: 'O(n · V)', space: 'O(V)', growth: false,
      cost: 'Each card brings one number, and for it the table is read once: 2,000 cards times 4,096 entries, about 8 million steps. The smallest entry is searched once for each column.',
      idea: [
        'A number that does not occur in a column costs the whole column, whichever it is. With such a number you can turn **any** XOR so far into any other one.',
        'So these numbers need no loop: take the cheapest entry of the old table, add the size of the column, and this is the price for every new XOR at once.',
        'Then try only the numbers that do occur in the column. Each of them moves every entry x to x XOR the number and adds the cards that are different.',
      ],
      right: 'The first way takes, for each new XOR, the smallest sum of an old entry and the price of a number. Numbers outside the column all have the same price, so only the old entry matters, and every old entry can be reached by one number. If that one happens to occur in the column, the real price is lower still, and the second step finds it.',
      use: 'The way to remember: when most choices cost the same, treat them as one. The table then grows with what is really there.',
      views: { lines: { type: 'grid', label: 'cards in lines of k' }, table: { type: 'map', label: 'XOR so far, fewest new cards' } },
      *steps({ cards, k }) {
        const tables = tablesOf(cards, k), columns = columnsOf(cards, k), lines = wound(cards, k)
        yield { at: 'begin', say: 'Without any column the XOR is 0 and costs nothing.', vars: {}, lines: { rows: lines }, table: { pairs: shown(tables[0]) } }
        for (let c = 0; c < k; c++) {
          const counts = counted(columns[c]), size = columns[c].length, low = Math.min(...tables[c]), rest = low + size
          yield { at: ['count', 'any'], say: `Column ${c + 1}: a number from outside costs all ${cardsOf(size)}. With the cheapest entry so far, ${low}, every XOR can be had for ${rest}.`.replace('all 1 card', 'its only card'), vars: { rest }, lines: { rows: lines, tone: { bad: inColumn(cards, k, c) } }, table: { pairs: [['any', rest]] } }
          const now = shown(tables[c + 1])
          yield { at: 'keep', say: `Now the numbers that are there: ${counts.slice(0, 3).map(([v, m]) => `${v} for ${size - m}`).join(', ')}${counts.length > 3 ? ' and so on' : ''}. ${now[0][0] === 'any' ? 'No XOR gets cheaper by that.' : `Cheaper than ${rest} ${now.filter(([x]) => x !== 'any other').length === 1 ? 'is' : 'are'} now ${and(now.filter(([x]) => x !== 'any other').map(([x]) => `${x}`))}.`}`, vars: { rest }, lines: { rows: lines, tone: { now: inColumn(cards, k, c) } }, table: { pairs: now, tone: { now: now.filter(([, cost]) => cost < rest).map(([x]) => x) } } }
        }
        const best = tables[k][0], end = result(cards, k)
        yield { at: 'end', say: `XOR 0 costs ${newOf(best)}. Read backwards, the columns get ${and(choice(cards, k))}.`, vars: { best }, lines: end, table: { pairs: shown(tables[k]), tone: shown(tables[k]).some(([x]) => x === 0) ? { good: [0] } : {} } }
        return best
      },
      code: {
        python: `
from collections import Counter

def fewest_new_cards(cards, k):
    everything = 1                                   #@ begin
    while everything <= max(cards):                  #@ begin
        everything *= 2
    never = len(cards) + 1                           #@ begin
    table = [0] + [never] * (everything - 1)         #@ begin
    for column in range(k):
        mine = cards[column::k]                      #@ count
        rest = min(table) + len(mine)                #@ any
        fresh = [rest] * everything                  #@ any
        for number, many in Counter(mine).items():   #@ keep
            price = len(mine) - many                 #@ keep
            for x, old in enumerate(table):          #@ keep
                if old + price < fresh[x ^ number]:  #@ keep
                    fresh[x ^ number] = old + price  #@ keep
        table = fresh                                #@ keep
    return table[0]                                  #@ end
`,
        js: `
function fewestNewCards(cards, k) {
  const n = cards.length, highest = Math.max(...cards);  //@ begin
  let all = 1;                                       //@ begin
  while (all <= highest) all *= 2;                   //@ begin
  let table = new Array(all).fill(n + 1);            //@ begin
  table[0] = 0;                                      //@ begin
  for (let column = 0; column < k; column++) {
    const counts = new Map();                        //@ count
    let size = 0, low = n + 1;                       //@ count
    for (let i = column; i < n; i += k) {            //@ count
      counts.set(cards[i], (counts.get(cards[i]) || 0) + 1);  //@ count
      size++;                                        //@ count
    }
    for (const cost of table) low = Math.min(low, cost);  //@ any
    const fresh = new Array(all).fill(low + size);   //@ any
    for (const [number, many] of counts) {           //@ keep
      for (let x = 0; x < all; x++) {                //@ keep
        const cost = table[x ^ number] + size - many;  //@ keep
        if (cost < fresh[x]) fresh[x] = cost;        //@ keep
      }
    }
    table = fresh;                                   //@ keep
  }
  return table[0];                                   //@ end
}
`,
        java: `
import java.util.Arrays;
import java.util.HashMap;
import java.util.Map;

class Solution {
  static int fewestNewCards(int[] cards, int k) {
    int n = cards.length, all = 1;                   //@ begin
    for (int card : cards) {                         //@ begin
      while (all <= card) all *= 2;                  //@ begin
    }
    int[] table = new int[all];                      //@ begin
    Arrays.fill(table, n + 1);                       //@ begin
    table[0] = 0;                                    //@ begin
    for (int column = 0; column < k; column++) {
      Map<Integer, Integer> counts = new HashMap<>();  //@ count
      int size = 0, low = n + 1;                     //@ count
      for (int i = column; i < n; i += k) {          //@ count
        counts.merge(cards[i], 1, Integer::sum);     //@ count
        size++;                                      //@ count
      }
      for (int cost : table) low = Math.min(low, cost);  //@ any
      int[] fresh = new int[all];                    //@ any
      Arrays.fill(fresh, low + size);                //@ any
      for (Map.Entry<Integer, Integer> entry : counts.entrySet()) {  //@ keep
        int number = entry.getKey(), price = size - entry.getValue();  //@ keep
        for (int x = 0; x < all; x++) {              //@ keep
          fresh[x] = Math.min(fresh[x], table[x ^ number] + price);  //@ keep
        }
      }
      table = fresh;                                 //@ keep
    }
    return table[0];                                 //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <unordered_map>
#include <vector>
using namespace std;

int fewestNewCards(const vector<int>& cards, int k) {
  int n = cards.size(), all = 1;                     //@ begin
  for (int card : cards) {                           //@ begin
    while (all <= card) all *= 2;                    //@ begin
  }
  vector<int> table(all, n + 1);                     //@ begin
  table[0] = 0;                                      //@ begin
  for (int column = 0; column < k; column++) {
    unordered_map<int, int> counts;                  //@ count
    int size = 0;                                    //@ count
    for (int i = column; i < n; i += k) {            //@ count
      counts[cards[i]]++;                            //@ count
      size++;                                        //@ count
    }
    int low = *min_element(table.begin(), table.end());  //@ any
    vector<int> fresh(all, low + size);              //@ any
    for (auto [number, many] : counts) {             //@ keep
      for (int x = 0; x < all; x++) {                //@ keep
        fresh[x] = min(fresh[x], table[x ^ number] + size - many);  //@ keep
      }
    }
    table = fresh;                                   //@ keep
  }
  return table[0];                                   //@ end
}
`,
      },
    },
    {
      id: 'beat-one-new-column',
      name: 'Only what beats one new column',
      time: 'O(n · V)', space: 'O(n + V)', growth: false,
      cost: 'In the worst case as much as before. But an entry is carried on only while it is cheaper than a price known from the start, and often only a handful are.',
      idea: [
        'If a column gets a number from outside, all other columns can keep their most frequent number, and the new number makes up for their XOR. More than one such column is never needed. So this case has a price at once: `base`, the cards that change even with the most frequent number everywhere, plus the smallest number of cards a column would have kept.',
        'This is the `limit`. It remains to see whether a choice among numbers that occur is cheaper. Let the table begin with `base` and add for each column only what the chosen number costs **more** than the most frequent one.',
        'These prices never fall. So whatever reaches the limit can be dropped on the spot.',
      ],
      right: [
        'If two columns had numbers from outside, one of them could take its most frequent number instead, and the other one a number that puts the XOR right again. That costs fewer cards. So the best choice has one such column or none.',
        'With one, the formula gives the lowest price, and it can always be had: if the number needed happens to occur in the column, it is only cheaper, and the table finds that. With none, the table contains the choice, unless it costs at least as much as the limit.',
      ],
      use: 'When a good answer can be had by a formula. It turns a full table into one with few entries, and for a row that nearly repeats already, next to nothing is left to do.',
      views: { lines: { type: 'grid', label: 'cards in lines of k' }, table: { type: 'map', label: 'XOR so far, price if the rest goes well' } },
      *steps({ cards, k }) {
        const columns = columnsOf(cards, k).map(counted), lines = wound(cards, k), sizes = columnsOf(cards, k).map((c) => c.length)
        const base = sum(columns.map((c, i) => sizes[i] - c[0][1])), least = Math.min(...columns.map((c) => c[0][1])), limit = base + least
        const top = (c) => range(0, cards.length).filter((i) => i % k === c && cards[i] === columns[c][0][0]).map((i) => place(i, k))
        let table = new Map([[0, base]])
        const pairs = () => [...table].sort((a, b) => a[1] - b[1] || a[0] - b[0]).slice(0, 9).sort((a, b) => a[0] - b[0])
        yield { at: 'count', say: `The most frequent numbers are ${and(columns.map((c) => c[0][0]))}. With them ${newOf(base)} ${base === 1 ? 'is' : 'are'} needed in any case.`, vars: { base }, lines: { rows: lines, tone: { good: range(0, k).flatMap(top) } }, table: { pairs: [] } }
        const give = columns.findIndex((c) => c[0][1] === least)
        yield { at: 'limit', say: `Giving up a whole column as well costs at least ${least} more, so ${limit} always ${limit === 1 ? 'does' : 'do'}. Only what is cheaper is of interest.`, vars: { base, limit }, lines: { rows: lines, tone: { bad: top(give) } }, table: { pairs: pairs() } }
        for (let c = 0; c < k; c++) {
          const fresh = new Map(), most = columns[c][0][1]
          let dropped = 0
          for (const [x, cost] of table) for (const [number, many] of columns[c]) { const now = cost + most - many; if (now >= limit) dropped++; else if (now < (fresh.get(x ^ number) ?? limit)) fresh.set(x ^ number, now) }
          const before = [...table.keys()]
          table = fresh
          yield { at: 'keep', say: `Column ${c + 1}: ${columns[c].slice(0, 3).map(([v, m]) => `${v} ${m === most ? 'costs nothing more' : `costs ${most - m} more`}`).join(', ')}. ${dropped ? `${dropped === 1 ? 'One way reaches' : `${dropped} ways reach`} the limit and ${dropped === 1 ? 'is' : 'are'} dropped. ` : ''}${before.length * columns[c].length > 1 || dropped ? `${table.size === 1 ? 'One XOR is' : `${table.size} XORs are`} left.` : ''}`.trim(), vars: { base, limit }, lines: { rows: lines, tone: { now: inColumn(cards, k, c) } }, table: { pairs: pairs() } }
        }
        const best = table.get(0) ?? limit
        yield { at: 'end', say: table.has(0) ? `XOR 0 is in the table for ${best}. That beats the limit of ${limit}.` : `XOR 0 is not in the table. So the limit it is, with one column entirely new: ${best}.`, vars: { limit, best }, lines: result(cards, k), table: { pairs: pairs(), tone: pairs().some(([x]) => x === 0) ? { good: [0] } : {} } }
        return best
      },
      code: {
        python: `
from collections import Counter

def fewest_new_cards(cards, k):
    columns = [Counter(cards[column::k]) for column in range(k)]   #@ count
    most = [max(counts.values()) for counts in columns]   #@ count
    base = len(cards) - sum(most)                    #@ count
    limit = base + min(most)                         #@ limit
    table = {0: base}                                #@ limit
    for counts, top in zip(columns, most):           #@ keep
        fresh = {}                                   #@ keep
        for number, many in counts.items():          #@ keep
            more = top - many                        #@ keep
            for x, cost in table.items():            #@ keep
                now, other = cost + more, x ^ number #@ keep
                if now < limit and (other not in fresh or now < fresh[other]):   #@ keep
                    fresh[other] = now               #@ keep
        table = fresh                                #@ keep
    return table.get(0, limit)                       #@ end
`,
        js: `
function fewestNewCards(cards, k) {
  const n = cards.length, columns = [];              //@ count
  let base = n, least = n;                           //@ count
  for (let column = 0; column < k; column++) {       //@ count
    const counts = new Map();                        //@ count
    for (let i = column; i < n; i += k) {            //@ count
      counts.set(cards[i], (counts.get(cards[i]) || 0) + 1);  //@ count
    }
    const top = Math.max(...counts.values());        //@ count
    base -= top;                                     //@ count
    least = Math.min(least, top);                    //@ count
    columns.push([counts, top]);                     //@ count
  }
  const limit = base + least;                        //@ limit
  let table = new Map([[0, base]]);                  //@ limit
  for (const [counts, top] of columns) {             //@ keep
    const fresh = new Map();                         //@ keep
    for (const [x, cost] of table) {                 //@ keep
      for (const [number, many] of counts) {         //@ keep
        const now = cost + top - many, old = fresh.get(x ^ number);  //@ keep
        if (now < (old === undefined ? limit : old)) fresh.set(x ^ number, now);  //@ keep
      }
    }
    table = fresh;                                   //@ keep
  }
  return table.has(0) ? table.get(0) : limit;        //@ end
}
`,
        java: `
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

class Solution {
  static int fewestNewCards(int[] cards, int k) {
    int n = cards.length, base = n, least = n, all = 4096;  //@ count
    List<Map<Integer, Integer>> columns = new ArrayList<>();  //@ count
    for (int column = 0; column < k; column++) {     //@ count
      Map<Integer, Integer> counts = new HashMap<>();  //@ count
      int top = 0;                                   //@ count
      for (int i = column; i < n; i += k) {          //@ count
        top = Math.max(top, counts.merge(cards[i], 1, Integer::sum));  //@ count
      }
      base -= top;                                   //@ count
      least = Math.min(least, top);                  //@ count
      columns.add(counts);                           //@ count
    }
    int limit = base + least;                        //@ limit
    int[] table = new int[all];  // the limit stands for "not there"  //@ limit
    Arrays.fill(table, limit);                       //@ limit
    table[0] = base;                                 //@ limit
    for (Map<Integer, Integer> counts : columns) {   //@ keep
      int top = 0;                                   //@ keep
      for (int many : counts.values()) top = Math.max(top, many);  //@ keep
      int[] fresh = new int[all];                    //@ keep
      Arrays.fill(fresh, limit);                     //@ keep
      for (Map.Entry<Integer, Integer> entry : counts.entrySet()) {  //@ keep
        int number = entry.getKey(), more = top - entry.getValue();  //@ keep
        for (int x = 0; x < all; x++) {              //@ keep
          if (table[x] + more < fresh[x ^ number]) fresh[x ^ number] = table[x] + more;  //@ keep
        }
      }
      table = fresh;                                 //@ keep
    }
    return table[0];                                 //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <unordered_map>
#include <vector>
using namespace std;

int fewestNewCards(const vector<int>& cards, int k) {
  int n = cards.size(), base = n, least = n;         //@ count
  vector<pair<unordered_map<int, int>, int>> columns;  //@ count
  for (int column = 0; column < k; column++) {       //@ count
    unordered_map<int, int> counts;                  //@ count
    int top = 0;                                     //@ count
    for (int i = column; i < n; i += k) top = max(top, ++counts[cards[i]]);  //@ count
    base -= top;                                     //@ count
    least = min(least, top);                         //@ count
    columns.push_back({counts, top});                //@ count
  }
  int limit = base + least;                          //@ limit
  vector<int> table(4096, limit);  // the limit stands for "not there"  //@ limit
  table[0] = base;                                   //@ limit
  for (auto& [counts, top] : columns) {              //@ keep
    vector<int> fresh(4096, limit);                  //@ keep
    for (int x = 0; x < 4096; x++) {                 //@ keep
      if (table[x] == limit) continue;               //@ keep
      for (auto [number, many] : counts) {           //@ keep
        fresh[x ^ number] = min(fresh[x ^ number], table[x] + top - many);  //@ keep
      }
    }
    table = fresh;                                   //@ keep
  }
  return table[0];                                   //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Repairs one show after the other',
      js: `
function fewestNewCards(cards, k) {
  const now = [...cards];
  let xor = 0, changes = 0;
  for (let i = 0; i < now.length; i++) {
    xor ^= now[i];
    if (i >= k) xor ^= now[i - k];
    if (i >= k - 1 && xor !== 0) {
      now[i] ^= xor;
      xor = 0;
      changes++;
    }
  }
  return changes;
}
`,
    },
    {
      name: 'Takes the most frequent number everywhere',
      js: `
function fewestNewCards(cards, k) {
  let changes = 0;
  for (let column = 0; column < k; column++) {
    const counts = {};
    let size = 0, top = 0;
    for (let i = column; i < cards.length; i += k) {
      counts[cards[i]] = (counts[cards[i]] || 0) + 1;
      top = Math.max(top, counts[cards[i]]);
      size++;
    }
    changes += size - top;
  }
  return changes;
}
`,
    },
    {
      name: 'Never brings in a number from outside',
      js: `
function fewestNewCards(cards, k) {
  let table = new Map([[0, 0]]);
  for (let column = 0; column < k; column++) {
    const counts = new Map(), fresh = new Map();
    let size = 0;
    for (let i = column; i < cards.length; i += k) {
      counts.set(cards[i], (counts.get(cards[i]) || 0) + 1);
      size++;
    }
    for (const [x, cost] of table) {
      for (const [number, many] of counts) {
        const now = cost + size - many, old = fresh.get(x ^ number);
        if (old === undefined || now < old) fresh.set(x ^ number, now);
      }
    }
    table = fresh;
  }
  return table.has(0) ? table.get(0) : cards.length;
}
`,
    },
    {
      name: 'Takes all columns to be of equal length',
      js: `
function fewestNewCards(cards, k) {
  const size = Math.ceil(cards.length / k);
  let table = new Array(4096).fill(cards.length + k);
  table[0] = 0;
  for (let column = 0; column < k; column++) {
    const counts = new Map();
    for (let i = column; i < cards.length; i += k) counts.set(cards[i], (counts.get(cards[i]) || 0) + 1);
    const fresh = new Array(4096).fill(Math.min(...table) + size);
    for (const [number, many] of counts) {
      for (let x = 0; x < 4096; x++) fresh[x] = Math.min(fresh[x], table[x ^ number] + size - many);
    }
    table = fresh;
  }
  return table[0];
}
`,
    },
    {
      name: 'Writes the shortest column anew',
      js: `
function fewestNewCards(cards, k) {
  let changes = 0, xor = 0, last = 0;
  for (let column = 0; column < k; column++) {
    const counts = new Map();
    let size = 0, top = 0, best = 0;
    for (let i = column; i < cards.length; i += k) {
      const many = (counts.get(cards[i]) || 0) + 1;
      counts.set(cards[i], many);
      if (many > top) {
        top = many;
        best = cards[i];
      }
      size++;
    }
    changes += size - top;
    xor ^= best;
    last = top;
  }
  return xor === 0 ? changes : changes + last;
}
`,
    },
    {
      name: 'Looks only at shows side by side',
      js: `
function fewestNewCards(cards, k) {
  let changes = 0;
  for (let first = 0; first + k <= cards.length; first += k) {
    let xor = 0;
    for (let i = first; i < first + k; i++) xor ^= cards[i];
    if (xor !== 0) changes++;
  }
  return changes;
}
`,
    },
  ],
  mistakes: [
    { title: 'Repairing from left to right', text: 'Each show can be put right by changing its last card. But this makes the first line of cards the law for all others, even if it is the one that does not fit.', wrong: 'Repairs one show after the other', shows: { cards: [1, 6, 6, 6, 6, 6], k: 2 } },
    { title: 'The most frequent number in every column', text: 'This is the fewest changes until the row repeats itself. But the k numbers also need XOR 0, and the most frequent ones need not have it.', wrong: 'Takes the most frequent number everywhere', shows: { cards: [0, 7, 0, 2, 7, 7], k: 1 } },
    { title: 'Forgetting numbers from outside', text: 'Sometimes no choice among the numbers that are there has XOR 0. Then one column gets a number that none of its cards had, and this costs the whole column.', wrong: 'Never brings in a number from outside', shows: { cards: [8, 3, 5, 8, 3, 5, 8, 3, 5, 8], k: 3 } },
    { title: 'Giving up the wrong column', text: 'A short column looks cheap to write anew. What counts is how many cards it would have kept otherwise: a long column with many different numbers keeps one card, and giving it up costs just this one.', wrong: 'Writes the shortest column anew', shows: { cards: [1, 8, 4, 1, 9, 4, 1, 3, 4, 1, 7, 4], k: 3 } },
  ],
  questions: [
    { q: 'What if the sum of each window has to be a multiple of m?', a: 'The same two steps work. Neighbouring windows force equal remainders k places apart, and the table then has one entry for each remainder of the sum so far instead of one for each XOR.' },
    { q: 'Where is the window in this solution?', a: 'It is used up in the first thought. Comparing a window with the next one tells what may change between them, here nothing. After that the order of the cards no longer matters, only which column they are in.' },
    { q: 'How do I get the new cards themselves?', a: 'Keep the table of every column. Begin with XOR 0 behind the last one and look which number and which old entry give this price. This number belongs to the column, and the old entry leads to the column before.' },
    { q: 'Why is the table not as large as the number of choices?', a: 'Three numbers in each of 700 columns make 3 to the power of 700 choices. But they have only 4,096 different XORs, and of all choices with the same XOR only the cheapest can matter later.' },
  ],
  related: ['count-stretches-with-given-xor', 'different-hats-for-everyone', 'largest-xor-of-a-selection', 'fewest-flips-of-k-neighbours'],
}
