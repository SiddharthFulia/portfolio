const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const between = (a, b) => upTo(b - a + 1).map((i) => a + i)
const spoken = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
// The runs of a row as pairs [first place, place behind it]
const runsOf = (row) => { const out = []; for (let i = 0; i < row.length;) { let j = i; while (row[j] === row[i]) j++; out.push([i, j]); i = j } return out }
// Most points for a row, and in how many orders it can be emptied
const solver = () => {
  const known = new Map([['', { best: 0, orders: 1 }]])
  const solve = (row) => {
    if (known.has(row)) return known.get(row)
    let best = 0, orders = 0
    for (const [i, j] of runsOf(row)) { const rest = solve(row.slice(0, i) + row.slice(j)); best = Math.max(best, (j - i) ** 2 + rest.best); orders += rest.orders }
    known.set(row, { best, orders })
    return known.get(row)
  }
  return solve
}
// The moves of one best game, each as the list of marbles that leave together
const game = (row) => {
  const solve = solver(), moves = []
  let left = [...row].map((c, i) => [c, i])
  while (left.length) {
    const word = left.map((x) => x[0]).join(''), [i, j] = runsOf(word).find(([i, j]) => (j - i) ** 2 + solve(word.slice(0, i) + word.slice(j)).best === solve(word).best)
    moves.push(left.slice(i, j).map((x) => x[1]))
    left = left.filter((_, k) => k < i || k >= j)
  }
  return moves
}

export default {
  rank: 20033,
  title: 'Remove runs of equal colour for the most points',
  known: ['remove boxes'],
  also: ['blocks elimination', 'zuma scoring', 'collapse equal neighbours', 'interval dp with a third index'],
  level: 'very hard',
  parts: { 'dp-grids': 'matrix-chain-and-egg-drop' },
  tags: ['dynamic programming', 'memoization', 'intervals'],
  topics: [],
  about: 'Take equal marbles out of a channel, and the others roll together. The more leave at once, the better: k marbles give k times k points.',

  task: [
    'Marbles lie one behind the other in a sloping channel. `row` names their colours from top to bottom, one letter for each marble.',
    'In one move you take marbles of one colour that touch each other. If you take `k` of them, you get `k * k` points, and the marbles above roll down until all touch again. So marbles can meet that were far apart before.',
    'Play until the channel is empty. Return the most points you can get.',
  ],
  call: {
    name: 'mostPoints',
    takes: { row: { type: 'string', label: 'Colours', letters: 'abcdefghijklmnopqrstuvwxyz', least: 1, upTo: 100, most: 10 } },
    gives: 'int',
  },
  examples: [
    { in: { row: 'rggrggr' }, out: 21, why: 'Take the red one in the middle for 1 point. Now four green ones touch: 16 points. The last two red ones give 4.' },
    { in: { row: 'gbggggb' }, out: 27, why: 'Take the first blue one for 1 point. Then five green ones touch: 25. The last blue one gives 1. To bring the two blue ones together would cost more than it gives.' },
    { in: { row: 'byyyy' }, out: 17, why: 'Nothing can join here. The four yellow ones give 16 points in one move, and the blue one gives 1.' },
  ],
  limits: [
    { is: '1 to 100 marbles', so: 'The number of orders grows like a factorial. But there are only 5,050 stretches, so a question for each stretch is cheap.' },
    { is: 'Colours are small letters from a to z', so: 'The letters only say which marbles are equal. In a row of 100 some colour appears at least four times.' },
  ],
  hints: [
    'A group can become worth more if others of its colour roll to it later. Those may lie outside of the stretch you are looking at. So the two ends of a stretch do not tell you enough.',
    'Give every stretch a third number: how many marbles in the colour of its last one lie right behind it and have not been taken yet. What can the last marble do?',
    'It leaves at once together with them, or it stays too, until an equal one further in front touches it. What has to happen to the marbles between these two before?',
  ],
  asks: {
    views: { row: { type: 'row', label: 'the marbles in the channel' } },
    *steps({ row }) {
      const moves = game(row), marks = [...row], gone = []
      let sum = 0
      yield { say: `${row.length} marbles. ${runsOf(row).length} groups of one colour touch each other now.`, row: { cells: marks } }
      for (const move of moves) {
        sum += move.length ** 2
        const c = row[move[0]], far = move.at(-1) - move[0] + 1 > move.length
        yield { say: `Take ${move.length} × ${c}: ${move.length} · ${move.length} = ${move.length ** 2} point${move.length > 1 ? 's' : ''}.${far ? ' They touch, because all between them are gone.' : ''} Together ${sum}.`, row: { cells: marks, tone: { good: move, gone: [...gone] } } }
        gone.push(...move)
      }
      yield { say: `The channel is empty. No other order gives more, so return ${sum}.`, row: { cells: marks, tone: { gone } } }
    },
  },
  hidden: [
    { name: 'A single marble', in: { row: 'q' }, breaks: 'A loop that needs at least two places. One marble gives 1 point.' },
    { name: 'All of one colour', in: { row: 'eeeeee' }, breaks: 'Taking equal neighbours one after the other. Six at once give 36 points, not 6.' },
    { name: 'Nothing ever joins', in: { row: 'hotel' }, breaks: 'A start value that stays when no two colours are equal. Five single marbles give 5 points.' },
    { name: 'The one in the middle first', in: { row: 'vwwuww' }, breaks: 'Taking the longest group first. The single one between the two pairs has to go before them.', catches: ['Takes the longest group first', 'Counts the groups as they lie there'] },
    { name: 'The three in the middle first', in: { row: 'saaass' }, breaks: 'Clearing away the single ones first. The one in front is worth more when it waits for the other two.', catches: ['Clears the shortest groups first'] },
    { name: 'Two that should not meet', in: { row: 'mcfcccf' }, breaks: 'Waiting whenever an equal one is left. If the first f goes early, four of the colour c touch, and that is worth more.', catches: ['Waits as long as another one may come'] },
    { name: 'One joins, one does not', in: { row: 'dkdkkkd' }, breaks: 'Two indexes only. All of a colour together or none is not enough here: the first d goes alone, the other two together.', catches: ['Solves stretches without knowing who waits'] },
    { name: 'A team with a gap', in: { row: 'zpipiiip' }, breaks: 'Treating each stretch as if nothing outside could join it. Here the best team of a colour leaves one of them out.', catches: ['Solves stretches without knowing who waits'] },
    { name: 'Largest size, by chance', size: 100, make: 'random', breaks: 'Trying the orders. Even with a memory for whole rows there are far too many different rows.', catches: ['every-order'] },
    { name: 'Largest size, two colours in turn', size: 100, make: (r, n) => ({ row: upTo(n).map((i) => 'ab'[i % 2]).join('') }), breaks: 'A table for stretches that forgets answers. Here almost every stretch is asked for with many numbers of waiting marbles.', catches: ['every-order'] },
    { name: 'Largest size, only one colour', size: 100, make: (r, n) => ({ row: 'k'.repeat(n) }), want: ({ row }) => row.length ** 2, breaks: 'Going through all teams of 100 equal marbles one by one instead of by their last member and their size.' },
    { name: 'Largest size, short runs of four colours', size: 100, make: (r, n) => { let row = ''; while (row.length < n) row += r.pick('wxyz').repeat(r.int(1, 4)); return { row: row.slice(0, n) } }, breaks: 'A rule that fits one or two joins. Here groups join over many others, and some are better left alone.', catches: ['every-order', 'Takes the longest group first'] },
  ],
  random: (r, n) => ({ row: r.list(n || r.int(1, 9), () => r.pick(n ? 'abc' : 'aabbc')).join('') }),

  approaches: [
    {
      id: 'every-order',
      name: 'Try every group as the next move',
      time: 'O(n!)', space: 'O(n²)', growth: false,
      cost: 'With n marbles of n colours there are n ways to begin, then n - 1 and so on. For 100 marbles that is a number with 158 digits. Equal colours make it less, but never few enough.',
      idea: [
        'Look at the groups of equal marbles that touch each other now. Take one of them out, and ask the same question for the row that is left. The best of all first moves is the answer.',
        'Always take a whole group. If a part of it stayed, it could be taken in the same move, and a larger square is worth more than two smaller ones.',
      ],
      right: 'Every game begins with some group, and after that it is a game on the shorter row. All groups are tried, and the shorter rows are solved in the same way, down to the empty row with 0 points.',
      use: 'For rows up to about ten marbles, and to check the faster ways.',
      views: { row: { type: 'row', label: 'the marbles in the channel' }, rest: { type: 'row', label: 'what is left after this move' } },
      *steps({ row }) {
        const solve = solver(), all = runsOf(row), { best, orders } = solve(row)
        yield { at: 'take', say: `${all.length} group${all.length > 1 ? 's' : ''} can go first. Going on like this there ${orders > 1 ? `are ${orders} orders` : 'is one order'} in all.`, vars: {}, row: { cells: [...row] }, rest: { cells: [...row] } }
        let top = 0
        for (const [i, j] of all) {
          const left = row.slice(0, i) + row.slice(j), rest = solve(left).best, sum = (j - i) ** 2 + rest
          top = Math.max(top, sum)
          yield { at: left ? 'take' : ['take', 'empty'], say: `Take ${row.slice(i, j)} at ${i} first: ${(j - i) ** 2}. ${left ? `The best for ${left} is ${rest}, together ${sum}` : 'Nothing is left, which gives 0 more'}.`, vars: { best: top }, row: { cells: [...row], tone: { now: between(i, j - 1) } }, rest: { cells: [...left] } }
        }
        yield { at: 'end', say: `The best first move leads to ${best} points.`, vars: { best }, row: { cells: [...row], tone: { good: between(...[all.find(([i, j]) => (j - i) ** 2 + solve(row.slice(0, i) + row.slice(j)).best === best)].map(([i, j]) => [i, j - 1])[0]) } }, rest: { cells: [] } }
        return best
      },
      code: {
        python: `
def most_points(row):
    if not row:
        return 0                                             #@ empty
    best, i = 0, 0
    while i < len(row):
        j = i
        while j < len(row) and row[j] == row[i]:
            j += 1
        best = max(best, (j - i) ** 2 + most_points(row[:i] + row[j:]))   #@ take
        i = j
    return best                                              #@ end
`,
        js: `
function mostPoints(row) {
  if (row === '') return 0;                                  //@ empty
  let best = 0;
  for (let i = 0, j = 0; i < row.length; i = j) {
    while (j < row.length && row[j] === row[i]) j++;
    const rest = row.slice(0, i) + row.slice(j);
    best = Math.max(best, (j - i) ** 2 + mostPoints(rest));   //@ take
  }
  return best;                                               //@ end
}
`,
        java: `
class Solution {
  static int mostPoints(String row) {
    if (row.isEmpty()) return 0;                             //@ empty
    int best = 0;
    for (int i = 0, j = 0; i < row.length(); i = j) {
      while (j < row.length() && row.charAt(j) == row.charAt(i)) j++;
      String rest = row.substring(0, i) + row.substring(j);
      best = Math.max(best, (j - i) * (j - i) + mostPoints(rest));   //@ take
    }
    return best;                                             //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
using namespace std;

int mostPoints(const string& row) {
  if (row.empty()) return 0;                                 //@ empty
  int best = 0;
  for (size_t i = 0, j = 0; i < row.size(); i = j) {
    while (j < row.size() && row[j] == row[i]) j++;
    string rest = row.substr(0, i) + row.substr(j);
    best = max(best, int((j - i) * (j - i)) + mostPoints(rest));   //@ take
  }
  return best;                                               //@ end
}
`,
      },
    },
    {
      id: 'marbles-that-wait',
      name: 'Let marbles wait for others of their colour',
      time: 'O(n³ · c)', space: 'O(n² · c)', growth: false,
      cost: 'c is the number of marbles of the commonest colour. At most n · n · c questions exist, and each looks along its stretch once. For 100 marbles of two colours in turn about 83,000 questions are really asked.',
      idea: [
        'The last marble of a stretch may leave together with equal ones from behind the stretch, as soon as all between them are gone. So the question gets a third number: the most points for the marbles from `lo` to `hi`, if `wait` marbles of the colour of the last one lie directly behind it.',
        'For the last marble there are two choices. **Cash in**: it leaves with the waiting ones for `(wait + 1)²` points, and the marbles before it are a stretch with nobody waiting. **Join**: choose an equal marble `i` further in front and clear all between the two. Then the last one waits behind `i`, together with those that waited before.',
        'Equal neighbours at the end are put together at once. Every answer is written down, because the same question comes up on many ways.',
      ],
      right: 'The last marble leaves in some move. If no other one of the stretch leaves with it, it goes with those that wait, and it costs nothing to do that first. Otherwise let `i` be the nearest one that leaves with it. All between them must be gone before, and they can only leave among themselves: that is a stretch of its own. What remains is the stretch up to `i` with one more that waits. Every `i` is tried.',
      use: 'When what lies outside a stretch can change its worth. Find the one number that says enough about the outside, and make it a third index.',
      views: { row: { type: 'row', label: 'this stretch of the channel' }, wait: { type: 'row', label: 'wait behind it' }, ways: { type: 'grid', label: 'points for each choice' } },
      *steps({ row }) {
        const known = new Map(), out = []
        const go = (lo, hi, wait) => {
          if (lo > hi) return 0
          while (hi > lo && row[hi - 1] === row[hi]) { hi--; wait++ }
          const key = `${lo} ${hi} ${wait}`
          if (known.has(key)) return known.get(key)
          const c = row[hi], ways = [['cash in', (wait + 1) ** 2 + go(lo, hi - 1, 0)]]
          for (let i = lo; i < hi - 1; i++) if (row[i] === c) ways.push([`join ${i}`, go(lo, i, wait + 1) + go(i + 1, hi - 1, 0)])
          const top = Math.max(...ways.map((w) => w[1])), at = ways.findIndex((w) => w[1] === top)
          known.set(key, top)
          const rest = ways[0][1] - (wait + 1) ** 2
          out.push({ at: ways.length > 1 ? ['cash', 'join', 'known'] : ['cash', 'known'], say: `${lo === hi ? `Only ${c} at ${lo}` : `${row.slice(lo, hi + 1)} from ${lo} to ${hi}`}${wait ? `, ${wait} × ${c} wait${wait > 1 ? '' : 's'}` : ''}: cash in ${(wait + 1) ** 2}${lo < hi ? ` + ${rest}` : ''}${ways.slice(1).map((w) => `, ${w[0]} for ${w[1]}`).join('')}. Keep ${top}.`, vars: { lo, hi, wait }, row: { cells: [...row], tone: { now: [hi], pair: between(lo, hi - 1), gone: [...between(0, lo - 1), ...between(hi + 1, row.length - 1)] } }, wait: { cells: Array(wait).fill(c), tone: { kept: upTo(wait) } }, ways: { rows: [ways.map((w) => w[1])], top: ways.map((w) => w[0]), tone: { good: [[0, at]] } } })
          return top
        }
        const best = go(0, row.length - 1, 0)
        yield* out
        yield { at: 'end', say: `The last one was the whole row with nothing behind it: ${best} points.`, vars: {}, row: { cells: [...row], tone: { good: upTo(row.length) } }, wait: { cells: [] }, ways: { rows: [[best]], top: ['best'], tone: { good: [[0, 0]] } } }
        return best
      },
      code: {
        python: `
from functools import cache

def most_points(row):
    @cache                                                   # keeps every answer
    def best(lo, hi, wait):
        if lo > hi:
            return 0
        while hi > lo and row[hi - 1] == row[hi]:
            hi -= 1
            wait += 1
        top = (wait + 1) ** 2 + best(lo, hi - 1, 0)          #@ cash
        for i in range(lo, hi - 1):
            if row[i] == row[hi]:
                top = max(top, best(lo, i, wait + 1) + best(i + 1, hi - 1, 0))   #@ join
        return top                                           #@ known

    return best(0, len(row) - 1, 0)                          #@ end
`,
        js: `
function mostPoints(row) {
  const n = row.length, known = new Map();
  function best(lo, hi, wait) {
    if (lo > hi) return 0;
    while (hi > lo && row[hi - 1] === row[hi]) {
      hi--;
      wait++;
    }
    const key = (lo * n + hi) * n + wait;
    if (known.has(key)) return known.get(key);
    let top = (wait + 1) ** 2 + best(lo, hi - 1, 0);         //@ cash
    for (let i = lo; i < hi - 1; i++) {
      if (row[i] !== row[hi]) continue;
      top = Math.max(top, best(lo, i, wait + 1) + best(i + 1, hi - 1, 0));   //@ join
    }
    known.set(key, top);                                     //@ known
    return top;
  }
  return best(0, n - 1, 0);                                  //@ end
}
`,
        java: `
class Solution {
  static int mostPoints(String row) {
    int n = row.length();
    return best(row, 0, n - 1, 0, new int[n][n][n]);         //@ end
  }

  static int best(String row, int lo, int hi, int wait, int[][][] known) {
    if (lo > hi) return 0;
    while (hi > lo && row.charAt(hi - 1) == row.charAt(hi)) {
      hi--;
      wait++;
    }
    if (known[lo][hi][wait] > 0) return known[lo][hi][wait];
    int top = (wait + 1) * (wait + 1) + best(row, lo, hi - 1, 0, known);   //@ cash
    for (int i = lo; i < hi - 1; i++) {
      if (row.charAt(i) != row.charAt(hi)) continue;
      int front = best(row, lo, i, wait + 1, known);
      top = Math.max(top, front + best(row, i + 1, hi - 1, 0, known));   //@ join
    }
    known[lo][hi][wait] = top;                               //@ known
    return top;
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

struct Waiting {
  const string& row;
  int n;
  vector<int> known;

  int best(int lo, int hi, int wait) {
    if (lo > hi) return 0;
    while (hi > lo && row[hi - 1] == row[hi]) {
      hi--;
      wait++;
    }
    int key = (lo * n + hi) * n + wait;
    if (known[key] > 0) return known[key];
    int top = (wait + 1) * (wait + 1) + best(lo, hi - 1, 0);   //@ cash
    for (int i = lo; i < hi - 1; i++) {
      if (row[i] != row[hi]) continue;
      top = max(top, best(lo, i, wait + 1) + best(i + 1, hi - 1, 0));   //@ join
    }
    known[key] = top;                                        //@ known
    return top;
  }
};

int mostPoints(const string& row) {
  int n = row.size();
  Waiting all{row, n, vector<int>(n * n * n, 0)};
  return all.best(0, n - 1, 0);                              //@ end
}
`,
      },
    },
    {
      id: 'who-leaves-with-the-first',
      name: 'Ask who leaves together with the first one',
      time: 'O(n · c³ + n² · c)', space: 'O(n²)', growth: false,
      cost: 'c is the number of marbles of the commonest colour. For each first marble all pairs of equal ones and all sizes of the team are tried. If 100 marbles have one colour, that is about 100⁴ / 24, some 4 million steps. Only one table of n · n numbers stays.',
      idea: [
        'The first marble of a stretch leaves in some move with a team of its colour: alone, or with some of the equal ones behind it. What lies between two neighbours of the team must be gone before, and each such gap is a smaller stretch.',
        'Go through the places from the last to the first. For each equal marble behind the place note: if it is the last of a team of `k`, what do the gaps bring together at most? All gaps lie further back, so their numbers stand in the table already.',
        'The team itself gives `k * k`, and the marbles behind its last member are again a stretch that is known. The best sum goes into the table.',
      ],
      right: 'The team of the first marble cuts the stretch into gaps and a rest behind the last member. As long as the team lies there, no marbles can touch across it, and when it leaves the gaps are empty. So each gap and the rest are games of their own, and each can be played as well as possible. Every last member and every size of the team is tried with the best gaps.',
      use: 'The way with the smaller table, and without recursion. The same view helps when a row is painted or printed in strokes.',
      views: { row: { type: 'row', label: 'the marbles in the channel' }, team: { type: 'grid', label: 'teams by their last marble' }, most: { type: 'grid', label: 'most points from row to column' } },
      *steps({ row }) {
        const n = row.length, most = upTo(n + 1).map(() => Array(n + 1).fill(0))
        const table = (l, tone = {}) => ({ rows: upTo(n).map((a) => upTo(n).map((b) => (a >= l && b >= a ? most[a][b + 1] : ''))), top: upTo(n), left: upTo(n), tone: { ...tone, gone: upTo(n).flatMap((a) => between(0, a - 1).map((b) => [a, b])) } })
        for (let l = n - 1; l >= 0; l--) {
          const spots = between(l, n - 1).filter((p) => row[p] === row[l]), gaps = [{ 1: { sum: 0, who: [l] } }], done = []
          for (let a = 1; a < spots.length; a++) {
            gaps.push({})
            for (let b = 0; b < a; b++) for (const [k, x] of Object.entries(gaps[b])) { const sum = x.sum + most[spots[b] + 1][spots[a]]; if (sum > (gaps[a][+k + 1]?.sum ?? -1)) gaps[a][+k + 1] = { sum, who: [...x.who, spots[a]] } }
          }
          for (let a = 0; a < spots.length; a++) {
            const [k, x] = Object.entries(gaps[a]).reduce((p, q) => (q[1].sum + q[0] ** 2 > p[1].sum + p[0] ** 2 ? q : p))
            done.push({ k: +k, sum: x.sum, who: x.who, points: x.sum + k ** 2 })
            for (let e = spots[a] + 1; e <= n; e++) most[l][e] = Math.max(most[l][e], done[a].points + most[spots[a] + 1][e])
          }
          const a = done.findIndex((d, i) => d.points + most[spots[i] + 1][n] === most[l][n]), d = done[a], rest = most[spots[a] + 1][n]
          yield { at: ['spots', ...(spots.length > 1 ? ['join'] : []), 'leave', 'rest'], say: `From ${l} on: ${d.k > 1 ? `${spoken(d.who)} leave together, ${d.k ** 2}${d.sum ? ` and ${d.sum} for the gaps` : ''}` : `${row[l]} at ${l} leaves alone, 1`}${spots[a] + 1 < n ? `, then ${rest} for what is behind` : ''}. That makes ${most[l][n]}.`, vars: { l }, row: { cells: [...row], tone: { now: d.who, pair: between(l, n - 1).filter((i) => !d.who.includes(i)), gone: between(0, l - 1) } }, team: { rows: [done.map((x) => x.k), done.map((x) => x.points)], top: spots, left: ['marbles', 'points'], tone: { now: [[0, a], [1, a]] } }, most: table(l, { now: between(l, n - 1).map((b) => [l, b]) }) }
        }
        yield { at: 'end', say: `The first line goes over the whole row: ${most[0][n]} points.`, vars: {}, row: { cells: [...row], tone: { good: upTo(n) } }, team: { rows: [[most[0][n]]], left: ['points'] }, most: table(0, { good: [[0, n - 1]] }) }
        return most[0][n]
      },
      code: {
        python: `
def most_points(row):
    n = len(row)
    most = [[0] * (n + 1) for i in range(n + 2)]
    for l in range(n - 1, -1, -1):
        spots = [p for p in range(l, n) if row[p] == row[l]]   #@ spots
        gaps = [[0, 0]]
        for a in range(1, len(spots)):
            line = [0] * (a + 2)
            for b in range(a):
                gap = most[spots[b] + 1][spots[a]]
                for k in range(1, b + 2):
                    line[k + 1] = max(line[k + 1], gaps[b][k] + gap)   #@ join
            gaps.append(line)
        for a, p in enumerate(spots):
            done = max(gaps[a][k] + k * k for k in range(1, a + 2))   #@ leave
            for e in range(p + 1, n + 1):
                most[l][e] = max(most[l][e], done + most[p + 1][e])   #@ rest
    return most[0][n]                                        #@ end
`,
        js: `
function mostPoints(row) {
  const n = row.length;
  const most = Array.from({ length: n + 2 }, () => new Array(n + 1).fill(0));
  for (let l = n - 1; l >= 0; l--) {
    const spots = [];
    for (let p = l; p < n; p++) if (row[p] === row[l]) spots.push(p);   //@ spots
    const gaps = spots.map((p, a) => new Array(a + 2).fill(0));
    for (let a = 1; a < spots.length; a++) {
      for (let b = 0; b < a; b++) {
        const gap = most[spots[b] + 1][spots[a]];
        for (let k = 1; k <= b + 1; k++) {
          gaps[a][k + 1] = Math.max(gaps[a][k + 1], gaps[b][k] + gap);   //@ join
        }
      }
    }
    spots.forEach((p, a) => {
      let done = 0;
      for (let k = 1; k <= a + 1; k++) done = Math.max(done, gaps[a][k] + k * k);   //@ leave
      for (let e = p + 1; e <= n; e++) {
        most[l][e] = Math.max(most[l][e], done + most[p + 1][e]);   //@ rest
      }
    });
  }
  return most[0][n];                                         //@ end
}
`,
        java: `
class Solution {
  static int mostPoints(String row) {
    int n = row.length();
    int[][] most = new int[n + 2][n + 1];
    for (int l = n - 1; l >= 0; l--) {
      int[] spots = new int[n];
      int count = 0;
      for (int p = l; p < n; p++) if (row.charAt(p) == row.charAt(l)) spots[count++] = p;   //@ spots
      int[][] gaps = new int[count][count + 2];
      for (int a = 1; a < count; a++) {
        for (int b = 0; b < a; b++) {
          int gap = most[spots[b] + 1][spots[a]];
          for (int k = 1; k <= b + 1; k++) {
            gaps[a][k + 1] = Math.max(gaps[a][k + 1], gaps[b][k] + gap);   //@ join
          }
        }
      }
      for (int a = 0; a < count; a++) {
        int p = spots[a], done = 0;
        for (int k = 1; k <= a + 1; k++) done = Math.max(done, gaps[a][k] + k * k);   //@ leave
        for (int e = p + 1; e <= n; e++) {
          most[l][e] = Math.max(most[l][e], done + most[p + 1][e]);   //@ rest
        }
      }
    }
    return most[0][n];                                       //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

int mostPoints(const string& row) {
  int n = row.size();
  vector<vector<int>> most(n + 2, vector<int>(n + 1, 0));
  for (int l = n - 1; l >= 0; l--) {
    vector<int> spots;
    for (int p = l; p < n; p++) if (row[p] == row[l]) spots.push_back(p);   //@ spots
    int count = spots.size();
    vector<vector<int>> gaps(count, vector<int>(count + 2, 0));
    for (int a = 1; a < count; a++) {
      for (int b = 0; b < a; b++) {
        int gap = most[spots[b] + 1][spots[a]];
        for (int k = 1; k <= b + 1; k++) {
          gaps[a][k + 1] = max(gaps[a][k + 1], gaps[b][k] + gap);   //@ join
        }
      }
    }
    for (int a = 0; a < count; a++) {
      int p = spots[a], done = 0;
      for (int k = 1; k <= a + 1; k++) done = max(done, gaps[a][k] + k * k);   //@ leave
      for (int e = p + 1; e <= n; e++) {
        most[l][e] = max(most[l][e], done + most[p + 1][e]);   //@ rest
      }
    }
  }
  return most[0][n];                                         //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the longest group first',
      js: `
function mostPoints(row) {
  let sum = 0;
  while (row !== '') {
    let at = 0, long = 0;
    for (let i = 0, j = 0; i < row.length; i = j) {
      while (j < row.length && row[j] === row[i]) j++;
      if (j - i > long) { long = j - i; at = i; }
    }
    sum += long * long;
    row = row.slice(0, at) + row.slice(at + long);
  }
  return sum;
}
`,
    },
    {
      name: 'Clears the shortest groups first',
      js: `
function mostPoints(row) {
  let sum = 0;
  while (row !== '') {
    let at = 0, short = 1000;
    for (let i = 0, j = 0; i < row.length; i = j) {
      while (j < row.length && row[j] === row[i]) j++;
      if (j - i < short) { short = j - i; at = i; }
    }
    sum += short * short;
    row = row.slice(0, at) + row.slice(at + short);
  }
  return sum;
}
`,
    },
    {
      name: 'Solves stretches without knowing who waits',
      js: `
function mostPoints(row) {
  const known = new Map([['', 0]]);
  function best(part) {
    if (known.has(part)) return known.get(part);
    const pieces = part.split(part[0]);
    let top = (pieces.length - 1) ** 2;
    for (const piece of pieces) top += best(piece);
    for (let i = 1; i < part.length; i++) top = Math.max(top, best(part.slice(0, i)) + best(part.slice(i)));
    known.set(part, top);
    return top;
  }
  return best(row);
}
`,
    },
    {
      name: 'Waits as long as another one may come',
      js: `
function mostPoints(row) {
  const known = new Map();
  function best(lo, hi, wait) {
    if (lo > hi) return 0;
    const key = lo + ' ' + hi + ' ' + wait;
    if (known.has(key)) return known.get(key);
    let top = -1;
    for (let i = lo; i < hi; i++) if (row[i] === row[hi]) top = Math.max(top, best(lo, i, wait + 1) + best(i + 1, hi - 1, 0));
    if (top < 0) top = (wait + 1) ** 2 + best(lo, hi - 1, 0);
    known.set(key, top);
    return top;
  }
  return best(0, row.length - 1, 0);
}
`,
    },
    {
      name: 'Counts the groups as they lie there',
      js: `
function mostPoints(row) {
  let sum = 0;
  for (let i = 0, j = 0; i < row.length; i = j) {
    while (j < row.length && row[j] === row[i]) j++;
    sum += (j - i) ** 2;
  }
  return sum;
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking the longest group first', text: 'Long groups look like the best move. But a square grows fast, so it is often better to clear a few single ones first and let two groups meet.', wrong: 'Takes the longest group first', shows: { row: 'uooeoo' } },
    { title: 'Using only the two ends of a stretch', text: 'For many questions about a row the best for each stretch is enough. Here a marble in the stretch may leave with one outside of it, and the table has no place for that. The third index is this place.', wrong: 'Solves stretches without knowing who waits', shows: { row: 'tvvvtvt' } },
    { title: 'Always waiting for the next one', text: 'To bring two equal ones together, all between them have to go first. Sometimes those would be worth more if one of the two left early. Both choices have to be compared.', wrong: 'Waits as long as another one may come', shows: { row: 'sisssi' } },
    { title: 'Forgetting that the rest rolls together', text: 'The groups at the beginning are not the groups of the whole game. After each move new neighbours touch, and they may have the same colour.', wrong: 'Counts the groups as they lie there', shows: { row: 'jnnj' } },
  ],
  questions: [
    { q: 'Why is it never better to take only a part of a group?', a: 'One move with `a + b` marbles gives `(a + b)²`, which is more than `a² + b²`. A part could only gain if more of its colour came later, but then the whole group could wait for them as well.' },
    { q: 'What if k marbles are not worth k times k points?', a: 'Then only the line with the square changes, as long as a large group is worth at least as much as its parts. If small groups were better, parts of a group would have to be allowed as moves too.' },
    { q: 'Why are two indexes enough when neighbouring piles are merged?', a: 'There a stretch always ends as one pile, and what it costs does not depend on the piles outside. Here marbles of a stretch can score together with marbles outside of it.' },
    { q: 'How do you get the moves and not only the points?', a: 'Note for each question which choice was the best. Then walk from the whole row down: at a join first play the gap, then go on with the stretch in front, and at a cash in take the group out.' },
    { q: 'Could the third index be left out by joining equal neighbours first?', a: 'No. Joining them makes the row shorter, which saves time. But marbles that lie apart can still meet later, and their number is needed then.' },
  ],
  related: ['order-of-taking-out-for-the-most-points', 'fewest-strokes-to-paint-a-row'],
}
