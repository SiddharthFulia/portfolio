const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const END = ['smaller', 'larger']

/** The box for the pictures: every train as a list that begins at its smaller end. */
function boxOf(n) {
  const trains = range(0, n).map((w) => [w])
  const of = (w) => trains.find((t) => t.includes(w))
  return {
    trains, of,
    /** What a move means: the two trains, the ends that are held, and those that stay free. */
    plan([a, x, b, y]) {
      const s = of(a), t = of(b)
      if (s === t) return null
      const [p, q] = [x ? s[s.length - 1] : s[0], y ? t[t.length - 1] : t[0]]
      return { s, t, p, q, freeP: x ? s[0] : s[s.length - 1], freeQ: y ? t[0] : t[t.length - 1] }
    },
    join([a, x, b, y]) {
      const s = of(a), t = of(b), row = [...(x ? s : [...s].reverse()), ...(y ? [...t].reverse() : t)]
      if (row[0] > row[row.length - 1]) row.reverse()
      trains.splice(trains.indexOf(s), 1, row)
      trains.splice(trains.indexOf(t), 1)
      return row
    },
    best() { return trains.reduce((best, t) => (t.length > best.length || (t.length === best.length && t[0] < best[0]) ? t : best)) },
    draw(tone = {}) { return { rows: trains.map((t) => [...t]), tone: Object.fromEntries(Object.entries(tone).map(([name, list]) => [name, list.map((w) => [trains.indexOf(of(w)), of(w).indexOf(w)])])) } },
  }
}
const TRAINS = { type: 'grid', look: 'table', label: 'the trains, each from its smaller end' }
const said = (t) => (t.length === 1 ? `wagon ${t[0]}` : `the train ${t.join(' ')}`)
const big = (text) => text[0].toUpperCase() + text.slice(1)

/** A right answer as a text, and the wrong ones are this text with one place changed. */
const NOTES = `
function longestTrain(n, moves) {
  const parent = Array.from({ length: n }, (_, w) => w), size = Array(n).fill(1), low = [...parent], high = [...parent];
  const near = Array(n).fill(-1), other = Array(n).fill(-1);
  const top = (w) => { while (parent[w] !== w) { parent[w] = parent[parent[w]]; w = parent[w]; } return w; };
  const note = (w, v) => { if (near[w] === -1) near[w] = v; else other[w] = v; };
  for (const [a, x, b, y] of moves) {
    let p = top(a), q = top(b);
    if (p === q) continue;
    const endA = x ? high[p] : low[p], freeA = x ? low[p] : high[p];
    const endB = y ? high[q] : low[q], freeB = y ? low[q] : high[q];
    note(endA, endB);
    note(endB, endA);
    const lowest = Math.min(low[p], low[q]), highest = Math.max(high[p], high[q]);
    if (size[p] < size[q]) [p, q] = [q, p];
    parent[q] = p; size[p] += size[q];
    low[p] = Math.min(freeA, freeB); high[p] = Math.max(freeA, freeB);
  }
  let best = top(0);
  for (let w = 0; w < n; w++) {
    if (parent[w] === w && (size[w] > size[best] || (size[w] === size[best] && low[w] < low[best]))) best = w;
  }
  const train = [];
  let before = -1, at = low[best];
  while (at !== -1 && train.length < n) {
    train.push(at);
    const after = near[at] !== before ? near[at] : other[at];
    before = at;
    at = after;
  }
  return train;
}
`
const but = (...changes) => changes.reduce((text, [old, now]) => text.split(old).join(now), NOTES)

export default {
  rank: 9026,
  title: 'Trains that join at either end',
  known: ['union-find', 'doubly linked list without directions'],
  also: ['join linked lists at either end without reversing', 'concatenate lists head to head', 'symmetric linked list'],
  level: 'hard',
  sections: ['graph-search', 'design'],
  parts: { 'linked-lists': 'lists-inside-structures', 'graph-search': 'union-find' },
  tags: ['linked list', 'union-find'],
  topics: ['linked-lists', 'dsu'],
  about: 'Wooden trains with a magnet at both ends are put together, also front to front. Read the longest one without ever turning a train.',

  task: [
    'A box holds `n` wooden wagons with the numbers 0 to `n - 1`. Each has a magnet at both ends, so any end of a train sticks to any end of another one. At first every wagon is a train of its own.',
    '`moves` tells in which order they are put together. `[a, x, b, y]` joins the train that holds wagon `a` with the train that holds wagon `b`. With `x = 0` the train of `a` is held at the end with the smaller number, with `x = 1` at the end with the larger number. `y` says the same for the train of `b`. If both wagons are in one train already, nothing happens.',
    'Return the longest train at the end, wagon by wagon, beginning at the end with the smaller number. If several are equally long, return the one that begins with the smallest number.',
  ],
  call: {
    name: 'longestTrain',
    takes: {
      n: { type: 'int', label: 'Wagons', min: 1, max: 200000, most: 8 },
      moves: { type: 'int[][]', label: 'Moves (a, x, b, y)', min: 0, max: 199999, least: 0, upTo: 200000, most: 10 },
    },
    gives: 'int[]',
    valid({ n, moves }) {
      if (moves.some((m) => m.length !== 4)) return 'Each move needs four numbers, such as [3, 0, 5, 1].'
      if (moves.some(([, x, , y]) => x > 1 || y > 1)) return 'The second and the fourth number of a move are 0 or 1.'
      const far = moves.flatMap(([a, , b]) => [a, b]).find((w) => w >= n)
      if (far !== undefined) return `There is no wagon ${far}. With ${n} wagons the last one is ${n - 1}.`
    },
  },
  examples: [
    { in: { n: 7, moves: [[3, 0, 5, 0], [1, 0, 6, 0], [5, 1, 6, 1], [0, 0, 4, 1], [5, 0, 2, 0], [6, 1, 1, 0]] }, out: [2, 1, 6, 5, 3], why: 'First come 3 5 and 1 6. Both are held at the larger end, which gives 1 6 5 3. Then 0 and 4 join. In the fifth move wagon 5 is in the middle of its train, and the smaller end of that train is 1, so 2 sticks there. The last move names two wagons of one train.' },
    { in: { n: 5, moves: [[4, 0, 1, 0], [3, 1, 0, 0]] }, out: [0, 3], why: 'Two trains have two wagons, 1 4 and 0 3. The second one begins with the smaller number.' },
    { in: { n: 3, moves: [] }, out: [0], why: 'Nothing is put together, so each train has one wagon.' },
  ],
  limits: [
    { is: '1 to 200,000 wagons', so: 'A train that grows by one wagon at a time and is copied or turned each time costs 20 billion steps.' },
    { is: '0 to 200,000 moves', so: 'A move names any wagon of a train, and its ends can be far away. So they have to be found quickly too.' },
  ],
  hints: [
    'If two trains meet with the same kind of end, one of them runs backwards afterwards. What in your notes about a wagon becomes wrong by that?',
    'Write down for each wagon only which wagons it touches, at most two, and not which one is in front. Can you still walk along a train from one end to the other?',
    'For a move you need the two ends of a train from any of its wagons. Keep them in one place for the whole train, and think of a structure that leads from each member of a group to this place.',
  ],
  asks: {
    views: { trains: TRAINS },
    *steps({ n, moves }) {
      const box = boxOf(n)
      yield { say: `${n} wagons, and each one is a train of its own.`, trains: box.draw() }
      for (const move of moves) {
        const [a, x, b, y] = move, plan = box.plan(move)
        if (!plan) { yield { say: `${a} and ${b} are in one train already. Nothing happens.`, trains: box.draw({ bad: [a, b] }) }; continue }
        const one = (w, side, t, end) => (t.length === 1 ? `wagon ${w}` : `the ${END[side]} end of the train with ${w}, that is ${end}`)
        box.join(move)
        yield { say: `${big(one(a, x, plan.s, plan.p))}, meets ${one(b, y, plan.t, plan.q)}.`.replace(/^(Wagon \d+),/, '$1'), trains: box.draw({ now: [plan.p, plan.q] }) }
      }
      const best = box.best()
      yield { say: `The longest train has ${best.length} ${best.length === 1 ? 'wagon' : 'wagons'}. Return it from its smaller end, ${best[0]}.`, trains: box.draw({ good: best }) }
    },
  },
  hidden: [
    { name: 'One wagon', in: { n: 1, moves: [] }, breaks: 'Asking for a neighbour that does not exist. The only wagon is the longest train.' },
    { name: 'Two wagons', in: { n: 2, moves: [[1, 0, 0, 1]] }, breaks: 'Returning the train from the wagon that was named first. It has to begin with the smaller end, 0.', catches: ['Keeps front and back instead of smaller and larger'] },
    { name: 'The same two again', in: { n: 3, moves: [[1, 0, 2, 0], [1, 0, 2, 1], [2, 1, 2, 1]] }, breaks: 'Joining a train with itself. That makes a ring without an end, or a train that seems twice as long.', catches: ['Joins a train with itself'] },
    { name: 'Front to front', in: { n: 4, moves: [[0, 0, 2, 0], [1, 0, 3, 0], [2, 0, 3, 0]] }, breaks: 'Hanging one train behind the other without looking at the ends. 0 and 1 meet, so the train is 2 0 1 3.', catches: ['Always puts the larger end to the smaller end'] },
    { name: 'A wagon from the middle', in: { n: 5, moves: [[2, 0, 3, 0], [3, 1, 4, 0], [0, 0, 3, 1]] }, breaks: 'Sticking to the wagon that was named. 3 is in the middle, and the larger end of its train is 4.', catches: ['Joins the wagons that are named'] },
    { name: 'The smallest number is not an end', in: { n: 4, moves: [[0, 0, 3, 0], [0, 0, 2, 0], [1, 0, 0, 0]] }, breaks: 'Keeping the smallest number of the train and not that of its ends. In 2 0 3 the smaller end is 2.', catches: ['Takes the smallest number of the train for its end'] },
    { name: 'Back to front after a turn', in: { n: 5, moves: [[3, 0, 4, 0], [1, 0, 2, 0], [3, 0, 2, 1], [0, 0, 3, 0]] }, breaks: 'Walking always to the neighbour that was noted last. In one half of this train that leads back again.', catches: ['Walks to the neighbour noted last'] },
    { name: 'Three trains of two', in: { n: 6, moves: [[5, 0, 1, 0], [4, 0, 0, 0], [3, 0, 2, 0]] }, breaks: 'Taking the last of several longest trains, or the one that was finished first. The one with the 0 is asked for.', catches: ['Takes the last of several longest trains', 'Keeps front and back instead of smaller and larger'] },
    { name: 'Largest size, turned at every move', size: 200000, make: 'worst', breaks: 'Copying the long train for each new wagon. And every move takes the other end of it, so it would have to be turned each time.', catches: ['join-the-copies', 'Takes the smallest number of the train for its end'] },
    { name: 'Largest size, halves that meet', size: 200000, make(r, n) {
      const moves = []
      for (let k = 1; k < n; k *= 2) for (let i = 0; i + k < n; i += 2 * k) moves.push([i + r.int(0, k - 1), r.int(0, 1), i + k + r.int(0, Math.min(k, n - i - k) - 1), r.int(0, 1)])
      return { n, moves }
    }, breaks: 'Any end that is mixed up, in 17 rounds in which trains of the same length meet with any of their ends.', catches: ['Joins the wagons that are named', 'Walks to the neighbour noted last'] },
    { name: 'Largest size, only pairs', size: 200000, make(r, n) {
      const order = r.shuffle(range(0, n))
      return { n, moves: range(0, n >> 1).map((i) => [order[2 * i], r.int(0, 1), order[2 * i + 1], r.int(0, 1)]) }
    }, want: ({ moves }) => moves.map(([a, , b]) => [a, b]).find((pair) => pair.includes(0))?.sort((a, b) => a - b), breaks: 'A tie that is decided by the order in which the trains came about. 100,000 trains have two wagons.', catches: ['Takes the last of several longest trains'] },
    { name: 'Largest size, two long rows of names', size: 200000, make(r, n) {
      const h = Math.floor(n * 0.33)
      return { n, moves: [...range(0, h).map((i) => [i, 1, i + 1, 0]), ...range(0, h).map((i) => [h + 2 + i, 0, h + 1 + i, 1]), ...range(2 * h, n).map(() => [0, 1, h + 1, 0])] }
    }, want: ({ moves }) => range(0, 2 * moves[moves.length - 1][2]), breaks: 'Going from name to name up to the top without ever shortening the way. It gets 66,000 names long, whichever top is hung below the other, and 68,000 moves walk along it.', catches: ['join-the-copies'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Searching the ends of a train by walking, or copying it. Soon most wagons are in one single train, and half of the moves name two wagons of the same one.', catches: ['join-the-copies', 'Joins a train with itself'] },
  ],
  random(r, n = r.int(1, 8)) {
    const m = n > 8 ? n : r.int(0, n + 2)
    return { n, moves: r.list(m, () => [r.int(0, n - 1), r.int(0, 1), r.int(0, n - 1), r.int(0, 1)]) }
  },
  worst: (n) => ({ n, moves: range(1, n).map((w) => [w, 0, w - 1, 0]) }),

  approaches: [
    {
      id: 'join-the-copies',
      name: 'Turn and copy whole trains',
      time: 'O(n²)', space: 'O(n)',
      cost: 'A move costs as much as the trains are long. If a train of 200,000 wagons grows by one wagon at a time, that is 20 billion wagons to copy.',
      idea: [
        'Keep each train as an array that begins at its smaller end, and for each wagon the number of its train. Then `x = 0` means the front and `x = 1` the back.',
        'The held ends have to meet in the middle. So turn the first train if it is held at the front, turn the second one if it is held at the back, and copy the second behind the first. If the new train begins with its larger end, turn it once more.',
      ],
      right: 'After the turning the held end of the first train is its last wagon, and that of the second one its first. So they stand side by side in the joined array, and all other neighbours stay neighbours. The last turn brings the array into the form that the next move counts on.',
      use: 'For a few thousand wagons, and to check the faster ways.',
      views: { trains: TRAINS },
      *steps({ n, moves }) {
        const box = boxOf(n)
        yield { at: 'begin', say: 'Each train is an array, and it begins at its smaller end. At first all of them have one wagon.', trains: box.draw() }
        for (const move of moves) {
          const [a, x, b, y] = move, plan = box.plan(move)
          if (!plan) { yield { at: 'same', say: `${a} and ${b} are in one train already. Go on.`, trains: box.draw({ bad: [a, b] }) }; continue }
          const { s, t, p, q } = plan, turned = [...(x ? [] : s.length > 1 ? [said(s)] : []), ...(y && t.length > 1 ? [said(t)] : [])]
          if (s.length + t.length > 2) yield { at: ['take', ...(x ? [] : ['first']), ...(y ? ['second'] : [])], say: `Hold ${said(s)} at ${p} and ${said(t)} at ${q}. ${turned.length ? `${big(turned.join(' and '))} has to be turned, so that ${p} and ${q} meet.` : 'Nothing has to be turned before they meet.'}`, trains: box.draw({ now: [p, q], pair: [...s, ...t].filter((w) => w !== p && w !== q) }) }
          const first = plan.freeP, row = box.join(move)
          yield { at: [...(s.length + t.length > 2 ? [] : ['take', ...(x ? [] : ['first']), ...(y ? ['second'] : [])]), 'copy', ...(row[0] === first ? [] : ['last'])], say: `Copy them into one array${row[0] === first ? '' : ` and turn it, because ${row[0]} is smaller than ${first}`}: ${row.join(' ')}.`, trains: box.draw({ now: [p, q], pair: row.filter((w) => w !== p && w !== q) }) }
        }
        const best = box.best()
        yield { at: ['pick', 'end'], say: `Take the longest array. It has ${best.length} ${best.length === 1 ? 'wagon' : 'wagons'} and begins at the smaller end already.`, trains: box.draw({ good: best }) }
        return best
      },
      code: {
        python: `
def longest_train(n, moves):
    trains = [[w] for w in range(n)]            #@ begin
    of = list(range(n))                         #@ begin
    for a, x, b, y in moves:
        p, q = of[a], of[b]
        if p == q:
            continue                            #@ same
        first, second = trains[p], trains[q]    #@ take
        if x == 0:
            first.reverse()                     #@ first
        if y == 1:
            second.reverse()                    #@ second
        for w in second:
            of[w] = p                           #@ copy
        first = first + second                  #@ copy
        if first[0] > first[-1]:
            first.reverse()                     #@ last
        trains[p], trains[q] = first, []        #@ copy
    best = []
    for train in trains:
        same = train and len(train) == len(best)
        if len(train) > len(best) or same and train[0] < best[0]:
            best = train                        #@ pick
    return best                                 #@ end
`,
        js: `
function longestTrain(n, moves) {
  const trains = Array.from({ length: n }, (_, w) => [w]);   //@ begin
  const of = Array.from({ length: n }, (_, w) => w);         //@ begin
  for (const [a, x, b, y] of moves) {
    const p = of[a], q = of[b];
    if (p === q) continue;                      //@ same
    let first = trains[p], second = trains[q];  //@ take
    if (x === 0) first.reverse();               //@ first
    if (y === 1) second.reverse();              //@ second
    for (const w of second) of[w] = p;          //@ copy
    first = first.concat(second);               //@ copy
    if (first[0] > first[first.length - 1]) first.reverse();   //@ last
    trains[p] = first;                          //@ copy
    trains[q] = [];                             //@ copy
  }
  let best = [];
  for (const train of trains) {
    const same = train.length > 0 && train.length === best.length;
    if (train.length > best.length || (same && train[0] < best[0])) {
      best = train;                             //@ pick
    }
  }
  return best;                                  //@ end
}
`,
        java: `
class Solution {
  static void reverse(int[] row) {
    for (int i = 0, j = row.length - 1; i < j; i++, j--) {
      int w = row[i];
      row[i] = row[j];
      row[j] = w;
    }
  }

  static int[] longestTrain(int n, int[][] moves) {
    int[][] trains = new int[n][];
    int[] of = new int[n];
    for (int w = 0; w < n; w++) {
      trains[w] = new int[] { w };              //@ begin
      of[w] = w;                                //@ begin
    }
    for (int[] move : moves) {
      int p = of[move[0]], q = of[move[2]];
      if (p == q) continue;                     //@ same
      int[] first = trains[p], second = trains[q];   //@ take
      if (move[1] == 0) reverse(first);         //@ first
      if (move[3] == 1) reverse(second);        //@ second
      for (int w : second) of[w] = p;           //@ copy
      int[] both = new int[first.length + second.length];   //@ copy
      System.arraycopy(first, 0, both, 0, first.length);    //@ copy
      System.arraycopy(second, 0, both, first.length, second.length);   //@ copy
      if (both[0] > both[both.length - 1]) reverse(both);   //@ last
      trains[p] = both;                         //@ copy
      trains[q] = new int[0];                   //@ copy
    }
    int[] best = new int[0];
    for (int[] train : trains) {
      boolean same = train.length > 0 && train.length == best.length;
      if (train.length > best.length || same && train[0] < best[0]) {
        best = train;                           //@ pick
      }
    }
    return best;                                //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> longestTrain(int n, vector<vector<int>>& moves) {
  vector<vector<int>> trains(n);
  vector<int> of(n);
  for (int w = 0; w < n; w++) {
    trains[w] = {w};                            //@ begin
    of[w] = w;                                  //@ begin
  }
  for (auto& move : moves) {
    int p = of[move[0]], q = of[move[2]];
    if (p == q) continue;                       //@ same
    vector<int> first = trains[p], second = trains[q];   //@ take
    if (move[1] == 0) reverse(first.begin(), first.end());      //@ first
    if (move[3] == 1) reverse(second.begin(), second.end());    //@ second
    for (int w : second) of[w] = p;             //@ copy
    first.insert(first.end(), second.begin(), second.end());    //@ copy
    if (first.front() > first.back()) reverse(first.begin(), first.end());   //@ last
    trains[p] = first;                          //@ copy
    trains[q].clear();                          //@ copy
  }
  vector<int> best;
  for (auto& train : trains) {
    bool same = !train.empty() && train.size() == best.size();
    if (train.size() > best.size() || (same && train[0] < best[0])) {
      best = train;                             //@ pick
    }
  }
  return best;                                  //@ end
}
`,
      },
    },
    {
      id: 'carry-the-shorter-train',
      name: 'Carry the shorter train over, wagon by wagon',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'A wagon is only carried when its train at least doubles. That happens at most 17 times for 200,000 wagons, so there are at most 3.4 million steps.',
      idea: [
        'The long train may stay where it is. Take the wagons off the **shorter** one, beginning at its held end, and put them one by one onto the held end of the longer one. That also turns it if it has to be turned.',
        'So a train has to grow at both ends. Two arrays do that: `back` grows to the right and `front` to the left, and read from the last entry of `front` to the first, then through `back`, they are the train.',
      ],
      right: 'The first wagon that is carried is the held end, and it lands beside the other held end. Each next one lands beside the one before, as in its old train. A wagon that is carried lands in a train at least twice as long as its own, and no train is longer than `n`, so this cannot happen often.',
      use: 'When each group has to be there as a real list at any time. The same thought makes it quick to unite sets or maps.',
      views: { trains: TRAINS },
      *steps({ n, moves }) {
        const box = boxOf(n)
        yield { at: 'begin', say: 'Each wagon is a train that can grow at both ends.', trains: box.draw() }
        for (const move of moves) {
          const [a, x, b, y] = move, plan = box.plan(move)
          if (!plan) { yield { at: 'same', say: `${a} and ${b} are in one train already. Go on.`, trains: box.draw({ bad: [a, b] }) }; continue }
          const swap = plan.s.length < plan.t.length, [stays, goes, here, there] = swap ? [plan.t, plan.s, plan.q, plan.p] : [plan.s, plan.t, plan.p, plan.q]
          const way = there === goes[0] ? [...goes] : [...goes].reverse()
          if (stays.length > 1) yield { at: ['find', ...(swap ? ['swap'] : [])], say: `${big(said(stays))} stays, it is ${goes.length === stays.length ? 'not shorter' : 'longer'}. ${big(said(goes))} goes to its end ${here}.`, trains: box.draw({ kept: stays.filter((w) => w !== here), now: [here], pair: goes }) }
          const row = box.join(move)
          yield { at: [...(stays.length > 1 ? [] : ['find']), 'carry'], say: `${way.length > 1 ? `Carry over ${way.join(', then ')}, each beside the one before` : `Carry ${way[0]} over and put it beside ${here}`}.`, trains: box.draw({ now: way, kept: row.filter((w) => !way.includes(w)) }) }
        }
        const best = box.best()
        yield { at: ['pick', 'end'], say: `The longest train has ${best.length} ${best.length === 1 ? 'wagon' : 'wagons'}. Read it from its smaller end, ${best[0]}.`, trains: box.draw({ good: best }) }
        return best
      },
      code: {
        python: `
def longest_train(n, moves):
    front = [[] for _ in range(n)]              #@ begin
    back = [[w] for w in range(n)]              #@ begin
    of = list(range(n))                         #@ begin

    def first(t):
        return front[t][-1] if front[t] else back[t][0]

    def whole(t):
        return front[t][::-1] + back[t]

    for a, x, b, y in moves:
        s, t = of[a], of[b]                     #@ find
        if s == t:
            continue                            #@ same
        if len(front[s]) + len(back[s]) < len(front[t]) + len(back[t]):
            s, x, t, y = t, y, s, x             #@ swap
        at_front = (x == 0) == (first(s) < back[s][-1])
        from_front = (y == 0) == (first(t) < back[t][-1])
        row, side = whole(t), front[s] if at_front else back[s]
        if not from_front:
            row.reverse()
        for w in row:
            side.append(w)                      #@ carry
            of[w] = s                           #@ carry
        front[t], back[t] = [], []
    best, start = [], n
    for t in range(n):
        if len(front[t]) + len(back[t]) < max(1, len(best)):
            continue
        row = whole(t)
        if row[0] > row[-1]:
            row.reverse()
        if len(row) > len(best) or row[0] < start:
            best, start = row, row[0]           #@ pick
    return best                                 #@ end
`,
        js: `
function longestTrain(n, moves) {
  const front = Array.from({ length: n }, () => []);      //@ begin
  const back = Array.from({ length: n }, (_, w) => [w]);  //@ begin
  const of = Array.from({ length: n }, (_, w) => w);      //@ begin
  const first = (t) => (front[t].length ? front[t][front[t].length - 1] : back[t][0]);
  const last = (t) => back[t][back[t].length - 1];
  const whole = (t) => [...front[t]].reverse().concat(back[t]);
  const count = (t) => front[t].length + back[t].length;
  for (let [a, x, b, y] of moves) {
    let s = of[a], t = of[b];                   //@ find
    if (s === t) continue;                      //@ same
    if (count(s) < count(t)) [s, x, t, y] = [t, y, s, x];   //@ swap
    const atFront = (x === 0) === (first(s) < last(s));
    const fromFront = (y === 0) === (first(t) < last(t));
    const row = whole(t), side = atFront ? front[s] : back[s];
    if (!fromFront) row.reverse();
    for (const w of row) {
      side.push(w);                             //@ carry
      of[w] = s;                                //@ carry
    }
    front[t] = [];
    back[t] = [];
  }
  let best = [];
  for (let t = 0; t < n; t++) {
    if (count(t) < Math.max(1, best.length)) continue;
    const row = whole(t);
    if (row[0] > row[row.length - 1]) row.reverse();
    if (row.length > best.length || row[0] < best[0]) best = row;   //@ pick
  }
  return best;                                  //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<Integer>[] front, back;

  static int first(int t) {
    return front[t].isEmpty() ? back[t].get(0) : front[t].get(front[t].size() - 1);
  }

  static int last(int t) {
    return back[t].get(back[t].size() - 1);
  }

  static int count(int t) {
    return front[t].size() + back[t].size();
  }

  static List<Integer> whole(int t) {
    List<Integer> row = new ArrayList<>(front[t]);
    Collections.reverse(row);
    row.addAll(back[t]);
    return row;
  }

  @SuppressWarnings("unchecked")
  static int[] longestTrain(int n, int[][] moves) {
    front = new List[n];
    back = new List[n];
    int[] of = new int[n];
    for (int w = 0; w < n; w++) {
      front[w] = new ArrayList<>(0);            //@ begin
      back[w] = new ArrayList<>(1);             //@ begin
      back[w].add(w);                           //@ begin
      of[w] = w;                                //@ begin
    }
    for (int[] move : moves) {
      int s = of[move[0]], x = move[1], t = of[move[2]], y = move[3];   //@ find
      if (s == t) continue;                     //@ same
      if (count(s) < count(t)) {
        int keep = s, end = x;                  //@ swap
        s = t;                                  //@ swap
        x = y;                                  //@ swap
        t = keep;                               //@ swap
        y = end;                                //@ swap
      }
      boolean atFront = (x == 0) == (first(s) < last(s));
      boolean fromFront = (y == 0) == (first(t) < last(t));
      List<Integer> row = whole(t), side = atFront ? front[s] : back[s];
      if (!fromFront) Collections.reverse(row);
      for (int w : row) {
        side.add(w);                            //@ carry
        of[w] = s;                              //@ carry
      }
      front[t] = new ArrayList<>(0);
      back[t] = new ArrayList<>(0);
    }
    List<Integer> best = new ArrayList<>();
    for (int t = 0; t < n; t++) {
      if (count(t) < Math.max(1, best.size())) continue;
      List<Integer> row = whole(t);
      if (row.get(0) > row.get(row.size() - 1)) Collections.reverse(row);
      if (row.size() > best.size() || row.get(0) < best.get(0)) best = row;   //@ pick
    }
    return best.stream().mapToInt(Integer::intValue).toArray();   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> longestTrain(int n, vector<vector<int>>& moves) {
  vector<vector<int>> front(n), back(n);        //@ begin
  vector<int> of(n);                            //@ begin
  for (int w = 0; w < n; w++) {
    back[w] = {w};                              //@ begin
    of[w] = w;                                  //@ begin
  }
  auto first = [&](int t) { return front[t].empty() ? back[t][0] : front[t].back(); };
  auto count = [&](int t) { return front[t].size() + back[t].size(); };
  auto whole = [&](int t) {
    vector<int> row(front[t].rbegin(), front[t].rend());
    row.insert(row.end(), back[t].begin(), back[t].end());
    return row;
  };
  for (auto& move : moves) {
    int s = of[move[0]], x = move[1], t = of[move[2]], y = move[3];   //@ find
    if (s == t) continue;                       //@ same
    if (count(s) < count(t)) {
      swap(s, t);                               //@ swap
      swap(x, y);                               //@ swap
    }
    bool atFront = (x == 0) == (first(s) < back[s].back());
    bool fromFront = (y == 0) == (first(t) < back[t].back());
    vector<int> row = whole(t);
    vector<int>& side = atFront ? front[s] : back[s];
    if (!fromFront) reverse(row.begin(), row.end());
    for (int w : row) {
      side.push_back(w);                        //@ carry
      of[w] = s;                                //@ carry
    }
    front[t].clear();
    back[t].clear();
  }
  vector<int> best;
  for (int t = 0; t < n; t++) {
    if (count(t) < max<size_t>(1, best.size())) continue;
    vector<int> row = whole(t);
    if (row.front() > row.back()) reverse(row.begin(), row.end());
    if (row.size() > best.size() || row[0] < best[0]) best = row;   //@ pick
  }
  return best;                                  //@ end
}
`,
      },
    },
    {
      id: 'neighbours-without-left-and-right',
      name: 'Note who touches whom, keep the ends in one place',
      time: 'O(n + m)', space: 'O(n)', growth: false,
      cost: 'For m moves: each finds two groups in a few steps, writes two notes and two ends, however long the trains are. The walk at the end passes n wagons at most.',
      idea: [
        'Turning a train changes nothing in who touches whom. It only changes what is left and what is right. So do not write that down at all: a wagon knows up to two neighbours, `near` and `other`, in any order. A move is then one note at each of the two held ends, and **nothing is ever turned**.',
        'The ends are needed too, for any wagon of a train. Union-find leads from each wagon to one that stands for the whole train, its top. There you keep `low` and `high`, the two ends. The held ends vanish into the middle, and the two free ones are the new ends.',
        'At the end walk from `low`. You come from one neighbour, so the way on is the other one.',
      ],
      right: 'The notes hold exactly the pairs that stick together, and no more than two for each wagon, because only a free end gets a new one. Such notes describe a train without saying which way it runs. An end has one neighbour, so the first step of the walk is clear, and in the middle the wagon you came from leaves only one way on. A move within one train is found out because both wagons lead to the same top.',
      use: 'Whenever chains are joined at any ends, or turned round, and only read at the end.',
      views: { wagons: { type: 'graph', label: 'wagons and what touches, nothing ever moves' }, near: { type: 'map', label: 'wagon and its neighbours' } },
      *steps({ n, moves }) {
        const box = boxOf(n), links = [], near = new Map(range(0, n).map((w) => [w, []]))
        const pos = range(0, n).map((w) => { const turn = -Math.PI / 2 + (2 * Math.PI * (w + 0.5)) / n; return n < 2 ? [0, 0] : [Math.max(1, n / 5.2) * 1.25 * Math.cos(turn), Math.max(1, n / 5.2) * 0.9 * Math.sin(turn)] })
        const draw = (at, say, tone = {}, more = {}) => ({ at, say, ...(more.vars ? { vars: more.vars } : {}), wagons: { nodes: range(0, n), edges: links.map((l) => [...l]), pos, tone, ...(more.paths ? { paths: more.paths } : {}), ...(more.at ? { at: more.at } : {}) }, near: { pairs: [...near].map(([w, list]) => [w, list.length ? list.join(', ') : '–']), tone: more.notes ?? {} } })
        yield draw('begin', `${n} wagons at fixed places. Each is its own train, both ends are the wagon itself, and it touches nothing.`)
        for (const move of moves) {
          const [a, x, b, y] = move, plan = box.plan(move)
          if (!plan) { yield draw(['find', 'same'], `${a} and ${b} lead to the same top, so they are in one train already.`, { bad: [a, b] }); continue }
          const { s, t, p, q, freeP, freeQ } = plan, ends = (row) => (row.length > 1 ? `Its train has the ends ${row[0]} and ${row[row.length - 1]}` : 'It stands alone')
          if (s.length + t.length > 2) yield draw(['find', 'ends'], `${a}: ${ends(s).toLowerCase()}${s.length > 1 ? `, hold the ${END[x]} one, ${p}` : ''}. ${b}: ${ends(t).toLowerCase()}${t.length > 1 ? `, hold the ${END[y]} one, ${q}` : ''}.`, { now: [p, q], pair: [...s, ...t].filter((w) => w !== p && w !== q) })
          near.get(p).push(q)
          near.get(q).push(p)
          links.push([p, q])
          box.join(move)
          const [lo, hi] = [Math.min(freeP, freeQ), Math.max(freeP, freeQ)]
          yield draw([...(s.length + t.length > 2 ? [] : ['find', 'ends']), 'note', 'join'], `${p} and ${q} note each other. Nothing else changes, and the new ends are ${lo} and ${hi}.`, { now: [p, q], good: [lo, hi].filter((w) => w !== p && w !== q) }, { paths: { now: [[p, q]] }, notes: { now: [p, q] } })
        }
        const best = box.best(), walked = (k) => best.slice(1, k + 1).map((w, i) => [best[i], w])
        yield draw('pick', `The longest train has ${best.length} ${best.length === 1 ? 'wagon' : 'wagons'}. Start at its smaller end, ${best[0]}.`, { now: [best[0]] }, { at: { at: best[0] } })
        if (best.length > 1) yield draw('walk', `${best[0]} has only one neighbour, ${best[1]}. Go there.`, { good: best.slice(0, 2) }, { paths: { good: walked(1) }, notes: { now: [best[0]] }, at: { at: best[1] } })
        if (best.length > 2) yield draw('walk', `${best[1]} touches ${near.get(best[1]).join(' and ')}. You come from ${best[0]}, so go on to ${best[2]}.`, { good: best.slice(0, 3) }, { paths: { good: walked(2) }, notes: { now: [best[1]] }, at: { at: best[2] } })
        yield draw([...(best.length > 3 ? ['walk'] : []), 'end'], `${best.length > 3 ? `The same way on, over ${best.slice(3).join(', ')}. ` : ''}${best.length > 1 ? `${best[best.length - 1]} leads nowhere else, so the train is ${best.join(' ')}.` : `${best[0]} touches nothing, so it is the whole train.`}`, { good: best }, { paths: { good: walked(best.length - 1) } })
        return best
      },
      code: {
        python: `
def longest_train(n, moves):
    parent, size = list(range(n)), [1] * n      #@ begin
    low, high = list(range(n)), list(range(n))  #@ begin
    near, other = [-1] * n, [-1] * n            #@ begin

    def top(w):
        while parent[w] != w:
            parent[w] = parent[parent[w]]
            w = parent[w]
        return w

    def note(w, neighbour):
        if near[w] == -1:
            near[w] = neighbour
        else:
            other[w] = neighbour

    for a, x, b, y in moves:
        p, q = top(a), top(b)                   #@ find
        if p == q:
            continue                            #@ same
        end_a, free_a = (high[p], low[p]) if x else (low[p], high[p])   #@ ends
        end_b, free_b = (high[q], low[q]) if y else (low[q], high[q])   #@ ends
        note(end_a, end_b)                      #@ note
        note(end_b, end_a)                      #@ note
        if size[p] < size[q]:
            p, q = q, p
        parent[q] = p                           #@ join
        size[p] += size[q]                      #@ join
        low[p] = min(free_a, free_b)            #@ join
        high[p] = max(free_a, free_b)           #@ join

    best = top(0)                               #@ pick
    for w in range(n):
        if parent[w] == w and (-size[w], low[w]) < (-size[best], low[best]):
            best = w
    train, before, at = [], -1, low[best]       #@ pick
    while at != -1:
        train.append(at)                        #@ walk
        after = near[at] if near[at] != before else other[at]   #@ walk
        before, at = at, after                  #@ walk
    return train                                #@ end
`,
        js: `
function longestTrain(n, moves) {
  const parent = Array.from({ length: n }, (_, w) => w), size = Array(n).fill(1);   //@ begin
  const low = [...parent], high = [...parent];  //@ begin
  const near = Array(n).fill(-1), other = Array(n).fill(-1);   //@ begin
  function top(w) {
    while (parent[w] !== w) {
      parent[w] = parent[parent[w]];
      w = parent[w];
    }
    return w;
  }
  function note(w, neighbour) {
    if (near[w] === -1) near[w] = neighbour;
    else other[w] = neighbour;
  }
  for (const [a, x, b, y] of moves) {
    let p = top(a), q = top(b);                 //@ find
    if (p === q) continue;                      //@ same
    const [endA, freeA] = x ? [high[p], low[p]] : [low[p], high[p]];   //@ ends
    const [endB, freeB] = y ? [high[q], low[q]] : [low[q], high[q]];   //@ ends
    note(endA, endB);                           //@ note
    note(endB, endA);                           //@ note
    if (size[p] < size[q]) [p, q] = [q, p];
    parent[q] = p;                              //@ join
    size[p] += size[q];                         //@ join
    low[p] = Math.min(freeA, freeB);            //@ join
    high[p] = Math.max(freeA, freeB);           //@ join
  }

  let best = top(0);                            //@ pick
  for (let w = 0; w < n; w++) {
    if (parent[w] !== w || size[w] < size[best]) continue;
    if (size[w] > size[best] || low[w] < low[best]) best = w;
  }
  const train = [];                             //@ pick
  let before = -1, at = low[best];              //@ pick
  while (at !== -1) {
    train.push(at);                             //@ walk
    const after = near[at] !== before ? near[at] : other[at];   //@ walk
    before = at;                                //@ walk
    at = after;                                 //@ walk
  }
  return train;                                 //@ end
}
`,
        java: `
class Solution {
  static int[] parent, near, other;

  static int top(int w) {
    while (parent[w] != w) {
      parent[w] = parent[parent[w]];
      w = parent[w];
    }
    return w;
  }

  static void note(int w, int neighbour) {
    if (near[w] == -1) near[w] = neighbour;
    else other[w] = neighbour;
  }

  static int[] longestTrain(int n, int[][] moves) {
    parent = new int[n];
    near = new int[n];
    other = new int[n];
    int[] size = new int[n], low = new int[n], high = new int[n];
    for (int w = 0; w < n; w++) {
      parent[w] = low[w] = high[w] = w;         //@ begin
      size[w] = 1;                              //@ begin
      near[w] = other[w] = -1;                  //@ begin
    }
    for (int[] move : moves) {
      int p = top(move[0]), q = top(move[2]);   //@ find
      if (p == q) continue;                     //@ same
      boolean x = move[1] == 1, y = move[3] == 1;
      int endA = x ? high[p] : low[p], freeA = x ? low[p] : high[p];   //@ ends
      int endB = y ? high[q] : low[q], freeB = y ? low[q] : high[q];   //@ ends
      note(endA, endB);                         //@ note
      note(endB, endA);                         //@ note
      if (size[p] < size[q]) {
        int keep = p;
        p = q;
        q = keep;
      }
      parent[q] = p;                            //@ join
      size[p] += size[q];                       //@ join
      low[p] = Math.min(freeA, freeB);          //@ join
      high[p] = Math.max(freeA, freeB);         //@ join
    }

    int best = top(0);                          //@ pick
    for (int w = 0; w < n; w++) {
      if (parent[w] != w || size[w] < size[best]) continue;
      if (size[w] > size[best] || low[w] < low[best]) best = w;
    }
    int[] train = new int[size[best]];          //@ pick
    int before = -1, at = low[best], count = 0; //@ pick
    while (at != -1) {
      train[count++] = at;                      //@ walk
      int after = near[at] != before ? near[at] : other[at];   //@ walk
      before = at;                              //@ walk
      at = after;                               //@ walk
    }
    return train;                               //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <vector>
using namespace std;

vector<int> longestTrain(int n, vector<vector<int>>& moves) {
  vector<int> parent(n), size(n, 1);            //@ begin
  iota(parent.begin(), parent.end(), 0);        //@ begin
  vector<int> low = parent, high = parent;      //@ begin
  vector<int> near(n, -1), other(n, -1);        //@ begin
  auto top = [&](int w) {
    while (parent[w] != w) {
      parent[w] = parent[parent[w]];
      w = parent[w];
    }
    return w;
  };
  auto note = [&](int w, int neighbour) {
    if (near[w] == -1) near[w] = neighbour;
    else other[w] = neighbour;
  };
  for (auto& move : moves) {
    int p = top(move[0]), q = top(move[2]);     //@ find
    if (p == q) continue;                       //@ same
    bool x = move[1] == 1, y = move[3] == 1;
    int endA = x ? high[p] : low[p], freeA = x ? low[p] : high[p];   //@ ends
    int endB = y ? high[q] : low[q], freeB = y ? low[q] : high[q];   //@ ends
    note(endA, endB);                           //@ note
    note(endB, endA);                           //@ note
    if (size[p] < size[q]) swap(p, q);
    parent[q] = p;                              //@ join
    size[p] += size[q];                         //@ join
    low[p] = min(freeA, freeB);                 //@ join
    high[p] = max(freeA, freeB);                //@ join
  }

  int best = top(0);                            //@ pick
  for (int w = 0; w < n; w++) {
    if (parent[w] != w || size[w] < size[best]) continue;
    if (size[w] > size[best] || low[w] < low[best]) best = w;
  }
  vector<int> train;                            //@ pick
  int before = -1, at = low[best];              //@ pick
  while (at != -1) {
    train.push_back(at);                        //@ walk
    int after = near[at] != before ? near[at] : other[at];   //@ walk
    before = at;                                //@ walk
    at = after;                                 //@ walk
  }
  return train;                                 //@ end
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Joins the wagons that are named', js: but(['endA = x ? high[p] : low[p]', 'endA = a'], ['endB = y ? high[q] : low[q]', 'endB = b']) },
    { name: 'Always puts the larger end to the smaller end', js: but(['const endA', 'x = 1; y = 0;\n    const endA'], ['for (const [a, x, b, y]', 'for (let [a, x, b, y]']) },
    { name: 'Walks to the neighbour noted last', js: but(['near[at] !== before ? near[at] : other[at]', 'before === -1 || other[at] === -1 ? (before === -1 ? near[at] : -1) : other[at]']) },
    { name: 'Takes the smallest number of the train for its end', js: but(['low[p] = Math.min(freeA, freeB); high[p] = Math.max(freeA, freeB);', 'low[p] = lowest; high[p] = highest;']) },
    { name: 'Joins a train with itself', js: but(['if (p === q) continue;', '']) },
    { name: 'Keeps front and back instead of smaller and larger', js: but(['low[p] = Math.min(freeA, freeB); high[p] = Math.max(freeA, freeB);', 'low[p] = freeA; high[p] = freeB;']) },
    { name: 'Takes the last of several longest trains', js: but(['size[w] === size[best] && low[w] < low[best]', 'size[w] === size[best]']) },
  ],
  mistakes: [
    { title: 'Sticking to the wagon that is named', text: 'A move names any wagon of a train, and this one may be in the middle. Only the ends have a free magnet, so find them first.', wrong: 'Joins the wagons that are named', shows: { n: 4, moves: [[0, 1, 3, 0], [0, 1, 2, 0]] } },
    { title: 'Arrows to the next and the one before', text: 'When two fronts meet, all arrows of one train would have to change their direction. Who forgets it gets a walk that turns back in the middle, and who does it pays with the length of the train.', wrong: 'Always puts the larger end to the smaller end', shows: { n: 3, moves: [[0, 0, 1, 0], [0, 0, 2, 0]] } },
    { title: 'Smallest number and smaller end mixed up', text: 'The smallest number of a train can be anywhere in it. Of two trains only the two ends that were not held are ends of the new one, and the smaller of these is asked for.', wrong: 'Takes the smallest number of the train for its end', shows: { n: 3, moves: [[0, 0, 1, 0], [0, 0, 2, 0]] } },
    { title: 'A walk that only looks at one note', text: 'Which of the two notes is the way on depends on where you come from. Compare with the wagon before, and take the one that is different.', wrong: 'Walks to the neighbour noted last', shows: { n: 4, moves: [[3, 0, 0, 1], [2, 0, 3, 0]] } },
    { title: 'Closing a train to a ring', text: 'If both wagons are in the same train, the two ends would note each other. Then no wagon is an end any more, and the walk never stops.', wrong: 'Joins a train with itself', shows: { n: 4, moves: [[0, 1, 3, 0], [3, 0, 0, 1]] } },
  ],
  questions: [
    { q: 'Is there a way without union-find?', a: 'If every move named the wagon at the end itself, yes. Then each end could note the other end of its train, and only these two notes change in a move. Here any wagon can be named, so you need a way from it to the ends.' },
    { q: 'What if I want to read a train in between?', a: 'Nothing has to change. Find its top, start at `low` and walk. It costs the length of this one train, and the notes stay as they are.' },
    { q: 'Can trains also be taken apart again?', a: 'Cutting one link in the notes is quick, but union-find cannot split a group. You would then keep each train as a balanced tree that can be cut and turned with a mark.' },
    { q: 'How do real programs save memory with such notes?', a: 'They keep a single number for each wagon: both neighbours combined with xor. Who comes from one neighbour gets the other one out of it. That works for the same reason as here: left and right do not matter.' },
  ],
  related: ['a-row-with-moves-swaps-and-turns', 'trains-that-hook-onto-each-other', 'where-two-lists-join'],
}
