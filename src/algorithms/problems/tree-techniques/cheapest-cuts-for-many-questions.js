const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const said = (list) => (list.length < 2 ? `${list[0]}` : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
const meetOf = (door, a, b) => { while (a !== b) if (a > b) a = door[a]; else b = door[b]; return a }
const leastOf = (door, price) => price.reduce((all, x, i) => [...all, i ? Math.min(x, all[door[i]]) : Infinity], [])
// The rooms in the order of a walk that looks at one branch completely before the next
function walkOf(door) {
  const kids = door.map(() => []), enter = []
  door.forEach((p, i) => kids[p]?.push(i))
  const go = (v) => { enter[v] = enter.filter((x) => x !== undefined).length; kids[v].forEach(go) }
  go(0)
  return { kids, enter }
}
function house(door, price) {
  const { kids } = walkOf(door)
  return (tone = {}) => ({ cells: range(0, door.length), kids, root: 0, notes: price.map((x, i) => (i ? `${x}` : 'mouse')), tone })
}
const rooms = (r, n, on, most, nights) => ({ door: range(0, n).map((i) => (i ? on(i) : -1)), price: range(0, n).map((i) => (i ? r.int(1, most) : 0)), nights })
// `many` nights with up to `each` rooms, none of them twice, out of the rooms from `first` on
const someNights = (r, n, many, each, first = 1) => range(0, many).map(() => [...new Set(range(0, r.int(1, each)).map(() => r.int(Math.min(first, n - 1), n - 1)))])
const MAP = { type: 'tree', label: 'below each room: price of the board before it' }

export default {
  rank: 14033,
  title: 'Cheapest cuts for many questions',
  known: ['virtual tree'],
  also: ['auxiliary tree', 'minimum cut from the root to marked nodes', 'virtual tree on key nodes', 'compressed tree of key vertices'],
  level: 'very hard',
  sections: ['dp-advanced', 'offline-methods'],
  parts: { 'tree-techniques': 'ways-and-weights' },
  tags: ['tree', 'lowest common ancestor', 'dynamic programming', 'stack', 'sorting'],
  topics: ['trees', 'stacks'],
  about: 'A mouse lives in an old house, and every night cheese lies in other rooms. Which passages do you board up so that it costs least?',

  task: [
    'A mouse has its nest in room 0 of an old house. From every other room `i` a passage leads to room `door[i]`, which has a smaller number and lies nearer to the nest. For room 0 the list says -1. There are no other passages. Boarding up the passage between `i` and `door[i]` costs `price[i]`. Nothing leads on from room 0, so its price is 0 and means nothing.',
    'Each entry of `nights` lists the rooms in which cheese lies in that night. Room 0 is never among them, and no room is listed twice.',
    'In the evening you board up some passages, so that the mouse gets to none of these rooms. In the morning all boards are taken away again. Return for each night the lowest price at which this is possible.',
  ],
  call: {
    name: 'cheapestBoards',
    takes: {
      door: { type: 'int[]', label: 'Next room towards the nest', min: -1, max: 99998, least: 2, upTo: 100000, most: 8 },
      price: { type: 'int[]', label: 'Price of boarding it up', min: 0, max: 1000000000, least: 2, upTo: 100000, most: 8 },
      nights: { type: 'int[][]', label: 'Rooms with cheese', min: 1, max: 99999, least: 1, upTo: 100000, most: 4 },
    },
    gives: 'long[]',
    valid({ door, price, nights }) {
      const n = door.length
      if (door[0] !== -1) return 'Room 0 is the nest, so its entry is -1.'
      const odd = door.findIndex((p, i) => i && (p < 0 || p >= i))
      if (odd > 0) return `The passage from room ${odd} has to lead to a room with a smaller number, 0 to ${odd - 1}.`
      if (price.length !== n) return `There are ${n} rooms, so ${n} prices are needed.`
      if (price[0] !== 0 || price.some((x, i) => i && x < 1)) return 'Prices: 0 for the nest, and at least 1 for all others.'
      if (nights.some((t) => !t.length)) return 'Nights: cheese lies in one room at least.'
      if (nights.some((t) => t.some((v) => v >= n))) return `Nights: the last room is number ${n - 1}.`
      if (nights.some((t) => new Set(t).size < t.length)) return 'Nights: no room is listed twice in the same night.'
      return nights.reduce((all, t) => all + t.length, 0) > 200000 ? 'Nights: all nights together have at most 200,000 rooms.' : undefined
    },
  },
  examples: [
    { in: { door: [-1, 0, 1, 1, 0, 4, 4, 2], price: [0, 9, 4, 6, 6, 7, 3, 8], nights: [[7, 3], [2, 5, 7], [6]] }, out: [9, 10, 3], why: 'First night: one board before room 1 for 9 keeps the mouse from 7 and 3. Boards before 2 and 3 would cost 10. Second night: the board before 2 for 4 is enough for 2 and 7, and the one before 4 for 6 is enough for 5. Third night: the board before 6 for 3.' },
    { in: { door: [-1, 0, 1, 2], price: [0, 5, 2, 7], nights: [[3], [1, 3]] }, out: [2, 5], why: 'For room 3 the cheapest passage on the way is the one before room 2. If cheese lies in room 1 as well, that one does not help, and the passage before room 1 is the only one that keeps the mouse from both.' },
  ],
  limits: [
    { is: '2 to 100,000 rooms, 1 to 100,000 nights', so: 'Going through the whole house for each night makes 10 billion steps.' },
    { is: 'At most two hundred thousand rooms with cheese in all nights together', so: 'So most nights are small. A night with two rooms may cost a few dozen steps, whatever the size of the house.' },
    { is: '1 to 1,000,000,000 for a price', so: 'Several boards in one night can come to more than 32 bits hold.' },
  ],
  hints: [
    'Take one night only. For a room with branches behind it: when is it better to board up every branch by itself, and when the room itself?',
    'Which rooms really matter in a night? Those with cheese, and those where the ways to two of them part. What is the only thing you need to know about the passages in between?',
    'Sort the rooms with cheese in the order of a walk through the whole house, one branch after the other. Then it is enough to look where each room parts from the one before it. A stack with the way to the last room builds the small tree.',
  ],
  asks: {
    views: { map: MAP },
    *steps({ door, price }) {
      const map = house(door, price)
      yield { say: 'The mouse lives in room 0. Below each room stands what it costs to board up the passage before it.', map: map() }
      yield { say: 'In the first night cheese lies in 7 and 3. The mouse must not get to either of them.', map: map({ now: [7, 3] }) }
      yield { say: 'The cheapest board for 7 is the one before 2, for 3 the one before 3. Together that is 4 + 6 = 10.', map: map({ now: [7], pair: [2], bad: [3] }) }
      yield { say: 'One board before room 1 costs only 9 and keeps the mouse from both. That is the answer for this night.', map: map({ now: [7, 3], good: [1], gone: [2] }) }
      yield { say: 'Second night: 2, 5 and 7. The board before 2 covers 7 as well, and the one before 4 is cheaper than the one before 5.', map: map({ now: [5, 7], good: [2, 4] }) }
      yield { say: 'The last night has cheese in 6 only: 3. The mouse may go anywhere else. Return 9, 10 and 3.', map: map({ good: [6] }) }
    },
  },
  hidden: [
    { name: 'One passage', in: { door: [-1, 0], price: [0, 7], nights: [[1], [1]] }, breaks: 'Keeping something from the night before. Each morning all boards are taken away, and the second night costs 7 again.', catches: ['Leaves the boards where they are'] },
    { name: 'Cheese behind cheese', in: { door: [-1, 0, 1, 2], price: [0, 8, 9, 1], nights: [[2, 3], [1, 3]] }, breaks: 'Looking only at the outermost rooms. The board before 3 costs 1, but then the mouse gets to room 2.', catches: ['Forgets cheese on the way to other cheese', 'Takes the cheapest board for each room alone'] },
    { name: 'One board for three', in: { door: [-1, 0, 1, 1, 1], price: [0, 10, 4, 4, 4], nights: [[2, 3, 4], [4, 2]] }, breaks: 'Boarding up every room by itself. With three rooms the board before room 1 is cheaper, with two it is not.', catches: ['Takes the cheapest board for each room alone', 'Pays shared boards once but never joins two', 'Boards up only right before the cheese'] },
    { name: 'The same board for two', in: { door: [-1, 0, 1, 1], price: [0, 2, 5, 6], nights: [[2, 3]] }, breaks: 'Paying for the same board twice. It is the cheapest one for room 2 and for room 3.', catches: ['Takes the cheapest board for each room alone'] },
    { name: 'Not right at the nest', in: { door: [-1, 0, 1, 0, 3], price: [0, 9, 2, 8, 3], nights: [[2, 4], [4]] }, breaks: 'Boarding up the passages at the nest. Further out it is cheaper.', catches: ['Boards up right at the nest'] },
    { name: 'Dear boards', in: { door: [-1, 0, 0, 0], price: [0, 1000000000, 999999999, 1000000000], nights: [[3, 1, 2]] }, breaks: 'Adding up in 32 bits. The three boards cost nearly 3 billion.', catches: ['Adds up in 32 bits'] },
    { name: 'Dear only in between', in: { door: [-1, 0, 1, 1, 1], price: [0, 1000000000, 999999999, 999999998, 999999997], nights: [[2, 3, 4], [3, 4]] }, breaks: 'Adding up in 32 bits. The answer is small enough, but the three branches it is compared with cost nearly 3 billion.', catches: ['Adds up in 32 bits'] },
    { name: 'Three hundred by chance', size: 300, make: (r, n) => rooms(r, n, (i) => (r.chance(0.2) ? 0 : r.int(Math.max(0, i - 4), i - 1)), 1e9, someNights(r, n, n, 9)), breaks: 'A room that is taken off the stack too early, when the next one lies behind it or beside it.', catches: ['Takes the cheapest board for each room alone', 'Forgets cheese on the way to other cheese', 'Adds up in 32 bits'] },
    { name: 'Largest size, one long corridor', size: 100000, make: (r, n) => rooms(r, n, (i) => i - 1, 1e9, range(0, n).map(() => [n - 1 - r.int(0, n >> 2), r.int(1, n >> 1)])), breaks: 'Going along the whole corridor for each night. Only two rooms of 100,000 have cheese.', catches: ['whole-house-every-night'] },
    { name: 'Largest size, by chance', size: 100000, make: (r, n) => rooms(r, n, (i) => r.int(Math.max(0, i - 50), i - 1), 1e9, range(0, n).map(() => { const a = r.int(1, n - 1); return [a, ((a - 1 + r.int(1, n - 2)) % (n - 1)) + 1] })), breaks: 'Looking at every room of the house in every night.', catches: ['whole-house-every-night', 'Pays shared boards once but never joins two'] },
    { name: 'Largest size, cheese everywhere', size: 100000, make: (r, n) => { const on = (i) => (i - 1) >> 1, last = range(n >> 1, n); return rooms(r, n, on, 1000, [r.shuffle(range(1, n)), r.shuffle(last), ...range(1, last.length >> 1).map((i) => [last[i]])]) }, breaks: 'Comparing each room with cheese with every other one to find where they part. In the first night there are 99,999 of them.', catches: ['whole-house-every-night'] },
    { name: 'Largest size, a comb', size: 100000, make: (r, n) => rooms(r, n, (i) => (i % 2 ? Math.max(0, i - 2) : i - 1), 1e9, [range(1, n).filter((i) => i % 2 === 0), ...someNights(r, n, n >> 2, 3, n >> 1)]), breaks: 'A recursion along the small tree. In the first night it is as deep as the comb is long, 50,000 rooms.', catches: ['whole-house-every-night'] },
  ],
  random(r, n = r.int(2, 8)) {
    const near = r.chance(0.5)
    return rooms(r, n, (i) => r.int(near ? Math.max(0, i - 2) : 0, i - 1), n > 8 ? 1e9 : r.pick([4, 9, 30]), someNights(r, n, n > 8 ? n : r.int(1, 4), 4))
  },
  worst: (n) => ({ door: range(-1, n - 1), price: range(0, n).map((i) => (i ? ((i * 37) % 101) + 1 : 0)), nights: range(0, n >> 1).map((i) => [n - 1 - i, 1 + i]) }),

  approaches: [
    {
      id: 'whole-house-every-night',
      name: 'Go through the whole house for every night',
      time: 'O(n · q)', space: 'O(n)', growth: false,
      cost: 'q is the number of nights. Each one looks at all n rooms, however few of them have cheese. 100,000 nights in a house of 100,000 rooms make 10 billion steps.',
      idea: [
        'For each room ask: what does it cost to keep the mouse from all the cheese in this room and behind it? If cheese lies in the room itself, only the board before it helps. Otherwise there is a choice: this one board, or for each passage further in what it costs there, all added up.',
        'The rooms behind have to be finished first. They have larger numbers, so go from the last room to the first and hand each price on to the room before it. What arrives at the nest is the answer.',
      ],
      right: 'A board before the room keeps the mouse from everything behind it, so no second one is needed there. Without it the mouse stands in the room, and then each branch has to be closed by itself. What is done in one branch has no effect on the others, so their lowest prices may be added.',
      use: 'For a few nights with a lot of cheese. Then nearly every room counts anyway.',
      views: { map: { type: 'tree', label: 'below each room: cost from here on' }, answers: { type: 'row', label: 'price of each night' } },
      *steps({ door, price, nights }) {
        const { kids } = walkOf(door), answers = [], draw = (notes, tone) => ({ cells: range(0, door.length), kids, root: 0, notes: notes.map(String), tone })
        for (const night of nights) {
          const sum = door.map(() => 0), notes = door.map(() => '')
          yield { at: 'begin', say: `Cheese in ${said(night)}. Begin with the last room. A room with no cheese in it or behind it costs 0.`, vars: {}, map: draw(notes, { now: night }), answers: { cells: [...answers] } }
          for (let i = door.length - 1; i > 0; i--) {
            const has = night.includes(i), cost = has ? price[i] : Math.min(price[i], sum[i]), old = sum[i]
            sum[door[i]] += cost
            notes[i] = cost
            if (!has && !old) continue
            const told = has ? `Cheese lies in room ${i} itself. Only the board before it helps: ${price[i]}.` : `The branches behind ${i} cost ${old}, the board before it ${price[i]}. ${old < price[i] ? 'The branches are cheaper' : old > price[i] ? 'The one board is cheaper' : 'Both are the same'}: ${cost}.`
            yield { at: [has ? 'cheese' : 'choose', 'add'], say: told, vars: {}, map: draw(notes, { now: [i], pair: night.filter((v) => v !== i) }) }
          }
          answers.push(sum[0])
          notes[0] = sum[0]
          yield { at: 'answer', say: `At the nest ${sum[0]} arrives. That is the price of this night.`, vars: {}, map: draw(notes, { good: [0], pair: night }), answers: { cells: [...answers], tone: { now: [answers.length - 1] } } }
        }
        yield { at: 'end', say: 'All nights are done. Each of them has looked at every room.', vars: {}, answers: { cells: [...answers], tone: { good: range(0, answers.length) } } }
        return answers
      },
      code: {
        python: `
def cheapest_boards(door, price, nights):
    answers = []
    for night in nights:
        cheese = [False] * len(door)              #@ begin
        for v in night:
            cheese[v] = True
        total = [0] * len(door)
        for i in range(len(door) - 1, 0, -1):
            if cheese[i]:
                cost = price[i]                   #@ cheese
            else:
                cost = min(price[i], total[i])    #@ choose
            total[door[i]] += cost                #@ add
        answers.append(total[0])                  #@ answer
    return answers                                #@ end
`,
        js: `
function cheapestBoards(door, price, nights) {
  const answers = [];
  for (const night of nights) {
    const cheese = door.map(() => false);         //@ begin
    for (const v of night) cheese[v] = true;
    const total = door.map(() => 0);
    for (let i = door.length - 1; i > 0; i--) {
      let cost;
      if (cheese[i]) cost = price[i];             //@ cheese
      else cost = Math.min(price[i], total[i]);   //@ choose
      total[door[i]] += cost;                     //@ add
    }
    answers.push(total[0]);                       //@ answer
  }
  return answers;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long[] cheapestBoards(int[] door, int[] price, int[][] nights) {
    int n = door.length;
    long[] answers = new long[nights.length], total = new long[n];
    boolean[] cheese = new boolean[n];
    for (int q = 0; q < nights.length; q++) {
      Arrays.fill(cheese, false);                 //@ begin
      for (int v : nights[q]) cheese[v] = true;
      Arrays.fill(total, 0);
      for (int i = n - 1; i > 0; i--) {
        long cost;
        if (cheese[i]) cost = price[i];           //@ cheese
        else cost = Math.min(price[i], total[i]); //@ choose
        total[door[i]] += cost;                   //@ add
      }
      answers[q] = total[0];                      //@ answer
    }
    return answers;                               //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<long long> cheapestBoards(const vector<int>& door, const vector<int>& price,
                                 const vector<vector<int>>& nights) {
  int n = door.size();
  vector<long long> answers, total(n);
  vector<char> cheese(n);
  for (const vector<int>& night : nights) {
    fill(cheese.begin(), cheese.end(), 0);        //@ begin
    for (int v : night) cheese[v] = 1;
    fill(total.begin(), total.end(), 0);
    for (int i = n - 1; i > 0; i--) {
      long long cost;
      if (cheese[i]) cost = price[i];             //@ cheese
      else cost = min((long long)price[i], total[i]); //@ choose
      total[door[i]] += cost;                     //@ add
    }
    answers.push_back(total[0]);                  //@ answer
  }
  return answers;                                 //@ end
}
`,
      },
    },
    {
      id: 'small-tree-of-the-night',
      name: 'Lift a small tree out of the house for every night',
      time: 'O(n + k log n)', space: 'O(n)',
      cost: 'k counts the rooms with cheese of all nights. Each is sorted in, looks once where it parts from the one before and goes on the stack once. For 200,000 of them that is some 5 million steps, in a house of any size.',
      idea: [
        'In one night only a few rooms matter: those with cheese, and those where the ways to two of them part. Everything in between is one string, and of a string only the cheapest board counts. Better still: note once for each room the cheapest board on its whole way from the nest. It may lie even before the fork, and then it covers more than needed.',
        'Number the rooms once in the order of a walk that finishes each branch before the next. Sorted like this, a room parts from all earlier ones at the latest where it parts from the one right before it. So each new room brings one fork at most.',
        'A stack holds the way from the nest to the last room. If the next room parts further up, everything below the fork is finished: take the cheaper of its one board and its branches, and add that to the room above it on the stack.',
      ],
      right: 'Every price belongs to boards that really keep the mouse out, so no result is too low. A board above the fork closes more than it has to, and that does no harm. No result is too high either: each board of the best choice lies on a string between two rooms of the small tree, and the cheapest board from the nest to the lower end of this string costs no more.',
      use: 'Many questions about a few nodes each, in one large tree that does not change. The small tree has at most twice as many nodes as the question names.',
      views: { map: MAP, small: { type: 'tree', label: 'small tree, below: cheapest board or cost' }, stack: { type: 'stack', label: 'stack' }, answers: { type: 'row', label: 'price of each night' } },
      *steps({ door, price, nights }) {
        const map = house(door, price), { enter } = walkOf(door), least = leastOf(door, price), answers = []
        for (const night of nights) {
          const sorted = [...night].sort((a, b) => enter[a] - enter[b]), stack = [0], sum = [0], kids = new Map([[0, []]]), cost = new Map(), forks = []
          const draw = (tone = {}) => {
            const cells = [0]
            const links = []
            const go = (v, at) => { links[at] = []; const on = stack.indexOf(v), next = [...kids.get(v), ...(on >= 0 && on + 1 < stack.length ? [stack[on + 1]] : [])]; for (const w of next) { cells.push(w); const k = cells.length - 1; links[at].push(k); go(w, k) } }
            go(0, 0)
            const at = (list) => (list ?? []).map((v) => cells.indexOf(v)).filter((k) => k >= 0)
            return { cells, kids: links, root: 0, notes: cells.map((v) => (v === 0 ? '' : String(cost.get(v) ?? least[v]))), tone: Object.fromEntries(Object.entries(tone).map(([k, l]) => [k, at(l)])) }
          }
          const fold = () => { const u = stack.at(-1), c = Math.min(least[u], sum.at(-1)); cost.set(u, c); return [u, c] }
          yield { at: 'sort', say: `Cheese in ${said(night)}${night.length > 1 ? `, in the order of the walk: ${said(sorted)}` : ''}. The stack begins with the nest.`, vars: {}, map: map({ now: night }), small: draw(), stack: { cells: [...stack] }, answers: { cells: [...answers] } }
          for (const v of sorted) {
            const top = stack.at(-1), meet = meetOf(door, v, top)
            if (top !== meet) yield { at: 'meet', say: `Room ${v} and ${top}, the last one, part at ${meet}. So what hangs below ${meet} on the stack is finished.`, vars: { v, meet }, map: map({ now: [v], pair: [top], good: [meet] }), small: draw({ pair: [top] }), stack: { cells: [...stack], tone: { bad: range(0, stack.length).filter((i) => stack[i] > meet) } } }
            while (stack.at(-1) !== meet) {
              const branches = sum.at(-1), [u, c] = fold(), below = stack.at(-2), direct = below >= meet
              stack.pop(); sum.pop()
              if (direct) { kids.get(below).push(u); sum[sum.length - 1] += c } else { kids.set(meet, [u]); stack.push(meet); sum.push(c); forks.push(meet) }
              yield { at: ['fold', direct ? 'hand' : 'fork'], say: `${branches === Infinity ? `Cheese lies in ${u}, so one board has to do: ${c}.` : `${u} costs ${branches} by branches or ${least[u]} by one board: ${c}.`} ${direct ? `Add it to ${below}.` : `The fork ${meet} goes on the stack and gets these ${c}.`}`, vars: { v, meet }, map: map({ pair: [u], good: [stack.at(-1)] }), small: draw({ kept: [u], good: [stack.at(-1)] }), stack: { cells: [...stack] } }
            }
            stack.push(v); sum.push(Infinity); kids.set(v, [])
            yield { at: 'push', say: `Room ${v} goes on the stack. The cheapest board on its way from the nest costs ${least[v]}.`, vars: { v, meet }, map: map({ now: [v], good: forks }), small: draw({ now: [v] }), stack: { cells: [...stack], tone: { now: [stack.length - 1] } } }
          }
          const parts = []
          while (stack.length > 1) {
            const branches = sum.at(-1), [u, c] = fold()
            stack.pop(); sum.pop()
            kids.get(stack.at(-1)).push(u); sum[sum.length - 1] += c
            parts.push(branches === Infinity ? `${u} costs ${c}` : `${u} costs ${c}, the lower one of ${branches} by branches and ${least[u]} by one board`)
          }
          answers.push(sum[0])
          yield { at: ['rest', 'answer'], say: `No more rooms, so empty the stack: ${parts.join('. ')}. The night costs ${sum[0]}.`, vars: {}, map: map({ now: night, good: forks }), small: draw({ good: [0] }), stack: { cells: [0] }, answers: { cells: [...answers], tone: { now: [answers.length - 1] } } }
        }
        yield { at: 'end', say: 'No night has looked at a room that is neither cheese nor fork.', vars: {}, map: map(), answers: { cells: [...answers], tone: { good: range(0, answers.length) } } }
        return answers
      },
      code: {
        python: `
def cheapest_boards(door, price, nights):
    n = len(door)
    endless = 10 ** 18
    size, heavy, head = [1] * n, [0] * n, [0] * n
    enter, free, least = [0] * n, [1] * n, [endless] * n
    for v in range(n - 1, 0, -1):
        size[door[v]] += size[v]
    for v in range(1, n):
        p = door[v]
        enter[v] = free[p]
        free[p] += size[v]
        free[v] = enter[v] + 1
        least[v] = min(least[p], price[v])
        if heavy[p] == 0 or size[v] > size[heavy[p]]:
            heavy[p] = v
    for v in range(1, n):
        head[v] = head[door[v]] if heavy[door[v]] == v else v
    answers = []
    for night in nights:
        stack, total = [0], [0]
        for v in sorted(night, key=enter.__getitem__):  #@ sort
            x, y = v, stack[-1]
            while head[x] != head[y]:
                if head[x] > head[y]:
                    x = door[head[x]]
                else:
                    y = door[head[y]]
            meet = min(x, y)                      #@ meet
            while stack[-1] != meet:
                cost = min(least[stack.pop()], total.pop())  #@ fold
                if stack[-1] >= meet:
                    total[-1] += cost             #@ hand
                else:
                    stack.append(meet)            #@ fork
                    total.append(cost)            #@ fork
            stack.append(v)                       #@ push
            total.append(endless)                 #@ push
        while len(stack) > 1:
            cost = min(least[stack.pop()], total.pop())  #@ rest
            total[-1] += cost                     #@ rest
        answers.append(total[0])                  #@ answer
    return answers                                #@ end
`,
        js: `
function cheapestBoards(door, price, nights) {
  const n = door.length;
  const size = door.map(() => 1), heavy = door.map(() => 0), head = door.map(() => 0);
  const enter = door.map(() => 0), free = door.map(() => 1);
  const least = door.map(() => Infinity);
  for (let v = n - 1; v > 0; v--) size[door[v]] += size[v];
  for (let v = 1; v < n; v++) {
    const p = door[v];
    enter[v] = free[p];
    free[p] += size[v];
    free[v] = enter[v] + 1;
    least[v] = Math.min(least[p], price[v]);
    if (heavy[p] === 0 || size[v] > size[heavy[p]]) heavy[p] = v;
  }
  for (let v = 1; v < n; v++) head[v] = heavy[door[v]] === v ? head[door[v]] : v;
  const answers = [];
  for (const night of nights) {
    const sorted = [...night].sort((a, b) => enter[a] - enter[b]); //@ sort
    const stack = [0], total = [0];
    for (const v of sorted) {
      let x = v, y = stack[stack.length - 1];
      while (head[x] !== head[y]) {
        if (head[x] > head[y]) x = door[head[x]];
        else y = door[head[y]];
      }
      const meet = Math.min(x, y);                //@ meet
      while (stack[stack.length - 1] !== meet) {
        const cost = Math.min(least[stack.pop()], total.pop()); //@ fold
        if (stack[stack.length - 1] >= meet) {
          total[total.length - 1] += cost;        //@ hand
        } else {
          stack.push(meet);                       //@ fork
          total.push(cost);                       //@ fork
        }
      }
      stack.push(v);                              //@ push
      total.push(Infinity);                       //@ push
    }
    while (stack.length > 1) {
      const cost = Math.min(least[stack.pop()], total.pop()); //@ rest
      total[total.length - 1] += cost;            //@ rest
    }
    answers.push(total[0]);                       //@ answer
  }
  return answers;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long[] cheapestBoards(int[] door, int[] price, int[][] nights) {
    int n = door.length;
    long endless = 1000000000000000000L;
    int[] size = new int[n], heavy = new int[n], head = new int[n];
    int[] enter = new int[n], free = new int[n], room = new int[n], stack = new int[n + 1];
    long[] least = new long[n], total = new long[n + 1];
    Arrays.fill(size, 1);
    Arrays.fill(free, 1);
    least[0] = endless;
    for (int v = n - 1; v > 0; v--) size[door[v]] += size[v];
    for (int v = 1; v < n; v++) {
      int p = door[v];
      enter[v] = free[p];
      free[p] += size[v];
      free[v] = enter[v] + 1;
      room[enter[v]] = v;
      least[v] = Math.min(least[p], price[v]);
      if (heavy[p] == 0 || size[v] > size[heavy[p]]) heavy[p] = v;
    }
    for (int v = 1; v < n; v++) head[v] = heavy[door[v]] == v ? head[door[v]] : v;
    long[] answers = new long[nights.length];
    for (int q = 0; q < nights.length; q++) {
      int[] sorted = new int[nights[q].length];
      for (int i = 0; i < sorted.length; i++) sorted[i] = enter[nights[q][i]];
      Arrays.sort(sorted);                        //@ sort
      int top = 0;
      stack[0] = 0;
      total[0] = 0;
      for (int number : sorted) {
        int v = room[number], x = v, y = stack[top];
        while (head[x] != head[y]) {
          if (head[x] > head[y]) x = door[head[x]];
          else y = door[head[y]];
        }
        int meet = Math.min(x, y);                //@ meet
        while (stack[top] != meet) {
          long cost = Math.min(least[stack[top]], total[top]); //@ fold
          if (stack[top - 1] >= meet) {
            total[--top] += cost;                 //@ hand
          } else {
            stack[top] = meet;                    //@ fork
            total[top] = cost;                    //@ fork
          }
        }
        stack[++top] = v;                         //@ push
        total[top] = endless;                     //@ push
      }
      while (top > 0) {
        long cost = Math.min(least[stack[top]], total[top]); //@ rest
        total[--top] += cost;                     //@ rest
      }
      answers[q] = total[0];                      //@ answer
    }
    return answers;                               //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<long long> cheapestBoards(const vector<int>& door, const vector<int>& price,
                                 const vector<vector<int>>& nights) {
  int n = door.size();
  const long long endless = 1000000000000000000LL;
  vector<int> size(n, 1), heavy(n, 0), head(n, 0), enter(n, 0), free(n, 1);
  vector<long long> least(n, endless);
  for (int v = n - 1; v > 0; v--) size[door[v]] += size[v];
  for (int v = 1; v < n; v++) {
    int p = door[v];
    enter[v] = free[p];
    free[p] += size[v];
    free[v] = enter[v] + 1;
    least[v] = min(least[p], (long long)price[v]);
    if (heavy[p] == 0 || size[v] > size[heavy[p]]) heavy[p] = v;
  }
  for (int v = 1; v < n; v++) head[v] = heavy[door[v]] == v ? head[door[v]] : v;
  vector<long long> answers;
  for (vector<int> night : nights) {
    sort(night.begin(), night.end(), [&](int a, int b) { return enter[a] < enter[b]; }); //@ sort
    vector<int> stack = {0};
    vector<long long> total = {0};
    for (int v : night) {
      int x = v, y = stack.back();
      while (head[x] != head[y]) {
        if (head[x] > head[y]) x = door[head[x]];
        else y = door[head[y]];
      }
      int meet = min(x, y);                       //@ meet
      while (stack.back() != meet) {
        long long cost = min(least[stack.back()], total.back()); //@ fold
        stack.pop_back();
        total.pop_back();
        if (stack.back() >= meet) {
          total.back() += cost;                   //@ hand
        } else {
          stack.push_back(meet);                  //@ fork
          total.push_back(cost);                  //@ fork
        }
      }
      stack.push_back(v);                         //@ push
      total.push_back(endless);                   //@ push
    }
    while (stack.size() > 1) {
      long long cost = min(least[stack.back()], total.back()); //@ rest
      stack.pop_back();
      total.pop_back();
      total.back() += cost;                       //@ rest
    }
    answers.push_back(total[0]);                  //@ answer
  }
  return answers;                                 //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Takes the cheapest board for each room alone',
      js: `
function cheapestBoards(door, price, nights) {
  const least = [];
  for (let i = 1; i < door.length; i++) least[i] = Math.min(price[i], least[door[i]] ?? Infinity);
  return nights.map((night) => night.reduce((sum, v) => sum + least[v], 0));
}
`,
    },
    {
      name: 'Pays shared boards once but never joins two',
      js: `
function cheapestBoards(door, price, nights) {
  const least = [0];
  for (let i = 1; i < door.length; i++) least[i] = door[i] > 0 && price[least[door[i]]] <= price[i] ? least[door[i]] : i;
  return nights.map((night) => [...new Set(night.map((v) => least[v]))].reduce((sum, v) => sum + price[v], 0));
}
`,
    },
    {
      name: 'Boards up only right before the cheese',
      js: `
function cheapestBoards(door, price, nights) {
  return nights.map((night) => {
    const cheese = new Set(night);
    let sum = 0;
    for (const v of night) {
      let u = door[v];
      while (u > 0 && !cheese.has(u)) u = door[u];
      if (u <= 0) sum += price[v];
    }
    return sum;
  });
}
`,
    },
    {
      name: 'Boards up right at the nest',
      js: `
function cheapestBoards(door, price, nights) {
  const arm = [];
  for (let i = 1; i < door.length; i++) arm[i] = door[i] === 0 ? i : arm[door[i]];
  return nights.map((night) => [...new Set(night.map((v) => arm[v]))].reduce((sum, v) => sum + price[v], 0));
}
`,
    },
    {
      name: 'Forgets cheese on the way to other cheese',
      js: `
function cheapestBoards(door, price, nights) {
  return nights.map((night) => {
    const cheese = new Set(night), sum = door.map(() => 0);
    for (let i = door.length - 1; i > 0; i--) {
      sum[door[i]] += sum[i] > 0 ? Math.min(price[i], sum[i]) : cheese.has(i) ? price[i] : 0;
    }
    return sum[0];
  });
}
`,
    },
    {
      name: 'Leaves the boards where they are',
      js: `
function cheapestBoards(door, price, nights) {
  const cheese = new Set();
  let paid = 0;
  return nights.map((night) => {
    const sum = door.map(() => 0);
    for (const v of night) cheese.add(v);
    for (let i = door.length - 1; i > 0; i--) sum[door[i]] += cheese.has(i) ? price[i] : Math.min(price[i], sum[i]);
    const now = sum[0] - paid;
    paid = sum[0];
    return now;
  });
}
`,
    },
    {
      name: 'Adds up in 32 bits',
      js: `
function cheapestBoards(door, price, nights) {
  return nights.map((night) => {
    const cheese = new Set(night), sum = door.map(() => 0);
    for (let i = door.length - 1; i > 0; i--) {
      sum[door[i]] = (sum[door[i]] + (cheese.has(i) ? price[i] : Math.min(price[i], sum[i]))) | 0;
    }
    return sum[0];
  });
}
`,
    },
  ],
  mistakes: [
    { title: 'Judging each room by itself', text: 'The cheapest board on the way to each room is easy to find. But two rooms can share one that is not the cheapest for either of them, and together it saves money.', wrong: 'Pays shared boards once but never joins two', shows: { door: [-1, 0, 1, 1], price: [0, 7, 4, 5], nights: [[2, 3]] } },
    { title: 'Cheese that lies on the way', text: 'If cheese lies in a room and also behind it, the branches may look cheaper than the board before the room. They do not help, because the mouse is in the room then.', wrong: 'Forgets cheese on the way to other cheese', shows: { door: [-1, 0, 1], price: [0, 6, 2], nights: [[1, 2]] } },
    { title: 'Looking for the fork of every pair', text: 'With 100,000 rooms in one night there are 5 billion pairs. In the order of the walk only neighbours have to be compared. Every fork of two distant ones is the highest fork of the neighbours between them, so it is found anyway.' },
    { title: 'Tidying up too much', text: 'Somebody clears an array of 100,000 entries before each night. That alone is as slow as a walk through the whole house. Use a stack that holds only the rooms of this night, or clear only what you have touched.' },
  ],
  questions: [
    { q: 'Why may the cheapest board from the nest be used, and not only the one down from the fork?', a: 'If the cheapest lies above the fork, it is also the cheapest one on the way to the fork. So the fork can use it itself, for the price of one. What its branches ask for together is then never less, and the fork takes its own board.' },
    { q: 'How large can the small tree become?', a: 'Each room with cheese brings at most one fork, because only the place where it parts from the one before it is new. With the nest that is at most twice as many rooms as there is cheese.' },
    { q: 'What if all nights were the same size as the house?', a: 'Then the walk through the whole house is as good, and shorter to write. The sum of all rooms with cheese is limited here, so that can happen only twice.' },
    { q: 'Which other questions can be answered with such a small tree?', a: 'All those for which one walk over the whole tree would do if there were only one question: the length of all lines between the named nodes, the farthest two of them, or the sum of all distances between them.' },
    { q: 'Could I cut lines in any network like this?', a: 'No. Here exactly one way leads to each room. With rings in the house the mouse has detours, and the cheapest boards are then found with flows.' },
  ],
  related: ['lines-between-chosen-nodes', 'common-ancestor-for-many-pairs', 'largest-line-between-two-nodes', 'cheapest-roads-to-close'],
}
