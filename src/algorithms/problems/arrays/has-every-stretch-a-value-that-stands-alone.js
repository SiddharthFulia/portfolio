const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const some = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`
// 1 2 1 3 1 2 1 4 and so on: the only one that stands alone is always in the middle
const ruler = (n) => range(1, n + 1).map((i) => 32 - Math.clz32(i & -i))
// 1 2 1 3 2 4 3 5 4 and so on: the only one that stands alone is always the last but one
const late = (n) => range(0, n).map((i) => (i % 2 ? (i + 3) / 2 : Math.max(1, i / 2)))
const twinsOf = (signs, first = 0, last = signs.length - 1) => signs.map((x, i) => (i < first || i > last ? [] : range(first, last + 1).filter((j) => j !== i && signs[j] === x)))

export default {
  rank: 1022,
  title: 'Has every stretch a value that stands alone',
  also: ['non-boring sequence', 'every subarray has a unique element', 'every contiguous part has a unique element'],
  level: 'very hard',
  sections: ['hashing', 'offline-methods'],
  parts: { arrays: 'missing-and-repeated', hashing: 'duplicates-and-sets' },
  tags: ['divide and conquer', 'segment tree', 'sweep line'],
  topics: ['arrays', 'segment-trees', 'divide-conquer'],
  about: 'Signs stand along a trail. Can friends agree on a meeting point on every section, a symbol that they pass exactly once?',

  task: [
    'Along a trail stand signs with symbols. `signs` lists the symbols from the beginning to the end as numbers. The same symbol can stand in several places.',
    'Friends often walk only a section of the trail, from some sign to the same or any later one, and want to agree on a place to meet. That works if the section has at least one symbol that stands on it exactly once. “At the owl” is clear then.',
    'Return `true` if this works on every possible section, and `false` if there is a section on which no symbol stands exactly once.',
  ],
  call: {
    name: 'canAlwaysMeet',
    takes: { signs: { type: 'int[]', label: 'Symbols along the trail', min: 1, max: 100000, least: 1, upTo: 100000, most: 9 } },
    gives: 'bool',
  },
  examples: [
    { in: { signs: [6, 2, 6, 3, 7, 4, 3, 4, 7] }, out: false, why: 'On the section 3 7 4 3 4 7 each symbol stands twice. Everywhere else there is a place to meet, on the whole trail for example at the 2.' },
    { in: { signs: [8, 5, 8, 1, 5, 8] }, out: true, why: 'Every section with the 1 can use the 1. In 8 5 8 in front of it the 5 stands once, and behind it there are only two different symbols.' },
    { in: { signs: [9, 4, 9, 4, 1, 7] }, out: false, why: 'The whole trail has the 1 and the 7. But who walks only 9 4 9 4 passes both symbols twice.' },
  ],
  limits: [
    { is: '1 to 100,000 signs', so: 'That makes 5 billion sections. Even one step for each of them is too much.' },
    { is: 'Symbols from 1 to 100,000', so: 'A list with one place for each symbol is enough, no map is needed.' },
  ],
  hints: [
    'Say the whole trail has a symbol that stands on it once. Which sections are settled by this one sign?',
    'Only the sections to its left and to its right remain, and they are two smaller trails. To see quickly whether a sign stands alone on a piece, know its next twin on both sides.',
    'In which order do you look for the lone sign of a piece, so that a long piece with a cut near its end doesn’t cost its whole length again and again?',
  ],
  asks: {
    views: { signs: { type: 'row', index: false, label: 'symbols along the trail' } },
    *steps({ signs }) {
      const n = signs.length, draw = (say, tone = {}, span = {}) => ({ say, signs: { cells: signs, tone, span } })
      yield draw('Nine signs along a trail. Some symbols stand in more than one place.')
      yield draw('Who walks the whole trail can meet at the 2. No other sign has this symbol.', { good: [1] }, { section: [0, n - 1] })
      yield draw('On this shorter section the 2 stands once again, but the 3 would be clear as well.', { good: [1, 3] }, { section: [0, 3] })
      yield draw('Here the 6 is clear. Its twin stands outside of the section.', { good: [2], gone: [0] }, { section: [2, 8] })
      yield draw('On these six signs everything stands twice: two 3, two 7, two 4. There is no place to meet.', { bad: range(3, 9) }, { section: [3, 8] })
      yield draw('One such section is enough. The answer is false.', { bad: range(3, 9) })
    },
  },
  hidden: [
    { name: 'A single sign', in: { signs: [5] }, breaks: 'Asking only for sections of two or more signs and answering false when there is none. A single sign always stands alone.' },
    { name: 'Two alike in the middle', in: { signs: [1, 5, 5, 2] }, breaks: 'Looking at the whole trail only. It has the 1 and the 2, but between them lies a section of two 5.', catches: ['Looks at the whole trail only'] },
    { name: 'Nobody has the same neighbour', in: { signs: [2, 7, 2, 7] }, breaks: 'Looking only for equal signs side by side. There are none, and still every symbol stands twice here.', catches: ['Looks for equal neighbours only'] },
    { name: 'No part is repeated', in: { signs: [6, 1, 9, 6, 1, 6, 9] }, breaks: 'Looking for a part that is repeated at once, like 2 7 2 7. Here nothing is, but 6, 1 and 9 all stand more than once.', catches: ['Looks for a part that is repeated at once'] },
    { name: 'The twin stands outside', in: { signs: [4, 6, 4, 1, 6] }, breaks: 'Counting twins on the whole trail instead of on the piece. On 4 6 4 the 6 stands alone, its twin comes later.', catches: ['Counts twins outside the piece'] },
    { name: 'The fault lies in the shorter piece', in: { signs: [3, 3, 8, 1, 2, 1, 3] }, breaks: 'Going on with the longer piece only. The 8 cuts the trail, and the two 3 are on the shorter side.', catches: ['Goes on with the longer piece only'] },
    { name: 'Six signs at fault beside a longer piece', in: { signs: [6, 5, 8, 6, 8, 5, 1, 2, 4, 2, 6, 2, 4, 2] }, breaks: 'Going on with the longer piece behind the 1, which is fine. And in the six signs in front of it no part comes twice in a row.', catches: ['Goes on with the longer piece only', 'Looks for a part that is repeated at once'] },
    { name: 'Largest size, alone in the middle', size: 100000, make: (r, n) => ({ signs: ruler(n) }), want: () => true, breaks: 'Trying every section. And each piece has its only lone sign right in the middle, the most work for a search from both ends.', catches: ['every-section', 'Counts twins outside the piece'] },
    { name: 'Largest size, alone near the end', size: 100000, make: (r, n) => ({ signs: late(n) }), want: () => true, breaks: 'Searching the lone sign from the left only. It is always the last but one, so that makes 2.5 billion looks.', catches: ['every-section', 'Counts twins outside the piece'] },
    { name: 'Largest size, alone near the start', size: 100000, make: (r, n) => ({ signs: late(n).reverse() }), want: () => true, breaks: 'Searching the lone sign from the right only. Each time the whole piece is looked at before it is found.', catches: ['every-section', 'Counts twins outside the piece'] },
    { name: 'Largest size, all different', size: 100000, make: (r, n) => ({ signs: range(1, n + 1) }), want: () => true, breaks: 'A function that calls itself for both pieces. Each cut takes one sign away at the edge, so the calls lie 100,000 deep.', catches: ['every-section'] },
    { name: 'Largest size, a fault at the end', size: 100000, make: (r, n) => { const k = Math.max(0, n - 6); return { signs: [...range(7, k + 7), 3, 1, 4, 3, 4, 1].slice(0, n) } }, want: ({ signs }) => signs.length < 6, breaks: 'Trying every section. Only one of 5 billion is at fault, and its six signs are the last ones.', catches: ['every-section', 'Looks at the whole trail only', 'Looks for equal neighbours only'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Trying every section, and everything that looks at a few sections and believes the rest.', catches: ['every-section'] },
  ],
  random: (r, n = r.int(1, 9)) => ({ signs: r.ints(n, 1, n > 9 ? Math.min(n, 100000) : r.int(2, 5)) }),
  worst: (n) => ({ signs: ruler(n) }),

  approaches: [
    {
      id: 'every-section',
      name: 'Walk every section once',
      time: 'O(n²)', space: 'O(n)',
      cost: 'From each of the n signs a walk to the end: n · (n + 1) / 2 steps. For 100,000 signs that is 5 billion.',
      idea: [
        'Begin at each sign once and walk on to the end of the trail. Count how often you have passed each symbol, and carry along how many of them stand alone so far.',
        'A symbol that comes for the first time adds one to this number. When it comes for the second time, it takes one away again. From the third time on it changes nothing. If the number is ever 0, this section has no place to meet.',
      ],
      right: 'Each section is a start and an end, and the walk from this start passes this end once. At that moment the number is exactly how many symbols stand once between them: every symbol has changed it at its first and its second time only. So every section is judged once, and by the right number.',
      use: 'For trails with a few thousand signs, and to test the quick ways.',
      views: { signs: { type: 'row', index: false, label: 'signs' }, alone: { type: 'row', index: false, label: 'symbols alone from the start to here' } },
      *steps({ signs }) {
        const n = signs.length
        yield { at: [], say: 'Walk from every sign to the end, and count at each step how many symbols stand alone so far.', signs: { cells: signs }, alone: { cells: signs.map(() => null) } }
        for (let start = 0; start < n; start++) {
          const row = Array(n).fill(null), count = new Map()
          let alone = 0, end = start
          for (; end < n; end++) {
            const c = (count.get(signs[end]) ?? 0) + 1
            count.set(signs[end], c)
            if (c === 1) alone++; else if (c === 2) alone--
            row[end] = alone
            if (!alone) break
          }
          const bad = end < n, low = Math.min(...row.slice(start, bad ? end : n))
          yield {
            at: ['start', 'walk', ...(row.slice(start, end + 1).some((x, i, list) => i && x < list[i - 1]) ? ['twice'] : []), ...(bad ? ['none'] : [])],
            say: bad ? `From sign ${start + 1} on, nothing stands alone any more at sign ${end + 1}. This section has no place to meet.` : `From sign ${start + 1} on there ${low === 1 ? 'is always at least 1 symbol' : `are always at least ${low} symbols`} that ${low === 1 ? 'stands' : 'stand'} alone.`,
            signs: { cells: signs, tone: { gone: range(0, start), [bad ? 'bad' : 'now']: bad ? range(start, end + 1) : [start] } }, alone: { cells: row, tone: bad ? { bad: [end] } : {} },
          }
          if (bad) return false
        }
        yield { at: 'end', say: 'The number was never 0. So there is a place to meet on every section.', signs: { cells: signs, tone: { good: range(0, n) } }, alone: { cells: signs.map(() => null), tone: {} } }
        return true
      },
      code: {
        python: `
def can_always_meet(signs):
    for start in range(len(signs)):
        count, alone = [0] * (max(signs) + 1), 0   #@ start
        for end in range(start, len(signs)):       #@ walk
            count[signs[end]] += 1                 #@ walk
            if count[signs[end]] == 1:             #@ walk
                alone += 1                         #@ walk
            elif count[signs[end]] == 2:           #@ twice
                alone -= 1                         #@ twice
            if alone == 0:                         #@ walk
                return False                       #@ none
    return True                                    #@ end
`,
        js: `
function canAlwaysMeet(signs) {
  const most = signs.reduce((a, b) => Math.max(a, b));
  for (let start = 0; start < signs.length; start++) {
    const count = new Int32Array(most + 1);        //@ start
    let alone = 0;                                 //@ start
    for (let end = start; end < signs.length; end++) {  //@ walk
      const times = ++count[signs[end]];           //@ walk
      if (times === 1) alone++;                    //@ walk
      else if (times === 2) alone--;               //@ twice
      if (alone === 0) {                           //@ walk
        return false;                              //@ none
      }
    }
  }
  return true;                                     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean canAlwaysMeet(int[] signs) {
    int most = Arrays.stream(signs).max().getAsInt();
    int[] count = new int[most + 1];
    for (int start = 0; start < signs.length; start++) {
      Arrays.fill(count, 0);                       //@ start
      int alone = 0;                               //@ start
      for (int end = start; end < signs.length; end++) {  //@ walk
        int times = ++count[signs[end]];           //@ walk
        if (times == 1) alone++;                   //@ walk
        else if (times == 2) alone--;              //@ twice
        if (alone == 0) {                          //@ walk
          return false;                            //@ none
        }
      }
    }
    return true;                                   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

bool canAlwaysMeet(const vector<int>& signs) {
  int n = signs.size(), most = *max_element(signs.begin(), signs.end());
  vector<int> count(most + 1);
  for (int start = 0; start < n; start++) {
    fill(count.begin(), count.end(), 0);           //@ start
    int alone = 0;                                 //@ start
    for (int end = start; end < n; end++) {        //@ walk
      int times = ++count[signs[end]];             //@ walk
      if (times == 1) alone++;                     //@ walk
      else if (times == 2) alone--;                //@ twice
      if (alone == 0) {                            //@ walk
        return false;                              //@ none
      }
    }
  }
  return true;                                     //@ end
}
`,
      },
    },
    {
      id: 'marks-in-a-tree',
      name: 'Plus one, minus one, and a tree',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Each sign changes three marks at most, and each change goes up 17 levels of the tree. For 100,000 signs that is about 5 million small steps.',
      idea: [
        'Fix the end of the section and look at all beginnings at once. Give each sign a mark: +1 if it is the last one of its symbol so far, −1 if it is the last but one, and 0 if it is older.',
        'Add up the marks from some beginning to the end. A symbol that stands there once gives +1. One that stands there more often gives +1 − 1 = 0. So the sum is the number of symbols that stand alone. For every beginning it has to be at least 1.',
        'When the end moves on by one sign, only three marks change. Keep them in a tree of blocks. Each block knows its sum and the lowest sum that a beginning inside it has up to the end of the block. Then the top of the tree tells the lowest of all.',
      ],
      right: 'The marks say for the present end how many symbols stand alone, for every beginning, because only the last two signs of a symbol have a mark that is not 0. In a block made of two halves, a beginning in the right half keeps its sum, and one in the left half gets the sum of the whole right half on top. So the lowest value of the block follows from its halves. Each section has one end, and at this end it is checked together with all others.',
      use: 'When you also want to know how many symbols stand alone at least, or when the signs arrive one by one.',
      views: { signs: { type: 'row', index: false, label: 'signs' }, marks: { type: 'row', index: false, label: 'mark of each sign' }, sums: { type: 'row', index: false, label: 'sum of the marks from here to the end' } },
      *steps({ signs }) {
        const n = signs.length, marks = Array(n).fill(null)
        yield { at: 'tree', say: 'The end of the section moves from sign to sign. Each sign gets a mark when the end has come to it.', signs: { cells: signs }, marks: { cells: [...marks] }, sums: { cells: [...marks] } }
        for (let end = 0; end < n; end++) {
          const twins = range(0, end).filter((j) => signs[j] === signs[end]), last = twins[twins.length - 1], older = twins[twins.length - 2]
          if (older !== undefined) marks[older] = 0
          if (last !== undefined) marks[last] = -1
          marks[end] = 1
          const sums = marks.map((_, i) => (i > end ? null : marks.slice(i, end + 1).reduce((a, b) => a + b, 0))), low = Math.min(...sums.slice(0, end + 1)), at = sums.indexOf(low)
          yield {
            at: [...(older !== undefined ? ['zero'] : []), ...(last !== undefined ? ['minus'] : []), 'plus', ...(low < 1 ? ['none'] : ['next'])],
            say: `${last === undefined ? `Symbol ${signs[end]} is new: +1.` : `Symbol ${signs[end]} again: +1 here, −1 at sign ${last + 1}${older !== undefined ? `, 0 at sign ${older + 1}` : ''}.`} ${low < 1 ? `From sign ${at + 1} on the sum is 0. Nobody stands alone on this section.` : `The lowest sum is ${low}, so every section up to here has a place to meet.`}`,
            signs: { cells: signs, tone: { now: [end], pair: twins, ...(low < 1 ? { bad: range(at, end).filter((i) => !twins.includes(i)) } : {}) } },
            marks: { cells: [...marks], tone: { now: [end], pair: [last, older].filter((x) => x !== undefined) } },
            sums: { cells: sums, tone: low < 1 ? { bad: sums.flatMap((x, i) => (x === low ? [i] : [])) } : { kept: sums.flatMap((x, i) => (x === low ? [i] : [])) } },
          }
          if (low < 1) return false
        }
        yield { at: 'end', say: 'The end has reached the last sign, and no sum was ever 0. It works on every section.', signs: { cells: signs, tone: { good: range(0, n) } }, marks: { cells: [...marks], tone: {} }, sums: { cells: marks.map((_, i) => marks.slice(i).reduce((a, b) => a + b, 0)), tone: {} } }
        return true
      },
      code: {
        python: `
def can_always_meet(signs):
    n, size = len(signs), 1                             #@ tree
    while size < n:                                     #@ tree
        size *= 2                                       #@ tree
    total, low = [0] * (2 * size), [n + 1] * (2 * size)  #@ tree
    last, older = [-1] * (max(signs) + 1), [-1] * (max(signs) + 1)  #@ tree

    def put(at, mark):
        node = at + size
        total[node] = low[node] = mark
        while node > 1:
            node //= 2
            right = total[2 * node + 1]
            total[node] = total[2 * node] + right
            a, b = low[2 * node + 1], low[2 * node] + right
            low[node] = a if a < b else b

    for end, sign in enumerate(signs):
        if older[sign] >= 0:
            put(older[sign], 0)                         #@ zero
        if last[sign] >= 0:
            put(last[sign], -1)                         #@ minus
        put(end, 1)                                     #@ plus
        if low[1] < 1:                                  #@ plus
            return False                                #@ none
        older[sign], last[sign] = last[sign], end       #@ next
    return True                                         #@ end
`,
        js: `
function canAlwaysMeet(signs) {
  const n = signs.length, most = signs.reduce((a, b) => Math.max(a, b));  //@ tree
  let size = 1;                                         //@ tree
  while (size < n) size *= 2;                           //@ tree
  const total = new Int32Array(2 * size), low = new Int32Array(2 * size).fill(n + 1);  //@ tree
  const last = new Int32Array(most + 1).fill(-1), older = new Int32Array(most + 1).fill(-1);  //@ tree

  function put(at, mark) {
    let node = at + size;
    total[node] = low[node] = mark;
    while (node > 1) {
      node >>= 1;
      const right = total[2 * node + 1];
      total[node] = total[2 * node] + right;
      low[node] = Math.min(low[2 * node + 1], low[2 * node] + right);
    }
  }

  for (let end = 0; end < n; end++) {
    const sign = signs[end];
    if (older[sign] >= 0) {
      put(older[sign], 0);                              //@ zero
    }
    if (last[sign] >= 0) {
      put(last[sign], -1);                              //@ minus
    }
    put(end, 1);                                        //@ plus
    if (low[1] < 1) {                                   //@ plus
      return false;                                     //@ none
    }
    older[sign] = last[sign];                           //@ next
    last[sign] = end;                                   //@ next
  }
  return true;                                          //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean canAlwaysMeet(int[] signs) {
    int n = signs.length, size = 1;                     //@ tree
    while (size < n) size *= 2;                         //@ tree
    int[] total = new int[2 * size], low = new int[2 * size];  //@ tree
    int most = Arrays.stream(signs).max().getAsInt();   //@ tree
    int[] last = new int[most + 1], older = new int[most + 1];  //@ tree
    Arrays.fill(low, n + 1);                            //@ tree
    Arrays.fill(last, -1);                              //@ tree
    Arrays.fill(older, -1);                             //@ tree
    for (int end = 0; end < n; end++) {
      int sign = signs[end];
      if (older[sign] >= 0) {
        put(total, low, older[sign], 0);                //@ zero
      }
      if (last[sign] >= 0) {
        put(total, low, last[sign], -1);                //@ minus
      }
      put(total, low, end, 1);                          //@ plus
      if (low[1] < 1) {                                 //@ plus
        return false;                                   //@ none
      }
      older[sign] = last[sign];                         //@ next
      last[sign] = end;                                 //@ next
    }
    return true;                                        //@ end
  }

  static void put(int[] total, int[] low, int at, int mark) {
    int node = at + total.length / 2;
    total[node] = low[node] = mark;
    while (node > 1) {
      node /= 2;
      int right = total[2 * node + 1];
      total[node] = total[2 * node] + right;
      low[node] = Math.min(low[2 * node + 1], low[2 * node] + right);
    }
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

bool canAlwaysMeet(const vector<int>& signs) {
  int n = signs.size(), size = 1;                       //@ tree
  while (size < n) size *= 2;                           //@ tree
  int most = *max_element(signs.begin(), signs.end());  //@ tree
  vector<int> total(2 * size, 0), low(2 * size, n + 1);  //@ tree
  vector<int> last(most + 1, -1), older(most + 1, -1);  //@ tree

  auto put = [&](int at, int mark) {
    int node = at + size;
    total[node] = low[node] = mark;
    while (node > 1) {
      node /= 2;
      int right = total[2 * node + 1];
      total[node] = total[2 * node] + right;
      low[node] = min(low[2 * node + 1], low[2 * node] + right);
    }
  };

  for (int end = 0; end < n; end++) {
    int sign = signs[end];
    if (older[sign] >= 0) {
      put(older[sign], 0);                              //@ zero
    }
    if (last[sign] >= 0) {
      put(last[sign], -1);                              //@ minus
    }
    put(end, 1);                                        //@ plus
    if (low[1] < 1) {                                   //@ plus
      return false;                                     //@ none
    }
    older[sign] = last[sign];                           //@ next
    last[sign] = end;                                   //@ next
  }
  return true;                                          //@ end
}
`,
      },
    },
    {
      id: 'cut-at-a-lone-sign',
      name: 'Cut at a lone sign, searched from both ends',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'A cut costs one look on each side for every sign of the shorter piece, and one more. A sign lies in the shorter piece 16 times at most, because the piece shrinks to less than half each time.',
      idea: [
        'Take the whole trail and look for a sign whose symbol stands there once. If there is none, the trail itself is a section without a place to meet, and you are done. If there is one, every section that contains this sign can meet there. So cut the trail at this sign, and only the two pieces are left to check, each in the same way.',
        'Whether a sign stands alone on a piece is one look: its nearest twin on the left and the one on the right both have to lie outside the piece. Write them down once.',
        'Search each piece from both ends at the same time, one look on the left, one on the right. Then a cut near an end is found at once, no matter at which end. Only a cut in the middle takes long, but it makes both pieces small.',
      ],
      right: 'A symbol that stands once on a piece stands once on every smaller section around this sign as well. So these sections are all settled. The remaining ones lie completely in front of the sign or completely behind it, and these are the two pieces. If a piece has no lone sign, it is itself the section that spoils everything. So the answer is true exactly when no such piece turns up.',
      use: 'Always. The same search from both ends helps wherever a list is cut at a place that you have to find first.',
      views: { signs: { type: 'row', index: false, label: 'signs' } },
      *steps({ signs }) {
        const n = signs.length, parts = [[0, n - 1]]
        yield { at: 'twins', say: 'Write down for each sign where its nearest twins stand, on the left and on the right. The first piece is the whole trail.', signs: { cells: signs, span: { piece: [0, n - 1] } } }
        while (parts.length) {
          const [first, last] = parts.pop(), twins = twinsOf(signs, first, last), gone = [...range(0, first), ...range(last + 1, n)]
          let left = first, right = last, cut = -1
          const draw = (tone) => ({ signs: { cells: signs, tone: { gone, ...tone }, span: { piece: [first, last] } } })
          for (let look = 0; cut < 0 && left <= right; look++, left++, right--) {
            const lone = !twins[left].length, other = !lone && !twins[right].length, outside = (i) => signs.some((x, j) => x === signs[i] && (j < first || j > last))
            cut = lone ? left : other ? right : -1
            const where = last > first ? `signs ${first + 1} to ${last + 1}` : `sign ${first + 1}`, intro = look ? '' : `Look at ${where}. `
            const pieces = [cut - first, last - cut].filter((x) => x > 1).length
            yield {
              at: [...(look ? [] : ['part']), 'look', ...(lone ? ['left'] : ['other']), ...(other ? ['right'] : []), ...(cut >= 0 && cut - first > 1 ? ['front'] : []), ...(cut >= 0 && last - cut > 1 ? ['rest'] : [])],
              say: cut >= 0
                ? `${intro}The ${signs[cut]} stands alone here${outside(cut) ? ', its twin is outside' : ''}. Every section with it is settled.${pieces === 2 ? ' Two pieces are left.' : pieces ? ' One piece is left.' : ' Nothing longer than one sign is left.'}`
                : `${intro}${left === right ? `The ${signs[left]} in the middle has a twin.` : `From the left ${signs[left]}, from the right ${signs[right]}: ${signs[left] === signs[right] ? 'they are twins' : 'both have a twin here'}.`}`,
              ...draw(cut >= 0 ? { good: [cut], kept: [...range(first, left), ...range(right + 1, last + 1)].filter((i) => i !== cut) } : { now: [...new Set([left, right])], pair: [...new Set([...twins[left], ...twins[right]])].filter((i) => i !== left && i !== right), kept: [...range(first, left), ...range(right + 1, last + 1)].filter((i) => !twins[left].includes(i) && !twins[right].includes(i)) }),
            }
          }
          if (cut < 0) { yield { at: 'none', say: `On signs ${first + 1} to ${last + 1} nobody stands alone. This is a section without a place to meet.`, ...draw({ bad: range(first, last + 1) }) }; return false }
          if (cut - first > 1) parts.push([first, cut - 1])
          if (last - cut > 1) parts.push([cut + 1, last])
        }
        yield { at: 'end', say: 'No piece is left. There is a place to meet on every section.', signs: { cells: signs, tone: { good: range(0, n) }, span: {} } }
        return true
      },
      code: {
        python: `
def can_always_meet(signs):
    n = len(signs)                                      #@ twins
    before, behind = [-1] * n, [n] * n                  #@ twins
    seen = [-1] * (max(signs) + 1)                      #@ twins
    for i, sign in enumerate(signs):                    #@ twins
        if seen[sign] >= 0:                             #@ twins
            before[i] = seen[sign]                      #@ twins
            behind[seen[sign]] = i                      #@ twins
        seen[sign] = i                                  #@ twins
    parts = [(0, n - 1)]                                #@ twins
    while parts:
        first, last = parts.pop()                       #@ part
        left, right, cut = first, last, -1              #@ part
        while cut < 0 and left <= right:                #@ look
            if before[left] < first and behind[left] > last:  #@ look
                cut = left                              #@ left
            elif before[right] < first and behind[right] > last:  #@ other
                cut = right                             #@ right
            left, right = left + 1, right - 1           #@ look
        if cut < 0:
            return False                                #@ none
        if cut - first > 1:
            parts.append((first, cut - 1))              #@ front
        if last - cut > 1:
            parts.append((cut + 1, last))               #@ rest
    return True                                         #@ end
`,
        js: `
function canAlwaysMeet(signs) {
  const n = signs.length, before = Array(n).fill(-1), behind = Array(n).fill(n);  //@ twins
  const seen = new Map();                               //@ twins
  signs.forEach((sign, i) => {                          //@ twins
    if (seen.has(sign)) {                               //@ twins
      before[i] = seen.get(sign);                       //@ twins
      behind[before[i]] = i;                            //@ twins
    }
    seen.set(sign, i);                                  //@ twins
  });
  const parts = [[0, n - 1]];                           //@ twins
  while (parts.length) {
    const [first, last] = parts.pop();                  //@ part
    let left = first, right = last, cut = -1;           //@ part
    while (cut < 0 && left <= right) {                  //@ look
      if (before[left] < first && behind[left] > last) {  //@ look
        cut = left;                                     //@ left
      } else if (before[right] < first && behind[right] > last) {  //@ other
        cut = right;                                    //@ right
      }
      left++;                                           //@ look
      right--;                                          //@ look
    }
    if (cut < 0) {
      return false;                                     //@ none
    }
    if (cut - first > 1) {
      parts.push([first, cut - 1]);                     //@ front
    }
    if (last - cut > 1) {
      parts.push([cut + 1, last]);                      //@ rest
    }
  }
  return true;                                          //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean canAlwaysMeet(int[] signs) {
    int n = signs.length;                               //@ twins
    int[] before = new int[n], behind = new int[n];     //@ twins
    Arrays.fill(before, -1);                            //@ twins
    Arrays.fill(behind, n);                             //@ twins
    Map<Integer, Integer> seen = new HashMap<>();       //@ twins
    for (int i = 0; i < n; i++) {                       //@ twins
      Integer twin = seen.put(signs[i], i);             //@ twins
      if (twin != null) {                               //@ twins
        before[i] = twin;                               //@ twins
        behind[twin] = i;                               //@ twins
      }
    }
    Deque<int[]> parts = new ArrayDeque<>();            //@ twins
    parts.push(new int[] {0, n - 1});                   //@ twins
    while (!parts.isEmpty()) {
      int first = parts.peek()[0], last = parts.pop()[1];  //@ part
      int left = first, right = last, cut = -1;         //@ part
      while (cut < 0 && left <= right) {                //@ look
        if (before[left] < first && behind[left] > last) {  //@ look
          cut = left;                                   //@ left
        } else if (before[right] < first && behind[right] > last) {  //@ other
          cut = right;                                  //@ right
        }
        left++;                                         //@ look
        right--;                                        //@ look
      }
      if (cut < 0) {
        return false;                                   //@ none
      }
      if (cut - first > 1) {
        parts.push(new int[] {first, cut - 1});         //@ front
      }
      if (last - cut > 1) {
        parts.push(new int[] {cut + 1, last});          //@ rest
      }
    }
    return true;                                        //@ end
  }
}
`,
        cpp: `
#include <unordered_map>
#include <utility>
#include <vector>
using namespace std;

bool canAlwaysMeet(const vector<int>& signs) {
  int n = signs.size();                                 //@ twins
  vector<int> before(n, -1), behind(n, n);              //@ twins
  unordered_map<int, int> seen;                         //@ twins
  for (int i = 0; i < n; i++) {                         //@ twins
    auto twin = seen.find(signs[i]);                    //@ twins
    if (twin != seen.end()) {                           //@ twins
      before[i] = twin->second;                         //@ twins
      behind[twin->second] = i;                         //@ twins
    }
    seen[signs[i]] = i;                                 //@ twins
  }
  vector<pair<int, int>> parts = {{0, n - 1}};          //@ twins
  while (!parts.empty()) {
    int first = parts.back().first, last = parts.back().second;  //@ part
    parts.pop_back();                                   //@ part
    int left = first, right = last, cut = -1;           //@ part
    while (cut < 0 && left <= right) {                  //@ look
      if (before[left] < first && behind[left] > last) {  //@ look
        cut = left;                                     //@ left
      } else if (before[right] < first && behind[right] > last) {  //@ other
        cut = right;                                    //@ right
      }
      left++;                                           //@ look
      right--;                                          //@ look
    }
    if (cut < 0) {
      return false;                                     //@ none
    }
    if (cut - first > 1) {
      parts.push_back({first, cut - 1});                //@ front
    }
    if (last - cut > 1) {
      parts.push_back({cut + 1, last});                 //@ rest
    }
  }
  return true;                                          //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Looks for equal neighbours only',
      js: `
function canAlwaysMeet(signs) {
  return signs.every((sign, i) => sign !== signs[i + 1]);
}
`,
    },
    {
      name: 'Looks at the whole trail only',
      js: `
function canAlwaysMeet(signs) {
  const count = new Map();
  for (const sign of signs) count.set(sign, (count.get(sign) ?? 0) + 1);
  return [...count.values()].includes(1);
}
`,
    },
    {
      name: 'Counts twins outside the piece',
      js: `
function canAlwaysMeet(signs) {
  const count = new Map();
  for (const sign of signs) count.set(sign, (count.get(sign) ?? 0) + 1);
  let run = 0;
  for (const sign of signs) {
    run = count.get(sign) === 1 ? 0 : run + 1;
    if (run > 1) return false;
  }
  return true;
}
`,
    },
    {
      name: 'Goes on with the longer piece only',
      js: `
function canAlwaysMeet(signs) {
  const n = signs.length, before = Array(n).fill(-1), behind = Array(n).fill(n), seen = new Map();
  signs.forEach((sign, i) => {
    if (seen.has(sign)) {
      before[i] = seen.get(sign);
      behind[before[i]] = i;
    }
    seen.set(sign, i);
  });
  let first = 0, last = n - 1;
  while (first < last) {
    let left = first, right = last, cut = -1;
    while (cut < 0 && left <= right) {
      if (before[left] < first && behind[left] > last) cut = left;
      else if (before[right] < first && behind[right] > last) cut = right;
      left++;
      right--;
    }
    if (cut < 0) return false;
    if (cut - first > last - cut) last = cut - 1;
    else first = cut + 1;
  }
  return true;
}
`,
    },
    {
      name: 'Looks for a part that is repeated at once',
      js: `
function canAlwaysMeet(signs) {
  for (let size = 1; 2 * size <= signs.length; size++) {
    let same = 0;
    for (let i = size; i < signs.length; i++) {
      same = signs[i] === signs[i - size] ? same + 1 : 0;
      if (same === size) return false;
    }
  }
  return true;
}
`,
    },
  ],
  mistakes: [
    { title: 'Looking for equal neighbours', text: 'Two equal signs side by side are the shortest section without a place to meet, but not the only kind. Four signs are enough to spoil it without any equal neighbours.', wrong: 'Looks for equal neighbours only', shows: { signs: [2, 7, 2, 7] } },
    { title: 'Looking for repeated parts', text: 'A part that comes twice in a row is always a bad section. But the second time the symbols can stand in another order, and then no repetition is to be seen.', wrong: 'Looks for a part that is repeated at once', shows: { signs: [6, 1, 9, 6, 1, 6, 9] } },
    { title: 'Counting on the whole trail', text: 'Whether a sign stands alone depends on the piece. After a cut, a twin behind the cut does not count any more. So ask where the nearest twin stands, not how many there are.', wrong: 'Counts twins outside the piece', shows: { signs: [4, 6, 4, 1, 6] } },
    { title: 'Forgetting one of the pieces', text: 'A cut leaves two pieces, and both have to be fine. It is tempting to follow the long one and to believe that a short one cannot be wrong.', wrong: 'Goes on with the longer piece only', shows: { signs: [3, 3, 8, 1, 2, 1, 3] } },
  ],
  questions: [
    { q: 'Why is it not enough to search from one side?', a: 'Take 1 2 1 3 2 4 3 5 4 and so on. In each piece the only lone sign is the last but one, and after the cut the same happens again. A search from the left walks through nearly the whole piece every time, and that makes O(n²).' },
    { q: 'How can searching the smaller side add up to only n log n?', a: 'Let each look be paid by a sign of the shorter piece. This piece is less than half as long as the one before. From 100,000 signs you can halve 16 times until nothing is left, so no sign pays more often than that.' },
    { q: 'How long can a trail be with few symbols?', a: 'With m symbols at most 2^m − 1 signs. The sign that stands alone on the whole trail is missing in both pieces, so they have one symbol less each. The trail 1 2 1 3 1 2 1 shows that 7 signs are possible with 3 symbols.' },
    { q: 'Can I get the section that spoils it?', a: 'Yes. When no lone sign is found on a piece, this piece itself is such a section. Return its first and last sign instead of `false`. It need not be the shortest one.' },
    { q: 'Why a list of pieces and no function that calls itself?', a: 'If all symbols are different, each cut removes only one sign. The calls would lie 100,000 deep, and Python stops at about 1,000. With a list of your own the order of the work is the same, and nothing overflows.' },
  ],
  related: ['does-a-value-occur-twice', 'first-letter-that-occurs-once', 'count-the-inversions', 'longest-stretch-without-repeats'],
}
