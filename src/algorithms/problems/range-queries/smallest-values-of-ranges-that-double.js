const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const powerBelow = (n) => 2 ** Math.floor(Math.log2(n))
const VIEWS = { road: { type: 'row', label: 'heights of the bridges' }, lists: { type: 'grid', label: 'lowest bridge, by length and first bridge' } }
// The lists so far as a table, one line for each length. `tone` names cells as [line, first bridge].
const table = (lists, n, tone = {}) => ({ rows: range(0, Math.floor(Math.log2(n)) + 1).map((k) => range(0, n).map((i) => lists[k]?.[i] ?? null)), top: range(0, n), left: range(0, Math.floor(Math.log2(n)) + 1).map((k) => `${2 ** k}`), tone })
const allLists = (heights) => {
  const lists = [[...heights]]
  for (let len = 2; len <= heights.length; len *= 2) lists.push(range(0, heights.length - len + 1).map((i) => Math.min(lists.at(-1)[i], lists.at(-1)[i + len / 2])))
  return lists
}

export default {
  rank: 28006,
  title: 'The smallest value of every range of 1, 2, 4, 8',
  known: ['sparse table', 'range minimum query'],
  also: ['build sparse table', 'binary lifting minimum', 'RMQ preprocessing'],
  level: 'easy',
  sections: ['sliding-window', 'arrays'],
  parts: { 'range-queries': 'first-steps' },
  tags: ['sparse table', 'prefix sums', 'sliding window'],
  topics: ['arrays', 'segment-trees'],
  about: 'For every stretch of 1, 2, 4, 8 and more bridges find the lowest one. These lists are what a sparse table is made of.',

  task: [
    'A road leads under many bridges, and `heights[i]` is the height under bridge `i` in decimetres, so 43 means 4.3 metres. They are counted from 0. A haulier wants to know for many stretches of this road how high a lorry may be. To answer that quickly later on, he prepares lists.',
    'The first list is for stretches of one bridge, the second for two bridges in a row, then for 4, 8, 16 and so on. The length doubles each time, as long as it is not larger than the number of bridges.',
    'Place `i` of a list has the lowest height of the stretch of this length that begins at bridge `i`. Only stretches that lie on the road completely are in the list, so the lists get shorter. Return all lists, the one for length 1 first.',
  ],
  call: {
    name: 'lowestByLength',
    takes: { heights: { type: 'int[]', label: 'Height under each bridge', min: 20, max: 100, least: 1, upTo: 30000, most: 12 } },
    gives: 'int[][]',
  },
  examples: [
    { in: { heights: [43, 39, 51, 47, 36, 45, 40, 38, 42] }, out: [[43, 39, 51, 47, 36, 45, 40, 38, 42], [39, 39, 47, 36, 36, 40, 38, 38], [39, 36, 36, 36, 36, 38], [36, 36]], why: 'For length 4 and bridge 0 the heights are 43, 39, 51 and 47, so 39. Length 8 fits on nine bridges twice, and 36 is in both stretches.' },
    { in: { heights: [40, 30, 50, 60] }, out: [[40, 30, 50, 60], [30, 30, 50], [30]], why: 'Four bridges are one stretch of length 4, so the last list has one entry.' },
    { in: { heights: [28] }, out: [[28]], why: 'Length 2 is longer than the road.' },
  ],
  limits: [
    { is: '1 to 30,000 bridges', so: 'There are 15 lists then. Looking through every stretch by itself takes more than 600 million steps, and the lists have only 417,000 entries.' },
    { is: '20 to 100 decimetres for each bridge', so: 'The same height may appear many times. Only the height counts, not which bridge it is.' },
  ],
  hints: [
    'Write down the lists for length 1 and 2. How do you get an entry for length 4 without looking at the bridges again?',
    'A stretch of 8 bridges is made of two stretches of 4. At which bridge does the second one begin?',
    'If the first half begins at i, the second half begins at i + half the new length. Up to which i does the whole stretch fit on the road?',
  ],
  asks: {
    views: VIEWS,
    *steps({ heights }) {
      const n = heights.length, lists = allLists(heights)
      yield { say: 'Nine bridges, numbered 0 to 8. The first list is for one bridge each, so it has the heights themselves.', road: { cells: heights }, lists: table([lists[0]], n, { good: range(0, n).map((i) => [0, i]) }) }
      yield { say: 'Two bridges in a row, beginning at bridge 2: 51 and 47. The lower one is 47.', road: { cells: heights, tone: { pair: [2, 3] } }, lists: table([lists[0], [null, null, 47]], n, { now: [[1, 2]] }) }
      yield { say: 'Four bridges from bridge 5 on: 45, 40, 38, 42. The lowest one has 38.', road: { cells: heights, tone: { pair: [5, 6, 7, 8] } }, lists: table([lists[0], lists[1], [null, null, null, null, null, 38]], n, { now: [[2, 5]] }) }
      yield { say: 'From bridge 6 on there are only three left. So the list for length 4 ends with bridge 5.', road: { cells: heights, tone: { bad: [6, 7, 8] } }, lists: table(lists.slice(0, 3), n) }
      yield { say: 'Length 8 fits twice, length 16 not at all. Return these four lists.', road: { cells: heights }, lists: table(lists, n, { good: lists.flatMap((list, k) => list.map((_, i) => [k, i])) }) }
    },
  },
  hidden: [
    { name: 'A single bridge', in: { heights: [100] }, breaks: 'Code that always returns a second list.' },
    { name: 'Two bridges', in: { heights: [35, 34] }, breaks: 'Doubling only while the length is smaller than n. The length may also be equal to n.', catches: ['Stops one length too early'] },
    { name: 'Exactly eight', in: { heights: [70, 65, 90, 21, 80, 82, 64, 30] }, breaks: 'Leaving out the list for length 8. It has one single entry.', catches: ['Stops one length too early'] },
    { name: 'One fewer than eight', in: { heights: [50, 48, 46, 44, 42, 40, 38] }, breaks: 'Going on to length 8, or filling the lists up to full length.', catches: ['Keeps all lists equally long'] },
    { name: 'The fourth bridge is low', in: { heights: [90, 91, 92, 20, 93] }, breaks: 'Comparing with the neighbour. From bridge 0 on that covers three bridges only, and the low one is the fourth.', catches: ['Compares neighbours each time'] },
    { name: 'A low one far behind', in: { heights: [90, 89, 88, 87, 86, 85, 20, 84, 83, 82] }, breaks: 'Moving on by the whole length. Then the second half does not belong to the stretch.', catches: ['Moves on by the whole new length', 'Compares neighbours each time'] },
    { name: 'All the same', in: { heights: [45, 45, 45, 45, 45, 45] }, breaks: 'Mistakes in the number of entries. The heights themselves say nothing here.', catches: ['Only takes stretches side by side', 'Keeps all lists equally long'] },
    { name: 'A thousand bridges, by chance', size: 1000, make: 'random', breaks: 'Anything that is only right for a few lengths.', catches: ['Compares neighbours each time', 'Moves on by the whole new length'] },
    { name: 'A power of two', size: 16384, make: (r, n) => ({ heights: r.ints(powerBelow(n), 20, 100) }), breaks: 'Ending too early. The last list is for all bridges together.', catches: ['Stops one length too early'], near: ['each-stretch-by-itself: python'] },
    { name: 'Largest size, lower and lower', size: 30000, make: (r, n) => ({ heights: range(0, n).map((i) => 100 - Math.floor((i * 80) / (n - 1))) }), breaks: 'Looking through each stretch to its end. The lowest bridge is always the last one.', catches: ['each-stretch-by-itself: python'], near: ['each-stretch-by-itself: js, java, cpp'] },
    { name: 'Largest size, by chance', size: 30000, make: 'random', breaks: 'The same work with heights that go up and down.', catches: ['each-stretch-by-itself: python', 'Compares neighbours each time'], near: ['each-stretch-by-itself: js, java, cpp'] },
  ],
  random: (r, n = r.int(1, 12)) => ({ heights: r.ints(n, 20, r.pick([22, 100])) }),
  worst: (n) => ({ heights: range(0, n).map((i) => 100 - Math.floor((i * 80) / Math.max(1, n - 1))) }),

  approaches: [
    {
      id: 'each-stretch-by-itself',
      name: 'Look through each stretch',
      time: 'O(n²)', space: 'O(n log n)',
      cost: 'A stretch of length 4,096 takes 4,096 steps, and there are 25,905 of them for 30,000 bridges. All lengths together are more than 600 million steps.',
      idea: [
        'Take the lengths 1, 2, 4, 8 and so on, one after the other. For each of them let the stretch begin at every bridge from which it still fits on the road.',
        'Go through the bridges of the stretch and keep the lowest height. Write it into the list of this length.',
      ],
      right: 'Each stretch is looked through from its first to its last bridge. A stretch of length `len` that begins at i ends at i + `len` − 1, and the loop stops before that would be behind the last bridge.',
      use: 'For a few hundred bridges, or to check the quick way.',
      views: VIEWS,
      *steps({ heights }) {
        const n = heights.length, lists = []
        for (let len = 1; len <= n; len *= 2) {
          lists.push([])
          for (let i = 0; i + len <= n; i++) {
            const low = Math.min(...heights.slice(i, i + len))
            lists.at(-1).push(low)
            if (len > 1) yield { at: ['look', 'write'], say: `Length ${len}, from bridge ${i} on: ${heights.slice(i, i + len).join(', ')}. The lowest is ${low}.`, vars: { len, i, low }, road: { cells: heights, tone: { now: range(i, i + len) } }, lists: table(lists, n, { now: [[lists.length - 1, i]] }) }
          }
          if (len === 1) yield { at: 'write', say: 'Length 1: each stretch is a single bridge. The first list has the heights themselves.', vars: { len }, road: { cells: heights, tone: { now: range(0, n) } }, lists: table(lists, n, { now: range(0, n).map((i) => [0, i]) }) }
        }
        yield { at: 'done', say: `The next length would be ${2 ** lists.length}, and there ${n === 1 ? 'is only 1 bridge' : `are only ${n} bridges`}. ${lists.length === 1 ? 'So there is one list.' : `These are all ${lists.length} lists.`}`, vars: {}, road: { cells: heights }, lists: table(lists, n, { good: lists.flatMap((list, k) => list.map((_, i) => [k, i])) }) }
        return lists
      },
      code: {
        python: `
def lowest_by_length(heights):
    n = len(heights)
    lists = []
    length = 1
    while length <= n:
        row = []
        for i in range(n - length + 1):
            low = heights[i]
            for j in range(i + 1, i + length):
                if heights[j] < low:         #@ look
                    low = heights[j]         #@ look
            row.append(low)                  #@ write
        lists.append(row)
        length *= 2
    return lists                             #@ done
`,
        js: `
function lowestByLength(heights) {
  const n = heights.length, lists = [];
  for (let len = 1; len <= n; len *= 2) {
    const row = [];
    for (let i = 0; i + len <= n; i++) {
      let low = heights[i];
      for (let j = i + 1; j < i + len; j++) {
        if (heights[j] < low) low = heights[j];  //@ look
      }
      row.push(low);                         //@ write
    }
    lists.push(row);
  }
  return lists;                              //@ done
}
`,
        java: `
import java.util.ArrayList;
import java.util.List;

class Solution {
  static int[][] lowestByLength(int[] heights) {
    int n = heights.length;
    List<int[]> lists = new ArrayList<>();
    for (int len = 1; len <= n; len *= 2) {
      int[] row = new int[n - len + 1];
      for (int i = 0; i + len <= n; i++) {
        int low = heights[i];
        for (int j = i + 1; j < i + len; j++) {
          if (heights[j] < low) low = heights[j];  //@ look
        }
        row[i] = low;                        //@ write
      }
      lists.add(row);
    }
    return lists.toArray(new int[0][]);      //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<vector<int>> lowestByLength(vector<int>& heights) {
  int n = heights.size();
  vector<vector<int>> lists;
  for (int len = 1; len <= n; len *= 2) {
    vector<int> row;
    for (int i = 0; i + len <= n; i++) {
      int low = heights[i];
      for (int j = i + 1; j < i + len; j++) {
        if (heights[j] < low) low = heights[j];  //@ look
      }
      row.push_back(low);                    //@ write
    }
    lists.push_back(row);
  }
  return lists;                              //@ done
}
`,
      },
    },
    {
      id: 'two-halves-of-the-list-before',
      name: 'Two halves from the list before',
      time: 'O(n log n)', space: 'O(n log n)',
      cost: 'One comparison for each entry. With 30,000 bridges there are 15 lists with 417,248 entries in all, and the slow way needs more than a thousand times as many steps.',
      idea: [
        'The list for length 1 is there already, it has the heights. Each further list comes from the one before.',
        'A stretch of length `len` from i on has two halves. The first begins at i, the second at i + `len` / 2. The lowest height of both is in the last list, so the smaller of these two entries is the new one.',
      ],
      right: 'The two halves lie side by side and cover the stretch without a gap. The lowest bridge is in one of them, and there the last list names its height. The second half begins at n − `len` / 2 at the latest, and that is the last entry of the last list. So no place outside is read.',
      use: 'This is how a sparse table is built. Later two entries answer any range: one from its first place on, one that ends at its last place.',
      views: VIEWS,
      *steps({ heights }) {
        const n = heights.length, lists = [[...heights]]
        yield { at: 'begin', say: 'The list for length 1 has the heights themselves.', vars: {}, road: { cells: heights, tone: { good: range(0, n) } }, lists: table(lists, n, { good: range(0, n).map((i) => [0, i]) }) }
        for (let len = 2; len <= n; len *= 2) {
          const half = len / 2, last = lists.at(-1), row = [], k = lists.length
          lists.push(row)
          for (let i = 0; i + len <= n; i++) {
            row.push(Math.min(last[i], last[i + half]))
            yield { at: ['halves', 'write'], say: `Length ${len}, from bridge ${i} on: the halves begin at ${i} and ${i + half} and have ${last[i]} and ${last[i + half]}. So ${row[i]}.`, vars: { len, half, i }, road: { cells: heights, tone: { pair: range(i, i + half), now: range(i + half, i + len) } }, lists: table(lists, n, { pair: [[k - 1, i]], now: [[k - 1, i + half]], good: [[k, i]] }) }
          }
        }
        yield { at: 'done', say: `Length ${2 ** lists.length} does not fit any more. ${lists.length === 1 ? 'One list is enough.' : `So ${lists.length} lists are the answer.`}`, vars: {}, road: { cells: heights }, lists: table(lists, n, { good: lists.flatMap((list, k) => list.map((_, i) => [k, i])) }) }
        return lists
      },
      code: {
        python: `
def lowest_by_length(heights):
    n = len(heights)
    lists = [heights[:]]                     #@ begin
    length = 2
    while length <= n:
        half = length // 2
        last = lists[-1]
        row = []
        for i in range(n - length + 1):
            a, b = last[i], last[i + half]   #@ halves
            row.append(a if a < b else b)    #@ write
        lists.append(row)
        length *= 2
    return lists                             #@ done
`,
        js: `
function lowestByLength(heights) {
  const n = heights.length;
  const lists = [heights.slice()];           //@ begin
  for (let len = 2; len <= n; len *= 2) {
    const half = len / 2, last = lists[lists.length - 1], row = [];
    for (let i = 0; i + len <= n; i++) {
      const a = last[i], b = last[i + half];  //@ halves
      row.push(a < b ? a : b);               //@ write
    }
    lists.push(row);
  }
  return lists;                              //@ done
}
`,
        java: `
import java.util.ArrayList;
import java.util.List;

class Solution {
  static int[][] lowestByLength(int[] heights) {
    int n = heights.length;
    List<int[]> lists = new ArrayList<>();
    lists.add(heights.clone());              //@ begin
    for (int len = 2; len <= n; len *= 2) {
      int half = len / 2;
      int[] last = lists.get(lists.size() - 1), row = new int[n - len + 1];
      for (int i = 0; i + len <= n; i++) {
        int a = last[i], b = last[i + half];  //@ halves
        row[i] = a < b ? a : b;              //@ write
      }
      lists.add(row);
    }
    return lists.toArray(new int[0][]);      //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<vector<int>> lowestByLength(vector<int>& heights) {
  int n = heights.size();
  vector<vector<int>> lists = {heights};     //@ begin
  for (int len = 2; len <= n; len *= 2) {
    int half = len / 2;
    vector<int> last = lists.back(), row;
    for (int i = 0; i + len <= n; i++) {
      int a = last[i], b = last[i + half];   //@ halves
      row.push_back(a < b ? a : b);          //@ write
    }
    lists.push_back(row);
  }
  return lists;                              //@ done
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Compares neighbours each time',
      js: `
function lowestByLength(heights) {
  const n = heights.length, lists = [heights.slice()];
  for (let len = 2; len <= n; len *= 2) {
    const last = lists[lists.length - 1], row = [];
    for (let i = 0; i + len <= n; i++) row.push(Math.min(last[i], last[i + 1]));
    lists.push(row);
  }
  return lists;
}
`,
    },
    {
      name: 'Stops one length too early',
      js: `
function lowestByLength(heights) {
  const n = heights.length, lists = [heights.slice()];
  for (let len = 2; len < n; len *= 2) {
    const last = lists[lists.length - 1], row = [];
    for (let i = 0; i + len <= n; i++) row.push(Math.min(last[i], last[i + len / 2]));
    lists.push(row);
  }
  return lists;
}
`,
    },
    {
      name: 'Keeps all lists equally long',
      js: `
function lowestByLength(heights) {
  const n = heights.length, lists = [heights.slice()];
  for (let len = 2; len <= n; len *= 2) {
    const last = lists[lists.length - 1], row = [];
    for (let i = 0; i < n; i++) row.push(Math.min(last[i], last[i + len / 2] ?? last[i]));
    lists.push(row);
  }
  return lists;
}
`,
    },
    {
      name: 'Moves on by the whole new length',
      js: `
function lowestByLength(heights) {
  const n = heights.length, lists = [heights.slice()];
  for (let len = 2; len <= n; len *= 2) {
    const last = lists[lists.length - 1], row = [];
    for (let i = 0; i + len <= n; i++) row.push(Math.min(last[i], last[i + len] ?? last[i]));
    lists.push(row);
  }
  return lists;
}
`,
    },
    {
      name: 'Only takes stretches side by side',
      js: `
function lowestByLength(heights) {
  const n = heights.length, lists = [heights.slice()];
  for (let len = 2; len <= n; len *= 2) {
    const last = lists[lists.length - 1], row = [];
    for (let i = 0; i + 1 < last.length; i += 2) row.push(Math.min(last[i], last[i + 1]));
    lists.push(row);
  }
  return lists;
}
`,
    },
  ],
  mistakes: [
    { title: 'Comparing neighbours', text: 'For length 2 the halves begin one place apart, and it is tempting to keep that for all lengths. For length 4 they begin two places apart, for length 8 four places. With neighbours the stretch grows by one bridge only.', wrong: 'Compares neighbours each time', shows: { heights: [50, 40, 45, 30] } },
    { title: 'Leaving out the longest stretch', text: 'If the number of bridges is a power of two, the last list has a single entry, for the whole road. The condition is “not larger than n”, so equal is allowed.', wrong: 'Stops one length too early', shows: { heights: [40, 30] } },
    { title: 'Halving like a segment tree', text: 'A segment tree has only the stretches 0 to 3, 4 to 7 and so on, side by side. Here a stretch begins at every bridge. That takes more room, but later two entries answer any range.', wrong: 'Only takes stretches side by side', shows: { heights: [25, 26, 27] } },
    { title: 'Entries for stretches that do not fit', text: 'From the last bridge on, no stretch of two bridges exists. A list for length `len` has n − `len` + 1 entries. Whoever fills it up to n tells of stretches that are shorter than they should be.', wrong: 'Keeps all lists equally long', shows: { heights: [30, 31, 32] } },
  ],
  questions: [
    { q: 'How do these lists answer a range of five bridges?', a: 'Take two stretches of length 4: one that begins at the first bridge, one that ends at the fifth. They overlap, but for the smallest value that does no harm. So two entries and one comparison are enough.' },
    { q: 'Does that work for sums as well?', a: 'The lists can be built in the same way, with plus instead of the smaller one. But two stretches that overlap would count some bridges twice. For a sum you have to put a range together from stretches of different lengths.' },
    { q: 'What if a height changes?', a: 'Then up to n entries are wrong, because a bridge is in many stretches. These lists are for data that stay as they are. With changes a segment tree is the better choice, it has to correct 15 or 16 entries.' },
  ],
  related: ['smallest-value-in-a-fixed-range', 'largest-value-in-every-window', 'build-a-segment-tree'],
}
