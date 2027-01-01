const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const rising = (xs) => [...xs].sort((a, b) => a - b)
const sum = (xs) => xs.reduce((a, b) => a + b, 0)
const many = (n, what) => (n === 1 ? `1 ${what}` : `${n} ${what}s`)
const LARGEST = 200000
// Heap of menus { price, c, j, pick } with the cheapest on top
function add(heap, x) {
  let i = heap.push(x) - 1
  for (; i > 0 && heap[i].price < heap[(i - 1) >> 1].price; i = (i - 1) >> 1) [heap[i], heap[(i - 1) >> 1]] = [heap[(i - 1) >> 1], heap[i]]
}
function takeTop(heap) {
  const top = heap[0], last = heap.pop()
  if (heap.length) heap[0] = last
  for (let i = 0; ;) {
    let first = i
    for (const kid of [2 * i + 1, 2 * i + 2]) if (kid < heap.length && heap[kid].price < heap[first].price) first = kid
    if (first === i) return top
    ;[heap[i], heap[first]] = [heap[first], heap[i]]
    i = first
  }
}
// The wrong answers differ from the best way in one place only
const moves = ({ dishes = '[...course].sort((a, b) => a - b)', keep = 'sorted.length > 1', order = 'choices.sort((x, y) => x[1] - x[0] - y[1] + y[0]);', back = 'if (j === 1) add(next - d[j] + d[j - 1], c + 1, 1);', bits = '', end = 'menus' }) => `
function cheapestMenus(courses, k) {
  let total = 0;
  const choices = [], heap = [];
  for (const course of courses) {
    const sorted = ${dishes};
    total = (total + sorted[0])${bits};
    if (${keep}) choices.push(sorted.length > 1 ? sorted : [sorted[0], sorted[0]]);
  }
  ${order}
  const menus = [total];
  function add(price, c, j) {
    let i = heap.push(null) - 1;
    for (; i > 0 && heap[(i - 1) >> 1][0] > price; i = (i - 1) >> 1) heap[i] = heap[(i - 1) >> 1];
    heap[i] = [price${bits}, c, j];
  }
  function takeTop() {
    const top = heap[0], last = heap.pop();
    let i = 0;
    while (2 * i + 1 < heap.length) {
      let child = 2 * i + 1;
      if (child + 1 < heap.length && heap[child + 1][0] < heap[child][0]) child++;
      if (heap[child][0] >= last[0]) break;
      heap[i] = heap[child];
      i = child;
    }
    if (heap.length > 0) heap[i] = last;
    return top;
  }
  if (choices.length > 0) add(total + choices[0][1] - choices[0][0], 0, 1);
  while (heap.length > 0 && menus.length < k) {
    const [price, c, j] = takeTop(), d = choices[c];
    menus.push(price);
    if (j + 1 < d.length) add(price + d[j + 1] - d[j], c, j + 1);
    if (c + 1 < choices.length) {
      const next = price + choices[c + 1][1] - choices[c + 1][0];
      add(next, c + 1, 1);
      ${back}
    }
  }
  return ${end};
}
`

export default {
  rank: 11019,
  title: 'The k cheapest menus',
  also: ['k smallest sums of one element from each list', 'k-th smallest sum of a matrix', 'k best combinations', 'lazy enumeration with a heap', 'robotic cow herd'],
  level: 'very hard',
  sections: ['sorting', 'greedy'],
  parts: { heaps: 'undo-and-combine', greedy: 'best-first' },
  tags: ['heap', 'sorting', 'greedy', 'tree'],
  topics: ['heaps'],
  about: 'A guest picks one dish from every course. With thousands of courses there are more menus than anybody can count. Find the k cheapest.',

  task: [
    'At a banquet each guest puts together a menu: exactly one dish from every course. `courses[i]` has the prices of the dishes for course `i`, in no special order. A menu costs as much as its dishes together.',
    'Return what the `k` cheapest menus cost, in rising order. Two menus are different as soon as they differ in one dish, even if both cost the same. So a price can appear more than once. If there are fewer than `k` menus, return the prices of all.',
  ],
  call: {
    name: 'cheapestMenus',
    takes: {
      courses: { type: 'int[][]', label: 'Prices for each course', min: 1, max: 1000000000, least: 1, upTo: 50000, most: 4 },
      k: { type: 'int', label: 'How many menus', min: 1, max: 100000, most: 10 },
    },
    gives: 'long[]',
    valid({ courses }) {
      if (courses.some((course) => !course.length)) return 'Each course needs at least one dish.'
      return courses.reduce((n, course) => n + course.length, 0) > LARGEST ? 'There may be 200,000 dishes in all at most.' : undefined
    },
  },
  examples: [
    { in: { courses: [[6, 4, 9], [5], [15, 12], [3, 8, 4]], k: 8 }, out: [24, 25, 26, 27, 27, 28, 29, 29], why: 'The cheapest menu is 4 + 5 + 12 + 3. With the dish for 4 in the last course it costs 25, with the one for 6 in the first 26, and with both of them 27. Changing only the third course makes 27 as well.' },
    { in: { courses: [[2, 7], [1, 1]], k: 6 }, out: [3, 3, 8, 8], why: 'There are only four menus. The two dishes for 1 are different dishes, so each price comes twice.' },
    { in: { courses: [[10], [20], [30]], k: 3 }, out: [60], why: 'Nobody has a choice here. There is a single menu.' },
  ],
  limits: [
    { is: '1 to 50,000 courses with 200,000 dishes in all', so: 'The number of menus has thousands of digits. You can only build those that you need.', met: ({ courses }) => courses.length === 50000 && courses.reduce((n, course) => n + course.length, 0) === LARGEST },
    { is: '`k` from 1 to 100,000', so: 'Even going through all courses once for each menu would take 5 billion steps.' },
    { is: 'A dish costs 1 to 1,000,000,000', so: 'Three dishes can already be more than 32 bits can hold.' },
  ],
  hints: [
    'The cheapest menu is clear. What is the smallest change you can make to it, and which changes may come after that one?',
    'Let a finger stand on one course. Everything behind it still has the cheapest dish. What can you do next, so that each menu is reached in one way only?',
    'If the finger goes on to the next course, it may leave the last change as it is, or take it back. In which order do the courses have to stand, so that no move makes a menu cheaper?',
  ],
  asks: {
    views: { dishes: { type: 'grid', label: 'dishes of each course' }, answer: { type: 'row', label: 'cheapest menus', index: false } },
    *steps({ courses }) {
      const wide = Math.max(...courses.map((c) => c.length)), rows = courses.map((c) => range(0, wide).map((j) => c[j] ?? '')), left = courses.map((_, i) => `course ${i + 1}`)
      const draw = (say, pick, cells, tone = 'good') => ({ say, dishes: { rows, left, tone: pick ? { [tone]: pick.map((j, i) => [i, j]) } : {} }, answer: { cells } })
      yield draw('Four courses. A menu takes one dish from each row, and there are 3 · 1 · 2 · 3 = 18 menus.', null, [])
      yield draw('The cheapest dish of each course makes the cheapest menu: 4 + 5 + 12 + 3 = 24.', [1, 0, 1, 0], [24])
      yield draw('The next one takes the dish for 4 in the last course. It costs 25.', [1, 0, 1, 2], [24, 25])
      yield draw('Two changes together can be cheap too: 6 + 5 + 12 + 4 = 27.', [0, 0, 1, 2], [24, 25, 26, 27])
      yield draw('One change in the third course costs 27 as well. That is another menu, so 27 appears twice.', [1, 0, 0, 0], [24, 25, 26, 27, 27])
      yield draw('The eight cheapest menus are wanted. The other ten are not needed.', null, [24, 25, 26, 27, 27, 28, 29, 29])
    },
  },
  hidden: [
    { name: 'One dish and nothing else', in: { courses: [[7]], k: 5 }, breaks: 'Asking for the second dish of a course that has only one.', catches: ['Counts a course with one dish as a choice'] },
    { name: 'Only the cheapest one', in: { courses: [[8, 6], [3, 5, 2]], k: 1 }, breaks: 'Taking a menu out of the heap before looking whether another one is wanted at all.' },
    { name: 'One course', in: { courses: [[9, 2, 5, 2]], k: 3 }, breaks: 'Believing that the dishes are sorted. There are two for 2, and both make a menu.', catches: ['Believes that the dishes are sorted', 'Lists equal prices only once'] },
    { name: 'Fewer menus than asked', in: { courses: [[1, 3], [2, 9]], k: 10 }, breaks: 'Going on after the last menu. There are four, and the answer has four prices.', catches: ['Never takes a step back'] },
    { name: 'Two changes cheaper than one', in: { courses: [[1, 2], [1, 3], [1, 40]], k: 5 }, breaks: 'Changing one course only. The dish for 40 comes much later than the other two changes together.', catches: ['Changes one course only'] },
    { name: 'Back from the third dish', in: { courses: [[1, 2, 3], [1, 5]], k: 6 }, breaks: 'Taking a step back from any dish. The menu for 7 is then reached in two ways.', catches: ['Takes a step back from every dish'] },
    { name: 'The dear change stands in front', in: { courses: [[1, 9], [1, 2]], k: 3 }, breaks: 'Going through the courses as they come. Then a menu for 10 is found before the one for 3.', catches: ['Leaves the courses in their order'] },
    { name: 'No choice in between', in: { courses: [[3], [2, 4], [6], [1, 2]], k: 4 }, breaks: 'Letting the finger stand on a course with one dish. Nothing can be changed there.', catches: ['Counts a course with one dish as a choice'] },
    { name: 'Dear dishes', in: { courses: [[1000000000], [999999999, 1000000000], [1000000000, 1]], k: 4 }, breaks: 'Adding up in 32 bits. Three dishes for a billion are too much for it.', catches: ['Adds up in 32 bits'] },
    { name: 'Middle size, five courses', size: 2000, make: (r, n) => ({ courses: split(r.ints(n, 1, 300), 5), k: n }), breaks: 'Whatever is right only for the first few menus. Two different ways have to agree here.', catches: ['Changes one course only', 'Never takes a step back', 'Takes a step back from every dish', 'Lists equal prices only once'] },
    { name: 'Long courses, dear dishes', size: 200000, make: (r, n) => ({ courses: split(r.ints(n, 1, 1000000000), 4), k: Math.min(10000, n) }), breaks: 'Comparing every dish with every other one. Each course has 50,000 of them.', catches: ['Changes one course only', 'Takes a step back from every dish'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Going from course to course and keeping the best list. That makes 50,000 rounds with 100,000 prices each.', catches: ['course-by-course', 'Adds up in 32 bits', 'Changes one course only'] },
    { name: 'Largest size, each change costs 1', size: 100000, make: (r, n) => ({ courses: split(range(0, n), Math.ceil(n / 2)).map((course) => course.map((_, j) => 999999999 + j)), k: n }), want: ({ courses, k }) => { const c = courses.length, two = courses.filter((x) => x.length > 1).length; return range(0, k).map((i) => 999999999 * c + (i === 0 ? 0 : i <= two ? 1 : 2)) }, breaks: 'Finding equal menus by comparing them. There are 50,000 menus that cost one more than the cheapest.', catches: ['course-by-course', 'Lists equal prices only once', 'Adds up in 32 bits'] },
  ],
  random(r, n) {
    if (n) return { courses: split(r.ints(n, 1, 1000000000), Math.max(1, n >> 2)), k: Math.max(1, n >> 1) }
    const high = r.pick([5, 12, 40])
    return { courses: range(0, r.int(1, 4)).map(() => r.ints(r.int(1, 4), 1, high)), k: r.int(1, 10) }
  },

  approaches: [
    {
      id: 'course-by-course',
      name: 'Course by course, always the k cheapest',
      time: 'O(c · k log² k)', space: 'O(k log k)', growth: false,
      cost: 'For each of the c courses about k · log k sums are made and sorted. With 50,000 courses and k = 100,000 that is far too much. For a few courses it is fast.',
      idea: [
        'Serve one course after the other. After each one keep only the prices of the `k` cheapest menus so far. A beginning that is not among them cannot become one of the `k` cheapest later, since the `k` cheaper ones can go on in the same way.',
        'For the next course each kept price can go with each dish. But if both lists are sorted, the price at place `i` with the dish at place `j`, counted from 1, has at least `i · j - 1` other sums that are not larger. So only pairs with `i · j` up to `k` are needed.',
      ],
      right: 'Take one of the k cheapest menus, and look at its first courses only. If k other beginnings were cheaper, each of them with the same rest would give a cheaper menu, and it would not be among the first k. So throwing away all other beginnings loses nothing. The same thought explains the rule for the pairs.',
      use: 'For a handful of courses, no matter how many dishes they have. It is short, and there is little that can go wrong.',
      views: { sums: { type: 'grid', label: 'prices so far on the left, dishes on top' }, best: { type: 'row', label: 'cheapest so far', index: false } },
      *steps({ courses, k }) {
        let best = [0]
        yield { at: 'begin', say: 'Before the first course there is one menu without any dish. It costs 0.', vars: {}, sums: { rows: [['']], left: [0], top: [''] }, best: { cells: [0] } }
        for (const [c, course] of courses.entries()) {
          const dishes = rising(course), sums = best.map((price, i) => dishes.map((dish, j) => ((i + 1) * (j + 1) <= k ? price + dish : ''))), made = sums.flat().filter((x) => x !== ''), out = best.length * dishes.length - made.length
          yield { at: ['course', 'add'], say: `Course ${c + 1} has ${dishes.length === 1 ? `one dish, for ${dishes[0]}` : `the dishes ${dishes.join(', ')}`}. ${dishes.length === 1 ? 'Every menu takes it.' : `Add each of them to each price so far${out ? `. ${out === 1 ? 'One sum is' : `${out} sums are`} left out, as ${k} others are never dearer` : ''}.`}`, vars: {}, sums: { rows: sums, left: best, top: dishes, tone: { now: sums.flatMap((row, i) => row.flatMap((x, j) => (x === '' ? [] : [[i, j]]))) } }, best: { cells: [...best] } }
          best = rising(made).slice(0, k)
          yield { at: 'keep', say: made.length > k ? `Sort the ${made.length} sums and keep the ${k} cheapest.` : `Sort them. ${made.length === 1 ? 'It is only one' : `They are ${made.length}`}, so ${made.length === 1 ? 'it stays' : 'all stay'}.`, vars: {}, sums: { rows: sums, left: [...range(0, sums.length).map((i) => sums[i][0] - dishes[0])], top: dishes }, best: { cells: [...best], tone: { now: range(0, best.length) } } }
        }
        yield { at: 'end', say: `All courses are served. ${best.length < k ? `There are only ${many(best.length, 'menu')}.` : `These are the ${k === 1 ? 'price of the cheapest menu' : `${k} cheapest menus`}.`}`.replace('These are the price', 'This is the price'), vars: {}, sums: { rows: [['']], left: [''], top: [''] }, best: { cells: [...best], tone: { good: range(0, best.length) } } }
        return best
      },
      code: {
        python: `
def cheapest_menus(courses, k):
    best = [0]                                           #@ begin
    for course in courses:
        dishes = sorted(course)                          #@ course
        sums = []
        for i, price in enumerate(best):                 #@ add
            for dish in dishes[:k // (i + 1)]:           #@ add
                sums.append(price + dish)                #@ add
        best = sorted(sums)[:k]                          #@ keep
    return best                                          #@ end
`,
        js: `
function cheapestMenus(courses, k) {
  let best = [0];                                        //@ begin
  for (const course of courses) {
    const dishes = [...course].sort((a, b) => a - b);    //@ course
    const sums = [];
    for (let i = 0; i < best.length; i++) {              //@ add
      for (let j = 0; j < dishes.length && (i + 1) * (j + 1) <= k; j++) {   //@ add
        sums.push(best[i] + dishes[j]);                  //@ add
      }
    }
    best = sums.sort((a, b) => a - b).slice(0, k);       //@ keep
  }
  return best;                                           //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long[] cheapestMenus(int[][] courses, int k) {
    long[] best = {0}, sums = new long[16];              //@ begin
    for (int[] course : courses) {
      int[] dishes = course.clone();                     //@ course
      Arrays.sort(dishes);                               //@ course
      int count = 0;
      for (int i = 0; i < best.length; i++) {            //@ add
        for (int j = 0; j < dishes.length && (i + 1L) * (j + 1) <= k; j++) {   //@ add
          if (count == sums.length) sums = Arrays.copyOf(sums, 2 * count);
          sums[count++] = best[i] + dishes[j];           //@ add
        }
      }
      Arrays.sort(sums, 0, count);                       //@ keep
      best = Arrays.copyOf(sums, Math.min(count, k));    //@ keep
    }
    return best;                                         //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<long long> cheapestMenus(const vector<vector<int>>& courses, int k) {
  vector<long long> best = {0}, sums;                    //@ begin
  for (vector<int> dishes : courses) {                   //@ course
    sort(dishes.begin(), dishes.end());                  //@ course
    sums.clear();
    for (int i = 0; i < (int)best.size(); i++) {         //@ add
      for (int j = 0; j < (int)dishes.size() && (i + 1LL) * (j + 1) <= k; j++) {   //@ add
        sums.push_back(best[i] + dishes[j]);             //@ add
      }
    }
    sort(sums.begin(), sums.end());                      //@ keep
    if ((int)sums.size() > k) sums.resize(k);            //@ keep
    best = sums;                                         //@ keep
  }
  return best;                                           //@ end
}
`,
      },
    },
    {
      id: 'three-moves',
      name: 'One finger and three moves',
      time: 'O(d log d + k log k)', space: 'O(d + k)', growth: false,
      cost: 'Sorting the d = 200,000 dishes, once. Then each of the k menus leaves the heap once and puts at most three new ones in. Nobody ever goes through all courses for a menu.',
      idea: [
        'Sort the dishes in every course. The cheapest dishes together make the first menu. Courses with a single dish are paid for, and they drop out. A finger stands on one of the others, and behind it every course has its cheapest dish.',
        'From every later menu there are up to three moves. **Climb**: the course under the finger takes its next dish. **Go on**: the finger moves to the next course, which takes its second dish. **Go on and take back**: the same, but the course it leaves returns to the cheapest dish. That is allowed only from the second dish.',
        'Sort the courses by how much their second dish costs more than the first. Then no move makes a menu cheaper. The very first menu has only one move: the first course in this order takes its second dish, and the finger stands there. Keep the menus in a heap, always take the cheapest and add what its moves lead to.',
      ],
      right: 'Each menu except the first has one menu it comes from. Look at the last changed course. Is it above its second dish, the move was a climb. Otherwise look at the course before it: if that is changed too, the finger went on, and if not, it went on and took back. If there is no course before it, it is the one move from the first menu. So every menu comes up once. And none is cheaper than the one it comes from, also not the third move, because the later course has the larger step. So the cheapest menu that is still missing is always in the heap.',
      use: 'Whenever you want the k best of a huge number of combinations: find moves that reach each one exactly once and never make it better, and let a heap do the rest.',
      views: { dishes: { type: 'grid', label: 'courses by the step to their second dish' }, heap: { type: 'heap', label: 'menus that may be next' }, menus: { type: 'row', label: 'cheapest menus', index: false } },
      *steps({ courses, k }) {
        const all = courses.map((course, i) => ({ name: `course ${i + 1}`, d: rising(course) })), choices = all.filter((x) => x.d.length > 1).sort((x, y) => x.d[1] - x.d[0] - y.d[1] + y.d[0])
        const wide = Math.max(1, ...choices.map((x) => x.d.length)), step = (c) => choices[c].d[1] - choices[c].d[0], first = sum(all.map((x) => x.d[0])), menus = [first], heap = []
        const grid = (list, pick, finger) => ({ rows: list.length ? list.map((x) => range(0, Math.max(wide, ...list.map((y) => y.d.length))).map((j) => x.d[j] ?? '')) : [['']], left: list.length ? list.map((x) => x.name) : [''], tone: pick ? { now: finger === undefined ? [] : [[finger, pick[finger]]], good: pick.flatMap((j, i) => (i === finger ? [] : [[i, j]])) } : {} })
        const draw = (at, say, vars, dishes, heapTone = {}, now = true) => ({ at, say, vars, dishes, heap: { cells: heap.map((x) => x.price), tone: heapTone }, menus: { cells: [...menus], tone: now ? { now: [menus.length - 1] } : { good: range(0, menus.length) } } })
        yield draw('sort', `Sort the dishes of every course. The first ones together cost ${first}. That is the cheapest menu.`, { total: first }, grid(all, all.map(() => 0)))
        if (!choices.length) { yield draw('end', 'No course has a second dish, so there is no other menu.', {}, grid(all, all.map(() => 0)), {}, false); return menus }
        yield draw('order', `${all.length > choices.length ? 'Courses with one dish drop out. ' : ''}Sort the others by the step from the first to the second dish: ${choices.map((_, c) => step(c)).join(', ')}.`, { total: first }, grid(choices, choices.map(() => 0)))
        if (k > 1) {
          const pick = choices.map((_, c) => (c ? 0 : 1))
          add(heap, { price: first + step(0), c: 0, j: 1, pick })
          yield draw('first', `The smallest change is the first step: ${first} + ${step(0)} = ${first + step(0)}. The finger stands on this course.`, { total: first }, grid(choices, pick, 0), { now: [0] })
        }
        while (heap.length && menus.length < k) {
          const { price, c, j, pick } = takeTop(heap), d = choices[c].d, at = ['take'], said = [], fresh = []
          const go = (mark, word, to) => { at.push(mark); said.push(`${word} ${to.price}`); add(heap, to); fresh.push(to) }
          menus.push(price)
          if (j + 1 < d.length) go('climb', 'climb', { price: price + d[j + 1] - d[j], c, j: j + 1, pick: pick.map((p, i) => (i === c ? j + 1 : p)) })
          if (c + 1 < choices.length) {
            go('on', 'go on', { price: price + step(c + 1), c: c + 1, j: 1, pick: pick.map((p, i) => (i === c + 1 ? 1 : p)) })
            if (j === 1) go('back', 'go on and take back', { price: price + step(c + 1) - step(c), c: c + 1, j: 1, pick: pick.map((p, i) => (i === c + 1 ? 1 : i === c ? 0 : p)) })
          }
          yield draw(at, `Take ${price}, the cheapest in the heap. ${said.length ? `Moves from here: ${said.join(', ')}.` : 'No move is left from here.'}`, { price }, grid(choices, pick, c), { now: heap.flatMap((x, i) => (fresh.includes(x) ? [i] : [])) })
        }
        yield draw('end', menus.length < k ? `The heap is empty. There are only ${many(menus.length, 'menu')}.` : `${many(menus.length, 'menu')} found. What is left in the heap is not cheaper, so stop here.`, {}, grid(choices), {}, false)
        return menus
      },
      code: {
        python: `
from heapq import heappop, heappush

def cheapest_menus(courses, k):
    courses = [sorted(course) for course in courses]     #@ sort
    total = sum(course[0] for course in courses)         #@ sort
    menus, heap = [total], []                            #@ sort
    choices = [course for course in courses if len(course) > 1]   #@ order
    choices.sort(key=lambda d: d[1] - d[0])              #@ order
    if choices:
        heappush(heap, (total + choices[0][1] - choices[0][0], 0, 1))   #@ first
    while heap and len(menus) < k:
        price, c, j = heappop(heap)                      #@ take
        menus.append(price)                              #@ take
        d = choices[c]
        if j + 1 < len(d):
            heappush(heap, (price + d[j + 1] - d[j], c, j + 1))   #@ climb
        if c + 1 < len(choices):
            on = price + choices[c + 1][1] - choices[c + 1][0]   #@ on
            heappush(heap, (on, c + 1, 1))               #@ on
            if j == 1:
                heappush(heap, (on - d[1] + d[0], c + 1, 1))   #@ back
    return menus                                         #@ end
`,
        js: `
function cheapestMenus(courses, k) {
  const sorted = courses.map((course) => [...course].sort((a, b) => a - b));   //@ sort
  const total = sorted.reduce((sum, d) => sum + d[0], 0);   //@ sort
  const menus = [total], heap = [];                      //@ sort
  const choices = sorted.filter((d) => d.length > 1);    //@ order
  choices.sort((x, y) => (x[1] - x[0]) - (y[1] - y[0]));  //@ order
  if (choices.length > 0) {
    add(heap, [total + choices[0][1] - choices[0][0], 0, 1]);   //@ first
  }
  while (heap.length > 0 && menus.length < k) {
    const [price, c, j] = takeTop(heap);                 //@ take
    menus.push(price);                                   //@ take
    const d = choices[c];
    if (j + 1 < d.length) {
      add(heap, [price + d[j + 1] - d[j], c, j + 1]);    //@ climb
    }
    if (c + 1 < choices.length) {
      const on = price + choices[c + 1][1] - choices[c + 1][0];   //@ on
      add(heap, [on, c + 1, 1]);                         //@ on
      if (j === 1) {
        add(heap, [on - d[1] + d[0], c + 1, 1]);         //@ back
      }
    }
  }
  return menus;                                          //@ end
}

function add(heap, menu) {
  let i = heap.length;
  while (i > 0 && heap[(i - 1) >> 1][0] > menu[0]) {
    heap[i] = heap[(i - 1) >> 1];
    i = (i - 1) >> 1;
  }
  heap[i] = menu;
}

function takeTop(heap) {
  const top = heap[0], last = heap.pop();
  let i = 0;
  while (2 * i + 1 < heap.length) {
    let child = 2 * i + 1;
    if (child + 1 < heap.length && heap[child + 1][0] < heap[child][0]) child++;
    if (heap[child][0] >= last[0]) break;
    heap[i] = heap[child];
    i = child;
  }
  if (heap.length > 0) heap[i] = last;
  return top;
}
`,
        java: `
import java.util.*;

class Solution {
  static long[] cheapestMenus(int[][] courses, int k) {
    long total = 0;                                      //@ sort
    List<int[]> choices = new ArrayList<>();
    for (int[] course : courses) {
      int[] d = course.clone();                          //@ sort
      Arrays.sort(d);                                    //@ sort
      total += d[0];                                     //@ sort
      if (d.length > 1) choices.add(d);                  //@ order
    }
    choices.sort((x, y) -> (x[1] - x[0]) - (y[1] - y[0]));   //@ order
    long[] menus = new long[k];
    int count = 0;
    menus[count++] = total;                              //@ sort
    PriorityQueue<long[]> heap = new PriorityQueue<>((x, y) -> Long.compare(x[0], y[0]));
    if (!choices.isEmpty()) {
      heap.add(new long[] {total + choices.get(0)[1] - choices.get(0)[0], 0, 1});   //@ first
    }
    while (!heap.isEmpty() && count < k) {
      long[] menu = heap.poll();                         //@ take
      long price = menu[0];                              //@ take
      int c = (int) menu[1], j = (int) menu[2];          //@ take
      menus[count++] = price;                            //@ take
      int[] d = choices.get(c);
      if (j + 1 < d.length) {
        heap.add(new long[] {price + d[j + 1] - d[j], c, j + 1});   //@ climb
      }
      if (c + 1 < choices.size()) {
        long on = price + choices.get(c + 1)[1] - choices.get(c + 1)[0];   //@ on
        heap.add(new long[] {on, c + 1, 1});             //@ on
        if (j == 1) {
          heap.add(new long[] {on - d[1] + d[0], c + 1, 1});   //@ back
        }
      }
    }
    return Arrays.copyOf(menus, count);                  //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <functional>
#include <queue>
#include <tuple>
#include <vector>
using namespace std;

vector<long long> cheapestMenus(const vector<vector<int>>& courses, int k) {
  long long total = 0;                                   //@ sort
  vector<vector<int>> choices;
  for (vector<int> d : courses) {                        //@ sort
    sort(d.begin(), d.end());                            //@ sort
    total += d[0];                                       //@ sort
    if (d.size() > 1) choices.push_back(d);              //@ order
  }
  sort(choices.begin(), choices.end(), [](const vector<int>& x, const vector<int>& y) {   //@ order
    return x[1] - x[0] < y[1] - y[0];                    //@ order
  });
  vector<long long> menus = {total};                     //@ sort
  using Menu = tuple<long long, int, int>;
  priority_queue<Menu, vector<Menu>, greater<Menu>> heap;
  if (!choices.empty()) {
    heap.push({total + choices[0][1] - choices[0][0], 0, 1});   //@ first
  }
  while (!heap.empty() && (int)menus.size() < k) {
    auto [price, c, j] = heap.top();                     //@ take
    heap.pop();                                          //@ take
    menus.push_back(price);                              //@ take
    const vector<int>& d = choices[c];
    if (j + 1 < (int)d.size()) {
      heap.push({price + d[j + 1] - d[j], c, j + 1});    //@ climb
    }
    if (c + 1 < (int)choices.size()) {
      long long on = price + choices[c + 1][1] - choices[c + 1][0];   //@ on
      heap.push({on, c + 1, 1});                         //@ on
      if (j == 1) {
        heap.push({on - d[1] + d[0], c + 1, 1});         //@ back
      }
    }
  }
  return menus;                                          //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Changes one course only',
      js: `
function cheapestMenus(courses, k) {
  const sorted = courses.map((course) => [...course].sort((a, b) => a - b));
  const total = sorted.reduce((sum, dishes) => sum + dishes[0], 0);
  const menus = [total];
  for (const dishes of sorted) for (const dish of dishes.slice(1)) menus.push(total + dish - dishes[0]);
  return menus.sort((a, b) => a - b).slice(0, k);
}
`,
    },
    { name: 'Never takes a step back', js: moves({ back: '' }) },
    { name: 'Takes a step back from every dish', js: moves({ back: 'add(next - d[j] + d[j - 1], c + 1, 1);' }) },
    { name: 'Leaves the courses in their order', js: moves({ order: '' }) },
    { name: 'Counts a course with one dish as a choice', js: moves({ keep: 'true' }) },
    { name: 'Believes that the dishes are sorted', js: moves({ dishes: 'course' }) },
    { name: 'Lists equal prices only once', js: moves({ end: '[...new Set(menus)]' }) },
    { name: 'Adds up in 32 bits', js: moves({ bits: ' | 0' }) },
  ],
  mistakes: [
    { title: 'Changing one course at a time', text: 'Two small changes together can cost less than one large one. So from every menu it has to be possible to go on with a second change, and with a third.', wrong: 'Changes one course only', shows: { courses: [[1, 2], [1, 3], [1, 40]], k: 5 } },
    { title: 'Forgetting to take back', text: 'With climbing and going on alone, the first course always stays changed. Menus that only change a later course would never be found.', wrong: 'Never takes a step back', shows: { courses: [[5, 6], [5, 8]], k: 4 } },
    { title: 'The same menu in two ways', text: 'Taking back is allowed only from the second dish. From the third one the course would go back to its second dish, and this menu is also reached by going on from there. Then it is counted twice.', wrong: 'Takes a step back from every dish', shows: { courses: [[1, 2, 3], [1, 5]], k: 6 } },
    { title: 'Courses in any order', text: 'Going on and taking back swaps one step for the next. If the next step is smaller, the menu gets cheaper than the one before, and the heap has already given out dearer ones. Sorting the courses by this step prevents it.', wrong: 'Leaves the courses in their order', shows: { courses: [[1, 9], [1, 2]], k: 3 } },
  ],
  questions: [
    { q: 'How do I find out which dishes belong to a menu?', a: 'Keep with each entry from which menu it came and by which move. Going back along these entries tells you all changes, and every other course has its cheapest dish. Storing the whole choice with every entry would cost up to 50,000 numbers each.' },
    { q: 'How large does the heap get?', a: 'Each menu that is taken out puts in three at most. So it grows by at most two per menu, and there are never more than about `2k` in it. Whoever wants to save memory can throw away the dearest as soon as more than `k` are waiting.' },
    { q: 'Could I search for the k-th price with a guess?', a: 'Yes. Guess a limit, count the menus up to it with the same moves and stop at `k`. Halving the range about 50 times finds the price. It needs no heap, but it goes through up to `k` menus with every guess.' },
    { q: 'What if a guest may also leave a course out?', a: 'Then this course has one more dish, for 0. Nothing else changes. With a single dish and the choice to leave it out, this is the task of the `k` smallest sums of selections.' },
  ],
  related: ['k-smallest-pair-sums', 'many-sorted-lists-into-one', 'wheat-on-a-fields-and-maize-on-b', 'smallest-range-with-one-of-each-list', 'fewest-stops-for-fuel'],
}

// Deals the dishes out to so many courses, as evenly as possible
function split(dishes, courses) {
  const count = Math.min(courses, dishes.length), out = range(0, count).map(() => [])
  dishes.forEach((dish, i) => out[i % count].push(dish))
  return out
}
