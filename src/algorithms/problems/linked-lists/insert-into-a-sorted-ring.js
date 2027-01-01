const from = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const turned = (list, k) => [...list.slice(k), ...list.slice(0, k)]
const ring = (cells) => ({ cells, back: cells.length ? 0 : null })
const falls = (cells) => from(0, cells.length).filter((i) => cells[i] > cells[(i + 1) % cells.length])
// Behind which key the new one is hung in, counted from the held one
function gapFor(cells, x) {
  const fits = (i) => { const a = cells[i], b = cells[(i + 1) % cells.length]; return (a <= x && x <= b) || (a > b && (x >= a || x <= b)) }
  return Math.max(0, cells.findIndex((_, i) => fits(i)))
}
const put = (cells, x, i) => [...cells.slice(0, i + 1), x, ...cells.slice(i + 1)]
// The old keys stand on an oval, the new one lies in the middle.
function lay(n) {
  if (n < 2) return n ? [[-1, 0], [0, 0]] : [[0, 0]]
  if (n === 2) return [[-1, -0.5], [1, -0.5], [0, 0.5]]
  return [...from(0, n).map((i) => { const turn = 2 * Math.PI * (i / n - 0.25); return [Math.cos(turn), Math.sin(turn)] }), [0, 0]]
}
// The arrows, with the new key behind place i or nowhere
function hung(n, i = null) {
  const old = from(0, n).filter((j) => j !== i).map((j) => [j, (j + 1) % n]).filter(([a, b]) => a !== b)
  return i === null ? old : [...old, [i, n], [n, (i + 1) % n]]
}
const picture = (cells, x, i) => ({ nodes: [...cells, x], edges: hung(cells.length, i), pos: lay(cells.length) })

export default {
  rank: 729,
  title: 'Insert into a sorted ring',
  known: ['circular linked list'],
  also: ['insert into a sorted circular linked list', 'sorted insert for a circular list', 'new node in a sorted ring'],
  level: 'medium',
  tags: ['linked list'],
  topics: ['linked-lists'],
  about: 'A new number has to go into a sorted ring of nodes. Three cases decide where, and one of them is the seam.',

  task: [
    'A caretaker has a big ring of keys. Every key has a number, and they hang in rising order. Behind the largest number comes the smallest again, because it is a ring. You hold the ring at any key, not always at the smallest.',
    'The ring is a linked list whose last node leads back to the first one. `held` is the key in your hand. Hang in a new key with the number `x`, so that the ring stays sorted. If it fits in several places, take the first one that you come to when you go round from `held`.',
    'Return the numbers once around, beginning with `held`. If the ring is empty, `held` is null. Then the new key leads to itself, and the answer is only `x`.',
  ],
  call: {
    name: 'hangIn',
    takes: {
      held: { type: 'ring', label: 'Numbers on the ring', min: 1, max: 1000000, least: 0, upTo: 100000, most: 7 },
      x: { type: 'int', label: 'New number', min: 1, max: 1000000, most: 99 },
    },
    gives: 'int[]',
    valid({ held: { cells, back } }) {
      if (cells.length && back !== 0) return 'The last key has to lead back to place 0, so that it is a ring.'
      if (!cells.length && back !== null) return 'An empty ring has no arrow back.'
      if (falls(cells).length > 1) return 'The ring is not sorted: going round once, the numbers may fall in one place only.'
      return undefined
    },
  },
  examples: [
    { in: { held: ring([8, 14, 21, 3, 5]), x: 25 }, out: [8, 14, 21, 25, 3, 5], why: '25 is larger than all others. So it hangs between the largest, 21, and the smallest, 3.' },
    { in: { held: ring([30, 40, 10, 20]), x: 12 }, out: [30, 40, 10, 12, 20], why: '12 fits between 10 and 20.' },
    { in: { held: ring([6, 6, 6]), x: 4 }, out: [6, 4, 6, 6], why: 'All numbers are the same, so 4 fits everywhere. The first place is right behind the held key.' },
    { in: { held: ring([]), x: 7 }, out: [7], why: 'The new key is alone on the ring and leads to itself.' },
  ],
  limits: [
    { is: '0 to 100,000 keys', so: 'There is room for one or two rounds, but not for a new round for each gap.' },
    { is: 'Numbers from 1 to 1,000,000', so: 'Several keys can have the same number, even all of them.' },
  ],
  hints: [
    'Go round a sorted ring once. How often does the next number get smaller?',
    'A number that is larger than all others does not lie between two neighbours. Where does it belong? And one that is smaller than all others?',
    'What does your walk do on a ring where all numbers are the same? Make sure that it ends.',
  ],
  asks: {
    views: { keys: { type: 'graph', directed: true, label: 'the ring, the new key in the middle' } },
    *steps({ held: { cells }, x }) {
      const n = cells.length, draw = (say, tone = {}, paths = {}, i = null) => ({ say, keys: { ...picture(cells, x, i), notes: cells.map((_, j) => (j ? undefined : 'held')), tone, paths } })
      yield draw('Five keys hang on a ring. You hold it at the 8. The new key with the 25 is not on it yet.', { now: [n] })
      yield draw('From 3 on the numbers rise all the way round: 3, 5, 8, 14, 21.', { good: from(0, n) })
      yield draw('Only from 21 to 3 they fall. This place is the seam of the ring.', { now: [2, 3] }, { bad: [[2, 3]] })
      yield draw('25 between 8 and 14 would be wrong. The numbers would fall in two places then.', { bad: [n] }, { bad: [[n, 1], [2, 3]] }, 0)
      yield draw('Between 21 and 3 it is right. The 25 is the largest number now, and behind it comes the smallest.', { good: [n] }, { good: [[2, n], [n, 3]] }, 2)
      yield draw('Read once around from the held key: 8, 14, 21, 25, 3, 5.', { good: from(0, n + 1) }, {}, 2)
    },
  },
  cases: [
    { name: 'One key, the new one is larger', in: { held: ring([5]), x: 9 } },
    { name: 'A new smallest number', in: { held: ring([11, 17, 4, 9]), x: 2 } },
    { name: 'A new smallest one, held at the smallest', in: { held: ring([4, 9, 11]), x: 1 } },
    { name: 'Two keys, the new one between them', in: { held: ring([9, 2]), x: 5 } },
    { name: 'Two keys, the new one below both', in: { held: ring([6, 13]), x: 4 } },
    { name: 'All the same, the new one is larger', in: { held: ring([3, 3, 3, 3]), x: 8 } },
    { name: 'As small as the held smallest one', in: { held: ring([1, 3, 8]), x: 1 } },
    { name: 'As large as the held key', in: { held: ring([5, 5, 7, 2]), x: 5 } },
    { name: 'As large as the largest one', in: { held: ring([1000000, 1, 4]), x: 1000000 } },
    { name: '800 keys, the seam in the middle', in: { held: ring(turned(from(0, 800).map((i) => 10 + 3 * i), 400)), x: 2408 } },
    { name: 'Held at the largest one', in: { held: ring([20, 3, 8]), x: 9 } },
  ],
  large: [1000, 100000],
  random(r, n = r.int(0, 7)) {
    const most = n > 7 ? 1000000 : r.pick([3, 9, 30]), cells = r.ints(n, 1, most).sort((a, b) => a - b)
    return { held: ring(n ? turned(cells, r.int(0, n - 1)) : []), x: r.int(1, most) }
  },
  worst: (n) => ({ held: ring(from(0, n).map((i) => 1 + 2 * i)), x: 2 * n + 7 }),

  approaches: [
    {
      id: 'every-gap',
      name: 'Try every gap, and check the ring',
      time: 'O(n²)', space: 'O(n)',
      cost: 'Up to n gaps, and for each one a walk around the whole ring to check it.',
      idea: [
        'A ring is sorted if the numbers fall at most once on the way round. So the new key can be tried out: hang it behind the held key and count the falls.',
        'With two falls the place was wrong. Try the next gap, until the ring is sorted.',
      ],
      right: 'A sorted list that is bent into a ring falls only where its end meets its beginning, or nowhere if all numbers are the same. The other way round, a ring with at most one fall can be cut there, and it is a sorted list. So the check is exact. The gaps are tried in the order of the walk, so the first hit is the place asked for.',
      use: 'To have a sure answer to compare with. It shows what sorted means on a ring, but it looks at all keys again for each gap.',
      views: { keys: { type: 'graph', directed: true, label: 'the ring with the new key tried out' } },
      *steps({ held: { cells }, x }) {
        const n = cells.length
        const draw = (at, say, i, tone = {}, paths = {}, vars = {}) => ({ at, say, vars, keys: { ...picture(cells, x, i), notes: cells.map((_, j) => (j ? undefined : 'held')), tone, paths } })
        if (!n) { yield draw('empty', `The ring is empty. The new key ${x} is alone on it.`, null, { good: [0] }); return [x] }
        yield draw('start', `Try the new key ${x} in one gap after the other, and count where the numbers fall.`, null, { now: [n] })
        for (let i = 0; i < n; i++) {
          const all = put(cells, x, i), node = (k) => { const j = k % (n + 1); return j <= i ? j : j === i + 1 ? n : j - 1 }
          const down = falls(all), bad = down.map((k) => [node(k), node(k + 1)]), names = down.map((k) => `from ${all[k]} to ${all[(k + 1) % (n + 1)]}`)
          if (down.length < 2) {
            yield draw('fits', `Behind the ${cells[i]}: the numbers fall ${down.length ? `only ${names[0]}` : 'nowhere'}. So the ring is sorted, and this is the place.`, i, { good: [n] }, { bad }, { falls: down.length })
            yield draw('end', `Read once around from the held key: ${all.length > 9 ? `${all.length} numbers` : all.join(', ')}.`, i, { good: from(0, n + 1) })
            return all
          }
          yield draw('check', `Behind the ${cells[i]}: the numbers fall ${names.join(' and ')}. That is once too often.`, i, { bad: [n] }, { bad }, { falls: down.length })
        }
        return []
      },
      code: {
        python: `
def hang_in(held, x):
    if not held:
        return [x]                               #@ empty
    line, node = [held.value], held.next         #@ start
    while node is not held:
        line.append(node.value)                  #@ start
        node = node.next
    for i in range(len(line)):
        ring = line[:i + 1] + [x] + line[i + 1:]  #@ check
        falls = 0
        for k in range(len(ring)):
            falls += ring[k - 1] > ring[k]       #@ check fits
        if falls < 2:                            #@ fits
            return ring                          #@ end
`,
        js: `
function hangIn(held, x) {
  if (!held) return [x];                                 //@ empty
  const line = [held.value];                             //@ start
  for (let node = held.next; node !== held; node = node.next) line.push(node.value);  //@ start
  for (let i = 0; i < line.length; i++) {
    const ring = [...line.slice(0, i + 1), x, ...line.slice(i + 1)];  //@ check
    let falls = 0;
    for (let k = 0; k < ring.length; k++)
      if (ring[k] > ring[(k + 1) % ring.length]) falls++;  //@ check fits
    if (falls < 2)                                       //@ fits
      return ring;                                       //@ end
  }
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] hangIn(ListNode held, int x) {
    if (held == null) return new int[] {x};              //@ empty
    List<Integer> ring = new ArrayList<>(List.of(held.value));  //@ start
    for (ListNode node = held.next; node != held; node = node.next)
      ring.add(node.value);                              //@ start
    int n = ring.size() + 1;
    for (int i = 1; i < n; i++) {
      ring.add(i, x);                                    //@ check
      int falls = 0;
      for (int k = 0; k < n; k++)
        if (ring.get(k) > ring.get((k + 1) % n)) falls++;  //@ check fits
      if (falls < 2) break;                              //@ fits
      ring.remove(i);
    }
    return ring.stream().mapToInt(Integer::intValue).toArray();  //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> hangIn(ListNode* held, int x) {
  if (!held) return {x};                                 //@ empty
  vector<int> line = {held->value};                      //@ start
  for (ListNode* p = held->next; p != held; p = p->next) line.push_back(p->value);  //@ start
  for (size_t i = 0; i < line.size(); i++) {
    vector<int> ring = line;
    ring.insert(ring.begin() + i + 1, x);                //@ check
    int falls = 0;
    for (size_t k = 0; k < ring.size(); k++)
      if (ring[k] > ring[(k + 1) % ring.size()]) falls++;  //@ check fits
    if (falls < 2)                                       //@ fits
      return ring;                                       //@ end
  }
  return {};
}
`,
      },
    },
    {
      id: 'seam',
      name: 'Find the seam, then it is a sorted list',
      time: 'O(n)', space: 'O(1)',
      cost: 'At most one round to find the largest key and one more to find the place. Only two names have to be remembered.',
      idea: [
        'Go round until a number is larger than the next one. This is the largest key, `top`, and behind it begins the smallest. If you come back to `held` first, take `held`.',
        'Seen from the smallest key the ring is an ordinary sorted list. Go along it as long as the next number is not larger than `x`, but not further than `top`.',
        'Hang the new key in behind the place where you stopped. A number smaller than all others goes right behind `top`.',
      ],
      right: 'From the smallest key to `top` the numbers never fall. So the walk stops behind all numbers up to x and in front of the first larger one, and there the order stays right. If all numbers are larger or all are not larger, the place is the seam, and both cases end up behind `top`.',
      use: 'When you think in lists: it takes the ring back to a task you know. It also helps to find the smallest or largest key of a ring.',
      views: { keys: { type: 'graph', directed: true, label: 'the ring, the new key in the middle' } },
      *steps({ held: { cells }, x }) {
        const n = cells.length
        const draw = (at, say, places = {}, tone = {}, paths = {}, i = null) => ({ at, say, keys: { ...picture(cells, x, i), notes: [...cells, x].map((_, j) => (n && j === 0 ? ['held', ...Object.keys(places).filter((p) => places[p] === 0)] : Object.keys(places).filter((p) => places[p] === j)).join(', ') || undefined), tone, paths } })
        if (!n) { yield draw('empty', `The ring is empty. The new key ${x} is alone on it.`, {}, { good: [0] }); return [x] }
        let top = 1 % n
        while (top !== 0 && cells[top] <= cells[(top + 1) % n]) {
          yield draw('top', `${top === 1 ? 'Look for the seam, first behind the next key. ' : ''}Behind the ${cells[top]} comes ${cells[(top + 1) % n]}. That is no fall, so go on.`, { top }, { now: [top] })
          top = (top + 1) % n
        }
        const low = (top + 1) % n, seam = cells[top] > cells[low]
        yield draw(['top', 'low'], n === 1 ? `There is only the ${cells[0]}. It is the largest and the smallest key.` : seam ? `Behind the ${cells[top]} comes ${cells[low]}: the numbers fall. So ${cells[top]} is the largest key and ${cells[low]} the smallest.` : `Back at the held key, and the numbers never fell. They are all the same, so take this one as \`top\`.`, { top, low }, { pair: [top, low] }, seam ? { bad: [[top, low]] } : {})
        let at = top
        if (x >= cells[low]) {
          at = low
          while (at !== top && cells[(at + 1) % n] <= x) {
            yield draw('walk', `${at === low ? 'From the smallest key on it is a sorted list. ' : ''}The next number, ${cells[(at + 1) % n]}, is not larger than ${x}. Go on.`, { top, at }, { now: [at] })
            at = (at + 1) % n
          }
          yield draw('walk', at === top ? `The ${cells[at]} is the last one of the sorted list. ${x} goes behind it.` : `The next number, ${cells[(at + 1) % n]}, is larger than ${x}. So the place is behind the ${cells[at]}.`, { top, at }, { now: [at] })
        } else yield draw('small', `${x} is smaller than the smallest key. So it goes in front of it, and that is right behind the ${cells[top]}.`, { top }, { now: [top] })
        const on = (at + 1) % n, all = put(cells, x, at)
        yield draw('hang', `Hang it in: ${cells[at]} leads to ${x}, and ${x} leads to ${cells[on]}.`, { at }, { now: [n] }, { now: [[at, n], [n, on]] }, at)
        yield draw('end', `Read once around from the held key: ${all.length > 9 ? `${all.length} numbers` : all.join(', ')}.`, {}, { good: from(0, n + 1) }, {}, at)
        return all
      },
      code: {
        python: `
def hang_in(held, x):
    if not held:
        return [x]                                          #@ empty
    top = held.next
    while top is not held and top.value <= top.next.value:  #@ top
        top = top.next                                      #@ top
    low, at = top.next, top                                 #@ low
    if x >= low.value:                                      #@ small
        at = low
        while at is not top and at.next.value <= x:         #@ walk
            at = at.next                                    #@ walk
    at.next = ListNode(x, at.next)                          #@ hang
    line, node = [held.value], held.next
    while node is not held:
        line.append(node.value)
        node = node.next
    return line                                             #@ end
`,
        js: `
function hangIn(held, x) {
  if (!held) return [x];                                  //@ empty
  let top = held.next;
  while (top !== held && top.value <= top.next.value)     //@ top
    top = top.next;                                       //@ top
  const low = top.next;                                   //@ low
  let at = top;
  if (x >= low.value) {                                   //@ small
    at = low;
    while (at !== top && at.next.value <= x) at = at.next;  //@ walk
  }
  at.next = new ListNode(x, at.next);                     //@ hang
  const line = [held.value];
  for (let node = held.next; node !== held; node = node.next) line.push(node.value);
  return line;                                            //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] hangIn(ListNode held, int x) {
    if (held == null) return new int[] {x};                 //@ empty
    ListNode top = held.next;
    while (top != held && top.value <= top.next.value)      //@ top
      top = top.next;                                       //@ top
    ListNode low = top.next, at = top;                      //@ low
    if (x >= low.value) {                                   //@ small
      at = low;
      while (at != top && at.next.value <= x) at = at.next;  //@ walk
    }
    at.next = new ListNode(x, at.next);                     //@ hang
    List<Integer> line = new ArrayList<>(List.of(held.value));
    for (ListNode node = held.next; node != held; node = node.next) line.add(node.value);
    return line.stream().mapToInt(Integer::intValue).toArray();  //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> hangIn(ListNode* held, int x) {
  if (!held) return {x};                                  //@ empty
  ListNode* top = held->next;
  while (top != held && top->value <= top->next->value)   //@ top
    top = top->next;                                      //@ top
  ListNode* low = top->next;                              //@ low
  ListNode* at = top;
  if (x >= low->value) {                                  //@ small
    at = low;
    while (at != top && at->next->value <= x) at = at->next;  //@ walk
  }
  at->next = new ListNode(x, at->next);                   //@ hang
  vector<int> line = {held->value};
  for (ListNode* p = held->next; p != held; p = p->next) line.push_back(p->value);
  return line;                                            //@ end
}
`,
      },
    },
    {
      id: 'one-round',
      name: 'One round with three cases',
      time: 'O(n)', space: 'O(1)',
      cost: 'At most one round, and for each gap a look at its two neighbours.',
      idea: [
        'Go round from `held` and look at the two keys left and right of each gap. Two things can make it the right one.',
        'Between: the new number is not smaller than the left one and not larger than the right one. Or the seam: the numbers fall here, and the new one is at least as large as the largest or at most as small as the smallest.',
        'If you are back at `held` and no gap was right, all numbers are the same and x is another one. Then every gap is right, so take the one behind `held`.',
      ],
      right: [
        'Every other gap would be wrong: where the numbers rise and x is outside, it makes a second fall, and at the seam a number from the middle does too.',
        'If there is a seam, one of the two cases comes on the way round: x lies between two neighbours, or it is beyond the largest or the smallest number, and then it fits at the seam. Without a seam all numbers are the same, and only then the round ends without a hit.',
      ],
      use: 'The usual answer. Say the third case aloud: without it the walk never ends on a ring of equal numbers.',
      views: { keys: { type: 'graph', directed: true, label: 'the ring, the new key in the middle' } },
      *steps({ held: { cells }, x }) {
        const n = cells.length
        const draw = (mark, say, at = null, tone = {}, paths = {}, i = null) => ({ at: mark, say, keys: { ...picture(cells, x, i), notes: [...cells, x].map((_, j) => [...(n && j === 0 ? ['held'] : []), ...(j === at ? ['at'] : [])].join(', ') || undefined), tone, paths } })
        if (!n) { yield draw('empty', `The ring is empty. The new key ${x} is alone on it.`, null, { good: [0] }); return [x] }
        let at = 0
        for (;;) {
          const on = (at + 1) % n, a = cells[at], b = cells[on], tone = { now: [at, on] }, path = n > 1 ? [[at, on]] : []
          if (a <= x && x <= b) { yield draw('between', `${x} lies between ${a} and ${b}. This is the place.`, at, tone, { good: path }); break }
          if (a > b && (x >= a || x <= b)) { yield draw(['between', 'seam'], `From ${a} to ${b} the numbers fall: this is the seam. ${x} is ${x >= a ? `not smaller than the largest, ${a}` : `not larger than the smallest, ${b}`}. It fits here.`, at, tone, { good: path }); break }
          at = on
          const why = a > b ? `The numbers fall from ${a} to ${b}, but ${x} is neither above ${a} nor below ${b}.` : a === b ? `${x} is not ${a}, and there is no fall here either.` : `${x} does not lie between ${a} and ${b}, and there is no fall here.`
          yield draw(['between', 'seam', 'go'], n === 1 ? `There is only the ${a}, which leads to itself. The round is over already.` : `${why} Go on.`, at, { kept: [(at + n - 1) % n], now: [at] }, { kept: path })
          if (at === 0) { if (n > 1) yield draw('round', `Back at the held key without a hit. All numbers are the same, so ${x} can hang anywhere. Take the first gap.`, at, { now: [0] }); break }
        }
        const on = (at + 1) % n, all = put(cells, x, at)
        yield draw('hang', `Hang it in: ${cells[at]} leads to ${x}, and ${x} leads to ${cells[on]}.`, at, { now: [n] }, { now: [[at, n], [n, on]] }, at)
        yield draw('end', `Read once around from the held key: ${all.length > 9 ? `${all.length} numbers` : all.join(', ')}.`, null, { good: from(0, n + 1) }, {}, at)
        return all
      },
      code: {
        python: `
def hang_in(held, x):
    if not held:
        return [x]                         #@ empty
    at = held
    while True:
        a, b = at.value, at.next.value
        if a <= x <= b:                    #@ between
            break
        if a > b and (x >= a or x <= b):   #@ seam
            break
        at = at.next                       #@ go
        if at is held:                     #@ round
            break
    at.next = ListNode(x, at.next)         #@ hang
    line, node = [held.value], held.next
    while node is not held:
        line.append(node.value)
        node = node.next
    return line                            #@ end
`,
        js: `
function hangIn(held, x) {
  if (!held) return [x];                      //@ empty
  let at = held;
  do {
    const a = at.value, b = at.next.value;
    if (a <= x && x <= b) break;              //@ between
    if (a > b && (x >= a || x <= b)) break;   //@ seam
    at = at.next;                             //@ go
  } while (at !== held);                      //@ round
  at.next = new ListNode(x, at.next);         //@ hang
  const line = [held.value];
  for (let node = held.next; node !== held; node = node.next) line.push(node.value);
  return line;                                //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] hangIn(ListNode held, int x) {
    if (held == null) return new int[] {x};     //@ empty
    ListNode at = held;
    do {
      int a = at.value, b = at.next.value;
      if (a <= x && x <= b) break;              //@ between
      if (a > b && (x >= a || x <= b)) break;   //@ seam
      at = at.next;                             //@ go
    } while (at != held);                       //@ round
    at.next = new ListNode(x, at.next);         //@ hang
    List<Integer> line = new ArrayList<>(List.of(held.value));
    for (ListNode node = held.next; node != held; node = node.next) line.add(node.value);
    return line.stream().mapToInt(Integer::intValue).toArray();  //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> hangIn(ListNode* held, int x) {
  if (!held) return {x};                      //@ empty
  ListNode* at = held;
  do {
    int a = at->value, b = at->next->value;
    if (a <= x && x <= b) break;              //@ between
    if (a > b && (x >= a || x <= b)) break;   //@ seam
    at = at->next;                            //@ go
  } while (at != held);                       //@ round
  at->next = new ListNode(x, at->next);       //@ hang
  vector<int> line = {held->value};
  for (ListNode* p = held->next; p != held; p = p->next) line.push_back(p->value);
  return line;                                //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Knows only the case between two neighbours',
      js: `
function hangIn(held, x) {
  if (!held) return [x];
  let at = held;
  do {
    if (at.value <= x && x <= at.next.value) break;
    at = at.next;
  } while (at !== held);
  at.next = new ListNode(x, at.next);
  const line = [held.value];
  for (let node = held.next; node !== held; node = node.next) line.push(node.value);
  return line;
}
`,
    },
    {
      name: 'Takes the seam without a look at the number',
      js: `
function hangIn(held, x) {
  if (!held) return [x];
  let at = held;
  do {
    if (at.value <= x && x <= at.next.value) break;
    if (at.value > at.next.value) break;
    at = at.next;
  } while (at !== held);
  at.next = new ListNode(x, at.next);
  const line = [held.value];
  for (let node = held.next; node !== held; node = node.next) line.push(node.value);
  return line;
}
`,
    },
    {
      name: 'Forgets that a number can be the new smallest',
      js: `
function hangIn(held, x) {
  if (!held) return [x];
  let at = held;
  do {
    const a = at.value, b = at.next.value;
    if (a <= x && x <= b) break;
    if (a > b && x >= a) break;
    at = at.next;
  } while (at !== held);
  at.next = new ListNode(x, at.next);
  const line = [held.value];
  for (let node = held.next; node !== held; node = node.next) line.push(node.value);
  return line;
}
`,
    },
    {
      name: 'Gives up after a round and leaves the key out',
      js: `
function hangIn(held, x) {
  if (!held) return [x];
  let at = held;
  do {
    const a = at.value, b = at.next.value;
    if ((a <= x && x <= b) || (a > b && (x >= a || x <= b))) { at.next = new ListNode(x, at.next); break; }
    at = at.next;
  } while (at !== held);
  const line = [held.value];
  for (let node = held.next; node !== held; node = node.next) line.push(node.value);
  return line;
}
`,
    },
  ],
  mistakes: [
    { title: 'Forgetting the seam', text: 'A new largest or smallest number never lies between two rising neighbours. The walk goes past the seam and finds nothing. Where the numbers fall, two more comparisons are needed.', wrong: 'Knows only the case between two neighbours', shows: { held: ring([2, 8]), x: 10 } },
    { title: 'Taking every number at the seam', text: 'The seam is only right for numbers that are above the largest or below the smallest. One from the middle has to go on, even if the walk meets the seam first.', wrong: 'Takes the seam without a look at the number', shows: { held: ring([9, 1, 6]), x: 4 } },
    { title: 'Only half of the seam', text: 'Behind the largest key belongs what is larger, and in front of the smallest what is smaller. It is the same gap, so both questions have to be asked there, joined by “or”.', wrong: 'Forgets that a number can be the new smallest', shows: { held: ring([5, 8, 3]), x: 1 } },
    { title: 'No end when all are the same', text: 'On a ring of equal numbers nothing falls and nothing lies between. A walk that only stops at a hit runs on for ever. Stop when you are back at the start, and hang the key in there.', wrong: 'Gives up after a round and leaves the key out', shows: { held: ring([7, 7]), x: 3 } },
  ],
  questions: [
    { q: 'How do I walk round a ring exactly once?', a: 'There is no empty arrow that ends the loop. So remember where you began and stop when you are there again. The test must come after the first step, or the walk ends before it begins: that is what a do-while loop is for.' },
    { q: 'Why is the smallest key not given?', a: 'Often you only have a pointer to some node of the ring, for example in a timetable that starts again every morning. With the smallest key in hand the task would be an ordinary insertion into a sorted list.' },
    { q: 'Can the place be found faster than in n steps?', a: 'Not on a linked ring, because you can only follow the arrows. In an array that is sorted and turned, a binary search finds the place in about log n steps, as long as no number occurs twice.' },
    { q: 'What if x is on the ring already?', a: 'Then it lands beside an equal one. If the held key has the number x itself, hang the new key behind it, because in front of it, it would be read last. Otherwise in front of and behind the run of equal numbers read the same.' },
  ],
  related: ['merge-two-sorted-linked-lists', 'turn-a-linked-list-by-k', 'find-a-number-in-a-turned-list'],
}
