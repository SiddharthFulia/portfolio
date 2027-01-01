const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const times = (n) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`)
const sign = (x) => `${x}`.replace('-', '−')
// Readings whose levels occur 1, 2, 3 … times, n in all. The last level takes what is left.
function stairs(n) {
  const out = []
  for (let level = 1; out.length < n; level++) {
    const left = n - out.length, often = left - level > level ? level : left
    for (let i = 0; i < often; i++) out.push(level - 300)
  }
  return out
}

export default {
  rank: 2001,
  title: 'Does every count occur only once',
  also: ['distinct frequencies', 'all frequencies different', 'no two values equally often'],
  level: 'easy',
  parts: { hashing: 'frequency-counting' },
  tags: ['hash map', 'hash set', 'counting'],
  topics: ['hash-tables'],
  about: 'Count how often each value of a list occurs, and say whether two of them share the same count.',

  task: [
    'A tide gauge writes down `levels`: the height of the water, again and again, in millimetres above or below the mean. Many levels come up more than once.',
    'Count how often each level occurs. Return true if all these counts are different from each other, and false if two levels occur equally often. With a single level there is nothing to compare, so the answer is true.',
  ],
  call: {
    name: 'allCountsDiffer',
    takes: { levels: { type: 'int[]', label: 'Levels', min: -10000, max: 10000, least: 1, upTo: 200000, most: 9 } },
    gives: 'bool',
  },
  examples: [
    { in: { levels: [40, -25, 40, 7, 7] }, out: false, why: 'Level 40 occurs twice and level 7 occurs twice. That −25 comes once does not help.' },
    { in: { levels: [5, -30, -30, 0, 5, -30, -30] }, out: true, why: 'Four times −30, twice 5 and once 0. The counts 4, 2 and 1 are all different.' },
    { in: { levels: [8, 8, 8] }, out: true, why: 'There is only one level, so there is only one count.' },
  ],
  limits: [
    { is: '1 to 200,000 readings', so: 'The counts add up to 200,000. So at most 631 of them can differ, because 1 + 2 + … + 632 is already more.' },
    { is: 'Levels from -10,000 to 10,000', so: 'A plain list of counters has no places below 0. A map takes any number as it is.' },
  ],
  hints: [
    'Two jobs are hidden in this one. First find out how often each level occurs. What do you have to ask about these counts then?',
    'The levels themselves do not matter in the second job. You have a handful of counts and want to know whether one of them is there twice.',
  ],
  asks: {
    views: { levels: { type: 'row', label: 'levels' }, counts: { type: 'map', label: 'level → how often' } },
    *steps({ levels }) {
      const counts = [['40', 2], ['−25', 1], ['7', 2]], draw = (say, tone = {}, marks = {}) => ({ say, levels: { cells: levels.map(sign), tone }, counts: { pairs: counts, tone: marks } })
      yield { say: 'Five times somebody has read the level of the water.', levels: { cells: levels.map(sign) }, counts: { pairs: [] } }
      yield draw('40 was read twice, −25 once and 7 twice.', { now: [0, 2], pair: [3, 4] })
      yield draw('That 40 is there twice is no problem by itself. Levels may repeat as they like.', { kept: [0, 2] }, { kept: ['40'] })
      yield draw('But 40 and 7 have the same count. Two equal counts are not allowed, so the answer is false.', { bad: [0, 2, 3, 4] }, { bad: ['40', '7'] })
    },
  },
  hidden: [
    { name: 'One reading', in: { levels: [-10000] }, breaks: 'Code that compares the first count with a second one and does not ask whether there is one.' },
    { name: 'The same level twice', in: { levels: [10000, 10000] }, breaks: 'Asking whether the levels are different. They are equal here, but there is just one count.', catches: ['Asks whether the levels are different'] },
    { name: 'Four different levels', in: { levels: [1, 2, 3, 4] }, breaks: 'The same the other way round: the levels are all different, and the counts are all 1.', catches: ['Asks whether the levels are different'] },
    { name: 'Equal counts below zero', in: { levels: [-1, -1, -4, -4, 3] }, breaks: 'A list of counters. It has no places −1 and −4, so their readings are lost and only the 3 is counted.', catches: ['Counts in a list with no places below 0'] },
    { name: 'Equal counts far apart', in: { levels: [1, 1, 1, 9, 6, 6, 2, 2, 2] }, breaks: 'Comparing each count only with the one before. The counts are 3, 1, 2, 3, and the two threes do not stand side by side.', catches: ['Compares each count only with the one before'] },
    { name: 'A clear winner', in: { levels: [5, 5, 5, 1, 2] }, breaks: 'Looking only for a tie at the top. Level 5 leads alone, but 1 and 2 occur once each.', catches: ['Looks only for a tie at the top'] },
    { name: 'Two levels in turns', in: { levels: [6, 1, 6, 1, 6] }, breaks: 'Counting runs of equal neighbours. There are five runs of one reading, but level 6 occurs 3 times and level 1 twice.', catches: ['Counts runs of equal neighbours'] },
    { name: 'A tie with large counts', size: 600, make: (r, n) => ({ levels: [17, -17].flatMap((level) => Array(Math.floor(n / 2)).fill(level)) }), want: () => false, breaks: 'In Java, comparing two counts from a map with `==`. Above 127 these are two objects, and 300 is not “the same” as 300.' },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Walking through the whole list once for every level. With 20,000 levels that is 4 billion looks.' },
    { name: 'Largest size, one level all day', size: 200000, make: (r, n) => ({ levels: Array(n).fill(-10000) }), want: () => true, breaks: 'A counter with room for small numbers only. The level occurs 200,000 times.', catches: ['Asks whether the levels are different'] },
    { name: 'Largest size, every count another', size: 200000, make: (r, n) => ({ levels: r.shuffle(stairs(n)) }), want: () => true, breaks: 'Calling it a tie because there are hundreds of levels. They occur 1, 2, 3 … times, and no count comes back.', catches: ['Counts runs of equal neighbours'] },
    { name: 'Largest size, one tie in the middle', size: 200000, make: (r, n) => { const k = Math.min(25, Math.max(1, Math.floor(Math.sqrt(n / 4)))); return { levels: [...Array(k).fill(5000), ...r.shuffle(stairs(n - k))] } }, want: () => false, breaks: 'Looking only at the largest counts. Two levels occur 25 times each, all the others differ.', catches: ['Looks only for a tie at the top', 'Compares each count only with the one before', 'Counts in a list with no places below 0'] },
  ],
  random: (r, n = r.int(1, 9)) => ({ levels: n > 9 ? r.ints(n, -10000, 10000) : r.list(n, () => r.pick([-3, 4, 4, 4, 4, 9, 9])) }),
  worst: (n) => ({ levels: stairs(n) }),

  approaches: [
    {
      id: 'sort-and-measure',
      name: 'Sort the levels and measure the runs',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Sorting the n readings takes the most time. Measuring the runs is one walk, and there are never more runs than readings to sort after that.',
      idea: [
        'Sort the readings. Equal levels then stand side by side, so each level is one run, and the length of the run is its count.',
        'Write down the lengths and sort them too. If two of them are equal, they are neighbours now.',
      ],
      right: 'After sorting no other level can stand between two equal ones, so a run holds all readings of its level. And in a sorted list of counts two equal ones cannot have a different one between them. So looking at neighbours is enough both times.',
      use: 'When the readings are sorted anyway, or when there is no map at hand.',
      views: { levels: { type: 'row', label: 'levels' }, counts: { type: 'row', label: 'length of each run', index: false } },
      *steps({ levels }) {
        const n = levels.length, order = range(0, n).sort((a, b) => levels[a] - levels[b] || a - b), sorted = order.map((i) => levels[i]), cells = sorted.map(sign), ids = order.map((i) => `r${i}`), counts = []
        yield { at: [], say: 'The same level can stand anywhere in the list. That makes counting slow.', vars: { n }, levels: { cells: levels.map(sign), ids: range(0, n).map((i) => `r${i}`) }, counts: { cells: [] } }
        yield { at: 'sort', say: 'Sort the readings. Now equal levels stand side by side.', vars: { n }, levels: { cells, ids } }
        let start = 0
        for (let i = 1; i <= n; i++) {
          if (i < n && sorted[i] === sorted[i - 1]) continue
          counts.push(i - start)
          yield { at: [...(i - start > 1 ? ['same'] : []), 'ends'], say: `The run of ${sign(sorted[start])} has ${i - start} ${i - start === 1 ? 'reading' : 'readings'}, so this level occurs ${times(i - start)}.`, vars: { n, i }, levels: { cells, ids, span: { run: [start, i - 1] }, tone: { gone: range(0, start), now: range(start, i) } }, counts: { cells: [...counts], ids: counts.map((_, k) => `c${k}`), tone: { now: [counts.length - 1] } } }
          start = i
        }
        const by = counts.map((_, k) => k).sort((a, b) => counts[a] - counts[b] || a - b), lengths = by.map((k) => counts[k]), names = by.map((k) => `c${k}`)
        yield { at: 'lengths', say: lengths.length > 1 ? 'Sort the counts as well. If two are equal, they are neighbours now.' : 'There is only one count. Nothing has to be compared.', vars: { n }, levels: { cells, ids }, counts: { cells: lengths, ids: names } }
        for (let i = 1; i < lengths.length; i++) if (lengths[i] === lengths[i - 1]) {
          yield { at: 'twice', say: `The count ${lengths[i]} is there twice. Two levels occur equally often: false.`, vars: { n, i }, counts: { cells: lengths, ids: names, tone: { bad: [i - 1, i] } } }
          return false
        }
        yield { at: 'end', say: 'No two neighbours are equal. Every level has a count of its own: true.', vars: { n }, counts: { cells: lengths, ids: names, tone: { good: range(0, lengths.length) } } }
        return true
      },
      code: {
        python: `
def all_counts_differ(levels):
    ordered = sorted(levels)                          #@ sort
    counts, run = [], 1
    for i in range(1, len(ordered) + 1):
        if i < len(ordered) and ordered[i] == ordered[i - 1]:
            run += 1                                  #@ same
        else:
            counts.append(run)                        #@ ends
            run = 1                                   #@ ends
    counts.sort()                                     #@ lengths
    for i in range(1, len(counts)):
        if counts[i] == counts[i - 1]:
            return False                              #@ twice
    return True                                       #@ end
`,
        js: `
function allCountsDiffer(levels) {
  const ordered = [...levels].sort((a, b) => a - b);  //@ sort
  const counts = [];
  let run = 1;
  for (let i = 1; i <= ordered.length; i++) {
    if (i < ordered.length && ordered[i] === ordered[i - 1]) {
      run++;                                          //@ same
    } else {
      counts.push(run);                               //@ ends
      run = 1;                                        //@ ends
    }
  }
  counts.sort((a, b) => a - b);                       //@ lengths
  for (let i = 1; i < counts.length; i++) {
    if (counts[i] === counts[i - 1]) return false;    //@ twice
  }
  return true;                                        //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static boolean allCountsDiffer(int[] levels) {
    int[] ordered = levels.clone();                   //@ sort
    Arrays.sort(ordered);                             //@ sort
    int n = ordered.length, kinds = 0, run = 1;
    int[] counts = new int[n];
    for (int i = 1; i <= n; i++) {
      if (i < n && ordered[i] == ordered[i - 1]) {
        run++;                                        //@ same
      } else {
        counts[kinds++] = run;                        //@ ends
        run = 1;                                      //@ ends
      }
    }
    Arrays.sort(counts, 0, kinds);                    //@ lengths
    for (int i = 1; i < kinds; i++) {
      if (counts[i] == counts[i - 1]) return false;   //@ twice
    }
    return true;                                      //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

bool allCountsDiffer(const vector<int>& levels) {
  vector<int> ordered = levels;                       //@ sort
  sort(ordered.begin(), ordered.end());               //@ sort
  int n = ordered.size(), run = 1;
  vector<int> counts;
  for (int i = 1; i <= n; i++) {
    if (i < n && ordered[i] == ordered[i - 1]) {
      run++;                                          //@ same
    } else {
      counts.push_back(run);                          //@ ends
      run = 1;                                        //@ ends
    }
  }
  sort(counts.begin(), counts.end());                 //@ lengths
  for (int i = 1; i < (int)counts.size(); i++) {
    if (counts[i] == counts[i - 1]) return false;     //@ twice
  }
  return true;                                        //@ end
}
`,
      },
    },
    {
      id: 'map-and-set',
      name: 'Count in a map, collect the counts in a set',
      time: 'O(n)', space: 'O(n)',
      cost: 'One step in the map for each reading, then one step in the set for each level. For 200,000 readings that is at most 400,000 steps.',
      idea: [
        'A map holds a counter for each level. One walk through the readings fills it, in whatever order they come.',
        'Then forget the levels and take only the counters. Put each one into a set. If it is in there already, another level had the same count.',
      ],
      right: 'After the first walk each counter has gone up once for every reading of its level, so it is the exact count. A set knows each number it was given. So the first count that is already inside proves a tie, and if none is, all counts are different.',
      use: 'The usual way for anything that asks “how often” and then compares the answers.',
      views: { levels: { type: 'row', label: 'levels' }, count: { type: 'map', label: 'level → how often' }, seen: { type: 'set', label: 'counts seen so far' } },
      *steps({ levels }) {
        const count = new Map(), cells = levels.map(sign), pairs = () => [...count].map(([level, often]) => [sign(level), often])
        yield { at: 'begin', say: 'Nothing is counted yet. Each level will get a counter of its own.', vars: {}, levels: { cells }, count: { pairs: [] }, seen: { cells: [] } }
        for (const [i, level] of levels.entries()) {
          const often = (count.get(level) ?? 0) + 1
          count.set(level, often)
          yield { at: 'count', say: often === 1 ? `${sign(level)} is new and gets a counter with 1.` : `${sign(level)} again. Its counter goes up to ${often}.`, vars: { level }, levels: { cells, at: { i }, tone: { now: [i], gone: range(0, i) } }, count: { pairs: pairs(), tone: { now: [sign(level)] } } }
        }
        const seen = new Set()
        for (const [level, often] of count) {
          if (seen.has(often)) {
            const other = [...count].find(([, x]) => x === often)[0]
            yield { at: 'twice', say: `${sign(level)} occurs ${times(often)}, but ${often} is in the set already: ${sign(other)} occurs ${times(often)} too. The answer is false.`, vars: { often }, levels: { cells, tone: { bad: range(0, levels.length).filter((i) => levels[i] === level || levels[i] === other) } }, count: { pairs: pairs(), tone: { bad: [sign(other), sign(level)] } }, seen: { cells: [...seen], tone: { bad: [often] } } }
            return false
          }
          seen.add(often)
          yield { at: 'new', say: `${sign(level)} occurs ${times(often)}. No other level had this count so far, so ${often} goes into the set.`, vars: { often }, levels: { cells }, count: { pairs: pairs(), tone: { now: [sign(level)] } }, seen: { cells: [...seen], tone: { now: [often] } } }
        }
        yield { at: 'end', say: `${count.size === 1 ? 'The only count is' : `All ${count.size} counts are`} in the set, and none came a second time. The answer is true.`, vars: {}, count: { pairs: pairs() }, seen: { cells: [...seen], tone: { good: [...seen] } } }
        return true
      },
      code: {
        python: `
def all_counts_differ(levels):
    count = {}                                 #@ begin
    for level in levels:
        count[level] = count.get(level, 0) + 1 #@ count
    seen = set()
    for often in count.values():
        if often in seen:
            return False                       #@ twice
        seen.add(often)                        #@ new
    return True                                #@ end
`,
        js: `
function allCountsDiffer(levels) {
  const count = new Map();                     //@ begin
  for (const level of levels) {
    count.set(level, (count.get(level) ?? 0) + 1);   //@ count
  }
  const seen = new Set();
  for (const often of count.values()) {
    if (seen.has(often)) return false;         //@ twice
    seen.add(often);                           //@ new
  }
  return true;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean allCountsDiffer(int[] levels) {
    Map<Integer, Integer> count = new HashMap<>();   //@ begin
    for (int level : levels) {
      count.merge(level, 1, Integer::sum);     //@ count
    }
    Set<Integer> seen = new HashSet<>();
    for (int often : count.values()) {
      if (seen.contains(often)) return false;  //@ twice
      seen.add(often);                         //@ new
    }
    return true;                               //@ end
  }
}
`,
        cpp: `
#include <unordered_map>
#include <unordered_set>
#include <vector>
using namespace std;

bool allCountsDiffer(const vector<int>& levels) {
  unordered_map<int, int> count;               //@ begin
  for (int level : levels) {
    count[level]++;                            //@ count
  }
  unordered_set<int> seen;
  for (const auto& [level, often] : count) {
    if (seen.count(often)) return false;       //@ twice
    seen.insert(often);                        //@ new
  }
  return true;                                 //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Compares each count only with the one before',
      js: `
function allCountsDiffer(levels) {
  const count = new Map();
  for (const level of levels) count.set(level, (count.get(level) ?? 0) + 1);
  const counts = [...count.values()];
  for (let i = 1; i < counts.length; i++) {
    if (counts[i] === counts[i - 1]) return false;
  }
  return true;
}
`,
    },
    {
      name: 'Asks whether the levels are different',
      js: `
function allCountsDiffer(levels) {
  return new Set(levels).size === levels.length;
}
`,
    },
    {
      name: 'Counts in a list with no places below 0',
      js: `
function allCountsDiffer(levels) {
  const count = new Array(10001).fill(0);
  for (const level of levels) count[level]++;
  const seen = new Set();
  for (const often of count) {
    if (often === 0) continue;
    if (seen.has(often)) return false;
    seen.add(often);
  }
  return true;
}
`,
    },
    {
      name: 'Looks only for a tie at the top',
      js: `
function allCountsDiffer(levels) {
  const count = new Map();
  for (const level of levels) count.set(level, (count.get(level) ?? 0) + 1);
  let most = 0, leaders = 0;
  for (const often of count.values()) {
    if (often > most) {
      most = often;
      leaders = 1;
    } else if (often === most) {
      leaders++;
    }
  }
  return leaders === 1;
}
`,
    },
    {
      name: 'Counts runs of equal neighbours',
      js: `
function allCountsDiffer(levels) {
  const seen = new Set();
  let run = 1;
  for (let i = 1; i <= levels.length; i++) {
    if (i < levels.length && levels[i] === levels[i - 1]) {
      run++;
      continue;
    }
    if (seen.has(run)) return false;
    seen.add(run);
    run = 1;
  }
  return true;
}
`,
    },
  ],
  mistakes: [
    { title: 'Comparing only neighbours in the map', text: 'The counters stand in the map in the order in which the levels came. Equal counts can be far apart there. Either sort the counts first or keep them in a set.', wrong: 'Compares each count only with the one before', shows: { levels: [40, -25, 40, 7, 7] } },
    { title: 'Testing the levels and not their counts', text: 'Levels may repeat as often as they like. What must not repeat is how often a level occurs. So there are two rounds of counting, and only the second one decides.', wrong: 'Asks whether the levels are different', shows: { levels: [3, 3, 9] } },
    { title: 'A list of counters and negative levels', text: 'With a list the level is the place of its counter, and a list begins at place 0. Either add 10,000 to each level first, or take a map.', wrong: 'Counts in a list with no places below 0', shows: { levels: [-5, -5, -8, -8] } },
    { title: 'Stopping at the top', text: 'A tie can sit anywhere. That one level leads alone says nothing about the levels below it.', wrong: 'Looks only for a tie at the top', shows: { levels: [5, 5, 5, 1, 2] } },
  ],
  questions: [
    { q: 'Do levels that never occur count as 0 times?', a: 'No. Only levels that stand in the list have a count. Otherwise the answer would always be false, because many levels never occur.' },
    { q: 'Can I stop before everything is counted?', a: 'Yes. The smallest sum of 632 different counts is 1 + 2 + … + 632 = 200,028. So as soon as a list of 200,000 readings shows 632 different levels, two of them must share a count.' },
    { q: 'Why do equal counts look different in my Java code?', a: 'A map in Java holds `Integer` objects, and `==` asks whether two of them are the same object. For numbers up to 127 Java hands out the same object each time, for larger ones usually not. Use `equals`, or put the values into an `int` first.' },
    { q: 'How do I find out which two levels share a count?', a: 'Take a second map in place of the set: from the count to the level that had it first. When a count is there already, the map tells you the other level.' },
  ],
  related: ['sort-by-how-often-values-occur', 'does-a-value-occur-twice', 'count-the-words-of-a-text'],
}
