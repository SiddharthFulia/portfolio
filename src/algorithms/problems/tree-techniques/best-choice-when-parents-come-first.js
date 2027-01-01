const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const said = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : `${list[0]}`)
const pointsSaid = (x) => (x === 1 ? '1 point' : `${x} points`)
// The skills: a line leads from a skill to those that build on it, below each one its gain
function skills(needs, gain) {
  const n = needs.length, kids = needs.map(() => []), size = Array(n).fill(1), row = []
  needs.forEach((p, i) => { if (p >= 0) kids[p].push(i) })
  for (let v = n - 1; v > 0; v--) size[needs[v]] += size[v]
  const walk = (v) => { row.push(v); kids[v].forEach(walk) }
  walk(0)
  return { kids, size, row, tree: (tone = {}) => ({ cells: range(0, n), kids, root: 0, tone, notes: Object.fromEntries(gain.map((g, i) => [i, g])) }) }
}
const TREE = { type: 'tree', label: 'skills, below each one its gain' }

export default {
  rank: 503,
  title: 'Best choice when parents come first',
  known: ['tree knapsack', 'knapsack on a tree'],
  also: ['tree dp with k nodes', 'dependency knapsack', 'choose k nodes connected to the root', 'maximum sum connected subtree of size k'],
  level: 'hard',
  sections: ['dp-advanced'],
  tags: ['tree', 'dynamic programming', 'depth-first search', 'recursion'],
  topics: ['trees', 'dp-knapsack'],
  about: 'Pick at most k nodes of a tree with the largest sum of values, where a node may be taken only if its parent is taken too.',

  task: [
    'In a game the skills of a hero build on each other. Skill 0 is the first one. Every other skill `i` can be learned only if skill `needs[i]` is learned, which has a smaller number. For skill 0 the list says -1.',
    'Learning a skill costs one point and makes the hero stronger by `gain[i]`. You have `points` points and need not spend all of them. Return the largest sum of gains that you can reach.',
  ],
  call: {
    name: 'bestSkills',
    takes: {
      needs: { type: 'int[]', label: 'Each skill needs skill', min: -1, max: 999, least: 1, upTo: 1000, most: 9 },
      gain: { type: 'int[]', label: 'Gain of each skill', min: 0, max: 999, least: 1, upTo: 1000, most: 9 },
      points: { type: 'int', label: 'Points to spend', min: 0, max: 1000 },
    },
    gives: 'int',
    valid({ needs, gain }) {
      if (gain.length !== needs.length) return 'Both lists need one entry for each skill.'
      if (needs[0] !== -1) return 'Skill 0 needs no other skill, so its entry is -1.'
      const odd = needs.findIndex((p, i) => i && (p < 0 || p >= i))
      return odd > 0 ? `Skill ${odd} has to need a skill with a smaller number, 0 to ${odd - 1}.` : undefined
    },
  },
  examples: [
    { in: { needs: [-1, 0, 0, 1, 1, 2], gain: [3, 1, 6, 9, 7, 2], points: 4 }, out: 20, why: 'Learn 0, 1, 3 and 4, that is 3 + 1 + 9 + 7. Skill 1 gives almost nothing, but it opens the way to 3 and 4.' },
    { in: { needs: [-1, 0, 1, 2], gain: [1, 2, 1, 50], points: 3 }, out: 4, why: 'The strong skill 3 needs all three others first. That would take four points, so only the gains 1, 2 and 1 can be reached.' },
    { in: { needs: [-1, 0, 0, 0], gain: [5, 8, 2, 6], points: 3 }, out: 19, why: 'Skill 0 has to be there. Two points are left for the best two of the others, 8 and 6.' },
  ],
  limits: [
    { is: '1 to 1,000 skills', so: 'If 40 skills all need only the first one, there are more than a trillion ways to choose. Trying them is out of the question.' },
    { is: '0 to 1,000 points', so: 'Skills times points makes a million at most. A table with one place for each pair is small enough.' },
  ],
  hints: [
    'If you leave a skill out, what does that mean for all skills that build on it, and on those again?',
    'Suppose you know for every skill that builds on `v` the best sum for 1, 2, 3 … points. How do you share the points between two of them?',
    'Write the skills in a row so that everything that builds on a skill stands right after it. Go through the row and decide at each place: learn it and go to the next place, or leave it out. Where do you go on then?',
  ],
  asks: {
    views: { tree: TREE },
    *steps({ needs, gain }) {
      const { tree } = skills(needs, gain), draw = (say, tone) => ({ say, tree: tree(tone) })
      yield draw('Six skills. A line leads down to the skills that build on the one above. Below each circle is its gain. You have 4 points.')
      yield draw('The four largest gains are 9, 7, 6 and 3. But skills 3 and 4 need skill 1, so this choice is not allowed.', { bad: [3, 4], pair: [0, 2] })
      yield draw('0, 1, 2 and 3 are allowed: each one has the skill it needs. The sum is 3 + 1 + 6 + 9 = 19.', { pair: [0, 1, 2, 3] })
      yield draw('0, 1, 3 and 4 are allowed as well and give 3 + 1 + 9 + 7 = 20. Nothing better is possible with 4 points, so the answer is 20.', { good: [0, 1, 3, 4] })
    },
  },
  cases: [
    { name: 'A single skill', in: { needs: [-1], gain: [999], points: 1 } },
    { name: 'No points at all', in: { needs: [-1, 0], gain: [7, 9], points: 0 } },
    { name: 'More points than skills', in: { needs: [-1, 0, 0, 1], gain: [2, 0, 5, 4], points: 1000 } },
    { name: 'One point goes to skill 0', in: { needs: [-1, 0, 0], gain: [1, 500, 999], points: 1 } },
    { name: 'The strong one hides at the far end', in: { needs: [-1, 0, 1, 2, 0, 0, 0], gain: [1, 1, 1, 90, 20, 20, 20], points: 4 } },
    { name: 'Three branches share the points', in: { needs: [-1, 0, 0, 0, 1, 2, 3], gain: [0, 4, 5, 6, 9, 3, 7], points: 5 } },
    { name: 'A weak skill opens two strong ones', in: { needs: [-1, 0, 0, 2, 2, 1, 1], gain: [5, 6, 0, 10, 10, 5, 5], points: 4 } },
    { name: 'All gains equal', in: { needs: [-1, 0, 1, 1, 0, 4], gain: [3, 3, 3, 3, 3, 3], points: 4 } },
    { name: 'Two long lines', in: { needs: [-1, 0, 0, 1, 2, 3, 4], gain: [2, 8, 1, 1, 9, 9, 9], points: 5 } },
  ],
  large: [100, 1000],
  random(r, n) {
    const count = n === undefined ? r.int(2, 9) : n, near = r.chance(0.5)
    return {
      needs: r.list(count, (i) => (i ? r.int(near ? Math.max(0, i - 3) : 0, i - 1) : -1)),
      gain: r.list(count, () => (r.chance(0.3) ? r.int(0, 2) : r.int(0, n === undefined ? 20 : 999))),
      points: n === undefined ? r.int(1, Math.min(5, count)) : r.int(count >> 2, count >> 1),
    }
  },
  worst: (n) => ({ needs: range(0, n).map((i) => (i ? 0 : -1)), gain: range(0, n).map((i) => (i * 37) % 100), points: n }),

  approaches: [
    {
      id: 'try-all-allowed-choices',
      name: 'Try every allowed choice',
      time: 'O(2ⁿ)', space: 'O(n)',
      cost: 'At each skill the way splits in two, with it or without it. In the worst case all skills need only skill 0. Then every choice with skill 0 is allowed, and that is half of all 2ⁿ.',
      idea: [
        'Go through the skills by their numbers. At each one there are two ways to go on: leave it out, or learn it if a point is left and the skill it needs is learned.',
        'Follow both ways to the end and take the better result. The needed skill has a smaller number, so it was decided before.',
      ],
      right: 'Every allowed choice comes up exactly once, as one row of yes and no. A choice that is not allowed never comes up, because a skill is learned only when the one it needs is there. So the best result is the answer.',
      use: 'For up to about 20 skills, and to check a quicker solution.',
      views: { tree: TREE },
      *steps({ needs, gain, points }) {
        const { tree } = skills(needs, gain), n = needs.length, most = Math.min(points, n), all = []
        const go = (i, set) => { if (i === n || set.length === points) { all.push(set); return } if (!i || set.includes(needs[i])) go(i + 1, [...set, i]); go(i + 1, set) }
        go(0, [])
        const full = all.filter((s) => s.length === most), sum = (s) => s.reduce((x, v) => x + gain[v], 0)
        let best = 0, how = []
        yield { at: 'go', say: `Decide for skill 0, then for 1 and so on: learn it or leave it out. ${points ? `At most ${pointsSaid(points)} can be spent.` : 'There are no points to spend.'}`, vars: { 'best so far': best }, tree: tree() }
        for (const s of full.slice(0, 60)) {
          const x = sum(s), more = x > best || !how.length
          if (more) { best = x; how = s }
          if (!s.length) break
          yield { at: 'take', say: `Learn ${said(s)}: ${s.map((v) => gain[v]).join(' + ')}${s.length > 1 ? ` = ${x}` : ''}. ${more ? 'That is the best so far.' : `Not more than ${best}.`}`, vars: { sum: x, 'best so far': best }, tree: tree(more ? { good: s } : { pair: s }) }
        }
        if (all.length > full.length) yield { at: 'skip', say: `${all.length - full.length} more choices spend fewer points. Each of them could be made larger by one more skill, so none is better.`, vars: { 'best so far': best }, tree: tree() }
        best = Math.max(...all.map(sum))
        yield { at: 'go', say: `All ${all.length} allowed choices were tried. The best sum is ${best}.`, vars: { answer: best }, tree: tree({ good: how }) }
        return best
      },
      code: {
        python: `
def best_skills(needs, gain, points):
    n = len(needs)
    learned = [False] * n

    def go(i, left):
        if i == n or left == 0:
            return 0
        best = 0
        if i == 0 or learned[needs[i]]:
            learned[i] = True
            best = gain[i] + go(i + 1, left - 1)   #@ take
            learned[i] = False
        return max(best, go(i + 1, left))     #@ skip

    return go(0, points)                      #@ go
`,
        js: `
function bestSkills(needs, gain, points) {
  const n = needs.length, learned = Array(n).fill(false);

  function go(i, left) {
    if (i === n || left === 0) return 0;
    let best = 0;
    if (i === 0 || learned[needs[i]]) {
      learned[i] = true;
      best = gain[i] + go(i + 1, left - 1);   //@ take
      learned[i] = false;
    }
    return Math.max(best, go(i + 1, left));   //@ skip
  }

  return go(0, points);                       //@ go
}
`,
        java: `
class Solution {
  static int bestSkills(int[] needs, int[] gain, int points) {
    return go(needs, gain, new boolean[needs.length], 0, points);   //@ go
  }

  static int go(int[] needs, int[] gain, boolean[] learned, int i, int left) {
    if (i == needs.length || left == 0) return 0;
    int best = 0;
    if (i == 0 || learned[needs[i]]) {
      learned[i] = true;
      best = gain[i] + go(needs, gain, learned, i + 1, left - 1);   //@ take
      learned[i] = false;
    }
    return Math.max(best, go(needs, gain, learned, i + 1, left));   //@ skip
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int go(const vector<int>& needs, const vector<int>& gain, vector<bool>& learned,
       int i, int left) {
  if (i == (int)needs.size() || left == 0) return 0;
  int best = 0;
  if (i == 0 || learned[needs[i]]) {
    learned[i] = true;
    best = gain[i] + go(needs, gain, learned, i + 1, left - 1);   //@ take
    learned[i] = false;
  }
  return max(best, go(needs, gain, learned, i + 1, left));   //@ skip
}

int bestSkills(const vector<int>& needs, const vector<int>& gain, int points) {
  vector<bool> learned(needs.size());
  return go(needs, gain, learned, 0, points);       //@ go
}
`,
      },
    },
    {
      id: 'a-table-for-each-skill',
      name: 'A table for each skill, shared points',
      time: 'O(n · k)', space: 'O(n)', growth: false,
      cost: 'With n skills and k points. Joining two tables costs the product of their lengths, and no table is longer than its group of skills or than k. All joins together come to about n · k.',
      idea: [
        'The group of a skill is the skill and all that builds on it, directly or further down. Keep a table for each group: the best sum with 0, 1, 2 … points when the skill itself is learned first.',
        'Go from the last skill to the first, so every group is complete before it is joined to the skill it needs. At the beginning a table says 0 for no point and the gain for one point.',
        'To join a group to the skill above, share the points: some stay above, the rest goes into the new group. Try all ways to share and keep the best sum for each number of points.',
      ],
      right: 'Two groups that need the same skill have nothing to do with each other. So once the points are shared, each side may do the best with its part, and that stands in its table. All ways to share are tried. And because a group with 0 points is worth 0, leaving it out is among them.',
      use: 'When you need the best sum for every number of points, or for each group on its own. To see where every point goes, note at each join how the points were shared.',
      views: { tree: TREE, tables: { type: 'grid', label: 'best sum by number of points' } },
      *steps({ needs, gain, points }) {
        const { tree } = skills(needs, gain), n = needs.length, tables = gain.map((g) => (points ? [0, g] : [0])), wide = Math.min(points, n) + 1, joined = needs.map((_, i) => [i])
        const row = (t) => range(0, wide).map((j) => t?.[j] ?? '')
        const draw = (at, say, tone, a, b, c, marks = {}, vars = {}) => ({ at, say, vars, tree: tree(tone), tables: { rows: [row(a), row(b), row(c)], top: range(0, wide).map(String), left: ['above', 'group', 'joined'], tone: marks } })
        yield draw('begin', `Each skill begins with its own small table: 0 points give 0${points ? ', 1 point gives its gain' : ''}. Go from the last skill to the first.`, {})
        for (let v = n - 1; v > 0; v--) {
          const p = needs[v], above = tables[p], group = tables[v], both = Array(Math.min(points, above.length + group.length - 2) + 1).fill(0), from = []
          for (let i = 1; i < above.length; i++) for (let x = 0; x < group.length && i + x <= points; x++) if (above[i] + group[x] > both[i + x] || !from[i + x]) { both[i + x] = above[i] + group[x]; from[i + x] = [i, x] }
          const j = both.length - 1, [i, x] = from[j] ?? [0, 0]
          tables[p] = both
          yield draw('join', `Join the group of ${v} to skill ${p}. With ${pointsSaid(j)}: ${i} above and ${x} in the group is best, ${above[i]} + ${group[x]} = ${both[j]}.`, { now: joined[v], pair: joined[p] }, above, group, both, { good: [[0, i], [1, x]], now: [[2, j]] }, { v })
          joined[p] = [...joined[p], ...joined[v]]
        }
        const best = tables[0].at(-1)
        yield draw('end', `All groups are joined to skill 0. ${points > n ? `There are only ${n} skills, and all together give ${best}.` : `With ${pointsSaid(points)} the best sum is ${best}.`}`, { good: [0] }, tables[0], [], [], { good: [[0, tables[0].length - 1]] })
        return best
      },
      code: {
        python: `
def best_skills(needs, gain, points):
    n = len(needs)
    tables = [[0, g][:points + 1] for g in gain]   #@ begin
    for v in range(n - 1, 0, -1):
        above, group = tables[needs[v]], tables[v]
        longest = min(points, len(above) + len(group) - 2)
        both = [0] * (longest + 1)
        for i in range(1, len(above)):
            for x in range(min(len(group), points - i + 1)):
                total = above[i] + group[x]
                if total > both[i + x]:
                    both[i + x] = total       #@ join
        tables[needs[v]], tables[v] = both, None
    return tables[0][-1]                      #@ end
`,
        js: `
function bestSkills(needs, gain, points) {
  const tables = gain.map((g) => (points > 0 ? [0, g] : [0]));   //@ begin
  for (let v = needs.length - 1; v > 0; v--) {
    const above = tables[needs[v]], group = tables[v];
    const longest = Math.min(points, above.length + group.length - 2);
    const both = Array(longest + 1).fill(0);
    for (let i = 1; i < above.length; i++) {
      for (let x = 0; x < group.length && i + x <= points; x++) {
        const total = above[i] + group[x];
        if (total > both[i + x]) both[i + x] = total;   //@ join
      }
    }
    tables[needs[v]] = both;
    tables[v] = null;
  }
  return tables[0][tables[0].length - 1];     //@ end
}
`,
        java: `
class Solution {
  static int bestSkills(int[] needs, int[] gain, int points) {
    int n = needs.length;
    int[][] tables = new int[n][];
    for (int v = 0; v < n; v++) {
      tables[v] = points > 0 ? new int[] {0, gain[v]} : new int[] {0};   //@ begin
    }
    for (int v = n - 1; v > 0; v--) {
      int[] above = tables[needs[v]], group = tables[v];
      int longest = Math.min(points, above.length + group.length - 2);
      int[] both = new int[longest + 1];
      for (int i = 1; i < above.length; i++) {
        for (int x = 0; x < group.length && i + x <= points; x++) {
          both[i + x] = Math.max(both[i + x], above[i] + group[x]);   //@ join
        }
      }
      tables[needs[v]] = both;
      tables[v] = null;
    }
    return tables[0][tables[0].length - 1];         //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int bestSkills(const vector<int>& needs, const vector<int>& gain, int points) {
  int n = needs.size();
  vector<vector<int>> tables(n, {0});
  for (int v = 0; v < n; v++) if (points > 0) tables[v].push_back(gain[v]);   //@ begin
  for (int v = n - 1; v > 0; v--) {
    const vector<int>& above = tables[needs[v]];
    const vector<int>& group = tables[v];
    int a = above.size(), g = group.size();
    vector<int> both(min(points, a + g - 2) + 1);
    for (int i = 1; i < a; i++) {
      for (int x = 0; x < g && i + x <= points; x++) {
        both[i + x] = max(both[i + x], above[i] + group[x]);   //@ join
      }
    }
    tables[needs[v]] = both;
    tables[v] = {};
  }
  return tables[0].back();                          //@ end
}
`,
      },
    },
    {
      id: 'learn-it-or-leap-over-its-group',
      name: 'Learn it, or leap over its whole group',
      time: 'O(n · k)', space: 'O(n · k)', growth: false,
      cost: 'With n skills and k points the table has about n · k places, and each takes the larger of two numbers that are there already.',
      idea: [
        'Write the skills in a row: a skill, then the whole group of the first one that builds on it, then the group of the next one. So everything that depends on a skill stands right after it.',
        'Stand at place `i` with some points left. Either learn the skill, spend a point and go to place `i + 1`. Or leave it out. Then its whole group is out as well, and you leap over it to the place behind.',
        'Let `best[i][j]` be the best sum from place `i` on with `j` points. Both ways lead to places further back in the row, so fill the table from the last place to the first.',
      ],
      right: 'You come to place `i + 1` only after learning the skill at `i`, and a leap ends behind the whole group. So at each place the needed skill is learned already, and nothing forbidden can come up. And each allowed choice can be walked in this way: learn what is in it, leap over what is not.',
      use: 'The one to write. The rule about needed skills disappears into the length of the leap, and what is left is the usual choice of taking or leaving.',
      views: { tree: TREE, best: { type: 'grid', label: 'best sum from a skill on, by points left' } },
      *steps({ needs, gain, points }) {
        const { tree, size, row, kids } = skills(needs, gain), n = needs.length, wide = Math.min(points, n) + 1, best = range(0, n + 1).map((i) => Array(wide).fill(i === n ? 0 : ''))
        const group = (v) => [v, ...kids[v].flatMap(group)]
        const draw = (at, say, tone, marks = {}, vars = {}) => ({ at, say, vars, tree: tree(tone), best: { rows: best.map((r) => [...r]), top: range(0, wide).map(String), left: [...row.map(String), 'end'], tone: marks } })
        yield draw('row', `The row is ${row.join(', ')}. ${n > 2 ? `After each skill comes all that builds on it.` : ''} Behind the last place nothing can be gained, so the lowest line is 0.`.replace('  ', ' '), {}, { kept: range(0, wide).map((j) => [n, j]) })
        for (let i = n - 1; i >= 0; i--) {
          const v = row[i], to = i + size[v], j = wide - 1
          for (let q = 0; q < wide; q++) best[i][q] = q ? Math.max(best[to][q], gain[v] + best[i + 1][q - 1]) : 0
          if (!j) { yield draw('fill', `Skill ${v}: without points nothing can be learned.`, { now: [v] }, { now: [[i, 0]] }, { v }); continue }
          const take = gain[v] + best[i + 1][j - 1], skip = best[to][j]
          yield draw('fill', `Skill ${v} with ${pointsSaid(j)}: learn it, ${gain[v]} + ${best[i + 1][j - 1]} = ${take}, or leap over ${size[v] > 1 ? `its group of ${size[v]}` : 'it'}, ${skip}. ${take > skip ? 'Learning' : take === skip ? 'Both are the same, that' : 'Leaping'} gives ${best[i][j]}.`, { now: [v], pair: group(v).slice(1) }, { now: [[i, j]], pair: [[i + 1, j - 1]], kept: [[to, j]] }, { v })
          const q = range(1, j).find((x) => best[to][x] > gain[v] + best[i + 1][x - 1])
          if (q) yield draw('fill', `With only ${pointsSaid(q)} it is the other way round: learning ${v} gives ${gain[v] + best[i + 1][q - 1]}, leaping over ${size[v] > 1 ? `its group of ${size[v]}` : 'it'} gives ${best[to][q]}. So ${best[to][q]} stands there.`, { now: [v], gone: group(v).slice(1) }, { now: [[i, q]], pair: [[i + 1, q - 1]], kept: [[to, q]] }, { v })
        }
        const chosen = [], cells = []
        for (let i = 0, j = wide - 1; i < n && j > 0;) { const v = row[i]; cells.push([i, j]); if (gain[v] + best[i + 1][j - 1] >= best[i + size[v]][j]) { chosen.push(v); i++; j-- } else i += size[v] }
        yield draw('end', `The answer stands in the first line${points > n ? ', since more points than skills are of no use' : ` at ${pointsSaid(points)}`}: ${best[0][wide - 1]}.${chosen.length ? ` Following the choices from there gives the skill${chosen.length > 1 ? 's' : ''} ${said(chosen)}.` : ''}`, { good: chosen }, { good: cells })
        return best[0][wide - 1]
      },
      code: {
        python: `
def best_skills(needs, gain, points):
    n = len(needs)
    size = [1] * n
    for v in range(n - 1, 0, -1):
        size[needs[v]] += size[v]
    row, place, free = [0] * n, [0] * n, [1] * n
    for v in range(1, n):
        place[v] = free[needs[v]]
        free[needs[v]] += size[v]
        free[v] = place[v] + 1
        row[place[v]] = v                     #@ row

    best = [[0] * (points + 1) for _ in range(n + 1)]
    for i in range(n - 1, -1, -1):
        v = row[i]
        learn, leap = best[i + 1], best[i + size[v]]
        for j in range(1, points + 1):
            best[i][j] = max(gain[v] + learn[j - 1], leap[j])   #@ fill
    return best[0][points]                    #@ end
`,
        js: `
function bestSkills(needs, gain, points) {
  const n = needs.length, size = Array(n).fill(1);
  for (let v = n - 1; v > 0; v--) size[needs[v]] += size[v];
  const row = [0], place = [0], free = Array(n).fill(1);
  for (let v = 1; v < n; v++) {
    place[v] = free[needs[v]];
    free[needs[v]] += size[v];
    free[v] = place[v] + 1;
    row[place[v]] = v;                        //@ row
  }

  const best = Array.from({ length: n + 1 }, () => Array(points + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) {
    const v = row[i], learn = best[i + 1], leap = best[i + size[v]];
    for (let j = 1; j <= points; j++) {
      best[i][j] = Math.max(gain[v] + learn[j - 1], leap[j]);   //@ fill
    }
  }
  return best[0][points];                     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int bestSkills(int[] needs, int[] gain, int points) {
    int n = needs.length;
    int[] size = new int[n], row = new int[n], place = new int[n], free = new int[n];
    Arrays.fill(size, 1);
    Arrays.fill(free, 1);
    for (int v = n - 1; v > 0; v--) size[needs[v]] += size[v];
    for (int v = 1; v < n; v++) {
      place[v] = free[needs[v]];
      free[needs[v]] += size[v];
      free[v] = place[v] + 1;
      row[place[v]] = v;                            //@ row
    }

    int[][] best = new int[n + 1][points + 1];
    for (int i = n - 1; i >= 0; i--) {
      int v = row[i];
      int[] learn = best[i + 1], leap = best[i + size[v]];
      for (int j = 1; j <= points; j++) {
        best[i][j] = Math.max(gain[v] + learn[j - 1], leap[j]);   //@ fill
      }
    }
    return best[0][points];                         //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int bestSkills(const vector<int>& needs, const vector<int>& gain, int points) {
  int n = needs.size();
  vector<int> size(n, 1), row(n), place(n), free(n, 1);
  for (int v = n - 1; v > 0; v--) size[needs[v]] += size[v];
  for (int v = 1; v < n; v++) {
    place[v] = free[needs[v]];
    free[needs[v]] += size[v];
    free[v] = place[v] + 1;
    row[place[v]] = v;                              //@ row
  }

  vector<vector<int>> best(n + 1, vector<int>(points + 1));
  for (int i = n - 1; i >= 0; i--) {
    int v = row[i];
    const vector<int>& learn = best[i + 1];
    const vector<int>& leap = best[i + size[v]];
    for (int j = 1; j <= points; j++) {
      best[i][j] = max(gain[v] + learn[j - 1], leap[j]);   //@ fill
    }
  }
  return best[0][points];                           //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the largest gains without looking at the needs',
      js: `
function bestSkills(needs, gain, points) {
  return [...gain].sort((a, b) => b - a).slice(0, points).reduce((s, x) => s + x, 0);
}
`,
    },
    {
      name: 'Always learns the best skill that is open',
      js: `
function bestSkills(needs, gain, points) {
  const learned = Array(needs.length).fill(false);
  let sum = 0;
  for (let p = 0; p < points; p++) {
    let next = -1;
    for (let v = 0; v < needs.length; v++) if (!learned[v] && (v === 0 || learned[needs[v]]) && (next < 0 || gain[v] > gain[next])) next = v;
    if (next < 0) break;
    learned[next] = true; sum += gain[next];
  }
  return sum;
}
`,
    },
    {
      name: 'Follows only one line of skills',
      js: `
function bestSkills(needs, gain, points) {
  const sum = [], count = [];
  let best = 0;
  for (let v = 0; v < needs.length; v++) {
    sum[v] = gain[v] + (v ? sum[needs[v]] : 0);
    count[v] = 1 + (v ? count[needs[v]] : 0);
    if (count[v] <= points) best = Math.max(best, sum[v]);
  }
  return best;
}
`,
    },
    {
      name: 'Takes the way with the best gain per point',
      js: `
function bestSkills(needs, gain, points) {
  const learned = Array(needs.length).fill(false);
  let sum = 0;
  for (let left = points; left > 0;) {
    let next = -1, cost = 0, worth = 0;
    for (let v = 0; v < needs.length; v++) {
      if (learned[v]) continue;
      let c = 0, w = 0;
      for (let x = v; x >= 0 && !learned[x]; x = needs[x]) { c++; w += gain[x]; }
      if (c <= left && (next < 0 || w * cost > worth * c)) { next = v; cost = c; worth = w; }
    }
    if (next < 0) break;
    for (let x = next; x >= 0 && !learned[x]; x = needs[x]) learned[x] = true;
    left -= cost; sum += worth;
  }
  return sum;
}
`,
    },
  ],
  mistakes: [
    { title: 'Forgetting what a skill needs', text: 'The largest gains often lie far down. Each of them brings along everything above it, and that costs points too.', wrong: 'Takes the largest gains without looking at the needs', shows: { needs: [-1, 0, 1], gain: [1, 1, 9], points: 2 } },
    { title: 'Seeing only the next step', text: 'A skill with a small gain may open a strong one. Whoever always takes the best that is open right now never gets there.', wrong: 'Always learns the best skill that is open', shows: { needs: [-1, 0, 0, 1], gain: [1, 1, 5, 9], points: 3 } },
    { title: 'Going down one side only', text: 'The points can be shared between several branches. A single line is best only if the good skills happen to lie on it.', wrong: 'Follows only one line of skills', shows: { needs: [-1, 0, 0], gain: [2, 3, 4], points: 3 } },
    { title: 'Trusting the average', text: 'The best gain per point sounds fair, but the last points may be left with nothing good to buy. Whether a way is worth it depends on what else the points could do.', wrong: 'Takes the way with the best gain per point', shows: { needs: [-1, 0, 0, 1, 1, 2], gain: [3, 1, 6, 9, 7, 2], points: 4 } },
  ],
  questions: [
    { q: 'What is a tree knapsack?', a: 'The question which things to pack when room is limited, with one more rule: a thing may be packed only together with the one above it in a tree. The room is the number of points here, and every thing takes one place.' },
    { q: 'What if skills cost different numbers of points?', a: 'In the last approach learning leads to `best[i + 1][j − cost]` in place of `j − 1`, and only if j is large enough. Nothing else changes. The table of a group then has to be as long as all points, because its number of skills no longer limits it.' },
    { q: 'What if there are several first skills?', a: 'Put one more skill on top that all of them need, with a gain of 0, and give one more point. It is learned in any case, and below it the choice is free.' },
    { q: 'How do I find out which skills to learn?', a: 'Walk through the finished table from place 0 with all points. If learning gave the number that stands there, note the skill and go to the next place with one point less. If not, leap over its group.' },
    { q: 'Why does joining the tables not cost n · k for every skill?', a: 'A table is never longer than its group. Small groups are joined at almost no cost, and there can be only few large ones. Counted over the whole tree, each pair of skills meets once at most, and with k points it stays at about n · k.' },
    { q: 'Can a gain be negative?', a: 'The last approach still works, because leaping over a group is always possible. The answer is then the best sum with at most k points, and it may be 0 if nothing is worth learning. In the second approach the joined tables would have to begin with a very small number in place of 0, except for 0 points, and the answer is the largest number in the last table.' },
  ],
  related: ['largest-sum-without-neighbours-in-a-tree', 'size-of-every-subtree', 'fewest-guards-for-a-tree', 'pack-a-bag-with-single-items'],
}
