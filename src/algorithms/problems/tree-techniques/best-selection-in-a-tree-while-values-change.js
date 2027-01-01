const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const said = (list) => (list.length < 2 ? `${list[0]}` : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
const catchOf = (x) => `${x.toLocaleString('en-US')} fish`
// The river system with spot 0 on top and small notes below the spots
function river(below, label) {
  const kids = below.map(() => [])
  below.forEach((p, i) => kids[p]?.push(i))
  return (notes, tone = {}) => ({ cells: range(0, below.length), kids, root: 0, notes: notes.map(String), tone })
}
// Strings: from every spot on to the inflow with the most spots behind it
function stringsOf(below) {
  const n = below.length, size = Array(n).fill(1), heavy = Array(n).fill(-1), rows = {}, head = []
  for (let i = n - 1; i > 0; i--) { const p = below[i]; size[p] += size[i]; if (heavy[p] < 0 || size[i] > size[heavy[p]]) heavy[p] = i }
  for (let v = 0; v < n; v++) if (!v || heavy[below[v]] !== v) { rows[v] = []; for (let w = v; w >= 0; w = heavy[w]) { rows[v].push(w); head[w] = v } }
  return { rows, head }
}
const PAIR = { type: 'tree', label: 'below: catch without it / with it' }
const inflows = (r, n, on, most, changes, where = () => r.int(0, n - 1)) => ({
  below: range(0, n).map((i) => (i ? on(i) : -1)), fish: range(0, n).map(() => r.int(0, most)), changes: range(0, changes).map(() => [where(), r.int(0, most)]),
})

export default {
  rank: 14028,
  title: 'Best selection in a tree while values change',
  known: ['heavy-light decomposition', 'dynamic programming with updates'],
  also: ['maximum weight independent set on a tree with updates', 'dynamic dp', 'max plus matrices on heavy paths'],
  level: 'very hard',
  sections: ['range-queries', 'dp-advanced'],
  parts: { 'tree-techniques': 'changing-trees' },
  tags: ['tree', 'heavy paths', 'segment tree', 'dynamic programming', 'matrix'],
  topics: ['trees', 'segment-trees'],
  about: 'Two neighbouring fishing spots are never used on the same day. Find the largest catch on a river system again after every new count.',

  task: [
    'The fishing spots of a river system are numbered from 0. Spot 0 lies at the mouth. From every other spot `i` the water flows on to spot `below[i]`, which has a smaller number. For spot 0 the list says -1.',
    'At spot `i` you can catch `fish[i]` fish a day. But fishing at one spot scares away the fish at the next spots up and down the river. So two spots that follow each other are never used on the same day.',
    'The numbers keep changing. Each entry `[spot, now]` of `changes` says that from then on `now` fish can be caught at this spot. Return for each change the largest catch of a day right after it.',
  ],
  call: {
    name: 'bestCatches',
    takes: {
      below: { type: 'int[]', label: 'Water flows on to spot', min: -1, max: 49999, least: 1, upTo: 50000, most: 8 },
      fish: { type: 'int[]', label: 'Fish at the spot', min: 0, max: 10000, least: 1, upTo: 50000, most: 8 },
      changes: { type: 'int[][]', label: 'Changes: spot, fish now', min: 0, max: 49999, least: 1, upTo: 50000, most: 4 },
    },
    gives: 'int[]',
    valid({ below, fish, changes }) {
      const n = below.length
      if (below[0] !== -1) return 'Spot 0 lies at the mouth, so its entry is -1.'
      const odd = below.findIndex((p, i) => i && (p < 0 || p >= i))
      if (odd > 0) return `From spot ${odd} the water has to flow to a spot with a smaller number, 0 to ${odd - 1}.`
      if (fish.length !== n) return `There are ${n} spots, so ${n} numbers of fish are needed.`
      if (changes.some((c) => c.length !== 2)) return 'Each change needs two numbers: the spot and the fish there now.'
      if (changes.some(([v]) => v >= n)) return `Changes: the last spot is number ${n - 1}.`
      return changes.some(([, x]) => x > 10000) ? 'Changes: at most 10,000 fish are caught at one spot.' : undefined
    },
  },
  examples: [
    { in: { below: [-1, 0, 0, 1, 1, 3, 2, 2], fish: [2, 8, 9, 1, 9, 5, 4, 8], changes: [[4, 4], [7, 0], [5, 3]] }, out: [25, 22, 20], why: 'After the first change the spots 1, 5, 6 and 7 are best, with 8 + 5 + 4 + 8 = 25. When spot 7 has no fish left, spot 2 is better than 6 and 7: 8 + 5 + 9 = 22. At last spot 5 loses two fish.' },
    { in: { below: [-1, 0, 1, 2, 3], fish: [4, 6, 3, 5, 2], changes: [[4, 9], [2, 0]] }, out: [16, 15], why: 'One long river. With 9 fish at its upper end the spots 0, 2 and 4 are best, 4 + 3 + 9. When spot 2 is empty, 1 and 4 are better, 6 + 9. So it need not be every second spot.' },
    { in: { below: [-1, 0, 0, 0], fish: [8, 2, 3, 1], changes: [[3, 5], [0, 11]] }, out: [10, 11], why: 'Either the mouth alone or the three spots above it. First they win with 2 + 3 + 5, then the mouth with 11.' },
  ],
  limits: [
    { is: '1 to 50,000 spots, 1 to 50,000 changes', so: 'Spots times changes makes 2.5 billion. Neither a new calculation for each change nor a walk down a long river fits into the time.' },
    { is: '0 to 10,000 fish at each spot', so: 'All spots together have at most 500 million fish. That fits into 32 bits.' },
  ],
  hints: [
    'Without changes two numbers for each spot are enough: the best catch there and upstream with this spot, and without it. Which spots get new numbers after a change?',
    'Only the spots on the way down to the mouth change. That is quick on a bushy river system and slow on one long river. How do you get past a long stretch in a few steps?',
    'Cut the system into long strings. For a stretch of a string keep four numbers: its best catch if both ends may be used, only the lower, only the upper, or neither of them. How do you join two stretches that follow each other?',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'below each spot: its fish' } },
    *steps({ below, fish }) {
      const draw = river(below), after = fish.map((x, i) => ({ 4: 4 }[i] ?? x)), later = after.map((x, i) => ({ 7: 0 }[i] ?? x)), last = later.map((x, i) => ({ 5: 3 }[i] ?? x))
      yield { say: 'Eight fishing spots. The water flows up in this picture, to the mouth at spot 0. Below each spot are its fish.', tree: draw(fish) }
      yield { say: 'At first 0, 4, 5, 6 and 7 are best: 2 + 9 + 5 + 4 + 8 = 28. No two of them follow each other.', tree: draw(fish, { good: [0, 4, 5, 6, 7] }) }
      yield { say: 'First change: spot 4 has only 4 fish now. Then 1, 5, 6 and 7 are better: 8 + 5 + 4 + 8 = 25.', tree: draw(after, { now: [4], good: [1, 5, 6, 7] }) }
      yield { say: 'Second change: spot 7 is empty. Spot 2 has more than 6 and 7 together. 8 + 5 + 9 = 22.', tree: draw(later, { now: [7], good: [1, 2, 5] }) }
      yield { say: 'Third change: spot 5 has 3 fish instead of 5. The same spots stay the best, with 20. Return 25, 22 and 20.', tree: draw(last, { now: [5], good: [1, 2] }) }
    },
  },
  hidden: [
    { name: 'A single spot', in: { below: [-1], fish: [7], changes: [[0, 0], [0, 12]] }, breaks: 'Code that expects at least one spot upstream, or one that always finds something to catch.' },
    { name: 'One spot, three changes', in: { below: [-1, 0, 1], fish: [5, 3, 4], changes: [[1, 20], [1, 0], [1, 10]] }, breaks: 'Adding the new number on top of the old one.', catches: ['Adds the new number without taking out the old one'] },
    { name: 'Changes that stay', in: { below: [-1, 0, 0, 2, 2], fish: [1, 6, 2, 7, 3], changes: [[3, 1], [1, 2], [4, 9]] }, breaks: 'Starting from the first numbers again for each change.', catches: ['Forgets the earlier changes'] },
    { name: 'The larger number stays', in: { below: [-1, 0, 1], fish: [6, 5, 0], changes: [[2, 3]] }, breaks: 'Stopping early. At spot 1 the best catch stays 5, but without spot 1 it is 3 more, and that counts at the mouth.', catches: ['Stops as soon as the larger number stays the same'] },
    { name: 'From the spring to the mouth', in: { below: [-1, 0, 1, 2, 2, 4, 5], fish: [3, 2, 4, 1, 2, 3, 1], changes: [[6, 8], [5, 10]] }, breaks: 'Renewing only the neighbours of the spot.', catches: ['Stops at the next spot further down'] },
    { name: 'The mouth has the most', in: { below: [-1, 0, 0], fish: [7, 5, 6], changes: [[1, 6], [0, 9]] }, breaks: 'Taking the spot with the most fish first. The two beside it have more together.', catches: ['Takes the richest spot first'] },
    { name: 'Rich at both ends', in: { below: [-1, 0, 1, 2], fish: [9, 1, 1, 8], changes: [[1, 2]] }, breaks: 'Using every second spot. Here two spots in a row stay free.', catches: ['Uses every second spot'] },
    { name: 'Three hundred by chance', size: 300, make: (r, n) => inflows(r, n, (i) => r.int(Math.max(0, i - 3), i - 1), 10000, n), breaks: 'Joining the stretches of a string in the wrong order, or filling up a string with something else than empty spots.' },
    { name: 'Largest size, one long river', size: 50000, make: (r, n) => inflows(r, n, (i) => i - 1, 10000, n, () => r.int(Math.floor(n * 0.9), n - 1)), breaks: 'Walking down spot by spot. All changes lie near the spring, so each walk has at least 45,000 steps.', catches: ['walk-down-to-the-mouth'] },
    { name: 'Largest size, two inflows everywhere', size: 50000, make: (r, n) => inflows(r, n, (i) => (i - 1) >> 1, 10000, n), breaks: 'Too much work for each string. Here a change passes through eight of them on average.' },
    { name: 'Largest size, by chance', size: 50000, make: (r, n) => inflows(r, n, (i) => r.int(Math.max(0, i - 2000), i - 1), 10000, n), breaks: 'Calculating everything anew after each change.' },
  ],
  random(r, n = r.int(1, 8)) {
    const near = r.chance(0.5)
    return inflows(r, n, (i) => r.int(near ? Math.max(0, i - 2) : 0, i - 1), r.pick([6, 20, 99]), r.int(1, 4))
  },
  worst: (n) => ({ below: range(0, n).map((i) => i - 1), fish: range(0, n).map((i) => (i * 37) % 101), changes: range(0, n).map((i) => [n - 1 - (i % 2), 100 + (i % 7)]) }),

  approaches: [
    {
      id: 'walk-down-to-the-mouth',
      name: 'Walk from the change down to the mouth',
      time: 'O(n + q · h)', space: 'O(n)', growth: false,
      cost: 'q is the number of changes and h the length of the longest way to the mouth. With many inflows h is small and this way is quick. On one long river h is 50,000, and 50,000 changes need 2.5 billion steps.',
      idea: [
        'Two numbers for each spot: `take` is the best catch there and upstream if the spot is used, `leave` if it is not. `take` adds the `leave` of all inflows to its own fish. `leave` adds the larger of both for each inflow.',
        'A change touches only the spots further down. Keep in mind by how much `leave` and the larger number of a spot have changed. The spot below adds the first to its `take` and the second to its `leave`. Go on like this down to the mouth.',
      ],
      right: 'What lies upstream of a spot has an effect further down only through its two numbers. So a spot beside the way keeps its numbers, and a spot on the way changes exactly by what its one changed inflow hands down.',
      use: 'When the tree is flat, or when there are few changes. It is short, and with it you can check the other way.',
      views: { tree: PAIR, answers: { type: 'row', label: 'largest catch after each change' } },
      *steps({ below, fish, changes }) {
        const draw = river(below), n = below.length, leave = Array(n).fill(0), take = [...fish], now = [...fish], answers = [], notes = () => leave.map((x, i) => `${x}/${take[i]}`)
        for (let i = n - 1; i > 0; i--) { leave[below[i]] += Math.max(leave[i], take[i]); take[below[i]] += leave[i] }
        yield { at: 'build', say: 'Start at the ends and go down. Each spot gets its two numbers from its inflows.', tree: draw(notes()), answers: { cells: [] } }
        for (const [spot, x] of changes) {
          let s = spot, moreTake = x - now[s], moreLeave = 0
          yield { at: 'change', say: `Spot ${s} has ${x} fish now, before it was ${now[s]}. So its \`take\` changes by ${moreTake}.`, vars: { s, moreLeave, moreTake }, tree: draw(notes(), { now: [s] }), answers: { cells: [...answers] } }
          now[s] = x
          for (;;) {
            const old = Math.max(leave[s], take[s]), a = moreLeave
            leave[s] += moreLeave; take[s] += moreTake
            moreLeave = Math.max(leave[s], take[s]) - old; moreTake = a
            yield { at: 'step', say: `Spot ${s} has ${leave[s]} without it and ${take[s]} with it.${s ? ` That changes spot ${below[s]} by ${moreLeave} without it and by ${moreTake} with it.` : ''}`, vars: { s, moreLeave, moreTake }, tree: draw(notes(), { now: [s], ...(s ? { pair: [below[s]] } : {}) }), answers: { cells: [...answers] } }
            if (!s) break
            s = below[s]
          }
          answers.push(Math.max(leave[0], take[0]))
          yield { at: 'answer', say: `The mouth is reached. The larger number there is ${answers.at(-1)}.`, tree: draw(notes(), { good: [0] }), answers: { cells: [...answers], tone: { now: [answers.length - 1] } } }
        }
        yield { at: 'end', say: 'All changes are done.', tree: draw(notes()), answers: { cells: [...answers], tone: { good: range(0, answers.length) } } }
        return answers
      },
      code: {
        python: `
def best_catches(below, fish, changes):
    n = len(below)
    leave, take, fish = [0] * n, fish[:], fish[:]
    for i in range(n - 1, 0, -1):
        leave[below[i]] += max(leave[i], take[i])              #@ build
        take[below[i]] += leave[i]
    answers = []
    for s, now in changes:
        more_leave, more_take = 0, now - fish[s]               #@ change
        fish[s] = now
        while s >= 0:
            old = max(leave[s], take[s])
            leave[s] += more_leave                             #@ step
            take[s] += more_take
            more_take = more_leave
            more_leave = max(leave[s], take[s]) - old
            s = below[s]
        answers.append(max(leave[0], take[0]))                 #@ answer
    return answers                                             #@ end
`,
        js: `
function bestCatches(below, fish, changes) {
  const n = below.length;
  const leave = Array(n).fill(0), take = [...fish], count = [...fish];
  for (let i = n - 1; i > 0; i--) {
    leave[below[i]] += Math.max(leave[i], take[i]);            //@ build
    take[below[i]] += leave[i];
  }
  const answers = [];
  for (const [spot, now] of changes) {
    let moreLeave = 0, moreTake = now - count[spot];           //@ change
    count[spot] = now;
    for (let s = spot; s >= 0; s = below[s]) {
      const old = Math.max(leave[s], take[s]);
      leave[s] += moreLeave;                                   //@ step
      take[s] += moreTake;
      moreTake = moreLeave;
      moreLeave = Math.max(leave[s], take[s]) - old;
    }
    answers.push(Math.max(leave[0], take[0]));                 //@ answer
  }
  return answers;                                              //@ end
}
`,
        java: `
class Solution {
  static int[] bestCatches(int[] below, int[] fish, int[][] changes) {
    int n = below.length;
    int[] leave = new int[n], take = fish.clone(), count = fish.clone();
    for (int i = n - 1; i > 0; i--) {
      leave[below[i]] += Math.max(leave[i], take[i]);          //@ build
      take[below[i]] += leave[i];
    }
    int[] answers = new int[changes.length];
    for (int c = 0; c < changes.length; c++) {
      int spot = changes[c][0], now = changes[c][1];
      int moreLeave = 0, moreTake = now - count[spot];         //@ change
      count[spot] = now;
      for (int s = spot; s >= 0; s = below[s]) {
        int old = Math.max(leave[s], take[s]);
        leave[s] += moreLeave;                                 //@ step
        take[s] += moreTake;
        moreTake = moreLeave;
        moreLeave = Math.max(leave[s], take[s]) - old;
      }
      answers[c] = Math.max(leave[0], take[0]);                //@ answer
    }
    return answers;                                            //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> bestCatches(const vector<int>& below, const vector<int>& fish,
                        const vector<vector<int>>& changes) {
  int n = below.size();
  vector<int> leave(n), take = fish, count = fish, answers;
  for (int i = n - 1; i > 0; i--) {
    leave[below[i]] += max(leave[i], take[i]);                 //@ build
    take[below[i]] += leave[i];
  }
  for (const auto& change : changes) {
    int spot = change[0], now = change[1];
    int moreLeave = 0, moreTake = now - count[spot];           //@ change
    count[spot] = now;
    for (int s = spot; s >= 0; s = below[s]) {
      int old = max(leave[s], take[s]);
      leave[s] += moreLeave;                                   //@ step
      take[s] += moreTake;
      moreTake = moreLeave;
      moreLeave = max(leave[s], take[s]) - old;
    }
    answers.push_back(max(leave[0], take[0]));                 //@ answer
  }
  return answers;                                              //@ end
}
`,
      },
    },
    {
      id: 'four-numbers-for-each-stretch',
      name: 'Strings with four numbers for each stretch',
      time: 'O(n + q · log² n)', space: 'O(n)', growth: false,
      cost: 'On the way down at most 16 strings are passed, and each one joins at most 16 stretches anew. Long strings and many strings do not come together, so in practice it is about 20 joins for a change.',
      idea: [
        'From each spot go on to the inflow with the most spots behind it. This cuts the system into strings. Whenever you leave a string, at least twice as many spots lie behind you as before, so there are few strings on any way down.',
        'For a stretch of a string keep four best catches: `none` if neither end may be used, `low` if only the lower end may, `up` if only the upper end may, `both` if both may. Two stretches are joined by giving up one of the two inner ends, and the better choice counts.',
        'A tree of halves over each string holds these numbers for all stretches. A change renews one spot and the stretches around it. Then the string hands its `both` and `up` to the spot below it, which is part of the next string, and so on. When both are as before, you can stop.',
      ],
      right: 'If two stretches follow each other, only their inner ends are neighbours. At least one of them is not used, and both cases are tried. So the four numbers of the joined stretch are right again. Side strings are included in the `leave` and `take` of the spot they flow into.',
      use: 'When a calculation over a tree has to be renewed after each change. It works for every rule whose step along a string can be joined like this.',
      views: { tree: { type: 'tree', label: 'the string of this step, below: the fish' }, table: { type: 'grid', label: 'best catch, by the ends that may be used' }, answers: { type: 'row', label: 'largest catch after each change' } },
      *steps({ below, fish, changes }) {
        const draw = river(below), n = below.length, { rows, head } = stringsOf(below), leave = Array(n).fill(0), take = [...fish], now = [...fish], answers = [], part = {}, wide = {}, zero = [0, 0, 0, 0]
        const join = (t, x) => { const [n0, l0, u0, b0] = t[2 * x], [n1, l1, u1, b1] = t[2 * x + 1]; t[x] = [Math.max(u0 + n1, n0 + l1), Math.max(b0 + n1, l0 + l1), Math.max(u0 + u1, n0 + b1), Math.max(b0 + u1, l0 + b1)] }
        const leaf = (s) => [leave[s], leave[s], leave[s], Math.max(leave[s], take[s])]
        const inside = (v, x) => { let a = x, b = x; while (a < wide[v]) { a *= 2; b = 2 * b + 1 } return rows[v].slice(a - wide[v], b - wide[v] + 1) }
        const name = (v, x) => { const l = inside(v, x); return l.length < 3 ? l.join(', ') : `${l[0]} to ${l.at(-1)}` }
        const table = (v, x) => { const seen = range(1, 2 * wide[v]).filter((y) => inside(v, y).length); return { rows: seen.map((y) => part[v][y]), top: ['none', 'low', 'up', 'both'], left: seen.map((y) => name(v, y)), tone: x ? { now: range(0, 4).map((c) => [seen.indexOf(x), c]), ...(2 * x < 2 * wide[v] ? { pair: [2 * x, 2 * x + 1].filter((y) => seen.includes(y)).flatMap((y) => range(0, 4).map((c) => [seen.indexOf(y), c])) } : {}) } : {} } }
        const shown = (v, s) => draw(now, { now: [s], pair: rows[v].filter((w) => w !== s) }), list = () => ({ cells: [...answers] })
        for (let v = n - 1; v >= 0; v--) if (rows[v]) {
          let w = 1
          while (w < rows[v].length) w *= 2
          wide[v] = w; part[v] = Array(2 * w).fill(zero)
          rows[v].forEach((s, j) => { part[v][w + j] = leaf(s) })
          for (let x = w - 1; x > 0; x--) join(part[v], x)
          if (v) { leave[below[v]] += part[v][1][3]; take[below[v]] += part[v][1][2] }
        }
        const names = Object.values(rows).map((l) => l.join(' '))
        yield { at: 'build', say: `The ${names.length === 1 ? 'only string is' : `${names.length} strings are`} ${said(names.map((x) => `“${x}”`))}. This is the table of the one at the mouth, from the whole string to single spots.`, tree: draw(now, { pair: rows[0] }), table: table(0), answers: list() }
        for (const [spot, x] of changes) {
          let s = spot, stopped = ''
          take[s] += x - now[s]
          const old = now[s]
          now[s] = x
          for (let first = true; ; first = false) {
            const v = head[s], [, , up, both] = part[v][1]
            let y = wide[v] + rows[v].indexOf(s)
            part[v][y] = leaf(s)
            yield { at: first ? ['change', 'leaf'] : 'leaf', say: `${first ? `Spot ${s} has ${x} fish now, before it was ${old}.` : `Spot ${s} is renewed.`} It makes ${leave[s]} without it and ${take[s]} with it.`, vars: { spot: s }, tree: shown(v, s), table: table(v, y), answers: list() }
            while (y > 1) {
              y >>= 1
              join(part[v], y)
              const right = inside(v, 2 * y + 1), a = inside(v, 2 * y).at(-1)
              yield { at: 'join', say: right.length ? `Join ${name(v, 2 * y)} with ${name(v, 2 * y + 1)}: ${a} and ${right[0]} are neighbours, so at most one of them is used. Best of all: ${part[v][y][3]}.` : `Nothing follows after ${a}, so the numbers stay as they are.`, vars: { spot: s }, tree: shown(v, s), table: table(v, y), answers: list() }
            }
            const d = below[v], [, , up2, both2] = part[v][1]
            if (!v) break
            if (both2 === both && up2 === up) { stopped = `For spot ${d} nothing has changed, so stop here. `; break }
            leave[d] += both2 - both; take[d] += up2 - up
            yield { at: 'hand', say: `The whole string has ${both2}, and ${up2} if ${v} is not used. Spot ${d} takes that over, in place of ${both} and ${up}.`, vars: { spot: d }, tree: draw(now, { pair: rows[v], now: [d] }), table: table(v, 1), answers: list() }
            s = d
          }
          answers.push(part[0][1][3])
          yield { at: 'answer', say: `${stopped}The string at the mouth has ${answers.at(-1)} with both ends free. That is the answer for this change.`, tree: draw(now, { pair: rows[0] }), table: { ...table(0), tone: { good: [[0, 3]] } }, answers: { ...list(), tone: { now: [answers.length - 1] } } }
        }
        yield { at: 'end', say: 'All changes are done.', tree: draw(now), table: table(0), answers: { ...list(), tone: { good: range(0, answers.length) } } }
        return answers
      },
      code: {
        python: `
def best_catches(below, fish, changes):
    n = len(below)
    size, heavy = [1] * n, [-1] * n
    for i in range(n - 1, 0, -1):
        p = below[i]
        size[p] += size[i]
        if heavy[p] < 0 or size[i] > size[heavy[p]]:
            heavy[p] = i
    leave, take, fish = [0] * n, fish[:], fish[:]
    head, leaf, start = [0] * n, [0] * n, [0] * n
    part = []                                    # none, low, up, both

    def join(base, x):
        n0, l0, u0, b0 = part[base + 2 * x]
        n1, l1, u1, b1 = part[base + 2 * x + 1]
        part[base + x] = (max(u0 + n1, n0 + l1), max(b0 + n1, l0 + l1),    #@ join
                          max(u0 + u1, n0 + b1), max(b0 + u1, l0 + b1))

    for v in range(n - 1, -1, -1):
        if v and heavy[below[v]] == v:
            continue
        row, w, width = [], v, 1
        while w >= 0:
            row.append(w)
            w = heavy[w]
        while width < len(row):
            width *= 2
        base = start[v] = len(part)
        part += [(0, 0, 0, 0)] * (2 * width)
        for j, w in enumerate(row, width):
            head[w], leaf[w], a = v, j, leave[w]
            part[base + j] = (a, a, a, max(a, take[w]))        #@ build
        for x in range(width - 1, 0, -1):
            join(base, x)
        if v:
            leave[below[v]] += part[base + 1][3]
            take[below[v]] += part[base + 1][2]

    answers = []
    for spot, now in changes:
        take[spot] += now - fish[spot]                         #@ change
        fish[spot] = now
        while True:
            v, x, a = head[spot], leaf[spot], leave[spot]
            base = start[v]
            old = part[base + 1]
            part[base + x] = (a, a, a, max(a, take[spot]))     #@ leaf
            while x > 1:
                x //= 2
                join(base, x)
            new = part[base + 1]
            if v == 0 or (new[3] == old[3] and new[2] == old[2]):
                break
            spot = below[v]
            leave[spot] += new[3] - old[3]                     #@ hand
            take[spot] += new[2] - old[2]
        answers.append(part[start[0] + 1][3])                  #@ answer
    return answers                                             #@ end
`,
        js: `
function bestCatches(below, fish, changes) {
  const n = below.length, size = Array(n).fill(1), heavy = Array(n).fill(-1);
  for (let i = n - 1; i > 0; i--) {
    const p = below[i];
    size[p] += size[i];
    if (heavy[p] < 0 || size[i] > size[heavy[p]]) heavy[p] = i;
  }
  const leave = Array(n).fill(0), take = [...fish], count = [...fish];
  const head = Array(n), leaf = Array(n), start = Array(n);
  const none = [], low = [], up = [], both = [];
  const join = (base, x) => {
    const a = base + 2 * x, b = a + 1, to = base + x;
    none[to] = Math.max(up[a] + none[b], none[a] + low[b]);
    low[to] = Math.max(both[a] + none[b], low[a] + low[b]);
    up[to] = Math.max(up[a] + up[b], none[a] + both[b]);
    both[to] = Math.max(both[a] + up[b], low[a] + both[b]);    //@ join
  };
  const set = (at, s) => {
    none[at] = low[at] = up[at] = leave[s];
    both[at] = Math.max(leave[s], take[s]);
  };
  for (let v = n - 1; v >= 0; v--) {
    if (v > 0 && heavy[below[v]] === v) continue;
    const row = [];
    for (let w = v; w >= 0; w = heavy[w]) row.push(w);
    let width = 1;
    while (width < row.length) width *= 2;
    const base = start[v] = none.length;
    for (const list of [none, low, up, both]) {
      for (let j = 0; j < 2 * width; j++) list.push(0);
    }
    row.forEach((w, j) => {
      head[w] = v;
      leaf[w] = width + j;
      set(base + width + j, w);                                //@ build
    });
    for (let x = width - 1; x > 0; x--) join(base, x);
    if (v > 0) {
      leave[below[v]] += both[base + 1];
      take[below[v]] += up[base + 1];
    }
  }
  const answers = [];
  for (let [spot, now] of changes) {
    take[spot] += now - count[spot];                           //@ change
    count[spot] = now;
    while (true) {
      const v = head[spot], root = start[v] + 1, oldUp = up[root], oldBoth = both[root];
      set(start[v] + leaf[spot], spot);                        //@ leaf
      for (let x = leaf[spot] >> 1; x > 0; x >>= 1) join(start[v], x);
      if (v === 0 || (both[root] === oldBoth && up[root] === oldUp)) break;
      spot = below[v];
      leave[spot] += both[root] - oldBoth;                     //@ hand
      take[spot] += up[root] - oldUp;
    }
    answers.push(both[start[0] + 1]);                          //@ answer
  }
  return answers;                                              //@ end
}
`,
        java: `
class Solution {
  static int[] none, low, up, both, leave, take;

  static void join(int base, int x) {
    int a = base + 2 * x, b = a + 1, to = base + x;
    none[to] = Math.max(up[a] + none[b], none[a] + low[b]);
    low[to] = Math.max(both[a] + none[b], low[a] + low[b]);
    up[to] = Math.max(up[a] + up[b], none[a] + both[b]);
    both[to] = Math.max(both[a] + up[b], low[a] + both[b]);    //@ join
  }

  static void set(int at, int s) {
    none[at] = low[at] = up[at] = leave[s];
    both[at] = Math.max(leave[s], take[s]);
  }

  static int[] bestCatches(int[] below, int[] fish, int[][] changes) {
    int n = below.length, used = 0;
    int[] size = new int[n], heavy = new int[n];
    int[] head = new int[n], leaf = new int[n], start = new int[n], count = fish.clone();
    for (int i = 0; i < n; i++) { size[i] = 1; heavy[i] = -1; }
    for (int i = n - 1; i > 0; i--) {
      int p = below[i];
      size[p] += size[i];
      if (heavy[p] < 0 || size[i] > size[heavy[p]]) heavy[p] = i;
    }
    none = new int[4 * n]; low = new int[4 * n]; up = new int[4 * n]; both = new int[4 * n];
    leave = new int[n];
    take = fish.clone();
    for (int v = n - 1; v >= 0; v--) {
      if (v > 0 && heavy[below[v]] == v) continue;
      int length = 0, width = 1, base = used;
      for (int w = v; w >= 0; w = heavy[w]) length++;
      while (width < length) width *= 2;
      used += 2 * width;
      start[v] = base;
      for (int w = v, j = width; w >= 0; w = heavy[w], j++) {
        head[w] = v;
        leaf[w] = j;
        set(base + j, w);                                      //@ build
      }
      for (int x = width - 1; x > 0; x--) join(base, x);
      if (v > 0) {
        leave[below[v]] += both[base + 1];
        take[below[v]] += up[base + 1];
      }
    }
    int[] answers = new int[changes.length];
    for (int c = 0; c < changes.length; c++) {
      int spot = changes[c][0], now = changes[c][1];
      take[spot] += now - count[spot];                         //@ change
      count[spot] = now;
      while (true) {
        int v = head[spot], root = start[v] + 1, oldUp = up[root], oldBoth = both[root];
        set(start[v] + leaf[spot], spot);                      //@ leaf
        for (int x = leaf[spot] / 2; x > 0; x /= 2) join(start[v], x);
        if (v == 0 || (both[root] == oldBoth && up[root] == oldUp)) break;
        spot = below[v];
        leave[spot] += both[root] - oldBoth;                   //@ hand
        take[spot] += up[root] - oldUp;
      }
      answers[c] = both[start[0] + 1];                         //@ answer
    }
    return answers;                                            //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

struct Part { int none = 0, low = 0, up = 0, both = 0; };

Part join(const Part& a, const Part& b) {
  return {max(a.up + b.none, a.none + b.low), max(a.both + b.none, a.low + b.low),
          max(a.up + b.up, a.none + b.both), max(a.both + b.up, a.low + b.both)};    //@ join
}

vector<int> bestCatches(const vector<int>& below, const vector<int>& fish,
                        const vector<vector<int>>& changes) {
  int n = below.size();
  vector<int> size(n, 1), heavy(n, -1), leave(n), take = fish, count = fish;
  vector<int> head(n), leaf(n), start(n), answers;
  vector<Part> part;
  for (int i = n - 1; i > 0; i--) {
    int p = below[i];
    size[p] += size[i];
    if (heavy[p] < 0 || size[i] > size[heavy[p]]) heavy[p] = i;
  }
  auto single = [&](int s) {
    return Part{leave[s], leave[s], leave[s], max(leave[s], take[s])};
  };
  for (int v = n - 1; v >= 0; v--) {
    if (v > 0 && heavy[below[v]] == v) continue;
    int length = 0, width = 1, base = part.size();
    for (int w = v; w >= 0; w = heavy[w]) length++;
    while (width < length) width *= 2;
    part.resize(base + 2 * width);
    start[v] = base;
    for (int w = v, j = width; w >= 0; w = heavy[w], j++) {
      head[w] = v;
      leaf[w] = j;
      part[base + j] = single(w);                              //@ build
    }
    for (int x = width - 1; x > 0; x--) {
      part[base + x] = join(part[base + 2 * x], part[base + 2 * x + 1]);
    }
    if (v > 0) {
      leave[below[v]] += part[base + 1].both;
      take[below[v]] += part[base + 1].up;
    }
  }
  for (const auto& change : changes) {
    int spot = change[0], now = change[1];
    take[spot] += now - count[spot];                           //@ change
    count[spot] = now;
    while (true) {
      int v = head[spot], base = start[v];
      Part old = part[base + 1];
      part[base + leaf[spot]] = single(spot);                  //@ leaf
      for (int x = leaf[spot] / 2; x > 0; x /= 2) {
        part[base + x] = join(part[base + 2 * x], part[base + 2 * x + 1]);
      }
      Part fresh = part[base + 1];
      if (v == 0 || (fresh.both == old.both && fresh.up == old.up)) break;
      spot = below[v];
      leave[spot] += fresh.both - old.both;                    //@ hand
      take[spot] += fresh.up - old.up;
    }
    answers.push_back(part[start[0] + 1].both);                //@ answer
  }
  return answers;                                              //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Uses every second spot',
      js: `
function bestCatches(below, fish, changes) {
  const side = [0], sums = [0, 0], count = [...fish];
  for (let i = 1; i < below.length; i++) side[i] = 1 - side[below[i]];
  fish.forEach((x, i) => { sums[side[i]] += x; });
  return changes.map(([s, now]) => {
    sums[side[s]] += now - count[s];
    count[s] = now;
    return Math.max(...sums);
  });
}
`,
    },
    {
      name: 'Takes the richest spot first',
      js: `
function bestCatches(below, fish, changes) {
  const n = below.length, count = [...fish], order = count.map((_, i) => i), kids = below.map(() => []);
  for (let i = 1; i < n; i++) kids[below[i]].push(i);
  return changes.map(([s, now]) => {
    count[s] = now;
    const free = Array(n).fill(true);
    let sum = 0;
    for (const v of order.sort((a, b) => count[b] - count[a] || a - b)) {
      if (!free[v]) continue;
      sum += count[v];
      free[below[v]] = false;
      for (const w of kids[v]) free[w] = false;
    }
    return sum;
  });
}
`,
    },
    ...[
      ['Forgets the earlier changes', '', 'stay = false;'],
      ['Adds the new number without taking out the old one', '', 'gain = Math.max(leave[s], take[s]);'],
      ['Stops at the next spot further down', 's !== spot && s !== below[spot]', ''],
      ['Stops as soon as the larger number stays the same', 'halt', 'halt = gain === 0;'],
    ].map(([name, stop, extra]) => ({
      name,
      js: `
function bestCatches(below, fish, changes) {
  const n = below.length;
  let count = [...fish], leave = Array(n).fill(0), take = [...fish];
  for (let i = n - 1; i > 0; i--) {
    leave[below[i]] += Math.max(leave[i], take[i]);
    take[below[i]] += leave[i];
  }
  const first = [[...count], [...leave], [...take]];
  return changes.map(([spot, now]) => {
    let more = now - count[spot], gain = 0, halt = false, stay = true;
    count[spot] = now;
    for (let s = spot; s >= 0; s = below[s]) {
      ${stop ? `if (${stop}) break;` : ''}
      const old = Math.max(leave[s], take[s]), given = gain;
      leave[s] += given;
      take[s] += more;
      gain = Math.max(leave[s], take[s]) - old;
      more = given;
      ${extra}
    }
    const answer = Math.max(leave[0], take[0]);
    if (!stay) [count, leave, take] = first.map((list) => [...list]);
    return answer;
  });
}
`,
    })),
  ],
  mistakes: [
    { title: 'Not taking out the old share', text: 'The numbers of an inflow are already part of the spot below it. When they change, add only the difference, or take the old ones out first. Otherwise the inflow counts twice.', wrong: 'Adds the new number without taking out the old one', shows: { below: [-1, 0, 1], fish: [5, 3, 4], changes: [[1, 20], [1, 0], [1, 10]] } },
    { title: 'Stopping when the best catch stays the same', text: 'A spot hands down two numbers. Even if the larger one stays, the catch without this spot may have changed, and the next spot needs it. You may stop only when both are as before.', wrong: 'Stops as soon as the larger number stays the same', shows: { below: [-1, 0, 1], fish: [6, 5, 0], changes: [[2, 3]] } },
    { title: 'Using every second spot', text: 'Even and odd distances from the mouth are only two of many choices. Two spots in a row may stay free when the ones beyond them are rich.', wrong: 'Uses every second spot', shows: { below: [-1, 0, 1, 2], fish: [9, 1, 1, 8], changes: [[1, 2]] } },
    { title: 'Joining two stretches the wrong way round', text: 'The upper end of the first stretch touches the lower end of the second. If you swap the two, other ends meet, and the numbers belong to a river that does not exist. So keep the order when you go through the tree of halves.' },
    { title: 'Recursion on a long river', text: 'A river can have 50,000 spots behind each other. A function that calls itself for each inflow goes too deep there. The numbers are given so that `below[i]` is smaller than `i`, so a loop from the last spot to the first is enough.' },
  ],
  questions: [
    { q: 'Why does a stretch need four numbers?', a: 'Whoever joins it with the next one has to know whether its end is used. A stretch has two ends, and each of them may be used or not. That makes two times two cases.' },
    { q: 'Where do the side rivers stay?', a: 'Each side string is summed up in two numbers, its best catch with and without its lowest spot. They are added to `leave` and `take` of the spot it flows into. So along a string there are only single spots left.' },
    { q: 'What has this to do with matrices?', a: 'Write the four numbers as a table of two by two. Joining is then the product of two matrices, with plus in place of times and the larger number in place of the sum. It does not matter where you put the brackets, and that is why a tree of halves works.' },
    { q: 'Does it get better than log² n?', a: 'Yes. Cut each string not in the middle of its spots, but where the side rivers on both sides weigh about the same. Then the way through all strings together has O(log n) joins. The code gets longer, and for 50,000 spots the gain is small.' },
    { q: 'For which other questions does it work?', a: 'For those where each node has a small fixed number of states and hands up sums or the best of them: fewest guards, ways to colour a tree, or a formula of plus and times. Only the joining of two stretches changes.' },
  ],
  related: ['largest-sum-without-neighbours-in-a-tree', 'add-along-many-ways', 'sums-below-a-node-while-values-change', 'winner-after-one-change'],
}
