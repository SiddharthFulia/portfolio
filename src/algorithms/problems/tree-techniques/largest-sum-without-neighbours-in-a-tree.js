const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
// Who learned from whom, everybody after the own teacher in `order`, and the drawing of it
function school(teacher) {
  const pupils = teacher.map(() => []), first = teacher.indexOf(-1), order = first < 0 ? [] : [first]
  teacher.forEach((t, i) => pupils[t]?.push(i))
  for (let i = 0; i < order.length; i++) order.push(...pupils[order[i]])
  const group = (v) => [v, ...pupils[v].flatMap(group)]
  return { pupils, first, order, group, tree: (tone = {}, notes) => ({ cells: range(0, teacher.length), kids: pupils, root: first, tone, ...(notes ? { notes } : {}) }) }
}
// One best choice, read from the two numbers of everybody
function chosen({ pupils, first }, stage, home) {
  const out = [], walk = (v, free) => { const comes = free && stage[v] >= home[v]; if (comes) out.push(v); pupils[v].forEach((p) => walk(p, !comes)) }
  walk(first, true)
  return out
}

export default {
  rank: 290,
  title: 'Largest sum without neighbours in a tree',
  known: ['maximum weight independent set on a tree'],
  also: ['house robber on a tree', 'tree dp with take and skip', 'party without direct bosses', 'include exclude on a tree'],
  level: 'medium',
  sections: ['binary-trees', 'dp-advanced'],
  tags: ['tree', 'dynamic programming', 'depth-first search', 'recursion'],
  topics: ['trees'],
  about: 'Choose nodes of a tree so that no two chosen ones are linked directly and their values add up to as much as possible.',

  task: [
    'In an old school for magicians everybody has learned from exactly one other, all but the founder, who learned from nobody. `teacher[i]` is the number of the one who taught magician `i`, and -1 for the founder. Magician `i` on the stage brings `applause[i]` points.',
    'You plan an evening and may invite as many magicians as you like. But nobody shares an evening with the one who taught them: the tricks are the same, and the audience would notice. Return the largest number of points an evening can bring.',
  ],
  call: {
    name: 'bestEvening',
    takes: {
      teacher: { type: 'int[]', label: 'Teacher of each magician', min: -1, max: 49999, least: 1, upTo: 50000, most: 8 },
      applause: { type: 'int[]', label: 'Applause for each magician', min: 0, max: 1000, least: 1, upTo: 50000, most: 8 },
    },
    gives: 'int',
    valid({ teacher, applause }) {
      if (teacher.length !== applause.length) return 'Both lists need one entry for each magician.'
      if (teacher.filter((t) => t === -1).length !== 1) return 'Exactly one magician has no teacher. Write -1 there.'
      if (teacher.some((t) => t >= teacher.length)) return `The magicians have the numbers 0 to ${teacher.length - 1}.`
      if (school(teacher).order.length < teacher.length) return 'Some magicians have learned from each other in a circle. Everybody has to lead back to the founder.'
      return undefined
    },
  },
  examples: [
    { in: { teacher: [2, 0, -1, 4, 0, 2, 4], applause: [6, 4, 8, 5, 9, 3, 6] }, out: 23, why: 'Magicians 2, 1, 3 and 6 bring 8 + 4 + 5 + 6 = 23. Magician 4 has the most applause of all and stays at home.' },
    { in: { teacher: [1, 3, 0, -1], applause: [2, 1, 9, 9] }, out: 18, why: 'The founder 3 and magician 2 at the other end. The two between them both stay at home.' },
    { in: { teacher: [-1, 0, 0, 0], applause: [7, 3, 2, 4] }, out: 9, why: 'Three pupils of the same teacher may come together: 3 + 2 + 4 is more than the 7 of the founder.' },
  ],
  limits: [
    { is: '1 to 50,000 magicians', so: 'With 40 pupils of the founder alone there are over a trillion possible evenings. They cannot be tried one by one.' },
    { is: '0 to 1,000 points for each', so: 'Nobody makes an evening worse. The answer is at most 50 million and fits into 32 bits.', met: ({ applause }) => applause.includes(1000) },
  ],
  hints: [
    'Look at the founder only. Either the founder comes or stays at home. What does each of the two mean for the direct pupils?',
    'If somebody stays at home, the pupils are free: each may come or not, whichever brings more. If somebody comes, the pupils have to stay at home.',
    'So one number for each magician is not enough. Note two for everybody together with all below: the best with this magician on stage and the best without. Begin with those who have no pupils.',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'teachers above, below each circle the applause' } },
    *steps({ teacher, applause }) {
      const { tree } = school(teacher), draw = (say, tone) => ({ say, tree: tree(tone, applause) })
      yield draw('Seven magicians. A line leads from each teacher down to the pupils. The founder of the school is 2.', { now: [2] })
      yield draw('Magician 4 brings the most, 9. If 4 comes, then neither the teacher 0 nor the pupils 3 and 6 may.', { now: [4], bad: [0, 3, 6] })
      yield draw('Then 2 and 1 can join: 9 + 8 + 4 = 21. Can it be more?', { pair: [4, 2, 1], gone: [0, 3, 5, 6] })
      yield draw('Yes. Without 4 both pupils of 4 may come: 8 + 4 + 5 + 6 = 23.', { good: [2, 1, 3, 6], gone: [0, 4, 5] })
      yield draw('Here 0 and 4 both stay at home, though one taught the other. That is allowed. No evening brings more than 23.', { good: [2, 1, 3, 6], bad: [0, 4], gone: [5] })
    },
  },
  cases: [
    { name: 'Only the founder', in: { teacher: [-1], applause: [6] } },
    { name: 'Founder and one pupil', in: { teacher: [1, -1], applause: [5, 4] } },
    { name: 'No applause for anybody', in: { teacher: [-1, 0, 0, 1], applause: [0, 0, 0, 0] } },
    { name: 'Everybody brings the same', in: { teacher: [-1, 0, 1, 2, 3, 4, 5], applause: [5, 5, 5, 5, 5, 5, 5] } },
    { name: 'The founder outweighs all pupils', in: { teacher: [3, 3, 3, -1, 3], applause: [2, 3, 1, 9, 2] } },
    { name: 'Two stay at home twice', in: { teacher: [-1, 0, 1, 2, 3, 4, 5], applause: [9, 1, 1, 9, 1, 2, 9] } },
    { name: 'A better pupil below each teacher', in: { teacher: [-1, 0, 0, 1, 2, 3, 4], applause: [1, 5, 4, 6, 6, 9, 3] } },
    { name: 'Most applause possible', in: { teacher: [-1, 0, 0, 1, 1, 2, 2], applause: [1000, 1000, 1000, 1000, 1000, 1000, 1000] } },
  ],
  large: [1000, 50000],
  random(r, n) {
    const small = n === undefined, count = small ? r.int(1, 8) : n, near = r.chance(0.5), names = r.shuffle(range(0, count)), teacher = Array(count).fill(-1)
    for (let i = 1; i < count; i++) teacher[names[i]] = names[r.int(near ? Math.max(0, i - 3) : 0, i - 1)]
    return { teacher, applause: r.list(count, () => r.int(0, small ? 9 : 1000)) }
  },
  worst: (n) => ({ teacher: range(-1, n - 1), applause: range(0, n).map((i) => (i * 37) % 101) }),

  approaches: [
    {
      id: 'come-or-stay-at-home',
      name: 'Try both for the founder, then further down',
      time: 'O(2ⁿ)', space: 'O(n)',
      cost: 'In a row of teachers and pupils everybody asks the next one and the one after. So one magician more makes about 1.6 times the work, and with 50 it is already billions of calls.',
      idea: [
        'Call a magician together with everybody further down a group. The question is: what can the group of the founder bring at most?',
        'If the founder stays at home, the pupils are free. Then add up the best of the group of each pupil.',
        'If the founder comes, the pupils stay at home, but their pupils are free again. Then take the applause of the founder and add the best of the groups two steps further down. The larger one of both sums is the answer, and for each smaller group the same question is asked again.',
      ],
      right: 'The founder either comes or not, there is no third way. In both cases the groups that are left have nothing to do with each other: no magician of one has taught one of the other. So each can be filled as well as possible for itself, and the sums add up.',
      use: 'To understand the question and to check other solutions. The two ways below ask exactly the same, but only once for each group.',
      views: { tree: { type: 'tree', label: 'teachers above, pupils below' }, table: { type: 'grid', label: 'applause, and how often each was asked' } },
      *steps({ teacher, applause }) {
        const s = school(teacher), { pupils, first, tree } = s, names = range(0, teacher.length), asked = names.map(() => 0)
        const draw = (at, say, tone, v, vars = {}) => ({ at, say, vars: { v, ...vars }, tree: tree(tone), table: { rows: [applause, asked], left: ['own', 'asked'], top: names, tone: { now: [[1, v]] } } })
        function* best(v, at, why, path) {
          asked[v]++
          if (!pupils[v].length) {
            yield draw([at, 'better'], `${why}${v} has no pupils, so the best is to let ${v} come: ${applause[v]}.${asked[v] > 1 ? ` That was asked ${asked[v] === 2 ? 'once' : `${asked[v] - 1} times`} before.` : ''}`, { now: [v], pair: path }, v, { best: applause[v] })
            return applause[v]
          }
          yield draw(at, `${why}What does the group of ${v} bring at most?${asked[v] > 1 ? ` It is question number ${asked[v]} for this group.` : ''}`, { now: [v], pair: path }, v)
          let home = 0, stage = applause[v]
          for (const p of pupils[v]) {
            home += yield* best(p, 'home', `If ${v} stays at home, ${p} is free. `, [...path, v])
            for (const q of pupils[p]) stage += yield* best(q, 'stage', `If ${v} comes, ${p} stays at home and ${q} is free. `, [...path, v])
          }
          yield draw('better', `Group of ${v}: ${home} points if ${v} stays at home, ${stage} if ${v} comes. The better one is ${Math.max(home, stage)}.`, { [stage >= home ? 'good' : 'gone']: [v], pair: path }, v, { home, stage })
          return Math.max(home, stage)
        }
        return yield* best(first, 'begin', `A group is a magician with everybody further down. `, [])
      },
      code: {
        python: `
def best_evening(teacher, applause):
    pupils = [[] for _ in teacher]
    for i, t in enumerate(teacher):
        if t >= 0:
            pupils[t].append(i)

    def best(v):
        home, stage = 0, applause[v]
        for p in pupils[v]:
            home += best(p)               #@ home
            for q in pupils[p]:
                stage += best(q)          #@ stage
        return max(home, stage)           #@ better

    return best(teacher.index(-1))        #@ begin
`,
        js: `
function bestEvening(teacher, applause) {
  const pupils = teacher.map(() => []);
  teacher.forEach((t, i) => { if (t >= 0) pupils[t].push(i); });

  function best(v) {
    let home = 0, stage = applause[v];
    for (const p of pupils[v]) {
      home += best(p);                              //@ home
      for (const q of pupils[p]) stage += best(q);  //@ stage
    }
    return Math.max(home, stage);                   //@ better
  }

  return best(teacher.indexOf(-1));                 //@ begin
}
`,
        java: `
import java.util.*;

class Solution {
  static int bestEvening(int[] teacher, int[] applause) {
    List<List<Integer>> pupils = new ArrayList<>();
    for (int i = 0; i < teacher.length; i++) pupils.add(new ArrayList<>());
    int first = 0;
    for (int i = 0; i < teacher.length; i++) {
      if (teacher[i] < 0) first = i;
      else pupils.get(teacher[i]).add(i);
    }
    return best(first, pupils, applause);           //@ begin
  }

  static int best(int v, List<List<Integer>> pupils, int[] applause) {
    int home = 0, stage = applause[v];
    for (int p : pupils.get(v)) {
      home += best(p, pupils, applause);            //@ home
      for (int q : pupils.get(p)) {
        stage += best(q, pupils, applause);         //@ stage
      }
    }
    return Math.max(home, stage);                   //@ better
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int best(int v, const vector<vector<int>>& pupils, const vector<int>& applause) {
  int home = 0, stage = applause[v];
  for (int p : pupils[v]) {
    home += best(p, pupils, applause);              //@ home
    for (int q : pupils[p]) stage += best(q, pupils, applause);   //@ stage
  }
  return max(home, stage);                          //@ better
}

int bestEvening(const vector<int>& teacher, const vector<int>& applause) {
  int n = teacher.size(), first = 0;
  vector<vector<int>> pupils(n);
  for (int i = 0; i < n; i++) {
    if (teacher[i] < 0) first = i;
    else pupils[teacher[i]].push_back(i);
  }
  return best(first, pupils, applause);             //@ begin
}
`,
      },
    },
    {
      id: 'note-the-best-of-each-group',
      name: 'Note the best of each group',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each magician is looked at once and hands the result on to at most two others. Finding the order costs one walk.',
      idea: [
        'The same groups were asked about again and again. Work each one out once, those without pupils first, and note the best.',
        'For every magician two sums grow: `home`, if this one stays at home, and `stage`, if this one comes. `stage` begins with the own applause.',
        'When the best of a group is known, it goes to two places. The teacher needs it in case the teacher stays at home. The teacher of the teacher needs it in case that one comes, for then the one between them stays at home.',
      ],
      right: 'Everybody is treated after all who are further down, so both sums are complete when they are compared. They contain the same groups as in the first way, each exactly once: the direct pupils for staying at home, the pupils of the pupils for coming.',
      use: 'When a solution that tries and asks again already exists. Noting the answers takes a few lines and turns years into milliseconds.',
      views: { tree: { type: 'tree', label: 'in blue the group that is worked out' }, table: { type: 'grid', label: 'one column for each magician' } },
      *steps({ teacher, applause }) {
        const s = school(teacher), { pupils, order, group, tree } = s, names = range(0, teacher.length), home = names.map(() => 0), stage = [...applause], best = names.map(() => null)
        const draw = (at, say, tone, marks, vars = {}) => ({ at, say, vars, tree: tree(tone), table: { rows: [home, stage, best], left: ['home', 'stage', 'best'], top: names, tone: marks } })
        yield draw('begin', 'A group is a magician with everybody further down. Wanted: the best of each group, once. stage begins with the own applause, home with 0.', {}, { pair: names.map((i) => [1, i]) })
        for (const v of [...order].reverse()) {
          const t = teacher[v], tt = t < 0 ? -1 : teacher[t]
          best[v] = Math.max(home[v], stage[v])
          yield draw('compare', `${pupils[v].length ? `Everyone below ${v} is done` : `${v} has no pupils`}: ${home[v]} points if ${v} stays at home, ${stage[v]} if ${v} comes. The best of this group is ${best[v]}.`, { pair: group(v).slice(1), now: [v] }, { pair: [[0, v], [1, v]], now: [[2, v]] }, { v })
          if (t < 0) break
          home[t] += best[v]
          if (tt >= 0) stage[tt] += best[v]
          yield draw(tt < 0 ? 'give' : ['give', 'jump'], `If ${t} stays at home, ${v} is free. So these ${best[v]} points count there.${tt < 0 ? '' : ` If ${tt} comes, ${t} stays at home and ${v} is free as well. So they count there too.`}`, { pair: group(v), now: tt < 0 ? [t] : [t, tt] }, { pair: [[2, v]], now: tt < 0 ? [[0, t]] : [[0, t], [1, tt]] }, { v })
        }
        const answer = best[order[0]], out = chosen(s, stage, home)
        yield draw('end', `The group of the founder is the whole school. Its best is ${answer}, for example with ${out.join(', ')}.`, { good: out }, { good: [[2, order[0]]] })
        return answer
      },
      code: {
        python: `
def best_evening(teacher, applause):
    pupils = [[] for _ in teacher]
    for i, t in enumerate(teacher):
        if t >= 0:
            pupils[t].append(i)
    order = [teacher.index(-1)]
    for v in order:
        order.extend(pupils[v])

    home, stage = [0] * len(teacher), applause[:]   #@ begin
    best = 0
    for v in reversed(order):
        best = max(home[v], stage[v])     #@ compare
        t = teacher[v]
        if t >= 0:
            home[t] += best               #@ give
            if teacher[t] >= 0:
                stage[teacher[t]] += best     #@ jump
    return best                           #@ end
`,
        js: `
function bestEvening(teacher, applause) {
  const pupils = teacher.map(() => []);
  teacher.forEach((t, i) => { if (t >= 0) pupils[t].push(i); });
  const order = [teacher.indexOf(-1)];
  for (let i = 0; i < order.length; i++) {
    for (const p of pupils[order[i]]) order.push(p);
  }

  const home = teacher.map(() => 0), stage = [...applause];   //@ begin
  let best = 0;
  for (let i = order.length - 1; i >= 0; i--) {
    const v = order[i], t = teacher[v];
    best = Math.max(home[v], stage[v]);             //@ compare
    if (t < 0) continue;
    home[t] += best;                                //@ give
    if (teacher[t] >= 0) stage[teacher[t]] += best; //@ jump
  }
  return best;                                      //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int bestEvening(int[] teacher, int[] applause) {
    int n = teacher.length, end = 0, best = 0;
    List<List<Integer>> pupils = new ArrayList<>();
    for (int i = 0; i < n; i++) pupils.add(new ArrayList<>());
    int[] order = new int[n];
    for (int i = 0; i < n; i++) {
      if (teacher[i] < 0) order[end++] = i;
      else pupils.get(teacher[i]).add(i);
    }
    for (int i = 0; i < end; i++) {
      for (int p : pupils.get(order[i])) order[end++] = p;
    }

    int[] home = new int[n], stage = applause.clone();   //@ begin
    for (int i = n - 1; i >= 0; i--) {
      int v = order[i], t = teacher[v];
      best = Math.max(home[v], stage[v]);           //@ compare
      if (t < 0) continue;
      home[t] += best;                              //@ give
      if (teacher[t] >= 0) stage[teacher[t]] += best;    //@ jump
    }
    return best;                                    //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int bestEvening(const vector<int>& teacher, const vector<int>& applause) {
  int n = teacher.size(), best = 0;
  vector<vector<int>> pupils(n);
  vector<int> order;
  for (int i = 0; i < n; i++) {
    if (teacher[i] < 0) order.push_back(i);
    else pupils[teacher[i]].push_back(i);
  }
  for (int i = 0; i < n; i++) {
    for (int p : pupils[order[i]]) order.push_back(p);
  }

  vector<int> home(n), stage = applause;            //@ begin
  for (int i = n - 1; i >= 0; i--) {
    int v = order[i], t = teacher[v];
    best = max(home[v], stage[v]);                  //@ compare
    if (t < 0) continue;
    home[t] += best;                                //@ give
    if (teacher[t] >= 0) stage[teacher[t]] += best; //@ jump
  }
  return best;                                      //@ end
}
`,
      },
    },
    {
      id: 'two-numbers-for-everybody',
      name: 'Two numbers for everybody',
      time: 'O(n)', space: 'O(n)',
      cost: 'One walk for the order and one back through it. For each magician there are two additions and one comparison.',
      idea: [
        'Note two numbers for every magician: `on`, the best for this magician and all further down if this one is on stage, and `off`, the best if this one stays at home.',
        'Whoever has no pupils begins with `on` = the own applause and `off` = 0.',
        'Then everybody reports both numbers to the teacher. A teacher on stage may use only `off`. A teacher at home may use the larger one, separately for each pupil.',
      ],
      right: 'For what happens further up only one thing about a magician matters: on stage or not. So the best for both cases is all the teacher has to know, the choices further down can be forgotten. Pupils of one teacher do not disturb each other, therefore their numbers may be added.',
      use: 'The usual form for choices on trees. It also fits other rules, for example a third number for “at home, but a pupil watches the stage”.',
      views: { tree: { type: 'tree', label: 'in blue who reports, in orange the teacher' }, table: { type: 'grid', label: 'one column for each magician' } },
      *steps({ teacher, applause }) {
        const s = school(teacher), { order, pupils, tree } = s, names = range(0, teacher.length), on = [...applause], off = names.map(() => 0), done = []
        const draw = (at, say, tone, marks, vars = {}) => ({ at, say, vars, tree: tree({ kept: [...done], ...tone }), table: { rows: [applause, on, off], left: ['own', 'on', 'off'], top: names, tone: marks } })
        yield draw('begin', 'Two numbers for everybody, with all further down: on is the best if this magician is on stage, off if not. Everyone begins alone: own applause, or 0.', {}, { pair: names.map((i) => [1, i]) })
        for (const v of [...order].reverse().slice(0, -1)) {
          const t = teacher[v], better = Math.max(on[v], off[v]), a = on[t], b = off[t], more = on[v] > off[v]
          on[t] += off[v]
          yield draw('on', `${v} reports to ${t}: ${on[v]} points on stage, ${off[v]} at home. With ${t} on stage, ${v} has to stay at home, so add the ${off[v]}: ${a} + ${off[v]} = ${on[t]}.`, { pair: [v], now: [t] }, { bad: [[1, v]], pair: [[2, v]], now: [[1, t]] }, { v, t })
          off[t] += better
          done.push(v)
          yield draw('off', `With ${t} at home, ${v} is free to come or not. ${on[v] === off[v] ? `Both bring ${better}` : `${more ? 'On stage' : 'At home'} it is more, ${better} points`}: ${b} + ${better} = ${off[t]}.`, { pair: [v], now: [t] }, { pair: [[more ? 1 : 2, v]], now: [[2, t]] }, { v, t })
        }
        const f = order[0], answer = Math.max(on[f], off[f]), out = chosen(s, on, off)
        yield draw('end', `${pupils[f].length ? 'All reports have arrived at the founder' : 'There is only the founder'}: ${on[f]} with ${f} on stage, ${off[f]} without. The larger one is ${answer}, for example with ${out.join(', ')}.`, { kept: [], good: out }, { good: [[on[f] >= off[f] ? 1 : 2, f]] })
        return answer
      },
      code: {
        python: `
def best_evening(teacher, applause):
    pupils = [[] for _ in teacher]
    for i, t in enumerate(teacher):
        if t >= 0:
            pupils[t].append(i)
    order = [teacher.index(-1)]
    for v in order:
        order.extend(pupils[v])

    on, off = applause[:], [0] * len(teacher)   #@ begin
    for v in reversed(order[1:]):
        t = teacher[v]
        on[t] += off[v]                   #@ on
        off[t] += max(on[v], off[v])      #@ off
    return max(on[order[0]], off[order[0]])     #@ end
`,
        js: `
function bestEvening(teacher, applause) {
  const pupils = teacher.map(() => []);
  teacher.forEach((t, i) => { if (t >= 0) pupils[t].push(i); });
  const order = [teacher.indexOf(-1)];
  for (let i = 0; i < order.length; i++) {
    for (const p of pupils[order[i]]) order.push(p);
  }

  const on = [...applause], off = teacher.map(() => 0);   //@ begin
  for (let i = order.length - 1; i > 0; i--) {
    const v = order[i], t = teacher[v];
    on[t] += off[v];                                //@ on
    off[t] += Math.max(on[v], off[v]);              //@ off
  }
  return Math.max(on[order[0]], off[order[0]]);     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int bestEvening(int[] teacher, int[] applause) {
    int n = teacher.length, end = 0;
    List<List<Integer>> pupils = new ArrayList<>();
    for (int i = 0; i < n; i++) pupils.add(new ArrayList<>());
    int[] order = new int[n];
    for (int i = 0; i < n; i++) {
      if (teacher[i] < 0) order[end++] = i;
      else pupils.get(teacher[i]).add(i);
    }
    for (int i = 0; i < end; i++) {
      for (int p : pupils.get(order[i])) order[end++] = p;
    }

    int[] on = applause.clone(), off = new int[n];  //@ begin
    for (int i = n - 1; i > 0; i--) {
      int v = order[i], t = teacher[v];
      on[t] += off[v];                              //@ on
      off[t] += Math.max(on[v], off[v]);            //@ off
    }
    return Math.max(on[order[0]], off[order[0]]);   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int bestEvening(const vector<int>& teacher, const vector<int>& applause) {
  int n = teacher.size();
  vector<vector<int>> pupils(n);
  vector<int> order;
  for (int i = 0; i < n; i++) {
    if (teacher[i] < 0) order.push_back(i);
    else pupils[teacher[i]].push_back(i);
  }
  for (int i = 0; i < n; i++) {
    for (int p : pupils[order[i]]) order.push_back(p);
  }

  vector<int> on = applause, off(n);                //@ begin
  for (int i = n - 1; i > 0; i--) {
    int v = order[i], t = teacher[v];
    on[t] += off[v];                                //@ on
    off[t] += max(on[v], off[v]);                   //@ off
  }
  return max(on[order[0]], off[order[0]]);          //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes every second level',
      js: `
function bestEvening(teacher, applause) {
  const pupils = teacher.map(() => []);
  teacher.forEach((t, i) => { if (t >= 0) pupils[t].push(i); });
  const sums = [0, 0];
  let level = [teacher.indexOf(-1)];
  for (let deep = 0; level.length; deep++) {
    for (const v of level) sums[deep % 2] += applause[v];
    level = level.flatMap((v) => pupils[v]);
  }
  return Math.max(...sums);
}
`,
    },
    {
      name: 'Invites the one with the most applause first',
      js: `
function bestEvening(teacher, applause) {
  const pupils = teacher.map(() => []);
  teacher.forEach((t, i) => { if (t >= 0) pupils[t].push(i); });
  const out = teacher.map(() => false);
  let points = 0;
  for (const v of [...teacher.keys()].sort((a, b) => applause[b] - applause[a])) {
    if (out[v]) continue;
    points += applause[v];
    if (teacher[v] >= 0) out[teacher[v]] = true;
    for (const p of pupils[v]) out[p] = true;
  }
  return points;
}
`,
    },
    {
      name: 'Goes upwards and invites whoever is still allowed',
      js: `
function bestEvening(teacher, applause) {
  const pupils = teacher.map(() => []);
  teacher.forEach((t, i) => { if (t >= 0) pupils[t].push(i); });
  const order = [teacher.indexOf(-1)], taken = teacher.map(() => false);
  for (const v of order) for (const p of pupils[v]) order.push(p);
  let points = 0;
  for (const v of order.reverse()) {
    if (pupils[v].some((p) => taken[p])) continue;
    taken[v] = true;
    points += applause[v];
  }
  return points;
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking turns level by level', text: 'Two levels in a row may stay at home, and in one part of the school it may be other levels than in another. When a teacher stays at home, the pupils are allowed to come, but they do not have to.', wrong: 'Takes every second level', shows: { teacher: [-1, 0, 1, 2], applause: [5, 1, 1, 5] } },
    { title: 'Beginning with the largest applause', text: 'One strong magician can keep away a teacher and many pupils who together bring more. Which choice was right shows only when both ways are added up to the end.', wrong: 'Invites the one with the most applause first', shows: { teacher: [-1, 0, 0], applause: [5, 4, 3] } },
    { title: 'Inviting everyone without pupils', text: 'If all magicians bring the same, those without pupils are a good choice. With different applause a teacher can bring more than all pupils together. So the values have to be compared.', wrong: 'Goes upwards and invites whoever is still allowed', shows: { teacher: [-1, 0, 0], applause: [9, 1, 2] } },
    { title: 'Reporting only the better number', text: 'If a pupil hands up only the better one of both numbers, a teacher on stage cannot tell whether the pupil is in it. Hand up both, or keep the sum without the pupil in a place of its own.' },
  ],
  questions: [
    { q: 'What is an independent set?', a: 'A choice of nodes in which no two are linked directly. Here the nodes have values, and the choice with the largest sum is wanted. For trees that takes one walk. For graphs of any shape nobody knows a way that is always quick.' },
    { q: 'How do I find out who is invited?', a: 'Go down again from the founder. Whoever is allowed to come does so if the number for being on stage is the larger one. The pupils of an invited magician stay at home, those of all others are allowed to come.' },
    { q: 'Does it matter who is the root?', a: 'No. The rule only says that two linked nodes do not go together, and that is the same from both sides. You can hang the tree from any node and get the same sum.' },
    { q: 'What if applause can be negative?', a: 'The two numbers still work. Whoever would make the evening worse stays at home, since the number for that is never below 0. Only decide whether an evening with nobody on stage counts as an answer.' },
    { q: 'Is one walk with function calls possible?', a: 'Yes, a function that gives back both numbers for a magician is even shorter. But in a row of 50,000 magicians it calls itself 50,000 times in a row. Python stops after about 1,000, therefore the list with the order is used here.' },
  ],
  related: ['largest-sum-without-neighbours', 'best-path-in-a-tree', 'longest-way-in-a-tree-with-lengths', 'sum-of-distances-to-all-nodes'],
}
