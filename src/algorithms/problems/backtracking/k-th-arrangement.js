const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const factorial = (n) => range(2, n + 1).reduce((a, b) => a * b, 1)
const big = (n) => n.toLocaleString('en-US')
const some = (n, one) => `${big(n)} ${one}${n === 1 ? '' : 's'}`
const list = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const PLACE = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth']

export default {
  rank: 549,
  title: 'The k-th arrangement',
  known: ['factorial number system', 'Lehmer code'],
  also: ['permutation sequence', 'k-th permutation', 'unranking a permutation'],
  level: 'medium',
  tags: ['backtracking', 'counting', 'maths', 'recursion'],
  topics: ['arrays'],
  about: 'All orders of a group stand in a list, sorted like words. Find the one at a given place without writing the list.',

  task: [
    'After each show the `players` of a theatre group bow in a row. They wear the numbers 1, 2, 3 and so on, and to be fair they stand in a new order every evening.',
    'So that none is forgotten, the orders follow each other like words in a dictionary: the number on the far left counts most, then the one beside it. On the first evening they stand 1 2 3 4, on the second 1 2 4 3, and on the last 4 3 2 1.',
    'Return the order for the given `evening`. Evenings are counted from 1, and there are always enough orders.',
  ],
  call: {
    name: 'bowOrder',
    takes: {
      players: { type: 'int', label: 'Players', min: 1, max: 18, most: 5 },
      evening: { type: 'long', label: 'Evening', min: 1, max: 6402373705728000, most: 120 },
    },
    gives: 'int[]',
    valid: ({ players, evening }) => (evening > factorial(players) ? `Evening: ${players} players have only ${big(factorial(players))} orders.` : undefined),
  },
  examples: [
    { in: { players: 4, evening: 16 }, out: [3, 2, 4, 1], why: 'Evening 13 is the first one with 3 on the left: 3 1 2 4. Then come 3 1 4 2, 3 2 1 4 and, on evening 16, 3 2 4 1.' },
    { in: { players: 3, evening: 4 }, out: [2, 3, 1], why: 'The orders are 123, 132, 213, 231, 312 and 321.' },
    { in: { players: 5, evening: 1 }, out: [1, 2, 3, 4, 5], why: 'The first evening is always the rising order.' },
    { in: { players: 4, evening: 24 }, out: [4, 3, 2, 1], why: '4 players have 4 · 3 · 2 · 1 = 24 orders, and the falling one is the last.' },
  ],
  limits: [
    { is: '1 to 18 players', so: '18 players have about 6.4 quadrillion orders. At a million orders a second, going through them takes 200 years.' },
    { is: 'The evening is at most the number of orders', so: 'It can have 16 digits, so in Java and C++ it needs a 64-bit number.', met: ({ players, evening }) => evening === factorial(players) },
  ],
  hints: [
    'On how many evenings does the 1 stand on the far left? When does the 2 take over?',
    'With 4 players, each number stands in front for 6 evenings. Which one stands there on evening 16, and how many evenings of its block have passed already?',
    'Once the first place is settled, the other players form a smaller group with the same question. Which evening do they have to look up?',
  ],
  asks: {
    views: { orders: { type: 'grid', label: 'evening, and who stands where' } },
    *steps() {
      const all = [[1, [1, 2, 3, 4]], [2, [1, 2, 4, 3]], [3, [1, 3, 2, 4]], [16, [3, 2, 4, 1]], [24, [4, 3, 2, 1]]]
      const draw = (say, picks, tone) => ({ say, orders: { rows: picks.map((i) => all[i][1]), left: picks.map((i) => all[i][0]), tone } })
      yield draw('Four players bow in a row. On evening 1 they stand 1 2 3 4.', [0], { good: [[0, 0], [0, 1], [0, 2], [0, 3]] })
      yield draw('The next order changes as far to the right as possible. On evening 2 it is 1 2 4 3.', [0, 1], { now: [[1, 2], [1, 3]] })
      yield draw('Evening 3 brings 1 3 2 4. It cannot come earlier, because 3 in the second place is more than 2.', [0, 1, 2], { bad: [[2, 1]], pair: [[0, 1], [1, 1]] })
      yield draw('Each order comes up once. The last one is 4 3 2 1, on evening 24.', [0, 1, 2, 4], { kept: [[3, 0], [3, 1], [3, 2], [3, 3]] })
      yield draw('Wanted is the order of evening 16. It is 3 2 4 1.', [0, 1, 2, 3, 4], { good: [[3, 0], [3, 1], [3, 2], [3, 3]] })
    },
  },
  hidden: [
    { name: 'One player', in: { players: 1, evening: 1 }, breaks: 'Code that forgets that the evenings are counted from 1. With one player there is only this one.' },
    { name: 'Two players, second evening', in: { players: 2, evening: 2 }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'Last evening of the first block', in: { players: 4, evening: 6 }, breaks: 'Code that does not take the used numbers out.', catches: ['Counts the evenings from 0', 'Swaps the chosen number to the front', 'Does not take the used numbers out', 'Keeps the block size of the first place'] },
    { name: 'First evening of the second block', in: { players: 4, evening: 7 }, breaks: 'Code that counts the evenings from 0.', catches: ['Counts the evenings from 0', 'Does not take the used numbers out'] },
    { name: 'Second to last', in: { players: 5, evening: 119 }, breaks: 'Code that swaps the chosen number to the front.', catches: ['Counts the evenings from 0', 'Swaps the chosen number to the front', 'Does not take the used numbers out', 'Keeps the block size of the first place'] },
    { name: 'Half way', in: { players: 5, evening: 60 }, breaks: 'Code that keeps the block size of the first place.', catches: ['Counts the evenings from 0', 'Swaps the chosen number to the front', 'Does not take the used numbers out', 'Keeps the block size of the first place'] },
    { name: 'Eight players', in: { players: 8, evening: 20000 }, breaks: 'Code that does not take the used numbers out, or that swaps the chosen number to the front.', catches: ['Counts the evenings from 0', 'Swaps the chosen number to the front', 'Does not take the used numbers out', 'Keeps the block size of the first place'] },
    { name: 'Random, size 18', size: 18, make: 'random', breaks: 'Ways that are right but too slow. “Form the orders one after the other” runs out of time here.', catches: ['evening-by-evening', 'Counts the evenings from 0', 'Swaps the chosen number to the front', 'Does not take the used numbers out', 'Keeps the block size of the first place'] },
    { name: 'Hardest, size 18', size: 18, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Form the orders one after the other” runs out of time here.', catches: ['evening-by-evening', 'Counts the evenings from 0', 'Swaps the chosen number to the front', 'Keeps the block size of the first place'] },
  ],
  random: (r, n = r.int(1, 5)) => ({ players: n, evening: 1 + range(1, n).reduce((sum, i) => sum + r.int(0, i) * factorial(i), 0) }),
  worst: (n) => ({ players: n, evening: n > 18 ? 1 : factorial(n) }),

  approaches: [
    {
      id: 'evening-by-evening',
      name: 'Form the orders one after the other',
      time: 'O(n · n!)', space: 'O(n)',
      cost: 'n players have 1 · 2 · 3 · … · n orders, and each takes up to n steps to form. For the last evening all of them are formed: 24 with 4 players, 3.6 million with 10.',
      idea: [
        'Fill the places from left to right, each time with the smallest number that is still free. When all places are filled, that is one order. Count it.',
        'If it is not the wanted evening, step back: take the last number away and put the next larger free one there. The orders come up exactly in the order of the dictionary.',
      ],
      right: 'On each place the numbers are tried from small to large, and all orders with a smaller number there are finished before the next one begins. That is what sorted like words means. So the order that is formed as number k is the one of evening k.',
      use: 'When all orders are needed anyway. For one of them the counting is wasted work.',
      views: { order: { type: 'row', label: 'order of this evening' }, seen: { type: 'set', label: 'the last evenings' } },
      *steps({ players, evening }) {
        let order = range(1, players + 1)
        const seen = []
        const draw = (at, say, count, tone) => ({ at, say, vars: { count, evening }, order: { cells: order, tone }, seen: { cells: seen.slice(-12).map((x) => x.join('')), tone: evening === count ? { good: [order.join('')] } : { now: [order.join('')] } } })
        for (let count = 1; count <= evening; count++) {
          const old = order
          let p = 0
          if (count > 1) {
            for (p = players - 2; old[p] > old[p + 1];) p--
            const next = Math.min(...old.slice(p + 1).filter((x) => x > old[p]))
            order = [...old.slice(0, p), next, ...old.slice(p).filter((x) => x !== next).sort((a, b) => a - b)]
          }
          seen.push(order)
          const from = range(p, players), end = count === evening
          const say = count === 1 ? `Evening 1: always the smallest free number, that gives ${order.join(' ')}.` : `Evening ${count}: step back to the ${PLACE[p]} place, where ${old[p]} becomes ${order[p]}. Then again always the smallest that is free.`
          yield draw(end ? ['choose', 'count', 'found'] : ['choose', 'count'], end ? `${say} This is the evening we want.` : say, count, end ? { good: range(0, players) } : { now: from })
        }
        return order
      },
      code: {
        python: `
def bow_order(players, evening):
    order, used = [], [False] * (players + 1)
    count = 0

    def fill():
        nonlocal count
        if len(order) == players:
            count += 1                          #@ count
            return count == evening             #@ found
        for number in range(1, players + 1):
            if used[number]:
                continue
            used[number] = True
            order.append(number)                #@ choose
            if fill():
                return True
            order.pop()
            used[number] = False
        return False

    fill()
    return order
`,
        js: `
function bowOrder(players, evening) {
  const order = [], used = Array(players + 1).fill(false);
  let count = 0;

  function fill() {
    if (order.length === players) {
      count++;                                  //@ count
      return count === evening;                 //@ found
    }
    for (let number = 1; number <= players; number++) {
      if (used[number]) continue;
      used[number] = true;
      order.push(number);                       //@ choose
      if (fill()) return true;
      order.pop();
      used[number] = false;
    }
    return false;
  }

  fill();
  return order;
}
`,
        java: `
class Solution {
  static int[] order;
  static boolean[] used;
  static long count;

  static int[] bowOrder(int players, long evening) {
    order = new int[players];
    used = new boolean[players + 1];
    count = 0;
    fill(0, evening);
    return order;
  }

  static boolean fill(int place, long evening) {
    if (place == order.length) {
      count++;                                  //@ count
      return count == evening;                  //@ found
    }
    for (int number = 1; number <= order.length; number++) {
      if (used[number]) continue;
      used[number] = true;
      order[place] = number;                    //@ choose
      if (fill(place + 1, evening)) return true;
      used[number] = false;
    }
    return false;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

struct Group {
  vector<int> order;
  vector<bool> used;
  long long count;

  bool fill(size_t place, long long evening) {
    if (place == order.size()) {
      count++;                                  //@ count
      return count == evening;                  //@ found
    }
    for (size_t number = 1; number <= order.size(); number++) {
      if (used[number]) continue;
      used[number] = true;
      order[place] = number;                    //@ choose
      if (fill(place + 1, evening)) return true;
      used[number] = false;
    }
    return false;
  }
};

vector<int> bowOrder(int players, long long evening) {
  Group group{vector<int>(players), vector<bool>(players + 1, false), 0};
  group.fill(0, evening);
  return group.order;
}
`,
      },
    },
    {
      id: 'skip-whole-blocks',
      name: 'Skip whole blocks of evenings',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For each of the n places one division, and then a number is taken out of a list of at most n. With 18 players that are about 170 small steps instead of 6.4 quadrillion orders.',
      idea: [
        'With 4 players, the 1 stands on the far left for 6 evenings, because the three others have 3 · 2 · 1 = 6 orders. Then the 2 stands there for 6 evenings, and so on. The orders form blocks of equal size.',
        'Ask how many evenings have to pass before the wanted one. For evening 16 these are 15. Two blocks of 6 fit into 15, so skip two numbers and take the third one. Nobody has to enter the two blocks.',
        '3 evenings are left to pass. The three players who are still free have blocks of 2, so the same question comes again with smaller numbers.',
      ],
      right: 'In dictionary order all orders with the same beginning stand next to each other. Behind a fixed beginning with m free players there are 1 · 2 · … · m orders, whatever numbers they are. So the division tells exactly which block the evening falls into, and the remainder is its place inside this block.',
      use: 'The way to remember. It works wherever the size of a branch can be calculated: then you can walk down to the k-th leaf without visiting any other.',
      views: {
        free: { type: 'row', label: 'free players, each with a block of its own', index: false }, tree: { type: 'tree', label: 'one way down, red: blocks skipped' },
        order: { type: 'row', label: 'order' },
      },
      *steps({ players, evening }) {
        const cells = [''], kids = [[]], notes = {}, way = [0], cut = [], order = []
        let block = factorial(players - 1), pass = evening - 1, free = range(1, players + 1), skipped = 0
        const add = (text, note) => { const id = cells.push(text) - 1; kids.push([]); kids[way.at(-1)].push(id); if (note) notes[id] = `−${note}`; return id }
        const draw = (at, say, tone = {}, look = 'now', fresh = []) => ({
          at, say, vars: { pass, block }, free: { cells: free, tone },
          tree: { cells: [...cells], kids: kids.map((k) => [...k]), notes: { ...notes }, tone: { bad: [...cut], [look]: way.slice(1) } },
          order: { cells: [...order, ...range(order.length, players).map(() => '')], tone: { [look]: fresh } },
        })
        yield draw('before', `Before evening ${evening}, ${some(pass, 'evening')} ${pass === 1 ? 'has' : 'have'} to pass. ${players > 1 ? `Each number stands on the left for ${some(block, 'evening')}` : 'There is only one order anyway'}.`)
        for (let left = players - 1; left >= 0; left--) {
          let small = left < players - 1 ? ['smaller'] : []   // the block was cut after the last place
          const index = Math.floor(pass / block), out = free.slice(0, index), rest = pass - index * block
          if (index) {
            for (const x of out) cut.push(add(x, block))
            skipped += index * block
            yield draw([...small, 'skip'], `${index === 1 ? `One block of ${block} fits` : `${index} blocks of ${block} fit`} into ${pass}. So skip ${list(out)} without looking: ${some(index * block, 'evening')} pass${index * block === 1 ? 'es' : ''} at once.`, { bad: range(0, index) })
            small = []
          }
          const x = free[index]
          pass = rest
          way.push(add(x)); order.push(x)
          const say = left ? `${index ? '' : `Blocks of ${block} are too large to skip one. `}Take ${index ? 'the next one' : 'the first free number'}, ${x}. Still ${some(pass, 'evening')} to pass.` : `Only ${x} is ${index ? 'left' : 'free'}. ${skipped ? `The order is ${order.join(' ')}, and ${skipped === 1 ? '1 order was' : `${skipped} orders were`} never formed` : `The order is ${order.join(' ')}`}.`
          yield draw([...small, 'pass', 'take'], say, { [left ? 'now' : 'good']: [index] }, left ? 'now' : 'good', left ? [order.length - 1] : range(0, players))
          free = free.filter((y) => y !== x)
          if (left) block /= left
        }
        return order
      },
      code: {
        python: `
def bow_order(players, evening):
    block = 1
    for i in range(2, players):
        block *= i
    free = list(range(1, players + 1))
    order = []
    before = evening - 1                        #@ before
    for left in range(players - 1, -1, -1):
        index = before // block                 #@ skip
        before %= block                         #@ pass
        order.append(free.pop(index))           #@ take
        if left:
            block //= left                      #@ smaller
    return order
`,
        js: `
function bowOrder(players, evening) {
  let block = 1;
  for (let i = 2; i < players; i++) block *= i;
  const free = Array.from({ length: players }, (_, i) => i + 1);
  const order = [];
  let before = evening - 1;                     //@ before
  for (let left = players - 1; left >= 0; left--) {
    const index = Math.floor(before / block);   //@ skip
    before %= block;                            //@ pass
    order.push(free.splice(index, 1)[0]);       //@ take
    if (left) block /= left;                    //@ smaller
  }
  return order;
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] bowOrder(int players, long evening) {
    long block = 1;
    for (int i = 2; i < players; i++) block *= i;
    List<Integer> free = new ArrayList<>();
    for (int i = 1; i <= players; i++) free.add(i);
    int[] order = new int[players];
    long before = evening - 1;                  //@ before
    for (int left = players - 1; left >= 0; left--) {
      int index = (int) (before / block);       //@ skip
      before %= block;                          //@ pass
      order[players - 1 - left] = free.remove(index);   //@ take
      if (left > 0) block /= left;              //@ smaller
    }
    return order;
  }
}
`,
        cpp: `
#include <numeric>
#include <vector>
using namespace std;

vector<int> bowOrder(int players, long long evening) {
  long long block = 1;
  for (int i = 2; i < players; i++) block *= i;
  vector<int> free(players), order;
  iota(free.begin(), free.end(), 1);
  long long before = evening - 1;               //@ before
  for (int left = players - 1; left >= 0; left--) {
    int index = before / block;                 //@ skip
    before %= block;                            //@ pass
    order.push_back(free[index]);               //@ take
    free.erase(free.begin() + index);
    if (left) block /= left;                    //@ smaller
  }
  return order;
}
`,
      },
    },
    {
      id: 'read-like-a-clock',
      name: 'Read the evening like a clock, from the right',
      time: 'O(n²)', space: 'O(n)',
      cost: 'n divisions by small numbers, and after each the numbers already placed are looked at once: 1 + 2 + … + n steps. No number is ever larger than the evening itself, so nothing can overflow.',
      idea: [
        'To turn seconds into hours, minutes and seconds you divide by 60, keep the remainder, divide by 60 again. The orders are a clock as well, only that each place has its own size: the last place has 1 position, the one before it 2, then 3, then 4.',
        'So divide the evenings that have passed by 1, 2, 3 and so on and keep the remainders. The remainder of a place says how many smaller numbers stand to the right of it.',
        'Build the row from right to left. A new number with 2 smaller ones behind it has to be a 3. Those behind it that are 3 or more move up by one, and their order stays.',
      ],
      right: 'Count for each place how many smaller numbers stand behind it. The last place can only have 0, the one before 0 or 1, the next 0 to 2. These counters run like a clock: the right ones turn first, and each full turn moves the next one on. As many readings exist as there are orders, so each reading belongs to one order.',
      use: 'When factorials would grow too large, or for the way back: count the smaller numbers behind each place, and you know the evening of an order.',
      views: { clock: { type: 'grid', label: 'one column for each place, filled from the right' } },
      *steps({ players, evening }) {
        const rows = [0, 1, 2].map(() => Array(players).fill('')), top = range(0, players).map((c) => `÷${players - c}`)
        let rest = evening - 1, order = []
        const draw = (at, say, tone = {}) => ({ at, say, vars: { passed: evening - 1 }, clock: { rows: rows.map((r) => [...r]), left: ['number', 'remainder', 'order'], top, tone } })
        yield draw('before', `Before evening ${evening}, ${some(rest, 'evening')} ${rest === 1 ? 'has' : 'have'} passed. We divide this number by 1, by 2 and so on, from right to left.`)
        for (let i = 1; i <= players; i++) {
          const c = players - i, smaller = rest % i, whole = Math.floor(rest / i)
          rows[0][c] = rest; rows[1][c] = smaller
          yield draw('divide', i === 1 ? 'Divided by 1 there is never a remainder. The last place has nobody behind it, so 0 smaller numbers are right.' : `${rest} divided by ${i} is ${whole}, remainder ${smaller}. So to the right of this place ${smaller === 1 ? 'stands' : 'stand'} ${smaller || 'no'} smaller number${smaller === 1 ? '' : 's'}.`, { now: [[0, c], [1, c]] })
          rest = whole
          const up = order.map((x, j) => (x > smaller ? [2, c + 1 + j] : null)).filter(Boolean), old = order.filter((x) => x > smaller)
          order = [smaller + 1, ...order.map((x) => (x > smaller ? x + 1 : x))]
          order.forEach((x, j) => { rows[2][c + j] = x })
          const last = i === players
          yield draw(['insert', ...(up.length ? ['up'] : []), ...(last ? ['end'] : [])], `${smaller ? `With ${smaller} smaller behind it, it` : 'With no smaller one behind it, it'} has to be ${smaller + 1}. ${up.length ? `The ${list(old)} behind it move${up.length === 1 ? 's' : ''} up by one. ` : i > 1 ? 'Nobody behind it has to move up. ' : ''}${last ? `The order is ${order.join(' ')}.` : ''}`.trim(), last ? { good: range(0, players).map((x) => [2, x]) } : { now: [[2, c]], pair: up })
        }
        return order
      },
      code: {
        python: `
def bow_order(players, evening):
    before = evening - 1                        #@ before
    order = []
    for i in range(1, players + 1):
        before, smaller = divmod(before, i)     #@ divide
        for j in range(len(order)):
            if order[j] > smaller:
                order[j] += 1                   #@ up
        order.insert(0, smaller + 1)            #@ insert
    return order                                #@ end
`,
        js: `
function bowOrder(players, evening) {
  let before = evening - 1;                     //@ before
  const order = [];
  for (let i = 1; i <= players; i++) {
    const smaller = before % i;                 //@ divide
    before = Math.floor(before / i);
    for (let j = 0; j < order.length; j++) {
      if (order[j] > smaller) order[j]++;       //@ up
    }
    order.unshift(smaller + 1);                 //@ insert
  }
  return order;                                 //@ end
}
`,
        java: `
class Solution {
  static int[] bowOrder(int players, long evening) {
    long before = evening - 1;                  //@ before
    int[] order = new int[players];
    for (int i = 1; i <= players; i++) {
      int smaller = (int) (before % i);         //@ divide
      before /= i;
      int place = players - i;
      for (int j = place + 1; j < players; j++) {
        if (order[j] > smaller) order[j]++;     //@ up
      }
      order[place] = smaller + 1;               //@ insert
    }
    return order;                               //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> bowOrder(int players, long long evening) {
  long long before = evening - 1;               //@ before
  vector<int> order(players);
  for (int i = 1; i <= players; i++) {
    int smaller = before % i;                   //@ divide
    before /= i;
    int place = players - i;
    for (int j = place + 1; j < players; j++) {
      if (order[j] > smaller) order[j]++;       //@ up
    }
    order[place] = smaller + 1;                 //@ insert
  }
  return order;                                 //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts the evenings from 0',
      js: `
function bowOrder(players, evening) {
  let block = 1, before = evening;
  for (let i = 2; i < players; i++) block *= i;
  const free = Array.from({ length: players }, (_, i) => i + 1), order = [];
  for (let left = players - 1; left >= 0; left--) {
    order.push(free.splice(Math.min(Math.floor(before / block), left), 1)[0]);
    before %= block;
    if (left) block /= left;
  }
  return order;
}
`,
    },
    {
      name: 'Swaps the chosen number to the front',
      js: `
function bowOrder(players, evening) {
  let block = 1, before = evening - 1;
  for (let i = 2; i < players; i++) block *= i;
  const order = Array.from({ length: players }, (_, i) => i + 1);
  for (let place = 0; place < players; place++) {
    const j = place + Math.floor(before / block);
    [order[place], order[j]] = [order[j], order[place]];
    before %= block;
    if (place < players - 1) block /= players - 1 - place;
  }
  return order;
}
`,
    },
    {
      name: 'Does not take the used numbers out',
      js: `
function bowOrder(players, evening) {
  let block = 1, before = evening - 1;
  for (let i = 2; i < players; i++) block *= i;
  const order = [];
  for (let left = players - 1; left >= 0; left--) {
    order.push(Math.floor(before / block) + 1);
    before %= block;
    if (left) block /= left;
  }
  return order;
}
`,
    },
    {
      name: 'Keeps the block size of the first place',
      js: `
function bowOrder(players, evening) {
  let block = 1, before = evening - 1;
  for (let i = 2; i < players; i++) block *= i;
  const free = Array.from({ length: players }, (_, i) => i + 1), order = [];
  while (free.length) {
    order.push(free.splice(Math.min(Math.floor(before / block), free.length - 1), 1)[0]);
    before %= block;
  }
  return order;
}
`,
    },
  ],
  mistakes: [
    { title: 'Being off by one evening', text: 'On evening 6 the 1 still stands in front, but 6 / 6 is already 1. Divide the evenings that have passed, one less than the number of the evening.', wrong: 'Counts the evenings from 0', shows: { players: 4, evening: 6 } },
    { title: 'Swapping instead of taking out', text: 'If the 3 trades places with the 1, the others stand there as 2 1 4. They have to stay sorted, as 1 2 4, or the next division picks the wrong one.', wrong: 'Swaps the chosen number to the front', shows: { players: 4, evening: 13 } },
    { title: 'Taking the count for the number', text: 'Two blocks skipped means the third of the free numbers. Only on the first place is that always the 3.', wrong: 'Does not take the used numbers out', shows: { players: 3, evening: 4 } },
    { title: 'Forgetting that blocks shrink', text: 'With each place that is settled one player less is free. Behind the first place a block has 6 evenings, behind the second only 2.', wrong: 'Keeps the block size of the first place', shows: { players: 4, evening: 3 } },
  ],
  questions: [
    { q: 'How do I find the evening for a given order?', a: 'Go the other way. For 3 2 4 1 count the smaller numbers to the right of each place: 2, 1, 1 and 0. Then 2 · 6 + 1 · 2 + 1 · 1 = 15 evenings have passed, so it is evening 16.' },
    { q: 'I only need the order of tomorrow. Do I have to count?', a: 'No. From one order to the next there is a shorter way that looks only at the right end of the row. Counting pays when you want to jump far.' },
    { q: 'What changes if two players look the same?', a: 'Then the blocks have different sizes. For each choice you calculate how many different orders the rest has, which is the factorial divided by the factorials of the equal ones, and skip block by block.' },
    { q: 'Can I draw a fair random order this way?', a: 'Yes: draw one evening between the first and the last and look up its order. In practice one shuffles the row directly, which needs no large numbers.' },
  ],
  related: ['next-larger-arrangement', 'all-arrangements-of-a-list', 'k-th-number-in-dictionary-order'],
}
