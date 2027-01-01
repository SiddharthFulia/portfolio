const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const a = (x) => (/^(8|11|18|8\d)$/.test(x) ? `an ${x}` : `a ${x}`)
const and = (list) => list.join(', ').replace(/, ([^,]*)$/, ' and $1')
const told = (missing) => (missing.length ? `${and(missing)} ${missing.length === 1 ? 'is' : 'are'} missing` : 'No number is missing')

export default {
  rank: 670,
  title: 'All numbers that are missing',
  known: ['marking in place'],
  also: ['find all numbers disappeared in an array', 'find all missing numbers', 'missing elements from 1 to n'],
  level: 'easy',
  sections: ['hashing'],
  tags: ['hash set', 'counting'],
  topics: ['arrays', 'hash-tables'],
  about: 'A list of n numbers between 1 and n holds some of them twice. Name every number from 1 to n that never occurs.',

  task: [
    'A sticker album has n places with the numbers 1 to n. You have bought exactly n stickers, but as always some of them are there twice or more often. So some places stay empty.',
    'You get the numbers of your stickers as a list `stickers`, in any order. Return the numbers of all places that stay empty, from small to large. If the album is full, return an empty list.',
    'The list is not needed afterwards, so you may change it. Can you do it without a second list next to the answer?',
  ],
  call: {
    name: 'emptyPlaces',
    takes: { stickers: { type: 'int[]', label: 'Stickers', min: 1, max: 50000, least: 1, upTo: 50000, most: 8 } },
    gives: 'int[]',
    valid: ({ stickers }) => (stickers.some((x) => x > stickers.length) ? `Stickers: with ${stickers.length} of them the numbers go from 1 to ${stickers.length}.` : undefined),
  },
  examples: [
    { in: { stickers: [4, 3, 7, 3, 2, 8, 2, 3] }, out: [1, 5, 6], why: 'Eight stickers for eight places. The 2 is there twice and the 3 three times, so three places stay empty.' },
    { in: { stickers: [1, 1] }, out: [2], why: 'The first number is there, the last one is not. It counts like any other.' },
    { in: { stickers: [3, 1, 2] }, out: [], why: 'No sticker twice, so nothing is missing.' },
    { in: { stickers: [5, 5, 5, 5, 5] }, out: [1, 2, 3, 4], why: 'Bad luck: five times the same sticker.' },
  ],
  limits: [
    { is: '1 to 50,000 stickers', so: 'Searching the whole pile again for every number would be up to 2.5 billion looks.' },
    { is: 'Each number between 1 and n', so: 'So every sticker number is also the number of a place in the list. That is worth a thought.' },
  ],
  hints: [
    'Take a sheet of paper with the numbers 1 to n and tick off each sticker. What is left over at the end?',
    'The ticks need one mark for each place from 1 to n. The row of stickers has just as many places. Could the row hold the marks itself?',
    'Turn over the sticker that lies at place 4 to say “there is a 4 somewhere”. In code, turning over means a minus sign: the number can still be read, and the sign is the tick.',
  ],
  asks: {
    views: { album: { type: 'row', label: 'places in the album', index: false }, stickers: { type: 'row', label: 'your stickers', index: false } },
    *steps({ stickers }) {
      const n = stickers.length, all = range(1, n + 1)
      const draw = (say, album = {}, mine = {}) => ({ say, album: { cells: all, tone: album }, stickers: { cells: stickers, tone: mine } })
      yield draw('The album has 8 places, and you have bought 8 stickers.')
      yield draw('There is a sticker for place 4, so this place is filled.', { pair: [3] }, { pair: [0] })
      yield draw('The 3 is there three times. It fills one place, the other two are of no use.', { pair: [2] }, { pair: [1], bad: [3, 7] })
      yield draw('There is no 1, no 5 and no 6. These places stay empty.', { good: [0, 4, 5] })
      yield draw('How often a number is there does not matter. Only the missing ones are asked for: 1, 5 and 6, in this order.', { good: [0, 4, 5] })
    },
  },
  hidden: [
    { name: 'One sticker, one place', in: { stickers: [1] }, breaks: 'Code that takes it for granted that there is more than one. Here there is just one.' },
    { name: 'Only the first is missing', in: { stickers: [2, 3, 4, 2] }, breaks: 'Code that skips a sticker that is turned over already.', catches: ['Turns a sticker back when its number comes again', 'Looks only between the smallest and the largest sticker', 'Returns the stickers that lie face up, not their places', 'Skips a sticker that is turned over already'] },
    { name: 'Only the last is missing', in: { stickers: [3, 1, 2, 1] }, breaks: 'Code that looks only between the smallest and the largest sticker.', catches: ['Turns a sticker back when its number comes again', 'Looks only between the smallest and the largest sticker', 'Returns the stickers that lie face up, not their places', 'Skips a sticker that is turned over already'] },
    { name: 'Everything there, backwards', in: { stickers: [6, 5, 4, 3, 2, 1] }, breaks: 'Code that skips a sticker that is turned over already.', catches: ['Skips a sticker that is turned over already'] },
    { name: 'All of them pairs', in: { stickers: [2, 4, 6, 2, 4, 6] }, breaks: 'Code that turns a sticker back when its number comes again.', catches: ['Turns a sticker back when its number comes again', 'Looks only between the smallest and the largest sticker', 'Returns the stickers that lie face up, not their places'] },
    { name: 'Always the first sticker', in: { stickers: [1, 1, 1, 1] }, breaks: 'Code that returns the stickers that lie face up, not their places.', catches: ['Turns a sticker back when its number comes again', 'Looks only between the smallest and the largest sticker', 'Returns the stickers that lie face up, not their places'] },
    { name: 'A gap of three', in: { stickers: [1, 5, 1, 5, 6, 6] }, breaks: 'Code that turns a sticker back when its number comes again.', catches: ['Turns a sticker back when its number comes again', 'Returns the stickers that lie face up, not their places'] },
    { name: 'Random, size 50,000', size: 50000, make: 'random', breaks: 'Ways that are right but too slow. “Search the pile for each number” runs out of time here in Python.', catches: ['search-the-pile: python', 'Turns a sticker back when its number comes again', 'Returns the stickers that lie face up, not their places', 'Skips a sticker that is turned over already'], near: ['search-the-pile: js, cpp'] },
    { name: 'Hardest, size 50,000', size: 50000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Search the pile for each number” runs out of time here in Python.', catches: ['search-the-pile: python', 'Turns a sticker back when its number comes again', 'Looks only between the smallest and the largest sticker', 'Returns the stickers that lie face up, not their places'], near: ['search-the-pile: js, cpp'] },
  ],
  random: (r, n = r.int(1, 8)) => ({ stickers: r.ints(n, 1, n) }),
  worst: (n) => ({ stickers: Array(n).fill(1) }),

  approaches: [
    {
      id: 'search-the-pile',
      name: 'Search the pile for each number',
      time: 'O(n²)', space: 'O(1)',
      cost: 'For each of the n numbers the pile is searched, up to n stickers long. A missing number costs a full search, because only the end shows that it is not there.',
      idea: 'Go through the album from place 1 to place n. For each place, look through the whole pile for its sticker. If you come to the end of the pile without finding it, write the number down.',
      right: 'Every number from 1 to n is searched for once, and a search only fails if the number is nowhere in the pile. The numbers come in order, so the answer is in order too.',
      use: 'For a small pile. It is what you would do by hand with ten stickers.',
      views: { album: { type: 'row', label: 'places in the album', index: false }, stickers: { type: 'row', label: 'your stickers', index: false }, missing: { type: 'items', label: 'missing' } },
      *steps({ stickers }) {
        const n = stickers.length, all = range(1, n + 1), missing = [], empty = () => missing.map((x) => x - 1)
        yield { at: 'begin', say: 'Nothing has been searched for yet.', vars: {}, album: { cells: all }, stickers: { cells: stickers }, missing: { cells: [] } }
        for (const number of all) {
          const spot = stickers.indexOf(number)
          if (spot < 0) missing.push(number)
          yield {
            at: spot < 0 ? ['search', 'write'] : 'search',
            say: spot < 0 ? `Is there ${a(number)}? All ${n} stickers were looked at, and none is ${a(number)}. Write it down.` : `Is there ${a(number)}? Yes, sticker ${spot + 1} of the pile. ${spot + 1 < n ? 'The rest need not be looked at.' : 'It was the last one.'}`,
            vars: { number },
            album: { cells: all, tone: { good: empty(), pair: spot < 0 ? [] : [number - 1] } },
            stickers: { cells: stickers, tone: spot < 0 ? { gone: range(0, n) } : { gone: range(0, spot), pair: [spot] } },
            missing: { cells: missing, tone: spot < 0 ? { good: [missing.length - 1] } : {} },
          }
        }
        yield { at: 'end', say: `Every place was tried. ${told(missing)}.`, vars: {}, album: { cells: all, tone: { good: empty() } }, stickers: { cells: stickers }, missing: { cells: missing } }
        return missing
      },
      code: {
        python: `
def empty_places(stickers):
    missing = []                               #@ begin
    for number in range(1, len(stickers) + 1):
        if number not in stickers:             #@ search
            missing.append(number)             #@ write
    return missing                             #@ end
`,
        js: `
function emptyPlaces(stickers) {
  const missing = [];                          //@ begin
  for (let number = 1; number <= stickers.length; number++) {
    if (!stickers.includes(number)) {          //@ search
      missing.push(number);                    //@ write
    }
  }
  return missing;                              //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] emptyPlaces(int[] stickers) {
    List<Integer> missing = new ArrayList<>();   //@ begin
    for (int number = 1; number <= stickers.length; number++) {
      if (!holds(stickers, number)) {            //@ search
        missing.add(number);                     //@ write
      }
    }
    return missing.stream().mapToInt(Integer::intValue).toArray();   //@ end
  }

  static boolean holds(int[] stickers, int number) {
    for (int sticker : stickers) {
      if (sticker == number) return true;
    }
    return false;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> emptyPlaces(vector<int>& stickers) {
  int n = stickers.size();
  vector<int> missing;                                  //@ begin
  for (int number = 1; number <= n; number++) {
    auto spot = find(stickers.begin(), stickers.end(), number);   //@ search
    if (spot == stickers.end()) missing.push_back(number);        //@ write
  }
  return missing;                                       //@ end
}
`,
      },
    },
    {
      id: 'tick-off',
      name: 'Tick the numbers off on a sheet',
      time: 'O(n)', space: 'O(n)',
      cost: 'One walk along the stickers and one along the sheet. The sheet has one box for each number.',
      idea: [
        'The search is slow because the pile is in no order. So do not search. Take a sheet with a box for each number from 1 to n.',
        'Go through the pile once. Each sticker says itself which box to tick: a 7 ticks box 7. If there is a tick already, nothing changes.',
        'Then go along the sheet. The boxes without a tick are the answer.',
      ],
      right: 'A box is ticked exactly when at least one sticker has its number. So a box that stays empty belongs to a number that never came. Reading the boxes from left to right gives the numbers from small to large.',
      use: 'When the list must not be changed, or when plain code matters more than some memory.',
      views: { stickers: { type: 'row', label: 'your stickers', index: false }, numbers: { type: 'row', label: 'numbers', index: false }, seen: { type: 'row', label: 'seen: the ticks', index: false } },
      *steps({ stickers }) {
        const n = stickers.length, all = range(1, n + 1), seen = Array(n).fill(false)
        const ticks = () => seen.map((x) => (x ? '✓' : ''))
        const done = () => range(0, n).filter((i) => seen[i])
        yield { at: 'begin', say: `A sheet with ${n} empty boxes, one for each number.`, vars: {}, stickers: { cells: stickers }, numbers: { cells: all }, seen: { cells: ticks() } }
        for (let i = 0; i < n; i++) {
          const x = stickers[i], again = seen[x - 1]
          seen[x - 1] = true
          yield { at: 'tick', say: again ? `Another ${x}. Its box has a tick already, so nothing changes.` : `The sticker is ${a(x)}, so tick box ${x}.`, vars: { sticker: x }, stickers: { cells: stickers, tone: { kept: range(0, i), now: [i] } }, numbers: { cells: all, tone: { now: [x - 1] } }, seen: { cells: ticks(), tone: { kept: done(), now: [x - 1] } } }
        }
        const missing = all.filter((x) => !seen[x - 1])
        yield { at: missing.length ? ['read', 'take'] : 'read', say: `The pile is through. Now read the sheet: ${missing.length ? `${missing.length === 1 ? 'the box' : 'the boxes'} without a tick ${missing.length === 1 ? 'is' : 'are'} ${and(missing)}` : 'every box has a tick'}.`, vars: {}, stickers: { cells: stickers }, numbers: { cells: all, tone: { good: missing.map((x) => x - 1) } }, seen: { cells: ticks(), tone: { kept: done(), good: missing.map((x) => x - 1) } } }
        yield { at: 'end', say: `${told(missing)}.`, vars: { missing }, stickers: { cells: stickers }, numbers: { cells: all, tone: { good: missing.map((x) => x - 1) } }, seen: { cells: ticks() } }
        return missing
      },
      code: {
        python: `
def empty_places(stickers):
    n = len(stickers)
    seen = [False] * (n + 1)              #@ begin
    for sticker in stickers:
        seen[sticker] = True              #@ tick
    missing = []
    for number in range(1, n + 1):
        if not seen[number]:              #@ read
            missing.append(number)        #@ take
    return missing                        #@ end
`,
        js: `
function emptyPlaces(stickers) {
  const n = stickers.length;
  const seen = Array(n + 1).fill(false);  //@ begin
  for (const sticker of stickers) {
    seen[sticker] = true;                 //@ tick
  }
  const missing = [];
  for (let number = 1; number <= n; number++) {
    if (!seen[number]) {                  //@ read
      missing.push(number);               //@ take
    }
  }
  return missing;                         //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] emptyPlaces(int[] stickers) {
    int n = stickers.length;
    boolean[] seen = new boolean[n + 1];  //@ begin
    for (int sticker : stickers) {
      seen[sticker] = true;               //@ tick
    }
    List<Integer> missing = new ArrayList<>();
    for (int number = 1; number <= n; number++) {
      if (!seen[number]) {                //@ read
        missing.add(number);              //@ take
      }
    }
    return missing.stream().mapToInt(Integer::intValue).toArray();   //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> emptyPlaces(vector<int>& stickers) {
  int n = stickers.size();
  vector<bool> seen(n + 1, false);        //@ begin
  for (int sticker : stickers) {
    seen[sticker] = true;                 //@ tick
  }
  vector<int> missing;
  for (int number = 1; number <= n; number++) {
    if (!seen[number]) {                  //@ read
      missing.push_back(number);          //@ take
    }
  }
  return missing;                         //@ end
}
`,
      },
    },
    {
      id: 'turn-stickers-over',
      name: 'Let the row be the notepad',
      time: 'O(n)', space: 'O(1)',
      cost: 'Two walks of n steps. Next to the answer there is no second list: the marks are the signs of the numbers that are there anyway.',
      idea: [
        'Lay the n stickers in a row. The row has the places 1 to n, just as many as the sheet has boxes. So the sheet is not needed.',
        'A sticker with a 4 on it says: turn over what lies at place 4. **Which sticker lies there does not matter**, turning it over is a tick for the place. A place whose sticker is turned over already stays as it is.',
        'In code a turned sticker is a number with a minus sign. The number behind the sign can still be read, and it is needed when its own turn comes. This way changes the list. Place 4 is `stickers[3]`, because lists count from 0.',
      ],
      right: 'The sticker at place p is turned over exactly when some sticker says p. The sign speaks about the place, the number about the sticker, so the two never get in each other’s way. After the first walk, a sticker that still lies face up marks a place that nobody named.',
      use: 'When memory is short and the list may be changed. A third walk that takes all the minus signs off again brings the old list back.',
      views: { places: { type: 'row', label: 'place in the row', index: false }, stickers: { type: 'row', label: 'stickers, a minus means turned over', index: false }, missing: { type: 'items', label: 'missing' } },
      *steps({ stickers }) {
        const n = stickers.length, all = range(1, n + 1), row = [...stickers], missing = []
        const turned = () => range(0, n).filter((i) => row[i] < 0)
        yield { at: 'begin', say: `${n} stickers in a row, on the places 1 to ${n}. All of them lie face up.`, vars: {}, places: { cells: all }, stickers: { cells: row }, missing: { cells: [] } }
        for (let i = 0; i < n; i++) {
          const x = Math.abs(row[i]), read = row[i] < 0 ? `Place ${i + 1}: turned over, but still ${a(x)}` : `Place ${i + 1}: ${a(x)}`, done = row[x - 1] < 0, other = Math.abs(row[x - 1])
          row[x - 1] = -other
          yield {
            at: ['number', 'turn'],
            say: done ? `${read}. The sticker at place ${x} was turned over before, so leave it.` : `${read}. So turn over the sticker at place ${x}${x === i + 1 ? ', which is this very one' : other === x ? '' : `. That it is ${a(other)} does not matter`}.`,
            vars: { number: x },
            places: { cells: all, tone: { now: [x - 1] } },
            stickers: { cells: row, at: { i }, tone: { kept: turned(), pair: [i], now: [x - 1] } },
          }
        }
        for (let i = 0; i < n; i++) {
          if (row[i] > 0) missing.push(i + 1)
          yield {
            at: row[i] > 0 ? ['check', 'write'] : 'check',
            say: row[i] > 0 ? `Place ${i + 1} still lies face up. Nobody named it, so ${i + 1} is missing. The ${row[i]} on the sticker does not matter.` : `Place ${i + 1} is turned over, so there is ${a(i + 1)} somewhere.`,
            vars: { place: i + 1 },
            places: { cells: all, tone: { good: missing.map((x) => x - 1), now: row[i] > 0 ? [] : [i] } },
            stickers: { cells: row, at: { i }, tone: { kept: turned(), good: missing.map((x) => x - 1) } },
            missing: { cells: missing, tone: row[i] > 0 ? { good: [missing.length - 1] } : {} },
          }
        }
        yield { at: 'end', say: `${told(missing)}.`, vars: {}, places: { cells: all, tone: { good: missing.map((x) => x - 1) } }, stickers: { cells: row, tone: { kept: turned(), good: missing.map((x) => x - 1) } }, missing: { cells: missing } }
        return missing
      },
      code: {
        python: `
def empty_places(stickers):
    n = len(stickers)                              #@ begin
    for i in range(n):
        number = abs(stickers[i])                  #@ number
        stickers[number - 1] = -abs(stickers[number - 1])   #@ turn
    missing = []
    for i in range(n):
        if stickers[i] > 0:                        #@ check
            missing.append(i + 1)                  #@ write
    return missing                                 #@ end
`,
        js: `
function emptyPlaces(stickers) {
  const n = stickers.length;                       //@ begin
  for (let i = 0; i < n; i++) {
    const number = Math.abs(stickers[i]);          //@ number
    stickers[number - 1] = -Math.abs(stickers[number - 1]);   //@ turn
  }
  const missing = [];
  for (let i = 0; i < n; i++) {
    if (stickers[i] > 0) {                         //@ check
      missing.push(i + 1);                         //@ write
    }
  }
  return missing;                                  //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] emptyPlaces(int[] stickers) {
    int n = stickers.length;                       //@ begin
    for (int i = 0; i < n; i++) {
      int number = Math.abs(stickers[i]);          //@ number
      stickers[number - 1] = -Math.abs(stickers[number - 1]);   //@ turn
    }
    List<Integer> missing = new ArrayList<>();
    for (int i = 0; i < n; i++) {
      if (stickers[i] > 0) {                       //@ check
        missing.add(i + 1);                        //@ write
      }
    }
    return missing.stream().mapToInt(Integer::intValue).toArray();   //@ end
  }
}
`,
        cpp: `
#include <cstdlib>
#include <vector>
using namespace std;

vector<int> emptyPlaces(vector<int>& stickers) {
  int n = stickers.size();                         //@ begin
  for (int i = 0; i < n; i++) {
    int number = abs(stickers[i]);                 //@ number
    stickers[number - 1] = -abs(stickers[number - 1]);   //@ turn
  }
  vector<int> missing;
  for (int i = 0; i < n; i++) {
    if (stickers[i] > 0) {                         //@ check
      missing.push_back(i + 1);                    //@ write
    }
  }
  return missing;                                  //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Turns a sticker back when its number comes again',
      js: `
function emptyPlaces(stickers) {
  for (let i = 0; i < stickers.length; i++) {
    const number = Math.abs(stickers[i]);
    stickers[number - 1] = -stickers[number - 1];
  }
  const missing = [];
  stickers.forEach((x, i) => { if (x > 0) missing.push(i + 1); });
  return missing;
}
`,
    },
    {
      name: 'Looks only between the smallest and the largest sticker',
      js: `
function emptyPlaces(stickers) {
  const row = [...stickers].sort((a, b) => a - b), missing = [];
  for (let i = 1; i < row.length; i++) {
    for (let x = row[i - 1] + 1; x < row[i]; x++) missing.push(x);
  }
  return missing;
}
`,
    },
    {
      name: 'Returns the stickers that lie face up, not their places',
      js: `
function emptyPlaces(stickers) {
  for (let i = 0; i < stickers.length; i++) {
    const number = Math.abs(stickers[i]);
    stickers[number - 1] = -Math.abs(stickers[number - 1]);
  }
  return stickers.filter((x) => x > 0).sort((a, b) => a - b);
}
`,
    },
    {
      name: 'Skips a sticker that is turned over already',
      js: `
function emptyPlaces(stickers) {
  for (let i = 0; i < stickers.length; i++) {
    if (stickers[i] < 0) continue;
    const number = stickers[i];
    stickers[number - 1] = -Math.abs(stickers[number - 1]);
  }
  const missing = [];
  stickers.forEach((x, i) => { if (x > 0) missing.push(i + 1); });
  return missing;
}
`,
    },
  ],
  mistakes: [
    { title: 'Turning a sticker twice', text: 'The second 2 would turn the sticker at place 2 face up again, and then 2 seems to be missing. Turning over has to mean “make it negative”, not “change the sign”.', wrong: 'Turns a sticker back when its number comes again', shows: { stickers: [2, 2, 1] } },
    { title: 'Not reading a turned sticker any more', text: 'A minus sign says something about the place. The number on the sticker still has to be read when its turn comes, without the sign.', wrong: 'Skips a sticker that is turned over already', shows: { stickers: [2, 1] } },
    { title: 'Giving back what lies face up', text: 'The answer is the number of the place, not the number on the sticker there. The sticker has been read already, so its own number is not missing.', wrong: 'Returns the stickers that lie face up, not their places', shows: { stickers: [3, 3, 3] } },
    { title: 'Forgetting both ends', text: 'After sorting, the gaps between neighbours are easy to see. But what is missing before the first or after the last sticker lies in no gap.', wrong: 'Looks only between the smallest and the largest sticker', shows: { stickers: [2, 2] } },
  ],
  questions: [
    { q: 'How many places usually stay empty?', a: 'More than most people think: about 37 of 100 if you buy 100 stickers at random. To fill all 100 places you need about 519 stickers on average. This is known as the coupon collector’s problem.' },
    { q: 'Why does it matter that the numbers go from 1 to n?', a: 'Because then every number is also a place of the list. With larger numbers there would be no place to turn over, and you would need a set.' },
    { q: 'Is a list that I may change really no extra memory?', a: 'It is memory that is there anyway. The trick uses one bit of each number that nobody needs, the sign. If the list belongs to somebody else, take off the signs at the end or use a sheet of ticks.' },
    { q: 'Can I find the numbers that are there twice in the same way?', a: 'Yes. When a sticker tells you to turn over a place that is turned over already, its number has come before. Note it at that moment. A number that is there three times gets noted twice, so take out repeats at the end.' },
    { q: 'What if a 0 can occur?', a: 'A 0 has no minus sign. Say the numbers go from 0 to n − 1. Then mark a place by adding n to it, once. A number of n or more is a mark, and its remainder when divided by n is the old number.' },
  ],
  related: ['smallest-missing-positive-number', 'missing-number-from-zero-to-n', 'find-the-repeated-number'],
}
