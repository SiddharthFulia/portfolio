const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
// The left and right child of each place in the list, null for a gap.
function kidsOf(cells) {
  const kids = cells.map(() => [null, null])
  let at = 1
  cells.forEach((v, i) => { if (v !== null) for (const side of [0, 1]) { if (at < cells.length && cells[at] !== null) kids[i][side] = at; at++ } })
  return kids
}
// The places of a tree from left to right.
function across(cells) {
  const kids = kidsOf(cells), out = [], open = []
  let i = 0
  while (i !== null || open.length) {
    while (i !== null) { open.push(i); i = kids[i][0] }
    const top = open.pop()
    out.push(top)
    i = kids[top][1]
  }
  return out
}
// The same shape with the seats 1, 2, 3 … from left to right.
function seated(cells) { const out = [...cells]; across(cells).forEach((i, k) => { out[i] = k + 1 }); return out }
// left[v], right[v] and boss[v] for every seat, 0 for nobody, and the top.
function team(cells) {
  const n = cells.filter((v) => v !== null).length, t = { n, left: Array(n + 1).fill(0), right: Array(n + 1).fill(0), boss: Array(n + 1).fill(0), top: cells[0] }
  kidsOf(cells).forEach(([a, b], i) => { if (a !== null) { t.left[cells[i]] = cells[a]; t.boss[cells[a]] = cells[i] } if (b !== null) { t.right[cells[i]] = cells[b]; t.boss[cells[b]] = cells[i] } })
  return t
}
// v rises over its boss. false if it has none.
function rise(t, v) {
  const p = t.boss[v], g = t.boss[p]
  if (!p) return false
  if (t.left[p] === v) { const inner = t.right[v]; t.left[p] = inner; if (inner) t.boss[inner] = p; t.right[v] = p } else { const inner = t.left[v]; t.right[p] = inner; if (inner) t.boss[inner] = p; t.left[v] = p }
  t.boss[p] = v
  t.boss[v] = g
  if (!g) t.top = v
  else if (t.left[g] === p) t.left[g] = v
  else t.right[g] = v
  return true
}
// The turns that comb a team into a line: who rises over whom, in this order.
function combed(cells) {
  const t = team(cells), out = []
  for (let v = t.top; v;) { const l = t.left[v]; if (!l) { v = t.right[v]; continue } out.push([l, v]); rise(t, l); v = l }
  return out
}
const picture = (t, tone = {}) => ({ cells: range(1, t.n + 1), kids: range(1, t.n + 1).map((v) => [t.left[v], t.right[v]].map((x) => (x ? x - 1 : null))), root: t.top - 1, tone: Object.fromEntries(Object.entries(tone).map(([k, list]) => [k, list.map((v) => v - 1)])) })
const line = (t) => { const out = []; for (let v = t.top; v; v = t.right[v]) out.push(v); return out }
const chain = (n, side) => { const out = [0]; for (let i = 1; i < n; i++) out.push(...(side(i) ? [null, 0] : i < n - 1 ? [0, null] : [0])); return out }

export default {
  rank: 12027,
  title: 'Turn one tree into another',
  known: ['tree rotation'],
  also: ['binary tree rotations', 'rotate a tree into another shape', 'vine and backbone', 'rotation distance upper bound'],
  level: 'hard',
  sections: ['search-trees'],
  parts: { 'binary-trees': 'shapes-of-trees' },
  tags: ['tree', 'greedy', 'stack', 'depth-first search'],
  topics: ['trees', 'bst', 'balanced-trees'],
  about: 'In a team, one promotion swaps somebody with the boss above. Find a row of promotions that leads to the new plan.',

  task: [
    'In a team everybody leads at most two others directly, one on the left and one on the right. All n people sit in one long row, with the seats 1 to n. Whoever sits in seat v has only smaller numbers in the whole group on the left, and only larger ones in the group on the right. So the team is a binary tree.',
    'A **promotion** of v lets v take the place of p, the boss directly above. If v was on the left of p, then p goes to the right side of v, and the group that v had on the right becomes the left group of p. If v was on the right, it is the other way round. Nothing else changes.',
    'You get the team as it is `now` and the `plan` for it, both with the same n people. Return a list of promotions that turns the one into the other, done in this order, each as the number of the one who rises. It may have **at most 2n** entries. It need not be the shortest one, and every list that works is right.',
  ],
  call: {
    name: 'promote',
    takes: {
      now: { type: 'tree', label: 'Team now, level by level', min: 1, max: 100000, least: 1, upTo: 100000, most: 8 },
      plan: { type: 'tree', label: 'The plan, level by level', min: 1, max: 100000, least: 1, upTo: 100000, most: 8 },
    },
    gives: 'int[]',
    valid({ now, plan }) {
      for (const cells of [now, plan]) if (across(cells).some((i, k) => cells[i] !== k + 1)) return 'In both teams the seats from left to right have to be 1, 2, 3 and so on.'
      return now.filter((v) => v !== null).length === plan.filter((v) => v !== null).length ? undefined : 'Both teams need the same number of people.'
    },
  },
  same(got, want, { now, plan }) {
    const t = team(now), goal = team(plan)
    if (!Array.isArray(got) || got.length > 2 * t.n) return false
    for (const v of got) if (!Number.isInteger(v) || v < 1 || v > t.n || !rise(t, v)) return false
    return t.top === goal.top && t.left.every((x, v) => x === goal.left[v] && t.right[v] === goal.right[v])
  },
  examples: [
    { in: { now: [5, 2, null, 1, 4, null, null, 3], plan: [4, 3, 5, 1, null, null, null, null, 2] }, out: [2, 1, 4, 3, 3, 3, 4], why: 'After 2, 1, 4 and 3 have risen, 1 is at the top, and below it follow 2, 3, 4 and 5, each on the right. Then 3 rises twice and 4 once. That makes 7 promotions, and 10 are allowed.' },
    { in: { now: [1, null, 2], plan: [2, 1] }, out: [2], why: '2 rises over 1. The boss 1 now sits on the left of 2.' },
    { in: { now: [2, 1, 3], plan: [2, 1, 3] }, out: [], why: 'Nothing has to change. With [1, 2] the list would be longer, but right as well.' },
  ],
  limits: [
    { is: '1 to 100,000 people', so: 'Nobody can search through all shapes. Even for 20 people there are more than six billion.' },
    { is: 'Up to 100,000 levels', so: 'A team can be one long line. So walk without a recursion, and do not go down from the top again for each promotion.', met: ({ now }) => { const t = team(now), deep = [0]; if (t.n < 100000) return false; let v = t.top, k = 0; while (v) { k++; if (t.left[v] && t.right[v]) return false; v = t.left[v] || t.right[v] } return deep.length && k === 100000 } },
    { is: 'At most twice as many promotions as people', so: 'One promotion for each person on the way there and one on the way back is fine. Whoever puts the plan together from the top down can need far more.' },
  ],
  hints: [
    'Going straight from one shape to the other is hard to plan. Is there a shape that you can reach from every team, and always in the same way?',
    'Take the line in which 1 is at the top and everybody has the next one on the right. How do you get there, if each promotion should put one more person into this line?',
    'A promotion can be taken back: who has to rise then? So you also know a way from the line to the plan. In which order do you take its steps?',
  ],
  asks: {
    views: { team: { type: 'tree', label: 'the team' }, plan: { type: 'tree', label: 'the plan' } },
    *steps({ now, plan }) {
      const t = team(now), goal = picture(team(plan))
      const draw = (say, tone) => ({ say, team: picture(t, tone), plan: goal })
      yield draw('The team now, and below it the plan. From left to right both read 1, 2, 3, 4, 5.')
      yield draw('Say 2 is promoted. Its boss is 5, and it has a group on the right: 4 with 3.', { now: [2], pair: [5], good: [4, 3] })
      rise(t, 2)
      yield draw('2 is at the top now, and 5 went down to its right. The group of 4 changed over to 5.', { now: [2], pair: [5], good: [4, 3] })
      rise(t, 5)
      yield draw('If 5 rises now, everything is as before. So each promotion can be taken back with another one.', { now: [5], pair: [2], good: [4, 3] })
      yield draw('Find a list of promotions that leads to the plan. For 5 people it may have up to 10 entries.', {})
    },
  },
  hidden: [
    { name: 'One person', in: { now: [1], plan: [1] }, breaks: 'Promoting somebody in any case. Nobody has a boss here, so the list must be empty.' },
    { name: 'A line that turns over', in: { now: [3, 2, null, 1], plan: [1, null, 2, null, 3] }, breaks: 'Going on to the right after the first promotion. Then 1 still hangs on the left of 2.', catches: ['Looks only once at each place'] },
    { name: 'The way back', in: { now: [1, null, 2, null, 3, null, 4], plan: [4, 3, null, 2, null, 1] }, breaks: 'Taking the turns of the plan in the order in which they were found. The last one has to be undone first.', catches: ['Goes back in the same order', 'Promotes the same people on the way back'] },
    { name: 'From one end to the other', in: { now: [1, null, 2, null, 3, null, 4, null, 5, null, 6], plan: [6, 5, null, 4, null, 3, null, 2, null, 1] }, breaks: 'Bringing each boss of the plan to its place from the top down. That takes 5 + 4 + 3 + 2 + 1 promotions, and only 12 are allowed.', catches: ['Brings up one boss after the other'] },
    { name: 'A group that changes the boss', in: { now: [4, 1, null, null, 3, 2], plan: [2, 1, 4, null, null, 3] }, breaks: 'Forgetting the group in between. 3 and 2 hang on the right of 1, and when 1 rises they go over to 4.', catches: ['Looks only once at each place', 'Promotes the same people on the way back'] },
    { name: 'Two full levels below the top', in: { now: [4, 2, 6, 1, 3, 5, 7], plan: [7, 5, null, 3, 6, 1, 4, null, null, null, 2] }, breaks: 'Naming the one who rose instead of the one who went down when you take a promotion back.', catches: ['Promotes the same people on the way back', 'Looks only once at each place'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Starting at the top again after every promotion. The line gets longer and longer, and most of the time goes into walking along it.', catches: ['Goes back in the same order', 'Looks only once at each place'] },
    { name: 'Largest size, no promotion to spare', size: 100000, make: (r, n) => ({ now: seated(chain(n, () => false)), plan: seated(chain(n, (i) => i > n >> 1)) }), breaks: 'Wasting promotions. Combing these two teams takes 199,998 promotions, and 200,000 are allowed. There is no room for a detour.', catches: ['Brings up one boss after the other'] },
    { name: 'Largest size, zigzag to zigzag', size: 100000, make: (r, n) => ({ now: seated(chain(n, (i) => i % 2)), plan: seated(chain(n, (i) => i % 2 === 0)) }), breaks: 'A recursion. Both teams have 100,000 levels, and every second person has the group on the other side.', catches: ['Goes back in the same order', 'Promotes the same people on the way back', 'Looks only once at each place'] },
    { name: 'Largest size, line to full levels', size: 100000, make: (r, n) => ({ now: seated(chain(n, () => true)), plan: seated(Array(n).fill(0)) }), breaks: 'Bringing up the middle, then the middle of both halves and so on. For 17 levels that is about 50,000 promotions each time.', catches: ['Brings up one boss after the other', 'Goes back in the same order'] },
  ],
  random: (r, n = r.int(1, 7)) => ({ now: seated(r.tree(n, 0, 0)), plan: seated(r.tree(n, 0, 0)) }),
  worst: (n) => ({ now: seated(chain(n, () => false)), plan: seated(chain(n, () => false)) }),

  approaches: [
    {
      id: 'comb-both',
      name: 'Comb both teams into the same line',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each promotion puts one more person into the line, and each step to the right goes past one of them. That is fewer than 2n steps for a team. Only the list of promotions needs room.',
      idea: [
        'Do not go straight to the plan. There is one shape that every team reaches quickly: the line in which 1 is at the top and each has the next number on the right.',
        'Begin at the top. Does this boss have somebody on the left? Then promote that one, and look at the same place again, because the new boss can have somebody on the left too. If nobody is on the left, go one to the right. At the end all stand in the line.',
        'Comb the plan in the same way, and write down each time who rose and who went down. **If v rose over p, then p rises over v to take it back.** So read the notes of the plan from the last one to the first and promote those who went down.',
      ],
      right: 'The seats never change their order, so both teams end in the same line. Who is in the line stays in it, and the top is in it from the start. So combing takes at most n − 1 promotions for each team, together at most 2n − 2. And the way back is right because every promotion is undone just when the team looks as it did right after it.',
      use: 'When two things have to be changed into each other and each of them can be brought into one common form. Two short ways are easier to find than one direct one.',
      views: { team: { type: 'tree', label: 'the team' }, plan: { type: 'tree', label: 'the plan' }, out: { type: 'row', label: 'promotions', index: false } },
      *steps({ now, plan }) {
        const t = team(now), p = team(plan), out = []
        const draw = (at, say, tone = {}, other = {}, row = {}) => ({ at, say, vars: {}, team: picture(t, tone), plan: picture(p, other), out: { cells: [...out], tone: row } })
        yield draw(['comb', 'start'], `Comb the team first. Begin at the top, at ${t.top}.`, { now: [t.top] })
        const inLine = (x, v) => { const l = line(x); return l.slice(0, l.indexOf(v) + 1) }
        for (let v = t.top; v;) {
          const l = t.left[v]
          if (!l) { v = t.right[v]; continue }
          const inner = t.right[l]
          rise(t, l)
          out.push(l)
          yield draw(['turn', 'rise'], `${l} rises over ${v}, which goes to its right.${inner ? ` ${inner} changes over to ${v}.` : ''}`, { now: [l], pair: [v], good: inLine(t, l).slice(0, -1) }, {}, { now: [out.length - 1] })
          v = l
        }
        const all = range(1, t.n + 1)
        yield draw('plan', `The team is a line now, after ${out.length} ${out.length === 1 ? 'promotion' : 'promotions'}. Do the same with the plan.`, { good: all }, { now: [p.top] })
        const turns = []
        for (let v = p.top; v;) {
          const l = p.left[v]
          if (!l) { v = p.right[v]; continue }
          rise(p, l)
          turns.push([l, v])
          yield draw(['turn', 'rise'], `In the plan ${l} rises over ${v}. To take this back, ${v} will have to rise.`, { good: all }, { now: [l], pair: [v], good: inLine(p, l).slice(0, -1) })
          v = l
        }
        yield draw('back', turns.length ? 'Both are the same line. Now go back to the plan, the last promotion first.' : 'The plan was a line already, so nothing has to be taken back.', { good: all }, { good: all })
        for (const [l, v] of turns.reverse()) {
          rise(t, v)
          rise(p, v)
          out.push(v)
          yield draw('back', `${v} rises over ${l}.`, { now: [v], pair: [l] }, { now: [v], pair: [l] }, { now: [out.length - 1] })
        }
        yield draw('end', `The team looks like the plan, after ${out.length} ${out.length === 1 ? 'promotion' : 'promotions'}. Up to ${2 * t.n} were allowed.`, { good: all }, { good: all })
        return out
      },
      code: {
        python: `
def promote(now, plan):
    def comb(top):
        turns, boss = [], top                          #@ start
        while boss:
            left = boss.left
            if not left:
                boss = boss.right
                continue
            turns.append((left.value, boss.value))     #@ turn
            boss.left = left.right                     #@ rise
            left.right = boss                          #@ rise
            boss = left                                #@ rise
        return turns

    there = comb(now)                                  #@ comb
    back = comb(plan)                                  #@ plan
    steps = [up for up, down in there]
    steps += [down for up, down in reversed(back)]     #@ back
    return steps                                       #@ end
`,
        js: `
function promote(now, plan) {
  function comb(top) {
    const turns = [];                                  //@ start
    let boss = top;                                    //@ start
    while (boss) {
      const left = boss.left;
      if (!left) {
        boss = boss.right;
        continue;
      }
      turns.push([left.value, boss.value]);            //@ turn
      boss.left = left.right;                          //@ rise
      left.right = boss;                               //@ rise
      boss = left;                                     //@ rise
    }
    return turns;
  }
  const there = comb(now);                             //@ comb
  const back = comb(plan);                             //@ plan
  const steps = there.map(([up]) => up);
  for (const [, down] of back.reverse()) steps.push(down); //@ back
  return steps;                                        //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<int[]> comb(TreeNode top) {
    List<int[]> turns = new ArrayList<>();             //@ start
    TreeNode boss = top;                               //@ start
    while (boss != null) {
      TreeNode left = boss.left;
      if (left == null) {
        boss = boss.right;
        continue;
      }
      turns.add(new int[] {left.value, boss.value});   //@ turn
      boss.left = left.right;                          //@ rise
      left.right = boss;                               //@ rise
      boss = left;                                     //@ rise
    }
    return turns;
  }

  static int[] promote(TreeNode now, TreeNode plan) {
    List<int[]> there = comb(now);                     //@ comb
    List<int[]> back = comb(plan);                     //@ plan
    int[] steps = new int[there.size() + back.size()];
    int k = 0;
    for (int[] turn : there) steps[k++] = turn[0];
    for (int i = back.size() - 1; i >= 0; i--) {
      steps[k++] = back.get(i)[1];                     //@ back
    }
    return steps;                                      //@ end
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

vector<pair<int, int>> comb(TreeNode* top) {
  vector<pair<int, int>> turns;                        //@ start
  TreeNode* boss = top;                                //@ start
  while (boss) {
    TreeNode* left = boss->left;
    if (!left) {
      boss = boss->right;
      continue;
    }
    turns.push_back({left->value, boss->value});       //@ turn
    boss->left = left->right;                          //@ rise
    left->right = boss;                                //@ rise
    boss = left;                                       //@ rise
  }
  return turns;
}

vector<int> promote(TreeNode* now, TreeNode* plan) {
  auto there = comb(now);                              //@ comb
  auto back = comb(plan);                              //@ plan
  vector<int> steps;
  for (auto [up, down] : there) steps.push_back(up);
  for (int i = (int)back.size() - 1; i >= 0; i--) {
    steps.push_back(back[i].second);                   //@ back
  }
  return steps;                                        //@ end
}
`,
      },
    },
    {
      id: 'read-off',
      name: 'Read the promotions off without doing them',
      time: 'O(n)', space: 'O(n)',
      cost: 'One walk through each tree, and for every person one number that is handed down. On the pile wait at most as many people as there are levels.',
      idea: [
        'Look closely at who rises over whom while a team is combed. Everybody outside the line rises exactly once. And it is always the same rule: **v rises over the nearest boss above that has a larger number**.',
        'You can see this boss in the team as it stands. Walk from the top down and hand a number along. To the group on the left of v you hand v itself. To the group on the right you hand on what v was given, because v is smaller than all of them.',
        'The order is easy too: first a person, then the whole left group, then the right one. So both lists can be read off while the trees stay as they are. Read the one of the plan backwards, as before.',
      ],
      right: 'Somebody who has nobody larger above is in the line from the start and never rises. Everybody else has a nearest larger boss p. All people between v and p on the way up are smaller than v, and they rise over p before v does. Each time the group with v goes over to p. So when v\'s turn comes, it hangs directly on the left of p, rises over it, and then its own left group follows before the right one.',
      use: 'When a process only seems to need all its steps. If you can say for each part when it moves and past whom, you can leave the data untouched.',
      views: { team: { type: 'tree', label: 'team, below: rises over' }, plan: { type: 'tree', label: 'plan, below: rises over' }, out: { type: 'row', label: 'promotions', index: false } },
      *steps({ now, plan }) {
        const t = team(now), p = team(plan), notes = [{}, {}], out = [], turns = []
        const draw = (at, say, tone = {}, other = {}, row = {}, vars = {}) => ({ at, say, vars, team: { ...picture(t, tone), notes: { ...notes[0] } }, plan: { ...picture(p, other), notes: { ...notes[1] } }, out: { cells: [...out], tone: row } })
        for (const [k, x] of [t, p].entries()) {
          const pile = [[x.top, 0]], seen = []
          while (pile.length) {
            const [v, over] = pile.pop(), l = x.left[v], r = x.right[v]
            if (over) { notes[k][v - 1] = `${over}`; if (k) turns.push([v, over]); else out.push(v) }
            if (r) pile.push([r, over])
            if (l) pile.push([l, v])
            const say = `${over ? `The nearest larger boss above ${v} is ${over}. So ${k ? `in the plan ${v} would rise over ${over}` : `${v} rises over ${over}`}.` : `Nobody above ${v} is larger. It is in the line already.`}${l && r ? ` To the left hand on ${v}, to the right ${over || 'nobody'}.` : l ? ` To the left hand on ${v}.` : r ? ` To the right hand on ${over || 'nobody'}.` : ''}`
            const tone = { now: [v], ...(over ? { pair: [over] } : {}), kept: seen.filter((y) => y !== over) }
            yield draw([...(v === x.top ? [k ? 'plan' : 'team'] : []), 'take', ...(over ? ['note'] : []), ...(r ? ['right'] : []), ...(l ? ['left'] : [])], say, k ? {} : tone, k ? tone : {}, over && !k ? { now: [out.length - 1] } : {}, {})
            seen.push(v)
          }
        }
        const there = out.length
        out.push(...turns.reverse().map(([, over]) => over))
        yield draw(['back', 'end'], turns.length ? `Read the numbers of the plan backwards: ${out.slice(there).join(', ')}. They take the line to the plan.` : 'In the plan nobody would rise, so the line is the plan.', { good: range(1, t.n + 1) }, { good: range(1, t.n + 1) }, { now: range(there, out.length) })
        return out
      },
      code: {
        python: `
def promote(now, plan):
    def read(top):
        turns, pile = [], [(top, 0)]
        while pile:
            person, over = pile.pop()                  #@ take
            if over > 0:
                turns.append((person.value, over))     #@ note
            if person.right:
                pile.append((person.right, over))      #@ right
            if person.left:
                pile.append((person.left, person.value)) #@ left
        return turns

    steps = [person for person, over in read(now)]     #@ team
    back = [over for person, over in read(plan)]       #@ plan
    steps += reversed(back)                            #@ back
    return steps                                       #@ end
`,
        js: `
function promote(now, plan) {
  function read(top) {
    const turns = [], pile = [[top, 0]];
    while (pile.length > 0) {
      const [person, over] = pile.pop();               //@ take
      if (over > 0) turns.push([person.value, over]);  //@ note
      if (person.right) pile.push([person.right, over]); //@ right
      if (person.left) pile.push([person.left, person.value]); //@ left
    }
    return turns;
  }
  const steps = read(now).map(([person]) => person);   //@ team
  const back = read(plan).map(([, over]) => over);     //@ plan
  return steps.concat(back.reverse());                 //@ back end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<int[]> read(TreeNode top) {
    List<int[]> turns = new ArrayList<>();
    Deque<TreeNode> pile = new ArrayDeque<>(List.of(top));
    Deque<Integer> overs = new ArrayDeque<>(List.of(0));
    while (!pile.isEmpty()) {
      TreeNode person = pile.pop();                    //@ take
      int over = overs.pop();                          //@ take
      if (over > 0) turns.add(new int[] {person.value, over}); //@ note
      if (person.right != null) {
        pile.push(person.right);                       //@ right
        overs.push(over);                              //@ right
      }
      if (person.left != null) {
        pile.push(person.left);                        //@ left
        overs.push(person.value);                      //@ left
      }
    }
    return turns;
  }

  static int[] promote(TreeNode now, TreeNode plan) {
    List<int[]> there = read(now);                     //@ team
    List<int[]> back = read(plan);                     //@ plan
    int[] steps = new int[there.size() + back.size()];
    int k = 0;
    for (int[] turn : there) steps[k++] = turn[0];
    for (int i = back.size() - 1; i >= 0; i--) {
      steps[k++] = back.get(i)[1];                     //@ back
    }
    return steps;                                      //@ end
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

vector<pair<int, int>> readTurns(TreeNode* top) {
  vector<pair<int, int>> turns;
  vector<pair<TreeNode*, int>> pile = {{top, 0}};
  while (!pile.empty()) {
    auto [person, over] = pile.back();                 //@ take
    pile.pop_back();
    if (over > 0) turns.push_back({person->value, over}); //@ note
    if (person->right) pile.push_back({person->right, over}); //@ right
    if (person->left) pile.push_back({person->left, person->value}); //@ left
  }
  return turns;
}

vector<int> promote(TreeNode* now, TreeNode* plan) {
  auto there = readTurns(now);                         //@ team
  auto back = readTurns(plan);                         //@ plan
  vector<int> steps;
  for (auto [person, over] : there) steps.push_back(person);
  for (int i = (int)back.size() - 1; i >= 0; i--) {
    steps.push_back(back[i].second);                   //@ back
  }
  return steps;                                        //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Goes back in the same order',
      js: `
function promote(now, plan) {
  const comb = (top) => {
    const turns = [];
    for (let boss = top; boss;) {
      const left = boss.left;
      if (!left) { boss = boss.right; continue; }
      turns.push([left.value, boss.value]);
      boss.left = left.right; left.right = boss; boss = left;
    }
    return turns;
  };
  return [...comb(now).map(([up]) => up), ...comb(plan).map(([, down]) => down)];
}
`,
    },
    {
      name: 'Promotes the same people on the way back',
      js: `
function promote(now, plan) {
  const comb = (top) => {
    const turns = [];
    for (let boss = top; boss;) {
      const left = boss.left;
      if (!left) { boss = boss.right; continue; }
      turns.push(left.value);
      boss.left = left.right; left.right = boss; boss = left;
    }
    return turns;
  };
  return [...comb(now), ...comb(plan).reverse()];
}
`,
    },
    {
      name: 'Looks only once at each place',
      js: `
function promote(now, plan) {
  const comb = (top) => {
    const turns = [];
    for (let boss = top; boss; boss = boss.right) {
      const left = boss.left;
      if (!left) continue;
      turns.push([left.value, boss.value]);
      boss.left = left.right; left.right = boss; boss = left;
    }
    return turns;
  };
  return [...comb(now).map(([up]) => up), ...comb(plan).reverse().map(([, down]) => down)];
}
`,
    },
    {
      name: 'Brings up one boss after the other',
      js: `
function promote(now, plan) {
  const left = [0], right = [0], boss = [0], steps = [];
  let n = 0;
  for (const pile = [[now, 0]]; pile.length;) {
    const [x, above] = pile.pop();
    n++;
    boss[x.value] = above; left[x.value] = x.left ? x.left.value : 0; right[x.value] = x.right ? x.right.value : 0;
    if (x.right) pile.push([x.right, x.value]);
    if (x.left) pile.push([x.left, x.value]);
  }
  for (const pile = [[plan, 0]]; pile.length;) {
    const [x, above] = pile.pop(), v = x.value;
    while (boss[v] !== above && steps.length <= 2 * n) {
      const p = boss[v], g = boss[p];
      if (left[p] === v) { left[p] = right[v]; if (right[v]) boss[right[v]] = p; right[v] = p; }
      else { right[p] = left[v]; if (left[v]) boss[left[v]] = p; left[v] = p; }
      boss[p] = v; boss[v] = g;
      if (g) { if (left[g] === p) left[g] = v; else right[g] = v; }
      steps.push(v);
    }
    if (x.right) pile.push([x.right, v]);
    if (x.left) pile.push([x.left, v]);
  }
  return steps;
}
`,
    },
  ],
  mistakes: [
    { title: 'Undoing in the order of doing', text: 'The notes of the plan lead from the plan to the line. Backwards you first take back what happened last, as with a pile of plates.', wrong: 'Goes back in the same order', shows: { now: [1, null, 2, null, 3], plan: [3, 2, null, 1] } },
    { title: 'Promoting the wrong one of them', text: 'When 1 rose over 2, then 2 is below 1 afterwards. So 2 has to rise to take it back. 1 may not even have a boss any more.', wrong: 'Promotes the same people on the way back', shows: { now: [1, null, 2], plan: [2, 1] } },
    { title: 'Going on too early', text: 'After a promotion the new boss stands at the same place, and may have somebody on the left as well. Go to the right only when nobody is left there.', wrong: 'Looks only once at each place', shows: { now: [4, 3, null, 1, null, null, 2], plan: [1, null, 2, null, 3, null, 4] } },
    { title: 'Building the plan from the top down', text: 'Bring the new boss to the top, then the two below, and so on. Each time many people are passed again. It leads to the plan, but with too many promotions in long teams.', wrong: 'Brings up one boss after the other', shows: { now: [1, null, 2, null, 3, null, 4, null, 5, null, 6, null, 7], plan: [7, 6, null, 5, null, 4, null, 3, null, 2, null, 1] } },
  ],
  questions: [
    { q: 'Is the list as short as possible?', a: 'Often not. If both teams are equal, no promotion is needed, but this way goes to the line and back. Nobody knows a fast method for the shortest list in general.' },
    { q: 'Why does the line always have the same order?', a: 'A promotion changes who leads whom, but not who sits left or right of whom. In a line in which everybody is on the right of the boss, the seats can only go up by one from the top to the end.' },
    { q: 'What do promotions have to do with balanced trees?', a: 'There they are called rotations. A search tree that got too deep on one side is repaired with a few of them, and since the order from left to right stays, searching still works.' },
    { q: 'How can a deep search tree be made flat with this?', a: 'Comb it into the line, then go back to a tree with full levels. Both take fewer than n rotations, and no extra memory is needed if the nodes are turned in place.' },
  ],
  related: ['the-k-th-tree-of-all-shapes', 'inorder-walk-of-a-tree', 'flatten-a-tree-into-a-line'],
}
