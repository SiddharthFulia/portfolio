const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const add = (list) => list.reduce((sum, x) => sum + x, 0)
const placesOf = (shelf) => { const places = Array(shelf.length); shelf.forEach((volume, i) => { places[volume] = i }); return places }
const some = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`
// Volume 0 in the middle, 1 left of it, 2 right of it, and so on outwards
const outwards = (n) => { const shelf = Array(n), c = n >> 1; for (let k = 0; k < n; k++) shelf[k % 2 ? c - (k + 1) / 2 : c + k / 2] = k; return shelf }

export default {
  rank: 1009,
  title: 'Smallest missing number over all stretches',
  known: ['mex', 'contribution technique'],
  also: ['sum of mex over all subarrays', 'sum of mex of a permutation', 'minimum excluded value of every subarray'],
  level: 'hard',
  parts: { arrays: 'missing-and-repeated' },
  tags: ['counting', 'combinations', 'two pointers'],
  topics: ['arrays'],
  about: 'Volumes of a series stand mixed on a shelf. How far can you read with the books of each stretch, all added up?',

  task: [
    'A series has n volumes with the numbers 0 to n − 1. They stand on a shelf in mixed order, and `shelf` holds the number of the volume at each place.',
    'You borrow one or more volumes that stand side by side. Then you read them in the right order, beginning with volume 0, until the next volume is not among them. So with the volumes 1, 4 and 0 you read two of them, and without volume 0 you read none.',
    'Return how many volumes you read in all possible choices together, added up into one number.',
  ],
  call: {
    name: 'volumesRead',
    takes: { shelf: { type: 'int[]', label: 'Volume at each place', min: 0, max: 199999, least: 1, upTo: 200000, most: 9 } },
    gives: 'long',
    valid: ({ shelf }) => (new Set(shelf).size === shelf.length && shelf.every((x) => x < shelf.length) ? undefined : `With ${some(shelf.length, 'volume')} on the shelf, each number from 0 to ${shelf.length - 1} has to stand there once.`),
  },
  examples: [
    { in: { shelf: [3, 0, 2, 1, 4] }, out: 19, why: 'The five choices that begin at the first place let you read 0, 1, 1, 4 and 5 volumes, the four from the second on 1, 1, 3 and 3. All others lack volume 0. That makes 11 + 8.' },
    { in: { shelf: [1, 0] }, out: 3, why: 'With volume 1 alone you read nothing, with volume 0 alone one, and with both two.' },
    { in: { shelf: [0, 1, 2] }, out: 6, why: 'From the first place on you read 1, 2 and 3 volumes. Every other choice begins behind volume 0 and brings nothing.' },
  ],
  limits: [
    { is: '1 to 200,000 volumes', so: 'There are about 20 billion choices. Looking at each of them takes too long, even at one step each.' },
    { is: 'Every number stands on the shelf exactly once', so: 'So each volume has one place. The sum can reach 666,681,666,750,000, which needs 64 bits.' },
  ],
  hints: [
    'When do you read at least one volume? And when at least two? Say it with the places of volumes 0 and 1.',
    'Instead of asking each choice how far it gets, ask each volume k in how many choices it is read. What must such a choice contain?',
    'All volumes from 0 to k have to be in it. They lie between a first and a last place. How many choices cover this window, and how does the window change from k to k + 1?',
  ],
  asks: {
    views: { shelf: { type: 'row', label: 'the shelf' } },
    *steps({ shelf }) {
      const draw = (say, span, tone = {}) => ({ say, shelf: { cells: shelf, span: span ? { borrowed: span } : {}, tone } })
      yield draw('Five volumes of a series, 0 to 4, stand mixed on a shelf.')
      yield draw('Borrow the second to the fourth. You read volume 0, then 1, then 2. Volume 3 is missing, so that is 3.', [1, 3], { good: [1, 2, 3] })
      yield draw('Borrow the first three. You read volume 0 and have to stop, because 1 is missing. That is 1.', [0, 2], { good: [1], bad: [0, 2] })
      yield draw('Borrow the last three. Volume 0 is not among them, so you cannot even begin. That is 0.', [2, 4], { bad: [2, 3, 4] })
      yield draw('Volumes that do not stand side by side cannot be borrowed together.', undefined, { bad: [1, 3] })
      yield draw('There are 15 choices. Asked for is the sum of what they let you read: 19.')
    },
  },
  hidden: [
    { name: 'One volume', in: { shelf: [0] }, breaks: 'Forgetting the choice that takes the whole shelf. Here it is the only one, and it lets you read volume 0.' },
    { name: 'Backwards', in: { shelf: [4, 3, 2, 1, 0] }, breaks: 'A window that grows only to the right. All volumes come in from the left here.', catches: ['Grows the window to the right only'] },
    { name: 'Volumes 0 and 1 at the two ends', in: { shelf: [0, 3, 2, 4, 1] }, breaks: 'Passing over volumes that already lie inside the window. Only the whole shelf reaches volumes 1 to 4, and it is still worth one for each.', catches: ['Passes over volumes inside the window'] },
    { name: 'Outwards from the middle', in: { shelf: [5, 3, 1, 0, 2, 4] }, breaks: 'Looking at the place of each volume alone. Volume 3 is read only if 0, 1 and 2 are there as well.', catches: ['Counts each volume by itself', 'Grows the window to the right only'] },
    { name: 'Volume 0 at the end', in: { shelf: [2, 1, 3, 0] }, breaks: 'Beginning to read at the smallest volume that is there. Without volume 0 the result is 0.', catches: ['Reads from the smallest one on', 'Begins the window at the first place'] },
    { name: 'Largest size, in order', size: 200000, make: (r, n) => ({ shelf: range(0, n) }), want: ({ shelf: { length: n } }) => (n * (n + 1)) / 2, breaks: 'Looking at every choice. Only those that begin at the first place bring anything, and they bring 1, 2, 3 and so on.', catches: ['every-choice', 'Adds up in 32 bits', 'Reads from the smallest one on'] },
    { name: 'Largest size, backwards', size: 200000, make: (r, n) => ({ shelf: range(0, n).reverse() }), want: ({ shelf: { length: n } }) => (n * (n + 1)) / 2, breaks: 'The same from the other side: volume 0 stands at the far end, and most beginnings have a long way to it.', catches: ['every-choice', 'Grows the window to the right only'] },
    { name: 'Largest size, outwards from the middle', size: 200000, make: (r, n) => ({ shelf: outwards(n) }), want({ shelf: { length: n } }) { const m = n / 2; return (m * (m + 1) * (2 * m + 1)) / 3 + (m * (m + 1)) / 2 }, breaks: 'Sums in 32 bits. No shelf of this size brings more, about 667,000 billion.', catches: ['every-choice', 'Adds up in 32 bits'] },
    { name: 'Largest size, 0 and 1 at the ends', size: 200000, make: (r, n) => ({ shelf: [0, ...range(2, n), 1] }), want: ({ shelf: { length: n } }) => 2 * n - 1, breaks: 'Passing over what lies inside. After volume 1 the window is the whole shelf, and all others are inside it.', catches: ['every-choice', 'Passes over volumes inside the window', 'Counts each volume by itself'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Everything that only works for shelves with a pattern, and looking at every choice.', catches: ['every-choice', 'Counts each volume by itself', 'Grows the window to the right only'] },
  ],
  random: (r, n = r.int(1, 8)) => ({ shelf: r.shuffle(range(0, n)) }),
  worst: (n) => ({ shelf: outwards(n - (n % 2)) }),

  approaches: [
    {
      id: 'every-choice',
      name: 'Let every choice grow and read on',
      time: 'O(n²)', space: 'O(n)',
      cost: 'There are n · (n + 1) / 2 choices. Reading on costs at most n steps for each beginning, because the next volume only ever goes up.',
      idea: [
        'Take a place as the beginning and let the choice grow to the right, one volume at a time. Mark each new volume as borrowed.',
        'Remember which volume comes next in reading. When it is marked, go on to the one after it, as long as that works. What you have then read is the result of this choice, and a longer choice from the same place never lets you read less.',
      ],
      right: 'For each beginning all ends are tried, so no choice is left out. The marks are exactly the volumes of the current choice. The next volume stops at the first one without a mark, and that number is at the same time how many have been read, because counting begins at 0.',
      use: 'For a shelf of some thousand volumes, or to check a faster way.',
      views: { shelf: { type: 'row', label: 'shelf, places counted from 0' }, reads: { type: 'row', label: 'read, when the choice ends here', index: false } },
      *steps({ shelf }) {
        const n = shelf.length
        let total = 0
        yield { at: 'begin', say: 'Take each place as the beginning once and let the choice grow from there.', vars: { total }, shelf: { cells: shelf }, reads: { cells: shelf.map(() => null) } }
        for (let first = 0; first < n; first++) {
          const have = new Set(), reads = []
          let next = 0
          for (let last = first; last < n; last++) { have.add(shelf[last]); while (have.has(next)) next++; reads.push(next) }
          total += add(reads)
          yield {
            at: ['mark', ...(next ? ['read'] : []), 'add'],
            say: `${first === n - 1 ? `The last place alone lets you read ${reads[0]}.` : `From place ${first} on you can read ${reads.join(', ')}, depending on the end.`} ${next ? `That adds ${add(reads)}.` : 'Volume 0 does not stand there any more.'}`,
            vars: { total }, shelf: { cells: shelf, at: { first }, tone: { gone: range(0, first) } }, reads: { cells: [...range(0, first).map(() => null), ...reads], tone: { good: range(first, n).filter((i) => reads[i - first]) } },
          }
        }
        yield { at: 'end', say: `All choices together let you read ${some(total, 'volume')}.`, vars: { total }, shelf: { cells: shelf }, reads: { cells: shelf.map(() => null) } }
        return total
      },
      code: {
        python: `
def volumes_read(shelf):
    n = len(shelf)
    total = 0                                   #@ begin
    for first in range(n):
        have = [False] * (n + 1)
        unread = 0
        for last in range(first, n):
            have[shelf[last]] = True            #@ mark
            while have[unread]:
                unread += 1                     #@ read
            total += unread                     #@ add
    return total                                #@ end
`,
        js: `
function volumesRead(shelf) {
  const n = shelf.length;
  let total = 0;                                //@ begin
  for (let first = 0; first < n; first++) {
    const have = new Uint8Array(n + 1);
    let unread = 0;
    for (let last = first; last < n; last++) {
      have[shelf[last]] = 1;                    //@ mark
      while (have[unread]) unread++;            //@ read
      total += unread;                          //@ add
    }
  }
  return total;                                 //@ end
}
`,
        java: `
class Solution {
  static long volumesRead(int[] shelf) {
    int n = shelf.length;
    long total = 0;                             //@ begin
    for (int first = 0; first < n; first++) {
      boolean[] have = new boolean[n + 1];
      int unread = 0;
      for (int last = first; last < n; last++) {
        have[shelf[last]] = true;               //@ mark
        while (have[unread]) unread++;          //@ read
        total += unread;                        //@ add
      }
    }
    return total;                               //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long volumesRead(const vector<int>& shelf) {
  int n = shelf.size();
  long long total = 0;                          //@ begin
  for (int first = 0; first < n; first++) {
    vector<char> have(n + 1, 0);
    int unread = 0;
    for (int last = first; last < n; last++) {
      have[shelf[last]] = 1;                    //@ mark
      while (have[unread]) unread++;            //@ read
      total += unread;                          //@ add
    }
  }
  return total;                                 //@ end
}
`,
      },
    },
    {
      id: 'stop-at-each-volume',
      name: 'Count the choices that stop at each volume',
      time: 'O(n)', space: 'O(n)',
      cost: 'One walk to note the place of every volume, and one over the volumes with a few comparisons and a multiplication each.',
      idea: [
        'Sort the choices by the volume at which reading stops. If it stops at volume k, then 0 to k − 1 are there and k is not, and the choice is worth k.',
        'The volumes 0 to k − 1 lie in a window from `left` to `right`. Each choice has to cover it. If volume k lies behind the window, the choice must end before it. If it lies in front, the choice must begin after it. If it lies inside, no choice can avoid it, and nobody stops here.',
        'So multiply the possible beginnings by the possible ends and by k. Then let the window grow until it holds volume k too. Only the whole shelf never stops, and it is worth n.',
      ],
      right: 'Every choice except the whole shelf lacks some volume, and reading stops at the smallest one that is lacking. So it is counted once, for this volume and with the right worth. Beginnings and ends can be picked independently, because volume k lies on one side of the window and limits only that side.',
      use: 'When you also want to know how many choices stop at a certain volume.',
      views: { shelf: { type: 'row', label: 'shelf, places counted from 0' } },
      *steps({ shelf }) {
        const n = shelf.length, places = placesOf(shelf)
        let left = places[0], right = left, total = 0
        const draw = (tone = {}, span = {}) => ({ cells: shelf, tone, span })
        yield { at: ['place', 'begin'], say: `Without volume 0 a choice is worth nothing. It stands at place ${left}, and the window begins there.`, vars: { total }, shelf: draw({ now: [left] }) }
        for (let k = 1; k < n; k++) {
          const p = places[k], side = p > right ? 'behind' : p < left ? 'before' : 'inside'
          const first = side === 'before' ? [p + 1, left] : [0, left], last = side === 'behind' ? [right, p - 1] : [right, n - 1]
          const begins = first[1] - first[0] + 1, ends = last[1] - last[0] + 1, count = side === 'inside' ? 0 : begins * ends, tone = { kept: range(left, right + 1).filter((i) => i !== p), bad: [p] }
          total += k * count
          yield {
            at: side === 'inside' ? [] : side,
            say: side === 'inside' ? `Volume ${k} lies inside the window, so whoever has 0 to ${k - 1} has it too. Nobody stops here.` : `Stop at volume ${k}: ${some(begins, 'beginning')} and ${some(ends, 'end')} take ${k === 1 ? 'volume 0' : `0 to ${k - 1}`} but not ${k}. That adds ${begins} · ${ends} · ${k} = ${count * k}.`,
            vars: { k, total }, shelf: draw(tone, side === 'inside' ? { window: [left, right, 'kept'] } : { begin: [...first, 'pair'], end: [...last, 'now'] }),
          }
          left = Math.min(left, p); right = Math.max(right, p)
        }
        total += n
        yield { at: 'end', say: `The whole shelf never stops and is worth ${n}. Together that makes ${total}.`, vars: { total }, shelf: draw({ good: range(0, n) }) }
        return total
      },
      code: {
        python: `
def volumes_read(shelf):
    n = len(shelf)
    places = [0] * n
    for i, volume in enumerate(shelf):
        places[volume] = i                               #@ place
    left = right = places[0]                             #@ begin
    total = 0                                            #@ begin
    for k in range(1, n):
        p = places[k]
        if p > right:
            total += (left + 1) * (p - right) * k        #@ behind
            right = p                                    #@ behind
        elif p < left:
            total += (left - p) * (n - right) * k        #@ before
            left = p                                     #@ before
    return total + n                                     #@ end
`,
        js: `
function volumesRead(shelf) {
  const n = shelf.length, places = new Int32Array(n);
  for (let i = 0; i < n; i++) places[shelf[i]] = i;      //@ place
  let left = places[0], right = left, total = 0;         //@ begin
  for (let k = 1; k < n; k++) {
    const p = places[k];
    if (p > right) {
      total += (left + 1) * (p - right) * k;             //@ behind
      right = p;                                         //@ behind
    } else if (p < left) {
      total += (left - p) * (n - right) * k;             //@ before
      left = p;                                          //@ before
    }
  }
  return total + n;                                      //@ end
}
`,
        java: `
class Solution {
  static long volumesRead(int[] shelf) {
    int n = shelf.length;
    int[] places = new int[n];
    for (int i = 0; i < n; i++) places[shelf[i]] = i;    //@ place
    int left = places[0], right = left;                  //@ begin
    long total = 0;                                      //@ begin
    for (int k = 1; k < n; k++) {
      int p = places[k];
      if (p > right) {
        total += (left + 1L) * (p - right) * k;          //@ behind
        right = p;                                       //@ behind
      } else if (p < left) {
        total += (long) (left - p) * (n - right) * k;    //@ before
        left = p;                                        //@ before
      }
    }
    return total + n;                                    //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long volumesRead(const vector<int>& shelf) {
  int n = shelf.size();
  vector<int> places(n);
  for (int i = 0; i < n; i++) places[shelf[i]] = i;      //@ place
  int left = places[0], right = left;                    //@ begin
  long long total = 0;                                   //@ begin
  for (int k = 1; k < n; k++) {
    int p = places[k];
    if (p > right) {
      total += (left + 1LL) * (p - right) * k;           //@ behind
      right = p;                                         //@ behind
    } else if (p < left) {
      total += (long long)(left - p) * (n - right) * k;  //@ before
      left = p;                                          //@ before
    }
  }
  return total + n;                                      //@ end
}
`,
      },
    },
    {
      id: 'ask-each-volume',
      name: 'Ask each volume how often it is read',
      time: 'O(n)', space: 'O(n)',
      cost: 'Again one walk for the places and one over the volumes. Each volume takes two comparisons and one multiplication, and there are no special cases.',
      idea: [
        'The sum counts every volume once for each choice in which it is read. So go the other way round and ask each volume k: in how many choices is it read?',
        'It is read when all of 0 to k are there. They lie in a window from `left` to `right`, and a choice covers it when it begins at `left` or earlier and ends at `right` or later. That makes `left + 1` beginnings times `n − right` ends.',
        'For the next volume the window only has to grow, to the left, to the right or not at all. Add up the products, and that is the answer.',
      ],
      right: 'A choice that lets you read m volumes is counted for the volumes 0 to m − 1, so m times in all, which is its worth. And volume k is counted for exactly those choices that hold the window, since a choice has no gaps: with the first and the last place of the window it holds everything between them.',
      use: 'The one to remember. Whenever a sum runs over all stretches, try to ask the single things how often they count.',
      views: { shelf: { type: 'row', label: 'shelf, places counted from 0' }, times: { type: 'row', label: 'how often volume 0, 1, 2 … is read' } },
      *steps({ shelf }) {
        const n = shelf.length, places = placesOf(shelf), times = Array(n).fill(null)
        let left = n, right = -1, total = 0
        yield { at: ['place', 'begin'], say: 'Note the place of each volume. Then ask one after the other, beginning with volume 0.', vars: { total }, shelf: { cells: shelf }, times: { cells: [...times] } }
        for (let k = 0; k < n; k++) {
          const p = places[k], grows = !k ? 'The window begins there' : p < left ? 'The window grows to the left' : p > right ? 'The window grows to the right' : 'It lies inside the window already'
          left = Math.min(left, p); right = Math.max(right, p)
          const count = (left + 1) * (n - right)
          total += count; times[k] = count
          yield {
            at: ['grow', 'count'],
            say: `Volume ${k} stands at place ${p}. ${grows}. ${some(left + 1, 'beginning')} times ${some(n - right, 'end')}: it is read ${count === 1 ? 'once' : `${count} times`}.`,
            vars: { k, left, right, total }, shelf: { cells: shelf, tone: { now: [p], kept: range(left, right + 1).filter((i) => i !== p) }, span: { begin: [0, left, 'pair'], end: [right, n - 1, 'now'] } }, times: { cells: [...times], tone: { now: [k] } },
          }
        }
        yield { at: 'end', say: `Every volume has answered. ${times.join(' + ')} = ${total}.`, vars: { total }, shelf: { cells: shelf }, times: { cells: [...times], tone: { good: range(0, n) } } }
        return total
      },
      code: {
        python: `
def volumes_read(shelf):
    n = len(shelf)
    places = [0] * n
    for i, volume in enumerate(shelf):
        places[volume] = i                               #@ place
    left, right, total = n, -1, 0                        #@ begin
    for p in places:
        left = min(left, p)                              #@ grow
        right = max(right, p)                            #@ grow
        total += (left + 1) * (n - right)                #@ count
    return total                                         #@ end
`,
        js: `
function volumesRead(shelf) {
  const n = shelf.length, places = new Int32Array(n);
  for (let i = 0; i < n; i++) places[shelf[i]] = i;      //@ place
  let left = n, right = -1, total = 0;                   //@ begin
  for (const p of places) {
    left = Math.min(left, p);                            //@ grow
    right = Math.max(right, p);                          //@ grow
    total += (left + 1) * (n - right);                   //@ count
  }
  return total;                                          //@ end
}
`,
        java: `
class Solution {
  static long volumesRead(int[] shelf) {
    int n = shelf.length;
    int[] places = new int[n];
    for (int i = 0; i < n; i++) places[shelf[i]] = i;    //@ place
    int left = n, right = -1;                            //@ begin
    long total = 0;                                      //@ begin
    for (int p : places) {
      left = Math.min(left, p);                          //@ grow
      right = Math.max(right, p);                        //@ grow
      total += (left + 1L) * (n - right);                //@ count
    }
    return total;                                        //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

long long volumesRead(const vector<int>& shelf) {
  int n = shelf.size();
  vector<int> places(n);
  for (int i = 0; i < n; i++) places[shelf[i]] = i;      //@ place
  int left = n, right = -1;                              //@ begin
  long long total = 0;                                   //@ begin
  for (int p : places) {
    left = min(left, p);                                 //@ grow
    right = max(right, p);                               //@ grow
    total += (left + 1LL) * (n - right);                 //@ count
  }
  return total;                                          //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Grows the window to the right only',
      js: `
function volumesRead(shelf) {
  const n = shelf.length, places = [];
  shelf.forEach((volume, i) => { places[volume] = i; });
  const left = places[0];
  let right = left, total = 0;
  for (const p of places) {
    right = Math.max(right, p);
    total += (left + 1) * (n - right);
  }
  return total;
}
`,
    },
    {
      name: 'Passes over volumes inside the window',
      js: `
function volumesRead(shelf) {
  const n = shelf.length, places = [];
  shelf.forEach((volume, i) => { places[volume] = i; });
  let left = n, right = -1, total = 0;
  for (const p of places) {
    if (p > left && p < right) continue;
    left = Math.min(left, p);
    right = Math.max(right, p);
    total += (left + 1) * (n - right);
  }
  return total;
}
`,
    },
    {
      name: 'Counts each volume by itself',
      js: `
function volumesRead(shelf) {
  const n = shelf.length;
  let total = 0;
  for (let i = 0; i < n; i++) total += (i + 1) * (n - i);
  return total;
}
`,
    },
    {
      name: 'Begins the window at the first place',
      js: `
function volumesRead(shelf) {
  const n = shelf.length, places = [];
  shelf.forEach((volume, i) => { places[volume] = i; });
  let left = 0, right = 0, total = 0;
  for (const p of places) {
    left = Math.min(left, p);
    right = Math.max(right, p);
    total += (left + 1) * (n - right);
  }
  return total;
}
`,
    },
    {
      name: 'Reads from the smallest one on',
      js: `
function volumesRead(shelf) {
  const n = shelf.length, places = [];
  shelf.forEach((volume, i) => { places[volume] = i; });
  let total = 0;
  for (let k = 0, left = n, right = -1; k < n; k++) {
    left = Math.min(left, places[k]);
    right = Math.max(right, places[k]);
    total += (left + 1) * (n - right);
  }
  const before = places[0], behind = n - 1 - before;
  return total + (before * (before + 1)) / 2 + (behind * (behind + 1)) / 2;
}
`,
    },
    {
      name: 'Adds up in 32 bits',
      js: `
function volumesRead(shelf) {
  const n = shelf.length, places = [];
  shelf.forEach((volume, i) => { places[volume] = i; });
  let left = n, right = -1, total = 0;
  for (const p of places) {
    left = Math.min(left, p);
    right = Math.max(right, p);
    total = (total + Math.imul(left + 1, n - right)) | 0;
  }
  return total;
}
`,
    },
  ],
  mistakes: [
    { title: 'Growing to one side only', text: 'The next volume can stand in front of the window as well as behind it. Both ends have to be looked at each time, and the number of beginnings shrinks when the left end moves.', wrong: 'Grows the window to the right only', shows: { shelf: [1, 0] } },
    { title: 'Passing over volumes inside', text: 'A volume inside the window leaves the window as it is, but it is read all the same. It adds the same product once more.', wrong: 'Passes over volumes inside the window', shows: { shelf: [0, 3, 2, 4, 1] } },
    { title: 'Counting each volume by itself', text: 'How many choices hold volume k is quickly counted from its place. But being there is not enough: you get to it only when all smaller ones are there too.', wrong: 'Counts each volume by itself', shows: { shelf: [5, 3, 1, 0, 2, 4] } },
    { title: 'Beginning at another volume', text: 'With the volumes 1 and 2 you read nothing, because reading begins at 0. A choice without volume 0 is worth 0, not 1 and not 2.', wrong: 'Reads from the smallest one on', shows: { shelf: [2, 1, 3, 0] } },
    { title: 'A product in 32 bits', text: 'In Java and C++ it is not enough that `total` has 64 bits. Two numbers of 100,000 already give 10 billion, so one of the factors has to be a 64-bit number before they are multiplied.' },
  ],
  questions: [
    { q: 'What if a volume can stand on the shelf twice?', a: 'Then there is no single window for 0 to k any more, and the count gets much harder. You can move the right end along and keep for every beginning how far it gets. These numbers form blocks that change together.' },
    { q: 'And if some numbers are missing from the shelf?', a: 'Stop at the first number that is missing. Nobody can read past it, so all larger volumes add nothing. For the smaller ones the window works as before.' },
    { q: 'Why is a choice with m volumes read counted m times?', a: 'Because each of the volumes 0 to m − 1 counts it once. A number m is the same as a row of m ones, and the sum can be taken by choices or by volumes.' },
    { q: 'Which shelf gives the largest sum?', a: 'The one with volume 0 in the middle and the others growing outwards in turn. Then the window stays as small as it can be and as far from both ends as possible.' },
  ],
  related: ['smallest-missing-positive-number', 'sum-of-all-stretch-minimums', 'sum-of-all-stretches', 'missing-number-from-zero-to-n'],
}
