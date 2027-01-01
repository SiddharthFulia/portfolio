const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const said = (list) => (list.length < 2 ? `${list[0]}` : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
const many = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`
// A walk from place `start`: which one comes before each, and whether the pipe between them runs back towards the start
function walk(pipes, start = 0) {
  const n = pipes.length + 1, links = range(0, n).map(() => []), back = Array(n).fill(-1), against = Array(n).fill(false), met = Array(n).fill(false), order = [start]
  for (const [a, b] of pipes) { links[a]?.push([b, false]); links[b]?.push([a, true]) }
  met[start] = true
  for (const v of order) for (const [w, wrong] of links[v]) if (!met[w]) { met[w] = true; back[w] = v; against[w] = wrong; order.push(w) }
  return { n, links, back, against, order }
}
// The plan of the garden: place 0 on the left, every pipe leads one place further right, its arrow shows where the water runs
function garden(pipes) {
  const t = walk(pipes), kids = t.links.map(() => []), pos = []
  for (const v of t.order.slice(1)) kids[t.back[v]].push(v)
  let line = 0, deep = 0
  const lay = (v, x) => { deep = Math.max(deep, x); kids[v].forEach((k) => lay(k, x + 1)); pos[v] = [x, kids[v].length ? (pos[kids[v][0]][1] + pos[kids[v].at(-1)][1]) / 2 : line++] }
  lay(0, 0)
  if (deep > 4) for (const q of pos) q[1] += (q[0] % 2) * 0.9
  const nodes = range(0, t.n)
  // The pipes that run towards a tap at `v`, and those that are right already
  const split = (v) => { const { back, against } = walk(pipes, v), wrong = pipes.filter(([a, b]) => (back[a] === b && against[a]) || (back[b] === a && against[b])); return { wrong, right: pipes.filter((p) => !wrong.includes(p)) } }
  return { ...t, split, map: (state = {}) => ({ nodes, edges: pipes.map((p) => [...p]), pos, ...state }) }
}
const PLAN = { type: 'graph', label: 'arrows: where the water runs', directed: true }

export default {
  rank: 14013,
  title: 'Where the tap needs the fewest turned pipes',
  also: ['minimum edge reversals so every node is reachable', 'choose the capital of a directed tree', 'rerooting a tree with directed edges'],
  level: 'medium',
  sections: ['advanced-graphs'],
  parts: { 'tree-techniques': 'distances-and-centroids' },
  tags: ['tree', 'rerooting', 'depth-first search', 'breadth-first search'],
  topics: ['trees', 'graph-traversal'],
  about: 'Water runs through each garden pipe in one direction only. Where do you connect the tap so that the fewest pipes have to be turned?',

  task: [
    'In a garden pipes join flower beds. Each pipe `[a, b]` has a valve that lets water through from bed `a` to bed `b` only. The beds are numbered from 0. Without the valves you would get from every bed to every other one in exactly one way, so there is always one bed more than there are pipes.',
    'You have one tap and connect it at one of the beds. From there the water has to reach all others. Where a pipe lets it through in the wrong direction only, the pipe has to be taken out and put in the other way round.',
    'Return all beds for the tap at which the fewest pipes have to be turned, from the smallest number to the largest.',
  ],
  call: {
    name: 'bestTaps',
    takes: { pipes: { type: 'int[][]', label: 'Pipes: water runs from, to', min: 0, max: 99999, least: 0, upTo: 99999, most: 8 } },
    gives: 'int[]',
    valid({ pipes }) {
      const n = pipes.length + 1
      if (pipes.some((p) => p.length !== 2)) return 'Each pipe joins two beds.'
      if (pipes.some((p) => p.some((v) => v >= n))) return `With ${many(n - 1, 'pipe')} there are only the beds 0 to ${n - 1}.`
      if (walk(pipes).order.length < n) return 'The pipes form a circle somewhere, or a bed is not joined to the others.'
      return undefined
    },
  },
  examples: [
    { in: { pipes: [[2, 0], [5, 2], [2, 4], [6, 2], [7, 4], [7, 3], [7, 1]] }, out: [5, 6], why: 'With the tap at bed 5 two pipes are wrong: the one from 6 to 2 and the one from 7 to 4. At bed 6 there are two as well, from 5 to 2 and from 7 to 4. Every other bed needs three or more.' },
    { in: { pipes: [[4, 2], [2, 0], [4, 5], [1, 3], [5, 1]] }, out: [4], why: 'From bed 4 the water reaches everything already, and no pipe has to be turned.' },
    { in: { pipes: [[1, 5], [4, 2], [0, 5], [2, 3], [5, 2]] }, out: [0, 1], why: 'All water runs towards bed 3. With the tap at 0 or 1 two pipes are wrong, at 4 or 5 there are three, and at 2 and 3 even more.' },
  ],
  limits: [
    { is: '0 to 99,999 pipes', so: 'A walk through the whole garden for each of the 100,000 beds would take 10 billion steps.' },
    { is: 'Up to 99,999 beds in the answer', so: 'If all pipes lead to one bed, all the others are equally good. So do not stop at the first one.' },
  ],
  hints: [
    'Choose any bed for the tap. How do you find out with one walk which pipes are wrong?',
    'Now move the tap along a single pipe to the next bed. For which pipes does it make a difference from which side the water comes?',
    'So the next bed needs exactly one turned pipe more or one less. If you only want to know where the number is smallest, do you have to know the number itself?',
  ],
  asks: {
    views: { plan: PLAN },
    *steps({ pipes }) {
      const { split, map } = garden(pipes), draw = (say, v) => { const { wrong, right } = split(v); return { say, plan: map({ tone: { now: [v] }, paths: { bad: wrong, good: right } }) } }
      yield { say: 'Eight beds and seven pipes. The water only runs in the direction of the arrows.', plan: map() }
      yield draw('The tap at bed 7: water reaches 4, 3 and 1. Three pipes lead towards the tap and have to be turned.', 7)
      yield draw('The tap at bed 5 is better. Only two pipes are wrong, from 6 to 2 and from 7 to 4.', 5)
      yield draw('At bed 6 two are wrong as well. Fewer is not possible anywhere.', 6)
      yield { say: 'So return both beds, 5 and 6, the smaller number first.', plan: map({ tone: { good: [5, 6] } }) }
    },
  },
  hidden: [
    { name: 'One bed without a pipe', in: { pipes: [] }, breaks: 'Code that begins with the first pipe. There is none, and the tap goes to bed 0.' },
    { name: 'One pipe', in: { pipes: [[1, 0]] }, breaks: 'Counting in the wrong direction. The water runs from 1 to 0, so a tap at 1 needs no work, at 0 it does.', catches: ['Counts one more where it is one less'] },
    { name: 'A beginning that is not good', in: { pipes: [[0, 1], [1, 2], [3, 2], [3, 4]] }, breaks: 'Taking every bed into which no pipe leads. These are 0 and 3, but at bed 3 two pipes are wrong and at bed 0 only one.', catches: ['Takes every bed into which no pipe leads'] },
    { name: 'Everything runs away', in: { pipes: [[3, 1], [3, 0], [0, 4], [3, 2]] }, breaks: 'Returning several beds though one is best. From bed 3 all pipes are right, and every other bed needs at least one turned.', catches: ['Counts one more where it is one less'] },
    { name: 'By turns in a row', in: { pipes: [[0, 1], [2, 1], [2, 3], [4, 3], [4, 5], [6, 5]] }, breaks: 'Returning only one of several best beds. At 0, 2, 4 and 6 the number is the same.', catches: ['Returns only the first one'] },
    { name: 'A thousand by chance', size: 1000, make: 'random', breaks: 'Rules by eye, for instance the bed with the most outgoing pipes. Here they nearly never hit all best beds.', catches: ['Takes the bed with the most pipes that lead away', 'Takes the bed from which the water gets farthest'] },
    { name: 'Largest size, one long row', size: 100000, make: (r, n) => ({ pipes: range(1, n).map((i) => [i, i - 1]) }), want: ({ pipes: { length } }) => [length], breaks: 'A walk through the whole garden for every bed, 10 billion steps. A recursion would go 100,000 beds deep.', catches: ['walk-from-every-bed', 'Counts one more where it is one less'] },
    { name: 'Largest size, all lead to one bed', size: 100000, make: (r, n) => ({ pipes: r.shuffle(range(1, n)).map((i) => [i, 0]) }), want: ({ pipes: { length } }) => range(1, length + 1), breaks: 'Going through all neighbours of bed 0 again for each of the others. And an answer with 99,999 beds.', catches: ['walk-from-every-bed', 'Returns only the first one'] },
    { name: 'Largest size, by turns in a row', size: 100000, make: (r, n) => ({ pipes: range(1, n).map((i) => (i % 2 ? [i - 1, i] : [i, i - 1])) }), want: ({ pipes: { length } }) => range(0, length + 1).filter((i) => i % 2 === 0), breaks: 'A long row in which half of all beds are equally good. Too many walks again.', catches: ['walk-from-every-bed', 'Returns only the first one'] },
    { name: 'Largest size, by chance', size: 100000, make: (r, n) => { const names = r.shuffle(range(0, n)); return { pipes: r.shuffle(range(1, n).map((i) => { const p = [names[r.int(Math.max(0, i - 50), i - 1)], names[i]]; return r.chance(0.5) ? p : p.reverse() })) } }, breaks: 'Mixed numbers, arms of every length and directions by chance.', catches: ['walk-from-every-bed'] },
  ],
  random(r, n = r.int(1, 8)) {
    const near = r.chance(0.5), names = r.shuffle(range(0, n)), away = r.pick([0.2, 0.5, 0.5, 0.8])
    return { pipes: r.shuffle(range(1, n).map((i) => { const p = [names[r.int(near ? Math.max(0, i - 3) : 0, i - 1)], names[i]]; return r.chance(away) ? p : p.reverse() })) }
  },
  worst: (n) => ({ pipes: range(1, n).map((i) => (i % 3 ? [i - 1, i] : [i, i - 1])) }),

  approaches: [
    {
      id: 'walk-from-every-bed',
      name: 'Try the tap at every bed',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For each of the n beds one walk goes through the whole garden. With 100,000 beds these are 10 billion steps.',
      idea: [
        'Connect the tap at one bed and walk with the water through the whole garden, from bed to bed. At each pipe look whether it lets the water through in your direction. If not, it has to be turned, so count it.',
        'Do that for every bed. Keep the smallest number, and all beds that reach it.',
      ],
      right: 'There is only one way from the tap to each bed, so it is fixed in which direction the water must run through each pipe. Each pipe is therefore either right or wrong, and the walk passes it exactly once. The number for each bed is right, and all beds are compared.',
      use: 'For a small garden, or to check the quicker way.',
      views: { plan: PLAN, turned: { type: 'row', label: 'pipes to turn, for a tap there' } },
      *steps({ pipes }) {
        const { n, split, map } = garden(pipes), turned = Array(n).fill('')
        let fewest = n, best = []
        yield { at: 'begin', say: `Put the tap at each bed once and count the pipes that lead towards it.`, vars: { fewest }, plan: map(), turned: { cells: [...turned] } }
        for (let v = 0; v < n; v++) {
          const { wrong, right } = split(v), count = wrong.length
          turned[v] = count
          const less = count < fewest, same = count === fewest
          if (less) { fewest = count; best = [v] } else if (same) best.push(v)
          yield { at: [...(count ? ['wrong'] : []), ...(less ? ['less'] : same ? ['same'] : [])], say: `Tap at ${v}: ${count === 0 ? 'all pipes are right.' : `${many(count, 'pipe')} ${count === 1 ? 'leads' : 'lead'} towards it.`} ${less ? 'So few were not possible before.' : same ? `As good as ${said(best.slice(0, -1))}.` : `${said(best)} ${best.length === 1 ? 'is' : 'are'} better.`}`, vars: { tap: v, count, fewest }, plan: map({ tone: { now: [v] }, paths: { bad: wrong, good: right } }), turned: { cells: [...turned], tone: { now: [v] } } }
        }
        yield { at: 'end', say: `The smallest number is ${fewest}, at ${best.length === 1 ? 'bed' : 'the beds'} ${said(best)}.`, vars: { fewest }, plan: map({ tone: { good: best } }), turned: { cells: [...turned], tone: { good: best } } }
        return best
      },
      code: {
        python: `
def best_taps(pipes):
    links = [[] for _ in range(len(pipes) + 1)]
    for a, b in pipes:
        links[a].append((b, 0))
        links[b].append((a, 1))
    fewest, best = len(links), []                 #@ begin
    for tap in range(len(links)):
        count, waiting = 0, [(tap, -1)]
        while waiting:
            v, back = waiting.pop()
            for w, wrong in links[v]:
                if w != back:
                    count += wrong                #@ wrong
                    waiting.append((w, v))
        if count < fewest:
            fewest, best = count, [tap]           #@ less
        elif count == fewest:
            best.append(tap)                      #@ same
    return best                                   #@ end
`,
        js: `
function bestTaps(pipes) {
  const links = Array.from({ length: pipes.length + 1 }, () => []);
  for (const [a, b] of pipes) {
    links[a].push([b, 0]);
    links[b].push([a, 1]);
  }
  let fewest = links.length, best = [];           //@ begin
  for (let tap = 0; tap < links.length; tap++) {
    const waiting = [[tap, -1]];
    let count = 0;
    while (waiting.length > 0) {
      const [v, back] = waiting.pop();
      for (const [w, wrong] of links[v]) {
        if (w === back) continue;
        count += wrong;                           //@ wrong
        waiting.push([w, v]);
      }
    }
    if (count < fewest) {
      fewest = count;                             //@ less
      best = [tap];                               //@ less
    } else if (count === fewest) {
      best.push(tap);                             //@ same
    }
  }
  return best;                                    //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] bestTaps(int[][] pipes) {
    int n = pipes.length + 1, fewest = n;         //@ begin
    List<List<int[]>> links = new ArrayList<>();
    for (int i = 0; i < n; i++) links.add(new ArrayList<>());
    for (int[] p : pipes) {
      links.get(p[0]).add(new int[] {p[1], 0});
      links.get(p[1]).add(new int[] {p[0], 1});
    }
    List<Integer> best = new ArrayList<>();
    for (int tap = 0; tap < n; tap++) {
      Deque<int[]> waiting = new ArrayDeque<>();
      waiting.push(new int[] {tap, -1});
      int count = 0;
      while (!waiting.isEmpty()) {
        int[] now = waiting.pop();
        for (int[] next : links.get(now[0])) {
          if (next[0] == now[1]) continue;
          count += next[1];                       //@ wrong
          waiting.push(new int[] {next[0], now[0]});
        }
      }
      if (count < fewest) {
        fewest = count;                           //@ less
        best.clear();                             //@ less
        best.add(tap);                            //@ less
      } else if (count == fewest) {
        best.add(tap);                            //@ same
      }
    }
    return best.stream().mapToInt(v -> v).toArray();         //@ end
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

vector<int> bestTaps(const vector<vector<int>>& pipes) {
  int n = pipes.size() + 1, fewest = n;           //@ begin
  vector<vector<pair<int, int>>> links(n);
  for (const vector<int>& p : pipes) {
    links[p[0]].push_back({p[1], 0});
    links[p[1]].push_back({p[0], 1});
  }
  vector<int> best;
  for (int tap = 0; tap < n; tap++) {
    vector<pair<int, int>> waiting = {{tap, -1}};
    int count = 0;
    while (!waiting.empty()) {
      auto [v, back] = waiting.back();
      waiting.pop_back();
      for (auto [w, wrong] : links[v]) {
        if (w == back) continue;
        count += wrong;                           //@ wrong
        waiting.push_back({w, v});
      }
    }
    if (count < fewest) {
      fewest = count;                             //@ less
      best = {tap};                               //@ less
    } else if (count == fewest) {
      best.push_back(tap);                        //@ same
    }
  }
  return best;                                    //@ end
}
`,
      },
    },
    {
      id: 'move-the-tap',
      name: 'Move the tap along one pipe',
      time: 'O(n)', space: 'O(n)',
      cost: 'One walk sees each pipe from both ends, a second round compares the numbers. 100,000 beds need about 400,000 small steps.',
      idea: [
        'Move the tap from one bed to the one next to it. For every pipe except the one between them the water still comes from the same side. Only this one is now used in the other direction. If it was right before, it is wrong now: one more. If it was wrong, it is right now: one less.',
        'So one walk from bed 0 is enough. Bed 0 itself gets the number 0, and each other bed gets the number of the one before it, plus 1 or minus 1. These numbers do not say how many pipes are wrong, but by how many a bed is worse or better than bed 0. For the comparison that is all you need.',
      ],
      right: 'Cut the pipe between two neighbours, and the garden falls into two parts. A tap at either end feeds the near part in the same way, and the far part through this pipe. So nothing changes but the pipe itself. Every number is the true one less the number for bed 0, the same for all. The smallest stays the smallest.',
      use: 'When something is asked for every node as the root, and moving the root by one line only changes a little. This is called rerooting.',
      views: { plan: { type: 'graph', label: 'below each bed: compared with bed 0', directed: true } },
      *steps({ pipes }) {
        const { n, back, against, order, map } = garden(pipes), more = Array(n).fill(''), sign = (x) => (x > 0 ? `+${x}` : `${x}`)
        more[0] = 0
        const notes = () => more.map((x) => (x === '' ? '' : sign(x)))
        yield { at: 'begin', say: 'Put the tap at bed 0. How many pipes are wrong there does not matter, we only compare. So it gets 0.', vars: {}, plan: map({ tone: { now: [0] }, notes: notes() }) }
        for (const w of order.slice(1)) {
          const v = back[w]
          more[w] = more[v] + (against[w] ? -1 : 1)
          yield { at: 'move', say: `Move the tap from ${v} to ${w}. ${against[w] ? `The pipe runs from ${w} to ${v}, so now it is right: one less.` : `The pipe runs from ${v} to ${w}, so now it is wrong: one more.`}`, vars: { v, w }, plan: map({ tone: { now: [w], pair: [v] }, paths: { [against[w] ? 'good' : 'bad']: [against[w] ? [w, v] : [v, w]] }, notes: notes() }) }
        }
        const least = Math.min(...more), best = range(0, n).filter((v) => more[v] === least)
        yield { at: 'end', say: `The smallest number is ${sign(least)}. ${best.length === 1 ? `Only bed ${best[0]} has it.` : `The beds ${said(best)} have it.`}`, vars: { least }, plan: map({ tone: { good: best }, notes: notes() }) }
        return best
      },
      code: {
        python: `
def best_taps(pipes):
    links = [[] for _ in range(len(pipes) + 1)]
    for a, b in pipes:
        links[a].append((b, 1))
        links[b].append((a, -1))
    more = [0] * len(links)                       #@ begin
    waiting = [(0, -1)]
    for v, back in waiting:
        for w, change in links[v]:
            if w != back:
                more[w] = more[v] + change        #@ move
                waiting.append((w, v))
    least = min(more)                             #@ end
    return [v for v in range(len(more)) if more[v] == least]           #@ end
`,
        js: `
function bestTaps(pipes) {
  const links = Array.from({ length: pipes.length + 1 }, () => []);
  for (const [a, b] of pipes) {
    links[a].push([b, 1]);
    links[b].push([a, -1]);
  }
  const more = links.map(() => 0);                //@ begin
  const waiting = [[0, -1]];
  for (const [v, back] of waiting) {
    for (const [w, change] of links[v]) {
      if (w === back) continue;
      more[w] = more[v] + change;                 //@ move
      waiting.push([w, v]);
    }
  }
  const least = more.reduce((a, b) => Math.min(a, b));       //@ end
  return more.flatMap((m, v) => (m === least ? [v] : []));   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] bestTaps(int[][] pipes) {
    int n = pipes.length + 1, size = 1, least = 0;
    List<List<int[]>> links = new ArrayList<>();
    for (int i = 0; i < n; i++) links.add(new ArrayList<>());
    for (int[] p : pipes) {
      links.get(p[0]).add(new int[] {p[1], 1});
      links.get(p[1]).add(new int[] {p[0], -1});
    }
    int[] more = new int[n];                      //@ begin
    int[] waiting = new int[n], back = new int[n];
    back[0] = -1;
    for (int i = 0; i < size; i++) {
      int v = waiting[i];
      least = Math.min(least, more[v]);
      for (int[] next : links.get(v)) {
        if (next[0] == back[v]) continue;
        more[next[0]] = more[v] + next[1];        //@ move
        back[next[0]] = v;
        waiting[size++] = next[0];
      }
    }
    List<Integer> best = new ArrayList<>();       //@ end
    for (int v = 0; v < n; v++) if (more[v] == least) best.add(v);     //@ end
    return best.stream().mapToInt(v -> v).toArray();         //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <utility>
#include <vector>
using namespace std;

vector<int> bestTaps(const vector<vector<int>>& pipes) {
  int n = pipes.size() + 1;
  vector<vector<pair<int, int>>> links(n);
  for (const vector<int>& p : pipes) {
    links[p[0]].push_back({p[1], 1});
    links[p[1]].push_back({p[0], -1});
  }
  vector<int> more(n);                            //@ begin
  vector<pair<int, int>> waiting = {{0, -1}};
  for (size_t i = 0; i < waiting.size(); i++) {
    auto [v, back] = waiting[i];
    for (auto [w, change] : links[v]) {
      if (w == back) continue;
      more[w] = more[v] + change;                 //@ move
      waiting.push_back({w, v});
    }
  }
  int least = *min_element(more.begin(), more.end());        //@ end
  vector<int> best;
  for (int v = 0; v < n; v++) if (more[v] == least) best.push_back(v); //@ end
  return best;
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Takes every bed into which no pipe leads',
      js: `
function bestTaps(pipes) {
  const into = new Set(pipes.map((p) => p[1]));
  return Array.from({ length: pipes.length + 1 }, (_, i) => i).filter((v) => !into.has(v));
}
`,
    },
    {
      name: 'Takes the bed with the most pipes that lead away',
      js: `
function bestTaps(pipes) {
  const away = Array(pipes.length + 1).fill(0);
  for (const [a] of pipes) away[a]++;
  const most = away.reduce((a, b) => Math.max(a, b));
  return away.flatMap((x, v) => (x === most ? [v] : []));
}
`,
    },
    {
      name: 'Takes the bed from which the water gets farthest',
      js: `
function bestTaps(pipes) {
  const links = Array.from({ length: pipes.length + 1 }, () => []);
  for (const [a, b] of pipes) links[a].push(b);
  const reach = links.map((_, v) => { const waiting = [v]; for (const u of waiting) for (const w of links[u]) waiting.push(w); return waiting.length; });
  const most = reach.reduce((a, b) => Math.max(a, b));
  return reach.flatMap((x, v) => (x === most ? [v] : []));
}
`,
    },
    {
      name: 'Counts one more where it is one less',
      js: `
function bestTaps(pipes) {
  const links = Array.from({ length: pipes.length + 1 }, () => []);
  for (const [a, b] of pipes) { links[a].push([b, -1]); links[b].push([a, 1]); }
  const more = links.map(() => 0), waiting = [[0, -1]];
  for (const [v, back] of waiting) for (const [w, c] of links[v]) if (w !== back) { more[w] = more[v] + c; waiting.push([w, v]); }
  const least = more.reduce((a, b) => Math.min(a, b));
  return more.flatMap((m, v) => (m === least ? [v] : []));
}
`,
    },
    {
      name: 'Returns only the first one',
      js: `
function bestTaps(pipes) {
  const links = Array.from({ length: pipes.length + 1 }, () => []);
  for (const [a, b] of pipes) { links[a].push([b, 1]); links[b].push([a, -1]); }
  const more = links.map(() => 0), waiting = [[0, -1]];
  for (const [v, back] of waiting) for (const [w, c] of links[v]) if (w !== back) { more[w] = more[v] + c; waiting.push([w, v]); }
  return [more.indexOf(more.reduce((a, b) => Math.min(a, b)))];
}
`,
    },
  ],
  mistakes: [
    { title: 'Every beginning is good', text: 'The best beds never have a pipe that leads into them, or moving the tap back along it would save one. But the other way round it does not hold: a bed from which water only runs away can still lie badly for the rest of the garden.', wrong: 'Takes every bed into which no pipe leads', shows: { pipes: [[0, 1], [1, 2], [2, 3], [4, 3]] } },
    { title: 'Mixing up one more and one less', text: 'Say it once in words: the tap moves from a to b, and the pipe lets water through from a to b. Before, this was right. Now the water has to get back to a, and the pipe is wrong. So it is one more.', wrong: 'Counts one more where it is one less', shows: { pipes: [[1, 0]] } },
    { title: 'Stopping at the first best bed', text: 'Several beds can share the smallest number. So first find it, and then go through all beds once more and collect them. In this order the answer is sorted without any further work.', wrong: 'Returns only the first one', shows: { pipes: [[1, 5], [4, 2], [0, 5], [2, 3], [5, 2]] } },
    { title: 'Counting anew after every move', text: 'The number for the next bed is known at once from the one before. Whoever starts a new walk at each bed looks at all pipes again, though only one of them has changed.' },
  ],
  questions: [
    { q: 'How do I get the real number of turned pipes?', a: 'Count once for bed 0, with one walk over the whole garden, and add the number of the bed to it. In the first example bed 0 needs four pipes and bed 5 stands at -2, so bed 5 needs two.' },
    { q: 'Does it matter that I begin at bed 0?', a: 'No. With another beginning all numbers are higher or lower by the same amount, and the smallest ones stay with the same beds.' },
    { q: 'What if turning some pipes costs more than others?', a: 'Then add or take away the cost of the pipe instead of 1. Nothing else changes, because still only this one pipe is used the other way round.' },
    { q: 'Why does it not work like this if the pipes form circles?', a: 'Then the water can reach a bed on several ways, and nobody knows in advance which direction a pipe needs. Moving the tap by one bed may change the best ways everywhere.' },
  ],
  related: ['sum-of-distances-to-all-nodes', 'height-for-every-root', 'how-many-ways-use-each-line'],
}
