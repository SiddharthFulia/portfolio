const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const said = (list) => (list.length < 2 ? `${list[0]}` : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
const many = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`
// A walk from `start`: who comes before each person, and in which order the walk meets them
function walk(links, start = 0) {
  const back = links.map(() => -1), met = links.map(() => false), order = [start]
  met[start] = true
  for (const v of order) for (const w of links[v]) if (!met[w]) { met[w] = true; back[w] = v; order.push(w) }
  return { back, order }
}
const linksOf = (pairs) => { const links = range(0, pairs.length + 1).map(() => []); for (const [a, b] of pairs) { links[a]?.push(b); links[b]?.push(a) } return links }
// The slowest branch is called first: done after the largest of (time + place in the row)
const inOrder = (calls) => [...calls].sort((a, b) => b[0] - a[0] || a[1] - b[1])
const doneAfter = (calls) => inOrder(calls).reduce((m, [t], i) => Math.max(m, t + i + 1), 0)
// If `start` begins: how long each branch needs, and in which minute everybody hears the news
function chain(links, start) {
  const { back, order } = walk(links, start), need = links.map(() => 0), hears = links.map(() => 0), calls = links.map(() => [])
  for (const v of [...order].reverse()) { calls[v] = inOrder(links[v].filter((w) => w !== back[v]).map((w) => [need[w], w])); need[v] = doneAfter(calls[v]) }
  for (const v of order) calls[v].forEach(([, w], i) => { hears[w] = hears[v] + i + 1 })
  return { back, order, need, hears, calls }
}
// Person 0 on the left, every number leads one place further right
function picture(pairs) {
  const links = linksOf(pairs), { back, order } = walk(links), kids = links.map(() => []), pos = []
  for (const v of order.slice(1)) kids[back[v]].push(v)
  let line = 0, deep = 0
  const lay = (v, x) => { deep = Math.max(deep, x); kids[v].forEach((k) => lay(k, x + 1)); pos[v] = [x, kids[v].length ? (pos[kids[v][0]][1] + pos[kids[v].at(-1)][1]) / 2 : line++] }
  lay(0, 0)
  if (deep > 4) for (const q of pos) q[1] += (q[0] % 2) * 0.9
  const nodes = range(0, links.length)
  return { links, back, order, kids, map: (state = {}) => ({ nodes, edges: pairs.map((p) => [...p]), pos, ...state }) }
}
const MAP = { type: 'graph', label: 'below each: the minute of the call' }
const joined = (n, names, on) => range(1, n).map((i) => [names[on(i)], names[i]])
// What a row of n people needs, for each of them as the first one
const rowTimes = (n) => range(0, n).map((i) => { const a = Math.max(i, n - 1 - i), b = Math.min(i, n - 1 - i); return b ? Math.max(a, b + 1) : a })
const bestOf = (times) => { const least = times.reduce((a, b) => Math.min(a, b)); return [least, ...times.flatMap((t, v) => (t === least ? [v] : []))] }

export default {
  rank: 14018,
  title: 'The best order for the phone chain',
  also: ['broadcast time in a tree', 'spread news in a tree with one call per minute', 'broadcast center of a tree'],
  level: 'hard',
  sections: ['sorting', 'greedy'],
  parts: { 'tree-techniques': 'distances-and-centroids' },
  tags: ['tree', 'rerooting', 'greedy', 'sorting', 'dynamic programming'],
  topics: ['trees', 'graph-traversal', 'sorting'],
  about: 'Snow, no school. Each person can call only one other per minute. Who should begin, and whom does everybody call first?',

  task: [
    'If school is cancelled because of snow, the news goes round by phone. `numbers` lists pairs `[a, b]` of people who know each other\'s number. The people are numbered from 0. Over these numbers the news can get from everybody to everybody else, but in one way only, so there is always one person more than there are pairs.',
    'One person hears it on the radio at minute 0. From then on everybody who knows it calls one neighbour after the other. A call takes exactly one minute, and nobody can make two at once. Who has just been called can make a call of their own in the next minute. In which order you call your neighbours is up to you.',
    'How many minutes are needed at least until everybody knows, if the right person hears it first and all call in the best order? Return a list: first these minutes, then all people who can be the first one for that, from the smallest number to the largest.',
  ],
  call: {
    name: 'phoneChain',
    takes: { numbers: { type: 'int[][]', label: 'Who knows whose number', min: 0, max: 99999, least: 0, upTo: 99999, most: 8 } },
    gives: 'int[]',
    valid({ numbers }) {
      const n = numbers.length + 1
      if (numbers.some((p) => p.length !== 2)) return 'Each pair needs two people.'
      if (numbers.some((p) => p.some((v) => v >= n))) return `With ${many(n - 1, 'pair')} there are only the people 0 to ${n - 1}.`
      if (walk(linksOf(numbers)).order.length < n) return 'The pairs form a circle somewhere, or somebody cannot be reached.'
      return undefined
    },
  },
  examples: [
    { in: { numbers: [[3, 0], [5, 3], [2, 4], [6, 3], [2, 5], [1, 3], [7, 2]] }, out: [4, 3, 5], why: 'Person 3 first calls 5 and then 0, 1 and 6, the last of them in minute 4. Meanwhile 5 calls 2 in minute 2, and 2 calls 4 and 7 in minutes 3 and 4. If 5 begins, 4 minutes are enough too. For all others it takes longer.' },
    { in: { numbers: [[2, 0], [3, 1], [1, 2], [3, 4]] }, out: [3, 1, 2, 3], why: 'Five people in a row: 0, 2, 1, 3, 4. Person 1 in the middle needs minute 1 for one side and minute 2 for the other. The last one hears it in minute 3. With 2 or 3 it also takes three minutes.' },
    { in: { numbers: [[1, 0]] }, out: [1, 0, 1], why: 'One call, and it does not matter who makes it.' },
  ],
  limits: [
    { is: '0 to 99,999 pairs', so: 'To work out everything anew for each of the 100,000 people takes at least 10 billion steps.' },
    { is: 'One person can know up to 99,999 numbers', so: 'You may sort these neighbours once. Sorting them again for each one that is left out is too slow.' },
  ],
  hints: [
    'Let the first person be given. Two of your neighbours have to pass the news on, one needs 5 more minutes for that, the other 2. Whom do you call first?',
    'If you know how long each neighbour needs, sort them. The one in place 1 is done after its time plus 1, the next one after its time plus 2. What is the result for you?',
    'Now every person should be the first one. A neighbour asks: how long do you need without me? You have the sorted row already. Who stays where they were in it, and who moves up by one place?',
  ],
  asks: {
    views: { map: MAP },
    *steps({ numbers }) {
      const { links, map } = picture(numbers), { hears, back } = chain(links, 3)
      const at = (m) => map({ tone: { now: range(0, 8).filter((v) => hears[v] === m), kept: range(0, 8).filter((v) => hears[v] < m) }, paths: { now: range(0, 8).filter((v) => m && hears[v] === m).map((v) => [back[v], v]) }, notes: hears.map((t) => (t <= m ? t : '')) })
      yield { say: 'Eight people, each line joins two who can call each other. Let person 3 be the first one.', map: at(0) }
      yield { say: 'Minute 1: one call. Person 3 chooses 5, because from there it still has a long way to go.', map: at(1) }
      yield { say: 'Minute 2: now two people call. 3 calls 0, and 5 calls 2.', map: at(2) }
      yield { say: 'Minute 3: 3 calls 1, and 2 calls 4. Person 5 has nobody left to call.', map: at(3) }
      yield { say: 'Minute 4: the last two hear it. It cannot be done in less than 4 minutes.', map: at(4) }
      yield { say: 'With 5 as the first person it also takes 4 minutes. So return 4 and then 3 and 5.', map: map({ tone: { good: [3, 5] } }) }
    },
  },
  hidden: [
    { name: 'One person alone', in: { numbers: [] }, breaks: 'Code that takes the largest of no branches at all. There is nobody to call, so the answer is 0 minutes and person 0.' },
    { name: 'One in the middle of four', in: { numbers: [[2, 0], [2, 1], [3, 2], [2, 4]] }, breaks: 'Thinking that a neighbour who has nobody to call costs nothing. Four neighbours are four calls, one after the other.', catches: ['Calls all neighbours at once', 'Looks only at the two slowest branches'] },
    { name: 'The long arm comes last in the list', in: { numbers: [[0, 1], [0, 2], [0, 3], [3, 4], [4, 5]] }, breaks: 'Calling the neighbours in the order of the list. Person 3 has the longest way to go and has to be first.', catches: ['Calls in the order of the list', 'Calls the quickest branch first'] },
    { name: 'Two branches of equal length', in: { numbers: [[0, 1], [1, 2], [0, 3], [3, 4]] }, breaks: 'Only one of two equal branches can be called in the first minute. The other one is done a minute later.', catches: ['Calls all neighbours at once'] },
    { name: 'Many people who are quick', in: { numbers: [[0, 1], [0, 2], [2, 3], [1, 4], [4, 5], [3, 6], [6, 7], [3, 8], [7, 9], [8, 10], [5, 11]] }, breaks: 'Calling the branch with the most people first. Person 2 has six people behind 3 who need 3 minutes, and five behind 0 who stand in a row and need 4.', catches: ['Calls the branch with the most people first'] },
    { name: 'Sixty by chance', size: 60, make: 'random', breaks: 'Rules of thumb for the order. In a tree of this size there is nearly always a place where they fail.', catches: ['Calls in the order of the list', 'Calls the quickest branch first'] },
    { name: 'Three hundred by chance', size: 300, make: 'random', breaks: 'Any order but the best one, in a tree where many branches meet.', catches: ['Calls the quickest branch first', 'Calls the branch with the most people first'] },
    { name: 'Largest size, one who knows everybody', size: 100000, make: (r, n) => ({ numbers: r.shuffle(range(1, n)).map((i) => [0, i]) }), want: ({ numbers: { length } }) => [length, ...range(0, length + 1)], breaks: 'Sorting 99,999 neighbours again for each of them. Everybody can begin here, so the answer has 100,001 numbers.', catches: ['work-it-out-for-everybody'] },
    { name: 'Largest size, one long row', size: 100000, make: (r, n) => ({ numbers: range(1, n).map((i) => [i, i - 1]) }), want: ({ numbers: { length } }) => bestOf(rowTimes(length + 1)), breaks: 'A walk through all people for each of them, 10 billion steps. A recursion would go 100,000 people deep.', catches: ['work-it-out-for-everybody'] },
    { name: 'Largest size, arms of all lengths', size: 100000, make: (r, n) => { const names = r.shuffle(range(0, n)), on = [0]; for (let arm = 1, i = 1; i < n; arm++) for (let k = 0; k < arm && i < n; k++, i++) on[i] = k ? i - 1 : 0; return { numbers: r.shuffle(joined(n, names, (i) => on[i])) } }, breaks: 'One person with more than 400 arms, from a single neighbour to a long row. Here the order decides, and so does everybody who is left out once.', catches: ['work-it-out-for-everybody'] },
    { name: 'Largest size, by chance', size: 100000, make: (r, n) => { const names = r.shuffle(range(0, n)); return { numbers: r.shuffle(joined(n, names, (i) => (r.chance(0.3) ? Math.max(0, i - r.int(1, 30)) : Math.floor(i / r.int(2, 9))))) } }, breaks: 'Mixed numbers, many small branches and some long ones.', catches: ['work-it-out-for-everybody'] },
  ],
  random(r, n = r.int(1, 8)) {
    const near = r.chance(0.4), names = r.shuffle(range(0, n))
    return { numbers: r.shuffle(joined(n, names, (i) => (near ? r.int(Math.max(0, i - 3), i - 1) : Math.floor(r.int(0, i - 1) / r.int(1, 3))))).map((p) => (r.chance(0.5) ? p : p.reverse())) }
  },
  worst: (n) => ({ numbers: range(1, n).map((i) => [(i - 1) >> 1, i]) }),

  approaches: [
    {
      id: 'work-it-out-for-everybody',
      name: 'Let everybody begin once',
      time: 'O(n² log n)', space: 'O(n)',
      cost: 'Each of the n people gets a walk through the whole tree, and everybody sorts their neighbours in each of them. For 100,000 people that is more than 10 billion steps.',
      idea: [
        'Let the first person be fixed. Then the news only runs away from there, and everybody has a branch of people behind them. Somebody without anybody behind needs 0 minutes.',
        'Work from the outside inwards. Who knows the times of all neighbours behind calls the slowest first, then the next slowest, and so on. The neighbour in place 1 is done after its time plus 1, the one in place 2 after its time plus 2. The largest of these sums is your own time.',
        'Do that with each person as the first one, and keep the best.',
      ],
      right: 'Why the slowest first? Suppose a quicker neighbour is called right before a slower one. Swap the two calls: the slower one is done a minute earlier. The quicker one now takes the later place, but there it is done no later than the slower one was before. So the swap never makes it worse, and swapping until all are sorted leads to this order.',
      use: 'For small groups, and when the first person is given. Then a single round is enough.',
      views: { map: MAP },
      *steps({ numbers }) {
        const { links, map } = picture(numbers), n = links.length
        let fewest = n, best = []
        yield { at: 'begin', say: 'Try each person as the first one. Everybody calls the slowest branch first.', vars: { fewest }, map: map() }
        for (let v = 0; v < n; v++) {
          const { need, hears, calls, back } = chain(links, v), less = need[v] < fewest, same = need[v] === fewest, row = calls[v].map(([, w]) => w)
          if (less) { fewest = need[v]; best = [v] } else if (same) best.push(v)
          yield { at: ['need', ...(less ? ['less'] : same ? ['same'] : [])], say: `Person ${v} begins${row.length ? ` and calls ${row.length > 1 ? `in this order: ${said(row)}` : row[0]}` : ' and has nobody to call'}. The last one hears it in minute ${need[v]}. ${less ? 'That is the best so far.' : same ? `As good as with ${said(best.slice(0, -1))}.` : ''}`.trim(), vars: { first: v, minutes: need[v], fewest }, map: map({ tone: { now: [v], ...(need[v] ? { bad: range(0, n).filter((w) => hears[w] === need[v]) } : {}) }, paths: { pair: links[v].filter((w) => back[w] === v).map((w) => [v, w]) }, notes: hears }) }
        }
        yield { at: 'end', say: `${many(fewest, 'minute')}, and ${said(best)} can begin.`, vars: { fewest }, map: map({ tone: { good: best } }) }
        return [fewest, ...best]
      },
      code: {
        python: `
def phone_chain(numbers):
    links = [[] for _ in range(len(numbers) + 1)]
    for a, b in numbers:
        links[a].append(b)
        links[b].append(a)
    fewest, best = len(links), []                 #@ begin
    for first in range(len(links)):
        back = [-1] * len(links)
        order = [first]
        for v in order:
            for w in links[v]:
                if w != back[v]:
                    back[w] = v
                    order.append(w)
        need = [0] * len(links)
        for v in reversed(order):
            times = sorted((need[w] for w in links[v] if w != back[v]), reverse=True)
            need[v] = max((t + i + 1 for i, t in enumerate(times)), default=0)           #@ need
        if need[first] < fewest:
            fewest, best = need[first], [first]   #@ less
        elif need[first] == fewest:
            best.append(first)                    #@ same
    return [fewest] + best                        #@ end
`,
        js: `
function phoneChain(numbers) {
  const links = Array.from({ length: numbers.length + 1 }, () => []);
  for (const [a, b] of numbers) {
    links[a].push(b);
    links[b].push(a);
  }
  let fewest = links.length, best = [];           //@ begin
  for (let first = 0; first < links.length; first++) {
    const back = links.map(() => -1), order = [first];
    for (const v of order) {
      for (const w of links[v]) {
        if (w === back[v]) continue;
        back[w] = v;
        order.push(w);
      }
    }
    const need = links.map(() => 0);
    while (order.length > 0) {
      const v = order.pop();
      const times = links[v].filter((w) => w !== back[v]).map((w) => need[w]);
      times.sort((a, b) => b - a);
      need[v] = times.reduce((m, t, i) => Math.max(m, t + i + 1), 0);  //@ need
    }
    if (need[first] < fewest) {
      fewest = need[first];                       //@ less
      best = [first];                             //@ less
    } else if (need[first] === fewest) {
      best.push(first);                           //@ same
    }
  }
  return [fewest, ...best];                       //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] phoneChain(int[][] numbers) {
    int n = numbers.length + 1, fewest = n;       //@ begin
    List<List<Integer>> links = new ArrayList<>();
    for (int i = 0; i < n; i++) links.add(new ArrayList<>());
    for (int[] p : numbers) {
      links.get(p[0]).add(p[1]);
      links.get(p[1]).add(p[0]);
    }
    List<Integer> best = new ArrayList<>();
    for (int first = 0; first < n; first++) {
      int[] back = new int[n], order = new int[n], need = new int[n];
      int size = 1;
      order[0] = first;
      back[first] = -1;
      for (int i = 0; i < size; i++) {
        int v = order[i];
        for (int w : links.get(v)) {
          if (w == back[v]) continue;
          back[w] = v;
          order[size++] = w;
        }
      }
      for (int i = n - 1; i >= 0; i--) {
        int v = order[i];
        List<Integer> times = new ArrayList<>();
        for (int w : links.get(v)) if (w != back[v]) times.add(need[w]);
        times.sort(Comparator.reverseOrder());
        for (int k = 0; k < times.size(); k++) {
          need[v] = Math.max(need[v], times.get(k) + k + 1);         //@ need
        }
      }
      if (need[first] < fewest) {
        fewest = need[first];                     //@ less
        best.clear();                             //@ less
        best.add(first);                          //@ less
      } else if (need[first] == fewest) {
        best.add(first);                          //@ same
      }
    }
    best.add(0, fewest);                          //@ end
    return best.stream().mapToInt(x -> x).toArray();         //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <functional>
#include <vector>
using namespace std;

vector<int> phoneChain(const vector<vector<int>>& numbers) {
  int n = numbers.size() + 1, fewest = n;         //@ begin
  vector<vector<int>> links(n);
  for (const vector<int>& p : numbers) {
    links[p[0]].push_back(p[1]);
    links[p[1]].push_back(p[0]);
  }
  vector<int> best;
  for (int first = 0; first < n; first++) {
    vector<int> back(n, -1), order = {first}, need(n);
    for (size_t i = 0; i < order.size(); i++) {
      int v = order[i];
      for (int w : links[v]) {
        if (w == back[v]) continue;
        back[w] = v;
        order.push_back(w);
      }
    }
    for (int i = n - 1; i >= 0; i--) {
      int v = order[i];
      vector<int> times;
      for (int w : links[v]) if (w != back[v]) times.push_back(need[w]);
      sort(times.begin(), times.end(), greater<int>());
      for (int k = 0; k < (int)times.size(); k++) {
        need[v] = max(need[v], times[k] + k + 1); //@ need
      }
    }
    if (need[first] < fewest) {
      fewest = need[first];                       //@ less
      best = {first};                             //@ less
    } else if (need[first] == fewest) {
      best.push_back(first);                      //@ same
    }
  }
  best.insert(best.begin(), fewest);              //@ end
  return best;                                    //@ end
}
`,
      },
    },
    {
      id: 'leave-one-out-of-the-row',
      name: 'Sort once, and leave one out at a time',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Each person sorts their neighbours twice, and together there are only 200,000 neighbours. For 100,000 people that makes some 4 million steps.',
      idea: [
        'Hold the tree by person 0 and work from the outside inwards, as before. Then everybody knows the time of the part behind them. What is missing is the part on the other side, towards person 0.',
        'So go outwards once. Person 0 knows the times of all neighbours and so their own. A neighbour `w` now needs to know: how long does this person need without me? Then `w` has all its branches too, and can pass the same on.',
        'To leave `w` out, do not sort again. Those before `w` in the row keep their place, those after it move up by one and are done a minute earlier. So keep two numbers: the largest sum from the front up to each place, and the largest one from the back.',
      ],
      right: 'The row without `w` is still sorted, so it is the best order for the others. Its result is the larger one of two parts: the sums before `w` as they are, and the sums behind `w` less 1. Both are known for each place. Everybody comes after the one towards person 0, so the number for that side is there when it is needed.',
      use: 'When every node should be the root once, and the value of a node is put together from all its neighbours in a way that cannot be undone. With a sum you would take one off, with a maximum you need the front and the back.',
      views: { map: { type: 'graph', label: 'below each: time of the part behind' }, row: { type: 'grid', label: 'calls, the slowest first' } },
      *steps({ numbers }) {
        const { links, map, order, back, kids } = picture(numbers), n = links.length, all = range(0, n), need = all.map(() => 0), above = all.map(() => 0), total = all.map(() => null), notes = all.map(() => '')
        const empty = { rows: [[]] }, leaves = all.filter((v) => !kids[v].length)
        const table = (calls, tone = {}) => (calls.length ? { rows: [calls.map(([t]) => t), calls.map((_, i) => i + 1), calls.map(([t], i) => t + i + 1)], top: calls.map(([, w]) => w), left: ['needs', 'called', 'done'], tone } : empty)
        for (const v of leaves) notes[v] = 0
        yield { at: 'begin', say: `Hold the tree by person 0. ${said(leaves)} ${leaves.length === 1 ? 'has' : 'have'} nobody behind, so ${leaves.length === 1 ? 'this part needs' : 'these parts need'} 0 minutes.`, vars: {}, map: map({ tone: { now: leaves }, notes: [...notes] }), row: empty }
        for (const v of [...order].reverse()) {
          if (!kids[v].length) continue
          const calls = inOrder(kids[v].map((w) => [need[w], w]))
          need[v] = doneAfter(calls); notes[v] = need[v]
          yield { at: 'need', say: `Person ${v} calls ${said(calls.map(([, w]) => w))}${calls.length > 1 ? ', the slowest first' : ''}. All behind ${v} know it after ${many(need[v], 'minute')}.`, vars: { v, need: need[v] }, map: map({ tone: { now: [v], pair: kids[v] }, paths: { pair: kids[v].map((w) => [v, w]) }, notes: [...notes] }), row: table(calls, { good: calls.flatMap(([t], i) => (t + i + 1 === need[v] ? [[2, i]] : [])) }) }
        }
        const shown = all.map(() => '')
        for (let k = 0; k < n; k++) {
          const group = [order[k]]
          if (!kids[order[k]].length && back[order[k]] >= 0) while (k + 1 < n && !kids[order[k + 1]].length && above[order[k + 1]] === above[order[k]]) group.push(order[++k])
          const v = group[0], calls = inOrder(links[v].map((w) => [w === back[v] ? above[v] : need[w], w]))
          for (const w of group) { total[w] = doneAfter(calls); shown[w] = total[w] }
          const first = v === 0 ? 'Nobody is missing at person 0' : `Now the side towards ${back[v]} is known too, it needs ${above[v]}`
          yield { at: ['all', 'total'], say: `${first}. So if ${said(group)} ${group.length > 1 ? 'or the other ' : ''}begins, it takes ${many(total[v], 'minute')}.`.replace(/ and (\d+) or the other begins/, ' or $1 begins'), vars: { v, total: total[v] }, map: map({ tone: { now: group }, notes: shown.map((x) => `${x}`) }), row: table(calls, { good: calls.flatMap(([t], i) => (t + i + 1 === total[v] ? [[2, i]] : [])) }) }
          if (!kids[v].length) continue
          const groups = new Map()
          calls.forEach(([, w], i) => {
            if (w === back[v]) return
            above[w] = calls.reduce((m, [t], j) => (j === i ? m : Math.max(m, t + j + (j < i ? 1 : 0))), 0)
            groups.set(above[w], [...(groups.get(above[w]) ?? []), w])
          })
          yield { at: 'out', say: `How long does ${v} need if one neighbour is left out? ${[...groups].map(([t, list]) => `Without ${list.length > 1 ? `${list.slice(0, -1).join(', ')} or ${list.at(-1)}` : list[0]}: ${t}.`).join(' ')}`, vars: { v }, map: map({ tone: { pair: kids[v], now: [v] }, paths: { now: kids[v].map((w) => [v, w]) }, notes: shown.map((x) => `${x}`) }), row: table(calls) }
        }
        const fewest = Math.min(...total), best = all.filter((v) => total[v] === fewest)
        yield { at: 'end', say: `The smallest of these times is ${fewest}, for ${said(best)}.`, vars: { fewest }, map: map({ tone: { good: best }, notes: shown.map((x) => `${x}`) }), row: empty }
        return [fewest, ...best]
      },
      code: {
        python: `
def phone_chain(numbers):
    n = len(numbers) + 1
    links = [[] for _ in range(n)]
    for a, b in numbers:
        links[a].append(b)
        links[b].append(a)
    back, order = [-1] * n, [0]
    for v in order:
        for w in links[v]:
            if w != back[v]:
                back[w] = v
                order.append(w)
    need, above, total = [0] * n, [0] * n, [0] * n           #@ begin
    for v in reversed(order):
        times = sorted((need[w] for w in links[v] if w != back[v]), reverse=True)
        for i, t in enumerate(times):
            need[v] = max(need[v], t + i + 1)     #@ need
    for v in order:
        calls = [(above[v] if w == back[v] else need[w], w) for w in links[v]]
        calls.sort(reverse=True)                  #@ all
        behind = [0] * (len(calls) + 1)
        for i in range(len(calls) - 1, 0, -1):
            behind[i] = max(behind[i + 1], calls[i][0] + i)
        for i, (t, w) in enumerate(calls):
            if w != back[v]:
                above[w] = max(total[v], behind[i + 1])      #@ out
            total[v] = max(total[v], t + i + 1)   #@ total
    fewest = min(total)                           #@ end
    return [fewest] + [v for v in range(n) if total[v] == fewest]      #@ end
`,
        js: `
function phoneChain(numbers) {
  const links = Array.from({ length: numbers.length + 1 }, () => []);
  for (const [a, b] of numbers) {
    links[a].push(b);
    links[b].push(a);
  }
  const back = links.map(() => -1), order = [0];
  for (const v of order) {
    for (const w of links[v]) {
      if (w === back[v]) continue;
      back[w] = v;
      order.push(w);
    }
  }
  const need = links.map(() => 0), above = links.map(() => 0), total = links.map(() => 0);     //@ begin
  for (let k = order.length - 1; k >= 0; k--) {
    const v = order[k];
    const times = links[v].filter((w) => w !== back[v]).map((w) => need[w]);
    times.sort((a, b) => b - a);
    times.forEach((t, i) => { need[v] = Math.max(need[v], t + i + 1); });        //@ need
  }
  for (const v of order) {
    const calls = links[v].map((w) => [w === back[v] ? above[v] : need[w], w]);
    calls.sort((a, b) => b[0] - a[0]);            //@ all
    const behind = Array(calls.length + 1).fill(0);
    for (let i = calls.length - 1; i > 0; i--) {
      behind[i] = Math.max(behind[i + 1], calls[i][0] + i);
    }
    calls.forEach(([t, w], i) => {
      if (w !== back[v]) above[w] = Math.max(total[v], behind[i + 1]); //@ out
      total[v] = Math.max(total[v], t + i + 1);   //@ total
    });
  }
  const fewest = total.reduce((a, b) => Math.min(a, b));     //@ end
  return [fewest].concat(links.map((_, v) => v).filter((v) => total[v] === fewest));           //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] phoneChain(int[][] numbers) {
    int n = numbers.length + 1, size = 1, fewest = n;
    List<List<Integer>> links = new ArrayList<>();
    for (int i = 0; i < n; i++) links.add(new ArrayList<>());
    for (int[] p : numbers) {
      links.get(p[0]).add(p[1]);
      links.get(p[1]).add(p[0]);
    }
    int[] back = new int[n], order = new int[n];
    back[0] = -1;
    for (int i = 0; i < size; i++) {
      int v = order[i];
      for (int w : links.get(v)) {
        if (w == back[v]) continue;
        back[w] = v;
        order[size++] = w;
      }
    }
    int[] need = new int[n], above = new int[n], total = new int[n];   //@ begin
    for (int k = n - 1; k >= 0; k--) {
      int v = order[k], i = 0;
      List<Integer> times = new ArrayList<>();
      for (int w : links.get(v)) if (w != back[v]) times.add(need[w]);
      times.sort(Comparator.reverseOrder());
      for (int t : times) need[v] = Math.max(need[v], t + ++i);        //@ need
    }
    for (int v : order) {
      List<int[]> calls = new ArrayList<>();
      for (int w : links.get(v)) {
        calls.add(new int[] {w == back[v] ? above[v] : need[w], w});
      }
      calls.sort((a, b) -> b[0] - a[0]);          //@ all
      int[] behind = new int[calls.size() + 1];
      for (int i = calls.size() - 1; i > 0; i--) {
        behind[i] = Math.max(behind[i + 1], calls.get(i)[0] + i);
      }
      for (int i = 0; i < calls.size(); i++) {
        int t = calls.get(i)[0], w = calls.get(i)[1];
        if (w != back[v]) above[w] = Math.max(total[v], behind[i + 1]);          //@ out
        total[v] = Math.max(total[v], t + i + 1); //@ total
      }
      fewest = Math.min(fewest, total[v]);
    }
    List<Integer> answer = new ArrayList<>(List.of(fewest)); //@ end
    for (int v = 0; v < n; v++) if (total[v] == fewest) answer.add(v); //@ end
    return answer.stream().mapToInt(x -> x).toArray();       //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <functional>
#include <utility>
#include <vector>
using namespace std;

vector<int> phoneChain(const vector<vector<int>>& numbers) {
  int n = numbers.size() + 1;
  vector<vector<int>> links(n);
  for (const vector<int>& p : numbers) {
    links[p[0]].push_back(p[1]);
    links[p[1]].push_back(p[0]);
  }
  vector<int> back(n, -1), order = {0};
  for (size_t i = 0; i < order.size(); i++) {
    int v = order[i];
    for (int w : links[v]) {
      if (w == back[v]) continue;
      back[w] = v;
      order.push_back(w);
    }
  }
  vector<int> need(n), above(n), total(n);        //@ begin
  for (int k = n - 1; k >= 0; k--) {
    int v = order[k], i = 0;
    vector<int> times;
    for (int w : links[v]) if (w != back[v]) times.push_back(need[w]);
    sort(times.begin(), times.end(), greater<int>());
    for (int t : times) need[v] = max(need[v], t + ++i);     //@ need
  }
  for (int v : order) {
    vector<pair<int, int>> calls;
    for (int w : links[v]) calls.push_back({w == back[v] ? above[v] : need[w], w});
    sort(calls.rbegin(), calls.rend());           //@ all
    int k = calls.size();
    vector<int> behind(k + 1);
    for (int i = k - 1; i > 0; i--) behind[i] = max(behind[i + 1], calls[i].first + i);
    for (int i = 0; i < k; i++) {
      auto [t, w] = calls[i];
      if (w != back[v]) above[w] = max(total[v], behind[i + 1]);       //@ out
      total[v] = max(total[v], t + i + 1);        //@ total
    }
  }
  vector<int> answer = {*min_element(total.begin(), total.end())};     //@ end
  for (int v = 0; v < n; v++) if (total[v] == answer[0]) answer.push_back(v);    //@ end
  return answer;
}
`,
      },
    },
  ],
  wrong: [
    ...[
      ['Calls all neighbours at once', 'calls.reduce((m, [t]) => Math.max(m, t + 1), 0)'],
      ['Calls in the order of the list', 'calls.reduce((m, [t], i) => Math.max(m, t + i + 1), 0)'],
      ['Calls the quickest branch first', 'calls.sort((a, b) => a[0] - b[0]).reduce((m, [t], i) => Math.max(m, t + i + 1), 0)'],
      ['Calls the branch with the most people first', 'calls.sort((a, b) => b[1] - a[1] || b[0] - a[0]).reduce((m, [t], i) => Math.max(m, t + i + 1), 0)'],
      ['Looks only at the two slowest branches', 'calls.sort((a, b) => b[0] - a[0]).slice(0, 2).reduce((m, [t], i) => Math.max(m, t + i + 1), 0)'],
    ].map(([name, rule]) => ({
      name,
      js: `
function phoneChain(numbers) {
  const links = Array.from({ length: numbers.length + 1 }, () => []);
  for (const [a, b] of numbers) { links[a].push(b); links[b].push(a); }
  const total = links.map((_, first) => {
    const back = links.map(() => -1), order = [first], need = links.map(() => 0), size = links.map(() => 1);
    for (const v of order) for (const w of links[v]) if (w !== back[v]) { back[w] = v; order.push(w); }
    for (const v of order.reverse()) {
      const calls = links[v].filter((w) => w !== back[v]).map((w) => [need[w], size[w]]);
      for (const c of calls) size[v] += c[1];
      need[v] = ${rule};
    }
    return need[first];
  });
  const fewest = Math.min(...total);
  return [fewest, ...total.flatMap((t, v) => (t === fewest ? [v] : []))];
}
`,
    })),
  ],
  mistakes: [
    { title: 'Taking the height of the tree', text: 'If everybody could tell all neighbours at once, the farthest person would decide. Here each call takes a minute of its own. Somebody with ten neighbours needs ten minutes, even if none of them has to pass it on.', wrong: 'Calls all neighbours at once', shows: { numbers: [[2, 0], [2, 1], [3, 2], [2, 4]] } },
    { title: 'The branch with the most people first', text: 'Many people can be quick if many of them can call at the same time. A short row of few people may take longer. Only the minutes of a branch count, not its heads. It takes twelve people until this mistake shows, so small examples do not find it.' },
    { title: 'Forgetting the places further back', text: 'The slowest branch is called first, but it need not be the last to finish. Many quick neighbours have to wait for their call. So take the largest sum over the whole row.', wrong: 'Looks only at the two slowest branches', shows: { numbers: [[2, 0], [2, 1], [3, 2], [2, 4]] } },
    { title: 'Leaving one out without moving the rest', text: 'If a neighbour in the middle of the row is left out, all behind it are called a minute earlier. Whoever only crosses out the one sum gets a time that is one minute too long.' },
  ],
  questions: [
    { q: 'Does it matter how neighbours with equal times are sorted?', a: 'No. They can change places without changing the largest sum, because the same times stand in the same places. Only who hears it a minute earlier is different.' },
    { q: 'Why can I not take the one that is left out off the result?', a: 'Because the result is a maximum. If the largest sum comes from that neighbour, or from one behind it, the maximum no longer says what the next largest one is. So you keep the best from the front and the best from the back.' },
    { q: 'Can several people far apart be the best beginning?', a: 'No, they always lie close together: one person in the middle and some of that person\'s neighbours. Going further away from there makes it longer with every step.' },
    { q: 'Is there a way without sorting at each person?', a: 'Yes. Always settle the person with the smallest time who has only one neighbour left, and take the next ones from a heap. Then each neighbour receives the times in rising order, and the last person left is one of the best. It gives the middle quickly. To find all who are as good you still have to look at the neighbours.' },
  ],
  related: ['height-for-every-root', 'when-has-the-water-reached-every-field', 'sum-of-distances-to-all-nodes'],
}
