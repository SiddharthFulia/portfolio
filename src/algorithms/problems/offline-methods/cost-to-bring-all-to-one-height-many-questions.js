const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const sum = (list) => list.reduce((a, b) => a + b, 0)
const turns = (k) => (k === 1 ? '1 turn' : `${k} turns`)
const pillarsSaid = (k) => (k === 1 ? '1 pillar' : `${k} pillars`)
const abc = (q) => 'ABCDEFGH'[q]
// The wishes and their answers as a small table, one column for each event
const table = (wishes, answer, now = [], good = []) => ({ rows: [[...wishes], [...answer]], top: wishes.map((_, q) => abc(q)), left: ['height', 'turns'], tone: { now: now.flatMap((q) => [[0, q], [1, q]]), good: good.map((q) => [1, q]) } })
// Which pillars have to go up for the height w, and which down
const upDown = (pillars, w) => ({ pair: range(0, pillars.length).filter((i) => pillars[i] < w), bad: range(0, pillars.length).filter((i) => pillars[i] > w) })

// The quick way once more, with one slip in it: what people hand in who know the idea and miss a detail
const slip = ({ list = 'pillars.slice().sort((a, b) => a - b)', cost = 'w * k - before[k] + before[n] - before[k] - w * (n - k)', asked = 'wishes' }) => `
function crankTurns(pillars, wishes) {
  const sorted = ${list}, n = sorted.length, before = [0];
  for (const height of sorted) before.push(before[before.length - 1] + height);
  const upTo = (w) => {
    let low = 0, high = n;
    while (low < high) {
      const mid = (low + high) >> 1;
      if (sorted[mid] <= w) low = mid + 1;
      else high = mid;
    }
    return low;
  };
  return ${asked}.map((w) => {
    const k = upTo(w);
    return ${cost};
  });
}
`

export default {
  rank: 29034,
  title: 'Cost to bring all to one height, many questions',
  also: ['sum of absolute differences for each query', 'cost to make all elements equal to a query value', 'cost to level all towers', 'distance to all points for many points'],
  level: 'medium',
  sections: ['binary-search', 'sorting'],
  parts: { 'offline-methods': 'offline-queries' },
  tags: ['offline queries', 'prefix sums', 'binary search', 'sorting'],
  topics: ['searching', 'sorting', 'arrays'],
  about: 'Pillars can be cranked up and down, one turn for each centimetre. For every wished height say how many turns it takes to level them all.',

  task: [
    'On a market square stand pillars that carry a wooden floor on some days. Each one has a crank, and one turn raises or lowers it by one centimetre. `pillars` lists how high they stand now.',
    'Every event wants the floor at a height of its own, and then all pillars have to stand at exactly this height. `wishes[i]` is the height for event `i`.',
    'Return for each wish how many turns all pillars need together. These are only estimates and nobody turns a crank yet, so each wish is counted from the heights in `pillars`.',
  ],
  call: {
    name: 'crankTurns',
    takes: {
      pillars: { type: 'int[]', label: 'Heights of the pillars', min: 0, max: 1000000000, least: 1, upTo: 200000, most: 7 },
      wishes: { type: 'int[]', label: 'Wished heights', min: 0, max: 1000000000, least: 1, upTo: 100000, most: 6 },
    },
    gives: 'long[]',
  },
  examples: [
    { in: { pillars: [7, 2, 9, 4, 4, 12], wishes: [4, 10, 1] }, out: [18, 26, 32], why: 'For height 4 the pillars need 3 + 2 + 5 + 0 + 0 + 8 = 18 turns. For height 10 five of them go up and one goes down. For height 1 all go down.' },
    { in: { pillars: [5, 5], wishes: [5, 0] }, out: [0, 10], why: 'Both pillars stand at 5 already. To bring them down to 0 takes 5 turns each.' },
  ],
  limits: [
    { is: '1 to 200,000 pillars', so: 'Sorting them once is cheap.' },
    { is: '1 to 100,000 wishes', so: 'Going through all pillars for each wish would be 20 billion subtractions.' },
    { is: 'Heights from 0 to 1,000,000,000', so: 'One answer can reach 200 trillion, so count in 64 bits.' },
  ],
  hints: [
    'Take one wish. Some pillars are too low and some too high. If you knew how many are too low and how high these are together, how many turns would they need?',
    'For k pillars that are too low it is k times the wished height, minus their heights. What is it for the others? And how do you get k and the sum quickly?',
    'Sort the pillars. Then the low ones stand at the front, and running totals give the sum of each front part. Or sort the wishes too, and the front part only ever grows.',
  ],
  asks: {
    views: { pillars: { type: 'row', bars: true, label: 'pillars, blue goes up, red goes down' }, wishes: { type: 'grid', look: 'table', label: 'events' } },
    *steps({ pillars, wishes }) {
      const answer = wishes.map(() => null)
      yield { say: `${pillarsSaid(pillars.length)} and ${wishes.length} wishes. One turn moves one pillar by one centimetre.`, pillars: { cells: pillars }, wishes: table(wishes, answer) }
      for (const [q, w] of wishes.entries()) {
        const each = pillars.map((h) => Math.abs(h - w)), sides = upDown(pillars, w)
        answer[q] = sum(each)
        yield { say: `Event ${abc(q)} wants height ${w}. The pillars need ${each.join(' + ')} = ${turns(answer[q])}.${q === 1 ? ' They start from their old heights again.' : ''}`, pillars: { cells: pillars, tone: sides }, wishes: table(wishes, answer, [q]) }
      }
    },
  },
  hidden: [
    { name: 'One pillar, already right', in: { pillars: [6], wishes: [6] }, breaks: 'Turning a pillar that stands at the wished height already. It needs nothing.' },
    { name: 'All too low, all too high', in: { pillars: [3, 1, 2], wishes: [9, 0] }, breaks: 'An empty side. At height 9 no pillar goes down, at height 0 none goes up.', catches: ['Counts only the pillars that go up'] },
    { name: 'One up, one down', in: { pillars: [0, 10], wishes: [5] }, breaks: 'Letting up and down cancel each other. The heights add up to what is wanted, but both pillars need 5 turns.', catches: ['Compares only the two sums'] },
    { name: 'Several at exactly this height', in: { pillars: [4, 6, 4, 4], wishes: [4] }, breaks: 'Putting pillars of the wished height on no side in the count, but on one side in the sum.', catches: ['Counts equal heights on one side only'] },
    { name: 'The same wish three times', in: { pillars: [2, 8], wishes: [5, 5, 5] }, breaks: 'Counting from the height of the wish before. Each time the pillars start at 2 and 8, so it is 6 each time.', catches: ['Starts where the last wish ended'] },
    { name: 'Wishes from high to low', in: { pillars: [1, 4], wishes: [9, 4, 0] }, breaks: 'Returning the answers in the order of the sorted wishes.', catches: ['Answers in sorted order'] },
    { name: 'Pillars in no order', in: { pillars: [9, 1, 8, 2], wishes: [5, 3] }, breaks: 'Halving a list that is not sorted. The low pillars have to stand in front.', catches: ['Does not sort the pillars'] },
    { name: 'Three pillars down to the ground', in: { pillars: [1000000000, 1000000000, 1000000000], wishes: [0, 1000000000] }, breaks: 'A sum in 32 bits. Three billion turns are too many for it.', catches: ['Adds up in 32 bits'] },
    { name: 'Two thousand pillars', size: 2000, make: 'random', breaks: 'Any slip at the border between low and high. A thousand wishes give it many chances.' },
    { name: 'Largest size, like a staircase', size: 200000, make: (r, n) => ({ pillars: r.shuffle(range(1, n + 1)), wishes: r.list(Math.max(1, n >> 1), () => r.int(1, n)) }), want: ({ pillars: { length: n }, wishes }) => wishes.map((w) => (w * (w - 1) + (n - w) * (n - w + 1)) / 2), breaks: 'Going through all pillars for each wish. The heights are 1 to 200,000 in no order, so each answer follows from a formula.', catches: ['add-all-differences', 'Adds up in 32 bits'] },
    { name: 'Largest size, only top and bottom', size: 200000, make: (r, n) => ({ pillars: range(0, n).map((i) => (i % 2 ? 1000000000 : 0)), wishes: r.list(Math.max(1, n >> 1), () => r.int(0, 1000000000)) }), want: ({ pillars: { length: n }, wishes }) => wishes.map((w) => Math.ceil(n / 2) * w + Math.floor(n / 2) * (1000000000 - w)), breaks: 'Going through all pillars for each wish, and sums beyond 32 bits. Half of the pillars go up and half go down.', catches: ['add-all-differences', 'Adds up in 32 bits', 'Counts only the pillars that go up'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Going through all pillars for each wish. That is 20 billion subtractions.', catches: ['add-all-differences', 'Adds up in 32 bits'] },
  ],
  random(r, size) {
    const far = size ? 1000000000 : r.pick([4, 12])
    return { pillars: r.list(size ?? r.int(1, 7), () => r.int(0, far)), wishes: r.list(size ? Math.max(1, size >> 1) : r.int(1, 6), () => r.int(0, far)) }
  },
  worst: (n) => ({ pillars: range(0, n).map((i) => (i * 37) % 1000), wishes: range(0, Math.max(1, n >> 1)).map((i) => (i * 53) % 1000) }),

  approaches: [
    {
      id: 'add-all-differences',
      name: 'Go through all pillars for each wish',
      time: 'O(n · q)', space: 'O(1)', growth: false,
      cost: 'Each of the q wishes looks at all n pillars. With 200,000 pillars and 100,000 wishes that is 20 billion subtractions.',
      idea: [
        'A pillar at height 9 that should stand at 4 needs 5 turns, and so does one at 4 that should stand at 9. It is the difference without the sign.',
        'For each wish go through all pillars and add up these differences.',
      ],
      right: 'No turn helps two pillars at once, so the pillars can be counted one by one. And none needs fewer turns than its distance from the wished height, because each turn changes it by one centimetre only.',
      use: 'For a handful of wishes. It needs no preparation and works while the pillars change.',
      views: { pillars: { type: 'row', bars: true, label: 'pillars, blue goes up, red goes down' }, each: { type: 'row', label: 'turns for each pillar' }, wishes: { type: 'grid', look: 'table', label: 'events' } },
      *steps({ pillars, wishes }) {
        const answer = wishes.map(() => null)
        yield { at: 'begin', say: 'No wish is answered yet, and the pillars stay in the order in which they came.', vars: {}, pillars: { cells: pillars }, each: { cells: [] }, wishes: table(wishes, answer) }
        for (const [q, w] of wishes.entries()) {
          const each = pillars.map((h) => Math.abs(h - w))
          answer[q] = sum(each)
          yield { at: ['wish', 'add', 'note'], say: `Height ${w} for event ${abc(q)}: all ${pillarsSaid(pillars.length)} are looked at once more, and their ways add up to ${answer[q]}.`, vars: { w, turns: answer[q] }, pillars: { cells: pillars, tone: upDown(pillars, w) }, each: { cells: each }, wishes: table(wishes, answer, [q]) }
        }
        yield { at: 'end', say: `That made ${pillars.length} · ${wishes.length} = ${pillars.length * wishes.length} differences.`, vars: {}, pillars: { cells: pillars }, each: { cells: [] }, wishes: table(wishes, answer, [], range(0, wishes.length)) }
        return answer
      },
      code: {
        python: `
def crank_turns(pillars, wishes):
    answers = []                                      #@ begin
    for w in wishes:                                  #@ wish
        turns = 0                                     #@ wish
        for height in pillars:                        #@ add
            turns += abs(height - w)                  #@ add
        answers.append(turns)                         #@ note
    return answers                                    #@ end
`,
        js: `
function crankTurns(pillars, wishes) {
  const answers = [];                                 //@ begin
  for (const w of wishes) {                           //@ wish
    let turns = 0;                                    //@ wish
    for (const height of pillars) {                   //@ add
      turns += Math.abs(height - w);                  //@ add
    }
    answers.push(turns);                              //@ note
  }
  return answers;                                     //@ end
}
`,
        java: `
class Solution {
  static long[] crankTurns(int[] pillars, int[] wishes) {
    long[] answers = new long[wishes.length];         //@ begin
    for (int q = 0; q < wishes.length; q++) {         //@ wish
      int w = wishes[q];                              //@ wish
      long turns = 0;                                 //@ wish
      for (int height : pillars) {                    //@ add
        turns += Math.abs(height - w);                //@ add
      }
      answers[q] = turns;                             //@ note
    }
    return answers;                                   //@ end
  }
}
`,
        cpp: `
#include <cstdlib>
#include <vector>
using namespace std;

vector<long long> crankTurns(const vector<int>& pillars, const vector<int>& wishes) {
  vector<long long> answers;                          //@ begin
  for (int w : wishes) {                              //@ wish
    long long turns = 0;                              //@ wish
    for (int height : pillars) {                      //@ add
      turns += abs(height - w);                       //@ add
    }
    answers.push_back(turns);                         //@ note
  }
  return answers;                                     //@ end
}
`,
      },
    },
    {
      id: 'search-each-wish',
      name: 'Sort, add up once, search for each wish',
      time: 'O((n + q) log n)', space: 'O(n)', growth: false,
      cost: 'Sorting takes n log n steps, the totals n. Then each wish is one search by halving, about 18 looks among 200,000 pillars.',
      idea: [
        'Sort the pillars. For any wish those that are too low stand at the front and the others behind them.',
        'If k pillars stand at the front, they should have k · w centimetres together, and they have as much as the running total after k pillars says. The difference is what they need. Behind the border it is the other way round.',
        'So write down the running totals once. Then each wish needs only its border k, and halving finds it.',
      ],
      right: 'In the front part no pillar is higher than w, so all differences there have the same sign and may be taken together: the sum of (w − height) is k · w minus the sum of the heights. Behind the border the same holds with the sign turned. A pillar at exactly w adds 0 on either side.',
      use: 'When wishes come in one after the other and each wants its answer at once.',
      views: { pillars: { type: 'row', bars: true, label: 'sorted, blue: up to the wished height' }, before: { type: 'row', label: 'sum of the first 0, 1, 2 … pillars' }, wishes: { type: 'grid', look: 'table', label: 'events' } },
      *steps({ pillars, wishes }) {
        const sorted = [...pillars].sort((a, b) => a - b), n = sorted.length, before = [0], answer = wishes.map(() => null)
        yield { at: 'sort', say: 'Sort the pillars. For every wish the ones that are too low now stand in front.', vars: {}, pillars: { cells: sorted }, before: { cells: [] }, wishes: table(wishes, answer) }
        for (const h of sorted) before.push(before.at(-1) + h)
        yield { at: 'total', say: `Add up once from left to right. All ${pillarsSaid(n)} together are ${before[n]} high.`, vars: { n }, pillars: { cells: sorted }, before: { cells: before }, wishes: table(wishes, answer) }
        for (const [q, w] of wishes.entries()) {
          const k = sorted.filter((h) => h <= w).length, up = w * k - before[k], down = before[n] - before[k] - w * (n - k)
          const tone = { pair: range(0, k), bad: range(k, n) }
          yield { at: ['wish', 'search'], say: `Height ${w} for event ${abc(q)}. Halving finds the border: ${k ? pillarsSaid(k) : 'no pillar'} up to ${w}, ${n - k} above it.`, vars: { w, k }, pillars: { cells: sorted, tone }, before: { cells: before, tone: { now: [k] } }, wishes: table(wishes, answer, [q]) }
          answer[q] = up + down
          yield { at: ['up', 'down', 'note'], say: `Up: ${k} · ${w} − ${before[k]} = ${up}. Down: ${before[n]} − ${before[k]} − ${n - k} · ${w} = ${down}. Together ${turns(answer[q])}.`, vars: { w, k, up, down }, pillars: { cells: sorted, tone }, before: { cells: before, tone: { now: [k], pair: k === n ? [] : [n] } }, wishes: table(wishes, answer, [q]) }
        }
        yield { at: 'end', say: 'For each wish one border and two totals were enough, and no pillar was added up again.', vars: {}, pillars: { cells: sorted }, before: { cells: before }, wishes: table(wishes, answer, [], range(0, wishes.length)) }
        return answer
      },
      code: {
        python: `
from bisect import bisect_right

def crank_turns(pillars, wishes):
    sorted_pillars, n = sorted(pillars), len(pillars)  #@ sort
    before = [0]                                      #@ total
    for height in sorted_pillars:                     #@ total
        before.append(before[-1] + height)            #@ total
    answers = []
    for w in wishes:                                  #@ wish
        k = bisect_right(sorted_pillars, w)           #@ search
        up = w * k - before[k]                        #@ up
        down = before[n] - before[k] - w * (n - k)    #@ down
        answers.append(up + down)                     #@ note
    return answers                                    #@ end
`,
        js: `
function crankTurns(pillars, wishes) {
  const sorted = [...pillars].sort((a, b) => a - b), n = sorted.length;  //@ sort
  const before = [0];                                 //@ total
  for (const height of sorted) before.push(before.at(-1) + height);  //@ total
  const upTo = (w) => {
    let low = 0, high = n;
    while (low < high) {
      const mid = (low + high) >> 1;
      if (sorted[mid] <= w) low = mid + 1;
      else high = mid;
    }
    return low;
  };
  const answers = [];
  for (const w of wishes) {                           //@ wish
    const k = upTo(w);                                //@ search
    const up = w * k - before[k];                     //@ up
    const down = before[n] - before[k] - w * (n - k);  //@ down
    answers.push(up + down);                          //@ note
  }
  return answers;                                     //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int upTo(int[] sorted, int w) {
    int low = 0, high = sorted.length;
    while (low < high) {
      int mid = (low + high) / 2;
      if (sorted[mid] <= w) low = mid + 1;
      else high = mid;
    }
    return low;
  }

  static long[] crankTurns(int[] pillars, int[] wishes) {
    int[] sorted = pillars.clone();                   //@ sort
    Arrays.sort(sorted);                              //@ sort
    int n = sorted.length;                            //@ total
    long[] before = new long[n + 1], answers = new long[wishes.length];  //@ total
    for (int i = 0; i < n; i++) before[i + 1] = before[i] + sorted[i];  //@ total
    for (int q = 0; q < wishes.length; q++) {         //@ wish
      long w = wishes[q];                             //@ wish
      int k = upTo(sorted, wishes[q]);                //@ search
      long up = w * k - before[k];                    //@ up
      long down = before[n] - before[k] - w * (n - k);  //@ down
      answers[q] = up + down;                         //@ note
    }
    return answers;                                   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<long long> crankTurns(const vector<int>& pillars, const vector<int>& wishes) {
  vector<int> sorted = pillars;                       //@ sort
  sort(sorted.begin(), sorted.end());                 //@ sort
  int n = sorted.size();                              //@ total
  vector<long long> before(n + 1), answers;           //@ total
  for (int i = 0; i < n; i++) before[i + 1] = before[i] + sorted[i];  //@ total
  for (long long w : wishes) {                        //@ wish
    int k = upper_bound(sorted.begin(), sorted.end(), w) - sorted.begin();  //@ search
    long long up = w * k - before[k];                 //@ up
    long long down = before[n] - before[k] - w * (n - k);  //@ down
    answers.push_back(up + down);                     //@ note
  }
  return answers;                                     //@ end
}
`,
      },
    },
    {
      id: 'sort-the-wishes-too',
      name: 'Sort the wishes too and walk once',
      time: 'O(n log n + q log q)', space: 'O(n + q)', growth: false,
      cost: 'Two sorts, and then the border passes each of the n pillars once. For 200,000 pillars and 100,000 wishes that is about 5 million steps.',
      idea: [
        'All wishes are known before the first answer is due. So you may take them in any order, and from low to high is the best one.',
        'When the wished height rises, pillars only ever change from too high to too low. The border moves to the right and never back. Carry the number and the sum of the pillars in front of it along.',
        'Write each answer at the place where its wish stands in the list, and nobody sees in which order you worked.',
      ],
      right: 'The border for a higher wish can never lie further left, because a pillar that is not higher than the old wish is not higher than the new one either. So going on from the last border finds the right one. The formula is the same as with the running totals, only the total is made on the way.',
      use: 'When all wishes lie on the table. Nothing has to be searched, and no list of totals is kept.',
      views: { pillars: { type: 'row', bars: true, label: 'sorted, blue: passed by the border' }, wishes: { type: 'grid', look: 'table', label: 'events, from low to high' } },
      *steps({ pillars, wishes }) {
        const sorted = [...pillars].sort((a, b) => a - b), n = sorted.length, total = sum(sorted), answer = wishes.map(() => null), turn = range(0, wishes.length).sort((a, b) => wishes[a] - wishes[b] || a - b)
        let k = 0, low = 0
        yield { at: ['sort', 'begin'], say: `Sort the pillars, and serve the wishes from low to high: ${turn.map(abc).join(', ')}. No pillar is passed yet.`, vars: { total, k, low }, pillars: { cells: sorted }, wishes: table(wishes, answer) }
        for (const q of turn) {
          const w = wishes[q], from = k
          while (k < n && sorted[k] <= w) low += sorted[k++]
          yield { at: ['wish', ...(k > from ? ['pass'] : [])], say: `Event ${abc(q)} wants ${w}. ${k > from ? `The border passes ${sorted.slice(from, k).join(', ')} and never comes back.` : 'The next pillar is higher, so the border stays.'} In front of it: ${k}, with sum ${low}.`, vars: { w, k, low }, pillars: { cells: sorted, tone: { pair: range(0, k), now: range(from, k) } }, wishes: table(wishes, answer, [q]) }
          const up = w * k - low, down = total - low - w * (n - k)
          answer[q] = up + down
          yield { at: ['up', 'down', 'note'], say: `Up: ${k} · ${w} − ${low} = ${up}. Down: ${total} − ${low} − ${n - k} · ${w} = ${down}. So ${turns(answer[q])} for event ${abc(q)}.`, vars: { w, up, down }, pillars: { cells: sorted, tone: { pair: range(0, k), bad: range(k, n) } }, wishes: table(wishes, answer, [q]) }
        }
        yield { at: 'end', say: 'The border went through the row once for all wishes, and each answer stands in the column of its event.', vars: {}, pillars: { cells: sorted }, wishes: table(wishes, answer, [], range(0, wishes.length)) }
        return answer
      },
      code: {
        python: `
def crank_turns(pillars, wishes):
    heights, n = sorted(pillars), len(pillars)        #@ sort
    turn = sorted(range(len(wishes)), key=lambda q: wishes[q])  #@ sort
    total, k, low = sum(heights), 0, 0                #@ begin
    answers = [0] * len(wishes)                       #@ begin
    for q in turn:                                    #@ wish
        w = wishes[q]                                 #@ wish
        while k < n and heights[k] <= w:
            low += heights[k]                         #@ pass
            k += 1                                    #@ pass
        up = w * k - low                              #@ up
        down = total - low - w * (n - k)              #@ down
        answers[q] = up + down                        #@ note
    return answers                                    #@ end
`,
        js: `
function crankTurns(pillars, wishes) {
  const heights = [...pillars].sort((a, b) => a - b), n = heights.length;  //@ sort
  const turn = wishes.map((_, q) => q).sort((a, b) => wishes[a] - wishes[b]);  //@ sort
  const total = heights.reduce((a, b) => a + b, 0);   //@ begin
  const answers = new Array(wishes.length).fill(0);   //@ begin
  let k = 0, low = 0;                                 //@ begin
  for (const q of turn) {                             //@ wish
    const w = wishes[q];                              //@ wish
    while (k < n && heights[k] <= w) {
      low += heights[k];                              //@ pass
      k++;                                            //@ pass
    }
    const up = w * k - low;                           //@ up
    const down = total - low - w * (n - k);           //@ down
    answers[q] = up + down;                           //@ note
  }
  return answers;                                     //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static long[] crankTurns(int[] pillars, int[] wishes) {
    int[] heights = pillars.clone();                  //@ sort
    Arrays.sort(heights);                             //@ sort
    long[] turn = new long[wishes.length];            //@ sort
    for (int q = 0; q < turn.length; q++) turn[q] = ((long) wishes[q] << 20) + q;  //@ sort
    Arrays.sort(turn);                                //@ sort
    int n = heights.length, k = 0;                    //@ begin
    long total = 0, low = 0;                          //@ begin
    for (int height : heights) total += height;       //@ begin
    long[] answers = new long[wishes.length];         //@ begin
    for (long next : turn) {                          //@ wish
      int q = (int) (next & 0xfffff);                 //@ wish
      long w = wishes[q];                             //@ wish
      while (k < n && heights[k] <= w) {
        low += heights[k];                            //@ pass
        k++;                                          //@ pass
      }
      long up = w * k - low;                          //@ up
      long down = total - low - w * (n - k);          //@ down
      answers[q] = up + down;                         //@ note
    }
    return answers;                                   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <vector>
using namespace std;

vector<long long> crankTurns(const vector<int>& pillars, const vector<int>& wishes) {
  vector<int> heights = pillars, turn(wishes.size());  //@ sort
  sort(heights.begin(), heights.end());               //@ sort
  iota(turn.begin(), turn.end(), 0);                  //@ sort
  sort(turn.begin(), turn.end(), [&](int a, int b) { return wishes[a] < wishes[b]; });  //@ sort
  long long total = accumulate(heights.begin(), heights.end(), 0LL), low = 0;  //@ begin
  int n = heights.size(), k = 0;                      //@ begin
  vector<long long> answers(wishes.size());           //@ begin
  for (int q : turn) {                                //@ wish
    long long w = wishes[q];                          //@ wish
    while (k < n && heights[k] <= w) {
      low += heights[k];                              //@ pass
      k++;                                            //@ pass
    }
    long long up = w * k - low;                       //@ up
    long long down = total - low - w * (n - k);       //@ down
    answers[q] = up + down;                           //@ note
  }
  return answers;                                     //@ end
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Compares only the two sums', js: slip({ cost: 'Math.abs(w * n - before[n])' }) },
    { name: 'Counts only the pillars that go up', js: slip({ cost: 'w * k - before[k]' }) },
    { name: 'Counts equal heights on one side only', js: slip({ cost: 'w * upTo(w - 1) - before[upTo(w - 1)] + before[n] - before[upTo(w - 1)] - w * (n - k)' }) },
    {
      name: 'Starts where the last wish ended',
      js: `
function crankTurns(pillars, wishes) {
  const first = pillars.reduce((turns, height) => turns + Math.abs(height - wishes[0]), 0);
  return wishes.map((w, q) => (q === 0 ? first : pillars.length * Math.abs(w - wishes[q - 1])));
}
`,
    },
    { name: 'Answers in sorted order', js: slip({ asked: 'wishes.slice().sort((a, b) => a - b)' }) },
    { name: 'Does not sort the pillars', js: slip({ list: 'pillars' }) },
    { name: 'Adds up in 32 bits', js: slip({ cost: '(w * k - before[k] + before[n] - before[k] - w * (n - k)) | 0' }) },
  ],
  mistakes: [
    { title: 'Up and down do not cancel', text: 'One pillar that is 3 too low and one that is 3 too high have the right sum together, but 6 turns are needed. So the two sides have to be counted apart, each with its own sign.', wrong: 'Compares only the two sums', shows: { pillars: [3, 9], wishes: [6] } },
    { title: 'Two different borders', text: 'Pillars at exactly the wished height may be put on either side, but on the same side in the count and in the sum. Use one border k for everything.', wrong: 'Counts equal heights on one side only', shows: { pillars: [3, 3, 8], wishes: [3] } },
    { title: 'Turning the cranks for real', text: 'The wishes are estimates. After one wish the pillars still stand as they did before, so the next one is not counted from the last height.', wrong: 'Starts where the last wish ended', shows: { pillars: [1, 6], wishes: [3, 4] } },
    { title: 'Losing the order of the wishes', text: 'Whoever sorts the wishes has to remember where each one stood. Sort their places and not their heights.', wrong: 'Answers in sorted order', shows: { pillars: [2, 2], wishes: [7, 2] } },
  ],
  questions: [
    { q: 'Which height is the cheapest of all?', a: 'The one in the middle of the sorted pillars, the median. One centimetre further up costs a turn for each pillar below and saves one for each above. So as long as more pillars stand above, going up pays.' },
    { q: 'What if raising costs more than lowering?', a: 'Both sides are counted apart already. Multiply the part for going up with one price and the part for going down with the other, then add them.' },
    { q: 'Which of the two quick ways should I take?', a: 'If all wishes are known, sort them as well: the border walks once and no totals have to be kept. If they come in one by one, keep the running totals and search each time.' },
    { q: 'What if pillars are added or removed in between?', a: 'Then the sorted list would have to change each time. Two Fenwick trees over the ranks of the heights, one for the number of pillars and one for their sum, give both values in about log n steps and take changes as well.' },
  ],
  related: ['cheapest-meeting-point-on-a-line', 'sum-of-differences-over-all-pairs', 'how-many-shops-are-open', 'how-far-do-the-two-fingers-walk'],
}
