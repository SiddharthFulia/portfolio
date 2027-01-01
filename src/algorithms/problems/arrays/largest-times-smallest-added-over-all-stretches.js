const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const sum = (list) => list.reduce((a, b) => a + b, 0)
const MOD = 1000000007
const low = (rods, a, b) => rods.slice(a, b + 1).reduce((x, y) => Math.min(x, y))
const high = (rods, a, b) => rods.slice(a, b + 1).reduce((x, y) => Math.max(x, y))
const some = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`

export default {
  rank: 1023,
  title: 'Largest times smallest, added over all stretches',
  also: ['sum of max times min of all subarrays', 'sum of subarray products of minimum and maximum', 'min max product over all intervals'],
  level: 'very hard',
  sections: ['sorting', 'stacks-and-queues'],
  parts: { arrays: 'all-stretches', sorting: 'divide-and-conquer', 'stacks-and-queues': 'monotonic-stack' },
  tags: ['divide and conquer', 'two pointers', 'prefix sums', 'monotonic stack', 'remainders'],
  topics: ['arrays', 'divide-conquer', 'stacks'],
  about: 'Each group of neighbouring rods gets a label, as long as its longest and as wide as its shortest. How much paper is that?',

  task: [
    'In a workshop rods lie next to each other. `rods` lists their lengths from left to right.',
    'Every group of neighbouring rods gets a label of paper, and a rod by itself is a group too. The label is as long as the longest rod of the group and as wide as the shortest one.',
    'How much paper do all labels need together? Add up their areas. This number can have 28 digits, so return the remainder that it leaves after a division by 1,000,000,007.',
  ],
  call: {
    name: 'paperForLabels',
    takes: { rods: { type: 'int[]', label: 'Lengths of the rods', min: 1, max: 1000000000, least: 1, upTo: 100000, most: 8 } },
    gives: 'int',
  },
  examples: [
    { in: { rods: [2, 6, 4, 5, 3, 7] }, out: 401, why: 'There are 21 groups. The rod of 6 by itself needs 36, the group 6 4 5 needs 6 · 4 = 24, and the whole row 7 · 2 = 14.' },
    { in: { rods: [3, 3, 5] }, out: 82, why: 'The three rods need 9, 9 and 25. The groups of two need 3 · 3 and 5 · 3, and all three together 5 · 3 again.' },
    { in: { rods: [9100, 8700, 9900, 9400, 9800] }, out: 315099993, why: 'The 15 labels need 1,315,100,000. Take away 1,000,000,007 once, and 315,099,993 is left.' },
  ],
  limits: [
    { is: '1 to 100,000 rods', so: 'That makes 5 billion groups, too many to look at each one.' },
    { is: 'Lengths from 1 to 1,000,000,000', so: 'One area just fits into 64 bits, the sum of ten does not. Take remainders on the way.' },
  ],
  hints: [
    'Cut the row in the middle. A group lies in the left half, in the right half, or across the cut. Only the last kind is new, the others are the same question again.',
    'Fix where a group begins on the left. Where does it have to end, so that its longest and its shortest rod are both still on the left? And where are both on the right?',
    'That makes three zones of ends. In the first zone every label is the same. In the last one you need a sum of products, in the middle one a sum of lengths. Which running sums on the right answer all three at once?',
  ],
  asks: {
    views: { rods: { type: 'row', bars: true, index: false, label: 'lengths of the rods' } },
    *steps({ rods }) {
      const n = rods.length
      const draw = (say, a, b, tone = 'pair') => {
        const s = low(rods, a, b), l = high(rods, a, b)
        return { say, rods: { cells: rods, tone: { [tone]: range(a, b + 1) }, span: { long: [a, b, 'now', [l, l]], ...(s < l ? { wide: [a, b, 'good', [s, s]] } : {}) } } }
      }
      yield { say: 'Six rods lie next to each other. Each group of neighbours gets one label.', rods: { cells: rods } }
      yield draw('A rod by itself gets a square. The rod of 6 needs 6 · 6 = 36.', 1, 1)
      yield draw('In this group the longest rod has 6 and the shortest 4. The label needs 6 · 4 = 24.', 1, 3)
      yield draw('With one rod more the shortest has 3. Now it is 6 · 3 = 18.', 1, 4)
      yield draw('The label for the whole row: 7 · 2 = 14.', 0, n - 1)
      yield { say: 'All 21 groups together need 401. That is smaller than 1,000,000,007, so it is the answer.', rods: { cells: rods, tone: { good: range(0, n) }, span: {} } }
    },
  },
  hidden: [
    { name: 'A single rod', in: { rods: [7] }, breaks: 'Taking two rods at least for a group. One rod has a label too, a square of 49.' },
    { name: 'All rods alike', in: { rods: [3, 3, 3, 3] }, breaks: 'Counting the groups around each pair of a longest and a shortest rod: the same group comes up many times. And a product of two sums is not a sum of products.', catches: ['Counts groups with equal rods more than once', 'Multiplies the two sums'] },
    { name: 'Two lengths in turn', in: { rods: [5, 2, 5, 2, 5] }, breaks: 'Multiplying the first rod of a group by the last. And often two rods of a group are the shortest at the same time.', catches: ['Counts groups with equal rods more than once', 'Takes the two ends of each group'] },
    { name: 'A longer rod comes before a shorter one', in: { rods: [3, 4, 9, 1] }, breaks: 'Believing that the shortest rod always changes first. To the right of the cut a longer one comes first here.', catches: ['Always expects a shorter rod first'] },
    { name: 'The largest area in a small row', in: { rods: [1000000000, 999999999, 1000000000] }, breaks: 'Taking the remainder only at the end. The sum is almost 6 · 10^18, and numbers with a decimal point have lost its last digits by then.', catches: ['Takes the remainder only at the end'] },
    { name: 'More than 64 bits', in: { rods: [999999999, 1000000000, 1000000000, 800000000, 999999998] }, breaks: 'Adding up in 64 bits without remainders. The fifteen areas make more than 1.3 · 10^19, and only 9.2 · 10^18 fit.', catches: ['Takes the remainder only at the end', 'Leaves a remainder below 0'] },
    { name: 'A running sum starts again from small', in: { rods: [700000000, 1000000000, 900000000, 500000000, 500000000] }, breaks: 'Subtracting two running sums after their remainders were taken. The later one can be the smaller one, and then the result falls below 0.', catches: ['Leaves a remainder below 0'] },
    { name: 'One very short rod among long ones', in: { rods: [600000000, 700000000, 1000000000, 700000000, 999999999, 3, 700000000, 600000000] }, breaks: 'Returning a number below 0. In most languages the remainder of a negative number is negative too.', catches: ['Leaves a remainder below 0', 'Takes the remainder only at the end'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Looking at every group. 5 billion of them are too many in any language.', catches: ['every-group', 'Takes the remainder only at the end'] },
    { name: 'Largest size, longer and longer', size: 100000, make: (r, n) => ({ rods: range(0, n).map((i) => 1000000000 - n + i) }), breaks: 'Walking back over all rods that are shorter. Each rod is longer than all before it, so that is the whole way every time.', catches: ['every-group', 'Takes the remainder only at the end'] },
    { name: 'Largest size, shorter and shorter', size: 100000, make: (r, n) => ({ rods: range(0, n).map((i) => 1000000000 - i) }), breaks: 'Walking back over all rods that are longer, and the sum of 5 billion areas of 10^18 without a remainder.', catches: ['every-group', 'Takes the remainder only at the end'] },
    { name: 'Largest size, all alike', size: 100000, make: (r, n) => ({ rods: Array(n).fill(1000000000) }), breaks: 'Every group has the largest area that there is. A product of two sums of lengths is far beyond 64 bits here.', catches: ['every-group', 'Takes the remainder only at the end'] },
    { name: 'Largest size, further and further apart', size: 100000, make: (r, n) => ({ rods: range(0, n).map((i) => (i % 2 ? 500000000 + i : 500000000 - i)) }), breaks: 'Each rod is the longest or the shortest so far. In every group both change all the time, so nothing can be skipped.', catches: ['every-group', 'Takes the remainder only at the end'] },
  ],
  random: (r, n = r.int(1, 8)) => ({ rods: r.ints(n, 1, n > 8 ? 1000000000 : r.pick([3, 9, 30])) }),
  worst: (n) => ({ rods: range(0, n).map((i) => (i % 2 ? 500000000 + i : 500000000 - i)) }),

  approaches: [
    {
      id: 'every-group',
      name: 'Measure every group',
      time: 'O(n²)', space: 'O(1)',
      cost: '100,000 rods have 5,000,050,000 groups. Each costs two comparisons, a product and a remainder.',
      idea: [
        'Take each rod as the first of a group and let the group grow to the right, rod by rod. Carry along the longest and the shortest rod so far.',
        'With every new rod these two are updated by one comparison each. Multiply them, and add the area to the sum.',
      ],
      right: 'Each group has one first and one last rod, so it comes up exactly once. At that moment the two values are the longest and the shortest of exactly these rods, because each rod of the group has been compared with them.',
      use: 'For rows with a few thousand rods, and to check the quick ways.',
      views: { rods: { type: 'row', bars: true, index: false, label: 'rods' }, areas: { type: 'row', index: false, label: 'area of the group that ends here' } },
      *steps({ rods }) {
        const n = rods.length
        let total = 0
        yield { at: 'begin', say: 'Let the groups grow to the right from each rod, one after the other.', vars: { total }, rods: { cells: rods }, areas: { cells: rods.map(() => null) } }
        for (let start = 0; start < n; start++) {
          const row = rods.map((_, i) => (i < start ? null : low(rods, start, i) * high(rods, start, i))), plus = sum(row)
          total = (total + plus) % MOD
          yield {
            at: ['start', 'walk'], say: n - start > 1 ? `${some(n - start, 'group')} begin at rod ${start + 1}. Their areas together: ${plus}.` : `Rod ${n} by itself: ${plus}.`, vars: { total },
            rods: { cells: rods, tone: { now: [start], pair: range(start + 1, n), gone: range(0, start) } }, areas: { cells: row, tone: { now: range(start, n) } },
          }
        }
        yield { at: 'end', say: `All labels together leave the remainder ${total}.`, vars: { total }, rods: { cells: rods, tone: { good: range(0, n) } }, areas: { cells: rods.map(() => null), tone: {} } }
        return total
      },
      code: {
        python: `
def paper_for_labels(rods):
    total = 0                                     #@ begin
    for start in range(len(rods)):
        shortest = longest = rods[start]          #@ start
        for end in range(start, len(rods)):       #@ walk
            shortest = min(shortest, rods[end])   #@ walk
            longest = max(longest, rods[end])     #@ walk
            total = (total + shortest * longest) % 1_000_000_007  #@ walk
    return total                                  #@ end
`,
        js: `
const MOD = 1000000007;

// a · b can have 60 bits, so multiply in two parts
function times(a, b) {
  return (((a * (b >>> 16)) % MOD) * 65536 + a * (b & 65535)) % MOD;
}

function paperForLabels(rods) {
  let total = 0;                                  //@ begin
  for (let start = 0; start < rods.length; start++) {
    let shortest = rods[start], longest = rods[start];  //@ start
    for (let end = start; end < rods.length; end++) {  //@ walk
      shortest = Math.min(shortest, rods[end]);   //@ walk
      longest = Math.max(longest, rods[end]);     //@ walk
      total = (total + times(shortest, longest)) % MOD;  //@ walk
    }
  }
  return total;                                   //@ end
}
`,
        java: `
class Solution {
  static int paperForLabels(int[] rods) {
    long total = 0;                               //@ begin
    for (int start = 0; start < rods.length; start++) {
      long shortest = rods[start], longest = rods[start];  //@ start
      for (int end = start; end < rods.length; end++) {  //@ walk
        shortest = Math.min(shortest, rods[end]);  //@ walk
        longest = Math.max(longest, rods[end]);   //@ walk
        total = (total + shortest * longest) % 1_000_000_007;  //@ walk
      }
    }
    return (int) total;                           //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int paperForLabels(const vector<int>& rods) {
  int n = rods.size();                            //@ begin
  long long total = 0;                            //@ begin
  for (int start = 0; start < n; start++) {
    long long shortest = rods[start], longest = rods[start];  //@ start
    for (int end = start; end < n; end++) {       //@ walk
      shortest = min<long long>(shortest, rods[end]);  //@ walk
      longest = max<long long>(longest, rods[end]);  //@ walk
      total = (total + shortest * longest) % 1000000007;  //@ walk
    }
  }
  return total;                                   //@ end
}
`,
      },
    },
    {
      id: 'two-stacks',
      name: 'Two stacks that ask each other',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Each rod goes onto both stacks once and leaves each of them once at most. A block that leaves costs two binary searches, one that comes costs one. For 100,000 rods that is at most 600,000 searches of 17 looks.',
      idea: [
        'Let the last rod of the group move to the right, and look at all beginnings at the same time. For the present end, `now` is the sum of their areas. A new rod changes it in a few blocks only.',
        'The shortest rods, one for each beginning, rise from left to right. So they can be kept as blocks of equal values on a stack. A new rod takes all larger blocks away and puts one block in their place. The longest rods fall from left to right and get a stack of their own.',
        'When the shortest of a whole block sinks by d, the area of each beginning in it shrinks by d times its longest rod. So you need the sum of the longest rods over this block. The other stack knows it, if each of its blocks also stores the sum of everything in front of it: two binary searches, one subtraction.',
      ],
      right: '`now` is always the sum of shortest times longest over all beginnings. First the shortest values change while the longest stay, then the other way round, and last the new rod adds its own square. For one fixed factor the change of a product is the change of the other factor times the fixed one, so each step keeps the sum right. Every group has one end, and `now` is added once for each end.',
      use: 'When the rods arrive one after the other and the sum is asked for after each of them.',
      views: { rods: { type: 'row', bars: true, index: false, label: 'rods' }, begins: { type: 'grid', look: 'table', label: 'for each beginning, up to the last rod' } },
      *steps({ rods }) {
        const n = rods.length, none = rods.map(() => null), left = ['shortest', 'longest', 'area']
        let now = 0, total = 0, before = [none, none]
        yield { at: 'begin', say: 'Two stacks, one for the shortest and one for the longest rod of each beginning. Both are empty.', vars: { now, total }, rods: { cells: rods }, begins: { rows: [none, none, none], left } }
        for (let end = 0; end < n; end++) {
          const shorts = rods.map((_, i) => (i > end ? null : low(rods, i, end))), longs = rods.map((_, i) => (i > end ? null : high(rods, i, end)))
          const sunk = range(0, end).filter((i) => shorts[i] !== before[0][i]), grown = range(0, end).filter((i) => longs[i] !== before[1][i])
          const equal = end > 0 && rods[end] === rods[end - 1]
          now = sum(range(0, end + 1).map((i) => shorts[i] * longs[i])) % MOD
          total = (total + now) % MOD
          before = [shorts, longs]
          yield {
            at: ['next', ...(sunk.length || grown.length || equal ? ['pop'] : []), 'push', 'add'],
            say: `The ${rods[end]} comes last. ${sunk.length ? `The shortest sinks for ${some(sunk.length, 'beginning')}. ` : ''}${grown.length ? `The longest grows for ${some(grown.length, 'beginning')}. ` : ''}Its own square is new. The groups that end here need ${now}.`,
            vars: { now, total }, rods: { cells: rods, tone: { now: [end], gone: range(end + 1, n) } },
            begins: { rows: [shorts, longs, shorts.map((x, i) => (x === null ? null : x * longs[i]))], left, tone: { now: [[0, end], [1, end], [2, end]], bad: sunk.map((i) => [0, i]), good: grown.map((i) => [1, i]) } },
          }
        }
        yield { at: 'end', say: `Added up over all ends, that leaves the remainder ${total}.`, vars: { now, total }, rods: { cells: rods, tone: { good: range(0, n) } }, begins: { rows: [before[0], before[1], before[0].map((x, i) => x * before[1][i])], left, tone: {} } }
        return total
      },
      code: {
        python: `
from bisect import bisect

def up_to(stack, place):                          # the sum over all beginnings before place
    first, value, before = stack
    at = bisect(first, place) - 1
    return before[at] + value[at] * (place - first[at])

def paper_for_labels(rods):
    lows, highs = ([-1], [0], [0]), ([-1], [0], [0])  #@ begin
    now = total = 0                               #@ begin
    for i, rod in enumerate(rods):                #@ next
        for mine, other, sign in (lows, highs, 1), (highs, lows, -1):  #@ next
            first, value, before = mine           #@ next
            start = i                             #@ next
            while len(first) > 1 and (value[-1] - rod) * sign >= 0:  #@ next
                sinks, end, start = value.pop() - rod, start, first.pop()  #@ pop
                before.pop()                      #@ pop
                now -= sinks * (up_to(other, end) - up_to(other, start))  #@ pop
            before.append(up_to(mine, start))     #@ push
            first.append(start)                   #@ push
            value.append(rod)                     #@ push
        now = (now + rod * rod) % 1_000_000_007   #@ add
        total += now                              #@ add
    return total % 1_000_000_007                  #@ end
`,
        js: `
const MOD = 1000000007;

// a · b can have 60 bits, so multiply in two parts
function times(a, b) {
  return (((a * (b >>> 16)) % MOD) * 65536 + a * (b & 65535)) % MOD;
}

// The sum over all beginnings before place
function upTo(stack, place) {
  let low = 0, high = stack.length - 1;
  while (low < high) {
    const mid = (low + high + 1) >> 1;
    if (stack[mid].first <= place) low = mid;
    else high = mid - 1;
  }
  return stack[low].before + stack[low].value * (place - stack[low].first);
}

function paperForLabels(rods) {
  const lows = [{ first: -1, value: 0, before: 0 }];  //@ begin
  const highs = [{ first: -1, value: 0, before: 0 }];  //@ begin
  let now = 0, total = 0;                         //@ begin
  rods.forEach((rod, i) => {                      //@ next
    for (const [mine, other, sign] of [[lows, highs, 1], [highs, lows, -1]]) {  //@ next
      let start = i;                              //@ next
      while (mine.length > 1 && (mine[mine.length - 1].value - rod) * sign >= 0) {  //@ next
        const end = start, block = mine.pop();    //@ pop
        start = block.first;                      //@ pop
        const part = (upTo(other, end) - upTo(other, start)) % MOD;  //@ pop
        now -= sign * times(Math.abs(block.value - rod), part);  //@ pop
      }
      mine.push({ first: start, value: rod, before: upTo(mine, start) });  //@ push
    }
    now = (now + times(rod, rod)) % MOD;          //@ add
    if (now < 0) now += MOD;
    total = (total + now) % MOD;                  //@ add
  });
  return total;                                   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static final long MOD = 1_000_000_007;

  // A block: first beginning, value, sum over all beginnings in front of it
  static long upTo(List<long[]> stack, long place) {
    int low = 0, high = stack.size() - 1;
    while (low < high) {
      int mid = (low + high + 1) / 2;
      if (stack.get(mid)[0] <= place) low = mid;
      else high = mid - 1;
    }
    long[] block = stack.get(low);
    return block[2] + block[1] * (place - block[0]);
  }

  static int paperForLabels(int[] rods) {
    List<long[]> lows = new ArrayList<>(), highs = new ArrayList<>();  //@ begin
    lows.add(new long[] {-1, 0, 0});              //@ begin
    highs.add(new long[] {-1, 0, 0});             //@ begin
    long now = 0, total = 0;                      //@ begin
    for (int i = 0; i < rods.length; i++) {       //@ next
      for (int sign = 1; sign >= -1; sign -= 2) {  //@ next
        List<long[]> mine = sign == 1 ? lows : highs, other = sign == 1 ? highs : lows;  //@ next
        long rod = rods[i], start = i;            //@ next
        while (mine.size() > 1 && (mine.get(mine.size() - 1)[1] - rod) * sign >= 0) {  //@ next
          long end = start;                       //@ pop
          long[] block = mine.remove(mine.size() - 1);  //@ pop
          start = block[0];                       //@ pop
          long part = (upTo(other, end) - upTo(other, start)) % MOD;  //@ pop
          now = (now - (block[1] - rod) * part) % MOD;  //@ pop
        }
        mine.add(new long[] {start, rod, upTo(mine, start)});  //@ push
      }
      now = (now + (long) rods[i] * rods[i]) % MOD;  //@ add
      if (now < 0) now += MOD;
      total = (total + now) % MOD;                //@ add
    }
    return (int) total;                           //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

const long long MOD = 1000000007;

struct Block {
  long long first, value, before;
};

// The sum over all beginnings before place
long long upTo(const vector<Block>& stack, long long place) {
  auto next = upper_bound(stack.begin(), stack.end(), place,
                          [](long long p, const Block& b) { return p < b.first; });
  const Block& block = *(next - 1);
  return block.before + block.value * (place - block.first);
}

int paperForLabels(const vector<int>& rods) {
  vector<Block> lows = {{-1, 0, 0}}, highs = {{-1, 0, 0}};  //@ begin
  long long now = 0, total = 0;                   //@ begin
  for (int i = 0; i < (int)rods.size(); i++) {    //@ next
    long long rod = rods[i];                      //@ next
    for (int sign : {1, -1}) {                    //@ next
      auto& mine = sign == 1 ? lows : highs;      //@ next
      auto& other = sign == 1 ? highs : lows;     //@ next
      long long start = i;                        //@ next
      while (mine.size() > 1 && (mine.back().value - rod) * sign >= 0) {  //@ next
        long long end = start, sinks = mine.back().value - rod;  //@ pop
        start = mine.back().first;                //@ pop
        mine.pop_back();                          //@ pop
        long long part = (upTo(other, end) - upTo(other, start)) % MOD;  //@ pop
        now = (now - sinks * part) % MOD;         //@ pop
      }
      mine.push_back({start, rod, upTo(mine, start)});  //@ push
    }
    now = (now + rod * rod) % MOD;                //@ add
    if (now < 0) now += MOD;
    total = (total + now) % MOD;                  //@ add
  }
  return total;                                   //@ end
}
`,
      },
    },
    {
      id: 'cut-in-the-middle',
      name: 'Cut in the middle, three zones on the right',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'The halves are cut 17 times until single rods are left. On each level every rod is touched a few times: once for the running sums or as a beginning, and twice by the pointers.',
      idea: [
        'Cut the row in the middle. The groups inside the left half and inside the right half are the same question with fewer rods. New are only the groups across the cut.',
        'For these, go through the right half once. For each end there, take the shortest and the longest rod from the cut up to it, and write down three running sums: of the shortest, of the longest, and of their products.',
        'Then let the beginning step from the cut to the left. Its shortest and longest rod up to the cut stay valid until a shorter or a longer rod comes on the right. Two pointers mark these two places, and they make three zones of ends.',
        'In the first zone both values come from the left, so all areas are equal. In the last zone both come from the right, so take the running sum of the products. In between only one of them comes from the right: its running sum, times the fixed one from the left.',
      ],
      right: 'The shortest rod of a group across the cut is the smaller one of two: the shortest on its left part and the shortest on its right part. The longer the right part, the smaller its shortest rod, so there is one place from which on the right side wins. The same is true for the longest. So the zones are whole intervals, and running sums are enough. When the beginning steps to the left, its shortest only sinks and its longest only grows, so both pointers only move to the right.',
      use: 'Whenever a sum over all stretches depends on two values at once. The same three zones work for other formulas of shortest and longest, and with the length of the stretch as a factor.',
      views: { rods: { type: 'row', bars: true, index: false, label: 'rods' }, right: { type: 'grid', look: 'table', label: 'from the cut up to each end on the right' } },
      *steps({ rods }) {
        const n = rods.length, none = rods.map(() => null), left = ['shortest', 'longest', 'area'], parts = [[0, n]]
        let total = sum(rods.map((x) => (x * x) % MOD)) % MOD
        yield { at: 'squares', say: `The groups of one rod first. Their squares together: ${total}.`, vars: { total }, rods: { cells: rods, tone: { good: range(0, n) } }, right: { rows: [none, none, none], left } }
        while (parts.length) {
          const [first, end] = parts.pop()
          if (end - first === 1) continue
          const mid = (first + end) >> 1, gone = [...range(0, first), ...range(end, n)], span = { left: [first, mid - 1], right: [mid, end - 1] }
          parts.push([mid, end], [first, mid])
          const shorts = rods.map((_, i) => (i < mid || i >= end ? null : low(rods, mid, i))), longs = rods.map((_, i) => (i < mid || i >= end ? null : high(rods, mid, i)))
          const table = [shorts, longs, shorts.map((x, i) => (x === null ? null : x * longs[i]))]
          yield {
            at: ['part', 'right'], say: `Cut rods ${first + 1} to ${end} in front of rod ${mid + 1}. For each end on the right write down shortest, longest and area.`, vars: { total },
            rods: { cells: rods, tone: { gone }, span }, right: { rows: table, left, tone: { now: range(mid, end).flatMap((i) => [[0, i], [1, i], [2, i]]) } },
          }
          for (let i = mid - 1; i >= first; i--) {
            const s = low(rods, i, mid - 1), l = high(rods, i, mid - 1)
            let shorter = mid, longer = mid
            while (shorter < end && rods[shorter] >= s) shorter++
            while (longer < end && rods[longer] <= l) longer++
            const one = Math.min(shorter, longer), two = Math.max(shorter, longer), onlyShort = shorter < longer, row = onlyShort ? 0 : 1
            const a = one - mid, b = sum(table[row].slice(one, two)), c = sum(table[2].slice(two, end)), plus = s * l * a + (onlyShort ? l : s) * b + c
            total = (total + plus) % MOD
            yield {
              at: ['left', onlyShort ? 'small' : 'large'],
              say: `Begin at rod ${i + 1}: shortest ${s}, longest ${l}. ${a ? `Both stay for ${some(a, 'end')}: ${a === 1 ? '' : `${a} · `}${s} · ${l}. ` : ''}${two > one ? `Only the ${onlyShort ? 'shortest' : 'longest'} changes: ${onlyShort ? l : s} · ${b}. ` : ''}${end > two ? `Both change: ${c}. ` : ''}Together ${plus}.`,
              vars: { total },
              rods: { cells: rods, tone: { gone, now: [i], good: range(mid, one), pair: range(one, two), kept: range(two, end) }, span },
              right: { rows: table, left, tone: { pair: range(one, two).map((j) => [row, j]), kept: range(two, end).map((j) => [2, j]) } },
            }
          }
        }
        yield { at: 'end', say: `All parts are down to one rod. The remainder is ${total}.`, vars: { total }, rods: { cells: rods, tone: { good: range(0, n) }, span: {} }, right: { rows: [none, none, none], left, tone: {} } }
        return total
      },
      code: {
        python: `
def paper_for_labels(rods):
    n = len(rods)                                     #@ squares
    total = sum(rod * rod for rod in rods)            #@ squares
    lows, highs, areas = [0] * (n + 1), [0] * (n + 1), [0] * (n + 1)  #@ squares
    parts = [(0, n)]                                  #@ squares
    while parts:
        first, end = parts.pop()
        if end - first == 1:
            continue
        mid = (first + end) // 2                      #@ part
        parts += (mid, end), (first, mid)             #@ part
        low = high = rods[mid]                        #@ right
        lows[mid] = highs[mid] = areas[mid] = 0       #@ right
        for i in range(mid, end):                     #@ right
            if rods[i] < low: low = rods[i]           #@ right
            if rods[i] > high: high = rods[i]         #@ right
            lows[i + 1] = lows[i] + low               #@ right
            highs[i + 1] = highs[i] + high            #@ right
            areas[i + 1] = areas[i] + low * high      #@ right
        low = high = rods[mid - 1]
        shorter = longer = mid
        for i in range(mid - 1, first - 1, -1):       #@ left
            if rods[i] < low: low = rods[i]           #@ left
            if rods[i] > high: high = rods[i]         #@ left
            while shorter < end and rods[shorter] >= low:  #@ left
                shorter += 1
            while longer < end and rods[longer] <= high:  #@ left
                longer += 1
            total += low * high * (min(shorter, longer) - mid)  #@ left
            total += areas[end] - areas[max(shorter, longer)]  #@ left
            if shorter < longer:                      #@ left
                total += high * (lows[longer] - lows[shorter])  #@ small
            else:
                total += low * (highs[shorter] - highs[longer])  #@ large
    return total % 1_000_000_007                      #@ end
`,
        js: `
const MOD = 1000000007;

// a · b can have 60 bits, so multiply in two parts
function times(a, b) {
  return (((a * (b >>> 16)) % MOD) * 65536 + a * (b & 65535)) % MOD;
}

function paperForLabels(rods) {
  const n = rods.length;                              //@ squares
  let total = 0;                                      //@ squares
  for (const rod of rods) total = (total + times(rod, rod)) % MOD;  //@ squares
  const lows = new Float64Array(n + 1), highs = new Float64Array(n + 1);  //@ squares
  const areas = new Float64Array(n + 1);              //@ squares
  const parts = [[0, n]];                             //@ squares
  while (parts.length) {
    const [first, end] = parts.pop();
    if (end - first === 1) continue;
    const mid = (first + end) >> 1;                   //@ part
    parts.push([mid, end], [first, mid]);             //@ part
    let low = rods[mid], high = rods[mid];            //@ right
    lows[mid] = highs[mid] = areas[mid] = 0;          //@ right
    for (let i = mid; i < end; i++) {                 //@ right
      low = Math.min(low, rods[i]);                   //@ right
      high = Math.max(high, rods[i]);                 //@ right
      lows[i + 1] = lows[i] + low;                    //@ right
      highs[i + 1] = highs[i] + high;                 //@ right
      areas[i + 1] = areas[i] + times(low, high);     //@ right
    }
    low = high = rods[mid - 1];
    let shorter = mid, longer = mid;
    for (let i = mid - 1; i >= first; i--) {          //@ left
      low = Math.min(low, rods[i]);                   //@ left
      high = Math.max(high, rods[i]);                 //@ left
      while (shorter < end && rods[shorter] >= low) shorter++;  //@ left
      while (longer < end && rods[longer] <= high) longer++;  //@ left
      total += times(low, high) * (Math.min(shorter, longer) - mid);  //@ left
      total += areas[end] - areas[Math.max(shorter, longer)];  //@ left
      if (shorter < longer) {                         //@ left
        total += times(high, (lows[longer] - lows[shorter]) % MOD);  //@ small
      } else {
        total += times(low, (highs[shorter] - highs[longer]) % MOD);  //@ large
      }
      total %= MOD;                                   //@ left
    }
  }
  return total;                                       //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int paperForLabels(int[] rods) {
    final long MOD = 1_000_000_007;                   //@ squares
    int n = rods.length;                              //@ squares
    long total = 0;                                   //@ squares
    for (long rod : rods) total = (total + rod * rod) % MOD;  //@ squares
    long[] lows = new long[n + 1], highs = new long[n + 1], areas = new long[n + 1];  //@ squares
    Deque<int[]> parts = new ArrayDeque<>();          //@ squares
    parts.push(new int[] {0, n});                     //@ squares
    while (!parts.isEmpty()) {
      int first = parts.peek()[0], end = parts.pop()[1];
      if (end - first == 1) continue;
      int mid = (first + end) / 2;                    //@ part
      parts.push(new int[] {mid, end});               //@ part
      parts.push(new int[] {first, mid});             //@ part
      long low = rods[mid], high = rods[mid];         //@ right
      lows[mid] = highs[mid] = areas[mid] = 0;        //@ right
      for (int i = mid; i < end; i++) {               //@ right
        low = Math.min(low, rods[i]);                 //@ right
        high = Math.max(high, rods[i]);               //@ right
        lows[i + 1] = lows[i] + low;                  //@ right
        highs[i + 1] = highs[i] + high;               //@ right
        areas[i + 1] = areas[i] + low * high % MOD;   //@ right
      }
      low = high = rods[mid - 1];
      int shorter = mid, longer = mid;
      for (int i = mid - 1; i >= first; i--) {        //@ left
        low = Math.min(low, rods[i]);                 //@ left
        high = Math.max(high, rods[i]);               //@ left
        while (shorter < end && rods[shorter] >= low) shorter++;  //@ left
        while (longer < end && rods[longer] <= high) longer++;  //@ left
        total += low * high % MOD * (Math.min(shorter, longer) - mid);  //@ left
        total += areas[end] - areas[Math.max(shorter, longer)];  //@ left
        if (shorter < longer) {                       //@ left
          total += high * ((lows[longer] - lows[shorter]) % MOD) % MOD;  //@ small
        } else {
          total += low * ((highs[shorter] - highs[longer]) % MOD) % MOD;  //@ large
        }
        total %= MOD;                                 //@ left
      }
    }
    return (int) total;                               //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <utility>
#include <vector>
using namespace std;

int paperForLabels(const vector<int>& rods) {
  const long long MOD = 1000000007;                   //@ squares
  int n = rods.size();                                //@ squares
  long long total = 0;                                //@ squares
  for (long long rod : rods) total = (total + rod * rod) % MOD;  //@ squares
  vector<long long> lows(n + 1), highs(n + 1), areas(n + 1);  //@ squares
  vector<pair<int, int>> parts = {{0, n}};            //@ squares
  while (!parts.empty()) {
    int first = parts.back().first, end = parts.back().second;
    parts.pop_back();
    if (end - first == 1) continue;
    int mid = (first + end) / 2;                      //@ part
    parts.push_back({mid, end});                      //@ part
    parts.push_back({first, mid});                    //@ part
    long long low = rods[mid], high = rods[mid];      //@ right
    lows[mid] = highs[mid] = areas[mid] = 0;          //@ right
    for (int i = mid; i < end; i++) {                 //@ right
      low = min<long long>(low, rods[i]);             //@ right
      high = max<long long>(high, rods[i]);           //@ right
      lows[i + 1] = lows[i] + low;                    //@ right
      highs[i + 1] = highs[i] + high;                 //@ right
      areas[i + 1] = areas[i] + low * high % MOD;     //@ right
    }
    low = high = rods[mid - 1];
    int shorter = mid, longer = mid;
    for (int i = mid - 1; i >= first; i--) {          //@ left
      low = min<long long>(low, rods[i]);             //@ left
      high = max<long long>(high, rods[i]);           //@ left
      while (shorter < end && rods[shorter] >= low) shorter++;  //@ left
      while (longer < end && rods[longer] <= high) longer++;  //@ left
      total += low * high % MOD * (min(shorter, longer) - mid);  //@ left
      total += areas[end] - areas[max(shorter, longer)];  //@ left
      if (shorter < longer) {                         //@ left
        total += high * ((lows[longer] - lows[shorter]) % MOD) % MOD;  //@ small
      } else {
        total += low * ((highs[shorter] - highs[longer]) % MOD) % MOD;  //@ large
      }
      total %= MOD;                                   //@ left
    }
  }
  return total;                                       //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Takes the two ends of each group',
      js: `
function paperForLabels(rods) {
  const MOD = 1000000007n;
  let total = 0n, before = 0n;
  for (const rod of rods) {
    before += BigInt(rod);
    total = (total + before * BigInt(rod)) % MOD;
  }
  return Number(total);
}
`,
    },
    {
      name: 'Multiplies the two sums',
      js: `
function paperForLabels(rods) {
  const MOD = 1000000007n;
  let lows = 0n, highs = 0n;
  for (let start = 0; start < rods.length; start++) {
    let low = rods[start], high = rods[start];
    for (let end = start; end < rods.length; end++) {
      low = Math.min(low, rods[end]);
      high = Math.max(high, rods[end]);
      lows += BigInt(low);
      highs += BigInt(high);
    }
  }
  return Number((lows * highs) % MOD);
}
`,
    },
    {
      name: 'Always expects a shorter rod first',
      js: `
function paperForLabels(rods) {
  const MOD = 1000000007n, n = rods.length, big = rods.map(BigInt);
  let total = 0n;
  for (const rod of big) total += rod * rod;
  const cut = (first, end) => {
    if (end - first === 1) return;
    const mid = (first + end) >> 1, lows = [0n], areas = [0n];
    cut(first, mid);
    cut(mid, end);
    let low = big[mid], high = big[mid];
    for (let i = mid; i < end; i++) {
      if (big[i] < low) low = big[i];
      if (big[i] > high) high = big[i];
      lows.push(lows[i - mid] + low);
      areas.push(areas[i - mid] + low * high);
    }
    low = high = big[mid - 1];
    let shorter = mid, longer = mid;
    for (let i = mid - 1; i >= first; i--) {
      if (big[i] < low) low = big[i];
      if (big[i] > high) high = big[i];
      while (shorter < end && big[shorter] >= low) shorter++;
      while (longer < end && big[longer] <= high) longer++;
      total += low * high * BigInt(shorter - mid);
      if (longer > shorter) total += high * (lows[longer - mid] - lows[shorter - mid]);
      total += areas[end - mid] - areas[Math.max(shorter, longer) - mid];
    }
  };
  cut(0, n);
  return Number(total % MOD);
}
`,
    },
    {
      name: 'Counts groups with equal rods more than once',
      js: `
function paperForLabels(rods) {
  const MOD = 1000000007n, n = rods.length;
  const reach = (i, step, stops) => {
    let j = i;
    while (j + step >= 0 && j + step < n && !stops(rods[j + step], rods[i])) j += step;
    return j;
  };
  const less = (a, b) => a < b, more = (a, b) => a > b;
  let total = 0n;
  for (let i = 0; i < n; i++) {
    const from = reach(i, -1, less), to = reach(i, 1, less);
    for (let j = from; j <= to; j++) {
      const starts = Math.min(i, j) - Math.max(from, reach(j, -1, more)) + 1;
      const ends = Math.min(to, reach(j, 1, more)) - Math.max(i, j) + 1;
      if (starts > 0 && ends > 0) total += BigInt(rods[i]) * BigInt(rods[j]) * BigInt(starts) * BigInt(ends);
    }
  }
  return Number(total % MOD);
}
`,
    },
    {
      name: 'Takes the remainder only at the end',
      js: `
function paperForLabels(rods) {
  const n = rods.length, lows = new Float64Array(n + 1), highs = new Float64Array(n + 1), areas = new Float64Array(n + 1);
  let total = 0;
  for (const rod of rods) total += rod * rod;
  const cut = (first, end) => {
    if (end - first === 1) return;
    const mid = (first + end) >> 1;
    cut(first, mid);
    cut(mid, end);
    let low = rods[mid], high = rods[mid], shorter = mid, longer = mid;
    lows[mid] = highs[mid] = areas[mid] = 0;
    for (let i = mid; i < end; i++) {
      low = Math.min(low, rods[i]);
      high = Math.max(high, rods[i]);
      lows[i + 1] = lows[i] + low;
      highs[i + 1] = highs[i] + high;
      areas[i + 1] = areas[i] + low * high;
    }
    low = high = rods[mid - 1];
    for (let i = mid - 1; i >= first; i--) {
      low = Math.min(low, rods[i]);
      high = Math.max(high, rods[i]);
      while (shorter < end && rods[shorter] >= low) shorter++;
      while (longer < end && rods[longer] <= high) longer++;
      total += low * high * (Math.min(shorter, longer) - mid) + areas[end] - areas[Math.max(shorter, longer)];
      total += shorter < longer ? high * (lows[longer] - lows[shorter]) : low * (highs[shorter] - highs[longer]);
    }
  };
  cut(0, n);
  return total % 1000000007;
}
`,
    },
    {
      name: 'Leaves a remainder below 0',
      js: `
function paperForLabels(rods) {
  const MOD = 1000000007n, n = rods.length, big = rods.map(BigInt);
  let total = 0n;
  const cut = (first, end) => {
    if (end - first === 1) {
      total = (total + big[first] * big[first]) % MOD;
      return;
    }
    const mid = (first + end) >> 1, lows = [0n], highs = [0n], areas = [0n];
    cut(first, mid);
    cut(mid, end);
    let low = big[mid], high = big[mid], shorter = mid, longer = mid;
    for (let i = mid; i < end; i++) {
      if (big[i] < low) low = big[i];
      if (big[i] > high) high = big[i];
      lows.push((lows[i - mid] + low) % MOD);
      highs.push((highs[i - mid] + high) % MOD);
      areas.push((areas[i - mid] + low * high) % MOD);
    }
    low = high = big[mid - 1];
    for (let i = mid - 1; i >= first; i--) {
      if (big[i] < low) low = big[i];
      if (big[i] > high) high = big[i];
      while (shorter < end && big[shorter] >= low) shorter++;
      while (longer < end && big[longer] <= high) longer++;
      const one = Math.min(shorter, longer) - mid, two = Math.max(shorter, longer) - mid;
      total = (total + low * high * BigInt(one)) % MOD;
      total = (total + areas[end - mid] - areas[two]) % MOD;
      total = (total + (shorter < longer ? high * (lows[two] - lows[one]) : low * (highs[two] - highs[one]))) % MOD;
    }
  };
  cut(0, n);
  return Number(total);
}
`,
    },
  ],
  mistakes: [
    { title: 'A fixed order of the zones', text: 'For one beginning a shorter rod comes first on the right, for the next one a longer rod. So compare the two pointers each time, and take the running sum that fits the middle zone.', wrong: 'Always expects a shorter rod first', shows: { rods: [3, 4, 9, 1] } },
    { title: 'Taking the rods at the ends', text: 'In a rising or a falling row the first and the last rod of a group are its shortest and its longest. In all others the two can lie anywhere between.', wrong: 'Takes the two ends of each group', shows: { rods: [5, 2, 5, 2, 5] } },
    { title: 'Counting around pairs of rods', text: 'To take each rod as the shortest and each as the longest and to count the groups around such a pair works only when all lengths are different. With equal rods you need a rule which of them counts.', wrong: 'Counts groups with equal rods more than once', shows: { rods: [3, 3, 3, 3] } },
    { title: 'The remainder at the end only', text: 'The sum can reach 5 · 10^27. In Java and C++ it runs over 64 bits long before, and in JavaScript already one product loses its last digits. Take the remainder after every product.' },
    { title: 'Subtracting remainders', text: 'If the running sums are stored as remainders, a later one can be smaller than an earlier one. Their difference is negative then, and so can be the result. Add 1,000,000,007 in this case.' },
  ],
  questions: [
    { q: 'Why is one stack not enough?', a: 'One stack counts for each rod how many groups have it as their shortest. But these groups have different longest rods, so the count alone says nothing about the areas. You need both values of the same group at the same time.' },
    { q: 'Why may the remainder be taken on the way?', a: 'Sums and products keep their remainder when you replace a number by its own remainder first. Comparisons do not. So find the shortest and the longest with the real lengths, and use remainders only for the sums.' },
    { q: 'What changes if the label also has to be paid per rod of the group?', a: 'Then each area is multiplied by the length of the group. Write the running sums a second time, each value multiplied by its place. With both versions you can work out the sum for every zone.' },
    { q: 'Could the lengths be negative?', a: 'The zones do not care, because they only compare. Only the remainders need more care: the sum itself can be below 0 then, and has to be brought back into the range from 0 on.' },
    { q: 'Do equal rods cause trouble in the zones?', a: 'No. If the shortest on both sides is the same, it makes no difference from which side it is taken. Both versions of the comparison, with and without equality, give the same sum.' },
  ],
  related: ['sum-of-all-stretch-minimums', 'count-the-inversions', 'sum-of-all-stretches', 'smallest-missing-number-over-all-stretches'],
}
