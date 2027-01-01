const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const digits = (x) => String(x).length
const some = (n, one) => (n === 1 ? `1 ${one}` : `${n} ${one}s`)
// How many names begin with x
const branch = (n, x) => { let size = 0; for (let from = x, to = x + 1; from <= n; from *= 10, to *= 10) size += Math.min(to, n + 1) - from; return size }
// All names in the order of the folder, for small n
const inOrder = (n) => range(1, n + 1).map(String).sort()
// A table with one line for each digit. show(name) says what stands in the cell of a name, null for no such name.
const table = (n, x, lines, show) => range(0, digits(n)).map((r) => {
  if (r >= lines) return new Array(10).fill('')
  const front = r ? Math.floor(x / 10 ** (digits(x) - r)) * 10 : 0
  return range(0, 10).map((d) => (front + d >= 1 && front + d <= n ? show(front + d) : ''))
})
// Where the digits of x stand in that table
const way = (x) => [...String(x)].map((d, r) => [r, Number(d)])

export default {
  rank: 493,
  title: 'The k-th number in dictionary order',
  known: ['lexicographic order', 'digit tree'],
  also: ['k-th smallest number in lexicographical order', 'numbers sorted as text', 'denary tree'],
  level: 'hard',
  sections: ['numbers'],
  tags: ['trie', 'digit by digit', 'counting', 'depth-first search', 'maths'],
  topics: ['tries', 'trees'],
  about: 'A folder sorts the photos 1 to n as text: 1, 10, 100, 11 and so on. Find out which one stands at a given place.',

  task: [
    'A camera names its photos 1, 2, 3 and so on up to `n`. The folder on the computer sorts these names as text, the way a dictionary sorts words: it compares the first characters, then the second ones, and a name comes before all longer names that begin with it.',
    'So 10 and 100 stand before 2. Places are counted from 1.',
    'Given `n` and a `place`, return the number of the photo that stands there. The place is never larger than `n`.',
  ],
  call: {
    name: 'photoAt',
    takes: {
      n: { type: 'int', label: 'Number of photos', min: 1, max: 1000000000, most: 999 },
      place: { type: 'int', label: 'Place in the folder', min: 1, max: 1000000000, most: 120 },
    },
    gives: 'int',
    valid: ({ n, place }) => (place > n ? 'The place may not be larger than the number of photos.' : undefined),
  },
  examples: [
    { in: { n: 120, place: 17 }, out: 113, why: 'The folder begins with 1, 10, then 100 to 109, then 11, then 110, 111, 112 and 113. That is place 17.' },
    { in: { n: 25, place: 13 }, out: 20, why: 'First come 1 and the ten names 10 to 19. At place 12 stands 2, and then 20.' },
    { in: { n: 9, place: 4 }, out: 4, why: 'With one digit each, both orders are the same.' },
  ],
  limits: [
    { is: '1 to 1,000,000,000 photos', so: 'A list of all names would fill many gigabytes. Even going from name to name can take a billion steps.' },
    { is: 'The place is between 1 and n', so: 'So there is always an answer, and it has at most ten digits.', met: ({ n, place }) => place === n },
  ],
  hints: [
    'Which name comes directly after 10, if there are 120 photos? And which one comes after 109? Find the rule that leads from one name to the next.',
    'Think of the names as a tree: below 1 hang 10 to 19, below 10 hang 100 to 109. In which order does the folder go through this tree?',
    'All names that begin with 10 stand next to each other. If you knew how many there are, could you pass them in one step? They are 10, then 100 to 109, then 1000 to 1099 and so on, as far as n goes.',
  ],
  asks: {
    views: { folder: { type: 'row', label: 'names in the folder', index: false }, tree: { type: 'tree', label: 'part of the tree, below a name its branch' } },
    *steps({ n, place }) {
      const names = inOrder(n), cells = ['', 1, 2, '…', 10, 11, '…', '…', 110, '…', '…', 113], kids = [[1, 2, 3], [4, 5, 6], [10], [], [7], [8, 9, 11], [], [], [], [], [], []].map((k) => [...k, null, null])
      const notes = Object.fromEntries([1, 2, 4, 5].map((i) => [i, branch(n, cells[i])]))
      yield { say: `A camera has named its photos 1 to ${n}. The folder sorts these names as text. So 10 and 100 come before 2.`, folder: { cells: names.slice(0, 8), tone: { now: [1, 2] } }, tree: { cells, kids, tone: { now: [4] } } }
      yield { say: 'Names that begin alike stand together. As a tree: 10 and 11 hang below 1, and 110 hangs below 11.', folder: { cells: names.slice(0, 8), tone: { pair: range(0, 8) } }, tree: { cells, kids, tone: { pair: [1, 4, 5, 8] } } }
      yield { say: `The folder shows a name first and then all names below it. ${notes[1]} names begin with 1, then follow the ${notes[2]} with 2.`, folder: { cells: names.slice(notes[1] - 4, notes[1] + 4), tone: { kept: range(0, 4), good: range(4, 8) } }, tree: { cells, kids, notes, tone: { kept: [1, 4, 5, 6, 7, 8, 9, 11], good: [2, 10] } } }
      yield { say: `Wanted is the name at place ${place}. It is ${names[place - 1]}.`, folder: { cells: names.slice(place - 5, place + 3), tone: { good: [4] } }, tree: { cells, kids, notes, tone: { good: [11], pair: [1, 5] } } }
    },
  },
  cases: [
    { name: 'A single photo', in: { n: 1, place: 1 } },
    { name: 'The second place is 10', in: { n: 10, place: 2 } },
    { name: 'The last place of all', in: { n: 100, place: 100 } },
    { name: 'Last name of the first branch', in: { n: 120, place: 32 } },
    { name: 'First name of the second branch', in: { n: 120, place: 33 } },
    { name: 'Up two levels at once', in: { n: 250, place: 112 } },
    { name: 'Behind the branch that is cut off', in: { n: 250, place: 200 } },
    { name: 'Deep on the left', in: { n: 1000, place: 4 } },
    { name: 'Far on the right', in: { n: 999, place: 999 } },
    { name: 'Four digits, somewhere inside', in: { n: 1234, place: 600 } },
  ],
  large: [1000, 100000, 1000000000],
  random(r, size) {
    const n = size === undefined ? r.int(10, 400) : r.int(size >> 1, size)
    return { n, place: r.int(1, Math.min(n, size === undefined ? 60 : 10000000)) }
  },
  // The last place for small n. For a billion photos a place that a walk from name to name still reaches.
  worst: (n) => ({ n, place: Math.min(n, 30000000) }),

  approaches: [
    {
      id: 'smallest-text-that-is-left',
      name: 'Pick the smallest text that is left, k times',
      time: 'O(n · k)', space: 'O(1)',
      cost: 'k is the wanted place. For each place up to it all n names are written as text and compared once.',
      idea: [
        'Do what you would do by hand: look through all names for the one that comes first. That is place 1.',
        'Then look through all names again for the first one that comes after it, and so on, until the wanted place is reached.',
        'Compare the names as text, not as numbers. All four languages can do that.',
      ],
      right: 'The name at the next place is the smallest of all that are larger than the last one. That is what each round looks for, and nothing is passed over. After k rounds k names were found in the right order.',
      use: 'To see on small numbers what is asked. Sorting a list of all names would be quicker, with n · log n comparisons, but the list needs room for every name.',
      views: { folder: { type: 'row', label: 'names found so far, the last eight', index: false } },
      *steps({ n, place }) {
        const names = inOrder(n)
        for (let p = 1; p <= place; p++) {
          const from = Math.max(0, p - 8), cells = names.slice(from, p), next = names[p]
          yield { at: ['smaller', 'next'], say: p === 1 ? `Look through the names 1 to ${n}. As text the smallest is ${names[0]}. It stands at place 1.` : `Place ${p}: of all names after ${names[p - 2]} the smallest is ${names[p - 1]}.${next !== undefined && p % 3 === 0 ? ` It comes before ${next}.` : ''}`, vars: { p, last: Number(names[p - 1]) }, folder: { cells, tone: { now: [cells.length - 1], kept: range(0, cells.length - 1) } } }
        }
        yield { at: 'done', say: `Place ${place} is reached. The answer is ${names[place - 1]}.`, vars: { last: Number(names[place - 1]) }, folder: { cells: names.slice(Math.max(0, place - 8), place), tone: { good: [Math.min(place, 8) - 1] } } }
        return Number(names[place - 1])
      },
      code: {
        python: `
def photo_at(n, place):
    last = ""
    for _ in range(place):
        best = None
        for number in range(1, n + 1):
            name = str(number)
            if name > last and (best is None or name < best):
                best = name                      #@ smaller
        last = best                              #@ next
    return int(last)                             #@ done
`,
        js: `
function photoAt(n, place) {
  let last = '';
  for (let p = 1; p <= place; p++) {
    let best = null;
    for (let number = 1; number <= n; number++) {
      const name = String(number);
      if (name > last && (best === null || name < best)) best = name;   //@ smaller
    }
    last = best;                                 //@ next
  }
  return Number(last);                           //@ done
}
`,
        java: `
class Solution {
  static int photoAt(int n, int place) {
    String last = "";
    for (int p = 1; p <= place; p++) {
      String best = null;
      for (int number = 1; number <= n; number++) {
        String name = String.valueOf(number);
        if (name.compareTo(last) <= 0) continue;
        if (best == null || name.compareTo(best) < 0) best = name;   //@ smaller
      }
      last = best;                               //@ next
    }
    return Integer.parseInt(last);               //@ done
  }
}
`,
        cpp: `
#include <string>
using namespace std;

int photoAt(int n, int place) {
  string last;
  for (int p = 1; p <= place; p++) {
    string best;
    for (int number = 1; number <= n; number++) {
      string name = to_string(number);
      if (name > last && (best.empty() || name < best)) best = name;   //@ smaller
    }
    last = best;                                 //@ next
  }
  return stoi(last);                             //@ done
}
`,
      },
    },
    {
      id: 'from-name-to-name',
      name: 'Walk from each name to the next one',
      time: 'O(k)', space: 'O(1)',
      cost: 'k is the wanted place, and there is one move for each place before it. Climbing up can take several steps, but only as many as were gone down before.',
      idea: [
        'Think of the tree in which the names 10 to 19 hang below 1, 100 to 109 below 10 and so on. The folder shows a name first and then everything below it.',
        'So the next name is the one below: put a 0 at the end, which means times 10. This works as long as the result is not larger than `n`.',
        'Otherwise go one to the right: add 1. If the name ends in 9 or is `n` itself, there is nothing to the right. Then take off the last digit first, and again if that name ends in 9 too.',
      ],
      right: 'After a name come first the names that begin with it, and the smallest of these has one 0 more. If there are none, the next name differs in its last digit. If that cannot grow, the whole group is over, and the next one stands to the right of the name above. These are all cases there are.',
      use: 'When all names are wanted in order: it writes them down in n steps without sorting. For one far place it still visits everything before it.',
      views: { table: { type: 'grid', label: 'first digit in the top line, next one below' } },
      *steps({ n, place }) {
        const cells = (x) => table(n, x, digits(x), (y) => y % 10)
        let x = 1
        yield { at: 'first', say: `The first name is always 1. Now make ${some(place - 1, 'move')} to the next name.`, vars: { x, p: 1 }, table: { rows: cells(x), tone: { now: [[0, 1]] } } }
        for (let p = 2; p <= place; p++) {
          const old = x
          let say, at
          if (x * 10 <= n) { x *= 10; at = 'down'; say = `${old} has names below it. The first one is ${x}.` } else {
            let ups = 0
            while (x % 10 === 9 || x === n) { x = Math.floor(x / 10); ups++ }
            x++
            at = ups ? ['up', 'right'] : 'right'
            say = ups ? `${old} is the last of its group. Go up to ${x - 1}${ups > 1 ? `, that is ${ups} levels,` : ''} and then right to ${x}.` : `nothing is below ${old}, because ${old * 10} is larger than ${n}. Go right to ${x}.`
          }
          const path = way(x)
          yield { at, say: `Place ${p}: ${say}`, vars: { x, p }, table: { rows: cells(x), tone: { pair: path.slice(0, -1), now: path.slice(-1), gone: path.flatMap(([r, d]) => range(r ? 0 : 1, d).map((c) => [r, c])) } } }
        }
        yield { at: 'done', say: `Place ${place} is reached. The answer is ${x}.`, vars: { x, p: place }, table: { rows: cells(x), tone: { good: way(x) } } }
        return x
      },
      code: {
        python: `
def photo_at(n, place):
    x = 1                                        #@ first
    for _ in range(place - 1):
        if x * 10 <= n:
            x *= 10                              #@ down
            continue
        while x % 10 == 9 or x == n:
            x //= 10                             #@ up
        x += 1                                   #@ right
    return x                                     #@ done
`,
        js: `
function photoAt(n, place) {
  let x = 1;                                     //@ first
  for (let p = 1; p < place; p++) {
    if (x * 10 <= n) {
      x *= 10;                                   //@ down
      continue;
    }
    while (x % 10 === 9 || x === n) {
      x = Math.floor(x / 10);                    //@ up
    }
    x++;                                         //@ right
  }
  return x;                                      //@ done
}
`,
        java: `
class Solution {
  static int photoAt(int n, int place) {
    long x = 1;                                  //@ first
    for (int p = 1; p < place; p++) {
      if (x * 10 <= n) {
        x *= 10;                                 //@ down
        continue;
      }
      while (x % 10 == 9 || x == n) {
        x /= 10;                                 //@ up
      }
      x++;                                       //@ right
    }
    return (int) x;                              //@ done
  }
}
`,
        cpp: `
int photoAt(int n, int place) {
  long long x = 1;                               //@ first
  for (int p = 1; p < place; p++) {
    if (x * 10 <= n) {
      x *= 10;                                   //@ down
      continue;
    }
    while (x % 10 == 9 || x == n) {
      x /= 10;                                   //@ up
    }
    x++;                                         //@ right
  }
  return x;                                      //@ done
}
`,
      },
    },
    {
      id: 'skip-whole-branches',
      name: 'Count a whole branch and skip it',
      time: 'O(log² n)', space: 'O(1)',
      cost: 'The answer has at most log n digits. For each digit at most ten branches are counted, and one count goes down at most log n levels. For a billion photos that is under a thousand steps.',
      idea: [
        'All names that begin with `x` stand next to each other in the folder. They are x itself, then 10 · x to 10 · x + 9, then a hundred names, and so on, cut off at `n`. So their number is quickly counted, level by level.',
        'Start with x = 1 and keep in `left` how many places are still to go. If the branch of x has fewer names than that, the answer is not in it. Take its size off and go to the next digit, x + 1.',
        'Otherwise the answer begins with x. If one place is left, it is x itself. If not, x uses up one place, and it goes on below it with 10 · x.',
      ],
      right: 'Before every step the answer is the name at place `left`, counted from x on. Skipping a branch passes exactly as many names as it has. Going into it passes only x, which stands first. So the statement stays true, and with one place left it says that x is the answer.',
      use: 'For very large n. The same idea finds the k-th entry in any tree that knows the sizes of its branches.',
      views: { table: { type: 'grid', label: 'names in each branch, first digit on top' } },
      *steps({ n, place }) {
        let x = 1, left = place
        const passed = []
        const draw = (at, say, size, tone) => ({ at, say, vars: { x, left, size }, table: { rows: table(n, x, digits(x), (y) => branch(n, y)), top: range(0, 10), tone: { pair: way(x).slice(0, -1), gone: passed.filter(([r]) => r < digits(x)), ...tone } } })
        for (;;) {
          const size = branch(n, x), cell = way(x).at(-1), here = `${some(size, 'name')} ${size === 1 ? 'begins' : 'begin'} with ${x}`
          if (left > size) {
            yield draw('skip', `${here}, but ${left} places are left. Skip ${size === 1 ? 'it' : 'them all'}, then ${some(left - size, 'place')} ${left - size === 1 ? 'is' : 'are'} left.`, size, { now: [cell] })
            passed.push(cell)
            left -= size
            x++
          } else if (left === 1) {
            yield draw('found', `One place is left, and the first name of this branch is ${x} itself. The answer is ${x}.`, size, { pair: [], good: way(x) })
            return x
          } else {
            yield draw('enter', `${here}, and ${left} places are left. So the answer is in this branch. ${x} itself takes one place, go on below it.`, size, { good: [cell] })
            left--
            x *= 10
          }
        }
      },
      code: {
        python: `
def photo_at(n, place):
    x, left = 1, place
    while True:
        size = names_with(n, x)
        if left > size:
            left -= size                         #@ skip
            x += 1                               #@ skip
        elif left == 1:
            return x                             #@ found
        else:
            left -= 1                            #@ enter
            x *= 10                              #@ enter


def names_with(n, x):
    size, first, behind = 0, x, x + 1
    while first <= n:
        size += min(behind, n + 1) - first
        first *= 10
        behind *= 10
    return size
`,
        js: `
function photoAt(n, place) {
  let x = 1, left = place;
  while (true) {
    const size = namesWith(n, x);
    if (left > size) {
      left -= size;                              //@ skip
      x++;                                       //@ skip
    } else if (left === 1) {
      return x;                                  //@ found
    } else {
      left--;                                    //@ enter
      x *= 10;                                   //@ enter
    }
  }
}

function namesWith(n, x) {
  let size = 0;
  for (let first = x, behind = x + 1; first <= n; first *= 10, behind *= 10) {
    size += Math.min(behind, n + 1) - first;
  }
  return size;
}
`,
        java: `
class Solution {
  static int photoAt(int n, int place) {
    long x = 1, left = place;
    while (true) {
      long size = namesWith(n, x);
      if (left > size) {
        left -= size;                            //@ skip
        x++;                                     //@ skip
      } else if (left == 1) {
        return (int) x;                          //@ found
      } else {
        left--;                                  //@ enter
        x *= 10;                                 //@ enter
      }
    }
  }

  static long namesWith(long n, long x) {
    long size = 0;
    for (long first = x, behind = x + 1; first <= n; first *= 10, behind *= 10) {
      size += Math.min(behind, n + 1) - first;
    }
    return size;
  }
}
`,
        cpp: `
#include <algorithm>
using namespace std;

long long namesWith(long long n, long long x) {
  long long size = 0;
  for (long long first = x, behind = x + 1; first <= n; first *= 10, behind *= 10) {
    size += min(behind, n + 1) - first;
  }
  return size;
}

int photoAt(int n, int place) {
  long long x = 1, left = place;
  while (true) {
    long long size = namesWith(n, x);
    if (left > size) {
      left -= size;                              //@ skip
      x++;                                       //@ skip
    } else if (left == 1) {
      return x;                                  //@ found
    } else {
      left--;                                    //@ enter
      x *= 10;                                   //@ enter
    }
  }
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Counts through the numbers in their usual order',
      js: `
function photoAt(n, place) {
  return place;
}
`,
    },
    {
      name: 'Forgets that a name takes a place before those below it',
      js: `
function photoAt(n, place) {
  let x = 1, left = place;
  while (true) {
    let size = 0;
    for (let first = x, behind = x + 1; first <= n; first *= 10, behind *= 10) size += Math.min(behind, n + 1) - first;
    if (left > size) {
      left -= size;
      x++;
    } else if (left === 1 || x * 10 > n) return x;
    else x *= 10;
  }
}
`,
    },
    {
      name: 'Counts the last level of a branch in full, beyond n',
      js: `
function photoAt(n, place) {
  let x = 1, left = place;
  while (x <= n) {
    let size = 0;
    for (let first = x, behind = x + 1; first <= n; first *= 10, behind *= 10) size += behind - first;
    if (left > size) {
      left -= size;
      x++;
    } else if (left === 1) return x;
    else {
      left--;
      x *= 10;
    }
  }
  return n;
}
`,
    },
    {
      name: 'Climbs up only one level behind a 9',
      js: `
function photoAt(n, place) {
  let x = 1;
  for (let p = 1; p < place; p++) {
    if (x * 10 <= n) x *= 10;
    else {
      if (x % 10 === 9 || x === n) x = Math.floor(x / 10);
      x++;
    }
  }
  return x;
}
`,
    },
  ],
  mistakes: [
    { title: 'Thinking of numbers', text: 'As numbers 2 comes before 10. As text it is the other way round, because the first characters are compared first, and 1 is smaller than 2.', wrong: 'Counts through the numbers in their usual order', shows: { n: 10, place: 2 } },
    { title: 'Not counting the name on top', text: 'A branch begins with the name itself. When you go into it, one place is used up already. Whoever forgets this ends up one name too far at every level.', wrong: 'Forgets that a name takes a place before those below it', shows: { n: 20, place: 3 } },
    { title: 'Counting names that do not exist', text: 'On the last level a branch can be cut off by n. With 15 photos only six names lie below 1, not ten. So take the smaller one of the two ends.', wrong: 'Counts the last level of a branch in full, beyond n', shows: { n: 15, place: 8 } },
    { title: 'Climbing too little', text: 'After 199 the name 19 above it also ends in 9. Then you have to go up once more, to 1, before you can go right to 2.', wrong: 'Climbs up only one level behind a 9', shows: { n: 199, place: 112 } },
    { title: 'Leaving the range of 32 bits', text: 'For n = 1,000,000,000 the step to 10 · x can reach ten billion. In Java and C++ this does not fit into an `int`, so count with 64 bits.' },
  ],
  questions: [
    { q: 'Why not write all names down and sort them?', a: 'For a few million photos that is fine. A billion names with up to ten characters need well over ten gigabytes, and sorting them takes about 30 billion comparisons.' },
    { q: 'And the other way round: at which place stands a given photo?', a: 'Count with the same branches. For every digit of the photo add the sizes of the branches to the left of it, and one for each name on the way down.' },
    { q: 'How do I print all n names in this order?', a: 'With the walk from name to name. It needs n steps and no list at all. A recursion that prints a name and then goes to the ten names below it does the same.' },
    { q: 'What has this to do with a tree of letters?', a: 'It is one, with digits in place of letters. Nobody has to store it, because the sizes of its branches can be worked out from n.' },
    { q: 'How could the camera avoid the problem?', a: 'By giving all names the same length: 001, 002 and so on. Then the order as text and the order as numbers are the same.' },
  ],
  related: ['k-th-smallest-in-a-search-tree', 'word-store-as-a-tree-of-letters', 'rank-and-k-th-in-a-growing-set', 'preorder-walk-of-a-tree'],
}
