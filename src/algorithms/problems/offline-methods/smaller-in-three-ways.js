const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const words = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : String(list[0]))
const name = (i) => 'VWXYZ'[i]
const small = (n) => ['none', 'one', 'two', 'three', 'four'][n] ?? String(n)
const nth = (n) => `${n}${['st', 'nd', 'rd'][n - 1] ?? 'th'}`
const inOrder = (n) => (n === 1 ? '1 pair is' : `${n} pairs are`)
const SPORT = ['swimming', 'cycling', 'running'], TWO = [[0, 1], [1, 2], [0, 2]]
const LABELS = { places: 'the place of each athlete', ahead: 'who of the two is ahead' }
const allPairs = (n) => range(0, n).flatMap((i) => range(i + 1, n).map((j) => [i, j]))
// The three rankings, one column for each athlete; the tones name athletes, not columns
function sheet({ swim, bike, run }, order, tone = {}) {
  const cells = Object.entries(tone).map(([t, list]) => [t, list.map(([r, i]) => [r, order.indexOf(i)])])
  return { rows: [swim, bike, run].map((list) => order.map((i) => list[i])), top: order.map(name), left: ['swim', 'bike', 'run'], tone: Object.fromEntries(cells) }
}
const all = (list) => list.flatMap((i) => [[0, i], [1, i], [2, i]])

export default {
  rank: 785,
  title: 'Smaller in all three ways',
  known: ['CDQ divide and conquer', 'inversion counting'],
  also: ['3d partial order', 'three-dimensional dominance', 'dominance pairs', 'triples smaller in every coordinate'],
  level: 'very hard',
  sections: ['sorting'],
  tags: ['divide and conquer', 'counting', 'sorting', 'fenwick tree'],
  topics: ['divide-conquer', 'sorting', 'fenwick-trees'],
  about: 'Everybody has a place in three rankings. In how many pairs is one of the two ahead in every single ranking?',

  task: [
    'A triathlon has three parts: swimming, cycling and running. Afterwards there is a ranking for each part. `swim[i]`, `bike[i]` and `run[i]` are the places of athlete `i`. Place 1 is the best, and no two athletes share a place.',
    'Take any two athletes. If one of them is ahead of the other in **all three** rankings, that is a clear win. If each of them is ahead somewhere, it is none.',
    'Return how many of all pairs of athletes are clear wins.',
  ],
  call: {
    name: 'clearWins',
    takes: {
      swim: { type: 'int[]', label: 'Places in swimming', min: 1, max: 50000, least: 1, upTo: 50000, most: 5 },
      bike: { type: 'int[]', label: 'Places in cycling', min: 1, max: 50000, least: 1, upTo: 50000, most: 5 },
      run: { type: 'int[]', label: 'Places in running', min: 1, max: 50000, least: 1, upTo: 50000, most: 5 },
    },
    gives: 'long',
    valid({ swim, bike, run }) {
      const n = swim.length
      if (bike.length !== n || run.length !== n) return 'All three rankings need the same number of athletes.'
      for (const [part, list] of [['swimming', swim], ['cycling', bike], ['running', run]]) {
        const seen = new Set(list)
        for (let place = 1; place <= n; place++) if (!seen.has(place)) return `Nobody has place ${place} in ${part}. Each place from 1 to ${n} is needed once.`
      }
    },
  },
  examples: [
    { in: { swim: [1, 2, 3, 4, 5], bike: [2, 4, 1, 3, 5], run: [2, 3, 5, 1, 4] }, out: 4, why: 'Call the athletes V, W, X, Y and Z. V is ahead of W and of Z everywhere, W is ahead of Z everywhere, and so is Y. In the other six pairs each of the two is ahead somewhere.' },
    { in: { swim: [3, 1, 2], bike: [3, 1, 2], run: [2, 1, 3] }, out: 2, why: 'The second athlete won every part, so both others were beaten clearly. Between these two it is no clear win: one swam and cycled better, the other one ran better.' },
    { in: { swim: [1, 2, 3], bike: [2, 3, 1], run: [3, 1, 2] }, out: 0, why: 'Everybody is ahead of everybody else somewhere.' },
  ],
  limits: [
    { is: '1 to 50,000 athletes', so: 'They form 1,249,975,000 pairs, and if all three rankings are the same, each of them is a clear win.' },
    { is: 'Each place from 1 to 50,000 once in every ranking', so: 'There are no ties. Of two athletes one is always ahead, in each part.' },
  ],
  hints: [
    'With only two rankings this is an old question: line everybody up by the first one, and count the pairs that are in the right order in the second.',
    'Line the athletes up by swimming and cut the line in the middle. What is already known about somebody from the left half and somebody from the right half?',
    'Look at one pair and compare the rankings two at a time. In how many of the three comparisons do both name the same athlete as the better one? Try it with a clear win and with any other pair.',
  ],
  asks: {
    views: { places: { type: 'grid', label: LABELS.places } },
    *steps(input) {
      const draw = (say, tone = {}, vars = {}) => ({ say, vars, places: sheet(input, range(0, 5), tone) })
      yield draw('Five athletes, called V to Z, and their places in three rankings. The smaller number is better.')
      yield draw('V is ahead of W in swimming, in cycling and in running: 1 and 2, 2 and 4, 2 and 3. That is a clear win.', { good: all([0]), pair: all([1]) })
      yield draw('V is also ahead of X twice, but X was better on the bike. So this pair does not count.', { pair: [[0, 0], [2, 0]], bad: [[1, 0]], now: [[1, 2]] })
      yield draw('Z is behind V, behind W and behind Y in everything. These are three more clear wins.', { good: all([0, 1, 3]), pair: all([4]) })
      yield draw('Return the number of clear wins among all pairs of athletes. Here it is 1 + 3 = 4.', {}, { answer: 4 })
    },
  },
  cases: [
    { name: 'One athlete', in: { swim: [1], bike: [1], run: [1] } },
    { name: 'Two athletes, a clear win', in: { swim: [2, 1], bike: [2, 1], run: [2, 1] } },
    { name: 'Two athletes, one part against two', in: { swim: [1, 2], bike: [1, 2], run: [2, 1] } },
    { name: 'The same ranking three times', in: { swim: [1, 2, 3, 4], bike: [1, 2, 3, 4], run: [1, 2, 3, 4] } },
    { name: 'The best swimmer runs last', in: { swim: [1, 2, 3, 4, 5], bike: [3, 1, 5, 2, 4], run: [5, 4, 3, 2, 1] } },
    { name: 'Athletes in no order', in: { swim: [4, 2, 5, 1, 3], bike: [5, 1, 4, 2, 3], run: [4, 3, 5, 2, 1] } },
    { name: 'The first athlete is last everywhere', in: { swim: [4, 1, 3, 2], bike: [4, 2, 1, 3], run: [4, 3, 2, 1] } },
    { name: 'Eight athletes', in: { swim: [3, 7, 1, 8, 5, 2, 6, 4], bike: [2, 8, 3, 6, 4, 1, 7, 5], run: [1, 6, 4, 8, 7, 2, 5, 3] } },
  ],
  large: [1000, 50000],
  random(r, size) {
    const n = size ?? r.int(2, 5), places = range(1, n + 1)
    // A ranking that is close to the order of the swimmers, so that there are clear wins
    const near = (list) => { const key = list.map((x) => x + r.int(0, Math.ceil(n * 0.6))), order = range(0, n).sort((a, b) => key[a] - key[b] || a - b), out = Array(n); order.forEach((i, p) => { out[i] = p + 1 }); return out }
    const swim = r.shuffle(places)
    return { swim, bike: near(swim), run: r.chance(0.6) ? near(swim) : r.shuffle(places) }
  },
  // Nearly every pair is a clear win: only neighbours change places in running
  worst: (n) => { const swim = range(0, n).map((i) => i + 1); return { swim, bike: swim, run: swim.map((p) => (p % 2 ? Math.min(n, p + 1) : p - 1)) } },

  approaches: [
    {
      id: 'every-pair',
      name: 'Compare every pair',
      time: 'O(n²)', space: 'O(1)',
      cost: 'n athletes make n · (n − 1) / 2 pairs, and each pair takes three comparisons. With 50,000 athletes that is 1.25 billion pairs.',
      idea: 'Take every pair once and look who of the two is ahead in swimming. If the same one is also ahead in cycling and in running, it is a clear win.',
      right: 'There are no ties, so one of the two is ahead in each part. Only if it is the same one three times, the pair is a clear win. Every pair is looked at exactly once, so none is missed and none is counted twice.',
      use: 'For up to some thousand athletes, and to check a faster solution. It also works with four or more rankings without any change of plan.',
      views: { places: { type: 'grid', label: LABELS.places }, ahead: { type: 'grid', label: LABELS.ahead } },
      *steps(input) {
        const lists = [input.swim, input.bike, input.run], n = input.swim.length, pairs = allPairs(n), order = range(0, n)
        const front = pairs.map(([i, j]) => lists.map((l) => (l[i] < l[j] ? i : j))), done = []
        let count = 0
        const draw = (at, say, tone, now) => ({ at, say, vars: { count }, places: sheet(input, order, tone), ahead: { rows: [0, 1, 2].map((r) => (n > 1 ? pairs.map((_, p) => (done.includes(p) ? name(front[p][r]) : null)) : [null])), top: pairs.map(([i, j]) => name(i) + name(j)), left: ['swim', 'bike', 'run'], tone: now ?? { good: done.filter((p) => new Set(front[p]).size === 1).flatMap(all1) } } })
        const all1 = (p) => [[0, p], [1, p], [2, p]]
        yield draw('begin', n > 1 ? `Wanted are the pairs in which the same athlete is ahead three times. ${n} athletes make ${pairs.length === 1 ? 'one pair' : `${pairs.length} pairs`}.` : 'With one athlete there is no pair.')
        for (const [p, [i, j]] of pairs.entries()) {
          const a = front[p].filter((x) => x === i).length, clear = a === 3 || a === 0, best = a === 3 ? i : j, mine = [0, 1, 2].filter((r) => front[p][r] === i), other = [0, 1, 2].filter((r) => front[p][r] === j)
          done.push(p)
          if (clear) count++
          yield draw(clear ? ['pair', 'win'] : 'pair', clear ? `${name(i)} and ${name(j)}: ${name(best)} is ahead in all three. That is a clear win.` : `${name(i)} and ${name(j)}: ${name(i)} is ahead in ${words(mine.map((r) => SPORT[r]))}, ${name(j)} in ${words(other.map((r) => SPORT[r]))}. No clear win.`,
            clear ? { good: all([best]), pair: all([best === i ? j : i]) } : { now: [...mine.map((r) => [r, i]), ...other.map((r) => [r, j])] }, { [clear ? 'good' : 'bad']: all1(p) })
        }
        yield draw('end', n > 1 ? `Of ${pairs.length === 1 ? 'one pair' : `${pairs.length} pairs`} ${count === 0 ? 'none is a clear win' : count === 1 ? 'one is a clear win' : `${count} are clear wins`}. Every pair had to be looked at.` : 'So the answer is 0.')
        return count
      },
      code: {
        python: `
def clear_wins(swim, bike, run):
    count = 0                                    #@ begin
    for i in range(len(swim)):
        for j in range(i):
            first = swim[i] < swim[j]            #@ pair
            if (bike[i] < bike[j]) == first and (run[i] < run[j]) == first:   #@ pair
                count += 1                       #@ win
    return count                                 #@ end
`,
        js: `
function clearWins(swim, bike, run) {
  let count = 0;                                 //@ begin
  for (let i = 0; i < swim.length; i++) {
    for (let j = 0; j < i; j++) {
      const first = swim[i] < swim[j];           //@ pair
      if (bike[i] < bike[j] === first && run[i] < run[j] === first) {   //@ pair
        count++;                                 //@ win
      }
    }
  }
  return count;                                  //@ end
}
`,
        java: `
class Solution {
  static long clearWins(int[] swim, int[] bike, int[] run) {
    long count = 0;                              //@ begin
    for (int i = 0; i < swim.length; i++) {
      for (int j = 0; j < i; j++) {
        boolean first = swim[i] < swim[j];       //@ pair
        if (bike[i] < bike[j] == first && run[i] < run[j] == first) {   //@ pair
          count++;                               //@ win
        }
      }
    }
    return count;                                //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long clearWins(const vector<int>& swim, const vector<int>& bike,
                    const vector<int>& run) {
  long long count = 0;                           //@ begin
  for (size_t i = 0; i < swim.size(); i++) {
    for (size_t j = 0; j < i; j++) {
      bool first = swim[i] < swim[j];            //@ pair
      if ((bike[i] < bike[j]) == first && (run[i] < run[j]) == first) {   //@ pair
        count++;                                 //@ win
      }
    }
  }
  return count;                                  //@ end
}
`,
      },
    },
    {
      id: 'halves-and-marks',
      name: 'Halve the line, then set marks',
      time: 'O(n log² n)', space: 'O(n)',
      cost: 'The line is halved about 16 times for 50,000 athletes. On each level everybody sets a mark or counts marks once, and that takes up to 16 steps.',
      idea: [
        'Settle one ranking after the other. Line the athletes up by swimming and cut the line in the middle: everybody in the left half swam better than everybody in the right half. **So between the halves only cycling and running are left.** Pairs inside a half are counted by halving it again.',
        'Now go through both halves together in the order of cycling. Whoever came before was better on the bike.',
        'An athlete from the left half sets a mark at the place in running. One from the right half counts the marks at smaller places: these are the athletes who are ahead in all three.',
        '`mark` and `marks_before` work on a Fenwick tree. That is a list of partial sums in which setting a mark and counting all marks before a place take at most 16 steps each, not 50,000. How it does that has a page of its own.',
      ],
      right: 'Two athletes are parted by exactly one cut, for in the end everybody stands alone. At this cut the better swimmer is on the left. The mark is there in time only if that athlete was also better on the bike, and it is counted only if its place in running is smaller too. So the pair is counted once if it is a clear win, and never otherwise.',
      use: 'When you want to know for each athlete how many others are clearly better, or when places can be equal. Then the sorting and the comparisons change a little.',
      views: { places: { type: 'grid', label: LABELS.places }, marks: { type: 'grid', label: 'marks at the places in running' } },
      *steps(input) {
        const { swim, bike, run } = input, n = swim.length, line = range(0, n).sort((a, b) => swim[a] - swim[b])
        let count = 0, marked = []
        const draw = (at, say, tone = {}, own = {}) => ({ at, say, vars: { found: count }, places: sheet(input, line, tone), marks: { rows: [range(1, n + 1).map((p) => (marked.some((i) => run[i] === p) ? name(marked.find((i) => run[i] === p)) : null))], top: range(1, n + 1), left: ['mark'], tone: Object.fromEntries(Object.entries(own).map(([t, list]) => [t, list.map((p) => [0, p - 1])])) } })
        yield draw('sort', n > 1 ? 'Wanted are the pairs in which the same athlete is ahead three times. Line everybody up by swimming and cut the line into halves, down to single athletes.' : 'With one athlete there is no pair.')
        let first = true
        function* solve(from, to) {
          if (to - from < 2) return
          const mid = (from + to) >> 1
          yield* solve(from, mid)
          yield* solve(mid, to)
          const left = line.slice(from, mid), right = line.slice(mid, to), before = count
          const halves = (sport = [0]) => ({ pair: left.flatMap((i) => sport.map((r) => [r, i])), now: right.flatMap((i) => sport.map((r) => [r, i])), gone: all(line.filter((i) => !left.includes(i) && !right.includes(i))) })
          yield draw('halves', `${first ? 'Begin with the smallest halves. ' : ''}${words(left.map(name))} against ${words(right.map(name))}: ${left.length === 1 && right.length === 1 ? `${name(left[0])} swam better.` : 'everybody on the left swam better than everybody on the right.'} ${first ? 'Only cycling and running are left to compare.' : 'So swimming is settled.'}`, halves())
          const merged = [...left, ...right].sort((a, b) => bike[a] - bike[b])
          merged.forEach((i, k) => { line[from + k] = i })
          let seen = 0
          for (const b of right) {
            const fresh = left.slice(seen).filter((i) => bike[i] < bike[b])
            seen += fresh.length
            marked = left.slice(0, seen)
            const better = marked.filter((i) => run[i] < run[b])
            count += better.length
            const tone = halves([1]), one = marked.length === 1, places = marked.map((i) => run[i])
            yield draw(fresh.length ? ['mark', 'count'] : 'count', !marked.length ? `Nobody from the left half was better on the bike than ${name(b)}, so there is no mark yet. Nothing to add.`
              : `${words(marked.map(name))} ${one ? 'was' : 'were'} better on the bike than ${name(b)}, so there ${one ? `is a mark at ${name(marked[0])}’s place` : 'are marks at their places'} in running, ${words(places)}. There ${name(b)} came ${nth(run[b])}: ${better.length ? `${small(better.length)} ${better.length === 1 ? 'mark is' : 'marks are'} before that. Add ${better.length}.` : 'no mark is before that.'}`,
              { ...tone, now: [[0, b], [1, b], [2, b]], good: all(better), pair: marked.filter((i) => !better.includes(i)).flatMap((i) => [[0, i], [1, i], [2, i]]) }, { good: better.map((i) => run[i]), now: [run[b]], kept: marked.filter((i) => !better.includes(i)).map((i) => run[i]) })
          }
          const plus = count - before, set = marked.length > 0
          marked = []
          yield draw(set ? 'clear' : [], `Between these halves ${plus === 0 ? 'there is no clear win' : plus === 1 ? 'there is one clear win' : `there are ${plus} clear wins`}. ${!set ? 'No mark was set.' : first ? 'Take the marks away, the next halves set their own.' : 'Take the marks away.'}${first ? ' This group is now in the order of cycling.' : ''}`, { gone: all(line.filter((i) => !left.includes(i) && !right.includes(i))) })
          first = false
        }
        yield* solve(0, n)
        yield draw('end', n > 1 ? `Every pair was parted by one of the cuts, so all clear wins are counted: ${count}.` : 'So the answer is 0.')
        return count
      },
      code: {
        python: `
def clear_wins(swim, bike, run):
    n = len(swim)
    tree = [0] * (n + 1)

    def mark(place, step):
        while place <= n:
            tree[place] += step
            place += place & -place

    def marks_before(place):
        total = 0
        while place > 0:
            total += tree[place]
            place -= place & -place
        return total

    def count(line):
        if len(line) < 2:
            return line, 0
        half = len(line) // 2                    #@ halves
        left, wins_left = count(line[:half])
        right, wins_right = count(line[half:])
        wins, merged, i = wins_left + wins_right, [], 0
        for b in right:
            while i < len(left) and bike[left[i]] < bike[b]:
                mark(run[left[i]], 1)            #@ mark
                merged.append(left[i])
                i += 1
            wins += marks_before(run[b])         #@ count
            merged.append(b)
        for a in left[:i]:
            mark(run[a], -1)                     #@ clear
        return merged + left[i:], wins

    line = sorted(range(n), key=lambda i: swim[i])   #@ sort
    return count(line)[1]                        #@ end
`,
        js: `
function clearWins(swim, bike, run) {
  const n = swim.length, tree = new Array(n + 1).fill(0);

  function mark(place, step) {
    for (; place <= n; place += place & -place) tree[place] += step;
  }
  function marksBefore(place) {
    let total = 0;
    for (; place > 0; place -= place & -place) total += tree[place];
    return total;
  }

  function count(line) {
    if (line.length < 2) return [line, 0];
    const half = line.length >> 1;               //@ halves
    const [left, winsLeft] = count(line.slice(0, half));
    const [right, winsRight] = count(line.slice(half));
    const merged = [];
    let wins = winsLeft + winsRight, i = 0;
    for (const b of right) {
      while (i < left.length && bike[left[i]] < bike[b]) {
        mark(run[left[i]], 1);                   //@ mark
        merged.push(left[i++]);
      }
      wins += marksBefore(run[b]);               //@ count
      merged.push(b);
    }
    for (let a = 0; a < i; a++) mark(run[left[a]], -1);   //@ clear
    return [merged.concat(left.slice(i)), wins];
  }

  const line = swim.map((_, i) => i).sort((a, b) => swim[a] - swim[b]);   //@ sort
  return count(line)[1];                         //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] bike, run, tree;

  static void mark(int place, int step) {
    for (; place < tree.length; place += place & -place) tree[place] += step;
  }

  static int marksBefore(int place) {
    int total = 0;
    for (; place > 0; place -= place & -place) total += tree[place];
    return total;
  }

  static long count(int[] line) {
    if (line.length < 2) return 0;
    int half = line.length / 2, i = 0, k = 0;    //@ halves
    int[] left = Arrays.copyOfRange(line, 0, half);
    int[] right = Arrays.copyOfRange(line, half, line.length);
    long wins = count(left) + count(right);
    for (int b : right) {
      while (i < half && bike[left[i]] < bike[b]) {
        mark(run[left[i]], 1);                   //@ mark
        line[k++] = left[i++];
      }
      wins += marksBefore(run[b]);               //@ count
      line[k++] = b;
    }
    for (int a = 0; a < i; a++) mark(run[left[a]], -1);   //@ clear
    while (i < half) line[k++] = left[i++];
    return wins;
  }

  static long clearWins(int[] swim, int[] bikes, int[] runs) {
    bike = bikes;
    run = runs;
    tree = new int[swim.length + 1];
    int[] line = new int[swim.length];
    for (int i = 0; i < line.length; i++) line[swim[i] - 1] = i;   //@ sort
    return count(line);                          //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

struct Counter {
  const vector<int>&bike, &run;
  vector<int> tree;

  void mark(int place, int step) {
    for (; place < (int)tree.size(); place += place & -place) tree[place] += step;
  }
  int marksBefore(int place) {
    int total = 0;
    for (; place > 0; place -= place & -place) total += tree[place];
    return total;
  }

  long long count(vector<int>& line) {
    if (line.size() < 2) return 0;
    size_t half = line.size() / 2, i = 0, k = 0;   //@ halves
    vector<int> left(line.begin(), line.begin() + half);
    vector<int> right(line.begin() + half, line.end());
    long long wins = count(left) + count(right);
    for (int b : right) {
      while (i < half && bike[left[i]] < bike[b]) {
        mark(run[left[i]], 1);                   //@ mark
        line[k++] = left[i++];
      }
      wins += marksBefore(run[b]);               //@ count
      line[k++] = b;
    }
    for (size_t a = 0; a < i; a++) mark(run[left[a]], -1);   //@ clear
    while (i < half) line[k++] = left[i++];
    return wins;
  }
};

long long clearWins(const vector<int>& swim, const vector<int>& bike,
                    const vector<int>& run) {
  int n = swim.size();
  vector<int> line(n);
  for (int i = 0; i < n; i++) line[swim[i] - 1] = i;   //@ sort
  Counter counter{bike, run, vector<int>(n + 1)};
  return counter.count(line);                    //@ end
}
`,
      },
    },
    {
      id: 'two-rankings-at-a-time',
      name: 'Compare only two rankings at a time',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Three times the same count, and each one is a merge sort: about 16 levels for 50,000 athletes, with one step per athlete on each level.',
      idea: [
        'Look at one pair and compare **two rankings at a time**. If both have the same athlete ahead, that is a tick. In a clear win all rankings agree, which makes 3 ticks. In any other pair one ranking is against the other two, and only these two agree: 1 tick.',
        'So every pair has one tick for certain, and a clear win has two more. Count all ticks, take away one for each pair and halve the rest.',
        '`agree` counts the ticks of two rankings without looking at pairs. It lines the athletes up by the first ranking and reads their places in the second. A tick is then a pair of numbers with the smaller one in front.',
        '`rising` counts these pairs while it sorts the line by merging: each number of the right half adds `i`, the number of smaller ones on the left.',
      ],
      right: 'There are three rankings, but only two athletes who can be ahead. So at least two rankings always agree, and no pair is without a tick. If the third one says the same, all three comparisons agree. If not, both comparisons with it fail. So there are 3 ticks or 1, never 2. All ticks together are the number of pairs plus twice the number of clear wins.',
      use: 'When only the total is wanted and there are no ties. It does not tell who won clearly, and with four rankings the trick is over.',
      views: { places: { type: 'grid', label: LABELS.places }, ticks: { type: 'grid', label: '✓ = both rankings have the same one ahead' } },
      *steps(input) {
        const lists = [input.swim, input.bike, input.run], n = lists[0].length, pairs = allPairs(n), P = pairs.length
        const tick = TWO.map(([a, b]) => pairs.map(([i, j]) => lists[a][i] < lists[a][j] === lists[b][i] < lists[b][j])), sum = tick.map((row) => row.filter(Boolean).length), total = sum[0] + sum[1] + sum[2], count = (total - P) / 2
        let line = range(0, n), shown = []
        const col = (p) => [[0, p], [1, p], [2, p]], clear = range(0, P).filter((p) => tick.every((row) => row[p])), other = range(0, P).filter((p) => !clear.includes(p))
        const draw = (at, say, { vars = {}, tone = {}, own = {} } = {}) => ({ at, say, vars, places: sheet(input, line, tone), ticks: { rows: tick.map((row) => (n > 1 ? row.map((x, p) => (x && shown.includes(p) ? '✓' : null)) : [null])), top: pairs.map(([i, j]) => name(i) + name(j)), left: ['S+B', 'B+R', 'S+R'], tone: own } })
        if (n > 1) {
          yield draw([], 'Wanted are the pairs in which the same athlete is ahead three times. Compare only two rankings at a time: swim and bike, bike and run, swim and run.')
          if (clear.length) {
            const [i, j] = pairs[clear[0]], best = lists[0][i] < lists[0][j] ? i : j
            shown = [clear[0]]
            yield draw([], `${name(i)} and ${name(j)}: ${name(best)} is ahead in all three rankings. So any two of them agree, and this pair gets 3 ticks.`, { tone: { good: all([best]), pair: all([best === i ? j : i]) }, own: { good: col(clear[0]) } })
          }
          if (other.length) {
            const [i, j] = pairs[other[0]], front = lists.map((l) => (l[i] < l[j] ? i : j)), odd = [0, 1, 2].find((r) => front.filter((x) => x === front[r]).length === 1), two = [0, 1, 2].filter((r) => r !== odd)
            shown = [...shown, other[0]]
            yield draw([], `${name(i)} and ${name(j)}: in ${words(two.map((r) => SPORT[r]))} ${name(front[two[0]])} is ahead, in ${SPORT[odd]} ${name(front[odd])}. Only the first two agree, so there is 1 tick.`, { tone: { pair: two.map((r) => [r, front[r]]), bad: [[odd, front[odd]]] }, own: { now: col(other[0]) } })
          }
          shown = range(0, P)
          yield draw([], `${P === 1 ? 'Any other pair would also have' : 'So it is with all pairs:'} 3 ticks or 1. Two of three rankings always agree, as only two athletes can be ahead. If the third says the same, all agree.`, { own: { good: clear.flatMap(col) } })
          yield draw([], `The table has ${total} ${total === 1 ? 'tick' : 'ticks'}. Take away one for each pair, ${P} in all: ${total - P} ${total - P === 1 ? 'is' : 'are'} left. A clear win has 2 of them, any other pair none. That makes ${total - P} / 2 = ${count}.`, { own: { good: clear.flatMap(col) } })
        }
        for (const [k, [a, b]] of TWO.entries()) {
          line = range(0, n).sort((i, j) => lists[a][i] - lists[a][j])
          const read = line.map((i) => lists[b][i]), row = range(0, P).map((p) => [k, p]), vars = { 'ticks so far': sum.slice(0, k + 1).reduce((x, y) => x + y) }, was = { 'ticks so far': sum.slice(0, k).reduce((x, y) => x + y, 0) }
          if (n < 2) { if (!k) yield draw(['line', 'single'], 'With one athlete there is no pair, so there are no ticks.', { vars }); continue }
          if (k) {
            yield draw(['line', 'inside', 'add'], `Line up by ${SPORT[a]}, read the places in ${SPORT[b]}: ${words(read)}. ${sum[k] === 0 ? 'No pair has' : inOrder(sum[k]).replace(/ is$/, ' has').replace(/ are$/, ' have')} the smaller number in front, so row ${['S+B', 'B+R', 'S+R'][k]} has ${sum[k] === 1 ? '1 tick' : `${sum[k]} ticks`}.`, { vars, tone: { pair: line.map((i) => [a, i]), now: line.map((i) => [b, i]) }, own: { now: row } })
            continue
          }
          yield draw([], 'But to fill this table, every pair has to be looked at again. Only the sum of the ticks is needed, and that can be counted row by row.', { own: { now: row } })
          yield draw('line', `Row S+B: line up by swimming and read the places in cycling: ${words(read)}. For two athletes there is a tick if the smaller number is in front.`, { vars: was, tone: { pair: line.map((i) => [a, i]), now: line.map((i) => [b, i]) }, own: { now: row } })
          const half = n >> 1, rise = (list) => allPairs(list.length).filter(([i, j]) => list[i] < list[j]).length, left = line.slice(0, half), right = line.slice(half), x = rise(read.slice(0, half)), y = rise(read.slice(half))
          for (const part of [left, right]) part.sort((i, j) => lists[b][i] - lists[b][j])
          line = [...left, ...right]
          const cut = { pair: left.map((i) => [b, i]), now: right.map((i) => [b, i]) }, reads = (part) => part.map((i) => lists[b][i]).join(' ')
          yield draw('inside', `Cut the line in the middle${n < 4 ? '' : ' and count each half in the same way'}. On the left ${x === 0 ? 'no pair is' : inOrder(x)} in the right order, on the right ${x === 0 && y === 0 ? 'none either' : y === 0 ? 'none' : y}. Now both halves are sorted.`, { vars: was, tone: cut, own: { now: row } })
          const adds = right.map((i) => left.filter((j) => lists[b][j] < lists[b][i]).length), over = adds.reduce((s, z) => s + z, 0)
          yield draw(['smaller', 'add'], `Across the cut, ${reads(left)} | ${reads(right)}: ${words(right.map((i, m) => `the ${lists[b][i]} has ${small(adds[m])}`))} of the left numbers below it: ${over}. With ${x} and ${y} from the halves that is ${sum[0]} ${sum[0] === 1 ? 'tick' : 'ticks'}.`, { vars, tone: cut, own: { now: row } })
        }
        line = range(0, n)
        yield draw('end', n > 1 ? `${sum.join(' + ')} = ${total} ticks, and ${P === 1 ? 'one pair' : `${P} pairs`}. (${total} − ${P}) / 2 = ${count}. No pair was looked at, and never all three rankings at once.` : 'So the answer is 0.', { vars: { ticks: total }, own: { good: clear.flatMap(col) } })
        return count
      },
      code: {
        python: `
def rising(places):
    if len(places) < 2:
        return 0                                 #@ single
    half = len(places) // 2
    left, right = places[:half], places[half:]
    pairs = rising(left) + rising(right)         #@ inside
    merged, i = [], 0
    for place in right:
        while i < len(left) and left[i] < place:   #@ smaller
            merged.append(left[i])
            i += 1
        pairs += i                               #@ add
        merged.append(place)
    places[:] = merged + left[i:]
    return pairs

def agree(one, other):
    line = [0] * len(one)
    for place, second in zip(one, other):
        line[place - 1] = second                 #@ line
    return rising(line)

def clear_wins(swim, bike, run):
    n = len(swim)
    ticks = agree(swim, bike) + agree(bike, run) + agree(swim, run)
    return (ticks - n * (n - 1) // 2) // 2       #@ end
`,
        js: `
function rising(places) {
  if (places.length < 2) return 0;               //@ single
  const half = places.length >> 1;
  const left = places.slice(0, half), right = places.slice(half);
  let pairs = rising(left) + rising(right);      //@ inside
  let i = 0, k = 0;
  for (const place of right) {
    while (i < half && left[i] < place) places[k++] = left[i++];   //@ smaller
    pairs += i;                                  //@ add
    places[k++] = place;
  }
  while (i < half) places[k++] = left[i++];
  return pairs;
}

function agree(one, other) {
  const line = new Array(one.length).fill(0);
  one.forEach((place, i) => { line[place - 1] = other[i]; });   //@ line
  return rising(line);
}

function clearWins(swim, bike, run) {
  const n = swim.length;
  const ticks = agree(swim, bike) + agree(bike, run) + agree(swim, run);
  return (ticks - (n * (n - 1)) / 2) / 2;        //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long rising(int[] places) {
    if (places.length < 2) return 0;             //@ single
    int half = places.length / 2, i = 0, k = 0;
    int[] left = Arrays.copyOfRange(places, 0, half);
    int[] right = Arrays.copyOfRange(places, half, places.length);
    long pairs = rising(left) + rising(right);   //@ inside
    for (int place : right) {
      while (i < half && left[i] < place) places[k++] = left[i++];   //@ smaller
      pairs += i;                                //@ add
      places[k++] = place;
    }
    while (i < half) places[k++] = left[i++];
    return pairs;
  }

  static long agree(int[] one, int[] other) {
    int[] line = new int[one.length];
    for (int i = 0; i < one.length; i++) line[one[i] - 1] = other[i];   //@ line
    return rising(line);
  }

  static long clearWins(int[] swim, int[] bike, int[] run) {
    long n = swim.length;
    long ticks = agree(swim, bike) + agree(bike, run) + agree(swim, run);
    return (ticks - n * (n - 1) / 2) / 2;        //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long rising(vector<int>& places) {
  if (places.size() < 2) return 0;               //@ single
  size_t half = places.size() / 2, i = 0, k = 0;
  vector<int> left(places.begin(), places.begin() + half);
  vector<int> right(places.begin() + half, places.end());
  long long pairs = rising(left) + rising(right);   //@ inside
  for (int place : right) {
    while (i < half && left[i] < place) places[k++] = left[i++];   //@ smaller
    pairs += i;                                  //@ add
    places[k++] = place;
  }
  while (i < half) places[k++] = left[i++];
  return pairs;
}

long long agree(const vector<int>& one, const vector<int>& other) {
  vector<int> line(one.size());
  for (size_t i = 0; i < one.size(); i++) line[one[i] - 1] = other[i];   //@ line
  return rising(line);
}

long long clearWins(const vector<int>& swim, const vector<int>& bike,
                    const vector<int>& run) {
  long long n = swim.size();
  long long ticks = agree(swim, bike) + agree(bike, run) + agree(swim, run);
  return (ticks - n * (n - 1) / 2) / 2;          //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Leaves the running out',
      js: `
function clearWins(swim, bike, run) {
  let count = 0;
  for (let i = 0; i < swim.length; i++) for (let j = 0; j < i; j++) if (swim[i] < swim[j] === bike[i] < bike[j]) count++;
  return count;
}
`,
    },
    {
      name: 'Forgets the one tick that every pair has',
      js: `
function clearWins(swim, bike, run) {
  let ticks = 0;
  const same = (a, b, i, j) => (a[i] < a[j] === b[i] < b[j] ? 1 : 0);
  for (let i = 0; i < swim.length; i++) for (let j = 0; j < i; j++) ticks += same(swim, bike, i, j) + same(bike, run, i, j) + same(swim, run, i, j);
  return Math.floor(ticks / 3);
}
`,
    },
    {
      name: 'Takes the athletes for lined up by swimming',
      js: `
function clearWins(swim, bike, run) {
  let count = 0;
  for (let i = 0; i < swim.length; i++) for (let j = i + 1; j < swim.length; j++) if (bike[i] < bike[j] && run[i] < run[j]) count++;
  return count;
}
`,
    },
    {
      name: 'Counts only who is ahead of everybody else',
      js: `
function clearWins(swim, bike, run) {
  const n = swim.length;
  let count = 0;
  for (let i = 0; i < n; i++) { let beats = 0; for (let j = 0; j < n; j++) if (swim[i] < swim[j] && bike[i] < bike[j] && run[i] < run[j]) beats++; if (beats === n - 1) count += beats; }
  return count;
}
`,
    },
  ],
  mistakes: [
    { title: 'Stopping after two rankings', text: 'Ahead in swimming and cycling is not yet a clear win. In the input below the second athlete runs better, and the answer is 0.', wrong: 'Leaves the running out', shows: { swim: [1, 2], bike: [1, 2], run: [2, 1] } },
    { title: 'Dividing the ticks by three', text: 'A clear win has 3 ticks, but the other pairs are not without: each of them has one. In the input below there are three such pairs, and 3 / 3 would be one win too many. First take away one tick for each pair, then halve.', wrong: 'Forgets the one tick that every pair has', shows: { swim: [1, 2, 3], bike: [2, 3, 1], run: [3, 1, 2] } },
    { title: 'Trusting the order of the list', text: 'The athletes come in any order. Whoever is named first was not always the better swimmer. Line them up by one ranking before you count.', wrong: 'Takes the athletes for lined up by swimming', shows: { swim: [2, 1], bike: [2, 1], run: [2, 1] } },
    { title: 'Looking for winners only', text: 'An athlete can win clearly against one and lose clearly against another. Every pair counts, not only those with the best of all.', wrong: 'Counts only who is ahead of everybody else', shows: { swim: [1, 2, 3], bike: [2, 1, 3], run: [1, 2, 3] } },
    { title: 'Adding the ticks in 32 bits', text: 'With 50,000 athletes there can be 3,749,925,000 ticks. The answer itself would still fit into 32 bits, but the sum on the way to it does not. Use 64 bits for the ticks.' },
  ],
  questions: [
    { q: 'Why is there never a pair with two ticks?', a: 'Two ticks would mean that swim and bike agree, and bike and run agree, but swim and run do not. If two rankings both agree with the one for cycling, they also agree with each other. So the third tick comes by itself.' },
    { q: 'What if I want the number for each single athlete?', a: 'Then the ticks do not help, for they only give a total. Take the halves with the marks: what an athlete from the right half counts is the number of better ones from the left half. Add it up for each athlete over all cuts.' },
    { q: 'What if athletes can share a place?', a: 'The ticks fail then, because in some pairs nobody is ahead. The way with the halves still works. If a shared place is no win, sort equal swimmers by cycling from the last to the first. Then nobody on the left who swam equally well was better on the bike.' },
    { q: 'Could a tree do it without the halves?', a: 'Yes. Go through the athletes in the order of swimming and keep a Fenwick tree over the places in cycling, in which each cell is a small Fenwick tree over the places in running. It takes about as many steps, but more room and more code.' },
    { q: 'What about four rankings?', a: 'There a pair without a clear win has 3 ticks, or only 2 if it stands two against two. So the sum of the ticks no longer tells how many wins there are. Halving works again: settle the first ranking by a cut, and within it the second one by another cut. Each further ranking costs one more factor log n.' },
  ],
  related: ['count-the-inversions', 'build-a-fenwick-tree', 'merge-sort', 'count-rising-triples'],
}
