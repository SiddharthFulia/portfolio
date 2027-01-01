const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const and = (list) => (list.length < 2 ? `${list[0]}` : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
const towers = (list) => `${list.length === 1 ? 'tower' : 'towers'} ${and(list)}`
const big = (text) => text[0].toUpperCase() + text.slice(1)
const many = (n, one, more = `${one}s`) => `${n} ${n === 1 ? one : more}`
const linksOf = (sees) => { const links = range(0, sees.length + 1).map(() => []); for (const [a, b] of sees) { links[a]?.push(b); links[b]?.push(a) } return links }
// The fire from one tower: the minute in which each tower burns, and from whom it got the sign
function burn(links, first) {
  const minutes = links.map(() => -1), from = links.map(() => -1), order = [first]
  minutes[first] = 0
  for (const v of order) for (const w of links[v]) if (minutes[w] < 0) { minutes[w] = minutes[v] + 1; from[w] = v; order.push(w) }
  return { minutes, from, order, last: order.at(-1) }
}
const wayBack = (from, v) => { const way = [v]; while (from[v] >= 0) way.push(v = from[v]); return way }
const pairsOf = (way) => way.slice(1).map((v, i) => [way[i], v])
// Where the towers stand: the longest chain goes up and down in a zigzag, all others hang outwards from it
function zigzag(links) {
  const rowFrom = (v) => { const { from, last } = burn(links, v); return wayBack(from, last) }
  const row = rowFrom(rowFrom(0)[0]), pos = [], end = [-9, -9]
  row.forEach((v, i) => {
    const side = i % 2, own = []
    let col = 0
    const hang = (x, from, y) => { const next = links[x].filter((w) => w !== from && !row.includes(w)); next.forEach((w) => hang(w, x, y + 1)); const c = next.length ? (pos[next[0]][0] + pos[next.at(-1)][0]) / 2 : col++; pos[x] = [c, side ? y : 1 - y]; own.push(x); return c }
    const c = hang(v, -1, 1), left = Math.max(end[side] + 1 + c, i ? pos[row[i - 1]][0] + 1 : 0)
    for (const x of own) pos[x][0] += left - c
    end[side] = left - c + col - 1
  })
  return pos
}
const hills = (sees) => { const links = linksOf(sees), nodes = range(0, links.length), pos = zigzag(links); return (state = {}) => ({ nodes, pos, edges: sees, ...state }) }

export default {
  rank: 797,
  title: 'Height for every root',
  known: ['tree diameter', 'eccentricity'],
  also: ['height of a tree from every node', 'farthest node from every node', 'maximum distance to any node', 'radius and centre of a tree'],
  level: 'hard',
  sections: ['dp-advanced'],
  tags: ['tree', 'breadth-first search', 'topological order'],
  topics: ['trees', 'graph-traversal'],
  about: 'A tree can be hung up at any of its nodes. Say for each node how high the tree is then: how far the farthest one is.',

  task: [
    'Watchtowers stand on hills. `sees` lists the pairs `[a, b]` of towers that see each other. With n pairs there are n + 1 towers, numbered from 0. The pairs form no circle, and a sign can get from each tower to each other one.',
    'In danger one tower lights its fire. Each tower lights its own fire one minute after it sees one burn, and so it goes on. Return for every tower how many minutes it takes until all towers burn, if the first fire is lit there.',
    'In other words: hang the tree up at this tower. How many lines down is the lowest one?',
  ],
  call: {
    name: 'minutesUntilAllBurn',
    takes: { sees: { type: 'int[][]', label: 'See each other', min: 0, max: 19999, least: 0, upTo: 19999, most: 7 } },
    gives: 'int[]',
    valid({ sees }) {
      const n = sees.length + 1
      if (sees.some((s) => s.length !== 2)) return 'Each entry names two towers that see each other.'
      if (sees.some((s) => s.some((v) => v >= n))) return `With ${many(n - 1, 'pair')} there are only the towers 0 to ${n - 1}.`
      if (burn(linksOf(sees), 0).order.length < n) return 'The pairs form a circle somewhere, or leave out a tower. Exactly one way has to lead from each tower to each other one.'
      return undefined
    },
  },
  examples: [
    { in: { sees: [[5, 0], [1, 6], [0, 3], [4, 5], [6, 2], [1, 5], [7, 2]] }, out: [5, 3, 5, 6, 5, 4, 4, 6], why: 'Light the fire on tower 1: towers 5 and 6 burn after 1 minute, towers 0, 2 and 4 after 2, towers 3 and 7 after 3. So the answer for tower 1 is 3. If tower 3 is the first, its sign needs 6 minutes to tower 7.' },
    { in: { sees: [[3, 1], [0, 3], [2, 0]] }, out: [2, 3, 3, 2], why: 'Four towers in a row: 1, 3, 0, 2. From an outer one the sign has to go along the whole row, 3 minutes. From an inner one it runs both ways at once and needs 2.' },
    { in: { sees: [[3, 0], [3, 1], [3, 2]] }, out: [2, 2, 2, 1], why: 'All see tower 3. If it begins, all burn after 1 minute. From another tower the sign first has to go to tower 3, and that makes 2.' },
  ],
  limits: [
    { is: '0 to 19,999 pairs', so: 'With 20,000 towers, one fire for each of them means looking at 20,000 · 20,000 = 400 million towers.' },
  ],
  hints: [
    'Light the fire on several towers, one after the other, and write down which tower burns last. Do you notice something?',
    'Suppose you know the two towers that are farthest from each other. How far is it from any other tower to each of the two?',
    'The two can be found with fires too. Light any tower. What do you know about the one that burns last?',
  ],
  asks: {
    views: { hills: { type: 'graph', label: 'under each tower: minute it burns' } },
    *steps({ sees }) {
      const draw = hills(sees), links = linksOf(sees), one = burn(links, 1), three = burn(links, 3), upTo = (t) => one.minutes.map((m) => (m <= t ? m : '')), at = (t) => one.minutes.flatMap((m, v) => (m === t ? [v] : [])), before = (t) => one.minutes.flatMap((m, v) => (m < t ? [v] : []))
      yield { say: 'Eight towers. A line joins two that see each other. Suppose the first fire is lit on tower 1, at minute 0.', hills: draw({ notes: upTo(0), tone: { now: [1] } }) }
      yield { say: 'Towers 5 and 6 see tower 1. One minute later they burn too.', hills: draw({ notes: upTo(1), tone: { now: at(1), pair: before(1) } }) }
      yield { say: 'After 2 minutes towers 0, 2 and 4 burn. Tower 7 does not see tower 6, so it has to wait for tower 2.', hills: draw({ notes: upTo(2), tone: { now: at(2), pair: before(2), bad: [7] } }) }
      yield { say: 'After 3 minutes towers 3 and 7 burn, and with them all. So the answer for tower 1 is 3.', hills: draw({ notes: one.minutes, tone: { now: at(3), pair: before(3) } }) }
      yield { say: 'If the first fire is lit on tower 3, the sign has a long way to tower 7. The answer for tower 3 is 6.', hills: draw({ notes: three.minutes, tone: { now: [3], good: [7] }, paths: { good: pairsOf(wayBack(three.from, 7)) } }) }
      yield { say: 'Such a number is wanted for each of the eight towers. For towers 0 to 7 they are 5, 3, 5, 6, 5, 4, 4 and 6.', hills: draw({ notes: links.map((_, v) => Math.max(...burn(links, v).minutes)) }) }
    },
  },
  cases: [
    { name: 'A single tower', in: { sees: [] } },
    { name: 'Two towers', in: { sees: [[1, 0]] } },
    { name: 'Tower 0 in the middle of a row', in: { sees: [[0, 1], [2, 0], [1, 3], [4, 2]] } },
    { name: 'A row of six, two towers in the middle', in: { sees: [[4, 2], [1, 3], [2, 1], [0, 4], [5, 3]] } },
    { name: 'Many towers are equally far out', in: { sees: [[0, 1], [0, 2], [0, 3], [1, 4], [2, 5], [2, 6], [3, 7]] } },
    { name: 'Both long arms begin at tower 1', in: { sees: [[0, 1], [1, 2], [2, 3], [1, 4], [4, 5], [5, 6]] } },
    { name: 'A row of thirty', in: { sees: range(0, 29).map((i) => [i + 1, i]) } },
    { name: 'Everybody has two further out', in: { sees: range(1, 31).map((i) => [(i - 1) >> 1, i]) } },
  ],
  large: [2000, 19999],
  random(r, n) {
    const count = n === undefined ? r.int(0, 7) : n, near = r.chance(0.5), names = r.shuffle(range(0, count + 1))
    return { sees: r.shuffle(r.list(count, (i) => { const pair = [names[r.int(near ? Math.max(0, i - 2) : 0, i)], names[i + 1]]; return r.chance(0.5) ? pair : pair.reverse() })) }
  },
  worst: (n) => ({ sees: range(0, n).map((i) => [i, i + 1]) }),

  approaches: [
    {
      id: 'light-every-tower-once',
      name: 'Light every tower once',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For each of the n towers its sign runs over all n towers. With 20,000 towers that is 400 million times that a fire is lit.',
      idea: [
        'Try it out. Light the first tower, follow its sign until all burn, and note the last minute. Then put all fires out and begin again with the next tower.',
        'The towers that burn stand in the list `burning`, in the order in which they were lit. Go through it. `links` says who sees whom: whoever sees tower `v` and does not burn yet is lit one minute after `v`. `minute` holds for each tower when it was lit, −1 means not yet.',
        'The list grows with the minutes, so its last entry burned last. Its minute is the answer for the tower `first` that began.',
      ],
      right: 'A tower is lit from the neighbour that burns first, and there is only one way between two towers. So its minute is the number of lines from the first tower to it. The largest of these numbers belongs to the last tower.',
      use: 'When you want the answer for one tower or for a few. For all of them it does the same work again and again.',
      views: { hills: { type: 'graph', label: 'under each tower: minute it burns' }, answers: { type: 'row', label: 'answer for each tower' } },
      *steps({ sees }) {
        const draw = hills(sees), links = linksOf(sees), n = links.length, out = links.map(() => ''), lasts = []
        const start = burn(links, 0)
        if (n === 1) { yield { at: ['begin', 'last'], say: 'There is only one tower. As soon as it is lit, all burn: 0 minutes.', hills: draw({ notes: [0] }), answers: { cells: [0], tone: { good: [0] } } }; return [0] }
        yield { at: 'begin', say: 'Wanted is for each tower how long it takes until all burn. Try it out, and begin with tower 0. It burns at minute 0.', vars: { first: 0 }, hills: draw({ notes: links.map((_, v) => (v ? '' : 0)), tone: { now: [0] } }), answers: { cells: [...out], tone: { now: [0] } } }
        const long = Math.max(...start.minutes)
        for (let t = 1; t <= long; t++) {
          const lit = start.minutes.flatMap((m, v) => (m === t ? [v] : []))
          yield { at: 'next', say: `Minute ${t}: ${towers(lit)} ${lit.length === 1 ? 'sees' : 'see'} a burning neighbour and ${lit.length === 1 ? 'burns' : 'burn'} too.${t === long ? ' Now all burn.' : ''}`, vars: { first: 0 }, hills: draw({ notes: start.minutes.map((m) => (m <= t ? m : '')), tone: { now: lit, pair: start.minutes.flatMap((m, v) => (m < t ? [v] : [])) } }) }
        }
        for (let v = 0; v < n; v++) {
          const { minutes, from } = v ? burn(links, v) : start, most = Math.max(...minutes), last = minutes.flatMap((m, w) => (m === most ? [w] : []))
          out[v] = most; lasts.push(last)
          yield { at: v ? ['begin', 'last'] : 'last', say: `${v ? `All fires out, then light tower ${v} first. ` : ''}${big(towers(last))} ${last.length === 1 ? 'was' : 'were'} last, after ${many(most, 'minute')}. That is the answer for tower ${v}.`, vars: { first: v }, hills: draw({ notes: minutes, tone: { now: [v], kept: last }, paths: { now: pairsOf(wayBack(from, last[0])) } }), answers: { cells: [...out], tone: { now: [v] } } }
        }
        const a = burn(links, 0).last, b = burn(links, a).last, two = [Math.min(a, b), Math.max(a, b)], alone = lasts.every((l) => l.length === 1)
        yield { at: 'end', say: alone ? `Look back: whoever began, tower ${two[0]} or tower ${two[1]} was the last to burn. Is that chance? The next ways will show.` : `Look back: whoever began, tower ${two[0]} or tower ${two[1]} was among the last. Is that chance? The next ways will show.`, vars: {}, hills: draw({ notes: links.map(() => ''), tone: { kept: two } }), answers: { cells: [...out], tone: { good: range(0, n) } } }
        return out
      },
      code: {
        python: `
def minutes_until_all_burn(sees):
    n = len(sees) + 1
    links = [[] for _ in range(n)]
    for a, b in sees:
        links[a].append(b)
        links[b].append(a)

    answer = []
    for first in range(n):
        minute = [-1] * n
        minute[first] = 0                     #@ begin
        burning = [first]
        for v in burning:
            for w in links[v]:
                if minute[w] < 0:
                    minute[w] = minute[v] + 1 #@ next
                    burning.append(w)
        answer.append(minute[burning[-1]])    #@ last
    return answer                             #@ end
`,
        js: `
function minutesUntilAllBurn(sees) {
  const n = sees.length + 1, links = Array.from({ length: n }, () => []);
  for (const [a, b] of sees) {
    links[a].push(b);
    links[b].push(a);
  }

  const answer = [], minute = new Int32Array(n), burning = new Int32Array(n);
  for (let first = 0; first < n; first++) {
    let end = 1;
    minute.fill(-1);
    minute[first] = 0;                        //@ begin
    burning[0] = first;
    for (let k = 0; k < end; k++) {
      const v = burning[k];
      for (let j = 0; j < links[v].length; j++) {
        const w = links[v][j];
        if (minute[w] >= 0) continue;
        minute[w] = minute[v] + 1;            //@ next
        burning[end++] = w;
      }
    }
    answer.push(minute[burning[end - 1]]);    //@ last
  }
  return answer;                              //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] minutesUntilAllBurn(int[][] sees) {
    int n = sees.length + 1;
    List<List<Integer>> links = new ArrayList<>();
    for (int i = 0; i < n; i++) links.add(new ArrayList<>());
    for (int[] s : sees) {
      links.get(s[0]).add(s[1]);
      links.get(s[1]).add(s[0]);
    }

    int[] answer = new int[n], minute = new int[n], burning = new int[n];
    for (int first = 0; first < n; first++) {
      int end = 1;
      Arrays.fill(minute, -1);
      minute[first] = 0;                             //@ begin
      burning[0] = first;
      for (int k = 0; k < end; k++) {
        int v = burning[k];
        for (int w : links.get(v)) {
          if (minute[w] >= 0) continue;
          minute[w] = minute[v] + 1;                 //@ next
          burning[end++] = w;
        }
      }
      answer[first] = minute[burning[end - 1]];      //@ last
    }
    return answer;                                   //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> minutesUntilAllBurn(const vector<vector<int>>& sees) {
  int n = sees.size() + 1;
  vector<vector<int>> links(n);
  for (const vector<int>& s : sees) {
    links[s[0]].push_back(s[1]);
    links[s[1]].push_back(s[0]);
  }

  vector<int> answer;
  for (int first = 0; first < n; first++) {
    vector<int> minute(n, -1), burning = {first};
    minute[first] = 0;                               //@ begin
    for (size_t k = 0; k < burning.size(); k++) {
      int v = burning[k];
      for (int w : links[v]) {
        if (minute[w] >= 0) continue;
        minute[w] = minute[v] + 1;                   //@ next
        burning.push_back(w);
      }
    }
    answer.push_back(minute[burning.back()]);        //@ last
  }
  return answer;                                     //@ end
}
`,
      },
    },
    {
      id: 'from-the-middle-outwards',
      name: 'From the middle outwards',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each tower is taken away once and gets its number once. Each line is looked at from both of its ends, about 2n looks together.',
      idea: [
        'Where should the fire be lit, so that all burn soonest? In the middle. To find it, take away all towers on the outside, those that see only one other. Then those that are outside now, and so on, until one or two are `left`.',
        '`near` counts for each tower how many neighbours still stand. The towers of one round are in `layer`, those for the next round in `inner`. At the end `layer` holds the middle. A tower that goes leaves one neighbour behind, nearer to the middle: `towards`.',
        'Lit from the middle, the last towers to burn are always on the outside. So each round takes 1 minute off, and `rounds` is the answer for the middle. If two towers are left, the sign needs 1 more from one to the other.',
        'Now go back out through the list `order`, from the last tower taken away to the first. One line farther out means 1 minute more, always.',
      ],
      right: [
        'From the middle at least two long arms go out, in different directions. A tower outside of the middle stands in one of them at most. The sign for the other arm has to run over the middle, and from there on it takes as long as from the middle itself. So the answer is the way to the middle plus the answer of the middle.',
        'With two towers in the middle, the long arms begin one at each. Seen from the first, the longest way leads over the second, so both have the same answer.',
      ],
      use: 'When the middle itself is wanted too, for example the best place for the first fire. It has the smallest answer of all.',
      views: { hills: { type: 'graph', label: 'under a tower: its answer' }, order: { type: 'row', label: 'taken away, in this order' } },
      *steps({ sees }) {
        const draw = hills(sees), links = linksOf(sees), n = links.length, near = links.map((l) => l.length), towards = links.map(() => -1), gone = [], out = links.map(() => ''), lines = []
        let layer = range(0, n).filter((v) => near[v] <= 1), left = n, rounds = 0
        const look = (tone = {}, paths = {}) => draw({ notes: [...out], tone: { gone: gone.filter((v) => out[v] === '' && !(tone.now ?? []).includes(v)), ...tone }, paths })
        const row = (tone = {}) => ({ cells: range(0, Math.max(1, n - (n > 1 && (n === 2 ? 2 : 0)))).map((i) => gone[i] ?? ''), tone })
        yield { at: 'begin', say: n === 1 ? 'There is only one tower. It is the middle, and nothing has to be taken away.' : 'From the middle a sign reaches everybody soonest. To find the middle, take away the towers on the outside, round by round.', vars: { left, rounds }, hills: look(), order: row() }
        while (left > 2) {
          left -= layer.length; rounds++
          const inner = [], now = [...layer]
          for (const v of layer) { gone.push(v); near[v] = 0; for (const w of links[v]) if (near[w] > 0) { towards[v] = w; lines.push([v, w]); if (--near[w] === 1) inner.push(w) } }
          yield { at: ['round', 'away'], say: `Round ${rounds}: ${towers(now)} ${now.length === 1 ? 'sees' : 'see'} only one tower that still stands. So ${now.length === 1 ? 'it is' : 'they are'} on the outside: take ${now.length === 1 ? 'it' : 'them'} away. ${many(left, 'tower')} ${left === 1 ? 'is' : 'are'} left.`, vars: { left, rounds }, hills: look({ now }), order: row({ now: range(gone.length - now.length, gone.length) }) }
          layer = left === 1 && !inner.length ? [towards[now[0]]] : inner
        }
        const base = rounds + left - 1
        for (const v of layer) out[v] = base
        yield { at: 'middle', say: n === 1 ? 'All burn as soon as this tower is lit. The answer is 0.' : left === 1 ? `Tower ${layer[0]} is the middle. Each round took 1 minute off the longest way from here. ${many(rounds, 'round')}, so the answer for tower ${layer[0]} is ${base}.` : `${big(towers(layer))} are the middle. ${rounds ? `${rounds} ${rounds === 1 ? 'round' : 'rounds'} took off ${many(rounds, 'minute')}, and` : 'Nothing was taken away, but'} from one to the other it is 1 more: ${rounds} + 1 = ${base}.`, vars: { left, rounds }, hills: look({ good: layer }), order: row() }
        for (let k = gone.length - 1; k >= 0; k--) {
          const v = gone[k], w = towards[v]
          out[v] = out[w] + 1
          const why = k === gone.length - 1 ? ` Its sign needs 1 minute to tower ${w}. From there it goes on into another arm, and that takes ${many(out[w], 'minute')}: 1 + ${out[w]} = ${out[v]}.` : ` It is one line farther out than tower ${w}, so 1 minute more: ${out[w]} + 1 = ${out[v]}.`
          yield { at: 'out', say: `Tower ${v} ${k === gone.length - 1 ? 'was taken away last.' : 'is next.'}${why}`, vars: { v, w }, hills: look({ now: [v], good: layer }, { now: [[v, w]] }), order: row({ now: [k] }) }
        }
        if (n > 1) yield { at: 'end', say: `All towers have their answer. The ${left === 1 ? 'smallest one is' : 'two smallest ones are'} in the middle, and it grows by 1 with each line outwards.`, vars: {}, hills: look({ good: range(0, n) }), order: row() }
        return out
      },
      code: {
        python: `
def minutes_until_all_burn(sees):
    n = len(sees) + 1
    links = [[] for _ in range(n)]
    for a, b in sees:
        links[a].append(b)
        links[b].append(a)

    near = [len(ends) for ends in links]
    layer = [v for v in range(n) if near[v] <= 1]   #@ begin
    towards, order = [-1] * n, []
    left, rounds = n, 0
    while left > 2:
        left -= len(layer)
        rounds += 1                           #@ round
        inner = []
        for v in layer:
            order.append(v)                   #@ away
            near[v] = 0
            for w in links[v]:
                if near[w] > 0:
                    towards[v] = w
                    near[w] -= 1
                    if near[w] == 1:
                        inner.append(w)
        layer = inner

    answer = [0] * n
    for v in layer:
        answer[v] = rounds + left - 1         #@ middle
    for v in reversed(order):
        answer[v] = answer[towards[v]] + 1    #@ out
    return answer                             #@ end
`,
        js: `
function minutesUntilAllBurn(sees) {
  const n = sees.length + 1, links = Array.from({ length: n }, () => []);
  for (const [a, b] of sees) {
    links[a].push(b);
    links[b].push(a);
  }

  const near = links.map((list) => list.length);
  let layer = [], left = n, rounds = 0;       //@ begin
  for (let v = 0; v < n; v++) if (near[v] <= 1) layer.push(v);
  const towards = Array(n).fill(-1), order = [];
  while (left > 2) {
    left -= layer.length;
    rounds++;                                 //@ round
    const inner = [];
    for (const v of layer) {
      order.push(v);                          //@ away
      near[v] = 0;
      for (const w of links[v]) {
        if (near[w] === 0) continue;
        towards[v] = w;
        near[w]--;
        if (near[w] === 1) inner.push(w);
      }
    }
    layer = inner;
  }

  const answer = Array(n).fill(0);
  for (const v of layer) answer[v] = rounds + left - 1;   //@ middle
  for (let k = order.length - 1; k >= 0; k--) {
    answer[order[k]] = answer[towards[order[k]]] + 1;     //@ out
  }
  return answer;                              //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] minutesUntilAllBurn(int[][] sees) {
    int n = sees.length + 1;
    List<List<Integer>> links = new ArrayList<>();
    for (int i = 0; i < n; i++) links.add(new ArrayList<>());
    for (int[] s : sees) {
      links.get(s[0]).add(s[1]);
      links.get(s[1]).add(s[0]);
    }

    int[] near = new int[n], towards = new int[n], answer = new int[n];
    List<Integer> layer = new ArrayList<>(), order = new ArrayList<>();
    int left = n, rounds = 0;                        //@ begin
    for (int v = 0; v < n; v++) {
      near[v] = links.get(v).size();
      if (near[v] <= 1) layer.add(v);
    }
    while (left > 2) {
      left -= layer.size();
      rounds++;                                      //@ round
      List<Integer> inner = new ArrayList<>();
      for (int v : layer) {
        order.add(v);                                //@ away
        near[v] = 0;
        for (int w : links.get(v)) {
          if (near[w] == 0) continue;
          towards[v] = w;
          near[w]--;
          if (near[w] == 1) inner.add(w);
        }
      }
      layer = inner;
    }

    for (int v : layer) answer[v] = rounds + left - 1;   //@ middle
    for (int k = order.size() - 1; k >= 0; k--) {
      int v = order.get(k);
      answer[v] = answer[towards[v]] + 1;            //@ out
    }
    return answer;                                   //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> minutesUntilAllBurn(const vector<vector<int>>& sees) {
  int n = sees.size() + 1;
  vector<vector<int>> links(n);
  for (const vector<int>& s : sees) {
    links[s[0]].push_back(s[1]);
    links[s[1]].push_back(s[0]);
  }

  vector<int> near(n), towards(n, -1), layer, order, answer(n);
  int left = n, rounds = 0;                          //@ begin
  for (int v = 0; v < n; v++) {
    near[v] = links[v].size();
    if (near[v] <= 1) layer.push_back(v);
  }
  while (left > 2) {
    left -= layer.size();
    rounds++;                                        //@ round
    vector<int> inner;
    for (int v : layer) {
      order.push_back(v);                            //@ away
      near[v] = 0;
      for (int w : links[v]) {
        if (near[w] == 0) continue;
        towards[v] = w;
        near[w]--;
        if (near[w] == 1) inner.push_back(w);
      }
    }
    layer = inner;
  }

  for (int v : layer) answer[v] = rounds + left - 1;   //@ middle
  for (int k = (int)order.size() - 1; k >= 0; k--) {
    answer[order[k]] = answer[towards[order[k]]] + 1;  //@ out
  }
  return answer;                                     //@ end
}
`,
      },
    },
    {
      id: 'three-fires',
      name: 'Three fires are enough',
      time: 'O(n)', space: 'O(n)',
      cost: 'Three times the sign runs over all towers, then one comparison for each tower. With 20,000 towers that is about 80,000 small steps in place of 400 million.',
      idea: [
        'If you light many towers one after the other, you notice something odd. One of the same two towers is always among the last to burn, whoever began. These two, `a` and `b`, are the ends of a longest chain: no two towers are farther apart.',
        'You find them with fires too. Light any tower, say tower 0: the one that burns last is an end `a`, for nobody is farther from the middle. Then light `a`: the one that burns last now is the other end `b`. At last light `b`.',
        'A sign needs the same time there and back. So the fire from `a` tells you for each tower how many minutes it is away from `a`: that is the list `from_a`. The fire from `b` gives `from_b`. The larger one of the two numbers is the answer for this tower.',
        'The helper `burn` lights one tower. It returns the minute of each tower and who was last. As before, `burning` lists the towers in the order in which they are lit.',
      ],
      right: [
        'Look at the middle of the longest chain. Its ends `a` and `b` are equally far from there, or nearly, if two towers share the middle. Nobody is farther out than they are, otherwise there would be a longer chain.',
        'Now stand on any tower. The ends lie on different sides of the middle, so to one of them your way leads over the middle. From there on nobody is farther away than this end. So nobody at all is farther from you.',
        'The same holds for the very first fire. Its last tower lies beyond the middle, as far out as an end can be. So it is an end of a longest chain itself.',
      ],
      use: 'When you want the farthest tower from everywhere with little code. It also works when the lines take different times, as long as none is negative.',
      views: { hills: { type: 'graph', label: 'under each tower: minutes' }, table: { type: 'grid', label: 'minutes from each of the two ends' } },
      *steps({ sees }) {
        const draw = hills(sees), links = linksOf(sees), n = links.length, blank = links.map(() => ''), out = [...blank]
        const zero = burn(links, 0), a = zero.last, A = burn(links, a), b = A.last, B = burn(links, b)
        const table = (x, y, rest = {}) => ({ rows: [x, y], left: ['a', 'b'], top: range(0, n), ...rest })
        if (n === 1) { yield { at: ['first', 'end'], say: 'There is only one tower. It is both ends at once, and all burn after 0 minutes.', hills: draw({ notes: [0] }), table: { rows: [[0], [0]], left: ['a', 'b'], top: [0] } }; return [0] }
        const late = (m) => m.filter((x) => x === Math.max(...m)).length > 1
        yield { at: 'first', say: `Light any tower, for example tower 0. The numbers say in which minute each tower burns. Tower ${a} is ${late(zero.minutes) ? 'among the last' : 'the last'}, after ${many(zero.minutes[a], 'minute')}.`, vars: { a }, hills: draw({ notes: zero.minutes, tone: { now: [0], kept: [a] }, paths: { now: pairsOf(wayBack(zero.from, a)) } }), table: table(blank, blank) }
        yield { at: 'second', say: `So tower ${a} is an end of the longest chain, call it a. Light it now. Tower ${b} is ${late(A.minutes) ? 'among the last' : 'the last'}, after ${many(A.minutes[b], 'minute')}. That is the other end, b.`, vars: { a, b }, hills: draw({ notes: A.minutes, tone: { now: [a], kept: [b] }, paths: { now: pairsOf(wayBack(A.from, b)) } }), table: table(A.minutes, blank, { tone: { now: range(0, n).map((c) => [0, c]) } }) }
        yield { at: 'third', say: `Light the end b, tower ${b}. Now you know for each tower how far it is from both ends.`, vars: { a, b }, hills: draw({ notes: B.minutes, tone: { now: [b] } }), table: table(A.minutes, B.minutes, { tone: { now: range(0, n).map((c) => [1, c]) } }) }
        for (let v = 0; v < n; v++) {
          const x = A.minutes[v], y = B.minutes[v], far = x >= y ? a : b, way = wayBack((far === a ? A : B).from, v)
          out[v] = Math.max(x, y)
          const say = v === a || v === b ? `Tower ${v} is an end itself. It is ${many(out[v], 'minute')} from the other end, tower ${v === a ? b : a}. That is its answer.` : x === y ? `Tower ${v} is ${many(x, 'minute')} from both ends. So it does not matter which number you take: ${x}.` : `Tower ${v} burns ${many(x, 'minute')} after tower ${a}, and ${many(y, 'minute')} after tower ${b}. ${v === 0 ? 'Back it takes just as long. ' : ''}The larger number counts: ${out[v]}.`
          yield { at: 'larger', say, vars: { a, b, v }, hills: draw({ notes: out, tone: { kept: [a, b].filter((e) => e !== v), now: [v] }, paths: { now: pairsOf(way) } }), table: table(A.minutes, B.minutes, { tone: { good: [[far === a ? 0 : 1, v]] } }) }
        }
        yield { at: 'end', say: `Three fires were enough for all ${n} answers, because nobody is ever farther away than the farther one of the two ends.`, vars: { a, b }, hills: draw({ notes: out, tone: { kept: [a, b] } }), table: table(A.minutes, B.minutes, { tone: { good: range(0, n).map((c) => [A.minutes[c] >= B.minutes[c] ? 0 : 1, c]) } }) }
        return out
      },
      code: {
        python: `
def minutes_until_all_burn(sees):
    n = len(sees) + 1
    links = [[] for _ in range(n)]
    for a, b in sees:
        links[a].append(b)
        links[b].append(a)

    def burn(first):
        minute = [-1] * n
        minute[first] = 0
        burning = [first]
        for v in burning:
            for w in links[v]:
                if minute[w] < 0:
                    minute[w] = minute[v] + 1
                    burning.append(w)
        return minute, burning[-1]

    _, a = burn(0)                            #@ first
    from_a, b = burn(a)                       #@ second
    from_b, _ = burn(b)                       #@ third
    answer = []
    for v in range(n):
        answer.append(max(from_a[v], from_b[v]))   #@ larger
    return answer                             #@ end
`,
        js: `
function minutesUntilAllBurn(sees) {
  const n = sees.length + 1, links = Array.from({ length: n }, () => []);
  for (const [a, b] of sees) {
    links[a].push(b);
    links[b].push(a);
  }

  function burn(first) {
    const minute = Array(n).fill(-1), burning = [first];
    minute[first] = 0;
    for (let k = 0; k < burning.length; k++) {
      const v = burning[k];
      for (const w of links[v]) {
        if (minute[w] >= 0) continue;
        minute[w] = minute[v] + 1;
        burning.push(w);
      }
    }
    return { minute, last: burning[burning.length - 1] };
  }

  const a = burn(0).last;                     //@ first
  const { minute: fromA, last: b } = burn(a); //@ second
  const fromB = burn(b).minute, answer = [];  //@ third
  for (let v = 0; v < n; v++) {
    answer.push(Math.max(fromA[v], fromB[v]));   //@ larger
  }
  return answer;                              //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] minutesUntilAllBurn(int[][] sees) {
    int n = sees.length + 1;
    List<List<Integer>> links = new ArrayList<>();
    for (int i = 0; i < n; i++) links.add(new ArrayList<>());
    for (int[] s : sees) {
      links.get(s[0]).add(s[1]);
      links.get(s[1]).add(s[0]);
    }

    int[] fromA = new int[n], fromB = new int[n], answer = new int[n];
    int a = burn(links, 0, new int[n]);              //@ first
    int b = burn(links, a, fromA);                   //@ second
    burn(links, b, fromB);                           //@ third
    for (int v = 0; v < n; v++) {
      answer[v] = Math.max(fromA[v], fromB[v]);      //@ larger
    }
    return answer;                                   //@ end
  }

  // Fills in the minute of each tower and returns the last one
  static int burn(List<List<Integer>> links, int first, int[] minute) {
    int[] burning = new int[minute.length];
    int end = 1;
    Arrays.fill(minute, -1);
    minute[first] = 0;
    burning[0] = first;
    for (int k = 0; k < end; k++) {
      int v = burning[k];
      for (int w : links.get(v)) {
        if (minute[w] >= 0) continue;
        minute[w] = minute[v] + 1;
        burning[end++] = w;
      }
    }
    return burning[end - 1];
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

// Fills in the minute of each tower and returns the last one
int burn(const vector<vector<int>>& links, int first, vector<int>& minute) {
  minute.assign(links.size(), -1);
  minute[first] = 0;
  vector<int> burning = {first};
  for (size_t k = 0; k < burning.size(); k++) {
    int v = burning[k];
    for (int w : links[v]) {
      if (minute[w] >= 0) continue;
      minute[w] = minute[v] + 1;
      burning.push_back(w);
    }
  }
  return burning.back();
}

vector<int> minutesUntilAllBurn(const vector<vector<int>>& sees) {
  int n = sees.size() + 1;
  vector<vector<int>> links(n);
  for (const vector<int>& s : sees) {
    links[s[0]].push_back(s[1]);
    links[s[1]].push_back(s[0]);
  }

  vector<int> fromA, fromB, answer;
  int a = burn(links, 0, fromA);                     //@ first
  int b = burn(links, a, fromA);                     //@ second
  burn(links, b, fromB);                             //@ third
  for (int v = 0; v < n; v++) {
    answer.push_back(max(fromA[v], fromB[v]));       //@ larger
  }
  return answer;                                     //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes tower 0 for one of the two ends',
      js: `
function minutesUntilAllBurn(sees) {
  const n = sees.length + 1, links = Array.from({ length: n }, () => []);
  for (const [a, b] of sees) { links[a].push(b); links[b].push(a); }
  const burn = (s) => { const m = Array(n).fill(-1), q = [s]; m[s] = 0; for (const v of q) for (const w of links[v]) if (m[w] < 0) { m[w] = m[v] + 1; q.push(w); } return [m, q[q.length - 1]]; };
  const [near, end] = burn(0), [far] = burn(end);
  return near.map((x, v) => Math.max(x, far[v]));
}
`,
    },
    {
      name: 'Looks only away from tower 0, never back',
      js: `
function minutesUntilAllBurn(sees) {
  const n = sees.length + 1, links = Array.from({ length: n }, () => []);
  for (const [a, b] of sees) { links[a].push(b); links[b].push(a); }
  const from = Array(n).fill(-1), order = [0], below = Array(n).fill(0);
  for (const v of order) for (const w of links[v]) if (w !== from[v]) { from[w] = v; order.push(w); }
  for (let k = n - 1; k > 0; k--) { const v = order[k]; below[from[v]] = Math.max(below[from[v]], below[v] + 1); }
  return below;
}
`,
    },
    {
      name: 'Hears its own longest way back from the neighbour',
      js: `
function minutesUntilAllBurn(sees) {
  const n = sees.length + 1, links = Array.from({ length: n }, () => []);
  for (const [a, b] of sees) { links[a].push(b); links[b].push(a); }
  const from = Array(n).fill(-1), order = [0], best = Array(n).fill(0);
  for (const v of order) for (const w of links[v]) if (w !== from[v]) { from[w] = v; order.push(w); }
  for (let k = n - 1; k > 0; k--) { const v = order[k]; best[from[v]] = Math.max(best[from[v]], best[v] + 1); }
  for (const v of order) if (v) best[v] = Math.max(best[v], best[from[v]] + 1);
  return best;
}
`,
    },
    {
      name: 'Forgets a minute when two towers are left in the middle',
      js: `
function minutesUntilAllBurn(sees) {
  const n = sees.length + 1, links = Array.from({ length: n }, () => []);
  for (const [a, b] of sees) { links[a].push(b); links[b].push(a); }
  const near = links.map((l) => l.length), towards = [], order = [];
  let layer = near.flatMap((x, v) => (x <= 1 ? [v] : [])), left = n, rounds = 0;
  while (left > 2) {
    left -= layer.length; rounds++;
    const inner = [];
    for (const v of layer) { order.push(v); near[v] = 0; for (const w of links[v]) if (near[w] > 0) { towards[v] = w; if (--near[w] === 1) inner.push(w); } }
    layer = inner;
  }
  const answer = Array(n).fill(rounds);
  for (const v of order.reverse()) answer[v] = answer[towards[v]] + 1;
  return answer;
}
`,
    },
  ],
  mistakes: [
    { title: 'Believing that any first tower is an end', text: 'The first fire only serves to find an end. The tower where you lit it may stand right in the middle. You need two more fires: one on the tower that burned last, and one on the tower that burns last then.', wrong: 'Takes tower 0 for one of the two ends', shows: { sees: [[1, 0], [0, 2]] } },
    { title: 'Looking only in one direction', text: 'If you walk outwards from tower 0 and count what lies behind each tower, you miss everything on the side of tower 0. The farthest tower may be there.', wrong: 'Looks only away from tower 0, never back', shows: { sees: [[0, 1], [1, 2]] } },
    { title: 'Passing the largest number on as it is', text: 'You can also give each tower the answer of its neighbour plus 1. But the longest way of tower 0 may begin with tower 1. Then tower 1 counts a way that goes to tower 0 and straight back.', wrong: 'Hears its own longest way back from the neighbour', shows: { sees: [[0, 1]] } },
    { title: 'Expecting a single middle', text: 'A longest chain with an odd number of lines has two towers in its middle. Each of them needs one more minute, to reach the other one.', wrong: 'Forgets a minute when two towers are left in the middle', shows: { sees: [[0, 1], [1, 2], [2, 3]] } },
  ],
  questions: [
    { q: 'Do these numbers have names?', a: 'Yes. The answer for one node is its eccentricity: the distance to the farthest node. The largest of all is the diameter of the tree, the smallest one its radius.' },
    { q: 'How do the largest and the smallest answer go together?', a: 'The smallest is always half of the largest, rounded up. In the first example the longest chain has 6 lines, and from its middle the sign needs 3 minutes. With 5 lines it would need 3 as well, because the middle falls on a line.' },
    { q: 'How much do the answers of two neighbours differ?', a: 'By exactly 1, always. The one exception is the pair in the middle, if there are two towers in the middle: they have the same answer.' },
    { q: 'What if several towers burn last at the same time?', a: 'Take any of them as `a`. Each one is an end of a longest chain, and all these chains go through the same middle. So the answers come out the same.' },
    { q: 'Can a node get its answer from its neighbour?', a: 'Not from the neighbour’s answer alone. The neighbour’s longest way may lead over the very node that asks. So each node would have to keep its longest arm and its second longest. The three fires spare you that.' },
    { q: 'What changes if some lines take longer than others?', a: 'The three fires still work: add the minutes of each line in place of 1, and look for the largest number, because the last in the list need not be the latest any more. Taking away layer by layer does not work then.' },
  ],
  related: ['longest-way-while-the-tree-grows', 'longest-way-in-a-tree-with-lengths', 'sum-of-distances-to-all-nodes', 'roots-for-the-lowest-tree', 'balance-point-of-a-tree'],
}
