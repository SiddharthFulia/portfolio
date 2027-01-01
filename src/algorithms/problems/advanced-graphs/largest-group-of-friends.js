const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const upTo = (k) => Array.from({ length: k }, (_, i) => i)
const pairsOf = (xs) => xs.flatMap((a, i) => xs.slice(i + 1).map((b) => [a, b]))
const whoKnows = (n, friends) => { const knows = upTo(n).map(() => Array(n).fill(false)); for (const [a, b] of friends) knows[a][b] = knows[b][a] = true; return knows }
const inSet = (set, n) => upTo(n).filter((x) => (set >> x) & 1)
// The first half of the people stands on the left, the second half on the right
const SPOTS = { '6;0,3;0,4;0,5;1,2;1,3;1,4;2,4': [[0.3, 0], [0.5, 0.85], [0, 1.6], [2, 0.75], [1.8, 1.6], [2, 0]] }
function painter(n, friends) {
  const h = n >> 1, side = (k, many) => (many < 2 ? 0.8 : (1.6 * k) / (many - 1))
  const pos = SPOTS[[n, ...friends].join(';')] ?? upTo(n).map((x) => (x < h ? [x % 2 ? 0.45 : 0, side(x, h)] : [(x - h) % 2 ? 1.75 : 2.2, side(x - h, n - h)]))
  return (tone = {}, paths = {}) => ({ nodes: upTo(n), edges: friends, pos, tone, paths })
}
const linksIn = (friends, group) => friends.filter(([a, b]) => group.includes(a) && group.includes(b))
const linksOut = (friends, group, others) => friends.filter(([a, b]) => (group.includes(a) && others.includes(b)) || (group.includes(b) && others.includes(a)))
const FRIENDS = { type: 'graph', label: 'a line: the two are friends' }

export default {
  rank: 470,
  title: 'Largest group of friends',
  known: ['maximum clique'],
  also: ['max clique problem', 'largest complete subgraph', 'largest set of people who all know each other'],
  level: 'hard',
  sections: ['backtracking'],
  tags: ['backtracking', 'meet in the middle', 'bitmask', 'graph'],
  topics: ['graphs', 'stacks'],
  about: 'Find the largest group of people in which everyone is friends with everyone else.',

  task: [
    'You have a hut in the mountains for one weekend and want to invite as many people as possible. But a hut is small, and strangers in it are no fun. So the rule is: **everybody who comes must already be friends with everybody else who comes**.',
    'There are `n` people, numbered from 0 to `n - 1`. The list `friends` names all pairs who are friends. Friendship goes both ways, but it does not pass on: if 0 is friends with 1, and 1 with 2, then 0 and 2 may still be strangers.',
    'Return the largest group as a list of numbers, in any order. If there are several of the same size, any of them is right. One person alone is a group too.',
  ],
  call: {
    name: 'largestGroup',
    takes: {
      n: { type: 'int', label: 'People', min: 1, max: 30, most: 7 },
      friends: { type: 'int[][]', label: 'Pairs of friends', min: 0, max: 29, least: 0, upTo: 435, most: 14 },
    },
    gives: 'int[]',
    valid({ n, friends }) {
      if (friends.some((pair) => pair.length !== 2)) return 'Each entry needs two people, such as [0, 3].'
      const far = friends.flat().find((x) => x >= n)
      if (far !== undefined) return `There is no person ${far}. With ${n} ${n === 1 ? 'person' : 'people'} the last one is ${n - 1}.`
      if (friends.some(([a, b]) => a === b)) return 'A pair needs two different people.'
      if (new Set(friends.map(([a, b]) => Math.min(a, b) * n + Math.max(a, b))).size < friends.length) return 'Name each pair only once.'
    },
  },
  same: (got, want, { n, friends }) => {
    if (!Array.isArray(got) || got.length !== want.length || new Set(got).size < got.length) return false
    const knows = whoKnows(n, friends)
    return got.every((x) => Number.isInteger(x) && x >= 0 && x < n) && pairsOf(got).every(([a, b]) => knows[a][b])
  },
  examples: [
    { in: { n: 6, friends: [[0, 3], [0, 4], [0, 5], [1, 2], [1, 3], [1, 4], [2, 4]] }, out: [1, 2, 4], why: '1, 2 and 4 are all friends with each other. Nobody else is friends with all three, and there is no other group of three.' },
    { in: { n: 4, friends: [[3, 0], [1, 2], [0, 2], [3, 1], [0, 1], [2, 3]] }, out: [0, 1, 2, 3], why: 'Here everybody is friends with everybody, so all four come.' },
    { in: { n: 3, friends: [] }, out: [0], why: 'No two are friends. So only one person can come, no matter who.' },
  ],
  limits: [
    { is: '1 to 30 people', so: 'There are 2 · 2 · … · 2 = 1,073,741,824 ways to choose from 30 people. That is too many to check them all.' },
    { is: 'Each pair stands in the list only once', so: 'So [0, 3] says it for both sides, and [3, 0] does not come as well.', met: ({ friends }) => friends.length > 0 },
  ],
  hints: [
    'Let a group grow one by one. Who can still join, once 0 and 3 are in? This list only ever gets shorter.',
    'If the group and all who could still join are together not more than the best group so far, you need not go on.',
    'Another way: 30 people are too many, but 15 are not. What would you like to know about one half when you have already chosen in the other half?',
  ],
  asks: {
    views: { people: FRIENDS },
    *steps({ n, friends }) {
      const draw = painter(n, friends)
      yield { say: 'Six people. A line joins two who are friends.', people: draw() }
      yield { say: '0 has three friends: 3, 4 and 5. But these three do not know each other, so they cannot all come together.', people: draw({ now: [0], bad: [3, 4, 5] }, { now: [[0, 3], [0, 4], [0, 5]] }) }
      yield { say: 'In a group each pair needs a line. 0, 3 and 1 fail: 0 and 1 have no line between them.', people: draw({ bad: [0, 1], pair: [3] }, { pair: [[0, 3], [1, 3]] }) }
      yield { say: '1, 2 and 4 make it: all three lines are there. No fourth person is friends with all of them.', people: draw({ good: [1, 2, 4] }, { good: [[1, 2], [1, 4], [2, 4]] }) }
      yield { say: 'No other three do, and four do not at all. So the answer is [1, 2, 4], in any order.', people: draw({ good: [1, 2, 4] }, { good: [[1, 2], [1, 4], [2, 4]] }) }
    },
  },
  hidden: [
    { name: 'One person', in: { n: 1, friends: [] }, breaks: 'Code that takes it for granted that there is something at all. Here there is nothing.' },
    { name: 'A ring of five', in: { n: 5, friends: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0]] }, breaks: 'Code that asks only whether the new one knows the one before.', catches: ['Asks only whether the new one knows the one before'] },
    { name: 'The one with most friends stays at home', in: { n: 7, friends: [[0, 1], [0, 2], [0, 3], [0, 4], [4, 5], [5, 6], [4, 6]] }, breaks: 'Code that begins with the one who has the most friends and adds who fits.', catches: ['Begins with the one who has the most friends and adds who fits', 'Compares only the rest with the best, without the group'] },
    { name: 'Three pairs who are not friends', in: { n: 6, friends: [[0, 2], [0, 3], [0, 4], [0, 5], [1, 2], [1, 3], [1, 4], [1, 5], [2, 4], [2, 5], [3, 4], [3, 5]] }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'Everybody has a wrong first friend', in: { n: 6, friends: [[0, 5], [1, 4], [2, 3], [2, 4], [2, 5], [4, 5]] }, breaks: 'Code that tries everybody as the first one, then adds in the order of the list.', catches: ['Tries everybody as the first one, then adds in the order of the list', 'Asks only whether the new one knows the one before', 'Compares only the rest with the best, without the group'] },
    { name: 'A wrong first friend for 3, 4 and 6', in: { n: 7, friends: [[0, 3], [1, 4], [2, 6], [3, 4], [3, 6], [4, 6]] }, breaks: 'Code that compares only the rest with the best, without the group.', catches: ['Tries everybody as the first one, then adds in the order of the list', 'Asks only whether the new one knows the one before', 'Compares only the rest with the best, without the group'] },
    { name: 'Four at the front', in: { n: 6, friends: [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3], [3, 4], [4, 5]] }, breaks: 'Code that asks only whether the new one knows the one before.', catches: ['Asks only whether the new one knows the one before', 'Compares only the rest with the best, without the group'] },
    { name: 'Four at the back', in: { n: 7, friends: [[3, 4], [6, 3], [3, 5], [5, 4], [4, 6], [5, 6], [0, 1], [1, 3], [2, 6]] }, breaks: 'Code that compares only the rest with the best, without the group.', catches: ['Asks only whether the new one knows the one before', 'Compares only the rest with the best, without the group'] },
    { name: 'All but one pair', in: { n: 5, friends: [[0, 1], [0, 2], [0, 3], [0, 4], [1, 2], [1, 3], [2, 3], [2, 4], [3, 4]] }, breaks: 'Code that asks only whether the new one knows the one before.', catches: ['Asks only whether the new one knows the one before', 'Compares only the rest with the best, without the group'] },
    { name: 'Two groups that share a person', in: { n: 7, friends: [[0, 1], [0, 2], [1, 2], [2, 3], [2, 4], [2, 5], [3, 4], [3, 5], [4, 5], [5, 6]] }, breaks: 'Code that compares only the rest with the best, without the group.', catches: ['Asks only whether the new one knows the one before', 'Compares only the rest with the best, without the group'] },
    { name: 'A wrong first friend for each of four', in: { n: 8, friends: [[0, 4], [1, 5], [2, 6], [3, 7], [4, 5], [4, 6], [4, 7], [5, 6], [5, 7], [6, 7]] }, breaks: 'Code that tries everybody as the first one, then adds in the order of the list.', catches: ['Tries everybody as the first one, then adds in the order of the list', 'Asks only whether the new one knows the one before', 'Compares only the rest with the best, without the group'] },
    { name: 'Random, size 30', size: 30, make: 'random', breaks: 'Ways that are right but too slow. “Check every choice of people” runs out of time here in JavaScript, Python and C++.', catches: ['check-every-choice: js, python, cpp', 'Compares only the rest with the best, without the group'], near: ['check-every-choice: java'] },
    { name: 'Hardest, size 30', size: 30, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Check every choice of people” runs out of time here.', catches: ['check-every-choice', 'Compares only the rest with the best, without the group'] },
  ],
  random(r, n) {
    // At 30 people all are friends, so that the longest possible list is tested as well
    if (n === 30) return { n, friends: r.shuffle(pairsOf(upTo(n))) }
    const size = n || r.int(3, 7), chance = n ? 0.6 : r.pick([0.4, 0.6, 0.8]), group = r.shuffle(upTo(size)).slice(0, n ? 8 : 2)
    const friends = pairsOf(upTo(size)).filter(([a, b]) => r.chance(chance) || (group.includes(a) && group.includes(b))).map(([a, b]) => (r.chance(0.5) ? [a, b] : [b, a]))
    return { n: size, friends: n ? r.shuffle(friends) : r.shuffle(friends).slice(0, 14) }
  },
  // Threes who are not friends with each other, but with everybody else: from each three one can come
  worst: (n) => ({ n, friends: pairsOf(upTo(n)).filter(([a, b]) => Math.floor(a / 3) !== Math.floor(b / 3)) }),

  approaches: [
    {
      id: 'check-every-choice',
      name: 'Check every choice of people',
      time: 'O(n² · 2ⁿ)', space: 'O(n²)',
      cost: 'Each person comes or does not come, that makes 2ⁿ choices. For one choice you may have to look at all its pairs, up to n · (n - 1) / 2 of them.',
      idea: [
        'Every whole number from 1 to 2ⁿ - 1 stands for one choice. Write it with zeros and ones: a one at place 3 says that person 3 comes.',
        'Go through all these numbers. A choice that has no more people than the best group so far can be skipped at once. For the others check whether each pair is friends.',
      ],
      right: 'Each possible choice has its own number, so none is left out. And a group is only kept when all its pairs have been checked.',
      use: 'For up to about 20 people, and to test the faster ways.',
      views: { people: FRIENDS, choice: { type: 'row', label: '1: comes, 0: does not come' } },
      *steps({ n, friends }) {
        const draw = painter(n, friends), knows = whoKnows(n, friends)
        let best = [], fails = 0, hidden = 0
        const show = (at, say, set, tone = {}, paths = {}, rowTone = {}) => ({ at, say, vars: { 'best size': best.length }, people: draw(tone, paths), choice: { cells: upTo(n).map((x) => (set >> x) & 1), tone: rowTone } })
        yield show('begin', `Six people make 63 choices. Go through all of them, and check only those with more people than the best group so far.`.replace('Six people make 63', `${n} ${n === 1 ? 'person makes' : 'people make'} ${2 ** n - 1}`).replace('1 choices', '1 choice'), 0)
        for (let set = 1; set < 2 ** n; set++) {
          const group = inSet(set, n)
          if (group.length <= best.length) continue
          const gap = pairsOf(group).find(([a, b]) => !knows[a][b])
          if (gap) {
            if (++fails > 3) { hidden++; continue }
            yield show('check', `${group.length > 2 ? `${list(group)}: ` : ''}${gap[0]} and ${gap[1]} are not friends, so this choice fails.`, set, { pair: group.filter((x) => !gap.includes(x)), bad: gap }, { pair: linksIn(friends, group) }, { pair: group })
            continue
          }
          if (hidden) yield show('check', `${hidden} more ${hidden === 1 ? 'choice was' : 'choices were'} large enough, but in each of them some pair is not friends.`, set - 1)
          best = group; fails = hidden = 0
          yield show('keep', `${list(group)}: ${group.length === 1 ? 'one person alone is always fine' : group.length === 2 ? 'they are friends' : 'every pair is friends'}. That is the best group so far, ${group.length} ${group.length === 1 ? 'person' : 'people'}.`, set, { good: group }, { good: linksIn(friends, group) }, { good: group })
        }
        if (hidden) yield show('check', `${hidden} more ${hidden === 1 ? 'choice was' : 'choices were'} large enough, but in each of them some pair is not friends.`, 2 ** n - 1)
        yield show('end', `All ${n === 1 ? 'choices' : `${2 ** n - 1} choices`} are done. The largest group is ${list(best)}.`, best.reduce((s, x) => s | (1 << x), 0), { good: best }, { good: linksIn(friends, best) }, { good: best })
        return best
      },
      code: {
        python: `
def largest_group(n, friends):
    knows = [[False] * n for _ in range(n)]
    for a, b in friends:
        knows[a][b] = knows[b][a] = True
    best = []                                  #@ begin
    for choice in range(1, 2 ** n):
        group = [x for x in range(n) if choice >> x & 1]
        if len(group) <= len(best):
            continue
        if all(knows[a][b] for a in group for b in group if a < b):   #@ check
            best = group                       #@ keep
    return best                                #@ end
`,
        js: `
function largestGroup(n, friends) {
  const knows = Array.from({ length: n }, () => Array(n).fill(false));
  for (const [a, b] of friends) knows[a][b] = knows[b][a] = true;
  let best = [];                               //@ begin
  for (let choice = 1; choice < 2 ** n; choice++) {
    const group = [];
    for (let x = 0; x < n; x++) if ((choice >> x) & 1) group.push(x);
    if (group.length <= best.length) continue;
    if (group.every((a) => group.every((b) => a === b || knows[a][b]))) {   //@ check
      best = group;                            //@ keep
    }
  }
  return best;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean allFriends(List<Integer> group, boolean[][] knows) {
    for (int a : group) for (int b : group) if (a != b && !knows[a][b]) return false;
    return true;
  }

  static int[] largestGroup(int n, int[][] friends) {
    boolean[][] knows = new boolean[n][n];
    for (int[] pair : friends) knows[pair[0]][pair[1]] = knows[pair[1]][pair[0]] = true;
    List<Integer> best = new ArrayList<>();    //@ begin
    for (int choice = 1; choice < 1 << n; choice++) {
      if (Integer.bitCount(choice) <= best.size()) continue;
      List<Integer> group = new ArrayList<>();
      for (int x = 0; x < n; x++) if ((choice >> x & 1) == 1) group.add(x);
      if (allFriends(group, knows)) {          //@ check
        best = group;                          //@ keep
      }
    }
    return best.stream().mapToInt(Integer::intValue).toArray();   //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool allFriends(const vector<int>& group, const vector<vector<bool>>& knows) {
  for (int a : group) for (int b : group) if (a != b && !knows[a][b]) return false;
  return true;
}

vector<int> largestGroup(int n, const vector<vector<int>>& friends) {
  vector<vector<bool>> knows(n, vector<bool>(n, false));
  for (const auto& pair : friends) knows[pair[0]][pair[1]] = knows[pair[1]][pair[0]] = true;
  vector<int> best;                            //@ begin
  for (int choice = 1; choice < 1 << n; choice++) {
    if (__builtin_popcount(choice) <= (int)best.size()) continue;
    vector<int> group;
    for (int x = 0; x < n; x++) if (choice >> x & 1) group.push_back(x);
    if (allFriends(group, knows)) {            //@ check
      best = group;                            //@ keep
    }
  }
  return best;                                 //@ end
}
`,
      },
    },
    {
      id: 'grow-and-drop-the-hopeless',
      name: 'Let a group grow, drop what is hopeless',
      time: 'O(3^(n/3))', space: 'O(n²)',
      cost: 'If you try k people at one point, each of them rules out at least k people. That is worst for k = 3: three tries, each with three people fewer. For 30 people this makes 3¹⁰ = 59,049 ends.',
      idea: [
        'Keep two lists: the group, in which all are friends, and `rest`, the people who are friends with **everybody** in the group. Take one of `rest` into the group and keep in `rest` only his or her friends.',
        'Two things save work. If the group and the whole of `rest` together are not more than the best group so far, stop here. And you need not try everybody: choose the person with the most friends in `rest`, and try only this one and those who are **not** friends with this one.',
      ],
      right: 'Why may you leave out the friends of the chosen person, say 0? Think of a largest group that can still be made. If it has neither 0 nor a stranger of 0 in it, then all in it are friends of 0. But then 0 could join, and it would be even larger. So 0 or one of the strangers of 0 is always in it, and these are the ones you try.',
      use: 'In practice this is the way to go. With few friendships most branches end very early, and then even several hundred people are possible.',
      views: { people: FRIENDS, lists: { type: 'grid', label: 'group, who can still join, best so far' } },
      *steps({ n, friends }) {
        const draw = painter(n, friends), knows = whoKnows(n, friends)
        let best = []
        const row = (xs) => (xs.length ? xs : ['·'])
        const show = (at, say, group, rest, extra = {}, cut = false) => ({ at, say, vars: { 'best size': best.length }, people: draw({ good: group, [cut ? 'bad' : 'pair']: rest.filter((x) => !extra.now?.includes(x)), ...extra }, { good: linksIn(friends, group), [cut ? 'bad' : 'pair']: linksOut(friends, group, rest) }), lists: { rows: [row(group), row(rest), row(best)], left: ['group', 'rest', 'best'], tone: { good: group.map((_, c) => [0, c]), [cut ? 'bad' : 'pair']: rest.map((_, c) => [1, c]), kept: best.map((_, c) => [2, c]) } } })
        const grow = function* (group, rest) {
          const name = group.length ? `Group ${list(group)}` : 'The group is empty', better = group.length > best.length
          if (better) best = group
          if (group.length + rest.length <= best.length) {
            if (rest.length) yield show('drop', `${name}: only ${list(rest)} can still join. That would be ${group.length + rest.length} at most, and ${best.length} ${best.length === 1 ? 'is' : 'are'} found already. Hopeless, so stop here.`, group, rest, {}, true)
            else yield show(better ? ['best', 'drop'] : 'drop', `${name}: nobody else is friends with ${group.length === 1 ? group[0] : group.length === 2 ? 'both' : 'all of them'}. ${better ? `That is a new best with ${group.length}.` : `That is ${group.length}, and the best has ${best.length}.`}`, group, rest)
            return
          }
          const known = (x) => rest.filter((y) => knows[x][y]).length
          let top = rest[0]
          for (const x of rest) if (known(x) > known(top)) top = x
          const others = rest.filter((x) => x !== top && !knows[top][x])
          yield show('pick', rest.length === 1 ? `${name}: ${top} is the only one who can still join, so try ${top}.`
            : `${name}. ${rest.length === n ? 'All' : list(rest)} can still join. ${known(top) ? `Nobody has more friends among them than ${top}` : 'No two of them are friends, so choose the first'}. Try ${top}${others.length ? ` and those who are not friends with ${top}: ${list(others)}` : ' only, as all others are friends with ' + top}.`, group, rest, { now: [top] })
          for (const x of [top, ...others].sort((a, b) => a - b)) yield* grow([...group, x], rest.filter((y) => knows[x][y]))
        }
        yield* grow([], upTo(n))
        yield show('end', `Nothing is left to try. The largest group is ${list(best)}.`, best, [])
        return best
      },
      code: {
        python: `
def largest_group(n, friends):
    knows = [[False] * n for _ in range(n)]
    for a, b in friends:
        knows[a][b] = knows[b][a] = True
    best = []

    def grow(group, rest):
        nonlocal best
        if len(group) > len(best):
            best = group                       #@ best
        if len(group) + len(rest) <= len(best):
            return                             #@ drop
        top = max(rest, key=lambda x: sum(knows[x][y] for y in rest))   #@ pick
        for x in rest:
            if x == top or not knows[top][x]:  #@ pick
                grow(group + [x], [y for y in rest if knows[x][y]])

    grow([], list(range(n)))
    return best                                #@ end
`,
        js: `
function largestGroup(n, friends) {
  const knows = Array.from({ length: n }, () => Array(n).fill(false));
  for (const [a, b] of friends) knows[a][b] = knows[b][a] = true;
  let best = [];

  function grow(group, rest) {
    if (group.length > best.length) best = group;            //@ best
    if (group.length + rest.length <= best.length) return;   //@ drop
    let top = rest[0], most = -1;
    for (const x of rest) {
      const known = rest.filter((y) => knows[x][y]).length;
      if (known > most) { top = x; most = known; }           //@ pick
    }
    for (const x of rest) {
      if (x !== top && knows[top][x]) continue;              //@ pick
      grow([...group, x], rest.filter((y) => knows[x][y]));
    }
  }

  grow([], [...knows.keys()]);
  return best;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<Integer> friendsOf(int x, List<Integer> rest, boolean[][] knows) {
    List<Integer> found = new ArrayList<>();
    for (int y : rest) if (knows[x][y]) found.add(y);
    return found;
  }

  static List<Integer> grow(List<Integer> group, List<Integer> rest, List<Integer> best,
                            boolean[][] knows) {
    if (group.size() > best.size()) best = group;            //@ best
    if (group.size() + rest.size() <= best.size()) return best;   //@ drop
    int top = -1, most = -1;
    for (int x : rest) {
      int known = friendsOf(x, rest, knows).size();
      if (known > most) { top = x; most = known; }           //@ pick
    }
    for (int x : rest) {
      if (x != top && knows[top][x]) continue;               //@ pick
      List<Integer> larger = new ArrayList<>(group);
      larger.add(x);
      best = grow(larger, friendsOf(x, rest, knows), best, knows);
    }
    return best;
  }

  static int[] largestGroup(int n, int[][] friends) {
    boolean[][] knows = new boolean[n][n];
    for (int[] pair : friends) knows[pair[0]][pair[1]] = knows[pair[1]][pair[0]] = true;
    List<Integer> all = new ArrayList<>();
    for (int x = 0; x < n; x++) all.add(x);
    List<Integer> best = grow(new ArrayList<>(), all, new ArrayList<>(), knows);
    return best.stream().mapToInt(Integer::intValue).toArray();   //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<vector<bool>> knows;
vector<int> best;

vector<int> friendsOf(int x, const vector<int>& rest) {
  vector<int> found;
  for (int y : rest) if (knows[x][y]) found.push_back(y);
  return found;
}

void grow(vector<int> group, const vector<int>& rest) {
  if (group.size() > best.size()) best = group;            //@ best
  if (group.size() + rest.size() <= best.size()) return;   //@ drop
  int top = -1, most = -1;
  for (int x : rest) {
    int known = friendsOf(x, rest).size();
    if (known > most) { top = x; most = known; }           //@ pick
  }
  for (int x : rest) {
    if (x != top && knows[top][x]) continue;               //@ pick
    group.push_back(x);
    grow(group, friendsOf(x, rest));
    group.pop_back();
  }
}

vector<int> largestGroup(int n, const vector<vector<int>>& friends) {
  knows.assign(n, vector<bool>(n, false));
  for (const auto& pair : friends) knows[pair[0]][pair[1]] = knows[pair[1]][pair[0]] = true;
  best.clear();
  vector<int> all;
  for (int x = 0; x < n; x++) all.push_back(x);
  grow({}, all);
  return best;                                 //@ end
}
`,
      },
    },
    {
      id: 'a-table-for-one-half',
      name: 'Two halves and a table',
      time: 'O(n · 2^(n/2))', space: 'O(2^(n/2))',
      cost: 'With 30 people each half has 15, and that makes 2¹⁵ = 32,768 choices per half. For each one you look at up to 15 people. Together that is about a million steps.',
      idea: [
        'Split the people into a first and a second half. For **every** choice from the first half write down the largest group inside it. A larger choice uses smaller ones: take one person x. Either x stays at home, or x comes, and then only friends of x in this choice can come too. Both answers are in the table already.',
        'Then go through all choices from the second half. If they are all friends, find out who in the first half is friends with each of them. The table says at once how many of these can come together.',
      ],
      right: 'Cut the largest group into its two parts. The part from the second half gets its turn, because all choices do. The part from the first half consists of people who are friends with all of them, so it is one of the groups that the table entry looks at. The table gives one that is at least as large, and everybody in it fits.',
      use: 'When there are very many friendships, so that little can be dropped. The time does not depend on who is friends with whom, but the memory doubles with every two people more.',
      views: { people: { type: 'graph', label: 'left: first half, right: second half' }, table: { type: 'grid', label: 'above a choice, below its largest group' } },
      *steps({ n, friends }) {
        const draw = painter(n, friends), knows = whoKnows(n, friends), h = n >> 1, table = [[]], short = (xs) => (xs.length ? xs.join('') : '·')
        let best = []
        const names = upTo(1 << h).map((s) => short(inSet(s, h)))
        const show = (at, say, tone, paths, cells) => ({ at, say, vars: { 'best size': best.length }, people: draw(tone, paths), table: { rows: [names.map((_, s) => (table[s] ? short(table[s]) : ' '))], top: names, tone: cells } })
        const col = (s) => [[0, s]]
        yield show('begin', h ? `On the left ${h === 1 ? 'is' : 'are'} ${list(upTo(h))}, on the right ${list(upTo(n - h).map((x) => x + h))}. First fill the table for the left half. It has ${1 << h} choices, and 34 means 3 and 4.`.replace('34 means 3 and 4', h > 1 ? '01 means 0 and 1' : '· means nobody') : 'The first half is empty, so the table only knows the choice with nobody.', { pair: upTo(h) }, {}, {})
        for (let s = 1; s < 1 << h; s++) {
          const inside = inSet(s, h), x = inside[0], without = s ^ (1 << x), withX = inside.filter((y) => knows[x][y]), w = withX.reduce((k, y) => k | (1 << y), 0)
          const a = table[without], b = [x, ...table[w]]
          table[s] = b.length > a.length ? b : a
          yield show('table', inside.length === 1 ? `Only ${x} to choose from: the largest group is ${x} alone.`
            : `${list(inside)}: without ${x} the table says ${list(a)}. With ${x} there ${withX.length === 1 ? 'is' : 'are'} ${withX.length ? `${list(withX)} left as ${withX.length === 1 ? 'a friend' : 'friends'}, that gives ${list(b)}` : `no friends left, that gives ${x} alone`}. So enter ${list(table[s])}.`, { good: table[s], pair: inside.filter((y) => !table[s].includes(y)) }, { good: linksIn(friends, table[s]) }, { now: col(s), ...(inside.length > 1 ? { pair: [without, w].filter((k) => k).map((k) => [0, k]) } : {}) })
        }
        for (let t = 0; t < 1 << (n - h); t++) {
          const chosen = inSet(t, n - h).map((x) => x + h), gap = pairsOf(chosen).find(([a, b]) => !knows[a][b])
          if (gap) { yield show('skip', `On the right ${list(chosen)}: ${chosen.length > 2 ? `${gap[0]} and ${gap[1]}` : 'they'} are not friends, so skip this choice.`, { bad: gap, pair: chosen.filter((x) => !gap.includes(x)) }, {}, {}); continue }
          const common = upTo(h).filter((x) => chosen.every((y) => knows[x][y])), s = common.reduce((k, y) => k | (1 << y), 0), group = [...table[s], ...chosen], better = group.length > best.length
          if (better) best = group
          const end = better ? ` Together ${group.length}, a new best.` : ` Together ${group.length}, not more than ${best.length}.`
          yield show(better ? ['look', 'keep'] : 'look', chosen.length ? `On the right ${list(chosen)}. ${common.length ? `On the left ${list(common)} ${common.length === 1 ? 'is' : 'are'} friends with ${chosen.length === 1 ? chosen[0] : 'all of them'}. The table says: ${list(table[s])}.` : `Nobody on the left is friends with ${chosen.length === 1 ? chosen[0] : 'all of them'}.`}${end}`
            : `Nobody on the right: then all on the left are possible. The table says: ${h ? list(table[s]) : 'nobody'}.${end}`, { now: chosen, good: table[s], pair: common.filter((x) => !table[s].includes(x)) }, { good: linksIn(friends, group) }, { good: col(s) })
        }
        yield show('end', `All choices on the right are done. The largest group is ${list(best)}.`, { good: best }, { good: linksIn(friends, best) }, {})
        return best
      },
      code: {
        python: `
def largest_group(n, friends):
    knows = [0] * n
    for a, b in friends:
        knows[a] |= 1 << b
        knows[b] |= 1 << a
    size = lambda choice: bin(choice).count("1")
    h = n // 2
    table = [0] * (1 << h)                     #@ begin
    for s in range(1, 1 << h):
        x = size((s & -s) - 1)
        without, with_x = table[s & (s - 1)], table[s & knows[x]] | 1 << x   #@ table
        table[s] = with_x if size(with_x) > size(without) else without   #@ table
    best = 0
    for t in range(0, 1 << n, 1 << h):
        common, fits = (1 << h) - 1, True
        for x in range(h, n):
            if t >> x & 1:
                common &= knows[x]
                fits = fits and t & ~knows[x] == 1 << x   #@ skip
        if fits and size(t | table[common]) > size(best):   #@ look
            best = t | table[common]           #@ keep
    return [x for x in range(n) if best >> x & 1]   #@ end
`,
        js: `
function largestGroup(n, friends) {
  const knows = Array(n).fill(0);
  for (const [a, b] of friends) {
    knows[a] |= 1 << b;
    knows[b] |= 1 << a;
  }
  const size = (choice) => {
    let count = 0;
    for (; choice; choice &= choice - 1) count++;
    return count;
  };
  const h = n >> 1;
  const table = Array(1 << h).fill(0);         //@ begin
  for (let s = 1; s < 1 << h; s++) {
    let x = 0;
    while (!((s >> x) & 1)) x++;
    const without = table[s ^ (1 << x)], withX = table[s & knows[x]] | (1 << x);   //@ table
    table[s] = size(withX) > size(without) ? withX : without;   //@ table
  }
  let best = 0;
  for (let right = 0; right < 1 << (n - h); right++) {
    const t = right << h;
    let common = (1 << h) - 1, fits = true;
    for (let x = h; x < n; x++) {
      if (!((t >> x) & 1)) continue;
      common &= knows[x];
      if ((t & ~knows[x]) !== 1 << x) fits = false;   //@ skip
    }
    if (fits && size(t | table[common]) > size(best)) {   //@ look
      best = t | table[common];                //@ keep
    }
  }
  return [...knows.keys()].filter((x) => (best >> x) & 1);   //@ end
}
`,
        java: `
import java.util.stream.IntStream;

class Solution {
  static int[] largestGroup(int n, int[][] friends) {
    int[] knows = new int[n];
    for (int[] pair : friends) {
      knows[pair[0]] |= 1 << pair[1];
      knows[pair[1]] |= 1 << pair[0];
    }
    int h = n / 2;
    int[] table = new int[1 << h];             //@ begin
    for (int s = 1; s < 1 << h; s++) {
      int x = Integer.numberOfTrailingZeros(s);
      int without = table[s ^ (1 << x)], withX = table[s & knows[x]] | (1 << x);   //@ table
      table[s] = Integer.bitCount(withX) > Integer.bitCount(without) ? withX : without;   //@ table
    }
    int best = 0;
    for (int right = 0; right < 1 << (n - h); right++) {
      int t = right << h, common = (1 << h) - 1;
      boolean fits = true;
      for (int x = h; x < n; x++) {
        if ((t >> x & 1) == 0) continue;
        common &= knows[x];
        if ((t & ~knows[x]) != 1 << x) fits = false;   //@ skip
      }
      if (fits && Integer.bitCount(t | table[common]) > Integer.bitCount(best)) {   //@ look
        best = t | table[common];              //@ keep
      }
    }
    int group = best;
    return IntStream.range(0, n).filter(x -> (group >> x & 1) == 1).toArray();   //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> largestGroup(int n, const vector<vector<int>>& friends) {
  vector<int> knows(n, 0);
  for (const auto& pair : friends) {
    knows[pair[0]] |= 1 << pair[1];
    knows[pair[1]] |= 1 << pair[0];
  }
  auto size = [](int choice) { return __builtin_popcount(choice); };
  int h = n / 2;
  vector<int> table(1 << h, 0);                //@ begin
  for (int s = 1; s < 1 << h; s++) {
    int x = __builtin_ctz(s);
    int without = table[s ^ (1 << x)], withX = table[s & knows[x]] | (1 << x);   //@ table
    table[s] = size(withX) > size(without) ? withX : without;   //@ table
  }
  int best = 0;
  for (int right = 0; right < 1 << (n - h); right++) {
    int t = right << h, common = (1 << h) - 1;
    bool fits = true;
    for (int x = h; x < n; x++) {
      if (!(t >> x & 1)) continue;
      common &= knows[x];
      if ((t & ~knows[x]) != 1 << x) fits = false;   //@ skip
    }
    if (fits && size(t | table[common]) > size(best)) {   //@ look
      best = t | table[common];                //@ keep
    }
  }
  vector<int> group;
  for (int x = 0; x < n; x++) if (best >> x & 1) group.push_back(x);
  return group;                                //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Begins with the one who has the most friends and adds who fits',
      js: `
function largestGroup(n, friends) {
  const knows = Array.from({ length: n }, () => new Set());
  for (const [a, b] of friends) {
    knows[a].add(b);
    knows[b].add(a);
  }
  const order = [...knows.keys()].sort((a, b) => knows[b].size - knows[a].size);
  const group = [];
  for (const x of order) if (group.every((y) => knows[x].has(y))) group.push(x);
  return group;
}
`,
    },
    {
      name: 'Tries everybody as the first one, then adds in the order of the list',
      js: `
function largestGroup(n, friends) {
  const knows = Array.from({ length: n }, () => new Set());
  for (const [a, b] of friends) {
    knows[a].add(b);
    knows[b].add(a);
  }
  let best = [];
  for (let first = 0; first < n; first++) {
    const group = [first];
    for (let x = 0; x < n; x++) {
      if (x !== first && group.every((y) => knows[x].has(y))) group.push(x);
    }
    if (group.length > best.length) best = group;
  }
  return best;
}
`,
    },
    {
      name: 'Asks only whether the new one knows the one before',
      js: `
function largestGroup(n, friends) {
  const knows = Array.from({ length: n }, () => new Set());
  for (const [a, b] of friends) {
    knows[a].add(b);
    knows[b].add(a);
  }
  let best = [];
  for (let first = 0; first < n; first++) {
    const group = [first];
    for (let x = first + 1; x < n; x++) if (knows[x].has(group.at(-1))) group.push(x);
    if (group.length > best.length) best = group;
  }
  return best;
}
`,
    },
    {
      name: 'Compares only the rest with the best, without the group',
      js: `
function largestGroup(n, friends) {
  const knows = Array.from({ length: n }, () => Array(n).fill(false));
  for (const [a, b] of friends) knows[a][b] = knows[b][a] = true;
  let best = [];
  function grow(group, rest) {
    if (group.length > best.length) best = group;
    if (rest.length < best.length || !rest.length) return;
    const known = (x) => rest.filter((y) => knows[x][y]).length;
    const top = rest.reduce((a, b) => (known(b) > known(a) ? b : a));
    for (const x of rest) {
      if (x === top || !knows[top][x]) grow([...group, x], rest.filter((y) => knows[x][y]));
    }
  }
  grow([], [...knows.keys()]);
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'Starting with the most popular one', text: 'Somebody can have many friends who do not know each other. Then only one of them can come along. A person with few friends may belong to the largest group.', wrong: 'Begins with the one who has the most friends and adds who fits', shows: { n: 7, friends: [[0, 1], [0, 2], [0, 3], [0, 4], [4, 5], [5, 6], [4, 6]] } },
    { title: 'Never taking anybody back', text: 'Also if everybody gets a turn as the first one, the **second** one can be wrong already. Whoever is added shuts others out. So you have to try other people at each place, not only at the first.', wrong: 'Tries everybody as the first one, then adds in the order of the list', shows: { n: 6, friends: [[0, 5], [1, 4], [2, 3], [2, 4], [2, 5], [4, 5]] } },
    { title: 'Checking only the last one', text: 'If 0 knows 1, and 1 knows 2, then 0 and 2 can still be strangers. A new person has to be friends with everybody in the group.', wrong: 'Asks only whether the new one knows the one before', shows: { n: 3, friends: [[0, 1], [1, 2]] } },
    { title: 'Stopping too early', text: 'Those who are in the group already count as well. If you compare only the length of `rest` with the best size, you throw away branches that would have been larger.', wrong: 'Compares only the rest with the best, without the group', shows: { n: 3, friends: [[0, 1], [0, 2], [1, 2]] } },
    { title: 'Too many bits', text: 'In JavaScript the signs << and & only work with 32 bits, in Java and C++ an `int` has 32 bits too. That is enough for 30 people. For 40 you need larger numbers, or lists as in the second approach.' },
  ],
  questions: [
    { q: 'What is a clique?', a: 'The word for such a group in graph theory: points of which every two are linked. The largest one is called the maximum clique. If a group only cannot be made larger by adding somebody, it is called maximal, and it may be much smaller than the largest.' },
    { q: 'Is there a really fast way?', a: 'Nobody knows one. The problem is NP-complete: if there were a way whose time grows only like a power of n, thousands of other hard problems would be solved as well. Most people who study this believe that there is none.' },
    { q: 'How many people are possible in practice?', a: 'That depends on the friendships. If everybody knows only a few others, the second approach manages thousands. With 200 people of whom half the pairs are friends it still works. If nearly all are friends, 100 can be too many.' },
    { q: 'What has it to do with touching all links?', a: 'Turn the drawing round: draw a line where two are **not** friends. In the largest group no line joins two people. So those who stay at home touch every line, and they are as few as possible.' },
    { q: 'Is there always a group of three?', a: 'No, a ring of five has none. But among any six people there are always three who all know each other, or three who are all strangers. That is the best known sentence of Ramsey theory.' },
    { q: 'Where is this used?', a: 'To compare molecules, to find people who act together in a network, or to read noisy pictures: two observations are linked if they fit together, and the largest group in which all fit is most likely the true one.' },
  ],
  related: ['fewest-points-that-touch-all-links', 'reach-a-sum-with-forty-numbers', 'all-selections-of-a-list', 'colour-a-map-with-k-colours'],
}
