const upTo = (k) => Array.from({ length: k }, (_, i) => i)
const name = ([a, b]) => `${a}–${b}`
const sorted = ([a, b]) => name([Math.min(a, b), Math.max(a, b)])
const count = (k, one) => (k === 1 ? `1 ${one}` : `${k} ${one}s`)
const ridesOf = (diary) => diary.slice(1).map((b, i) => [diary[i], b])
// Sample 1: five stations, a double line and a line that goes round
const SPOTS = { '0,1;2,1;1,2;2,3;3,3;3,0;4,2': [[0, 1.4], [0, 0], [1.7, 0], [1.7, 1.4], [3.4, 0]] }
const mapOf = (stations, lines) => {
  const pos = SPOTS[lines.join(';')]
  const there = (pairs) => pairs.filter((p) => lines.some((q) => sorted(p) === sorted(q)))
  return (tone = {}, paths = {}) => ({ nodes: upTo(stations), edges: lines, ...(pos?.length === stations ? { pos } : {}), tone, paths: Object.fromEntries(Object.entries(paths).map(([k, v]) => [k, there(v)])) })
}
const NET = { type: 'graph', label: 'stations and lines' }

export default {
  rank: 17005,
  title: 'Every railway line exactly once',
  known: ['checking an Euler path'],
  also: ['verify an Eulerian trail', 'does a walk use every edge once', 'check a route over all edges'],
  level: 'easy',
  sections: ['graph-search'],
  parts: { 'advanced-graphs': 'euler-paths', 'graph-search': 'neighbours' },
  tags: ['graph', 'hash map', 'counting'],
  topics: ['graphs', 'hash-tables'],
  about: 'A railway fan says that he has ridden every line of a small country exactly once. Check it with the stations in his diary.',

  task: [
    'A railway fan wants to ride every line of a country exactly once. The stations are numbered from 0 to `stations - 1`. Each entry `[a, b]` of `lines` is a line between the stations `a` and `b`, and trains go both ways. Two stations can be joined by more than one line, and a line `[a, a]` goes round and comes back to its station.',
    'In `diary` he has written down the stations where his rides began and ended, one after the other. So the diary `[2, 0, 5]` stands for two rides: one from 2 to 0 and one from 0 to 5. Each ride uses one line from one end to the other.',
    'Return `true` if he can have ridden every line exactly once, otherwise `false`.',
  ],
  call: {
    name: 'rodeEveryLineOnce',
    takes: {
      stations: { type: 'int', label: 'Stations', min: 1, max: 100000, most: 7 },
      lines: { type: 'int[][]', label: 'Lines', min: 0, max: 99999, least: 0, upTo: 200000, most: 10 },
      diary: { type: 'int[]', label: 'Stations in the diary', min: 0, max: 99999, least: 1, upTo: 200001, most: 12 },
    },
    gives: 'bool',
    valid({ stations, lines, diary }) {
      if (lines.some((l) => l.length !== 2)) return 'Each line needs two stations, such as [0, 3].'
      const far = lines.flat().find((s) => s >= stations) ?? diary.find((s) => s >= stations)
      if (far !== undefined) return `There is no station ${far}. With ${count(stations, 'station')} the last one is ${stations - 1}.`
    },
  },
  examples: [
    { in: { stations: 5, lines: [[0, 1], [2, 1], [1, 2], [2, 3], [3, 3], [3, 0], [4, 2]], diary: [1, 2, 1, 0, 3, 3, 2, 4] }, out: true, why: 'Seven rides for seven lines. From 1 to 2 and back he can take two different lines, as there are two. The ride from 3 to 3 is the line that goes round.' },
    { in: { stations: 4, lines: [[0, 1], [1, 2], [2, 3], [3, 1]], diary: [0, 1, 2, 1, 3] }, out: false, why: 'The number of rides is right, and there is a line for each of them. But he rode the line between 1 and 2 twice, and the one between 2 and 3 never.' },
    { in: { stations: 3, lines: [[2, 0], [0, 2], [1, 2]], diary: [0, 2, 1] }, out: false, why: 'There are two lines between 0 and 2, and he rode only one of them.' },
  ],
  limits: [
    { is: '0 to 200,000 lines', so: 'If you search the whole list for each ride, that is up to 20 billion looks.' },
    { is: 'up to 200,001 stations in the diary', so: 'That makes up to 200,000 rides, one less than there are entries in the diary.' },
    { is: '1 to 100,000 stations', so: 'If you turn two stations into one number, it can reach 10 billion. That does not fit into 32 bits.' },
  ],
  hints: [
    'Turn the diary into rides first. How many rides do `k` stations make, and how many should there be?',
    'For every ride there has to be a line that he has not used yet. What do you have to keep in mind when two stations are joined by two lines?',
    'It is not important **which** of two lines between the same stations he took. So the number of lines that are left between them is enough.',
  ],
  asks: {
    views: { net: NET, diary: { type: 'row', index: false, label: 'the diary' } },
    *steps({ stations, lines, diary }) {
      const draw = mapOf(stations, lines), rides = ridesOf(diary), row = (now = []) => ({ cells: diary, tone: { now } })
      yield { say: 'Five stations and seven lines. There are two lines between 1 and 2, and one goes round at 3.', net: draw(), diary: row() }
      yield { say: 'The diary begins with 1, 2, 1. He took one line from 1 to 2 and the other one back.', net: draw({ now: [1, 2] }, { now: rides.slice(0, 2) }), diary: row([0, 1, 2]) }
      yield { say: 'Then he went from 1 through 0 to 3, and round from 3 to 3.', net: draw({ now: [1, 0, 3] }, { good: rides.slice(0, 2), now: rides.slice(2, 5) }), diary: row([2, 3, 4, 5]) }
      yield { say: 'At last from 3 through 2 to 4. Every line was used once, so the answer is true.', net: draw({ good: upTo(stations) }, { good: rides }), diary: { cells: diary, tone: { good: diary.map((_, i) => i) } } }
    },
  },
  hidden: [
    { name: 'No lines at all', in: { stations: 1, lines: [], diary: [0] }, breaks: 'Code that expects at least one ride. Nothing is to be ridden, and he rode nothing, so that is true.' },
    { name: 'There and back on one line', in: { stations: 4, lines: [[0, 1], [1, 2]], diary: [1, 0, 1] }, breaks: 'Asking only whether there is such a line. He rode one of them twice.', catches: ['Counts only the rides', 'Asks only whether there is such a line'] },
    { name: 'The last line is missing', in: { stations: 4, lines: [[0, 1], [1, 2], [2, 3]], diary: [2, 1, 0] }, breaks: 'Checking the rides and forgetting the lines that are left over.', catches: ['Forgets the lines that are left'] },
    { name: 'Everything the other way', in: { stations: 4, lines: [[1, 0], [2, 1], [3, 2], [0, 3]], diary: [0, 1, 2, 3, 0] }, breaks: 'Taking `[1, 0]` for a line from 1 to 0 only. Trains go both ways.', catches: ['Lets trains go one way only'] },
    { name: 'A double line in the middle', in: { stations: 4, lines: [[0, 1], [1, 0], [2, 1], [1, 3]], diary: [2, 1, 0, 1, 3] }, breaks: 'Keeping each pair of stations once. There are two lines between 0 and 1, and he may take both.', catches: ['Keeps a double line only once'] },
    { name: 'He never went round', in: { stations: 4, lines: [[2, 2], [0, 2], [1, 2]], diary: [0, 2, 1] }, breaks: 'Leaving out the line that comes back to its station. It is a line like the others.', catches: ['Leaves out lines that go round', 'Forgets the lines that are left'] },
    { name: 'Round at the wrong station', in: { stations: 4, lines: [[0, 1], [1, 2], [2, 2], [2, 3]], diary: [0, 1, 1, 2, 3] }, breaks: 'Leaving out rides from a station to itself. There is such a line at 2, but not at 1.', catches: ['Leaves out lines that go round'] },
    { name: 'The right stations, other lines', in: { stations: 5, lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0]], diary: [0, 2, 4, 1, 3, 0] }, breaks: 'Counting how often each station comes up. Each has two lines and two rides, but he rode between others.', catches: ['Counts only how often a station comes up'] },
    { name: 'Two lines exchanged', in: { stations: 4, lines: [[1, 2], [3, 0], [0, 3]], diary: [2, 0, 3, 1] }, breaks: 'Comparing numbers and not lines. Each station comes up as often as it should, but there is no line between 2 and 0.', catches: ['Counts only the rides', 'Counts only how often a station comes up'] },
    { name: 'The wrong line twice', in: { stations: 4, lines: [[2, 3], [3, 1], [3, 2]], diary: [2, 3, 1, 3] }, breaks: 'Comparing a set of lines with a set of rides, and the two numbers. The double line is between 2 and 3, but he rode twice between 3 and 1.', catches: ['Asks only whether there is such a line', 'Counts only the rides'] },
    { name: 'Almost the same number', in: { stations: 100000, lines: [[20000, 7]], diary: [42956, 87296] }, breaks: 'Keeping `a * stations + b` in 32 bits. 720,000 and 4,295,687,296 look the same there.', catches: ['Counts only the rides'] },
    { name: 'The same digits', in: { stations: 240, lines: [[12, 31]], diary: [1, 231] }, breaks: 'Gluing two numbers together as a text without a sign between them. 12 and 31 become 1231, and so do 1 and 231.', catches: ['Counts only the rides'] },
    { name: 'Largest size, a right diary', size: 200000, make: (r, n) => journey(r, n, 'right'), want: () => true, breaks: 'Searching the list for each of the 200,000 rides. The lines stand in it from the last one to the first.', catches: ['cross-out-in-the-list', 'Lets trains go one way only'] },
    { name: 'Largest size, two lines exchanged', size: 200000, make: (r, n) => journey(r, n, 'exchanged'), want: () => false, breaks: 'Counting how often each station comes up. Only the last three rides show that it is wrong.', catches: ['cross-out-in-the-list', 'Counts only how often a station comes up'] },
    { name: 'Largest size, one line ridden twice', size: 200000, make: (r, n) => journey(r, n, 'twice'), want: () => false, breaks: 'Asking only whether there is such a line. The last ride goes back on the line before it.', catches: ['cross-out-in-the-list', 'Asks only whether there is such a line'] },
  ],
  random(r, n) {
    if (n) return journey(r, n, 'right')
    const stations = r.int(2, 6), many = stations > 3 ? 2 : 1, used = new Map(), diary = [r.int(0, stations - 1)]
    const add = (a, b) => { const k = sorted([a, b]), had = used.get(k) ?? 0; if (had >= (a === b ? 1 : many)) return false; used.set(k, had + 1); return true }
    for (let k = r.int(0, 9); k > 0; k--) { const a = diary.at(-1), b = r.int(0, stations - 1); if (add(a, b)) diary.push(b) }
    const lines = r.shuffle(ridesOf(diary)).map(([a, b]) => (r.chance(0.5) ? [a, b] : [b, a]))
    const how = r.int(0, 5), other = [r.int(0, stations - 1), r.int(0, stations - 1)]
    if (how === 0) lines.pop()
    if (how === 1 && add(...other)) lines.push(other)
    if (how === 2 && lines.length && add(...other)) lines[0] = other
    return { stations, lines, diary }
  },
  worst: (n) => ({ stations: n + 1, lines: upTo(n).map((i) => [n - 1 - i, n - i]), diary: upTo(n + 1) }),

  approaches: [
    {
      id: 'cross-out-in-the-list',
      name: 'Cross out a line for each ride',
      time: 'O(n²)', space: 'O(n)',
      cost: 'With n lines there are n rides, and each may read the whole list. For 200,000 lines that is 20 billion looks if the lines stand in the list in the opposite order.',
      idea: [
        'Compare the numbers first: if there are more rides than lines or fewer, the answer is false.',
        'Then go through the diary with a pencil. For each ride search the list for a line between these two stations that is **not crossed out** yet, and cross it out. If there is none, the answer is false.',
      ],
      right: 'Each ride gets a line of its own, because a line that is crossed out is not taken again. There are as many rides as lines, so at the end no line is left over. Which of two lines between the same stations is crossed out first makes no difference, as both lead to the same place.',
      use: 'For a few lines, on paper or in your head.',
      views: { net: NET, list: { type: 'row', index: false, label: 'the lines, violet: crossed out' } },
      *steps({ stations, lines, diary }) {
        const draw = mapOf(stations, lines), rides = ridesOf(diary), out = new Set(), row = (now = []) => ({ cells: lines.map(name), tone: { kept: [...out].filter((k) => !now.includes(k)), now } })
        if (rides.length !== lines.length) {
          yield { at: 'number', say: `The diary has ${count(rides.length, 'ride')}, but there ${lines.length === 1 ? 'is' : 'are'} ${count(lines.length, 'line')}. Return false.`, vars: {}, net: draw(), list: row() }
          return false
        }
        yield { at: 'number', say: rides.length ? `${count(rides.length, 'ride')} and ${count(lines.length, 'line')}. The numbers fit.` : 'No ride and no line. The numbers fit.', vars: {}, net: draw(), list: row() }
        for (const [i, [a, b]] of rides.entries()) {
          const k = lines.findIndex((l, j) => !out.has(j) && sorted(l) === sorted([a, b])), done = rides.slice(0, i), some = lines.some((l) => sorted(l) === sorted([a, b]))
          if (k < 0) {
            yield { at: 'none', say: `From ${a} to ${b}: ${some ? 'every such line is crossed out already' : 'there is no such line'}. Return false.`, vars: { a, b }, net: draw({ bad: [...new Set([a, b])] }, { good: done, bad: [[a, b]] }), list: row() }
            return false
          }
          out.add(k)
          yield { at: 'ride', say: `From ${a} to ${b}: line ${name(lines[k])} is found after ${count(k + 1, 'look')}. Cross it out.`, vars: { a, b }, net: draw({ now: [...new Set([a, b])] }, { good: done, now: [[a, b]] }), list: row([k]) }
        }
        yield { at: 'right', say: 'Every ride has a line of its own, and none is left. Return true.', vars: {}, net: draw({ good: upTo(stations) }, { good: rides }), list: row() }
        return true
      },
      code: {
        python: `
def rode_every_line_once(stations, lines, diary):
    if len(diary) - 1 != len(lines):              #@ number
        return False
    crossed = [False] * len(lines)
    for a, b in zip(diary, diary[1:]):
        found = -1
        for k, (c, d) in enumerate(lines):
            if not crossed[k] and ((a == c and b == d) or (a == d and b == c)):
                found = k
                break
        if found < 0:
            return False                          #@ none
        crossed[found] = True                     #@ ride
    return True                                   #@ right
`,
        js: `
function rodeEveryLineOnce(stations, lines, diary) {
  if (diary.length - 1 !== lines.length) return false;   //@ number
  const crossed = Array(lines.length).fill(false);
  for (let i = 0; i + 1 < diary.length; i++) {
    const a = diary[i], b = diary[i + 1];
    let found = -1;
    for (let k = 0; k < lines.length; k++) {
      const [c, d] = lines[k];
      if (!crossed[k] && ((a === c && b === d) || (a === d && b === c))) {
        found = k;
        break;
      }
    }
    if (found < 0) return false;                  //@ none
    crossed[found] = true;                        //@ ride
  }
  return true;                                    //@ right
}
`,
        java: `
class Solution {
  static boolean rodeEveryLineOnce(int stations, int[][] lines, int[] diary) {
    if (diary.length - 1 != lines.length) return false;   //@ number
    boolean[] crossed = new boolean[lines.length];
    for (int i = 0; i + 1 < diary.length; i++) {
      int a = diary[i], b = diary[i + 1], found = -1;
      for (int k = 0; k < lines.length; k++) {
        int c = lines[k][0], d = lines[k][1];
        if (!crossed[k] && ((a == c && b == d) || (a == d && b == c))) {
          found = k;
          break;
        }
      }
      if (found < 0) return false;                //@ none
      crossed[found] = true;                      //@ ride
    }
    return true;                                  //@ right
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool rodeEveryLineOnce(int stations, const vector<vector<int>>& lines,
                       const vector<int>& diary) {
  if (diary.size() - 1 != lines.size()) return false;   //@ number
  vector<bool> crossed(lines.size(), false);
  for (size_t i = 0; i + 1 < diary.size(); i++) {
    int a = diary[i], b = diary[i + 1], found = -1;
    for (size_t k = 0; k < lines.size(); k++) {
      int c = lines[k][0], d = lines[k][1];
      if (!crossed[k] && ((a == c && b == d) || (a == d && b == c))) {
        found = k;
        break;
      }
    }
    if (found < 0) return false;                  //@ none
    crossed[found] = true;                        //@ ride
  }
  return true;                                    //@ right
}
`,
      },
    },
    {
      id: 'count-what-is-left',
      name: 'Count the lines that are left between two stations',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each of the n lines goes into the table once, and each of the n rides takes one look. For the largest input that is 400,000 small steps.',
      idea: [
        'Compare the number of rides with the number of lines, as before.',
        'Make a table that says for each two stations how many lines there are between them. Put the smaller number first, because trains go both ways. Here `[3, 3]` needs no rule of its own.',
        'For each ride take one away from its entry. If nothing is left there, he rode a line that does not exist, or one of them too often.',
      ],
      right: 'At any time the table says how many lines between two stations he has not ridden yet. If every ride finds something left, no line was used twice. And since the number of rides equals the number of lines, nothing is left at the end, so every line was ridden once.',
      use: 'Always. It is a good test for a program that looks for such a route, because there can be many right ones.',
      views: { net: NET, left: { type: 'map', label: 'lines left between two stations' } },
      *steps({ stations, lines, diary }) {
        const draw = mapOf(stations, lines), rides = ridesOf(diary), left = new Map()
        const table = (now, tone = 'now') => ({ pairs: [...left].map(([k, v]) => [k, v]), tone: now && left.has(now) ? { [tone]: [now] } : {} })
        if (rides.length !== lines.length) {
          yield { at: 'number', say: `The diary has ${count(rides.length, 'ride')}, but there ${lines.length === 1 ? 'is' : 'are'} ${count(lines.length, 'line')}. Return false.`, vars: {}, net: draw(), left: table() }
          return false
        }
        for (const l of lines) left.set(sorted(l), (left.get(sorted(l)) ?? 0) + 1)
        const twice = [...left].find(([, v]) => v > 1)
        if (lines.length) yield { at: 'count', say: `${count(lines.length, 'line')} for ${count(rides.length, 'ride')}, that fits. The table counts them for each two stations${twice ? `, and there are ${twice[1]} for ${twice[0]}` : ''}.`, vars: {}, net: draw(), left: table() }
        for (const [i, [a, b]] of rides.entries()) {
          const key = sorted([a, b]), has = left.get(key) ?? 0, done = rides.slice(0, i)
          if (!has) {
            yield { at: 'none', say: `From ${a} to ${b}: ${left.has(key) ? `nothing is left for ${key}` : `${key} is not in the table`}. Return false.`, vars: { a, b }, net: draw({ bad: [...new Set([a, b])] }, { good: done, bad: [[a, b]] }), left: table(key, 'bad') }
            return false
          }
          left.set(key, has - 1)
          yield { at: 'ride', say: `From ${a} to ${b}: there ${has > 1 ? `are ${has} lines` : 'is 1 line'} left for ${key}. Now ${has > 1 ? `it is ${has - 1}` : 'there is none'}.`, vars: { a, b }, net: draw({ now: [...new Set([a, b])] }, { good: done, now: [[a, b]] }), left: table(key) }
        }
        yield { at: 'right', say: rides.length ? 'Every ride found a line, and the numbers were equal. So nothing is left: return true.' : 'There is no line, and he rode none. Return true.', vars: {}, net: draw({ good: upTo(stations) }, { good: rides }), left: table() }
        return true
      },
      code: {
        python: `
def rode_every_line_once(stations, lines, diary):
    if len(diary) - 1 != len(lines):              #@ number
        return False
    left = {}
    for a, b in lines:
        key = (min(a, b), max(a, b))
        left[key] = left.get(key, 0) + 1          #@ count
    for a, b in zip(diary, diary[1:]):
        key = (min(a, b), max(a, b))
        if left.get(key, 0) == 0:
            return False                          #@ none
        left[key] -= 1                            #@ ride
    return True                                   #@ right
`,
        js: `
function rodeEveryLineOnce(stations, lines, diary) {
  if (diary.length - 1 !== lines.length) return false;   //@ number
  const keyOf = (a, b) => Math.min(a, b) * stations + Math.max(a, b);
  const left = new Map();
  for (const [a, b] of lines) {
    left.set(keyOf(a, b), (left.get(keyOf(a, b)) ?? 0) + 1);   //@ count
  }
  for (let i = 0; i + 1 < diary.length; i++) {
    const key = keyOf(diary[i], diary[i + 1]), here = left.get(key) ?? 0;
    if (here === 0) return false;                 //@ none
    left.set(key, here - 1);                      //@ ride
  }
  return true;                                    //@ right
}
`,
        java: `
import java.util.*;

class Solution {
  static long keyOf(int a, int b, int stations) {
    return (long) Math.min(a, b) * stations + Math.max(a, b);
  }

  static boolean rodeEveryLineOnce(int stations, int[][] lines, int[] diary) {
    if (diary.length - 1 != lines.length) return false;   //@ number
    Map<Long, Integer> left = new HashMap<>();
    for (int[] line : lines) {
      left.merge(keyOf(line[0], line[1], stations), 1, Integer::sum);   //@ count
    }
    for (int i = 0; i + 1 < diary.length; i++) {
      long key = keyOf(diary[i], diary[i + 1], stations);
      int here = left.getOrDefault(key, 0);
      if (here == 0) return false;                //@ none
      left.put(key, here - 1);                    //@ ride
    }
    return true;                                  //@ right
  }
}
`,
        cpp: `
#include <algorithm>
#include <unordered_map>
#include <vector>
using namespace std;

bool rodeEveryLineOnce(int stations, const vector<vector<int>>& lines,
                       const vector<int>& diary) {
  if (diary.size() - 1 != lines.size()) return false;   //@ number
  auto keyOf = [&](int a, int b) { return (long long)min(a, b) * stations + max(a, b); };
  unordered_map<long long, int> left;
  for (const auto& line : lines) left[keyOf(line[0], line[1])]++;   //@ count
  for (size_t i = 0; i + 1 < diary.size(); i++) {
    int& here = left[keyOf(diary[i], diary[i + 1])];
    if (here == 0) return false;                  //@ none
    here--;                                       //@ ride
  }
  return true;                                    //@ right
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Counts only the rides', js: checkWith({ body: 'return diary.length - 1 === lines.length;' }) },
    { name: 'Asks only whether there is such a line', js: checkWith({ take: '' }) },
    { name: 'Forgets the lines that are left', js: checkWith({ number: '' }) },
    { name: 'Lets trains go one way only', js: checkWith({ key: 'a * stations + b' }) },
    { name: 'Keeps a double line only once', js: checkWith({ put: 'left.set(keyOf(a, b), 1);' }) },
    { name: 'Leaves out lines that go round', js: checkWith({ number: 'if (rides.filter(([a, b]) => a !== b).length !== lines.filter(([a, b]) => a !== b).length) return false;', skip: 'if (a === b) continue;' }) },
    { name: 'Counts only how often a station comes up', js: checkWith({ body: `
  if (rides.length !== lines.length) return false;
  const ends = Array(stations).fill(0);
  for (const s of lines.flat()) ends[s]++;
  for (const s of rides.flat()) ends[s]--;
  return ends.every((x) => x === 0);` }) },
  ],
  mistakes: [
    { title: 'Being content with the right number', text: 'If the numbers of rides and lines are equal, it still can be that one line was ridden twice and another one never. The number is a good first test, but each ride needs a line of its own.', wrong: 'Counts only the rides', shows: { stations: 4, lines: [[0, 1], [2, 3]], diary: [0, 1, 0] } },
    { title: 'Never looking for lines that are left', text: 'All rides can be fine, and he still has not been everywhere. Either compare the two numbers at the beginning, or look at the end whether all entries of the table are 0.', wrong: 'Forgets the lines that are left', shows: { stations: 3, lines: [[0, 1], [1, 2]], diary: [1, 2] } },
    { title: 'A set instead of a table with counts', text: 'A set knows only whether there is a line between two stations, not how many. With a double line the second ride then looks like a repetition, although it is allowed.', wrong: 'Keeps a double line only once', shows: { stations: 2, lines: [[0, 1], [0, 1]], diary: [1, 0, 1] } },
  ],
  questions: [
    { q: 'How do you find such a route instead of checking one?', a: 'Count the line ends at each station. If all stations with lines hang together and no more than two of them have an odd number, there is a route. It can be found in one walk over all lines, by putting smaller round trips into the larger one.' },
    { q: 'Why does the line from 3 to 3 need no rule of its own?', a: 'The smaller number of 3 and 3 is 3, and so is the larger one. That makes one entry in the table, and the ride from 3 to 3 makes the same one. Trouble comes only with code that enters a line from both of its ends.' },
    { q: 'What if the lines had numbers and the diary said which one he took?', a: 'Then a row with one mark for each line is enough. For each ride you check that the line joins the two stations and has no mark yet. That is even quicker, as no table is needed.' },
  ],
  related: ['walk-over-every-link-once', 'can-it-be-drawn-in-one-stroke', 'fewest-strokes-for-a-figure', 'shortest-tour-over-all-links'],
}

/** A long journey, and its lines from the last one to the first. The last rides are at stations where he never was before. */
function journey(r, n, kind) {
  const stations = Math.max(6, n >> 1), old = stations - 4, diary = [r.int(0, old - 1)]
  while (diary.length < n - 2) diary.push(r.int(0, old - 1))
  diary.push(old, old + 1, old + 2)
  while (diary.length > n + 1) diary.shift()
  const rides = ridesOf(diary), lines = rides.map(([a, b]) => (r.chance(0.5) ? [a, b] : [b, a]))
  if (kind === 'exchanged') { const a = diary.at(-4); lines[n - 3] = [a, old + 2]; lines[n - 1] = [old, old + 1] }
  if (kind === 'twice') diary[n] = old
  return { stations, lines: lines.reverse(), diary }
}
// The quick way with one thing changed, for the answers that are wrong
function checkWith({ number = 'if (rides.length !== lines.length) return false;', key = 'Math.min(a, b) * stations + Math.max(a, b)', put = 'left.set(keyOf(a, b), (left.get(keyOf(a, b)) ?? 0) + 1);', take = 'left.set(keyOf(a, b), left.get(keyOf(a, b)) - 1);', skip = '', body }) {
  return `
function rodeEveryLineOnce(stations, lines, diary) {
  const rides = diary.slice(1).map((b, i) => [diary[i], b]), keyOf = (a, b) => ${key}, left = new Map();
  ${body ?? `${number}
  for (const [a, b] of lines) { ${put} }
  for (const [a, b] of rides) {
    ${skip}
    if (!left.get(keyOf(a, b))) return false;
    ${take}
  }
  return true;`}
}
`
}
