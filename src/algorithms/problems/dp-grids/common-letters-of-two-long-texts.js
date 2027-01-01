const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const spoken = (xs, last = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}`)
const places = (xs) => (xs.length === 1 ? `place ${xs[0]}` : `places ${spoken(xs)}`)
const beads = (n) => (n === 1 ? '1 bead' : `${n} beads`)
// One row of the table from the row before: how long the chain can be with the first j beads
const rowAfter = (row, first, bead) => { const out = [0]; for (let j = 1; j < row.length; j++) out.push(first[j - 1] === bead ? row[j - 1] + 1 : Math.max(row[j], out[j - 1])); return out }
// Where a row goes up by 1. There the lamp is dark
const stepsIn = (row) => upTo(row.length - 1).filter((j) => row[j + 1] > row[j])
const lampsOf = (row) => upTo(row.length - 1).map((j) => (row[j + 1] > row[j] ? 0 : 1))

export default {
  rank: 20028,
  title: 'Common letters of two long texts',
  known: ['longest common subsequence'],
  also: ['bit-parallel LCS', 'longest common subsequence with bitsets', 'Hunt Szymanski', 'LCS of long strings'],
  level: 'very hard',
  sections: ['bits', 'strings'],
  parts: { 'dp-grids': 'common-subsequence', bits: 'bitmasks', strings: 'compare-words' },
  tags: ['bit tricks', 'dynamic programming', 'bitmask', 'binary search'],
  topics: ['dp-lcs'],
  about: 'Take beads off two long strings until both look the same. Keep as many as you can, with up to 50,000 on each string.',

  task: [
    'Two strings of beads lie stretched out on a table. `first` and `second` name the colours of their beads from left to right, one small letter for each colour.',
    'You may take beads off both strings, as many as you like, but not change the order of the others. In the end both have to look the same. Return how many beads can stay on each string at most.',
  ],
  call: {
    name: 'longestEqualChain',
    takes: {
      first: { type: 'string', label: 'First string of beads', least: 0, upTo: 50000, most: 8, letters: 'a-z', lettersSay: 'only small letters from a to z' },
      second: { type: 'string', label: 'Second string of beads', least: 0, upTo: 50000, most: 8, letters: 'a-z', lettersSay: 'only small letters from a to z' },
    },
    gives: 'int',
  },
  examples: [
    { in: { first: 'coconuts', second: 'scions' }, out: 4, why: 'c, o, n and s can stay. The first s of the second string has to go, and so has the i.' },
    { in: { first: 'stable', second: 'tables' }, out: 5, why: 'Only the s is in the wrong place. Take it off both strings.' },
    { in: { first: 'green', second: 'sky' }, out: 0, why: 'No colour is on both strings, so nothing can stay.' },
  ],
  limits: [
    { is: '0 to 50,000 beads on each string', so: 'The usual table has 2,500 million cells, which is too much for a second. Several cells have to be worked out in one step.' },
    { is: 'The colours are the letters a to z', so: 'What is known about one colour can be prepared once and used for all beads of that colour.' },
  ],
  hints: [
    'Begin with the usual table: row i, column j holds the longest chain of the first i beads of one string and the first j of the other. How much can two neighbours in a row differ?',
    'They differ by 0 or by 1. So a row can be written down with one bit for each column. What happens to these bits when the next bead has a colour that occurs in several places?',
    'Each step of the row moves to the left, to the first place with the right colour behind the step before it. An addition does the same: a carry runs through a block of ones up to the next zero.',
  ],
  asks: {
    views: { first: { type: 'row', label: 'first string', index: false }, second: { type: 'row', label: 'second string', index: false } },
    *steps({ first, second }) {
      const draw = (say, mine = {}, other = {}) => ({ say, first: { cells: first, tone: mine }, second: { cells: second, tone: other } })
      yield draw('Two strings of beads. Each letter is a colour.')
      yield draw('If both s at the front of the second and at the end of the first stay, nothing else can. That makes a chain of 1.', { bad: [7] }, { bad: [0] })
      yield draw('Better: take off the first s and the i below.', {}, { gone: [0, 2] })
      yield draw('Above, c, o, n and s can stay in this order. Both strings look the same then.', { good: [0, 1, 4, 7], gone: [2, 3, 5, 6] }, { good: [1, 3, 4, 5], gone: [0, 2] })
      yield draw('Five are not possible: above, there is no i, and no s in front of a c. Return 4.', { good: [0, 1, 4, 7] }, { good: [1, 3, 4, 5] })
    },
  },
  hidden: [
    { name: 'Two bare strings', in: { first: '', second: '' }, breaks: 'Reading a first bead that is not there. Nothing is left on both, and that is 0.' },
    { name: 'The other way round', in: { first: 'abcd', second: 'dcba' }, breaks: 'Counting common colours. All four are on both strings, but no two of them in the same order.', catches: ['Counts common beads without their order'] },
    { name: 'Other beads in between', in: { first: 'axbxcx', second: 'yaybyc' }, breaks: 'Looking for an equal piece in one stretch. The three common beads are not neighbours on either string.', catches: ['Wants them side by side'] },
    { name: 'The last one is first', in: { first: 'bcdea', second: 'abcde' }, breaks: 'Taking each bead as soon as it fits. The a fits at the very end, and then there is no room for the other four.', catches: ['Takes each bead as soon as it fits'] },
    { name: 'Doubles', in: { first: 'aabba', second: 'abab' }, breaks: 'Using a bead twice. The second string has two of a colour in a different order than the first one.', catches: ['Adds and forgets the other lamps'] },
    { name: 'From the 65th to the first', size: 65, make: () => ({ first: `b${'a'.repeat(63)}c`, second: 'cb' }), want: () => 1, breaks: 'Losing the carry. It has to run from the first bead to the 65th, over the border between two numbers of 64 bits.', catches: ['Loses the carry between two numbers'] },
    { name: 'Largest size, hardly an equal pair', size: 50000, make: (r, n) => ({ first: r.list(n, (i) => (i % 500 ? r.pick([...'abcdefg']) : 'z')).join(''), second: r.list(n, (i) => (i % 250 ? r.pick([...'hijklmn']) : 'z')).join('') }), want: () => 100, breaks: 'Filling the whole table. Only one colour is on both strings, and nearly all of the 2,500 million cells just copy a neighbour.', catches: ['row-by-row'] },
    { name: 'Largest size, one colour', size: 50000, make: 'worst', want: ({ first }) => first.length, breaks: 'Going through all equal pairs. With a single colour there are 2,500 million of them.', catches: ['row-by-row', 'equal-pairs'] },
    { name: 'Largest size, two halves', size: 50000, make: (r, n) => ({ first: 'a'.repeat(n / 2) + 'b'.repeat(n / 2), second: 'b'.repeat(n / 2) + 'a'.repeat(n / 2) }), want: () => 25000, breaks: 'Counting colours. Both strings have 25,000 beads of each colour, but only one of the two halves can stay.', catches: ['row-by-row', 'equal-pairs', 'Counts common beads without their order'] },
    { name: 'Largest size, by chance', size: 50000, make: 'random', breaks: 'Any loss of a carry. There are thousands of blocks, and many of them reach over the border between two numbers.', catches: ['row-by-row', 'equal-pairs', 'Loses the carry between two numbers', 'Takes each bead as soon as it fits'] },
  ],
  random: (r, n) => (n ? { first: r.word(n, 'abcdefghijklmnopqrstuvwxyz'), second: r.word(n, 'abcdefghijklmnopqrstuvwxyz') } : { first: r.word(r.int(0, 8), 'abc'), second: r.word(r.int(0, 7), 'abc') }),
  worst: (n) => ({ first: 'a'.repeat(n), second: 'a'.repeat(n) }),

  approaches: [
    {
      id: 'row-by-row',
      name: 'The usual table, row by row',
      time: 'O(n · m)', space: 'O(m)', growth: false,
      cost: 'n and m are the numbers of beads. One comparison for each pair of beads: 2,500 million cells for two full strings. Two rows are enough, so memory is no trouble.',
      idea: [
        'Row i belongs to the first i beads of the second string, column j to the first j beads of the first one. The cell holds the longest chain these two beginnings have in common.',
        'If the two last beads have the same colour, they can both stay: take the cell on the upper left and add 1. Otherwise one of them is of no use, and the larger of the cells above and on the left counts.',
      ],
      right: 'Look at the two last beads. If their colours differ, they cannot both be the end of the chain, so one of them can be taken off without loss. If the colours are the same, there is always a best chain that ends with this pair: a chain that uses only one of the two could use the pair in its place.',
      use: 'For up to a few thousand beads. It is short, and the chain itself can be read off if all rows are kept.',
      views: { table: { type: 'grid', label: 'first across, second down' } },
      *steps({ first, second }) {
        const m = first.length, rows = [Array(m + 1).fill(0), ...[...second].map(() => Array(m + 1).fill(''))]
        const draw = (at, say, tone = {}) => ({ at, say, table: { rows, top: ['', ...first], left: ['', ...second], tone } })
        yield draw('begin', 'Row 0: without beads of the second string no chain is possible. Places are counted from 0.', { kept: rows[0].map((_, j) => [0, j]) })
        for (let i = 1; i <= second.length; i++) {
          rows[i] = rowAfter(rows[i - 1], first, second[i - 1])
          const hits = upTo(m).filter((j) => first[j] === second[i - 1])
          yield draw(['row', ...(hits.length ? ['equal'] : []), ...(hits.length < m ? ['other'] : [])], hits.length ? `Bead ${second[i - 1]}: equal at ${places(hits)}, so add 1 to the cell on the upper left. Elsewhere the larger neighbour counts. The row ends with ${rows[i][m]}.` : `Bead ${second[i - 1]}: this colour is not on the first string. The row is the same as the one above.`, { good: hits.map((j) => [i, j + 1]), pair: hits.map((j) => [i - 1, j]) })
        }
        yield draw('end', `The last cell holds the answer: ${beads(rows.at(-1)[m])}.`, { good: [[second.length, m]] })
        return rows.at(-1)[m]
      },
      code: {
        python: `
def longest_equal_chain(first, second):
    above = [0] * (len(first) + 1)                         #@ begin
    for bead in second:
        row = [0]                                          #@ row
        for j, other in enumerate(first):
            if other == bead:
                row.append(above[j] + 1)                   #@ equal
            else:
                row.append(max(above[j + 1], row[j]))      #@ other
        above = row
    return above[-1]                                       #@ end
`,
        js: `
function longestEqualChain(first, second) {
  const m = first.length;
  let above = new Array(m + 1).fill(0);                    //@ begin
  for (const bead of second) {
    const row = [0];                                       //@ row
    for (let j = 0; j < m; j++) {
      if (first[j] === bead) {
        row.push(above[j] + 1);                            //@ equal
      } else {
        row.push(Math.max(above[j + 1], row[j]));          //@ other
      }
    }
    above = row;
  }
  return above[m];                                         //@ end
}
`,
        java: `
class Solution {
  static int longestEqualChain(String first, String second) {
    int m = first.length();
    int[] above = new int[m + 1];                          //@ begin
    for (char bead : second.toCharArray()) {
      int[] row = new int[m + 1];                          //@ row
      for (int j = 0; j < m; j++) {
        if (first.charAt(j) == bead) {
          row[j + 1] = above[j] + 1;                       //@ equal
        } else {
          row[j + 1] = Math.max(above[j + 1], row[j]);     //@ other
        }
      }
      above = row;
    }
    return above[m];                                       //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

int longestEqualChain(string first, string second) {
  int m = first.size();
  vector<int> above(m + 1, 0);                             //@ begin
  for (char bead : second) {
    vector<int> row(m + 1, 0);                             //@ row
    for (int j = 0; j < m; j++) {
      if (first[j] == bead) {
        row[j + 1] = above[j] + 1;                         //@ equal
      } else {
        row[j + 1] = max(above[j + 1], row[j]);            //@ other
      }
    }
    above = row;
  }
  return above[m];                                         //@ end
}
`,
      },
    },
    {
      id: 'equal-pairs',
      name: 'Look at equal pairs only',
      time: 'O(m + r · log n)', space: 'O(m)', growth: false,
      cost: 'r is the number of pairs with the same colour, one bead from each string. With 26 colours by chance these are about 96 million, with a single colour 2,500 million.',
      idea: [
        'For each length of a chain remember the earliest place in the first string where such a chain can end. A chain that ends early leaves more beads for later.',
        'Take the beads of the second string one by one and go to all places with the same colour in the first string, from right to left. Each place becomes the new end for the first length whose end is not further left. If there is none, the longest chain grows by one.',
        'The ends are always sorted, so a binary search finds the right length.',
      ],
      right: 'A bead at some place can follow each chain that ends further left. The longest of these has one bead less than the first length whose end is not further left, so exactly this length gets an end that is at least as good. Going from right to left makes sure that a bead of the second string is not used twice: a place can only follow ends that are older than this bead.',
      use: 'When equal pairs are rare: many colours, or two files compared line by line. With few colours it is slower than the table.',
      views: { first: { type: 'row', label: 'first string' }, ends: { type: 'row', label: 'ends: earliest end for length 1, 2, 3 …', index: false } },
      *steps({ first, second }) {
        const ends = []
        const draw = (at, say, vars = {}, mine = {}, tone = {}) => ({ at, say, vars, first: { cells: first, tone: mine }, ends: { cells: ends, tone } })
        yield draw('begin', 'For each colour the places on the first string are known, counted from 0. No chain has been found yet.')
        for (const bead of second) {
          const at = upTo(first.length).filter((j) => first[j] === bead).reverse()
          if (!at.length) yield draw('bead', `Bead ${bead}: this colour is not on the first string.`, { bead })
          for (const place of at) {
            const found = ends.findIndex((x) => x >= place), length = found < 0 ? ends.length : found, old = ends[length]
            ends[length] = place
            yield draw([...(place === at[0] ? ['bead'] : []), 'search', found < 0 ? 'longer' : 'earlier'], found < 0 ? `Bead ${bead} at place ${place}: it lies behind all ends. So there is a chain of ${length + 1} now.` : old === place ? `Bead ${bead} at place ${place}: a chain of ${length + 1} ends there already. Nothing changes.` : `Bead ${bead} at place ${place}: a chain of ${length + 1} can end here and not only at place ${old}.`, { bead, place }, { now: [place], good: ends.filter((x) => x !== place) }, { good: [length] })
          }
        }
        yield draw('end', ends.length ? `There are ends for ${ends.length === 1 ? 'one length' : `${ends.length} lengths`}, so ${beads(ends.length)} can stay.` : 'No chain was found: 0 beads.', {}, {}, { good: upTo(ends.length) })
        return ends.length
      },
      code: {
        python: `
from bisect import bisect_left


def longest_equal_chain(first, second):
    places = {}
    for j in range(len(first) - 1, -1, -1):
        places.setdefault(first[j], []).append(j)
    ends = []                                              #@ begin
    for bead in second:
        for place in places.get(bead, []):                 #@ bead
            length = bisect_left(ends, place)              #@ search
            if length == len(ends):
                ends.append(place)                         #@ longer
            else:
                ends[length] = place                       #@ earlier
    return len(ends)                                       #@ end
`,
        js: `
function longestEqualChain(first, second) {
  const places = {};
  for (let j = first.length - 1; j >= 0; j--) (places[first[j]] ??= []).push(j);
  const ends = [];                                         //@ begin
  for (const bead of second) {
    for (const place of places[bead] ?? []) {              //@ bead
      let low = 0, high = ends.length;
      while (low < high) {                                 //@ search
        const middle = (low + high) >> 1;
        if (ends[middle] < place) low = middle + 1; else high = middle;
      }
      if (low === ends.length) {
        ends.push(place);                                  //@ longer
      } else {
        ends[low] = place;                                 //@ earlier
      }
    }
  }
  return ends.length;                                      //@ end
}
`,
        java: `
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

class Solution {
  static int longestEqualChain(String first, String second) {
    List<List<Integer>> places = new ArrayList<>();
    for (int c = 0; c < 26; c++) places.add(new ArrayList<>());
    for (int j = first.length() - 1; j >= 0; j--) places.get(first.charAt(j) - 'a').add(j);
    int[] ends = new int[first.length() + 1];
    int length = 0;                                        //@ begin
    for (char bead : second.toCharArray()) {
      for (int place : places.get(bead - 'a')) {           //@ bead
        int at = Arrays.binarySearch(ends, 0, length, place);   //@ search
        if (at < 0) at = -at - 1;
        if (at == length) {
          ends[length++] = place;                          //@ longer
        } else {
          ends[at] = place;                                //@ earlier
        }
      }
    }
    return length;                                         //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

int longestEqualChain(string first, string second) {
  vector<vector<int>> places(26);
  for (int j = (int)first.size() - 1; j >= 0; j--) places[first[j] - 'a'].push_back(j);
  vector<int> ends;                                        //@ begin
  for (char bead : second) {
    for (int place : places[bead - 'a']) {                 //@ bead
      auto at = lower_bound(ends.begin(), ends.end(), place);   //@ search
      if (at == ends.end()) {
        ends.push_back(place);                             //@ longer
      } else {
        *at = place;                                       //@ earlier
      }
    }
  }
  return ends.size();                                      //@ end
}
`,
      },
    },
    {
      id: 'row-of-lamps',
      name: 'A whole row in one addition',
      time: 'O(n · m / 32)', space: 'O(m)', growth: false,
      cost: 'For each bead of the second string a few operations for every 30 columns in JavaScript, or for every 62 in Java and C++. That makes at most 83 million small steps. Python takes the whole row as one long number.',
      idea: [
        'From column to column a row stays the same or goes up by 1. So one lamp per column says it all: dark where the row goes up, lit where it stays. The number of dark lamps is the length of the chain.',
        'For the next bead, mark all columns of its colour. Look at a block: a run of lit lamps and the dark one that ends it. If there are marks among the lit ones, the first of them becomes dark and the old dark one lights up. So the step moves to the left.',
        'An addition does this for all blocks at once. Add the marked lit lamps to the row: from the first mark a carry runs up to the dark lamp and lights it. What it put out by mistake on its way is switched on again from the old row.',
      ],
      right: 'The dark lamps are the earliest ends for length 1, 2, 3 and so on. A new bead can replace an end only by a place behind the end before it, and the first such place is the best: it is the first mark in the block. The carry begins at this mark and stops at the next dark lamp, so blocks do not disturb each other. Behind the last dark lamp the carry runs out at the end, and there a new dark lamp remains: the chain has grown.',
      use: 'For long texts, when only the length is asked. The same trick with one bit for each column works for many tables whose neighbours differ by little.',
      views: {
        first: { type: 'row', label: 'first string' },
        lamps: { type: 'row', label: 'lamps: 0 is dark, the chain gets longer', index: false },
        row: { type: 'row', label: 'the same as a row of the table', index: false },
      },
      *steps({ first, second }) {
        const m = first.length
        let row = Array(m + 1).fill(0), count = 0
        const draw = (at, say, vars = {}, mine = {}, tone = {}) => ({ at, say, vars, first: { cells: first, tone: mine }, lamps: { cells: lampsOf(row), tone }, row: { cells: row.slice(1), tone: { kept: stepsIn(row) } } })
        yield draw('begin', m ? 'All lamps are lit: without a bead of the second string the row stays at 0. Places are counted from 0.' : 'The first string is bare, so there is not a single lamp.', { dark: 0 })
        for (const bead of second) {
          const match = upTo(m).filter((j) => first[j] === bead), old = stepsIn(row), lit = match.filter((j) => !old.includes(j))
          yield draw('marks', !match.length ? `Bead ${bead}: no column has this colour.` : lit.length ? `Bead ${bead}: its colour is at ${places(match)}. ${lit.length < match.length ? `Of these only ${spoken(lit)} ${lit.length > 1 ? 'are' : 'is'} lit.` : 'Mark the lamps there.'}` : `Bead ${bead}: its colour is at ${places(match)}, where the lamp is dark already.`, { bead, dark: count }, { now: match }, { now: lit, kept: old })
          row = rowAfter(row, first, bead)
          const now = stepsIn(row), fresh = now.filter((j) => !old.includes(j)), gone = old.filter((j) => !now.includes(j))
          count = now.length
          const moves = fresh.map((j) => [j, gone.find((x) => x > j)]), [from, to] = moves[0] ?? []
          const told = moves.length > 1 ? `Carries run ${spoken(moves.map(([a, b]) => (b === undefined ? `from ${a} out at the end` : `from ${a} to ${b}`)))}. Where one starts it is dark now, where it arrives it is lit.` : to === undefined ? `The carry runs from place ${from} out at the end. So place ${from} is dark, one more than before.` : `The carry runs from place ${from} to the dark lamp at ${to} and lights it. Place ${from} is dark now: the step has moved to the left.`
          yield draw('add', fresh.length ? told : 'Nothing is added, and the row stays as it is.', { bead, dark: count }, {}, { good: fresh, pair: gone, kept: now.filter((j) => old.includes(j)) })
        }
        yield draw('end', `${count === 1 ? '1 lamp is' : `${count} lamps are`} dark, so ${beads(count)} can stay.`, { dark: count }, {}, { good: stepsIn(row) })
        return count
      },
      code: {
        python: `
def longest_equal_chain(first, second):
    marks = {}
    for j, bead in enumerate(first):
        marks[bead] = marks.get(bead, 0) | (1 << j)
    full = (1 << len(first)) - 1
    lamps = full                                           #@ begin
    for bead in second:
        match = marks.get(bead, 0)
        hit = lamps & match                                #@ marks
        lamps = ((lamps + hit) | (lamps - hit)) & full     #@ add
    return len(first) - bin(lamps).count("1")              #@ end
`,
        js: `
function longestEqualChain(first, second) {
  const WIDTH = 30, FULL = 2 ** WIDTH - 1;
  const size = Math.floor(first.length / WIDTH) + 1;
  const marks = Array.from({ length: 26 }, () => new Int32Array(size));
  for (let j = 0; j < first.length; j++) {
    marks[first.charCodeAt(j) - 97][Math.floor(j / WIDTH)] |= 1 << (j % WIDTH);
  }
  const lamps = new Int32Array(size).fill(FULL);           //@ begin
  for (let i = 0; i < second.length; i++) {
    const match = marks[second.charCodeAt(i) - 97];
    let carry = 0;
    for (let w = 0; w < size; w++) {
      const hit = lamps[w] & match[w];                     //@ marks
      const sum = lamps[w] + hit + carry;
      carry = sum >>> WIDTH;
      lamps[w] = (sum & FULL) | (lamps[w] - hit);          //@ add
    }
  }
  let dark = 0;
  for (const part of lamps) {
    for (let rest = FULL - part; rest > 0; rest &= rest - 1) dark++;
  }
  return dark;                                             //@ end
}
`,
        java: `
class Solution {
  static int longestEqualChain(String first, String second) {
    final int WIDTH = 62;
    final long FULL = (1L << WIDTH) - 1;
    int size = first.length() / WIDTH + 1;
    long[][] marks = new long[26][size];
    for (int j = 0; j < first.length(); j++) {
      marks[first.charAt(j) - 'a'][j / WIDTH] |= 1L << (j % WIDTH);
    }
    long[] lamps = new long[size];
    java.util.Arrays.fill(lamps, FULL);                    //@ begin
    for (char bead : second.toCharArray()) {
      long[] match = marks[bead - 'a'];
      long carry = 0;
      for (int w = 0; w < size; w++) {
        long hit = lamps[w] & match[w];                    //@ marks
        long sum = lamps[w] + hit + carry;
        carry = sum >>> WIDTH;
        lamps[w] = (sum & FULL) | (lamps[w] - hit);        //@ add
      }
    }
    int dark = 0;
    for (long part : lamps) dark += WIDTH - Long.bitCount(part);
    return dark;                                           //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

int longestEqualChain(string first, string second) {
  const int WIDTH = 62;
  const long long FULL = (1LL << WIDTH) - 1;
  int size = first.size() / WIDTH + 1;
  vector<vector<long long>> marks(26, vector<long long>(size, 0));
  for (int j = 0; j < (int)first.size(); j++) {
    marks[first[j] - 'a'][j / WIDTH] |= 1LL << (j % WIDTH);
  }
  vector<long long> lamps(size, FULL);                     //@ begin
  for (char bead : second) {
    const vector<long long>& match = marks[bead - 'a'];
    long long carry = 0;
    for (int w = 0; w < size; w++) {
      long long hit = lamps[w] & match[w];                 //@ marks
      long long sum = lamps[w] + hit + carry;
      carry = sum >> WIDTH;
      lamps[w] = (sum & FULL) | (lamps[w] - hit);          //@ add
    }
  }
  int dark = 0;
  for (long long part : lamps) dark += WIDTH - __builtin_popcountll(part);
  return dark;                                             //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes each bead as soon as it fits',
      js: `
function longestEqualChain(first, second) {
  let from = 0, kept = 0;
  for (const bead of second) {
    const at = first.indexOf(bead, from);
    if (at >= 0) { kept++; from = at + 1; }
  }
  return kept;
}
`,
    },
    {
      name: 'Counts common beads without their order',
      js: `
function longestEqualChain(first, second) {
  const count = {};
  for (const bead of first) count[bead] = (count[bead] ?? 0) + 1;
  let kept = 0;
  for (const bead of second) if (count[bead] > 0) { count[bead]--; kept++; }
  return kept;
}
`,
    },
    {
      name: 'Wants them side by side',
      js: `
function longestEqualChain(first, second) {
  let best = 0;
  for (let from = 0; from < second.length; from++) {
    while (from + best < second.length && first.includes(second.slice(from, from + best + 1))) best++;
  }
  return best;
}
`,
    },
    {
      name: 'Loses the carry between two numbers',
      js: `
function longestEqualChain(first, second) {
  const size = Math.floor(first.length / 30) + 1, FULL = 2 ** 30 - 1;
  const marks = Array.from({ length: 26 }, () => new Int32Array(size));
  for (let j = 0; j < first.length; j++) marks[first.charCodeAt(j) - 97][Math.floor(j / 30)] |= 1 << (j % 30);
  const lamps = new Int32Array(size).fill(FULL);
  for (let i = 0; i < second.length; i++) {
    const match = marks[second.charCodeAt(i) - 97];
    for (let w = 0; w < size; w++) {
      const hit = lamps[w] & match[w];
      lamps[w] = ((lamps[w] + hit) & FULL) | (lamps[w] - hit);
    }
  }
  let dark = 0;
  for (const part of lamps) for (let rest = FULL - part; rest > 0; rest &= rest - 1) dark++;
  return dark;
}
`,
    },
    {
      name: 'Adds and forgets the other lamps',
      js: `
function longestEqualChain(first, second) {
  const size = Math.floor(first.length / 30) + 1, FULL = 2 ** 30 - 1;
  const marks = Array.from({ length: 26 }, () => new Int32Array(size));
  for (let j = 0; j < first.length; j++) marks[first.charCodeAt(j) - 97][Math.floor(j / 30)] |= 1 << (j % 30);
  const lamps = new Int32Array(size).fill(FULL);
  for (let i = 0; i < second.length; i++) {
    const match = marks[second.charCodeAt(i) - 97];
    let carry = 0;
    for (let w = 0; w < size; w++) {
      const sum = lamps[w] + (lamps[w] & match[w]) + carry;
      carry = sum >>> 30;
      lamps[w] = sum & FULL;
    }
  }
  let dark = 0;
  for (let j = 0; j < first.length; j++) if (!((lamps[Math.floor(j / 30)] >> (j % 30)) & 1)) dark++;
  return dark;
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking each bead as soon as it fits', text: 'A bead that fits only at the far end blocks everything in front of it. Whether it pays to leave it off shows much later, so all lengths have to be kept in view.', wrong: 'Takes each bead as soon as it fits', shows: { first: 'bcdea', second: 'abcde' } },
    { title: 'Forgetting to switch lamps on again', text: 'The carry puts out every lamp on its way, and only the first one should stay dark. Combine the sum with the old lamps that were not marked, and the others are lit again.', wrong: 'Adds and forgets the other lamps', shows: { first: 'aabba', second: 'abab' } },
    { title: 'A carry that gets lost', text: 'A row of 50,000 lamps needs many numbers. If a block reaches over the border of two numbers, the carry has to go along, or a step stays where it was and a new one appears in addition. Short examples never show it.' },
    { title: 'Using all bits of a number', text: 'With 64 lamps in 64 bits the carry falls out at the top and you do not see it. With two bits left free, lamps plus marks plus carry always fit, and the carry can be read off with a shift.' },
    { title: 'Looking for a piece in one stretch', text: 'The beads that stay need not have been neighbours. Searching for a common piece without gaps answers a different question.', wrong: 'Wants them side by side', shows: { first: 'axbxcx', second: 'yaybyc' } },
  ],
  questions: [
    { q: 'Why do two neighbours in a row differ by 0 or 1 only?', a: 'One more bead on the first string can make the chain longer by this bead at most. And it can never make it shorter, because the new bead may be taken off.' },
    { q: 'Can I get the chain itself and not only its length?', a: 'Keep the lamps of all rows. For two full strings that is 50,000 rows of 50,000 bits, about 300 MB. With less memory it works by halving: find the best place to cut the first string for the middle of the second, then solve both parts.' },
    { q: 'Why is Python so quick here without any loop over the columns?', a: 'Its whole numbers can be as long as you like. One addition of two numbers with 50,000 bits runs inside Python in a fraction of a thousandth of a second, and the carry is taken care of.' },
    { q: 'When are equal pairs the better way?', a: 'When there are few of them. If you compare two files line by line, most lines occur only once. Then there are hardly more pairs than lines, and no row of lamps is needed.' },
    { q: 'Does the same trick work for the fewest edits between two words?', a: 'Yes, but neighbours may differ by 1 less, by the same or by 1 more there. So two rows of lamps are needed, one for up and one for down, and the rules for them are longer.' },
  ],
  related: ['longest-common-subsequence', 'are-two-long-texts-only-k-edits-apart', 'ones-for-all-numbers-up-to-n', 'fewest-edits-between-two-words'],
}
