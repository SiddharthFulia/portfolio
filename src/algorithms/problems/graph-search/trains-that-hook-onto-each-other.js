const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const wagons = (k) => (k === 1 ? '1 wagon' : `${k} wagons`)
const places = (k) => (k === 1 ? '1 place' : `${k} places`)
// The yard itself, for the drawings: each train as a list, and the train of a wagon
function yard(n) {
  const trains = range(0, n).map((x) => [x]), of = (x) => trains.find((t) => t.includes(x))
  return {
    trains, of,
    join(a, b) { const t = of(a), s = of(b); if (t === s) return false; s.push(...t); trains.splice(trains.indexOf(t), 1); return true },
    between(a, b) { const t = of(a); return t === of(b) ? Math.max(0, Math.abs(t.indexOf(a) - t.indexOf(b)) - 1) : -1 },
    draw(tone = {}) { return { rows: trains.map((t) => [...t]), tone: Object.fromEntries(Object.entries(tone).map(([name, xs]) => [name, xs.map((x) => [trains.indexOf(of(x)), of(x).indexOf(x)])])) } },
  }
}
const inBetween = (y, a, b) => { const t = y.of(a), [i, j] = [t.indexOf(a), t.indexOf(b)].sort((p, q) => p - q); return t.slice(i + 1, j) }
// The best way with one line changed, for the wrong answers
const changed = ({ climb = 'behind[x] = total', hook = 'parent[p] = q; behind[p] = size[q]; size[q] += size[p];', ask = 'p === q ? Math.max(0, Math.abs(behind[a] - behind[b]) - 1) : -1', same = 'p !== q' }) => `
function wagonsBetween(n, orders) {
  const parent = Array.from({ length: n }, (_, x) => x), behind = Array(n).fill(0), size = Array(n).fill(1);
  const top = (x) => {
    let front = x, total = 0;
    while (parent[front] !== front) { total += behind[front]; front = parent[front]; }
    while (x !== front) {
      const above = parent[x], rest = total - behind[x];
      parent[x] = front;
      ${climb};
      x = above;
      total = rest;
    }
    return front;
  };
  const answers = [];
  for (const [hook, a, b] of orders) {
    const p = top(a), q = top(b);
    if (!hook) answers.push(${ask});
    else if (${same}) { ${hook} }
  }
  return answers;
}
`

export default {
  rank: 15006,
  title: 'Trains that hook onto each other',
  known: ['weighted union-find', 'path compression'],
  also: ['union-find with distances to the root', 'move a column behind another column', 'elements between two ships in a line'],
  level: 'hard',
  sections: ['offline-methods', 'linked-lists'],
  parts: { 'graph-search': 'union-find', 'offline-methods': 'offline-union-find', 'linked-lists': 'neighbours-that-change' },
  tags: ['union-find', 'prefix sums', 'offline queries', 'linked list'],
  topics: ['dsu', 'linked-lists'],
  about: 'Whole trains are hung behind other trains in a yard. How many wagons stand between two given ones right now?',

  task: [
    'In a shunting yard `n` wagons, numbered from 0 to `n - 1`, stand on tracks of their own. So each wagon is a train of one wagon at first.',
    'The list `orders` is worked off from front to back. `[1, a, b]` is a move: the whole train in which `a` stands is hung behind the last wagon of the train in which `b` stands. It is not turned round. If both stand in the same train already, nothing happens.',
    '`[0, a, b]` is a question: how many wagons stand between `a` and `b` at this moment? The answer is -1 if they stand in different trains, and 0 if `a` and `b` are the same wagon. Return the answers to all questions in their order.',
  ],
  call: {
    name: 'wagonsBetween',
    takes: {
      n: { type: 'int', label: 'Wagons', min: 1, max: 100000, most: 6 },
      orders: { type: 'int[][]', label: 'Orders (1 move or 0 ask, a, b)', min: 0, max: 99999, least: 0, upTo: 200000, most: 8 },
    },
    gives: 'int[]',
    valid({ n, orders }) {
      if (orders.some((x) => x.length !== 3)) return 'Each order needs a 1 or 0 and two wagons, such as [1, 3, 0].'
      if (orders.some((x) => x[0] > 1)) return 'An order begins with 1 for a move or 0 for a question.'
      const far = orders.flatMap(([, a, b]) => [a, b]).find((x) => x >= n)
      if (far !== undefined) return `There is no wagon ${far}. With ${n} wagons the last one is ${n - 1}.`
    },
  },
  examples: [
    { in: { n: 5, orders: [[1, 0, 3], [1, 1, 4], [1, 2, 1], [0, 4, 2], [0, 0, 2], [1, 2, 3], [0, 0, 2], [0, 2, 3]] }, out: [1, -1, 2, 3], why: 'After three moves the trains are 3 0 and 4 1 2. Only wagon 1 stands between 4 and 2, and 0 and 2 are in different trains. Then the train of 2 goes behind that of 3, which gives 3 0 4 1 2.' },
    { in: { n: 3, orders: [[1, 0, 1], [0, 1, 0], [0, 2, 2]] }, out: [0, 0], why: 'In the train 1 0 the two wagons touch. And there is nothing between wagon 2 and itself.' },
    { in: { n: 4, orders: [[1, 2, 0], [1, 1, 2], [1, 3, 0], [1, 0, 3], [0, 0, 3]] }, out: [2], why: 'Each train goes to the very end: 0 2, then 0 2 1, then 0 2 1 3. The fourth move changes nothing, as 0 and 3 stand together already.' },
  ],
  limits: [
    { is: '1 to 100,000 wagons', so: 'A single move can take nearly all of them along. Writing down a new place for each one is too slow.' },
    { is: '0 to 200,000 orders', so: 'Each order may cost only a few steps.' },
  ],
  hints: [
    'When a train is moved, the distances between its wagons stay as they are. Which single number changes for the whole train?',
    'Let only the front wagon remember how far it stands behind the front of the other train. How does a wagon further back find its place then?',
    'A wagon adds up the distances on its way to the front. Shorten this way at the same time, and take care that the sum stays right. What has the front wagon to know besides?',
  ],
  asks: {
    views: { trains: { type: 'grid', look: 'table', label: 'the trains, each with its front on the left' } },
    *steps({ n }) {
      const y = yard(n), draw = (say, tone) => ({ say, trains: y.draw(tone) })
      yield draw('Five wagons, each on a track of its own.')
      y.join(0, 3)
      y.join(1, 4)
      y.join(2, 1)
      yield draw('After three moves: 0 stands behind 3. Behind 4 came 1, and behind that came 2.')
      yield draw('How many wagons are between 4 and 2? Only wagon 1. The two themselves do not count.', { pair: [4, 2], good: [1] })
      yield draw('Between 0 and 2? They stand in different trains, so the answer is −1.', { bad: [0, 2] })
      y.join(2, 3)
      yield draw('[1, 2, 3]: the whole train of 2 goes behind the last wagon of the other one. Wagons 4 and 1 move along.', { now: [4, 1, 2] })
      yield draw('Now 4 and 1 stand between 0 and 2, so the same question has the answer 2.', { pair: [0, 2], good: [4, 1] })
    },
  },
  hidden: [
    { name: 'No orders at all', in: { n: 1, orders: [] }, breaks: 'Code that reads a first order without asking whether there is one. The answer is an empty list.' },
    { name: 'Nobody has moved yet', in: { n: 3, orders: [[0, 0, 2], [0, 1, 1]] }, breaks: 'Comparing places without asking for the train. 0 and 2 are both at the front of their own trains, so their distance looks like 0.', catches: ['Forgets to compare the trains'] },
    { name: 'A wagon and itself', in: { n: 2, orders: [[1, 0, 1], [0, 0, 0], [0, 1, 1]] }, breaks: 'Taking one away from the distance without a second thought. From a wagon to itself it is 0, and −1 would mean different trains.', catches: ['Takes 1 away even from a distance of 0'] },
    { name: 'The order names the front wagon', in: { n: 4, orders: [[1, 1, 0], [1, 2, 1], [1, 3, 0], [0, 3, 0]] }, breaks: 'Hanging the train directly behind wagon `b`. Wagon 0 has 1 and 2 behind it, so 3 goes behind those.', catches: ['Hangs the train directly behind wagon b'] },
    { name: 'A train is hung behind itself', in: { n: 4, orders: [[1, 1, 0], [1, 0, 1], [1, 2, 1], [0, 1, 2]] }, breaks: 'Moving a train that is already there. The second order must not change the length of the train, or 2 lands too far back.', catches: ['Hangs a train behind itself'] },
    { name: 'Two long trains', in: { n: 6, orders: [[1, 1, 0], [1, 3, 2], [1, 3, 1], [1, 4, 0], [0, 0, 4], [0, 2, 4]] }, breaks: 'Counting a train as one wagon longer after a move, although two wagons came along. So 4 is put on a taken place.', catches: ['Counts only one wagon more after each move'] },
    { name: 'The same question twice', in: { n: 4, orders: [[1, 3, 2], [1, 2, 1], [1, 1, 0], [0, 3, 0], [0, 3, 0]] }, breaks: 'Shortening the way to the front without adding up the distances. Wagon 3 is asked for twice, and the sum is lost.', catches: ['Shortens the ways without adding them up'] },
    { name: 'Front and last wagon', in: { n: 5, orders: [[1, 1, 0], [1, 2, 0], [1, 3, 0], [1, 4, 0], [0, 4, 0], [0, 0, 1]] }, breaks: 'Giving the distance as the answer. From 0 to 4 it is four places, but only three wagons stand between them.', catches: ['Gives the distance, not the wagons between'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Forgetting to add up the distances on shortened ways. Trains are joined from parts here, so nearly every wagon has a way of two pieces.', catches: ['Shortens the ways without adding them up', 'Takes the length after the move, not before'] },
    { name: 'Largest size, always the whole train', size: 200000, make: 'worst', want: ({ orders }) => orders.filter((o) => !o[0]).map(([, a, b]) => Math.max(0, Math.abs(a - b) - 1)), breaks: 'Giving every moved wagon a new place. The growing train is moved 99,999 times, which makes 5 billion new places.', catches: ['move-every-wagon'] },
    { name: 'Largest size, halves join and join again', size: 200000, make: (r, n) => { const all = 2 ** Math.floor(Math.log2(n / 2)), orders = []; for (let w = 1; w < all; w *= 2) for (let s = 0; s < all; s += 2 * w) orders.push([1, s + w, s], [1, s, s + 2 * w - 1]); while (orders.length < n) orders.push([0, r.int(0, all - 1), r.int(0, all - 1)]); return { n: all, orders } }, want: ({ orders }) => orders.filter((o) => !o[0]).map(([, a, b]) => Math.max(0, Math.abs(a - b) - 1)), breaks: 'Doing something when both wagons are in one train already. Every second order here is such a move, and each would double a length.', catches: ['Hangs a train behind itself', 'Counts only one wagon more after each move'] },
    { name: 'Largest size, only questions', size: 200000, make: (r, n) => ({ n: n >> 1, orders: r.list(n, () => [0, r.int(0, (n >> 1) - 1), r.int(0, (n >> 1) - 1)]) }), want: ({ orders }) => orders.map(([, a, b]) => (a === b ? 0 : -1)), breaks: 'Comparing places alone. All 100,000 wagons stand at the front of a train of their own, so every answer would be 0.', catches: ['Forgets to compare the trains'] },
  ],
  random(r, n) {
    if (!n) {
      const few = r.int(1, 6)
      return { n: few, orders: r.list(r.int(1, 8), () => [r.int(0, 1), r.int(0, few - 1), r.int(0, few - 1)]) }
    }
    // Parts of up to 40 wagons first, then the parts behind each other, and questions all the time
    const all = Math.max(1, n >> 1), part = 40, mix = r.shuffle(range(0, all)), orders = [], ask = (top) => orders.push([0, mix[r.int(0, top)], mix[r.int(0, top)]])
    for (let i = 0; i < all && orders.length < n; i++) { if (i % part) orders.push([1, mix[i], mix[i - 1 - r.int(0, (i % part) - 1)]]); else ask(i) }
    for (let i = part; i < all && orders.length < n; i += part) { orders.push([1, mix[i + r.int(0, Math.min(part, all - i) - 1)], mix[r.int(0, i - 1)]]); if (orders.length < n) ask(i) }
    while (orders.length < n) ask(all - 1)
    return { n: all, orders }
  },
  worst(n) {
    const all = Math.max(2, n >> 1)
    return { n: all, orders: range(0, n).map((i) => (i < all - 1 ? [1, i, i + 1] : [0, 0, all - 1 - ((i * 7919) % all)])) }
  },

  approaches: [
    {
      id: 'move-every-wagon',
      name: 'Write down track and place of each wagon',
      time: 'O(n² + q)', space: 'O(n)',
      cost: 'With n wagons and q orders: a question takes one step, but a move takes one step for every wagon of the train. If the large train is moved each time, that is n² / 2 steps, 5 billion for 100,000 wagons.',
      idea: [
        'Keep the trains just as they stand in the yard: a list of wagons for each track. Besides, write down for every wagon its track and its place in the train.',
        'A question compares two entries. For a move take the wagons from one list to the end of the other, and give each of them a new track and a new place.',
      ],
      right: 'After every order the notes say exactly where each wagon stands, because every wagon that moves gets its new place at once. Two wagons of a train at places i and j have all places between i and j between them, and these are |i − j| − 1.',
      use: 'For small yards, or when there are many questions and only few moves.',
      views: { trains: { type: 'grid', look: 'table', label: 'the trains' }, place: { type: 'row', label: 'place of each wagon in its train' } },
      *steps({ n, orders }) {
        const y = yard(n), answers = [], place = () => range(0, n).map((x) => y.of(x).indexOf(x))
        yield { at: 'begin', say: 'Places in a train are counted from 0. Each wagon is the front of its own train, so all of them stand at place 0.', vars: { answers: [] }, trains: y.draw(), place: { cells: place() } }
        for (const [hook, a, b] of orders) {
          if (hook) {
            const moved = [...y.of(a)], end = y.of(b).length
            if (y.join(a, b)) yield { at: 'move', say: `Hang the train of ${a} behind that of ${b}. ${moved.length > 1 ? `${list(moved)} all get new places, from ${end} on.` : `It is one wagon, and its place is ${end} now.`}`, vars: { answers: [...answers] }, trains: y.draw({ now: moved }), place: { cells: place(), tone: { now: moved } } }
            else yield { at: 'find', say: `Hang the train of ${a} behind that of ${b}? They are the same train. Nothing to do.`, vars: { answers: [...answers] }, trains: y.draw({ gone: moved }), place: { cells: place(), tone: {} } }
            continue
          }
          const k = y.between(a, b), [i, j] = [a, b].map((x) => place()[x])
          answers.push(k)
          yield { at: ['find', 'ask'], say: k < 0 ? `How many between ${a} and ${b}? Their trains are different: −1.` : a === b ? `From wagon ${a} to itself: nothing in between, so 0.` : `How many between ${a} and ${b}? They have the places ${i} and ${j}, so ${Math.abs(i - j)} − 1 = ${k}.`, vars: { answers: [...answers] }, trains: y.draw(k < 0 ? { bad: [a, b] } : { pair: [a, b], good: inBetween(y, a, b) }), place: { cells: place(), tone: k < 0 ? { bad: [a, b] } : { pair: [a, b] } } }
        }
        yield { at: 'end', say: 'All orders are done. The noted answers go back.', vars: { answers: [...answers] }, trains: y.draw(), place: { cells: place() } }
        return answers
      },
      code: {
        python: `
def wagons_between(n, orders):
    trains = [[x] for x in range(n)]            #@ begin
    track = list(range(n))                      #@ begin
    place = [0] * n                             #@ begin
    answers = []
    for hook, a, b in orders:
        t, s = track[a], track[b]               #@ find
        if not hook:
            between = max(0, abs(place[a] - place[b]) - 1)
            answers.append(between if t == s else -1)    #@ ask
        elif t != s:
            for x in trains[t]:                 #@ move
                track[x] = s                    #@ move
                place[x] = len(trains[s])       #@ move
                trains[s].append(x)             #@ move
            trains[t] = []
    return answers                              #@ end
`,
        js: `
function wagonsBetween(n, orders) {
  const trains = Array.from({ length: n }, (_, x) => [x]);    //@ begin
  const track = Array.from({ length: n }, (_, x) => x);       //@ begin
  const place = Array(n).fill(0);                             //@ begin
  const answers = [];
  for (const [hook, a, b] of orders) {
    const t = track[a], s = track[b];                         //@ find
    if (!hook) {
      const between = Math.max(0, Math.abs(place[a] - place[b]) - 1);
      answers.push(t === s ? between : -1);                   //@ ask
    } else if (t !== s) {
      for (const x of trains[t]) {                            //@ move
        track[x] = s;                                         //@ move
        place[x] = trains[s].length;                          //@ move
        trains[s].push(x);                                    //@ move
      }
      trains[t] = [];
    }
  }
  return answers;                                             //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] wagonsBetween(int n, int[][] orders) {
    List<List<Integer>> trains = new ArrayList<>();           //@ begin
    int[] track = new int[n], place = new int[n];             //@ begin
    for (int x = 0; x < n; x++) {
      trains.add(new ArrayList<>(List.of(x)));                //@ begin
      track[x] = x;                                           //@ begin
    }
    List<Integer> answers = new ArrayList<>();
    for (int[] order : orders) {
      int a = order[1], b = order[2];
      int t = track[a], s = track[b];                         //@ find
      if (order[0] == 0) {
        int between = Math.max(0, Math.abs(place[a] - place[b]) - 1);
        answers.add(t == s ? between : -1);                   //@ ask
      } else if (t != s) {
        List<Integer> goal = trains.get(s);
        for (int x : trains.get(t)) {                         //@ move
          track[x] = s;                                       //@ move
          place[x] = goal.size();                             //@ move
          goal.add(x);                                        //@ move
        }
        trains.set(t, new ArrayList<>());
      }
    }
    return answers.stream().mapToInt(x -> x).toArray();       //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <cstdlib>
#include <vector>
using namespace std;

vector<int> wagonsBetween(int n, const vector<vector<int>>& orders) {
  vector<vector<int>> trains(n);                              //@ begin
  vector<int> track(n), place(n, 0), answers;                 //@ begin
  for (int x = 0; x < n; x++) {
    trains[x] = {x};                                          //@ begin
    track[x] = x;                                             //@ begin
  }
  for (const auto& order : orders) {
    int a = order[1], b = order[2];
    int t = track[a], s = track[b];                           //@ find
    if (order[0] == 0) {
      int between = max(0, abs(place[a] - place[b]) - 1);
      answers.push_back(t == s ? between : -1);               //@ ask
    } else if (t != s) {
      for (int x : trains[t]) {                               //@ move
        track[x] = s;                                         //@ move
        place[x] = trains[s].size();                          //@ move
        trains[s].push_back(x);                               //@ move
      }
      vector<int>().swap(trains[t]);
    }
  }
  return answers;                                             //@ end
}
`,
      },
    },
    {
      id: 'final-trains-first',
      name: 'Build the final trains first, then replay',
      time: 'O(n + q · log n)', space: 'O(n)',
      cost: 'Two rounds through the orders with two climbs each, and one walk along the finished trains. Hanging a train on takes a few steps, however long it is.',
      idea: [
        'Two wagons that once stand in the same train are never separated again, and the number of wagons between them never changes. So the trains at the very end already know every distance.',
        'In the first round do only the moves. For each train keep its front and its last wagon, and for each wagon the next one behind it. Then a move is a single new link. Walk along the finished trains and number all wagons.',
        'In the second round go through the orders again, this time only to know who stands together with whom at the moment. A question then compares two numbers.',
      ],
      right: 'A move hangs something behind a train, but never puts a wagon into the middle of one and never takes one out. So between two wagons of one train there is always the same row of wagons, from the moment they come together until the end. The final numbers are consecutive inside a train, so their difference counts this row. Whether the two are together yet is what the second round tells.',
      use: 'When all orders are known beforehand. It needs no sums along the ways, so there is little that can go wrong.',
      views: { trains: { type: 'grid', look: 'table', label: 'the trains' }, place: { type: 'row', label: 'number in the finished trains' } },
      *steps({ n, orders }) {
        const last = yard(n), y = yard(n), answers = [], place = Array(n).fill(null), moves = orders.filter((o) => o[0] && last.join(o[1], o[2])).length
        yield { at: 'link', say: `First round: only the moves, no questions. ${moves ? `After ${moves === 1 ? 'the only one' : `all ${moves}`} the yard looks like this.` : 'There are none that change anything.'}`, vars: { answers: [] }, trains: last.draw(), place: { cells: [...place] } }
        let free = 0
        for (const t of range(0, n).map((x) => last.of(x)).filter((t, x) => t[0] === x)) for (const x of t) place[x] = free++
        yield { at: 'number', say: 'Number all wagons along the finished trains. Neighbours in a train get neighbouring numbers.', vars: { answers: [] }, trains: last.draw(), place: { cells: [...place], tone: { good: range(0, n) } } }
        yield { at: 'again', say: 'Second round, from the beginning. Every wagon is alone again, but the numbers stay.', vars: { answers: [] }, trains: y.draw(), place: { cells: [...place] } }
        for (const [hook, a, b] of orders) {
          if (hook) {
            const moved = [...y.of(a)], done = y.join(a, b)
            yield { at: 'join', say: done ? `The trains of ${a} and ${b} are together from now on. No number has to change.` : `${a} and ${b} are together already.`, vars: { answers: [...answers] }, trains: y.draw({ now: moved }), place: { cells: [...place] } }
            continue
          }
          const k = y.between(a, b)
          answers.push(k)
          yield { at: 'ask', say: k < 0 ? `Between ${a} and ${b}? They are not together yet: −1.` : a === b ? `Between wagon ${a} and itself there is nothing: 0.` : `Between ${a} and ${b}? Together, with the numbers ${place[a]} and ${place[b]}: ${Math.abs(place[a] - place[b])} − 1 = ${k}.`, vars: { answers: [...answers] }, trains: y.draw(k < 0 ? { bad: [a, b] } : { pair: [a, b], good: inBetween(y, a, b) }), place: { cells: [...place], tone: k < 0 ? { bad: [a, b] } : { pair: [a, b] } } }
        }
        yield { at: 'end', say: 'The second round is over, and every question has its answer.', vars: { answers: [...answers] }, trains: y.draw(), place: { cells: [...place] } }
        return answers
      },
      code: {
        python: `
def wagons_between(n, orders):
    def top(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    parent, last, following = list(range(n)), list(range(n)), [-1] * n
    for hook, a, b in orders:
        p, q = top(a), top(b)
        if hook and p != q:
            following[last[q]] = p              #@ link
            last[q] = last[p]                   #@ link
            parent[p] = q                       #@ link

    place, free = [0] * n, 0
    for front in range(n):
        if parent[front] == front:
            x = front
            while x >= 0:                       #@ number
                place[x] = free                 #@ number
                free += 1                       #@ number
                x = following[x]                #@ number

    parent, answers = list(range(n)), []        #@ again
    for hook, a, b in orders:
        if hook:
            parent[top(a)] = top(b)             #@ join
        else:
            between = max(0, abs(place[a] - place[b]) - 1)     #@ ask
            answers.append(between if top(a) == top(b) else -1)    #@ ask
    return answers                              #@ end
`,
        js: `
function wagonsBetween(n, orders) {
  let parent = Array.from({ length: n }, (_, x) => x);
  const last = Array.from({ length: n }, (_, x) => x), next = Array(n).fill(-1);

  function top(x) {
    while (parent[x] !== x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  }

  for (const [hook, a, b] of orders) {
    const p = top(a), q = top(b);
    if (hook && p !== q) {
      next[last[q]] = p;                                       //@ link
      last[q] = last[p];                                       //@ link
      parent[p] = q;                                           //@ link
    }
  }

  const place = Array(n).fill(0);
  let free = 0;
  for (let front = 0; front < n; front++) {
    if (parent[front] !== front) continue;
    for (let x = front; x >= 0; x = next[x]) place[x] = free++;    //@ number
  }

  parent = Array.from({ length: n }, (_, x) => x);             //@ again
  const answers = [];                                          //@ again
  for (const [hook, a, b] of orders) {
    if (hook) {
      const q = top(b);                                        //@ join
      parent[top(a)] = q;                                      //@ join
    } else {
      const between = Math.max(0, Math.abs(place[a] - place[b]) - 1);    //@ ask
      answers.push(top(a) === top(b) ? between : -1);          //@ ask
    }
  }
  return answers;                                              //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] parent;

  static int top(int x) {
    while (parent[x] != x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  }

  static int[] wagonsBetween(int n, int[][] orders) {
    parent = new int[n];
    int[] last = new int[n], next = new int[n], place = new int[n];
    for (int x = 0; x < n; x++) {
      parent[x] = last[x] = x;
      next[x] = -1;
    }
    for (int[] order : orders) {
      int p = top(order[1]), q = top(order[2]);
      if (order[0] == 1 && p != q) {
        next[last[q]] = p;                                       //@ link
        last[q] = last[p];                                       //@ link
        parent[p] = q;                                           //@ link
      }
    }

    int free = 0;
    for (int front = 0; front < n; front++) {
      if (parent[front] != front) continue;
      for (int x = front; x >= 0; x = next[x]) place[x] = free++;    //@ number
    }

    for (int x = 0; x < n; x++) parent[x] = x;                   //@ again
    List<Integer> answers = new ArrayList<>();                   //@ again
    for (int[] order : orders) {
      int p = top(order[1]), q = top(order[2]);
      if (order[0] == 1) {
        parent[p] = q;                                           //@ join
      } else {
        int apart = Math.abs(place[order[1]] - place[order[2]]);    //@ ask
        answers.add(p == q ? Math.max(0, apart - 1) : -1);       //@ ask
      }
    }
    return answers.stream().mapToInt(x -> x).toArray();          //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <cstdlib>
#include <numeric>
#include <vector>
using namespace std;

int top(vector<int>& parent, int x) {
  while (parent[x] != x) {
    parent[x] = parent[parent[x]];
    x = parent[x];
  }
  return x;
}

vector<int> wagonsBetween(int n, const vector<vector<int>>& orders) {
  vector<int> parent(n), last(n), next(n, -1), place(n), answers;
  iota(parent.begin(), parent.end(), 0);
  iota(last.begin(), last.end(), 0);
  for (const auto& order : orders) {
    int p = top(parent, order[1]), q = top(parent, order[2]);
    if (order[0] == 1 && p != q) {
      next[last[q]] = p;                                       //@ link
      last[q] = last[p];                                       //@ link
      parent[p] = q;                                           //@ link
    }
  }

  int free = 0;
  for (int front = 0; front < n; front++) {
    if (parent[front] != front) continue;
    for (int x = front; x >= 0; x = next[x]) place[x] = free++;    //@ number
  }

  iota(parent.begin(), parent.end(), 0);                       //@ again
  for (const auto& order : orders) {
    int p = top(parent, order[1]), q = top(parent, order[2]);
    if (order[0] == 1) {
      parent[p] = q;                                           //@ join
    } else {
      int apart = abs(place[order[1]] - place[order[2]]);      //@ ask
      answers.push_back(p == q ? max(0, apart - 1) : -1);      //@ ask
    }
  }
  return answers;                                              //@ end
}
`,
      },
    },
    {
      id: 'places-behind-the-parent',
      name: 'Know only the places behind the parent',
      time: 'O(n + q · log n)', space: 'O(n)',
      cost: 'A move writes three numbers, whatever the length of the trains. Climbing takes log n steps on average, mostly far fewer, because every climb hangs the wagons on its way directly below the front.',
      idea: [
        'Give each train one wagon that speaks for it, its front. When a train is hung on, only its front learns something new: it now has a parent, the front of the other train, and stands `behind` it by as many places as that train was long.',
        'All other wagons still say how far they are behind their own parent. A wagon that wants to know its place **adds up** these numbers on the way to the front.',
        'On this climb hang every wagon directly below the front and write the sum next to it. Then the next question about it takes a single step.',
      ],
      right: 'The number of each wagon is right at the moment when it gets its parent, and it stays right, because nothing is ever put between the two. So the sum along the way is the place in the train. Hanging a wagon below the front with this sum says the same with one arrow less. And the length is kept by the front alone, which is the only wagon a new train is hung to.',
      use: 'When orders come in one by one and each answer is wanted at once. This is the usual way for groups whose members have distances.',
      views: { trains: { type: 'grid', look: 'table', label: 'the trains' }, ways: { type: 'tree', label: 'ways to the front: + places behind it' } },
      *steps({ n, orders }) {
        const y = yard(n), parent = range(0, n), behind = parent.map(() => 0), size = parent.map(() => 1), answers = []
        const draw = (at, say, seen = {}, way = seen) => ({
          at, say, vars: { answers: [...answers] },
          trains: { ...y.draw(seen), left: y.trains.map((t) => `len ${t.length}`) },
          ways: { cells: range(0, n), kids: range(0, n).map((x) => range(0, n).filter((z) => parent[z] === x && z !== x)), root: range(0, n).filter((x) => parent[x] === x), notes: Object.fromEntries(range(0, n).filter((x) => parent[x] !== x).map((x) => [x, `+${behind[x]}`])), tone: way },
        })
        function* climb(x) {
          const way = [x]
          while (parent[way.at(-1)] !== way.at(-1)) way.push(parent[way.at(-1)])
          const front = way.pop()
          if (way.length < 2) return front
          const sum = way.map((w) => behind[w])
          yield draw('climb', `Wagon ${x} adds up its way to the front: ${sum.map((s) => `+${s}`).join(' ')}. So it stands ${places(sum.reduce((s, t) => s + t, 0))} behind ${front}, and is hung there directly now.`, { now: [x], pair: [front] }, { now: way, pair: [front] })
          let total = 0
          for (const w of [...way].reverse()) { total += behind[w]; behind[w] = total; parent[w] = front }
          return front
        }
        yield draw('begin', 'Each wagon is the front of a train of length 1 and has no parent yet.')
        for (const [hook, a, b] of orders) {
          const p = yield* climb(a), q = yield* climb(b)
          if (hook) {
            if (p === q) { yield draw('find', `Hang the train of ${a} behind that of ${b}? Both have the front ${p}, so nothing happens.`, { gone: [a, b] }); continue }
            const old = size[q]
            parent[p] = q
            behind[p] = old
            size[q] += size[p]
            y.join(a, b)
            yield draw(['find', 'hook'], `Train of ${a} behind that of ${b}. Only its front ${p} learns something: it stands ${places(old)} behind ${q}. That train is ${size[q]} long now.`, { now: y.of(a).filter((x) => y.of(a).indexOf(x) >= old) }, { now: [p], pair: [q] })
            continue
          }
          const k = y.between(a, b)
          answers.push(k)
          yield draw(['find', 'ask'], k < 0 ? `Between ${a} and ${b}? The fronts are ${p} and ${q}, two different trains: −1.` : a === b ? `Between wagon ${a} and itself there is nothing: 0.` : `Between ${a} and ${b}? They stand ${behind[a]} and ${behind[b]} behind the front ${p}. ${Math.abs(behind[a] - behind[b])} − 1 = ${wagons(k)}.`, k < 0 ? { bad: [a, b] } : { pair: [a, b], good: inBetween(y, a, b) }, k < 0 ? { bad: [a, b] } : { pair: [a, b] })
        }
        yield draw('end', `All orders are done, ${answers.length === 1 ? 'the answer goes' : 'the answers go'} back.`)
        return answers
      },
      code: {
        python: `
def wagons_between(n, orders):
    parent = list(range(n))                   #@ begin
    behind = [0] * n                          #@ begin
    size = [1] * n                            #@ begin

    def top(x):
        front, total = x, 0
        while parent[front] != front:
            total += behind[front]            #@ climb
            front = parent[front]
        while x != front:
            above, rest = parent[x], total - behind[x]
            parent[x] = front                 #@ climb
            behind[x] = total                 #@ climb
            x, total = above, rest
        return front

    answers = []
    for hook, a, b in orders:
        p, q = top(a), top(b)                 #@ find
        if not hook:
            between = max(0, abs(behind[a] - behind[b]) - 1)
            answers.append(between if p == q else -1)    #@ ask
        elif p != q:
            parent[p] = q                     #@ hook
            behind[p] = size[q]               #@ hook
            size[q] += size[p]                #@ hook
    return answers                            #@ end
`,
        js: `
function wagonsBetween(n, orders) {
  const parent = Array.from({ length: n }, (_, x) => x);    //@ begin
  const behind = Array(n).fill(0);                          //@ begin
  const size = Array(n).fill(1);                            //@ begin

  function top(x) {
    let front = x, total = 0;
    while (parent[front] !== front) {
      total += behind[front];                               //@ climb
      front = parent[front];
    }
    while (x !== front) {
      const above = parent[x], rest = total - behind[x];
      parent[x] = front;                                    //@ climb
      behind[x] = total;                                    //@ climb
      x = above;
      total = rest;
    }
    return front;
  }

  const answers = [];
  for (const [hook, a, b] of orders) {
    const p = top(a), q = top(b);                           //@ find
    if (!hook) {
      const between = Math.max(0, Math.abs(behind[a] - behind[b]) - 1);
      answers.push(p === q ? between : -1);                 //@ ask
    } else if (p !== q) {
      parent[p] = q;                                        //@ hook
      behind[p] = size[q];                                  //@ hook
      size[q] += size[p];                                   //@ hook
    }
  }
  return answers;                                           //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] parent, behind, size;

  static int top(int x) {
    int front = x, total = 0;
    while (parent[front] != front) {
      total += behind[front];                             //@ climb
      front = parent[front];
    }
    while (x != front) {
      int above = parent[x], rest = total - behind[x];
      parent[x] = front;                                  //@ climb
      behind[x] = total;                                  //@ climb
      x = above;
      total = rest;
    }
    return front;
  }

  static int[] wagonsBetween(int n, int[][] orders) {
    parent = new int[n];                                  //@ begin
    behind = new int[n];                                  //@ begin
    size = new int[n];                                    //@ begin
    for (int x = 0; x < n; x++) {
      parent[x] = x;                                      //@ begin
      size[x] = 1;                                        //@ begin
    }

    List<Integer> answers = new ArrayList<>();
    for (int[] order : orders) {
      int a = order[1], b = order[2];
      int p = top(a), q = top(b);                         //@ find
      if (order[0] == 0) {
        int between = Math.max(0, Math.abs(behind[a] - behind[b]) - 1);
        answers.add(p == q ? between : -1);               //@ ask
      } else if (p != q) {
        parent[p] = q;                                    //@ hook
        behind[p] = size[q];                              //@ hook
        size[q] += size[p];                               //@ hook
      }
    }
    return answers.stream().mapToInt(x -> x).toArray();   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <cstdlib>
#include <numeric>
#include <vector>
using namespace std;

struct Yard {
  vector<int> parent, behind, size;
  Yard(int n) : parent(n), behind(n, 0), size(n, 1) {     //@ begin
    iota(parent.begin(), parent.end(), 0);                //@ begin
  }
  int top(int x) {
    int front = x, total = 0;
    while (parent[front] != front) {
      total += behind[front];                             //@ climb
      front = parent[front];
    }
    while (x != front) {
      int above = parent[x], rest = total - behind[x];
      parent[x] = front;                                  //@ climb
      behind[x] = total;                                  //@ climb
      x = above;
      total = rest;
    }
    return front;
  }
};

vector<int> wagonsBetween(int n, const vector<vector<int>>& orders) {
  Yard y(n);
  vector<int> answers;
  for (const auto& order : orders) {
    int a = order[1], b = order[2];
    int p = y.top(a), q = y.top(b);                       //@ find
    if (order[0] == 0) {
      int between = max(0, abs(y.behind[a] - y.behind[b]) - 1);
      answers.push_back(p == q ? between : -1);           //@ ask
    } else if (p != q) {
      y.parent[p] = q;                                    //@ hook
      y.behind[p] = y.size[q];                            //@ hook
      y.size[q] += y.size[p];                             //@ hook
    }
  }
  return answers;                                         //@ end
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Gives the distance, not the wagons between', js: changed({ ask: 'p === q ? Math.abs(behind[a] - behind[b]) : -1' }) },
    { name: 'Takes 1 away even from a distance of 0', js: changed({ ask: 'p === q ? Math.abs(behind[a] - behind[b]) - 1 : -1' }) },
    { name: 'Hangs the train directly behind wagon b', js: changed({ hook: 'parent[p] = q; behind[p] = behind[b] + 1;' }) },
    { name: 'Takes the length after the move, not before', js: changed({ hook: 'parent[p] = q; size[q] += size[p]; behind[p] = size[q];' }) },
    { name: 'Counts only one wagon more after each move', js: changed({ hook: 'parent[p] = q; behind[p] = size[q]; size[q]++;' }) },
    { name: 'Shortens the ways without adding them up', js: changed({ climb: '' }) },
    { name: 'Hangs a train behind itself', js: changed({ same: 'true' }) },
    { name: 'Forgets to compare the trains', js: changed({ ask: 'Math.max(0, Math.abs(behind[a] - behind[b]) - 1)' }) },
  ],
  mistakes: [
    { title: 'Counting the two wagons or one of them', text: 'Places 2 and 5 are three apart, but only the places 3 and 4 lie between them. So take 1 from the difference, except when it is 0.', wrong: 'Gives the distance, not the wagons between', shows: { n: 3, orders: [[1, 1, 0], [1, 2, 0], [0, 0, 2]] } },
    { title: 'Hanging the train behind the named wagon', text: 'The order names any wagon of the train, but the new part always goes to its end. That is why the front has to know how long the train is.', wrong: 'Hangs the train directly behind wagon b', shows: { n: 3, orders: [[1, 1, 0], [1, 2, 0], [0, 0, 2]] } },
    { title: 'Changing the length too early', text: 'The first wagon of the new part stands behind all old ones, so it needs the old length. Only after that may both lengths be added.', wrong: 'Takes the length after the move, not before', shows: { n: 2, orders: [[1, 1, 0], [0, 0, 1]] } },
    { title: 'Shortening the way and losing the sum', text: 'A wagon that is hung directly below the front needs the sum of all numbers on its old way. The old number only said how far it was behind its former parent.', wrong: 'Shortens the ways without adding them up', shows: { n: 4, orders: [[1, 3, 2], [1, 2, 1], [1, 1, 0], [0, 3, 0], [0, 3, 0]] } },
    { title: 'Moving a train behind itself', text: 'Without a check the front becomes its own parent with a distance above 0, and the length doubles. Compare the two fronts before every move.', wrong: 'Hangs a train behind itself', shows: { n: 3, orders: [[1, 1, 0], [1, 0, 1], [1, 2, 0], [0, 1, 2]] } },
  ],
  questions: [
    { q: 'Why does the front of `b` always stay the front?', a: 'Because the new train is hung to the end, so nothing ever comes before it. That makes the front a good choice for the top of the group: its distance to itself is 0 for good.' },
    { q: 'May I hang the shorter train below the longer one to keep the ways short?', a: 'Yes, but then the front is no longer the top, and some distances become negative. It works if the top gets its place from the other side. Shortening the ways is enough here and easier to get right.' },
    { q: 'Can trains also be taken apart again?', a: 'Not with union-find, it only ever joins. For cutting and joining at any place you need a balanced tree for each train, such as a treap, which finds a place in log n steps.' },
    { q: 'Is a recursive climb not shorter?', a: 'It is, two or three lines. But if a train was always hung behind a single wagon, the first climb can be 100,000 calls deep, and in Python or Java the stack gives up long before that.' },
    { q: 'Which two things does a move leave alone?', a: 'The order of the wagons inside each train, and the numbers of all wagons that are not a front. That is the reason why it can be done in three lines.' },
  ],
  related: ['largest-group-after-each-link', 'when-is-everybody-connected', 'groups-with-an-undo-key', 'do-the-equations-fit-together'],
}
