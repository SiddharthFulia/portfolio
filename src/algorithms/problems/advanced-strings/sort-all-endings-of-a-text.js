const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
// How many letters two endings have in common
const common = (text, a, b) => { let k = 0; while (Math.max(a, b) + k < text.length && text[a + k] === text[b + k]) k++; return k }
// The endings as rows of a grid, one letter in each cell
const lines = (text, order) => order.map((i) => [...text.slice(i).padEnd(text.length)].map((x) => (x === ' ' ? '' : x)))
// Numbers of the groups when endings are compared by their first `size` letters
function groupsBy(text, size) {
  const heads = range(0, text.length).map((i) => text.slice(i, i + size)), sorted = [...new Set(heads)].sort()
  return heads.map((x) => sorted.indexOf(x) + 1)
}

export default {
  rank: 223,
  title: 'Sort all endings of a text',
  known: ['suffix array', 'prefix doubling'],
  also: ['sort all suffixes', 'lexicographic order of suffixes', 'suffix sorting'],
  level: 'hard',
  sections: ['sorting'],
  tags: ['suffix array', 'sorting', 'counting'],
  topics: ['sorting'],
  about: 'List the starting places of all endings of a text in dictionary order.',

  task: [
    'Cut a text at any place and keep what comes from there on: that is an ending. “papaya” has six of them, from “papaya” itself down to the last “a”. If they stand in dictionary order, a word can be looked up in the text as in a dictionary.',
    'You get a `text`. Return the starting places of all its endings, sorted so that the endings are in dictionary order. If one ending is the beginning of another one, the shorter comes first, just as “sun” stands before “sunday”.',
  ],
  call: {
    name: 'sortEndings',
    takes: { text: { type: 'string', label: 'Text', least: 1, upTo: 20000, most: 7, letters: 'a-z', lettersSay: 'only small letters from a to z' } },
    gives: 'int[]',
  },
  examples: [
    { in: { text: 'papaya' }, out: [5, 1, 3, 0, 2, 4], why: 'The order is “a”, “apaya”, “aya”, “papaya”, “paya”, “ya”. They start at 5, 1, 3, 0, 2 and 4.' },
    { in: { text: 'eee' }, out: [2, 1, 0], why: 'Each ending is the beginning of the next longer one, so the shortest comes first.' },
    { in: { text: 'pepper' }, out: [1, 4, 0, 3, 2, 5], why: 'The order is “epper”, “er”, “pepper”, “per”, “pper”, “r”. Between “epper” and “er” the second letter decides.' },
  ],
  limits: [
    { is: '1 to 20,000 letters', so: 'All endings together have up to 200 million letters. They should not be copied, and comparing two of them can take 20,000 steps.' },
  ],
  hints: [
    'Sorting needs a comparison. What does it cost here if the text consists of many equal letters?',
    'Suppose you know the order of all endings by their first letter only. What is still missing to get the order by the first two letters?',
    'The second letter of the ending at place i is the first letter of the ending at place i + 1, and that one has a rank already. How does it go on from two letters to four?',
  ],
  asks: {
    views: { text: { type: 'row', label: 'text' }, sorted: { type: 'grid', label: 'endings in dictionary order' } },
    *steps({ text }) {
      const order = [5, 1, 3, 0, 2, 4]
      const grid = (list, tone = {}) => ({ rows: lines(text, list), left: list.map(String), tone })
      const blank = (n) => ({ rows: Array(6).fill(Array(6).fill('')).map((row, r) => (r < n ? lines(text, order)[r] : row)), left: order.map((x, r) => (r < n ? String(x) : '')) })
      yield { say: 'You get a text. An ending goes from some place to the end, so “papaya” has six of them.', text: { cells: text }, sorted: grid(range(0, 6)) }
      yield { say: 'Three of them begin with a. “a” from place 5 is the shortest and the beginning of the others, so it comes first.', text: { cells: text, tone: { good: [5], pair: [1, 3] } }, sorted: { ...blank(1), tone: { good: [[0, 0]] } } }
      yield { say: '“apaya” and “aya” both go on. Their second letters decide, and p comes before y.', text: { cells: text, tone: { pair: [1, 2, 3, 4] } }, sorted: { ...blank(3), tone: { pair: [[1, 1], [2, 1]] } } }
      yield { say: 'A piece from the middle, such as “pay”, is no ending. It does not take part.', text: { cells: text, tone: { bad: [2, 3, 4] } }, sorted: { ...blank(3), tone: {} } }
      yield { say: 'Asked for are not the endings but the places where they start, in this order: 5, 1, 3, 0, 2, 4.', text: { cells: text, tone: {} }, sorted: grid(order, {}) }
    },
  },
  hidden: [
    { name: 'One letter', in: { text: 'q' }, breaks: 'Code that takes it for granted that there is more than one. Here there is just one.' },
    { name: 'Two letters in order', in: { text: 'no' }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'All letters equal', in: { text: 'aaaaaaa' }, breaks: 'Code that goes on reading at the start when the text is over.', catches: ['Puts the longer ending first when one begins with the other', 'Compares only the first two letters', 'Goes on reading at the start when the text is over'] },
    { name: 'All letters different, falling', in: { text: 'zigfed' }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'A piece again and again', in: { text: 'abababa' }, breaks: 'Code that returns the rank of each place instead of the order.', catches: ['Puts the longer ending first when one begins with the other', 'Compares only the first two letters', 'Returns the rank of each place instead of the order'] },
    { name: 'The first two letters are not enough', in: { text: 'tatatar' }, breaks: 'Code that compares only the first two letters.', catches: ['Compares only the first two letters', 'Returns the rank of each place instead of the order'] },
    { name: 'Equal for five letters', in: { text: 'seasideseasick' }, breaks: 'Code that returns the rank of each place instead of the order, or that compares only the first two letters.', catches: ['Compares only the first two letters', 'Returns the rank of each place instead of the order'] },
    { name: 'The longest one comes first', in: { text: 'aaaab' }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'The last letter is the smallest', in: { text: 'bbbba' }, breaks: 'Code that compares only the first two letters.', catches: ['Compares only the first two letters'] },
    { name: 'Random, size 20,000', size: 20000, make: 'random', breaks: 'Code that puts the longer ending first when one begins with the other.', catches: ['Puts the longer ending first when one begins with the other', 'Compares only the first two letters', 'Returns the rank of each place instead of the order'] },
    { name: 'Hardest, size 20,000', size: 20000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Sort by comparing letter by letter” runs out of time here in some languages.', catches: ['compare-the-endings: python, cpp', 'Puts the longer ending first when one begins with the other', 'Compares only the first two letters', 'Goes on reading at the start when the text is over'] },
  ],
  random(r, n = r.int(1, 7)) {
    const piece = r.word(r.int(1, n > 20 ? 30 : 3), n > 20 ? 'abcd' : 'abc')
    let text = ''
    while (text.length < n) text += r.chance(0.7) ? piece : r.word(r.int(1, 3), 'abcdr')
    return { text: text.slice(0, n) }
  },
  worst: (n) => ({ text: 'a'.repeat(n) }),

  approaches: [
    {
      id: 'compare-the-endings',
      name: 'Sort by comparing letter by letter',
      time: 'O(n² log n)', space: 'O(n)',
      cost: 'Sorting takes about n log n comparisons, and each one can run over up to n equal letters. Only the starting places are stored, not the endings.',
      idea: [
        'Write down all starting places and sort them. To compare two places, read the text from both at the same time until two letters differ. The smaller letter wins.',
        'If one of them reaches the end of the text first, everything up to there was equal. Then it is the shorter one and comes first.',
      ],
      right: 'That is how words are put in order in a dictionary: the first letter that differs decides, and if there is none, the shorter word comes first. Any sorting method that gets this comparison gives the right order.',
      use: 'For ordinary text up to some ten thousand letters. There two endings differ after a few letters, and this is fast.',
      views: { sorted: { type: 'grid', label: 'endings sorted so far' }, next: { type: 'row', label: 'the ending to be put in', index: false } },
      *steps({ text }) {
        const n = text.length, order = []
        const grid = (tone = {}) => ({ rows: [...lines(text, order), ...Array(n - order.length).fill(Array(n).fill(''))], left: [...order.map(String), ...Array(n - order.length).fill('')], tone })
        yield { at: 'begin', say: 'Wanted is the order of all endings. Put them into a sorted list one by one, comparing letter by letter.', vars: {}, sorted: grid(), next: { cells: text } }
        for (let i = 0; i < n; i++) {
          let at = order.length, last
          while (at > 0) {
            const j = order[at - 1], k = common(text, i, j)
            // The ending from i is the shorter one of the two
            if (i + k < n && text[i + k] > text[j + k]) { last = [at - 1, k]; break }
            at--
          }
          const above = at > 0 ? order[at - 1] : null, below = at < order.length ? order[at] : null
          order.splice(at, 0, i)
          const tone = { good: range(0, n - i).map((c) => [at, c]) }
          let why = 'It is the first one.'
          if (below !== null) { const k = common(text, i, below); tone.pair = range(0, k + 1).filter((c) => below + c < n).map((c) => [at + 1, c]); why = i + k === n ? `It is the beginning of “${text.slice(below)}”, so it stands before that.` : `Before “${text.slice(below)}”: ${k ? `${k === 1 ? 'one letter is' : `${k} letters are`} equal, then ` : ''}${text[i + k]} is smaller than ${text[below + k]}.` }
          else if (above !== null) { const k = last[1]; tone.pair = range(0, k + 1).map((c) => [at - 1, c]); why = `Behind “${text.slice(above)}”: ${k ? `${k === 1 ? 'one letter is' : `${k} letters are`} equal, then ` : ''}${text[i + k]} is larger than ${text[above + k]}.` }
          yield { at: 'compare', say: `“${text.slice(i)}” from place ${i}. ${why}`, vars: { i }, sorted: grid(tone), next: { cells: text.slice(i), shift: i, tone: { good: range(0, n - i) } } }
        }
        yield { at: 'end', say: `All endings are in order. Their starting places are ${order.join(', ')}.`, vars: {}, sorted: grid(), next: { cells: [], shift: 0, tone: {} } }
        return order
      },
      code: {
        python: `
from functools import cmp_to_key


def sort_endings(text):
    n = len(text)

    def compare(a, b):
        while a < n and b < n and text[a] == text[b]:     #@ compare
            a += 1
            b += 1
        if a == n or b == n:                              #@ compare
            return b - a                                  #@ compare
        return ord(text[a]) - ord(text[b])                #@ compare

    order = list(range(n))                                #@ begin
    order.sort(key=cmp_to_key(compare))
    return order                                          #@ end
`,
        js: `
function sortEndings(text) {
  const n = text.length;

  function compare(a, b) {
    while (a < n && b < n && text[a] === text[b]) {       //@ compare
      a++;
      b++;
    }
    if (a === n || b === n) return b - a;                 //@ compare
    return text.charCodeAt(a) - text.charCodeAt(b);       //@ compare
  }

  const order = Array.from({ length: n }, (_, i) => i);   //@ begin
  order.sort(compare);
  return order;                                           //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int compare(String text, int a, int b) {
    int n = text.length();
    while (a < n && b < n && text.charAt(a) == text.charAt(b)) {   //@ compare
      a++;
      b++;
    }
    if (a == n || b == n) return b - a;                   //@ compare
    return text.charAt(a) - text.charAt(b);               //@ compare
  }

  static int[] sortEndings(String text) {
    Integer[] order = new Integer[text.length()];         //@ begin
    for (int i = 0; i < order.length; i++) order[i] = i;
    Arrays.sort(order, (a, b) -> compare(text, a, b));
    return Arrays.stream(order).mapToInt(i -> i).toArray();   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <string>
#include <vector>
using namespace std;

vector<int> sortEndings(const string& text) {
  int n = text.size();
  auto compare = [&](int a, int b) {
    while (a < n && b < n && text[a] == text[b]) {        //@ compare
      a++;
      b++;
    }
    if (a == n || b == n) return a > b;                   //@ compare
    return text[a] < text[b];                             //@ compare
  };

  vector<int> order(n);                                   //@ begin
  iota(order.begin(), order.end(), 0);
  sort(order.begin(), order.end(), compare);
  return order;                                           //@ end
}
`,
      },
    },
    {
      id: 'ranks-that-double',
      name: 'Ranks for 1, 2, 4, 8 letters',
      time: 'O(n log² n)', space: 'O(n)',
      cost: 'The compared length doubles each time, so there are at most about log n rounds. Each one sorts n places, and a comparison looks at two numbers instead of many letters.',
      idea: [
        'Sort the endings by their first letter only and number the groups: that is the rank of each place. Endings with the same first letter have the same rank for now.',
        'Now look at two letters. The second letter of the ending at i is the first one of the ending at i + 1, and its rank is known. So the pair (rank of i, rank of i + 1) says everything about two letters. Sort by these pairs and number the groups anew.',
        'The next round uses the ranks for two letters and gets the order for four: (rank of i, rank of i + 2). Then eight, and so on. If the second place lies behind the end of the text, its rank is 0, smaller than all others.',
        'As soon as all ranks are different, the order is final.',
      ],
      right: 'Of two endings the one that is smaller in the first half of the letters is smaller. Only if this half is equal does the second half decide, and that is the order of pairs. The rank 0 behind the end puts a shorter ending before all that go on. Once every rank occurs only once, no longer comparison can change anything.',
      use: 'The way to write it down in an interview: short, and fast enough for a hundred thousand letters.',
      views: { sorted: { type: 'grid', label: 'endings, sorted by the letters compared so far' }, rank: { type: 'row', label: 'rank of the ending at each place' } },
      *steps({ text }) {
        const n = text.length
        let rank = groupsBy(text, 1), order = range(0, n)
        const grid = (size, tone = {}) => ({ rows: lines(text, order), left: order.map(String), tone: { ...tone, kept: order.flatMap((i, r) => range(0, Math.min(size, n - i)).map((c) => [r, c])) } })
        const pairs = (list) => list.flatMap((r, i) => (list.indexOf(r) !== i || list.lastIndexOf(r) !== i ? [i] : []))
        order.sort((a, b) => rank[a] - rank[b] || a - b)
        const open = () => pairs(rank).length
        yield { at: ['begin', 'sort', 'number'], say: `Wanted is the order of all endings. First by one letter only: ${text[order[0]]} gets rank 1. ${open() ? 'Equal letters get the same rank.' : 'No letter occurs twice.'}`, vars: { size: 0 }, sorted: grid(1), rank: { cells: rank, tone: { pair: pairs(rank) } } }
        for (let size = 1; Math.max(...rank) < n; size *= 2) {
          const second = (i) => (i + size < n ? rank[i + size] : 0), tied = pairs(rank)
          const a = tied[0], b = rank.indexOf(rank[a], a + 1)
          yield { at: 'pair', say: `The endings at ${a} and ${b} both have rank ${rank[a]}. What follows them starts ${size} further on: the ranks there are ${second(a)} and ${second(b)}${b + size >= n ? ', 0 because the text is over' : ''}.`, vars: { size }, sorted: grid(size), rank: { cells: rank, tone: { pair: [a, b], now: [a + size, b + size].filter((i) => i < n) } } }
          const old = rank
          order.sort((x, y) => old[x] - old[y] || (x + size < n ? old[x + size] : 0) - (y + size < n ? old[y + size] : 0) || x - y)
          rank = groupsBy(text, 2 * size)
          const left = pairs(rank).length
          yield { at: ['sort', 'number'], say: `Sort by both ranks: that is the order by ${2 * size} letters, without reading a letter. ${left ? `${left} endings still share a rank, so go on.` : 'All ranks are different now.'}`, vars: { size }, sorted: grid(2 * size), rank: { cells: rank, tone: { good: range(0, n).filter((i) => !pairs(rank).includes(i)), pair: pairs(rank) } } }
        }
        yield { at: 'end', say: `No two endings share a rank, so the order is final: ${order.join(', ')}.`, vars: {}, sorted: grid(0), rank: { cells: rank, tone: { good: range(0, n) } } }
        return order
      },
      code: {
        python: `
def sort_endings(text):
    n = len(text)
    order = list(range(n))
    rank = [ord(letter) for letter in text]               #@ begin
    size = 0
    while True:
        def key(i):
            after = rank[i + size] if i + size < n else 0   #@ pair
            return rank[i], after                         #@ pair

        order.sort(key=key)                               #@ sort
        fresh = [0] * n
        fresh[order[0]] = 1
        for k in range(1, n):
            before, here = order[k - 1], order[k]
            fresh[here] = fresh[before] + (key(before) != key(here))   #@ number
        rank = fresh
        if rank[order[-1]] == n:
            return order                                  #@ end
        size = 2 * size or 1
`,
        js: `
function sortEndings(text) {
  const n = text.length;
  const order = Array.from({ length: n }, (_, i) => i);
  let rank = Array.from(text, (letter) => letter.charCodeAt(0));   //@ begin
  for (let size = 0; ; size = 2 * size || 1) {
    const after = (i) => (i + size < n ? rank[i + size] : 0);   //@ pair
    const compare = (a, b) => rank[a] - rank[b] || after(a) - after(b);   //@ pair
    order.sort(compare);                                  //@ sort

    const fresh = new Array(n).fill(1);
    for (let k = 1; k < n; k++) {
      const more = compare(order[k - 1], order[k]) !== 0 ? 1 : 0;
      fresh[order[k]] = fresh[order[k - 1]] + more;       //@ number
    }
    rank = fresh;
    if (rank[order[n - 1]] === n) return order;           //@ end
  }
}
`,
        java: `
import java.util.*;

class Solution {
  static int compare(int[] rank, int size, int a, int b) {
    if (rank[a] != rank[b]) return rank[a] - rank[b];     //@ pair
    int afterA = a + size < rank.length ? rank[a + size] : 0;   //@ pair
    int afterB = b + size < rank.length ? rank[b + size] : 0;   //@ pair
    return afterA - afterB;
  }

  static int[] sortEndings(String text) {
    int n = text.length();
    Integer[] order = new Integer[n];
    for (int i = 0; i < n; i++) order[i] = i;
    int[] rank = text.chars().toArray();                  //@ begin
    for (int size = 0; ; size = size == 0 ? 1 : 2 * size) {
      int[] old = rank;
      int now = size;
      Arrays.sort(order, (a, b) -> compare(old, now, a, b));   //@ sort

      rank = new int[n];
      rank[order[0]] = 1;
      for (int k = 1; k < n; k++) {
        int more = compare(old, size, order[k - 1], order[k]) != 0 ? 1 : 0;
        rank[order[k]] = rank[order[k - 1]] + more;       //@ number
      }
      if (rank[order[n - 1]] == n) break;
    }
    return Arrays.stream(order).mapToInt(i -> i).toArray();   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <string>
#include <vector>
using namespace std;

vector<int> sortEndings(const string& text) {
  int n = text.size();
  vector<int> order(n);
  iota(order.begin(), order.end(), 0);
  vector<int> rank(text.begin(), text.end());             //@ begin
  for (int size = 0; ; size = size ? 2 * size : 1) {
    auto key = [&](int i) {
      return make_pair(rank[i], i + size < n ? rank[i + size] : 0);   //@ pair
    };
    sort(order.begin(), order.end(), [&](int a, int b) { return key(a) < key(b); });   //@ sort

    vector<int> fresh(n, 1);
    for (int k = 1; k < n; k++) {
      int more = key(order[k - 1]) != key(order[k]);
      fresh[order[k]] = fresh[order[k - 1]] + more;       //@ number
    }
    rank = fresh;
    if (rank[order[n - 1]] == n) return order;            //@ end
  }
}
`,
      },
    },
    {
      id: 'count-instead-of-sorting',
      name: 'The same ranks, counted instead of sorted',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'A round walks over the places a fixed number of times. Nothing is sorted by comparing, only neighbours are compared to number the groups. There are at most about log n rounds.',
      idea: [
        'The pairs of ranks can be put in order without comparing, as cards are sorted into boxes: first by the second number, then by the first, and the second time equal ones have to keep their order.',
        'The order by the second number is there already. It belongs to the ending that starts `size` places further on, and those stand sorted in `order` from the last round. So go through `order` and take each place minus `size`. Before them come the endings that are too short to have a second half.',
        'Then count how many places have each rank, so every rank gets its block of seats. Go through the places in the order of the second number and give each one the next free seat in the block of its rank.',
      ],
      right: 'Inside a block all places have the same first rank, and they sit down in the order of their second rank. The blocks themselves stand in the order of the first rank. So the whole list is in the order of the pairs, just as after sorting them.',
      use: 'For long texts and for libraries. From a million letters on, methods with linear time such as SA-IS are used.',
      views: { second: { type: 'items', label: 'places in the order of what follows' }, seats: { type: 'grid', label: 'one block of seats for each rank' }, rank: { type: 'row', label: 'rank of the ending at each place' } },
      *steps({ text }) {
        const n = text.length
        let rank = groupsBy(text, 1), order = range(0, n).sort((a, b) => rank[a] - rank[b] || a - b)
        const seats = (list, tone = {}) => { const sorted = [...rank].sort((a, b) => a - b); return { rows: [list, range(0, n).map((k) => text.slice(list[k], list[k] === '' ? 0 : n) && list[k] !== '' ? text[list[k]] : '')], left: ['place', 'letter'], top: sorted.map(String), tone } }
        const shared = () => rank.flatMap((r, i) => (rank.indexOf(r) !== i || rank.lastIndexOf(r) !== i ? [i] : []))
        yield { at: ['begin', 'number'], say: `Wanted is the order of all endings. Seat the places by their first letter. Each letter has a block of seats, as many as it occurs.`, vars: { size: 0 }, second: { cells: range(0, n) }, seats: seats(order), rank: { cells: rank, tone: { pair: shared() } } }
        let last = range(0, n)
        for (let size = 1; Math.max(...rank) < n; size *= 2) {
          const short = range(n - size, n).filter((i) => i >= 0), later = order.filter((i) => i >= size).map((i) => i - size), queue = [...short, ...later]
          yield { at: 'second', say: `Order by what comes ${size} further on. ${short.length === 1 ? `Place ${short[0]} has` : `Places ${short.join(', ')} have`} nothing there, so first. The rest is known: the last order, each place minus ${size}.`, vars: { size }, second: { cells: queue, tone: { now: range(0, short.length), pair: range(short.length, n) } }, seats: seats(order), rank: { cells: rank, tone: {} } }
          const sorted = [...rank].sort((a, b) => a - b), free = new Map(), next = Array(n).fill('')
          sorted.forEach((r, k) => { if (!free.has(r)) free.set(r, k) })
          for (const [k, i] of queue.entries()) {
            const seat = free.get(rank[i])
            free.set(rank[i], seat + 1)
            next[seat] = i
            const alone = sorted.indexOf(rank[i]) === sorted.lastIndexOf(rank[i])
            yield { at: 'seat', say: `Place ${i} has rank ${rank[i]}: it takes ${alone ? 'the only seat' : sorted.indexOf(rank[i]) === seat ? 'the first seat' : 'the next free seat'} of this block.`, vars: { size, i }, second: { cells: queue, tone: { gone: range(0, k), now: [k] } }, seats: seats(next, { good: [[0, seat], [1, seat]], pair: range(0, n).filter((c) => sorted[c] === rank[i] && c !== seat).map((c) => [0, c]) }), rank: { cells: rank, tone: { now: [i] } } }
          }
          order = next
          last = queue
          rank = groupsBy(text, 2 * size)
          const left = shared().length
          yield { at: 'number', say: `All sit in the order by ${2 * size} letters. Number the groups anew: ${left ? `${left} endings still share a rank, so go on.` : 'no two endings share a rank.'}`, vars: { size }, second: { cells: queue, tone: { gone: range(0, n) } }, seats: seats(order), rank: { cells: rank, tone: { pair: shared(), good: range(0, n).filter((i) => !shared().includes(i)) } } }
        }
        yield { at: 'end', say: `Every rank occurs once, so the order is final: ${order.join(', ')}.`, vars: {}, second: { cells: last, tone: { gone: range(0, n) } }, seats: seats(order, { good: range(0, n).map((c) => [0, c]) }), rank: { cells: rank, tone: { good: range(0, n) } } }
        return order
      },
      code: {
        python: `
def seat(places, rank, most):
    start = [0] * (most + 2)
    for r in rank:
        start[r + 1] += 1
    for r in range(most + 1):
        start[r + 1] += start[r]
    order = [0] * len(rank)
    for i in places:
        order[start[rank[i]]] = i                         #@ seat
        start[rank[i]] += 1                               #@ seat
    return order


def sort_endings(text):
    n = len(text)
    rank = [ord(letter) for letter in text]
    order = seat(range(n), rank, 255)                     #@ begin
    size = 0
    while True:
        fresh = [0] * n
        fresh[order[0]] = 1
        for k in range(1, n):
            a, b = order[k - 1], order[k]
            same = rank[a] == rank[b]
            if same and size:
                after_a = rank[a + size] if a + size < n else 0
                after_b = rank[b + size] if b + size < n else 0
                same = after_a == after_b
            fresh[b] = fresh[a] + (not same)              #@ number
        rank = fresh
        most = rank[order[-1]]
        if most == n:
            return order                                  #@ end
        size = 2 * size or 1
        places = list(range(n - size, n))                 #@ second
        places += [i - size for i in order if i >= size]  #@ second
        order = seat(places, rank, most)
`,
        js: `
function seat(places, rank, most) {
  const start = new Array(most + 2).fill(0);
  for (const r of rank) start[r + 1]++;
  for (let r = 0; r <= most; r++) start[r + 1] += start[r];
  const order = new Array(rank.length);
  for (const i of places) {
    order[start[rank[i]]] = i;                            //@ seat
    start[rank[i]]++;                                     //@ seat
  }
  return order;
}

function sortEndings(text) {
  const n = text.length;
  let rank = Array.from(text, (letter) => letter.charCodeAt(0));
  let order = seat(rank.keys(), rank, 255);               //@ begin
  for (let size = 0; ; ) {
    const after = (i) => (i + size < n ? rank[i + size] : 0);
    const fresh = new Array(n).fill(1);
    for (let k = 1; k < n; k++) {
      const a = order[k - 1], b = order[k];
      const same = rank[a] === rank[b] && after(a) === after(b);
      fresh[b] = fresh[a] + (same ? 0 : 1);               //@ number
    }
    rank = fresh;
    const most = rank[order[n - 1]];
    if (most === n) return order;                         //@ end
    size = 2 * size || 1;
    const places = [];
    for (let i = n - size; i < n; i++) places.push(i);    //@ second
    for (const i of order) if (i >= size) places.push(i - size);   //@ second
    order = seat(places, rank, most);
  }
}
`,
        java: `
class Solution {
  static int[] seat(int[] places, int[] rank, int most) {
    int[] start = new int[most + 2], order = new int[rank.length];
    for (int r : rank) start[r + 1]++;
    for (int r = 0; r <= most; r++) start[r + 1] += start[r];
    for (int i : places) {
      order[start[rank[i]]] = i;                          //@ seat
      start[rank[i]]++;                                   //@ seat
    }
    return order;
  }

  static int[] sortEndings(String text) {
    int n = text.length(), size = 0;
    int[] rank = text.chars().toArray(), places = new int[n];
    for (int i = 0; i < n; i++) places[i] = i;
    int[] order = seat(places, rank, 255);                //@ begin
    while (true) {
      int[] fresh = new int[n];
      fresh[order[0]] = 1;
      for (int k = 1; k < n; k++) {
        int a = order[k - 1], b = order[k];
        int afterA = a + size < n ? rank[a + size] : 0;
        int afterB = b + size < n ? rank[b + size] : 0;
        boolean same = rank[a] == rank[b] && afterA == afterB;
        fresh[b] = fresh[a] + (same ? 0 : 1);             //@ number
      }
      rank = fresh;
      int most = rank[order[n - 1]];
      if (most == n) return order;                        //@ end
      size = size == 0 ? 1 : 2 * size;
      int count = 0;
      for (int i = n - size; i < n; i++) places[count++] = i;   //@ second
      for (int i : order) if (i >= size) places[count++] = i - size;   //@ second
      order = seat(places, rank, most);
    }
  }
}
`,
        cpp: `
#include <numeric>
#include <string>
#include <vector>
using namespace std;

vector<int> seat(const vector<int>& places, const vector<int>& rank, int most) {
  vector<int> start(most + 2, 0), order(rank.size());
  for (int r : rank) start[r + 1]++;
  for (int r = 0; r <= most; r++) start[r + 1] += start[r];
  for (int i : places) {
    order[start[rank[i]]] = i;                            //@ seat
    start[rank[i]]++;                                     //@ seat
  }
  return order;
}

vector<int> sortEndings(const string& text) {
  int n = text.size(), size = 0;
  vector<int> rank(text.begin(), text.end()), places(n);
  iota(places.begin(), places.end(), 0);
  vector<int> order = seat(places, rank, 255);            //@ begin
  while (true) {
    auto after = [&](int i) { return i + size < n ? rank[i + size] : 0; };
    vector<int> fresh(n, 1);
    for (int k = 1; k < n; k++) {
      int a = order[k - 1], b = order[k];
      bool same = rank[a] == rank[b] && after(a) == after(b);
      fresh[b] = fresh[a] + (same ? 0 : 1);               //@ number
    }
    rank = fresh;
    int most = rank[order[n - 1]];
    if (most == n) return order;                          //@ end
    size = size ? 2 * size : 1;
    places.clear();
    for (int i = n - size; i < n; i++) places.push_back(i);   //@ second
    for (int i : order) if (i >= size) places.push_back(i - size);   //@ second
    order = seat(places, rank, most);
  }
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Puts the longer ending first when one begins with the other',
      js: `
function sortEndings(text) {
  const n = text.length, order = Array.from({ length: n }, (_, i) => i);
  return order.sort((a, b) => {
    let i = a, j = b;
    while (i < n && j < n && text[i] === text[j]) { i++; j++; }
    if (i === n || j === n) return a - b;
    return text[i] < text[j] ? -1 : 1;
  });
}
`,
    },
    {
      name: 'Compares only the first two letters',
      js: `
function sortEndings(text) {
  const order = Array.from(text, (_, i) => i);
  const head = (i) => text.slice(i, i + 2);
  return order.sort((a, b) => (head(a) < head(b) ? -1 : head(a) > head(b) ? 1 : a - b));
}
`,
    },
    {
      name: 'Returns the rank of each place instead of the order',
      js: `
function sortEndings(text) {
  const n = text.length, order = Array.from({ length: n }, (_, i) => i);
  order.sort((a, b) => (text.slice(a) < text.slice(b) ? -1 : 1));
  const rank = [];
  order.forEach((i, k) => { rank[i] = k; });
  return rank;
}
`,
    },
    {
      name: 'Goes on reading at the start when the text is over',
      js: `
function sortEndings(text) {
  const order = Array.from(text, (_, i) => i), turned = (i) => text.slice(i) + text.slice(0, i);
  return order.sort((a, b) => (turned(a) < turned(b) ? -1 : turned(a) > turned(b) ? 1 : a - b));
}
`,
    },
  ],
  mistakes: [
    { title: 'Forgetting that the shorter one comes first', text: 'If one ending runs out while all letters were equal, it is the smaller one. In “eee” the last e comes first. With doubled ranks this means: behind the end of the text stands a 0, smaller than every rank.', wrong: 'Puts the longer ending first when one begins with the other', shows: { text: 'eee' } },
    { title: 'Stopping after two letters', text: 'One round gives the order by two letters. Endings that agree there still stand in no certain order. Go on doubling until every rank occurs only once.', wrong: 'Compares only the first two letters', shows: { text: 'tatatar' } },
    { title: 'Mixing up order and rank', text: 'The order says which ending stands at seat k. The rank says at which seat the ending from place i stands. One undoes the other: if place i sits at seat k, its rank is k. For short examples both are sometimes equal.', wrong: 'Returns the rank of each place instead of the order', shows: { text: 'papaya' } },
    { title: 'Going round at the end', text: 'It is tempting to take the rank at (i + size) % n, so that no place lies behind the end. But then whole turns of the text are sorted, not endings, and what stands at the start gets a say in the order of the last ones.', wrong: 'Goes on reading at the start when the text is over', shows: { text: 'dada' } },
    { title: 'Writing new ranks over the old ones', text: 'While the groups are numbered anew, the old ranks are still needed for comparing neighbours. Write the new ones into a second list and change over only when the round is done.' },
    { title: 'Copying all endings', text: 'A list of all endings as separate texts has n² / 2 letters. For 20,000 letters these are 200 million. Sort the starting places and read the letters from the one text.' },
  ],
  questions: [
    { q: 'What is this good for?', a: 'All places where a word occurs stand next to each other in the order. So a word is found by halving, in about log n comparisons: 15 for 20,000 letters, 30 for a billion. Search in genomes works like this.' },
    { q: 'How do I find the longest piece that occurs twice?', a: 'Its two places are neighbours in the order. So compare each ending with the next one in the list and take the largest number of equal letters at the front. With the method of Kasai all these numbers take linear time together.' },
    { q: 'Why are the lengths doubled and not raised by one?', a: 'After sorting by 4 letters the ranks say everything about 4 letters, for every place. Two of them side by side make 8 at once. Going up by one letter would need up to n rounds instead of log n.' },
    { q: 'How does this relate to a suffix tree?', a: 'The tree holds all endings with their common beginnings joined. It can answer the same questions, but takes several times as much memory. The sorted list together with the common lengths of neighbours can replace it.' },
    { q: 'Is there a linear method?', a: 'Yes, several. SA-IS and DC3 sort a part of the endings first and get the others from them. They are longer to write and easy to get wrong, so for a contest or an interview doubling is enough.' },
  ],
  related: ['find-a-word-in-a-text', 'are-two-pieces-of-a-text-equal'],
}
