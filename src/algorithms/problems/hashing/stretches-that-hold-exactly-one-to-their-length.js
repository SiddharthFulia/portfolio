const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const join = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : `${list[0]}`)
// The only stretch that can be complete with its end at each place, when walking to the right, or null
function candidates(row) {
  let largest = 0
  return row.map((page, r) => { largest = page === 1 ? 1 : Math.max(largest, page); return r - largest + 1 < 0 ? null : row.slice(r - largest + 1, r + 1) })
}
const sumOf = (list) => list.reduce((sum, x) => sum + x, 0)
// Small numbers for the picture that look rolled: rolled again until they judge every candidate of this row rightly.
function rollFor(pages) {
  const all = [...candidates(pages), ...candidates([...pages].reverse())].filter(Boolean)
  for (let t = 1; ; t++) {
    const number = [0, ...pages.map((_, i) => 14 + (((i + 2) * (i + 3) * 29 + i * 41 + 7) * t) % (97 + (t % 11)))]
    const fits = all.every((list) => { const whole = new Set(list).size === list.length && Math.max(...list) === list.length; return whole === (sumOf(list.map((page) => number[page])) === sumOf(number.slice(1, list.length + 1))) })
    if (fits && new Set(number).size === number.length) return number
  }
}
const all = (m) => (m === 2 ? '1 and 2' : `1 to ${m}`)
const cut = (left, r) => (left === r ? `place ${r}` : `places ${left} to ${r}`)
// 1 in the middle, then the next page alternately in front and behind
const bothSides = (n) => [...range(1, n + 1).filter((x) => x > 1 && x % 2).reverse(), 1, ...range(1, n + 1).filter((x) => x % 2 === 0)]

export default {
  rank: 2016,
  title: 'Stretches that hold exactly 1 to their length',
  also: ['subarrays that form a permutation', 'subarrays that are permutations', 'permutation subarrays from 1 to m'],
  level: 'very hard',
  sections: ['arrays'],
  parts: { hashing: 'random-fingerprints' },
  tags: ['randomness', 'prefix sums', 'two pointers', 'hash set'],
  topics: ['arrays', 'hash-tables'],
  about: 'Loose pages of many booklets lie in a row. Count the places where neighbours make a complete booklet, in any order.',

  task: [
    'Loose pages of many booklets lie side by side in one long row. `pages` holds their page numbers from left to right.',
    'Some neighbouring pages are a **complete booklet** if, being `m` pages, they have the numbers 1 to `m`, each exactly once. The order does not matter, and a single page 1 is a booklet as well.',
    'Return how many stretches of the row are complete booklets. Stretches may overlap, and the same numbers in another place count again.',
  ],
  call: {
    name: 'completeBooklets',
    takes: { pages: { type: 'int[]', label: 'Page numbers', min: 1, max: 200000, least: 1, upTo: 200000, most: 8 } },
    gives: 'int',
    valid: ({ pages }) => (pages.some((page) => page > pages.length) ? `With ${pages.length} pages in the row no number can be larger than ${pages.length}.` : undefined),
  },
  examples: [
    { in: { pages: [3, 4, 2, 1, 5, 4, 5] }, out: 4, why: 'The stretches are the single 1, then 2 1, then 3 4 2 1, and with the page behind it 3 4 2 1 5. The pages 4 2 1 are not complete, the 3 is missing.' },
    { in: { pages: [1, 6, 5, 1, 2, 6] }, out: 3, why: 'Each 1 alone, and the pair 1 2. All six pages add up to 21, just as 1 to 6 do, but 1 and 6 come twice.' },
  ],
  limits: [
    { is: '1 to 200,000 pages in the row', so: 'There are 20 billion stretches. Even looking at each one for a moment takes too long.' },
    { is: 'Page numbers from 1 to the number of pages in the row', so: 'A list with one place for each number is enough to note something about it.', met: ({ pages }) => pages.length === 200000 && Math.max(...pages.slice(0, 1000)) > 100000 },
  ],
  hints: [
    'Each complete booklet has exactly one page 1. So start from a 1 and look at the stretches around it that hold no other 1.',
    'In a complete booklet the largest number tells how many pages it has. Say the largest one lies to the right of the 1. If you know where the stretch ends, where does it begin?',
    'Now each end leaves one candidate. To check it in one step, compare a fingerprint, or ask two things: does a number repeat, and is the sum 1 + 2 + … + m?',
  ],
  asks: {
    views: { pages: { type: 'row', label: 'pages' } },
    *steps({ pages }) {
      const draw = (say, tone = {}, span = {}) => ({ say, pages: { cells: pages, tone, span } })
      yield draw('Seven pages in a row. Which neighbours make a complete booklet?')
      yield draw('Two pages, and they are 2 and 1. That is complete, the order does not matter.', { good: [2, 3] }, { booklet: [2, 3] })
      yield draw('Three pages, but 4, 2 and 1. The 3 is missing, so this is not complete.', { bad: [1] }, { 'not one': [1, 3] })
      yield draw('With the 3 in front there are four pages, 1 to 4. Complete.', { good: range(0, 4) }, { booklet: [0, 3] })
      yield draw('The page behind is the 5. So 1 to 5 are there, and that counts again.', { good: range(0, 5) }, { booklet: [0, 4] })
      yield draw('The 1 alone is a booklet of one page too. Together that makes 4.', { good: [3] })
    },
  },
  hidden: [
    { name: 'One page', in: { pages: [1] }, breaks: 'Counting a single 1 from the left and from the right. It is one booklet, not two.', catches: ['Counts a single 1 from both sides'] },
    { name: 'No page 1', in: { pages: [3, 2, 3, 2] }, breaks: 'Code that waits for a 1 somewhere. There is none, so the answer is 0.' },
    { name: 'Only ones', in: { pages: [1, 1, 1, 1] }, breaks: 'Joining several ones. Each is a booklet of its own, and that makes 4.', catches: ['Counts a single 1 from both sides'] },
    { name: 'Largest page in front', in: { pages: [3, 2, 1] }, breaks: 'Looking only to the right of the 1. Here all larger pages lie to the left.', catches: ['Looks only to the right of the 1', 'Takes only pages in rising order'] },
    { name: 'A number too large on the left', in: { pages: [4, 1, 3, 2] }, breaks: 'Asking only whether a number repeats. 4, 1 and 3 are three different numbers, but not 1 to 3.', catches: ['Checks only that nothing repeats'] },
    { name: 'The right sum', in: { pages: [3, 3, 3, 1, 5] }, breaks: 'Checking a stretch by its sum. 3 + 3 + 3 + 1 + 5 is 15, as much as 1 to 5.', catches: ['Trusts the sum alone'] },
    { name: 'The right sum with a 7', in: { pages: [2, 3, 7, 2, 1, 6, 7] }, breaks: 'Checking by the sum once more. The first six pages add up to 21 like 1 to 6, but the 2 comes twice and there is a 7. All seven have the sum 28 of 1 to 7.', catches: ['Trusts the sum alone'] },
    { name: 'The next booklet right behind', in: { pages: [3, 1, 2, 1, 2] }, breaks: 'Keeping the largest number beyond the next 1. The second 1 2 then seems to need three pages.', catches: ['Keeps the largest page beyond the next 1'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Walking from each start until a number repeats. The booklets here have up to 5,000 pages.', catches: ['every-start', 'Looks only to the right of the 1'] },
    { name: 'Largest size, only ones', size: 200000, make: (r, n) => ({ pages: Array(n).fill(1) }), want: ({ pages }) => pages.length, breaks: 'Beginning anew at each 1 with a walk of its own over the row. There are 200,000 of them.', catches: ['Counts a single 1 from both sides'] },
    { name: 'Largest size, falling', size: 200000, make: (r, n) => ({ pages: range(0, n).map((i) => n - i) }), want: ({ pages }) => pages.length, breaks: 'Any way that looks at pairs of start and end. Nothing repeats in the whole row, so no walk ends early.', catches: ['every-start', 'Looks only to the right of the 1'] },
    { name: 'Largest size, growing on both sides', size: 200000, make: (r, n) => ({ pages: bothSides(n) }), want: ({ pages }) => pages.length, breaks: 'Following only one side. The next larger page lies in front and behind in turns.', catches: ['every-start', 'Looks only to the right of the 1', 'Takes only pages in rising order'] },
  ],
  random: (r, n = 0) => {
    const size = n || r.int(1, 8), pages = []
    while (pages.length < size) { const booklet = range(1, r.int(1, n ? Math.max(1, Math.floor(n / 40)) : 5) + 1); pages.push(...(r.chance(0.3) ? booklet : r.shuffle(booklet))) }
    pages.length = size
    if (!n && r.chance(0.5)) pages[r.int(0, size - 1)] = r.int(1, size)
    return { pages: pages.map((page) => Math.min(page, size)) }
  },
  worst: (n) => ({ pages: range(0, n).map((i) => n - i) }),

  approaches: [
    {
      id: 'every-start',
      name: 'Walk from each start until a number repeats',
      time: 'O(n²)', space: 'O(n)',
      cost: 'From each of the n starts the walk can go on to the end of the row. If nothing repeats, 200,000 pages take 20 billion steps.',
      idea: [
        'Begin at every place once and take in one page after the other. Keep the numbers so far in a set, and the largest of them.',
        'When a number comes a second time, no longer stretch from this start can be complete. Until then it is complete whenever the largest number is as large as the number of pages.',
      ],
      right: 'If m different numbers have m as the largest, they all lie between 1 and m, and there are only m numbers of that kind. So all of them are there. The walk tries every stretch without a repeat, and one with a repeat is never complete.',
      use: 'For short rows, and to check the others.',
      views: { pages: { type: 'row', label: 'pages' }, seen: { type: 'set', label: 'numbers since the start' } },
      *steps({ pages }) {
        let booklets = 0
        yield { at: 'begin', say: 'Try each place as the start of a booklet. The places count from 0.', vars: { booklets }, pages: { cells: pages }, seen: { cells: [] } }
        for (const left of range(0, pages.length)) {
          const seen = [], ends = []
          let r = left
          for (; r < pages.length && !seen.includes(pages[r]); r++) { seen.push(pages[r]); if (Math.max(...seen) === seen.length) ends.push(r) }
          booklets += ends.length
          const sizes = ends.map((end) => end - left + 1)
          yield {
            at: ['start', 'walk', ...(ends.length ? ['found'] : [])], vars: { left, largest: Math.max(...seen), booklets },
            say: `From place ${left}: ${seen.join(', ')}${r < pages.length ? `, then ${pages[r]} again` : ''}. ${ends.length ? `${ends.length === 1 && sizes[0] === 1 ? 'The 1 alone is complete' : `Complete after ${join(sizes)} pages`}.` : 'The largest is never the number of pages.'}`,
            pages: { cells: pages, at: { left }, span: { walk: [left, r - 1] }, tone: { good: ends, ...(r < pages.length ? { bad: [r] } : {}) } }, seen: { cells: seen },
          }
        }
        yield { at: 'end', say: `Every start has been tried. That makes ${booklets}.`, vars: { booklets }, pages: { cells: pages }, seen: { cells: [] } }
        return booklets
      },
      code: {
        python: `
def complete_booklets(pages):
    booklets = 0                                   #@ begin
    for left in range(len(pages)):
        seen, largest = set(), 0                   #@ start
        for r in range(left, len(pages)):          #@ walk
            if pages[r] in seen:                   #@ walk
                break
            seen.add(pages[r])                     #@ walk
            largest = max(largest, pages[r])       #@ walk
            if largest == len(seen):
                booklets += 1                      #@ found
    return booklets                                #@ end
`,
        js: `
function completeBooklets(pages) {
  let booklets = 0;                                //@ begin
  for (let left = 0; left < pages.length; left++) {
    const seen = new Set();                        //@ start
    let largest = 0;                               //@ start
    for (let r = left; r < pages.length; r++) {    //@ walk
      if (seen.has(pages[r])) break;               //@ walk
      seen.add(pages[r]);                          //@ walk
      largest = Math.max(largest, pages[r]);       //@ walk
      if (largest === seen.size) booklets++;       //@ found
    }
  }
  return booklets;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int completeBooklets(int[] pages) {
    int booklets = 0;                              //@ begin
    for (int left = 0; left < pages.length; left++) {
      Set<Integer> seen = new HashSet<>();         //@ start
      int largest = 0;                             //@ start
      for (int r = left; r < pages.length; r++) {  //@ walk
        if (!seen.add(pages[r])) break;            //@ walk
        largest = Math.max(largest, pages[r]);     //@ walk
        if (largest == seen.size()) booklets++;    //@ found
      }
    }
    return booklets;                               //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <unordered_set>
#include <vector>
using namespace std;

int completeBooklets(const vector<int>& pages) {
  int booklets = 0;                                //@ begin
  for (int left = 0; left < (int)pages.size(); left++) {
    unordered_set<int> seen;                       //@ start
    int largest = 0;                               //@ start
    for (int r = left; r < (int)pages.size(); r++) {       //@ walk
      if (!seen.insert(pages[r]).second) break;    //@ walk
      largest = max(largest, pages[r]);            //@ walk
      if (largest == (int)seen.size()) booklets++; //@ found
    }
  }
  return booklets;                                 //@ end
}
`,
      },
    },
    {
      id: 'fingerprints',
      name: 'One candidate for each end, checked by a fingerprint',
      time: 'O(n)', space: 'O(n)',
      cost: 'Two walks over the row, one in each direction. Each page gives one candidate, and checking it is one subtraction and one comparison: 400,000 checks at the largest size.',
      idea: [
        'A complete booklet has exactly one 1, and its largest number m is its number of pages. Say m lies to the right of the 1. Walk to the right and keep the largest number since the last 1. At each end `r` this number tells the length, and so the only possible start.',
        'To check the candidate at once, give each page number a large random number. The sum of these over the stretch has to be the sum for 1, 2, … m. Running totals give both by one subtraction.',
        'If m lies to the left of the 1, turn the row around and do the same. The single ones are counted apart.',
      ],
      right: 'Take any complete booklet of two or more pages. Its m lies on one side of its 1, so one of the two walks meets m before it reaches the far end. There the largest number since the 1 is m, and the candidate is this very booklet. The other walk never sees it, as m comes before the 1 there. A wrong candidate passes only if a rolled number hits one value out of 2⁵² or more.',
      use: 'When checking a candidate has to be one step and no exact sign is at hand. The same totals work for any set that a stretch may have to match.',
      views: { pages: { type: 'row', label: 'pages' }, totals: { type: 'row', label: 'total of the first 0, 1, 2 … pages' }, full: { type: 'row', label: 'total of a booklet with 0, 1, 2 … pages' } },
      *steps({ pages }) {
        const n = pages.length, number = rollFor(pages), sum = (list) => list.reduce((sums, page) => [...sums, sums.at(-1) + number[page]], [0]), full = sum(range(1, n + 1))
        let booklets = pages.filter((page) => page === 1).length, found = 0
        yield { at: 'roll', say: 'Each page number gets a random number. Add them up for booklets of 1, 2, 3 … pages. Here they are small, in the code they are huge.', vars: {}, pages: { cells: pages }, totals: { cells: range(0, n + 1).map((i) => (i ? null : 0)) }, full: { cells: full, tone: { now: range(1, n + 1) } } }
        yield { at: 'ones', say: booklets ? `Each single 1 is a booklet: ${booklets}. From now on only longer ones count.` : 'There is no 1 in the row, so nothing can be complete.', vars: { booklets }, pages: { cells: pages, tone: { good: range(0, n).filter((i) => pages[i] === 1) } }, full: { cells: full } }
        for (const row of [pages, [...pages].reverse()]) {
          const totals = sum(row), turned = row !== pages, before = found
          let largest = 0
          booklets += before
          found = 0
          yield { at: turned ? 'turn' : 'begin', say: turned ? `The walk found ${before || 'none'}, which makes ${booklets} so far. Turn the row around: now the booklets show up whose largest page was in front of the 1.` : 'Running totals of the random numbers, so that each stretch is one subtraction. The places count from 0.', vars: { largest, found, booklets }, pages: { cells: row }, totals: { cells: totals, tone: { now: turned ? [] : range(1, n + 1) } }, full: { cells: full } }
          for (const r of range(0, n)) {
            largest = row[r] === 1 ? 1 : Math.max(largest, row[r])
            const left = r - largest + 1, has = left >= 0 ? totals[r + 1] - totals[left] : 0, good = largest > 1 && left >= 0 && has === full[largest], started = row.slice(0, r + 1).includes(1)
            if (good) found++
            const say = row[r] === 1 ? `Place ${r} is a 1. From here the largest number counts anew.` : !started ? `${row[r]} at place ${r}: no 1 so far, so no booklet can end here.` : left < 0 ? `Largest since the 1 is ${largest}, so ${largest} pages are needed. Up to here there are only ${r + 1}.` : `Largest ${largest}, so it must be ${cut(left, r)}. Their total is ${has}, ${good ? `as for ${all(largest)}. Complete` : `but ${all(largest)} have ${full[largest]}`}.`
            const shown = started && row[r] !== 1 && left >= 0
            yield { at: ['look', ...(good ? ['found'] : [])], say, vars: { r, largest, found, booklets }, pages: { cells: row, at: { r }, span: shown ? { candidate: [left, r] } : {}, tone: shown ? { [good ? 'good' : 'bad']: range(left, r + 1) } : { now: [r] } }, totals: { cells: totals, tone: shown ? { pair: [left, r + 1] } : {} }, full: { cells: full, tone: shown ? { [good ? 'good' : 'bad']: [largest] } : {} } }
          }
        }
        booklets += found
        yield { at: 'end', say: `This walk found ${found || 'none'}. With the single ones and the first walk that makes ${booklets}.`, vars: { booklets }, pages: { cells: pages }, totals: { cells: sum(pages) }, full: { cells: full } }
        return booklets
      },
      code: {
        python: `
import random

def one_way(pages, number, full):
    totals = [0]                                   #@ begin
    for page in pages:
        totals.append(totals[-1] + number[page])   #@ begin
    largest = found = 0                            #@ begin
    for r, page in enumerate(pages):
        largest = 1 if page == 1 else max(largest, page)   #@ look
        left = r - largest + 1                     #@ look
        if largest > 1 and left >= 0 and totals[r + 1] - totals[left] == full[largest]:    #@ look
            found += 1                             #@ found
    return found

def complete_booklets(pages):
    number = [random.getrandbits(64) for _ in range(len(pages) + 1)]       #@ roll
    full = [0]                                     #@ roll
    for page in range(1, len(pages) + 1):
        full.append(full[-1] + number[page])       #@ roll
    booklets = pages.count(1)                      #@ ones
    booklets += one_way(pages, number, full)
    booklets += one_way(pages[::-1], number, full) #@ turn
    return booklets                                #@ end
`,
        js: `
const LIMIT = 2 ** 52;

function oneWay(pages, number, full) {
  const totals = [0];                              //@ begin
  for (const page of pages) {
    totals.push((totals[totals.length - 1] + number[page]) % LIMIT);           //@ begin
  }
  let largest = 0, found = 0;                      //@ begin
  for (let r = 0; r < pages.length; r++) {
    largest = pages[r] === 1 ? 1 : Math.max(largest, pages[r]);                //@ look
    const left = r - largest + 1;                  //@ look
    if (largest === 1 || left < 0) continue;       //@ look
    const total = (totals[r + 1] - totals[left] + LIMIT) % LIMIT;
    if (total === full[largest]) found++;          //@ found
  }
  return found;
}

function completeBooklets(pages) {
  const number = [0], full = [0];                  //@ roll
  for (let page = 1; page <= pages.length; page++) {
    number.push(Math.floor(Math.random() * LIMIT));        //@ roll
    full.push((full[page - 1] + number[page]) % LIMIT);    //@ roll
  }
  let booklets = pages.filter((page) => page === 1).length;        //@ ones
  booklets += oneWay(pages, number, full);
  booklets += oneWay([...pages].reverse(), number, full);  //@ turn
  return booklets;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int oneWay(int[] pages, long[] number, long[] full) {
    long[] totals = new long[pages.length + 1];    //@ begin
    for (int i = 0; i < pages.length; i++) {
      totals[i + 1] = totals[i] + number[pages[i]];        //@ begin
    }
    int largest = 0, found = 0;                    //@ begin
    for (int r = 0; r < pages.length; r++) {
      largest = pages[r] == 1 ? 1 : Math.max(largest, pages[r]);               //@ look
      int left = r - largest + 1;                  //@ look
      if (largest == 1 || left < 0) continue;      //@ look
      if (totals[r + 1] - totals[left] == full[largest]) found++;              //@ found
    }
    return found;
  }

  static int completeBooklets(int[] pages) {
    int n = pages.length, booklets = 0;
    SplittableRandom random = new SplittableRandom();      //@ roll
    long[] number = new long[n + 1], full = new long[n + 1];       //@ roll
    for (int page = 1; page <= n; page++) {
      number[page] = random.nextLong();            //@ roll
      full[page] = full[page - 1] + number[page];  //@ roll
    }
    int[] turned = new int[n];
    for (int i = 0; i < n; i++) {
      if (pages[i] == 1) booklets++;               //@ ones
      turned[n - 1 - i] = pages[i];
    }
    booklets += oneWay(pages, number, full);
    booklets += oneWay(turned, number, full);      //@ turn
    return booklets;                               //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <cstdint>
#include <random>
#include <vector>
using namespace std;

int oneWay(const vector<int>& pages, const vector<uint64_t>& number,
           const vector<uint64_t>& full) {
  vector<uint64_t> totals = {0};                   //@ begin
  for (int page : pages) totals.push_back(totals.back() + number[page]);       //@ begin
  int largest = 0, found = 0;                      //@ begin
  for (int r = 0; r < (int)pages.size(); r++) {
    largest = pages[r] == 1 ? 1 : max(largest, pages[r]);          //@ look
    int left = r - largest + 1;                    //@ look
    if (largest == 1 || left < 0) continue;        //@ look
    if (totals[r + 1] - totals[left] == full[largest]) found++;    //@ found
  }
  return found;
}

int completeBooklets(const vector<int>& pages) {
  mt19937_64 random(random_device{}());                    //@ roll
  int n = pages.size();
  vector<uint64_t> number(n + 1), full(n + 1);     //@ roll
  for (int page = 1; page <= n; page++) {
    number[page] = random();                       //@ roll
    full[page] = full[page - 1] + number[page];    //@ roll
  }
  int booklets = count(pages.begin(), pages.end(), 1);             //@ ones
  booklets += oneWay(pages, number, full);
  booklets += oneWay(vector<int>(pages.rbegin(), pages.rend()), number, full); //@ turn
  return booklets;                                 //@ end
}
`,
      },
    },
    {
      id: 'repeat-and-sum',
      name: 'One candidate for each end, no repeat, right sum',
      time: 'O(n)', space: 'O(n)',
      cost: 'Again two walks with one check for each page. It needs the last place of every number and the running sums, and both grow by one entry for each page.',
      idea: [
        'The candidates are the same: the largest number since the last 1 tells how long the stretch must be.',
        'The check needs no chance. While walking, keep `start`: the first place from which nothing repeats up to here. When a page comes again, `start` jumps behind its last place. If the candidate begins at `start` or later, its m pages are all different.',
        'Then look at the sum. It has to be 1 + 2 + … + m.',
      ],
      right: 'Among all ways to choose m different numbers from 1 on, 1 to m has the smallest sum, and every other choice has a larger one. So m different numbers with this sum can only be 1 to m. Neither half is enough alone: 4, 1, 3 has no repeat, and 3, 3, 3, 1, 5 has the sum of 1 to 5.',
      use: 'The best way for this task: as quick as the random numbers, and never wrong. It rests on the numbers being 1 to m, other sets need the fingerprint.',
      views: { pages: { type: 'row', label: 'pages' }, sums: { type: 'row', label: 'sum of the first 0, 1, 2 … pages' } },
      *steps({ pages }) {
        const n = pages.length
        let booklets = pages.filter((page) => page === 1).length, found = 0
        yield { at: 'ones', say: booklets ? `${booklets === 1 ? 'One page is a 1, and it is' : `${booklets} pages are a 1, and each is`} a booklet of its own. Now look for longer ones.` : 'No page is a 1, so nothing will be complete.', vars: { booklets }, pages: { cells: pages, tone: { good: range(0, n).filter((i) => pages[i] === 1) } }, sums: { cells: range(0, n + 1).map((i) => (i ? null : 0)) } }
        for (const row of [pages, [...pages].reverse()]) {
          const last = new Map(), sums = [0], before = found
          let largest = 0, from = 0
          booklets += before
          found = 0
          const shownSums = () => range(0, n + 1).map((i) => sums[i] ?? null)
          yield { at: row === pages ? 'begin' : ['turn', 'begin'], say: row === pages ? 'Walk to the right. Keep the largest number since the last 1, and where a stretch without repeats may begin. The places count from 0.' : `The walk found ${before || 'none'}, which makes ${booklets} so far. Turn the row around and walk again, for the booklets with the largest page on the other side.`, vars: { largest, start: from, found, booklets }, pages: { cells: row }, sums: { cells: shownSums() } }
          for (const r of range(0, n)) {
            const page = row[r]
            from = Math.max(from, (last.get(page) ?? -1) + 1)
            last.set(page, r)
            sums.push(sums[r] + page)
            largest = page === 1 ? 1 : Math.max(largest, page)
            const left = r - largest + 1, want = (largest * (largest + 1)) / 2, has = left >= 0 ? sums[r + 1] - sums[left] : 0, started = row.slice(0, r + 1).includes(1), shown = started && page !== 1 && left >= 0, good = largest > 1 && left >= from && has === want
            if (good) found++
            const say = page === 1 ? `A 1 at place ${r}. The largest number begins again with 1.` : !started ? `${page} at place ${r}. Without a 1 nothing can be complete yet.` : left < 0 ? `The largest is ${largest}, so ${largest} pages have to end here. The row has only ${r + 1} so far.` : left < from ? `The largest is ${largest}, so look at ${cut(left, r)}. The ${row[from - 1]} is in there twice.` : `The largest is ${largest}, so look at ${cut(left, r)}. No repeat, and the sum is ${has}${good ? `, as for ${all(largest)}: complete` : `, not ${want}`}.`
            const twice = left < from ? range(left, r + 1).filter((i) => row[i] === row[from - 1]) : []
            yield { at: ['look', ...(good ? ['found'] : [])], say, vars: { largest, start: from, found, booklets }, pages: { cells: row, at: { r }, span: shown ? { candidate: [left, r] } : {}, tone: shown ? (good ? { good: range(left, r + 1) } : { bad: twice.length ? twice : range(left, r + 1) }) : { now: [r] } }, sums: { cells: shownSums(), tone: shown && left >= from ? { pair: [left, r + 1] } : { now: [r + 1] } } }
          }
        }
        booklets += found
        yield { at: 'end', say: `This walk found ${found || 'none'}. Ones and both directions together: ${booklets}.`, vars: { booklets }, pages: { cells: pages }, sums: { cells: pages.reduce((all, page) => [...all, all.at(-1) + page], [0]) } }
        return booklets
      },
      code: {
        python: `
def one_way(pages):
    last, sums = [-1] * (len(pages) + 1), [0]      #@ begin
    start = largest = found = 0                    #@ begin
    for r, page in enumerate(pages):
        start = max(start, last[page] + 1)         #@ look
        last[page] = r                             #@ look
        sums.append(sums[r] + page)                #@ look
        largest = 1 if page == 1 else max(largest, page)   #@ look
        left = r - largest + 1                     #@ look
        if largest == 1 or left < start:           #@ look
            continue
        if sums[r + 1] - sums[left] == largest * (largest + 1) // 2:
            found += 1                             #@ found
    return found

def complete_booklets(pages):
    booklets = pages.count(1)                      #@ ones
    booklets += one_way(pages)
    booklets += one_way(pages[::-1])               #@ turn
    return booklets                                #@ end
`,
        js: `
function oneWay(pages) {
  const last = new Array(pages.length + 1).fill(-1), sums = [0];   //@ begin
  let start = 0, largest = 0, found = 0;           //@ begin
  for (let r = 0; r < pages.length; r++) {
    const page = pages[r];
    start = Math.max(start, last[page] + 1);       //@ look
    last[page] = r;                                //@ look
    sums.push(sums[r] + page);                     //@ look
    largest = page === 1 ? 1 : Math.max(largest, page);    //@ look
    const left = r - largest + 1;                  //@ look
    if (largest === 1 || left < start) continue;   //@ look
    if (sums[r + 1] - sums[left] === largest * (largest + 1) / 2) {
      found++;                                     //@ found
    }
  }
  return found;
}

function completeBooklets(pages) {
  let booklets = pages.filter((page) => page === 1).length;        //@ ones
  booklets += oneWay(pages);
  booklets += oneWay([...pages].reverse());        //@ turn
  return booklets;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int oneWay(int[] pages) {
    int[] last = new int[pages.length + 1];        //@ begin
    Arrays.fill(last, -1);                         //@ begin
    long[] sums = new long[pages.length + 1];      //@ begin
    int start = 0, largest = 0, found = 0;         //@ begin
    for (int r = 0; r < pages.length; r++) {
      int page = pages[r];
      start = Math.max(start, last[page] + 1);     //@ look
      last[page] = r;                              //@ look
      sums[r + 1] = sums[r] + page;                //@ look
      largest = page == 1 ? 1 : Math.max(largest, page);   //@ look
      int left = r - largest + 1;                  //@ look
      if (largest == 1 || left < start) continue;  //@ look
      if (sums[r + 1] - sums[left] == (long) largest * (largest + 1) / 2) {
        found++;                                   //@ found
      }
    }
    return found;
  }

  static int completeBooklets(int[] pages) {
    int n = pages.length, booklets = 0;
    int[] turned = new int[n];
    for (int i = 0; i < n; i++) {
      if (pages[i] == 1) booklets++;               //@ ones
      turned[n - 1 - i] = pages[i];
    }
    booklets += oneWay(pages);
    booklets += oneWay(turned);                    //@ turn
    return booklets;                               //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int oneWay(const vector<int>& pages) {
  vector<int> last(pages.size() + 1, -1);          //@ begin
  vector<long long> sums = {0};                    //@ begin
  int start = 0, largest = 0, found = 0;           //@ begin
  for (int r = 0; r < (int)pages.size(); r++) {
    int page = pages[r];
    start = max(start, last[page] + 1);            //@ look
    last[page] = r;                                //@ look
    sums.push_back(sums[r] + page);                //@ look
    largest = page == 1 ? 1 : max(largest, page);  //@ look
    int left = r - largest + 1;                    //@ look
    if (largest == 1 || left < start) continue;    //@ look
    if (sums[r + 1] - sums[left] == (long long)largest * (largest + 1) / 2) {
      found++;                                     //@ found
    }
  }
  return found;
}

int completeBooklets(const vector<int>& pages) {
  int booklets = count(pages.begin(), pages.end(), 1);             //@ ones
  booklets += oneWay(pages);
  booklets += oneWay(vector<int>(pages.rbegin(), pages.rend()));   //@ turn
  return booklets;                                 //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Looks only to the right of the 1',
      js: `
function completeBooklets(pages) {
  const last = new Array(pages.length + 1).fill(-1), sums = [0];
  let start = 0, largest = 0, found = 0;
  for (let r = 0; r < pages.length; r++) {
    start = Math.max(start, last[pages[r]] + 1);
    last[pages[r]] = r;
    sums.push(sums[r] + pages[r]);
    largest = pages[r] === 1 ? 1 : Math.max(largest, pages[r]);
    const left = r - largest + 1;
    if (left >= start && sums[r + 1] - sums[left] === largest * (largest + 1) / 2) found++;
  }
  return found;
}
`,
    },
    {
      name: 'Counts a single 1 from both sides',
      js: `
function completeBooklets(pages) {
  let found = 0;
  for (const row of [pages, [...pages].reverse()]) {
    const last = new Array(pages.length + 1).fill(-1), sums = [0];
    let start = 0, largest = 0;
    for (let r = 0; r < row.length; r++) {
      start = Math.max(start, last[row[r]] + 1);
      last[row[r]] = r;
      sums.push(sums[r] + row[r]);
      largest = row[r] === 1 ? 1 : Math.max(largest, row[r]);
      const left = r - largest + 1;
      if (left >= start && sums[r + 1] - sums[left] === largest * (largest + 1) / 2) found++;
    }
  }
  return found;
}
`,
    },
    {
      name: 'Trusts the sum alone',
      js: `
function completeBooklets(pages) {
  let found = pages.filter((page) => page === 1).length;
  for (const row of [pages, [...pages].reverse()]) {
    const sums = [0];
    let largest = 0;
    for (let r = 0; r < row.length; r++) {
      sums.push(sums[r] + row[r]);
      largest = row[r] === 1 ? 1 : Math.max(largest, row[r]);
      const left = r - largest + 1;
      if (largest > 1 && left >= 0 && sums[r + 1] - sums[left] === largest * (largest + 1) / 2) found++;
    }
  }
  return found;
}
`,
    },
    {
      name: 'Checks only that nothing repeats',
      js: `
function completeBooklets(pages) {
  let found = pages.filter((page) => page === 1).length;
  for (const row of [pages, [...pages].reverse()]) {
    const last = new Array(pages.length + 1).fill(-1);
    let start = 0, largest = 0;
    for (let r = 0; r < row.length; r++) {
      start = Math.max(start, last[row[r]] + 1);
      last[row[r]] = r;
      largest = row[r] === 1 ? 1 : Math.max(largest, row[r]);
      if (largest > 1 && r - largest + 1 >= start) found++;
    }
  }
  return found;
}
`,
    },
    {
      name: 'Keeps the largest page beyond the next 1',
      js: `
function completeBooklets(pages) {
  let found = pages.filter((page) => page === 1).length;
  for (const row of [pages, [...pages].reverse()]) {
    const last = new Array(pages.length + 1).fill(-1), sums = [0];
    let start = 0, largest = 0, one = false;
    for (let r = 0; r < row.length; r++) {
      start = Math.max(start, last[row[r]] + 1);
      last[row[r]] = r;
      sums.push(sums[r] + row[r]);
      if (row[r] === 1) one = true;
      if (one) largest = Math.max(largest, row[r]);
      const left = r - largest + 1;
      if (largest > 1 && left >= start && sums[r + 1] - sums[left] === largest * (largest + 1) / 2) found++;
    }
  }
  return found;
}
`,
    },
    {
      name: 'Takes only pages in rising order',
      js: `
function completeBooklets(pages) {
  let found = 0, run = 0;
  for (const page of pages) {
    run = page === 1 ? 1 : page === run + 1 && run > 0 ? run + 1 : 0;
    if (run) found++;
  }
  return found;
}
`,
    },
  ],
  mistakes: [
    { title: 'Following one side only', text: 'The largest page can lie in front of the 1 as well as behind it. A walk to the right never learns of a larger page on the left, so the booklets of that kind need a second walk over the row turned around.', wrong: 'Looks only to the right of the 1', shows: { pages: [2, 1] } },
    { title: 'Trusting a single sign', text: 'The right sum does not rule out repeats, and no repeat does not rule out a number that is too large. Only both together, or a fingerprint of random numbers, prove that it is 1 to m.', wrong: 'Trusts the sum alone', shows: { pages: [3, 3, 3, 1, 5] } },
    { title: 'Counting the single 1 in both walks', text: 'For a stretch of one page the 1 is the largest number itself, so it lies on neither side. Both walks would find it. Count the ones apart and let the walks look for two pages and more.', wrong: 'Counts a single 1 from both sides', shows: { pages: [1] } },
    { title: 'Not starting over at the next 1', text: 'No booklet holds two ones. So from the next 1 on the largest number has to begin again with 1, or the lengths come out too long.', wrong: 'Keeps the largest page beyond the next 1', shows: { pages: [3, 1, 2, 1, 2] } },
  ],
  questions: [
    { q: 'Why is there only one candidate for each end?', a: 'The stretch has to hold the last 1 before the end and no other. Everything from that 1 to the end belongs to it, and if the largest number lies there, it is known. It is also the length, so the start is fixed.' },
    { q: 'What if the left part holds a number larger than the largest since the 1?', a: 'Then the candidate fails the check, because its sum is too large. If a longer stretch is complete, its largest number lies to the left of the 1, and the walk over the turned row finds it.' },
    { q: 'How many complete booklets can there be at most?', a: 'Each page that is not a 1 gives at most one candidate in each walk, and each 1 counts once. So there are fewer than 2 · n, and the answer stays small although there are 20 billion stretches.' },
  ],
  related: ['do-two-beginnings-hold-the-same-values', 'longest-stretch-without-repeats', 'count-stretches-with-given-sum'],
}
