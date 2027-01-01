const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const and = (list) => (list.length < 2 ? `${list[0]}` : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
const lampsOf = (n) => `${n} ${n === 1 ? 'lamp' : 'lamps'}`
// 3 - 2 + 5 and not 3 + -2 + 5
const plus = (...list) => list.map((x, i) => (i ? `${x < 0 ? '-' : '+'} ${Math.abs(x)}` : `${x}`)).join(' ')
// The lamps on the left and on the right behind each entry of the list, null for none.
function kidsOf(cells) {
  const kids = cells.map(() => [null, null])
  let at = 1
  cells.forEach((v, i) => { if (v !== null) for (const side of [0, 1]) { if (at < cells.length && cells[at] !== null) kids[i][side] = at; at++ } })
  return kids
}
const levels = (cells) => { const kids = kidsOf(cells); let level = [0], h = 0; for (; level.length; h++) level = level.flatMap((i) => kids[i].filter((k) => k !== null)); return h }
// From the ends of the garland to its first lamp, and the other way round.
const upwards = (kids) => { const out = [], walk = (i) => { if (i === null) return; kids[i].forEach(walk); out.push(i) }; walk(0); return out }
const downwards = (kids) => { const out = [], walk = (i) => { if (i === null) return; out.push(i); kids[i].forEach(walk) }; walk(0); return out }
// What each lamp reports: its best sum when it is off, and when it is on in a group of 1, 2, … lamps. from[i][s] says with which sizes on both sides.
function reports(cells, k) {
  const kids = kidsOf(cells), sums = [], from = [], most = (list) => list.indexOf(Math.max(...list))
  for (const i of upwards(kids)) {
    const [l, r] = kids[i].map((j) => (j === null ? [0] : sums[j])), own = [l[most(l)] + r[most(r)]], how = [[most(l), most(r)]]
    l.forEach((x, a) => r.forEach((y, b) => { const s = a + b + 1, sum = cells[i] + x + y; if (s <= k && (own[s] === undefined || sum > own[s])) { own[s] = sum; how[s] = [a, b] } }))
    sums[i] = own; from[i] = how
  }
  const on = [], pick = (i, s) => { if (i === null) return; if (s) on.push(i); from[i][s].forEach((t, side) => pick(kids[i][side], t)) }
  pick(0, most(sums[0]))
  return { kids, sums, from, on, best: Math.max(...sums[0]) }
}
// A garland of n lamps with `deep` levels: one long cable, and the rest hangs on it by chance.
function longOne(r, n, deep, value) {
  const main = Math.min(deep, n), kids = range(0, n).map(() => [null, null]), depth = [0]
  for (let i = 1; i < main; i++) { kids[i - 1][r.int(0, 1)] = i; depth[i] = i }
  for (let i = main, tries = 0; i < n;) {
    const at = r.int(0, i - 1), side = r.int(0, 1)
    if (kids[at][side] === null && depth[at] + 1 < deep) { kids[at][side] = i; depth[i] = depth[at] + 1; i++ } else if (++tries > 50 * n) break
  }
  const cells = []
  let row = [0]
  while (row.length) { cells.push(...row.map((i) => (i === null ? null : value()))); row = row.flatMap((i) => (i === null ? [] : kids[i])) }
  while (cells.at(-1) === null) cells.pop()
  return cells
}

export default {
  rank: 12013,
  title: 'Largest sum when marked groups stay small',
  also: ['largest sum of marked nodes with limited components', 'tree knapsack with connected groups', 'colour a binary tree with small blue groups'],
  level: 'hard',
  sections: ['dp-advanced'],
  parts: { 'binary-trees': 'path-sums' },
  tags: ['tree', 'dynamic programming', 'recursion', 'memoization'],
  topics: ['trees'],
  about: 'Mark nodes of a binary tree for the largest sum, but no group of marked neighbours may have more than k nodes.',

  task: [
    'A garland of lamps hangs in a garden. The cable reaches one lamp first, and from each lamp at most two cables lead on to further ones. So the lamps form a binary tree with `top` as its root. You switch each lamp on or off on its own, and the current passes through a lamp that is off.',
    'Lamps that are on and directly joined by a cable form a group and heat each other. In no group may there be more than `k` lamps. The value of a node says how much its lamp adds to the evening. It is negative for a lamp that flickers and annoys everybody.',
    'Return the largest sum of the lamps that are on. You may also leave all of them off, then the sum is 0.',
  ],
  call: {
    name: 'bestEvening',
    takes: {
      top: { type: 'tree', label: 'Garland, level by level', min: -1000, max: 1000, least: 1, upTo: 20000, most: 9 },
      k: { type: 'int', label: 'Most lamps in a group', min: 1, max: 150 },
    },
    gives: 'int',
  },
  examples: [
    { in: { top: [5, 2, 6, -3, 1, 7, null, null, 3], k: 3 }, out: 22, why: 'The 5, 6 and 7 form a group of three lamps. The 3 and the 1 are on as well, each alone, because the 2 and the lamp with -3 are off. 5 + 6 + 7 + 3 + 1 = 22.' },
    { in: { top: [4, 9, 6, 8, null, null, 2], k: 1 }, out: 15, why: 'No two neighbours may be on. The 9 and the 6 hang on both sides of the 4, so they are no neighbours: 15. The 8, 4 and 2 would make only 14.' },
    { in: { top: [-4, -1, -6], k: 2 }, out: 0, why: 'All three flicker, so leave them off.' },
  ],
  limits: [
    { is: '1 to 20,000 lamps', so: 'Each lamp is on or off. 60 lamps alone have more than a quintillion ways, so you cannot try them all.' },
    { is: 'k from 1 to 150', so: 'For each lamp a list with one entry per group size is short enough, three million entries in all. Trying k ways for each entry is too much.' },
    { is: 'Values from -1,000 to 1,000', so: 'The sum is at most 20 million. A larger group is not always a better one.' },
    { is: 'At most 500 levels', so: 'A function that calls itself along the cables has 500 open calls at most, and Python allows 1,000.', met: ({ top }) => levels(top) === 500 },
  ],
  hints: [
    'Think of a lamp whose two branches are settled already. What do you need to know about a branch so that you can decide about this lamp? The best sum alone is not enough.',
    'If this lamp is off, the branches do not disturb each other. If it is on, the group of the left child, the group of the right child and the lamp itself become one. How many places are left to share out?',
    'Let each lamp report a whole list: its best sum when it is off, and the best sum for each size of the group in which it stands. Then put two such lists together.',
  ],
  asks: {
    views: { garland: { type: 'tree', label: 'the garland, k = 3' } },
    *steps({ top: cells }) {
      const at = (...values) => values.map((v) => cells.indexOf(v)), draw = (say, tone) => ({ say, garland: { cells, tone } })
      yield draw('Seven lamps. One of them flickers, its value is -3. At most 3 lamps may be on in a group.', {})
      yield draw('5, 2, 6 and 7 are joined by cables. That is a group of four and gets too hot.', { bad: at(5, 2, 6, 7) })
      yield draw('5, 6 and 7 are only three lamps. They may all be on and bring 18.', { good: at(5, 6, 7), gone: at(2) })
      yield draw('The 1 can be on too. The 2 between it and the group is off, so the 1 is alone.', { good: at(5, 6, 7), pair: at(1), gone: at(2) })
      yield draw('So is the 3, behind the lamp that flickers. 18 + 1 + 3 makes 22, and there is no better way.', { good: at(5, 6, 7, 1, 3), gone: at(2, -3) })
    },
  },
  hidden: [
    { name: 'One lamp that flickers', in: { top: [-5], k: 1 }, breaks: 'Insisting that at least one lamp is on. Everything off brings 0, and that is more than -5.' },
    { name: 'One lamp as bright as can be', in: { top: [1000], k: 1 }, breaks: 'Starting to look at pairs of neighbours. There is one lamp, and it is on.' },
    { name: 'The whole garland fits', in: { top: [3, 1, 4, 2, 6], k: 50 }, breaks: 'Keeping the list for group sizes at 50 entries and reading places that no group here can reach. All five lamps make 16.' },
    { name: 'Exactly one too many', in: { top: [2, 5, 4], k: 2 }, breaks: 'Sharing out k places below a lamp that is on. It takes one of them itself, so three lamps are too many here.', catches: ['Lets a group grow to k + 1'] },
    { name: 'Both sides want the places', in: { top: [9, 2, 3, 4, null, null, 5], k: 3 }, breaks: 'Giving each side k - 1 places of its own. 9 with two lamps on the left and two on the right is a group of five.', catches: ['Gives each side k - 1 places'] },
    { name: 'Two groups and a dark lamp', in: { top: [1, 8, 9, 7, 6, 5], k: 2 }, breaks: 'Counting all lamps that are on below a lamp. The 1 is off, and then both branches have groups of their own.', catches: ['Forgets that a dark lamp parts the groups'] },
    { name: 'Two dark lamps in a row', in: { top: [6, 1, null, 2, null, 7], k: 1 }, breaks: 'Switching a child on because the lamp above it is off. 6 and 7 stay, and between them both the 1 and the 2 are off.', catches: ['Lights both children of a dark lamp'] },
    { name: 'The weakest lamp is a wrong guess', in: { top: [5, 4, 5, null, null, 5, 5], k: 2 }, breaks: 'Switching off the weakest lamp of a group that is too large. Without the 5 on the right three single lamps and the 4 are left.', catches: ['Switches off the weakest lamp'] },
    { name: 'A flickering lamp in between', in: { top: [-3, 6, 5, -4], k: 4 }, breaks: 'Keeping a group together at any price. The lamp with -3 stays off, and 6 and 5 shine alone.', catches: ['Believes that a larger group is brighter'] },
    { name: 'The smallest values', in: { top: [-1000, 1000, -1000, null, -1000, 1000], k: 2 }, breaks: 'Beginning a comparison with -1 or 0 as the smallest possible number. Here whole lists consist of large negative sums.', catches: ['Believes that a larger group is brighter'] },
    { name: 'A single cable, 500 lamps', size: 500, make: (r, n) => ({ top: longOne(r, n, 500, () => r.int(-200, 1000)), k: 7 }), breaks: 'Trying each lamp on and off. 500 lamps have more ways than there are atoms in the universe.', catches: ['every-choice', 'Switches off the weakest lamp'] },
    { name: 'Largest size, no neighbours', size: 20000, make: (r, n) => ({ top: r.tree(n, -1000, 1000), k: 1 }), breaks: 'Code that expects room for a second lamp in every group. With k = 1 each lamp that is on stands alone.', catches: ['every-choice', 'Lets a group grow to k + 1'] },
    { name: 'Largest size, by chance', size: 20000, make: 'random', breaks: 'Sharing the places out anew for each question from above. 150 sizes with up to 150 ways to share are too much for 20,000 lamps.', catches: ['every-choice', 'room-from-above'] },
    { name: 'Largest size, 500 levels, all bright', size: 20000, make: (r, n) => ({ top: longOne(r, n, 500, () => r.int(1, 1000)), k: 150 }), breaks: 'Switching off the weakest lamp again and again. All 20,000 lamps hang together at first, and no lamp flickers.', catches: ['every-choice', 'room-from-above'] },
  ],
  random: (r, n) => ({ top: r.tree(n ?? r.int(1, 8), n ? -1000 : -3, n ? 1000 : 9), k: n ? 150 : r.int(1, 4) }),

  approaches: [
    {
      id: 'every-choice',
      name: 'Try every way to switch the lamps',
      time: 'O(2ⁿ · n)', space: 'O(n)', growth: false,
      cost: 'n lamps have 2ⁿ ways, and counting the groups of one way takes n steps. For 20 lamps that is 20 million, for 40 lamps already 40 trillion.',
      idea: [
        'Number the lamps from the top down and go through all ways to switch them, as a counter with two digits does. For the next way switch off all lamps at the front that are on, and switch on the first one that was off.',
        'For each way count how many lamps hang together. Begin at the far ends: a lamp that is on passes its group on to the lamp above it, if that one is on too. As soon as a group has more than `k` lamps, this way is out. Of all others keep the largest sum.',
      ],
      right: 'Every way to switch the lamps is looked at once, so the best one is among them. Each group has one lamp at its top, and by the time it is looked at, all lamps of the group have been passed on to it. So its number is the size of the group, and no group that is too large is overlooked.',
      use: 'For garlands of up to 20 lamps, and to check a faster way against it.',
      views: { garland: { type: 'tree', label: 'green is on, red is a group that is too large' } },
      *steps({ top: cells, k }) {
        const kids = kidsOf(cells), lamps = downwards(kids), n = lamps.length, above = []
        kids.forEach((two, i) => two.forEach((j) => { if (j !== null) above[j] = i }))
        const place = Object.fromEntries(lamps.map((i, at) => [i, at])), names = (list) => and(list.map((i) => cells[i]))
        let best = 0, refused = 0
        const better = []
        for (let choice = 1, most = 0; choice < 2 ** n; choice++) {
          const on = (i) => (choice >> place[i]) & 1, size = (i) => (i === null || !on(i) ? 0 : 1 + size(kids[i][0]) + size(kids[i][1])), sum = lamps.reduce((s, i) => s + (on(i) ? cells[i] : 0), 0)
          if (sum > most && lamps.every((i) => size(i) <= k)) { most = sum; better.push(choice) }
        }
        const told = new Set([...better.slice(0, 2), ...better.slice(-3)])
        yield { at: 'begin', say: `${lampsOf(n)} can be switched in ${2 ** n} ways. The first way: all are off, and the sum is 0.`, vars: { best, k }, garland: { cells, tone: {} } }
        for (let choice = 1; choice < 2 ** n; choice++) {
          const on = (i) => (choice >> place[i]) & 1, lit = lamps.filter(on), group = {}
          let sum = 0, tooMany = null
          for (const i of [...lamps].reverse()) {
            if (!on(i)) continue
            group[i] = (group[i] ?? 0) + 1; sum += cells[i]
            if (group[i] > k) { tooMany = i; break }
            if (i && on(above[i])) group[above[i]] = (group[above[i]] ?? 0) + group[i]
          }
          if (tooMany !== null) {
            if (refused++) continue
            const members = [], walk = (i) => { if (i === null || !on(i)) return; members.push(i); kids[i].forEach(walk) }
            walk(tooMany)
            yield { at: 'hot', say: `Way ${choice + 1}: ${names(members)} are on and hang together. ${members.length} lamps are more than ${k}, so this way is out.`, vars: { best }, garland: { cells, tone: { bad: members, good: lit.filter((i) => !members.includes(i)) } } }
          } else if (sum > best) {
            const before = best
            best = sum
            if (told.has(choice)) yield { at: 'best', say: `Way ${choice + 1}: ${names(lit)} ${lit.length === 1 ? 'is' : 'are'} on. ${lit.length === 1 ? `The sum is ${sum}` : `${plus(...lit.map((i) => cells[i]))} = ${sum}`}, more than the ${before} so far.`, vars: { best }, garland: { cells, tone: { good: lit } } }
          }
        }
        const { on } = reports(cells, k)
        yield { at: 'end', say: `All ${2 ** n} ways are done, and in ${refused} of them a group was too large. The largest sum is ${best}.`, vars: { best }, garland: { cells, tone: { good: on, gone: lamps.filter((i) => !on.includes(i)) } } }
        return best
      },
      code: {
        python: `
def best_evening(top, k):
    lamps, above = [top], [0]
    for i, lamp in enumerate(lamps):
        for child in (lamp.left, lamp.right):
            if child:
                lamps.append(child)
                above.append(i)

    n, best = len(lamps), 0                              #@ begin
    on = [False] * n                                     #@ begin
    while not all(on):
        first = on.index(False)
        on[:first + 1] = [False] * first + [True]
        group, total = [0] * n, 0
        for i in range(n - 1, -1, -1):
            if not on[i]:
                continue
            group[i] += 1
            total += lamps[i].value
            if group[i] > k:
                break                                    #@ hot
            if i > 0 and on[above[i]]:
                group[above[i]] += group[i]
        else:
            best = max(best, total)                      #@ best
    return best                                          #@ end
`,
        js: `
function bestEvening(top, k) {
  const lamps = [top], above = [0];
  for (let i = 0; i < lamps.length; i++) {
    for (const child of [lamps[i].left, lamps[i].right]) {
      if (child) { lamps.push(child); above.push(i); }
    }
  }

  const n = lamps.length, on = new Array(n).fill(false); //@ begin
  let best = 0;                                          //@ begin
  while (on.includes(false)) {
    const first = on.indexOf(false);
    on.fill(false, 0, first);
    on[first] = true;
    const group = new Array(n).fill(0);
    let total = 0, hot = false;
    for (let i = n - 1; i >= 0 && !hot; i--) {
      if (!on[i]) continue;
      group[i]++;
      total += lamps[i].value;
      if (group[i] > k) hot = true;                      //@ hot
      if (i > 0 && on[above[i]]) group[above[i]] += group[i];
    }
    if (!hot) best = Math.max(best, total);              //@ best
  }
  return best;                                           //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int bestEvening(TreeNode top, int k) {
    List<TreeNode> lamps = new ArrayList<>(List.of(top));
    List<Integer> above = new ArrayList<>(List.of(0));
    for (int i = 0; i < lamps.size(); i++) {
      for (TreeNode child : new TreeNode[] {lamps.get(i).left, lamps.get(i).right}) {
        if (child != null) { lamps.add(child); above.add(i); }
      }
    }

    int n = lamps.size(), best = 0;                      //@ begin
    boolean[] on = new boolean[n];                       //@ begin
    while (true) {
      int first = 0;
      while (first < n && on[first]) on[first++] = false;
      if (first == n) return best;                       //@ end
      on[first] = true;
      int[] group = new int[n];
      int total = 0;
      boolean hot = false;
      for (int i = n - 1; i >= 0 && !hot; i--) {
        if (!on[i]) continue;
        group[i]++;
        total += lamps.get(i).value;
        if (group[i] > k) hot = true;                    //@ hot
        if (i > 0 && on[above.get(i)]) group[above.get(i)] += group[i];
      }
      if (!hot) best = Math.max(best, total);            //@ best
    }
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int bestEvening(TreeNode* top, int k) {
  vector<TreeNode*> lamps = {top};
  vector<int> above = {0};
  for (size_t i = 0; i < lamps.size(); i++) {
    for (TreeNode* child : {lamps[i]->left, lamps[i]->right}) {
      if (child) { lamps.push_back(child); above.push_back(i); }
    }
  }

  int n = lamps.size(), best = 0;                        //@ begin
  vector<bool> on(n);                                    //@ begin
  while (true) {
    int first = 0;
    while (first < n && on[first]) on[first++] = false;
    if (first == n) return best;                         //@ end
    on[first] = true;
    vector<int> group(n);
    int total = 0;
    bool hot = false;
    for (int i = n - 1; i >= 0 && !hot; i--) {
      if (!on[i]) continue;
      group[i]++;
      total += lamps[i]->value;
      if (group[i] > k) hot = true;                      //@ hot
      if (i > 0 && on[above[i]]) group[above[i]] += group[i];
    }
    if (!hot) best = max(best, total);                   //@ best
  }
}
`,
      },
    },
    {
      id: 'room-from-above',
      name: 'Ask from above: how much room is left?',
      time: 'O(n · k²)', space: 'O(n · k)', growth: false,
      cost: 'Each lamp can be asked with a room from 0 to k. For one answer there are up to k ways to share the room. 20,000 lamps and k = 150 make 225 million ways, and for each one two answers are looked up.',
      idea: [
        'Go from the top down and carry one number along: `room`, how many lamps may still join the group that reaches this lamp from above. With no room left the lamp has to be off.',
        'If it is off, the group ends here and both children start with room for all `k`. If it is on, it takes one place. The rest is shared out between the left and the right child. You do not know the best way to share, so try all of them.',
        'The same lamp is asked with the same room again and again. Write each answer down, and each question is worked out only once.',
      ],
      right: 'What is best below a lamp depends on the lamps above only through the room that is left. So one answer per lamp and room is enough. For each question both possibilities are tried, off and on, and if it is on, every way to share the remaining places. The best selection follows one of these ways, and no way goes beyond `k`.',
      use: 'For small groups, or when you find it easier to think from the top down. It answers only the questions that come up.',
      views: { garland: { type: 'tree', label: 'the garland' }, known: { type: 'grid', label: 'best sum below each lamp, by room', look: 'table' } },
      *steps({ top: cells, k }) {
        const kids = kidsOf(cells), order = downwards(kids), row = Object.fromEntries(order.map((i, at) => [i, at])), known = {}, K = Math.min(k, order.length), leaf = (i) => kids[i].every((j) => j === null)
        const draw = (at, say, i, room, tone = {}) => ({ at, say, garland: { cells, tone: i === null ? {} : { now: [i], ...tone } }, known: { top: range(0, K + 1).map((x) => (x === K && k > K ? `${k}` : x)), left: order.map((j) => cells[j]), rows: order.map((j) => range(0, K + 1).map((x) => known[`${j},${x}`] ?? '')), tone: i === null ? {} : { now: [[row[i], room]] } } })
        yield draw('ask', `The table takes one answer per lamp and room. At the top nobody has used up anything, so there is room for ${k}. Lamps at the ends are clear at once and get no step here.`, null)
        function* best(i, room) {
          if (i === null) return 0
          const key = `${i},${room}`
          if (known[key] !== undefined) return known[key]
          const [l, r] = kids[i]
          const off = (yield* best(l, K)) + (yield* best(r, K))
          let light = off, share = null
          for (let a = 0; a < room; a++) {
            const sum = cells[i] + (yield* best(l, a)) + (yield* best(r, room - 1 - a))
            if (sum > light) { light = sum; share = [a, room - 1 - a] }
          }
          known[key] = light
          const name = `Lamp ${cells[i]} with room for ${room === K ? k : room}`, turned = share ? 'on' : 'off'
          if (!leaf(i)) yield draw(room ? ['off', 'on', 'keep'] : ['off', 'keep'], room === 0 ? `Lamp ${cells[i]} without room has to be off. Below it there is room for a new group of ${k} on each side: ${off}.` : `${name}: off brings ${off}. ${share ? `On is better, ${plus(cells[i], light - cells[i])} = ${light}, with room for ${share[0]} on the left and ${share[1]} on the right.` : 'On is not better, so leave it off.'}`, i, room, turned === 'on' ? { now: [], good: [i] } : {})
          return light
        }
        const answer = yield* best(0, K), { on } = reports(cells, k)
        yield { ...draw('end', `The first question is answered: ${answer}. ${on.length ? `${and(on.map((i) => cells[i]))} ${on.length === 1 ? 'is' : 'are'} on.` : 'Everything stays off.'}`, 0, K), garland: { cells, tone: { good: on } } }
        return answer
      },
      code: {
        python: `
def best_evening(top, k):
    known = {}

    def best(lamp, room):
        if not lamp:
            return 0
        if (lamp, room) not in known:
            light = best(lamp.left, k) + best(lamp.right, k)          #@ off
            for a in range(room):
                below = best(lamp.left, a) + best(lamp.right, room - 1 - a)   #@ on
                light = max(light, lamp.value + below)                #@ on
            known[lamp, room] = light                                 #@ keep
        return known[lamp, room]

    return best(top, k)                                               #@ ask end
`,
        js: `
function bestEvening(top, k) {
  const known = new Map();

  function best(lamp, room) {
    if (!lamp) return 0;
    if (!known.has(lamp)) known.set(lamp, new Array(k + 1));
    const answers = known.get(lamp);
    if (answers[room] === undefined) {
      let light = best(lamp.left, k) + best(lamp.right, k);           //@ off
      for (let a = 0; a < room; a++) {
        const below = best(lamp.left, a) + best(lamp.right, room - 1 - a);   //@ on
        light = Math.max(light, lamp.value + below);                  //@ on
      }
      answers[room] = light;                                          //@ keep
    }
    return answers[room];
  }

  return best(top, k);                                                //@ ask end
}
`,
        java: `
import java.util.*;

class Solution {
  static int bestEvening(TreeNode top, int k) {
    return best(top, k, k, new HashMap<>());                          //@ ask end
  }

  static int best(TreeNode lamp, int room, int k, Map<TreeNode, Integer[]> known) {
    if (lamp == null) return 0;
    Integer[] answers = known.computeIfAbsent(lamp, x -> new Integer[k + 1]);
    if (answers[room] == null) {
      int light = best(lamp.left, k, k, known) + best(lamp.right, k, k, known);   //@ off
      for (int a = 0; a < room; a++) {
        int below = best(lamp.left, a, k, known) + best(lamp.right, room - 1 - a, k, known);   //@ on
        light = Math.max(light, lamp.value + below);                  //@ on
      }
      answers[room] = light;                                          //@ keep
    }
    return answers[room];
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <unordered_map>
#include <vector>
using namespace std;

using Known = unordered_map<TreeNode*, vector<int>>;

int best(TreeNode* lamp, int room, int k, Known& known) {
  if (!lamp) return 0;
  vector<int>& answers = known.try_emplace(lamp, k + 1, INT_MIN).first->second;
  if (answers[room] == INT_MIN) {
    int light = best(lamp->left, k, k, known) + best(lamp->right, k, k, known);   //@ off
    for (int a = 0; a < room; a++) {
      int below = best(lamp->left, a, k, known) + best(lamp->right, room - 1 - a, k, known);   //@ on
      light = max(light, lamp->value + below);                        //@ on
    }
    answers[room] = light;                                            //@ keep
  }
  return answers[room];
}

int bestEvening(TreeNode* top, int k) {
  Known known;
  return best(top, k, k, known);                                      //@ ask end
}
`,
      },
    },
    {
      id: 'report-by-group-size',
      name: 'Each lamp reports its best sum for every group size',
      time: 'O(n · k)', space: 'O(n)', growth: false,
      cost: 'Two lists with a and b entries are joined in a · b steps, and a list is never longer than its branch or than k + 1. Added up over the whole garland that stays near n · k: three million steps for 20,000 lamps and k = 150.',
      idea: [
        'Start at the far ends and work towards the top. Each lamp hands a short list up: first its best sum when it is **off**, then the best sum when it is on in a group of exactly 1, 2, … up to `k` lamps.',
        'To work out a list you need only the two lists below. If the lamp is off, each side takes the best entry of its list, whatever it is. If it is on, choose an entry `a` on the left and `b` on the right. Entry 0 means that the child is off. The new group then has a + b + 1 lamps.',
        'A list only has entries for sizes that exist. At the ends it has two, so joining costs next to nothing there, and most lamps are near the ends.',
      ],
      right: 'The lamps further up touch a branch only at its topmost lamp. For them it counts whether that lamp is on and how large its group is, nothing else. So for each size the best sum is enough and everything worse can be forgotten. All pairs of sizes on both sides are tried, and a + b + 1 is the exact size of the joined group, so every allowed case is there and no forbidden one.',
      use: 'The one to remember. The same list per node helps whenever a choice below has to respect a size: budgets, parts to cut off, guests at a table.',
      views: { garland: { type: 'tree', label: 'the garland' }, lists: { type: 'grid', label: 'report: off, or on in a group of', look: 'table' } },
      *steps({ top: cells, k }) {
        const { kids, sums, from, on, best } = reports(cells, k), order = upwards(kids), wide = Math.max(...sums.filter(Boolean).map((s) => s.length)), done = []
        const draw = (at, say, now, vars = {}) => {
          const below = now === null ? [] : kids[now].filter((j) => j !== null)
          return { at, say, vars, garland: { cells, tone: now === null ? {} : { now: [now], pair: below, kept: done.filter((i) => i !== now && !below.includes(i)) } }, lists: { top: ['off', ...range(1, wide)], left: order.map((i) => cells[i]), rows: order.map((i) => range(0, wide).map((s) => (done.includes(i) ? sums[i][s] ?? '' : ''))), tone: now === null ? {} : { now: sums[now].map((_, s) => [order.indexOf(now), s]), pair: below.flatMap((j) => sums[j].map((_, s) => [order.indexOf(j), s])) } } }
        }
        yield draw('begin', `Work from the ends to the top. Each lamp hands up a list: its best sum when it is off, and for each group size up to ${k}.`, null)
        for (const i of order) {
          done.push(i)
          const own = sums[i], ends = kids[i].every((j) => j === null), s = own.indexOf(Math.max(...own)), last = Math.max(s, 1), [a, b] = from[i][last], [l, r] = kids[i].map((j) => (j === null ? [0] : sums[j]))
          const say = ends ? `Nothing hangs below lamp ${cells[i]}. Off brings 0, on alone ${cells[i]}.`
            : `Lamp ${cells[i]} off: ${plus(Math.max(...l), Math.max(...r))} = ${own[0]}. On in a group of ${last}: ${a + b ? `${a} ${a === 1 ? 'place' : 'places'} to the left, ${b} to the right, ` : ''}${plus(cells[i], l[a], r[b])} = ${own[last]}.`
          yield draw(['off', 'on'], say, i)
        }
        yield { ...draw('end', `The largest number in the list of the top lamp is ${best}. ${on.length ? `For that ${and(on.map((i) => cells[i]))} ${on.length === 1 ? 'is' : 'are'} on.` : 'Everything stays off.'}`, 0, { best }), garland: { cells, tone: { good: on, gone: order.filter((i) => !on.includes(i)) } } }
        return best
      },
      code: {
        python: `
def best_evening(top, k):
    def report(lamp):
        if not lamp:
            return [0]                                         #@ begin
        left, right = report(lamp.left), report(lamp.right)
        sizes = min(k, len(left) + len(right) - 1)
        sums = [float("-inf")] * (sizes + 1)
        sums[0] = max(left) + max(right)                       #@ off
        for a in range(len(left)):
            for b in range(min(len(right), k - a)):
                light = lamp.value + left[a] + right[b]        #@ on
                sums[a + b + 1] = max(sums[a + b + 1], light)  #@ on
        return sums

    return max(report(top))                                    #@ end
`,
        js: `
function bestEvening(top, k) {
  function report(lamp) {
    if (!lamp) return [0];                                     //@ begin
    const left = report(lamp.left), right = report(lamp.right);
    const sizes = Math.min(k, left.length + right.length - 1);
    const sums = new Array(sizes + 1).fill(-Infinity);
    sums[0] = Math.max(...left) + Math.max(...right);          //@ off
    for (let a = 0; a < left.length; a++) {
      for (let b = 0; b < right.length && a + b < k; b++) {
        const light = lamp.value + left[a] + right[b];         //@ on
        if (light > sums[a + b + 1]) sums[a + b + 1] = light;  //@ on
      }
    }
    return sums;
  }

  return Math.max(...report(top));                             //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int bestEvening(TreeNode top, int k) {
    return max(report(top, k));                                //@ end
  }

  static int max(int[] sums) {
    return Arrays.stream(sums).max().getAsInt();
  }

  static int[] report(TreeNode lamp, int k) {
    if (lamp == null) return new int[] {0};                    //@ begin
    int[] left = report(lamp.left, k), right = report(lamp.right, k);
    int sizes = Math.min(k, left.length + right.length - 1);
    int[] sums = new int[sizes + 1];
    Arrays.fill(sums, Integer.MIN_VALUE);
    sums[0] = max(left) + max(right);                          //@ off
    for (int a = 0; a < left.length; a++) {
      for (int b = 0; b < right.length && a + b < k; b++) {
        int light = lamp.value + left[a] + right[b];           //@ on
        sums[a + b + 1] = Math.max(sums[a + b + 1], light);    //@ on
      }
    }
    return sums;
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

vector<int> report(TreeNode* lamp, int k) {
  if (!lamp) return {0};                                       //@ begin
  vector<int> left = report(lamp->left, k), right = report(lamp->right, k);
  int l = left.size(), r = right.size();
  vector<int> sums(min(k, l + r - 1) + 1, INT_MIN);
  sums[0] = *max_element(left.begin(), left.end())             //@ off
          + *max_element(right.begin(), right.end());          //@ off
  for (int a = 0; a < l; a++) {
    for (int b = 0; b < r && a + b < k; b++) {
      int light = lamp->value + left[a] + right[b];            //@ on
      sums[a + b + 1] = max(sums[a + b + 1], light);           //@ on
    }
  }
  return sums;
}

int bestEvening(TreeNode* top, int k) {
  vector<int> sums = report(top, k);
  return *max_element(sums.begin(), sums.end());               //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Switches off the weakest lamp',
      js: `
function bestEvening(top, k) {
  const lamps = [];
  const walk = (lamp, above) => { if (!lamp) return; const me = { value: lamp.value, above, on: lamp.value > 0 }; lamps.push(me); walk(lamp.left, me); walk(lamp.right, me); };
  walk(top, null);
  for (;;) {
    const groups = new Map();
    for (const lamp of lamps) {
      if (!lamp.on) continue;
      lamp.first = lamp.above?.on ? lamp.above.first : lamp;
      if (!groups.has(lamp.first)) groups.set(lamp.first, []);
      groups.get(lamp.first).push(lamp);
    }
    const hot = [...groups.values()].filter((group) => group.length > k);
    if (!hot.length) return lamps.reduce((sum, lamp) => sum + (lamp.on ? lamp.value : 0), 0);
    for (const group of hot) group.reduce((a, b) => (b.value < a.value ? b : a)).on = false;
  }
}
`,
    },
    {
      name: 'Gives each side k - 1 places',
      js: `
function bestEvening(top, k) {
  const report = (lamp) => {
    if (!lamp) return [0];
    const left = report(lamp.left), right = report(lamp.right), sums = [Math.max(...left) + Math.max(...right)];
    for (let size = 1; size <= k; size++) sums[size] = lamp.value + Math.max(...left.slice(0, size)) + Math.max(...right.slice(0, size));
    return sums;
  };
  return Math.max(...report(top));
}
`,
    },
    {
      name: 'Lets a group grow to k + 1',
      js: `
function bestEvening(top, k) {
  const report = (lamp) => {
    if (!lamp) return [0];
    const left = report(lamp.left), right = report(lamp.right), sums = [Math.max(...left) + Math.max(...right)];
    left.forEach((x, a) => right.forEach((y, b) => { if (a + b <= k) sums[a + b + 1] = Math.max(sums[a + b + 1] ?? -Infinity, lamp.value + x + y); }));
    return sums;
  };
  return Math.max(...report(top));
}
`,
    },
    {
      name: 'Lights both children of a dark lamp',
      js: `
function bestEvening(top, k) {
  const report = (lamp) => {
    if (!lamp) return [0];
    const left = report(lamp.left), right = report(lamp.right), lit = (list) => (list.length > 1 ? Math.max(...list.slice(1)) : 0);
    const sums = [lit(left) + lit(right)];
    left.forEach((x, a) => right.forEach((y, b) => { if (a + b < k) sums[a + b + 1] = Math.max(sums[a + b + 1] ?? -Infinity, lamp.value + x + y); }));
    return sums;
  };
  return Math.max(...report(top));
}
`,
    },
    {
      name: 'Forgets that a dark lamp parts the groups',
      js: `
function bestEvening(top, k) {
  const report = (lamp) => {
    if (!lamp) return [0];
    const left = report(lamp.left), right = report(lamp.right), sums = [];
    left.forEach((x, a) => right.forEach((y, b) => {
      if (a + b <= k) sums[a + b] = Math.max(sums[a + b] ?? -Infinity, x + y);
      if (a + b < k) sums[a + b + 1] = Math.max(sums[a + b + 1] ?? -Infinity, lamp.value + x + y);
    }));
    return sums;
  };
  return Math.max(...report(top));
}
`,
    },
    {
      name: 'Believes that a larger group is brighter',
      js: `
function bestEvening(top, k) {
  const report = (lamp) => {
    if (!lamp) return [0];
    const left = report(lamp.left), right = report(lamp.right), sums = [left[left.length - 1] + right[right.length - 1]];
    left.forEach((x, a) => right.forEach((y, b) => { if (a + b < k) sums[a + b + 1] = Math.max(sums[a + b + 1] ?? -Infinity, lamp.value + x + y); }));
    return sums;
  };
  return Math.max(...report(top));
}
`,
    },
  ],
  mistakes: [
    { title: 'Switching off the weakest lamp of a large group', text: 'It looks reasonable to begin with everything on and to take out the lamp that is missed least. But what counts as well is how the lamp parts the group. A brighter one in the middle can split it into small pieces that all stay on.', wrong: 'Switches off the weakest lamp', shows: { top: [5, 4, 5, null, null, 5, 5], k: 2 } },
    { title: 'Giving the same places to both sides', text: 'A lamp that is on joins both groups below it. If the left side uses a places, only k - 1 - a are left for the right one. Looking for the best of each side on its own makes groups of up to 2k - 1 lamps.', wrong: 'Gives each side k - 1 places', shows: { top: [9, 2, 3, 4, null, null, 5], k: 3 } },
    { title: 'Switching the children on below a dark lamp', text: 'When a lamp is off, each child may do what is best for it, and that can be off too. So take the largest entry of the whole list, including the first one.', wrong: 'Lights both children of a dark lamp', shows: { top: [6, 1, null, 2, null, 7], k: 1 } },
    { title: 'Handing up the last entry instead of the best', text: 'With positive values only, the fullest group would often win. A flickering lamp or a dark one in a good place changes that, and even without flickering ones the size says little about the sum.', wrong: 'Believes that a larger group is brighter', shows: { top: [-3, 6, 5, -4], k: 4 } },
  ],
  questions: [
    { q: 'Is it ever worth switching a flickering lamp on?', a: 'No. If you switch it off, the sum grows, and its group falls apart into smaller ones, which are allowed as well. So every lamp with a negative value stays off. You could use that to save work, but the code does not need to know it.' },
    { q: 'Why is joining the lists not k² steps for each lamp?', a: 'A list has at most one entry more than its branch has lamps. Two long lists meet only where two large branches meet, and that happens at few lamps. Added up, the steps stay near n · k. With lists of fixed length k + 1 it really would be n · k².' },
    { q: 'What does the case k = 1 mean?', a: 'Then no two neighbours may be on. Each report has two entries, off and on, and a lamp that is on needs both children off. That is the well-known question about a largest sum without neighbours.' },
    { q: 'How do I find out which lamps are on?', a: 'Keep for each entry the pair a and b that led to it. Then walk from the top down: take the best entry of the top lamp, and each lamp tells its children which entry they have to use. If a lamp is off, its children use their best one.' },
    { q: 'Does it work if a lamp has more than two cables?', a: 'Yes. Join the children one after the other: start with a list for the lamp alone, and for each child share the places between what is there already and the new child.' },
  ],
  related: ['largest-sum-without-neighbours-in-a-tree', 'best-choice-when-parents-come-first', 'best-path-in-a-tree'],
}
