const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const listed = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const blocks = (n) => (n === 1 ? '1 block' : `${n} blocks`)
// The shops are called A, B, C in the order in which they open
const name = (i) => (i < 26 ? String.fromCharCode(65 + i) : `${i + 1}`)
const shopsOf = (steps) => steps.filter(([kind]) => kind === 1).map(([, x, y]) => [x, y])
const walk = (x, y, [a, b]) => Math.abs(x - a) + Math.abs(y - b)
const MOST = 1000000, FAR = 1000000000
// The map of the town. In a wide one only the lines that are named in a step are drawn. `paint(x, y)` gives the colour of a corner.
const townOf = (steps) => {
  const line = (k) => { const all = [...new Set(steps.map((s) => s[k]))].sort((a, b) => a - b); return all.at(-1) < 12 ? range(0, all.at(-1) + 1) : all }
  const columns = line(1), rows = line(2), shops = shopsOf(steps)
  return (open, paint = () => null, here = null) => {
    const tone = {}
    const cells = rows.map((y, r) => columns.map((x, c) => {
      const asks = here && here[0] === x && here[1] === y, look = paint(x, y)
      if (asks || look) (tone[asks ? 'now' : look] ??= []).push([r, c])
      return `${shops.slice(0, open).map((s, i) => (s[0] === x && s[1] === y ? name(i) : '')).join('')}${asks ? '?' : ''}`
    }))
    return { top: columns.map(String), left: rows.map(String), rows: cells, tone }
  }
}
// The shops cut into halves by turns, by x + y and by x - y. leaf[i] is the node of shop i, the children of node k are 2k and 2k + 1.
const halves = (shops) => {
  let size = 1, width, side = 0
  while (size < shops.length) size *= 2
  const order = shops.map((_, i) => i), leaf = [], at = (i) => (side ? shops[i][0] - shops[i][1] : shops[i][0] + shops[i][1])
  for (width = size; width > 1; width /= 2, side = 1 - side) for (let s = 0; s < order.length; s += width) order.splice(s, width, ...order.slice(s, s + width).sort((a, b) => at(a) - at(b)))
  order.forEach((shop, place) => { leaf[shop] = size + place })
  return { size, order, leaf }
}

export default {
  rank: 13017,
  title: 'Nearest shop while shops open',
  known: ['nearest neighbour search', 'Manhattan distance'],
  also: ['k-d tree', 'closest point queries with insertions', 'dynamic nearest neighbour'],
  level: 'very hard',
  sections: ['geometry', 'offline-methods'],
  parts: { 'search-trees': 'search-from-the-root' },
  tags: ['tree', 'geometry', 'divide and conquer', 'offline queries'],
  topics: ['trees', 'segment-trees'],
  about: 'Shops open one after the other in a town of straight streets. In between people ask how many blocks it is to the nearest one.',

  task: [
    'A town is laid out like squared paper. The corner `[x, y]` lies `x` blocks to the east and `y` blocks to the south of the station. People walk along the streets, so from `[2, 5]` to `[4, 1]` it is 2 + 4 = 6 blocks.',
    'Each step has three numbers. `[1, x, y]` means that a shop opens at this corner, and it stays open. `[2, x, y]` means that somebody at this corner asks how many blocks it is to the nearest shop that is open by then.',
    'Return the answers in the order of the questions, and -1 where no shop is open yet. Several shops may open at the same corner.',
  ],
  call: {
    name: 'blocksToShops',
    takes: { steps: { type: 'int[][]', label: 'Steps', min: 0, max: MOST, least: 1, upTo: 100000, most: 10 } },
    gives: 'int[]',
    valid({ steps }) {
      if (steps.some((step) => step.length !== 3 || step[0] < 1 || step[0] > 2)) return 'Each step has three numbers, and the first one is 1 for a new shop or 2 for a question.'
    },
  },
  examples: [
    { in: { steps: [[1, 1, 0], [1, 9, 3], [2, 4, 3], [1, 4, 1], [1, 8, 6], [2, 4, 3], [2, 6, 5]] }, out: [5, 2, 3], why: 'At first the shop at 1, 0 is 3 + 3 = 6 blocks away and the one at 9, 3 only 5. Later somebody at the same corner has a shop 2 blocks away.' },
    { in: { steps: [[2, 5, 5], [1, 3, 7], [1, 3, 7], [2, 3, 7], [2, 0, 9]] }, out: [-1, 0, 5], why: 'The first question comes before any shop is open. The second one is asked right at a shop.' },
    { in: { steps: [[1, 0, 2], [1, 3, 9], [1, 7, 4], [1, 8, 8], [2, 4, 6], [2, 1, 6]] }, out: [4, 5], why: 'From 4, 6 it is 4 blocks to the shop at 3, 9. From 1, 6 it is 5 blocks to both shops on the left, at 0, 2 and at 3, 9.' },
  ],
  limits: [
    { is: '1 to 100,000 steps', so: 'With 50,000 shops and 50,000 questions there are 2.5 billion distances.' },
    { is: 'x and y from 0 to 1,000,000', so: 'The farthest way is 2,000,000 blocks. A table of all corners is out of reach.' },
  ],
  hints: [
    'You know all steps from the beginning. So you also know where shops will open later. What can you prepare with that?',
    'Cut the shops into two halves, each half again, and so on. For each part keep the limits within which its open shops lie. When can a whole part be left out for a question?',
    'All corners that are at most 5 blocks away form a square that stands on its tip. Its four edges are limits for x + y and for x − y. Use the same two numbers for your parts, and compare the gap in both.',
  ],
  asks: {
    views: { town: { type: 'grid', label: 'the town, x to the right and y down, from 0', look: 'map' } },
    *steps({ steps }) {
      const town = townOf(steps), spot = (...list) => (x, y) => list.find(([, a, b]) => a === x && b === y)?.[0] ?? null
      yield { say: 'The first two shops open, A at 1, 0 and B at 9, 3.', town: town(2, spot(['pair', 1, 0], ['pair', 9, 3])) }
      yield { say: 'Somebody at 4, 3 asks. It is 3 + 3 = 6 blocks to A and 5 + 0 = 5 to B. The answer is 5.', town: town(2, spot(['bad', 1, 0], ['good', 9, 3]), [4, 3]) }
      yield { say: 'In a straight line A would be nearer. But nobody can walk through the houses.', town: town(2, (x, y) => (x === 1 && y === 0 ? 'bad' : (x === 1 && y < 4) || (y === 3 && x > 0 && x < 4) ? 'gone' : null), [4, 3]) }
      yield { say: 'Two more shops open, C at 4, 1 and D at 8, 6.', town: town(4, spot(['pair', 4, 1], ['pair', 8, 6])) }
      yield { say: 'The same corner asks again. Now C is only 2 blocks away.', town: town(4, spot(['good', 4, 1]), [4, 3]) }
      yield { say: 'From 6, 5 the nearest shop is D, with 2 + 1 = 3 blocks. All answers: 5, 2 and 3.', town: town(4, spot(['good', 8, 6]), [6, 5]) }
    },
  },
  hidden: [
    { name: 'A question and no shop', in: { steps: [[2, 4, 4]] }, breaks: 'Taking 0 or a huge number for an answer. No shop is open, so it is -1.', catches: ['Says 0 as long as no shop is open'] },
    { name: 'From one end to the other', in: { steps: [[1, 0, 0], [2, 1000000, 1000000], [1, 1000000, 0], [2, 0, 1000000], [2, 1000000, 999999]] }, breaks: 'Beginning with 1,000,000 as the best distance. Here it is twice as far.' },
    { name: 'The straight line deceives', in: { steps: [[1, 3, 3], [1, 0, 5], [2, 0, 0]] }, breaks: 'Choosing the shop that is nearest in a straight line. The one at 3, 3 is, but to walk there takes 6 blocks and not 5.', catches: ['Chooses as the crow flies'] },
    { name: 'Nearly the same way', in: { steps: [[1, 4, 8], [1, 2, 7], [2, 6, 0]] }, breaks: 'Comparing squares of straight lines. 65 is less than 68, but on foot the shop at 2, 7 is 11 blocks away and the other one 10.', catches: ['Chooses as the crow flies'] },
    { name: 'The near one opens last', in: { steps: [[1, 9, 9], [2, 2, 2], [1, 2, 3], [2, 2, 2]] }, breaks: 'Counting a shop that is not open yet. Who knows all steps from the beginning has to keep the later ones shut.', catches: ['Counts shops that open later'] },
    { name: 'Right behind the cut', in: { steps: [[1, 0, 0], [1, 1, 8], [1, 5, 4], [1, 9, 5], [2, 4, 4], [2, 3, 1]] }, breaks: 'Going only into the half in which the question lies. The nearest shop can be just on the other side.', catches: ['Stays on its side of each cut'] },
    { name: 'The next square is nearer', in: { steps: [[1, 0, 0], [1, 5, 4], [1, 9, 9], [1, 0, 9], [2, 4, 4]] }, breaks: 'Stopping at the first square of the map that has a shop. The one at 0, 0 lies in the same square, but 5, 4 is right next door.', catches: ['Stops at the first square that has a shop'] },
    { name: 'A long box', in: { steps: [[1, 8, 5], [1, 7, 2], [1, 6, 4], [2, 3, 6]] }, breaks: 'Judging a part by its middle. Two shops far apart have their middle where neither of them is.', catches: ['Measures to the middle of a box'] },
    { name: 'All on one corner', in: { steps: [[1, 7, 7], [1, 7, 7], [1, 7, 7], [2, 7, 7], [1, 7, 7], [1, 7, 7], [2, 7, 8]] }, breaks: 'Cutting until all coordinates in a part are different. They never are, and the answer 0 is not the same as no answer.' },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Measuring the way to each open shop for each question. That is more than a billion ways here.', catches: ['measure-all: js, python, java', 'Measures to the middle of a box'], near: ['measure-all: cpp'] },
    { name: 'Largest size, all shops first', size: 100000, make: 'worst', breaks: 'Measuring every way. The first question already has 50,000 shops before it, and so has each one after it.', catches: ['measure-all'] },
    { name: 'Largest size, a crowded quarter', size: 100000, make: (r, n) => ({ steps: [[1, MOST, MOST], ...r.list(n - 1, (i) => [i < n >> 1 ? 1 : 2, r.int(0, 3000), r.int(0, 3000)])] }), breaks: 'Dividing the town into squares of equal size. All shops but one lie in the same square.', catches: ['measure-all', 'squares'] },
    { name: 'Largest size, most open at the end', size: 100000, make: (r, n) => ({ steps: [[1, 0, 0], ...r.list(n - 1, (i) => (i < n >> 1 ? [2, r.int(900000, MOST), r.int(900000, MOST)] : [1, r.int(0, MOST), r.int(0, MOST)]))] }), breaks: 'Going through empty squares. While the questions are asked, only the shop at 0, 0 is open, on the other side of the town.', catches: ['squares'] },
    { name: 'Largest size, a diagonal row of shops', size: 100000, make: (r, n) => {
      const s = n >> 1, c = (i) => Math.floor((i * MOST) / s)
      return { steps: [...r.shuffle(range(0, s)).map((i) => [1, c(i), c(i)]), ...r.list(n - s, () => [2, r.int(0, MOST), r.int(0, MOST)])] }
    }, breaks: 'Cutting by x and by y. Then the box around a part of the row has an empty corner that is nearer than any of its shops, and no box can be left out.', catches: ['measure-all', 'squares'] },
    { name: 'Largest size, all equally far', size: 100000, make: (r, n) => {
      const s = Math.floor(n * 0.9), half = MOST / 2
      return { steps: r.list(n, (i) => {
        if (i >= s) return [2, half + r.int(-9, 9), half + r.int(-9, 9)]
        const a = r.int(-half, half)
        return [1, half + a, i % 2 ? Math.abs(a) : MOST - Math.abs(a)]
      }) }
    }, breaks: 'Hoping that one shop is clearly the nearest. All of them stand around the questions, 500,000 blocks away.', catches: ['measure-all: js, python, java', 'squares'], near: ['measure-all: cpp'] },
  ],
  random(r, n) {
    if (n !== undefined && n >= 60) return { steps: range(0, n).map((i) => [i < 2 ? 1 : 1 + (i % 2), r.int(0, MOST), r.int(0, MOST)]) }
    const top = r.pick([3, 9, 9, 30])
    return { steps: range(0, n ?? r.int(1, 10)).map((i) => [r.chance(i < 4 ? 0.8 : 0.4) ? 1 : 2, r.int(0, top), r.int(0, top)]) }
  },
  worst: (n) => ({ steps: range(0, n).map((i) => [i < n >> 1 ? 1 : 2, (i * 618034) % (MOST + 1), (i * 414217) % (MOST + 1)]) }),

  approaches: [
    {
      id: 'measure-all',
      name: 'Measure the way to each open shop',
      time: 'O(q · s)', space: 'O(s)', growth: false,
      cost: 'With s shops and q questions: each question goes through all shops that are open by then. 50,000 questions after 50,000 shops make 2.5 billion ways.',
      idea: ['Write down each shop when it opens. For a question go through this list, add the difference in x and the difference in y for each shop, and keep the smallest sum.'],
      right: 'The list holds the shops that are open at this moment, no more and no fewer. Each of them is measured, so the smallest sum belongs to the nearest one. If the list is empty, nothing is measured and the answer stays -1.',
      use: 'For a few thousand steps. No preparation is needed, and any other way of measuring can be put in.',
      views: { town: { type: 'grid', label: 'the town, x to the right and y down, from 0', look: 'map' }, ways: { type: 'map', label: 'blocks to each open shop' } },
      *steps({ steps }) {
        const town = townOf(steps), shops = shopsOf(steps), answers = []
        let open = 0
        for (const [kind, x, y] of steps) {
          if (kind === 1) {
            open++
            yield { at: 'open', say: `Shop ${name(open - 1)} opens at ${x}, ${y} and goes onto the list.`, town: town(open, (a, b) => (a === x && b === y ? 'pair' : null)), ways: { pairs: [] } }
            continue
          }
          const ways = shops.slice(0, open).map((s) => walk(x, y, s)), best = open ? Math.min(...ways) : -1, first = ways.indexOf(best)
          answers.push(best)
          yield { at: open ? ['ask', 'measure', 'better'] : 'ask', say: open ? `${open === 1 ? 'One way is' : `${open} ways are`} measured from ${x}, ${y}. ${open === 1 ? 'It has' : 'The shortest has'} ${blocks(best)}, to ${name(first)}.` : `Somebody at ${x}, ${y} asks, but the list is empty. The answer is -1.`, vars: { best }, town: town(open, (a, b) => (open && a === shops[first][0] && b === shops[first][1] ? 'good' : null), [x, y]), ways: { pairs: ways.map((w, i) => [name(i), w]), tone: open ? { good: [name(first)] } : {} } }
        }
        yield { at: 'done', say: answers.length ? `All steps are done. The answers are ${listed(answers)}.` : 'All steps are done. Nobody has asked.', town: town(open), ways: { pairs: [] } }
        return answers
      },
      code: {
        python: `
def blocks_to_shops(steps):
    shops, answers = [], []
    for kind, x, y in steps:
        if kind == 1:
            shops.append((x, y))             #@ open
            continue
        best = -1                            #@ ask
        for a, b in shops:
            way = abs(x - a) + abs(y - b)    #@ measure
            if best < 0 or way < best:
                best = way                   #@ better
        answers.append(best)
    return answers                           #@ done
`,
        js: `
function blocksToShops(steps) {
  const shops = [], answers = [];
  for (const [kind, x, y] of steps) {
    if (kind === 1) {
      shops.push([x, y]);                    //@ open
      continue;
    }
    let best = -1;                           //@ ask
    for (const [a, b] of shops) {
      const way = Math.abs(x - a) + Math.abs(y - b);   //@ measure
      if (best < 0 || way < best) best = way;   //@ better
    }
    answers.push(best);
  }
  return answers;                            //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] blocksToShops(int[][] steps) {
    List<int[]> shops = new ArrayList<>();
    List<Integer> answers = new ArrayList<>();
    for (int[] step : steps) {
      int x = step[1], y = step[2];
      if (step[0] == 1) {
        shops.add(new int[] {x, y});         //@ open
        continue;
      }
      int best = -1;                         //@ ask
      for (int[] shop : shops) {
        int way = Math.abs(x - shop[0]) + Math.abs(y - shop[1]);   //@ measure
        if (best < 0 || way < best) best = way;   //@ better
      }
      answers.add(best);
    }
    return answers.stream().mapToInt(Integer::intValue).toArray();   //@ done
  }
}
`,
        cpp: `
#include <cstdlib>
#include <utility>
#include <vector>
using namespace std;

vector<int> blocksToShops(const vector<vector<int>>& steps) {
  vector<pair<int, int>> shops;
  vector<int> answers;
  for (const auto& step : steps) {
    int x = step[1], y = step[2];
    if (step[0] == 1) {
      shops.push_back({x, y});               //@ open
      continue;
    }
    int best = -1;                           //@ ask
    for (const auto& [a, b] : shops) {
      int way = abs(x - a) + abs(y - b);     //@ measure
      if (best < 0 || way < best) best = way;   //@ better
    }
    answers.push_back(best);
  }
  return answers;                            //@ done
}
`,
      },
    },
    {
      id: 'squares',
      name: 'Divide the town into squares of equal size',
      time: 'O(q · s)', space: 'O(s)', growth: false,
      cost: 'If the shops are spread evenly, there is about one in each square, and a question looks at a few squares. But if all crowd in one quarter, or only one is open far away, each question looks at up to s shops or squares.',
      idea: [
        'Lay squares over the town, about as many as there will be shops, and note for each square which open shops lie in it.',
        'A question begins in its own square. Then it goes round and round in rings of squares, farther and farther out. When the best way found is not longer than the distance to the next ring, nothing out there can be shorter.',
      ],
      right: 'Whoever leaves ring number r has crossed at least r whole squares, which is more than r times their side in blocks. So if a shop is at most that far away, all shops in later rings are farther. Before that no ring is left out, and each square on a ring is looked at.',
      use: 'When you know that the points are spread evenly, such as trees in a forest. Then it is hard to beat.',
      views: { town: { type: 'grid', label: 'the town, x to the right and y down, from 0', look: 'map' } },
      *steps({ steps }) {
        const town = townOf(steps), shops = shopsOf(steps), answers = [], squares = new Map()
        const k = Math.floor(Math.sqrt(Math.max(0, shops.length - 1))) + 1, side = Math.floor(Math.max(...steps.map(([, x, y]) => Math.max(x, y))) / k) + 1
        const on = (v) => Math.floor(v / side)
        let open = 0
        yield { at: 'side', say: `${shops.length === 1 ? 'One shop' : `${shops.length} shops`} will open in all, so ${k} times ${k} ${k === 1 ? 'square is' : 'squares are'} enough. Each has a side of ${blocks(side)}.`, vars: { k, side }, town: town(0, (x, y) => ((on(x) + on(y)) % 2 ? 'kept' : null)) }
        for (const [kind, x, y] of steps) {
          const a = on(x), b = on(y)
          if (kind === 1) {
            const key = b * k + a
            squares.set(key, [...(squares.get(key) ?? []), open++])
            yield { at: 'open', say: `Shop ${name(open - 1)} opens at ${x}, ${y} and is noted in its square${squares.get(key).length > 1 ? `, beside ${listed(squares.get(key).slice(0, -1).map(name))}` : ''}.`, vars: {}, town: town(open, (p, q) => (p === x && q === y ? 'pair' : on(p) === a && on(q) === b ? 'now' : null)) }
            continue
          }
          let best = FAR, who = null, stopped = false, last = 0
          for (let ring = 0; ring < k && !stopped; ring++) {
            const away = (p, q) => Math.max(Math.abs(on(p) - a), Math.abs(on(q) - b)), met = []
            for (let i = 0; i < open; i++) if (away(...shops[i]) === ring) { met.push(i); const way = walk(x, y, shops[i]); if (way < best) { best = way; who = i } }
            stopped = best <= ring * side; last = ring
            const where = ring ? `Ring ${ring} around it` : `The square of ${x}, ${y}`
            yield { at: ['ring', ...(met.length ? ['measure'] : []), 'stop', ...(stopped ? ['give'] : [])], say: `${where} ${met.length ? `has ${listed(met.map(name))}. The best so far is ${best}` : 'has no open shop'}. ${stopped ? `Farther out it is more than ${ring * side}, so stop.` : ring + 1 < k ? `Farther out it can be ${blocks(ring * side + 1)}, so go on.` : 'There are no more rings.'}`, vars: { ring, ...(who === null ? {} : { best }) }, town: town(open, (p, q) => (who !== null && p === shops[who][0] && q === shops[who][1] ? 'good' : away(p, q) === ring ? 'pair' : away(p, q) < ring ? 'kept' : null), [x, y]) }
          }
          answers.push(who === null ? -1 : best)
          if (!stopped) yield { at: 'end', say: who === null ? 'No shop was found in any square. The answer is -1.' : `The whole town was looked at. The answer is ${best}.`, vars: { ring: last, ...(who === null ? {} : { best }) }, town: town(open, (p, q) => (who !== null && p === shops[who][0] && q === shops[who][1] ? 'good' : null), [x, y]) }
        }
        yield { at: 'done', say: answers.length ? `All steps are done. The answers are ${listed(answers)}.` : 'All steps are done. Nobody has asked.', vars: {}, town: town(open) }
        return answers
      },
      code: {
        python: `
from math import isqrt

FAR = 10 ** 9


def blocks_to_shops(steps):
    shops = sum(kind == 1 for kind, x, y in steps)
    k = isqrt(max(0, shops - 1)) + 1         #@ side
    side = max(max(x, y) for kind, x, y in steps) // k + 1   #@ side
    squares = [[] for _ in range(k * k)]
    answers = []
    for kind, x, y in steps:
        if kind == 1:
            squares[y // side * k + x // side].append((x, y))   #@ open
        else:
            answers.append(nearest(squares, k, side, x, y))
    return answers                           #@ done


def nearest(squares, k, side, x, y):
    a, b, best = x // side, y // side, FAR
    for ring in range(k):                    #@ ring
        for row in range(max(0, b - ring), min(k, b + ring + 1)):
            step = 1 if abs(row - b) == ring else 2 * ring
            for column in range(a - ring, a + ring + 1, step):
                if 0 <= column < k:
                    for p, q in squares[row * k + column]:
                        best = min(best, abs(x - p) + abs(y - q))   #@ measure
        if best <= ring * side:              #@ stop
            return best                      #@ give
    return best if best < FAR else -1        #@ end
`,
        js: `
const FAR = 1e9;

function blocksToShops(steps) {
  let shops = 0, widest = 0;
  for (const [kind, x, y] of steps) {
    if (kind === 1) shops++;
    widest = Math.max(widest, x, y);
  }
  const k = Math.floor(Math.sqrt(Math.max(0, shops - 1))) + 1;   //@ side
  const side = Math.floor(widest / k) + 1;   //@ side
  const squares = Array.from({ length: k * k }, () => []);
  const on = (v) => Math.floor(v / side);

  const nearest = (x, y) => {
    const a = on(x), b = on(y);
    let best = FAR;
    for (let ring = 0; ring < k; ring++) {   //@ ring
      for (let row = Math.max(0, b - ring); row <= Math.min(k - 1, b + ring); row++) {
        const step = Math.abs(row - b) === ring ? 1 : 2 * ring;
        for (let column = a - ring; column <= a + ring; column += step) {
          if (column < 0 || column >= k) continue;
          for (const [p, q] of squares[row * k + column]) {
            best = Math.min(best, Math.abs(x - p) + Math.abs(y - q));   //@ measure
          }
        }
      }
      if (best <= ring * side) {             //@ stop
        return best;                         //@ give
      }
    }
    return best < FAR ? best : -1;           //@ end
  };

  const answers = [];
  for (const [kind, x, y] of steps) {
    if (kind === 1) {
      squares[on(y) * k + on(x)].push([x, y]);   //@ open
    } else {
      answers.push(nearest(x, y));
    }
  }
  return answers;                            //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static final int FAR = 1_000_000_000;

  static int[] blocksToShops(int[][] steps) {
    int shops = 0, widest = 0;
    for (int[] step : steps) {
      if (step[0] == 1) shops++;
      widest = Math.max(widest, Math.max(step[1], step[2]));
    }
    int k = (int) Math.sqrt(Math.max(0, shops - 1)) + 1;   //@ side
    int side = widest / k + 1;               //@ side
    List<List<int[]>> squares = new ArrayList<>();
    for (int i = 0; i < k * k; i++) squares.add(new ArrayList<>());
    List<Integer> answers = new ArrayList<>();
    for (int[] step : steps) {
      int x = step[1], y = step[2];
      if (step[0] == 1) {
        squares.get(y / side * k + x / side).add(new int[] {x, y});   //@ open
      } else {
        answers.add(nearest(squares, k, side, x, y));
      }
    }
    return answers.stream().mapToInt(Integer::intValue).toArray();   //@ done
  }

  static int nearest(List<List<int[]>> squares, int k, int side, int x, int y) {
    int a = x / side, b = y / side, best = FAR;
    for (int ring = 0; ring < k; ring++) {   //@ ring
      for (int row = Math.max(0, b - ring); row <= Math.min(k - 1, b + ring); row++) {
        int step = Math.abs(row - b) == ring ? 1 : 2 * ring;
        for (int column = a - ring; column <= a + ring; column += step) {
          if (column < 0 || column >= k) continue;
          for (int[] shop : squares.get(row * k + column)) {
            best = Math.min(best, Math.abs(x - shop[0]) + Math.abs(y - shop[1]));   //@ measure
          }
        }
      }
      if (best <= ring * side) {             //@ stop
        return best;                         //@ give
      }
    }
    return best < FAR ? best : -1;           //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <cmath>
#include <utility>
#include <vector>
using namespace std;

const int FAR_AWAY = 1000000000;

int nearest(const vector<vector<pair<int, int>>>& squares, int k, int side, int x, int y) {
  int a = x / side, b = y / side, best = FAR_AWAY;
  for (int ring = 0; ring < k; ring++) {     //@ ring
    for (int row = max(0, b - ring); row <= min(k - 1, b + ring); row++) {
      int step = abs(row - b) == ring ? 1 : 2 * ring;
      for (int column = a - ring; column <= a + ring; column += step) {
        if (column < 0 || column >= k) continue;
        for (const auto& [p, q] : squares[row * k + column]) {
          best = min(best, abs(x - p) + abs(y - q));   //@ measure
        }
      }
    }
    if (best <= ring * side) {               //@ stop
      return best;                           //@ give
    }
  }
  return best < FAR_AWAY ? best : -1;        //@ end
}

vector<int> blocksToShops(const vector<vector<int>>& steps) {
  int shops = 0, widest = 0;
  for (const auto& step : steps) {
    if (step[0] == 1) shops++;
    widest = max({widest, step[1], step[2]});
  }
  int k = (int) sqrt((double) max(0, shops - 1)) + 1;   //@ side
  int side = widest / k + 1;                 //@ side
  vector<vector<pair<int, int>>> squares(k * k);
  vector<int> answers;
  for (const auto& step : steps) {
    int x = step[1], y = step[2];
    if (step[0] == 1) {
      squares[y / side * k + x / side].push_back({x, y});   //@ open
    } else {
      answers.push_back(nearest(squares, k, side, x, y));
    }
  }
  return answers;                            //@ done
}
`,
      },
    },
    {
      id: 'boxes-on-their-tip',
      name: 'Halve the shops, in boxes that stand on their tip',
      time: 'O(s log² s + q · √s)', space: 'O(s)', growth: false,
      cost: 'Sorting for the cuts takes all s shops once on each of 16 levels. A question opens a box only if it reaches over an edge of the free square around it. Of four parts at most two do, so about √s boxes. With 50,000 shops it was about 20 on average.',
      idea: [
        'All steps are known, so build a tree over all shops that will ever open. Cut them into halves, and each half again. Nothing ever has to be rebuilt. At each node note the limits of the shops that are open below it. An opening shop widens the limits on its way up, until it comes to a box that holds its corner already.',
        'Which limits? All corners less than `d` blocks away form a square that stands on its tip, and its edges are values of `x + y` and `x − y`. So cut by these two in turns and keep their limits. Then the boxes stand on their tips too, and the distance to a box is the larger of the two gaps.',
        'A question looks into the nearer half first. If the other box is not nearer than the best shop so far, all its shops are left out with one comparison.',
      ],
      right: 'If a and b are the differences in x and y, the way |a| + |b| is the larger one of |a + b| and |a − b|. So no shop of a box can be nearer than the gap to its limits. A box that stays shut has a gap at least as large as the best way found, and nothing better is lost. Shops that are not open yet have widened no box, so they are never found. A box with a single corner has exactly the distance of its shop.',
      use: 'For nearest places on a map, also if they crowd somewhere, as long as all places are known before.',
      views: { town: { type: 'grid', label: 'the town, x to the right and y down, from 0', look: 'map' }, tree: { type: 'tree', label: 'cut by x + y and by x − y in turns, with blocks' } },
      *steps({ steps }) {
        const shops = shopsOf(steps), { size, order, leaf } = halves(shops), town = townOf(steps), answers = []
        const box = range(0, 2 * size).map(() => [FAR, -FAR, FAR, -FAR])
        const gap = (k, u, v) => Math.max(box[k][0] - u, u - box[k][1], box[k][2] - v, v - box[k][3])
        const level = (k) => Math.floor(Math.log2(k)), leaves = (k) => { let a = k, b = k; while (a < size) { a *= 2; b = 2 * b + 1 } return order.slice(a - size, b - size + 1) }
        const nodes = shops.length ? range(1, 2 * size).filter((k) => leaves(k).length) : [], place = new Map(nodes.map((k, i) => [k, i])), empty = (k) => box[k][0] === FAR
        const tree = (notes = {}, tone = {}) => ({ cells: nodes.map((k) => (k >= size ? name(order[k - size]) : level(k) % 2 ? '−' : '+')), kids: nodes.map((k) => [place.get(2 * k) ?? null, place.get(2 * k + 1) ?? null]), root: nodes.length ? 0 : [], notes: Object.fromEntries(Object.entries(notes).map(([k, t]) => [place.get(+k), `${t}`])), tone: Object.fromEntries(Object.entries({ ...tone, gone: [...(tone.gone ?? []), ...nodes.filter((k) => empty(k))] }).map(([t, ks]) => [t, [...new Set(ks)].filter((k) => place.has(k)).map((k) => place.get(k))])) })
        const within = (k, x, y) => gap(k, x + y, x - y) <= 0
        const open = (k) => leaves(k).filter((i) => !empty(leaf[i])), what = (k) => (open(k).length === 1 ? `shop ${name(open(k)[0])}` : `the box with ${listed(open(k).map(name).sort())}`)
        let opened = 0
        const ask = steps.find(([kind]) => kind === 2) ?? steps[0]
        yield { at: 'turn', say: 'The corners up to 3 blocks away form a square on its tip. Its edges are values of x + y and x − y. So these two numbers are taken for each shop.', vars: {}, town: town(0, (x, y) => (walk(x, y, [ask[1], ask[2]]) <= 3 ? 'pair' : null), [ask[1], ask[2]]), tree: tree() }
        yield { at: 'cut', say: shops.length > 1 ? `All ${shops.length} shops that will ever open go into the tree: ${listed(order.map(name))}. Cut by x + y at the top, by x − y below that. They are still shut.` : `${shops.length ? 'Only one shop' : 'No shop'} will ever open, so nothing has to be cut.`, town: town(shops.length, (x, y) => (shops.some(([a, b]) => a === x && b === y) ? 'gone' : null)), tree: tree() }
        for (const [kind, x, y] of steps) {
          const u = x + y, v = x - y
          if (kind === 1) {
            const way = []
            for (let k = leaf[opened]; k && gap(k, u, v) > 0; k >>= 1) { way.push(k); box[k] = [Math.min(box[k][0], u), Math.max(box[k][1], u), Math.min(box[k][2], v), Math.max(box[k][3], v)] }
            opened++
            const [lu, hu, lv, hv] = box[1]
            yield { at: ['open', 'widen'], say: `${name(opened - 1)} opens at ${x}, ${y}. ${!way.length ? 'Another shop stands there already, so no box changes.' : way.at(-1) === 1 ? (way.length > 1 ? `The boxes above it are widened. The top one now goes from ${lu} to ${hu} in x + y and from ${lv} to ${hv} in x − y.` : 'Its box is this one corner.') : `${way.length === 1 ? 'Its box is this corner' : `${way.length} boxes are widened`}. The next one above holds this corner already, so nothing changes from there on.`}`, vars: {}, town: town(opened, (p, q) => (p === x && q === y ? 'now' : within(1, p, q) ? 'kept' : null)), tree: tree({}, { now: way }) }
            continue
          }
          if (!opened) { answers.push(-1); yield { at: 'none', say: `Somebody at ${x}, ${y} asks, but no shop is open yet. The answer is -1.`, vars: {}, town: town(0, undefined, [x, y]), tree: tree() }; continue }
          let best = FAR, who = null
          const notes = {}, shut = []
          const paint = (near, other) => (p, q) => (who !== null && p === shops[who][0] && q === shops[who][1] ? 'good' : near && within(near, p, q) ? 'pair' : other && within(other, p, q) ? 'kept' : null)
          const free = (k) => (p, q) => (p === shops[who][0] && q === shops[who][1] ? 'good' : walk(p, q, [x, y]) < best ? 'now' : within(k, p, q) ? 'gone' : null)
          function* look(k) {
            let near = 2 * k, other = near + 1
            if (gap(other, u, v) < gap(near, u, v)) [near, other] = [other, near]
            const [g, h] = [near, other].map((c) => gap(c, u, v)), was = best
            notes[near] = g < 0 ? 0 : g
            if (!empty(other)) notes[other] = h < 0 ? 0 : h
            if (near >= size) {
              const marks = k === 1 ? ['ask', 'look'] : ['look']
              if (g < best) { best = g; who = order[near - size]; marks.push('nearer', 'shop') }
              const more = h < best
              if (more) { best = h; who = order[other - size]; marks.push('other', 'shop') }
              marks.push('skip')
              if (best === was || g >= was) shut.push(near)
              shut.push(other)
              yield { at: [...new Set(marks)], say: `${k === 1 ? `From ${x}, ${y} it` : 'It'} is ${blocks(g)} to ${name(order[near - size])}${empty(other) ? order[other - size] === undefined ? '' : `, and ${name(order[other - size])} is not open yet` : ` and ${h} to ${name(order[other - size])}`}. ${g < was ? `The best so far is ${best}.` : `That does not beat ${best}.`}`, vars: { best }, town: town(opened, paint(), [x, y]), tree: tree(notes, { good: [leaf[who]], now: [k], gone: shut }) }
              return
            }
            const where = open(near).length === 1 ? `is ${blocks(g)} away` : g <= 0 ? 'lies around it' : `begins ${blocks(g)} away`
            yield { at: k === 1 ? ['ask', 'look'] : 'look', say: `${k === 1 ? `Somebody at ${x}, ${y} asks. ` : ''}${what(near)[0].toUpperCase()}${what(near).slice(1)} ${where}, ${empty(other) ? 'and nothing is open in the other half' : `${what(other)} ${h <= 0 ? 'too' : `${h} away`}`}. ${empty(other) ? 'So look there.' : 'The nearer one first.'}`, vars: who === null ? {} : { best }, town: town(opened, paint(near, empty(other) ? null : other), [x, y]), tree: tree(notes, { now: [k], pair: [near], kept: [other], ...(who === null ? {} : { good: [leaf[who]] }) }) }
            if (g < best) yield* look(near)
            else shut.push(near)
            if (empty(other)) return
            if (h < best) {
              yield { at: ['skip', 'other'], say: `${what(other)[0].toUpperCase()}${what(other).slice(1)} ${h <= 0 ? 'lies around the question' : `begins ${blocks(h)} away`}, and the best so far is ${best}. So look there as well.`, vars: { best }, town: town(opened, paint(null, other), [x, y]), tree: tree(notes, { now: [other], good: [leaf[who]], gone: shut }) }
              yield* look(other)
            } else {
              shut.push(...nodes.filter((c) => { let a = c; while (a > other) a >>= 1; return a === other }))
              yield { at: 'skip', say: `${what(other)[0].toUpperCase()}${what(other).slice(1)} ${open(other).length === 1 ? 'is' : 'begins'} ${blocks(h)} away, and the best is ${best}. It does not reach into the free square, so it stays shut.`, vars: { best }, town: town(opened, free(other), [x, y]), tree: tree(notes, { good: [leaf[who]], gone: shut }) }
            }
          }
          if (size > 1) yield* look(1)
          else { best = gap(1, u, v); who = 0; yield { at: ['ask', 'shop'], say: `There is only one shop, and from ${x}, ${y} it is ${blocks(best)} away.`, vars: {}, town: town(opened, paint(), [x, y]), tree: tree({ 1: best }, { good: [1] }) } }
          answers.push(best)
        }
        yield { at: 'done', say: answers.length ? `All steps are done. The answers are ${listed(answers)}.` : 'All steps are done. Nobody has asked.', vars: {}, town: town(opened), tree: tree() }
        return answers
      },
      code: {
        python: `
FAR = 10 ** 9


def blocks_to_shops(steps):
    shops = [(x + y, x - y) for kind, x, y in steps if kind == 1]   #@ turn
    size, leaf = cut_in_halves(shops)        #@ cut
    low_u, high_u = [FAR] * (2 * size), [-FAR] * (2 * size)
    low_v, high_v = [FAR] * (2 * size), [-FAR] * (2 * size)

    def gap(node, u, v):
        return max(low_u[node] - u, u - high_u[node], low_v[node] - v, v - high_v[node])

    def look(node, u, v, best):
        if node >= size:
            return gap(node, u, v)           #@ shop
        near, other = 2 * node, 2 * node + 1
        gap_near, gap_other = gap(near, u, v), gap(other, u, v)   #@ look
        if gap_other < gap_near:
            near, other, gap_near, gap_other = other, near, gap_other, gap_near
        if gap_near < best:
            best = look(near, u, v, best)    #@ nearer
        if gap_other < best:                 #@ skip
            best = look(other, u, v, best)   #@ other
        return best

    answers, opened = [], 0
    for kind, x, y in steps:
        u, v = x + y, x - y
        if kind == 1:
            node = leaf[opened]              #@ open
            opened += 1
            while node and gap(node, u, v) > 0:
                low_u[node], high_u[node] = min(low_u[node], u), max(high_u[node], u)   #@ widen
                low_v[node], high_v[node] = min(low_v[node], v), max(high_v[node], v)   #@ widen
                node //= 2
        elif opened:
            answers.append(look(1, u, v, FAR))   #@ ask
        else:
            answers.append(-1)               #@ none
    return answers                           #@ done


def cut_in_halves(shops):
    size = 1
    while size < len(shops):
        size *= 2
    order, width = list(range(len(shops))), size
    value, other = [u for u, v in shops], [v for u, v in shops]
    while width > 1:
        for start in range(0, len(shops), width):
            part = order[start:start + width]
            order[start:start + width] = sorted(part, key=value.__getitem__)
        width, value, other = width // 2, other, value
    leaf = [0] * len(shops)
    for place, shop in enumerate(order):
        leaf[shop] = size + place
    return size, leaf
`,
        js: `
const FAR = 1e9;

function blocksToShops(steps) {
  const shops = [];
  for (const [kind, x, y] of steps) if (kind === 1) shops.push([x + y, x - y]);   //@ turn
  const [size, leaf] = cutInHalves(shops);   //@ cut
  const all = (value) => new Int32Array(2 * size).fill(value);
  const lowU = all(FAR), highU = all(-FAR), lowV = all(FAR), highV = all(-FAR);

  const gap = (node, u, v) =>
    Math.max(lowU[node] - u, u - highU[node], lowV[node] - v, v - highV[node]);

  const look = (node, u, v, best) => {
    if (node >= size) return gap(node, u, v);   //@ shop
    let near = 2 * node, other = near + 1;
    let gapNear = gap(near, u, v), gapOther = gap(other, u, v);   //@ look
    if (gapOther < gapNear) {
      [near, other] = [other, near];
      [gapNear, gapOther] = [gapOther, gapNear];
    }
    if (gapNear < best) best = look(near, u, v, best);   //@ nearer
    if (gapOther < best) {                   //@ skip
      best = look(other, u, v, best);        //@ other
    }
    return best;
  };

  const answers = [];
  let opened = 0;
  for (const [kind, x, y] of steps) {
    const u = x + y, v = x - y;
    if (kind === 1) {
      let node = leaf[opened++];             //@ open
      for (; node && gap(node, u, v) > 0; node >>= 1) {
        lowU[node] = Math.min(lowU[node], u);   //@ widen
        highU[node] = Math.max(highU[node], u);   //@ widen
        lowV[node] = Math.min(lowV[node], v);   //@ widen
        highV[node] = Math.max(highV[node], v);   //@ widen
      }
    } else if (opened) {
      answers.push(look(1, u, v, FAR));      //@ ask
    } else {
      answers.push(-1);                      //@ none
    }
  }
  return answers;                            //@ done
}

function cutInHalves(shops) {
  let size = 1;
  while (size < shops.length) size *= 2;
  const order = shops.map((_, shop) => shop);
  for (let width = size, side = 0; width > 1; width /= 2, side = 1 - side) {
    for (let start = 0; start < shops.length; start += width) {
      const part = order.slice(start, start + width);
      part.sort((a, b) => shops[a][side] - shops[b][side]);
      part.forEach((shop, i) => { order[start + i] = shop; });
    }
  }
  const leaf = [];
  order.forEach((shop, place) => { leaf[shop] = size + place; });
  return [size, leaf];
}
`,
        java: `
import java.util.*;

class Solution {
  static final int FAR = 1_000_000_000;
  static int size;
  static int[] leaf, lowU, highU, lowV, highV;

  static int[] blocksToShops(int[][] steps) {
    List<int[]> shops = new ArrayList<>();
    for (int[] s : steps) if (s[0] == 1) shops.add(new int[] {s[1] + s[2], s[1] - s[2]});   //@ turn
    cutInHalves(shops);                      //@ cut
    lowU = filled(FAR);
    highU = filled(-FAR);
    lowV = filled(FAR);
    highV = filled(-FAR);
    int[] answers = new int[steps.length - shops.size()];
    int opened = 0, asked = 0;
    for (int[] step : steps) {
      int u = step[1] + step[2], v = step[1] - step[2];
      if (step[0] == 1) {
        int node = leaf[opened++];           //@ open
        for (; node > 0 && gap(node, u, v) > 0; node /= 2) {
          lowU[node] = Math.min(lowU[node], u);   //@ widen
          highU[node] = Math.max(highU[node], u);   //@ widen
          lowV[node] = Math.min(lowV[node], v);   //@ widen
          highV[node] = Math.max(highV[node], v);   //@ widen
        }
      } else if (opened > 0) {
        answers[asked++] = look(1, u, v, FAR);   //@ ask
      } else {
        answers[asked++] = -1;               //@ none
      }
    }
    return answers;                          //@ done
  }

  static int look(int node, int u, int v, int best) {
    if (node >= size) return gap(node, u, v);   //@ shop
    int near = 2 * node, other = near + 1;
    int gapNear = gap(near, u, v), gapOther = gap(other, u, v);   //@ look
    if (gapOther < gapNear) {
      int node2 = near, gap2 = gapNear;
      near = other;
      gapNear = gapOther;
      other = node2;
      gapOther = gap2;
    }
    if (gapNear < best) best = look(near, u, v, best);   //@ nearer
    if (gapOther < best) {                   //@ skip
      best = look(other, u, v, best);        //@ other
    }
    return best;
  }

  static int gap(int node, int u, int v) {
    int across = Math.max(lowU[node] - u, u - highU[node]);
    return Math.max(across, Math.max(lowV[node] - v, v - highV[node]));
  }

  static int[] filled(int value) {
    int[] all = new int[2 * size];
    Arrays.fill(all, value);
    return all;
  }

  static void cutInHalves(List<int[]> shops) {
    int count = shops.size();
    size = 1;
    while (size < count) size *= 2;
    Integer[] order = new Integer[count];
    for (int i = 0; i < count; i++) order[i] = i;
    for (int width = size, side = 0; width > 1; width /= 2, side = 1 - side) {
      int by = side;
      for (int start = 0; start < count; start += width) {
        int end = Math.min(count, start + width);
        Arrays.sort(order, start, end, Comparator.comparingInt(s -> shops.get(s)[by]));
      }
    }
    leaf = new int[count];
    for (int place = 0; place < count; place++) leaf[order[place]] = size + place;
  }
}
`,
        cpp: `
#include <algorithm>
#include <array>
#include <numeric>
#include <utility>
#include <vector>
using namespace std;

const int FAR_AWAY = 1000000000;

struct Boxes {
  int size = 1;
  vector<int> leaf, lowU, highU, lowV, highV;

  Boxes(const vector<array<int, 2>>& shops) : leaf(shops.size()) {
    int count = shops.size(), side = 0;
    while (size < count) size *= 2;
    vector<int> order(count);
    iota(order.begin(), order.end(), 0);
    for (int width = size; width > 1; width /= 2, side = 1 - side) {
      for (int start = 0; start < count; start += width) {
        sort(order.begin() + start, order.begin() + min(count, start + width),
             [&](int a, int b) { return shops[a][side] < shops[b][side]; });
      }
    }
    for (int place = 0; place < count; place++) leaf[order[place]] = size + place;
    lowU = lowV = vector<int>(2 * size, FAR_AWAY);
    highU = highV = vector<int>(2 * size, -FAR_AWAY);
  }

  int gap(int node, int u, int v) const {
    return max({lowU[node] - u, u - highU[node], lowV[node] - v, v - highV[node]});
  }

  int look(int node, int u, int v, int best) const {
    if (node >= size) return gap(node, u, v);   //@ shop
    int near = 2 * node, other = near + 1;
    int gapNear = gap(near, u, v), gapOther = gap(other, u, v);   //@ look
    if (gapOther < gapNear) {
      swap(near, other);
      swap(gapNear, gapOther);
    }
    if (gapNear < best) best = look(near, u, v, best);   //@ nearer
    if (gapOther < best) {                   //@ skip
      best = look(other, u, v, best);        //@ other
    }
    return best;
  }
};

vector<int> blocksToShops(const vector<vector<int>>& steps) {
  vector<array<int, 2>> shops;
  for (const auto& s : steps) if (s[0] == 1) shops.push_back({s[1] + s[2], s[1] - s[2]});   //@ turn
  Boxes boxes(shops);                        //@ cut
  vector<int> answers;
  int opened = 0;
  for (const auto& step : steps) {
    int u = step[1] + step[2], v = step[1] - step[2];
    if (step[0] == 1) {
      int node = boxes.leaf[opened++];       //@ open
      for (; node > 0 && boxes.gap(node, u, v) > 0; node /= 2) {
        boxes.lowU[node] = min(boxes.lowU[node], u);   //@ widen
        boxes.highU[node] = max(boxes.highU[node], u);   //@ widen
        boxes.lowV[node] = min(boxes.lowV[node], v);   //@ widen
        boxes.highV[node] = max(boxes.highV[node], v);   //@ widen
      }
    } else if (opened > 0) {
      answers.push_back(boxes.look(1, u, v, FAR_AWAY));   //@ ask
    } else {
      answers.push_back(-1);                 //@ none
    }
  }
  return answers;                            //@ done
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Chooses as the crow flies',
      js: `
function blocksToShops(steps) {
  const shops = [], answers = [];
  for (const [kind, x, y] of steps) {
    if (kind === 1) { shops.push([x, y]); continue; }
    let best = -1, line = Infinity;
    for (const [a, b] of shops) {
      const d = (x - a) ** 2 + (y - b) ** 2;
      if (d < line) { line = d; best = Math.abs(x - a) + Math.abs(y - b); }
    }
    answers.push(best);
  }
  return answers;
}
`,
    },
    {
      name: 'Counts shops that open later',
      js: `
function blocksToShops(steps) {
  const shops = steps.filter(([kind]) => kind === 1), answers = [];
  for (const [kind, x, y] of steps) {
    if (kind === 1) continue;
    let best = Infinity;
    for (const [, a, b] of shops) best = Math.min(best, Math.abs(x - a) + Math.abs(y - b));
    answers.push(best === Infinity ? -1 : best);
  }
  return answers;
}
`,
    },
    {
      name: 'Says 0 as long as no shop is open',
      js: `
function blocksToShops(steps) {
  const shops = [], answers = [];
  for (const [kind, x, y] of steps) {
    if (kind === 1) { shops.push([x, y]); continue; }
    let best = shops.length ? Infinity : 0;
    for (const [a, b] of shops) best = Math.min(best, Math.abs(x - a) + Math.abs(y - b));
    answers.push(best);
  }
  return answers;
}
`,
    },
    {
      name: 'Stops at the first square that has a shop',
      js: `
function blocksToShops(steps) {
  const total = steps.filter(([kind]) => kind === 1).length, k = Math.floor(Math.sqrt(Math.max(0, total - 1))) + 1;
  const side = Math.floor(steps.reduce((m, [, x, y]) => Math.max(m, x, y), 0) / k) + 1, on = (v) => Math.floor(v / side);
  const shops = [], answers = [];
  for (const [kind, x, y] of steps) {
    if (kind === 1) { shops.push([x, y]); continue; }
    let best = -1, nearest = Infinity;
    for (const [a, b] of shops) {
      const ring = Math.max(Math.abs(on(a) - on(x)), Math.abs(on(b) - on(y))), way = Math.abs(x - a) + Math.abs(y - b);
      if (ring < nearest || (ring === nearest && way < best)) { nearest = ring; best = way; }
    }
    answers.push(best);
  }
  return answers;
}
`,
    },
    {
      name: 'Stays on its side of each cut',
      js: `
function blocksToShops(steps) {
  const shops = [], answers = [];
  for (const [kind, x, y] of steps) {
    if (kind === 1) { shops.push([x, y]); continue; }
    let part = [...shops], side = 0;
    while (part.length > 1) {
      part.sort((a, b) => a[side] - b[side]);
      const half = part.length >> 1;
      part = [x, y][side] < part[half][side] ? part.slice(0, half) : part.slice(half);
      side = 1 - side;
    }
    answers.push(part.length ? Math.abs(x - part[0][0]) + Math.abs(y - part[0][1]) : -1);
  }
  return answers;
}
`,
    },
    {
      name: 'Measures to the middle of a box',
      js: `
function blocksToShops(steps) {
  const shops = steps.filter(([kind]) => kind === 1).map(([, x, y]) => [x + y, x - y]);
  let size = 1;
  while (size < shops.length) size *= 2;
  const order = shops.map((_, i) => i), leaf = [];
  for (let width = size, side = 0; width > 1; width /= 2, side = 1 - side) {
    for (let s = 0; s < shops.length; s += width) {
      const part = order.slice(s, s + width).sort((a, b) => shops[a][side] - shops[b][side]);
      part.forEach((shop, i) => { order[s + i] = shop; });
    }
  }
  order.forEach((shop, i) => { leaf[shop] = size + i; });
  const box = Array.from({ length: 2 * size }, () => null), answers = [];
  const gap = (k, u, v) => (box[k] ? Math.max(Math.abs((box[k][0] + box[k][1]) / 2 - u), Math.abs((box[k][2] + box[k][3]) / 2 - v)) : Infinity);
  const look = (k, u, v, best) => {
    if (k >= size) return gap(k, u, v);
    let a = 2 * k, b = a + 1;
    if (gap(b, u, v) < gap(a, u, v)) [a, b] = [b, a];
    if (gap(a, u, v) < best) best = Math.min(best, look(a, u, v, best));
    if (gap(b, u, v) < best) best = Math.min(best, look(b, u, v, best));
    return best;
  };
  let opened = 0;
  for (const [kind, x, y] of steps) {
    const u = x + y, v = x - y;
    if (kind === 2) { answers.push(opened ? look(1, u, v, Infinity) : -1); continue; }
    for (let k = leaf[opened++]; k; k >>= 1) {
      const [a, b, c, d] = box[k] ?? [u, u, v, v];
      box[k] = [Math.min(a, u), Math.max(b, u), Math.min(c, v), Math.max(d, v)];
    }
  }
  return answers;
}
`,
    },
  ],
  mistakes: [
    { title: 'Measuring in a straight line', text: 'The shop that is nearest in a straight line need not be the nearest one on foot. Who keeps squares of straight lines has to change every comparison, not only the number in the end.', wrong: 'Chooses as the crow flies', shows: { steps: [[1, 2, 8], [2, 5, 5], [1, 10, 5], [2, 5, 5]] } },
    { title: 'Shops that are not open yet', text: 'The tree holds all shops from the beginning. That is allowed only because a shut shop has no limits: its box is empty, and so is every box that holds nothing but shut shops.', wrong: 'Counts shops that open later', shows: { steps: [[1, 6, 1], [2, 2, 1], [1, 3, 1]] } },
    { title: 'Forgetting the other side of the cut', text: 'Going down to the side where the question lies finds a good shop, not always the best one. On the way back each other half has to be checked, and it may be left out only if its box is not nearer than the best way.', wrong: 'Stays on its side of each cut', shows: { steps: [[1, 2, 3], [1, 6, 4], [2, 5, 4], [1, 9, 1], [1, 0, 8], [2, 3, 7]] } },
    { title: 'Boxes that stand upright', text: 'Limits in x and y give right answers too. But take shops along a diagonal street: to each of them it is equally far, while the empty corner of their box is much nearer. So every box is opened, for every question. Limits in x + y and x − y fit this way of measuring.' },
  ],
  questions: [
    { q: 'What if the steps are not known in advance?', a: 'Then there is no tree over later shops. You can keep several finished trees with 1, 2, 4, 8 and more shops. A new shop joins with all trees that have a partner of equal size, like carrying over when counting in twos, and a question looks into each tree.' },
    { q: 'Can shops close again?', a: 'Yes. Empty the box of this shop and go up once. At each node the limits are made anew from both children, the smaller low ones and the larger high ones. That is as quick as opening.' },
    { q: 'And with straight lines instead of blocks?', a: 'Then the corners up to some distance form a circle. Cut by x and y, compare squares of distances, and measure to the nearest point of a box. For points in any order this is quick. Only if all lie on a circle around the question, many boxes are opened.' },
    { q: 'How deep does the tree get?', a: 'The number of places is rounded up to a power of two and halved on each level. For 50,000 shops that is 65,536 places and 16 levels, no matter in which order they open.' },
  ],
  related: ['closest-two-points', 'closest-value-in-a-search-tree', 'k-points-closest-to-the-origin', 'search-tree-with-all-its-versions'],
}
