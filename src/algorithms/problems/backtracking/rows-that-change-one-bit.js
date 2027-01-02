const upTo = (n) => Array.from({ length: n }, (_, i) => i)
const spoken = (xs, last = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}`)
const base2 = (x, n) => x.toString(2).padStart(n, '0')
const ones = (x) => [...x.toString(2)].filter((d) => d === '1').length
const digits = (n) => (n === 1 ? '1 digit' : `${n} digits`)
const ORDINAL = ['first', 'second', 'third', 'fourth']
const mirrored = (n) => upTo(1 << n).map((i) => i ^ (i >> 1))
const lines = (way) => way.slice(1).map((to, i) => [way[i], to])

// All numbers of n digits as points. A line joins two that differ in one digit: a square, a cube, …
function cube(n) {
  const nodes = upTo(1 << n).map((x) => base2(x, n))
  const edges = nodes.flatMap((_, x) => upTo(n).filter((i) => !(x >> i & 1)).map((i) => [x, x | (1 << i)]))
  const at = [0, 1, 3, 2]
  const pos = nodes.map((_, x) => {
    if (n < 4) return [(x & 1) * 2 + (x >> 2 & 1) * 0.85, (x >> 1 & 1) * 2 + (x >> 2 & 1) * 0.85]
    const c = at.indexOf(x & 3), r = at.indexOf(x >> 2)
    return [c - (r % 3 ? 0.3 : 0), r - (c % 3 ? 0.3 : 0)]
  })
  return { nodes, edges, pos }
}
// The disc, seen from above, with the numbers of `order` on its fields
function disc(order, n) {
  const all = order.length, angle = (i) => (2 * Math.PI * i) / all - Math.PI / 2 + Math.PI / all
  return { nodes: order.map((x) => base2(x, n)), edges: upTo(all).map((i) => [i, (i + 1) % all]), pos: order.map((_, i) => [Math.cos(angle(i)), Math.sin(angle(i))]) }
}

export default {
  rank: 331,
  title: 'Rows that change one digit at a time',
  known: ['Gray code'],
  also: ['gray code generator', 'reflected binary code', 'binary numbers that differ by one bit'],
  level: 'medium',
  sections: ['bits'],
  tags: ['backtracking', 'recursion', 'bit tricks'],
  topics: ['divide-conquer', 'stacks'],
  about: 'Put all numbers of n digits in base two into an order in which neighbours differ in one digit only.',

  task: [
    'Under a weather vane turns a round disc. It is divided into fields, and each field carries `n` marks, black or white, from which a reader sees where the wind comes from. If two marks change between two fields, one of them is always read a moment earlier, and for that moment the wind seems to come from somewhere else.',
    'Write the marks of a field as a number in base two, 1 for black and 0 for white. Return all numbers from 0 to 2ⁿ − 1, each once, in an order in which neighbours differ in exactly one digit. As the disc is round, the last and the first number are neighbours too. Begin with 0. Every order that keeps these rules is right.',
  ],
  call: {
    name: 'fieldsOfDisc',
    takes: { n: { type: 'int', label: 'Marks on a field', min: 1, max: 16, most: 4 } },
    gives: 'int[]',
  },
  examples: [
    { in: { n: 3 }, out: [0, 1, 3, 2, 6, 7, 5, 4], why: 'In base two: 000, 001, 011, 010, 110, 111, 101, 100. From one to the next a single digit changes, and from 100 back to 000 as well.' },
    { in: { n: 2 }, out: [0, 1, 3, 2], why: '00, 01, 11, 10. The other way round, 0, 2, 3, 1 is right too.' },
    { in: { n: 1 }, out: [0, 1], why: 'Two fields, one white and one black.' },
  ],
  limits: [
    { is: '1 to 16 marks', so: 'With 16 marks the disc has 65,536 fields. To build the order you may spend a few steps on each, but you cannot try orders one after the other.' },
  ],
  hints: [
    'Which numbers can stand next to 000? Draw the numbers of three digits as points and join two of them when one digit is different. What do you get?',
    'You have a right order for two digits: 00, 01, 11, 10. A 0 in front of each changes nothing. Which numbers are missing for three digits?',
    'After 010 one of the missing numbers has to follow, and only one of them differs in a single digit. In which direction would you go on from there?',
  ],
  asks: {
    views: { disc: { type: 'graph', label: 'the fields of the disc' } },
    *steps({ n }) {
      const all = 1 << n, plain = disc(upTo(all), n), good = disc(mirrored(n), n), ring = upTo(all).map((i) => [i, (i + 1) % all])
      yield { say: 'Eight fields with three marks each, written as digits: 1 is black, 0 is white. Here they stand in counting order.', disc: plain }
      yield { say: 'From 001 to 010 two marks change. If the last one is read first, the disc shows 000 for a moment. Not allowed.', disc: { ...plain, tone: { bad: [1, 2] }, paths: { bad: [[1, 2]] } } }
      yield { say: 'From 011 to 100 even all three change. So counting order does not do.', disc: { ...plain, tone: { bad: [3, 4] }, paths: { bad: [[3, 4]] } } }
      yield { say: 'In this order only one mark changes from each field to the next. Follow it from 000 to the right.', disc: { ...good, tone: {}, paths: { good: ring.slice(0, -1) } } }
      yield { say: 'The disc is round, so 100 lies next to 000. There too, only one mark changes.', disc: { ...good, tone: { good: [0, all - 1] }, paths: { good: ring } } }
      yield { say: `Return the numbers in this order, beginning with 0: ${mirrored(n).join(', ')}. Any other order without a double change is right as well.`, disc: { ...good, tone: {}, paths: { good: ring } } }
    },
  },
  hidden: [
    { name: 'Four marks, 16 fields', in: { n: 4 }, breaks: 'Code that counts up in the usual order.', catches: ['Counts up in the usual order', 'Forgets that the last field lies beside the first', 'Shifts to the left instead of to the right', 'Reads the shorter list backwards only the last time'] },
    { name: 'Five marks, 32 fields', in: { n: 5 }, breaks: 'Code that forgets that the last field lies beside the first.', catches: ['Counts up in the usual order', 'Forgets that the last field lies beside the first', 'Shifts to the left instead of to the right', 'Reads the shorter list backwards only the last time'] },
    { name: 'Six marks, 64 fields', in: { n: 6 }, breaks: 'Code that shifts to the left instead of to the right.', catches: ['Counts up in the usual order', 'Forgets that the last field lies beside the first', 'Shifts to the left instead of to the right', 'Reads the shorter list backwards only the last time'] },
    { name: 'Eight marks, 256 fields', size: 8, make: () => ({ n: 8 }), breaks: 'Code that reads the shorter list backwards only the last time.', catches: ['walk-and-step-back', 'Counts up in the usual order', 'Forgets that the last field lies beside the first', 'Shifts to the left instead of to the right', 'Reads the shorter list backwards only the last time'] },
    { name: 'Eleven marks, 2,048 fields', size: 11, make: () => ({ n: 11 }), breaks: 'Code that counts up in the usual order, or that forgets that the last field lies beside the first.', catches: ['walk-and-step-back', 'Counts up in the usual order', 'Forgets that the last field lies beside the first', 'Shifts to the left instead of to the right', 'Reads the shorter list backwards only the last time'] },
    { name: 'Random, size 16', size: 16, make: 'random', breaks: 'Ways that are right but too slow. “Walk on, step back at a dead end” runs out of time here.', catches: ['walk-and-step-back', 'Counts up in the usual order', 'Forgets that the last field lies beside the first', 'Shifts to the left instead of to the right', 'Reads the shorter list backwards only the last time'] },
  ],
  same: (got, want, { n }) => {
    if (!Array.isArray(got) || got.length !== 2 ** n || got[0] !== 0 || new Set(got).size !== got.length) return false
    return got.every((x, i) => Number.isInteger(x) && x >= 0 && x < 2 ** n && ones(x ^ got[(i + 1) % got.length]) === 1)
  },
  random: (r, n = r.int(1, 4)) => ({ n }),

  approaches: [
    {
      id: 'walk-and-step-back',
      name: 'Walk on, step back at a dead end',
      time: 'O(n^(2ⁿ))', space: 'O(n · 2ⁿ)',
      cost: 'At each of 2ⁿ places there are up to n numbers to go on with, and all these lists are kept. Because of the early cut it is far less at first: 8 tries for 3 digits, 85 for 5 and 3,692 for 6. With 7 digits it takes too long.',
      idea: [
        'Think of the numbers as points, with a line between two that differ in one digit. For three digits this is a cube. We look for a round trip that visits each corner once.',
        'Start at 0 and always go on to a number that is still free, the smallest first. When there is no way on, take the last number out of the row and try the next one at the place before.',
        'One look ahead saves most of the work. The last number has to be a neighbour of 0, so at least one of these n neighbours must stay free until the end. As soon as all of them are used up too early, the round cannot be closed any more. Whatever would follow is cut off untried.',
      ],
      right: 'The search tries every free neighbour at each place, so it can only miss a round by the cut. But the cut is made only where all neighbours of 0 are in the row and other numbers are missing. Then the last number would be one of those others, and none of them lies beside 0. So no round is lost.',
      use: 'When the rules are odd and nobody knows a pattern, for example if some fields must not lie side by side. For a few digits it is quick enough.',
      views: { cube: { type: 'graph', label: 'a line changes one digit' }, order: { type: 'row', label: 'order' } },
      *steps({ n }) {
        const all = 1 << n, shape = cube(n), order = [0], name = (x) => base2(x, n), beside = upTo(n).map((i) => 1 << i)
        let tried = 0, ends = n
        const draw = (at, say, tone, closed = false) => ({
          at, say, vars: { tried, ends },
          cube: { ...shape, tone: { kept: order.slice(0, -1), [tone]: [order.at(-1)] }, paths: { [closed ? 'good' : 'now']: closed ? [...lines(order), [order.at(-1), 0]] : lines(order) } },
          order: { cells: order, tone: { [tone]: closed ? upTo(order.length) : [order.length - 1] } },
        })
        yield draw('begin', `We look for a round trip through all ${all} points, one line at a time. It must end beside ${name(0)}. ends counts how many points beside it are free: ${n}.`, 'now')
        function* walk() {
          const x = order.at(-1)
          if (order.length === all) {
            yield draw('closed', `All ${all} numbers are in the row, and ${name(x)} lies beside ${name(0)}. The round is closed: ${tried === 1 ? '1 try' : `${tried} tries`}.`, 'good', true)
            return true
          }
          if (!ends) {
            const missing = upTo(all).filter((y) => !order.includes(y))
            yield draw('cut', `${spoken(beside.map(name))} are all used, so no point beside ${name(0)} is left for the end. But ${missing.length > 3 ? `${missing.length} numbers are` : missing.length > 1 ? `${spoken(missing.map(name))} are` : `${name(missing[0])} is`} missing. Cut here.`, 'bad')
            return false
          }
          const can = () => beside.map((bit) => x ^ bit).filter((y) => !order.includes(y)).sort((a, b) => a - b)
          let last = -1
          for (const y of can()) {
            order.push(y)
            tried++
            if (!(y & (y - 1))) ends--
            const free = beside.map((bit) => x ^ bit).filter((z) => z === y || !order.includes(z)).sort((a, b) => a - b)
            yield draw(last < 0 ? 'step' : ['back', 'step'], last < 0
              ? `From ${name(x)} ${free.length > 1 ? `the points ${spoken(free.map(name))} are free. Take the smallest, ${name(y)}` : `only ${name(y)} is free. Take it`}.${!(y & (y - 1)) ? ` It lies beside ${name(0)}, so ends goes down to ${ends}.` : ''}`
              : `Back at ${name(x)}, the next free one is ${name(y)}. Take it instead of ${name(last)}.`, 'now')
            if (yield* walk()) return true
            last = y
            order.pop()
            if (!(y & (y - 1))) ends++
          }
          yield draw('back', `Nothing else is free beside ${name(x)}. Take it out as well and step back to ${name(order.at(-2))}.`, 'bad')
          return false
        }
        yield* walk()
        return order
      },
      code: {
        python: `
def fields_of_disc(n):
    size = 1 << n
    order = [0]
    used = [True] + [False] * (size - 1)

    def walk(ends):
        if len(order) == size:
            return True                                 #@ closed
        if ends == 0:
            return False                                #@ cut
        for y in sorted(order[-1] ^ (1 << i) for i in range(n)):
            if used[y]:
                continue
            used[y] = True
            order.append(y)                             #@ step
            beside_zero = y & (y - 1) == 0
            if walk(ends - 1 if beside_zero else ends):
                return True
            used[y] = False
            order.pop()                                 #@ back
        return False

    walk(n)                                             #@ begin
    return order
`,
        js: `
function fieldsOfDisc(n) {
  const size = 1 << n, order = [0];
  const used = Array(size).fill(false);
  used[0] = true;

  function walk(ends) {
    if (order.length === size) return true;             //@ closed
    if (ends === 0) return false;                       //@ cut
    const x = order[order.length - 1], next = [];
    for (let i = 0; i < n; i++) next.push(x ^ (1 << i));
    next.sort((a, b) => a - b);
    for (const y of next) {
      if (used[y]) continue;
      used[y] = true;
      order.push(y);                                    //@ step
      const besideZero = (y & (y - 1)) === 0;
      if (walk(besideZero ? ends - 1 : ends)) return true;
      used[y] = false;
      order.pop();                                      //@ back
    }
    return false;
  }

  walk(n);                                              //@ begin
  return order;
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] fieldsOfDisc(int n) {
    int[] order = new int[1 << n];
    boolean[] used = new boolean[1 << n];
    used[0] = true;
    walk(n, order, used, 1, n);                         //@ begin
    return order;
  }

  static boolean walk(int n, int[] order, boolean[] used, int filled, int ends) {
    if (filled == order.length) return true;            //@ closed
    if (ends == 0) return false;                        //@ cut
    int[] next = new int[n];
    for (int i = 0; i < n; i++) next[i] = order[filled - 1] ^ (1 << i);
    Arrays.sort(next);
    for (int y : next) {
      if (used[y]) continue;
      used[y] = true;
      order[filled] = y;                                //@ step
      boolean besideZero = (y & (y - 1)) == 0;
      if (walk(n, order, used, filled + 1, besideZero ? ends - 1 : ends)) return true;
      used[y] = false;                                  //@ back
    }
    return false;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

bool walk(int n, vector<int>& order, vector<bool>& used, int ends) {
  if (order.size() == used.size()) return true;         //@ closed
  if (ends == 0) return false;                          //@ cut
  vector<int> next;
  for (int i = 0; i < n; i++) next.push_back(order.back() ^ (1 << i));
  sort(next.begin(), next.end());
  for (int y : next) {
    if (used[y]) continue;
    used[y] = true;
    order.push_back(y);                                 //@ step
    bool besideZero = (y & (y - 1)) == 0;
    if (walk(n, order, used, besideZero ? ends - 1 : ends)) return true;
    used[y] = false;
    order.pop_back();                                   //@ back
  }
  return false;
}

vector<int> fieldsOfDisc(int n) {
  vector<int> order = {0};
  vector<bool> used(1 << n, false);
  used[0] = true;
  walk(n, order, used, n);                              //@ begin
  return order;
}
`,
      },
    },
    {
      id: 'mirror-the-shorter-order',
      name: 'Mirror the order with one digit less',
      time: 'O(2ⁿ)', space: 'O(2ⁿ)',
      cost: 'Each number is written once, with one addition. The list doubles n times: 1, 2, 4 and so on up to 2ⁿ. The space is the answer itself.',
      idea: [
        'Suppose the order for one digit less is ready. A 0 in front of each of its numbers changes nothing, so it is the first half of the longer order.',
        'The second half is made of the same numbers with a 1 in front, read **backwards**. So the number after the seam is the same as the one before it, except for the new digit.',
        'Begin with the list 0 and do this once for each digit.',
      ],
      right: 'Three kinds of neighbours have to be checked. Within the first half nothing has changed. Within the second half both neighbours got the same 1, and they were neighbours before, only the other way round. At the seam and from the end back to the start stand two copies of one number, and only the new digit is different.',
      use: 'When you need the whole list. The trick of building the next size out of a mirrored copy also helps in other puzzles, for example with folded strips of paper.',
      views: { marks: { type: 'grid', label: 'each column is a number, from top to bottom' } },
      *steps({ n }) {
        const all = 1 << n, order = [0], name = (x) => base2(x, n)
        const draw = (at, say, tone = {}, extra = {}) => ({
          at, say, vars: { ...extra, size: order.length },
          marks: { rows: upTo(n).map((r) => upTo(all).map((c) => (c < order.length ? Number(name(order[c])[r]) : ''))), top: upTo(all).map((c) => (c < order.length ? String(order[c]) : '')), left: upTo(n).map((r) => String(1 << (n - 1 - r))), tone },
        })
        const column = (c, from = 0) => upTo(n).slice(from).map((r) => [r, c])
        yield draw('begin', `We look for a row of columns in which neighbours differ in one digit. Without any digit used there is only 0. size is how many numbers are ready.`, { now: column(0) })
        for (let bit = 0; bit < n; bit++) {
          const front = 1 << bit, r = n - 1 - bit, size = order.length
          if (bit) yield draw('digit', `The first ${size} are in a right order. Now the digit worth ${front}: copy them backwards, with a 1 there. So the last one comes first.`, { kept: upTo(size).flatMap((c) => column(c, r + 1)), now: upTo(size).map((c) => [r, c]) }, { front })
          for (let i = size - 1; i >= 0; i--) {
            order.push(order[i] + front)
            const c = order.length - 1, a = name(order[c - 1]), b = name(order[c]), seam = i === size - 1
            yield draw('copy', seam
              ? `Copy ${name(order[i])} with a 1 for the digit worth ${front}: ${b}. It stands beside the number it was copied from, so only this one digit is different.`
              : `Copy ${name(order[i])}: ${b}. ${name(order[i])} and ${name(order[i + 1])} differ in one digit, so ${b} and ${a} do too, as both got the same 1.`, { pair: column(i, r + 1), good: column(c, r + 1), now: [[r, c]] }, { front })
          }
        }
        const last = name(order.at(-1))
        yield draw('end', `All ${all} numbers are there. The last, ${last}, is the copy of ${name(0)} with a 1 in front, so the way back to the start changes one digit as well.`, { good: [...column(0), ...column(all - 1)] })
        return order
      },
      code: {
        python: `
def fields_of_disc(n):
    order = [0]                                         #@ begin
    for bit in range(n):
        front = 1 << bit                                #@ digit
        for i in range(len(order) - 1, -1, -1):
            order.append(order[i] + front)              #@ copy
    return order                                        #@ end
`,
        js: `
function fieldsOfDisc(n) {
  const order = [0];                                    //@ begin
  for (let bit = 0; bit < n; bit++) {
    const front = 1 << bit;                             //@ digit
    for (let i = order.length - 1; i >= 0; i--) {
      order.push(order[i] + front);                     //@ copy
    }
  }
  return order;                                         //@ end
}
`,
        java: `
class Solution {
  static int[] fieldsOfDisc(int n) {
    int[] order = new int[1 << n];                      //@ begin
    int size = 1;
    for (int bit = 0; bit < n; bit++) {
      int front = 1 << bit;                             //@ digit
      for (int i = size - 1; i >= 0; i--) {
        order[2 * size - 1 - i] = order[i] + front;     //@ copy
      }
      size *= 2;
    }
    return order;                                       //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> fieldsOfDisc(int n) {
  vector<int> order = {0};                              //@ begin
  for (int bit = 0; bit < n; bit++) {
    int front = 1 << bit;                               //@ digit
    for (int i = (int)order.size() - 1; i >= 0; i--) {
      order.push_back(order[i] + front);                //@ copy
    }
  }
  return order;                                         //@ end
}
`,
      },
    },
    {
      id: 'shift-and-xor',
      name: 'Work out each place by a formula',
      time: 'O(2ⁿ)', space: 'O(1)',
      cost: 'One shift and one XOR for each of the 2ⁿ places. Apart from the answer nothing is stored, and the number of a single place takes one step.',
      idea: [
        'The number at place i can be worked out from i alone. Compare each digit of i with the digit to its left: write 1 if they are different and 0 if they are equal. For the first digit the left one counts as 0.',
        'The computer does this for all digits at once. `i >> 1` moves all digits one place to the right, so that each stands under its right neighbour. XOR, written `^`, gives 1 exactly where the two lines differ.',
      ],
      right: 'Counting from i to i + 1 turns some 1s at the end into 0s and the 0 in front of them into a 1, for example 0011 into 0100. Inside the group at the end equal digits stay equal. The first of the group had a 0 on its left and is 1, afterwards it has a 1 there and is 0: still different. Only the digit that turned from 0 into 1 now compares differently with its left neighbour. So one digit of the result changes. And no number comes twice, because i can be read back from it, digit by digit from the left.',
      use: 'When you need the number for one place only, or all of them without a list in memory. This is how it is done in electronics.',
      views: { sum: { type: 'grid', label: 'the two lines and where they differ' }, order: { type: 'row', label: 'order' } },
      *steps({ n }) {
        const all = 1 << n, order = [], name = (x) => base2(x, n)
        const draw = (at, say, i, tone, mark) => ({
          at, say, vars: { i },
          sum: { rows: [name(i), name(i >> 1), name(i ^ (i >> 1))].map((x) => [...x].map(Number)), left: ['i', 'i >> 1', 'result'], tone },
          order: { cells: upTo(all).map((c) => order[c] ?? ''), tone: mark },
        })
        order.push(0)
        yield draw('begin', `i is the place in the order. Put i over a copy that is moved one digit to the right. Where the two differ, write a 1. At place 0 nothing differs: 0.`, 0, { now: upTo(n).map((c) => [2, c]) }, { now: [0] })
        for (let i = 1; i < all; i++) {
          const code = i ^ (i >> 1), text = name(code), before = name(order.at(-1)), at = [...text].findIndex((d, k) => d !== before[k])
          const differ = upTo(n).filter((k) => text[k] === '1')
          order.push(code)
          yield draw('place', `Place ${i}: ${name(i)} and ${name(i >> 1)} differ ${n === 1 ? 'in the only digit' : `at the ${spoken(differ.map((k) => ORDINAL[k]))} digit`}. That gives ${text}, or ${code}. Since ${before} only ${n === 1 ? 'this digit' : `the ${ORDINAL[at]} digit`} has changed.`, i, { pair: differ.flatMap((k) => [[0, k], [1, k]]), good: differ.map((k) => [2, k]), now: [[2, at]] }, { now: [i] })
        }
        yield draw('end', `All ${all} places are filled, each one from its number alone. The last one is ${name(order.at(-1))}, one digit away from ${name(0)}.`, all - 1, {}, { good: upTo(all) })
        return order
      },
      code: {
        python: `
def fields_of_disc(n):
    order = []
    for i in range(1 << n):                             #@ begin
        order.append(i ^ (i >> 1))                      #@ begin place
    return order                                        #@ end
`,
        js: `
function fieldsOfDisc(n) {
  const order = [];
  for (let i = 0; i < 1 << n; i++) {                    //@ begin
    order.push(i ^ (i >> 1));                           //@ begin place
  }
  return order;                                         //@ end
}
`,
        java: `
class Solution {
  static int[] fieldsOfDisc(int n) {
    int[] order = new int[1 << n];
    for (int i = 0; i < order.length; i++) {            //@ begin
      order[i] = i ^ (i >> 1);                          //@ begin place
    }
    return order;                                       //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> fieldsOfDisc(int n) {
  vector<int> order;
  for (int i = 0; i < 1 << n; i++) {                    //@ begin
    order.push_back(i ^ (i >> 1));                      //@ begin place
  }
  return order;                                         //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts up in the usual order',
      js: `
function fieldsOfDisc(n) {
  return Array.from({ length: 1 << n }, (_, i) => i);
}
`,
    },
    {
      name: 'Forgets that the last field lies beside the first',
      js: `
function fieldsOfDisc(n) {
  const order = [0], used = new Set([0]);
  while (order.length < 1 << n) {
    const x = order[order.length - 1];
    let best = -1;
    for (let i = 0; i < n; i++) {
      const y = x ^ (1 << i);
      if (!used.has(y) && (best < 0 || y < best)) best = y;
    }
    if (best < 0) break;
    used.add(best);
    order.push(best);
  }
  return order;
}
`,
    },
    {
      name: 'Shifts to the left instead of to the right',
      js: `
function fieldsOfDisc(n) {
  const order = [], size = 1 << n;
  for (let i = 0; i < size; i++) order.push((i ^ (i << 1)) & (size - 1));
  return order;
}
`,
    },
    {
      name: 'Reads the shorter list backwards only the last time',
      js: `
function fieldsOfDisc(n) {
  const half = 1 << (n - 1), order = [];
  for (let i = 0; i < half; i++) order.push(i);
  for (let i = half - 1; i >= 0; i--) order.push(i + half);
  return order;
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking the numbers in counting order', text: 'When counting, a carry changes several digits at once: after 01 comes 10, and both digits are different. That is just what the disc must avoid.', wrong: 'Counts up in the usual order', shows: { n: 2 } },
    { title: 'Not looking at the way back to the start', text: 'The order 0, 1, 3, 2, 6, 4, 5, 7 is right from step to step. But the disc is round, and from 111 back to 000 three digits change.', wrong: 'Forgets that the last field lies beside the first', shows: { n: 3 } },
    { title: 'Mixing up the two shifts', text: 'With `i << 1` each digit is compared with its right neighbour, and the numbers get one digit too long. Place 1 becomes 11, two digits away from 00.', wrong: 'Shifts to the left instead of to the right', shows: { n: 2 } },
    { title: 'Mirroring a list that is not right itself', text: 'The mirror repairs only the seam. If the first half is in counting order, its faults come back in the second half. The mirror is needed for every digit, from the first one on.', wrong: 'Reads the shorter list backwards only the last time', shows: { n: 3 } },
  ],
  questions: [
    { q: 'What is Gray code used for?', a: 'For everything that is read while it moves: discs that measure an angle, knobs without an end stop, sliding rulers. It is also used where a signal passes between two parts of a chip that do not share a clock. The name goes back to the physicist Frank Gray.' },
    { q: 'Is there only one right order?', a: 'No. For three digits there are 12 orders that begin with 0 and close the round, for four digits 2,688. The one made by mirroring is the best known, because it has such a short formula.' },
    { q: 'How do I get from the number back to its place?', a: 'Go through the digits from left to right and keep the running XOR of those you have seen. For 111 that is 1, then 0, then 1, so 101, which is place 5.' },
    { q: 'Why does the search get so slow?', a: 'A bad choice near the start often shows only at the very end, when the round will not close. Until then the search tries everything in between. Without the look at the neighbours of 0, five digits need 2,835 tries and not 85.' },
    { q: 'Would another order of trying help?', a: 'Yes, here even very much. If you always change the last digit that leads to a free number, you never have to step back, and you get the mirrored order. But you only know that after you have understood the pattern.' },
  ],
  related: ['rows-of-zeros-and-ones', 'move-a-tower-of-disks', 'how-many-ones-in-base-two'],
}
