const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const sectionsOf = (n) => `${n} ${n === 1 ? 'section' : 'sections'}`
const boardsOf = (n) => `${n} ${n === 1 ? 'board' : 'boards'}`
const between = (a, b) => (a === b ? `at cut ${a}` : b === a + 1 ? `at cut ${a} or ${b}` : `at the cuts ${a} to ${b}`)
// The table for a picture: a dash where no way leads, empty where nothing is known yet
const drawn = (best, upTo = best.length - 1) => best.map((b, i) => (i > upTo ? null : b < 0 ? '–' : b))

export default {
  rank: 4022,
  title: 'Cut a strip into few even pieces',
  also: ['strip partition with minimum length', 'fewest segments with bounded max minus min', 'split an array into pieces with a limited spread'],
  level: 'hard',
  sections: ['dp-sequences', 'stacks-and-queues'],
  parts: { 'sliding-window': 'window-with-a-table', 'dp-sequences': 'split-a-string', 'stacks-and-queues': 'simulate' },
  tags: ['sliding window', 'queue', 'dynamic programming', 'breadth-first search'],
  topics: ['queues', 'arrays'],
  about: 'Cut a row of values into the fewest pieces. Each needs a least length, and its values may differ by only so much.',

  task: [
    'A joiner saws an old plank into boards. The plank has sections of equal length, and `plank` says how thick each one is. He can saw only between two sections.',
    'A board is good when it has at least `least` sections, and its thickest and its thinnest section differ by at most `spread`. Nothing may be left over: every section has to end up in a good board.',
    'Return the fewest boards he can get, or -1 if it can’t be done.',
  ],
  call: {
    name: 'fewestBoards',
    takes: {
      plank: { type: 'int[]', label: 'Thickness of each section', min: 1, max: 1000000, least: 1, upTo: 100000, most: 10 },
      spread: { type: 'int', label: 'Largest difference in a board', min: 0, max: 1000000 },
      least: { type: 'int', label: 'Fewest sections in a board', min: 1, max: 100000, most: 10 },
    },
    gives: 'int',
  },
  examples: [
    { in: { plank: [5, 7, 4, 6, 9, 8, 7, 5, 8], spread: 3, least: 3 }, out: 3, why: 'The boards 5, 7, 4 and 6, 9, 8 and 7, 5, 8 are all good. With 5, 7, 4, 6 as the first board and 9, 8, 7 as the second, only two sections would be left.' },
    { in: { plank: [4, 4, 9, 4, 4], spread: 2, least: 2 }, out: -1, why: 'The 9 fits to neither neighbour, and a board of one section is too short.' },
    { in: { plank: [2, 2, 3, 3, 8], spread: 1, least: 1 }, out: 2, why: 'Here a single section may be a board: 2, 2, 3, 3 and 8.' },
  ],
  limits: [
    { is: '1 to 100,000 sections', so: 'If the whole plank is even, each of the 5 billion stretches is a possible board.' },
    { is: 'Thickness from 1 to 1,000,000, spread from 0 to 1,000,000', so: 'With a spread of 0 all sections of a board are equally thick.' },
    { is: 'Least length from 1 to 100,000', so: 'It can be larger than the whole plank. Then the answer is -1.' },
  ],
  hints: [
    'Look at the last board only. If you knew the fewest boards for every shorter beginning of the plank, which of these numbers would you need?',
    'The last board may begin in one stretch of cuts: not too near, because of its least length, and not too far back, because of the spread. How do both ends of this stretch move when the plank gets one section longer?',
    'Both ends only move to the right. So three queues are enough: for the thinnest section, for the thickest one and for the best cut to begin at.',
  ],
  asks: {
    views: { plank: { type: 'row', bars: true, label: 'thickness of each section' } },
    *steps({ plank }) {
      const draw = (say, tone = {}, span = {}) => ({ say, plank: { cells: plank, tone, span } })
      yield draw('A plank of nine sections. A board needs at least three of them, at most 3 apart.')
      yield draw('5, 7, 4, 6 is good: between 4 and 7 the difference is 3.', { good: [0, 1, 2, 3] }, { board: [0, 3] })
      yield draw('With the 9 it is not. From 4 to 9 the difference is 5.', { bad: [2, 4] }, { board: [0, 4] })
      yield draw('After 5, 7, 4, 6 and 9, 8, 7 two sections are left. They are too few for a board.', { kept: range(0, 7), bad: [7, 8] }, { one: [0, 3], two: [4, 6], rest: [7, 8] })
      yield draw('Saw earlier, and it works: three boards of three. Fewer are not possible, so return 3.', { good: range(0, 9) }, { one: [0, 2], two: [3, 5], three: [6, 8] })
    },
  },
  hidden: [
    { name: 'One section', in: { plank: [7], spread: 0, least: 1 }, breaks: 'A table that begins with the first section. It has to begin in front of it, with 0 boards for nothing.' },
    { name: 'Shorter than one board', in: { plank: [4, 4], spread: 3, least: 3 }, breaks: 'Counting what is left over as a board. Both sections fit together, but three are needed.', catches: ['Lets the last board be too short'] },
    { name: 'The longest first board is a trap', in: { plank: [5, 5, 5, 7, 9], spread: 2, least: 2 }, breaks: 'Sawing as late as possible. 5, 5, 5, 7 leaves a single 9, but 5, 5, 5 and 7, 9 works.', catches: ['Saws as late as possible'] },
    { name: 'A cut that no way leads to', in: { plank: [1, 1, 8, 1, 1], spread: 1, least: 2 }, breaks: 'Going on from a cut that can’t be reached. Behind the 8 nothing may begin.', catches: ['Goes on from cuts nobody can reach'] },
    { name: 'Thicker step by step', in: { plank: [1, 2, 3, 4, 5, 6], spread: 1, least: 2 }, breaks: 'Comparing neighbours only. Each step is small, but the whole plank goes from 1 to 6.', catches: ['Compares neighbours only'] },
    { name: 'A thick beginning', in: { plank: [9, 1, 2, 1, 2], spread: 1, least: 1 }, breaks: 'Dragging the 9 along. Once the board begins behind it, it must not count any more.', catches: ['Drags the thickest section along'] },
    { name: 'Exactly as much as allowed', in: { plank: [1, 4, 1, 4], spread: 3, least: 4 }, breaks: 'Asking for less than the spread. A difference of exactly 3 is still good, and so are exactly four sections.' },
    { name: 'The best cut is too far back', in: { plank: [1, 5, 5, 5], spread: 2, least: 1 }, breaks: 'Keeping the cut with the smallest number although the board would reach over the jump from 1 to 5.', catches: ['Begins a board too far back'] },
    { name: 'One section too many', in: { plank: [6, 6, 6, 1], spread: 2, least: 2 }, breaks: 'Returning the boards made so far. The thin section at the end is left over, and that is not allowed.', catches: ['Lets the last board be too short'] },
    { name: 'Largest size, up and down by chance', size: 100000, make: 'random', breaks: 'Small slips in the queues. Boards are about 17 sections long here, and there are many equally good cuts.', catches: ['Begins a board too far back', 'Drags the thickest section along'] },
    { name: 'Largest size, the trap 20,000 times', size: 100000, make: (r, n) => ({ plank: range(0, n).map((i) => [5, 5, 5, 7, 9][i % 5]), spread: 2, least: 2 }), want: ({ plank }) => (plank.length / 5) * 2, breaks: 'Sawing as late as possible and mending only the last cut. Here every second cut has to be made early.', catches: ['Saws as late as possible'] },
    { name: 'Largest size, all equal', size: 100000, make: (r, n) => ({ plank: Array(n).fill(1000000), spread: 0, least: 1 }), want: () => 1, breaks: 'Walking back over the whole plank for each of its 100,000 cuts.', catches: ['every-last-board'] },
    { name: 'Largest size, two long slopes', size: 100000, make: (r, n) => ({ plank: range(1, n + 1), spread: n / 2 - 1, least: n / 4 }), want: () => 2, breaks: 'Walking back as far as the spread allows. That is 50,000 sections at most cuts.', catches: ['every-last-board', 'Compares neighbours only'] },
    { name: 'Largest size, one bad section at the end', size: 100000, make: (r, n) => ({ plank: [...r.ints(n - 1, 1, 1000), 5000], spread: 1000, least: 2 }), want: () => -1, breaks: 'An answer read from the last cut that could be reached. The last section can’t be in any board.', catches: ['Lets the last board be too short', 'every-last-board'] },
    { name: 'Largest size, one board or none', size: 100000, make: (r, n) => ({ plank: r.ints(n, 1, 1000000), spread: 1000000, least: n }), want: () => 1, breaks: 'A least length that is off by one. All 100,000 sections are needed for the only board.', catches: ['every-last-board'] },
  ],
  random(r, n = r.int(1, 10)) {
    if (n <= 10) return { plank: r.ints(n, 1, r.pick([3, 6, 9])), spread: r.int(0, 4), least: r.pick([1, 1, 2, 2, 3]) }
    const plank = [500]
    while (plank.length < n) plank.push(Math.min(1000, Math.max(1, plank.at(-1) + r.int(-7, 7))))
    return { plank, spread: 20, least: 3 }
  },
  worst: (n) => ({ plank: Array.from({ length: n }, (_, i) => 1 + ((i * 7919) % 1000)), spread: 1000, least: 1 }),

  approaches: [
    {
      id: 'every-last-board',
      name: 'Try every beginning of the last board',
      time: 'O(n²)', space: 'O(n)',
      cost: 'From every cut you walk back over all sections that can be in the last board. On an even plank that is all of them, about n² / 2 steps.',
      idea: [
        'Number the cuts: cut 0 is the left end, and cut `end` lies behind the first `end` sections. Let `best[end]` be the fewest boards for the plank up to there, and -1 if it can’t be done.',
        'For a cut, try all last boards: walk back section by section, and keep the thinnest and the thickest on the way. Stop when they are too far apart. Where the board is long enough and the cut in front of it can be reached, it makes one board more than that cut needs.',
      ],
      right: 'Every way to saw the plank up to a cut has a last board, and the part in front of it is sawn in some way too. If that part used more boards than needed, you could saw it better. So the best way is the best beginning and one more board, and all beginnings are tried.',
      use: 'Good when boards are short, because the walk back stops early. And the table is the same that the quick way fills.',
      views: { plank: { type: 'row', bars: true, label: 'thickness of each section' }, best: { type: 'row', label: 'best: fewest boards up to this cut' } },
      *steps({ plank, spread, least }) {
        const n = plank.length, best = Array(n + 1).fill(-1)
        best[0] = 0
        yield { at: 'begin', say: 'Cut 0 is the left end. Nothing lies in front of it, so it needs 0 boards.', vars: { spread, least }, plank: { cells: plank }, best: { cells: drawn(best, 0), tone: { now: [0] } } }
        for (let end = 1; end <= n; end++) {
          let thin = plank[end - 1], thick = thin, start = end
          while (start > 0) {
            const a = Math.min(thin, plank[start - 1]), b = Math.max(thick, plank[start - 1])
            if (b - a > spread) break
            thin = a; thick = b; start--
          }
          const starts = range(start, end - least + 1), open = starts.filter((s) => best[s] >= 0)
          if (open.length) best[end] = Math.min(...open.map((s) => best[s])) + 1
          const stop = start > 0 ? `Back from cut ${end} to cut ${start}, the ${plank[start - 1]} before it does not fit.` : `Back from cut ${end} to the left end, all fits.`
          const from = open.find((s) => best[s] === best[end] - 1)
          const then = !starts.length ? `That is no board of ${least} yet.` : !open.length ? `A last board could begin ${between(starts[0], starts.at(-1))}, but no way leads there.` : `The best beginning is cut ${from} with ${best[from]}, so ${boardsOf(best[end])}.`
          yield { at: ['walk', ...(open.length ? ['best'] : [])], say: `${stop} ${then}`, vars: { end, thin, thick }, plank: { cells: plank, span: open.length ? { board: [from, end - 1] } : {}, tone: { [open.length ? 'good' : 'now']: range(open.length ? from : start, end), kept: open.length ? range(start, from) : [], bad: start > 0 ? [start - 1] : [] } }, best: { cells: drawn(best, end), tone: { pair: open, [best[end] < 0 ? 'bad' : 'good']: [end] } } }
        }
        yield { at: 'end', say: best[n] < 0 ? 'No way leads to the right end, so return -1.' : `At the right end stands ${best[n]}, the fewest boards for the whole plank.`, vars: {}, plank: { cells: plank }, best: { cells: drawn(best), tone: { good: [n] } } }
        return best[n]
      },
      code: {
        python: `
def fewest_boards(plank, spread, least):
    n = len(plank)
    best = [0] + [-1] * n                        #@ begin
    for end in range(1, n + 1):
        thin = thick = plank[end - 1]            #@ walk
        for start in range(end - 1, -1, -1):     #@ walk
            thin = min(thin, plank[start])       #@ walk
            thick = max(thick, plank[start])     #@ walk
            if thick - thin > spread:            #@ walk
                break
            if end - start < least or best[start] < 0:  #@ walk
                continue
            if best[end] < 0 or best[start] + 1 < best[end]:
                best[end] = best[start] + 1      #@ best
    return best[n]                               #@ end
`,
        js: `
function fewestBoards(plank, spread, least) {
  const n = plank.length, best = new Array(n + 1).fill(-1);  //@ begin
  best[0] = 0;                                       //@ begin
  for (let end = 1; end <= n; end++) {
    let thin = plank[end - 1], thick = thin;         //@ walk
    for (let start = end - 1; start >= 0; start--) { //@ walk
      if (plank[start] < thin) thin = plank[start];  //@ walk
      if (plank[start] > thick) thick = plank[start];  //@ walk
      if (thick - thin > spread) break;              //@ walk
      if (end - start < least || best[start] < 0) continue;  //@ walk
      if (best[end] < 0 || best[start] + 1 < best[end]) {
        best[end] = best[start] + 1;                 //@ best
      }
    }
  }
  return best[n];                                    //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int fewestBoards(int[] plank, int spread, int least) {
    int n = plank.length;
    int[] best = new int[n + 1];                     //@ begin
    Arrays.fill(best, -1);                           //@ begin
    best[0] = 0;                                     //@ begin
    for (int end = 1; end <= n; end++) {
      int thin = plank[end - 1], thick = thin;       //@ walk
      for (int start = end - 1; start >= 0; start--) {  //@ walk
        thin = Math.min(thin, plank[start]);         //@ walk
        thick = Math.max(thick, plank[start]);       //@ walk
        if (thick - thin > spread) break;            //@ walk
        if (end - start < least || best[start] < 0) continue;  //@ walk
        if (best[end] < 0 || best[start] + 1 < best[end]) {
          best[end] = best[start] + 1;               //@ best
        }
      }
    }
    return best[n];                                  //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int fewestBoards(const vector<int>& plank, int spread, int least) {
  int n = plank.size();
  vector<int> best(n + 1, -1);                       //@ begin
  best[0] = 0;                                       //@ begin
  for (int end = 1; end <= n; end++) {
    int thin = plank[end - 1], thick = thin;         //@ walk
    for (int start = end - 1; start >= 0; start--) { //@ walk
      thin = min(thin, plank[start]);                //@ walk
      thick = max(thick, plank[start]);              //@ walk
      if (thick - thin > spread) break;              //@ walk
      if (end - start < least || best[start] < 0) continue;  //@ walk
      if (best[end] < 0 || best[start] + 1 < best[end]) {
        best[end] = best[start] + 1;                 //@ best
      }
    }
  }
  return best[n];                                    //@ end
}
`,
      },
    },
    {
      id: 'jump-in-rounds',
      name: 'Jump from cut to cut in rounds',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'The window finds the reach of all cuts in one walk. In the rounds each cut is reached for the first time once. Skipping the others takes log n steps on average at most, mostly one or two.',
      idea: [
        'Turn it round: where can a board **end** that begins at a given cut? Not before `least` sections, and not behind the last section that still fits. A window with the thinnest and the thickest section inside gives this last end for all cuts.',
        'So a board is a jump from one cut to another. Go in rounds: first all cuts that one board reaches, then those that need two, and so on. The first time a cut is reached is also the one with the fewest boards.',
        'A cut that has been reached never has to be looked at again. So each points to the next one that may still be open.',
      ],
      right: 'The queue takes the cuts in the order of their rounds. If a cut could be reached with fewer boards, the cut before it would have been taken out earlier and would have claimed it. All ends between the nearest and the farthest are good, because a shorter part of an even board is even too.',
      use: 'When you want to see it as a network of ways, or when boards have different prices later on. Then a search for cheapest ways takes the place of the rounds.',
      views: { plank: { type: 'row', bars: true, label: 'thickness of each section' }, far: { type: 'row', label: 'far: last end for a board from this cut' }, rounds: { type: 'row', label: 'boards needed up to this cut' } },
      *steps({ plank, spread, least }) {
        const n = plank.length, far = [], need = Array(n + 1).fill(null)
        for (let s = 0; s < n; s++) {
          let e = s, thin = Infinity, thick = -Infinity
          while (e < n && Math.max(thick, plank[e]) - Math.min(thin, plank[e]) <= spread) { thin = Math.min(thin, plank[e]); thick = Math.max(thick, plank[e]); e++ }
          far.push(e)
        }
        yield { at: 'reach', say: `A window goes over the plank once. From cut 0 a board can reach cut ${far[0]}${far[0] < n ? `, the ${plank[far[0]]} behind it is too far off` : ', the right end'}. So it is done for every cut.`, vars: { spread, least }, plank: { cells: plank, span: { board: [0, far[0] - 1] }, tone: { good: range(0, far[0]), bad: far[0] < n ? [far[0]] : [] } }, far: { cells: [...far, null], tone: { good: [0] } }, rounds: { cells: [...need] } }
        need[0] = 0
        const queue = [0]
        yield { at: 'begin', say: 'Cut 0 is reached without any board. The rounds begin there.', rounds: { cells: [...need], tone: { now: [0] } }, plank: { cells: plank }, far: { cells: [...far, null] } }
        for (const s of queue) {
          if (s === n) continue
          const ends = range(s + least, far[s] + 1), fresh = ends.filter((e) => need[e] === null)
          for (const e of fresh) { need[e] = need[s] + 1; queue.push(e) }
          yield { at: ['take', ...(fresh.length ? ['claim'] : [])], say: `From cut ${s}, with ${boardsOf(need[s])}: ${!ends.length ? `a board of ${least} would end at cut ${s + least}, but ${s + least > n ? 'the plank is too short' : `${far[s]} is the last that fits`}.` : `a board can end ${between(ends[0], ends.at(-1))}. ${!fresh.length ? 'Reached already.' : `New: ${fresh.join(' and ')}, with ${boardsOf(need[s] + 1)}.`}`}`, vars: { start: s }, plank: { cells: plank, span: ends.length ? { board: [s, far[s] - 1] } : {}, tone: { good: ends.length ? range(s, s + least) : [], pair: ends.length ? range(s + least, far[s]) : [], now: ends.length ? [] : range(s, far[s]) } }, far: { cells: [...far, null], tone: { now: [s] } }, rounds: { cells: [...need], tone: { now: [s], good: fresh, kept: ends.filter((e) => !fresh.includes(e)) } } }
        }
        const answer = need[n] ?? -1
        yield { at: 'end', say: answer < 0 ? 'No cut is left to jump from, and the right end was not reached: return -1.' : `The right end was reached in round ${answer}. So ${answer} is the fewest.`, vars: {}, plank: { cells: plank }, far: { cells: [...far, null] }, rounds: { cells: need.map((x) => x ?? '–'), tone: { good: [n] } } }
        return answer
      },
      code: {
        python: `
from collections import deque

def fewest_boards(plank, spread, least):
    n = len(plank)
    far, end = [0] * (n + 1), 0                          #@ reach
    thin, thick = deque(), deque()                       #@ reach
    for start in range(n):                               #@ reach
        while end < n:                                   #@ reach
            x = plank[end]                               #@ reach
            low = min(x, plank[thin[0]]) if thin else x  #@ reach
            high = max(x, plank[thick[0]]) if thick else x   #@ reach
            if high - low > spread:                      #@ reach
                break                                    #@ reach
            while thin and plank[thin[-1]] >= x:         #@ reach
                thin.pop()
            while thick and plank[thick[-1]] <= x:       #@ reach
                thick.pop()
            thin.append(end)                             #@ reach
            thick.append(end)                            #@ reach
            end += 1                                     #@ reach
        far[start] = end                                 #@ reach
        if thin[0] == start:                             #@ reach
            thin.popleft()                               #@ reach
        if thick[0] == start:                            #@ reach
            thick.popleft()                              #@ reach

    need, later = [-1] * (n + 1), list(range(n + 2))     #@ begin
    need[0], queue = 0, [0]                              #@ begin

    def still_open(e):
        while later[e] != e:
            later[e] = later[later[e]]
            e = later[e]
        return e

    for start in queue:
        e = still_open(min(start + least, n + 1))        #@ take
        while e <= far[start]:                           #@ take
            need[e] = need[start] + 1                    #@ claim
            later[e] = e + 1                             #@ claim
            queue.append(e)                              #@ claim
            e = still_open(e)                            #@ claim
    return need[n]                                       #@ end
`,
        js: `
function fewestBoards(plank, spread, least) {
  const n = plank.length, far = reach(plank, spread);        //@ reach
  const need = new Array(n + 1).fill(-1), later = [], queue = [0];  //@ begin
  for (let e = 0; e <= n + 1; e++) later.push(e);            //@ begin
  need[0] = 0;                                               //@ begin
  const open = (e) => {
    while (later[e] !== e) {
      later[e] = later[later[e]];
      e = later[e];
    }
    return e;
  };
  for (const start of queue) {
    let e = open(Math.min(start + least, n + 1));            //@ take
    while (e <= far[start]) {                                //@ take
      need[e] = need[start] + 1;                             //@ claim
      later[e] = e + 1;                                      //@ claim
      queue.push(e);                                         //@ claim
      e = open(e);                                           //@ claim
    }
  }
  return need[n];                                            //@ end
}

// For each cut, the last cut at which a board from there can end
function reach(plank, spread) {
  const n = plank.length, far = new Array(n + 1).fill(0), thin = [], thick = [];
  let end = 0, a = 0, b = 0;   // a and b are the fronts of the two queues
  for (let start = 0; start < n; start++) {
    while (end < n) {
      const x = plank[end];
      const low = a < thin.length ? Math.min(x, plank[thin[a]]) : x;
      const high = b < thick.length ? Math.max(x, plank[thick[b]]) : x;
      if (high - low > spread) break;
      while (thin.length > a && plank[thin[thin.length - 1]] >= x) thin.pop();
      while (thick.length > b && plank[thick[thick.length - 1]] <= x) thick.pop();
      thin.push(end);
      thick.push(end);
      end++;
    }
    far[start] = end;
    if (thin[a] === start) a++;
    if (thick[b] === start) b++;
  }
  return far;
}
`,
        java: `
import java.util.ArrayDeque;
import java.util.Arrays;

class Solution {
  static int fewestBoards(int[] plank, int spread, int least) {
    int n = plank.length;
    int[] far = reach(plank, spread);                        //@ reach
    int[] need = new int[n + 1], later = new int[n + 2], queue = new int[n + 1];  //@ begin
    Arrays.fill(need, -1);                                   //@ begin
    for (int e = 0; e <= n + 1; e++) later[e] = e;           //@ begin
    need[0] = 0;                                             //@ begin
    int size = 1;                                            //@ begin
    for (int i = 0; i < size; i++) {
      int start = queue[i];                                  //@ take
      int e = open(later, Math.min(start + least, n + 1));   //@ take
      while (e <= far[start]) {                              //@ take
        need[e] = need[start] + 1;                           //@ claim
        later[e] = e + 1;                                    //@ claim
        queue[size++] = e;                                   //@ claim
        e = open(later, e);                                  //@ claim
      }
    }
    return need[n];                                          //@ end
  }

  static int open(int[] later, int e) {
    while (later[e] != e) {
      later[e] = later[later[e]];
      e = later[e];
    }
    return e;
  }

  // For each cut, the last cut at which a board from there can end
  static int[] reach(int[] plank, int spread) {
    int n = plank.length, end = 0;
    int[] far = new int[n + 1];
    ArrayDeque<Integer> thin = new ArrayDeque<>(), thick = new ArrayDeque<>();
    for (int start = 0; start < n; start++) {
      while (end < n) {
        int x = plank[end];
        int low = thin.isEmpty() ? x : Math.min(x, plank[thin.peekFirst()]);
        int high = thick.isEmpty() ? x : Math.max(x, plank[thick.peekFirst()]);
        if (high - low > spread) break;
        while (!thin.isEmpty() && plank[thin.peekLast()] >= x) thin.pollLast();
        while (!thick.isEmpty() && plank[thick.peekLast()] <= x) thick.pollLast();
        thin.addLast(end);
        thick.addLast(end);
        end++;
      }
      far[start] = end;
      if (thin.peekFirst() == start) thin.pollFirst();
      if (thick.peekFirst() == start) thick.pollFirst();
    }
    return far;
  }
}
`,
        cpp: `
#include <algorithm>
#include <deque>
#include <numeric>
#include <vector>
using namespace std;

// For each cut, the last cut at which a board from there can end
vector<int> reach(const vector<int>& plank, int spread) {
  int n = plank.size(), end = 0;
  vector<int> far(n + 1, 0);
  deque<int> thin, thick;
  for (int start = 0; start < n; start++) {
    while (end < n) {
      int x = plank[end];
      int low = thin.empty() ? x : min(x, plank[thin.front()]);
      int high = thick.empty() ? x : max(x, plank[thick.front()]);
      if (high - low > spread) break;
      while (!thin.empty() && plank[thin.back()] >= x) thin.pop_back();
      while (!thick.empty() && plank[thick.back()] <= x) thick.pop_back();
      thin.push_back(end);
      thick.push_back(end);
      end++;
    }
    far[start] = end;
    if (thin.front() == start) thin.pop_front();
    if (thick.front() == start) thick.pop_front();
  }
  return far;
}

int stillOpen(vector<int>& later, int e) {
  while (later[e] != e) {
    later[e] = later[later[e]];
    e = later[e];
  }
  return e;
}

int fewestBoards(const vector<int>& plank, int spread, int least) {
  int n = plank.size();
  vector<int> far = reach(plank, spread);                    //@ reach
  vector<int> need(n + 1, -1), later(n + 2), queue = {0};    //@ begin
  iota(later.begin(), later.end(), 0);                       //@ begin
  need[0] = 0;                                               //@ begin
  for (size_t i = 0; i < queue.size(); i++) {
    int start = queue[i];                                    //@ take
    int e = stillOpen(later, min(start + least, n + 1));     //@ take
    while (e <= far[start]) {                                //@ take
      need[e] = need[start] + 1;                             //@ claim
      later[e] = e + 1;                                      //@ claim
      queue.push_back(e);                                    //@ claim
      e = stillOpen(later, e);                               //@ claim
    }
  }
  return need[n];                                            //@ end
}
`,
      },
    },
    {
      id: 'window-over-the-table',
      name: 'A window over plank and table',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each section enters two queues and leaves them once, each cut enters the third one and leaves it once. Nothing is ever walked over again.',
      idea: [
        'Fill the same table as in the first way, `best[end]` for every cut. The cuts at which the last board can begin form one stretch: from `left`, where all sections still fit, up to `end − least`.',
        '`left` comes from a window with two queues. One holds the sections that can still become the thinnest, the other those that can still become the thickest. While the two fronts are too far apart, `left` moves on.',
        'The smallest entry of the table in that stretch comes from a third queue. A new cut throws out all cuts at the back that are not better: it stays allowed longer than they do. At the front stands the best cut that is still allowed.',
      ],
      right: [
        'A longer plank never lets the last board begin further left, because more sections can only be further apart. So both ends of the stretch move only to the right, and a cut that has dropped out is never needed again.',
        'A cut that was thrown out at the back came earlier and was no better than the new one. Whenever it would be allowed, the new one is allowed too. So the front of the queue is the smallest entry, and the table is the same as with the slow way.',
      ],
      use: 'The pattern behind many tables: each entry asks for the best of a stretch of earlier ones, and that stretch only moves forward.',
      views: { plank: { type: 'row', bars: true, label: 'thickness of each section' }, best: { type: 'row', label: 'best: fewest boards up to this cut' }, starts: { type: 'queue', label: 'cuts to begin at, the best in front' } },
      *steps({ plank, spread, least }) {
        const n = plank.length, best = Array(n + 1).fill(-1), starts = []
        let left = 0
        best[0] = 0
        yield { at: 'begin', say: 'Cut 0 is the left end and needs 0 boards. All queues are empty.', vars: { spread, least, left }, plank: { cells: plank }, best: { cells: drawn(best, 0), tone: { now: [0] } }, starts: { cells: [] } }
        for (let end = 1; end <= n; end++) {
          const x = plank[end - 1], old = left, seen = plank.slice(old, end), gap = Math.max(...seen) - Math.min(...seen)
          while (Math.max(...plank.slice(left, end)) - Math.min(...plank.slice(left, end)) > spread) left++
          const inside = plank.slice(left, end)
          const window = { vars: { end, left }, plank: { cells: plank, span: { window: [left, end - 1] }, tone: { now: [end - 1], pair: range(left, end - 1), bad: range(old, left), gone: range(0, old) } } }
          if (left > old) yield { at: ['enter', 'shrink'], say: `${x} comes in, and the window goes from ${Math.min(...seen)} to ${Math.max(...seen)}: ${gap} apart. A last board can begin at cut ${left} at the earliest.`, ...window, best: { cells: drawn(best, end - 1), tone: { gone: range(0, left) } } }
          const start = end - least, says = [], at = left > old ? [] : ['enter']
          if (left === old) says.push(`${x} fits, from ${Math.min(...inside)} to ${Math.max(...inside)}.`)
          if (start < 0) says.push(`But ${sectionsOf(end)} ${end === 1 ? 'is' : 'are'} too few for a board.`)
          else if (best[start] < 0) says.push(`Cut ${start} is far enough back now, but no way leads there.`)
          else {
            while (starts.length && best[starts.at(-1)] >= best[start]) starts.pop()
            starts.push(start)
            at.push('allow')
            says.push(`Cut ${start} is far enough back now and joins with ${best[start]}.`)
          }
          const out = starts.filter((s) => s < left)
          if (out.length) { while (starts.length && starts[0] < left) starts.shift(); at.push('drop'); says.push(`Cut ${out.join(', ')} is too far back and drops out.`) }
          if (starts.length) { best[end] = best[starts[0]] + 1; at.push('best'); says.push(`Begin at cut ${starts[0]}: ${boardsOf(best[end])}.`) } else if (start >= 0) says.push('No cut to begin at.')
          yield { at, say: says.join(' '), ...window, plank: { cells: plank, span: { window: [left, end - 1] }, tone: starts.length ? { good: range(starts[0], end), pair: range(left, starts[0]), gone: range(0, left) } : { now: [end - 1], pair: range(left, end - 1), gone: range(0, left) } }, best: { cells: drawn(best, end), tone: { pair: starts.slice(0, 1), [best[end] < 0 ? 'bad' : 'good']: [end], gone: range(0, left) } }, starts: { cells: [...starts], tone: { good: starts.length ? [0] : [] } } }
        }
        yield { at: 'end', say: best[n] < 0 ? 'The right end can’t be reached, so return -1.' : `The table says ${best[n]} at the right end. That is the answer.`, vars: {}, plank: { cells: plank }, best: { cells: drawn(best), tone: { good: [n] } }, starts: { cells: [...starts] } }
        return best[n]
      },
      code: {
        python: `
from collections import deque

def fewest_boards(plank, spread, least):
    n = len(plank)
    best, left = [0] + [-1] * n, 0                       #@ begin
    thin, thick, starts = deque(), deque(), deque()      #@ begin
    for end in range(1, n + 1):
        x = plank[end - 1]                               #@ enter
        while thin and plank[thin[-1]] >= x:             #@ enter
            thin.pop()
        while thick and plank[thick[-1]] <= x:           #@ enter
            thick.pop()
        thin.append(end - 1)                             #@ enter
        thick.append(end - 1)                            #@ enter
        while plank[thick[0]] - plank[thin[0]] > spread:
            left += 1                                    #@ shrink
            if thin[0] < left:                           #@ shrink
                thin.popleft()
            if thick[0] < left:                          #@ shrink
                thick.popleft()
        start = end - least
        if start >= 0 and best[start] >= 0:
            while starts and best[starts[-1]] >= best[start]:  #@ allow
                starts.pop()
            starts.append(start)                         #@ allow
        while starts and starts[0] < left:
            starts.popleft()                             #@ drop
        if starts:
            best[end] = best[starts[0]] + 1              #@ best
    return best[n]                                       #@ end
`,
        js: `
function fewestBoards(plank, spread, least) {
  const n = plank.length, best = new Array(n + 1).fill(-1);  //@ begin
  const thin = [], thick = [], starts = [];                  //@ begin
  let a = 0, b = 0, c = 0, left = 0;  // a, b, c: fronts of the queues
  best[0] = 0;                                               //@ begin
  for (let end = 1; end <= n; end++) {
    const x = plank[end - 1];                                //@ enter
    while (thin.length > a && plank[thin[thin.length - 1]] >= x) thin.pop();     //@ enter
    while (thick.length > b && plank[thick[thick.length - 1]] <= x) thick.pop(); //@ enter
    thin.push(end - 1);                                      //@ enter
    thick.push(end - 1);                                     //@ enter
    while (plank[thick[b]] - plank[thin[a]] > spread) {
      left++;                                                //@ shrink
      if (thin[a] < left) a++;                               //@ shrink
      if (thick[b] < left) b++;                              //@ shrink
    }
    const start = end - least;
    if (start >= 0 && best[start] >= 0) {
      while (starts.length > c && best[starts[starts.length - 1]] >= best[start]) {  //@ allow
        starts.pop();
      }
      starts.push(start);                                    //@ allow
    }
    while (c < starts.length && starts[c] < left) c++;       //@ drop
    if (c < starts.length) best[end] = best[starts[c]] + 1;  //@ best
  }
  return best[n];                                            //@ end
}
`,
        java: `
import java.util.ArrayDeque;
import java.util.Arrays;

class Solution {
  static int fewestBoards(int[] plank, int spread, int least) {
    int n = plank.length, left = 0;                                //@ begin
    int[] best = new int[n + 1];                                   //@ begin
    Arrays.fill(best, -1);                                         //@ begin
    best[0] = 0;                                                   //@ begin
    ArrayDeque<Integer> thin = new ArrayDeque<>();                 //@ begin
    ArrayDeque<Integer> thick = new ArrayDeque<>(), starts = new ArrayDeque<>();  //@ begin
    for (int end = 1; end <= n; end++) {
      int x = plank[end - 1];                                      //@ enter
      while (!thin.isEmpty() && plank[thin.peekLast()] >= x) thin.pollLast();     //@ enter
      while (!thick.isEmpty() && plank[thick.peekLast()] <= x) thick.pollLast();  //@ enter
      thin.addLast(end - 1);                                       //@ enter
      thick.addLast(end - 1);                                      //@ enter
      while (plank[thick.peekFirst()] - plank[thin.peekFirst()] > spread) {
        left++;                                                    //@ shrink
        if (thin.peekFirst() < left) thin.pollFirst();             //@ shrink
        if (thick.peekFirst() < left) thick.pollFirst();           //@ shrink
      }
      int start = end - least;
      if (start >= 0 && best[start] >= 0) {
        while (!starts.isEmpty() && best[starts.peekLast()] >= best[start]) {  //@ allow
          starts.pollLast();
        }
        starts.addLast(start);                                     //@ allow
      }
      while (!starts.isEmpty() && starts.peekFirst() < left) starts.pollFirst();  //@ drop
      if (!starts.isEmpty()) best[end] = best[starts.peekFirst()] + 1;            //@ best
    }
    return best[n];                                                //@ end
  }
}
`,
        cpp: `
#include <deque>
#include <vector>
using namespace std;

int fewestBoards(const vector<int>& plank, int spread, int least) {
  int n = plank.size(), left = 0;                            //@ begin
  vector<int> best(n + 1, -1);                               //@ begin
  best[0] = 0;                                               //@ begin
  deque<int> thin, thick, starts;                            //@ begin
  for (int end = 1; end <= n; end++) {
    int x = plank[end - 1];                                  //@ enter
    while (!thin.empty() && plank[thin.back()] >= x) thin.pop_back();     //@ enter
    while (!thick.empty() && plank[thick.back()] <= x) thick.pop_back();  //@ enter
    thin.push_back(end - 1);                                 //@ enter
    thick.push_back(end - 1);                                //@ enter
    while (plank[thick.front()] - plank[thin.front()] > spread) {
      left++;                                                //@ shrink
      if (thin.front() < left) thin.pop_front();             //@ shrink
      if (thick.front() < left) thick.pop_front();           //@ shrink
    }
    int start = end - least;
    if (start >= 0 && best[start] >= 0) {
      while (!starts.empty() && best[starts.back()] >= best[start]) {  //@ allow
        starts.pop_back();
      }
      starts.push_back(start);                               //@ allow
    }
    while (!starts.empty() && starts.front() < left) starts.pop_front();  //@ drop
    if (!starts.empty()) best[end] = best[starts.front()] + 1;            //@ best
  }
  return best[n];                                            //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Saws as late as possible',
      js: `
function fewestBoards(plank, spread, least) {
  let boards = 0, start = 0;
  while (start < plank.length) {
    let thin = plank[start], thick = thin, end = start;
    while (end < plank.length) {
      thin = Math.min(thin, plank[end]);
      thick = Math.max(thick, plank[end]);
      if (thick - thin > spread) break;
      end++;
    }
    if (end - start < least) return -1;
    boards++;
    start = end;
  }
  return boards;
}
`,
    },
    {
      name: 'Lets the last board be too short',
      js: `
function fewestBoards(plank, spread, least) {
  const n = plank.length, best = new Array(n + 1).fill(-1);
  const thin = [], thick = [], starts = [];
  let a = 0, b = 0, c = 0, left = 0;
  best[0] = 0;
  for (let end = 1; end <= n; end++) {
    const x = plank[end - 1];
    while (thin.length > a && plank[thin[thin.length - 1]] >= x) thin.pop();
    while (thick.length > b && plank[thick[thick.length - 1]] <= x) thick.pop();
    thin.push(end - 1);
    thick.push(end - 1);
    while (plank[thick[b]] - plank[thin[a]] > spread) {
      left++;
      if (thin[a] < left) a++;
      if (thick[b] < left) b++;
    }
    const start = end - least;
    if (start >= 0 && best[start] >= 0) {
      while (starts.length > c && best[starts[starts.length - 1]] >= best[start]) starts.pop();
      starts.push(start);
    }
    while (c < starts.length && starts[c] < left) c++;
    if (c < starts.length) best[end] = best[starts[c]] + 1;
  }
  if (best[n] >= 0) return best[n];
  let end = n;
  while (best[end] < 0) end--;
  return best[end] + 1;
}
`,
    },
    {
      name: 'Goes on from cuts nobody can reach',
      js: `
function fewestBoards(plank, spread, least) {
  const n = plank.length, best = new Array(n + 1).fill(-1);
  best[0] = 0;
  for (let end = 1; end <= n; end++) {
    let thin = plank[end - 1], thick = thin;
    for (let start = end - 1; start >= 0; start--) {
      thin = Math.min(thin, plank[start]);
      thick = Math.max(thick, plank[start]);
      if (thick - thin > spread) break;
      if (end - start < least) continue;
      if (best[end] < 0 || best[start] + 1 < best[end]) best[end] = best[start] + 1;
    }
  }
  return best[n];
}
`,
    },
    {
      name: 'Compares neighbours only',
      js: `
function fewestBoards(plank, spread, least) {
  let boards = 1, size = 1;
  for (let i = 1; i < plank.length; i++) {
    if (Math.abs(plank[i] - plank[i - 1]) > spread) {
      if (size < least) return -1;
      boards++;
      size = 0;
    }
    size++;
  }
  return size < least ? -1 : boards;
}
`,
    },
    {
      name: 'Drags the thickest section along',
      js: `
function fewestBoards(plank, spread, least) {
  const n = plank.length, best = new Array(n + 1).fill(-1);
  let left = 0, thick = -Infinity;
  best[0] = 0;
  for (let end = 1; end <= n; end++) {
    thick = Math.max(thick, plank[end - 1]);
    let thin = Infinity;
    for (let i = left; i < end; i++) thin = Math.min(thin, plank[i]);
    while (left < end - 1 && thick - thin > spread) {
      left++;
      thin = Infinity;
      for (let i = left; i < end; i++) thin = Math.min(thin, plank[i]);
    }
    if (thick - thin > spread) continue;
    for (let start = left; start <= end - least; start++) {
      if (best[start] >= 0 && (best[end] < 0 || best[start] + 1 < best[end])) best[end] = best[start] + 1;
    }
  }
  return best[n];
}
`,
    },
    {
      name: 'Begins a board too far back',
      js: `
function fewestBoards(plank, spread, least) {
  const n = plank.length, best = new Array(n + 1).fill(-1);
  const thin = [], thick = [];
  let a = 0, b = 0, left = 0, smallest = Infinity;
  best[0] = 0;
  for (let end = 1; end <= n; end++) {
    const x = plank[end - 1];
    while (thin.length > a && plank[thin[thin.length - 1]] >= x) thin.pop();
    while (thick.length > b && plank[thick[thick.length - 1]] <= x) thick.pop();
    thin.push(end - 1);
    thick.push(end - 1);
    while (plank[thick[b]] - plank[thin[a]] > spread) {
      left++;
      if (thin[a] < left) a++;
      if (thick[b] < left) b++;
    }
    const start = end - least;
    if (start >= 0 && best[start] >= 0) smallest = Math.min(smallest, best[start]);
    if (start >= left && smallest < Infinity) best[end] = smallest + 1;
  }
  return best[n];
}
`,
    },
  ],
  mistakes: [
    { title: 'Making every board as long as possible', text: 'The longest first board can leave a rest that is too short. In 5, 5, 5, 7, 9 the greedy saw takes four sections and is stuck with the 9. A shorter first board helps, and only the table knows how much shorter.', wrong: 'Saws as late as possible', shows: { plank: [5, 5, 5, 7, 9], spread: 2, least: 2 } },
    { title: 'Counting with -1', text: 'The -1 in the table is a mark, not a number of boards. If it is not tested for, `-1 + 1` makes a cut look as if it needed no board at all, and it is even the smallest entry.', wrong: 'Goes on from cuts nobody can reach', shows: { plank: [1, 1, 8, 1, 1], spread: 1, least: 2 } },
    { title: 'Looking at neighbours instead of extremes', text: 'A plank can grow thicker by tiny steps and still end far from where it began. What counts is the thinnest and the thickest section of the whole board.', wrong: 'Compares neighbours only', shows: { plank: [1, 2, 3, 4, 5, 6], spread: 1, least: 2 } },
    { title: 'One smallest number instead of a queue', text: 'The smallest table entry so far can lie too far back for the next board. Then the second smallest is needed, and a single variable has forgotten it. The queue keeps those that may still get their turn.', wrong: 'Begins a board too far back', shows: { plank: [1, 5, 5, 5], spread: 2, least: 1 } },
  ],
  questions: [
    { q: 'Is the greedy saw ever through, but with too many boards?', a: 'No. If it gets to the right end, its cuts lie at least as far to the right as those of any other way, board for board. So it then needs the fewest. It only fails by getting stuck, and then it says nothing about the answer.' },
    { q: 'Why does the newer of two equally good cuts win?', a: 'Both may be used from now on, but the older one drops out first, because the left end of the window moves to the right. So there is no case in which only the older one helps.' },
    { q: 'How do I get the cuts themselves?', a: 'Write down for each cut at which one its last board begins, the front of the queue at that moment. From the right end follow these notes back to cut 0.' },
    { q: 'And if a board must not be longer than a certain length either?', a: 'Then the last board may not begin further left than `end` minus that length. Let `left` be at least that. It still moves only to the right, so nothing else changes.' },
  ],
  related: ['longest-stretch-with-bounded-spread', 'can-a-text-be-cut-into-words', 'largest-value-in-every-window', 'best-picks-at-most-k-apart'],
}
