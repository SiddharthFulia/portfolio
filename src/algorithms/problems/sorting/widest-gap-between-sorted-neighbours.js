const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const metres = (n) => (n === 1 ? '1 metre' : `${n} metres`)
const scaleOf = (lamps) => ({ from: Math.min(...lamps), to: Math.max(...lamps), points: [...new Set(lamps)] })

export default {
  rank: 711,
  title: 'Widest gap between sorted neighbours',
  known: ['pigeonhole principle', 'bucket sort'],
  also: ['maximum gap', 'largest gap in sorted order in linear time', 'maximum difference between successive elements'],
  level: 'hard',
  sections: ['arrays'],
  tags: ['sorting', 'maths'],
  topics: ['sorting', 'searching'],
  about: 'If the list were sorted, how far apart would the two most distant neighbours be? It can be told without sorting.',

  task: [
    'A country road is lit by street lamps. Volunteers have reported where they stand, in metres from the village, in the order in which they came across them. `lamps` holds these numbers. A lamp may have been reported twice.',
    'Return the length of the longest dark stretch: the largest distance between two lamps that follow each other along the road. If all reports name the same place, that is 0. Can you find it without sorting the list?',
  ],
  call: {
    name: 'widestGap',
    takes: { lamps: { type: 'int[]', label: 'Lamps', min: 0, max: 1000000000, least: 2, upTo: 50000, most: 8 } },
    gives: 'int',
  },
  examples: [
    { in: { lamps: [23, 45, 3, 37, 9, 20, 6] }, out: 14, why: 'Along the road the lamps stand at 3, 6, 9, 20, 23, 37 and 45. From 23 to 37 it is dark for 14 metres, longer than anywhere else.' },
    { in: { lamps: [40, 10, 30, 20] }, out: 10, why: 'The lamps stand 10 metres apart everywhere, so the widest gap is as large as all the others.' },
    { in: { lamps: [7, 7, 7] }, out: 0, why: 'Three people have reported the same lamp. There is no second one, so no gap.' },
  ],
  limits: [
    { is: '2 to 50,000 reports', so: 'Sorting them takes about 16 looks at each one. The last solution looks at each only twice.' },
    { is: 'Places from 0 to 1,000,000,000', so: 'Marking every lamp on a map of the road, metre by metre, would need a billion places.' },
  ],
  hints: [
    'Seven lamps stand between metre 3 and metre 45. How wide must the widest gap be at least, wherever they stand?',
    'It is never smaller than the average gap. So two lamps that are closer together than the average are not interesting to each other.',
    'Cut the road into pieces so short that two lamps in one piece are always closer than the average gap. What do you still have to know of each piece?',
  ],
  asks: {
    views: { lamps: { type: 'row', label: 'lamps, as they were reported', index: false }, road: { type: 'line', label: 'the road' } },
    *steps({ lamps }) {
      const draw = (say, tone = {}, dark) => ({ say, vars: {}, lamps: { cells: lamps, tone: Object.fromEntries(Object.entries(tone).map(([t, list]) => [t, list.map((x) => lamps.indexOf(x))])) }, road: { ...scaleOf(lamps), tone, ...(dark && { span: { dark } }) } })
      yield draw('Seven lamps were reported, in no order. On the road they stand like this.')
      yield draw('23 and 45 were reported one after the other. But 37 stands between them, so this is no dark stretch.', { bad: [23, 45], now: [37] }, [23, 45])
      yield draw('Between 9 and 20 there is no lamp. Here it is dark for 11 metres.', { pair: [9, 20] }, [9, 20])
      yield draw('Between 23 and 37 it is dark for 14 metres. No stretch is longer.', { good: [23, 37] }, [23, 37])
      yield { ...draw('Asked for is only the length, 14.', { good: [23, 37] }, [23, 37]), vars: { answer: 14 } }
    },
  },
  cases: [
    { name: 'Two lamps', in: { lamps: [80, 15] } },
    { name: 'All in the same place', in: { lamps: [4, 4, 4, 4] } },
    { name: 'Two places, many reports', in: { lamps: [9, 2, 9, 9, 2, 2] } },
    { name: 'The gap is at the very end', in: { lamps: [6, 60, 5, 7, 4] } },
    { name: 'A gap between two full pieces', in: { lamps: [0, 4, 10, 14, 20, 24, 30] } },
    { name: 'Numbers of different length', in: { lamps: [9, 100, 95, 11, 98] } },
    { name: 'Every metre has a lamp', in: { lamps: [3, 6, 1, 5, 2, 4] } },
    { name: 'From one end to the other', in: { lamps: [1000000000, 0, 499999999] } },
  ],
  large: [1000, 50000],
  random: (r, n = r.int(2, 8)) => ({ lamps: r.ints(n, 0, n > 8 ? 1000000000 : r.pick([9, 30, 99])) }),
  worst: (n) => ({ lamps: range(0, n).map((i) => ((i * 7919) % n) * 20000 + ((i * i) % 9973)) }),

  approaches: [
    {
      id: 'next-lamp-for-each',
      name: 'From each lamp, search the next one',
      time: 'O(n²)', space: 'O(1)',
      cost: 'For each of the n lamps all n reports are read, for 50,000 lamps that is 2.5 billion looks.',
      idea: [
        'Stand under a lamp and look along the road. Among all lamps that are further away from the village, the nearest one ends the dark stretch.',
        'Do that for every lamp and keep the longest stretch. The last lamp has no next one and is left out.',
      ],
      right: 'Every dark stretch begins at some lamp and ends at the nearest one after it. As each lamp is tried as the beginning, every stretch is measured. Reports of the same place do no harm: a lamp is never its own next one, because the next one has to be further away.',
      use: 'To check another solution on small lists.',
      views: { road: { type: 'line', label: 'the road' } },
      *steps({ lamps }) {
        let widest = 0
        yield { at: 'begin', say: `${lamps.length} reports. No dark stretch has been measured yet.`, vars: { widest }, road: scaleOf(lamps) }
        for (const [i, a] of lamps.entries()) {
          const behind = lamps.filter((x) => x > a), next = Math.min(...behind), done = { gone: lamps.slice(0, i).filter((x) => x !== a && x !== next) }
          if (!behind.length) { yield { at: 'next', say: `No lamp is further away than ${a}, so no stretch begins here.`, vars: { widest, a }, road: { ...scaleOf(lamps), tone: { ...done, now: [a] } } }; continue }
          const gap = next - a, more = gap > widest
          if (more) widest = gap
          yield { at: ['next', 'gap'], say: `After ${a} the next lamp is ${next}: ${metres(gap)}. ${more ? 'That is the longest so far.' : gap === widest ? 'That is as long as the longest so far.' : `${widest} is longer.`}`, vars: { widest, a, next }, road: { ...scaleOf(lamps), tone: { ...done, now: [a], [more ? 'good' : 'pair']: [next] }, span: { dark: [a, next] } } }
        }
        yield { at: 'end', say: `Every lamp was tried. The widest gap is ${widest}.`, vars: { widest }, road: scaleOf(lamps) }
        return widest
      },
      code: {
        python: `
def widest_gap(lamps):
    widest = 0                                   #@ begin
    for a in lamps:
        nearest = min((x for x in lamps if x > a), default=None)   #@ next
        if nearest is not None:
            widest = max(widest, nearest - a)    #@ gap
    return widest                                #@ end
`,
        js: `
function widestGap(lamps) {
  let widest = 0;                                //@ begin
  for (const a of lamps) {
    let next = Infinity;
    for (let i = 0; i < lamps.length; i++) {
      if (lamps[i] > a && lamps[i] < next) next = lamps[i];   //@ next
    }
    if (next < Infinity) widest = Math.max(widest, next - a);   //@ gap
  }
  return widest;                                 //@ end
}
`,
        java: `
class Solution {
  static int widestGap(int[] lamps) {
    int widest = 0;                              //@ begin
    for (int a : lamps) {
      int next = Integer.MAX_VALUE;
      for (int x : lamps) {
        if (x > a && x < next) next = x;         //@ next
      }
      if (next < Integer.MAX_VALUE) widest = Math.max(widest, next - a);   //@ gap
    }
    return widest;                               //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

int widestGap(const vector<int>& lamps) {
  int widest = 0;                                //@ begin
  for (int a : lamps) {
    int next = INT_MAX;
    for (int x : lamps) {
      if (x > a && x < next) next = x;           //@ next
    }
    if (next < INT_MAX) widest = max(widest, next - a);   //@ gap
  }
  return widest;                                 //@ end
}
`,
      },
    },
    {
      id: 'sort-and-compare',
      name: 'Sort, then compare neighbours',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Sorting 50,000 reports takes about 800,000 comparisons, the walk afterwards 49,999 subtractions.',
      idea: [
        'Sort the reports. Then each lamp stands beside the one that follows it on the road, and no search is needed.',
        'Walk along the sorted list once, subtract each number from the next one and keep the largest result.',
      ],
      right: 'In the sorted list no lamp lies between two neighbours, so each difference is one dark stretch or 0 for a double report. The other way round, the two ends of a dark stretch are neighbours in the list. So the largest difference is the longest stretch.',
      use: 'Nearly always. It is short, and for lists that fit into memory hardly slower than the next one.',
      views: { sorted: { type: 'row', label: 'lamps, sorted', index: false }, road: { type: 'line', label: 'the road' } },
      *steps({ lamps }) {
        const sorted = [...lamps].sort((a, b) => a - b)
        let widest = 0
        yield { at: 'sort', say: 'Sort the reports. Now the lamps stand in the list as they do along the road.', vars: { widest }, sorted: { cells: sorted }, road: scaleOf(lamps) }
        for (let i = 1; i < sorted.length; i++) {
          const a = sorted[i - 1], b = sorted[i], gap = b - a, more = gap > widest
          if (more) widest = gap
          yield { at: 'gap', say: gap ? `From ${a} to ${b} it is dark for ${metres(gap)}. ${more ? 'That is the longest so far.' : gap === widest ? 'That is as long as the longest so far.' : `${widest} is longer.`}` : `${a} was reported twice, so there is no gap.`, vars: { widest, gap }, sorted: { cells: sorted, tone: { gone: range(0, i - 1), [more ? 'good' : 'pair']: [i - 1, i] } }, road: { ...scaleOf(lamps), tone: { [more ? 'good' : 'pair']: [a, b] }, ...(gap && { span: { dark: [a, b] } }) } }
        }
        yield { at: 'end', say: `The end of the road is reached. The widest gap is ${widest}.`, vars: { widest }, sorted: { cells: sorted }, road: scaleOf(lamps) }
        return widest
      },
      code: {
        python: `
def widest_gap(lamps):
    lamps = sorted(lamps)                        #@ sort
    widest = 0
    for a, b in zip(lamps, lamps[1:]):
        widest = max(widest, b - a)              #@ gap
    return widest                                #@ end
`,
        js: `
function widestGap(lamps) {
  const sorted = [...lamps].sort((a, b) => a - b);   //@ sort
  let widest = 0;
  for (let i = 1; i < sorted.length; i++) {
    widest = Math.max(widest, sorted[i] - sorted[i - 1]);   //@ gap
  }
  return widest;                                 //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int widestGap(int[] lamps) {
    int[] sorted = lamps.clone();
    Arrays.sort(sorted);                         //@ sort
    int widest = 0;
    for (int i = 1; i < sorted.length; i++) {
      widest = Math.max(widest, sorted[i] - sorted[i - 1]);   //@ gap
    }
    return widest;                               //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int widestGap(vector<int> lamps) {
  sort(lamps.begin(), lamps.end());              //@ sort
  int widest = 0;
  for (size_t i = 1; i < lamps.size(); i++) {
    widest = max(widest, lamps[i] - lamps[i - 1]);   //@ gap
  }
  return widest;                                 //@ end
}
`,
      },
    },
    {
      id: 'pieces-of-average-length',
      name: 'Cut the road into pieces of average gap length',
      time: 'O(n)', space: 'O(n)',
      cost: 'One walk for the two ends, one that drops each lamp into its piece, one along at most n pieces. Nothing is sorted on the way.',
      idea: [
        'The n lamps have n − 1 gaps between them, and together these cover the road from the first lamp to the last. The widest gap is at least as wide as their average. Cut the road into pieces of that length, rounded up. Two lamps in the same piece are then closer together than the widest gap, so they can never be its two ends.',
        'So nobody has to know what goes on inside a piece. Keep only its lowest and its highest lamp. Then walk along the pieces: every gap that matters leads from the highest lamp of one piece to the lowest lamp of the next piece that is not empty.',
      ],
      right: 'Call the length of a piece w. It is the average gap rounded up. The widest gap is a whole number and not below the average, so it is at least w. Two lamps in one piece are at most w − 1 apart. So the widest gap runs from one piece into another. All lamps on its way are missing, so it starts at the highest lamp of its piece and ends at the lowest one of the next piece with a lamp. Each such pair is measured.',
      use: 'For very long lists, when sorting is the slowest part, or when the numbers arrive one by one and their ends are known.',
      views: { road: { type: 'line', label: 'the road' }, pieces: { type: 'grid', label: 'pieces: begin, lowest and highest lamp' } },
      *steps({ lamps }) {
        const n = lamps.length, low = Math.min(...lamps), high = Math.max(...lamps), road = scaleOf(lamps)
        if (low === high) { yield { at: ['ends', 'same'], say: `All reports name the place ${low}. There is no second lamp, so the answer is 0.`, vars: { low, high }, road, pieces: { rows: [[low], [low], [high]], left: ['from', 'low', 'high'] } }; return 0 }
        const width = Math.ceil((high - low) / (n - 1)), count = Math.floor((high - low) / width) + 1, starts = range(0, count).map((b) => low + b * width), lows = Array(count).fill(''), highs = Array(count).fill(''), dropped = []
        const pieces = (tone = {}) => ({ rows: [starts, lows, highs], left: ['from', 'low', 'high'], tone }), end = (b) => Math.min(high, starts[b] + width - 1), average = (high - low) / (n - 1)
        yield { at: 'ends', say: `The lamps reach from ${low} to ${high}, that is ${metres(high - low)}. ${n} lamps have ${n - 1} ${n === 2 ? 'gap' : 'gaps'}, on average ${Number.isInteger(average) ? '' : 'about '}${+average.toFixed(1)}.`, vars: {}, road: { ...road, tone: { now: [low, high] } }, pieces: pieces() }
        yield { at: 'width', say: `The widest gap is not below the average, so at least ${width}. Cut pieces of ${metres(width)}: two lamps in one piece are at most ${width - 1} apart.`, vars: { width }, road: { ...road, span: { piece: [low, end(0)] } }, pieces: pieces({ now: range(0, count).map((b) => [0, b]) }) }
        for (const x of lamps) {
          const b = Math.floor((x - low) / width), first = lows[b] === '', under = !first && x < lows[b], over = !first && x > highs[b]
          if (first || under) lows[b] = x
          if (first || over) highs[b] = x
          dropped.push(x)
          const say = `${x} falls into the piece that begins at ${starts[b]}. ${first ? 'It is the first one there, so it is the lowest and the highest.' : under ? 'It is the lowest there now.' : over ? 'It is the highest there now.' : x === lows[b] || x === highs[b] ? 'It was noted already.' : `It lies between ${lows[b]} and ${highs[b]}. Nobody will ask for it again.`}`
          yield { at: ['piece', ...(first || under ? ['low'] : []), ...(first || over ? ['high'] : [])], say, vars: { width, x, b }, road: { ...road, tone: { kept: dropped, now: [x] }, span: { piece: [starts[b], end(b)] } }, pieces: pieces({ now: [[0, b]], good: [...(first || under ? [[1, b]] : []), ...(first || over ? [[2, b]] : [])] }) }
        }
        let widest = 0, last = low
        for (let b = 0; b < count; b++) {
          if (lows[b] === '') { yield { at: 'empty', say: `The piece from ${starts[b]} to ${starts[b] + width - 1} has no lamp. The dark stretch that began at ${last} goes on.`, vars: { widest, last, b }, road: { ...road, tone: { pair: [last] }, span: { dark: [last, end(b)] } }, pieces: pieces({ gone: [[0, b], [1, b], [2, b]] }) }; continue }
          const gap = lows[b] - last, more = gap > widest, from = last
          if (more) widest = gap
          last = highs[b]
          yield { at: 'gap', say: b ? `The next lamp after ${from} is ${lows[b]}, the lowest of this piece: ${metres(gap)}. ${more ? 'That is the longest so far.' : gap === widest ? 'As long as the longest so far.' : `${widest} is longer.`} Go on from ${last}.` : `Whatever happens inside the first piece is less than ${width}. Its highest lamp is ${last}, go on from there.`, vars: { widest, last, b }, road: { ...road, tone: b ? { [more ? 'good' : 'pair']: [from, lows[b]] } : { pair: [last] }, span: { [b ? 'dark' : 'piece']: b ? [from, lows[b]] : [low, end(0)] } }, pieces: pieces(b ? { [more ? 'good' : 'pair']: [[1, b]], now: [[0, b]], kept: [[2, b]] } : { now: [[0, 0]], kept: [[2, 0]] }) }
        }
        yield { at: 'end', say: `The widest gap is ${widest}, and nothing was sorted.`, vars: { widest }, road, pieces: pieces() }
        return widest
      },
      code: {
        python: `
def widest_gap(lamps):
    n, low, high = len(lamps), min(lamps), max(lamps)   #@ ends
    if low == high:
        return 0                                 #@ same
    width = (high - low + n - 2) // (n - 1)      #@ width
    lows, highs = [None] * n, [None] * n
    for x in lamps:
        b = (x - low) // width                   #@ piece
        if lows[b] is None or x < lows[b]:
            lows[b] = x                          #@ low
        if highs[b] is None or x > highs[b]:
            highs[b] = x                         #@ high
    widest, last = 0, low
    for b in range(n):
        if lows[b] is None:                      #@ empty
            continue
        widest = max(widest, lows[b] - last)     #@ gap
        last = highs[b]                          #@ gap
    return widest                                #@ end
`,
        js: `
function widestGap(lamps) {
  const n = lamps.length;
  let low = lamps[0], high = lamps[0];
  for (const x of lamps) {
    low = Math.min(low, x);                      //@ ends
    high = Math.max(high, x);                    //@ ends
  }
  if (low === high) return 0;                    //@ same
  const width = Math.ceil((high - low) / (n - 1));   //@ width
  const lows = Array(n).fill(Infinity), highs = Array(n).fill(-1);
  for (const x of lamps) {
    const b = Math.floor((x - low) / width);     //@ piece
    lows[b] = Math.min(lows[b], x);              //@ low
    highs[b] = Math.max(highs[b], x);            //@ high
  }
  let widest = 0, last = low;
  for (let b = 0; b < n; b++) {
    if (highs[b] < 0) continue;                  //@ empty
    widest = Math.max(widest, lows[b] - last);   //@ gap
    last = highs[b];                             //@ gap
  }
  return widest;                                 //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int widestGap(int[] lamps) {
    int n = lamps.length, low = lamps[0], high = lamps[0];
    for (int x : lamps) {
      low = Math.min(low, x);                    //@ ends
      high = Math.max(high, x);                  //@ ends
    }
    if (low == high) return 0;                   //@ same
    int width = (high - low + n - 2) / (n - 1);  //@ width
    int[] lows = new int[n], highs = new int[n];
    Arrays.fill(lows, Integer.MAX_VALUE);
    Arrays.fill(highs, -1);
    for (int x : lamps) {
      int b = (x - low) / width;                 //@ piece
      lows[b] = Math.min(lows[b], x);            //@ low
      highs[b] = Math.max(highs[b], x);          //@ high
    }
    int widest = 0, last = low;
    for (int b = 0; b < n; b++) {
      if (highs[b] < 0) continue;                //@ empty
      widest = Math.max(widest, lows[b] - last); //@ gap
      last = highs[b];                           //@ gap
    }
    return widest;                               //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

int widestGap(const vector<int>& lamps) {
  int n = lamps.size();
  auto [least, most] = minmax_element(lamps.begin(), lamps.end());   //@ ends
  int low = *least, high = *most;                //@ ends
  if (low == high) return 0;                     //@ same
  int width = (high - low + n - 2) / (n - 1);    //@ width
  vector<int> lows(n, INT_MAX), highs(n, -1);
  for (int x : lamps) {
    int b = (x - low) / width;                   //@ piece
    lows[b] = min(lows[b], x);                   //@ low
    highs[b] = max(highs[b], x);                 //@ high
  }
  int widest = 0, last = low;
  for (int b = 0; b < n; b++) {
    if (highs[b] < 0) continue;                  //@ empty
    widest = max(widest, lows[b] - last);        //@ gap
    last = highs[b];                             //@ gap
  }
  return widest;                                 //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Compares neighbours in the order of the reports',
      js: `
function widestGap(lamps) {
  let widest = 0;
  for (let i = 1; i < lamps.length; i++) widest = Math.max(widest, Math.abs(lamps[i] - lamps[i - 1]));
  return widest;
}
`,
    },
    {
      name: 'Keeps only one lamp in each piece',
      js: `
function widestGap(lamps) {
  const n = lamps.length, low = Math.min(...lamps), high = Math.max(...lamps);
  if (low === high) return 0;
  const width = Math.ceil((high - low) / (n - 1)), one = Array(n).fill(-1);
  for (const x of lamps) one[Math.floor((x - low) / width)] = x;
  let widest = 0, last = low;
  for (const x of one) if (x >= 0) { widest = Math.max(widest, x - last); last = x; }
  return widest;
}
`,
    },
    {
      name: 'Compares only pieces that lie side by side',
      js: `
function widestGap(lamps) {
  const n = lamps.length, low = Math.min(...lamps), high = Math.max(...lamps);
  if (low === high) return 0;
  const width = Math.ceil((high - low) / (n - 1)), lows = Array(n + 1).fill(-1), highs = Array(n + 1).fill(-1);
  for (const x of lamps) {
    const b = Math.floor((x - low) / width);
    if (lows[b] < 0 || x < lows[b]) lows[b] = x;
    if (x > highs[b]) highs[b] = x;
  }
  let widest = 0;
  for (let b = 0; b < n; b++) if (highs[b] >= 0 && lows[b + 1] >= 0) widest = Math.max(widest, lows[b + 1] - highs[b]);
  return widest;
}
`,
    },
    {
      name: 'Takes half as many pieces to save room',
      js: `
function widestGap(lamps) {
  const n = lamps.length, low = Math.min(...lamps), high = Math.max(...lamps);
  if (low === high) return 0;
  const width = 2 * Math.ceil((high - low) / (n - 1)), lows = Array(n + 1).fill(-1), highs = Array(n + 1).fill(-1);
  for (const x of lamps) {
    const b = Math.floor((x - low) / width);
    if (lows[b] < 0 || x < lows[b]) lows[b] = x;
    if (x > highs[b]) highs[b] = x;
  }
  let widest = 0, last = low;
  for (let b = 0; b < n; b++) if (highs[b] >= 0) { widest = Math.max(widest, lows[b] - last); last = highs[b]; }
  return widest;
}
`,
    },
  ],
  mistakes: [
    { title: 'Comparing in the order of the reports', text: 'Two reports that follow each other say nothing about the road. A lamp between them may have been reported much later.', wrong: 'Compares neighbours in the order of the reports', shows: { lamps: [10, 50, 30] } },
    { title: 'Keeping one lamp per piece', text: 'A dark stretch begins at the highest lamp of a piece and ends at the lowest of another. With only one of the two the stretch gets too long.', wrong: 'Keeps only one lamp in each piece', shows: { lamps: [6, 0, 2, 20] } },
    { title: 'Stopping at an empty piece', text: 'An empty piece is not the end of a stretch, it is the middle of one. The widest gap often runs across several of them. Remember the last lamp and go on until a piece holds one.', wrong: 'Compares only pieces that lie side by side', shows: { lamps: [0, 1, 2, 30] } },
    { title: 'Cutting the pieces too long', text: 'The whole idea rests on one condition: two lamps in one piece have to be closer than the widest gap. The lamps 0, 5, 10, 19, 20 have the average gap 5. In pieces of 10 metres the stretch from 10 to 19 lies hidden inside the second one.', wrong: 'Takes half as many pieces to save room', shows: { lamps: [0, 5, 10, 19, 20] } },
  ],
  questions: [
    { q: 'Why can the widest gap not be smaller than the average?', a: 'If every gap were smaller than the average, their sum would be smaller than the whole length. But the gaps together are exactly the whole length. So at least one is as wide as the average or wider.' },
    { q: 'Is this a way to sort faster?', a: 'No. The lamps inside a piece stay unsorted, and that is where the time is saved. The question needs less than the whole order, so less work is enough.' },
    { q: 'Why is the average rounded up and not down?', a: 'A piece of w metres holds lamps that are at most w − 1 apart. If w is the average rounded up, the widest gap, a whole number, is at least w. Rounded down, up to twice as many pieces are needed, and with more gaps than metres the length would be 0.' },
    { q: 'What about numbers with fractions?', a: 'Take n pieces for the n lamps, so that a piece is a little shorter than the average gap. Everything else stays the same. Only take care that the last lamp does not fall behind the last piece.' },
    { q: 'Is it worth the trouble in practice?', a: 'For 50,000 numbers hardly, since sorting takes only a few thousandths of a second. The idea pays off with very long lists, and with data that is spread over several machines: each of them keeps only two numbers per piece.' },
  ],
  related: ['pairs-with-the-smallest-difference', 'sort-digit-by-digit', 'sort-small-numbers-by-counting', 'smallest-missing-positive-number'],
}
