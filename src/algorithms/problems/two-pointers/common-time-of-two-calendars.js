const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const hours = ([a, b]) => `${a} to ${b}`
const LANES = { type: 'intervals', label: 'hours of Mira, of Jon, of both' }

// Three lanes on one axis: 0 for Mira, 1 for Jon, 2 for what they share
function lanes(mira, jon, both, { m = {}, j = {}, now = [], at } = {}) {
  const tone = { now: now.map((k) => mira.length + jon.length + k), good: both.map((_, k) => mira.length + jon.length + k).filter((k) => !now.includes(k - mira.length - jon.length)) }
  for (const [name, list] of Object.entries(m)) tone[name] = [...(tone[name] ?? []), ...list]
  for (const [name, list] of Object.entries(j)) tone[name] = [...(tone[name] ?? []), ...list.map((k) => mira.length + k)]
  const bars = [...mira, ...jon, ...both].map(([a, b]) => [a, b, ''])
  return { bars, row: [...mira.map(() => 0), ...jon.map(() => 1), ...both.map(() => 2)], tone, ...(at ? { at } : {}) }
}
const untidy = (list) => list.some((r, i) => r.length !== 2 || r[0] >= r[1] || (i && r[0] <= list[i - 1][1]))

export default {
  rank: 690,
  title: 'Common time of two calendars',
  also: ['interval list intersections', 'intersection of two interval lists', 'find a common free slot'],
  level: 'medium',
  tags: ['two pointers', 'intervals', 'sweep line'],
  topics: ['greedy-intervals', 'arrays', 'sorting'],
  about: 'Two people have each written down when they are free. Find every stretch of time that suits both of them.',

  task: [
    'Mira and Jon want to practise a piece for four hands. Each has written down when they are free: `mira` and `jon` are lists of ranges `[from, to]`, in the order of the day. In one list no two ranges touch, so there is always a pause between them.',
    'Return all ranges in which **both** are free, as pairs `[from, to]` in the order of the day. Each has to be as long as possible. If one of them stops being free at the very moment the other one begins, there is no time to play, so that does not count.',
  ],
  call: {
    name: 'timeForBoth',
    takes: {
      mira: { type: 'int[][]', label: 'Mira is free', min: 0, max: 1000000, least: 0, upTo: 20000, most: 4 },
      jon: { type: 'int[][]', label: 'Jon is free', min: 0, max: 1000000, least: 0, upTo: 20000, most: 4 },
    },
    gives: 'int[][]',
    valid: ({ mira, jon }) => (untidy(mira) ? 'Mira: write pairs from, to in the order of the day, with a pause between them.' : untidy(jon) ? 'Jon: write pairs from, to in the order of the day, with a pause between them.' : undefined),
  },
  examples: [
    { in: { mira: [[8, 10], [11, 15], [17, 20]], jon: [[9, 12], [13, 14], [15, 18]] }, out: [[9, 10], [11, 12], [13, 14], [17, 18]], why: 'Mira’s range from 11 to 15 meets two of Jon’s. At 15 she has to go just when he comes, so that gives nothing.' },
    { in: { mira: [[7, 19]], jon: [[8, 9], [12, 14], [18, 22]] }, out: [[8, 9], [12, 14], [18, 19]], why: 'Mira is free for so long that all three of Jon’s ranges fall into the same one of hers.' },
    { in: { mira: [[6, 9], [15, 16]], jon: [[9, 13], [17, 21]] }, out: [], why: 'At 9 one goes and the other comes. There is no hour in which both are free.' },
  ],
  limits: [
    { is: '0 to 20,000 ranges for each', so: 'Holding each range against each would be 400 million comparisons. Two sorted lists allow much less.' },
    { is: 'Times from 0 to 1,000,000, and from is smaller than to' },
  ],
  hints: [
    'Take one range of Mira and one of Jon. When does their common time begin, and when does it end? How do you see that there is none?',
    'Look at the first range of each. One of the two ends earlier. Can any later range of the other person still meet it?',
    'So one of the two is done with after a single comparison. The other one may still be needed, so it stays where it is.',
  ],
  asks: {
    views: { day: LANES },
    *steps({ mira, jon }) {
      yield { say: 'Mira is free three times that day, and so is Jon. The scale shows the hours.', day: lanes(mira, jon, []) }
      yield { say: 'From 9 to 10 both are free. It begins when the later one has time and ends when the first has to go.', day: lanes(mira, jon, [[9, 10]], { m: { pair: [0] }, j: { pair: [0] }, now: [0] }) }
      yield { say: 'One long range can give several common ones: 11 to 15 meets 9 to 12 as well as 13 to 14.', day: lanes(mira, jon, [[9, 10], [11, 12], [13, 14]], { m: { pair: [1] }, j: { pair: [0, 1] }, now: [1, 2] }) }
      yield { say: 'At 15 Mira goes and Jon comes. A single moment is no time to play, so that does not count.', day: lanes(mira, jon, [[9, 10], [11, 12], [13, 14]], { m: { bad: [1] }, j: { bad: [2] }, at: { moment: 15 } }) }
      yield { say: 'Return all common ranges in the order of the day. Here there are four.', day: lanes(mira, jon, [[9, 10], [11, 12], [13, 14], [17, 18]]) }
    },
  },
  cases: [
    { name: 'Neither is ever free', in: { mira: [], jon: [] } },
    { name: 'Jon is never free', in: { mira: [[3, 5], [8, 9]], jon: [] } },
    { name: 'The same calendar twice', in: { mira: [[2, 4], [6, 7], [9, 12]], jon: [[2, 4], [6, 7], [9, 12]] } },
    { name: 'One after the other', in: { mira: [[1, 2], [3, 4]], jon: [[5, 6], [7, 8]] } },
    { name: 'They always just miss each other', in: { mira: [[1, 3], [5, 7]], jon: [[3, 5], [7, 9]] } },
    { name: 'Both ranges end together', in: { mira: [[1, 6], [8, 10]], jon: [[4, 6], [9, 10]] } },
    { name: 'A short one inside a long one', in: { mira: [[4, 5], [6, 12]], jon: [[1, 10]] } },
    { name: 'One range holds all the others', in: { mira: [[2, 3], [5, 6], [8, 9]], jon: [[1, 10]] } },
    { name: 'The whole time and its two ends', in: { mira: [[0, 1000000]], jon: [[0, 1], [999999, 1000000]] } },
  ],
  large: [1000, 20000],
  random(r, n) {
    const some = (k, step) => { let t = r.int(0, step); return Array.from({ length: k }, () => { const from = t, to = from + r.int(1, step + 2); t = to + r.int(1, step); return [from, to] }) }
    return n === undefined ? { mira: some(r.int(0, 4), 3), jon: some(r.int(0, 4), 3) } : { mira: some(n, 20), jon: some(n, 20) }
  },
  worst: (n) => ({ mira: range(0, n).map((i) => [6 * i, 6 * i + 4]), jon: range(0, n).map((i) => [6 * i + 3, 6 * i + 5]) }),

  approaches: [
    {
      id: 'every-pair',
      name: 'Hold each range against each',
      time: 'O(n · m)', space: 'O(1)',
      cost: 'Each of Mira’s n ranges is held against each of Jon’s m. Apart from the answer nothing is stored.',
      idea: [
        'Take one range of each. Their common time begins with the later beginning and ends with the earlier end. If the end does not come after the beginning, they have none.',
        'Do that for every pair. Go through Mira’s ranges in order, and for each of them through Jon’s, so the answer is in the order of the day by itself.',
      ],
      right: 'Every moment that suits both lies in exactly one range of each, and this pair is looked at. What the pair shares cannot be made longer, because one of the two is not free any more at its ends. And as the ranges of one person never touch, two parts of the answer never run into each other.',
      use: 'For calendars with a few entries. It does not even need the ranges in order, only the answer is then out of order too.',
      views: { day: LANES },
      *steps({ mira, jon }) {
        const both = []
        yield { at: 'begin', say: mira.length && jon.length ? 'Hold each range of Mira against each of Jon’s.' : 'One of the two is never free, so there is nothing in common.', vars: { found: 0 }, day: lanes(mira, jon, both) }
        for (let i = 0; i < mira.length; i++) for (let j = 0; j < jon.length; j++) {
          const from = Math.max(mira[i][0], jon[j][0]), to = Math.min(mira[i][1], jon[j][1]), hit = from < to
          if (hit) both.push([from, to])
          yield { at: hit ? ['share', 'found'] : 'share', say: `${hours(mira[i])} and ${hours(jon[j])}: the later beginning is ${from}, the earlier end is ${to}. ${hit ? 'That is common time.' : from === to ? 'That is only a moment.' : 'So they never meet.'}`, vars: { start: from, end: to, found: both.length }, day: lanes(mira, jon, both, { m: { [hit ? 'pair' : 'bad']: [i] }, j: { [hit ? 'pair' : 'bad']: [j] }, now: hit ? [both.length - 1] : [] }) }
        }
        yield { at: 'end', say: both.length ? `Every pair has been compared. The answer has ${both.length} ${both.length === 1 ? 'range' : 'ranges'}.` : 'No two ranges share any time, so the answer is an empty list.', vars: { found: both.length }, day: lanes(mira, jon, both) }
        return both
      },
      code: {
        python: `
def time_for_both(mira, jon):
    both = []                          #@ begin
    for a, b in mira:
        for c, d in jon:
            start = max(a, c)          #@ share
            end = min(b, d)            #@ share
            if start < end:
                both.append([start, end])   #@ found
    return both                        #@ end
`,
        js: `
function timeForBoth(mira, jon) {
  const both = [];                     //@ begin
  for (const [a, b] of mira) {
    for (const [c, d] of jon) {
      const start = a > c ? a : c;     //@ share
      const end = b < d ? b : d;       //@ share
      if (start < end) {
        both.push([start, end]);       //@ found
      }
    }
  }
  return both;                         //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] timeForBoth(int[][] mira, int[][] jon) {
    List<int[]> both = new ArrayList<>();          //@ begin
    for (int[] m : mira) {
      for (int[] j : jon) {
        int start = Math.max(m[0], j[0]);          //@ share
        int end = Math.min(m[1], j[1]);            //@ share
        if (start < end) {
          both.add(new int[]{start, end});         //@ found
        }
      }
    }
    return both.toArray(new int[0][]);             //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<vector<int>> timeForBoth(const vector<vector<int>>& mira,
                                const vector<vector<int>>& jon) {
  vector<vector<int>> both;                        //@ begin
  for (const auto& m : mira) {
    for (const auto& j : jon) {
      int start = max(m[0], j[0]);                 //@ share
      int end = min(m[1], j[1]);                   //@ share
      if (start < end) {
        both.push_back({start, end});              //@ found
      }
    }
  }
  return both;                                     //@ end
}
`,
      },
    },
    {
      id: 'count-who-is-there',
      name: 'Go through the day, count who is free',
      time: 'O((n + m) log(n + m))', space: 'O(n + m)',
      cost: 'Every range gives two moments, its beginning and its end. Sorting these 2 · (n + m) moments is the largest part, the walk through them is short.',
      idea: [
        'Forget the ranges and look at the moments at which something changes. When a range begins, one more person is free, and when it ends, one fewer.',
        'Sort all moments of both lists and walk through them with a counter. While it stands at 2, both are free. So the common time begins when it gets to 2 and ends when it falls back.',
        'At the same moment let those who go leave first. Otherwise the counter would touch 2 although they just miss each other.',
      ],
      right: 'Between two moments that follow each other nothing changes, so the counter is right for the whole time between them. It is 2 exactly while a range of Mira and a range of Jon run, because the ranges of one person never overlap. So no common time is missed, and none is made up.',
      use: 'When more than two people are to meet. The counter then has to reach their number, and nothing else changes.',
      views: { day: LANES, there: { type: 'set', label: 'free right now' } },
      *steps({ mira, jon }) {
        const both = [], runs = { Mira: [], Jon: [] }
        const moments = [['Mira', mira], ['Jon', jon]].flatMap(([who, list]) => list.flatMap(([a, b], i) => [[a, 1, who, i], [b, -1, who, i]])).sort((x, y) => x[0] - y[0] || x[1] - y[1])
        let free = 0, start = 0
        const draw = (at, say, time) => {
          const there = Object.keys(runs).filter((who) => runs[who].length)
          return { at, say, vars: { free }, day: lanes(mira, jon, both, { m: { pair: runs.Mira }, j: { pair: runs.Jon }, at: time === undefined ? undefined : { time } }), there: { cells: there, tone: { [there.length === 2 ? 'good' : 'pair']: there } } }
        }
        yield draw('sort', moments.length ? `${mira.length + jon.length} ranges give ${moments.length} moments at which somebody comes or goes. Sort them and walk through the day.` : 'Nobody is ever free, so there is nothing to go through.')
        for (const [time, change, who, i] of moments) {
          const other = who === 'Mira' ? 'Jon' : 'Mira'
          free += change
          runs[who] = change > 0 ? [i] : []
          if (change > 0 && free === 2) {
            start = time
            yield draw(['come', 'both'], `At ${time} ${who} comes, and ${other} is still there. Now 2 are free, so a common time begins.`, time)
          } else if (change > 0) yield draw('come', `At ${time} ${who} comes. The counter goes up to 1, which is not enough.`, time)
          else if (free === 1) {
            both.push([start, time])
            yield draw(['over', 'go'], `At ${time} ${who} goes, so the common time is over. It ran from ${start} to ${time}.`, time)
          } else yield draw('go', `At ${time} ${who} goes. Now nobody is free.`, time)
        }
        yield draw('end', both.length ? `The day is over. The answer has ${both.length} ${both.length === 1 ? 'range' : 'ranges'}.` : 'The counter never stood at 2, so the answer is an empty list.')
        return both
      },
      code: {
        python: `
def time_for_both(mira, jon):
    moments = []
    for a, b in mira + jon:
        moments.append((a, 1))
        moments.append((b, -1))
    moments.sort()                             #@ sort
    both = []
    free = start = 0
    for time, change in moments:
        if change == 1:
            free += 1                          #@ come
            if free == 2:
                start = time                   #@ both
        else:
            if free == 2:
                both.append([start, time])     #@ over
            free -= 1                          #@ go
    return both                                #@ end
`,
        js: `
function timeForBoth(mira, jon) {
  const moments = [];
  for (const [a, b] of [...mira, ...jon]) {
    moments.push([a, 1], [b, -1]);
  }
  moments.sort((x, y) => x[0] - y[0] || x[1] - y[1]);   //@ sort
  const both = [];
  let free = 0, start = 0;
  for (const [time, change] of moments) {
    if (change === 1) {
      free++;                                  //@ come
      if (free === 2) start = time;            //@ both
    } else {
      if (free === 2) both.push([start, time]);   //@ over
      free--;                                  //@ go
    }
  }
  return both;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] timeForBoth(int[][] mira, int[][] jon) {
    List<int[]> moments = new ArrayList<>();
    for (int[][] list : new int[][][]{mira, jon}) {
      for (int[] r : list) {
        moments.add(new int[]{r[0], 1});
        moments.add(new int[]{r[1], -1});
      }
    }
    moments.sort((x, y) -> x[0] != y[0] ? x[0] - y[0] : x[1] - y[1]);   //@ sort
    List<int[]> both = new ArrayList<>();
    int free = 0, start = 0;
    for (int[] m : moments) {
      if (m[1] == 1) {
        free++;                                          //@ come
        if (free == 2) start = m[0];                     //@ both
      } else {
        if (free == 2) both.add(new int[]{start, m[0]}); //@ over
        free--;                                          //@ go
      }
    }
    return both.toArray(new int[0][]);                   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<vector<int>> timeForBoth(const vector<vector<int>>& mira,
                                const vector<vector<int>>& jon) {
  vector<pair<int, int>> moments;
  for (const auto* list : {&mira, &jon}) {
    for (const auto& r : *list) {
      moments.push_back({r[0], 1});
      moments.push_back({r[1], -1});
    }
  }
  sort(moments.begin(), moments.end());        //@ sort
  vector<vector<int>> both;
  int free = 0, start = 0;
  for (auto [time, change] : moments) {
    if (change == 1) {
      free++;                                  //@ come
      if (free == 2) start = time;             //@ both
    } else {
      if (free == 2) both.push_back({start, time});   //@ over
      free--;                                  //@ go
    }
  }
  return both;                                 //@ end
}
`,
      },
    },
    {
      id: 'who-ends-first',
      name: 'Whose range ends first is done with',
      time: 'O(n + m)', space: 'O(1)',
      cost: 'Every comparison is the last one for one range. So after n + m of them at the latest one list is used up. Only two places are stored besides the answer.',
      idea: [
        'Lay a finger on the first range of each and write down what the two share, if anything.',
        'Now see which of them ends first. This one is done with: everything that comes later in the other list begins even later. So this finger moves on.',
        'The other range stays. It lasts longer, and the next one of the first person may still fall into it.',
      ],
      right: 'Say Mira’s range ends first. All of Jon’s earlier ranges have been dealt with, the one under his finger has just been compared, and his later ones begin after that one ends, so also after Mira’s end. No partner is left for her range, so nothing is lost when it goes. The same holds the other way round.',
      use: 'Whenever both lists are in order. It needs no sorting and could read both calendars as endless streams.',
      views: { day: LANES },
      *steps({ mira, jon }) {
        const both = []
        let i = 0, j = 0
        yield { at: 'begin', say: mira.length && jon.length ? 'One finger on the first range of each. What do the two share?' : 'One of the two is never free, so there is nothing in common.', vars: { i, j }, day: lanes(mira, jon, both, mira.length && jon.length ? { m: { pair: [0] }, j: { pair: [0] } } : {}) }
        while (i < mira.length && j < jon.length) {
          const m = mira[i], k = jon[j], from = Math.max(m[0], k[0]), to = Math.min(m[1], k[1]), hit = from < to, first = m[1] < k[1]
          if (hit) both.push([from, to])
          const old = { m: { gone: range(0, i), pair: [i] }, j: { gone: range(0, j), pair: [j] } }
          yield { at: hit ? ['share', 'found'] : 'share', say: `${hours(m)} and ${hours(k)}: ${hit ? `both are free from ${from} to ${to}.` : from === to ? `they only touch at ${from}. That gives nothing.` : 'they never meet. That gives nothing.'}`, vars: { i, j, start: from, end: to }, day: lanes(mira, jon, both, { ...old, now: hit ? [both.length - 1] : [] }) }
          const more = first ? i + 1 < mira.length : j + 1 < jon.length
          const later = first ? j + 1 < jon.length : i + 1 < mira.length
          const say = m[1] === k[1]
            ? `Both end at ${k[1]}, so either may go first. Take Jon’s: it can meet nothing later.`
            : first ? `Mira’s ends first, at ${m[1]}. ${later ? `All of Jon’s later ones begin after ${k[1]}` : 'Jon has nothing later'}, so hers is done with.` : `Jon’s ends first, at ${k[1]}. ${later ? `All of Mira’s later ones begin after ${m[1]}` : 'Mira has nothing later'}, so his is done with.`
          const end = first ? m[1] : k[1]
          if (first) i++
          else j++
          yield { at: first ? 'mira' : 'jon', say: `${say}${more ? ` ${first ? 'Jon’s' : m[1] === k[1] ? 'The other one' : 'Hers'} stays.` : ''}`, vars: { i, j, start: from, end: to }, day: lanes(mira, jon, both, { m: { gone: range(0, i), pair: i < mira.length ? [i] : [] }, j: { gone: range(0, j), pair: j < jon.length ? [j] : [] }, at: { end } }) }
        }
        yield { at: 'end', say: `${i < mira.length || j < jon.length ? 'One list is used up, so the rest of the other finds no partner. ' : ''}The answer has ${both.length === 1 ? '1 range' : `${both.length} ranges`}.`, vars: { i, j }, day: lanes(mira, jon, both, { m: { gone: range(0, mira.length) }, j: { gone: range(0, jon.length) } }) }
        return both
      },
      code: {
        python: `
def time_for_both(mira, jon):
    both = []
    i = j = 0                                    #@ begin
    while i < len(mira) and j < len(jon):
        start = max(mira[i][0], jon[j][0])       #@ share
        end = min(mira[i][1], jon[j][1])         #@ share
        if start < end:
            both.append([start, end])            #@ found
        if mira[i][1] < jon[j][1]:
            i += 1                               #@ mira
        else:
            j += 1                               #@ jon
    return both                                  #@ end
`,
        js: `
function timeForBoth(mira, jon) {
  const both = [];
  let i = 0, j = 0;                                    //@ begin
  while (i < mira.length && j < jon.length) {
    const a = mira[i], b = jon[j];
    const start = Math.max(a[0], b[0]);                //@ share
    const end = Math.min(a[1], b[1]);                  //@ share
    if (start < end) both.push([start, end]);          //@ found
    if (a[1] < b[1]) i++;                              //@ mira
    else j++;                                          //@ jon
  }
  return both;                                         //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] timeForBoth(int[][] mira, int[][] jon) {
    List<int[]> both = new ArrayList<>();
    int i = 0, j = 0;                                       //@ begin
    while (i < mira.length && j < jon.length) {
      int[] a = mira[i], b = jon[j];
      int start = Math.max(a[0], b[0]);                     //@ share
      int end = Math.min(a[1], b[1]);                       //@ share
      if (start < end) both.add(new int[]{start, end});     //@ found
      if (a[1] < b[1]) i++;                                 //@ mira
      else j++;                                             //@ jon
    }
    return both.toArray(new int[0][]);                      //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<vector<int>> timeForBoth(const vector<vector<int>>& mira,
                                const vector<vector<int>>& jon) {
  vector<vector<int>> both;
  size_t i = 0, j = 0;                                 //@ begin
  while (i < mira.size() && j < jon.size()) {
    const vector<int>& a = mira[i];
    const vector<int>& b = jon[j];
    int start = max(a[0], b[0]);                       //@ share
    int end = min(a[1], b[1]);                         //@ share
    if (start < end) both.push_back({start, end});     //@ found
    if (a[1] < b[1]) i++;                              //@ mira
    else j++;                                          //@ jon
  }
  return both;                                         //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Moves on in both lists after each comparison',
      js: `
function timeForBoth(mira, jon) {
  const both = [];
  for (let i = 0; i < mira.length && i < jon.length; i++) {
    const start = Math.max(mira[i][0], jon[i][0]), end = Math.min(mira[i][1], jon[i][1]);
    if (start < end) both.push([start, end]);
  }
  return both;
}
`,
    },
    {
      name: 'Moves on the range that begins first',
      js: `
function timeForBoth(mira, jon) {
  const both = [];
  let i = 0, j = 0;
  while (i < mira.length && j < jon.length) {
    const start = Math.max(mira[i][0], jon[j][0]), end = Math.min(mira[i][1], jon[j][1]);
    if (start < end) both.push([start, end]);
    if (mira[i][0] < jon[j][0]) i++; else j++;
  }
  return both;
}
`,
    },
    {
      name: 'Counts a single moment as common time',
      js: `
function timeForBoth(mira, jon) {
  const both = [];
  let i = 0, j = 0;
  while (i < mira.length && j < jon.length) {
    const start = Math.max(mira[i][0], jon[j][0]), end = Math.min(mira[i][1], jon[j][1]);
    if (start <= end) both.push([start, end]);
    if (mira[i][1] < jon[j][1]) i++; else j++;
  }
  return both;
}
`,
    },
    {
      name: 'Takes only ranges that lie wholly inside another',
      js: `
function timeForBoth(mira, jon) {
  const both = [];
  for (const [a, b] of mira) {
    for (const [c, d] of jon) {
      if (a <= c && d <= b) both.push([c, d]);
      else if (c <= a && b <= d) both.push([a, b]);
    }
  }
  return both;
}
`,
    },
  ],
  mistakes: [
    { title: 'Moving both fingers', text: 'After a comparison only one range is done with, the one that ends first. If the longer one goes too, everything it would have shared later is lost.', wrong: 'Moves on in both lists after each comparison', shows: { mira: [[1, 9]], jon: [[2, 3], [5, 6]] } },
    { title: 'Looking at the beginnings', text: 'It is tempting to move on the range that began first. But a range that began early may run until the evening. Only its end says that it can meet nothing more.', wrong: 'Moves on the range that begins first', shows: { mira: [[4, 5], [7, 9]], jon: [[0, 10]] } },
    { title: 'Counting the moment of leaving', text: 'With `<=` between `start` and `end`, two ranges that only touch give a common time of length 0. The task asks for time in which they can play.', wrong: 'Counts a single moment as common time', shows: { mira: [[2, 4]], jon: [[4, 7]] } },
    { title: 'Thinking only of one inside the other', text: 'Two ranges may also overlap at one end only. Later beginning and earlier end cover all these cases with one rule, so there is no need to tell them apart.', wrong: 'Takes only ranges that lie wholly inside another', shows: { mira: [[1, 5]], jon: [[3, 8]] } },
  ],
  questions: [
    { q: 'What do I do when both ranges end at the same time?', a: 'It does not matter which one you move. The one that stays has only its end left, and the next range of the other person begins later. So the next comparison finds nothing, and then it goes as well.' },
    { q: 'How many ranges can the answer have?', a: 'At most n + m − 1. Every range of the answer ends together with a range of one of the two, and at each comparison one of them is used up. With 3 and 3 ranges there can be 5.' },
    { q: 'What if a list is not in order?', a: 'Sort it by the beginnings first. If ranges of the same person overlap or touch as well, merge them, otherwise the same common time would appear twice or in pieces.' },
    { q: 'How does this work for more than two people?', a: 'Take the common time of the first two as a new list and compare it with the third, and so on. Or go through all moments of the day with a counter and wait until it reaches the number of people.' },
    { q: 'How do I find only the first common time of at least an hour?', a: 'Walk in the same way, but check the length `end - start` at each hit and stop at the first one that is long enough. The common times come in the order of the day, so there is no earlier one.' },
  ],
  related: ['when-is-everybody-free', 'merge-overlapping-intervals', 'values-in-both-lists', 'insert-a-range-into-a-tidy-list'],
}
