const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const listed = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const nth = (k) => `${k}${[11, 12, 13].includes(k % 100) ? 'th' : ['th', 'st', 'nd', 'rd'][k % 10] ?? 'th'}`
const rankOf = (k) => (k === 1 ? 'largest' : `${nth(k)} largest`)
const keepers = (n) => (n === 1 ? '1 keeper' : `${n} keepers`)
// All keepers, the one with the most jars first. With equal jars the smaller number is ahead.
const byHoney = (honey) => range(0, honey.length).sort((a, b) => honey[b] - honey[a] || a - b)
// The groups as a table: one line for each, its keepers from the most jars down
const table = (honey, groups, tone = {}) => {
  const order = byHoney(honey), rows = groups.map((g) => order.filter((i) => g.includes(i))), wide = Math.max(3, ...rows.map((g) => g.length))
  const cells = (keys) => keys.flatMap((i) => rows.flatMap((g, y) => (g.includes(i) ? [[y, g.indexOf(i)]] : [])))
  return { top: range(1, wide + 1).map(nth), rows: rows.map((g) => range(0, wide).map((x) => g[x] ?? '')), tone: Object.fromEntries(Object.entries(tone).map(([t, keys]) => [t, cells(keys)])) }
}

export default {
  rank: 13012,
  title: 'K-th largest in a group while groups join',
  known: ['segment tree merging', 'small to large', 'union-find'],
  also: ['k-th largest in a connected component', 'merge segment trees', 'order statistics with union find'],
  level: 'hard',
  sections: ['graph-search', 'tree-techniques'],
  parts: { 'search-trees': 'trees-that-split-and-join' },
  tags: ['tree', 'union-find', 'sorting', 'binary search', 'divide and conquer'],
  topics: ['dsu', 'segment-trees'],
  about: 'Beekeepers join their groups again and again. In between somebody wants to know who has the third-largest harvest in a group.',

  task: [
    'Beekeepers have numbers from 0 on, and `honey` holds how many jars each of them has harvested. At first everybody works alone, as a group of one. Later groups join, and they never part again.',
    'Each step has three numbers. `[1, a, b]` joins the group of keeper `a` with the group of keeper `b`. If both are in the same group already, nothing happens. `[2, a, k]` asks who has the `k`-th largest harvest in the group of `a`. With equal harvests the keeper with the smaller number is ahead.',
    'Return the answers in the order of the questions: the number of the keeper, or -1 if the group has fewer than `k` members.',
  ],
  call: {
    name: 'askTheGroups',
    takes: {
      honey: { type: 'int[]', label: 'Jars of each keeper', min: 1, max: 1000000000, least: 1, upTo: 50000, most: 7 },
      steps: { type: 'int[][]', label: 'Steps', min: 0, max: 50000, least: 1, upTo: 100000, most: 8 },
    },
    gives: 'int[]',
    valid({ honey, steps }) {
      for (const step of steps) {
        const [kind, a, x] = step
        if (step.length !== 3 || kind < 1 || kind > 2) return 'Each step has three numbers, and the first one is 1 or 2.'
        if (a >= honey.length || (kind === 1 && x >= honey.length)) return `There is no keeper ${a >= honey.length ? a : x}. The numbers go from 0 to ${honey.length - 1}.`
        if (kind === 2 && x < 1) return 'The third number of a question is at least 1.'
      }
    },
  },
  examples: [
    { in: { honey: [300, 450, 120, 450, 200, 380], steps: [[1, 0, 2], [2, 0, 1], [1, 3, 4], [1, 2, 4], [2, 0, 3], [2, 5, 2], [1, 1, 3], [2, 4, 2]] }, out: [0, 4, -1, 3], why: 'The third step joins 0 and 2 with 3 and 4. Their harvests are 450, 300, 200 and 120, so the 3rd is keeper 4. Keeper 5 is alone and has no 2nd. At the end 1 and 3 both have 450 jars. 1 is ahead, so 3 is second.' },
    { in: { honey: [60, 90], steps: [[2, 1, 1], [2, 0, 2], [1, 0, 1], [1, 1, 0], [2, 0, 2], [2, 0, 3]] }, out: [1, -1, 0, -1], why: 'Joining 1 and 0 once more changes nothing. The group has two keepers, not four.' },
    { in: { honey: [8, 8, 8], steps: [[1, 2, 1], [1, 1, 0], [2, 1, 1], [2, 1, 3]] }, out: [0, 2], why: 'All three have the same harvest, so they stand in the order of their numbers.' },
  ],
  limits: [
    { is: '1 to 50,000 keepers', so: 'A single group can hold all of them. To look at everybody for each step would make 5 billion looks.' },
    { is: '1 to 100,000 steps', so: 'Each of them may take a few dozen moves, not thousands.' },
    { is: '1 to 1,000,000,000 jars for each keeper', so: 'The numbers are large, but only their order counts, and it never changes.' },
  ],
  hints: [
    'The harvests never change. So sort all keepers once at the beginning and work with their places in this list. What is asked for now?',
    'For a single group, a tree that halves the range of places and counts the members in each half finds the k-th one in 16 steps. What would it take to make one tree out of two?',
    'Both trees halve the same range at the same spots. Lay one on the other. What do you have to do where only one of them has a branch, and how often can there be a node that both have?',
  ],
  asks: {
    views: { groups: { type: 'grid', label: 'one line for each group, most jars first', look: 'table' }, honey: { type: 'row', label: 'jars, below each its keeper' } },
    *steps({ honey }) {
      yield { say: 'Six keepers, each in a group of their own. Keepers 1 and 3 have the most jars, 450 each.', groups: table(honey, [[0], [1], [2], [3], [4], [5]]), honey: { cells: honey, tone: { now: [1, 3] } } }
      yield { say: '0 and 2 join. The largest harvest in this group is that of keeper 0, with 300 jars.', groups: table(honey, [[0, 2], [1], [3], [4], [5]], { good: [0], now: [2] }), honey: { cells: honey, tone: { good: [0] } } }
      yield { say: '3 and 4 join. Then 2 joins with 4, and that brings both whole groups together.', groups: table(honey, [[0, 2, 3, 4], [1], [5]], { now: [0, 2, 3, 4] }), honey: { cells: honey, tone: { now: [0, 2, 3, 4] } } }
      yield { say: 'The 3rd largest harvest in the group of 0 is that of keeper 4, with 200 jars.', groups: table(honey, [[0, 2, 3, 4], [1], [5]], { good: [4] }), honey: { cells: honey, tone: { good: [4] } } }
      yield { say: 'Keeper 5 is still alone. There is no 2nd one in this group, so the answer is -1.', groups: table(honey, [[0, 2, 3, 4], [1], [5]], { bad: [5] }), honey: { cells: honey, tone: { bad: [5] } } }
      yield { say: '1 joins as well. 1 and 3 have equal harvests, and the smaller number is ahead. So 3 is the 2nd.', groups: table(honey, [[0, 1, 2, 3, 4], [5]], { pair: [1], good: [3] }), honey: { cells: honey, tone: { pair: [1], good: [3] } } }
    },
  },
  hidden: [
    { name: 'A single keeper', in: { honey: [1000000000], steps: [[2, 0, 2]] }, breaks: 'Taking the last member when the group is too small. A 2nd one does not exist here.', catches: ['Takes the last one of a group that is too small'] },
    { name: 'Two pairs join', in: { honey: [5, 9, 4, 8], steps: [[1, 0, 1], [1, 2, 3], [1, 0, 2], [2, 2, 2], [2, 0, 4]] }, breaks: 'Moving only keeper 2 over. Keeper 3 belongs to the same group and has to come along.', catches: ['Joins only the two keepers that are named'] },
    { name: 'Joined once more', in: { honey: [30, 20], steps: [[1, 0, 1], [1, 1, 0], [2, 0, 2], [2, 0, 3]] }, breaks: 'Pouring a group into itself. Then each keeper is there twice, and 0 is first and second.', catches: ['Joins a group with itself'] },
    { name: 'Somebody joins with themselves', in: { honey: [6, 7], steps: [[1, 1, 1], [2, 1, 2]] }, breaks: 'Counting keeper 1 twice after a step that names them twice. The group still has one member.', catches: ['Joins a group with itself'] },
    { name: 'Equal harvests', in: { honey: [50, 50, 40, 50], steps: [[1, 3, 0], [1, 1, 3], [1, 2, 0], [2, 0, 1], [2, 0, 3]] }, breaks: 'Leaving the order of equal harvests to chance. 0 is ahead of 1, and 3 comes third.', catches: ['Puts the larger number first when equal', 'Counts equal harvests as one'] },
    { name: 'Asked before and after', in: { honey: [3, 4], steps: [[2, 1, 2], [1, 0, 1], [2, 1, 2]] }, breaks: 'Making all joins first and answering afterwards. At the first question keeper 1 is still alone.', catches: ['Makes all joins before the first answer'] },
    { name: 'The smallest and the largest', in: { honey: [1, 1000000000, 2], steps: [[1, 0, 1], [1, 1, 2], [2, 2, 1], [2, 2, 3]] }, breaks: 'Counting from the smallest harvest. The 1st is keeper 1 with a billion jars.', catches: ['Counts from the smallest'] },
    { name: 'A chain of joins', in: { honey: [10, 20, 30, 40, 50], steps: [[1, 3, 4], [1, 2, 3], [1, 1, 2], [1, 0, 1], [2, 0, 1], [2, 4, 5]] }, breaks: 'Forgetting members that came earlier. All five are in one group at the end.', catches: ['Joins only the two keepers that are named', 'Counts from the smallest'] },
    { name: 'Two groups, two questions', in: { honey: [7, 7, 9, 2], steps: [[1, 0, 3], [1, 1, 2], [2, 3, 1], [2, 1, 2], [1, 3, 2], [2, 0, 3]] }, breaks: 'Skipping a keeper with the same harvest. 0 and 1 both have 7 jars and take the 2nd and the 3rd place.', catches: ['Counts equal harvests as one'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Gathering and sorting a group for each question. Soon nearly everybody is in one of them.', catches: ['pick-out-and-sort'] },
    { name: 'Largest size, one group grows', size: 100000, make: 'worst', breaks: 'Going through all keepers for each step, to find the members or to give them a new group.', catches: ['pick-out-and-sort'] },
    { name: 'Largest size, in pairs', size: 100000, make: (r, n) => {
      const half = Math.max(1, n >> 1), steps = []
      for (let wide = 1; wide < half; wide *= 2) for (let i = 0; i + wide < half; i += 2 * wide) steps.push([1, r.int(i, i + wide - 1), r.int(i + wide, Math.min(half, i + 2 * wide) - 1)])
      while (steps.length < n) steps.push([2, r.int(0, half - 1), r.int(1, half)])
      return { honey: r.ints(half, 1, 1000000000), steps }
    }, breaks: 'Sorting for every question, although the group of 50,000 does not change any more.', catches: ['pick-out-and-sort'] },
    { name: 'Largest size, all harvests equal', size: 100000, make: (r, n) => {
      const half = Math.max(1, n >> 1), order = r.shuffle(range(0, half))
      return { honey: Array(half).fill(77), steps: range(0, n).map((i) => (i % 2 === 0 && (i >> 1) + 1 < half ? [1, order[(i >> 1) + 1], order[i >> 1]] : [2, order[r.int(0, half - 1)], r.int(1, Math.max(1, i >> 2))])) }
    }, breaks: 'Always pouring the second group into the first. Here the second one is the large one each time, so nearly all keepers move in every step.', catches: ['pick-out-and-sort'] },
  ],
  random(r, n) {
    const few = n === undefined, all = few ? r.int(1, 6) : Math.max(1, n >> 1), long = few ? r.int(1, 8) : n
    return {
      honey: r.ints(all, 1, few ? r.pick([3, 9]) : 1000000000),
      steps: r.list(long, (i) => (i < long - 1 && r.chance(few ? 0.55 : 0.5) ? [1, r.int(0, all - 1), r.int(0, all - 1)] : [2, r.int(0, all - 1), few ? r.int(1, 4) : r.chance(0.2) ? r.int(1, 10) : r.int(1, all)])),
    }
  },
  worst(n) {
    const all = Math.max(1, n >> 1)
    return { honey: range(0, all).map((i) => i + 1), steps: range(0, n).map((i) => (i % 2 === 0 && (i >> 1) + 1 < all ? [1, 0, (i >> 1) + 1] : [2, 0, 1 + (i >> 2) % all])) }
  },

  approaches: [
    {
      id: 'pick-out-and-sort',
      name: 'Pick the group out and sort it for each question',
      time: 'O(q · n log n)', space: 'O(n)', growth: false,
      cost: 'With q steps and n keepers each join looks at all n of them, and each question looks at all and then sorts the group. 50,000 questions about 50,000 keepers make 40 billion comparisons.',
      idea: [
        'Write down for each keeper the number of their group. To join two groups, give all members of one the number of the other.',
        'For a question go through everybody, pick out those with the right number, sort them by their harvest and take the `k`-th.',
      ],
      right: 'After each join exactly the members of both groups have the same number, since all with the old one get the new one. So each question picks out exactly the group, and sorting puts its members in the wanted order.',
      use: 'For a few hundred keepers, or when questions are very rare.',
      views: { chain: { type: 'row', label: 'group of each keeper' }, picked: { type: 'row', label: 'the group that is asked for, most jars first', index: false } },
      *steps({ honey, steps }) {
        const group = range(0, honey.length), answers = [], order = byHoney(honey), of = (g) => order.filter((i) => group[i] === g)
        yield { at: 'begin', say: 'Everybody is in a group of their own, which has the number of its only member.', vars: {}, chain: { cells: [...group] }, picked: { cells: [] } }
        for (const [kind, a, x] of steps) {
          if (kind === 1) {
            const old = group[x], fresh = group[a], moved = of(old)
            for (const i of moved) group[i] = fresh
            yield { at: 'join', say: old === fresh ? `${a} and ${x} are in group ${fresh} already. Nothing changes.` : `${a} is in group ${fresh}, ${x} in group ${old}. So ${listed([...moved].sort((i, j) => i - j))} ${moved.length === 1 ? 'gets' : 'get'} the number ${fresh}.`, vars: {}, chain: { cells: [...group], tone: old === fresh ? { kept: [a, x] } : { now: moved, kept: of(fresh).filter((i) => !moved.includes(i)) } }, picked: { cells: [] } }
            continue
          }
          const all = of(group[a]), answer = all[x - 1] ?? -1
          answers.push(answer)
          yield { at: ['pick', 'sort'], say: `Group ${group[a]} has ${keepers(all.length)}. ${answer < 0 ? `There is no ${nth(x)} one, so the answer is -1.` : `Sorted by jars, ${answer} is the ${nth(x)}, with ${honey[answer]}.`}`, vars: { answer }, chain: { cells: [...group], tone: { now: all } }, picked: { cells: all, tone: answer < 0 ? {} : { good: [x - 1] } } }
        }
        yield { at: 'done', say: `All steps are done. ${answers.length ? `The answers are ${listed(answers)}.` : 'Nobody has asked anything.'}`, vars: {}, chain: { cells: [...group] }, picked: { cells: [] } }
        return answers
      },
      code: {
        python: `
def ask_the_groups(honey, steps):
    group, answers = list(range(len(honey))), []   #@ begin
    for kind, a, x in steps:
        if kind == 1:
            old, new = group[x], group[a]        #@ join
            group = [new if g == old else g for g in group]   #@ join
            continue
        members = [i for i, g in enumerate(group) if g == group[a]]   #@ pick
        members.sort(key=lambda i: (-honey[i], i))   #@ sort
        answers.append(members[x - 1] if x <= len(members) else -1)   #@ sort
    return answers                               #@ done
`,
        js: `
function askTheGroups(honey, steps) {
  const group = honey.map((_, i) => i), answers = [];   //@ begin
  for (const [kind, a, x] of steps) {
    if (kind === 1) {
      const old = group[x], fresh = group[a];    //@ join
      for (let i = 0; i < group.length; i++) if (group[i] === old) group[i] = fresh;   //@ join
      continue;
    }
    const members = [];                          //@ pick
    for (let i = 0; i < group.length; i++) if (group[i] === group[a]) members.push(i);   //@ pick
    members.sort((i, j) => honey[j] - honey[i] || i - j);   //@ sort
    answers.push(x <= members.length ? members[x - 1] : -1);   //@ sort
  }
  return answers;                                //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] askTheGroups(int[] honey, int[][] steps) {
    int[] group = new int[honey.length], answers = new int[steps.length];   //@ begin
    for (int i = 0; i < group.length; i++) group[i] = i;   //@ begin
    int found = 0;
    for (int[] step : steps) {
      int kind = step[0], a = step[1], x = step[2];
      if (kind == 1) {
        int old = group[x], fresh = group[a];    //@ join
        for (int i = 0; i < group.length; i++) if (group[i] == old) group[i] = fresh;   //@ join
        continue;
      }
      List<Integer> members = new ArrayList<>();   //@ pick
      for (int i = 0; i < group.length; i++) if (group[i] == group[a]) members.add(i);   //@ pick
      members.sort((i, j) -> honey[i] != honey[j] ? honey[j] - honey[i] : i - j);   //@ sort
      answers[found++] = x <= members.size() ? members.get(x - 1) : -1;   //@ sort
    }
    return Arrays.copyOf(answers, found);        //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <vector>
using namespace std;

vector<int> askTheGroups(const vector<int>& honey, const vector<vector<int>>& steps) {
  vector<int> group(honey.size()), answers;      //@ begin
  iota(group.begin(), group.end(), 0);           //@ begin
  for (const auto& step : steps) {
    int kind = step[0], a = step[1], x = step[2];
    if (kind == 1) {
      int old = group[x], fresh = group[a];      //@ join
      replace(group.begin(), group.end(), old, fresh);   //@ join
      continue;
    }
    vector<int> members;                         //@ pick
    for (int i = 0; i < (int)group.size(); i++) {
      if (group[i] == group[a]) members.push_back(i);   //@ pick
    }
    sort(members.begin(), members.end(), [&](int i, int j) {   //@ sort
      return honey[i] != honey[j] ? honey[i] > honey[j] : i < j;   //@ sort
    });
    answers.push_back(x <= (int)members.size() ? members[x - 1] : -1);   //@ sort
  }
  return answers;                                //@ done
}
`,
      },
    },
    {
      id: 'pour-the-smaller-one',
      name: 'Keep each group sorted and pour the smaller one over',
      time: 'O(n log² n + q)', space: 'O(n)', growth: false,
      cost: 'With q steps and n keepers nobody moves more than log₂ n times, 15 times for 50,000. Each move is one search by halves. Making room in the row shifts entries too, but as one block of memory.',
      idea: [
        'Sort all keepers once. From then on only their place in this list counts, and each group is a row of such places in rising order. The `k`-th largest harvest is then the `k`-th entry of the row.',
        'For a join insert the members of one group into the row of the other, each at its place. If you always take the smaller group for that, little is moved.',
      ],
      right: 'The rows stay sorted, because each place is inserted where it belongs. And why is it quick? Whoever moves comes from the smaller group, so their new group is at least twice as large as the old one. From 1 to 50,000 you can double only 15 times.',
      use: 'When short code counts. It is the same trick as in many questions about trees: the small side does the work, the large one waits.',
      views: { groups: { type: 'grid', label: 'one line for each group, most jars first', look: 'table' } },
      *steps({ honey, steps }) {
        const group = range(0, honey.length), rows = range(0, honey.length).map((i) => [i]), answers = []
        let moves = 0
        const draw = (at, say, tone) => ({ at, say, vars: { moves }, groups: table(honey, rows.filter((g) => g.length), tone) })
        yield draw('begin', `Sort everybody by harvest. At first each of the ${keepers(honey.length)} is a row of one.`)
        for (const [kind, a, x] of steps) {
          let large = group[a], small = group[kind === 1 ? x : a]
          if (kind === 2) {
            const row = byHoney(honey).filter((i) => group[i] === large), answer = row[x - 1] ?? -1
            answers.push(answer)
            yield draw('ask', answer < 0 ? `The group of ${a} has only ${keepers(row.length)}, so there is no ${nth(x)} one: -1.` : `Group of ${a}: entry ${x} of its row is keeper ${answer}. No search is needed.`, answer < 0 ? { bad: row } : { good: [answer] })
            continue
          }
          if (large === small) { yield draw('same', `${a} and ${x} are in the same row already. Leave it as it is.`, { kept: rows[large] }); continue }
          const swap = rows[large].length < rows[small].length
          if (swap) [large, small] = [small, large]
          const moved = rows[small], stay = [...rows[large]], equal = moved.length === stay.length
          for (const i of moved) { rows[large].push(i); group[i] = large; moves++ }
          rows[small] = []
          yield draw([...(swap ? ['swap'] : []), 'pour'], `The groups of ${a} and ${x} join. ${equal ? 'Both are equally large' : `${keepers(moved.length)} against ${stay.length}`}, so ${listed(moved)} ${moved.length === 1 ? 'moves' : 'move'} over to ${listed(stay)}.`, { now: moved, kept: stay })
        }
        yield draw('done', `All steps are done. ${moves === 1 ? 'One keeper has' : `${moves} times a keeper has`} moved into another row.`)
        return answers
      },
      code: {
        python: `
from bisect import insort


def ask_the_groups(honey, steps):
    order = sorted(range(len(honey)), key=lambda i: (-honey[i], i))   #@ begin
    rows, group, answers = [[] for _ in honey], list(range(len(honey))), []   #@ begin
    for place, i in enumerate(order):
        rows[i].append(place)                    #@ begin
    for kind, a, x in steps:
        large = group[a]
        if kind == 2:
            row = rows[large]                    #@ ask
            answers.append(order[row[x - 1]] if x <= len(row) else -1)   #@ ask
            continue
        small = group[x]
        if large == small:
            continue                             #@ same
        if len(rows[large]) < len(rows[small]):
            large, small = small, large          #@ swap
        for place in rows[small]:
            insort(rows[large], place)           #@ pour
            group[order[place]] = large          #@ pour
        rows[small] = []                         #@ pour
    return answers                               #@ done
`,
        js: `
function askTheGroups(honey, steps) {
  const order = honey.map((_, i) => i).sort((i, j) => honey[j] - honey[i] || i - j);   //@ begin
  const rows = [], group = honey.map((_, i) => i), answers = [];   //@ begin
  order.forEach((i, place) => { rows[i] = [place]; });   //@ begin
  for (const [kind, a, x] of steps) {
    let large = group[a], small = group[x];
    if (kind === 2) {
      const row = rows[large];                   //@ ask
      answers.push(x <= row.length ? order[row[x - 1]] : -1);   //@ ask
      continue;
    }
    if (large === small) continue;               //@ same
    if (rows[large].length < rows[small].length) {
      [large, small] = [small, large];           //@ swap
    }
    for (const place of rows[small]) {
      insert(rows[large], place);                //@ pour
      group[order[place]] = large;               //@ pour
    }
    rows[small] = [];                            //@ pour
  }
  return answers;                                //@ done
}

function insert(row, place) {
  let lo = 0, hi = row.length;
  while (lo < hi) {
    const middle = (lo + hi) >> 1;
    if (row[middle] < place) lo = middle + 1;
    else hi = middle;
  }
  row.splice(lo, 0, place);
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] askTheGroups(int[] honey, int[][] steps) {
    int n = honey.length, found = 0;             //@ begin
    Integer[] order = new Integer[n];            //@ begin
    for (int i = 0; i < n; i++) order[i] = i;    //@ begin
    Arrays.sort(order, (i, j) -> honey[i] != honey[j] ? honey[j] - honey[i] : i - j);   //@ begin
    int[] group = new int[n], answers = new int[steps.length];   //@ begin
    List<List<Integer>> rows = new ArrayList<>();   //@ begin
    for (int i = 0; i < n; i++) rows.add(new ArrayList<>());   //@ begin
    for (int place = 0; place < n; place++) {
      rows.get(order[place]).add(place);         //@ begin
      group[place] = place;                      //@ begin
    }
    for (int[] step : steps) {
      int large = group[step[1]], x = step[2];
      if (step[0] == 2) {
        List<Integer> row = rows.get(large);     //@ ask
        answers[found++] = x <= row.size() ? order[row.get(x - 1)] : -1;   //@ ask
        continue;
      }
      int small = group[x];
      if (large == small) continue;              //@ same
      if (rows.get(large).size() < rows.get(small).size()) {
        int other = large;                       //@ swap
        large = small;                           //@ swap
        small = other;                           //@ swap
      }
      List<Integer> row = rows.get(large);       //@ pour
      for (int place : rows.get(small)) {
        row.add(-Collections.binarySearch(row, place) - 1, place);   //@ pour
        group[order[place]] = large;             //@ pour
      }
      rows.set(small, new ArrayList<>());        //@ pour
    }
    return Arrays.copyOf(answers, found);        //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <vector>
using namespace std;

vector<int> askTheGroups(const vector<int>& honey, const vector<vector<int>>& steps) {
  int n = honey.size();                          //@ begin
  vector<int> order(n), group(n), answers;       //@ begin
  iota(order.begin(), order.end(), 0);           //@ begin
  iota(group.begin(), group.end(), 0);           //@ begin
  sort(order.begin(), order.end(), [&](int i, int j) {   //@ begin
    return honey[i] != honey[j] ? honey[i] > honey[j] : i < j;   //@ begin
  });
  vector<vector<int>> rows(n);                   //@ begin
  for (int place = 0; place < n; place++) rows[order[place]] = {place};   //@ begin
  for (const auto& step : steps) {
    int large = group[step[1]], x = step[2];
    if (step[0] == 2) {
      const auto& row = rows[large];             //@ ask
      answers.push_back(x <= (int)row.size() ? order[row[x - 1]] : -1);   //@ ask
      continue;
    }
    int small = group[x];
    if (large == small) continue;                //@ same
    if (rows[large].size() < rows[small].size()) {
      swap(large, small);                        //@ swap
    }
    auto& row = rows[large];                     //@ pour
    for (int place : rows[small]) {
      row.insert(lower_bound(row.begin(), row.end(), place), place);   //@ pour
      group[order[place]] = large;               //@ pour
    }
    rows[small].clear();                         //@ pour
  }
  return answers;                                //@ done
}
`,
      },
    },
    {
      id: 'lay-tree-on-tree',
      name: 'Lay one counting tree on the other',
      time: 'O((n + q) log n)', space: 'O(n log n)', growth: false,
      cost: 'With q steps and n keepers the trees have at most 17 nodes for each keeper at the beginning. Each step of a join uses one of them up for good, and a question walks down 16 levels.',
      idea: [
        'Sort all keepers once, so that each has a place. Over all places lies a tree that halves the range again and again. Each group has such a tree of its own, which has only the nodes it needs, and each node counts the members below it.',
        'To join two groups, lay one tree on the other. Where both have a node, the counts are added and it goes on with both halves. Where only one has a branch, the whole branch is handed over as it is, without a look inside.',
        'For the `k`-th largest walk down from the top. If the left half holds at least `k` members, go left. Otherwise take its count off `k` and go right.',
      ],
      right: 'Both trees cut the range at the same spots, so nodes that lie on each other stand for the same places, and the sum of their counts is right. On the cost: whenever two nodes are laid on each other, one of them is gone afterwards. So all joins together can take no more steps than there were nodes at the beginning, however unequal the groups are.',
      use: 'The one to take for large inputs, and whenever sets of numbers from a known range have to be united while somebody asks for the rank or the `k`-th.',
      views: { order: { type: 'row', label: 'keepers by harvest, below each the place' }, tree: { type: 'tree', label: 'the tree at hand, leaves with their keeper' } },
      *steps({ honey, steps }) {
        const n = honey.length, order = byHoney(honey), place = range(0, n).map((i) => order.indexOf(i)), levels = Math.max(1, (n - 1).toString(2).length), answers = []
        const group = range(0, n), sets = range(0, n).map((i) => [place[i]])
        // The tree of some places, as it looks after a join. A node is named by its level and the first bits of its places.
        const draw = (places, toneOf, way = []) => {
          const keys = ['0/0'], kids = [], cells = [], notes = {}
          const inside = (key, p) => { const [d, x] = key.split('/').map(Number); return p >> (levels - d) === x }
          for (const [i, key] of keys.entries()) {
            const [d, x] = key.split('/').map(Number)
            cells.push(places.filter((p) => inside(key, p)).length)
            if (d === levels) notes[i] = `${order[x]}`
            kids.push([2 * x, 2 * x + 1].map((y) => { const key = `${d + 1}/${y}`; if (d === levels || !places.some((p) => inside(key, p))) return null; keys.push(key); return keys.length - 1 }))
          }
          const tone = {}
          keys.forEach((key, i) => { const t = way.includes(key) ? 'good' : toneOf((p) => inside(key, p)); if (t) (tone[t] ??= []).push(i) })
          return { cells, kids, root: 0, notes, tone }
        }
        const row = (tone) => ({ cells: order, tone })
        yield { at: 'begin', say: `Sort all keepers, most jars first. ${n === 1 ? `Keeper ${order[0]} has` : `Keeper ${order[0]} gets`} place 0. Each group begins as one way down to its place.`, order: row({ now: [0] }), tree: draw([0], () => 'now') }
        for (const [kind, a, x] of steps) {
          const g = group[a]
          if (kind === 1) {
            const h = group[x]
            if (g === h) { yield { at: ['find', 'other'], say: `${a} and ${x} are in the same group. A tree is never laid on itself.`, order: row({ kept: sets[g] }), tree: draw(sets[g], () => 'kept') }; continue }
            const mine = sets[g], other = sets[h], all = [...mine, ...other].sort((i, j) => i - j)
            const tree = draw(all, (has) => (mine.some(has) ? (other.some(has) ? 'pair' : 'kept') : 'now')), both = tree.tone.pair.length, whole = tree.kids.filter((_, i) => tree.tone.pair.includes(i)).flat().filter((k) => k !== null && tree.tone.now?.includes(k)).length
            for (const p of other) group[order[p]] = g
            sets[g] = all; sets[h] = []
            yield { at: ['find', 'other', 'join', 'lay'], say: `The trees of ${a} and ${x}: ${both === 1 ? 'only the top is' : `${both} nodes are`} in both, their counts are added. ${whole === 1 ? 'One branch is' : `${whole} branches are`} handed over whole.`, order: row({ kept: mine, now: other }), tree }
            continue
          }
          if (x > sets[g].length) {
            answers.push(-1)
            yield { at: ['find', 'none'], say: `The top of the tree says that the group of ${a} has ${keepers(sets[g].length)}. For the ${nth(x)} one the answer is -1.`, order: row({ bad: sets[g] }), tree: draw(sets[g], (has) => (sets[g].every(has) && has(sets[g][0]) ? 'bad' : '')) }
            continue
          }
          const p = [...sets[g]].sort((i, j) => i - j)[x - 1], bits = range(0, levels).map((d) => (p >> (levels - 1 - d)) & 1)
          answers.push(order[p])
          yield { at: ['find', ...(bits.includes(0) ? ['left'] : []), ...(bits.includes(1) ? ['right'] : []), 'found'], say: `The ${rankOf(x)} in the group of ${a}: ${bits.length > 5 ? 'the counts lead' : `go ${listed(bits.map((bit) => (bit ? 'right' : 'left')))}`} to place ${p}. That is keeper ${order[p]}.`, order: row({ good: [p] }), tree: draw(sets[g], () => '', range(0, levels + 1).map((d) => `${d}/${p >> (levels - d)}`)) }
        }
        const last = sets[group[steps.at(-1)[1]]]
        yield { at: 'done', say: `All steps are done. ${answers.length ? `The answers are ${listed(answers)}.` : 'Nobody has asked anything.'}`, order: row({}), tree: draw(last, () => '') }
        return answers
      },
      code: {
        python: `
def ask_the_groups(honey, steps):
    n = len(honey)
    order = sorted(range(n), key=lambda i: (-honey[i], i))   #@ begin
    levels = range(max(1, (n - 1).bit_length()) - 1, -1, -1)   #@ begin
    size, left, right, top = [0], [0], [0], [0] * n   #@ begin
    for place, i in enumerate(order):
        top[i] = len(size)                       #@ begin
        for level in levels:
            size.append(1)                       #@ begin
            left.append(0 if place >> level & 1 else len(size))   #@ begin
            right.append(len(size) if place >> level & 1 else 0)   #@ begin
        size.append(1)                           #@ begin
        left.append(0)                           #@ begin
        right.append(0)                          #@ begin
    above, answers = list(range(n)), []          #@ begin

    def find(i):
        while above[i] != i:
            above[i] = above[above[i]]
            i = above[i]
        return i

    def lay(a, b):
        size[a] += size[b]                       #@ lay
        if left[b]:
            left[a] = lay(left[a], left[b]) if left[a] else left[b]   #@ lay
        if right[b]:
            right[a] = lay(right[a], right[b]) if right[a] else right[b]   #@ lay
        return a

    for kind, a, x in steps:
        a = find(a)                              #@ find
        if kind == 1:
            b = find(x)                          #@ other
            if a != b:
                above[b] = a                     #@ join
                lay(top[a], top[b])              #@ join
        elif x > size[top[a]]:
            answers.append(-1)                   #@ none
        else:
            node, place = top[a], 0
            for level in levels:
                few = size[left[node]]
                if x <= few:
                    node = left[node]            #@ left
                else:
                    x -= few                     #@ right
                    place += 1 << level          #@ right
                    node = right[node]           #@ right
            answers.append(order[place])         #@ found
    return answers                               #@ done
`,
        js: `
function askTheGroups(honey, steps) {
  const n = honey.length;
  const order = honey.map((_, i) => i).sort((i, j) => honey[j] - honey[i] || i - j);   //@ begin
  let levels = 1, nodes = 1;                     //@ begin
  while ((n - 1) >> levels) levels++;            //@ begin
  const room = n * (levels + 1) + 1;             //@ begin
  const size = new Int32Array(room), left = new Int32Array(room);   //@ begin
  const right = new Int32Array(room), top = new Int32Array(n);   //@ begin
  order.forEach((i, place) => {
    top[i] = nodes;                              //@ begin
    for (let level = levels - 1; level >= 0; level--) {
      if ((place >> level) & 1) right[nodes] = nodes + 1;   //@ begin
      else left[nodes] = nodes + 1;              //@ begin
      size[nodes++] = 1;                         //@ begin
    }
    size[nodes++] = 1;                           //@ begin
  });
  const above = honey.map((_, i) => i), answers = [];   //@ begin

  function find(i) {
    while (above[i] !== i) {
      above[i] = above[above[i]];
      i = above[i];
    }
    return i;
  }

  function lay(a, b) {
    size[a] += size[b];                          //@ lay
    if (left[b]) left[a] = left[a] ? lay(left[a], left[b]) : left[b];   //@ lay
    if (right[b]) right[a] = right[a] ? lay(right[a], right[b]) : right[b];   //@ lay
    return a;
  }

  function search(node, k) {
    if (k > size[node]) return -1;               //@ none
    let place = 0;
    for (let level = levels - 1; level >= 0; level--) {
      const few = size[left[node]];
      if (k <= few) {
        node = left[node];                       //@ left
      } else {
        k -= few;                                //@ right
        place += 1 << level;                     //@ right
        node = right[node];                      //@ right
      }
    }
    return order[place];                         //@ found
  }

  for (const [kind, a, x] of steps) {
    const mine = find(a);                        //@ find
    if (kind === 2) {
      answers.push(search(top[mine], x));
      continue;
    }
    const other = find(x);                       //@ other
    if (mine !== other) {
      above[other] = mine;                       //@ join
      lay(top[mine], top[other]);                //@ join
    }
  }
  return answers;                                //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] size, left, right, above;
  static Integer[] order;
  static int levels;

  static int[] askTheGroups(int[] honey, int[][] steps) {
    int n = honey.length, nodes = 1, found = 0;
    order = new Integer[n];                      //@ begin
    for (int i = 0; i < n; i++) order[i] = i;    //@ begin
    Arrays.sort(order, (i, j) -> honey[i] != honey[j] ? honey[j] - honey[i] : i - j);   //@ begin
    levels = 1;                                  //@ begin
    while ((n - 1) >> levels > 0) levels++;      //@ begin
    int room = n * (levels + 1) + 1;             //@ begin
    size = new int[room];                        //@ begin
    left = new int[room];                        //@ begin
    right = new int[room];                       //@ begin
    above = new int[n];                          //@ begin
    int[] top = new int[n], answers = new int[steps.length];   //@ begin
    for (int place = 0; place < n; place++) {
      above[place] = place;                      //@ begin
      top[order[place]] = nodes;                 //@ begin
      for (int level = levels - 1; level >= 0; level--) {
        if ((place >> level & 1) == 1) right[nodes] = nodes + 1;   //@ begin
        else left[nodes] = nodes + 1;            //@ begin
        size[nodes++] = 1;                       //@ begin
      }
      size[nodes++] = 1;                         //@ begin
    }
    for (int[] step : steps) {
      int mine = find(step[1]), x = step[2];     //@ find
      if (step[0] == 2) {
        answers[found++] = search(top[mine], x);
        continue;
      }
      int other = find(x);                       //@ other
      if (mine != other) {
        above[other] = mine;                     //@ join
        lay(top[mine], top[other]);              //@ join
      }
    }
    return Arrays.copyOf(answers, found);        //@ done
  }

  static int find(int i) {
    while (above[i] != i) {
      above[i] = above[above[i]];
      i = above[i];
    }
    return i;
  }

  static int lay(int a, int b) {
    size[a] += size[b];                          //@ lay
    if (left[b] > 0) left[a] = left[a] > 0 ? lay(left[a], left[b]) : left[b];   //@ lay
    if (right[b] > 0) right[a] = right[a] > 0 ? lay(right[a], right[b]) : right[b];   //@ lay
    return a;
  }

  static int search(int node, int k) {
    if (k > size[node]) return -1;               //@ none
    int place = 0;
    for (int level = levels - 1; level >= 0; level--) {
      int few = size[left[node]];
      if (k <= few) {
        node = left[node];                       //@ left
      } else {
        k -= few;                                //@ right
        place += 1 << level;                     //@ right
        node = right[node];                      //@ right
      }
    }
    return order[place];                         //@ found
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <vector>
using namespace std;

struct Groups {
  vector<int> order, size, left, right, above;
  int levels = 1;

  int find(int i) {
    while (above[i] != i) {
      above[i] = above[above[i]];
      i = above[i];
    }
    return i;
  }

  int lay(int a, int b) {
    size[a] += size[b];                          //@ lay
    if (left[b]) left[a] = left[a] ? lay(left[a], left[b]) : left[b];   //@ lay
    if (right[b]) right[a] = right[a] ? lay(right[a], right[b]) : right[b];   //@ lay
    return a;
  }

  int search(int node, int k) {
    if (k > size[node]) return -1;               //@ none
    int place = 0;
    for (int level = levels - 1; level >= 0; level--) {
      int few = size[left[node]];
      if (k <= few) {
        node = left[node];                       //@ left
      } else {
        k -= few;                                //@ right
        place += 1 << level;                     //@ right
        node = right[node];                      //@ right
      }
    }
    return order[place];                         //@ found
  }
};

vector<int> askTheGroups(const vector<int>& honey, const vector<vector<int>>& steps) {
  int n = honey.size(), nodes = 1;
  Groups all;                                    //@ begin
  while ((n - 1) >> all.levels) all.levels++;    //@ begin
  int room = n * (all.levels + 1) + 1;           //@ begin
  all.size.resize(room);                         //@ begin
  all.left.resize(room);                         //@ begin
  all.right.resize(room);                        //@ begin
  all.order.resize(n);                           //@ begin
  iota(all.order.begin(), all.order.end(), 0);   //@ begin
  all.above = all.order;                         //@ begin
  sort(all.order.begin(), all.order.end(), [&](int i, int j) {   //@ begin
    return honey[i] != honey[j] ? honey[i] > honey[j] : i < j;   //@ begin
  });
  vector<int> top(n), answers;                   //@ begin
  for (int place = 0; place < n; place++) {
    top[all.order[place]] = nodes;               //@ begin
    for (int level = all.levels - 1; level >= 0; level--) {
      (place >> level & 1 ? all.right : all.left)[nodes] = nodes + 1;   //@ begin
      all.size[nodes++] = 1;                     //@ begin
    }
    all.size[nodes++] = 1;                       //@ begin
  }
  for (const auto& step : steps) {
    int mine = all.find(step[1]), x = step[2];   //@ find
    if (step[0] == 2) {
      answers.push_back(all.search(top[mine], x));
      continue;
    }
    int other = all.find(x);                     //@ other
    if (mine != other) {
      all.above[other] = mine;                   //@ join
      all.lay(top[mine], top[other]);            //@ join
    }
  }
  return answers;                                //@ done
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Joins only the two keepers that are named',
      js: `
function askTheGroups(honey, steps) {
  const group = honey.map((_, i) => i), answers = [];
  for (const [kind, a, x] of steps) {
    if (kind === 1) { group[x] = group[a]; continue; }
    const members = group.flatMap((g, i) => (g === group[a] ? [i] : []));
    members.sort((i, j) => honey[j] - honey[i] || i - j);
    answers.push(x <= members.length ? members[x - 1] : -1);
  }
  return answers;
}
`,
    },
    {
      name: 'Joins a group with itself',
      js: `
function askTheGroups(honey, steps) {
  const group = honey.map((_, i) => i), rows = honey.map((_, i) => [i]), answers = [];
  for (const [kind, a, x] of steps) {
    if (kind === 1) {
      const members = rows[group[x]];
      rows[group[a]] = [...rows[group[a]], ...members].slice(0, 4 * honey.length);
      for (const i of members) group[i] = group[a];
      continue;
    }
    const row = [...rows[group[a]]].sort((i, j) => honey[j] - honey[i] || i - j);
    answers.push(x <= row.length ? row[x - 1] : -1);
  }
  return answers;
}
`,
    },
    {
      name: 'Counts from the smallest',
      js: `
function askTheGroups(honey, steps) {
  const group = honey.map((_, i) => i), answers = [];
  for (const [kind, a, x] of steps) {
    const old = group[x], fresh = group[a];
    if (kind === 1) { group.forEach((g, i) => { if (g === old) group[i] = fresh; }); continue; }
    const members = group.flatMap((g, i) => (g === fresh ? [i] : []));
    members.sort((i, j) => honey[i] - honey[j] || i - j);
    answers.push(x <= members.length ? members[x - 1] : -1);
  }
  return answers;
}
`,
    },
    {
      name: 'Puts the larger number first when equal',
      js: `
function askTheGroups(honey, steps) {
  const group = honey.map((_, i) => i), answers = [];
  for (const [kind, a, x] of steps) {
    const old = group[x], fresh = group[a];
    if (kind === 1) { group.forEach((g, i) => { if (g === old) group[i] = fresh; }); continue; }
    const members = group.flatMap((g, i) => (g === fresh ? [i] : []));
    members.sort((i, j) => honey[j] - honey[i] || j - i);
    answers.push(x <= members.length ? members[x - 1] : -1);
  }
  return answers;
}
`,
    },
    {
      name: 'Counts equal harvests as one',
      js: `
function askTheGroups(honey, steps) {
  const group = honey.map((_, i) => i), answers = [];
  for (const [kind, a, x] of steps) {
    const old = group[x], fresh = group[a];
    if (kind === 1) { group.forEach((g, i) => { if (g === old) group[i] = fresh; }); continue; }
    const first = new Map();
    group.forEach((g, i) => { if (g === fresh && !first.has(honey[i])) first.set(honey[i], i); });
    const amounts = [...first.keys()].sort((i, j) => j - i);
    answers.push(x <= amounts.length ? first.get(amounts[x - 1]) : -1);
  }
  return answers;
}
`,
    },
    {
      name: 'Takes the last one of a group that is too small',
      js: `
function askTheGroups(honey, steps) {
  const group = honey.map((_, i) => i), answers = [];
  for (const [kind, a, x] of steps) {
    const old = group[x], fresh = group[a];
    if (kind === 1) { group.forEach((g, i) => { if (g === old) group[i] = fresh; }); continue; }
    const members = group.flatMap((g, i) => (g === fresh ? [i] : []));
    members.sort((i, j) => honey[j] - honey[i] || i - j);
    answers.push(members[Math.min(x, members.length) - 1]);
  }
  return answers;
}
`,
    },
    {
      name: 'Makes all joins before the first answer',
      js: `
function askTheGroups(honey, steps) {
  const group = honey.map((_, i) => i), answers = [];
  for (const [kind, a, x] of steps) {
    const old = group[x], fresh = group[a];
    if (kind === 1) group.forEach((g, i) => { if (g === old) group[i] = fresh; });
  }
  for (const [kind, a, k] of steps) {
    if (kind === 1) continue;
    const members = group.flatMap((g, i) => (g === group[a] ? [i] : []));
    members.sort((i, j) => honey[j] - honey[i] || i - j);
    answers.push(k <= members.length ? members[k - 1] : -1);
  }
  return answers;
}
`,
    },
  ],
  mistakes: [
    { title: 'Moving one member instead of the whole group', text: 'A step names two keepers, but it joins everybody who belongs to them. If only the named one changes over, the friends of before are torn apart.', wrong: 'Joins only the two keepers that are named', shows: { honey: [12, 40, 25, 33], steps: [[1, 0, 1], [1, 2, 3], [1, 1, 2], [2, 0, 2]] } },
    { title: 'Joining a group with itself', text: 'Two keepers of the same group may be named again. Ask first whether both have the same top. Otherwise the counts double, or a tree that is laid on itself loops back into its own branches.', wrong: 'Joins a group with itself', shows: { honey: [21, 22], steps: [[1, 0, 1], [1, 0, 1], [2, 1, 2]] } },
    { title: 'Forgetting who is ahead when harvests are equal', text: 'Places have to be different for all keepers. Sort by harvest first and then by number, and the tree never has to deal with equal entries.', wrong: 'Puts the larger number first when equal', shows: { honey: [70, 70], steps: [[1, 0, 1], [2, 0, 1]] } },
    { title: 'Pouring the large group into the small one', text: 'The answers stay right, but the time does not. If one group grows by a single keeper each time and always does the moving, 50,000 joins move more than a billion entries.' },
  ],
  questions: [
    { q: 'Why is it enough to always move the smaller group?', a: 'Look at a single keeper. Each time they move, their group becomes at least twice as large. After 16 moves it would have more than 65,000 members, and that many do not exist. So all keepers together move fewer than 800,000 times.' },
    { q: 'Does it matter which tree is laid on the other?', a: 'Not for the time. Only nodes that both trees have cost a step, and that number is the same in both directions. So nobody has to compare sizes.' },
    { q: 'What becomes of the tree that was laid on top?', a: 'Its branches belong to the joined tree now. The old group must not be used any more, because later changes would show up in it. Here that cannot happen, since nobody asks for its top again.' },
    { q: 'How does one answer how many in the group have more than x jars?', a: 'Find the first place of a keeper with at most x jars by halves in the sorted list. Then walk down to this place and add up all counts that you pass on the left.' },
    { q: 'What if groups could also split?', a: 'A cut at a harvest works with these trees, one way from the top down. Taking back a join does not, because branches have been melted together. For that one would have to note every change, or look at all steps backwards.' },
  ],
  related: ['largest-group-after-each-link', 'rank-and-k-th-in-a-growing-set', 'search-tree-with-all-its-versions', 'k-th-smallest-in-a-range'],
}
