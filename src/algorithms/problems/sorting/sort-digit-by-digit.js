const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const words = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : String(list[0]))
const DIGITS = { 1: 'ones', 10: 'tens', 100: 'hundreds', 1000: 'thousands' }
const NUMBER = ['', 'one', 'two', 'three', 'four']
const digitOf = (x, unit) => Math.floor(x / unit) % 10
const boxesOf = (boxes) => boxes.flatMap((box, d) => (box.length ? [[d, box.join(', ')]] : []))
const topUnit = (nums) => { let unit = 1; while (Math.max(0, ...nums) / unit >= 10) unit *= 10; return unit }

export default {
  rank: 225,
  title: 'Sort digit by digit',
  known: ['radix sort'],
  also: ['LSD radix sort', 'MSD radix sort', 'sort without comparing', 'bucket per digit'],
  level: 'medium',
  tags: ['sorting', 'digit by digit', 'counting'],
  topics: ['sorting'],
  about: 'Deal whole numbers into ten boxes, one digit per round, until they are sorted. No two of them are ever compared.',

  task: [
    'An old sorting machine handles parcels, each with a number on it. The machine has ten boxes, 0 to 9. It can read a single digit of a number and drop the parcel into the box for that digit, and it can empty the boxes again. It cannot tell which of two numbers is larger.',
    'You get the numbers as the list `nums`. They have one to nine digits. Return them in rising order. A number that is there twice has to be in the result twice.',
  ],
  call: {
    name: 'sortParcels',
    takes: { nums: { type: 'int[]', label: 'Numbers', min: 0, max: 999999999, least: 0, upTo: 100000, most: 8 } },
    gives: 'int[]',
  },
  examples: [
    { in: { nums: [52, 417, 8, 452, 90, 412, 58] }, out: [8, 52, 58, 90, 412, 417, 452], why: 'The numbers have different lengths. 8 has no tens and no hundreds, which counts as 0 there.' },
    { in: { nums: [300, 21, 4, 300] }, out: [4, 21, 300, 300], why: 'As text, 21 and 300 would come before 4. As numbers they do not. Both 300 stay.' },
    { in: { nums: [31, 30, 13, 3] }, out: [3, 13, 30, 31], why: '30 and 31 fall into the same box for their tens. Only the ones tell them apart.' },
  ],
  limits: [
    { is: '0 to 100,000 numbers', so: 'A sort that compares needs about 1.7 million comparisons. Here nine rounds with 100,000 parcels each do.' },
    { is: 'Each number between 0 and 999,999,999', so: 'Too large for one counter per number, but never more than nine digits.' },
  ],
  hints: [
    'Which digit of a number says most about where it belongs? Deal by this one first and look at what is left to do inside each box.',
    'You can also begin at the other end. Deal by the ones, empty the boxes from 0 to 9, then deal the same row by the tens. What do the numbers with equal tens look like now?',
    'This only works if numbers that fall into the same box stay in the order in which they came. How do you have to empty a box?',
  ],
  asks: {
    views: { nums: { type: 'row', label: 'nums' }, boxes: { type: 'map', label: 'boxes' } },
    *steps({ nums }) {
      yield { say: 'Seven parcels with their numbers. They have to end up in rising order.', nums: { cells: nums }, boxes: { pairs: [] } }
      yield { say: 'All the machine can do is read one digit. By their ones, 52, 452 and 412 go into box 2.', nums: { cells: nums, tone: { pair: [0, 3, 5] } }, boxes: { pairs: [[2, '52, 452, 412']], tone: { pair: [2] } } }
      yield { say: '8 has no tens. A digit that is missing counts as 0, so by its tens it goes into box 0.', nums: { cells: nums, tone: { now: [2] } }, boxes: { pairs: [[0, '8']], tone: { now: [0] } } }
      yield { say: 'Asking whether 417 is larger than 58 is not possible. The machine cannot compare.', nums: { cells: nums, tone: { bad: [1, 6] } }, boxes: { pairs: [] } }
      yield { say: 'This order is wrong, it is the one of a dictionary. 412 is more than 8, although 4 is less than 8.', nums: { cells: [412, 417, 452, 52, 58, 8, 90], tone: { bad: [0, 5] } } }
      yield { say: 'Asked for are all seven numbers, from the smallest to the largest.', nums: { cells: [8, 52, 58, 90, 412, 417, 452], tone: { good: range(0, 7) } } }
    },
  },
  cases: [
    { name: 'No parcels', in: { nums: [] } },
    { name: 'One number', in: { nums: [40] } },
    { name: 'Only zeros', in: { nums: [0, 0, 0] } },
    { name: 'The same digits in every order', in: { nums: [321, 123, 231, 213, 312, 132] } },
    { name: 'Zeros inside and at the end', in: { nums: [1000, 10, 101, 1, 0, 110] } },
    { name: 'The largest is a one with zeros behind', in: { nums: [100, 7, 99, 20] } },
    { name: 'One long number among short ones', in: { nums: [5, 999999999, 3, 40] } },
    { name: 'Only the first digit differs', in: { nums: [700000001, 500000001, 600000001] } },
    { name: 'Falling', in: { nums: [96, 85, 74, 63, 52, 41, 30] } },
  ],
  large: [1000, 100000],
  random(r, n) { return { nums: n === undefined ? r.list(r.int(0, 8), () => r.int(0, r.pick([9, 99, 999]))) : r.ints(n, 0, 999999999) } },
  worst: (n) => ({ nums: Array.from({ length: n }, (_, i) => 999999999 - ((i * 7919) % n) * 1000) }),

  approaches: [
    {
      id: 'front-digit-first',
      name: 'Front digit first, boxes inside boxes',
      time: 'O(n · d)', space: 'O(n · d)',
      cost: 'd is the number of digits, at most 9. On each of the d levels every number is dealt once. All levels are open at the same time, so up to d copies of the numbers are held.',
      growth: false,
      idea: [
        'The front digit decides most: every number of box 3 is smaller than every number of box 4. So deal by the digit at the highest place that occurs, and count a missing digit as 0.',
        'Now each box is a smaller task of the same kind. Deal its numbers by the next digit, into ten new boxes, and so on. A box with a single number is done. In the end put the boxes behind each other, from 0 to 9.',
        'The program looks for the largest number only to know how many digits there are. Nine rounds would always be enough.',
      ],
      right: 'Two numbers in different boxes agree in all digits read before, and the one in the lower box has the smaller digit here. So it is smaller, whatever its other digits are, and it never has to meet the other one again. Numbers that share a box down to the last digit are equal, and equal numbers may stand in any order.',
      use: 'When the front digits already tell most numbers apart, and for words of different lengths. It has to keep track of many small boxes.',
      views: { list: { type: 'row', label: 'list' }, boxes: { type: 'map', label: 'boxes of this part' } },
      *steps({ nums }) {
        const list = [...nums], top = topUnit(nums)
        yield { at: 'begin', say: nums.length ? `Looked for: the rising order, by reading digits only. Numbers with different front digits never mix again. The largest is ${Math.max(...nums)}, so begin with the ${DIGITS[top]}.` : 'There are no numbers, so there is nothing to deal.', vars: { unit: top }, list: { cells: list }, boxes: { pairs: [] } }
        function* part(from, to, unit) {
          const now = list.slice(from, to)
          if (now.length < 2 || unit < 1) return
          const boxes = Array.from({ length: 10 }, () => [])
          for (const x of now) boxes[digitOf(x, unit)].push(x)
          const filled = boxes.flatMap((b, d) => (b.length ? [d] : []))
          const draw = (tone) => ({ cells: list, span: { part: [from, to - 1] }, tone: { gone: [...range(0, from), ...range(to, list.length)], ...tone } })
          const short = now.filter((x) => x < unit)
          yield { at: 'deal', say: filled.length === 1 ? `By their ${DIGITS[unit]}, ${words(now)} all go into box ${filled[0]}. This digit does not tell them apart.` : short.length ? `Deal ${now.length} numbers by their ${DIGITS[unit]}. ${words(short)} ${short.length === 1 ? 'has' : 'have'} none, so ${short.length === 1 ? 'it goes' : 'they go'} into box 0, the rest into ${filled.length === 2 ? `box ${filled[1]}` : `the boxes ${words(filled.slice(1))}`}.` : `Deal ${words(now)} by their ${DIGITS[unit]}: into the boxes ${words(filled)}.`, vars: { unit }, list: draw({ now: range(from, to) }), boxes: { pairs: boxesOf(boxes), tone: { now: filled } } }
          boxes.flat().forEach((x, i) => { list[from + i] = x })
          const alone = filled.filter((d) => boxes[d].length === 1), same = unit === 1 ? filled.filter((d) => boxes[d].length > 1) : []
          if (alone.length || same.length) {
            let at = from
            const done = boxes.flatMap((b, d) => { const places = range(at, at + b.length); at += b.length; return alone.includes(d) || same.includes(d) ? places : [] })
            yield { at: 'done', say: `${alone.length ? `${words(alone.map((d) => boxes[d][0]))} ${alone.length === 1 ? 'is alone in its box' : 'are alone in their boxes'}` : ''}${alone.length && same.length ? ', and ' : ''}${same.length ? `the numbers of box ${words(same)} have no more digits, so they are equal` : ''}. Nothing is left to do there.`, vars: { unit }, list: draw({ good: done }), boxes: { pairs: boxesOf(boxes), tone: { good: [...alone, ...same] } } }
          }
          let at = from
          for (const box of boxes) { yield* part(at, at + box.length, unit / 10); at += box.length }
          yield { at: 'join', say: `Each box for the ${DIGITS[unit]} is in order inside. Put behind each other they give ${words(list.slice(from, to))}.`, vars: { unit }, list: draw({ good: range(from, to) }), boxes: { pairs: [] } }
        }
        yield* part(0, nums.length, top)
        yield { at: 'end', say: list.length ? 'The outermost boxes are joined too. The whole list is in rising order.' : 'The answer is the empty list.', vars: {}, list: { cells: list, tone: { good: range(0, list.length) } }, boxes: { pairs: [] } }
        return list
      },
      code: {
        python: `
def sort_parcels(nums):
    unit = 1                                     #@ begin
    while nums and max(nums) // unit >= 10:      #@ begin
        unit *= 10                               #@ begin
    return sort_part(nums, unit)                 #@ end

def sort_part(part, unit):
    if len(part) < 2 or unit == 0:               #@ done
        return list(part)                        #@ done
    boxes = [[] for _ in range(10)]
    for x in part:                               #@ deal
        boxes[x // unit % 10].append(x)          #@ deal
    result = []
    for box in boxes:                            #@ join
        result += sort_part(box, unit // 10)     #@ join
    return result
`,
        js: `
function sortParcels(nums) {
  let largest = 0, unit = 1;
  for (const x of nums) largest = Math.max(largest, x);   //@ begin
  while (largest / unit >= 10) unit *= 10;       //@ begin
  return sortPart(nums, unit);                   //@ end
}

function sortPart(part, unit) {
  if (part.length < 2 || unit < 1) return [...part];      //@ done
  const boxes = Array.from({ length: 10 }, () => []);
  for (const x of part) {                        //@ deal
    boxes[Math.floor(x / unit) % 10].push(x);    //@ deal
  }
  const result = [];
  for (const box of boxes) {                     //@ join
    for (const x of sortPart(box, unit / 10)) result.push(x);   //@ join
  }
  return result;
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] sortParcels(int[] nums) {
    List<Integer> all = new ArrayList<>();
    int largest = 0, unit = 1;
    for (int x : nums) {
      all.add(x);
      largest = Math.max(largest, x);            //@ begin
    }
    while (largest / unit >= 10) unit *= 10;     //@ begin
    return sortPart(all, unit).stream().mapToInt(x -> x).toArray();   //@ end
  }

  static List<Integer> sortPart(List<Integer> part, int unit) {
    if (part.size() < 2 || unit == 0) return part;        //@ done
    List<List<Integer>> boxes = new ArrayList<>();
    for (int d = 0; d < 10; d++) boxes.add(new ArrayList<>());
    for (int x : part) {                         //@ deal
      boxes.get(x / unit % 10).add(x);           //@ deal
    }
    List<Integer> result = new ArrayList<>();
    for (List<Integer> box : boxes) {            //@ join
      result.addAll(sortPart(box, unit / 10));   //@ join
    }
    return result;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> sortPart(const vector<int>& part, int unit) {
  if (part.size() < 2 || unit == 0) return part;          //@ done
  vector<vector<int>> boxes(10);
  for (int x : part) {                           //@ deal
    boxes[x / unit % 10].push_back(x);           //@ deal
  }
  vector<int> result;
  for (const vector<int>& box : boxes) {         //@ join
    vector<int> sorted = sortPart(box, unit / 10);        //@ join
    result.insert(result.end(), sorted.begin(), sorted.end());
  }
  return result;
}

vector<int> sortParcels(const vector<int>& nums) {
  int largest = 0, unit = 1;
  for (int x : nums) if (x > largest) largest = x;        //@ begin
  while (largest / unit >= 10) unit *= 10;       //@ begin
  return sortPart(nums, unit);                   //@ end
}
`,
      },
    },
    {
      id: 'last-digit-first',
      name: 'Last digit first, always all numbers',
      time: 'O(n · d)', space: 'O(n)',
      cost: 'd rounds, one for each digit of the longest number. A round deals every number once and empties ten boxes. For 100,000 numbers with nine digits that is about 900,000 numbers dealt.',
      growth: false,
      idea: [
        'Begin with the digit that seems to matter least. Deal all numbers by their ones, then empty the boxes from 0 to 9 into one row, each box in the order in which it was filled.',
        'Deal this whole row again by the tens, empty the boxes, and go on until the longest number has no digit left. There are never boxes inside boxes, only the same ten, used again and again. The program looks for the largest number only to know how many rounds are needed. Nine would always be enough.',
      ],
      right: 'After the first round the row is in order as far as the ones are concerned. Suppose it is in order by the last two digits, and the hundreds are dealt next. Numbers with different hundreds are put right by the boxes. Numbers with the same hundreds land in one box, and there they keep the order they had, which was right for the last two digits. So the row is now in order by the last three, and after the last round by all of them.',
      use: 'The usual form for whole numbers of a fixed length: a plain loop, no recursion, and equal numbers keep their order.',
      views: { list: { type: 'row', label: 'list' }, boxes: { type: 'map', label: 'boxes, filled from left to right' } },
      *steps({ nums }) {
        let list = [...nums]
        const largest = Math.max(0, ...nums)
        yield { at: 'begin', say: largest ? `Looked for: the rising order, by reading digits only. Begin with the last digit, because the front one has the last word. ${largest} has ${String(largest).length === 1 ? 'one digit, so there is one round' : `${NUMBER[String(largest).length]} digits, so there are ${NUMBER[String(largest).length]} rounds`}.` : 'No number has a digit other than 0, so no round is needed.', vars: { largest }, list: { cells: list }, boxes: { pairs: [] } }
        for (let unit = 1; largest / unit >= 1; unit *= 10) {
          const boxes = Array.from({ length: 10 }, () => []), name = DIGITS[unit]
          for (let i = 0; i < list.length; i++) {
            const x = list[i], d = digitOf(x, unit), front = [...boxes[d]]
            boxes[d].push(x)
            yield { at: 'deal', say: `${x < unit ? `${x} has no ${name}, that counts as 0. It goes into box 0` : `The ${name} digit of ${x} is ${d}, so it goes into box ${d}`}${front.length ? `, behind ${words(front)}` : ''}.`, vars: { unit, x, digit: d }, list: { cells: list, tone: { gone: range(0, i), now: [i] } }, boxes: { pairs: boxesOf(boxes), tone: { now: [d] } } }
          }
          list = boxes.flat()
          yield { at: 'collect', say: `Empty the boxes from 0 to 9, each from its front. ${unit === 1 ? 'The row is in order now if you look at the ones alone' : `Where the ${DIGITS[unit]} are equal, the order from before was kept. So the last ${NUMBER[String(unit).length]} digits are in order now`}.`, vars: { unit }, list: { cells: list, tone: { kept: range(0, list.length) } }, boxes: { pairs: boxesOf(boxes) } }
        }
        yield { at: 'end', say: 'No number has another digit. The row is sorted.', vars: { largest }, list: { cells: list, tone: { good: range(0, list.length) } }, boxes: { pairs: [] } }
        return list
      },
      code: {
        python: `
def sort_parcels(nums):
    row, unit = list(nums), 1
    largest = max(nums, default=0)               #@ begin
    while largest // unit > 0:                   #@ begin
        boxes = [[] for _ in range(10)]
        for x in row:                            #@ deal
            boxes[x // unit % 10].append(x)      #@ deal
        row = [x for box in boxes for x in box]  #@ collect
        unit *= 10
    return row                                   #@ end
`,
        js: `
function sortParcels(nums) {
  let list = [...nums], largest = 0;
  for (const x of nums) largest = Math.max(largest, x);   //@ begin
  for (let unit = 1; largest / unit >= 1; unit *= 10) {   //@ begin
    const boxes = Array.from({ length: 10 }, () => []);
    for (const x of list) {                      //@ deal
      boxes[Math.floor(x / unit) % 10].push(x);  //@ deal
    }
    list = boxes.flat();                         //@ collect
  }
  return list;                                   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] sortParcels(int[] nums) {
    int[] list = nums.clone();
    int largest = 0;
    for (int x : nums) largest = Math.max(largest, x);    //@ begin
    for (int unit = 1; largest / unit > 0; unit *= 10) {  //@ begin
      List<List<Integer>> boxes = new ArrayList<>();
      for (int d = 0; d < 10; d++) boxes.add(new ArrayList<>());
      for (int x : list) {                       //@ deal
        boxes.get(x / unit % 10).add(x);         //@ deal
      }
      int place = 0;
      for (List<Integer> box : boxes) {          //@ collect
        for (int x : box) list[place++] = x;     //@ collect
      }
    }
    return list;                                 //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> sortParcels(const vector<int>& nums) {
  vector<int> list = nums;
  int largest = 0;
  for (int x : nums) if (x > largest) largest = x;        //@ begin
  for (int unit = 1; largest / unit > 0; unit *= 10) {    //@ begin
    vector<vector<int>> boxes(10);
    for (int x : list) {                         //@ deal
      boxes[x / unit % 10].push_back(x);         //@ deal
    }
    int place = 0;
    for (const vector<int>& box : boxes) {       //@ collect
      for (int x : box) list[place++] = x;       //@ collect
    }
  }
  return list;                                   //@ end
}
`,
      },
    },
    {
      id: 'two-digits-at-once',
      name: 'Two digits per round, places counted ahead',
      time: 'O((n + b) · r)', space: 'O(n + b)',
      cost: 'b = 100 counters, one for each pair of digits, and r rounds: five for nine digits, not nine. With b = 1,000 three rounds would do. More counters mean fewer rounds, as long as b stays below n.',
      growth: false,
      idea: [
        'Nobody says that a round may only look at one digit. Take two together, and there are 100 possible values, 00 to 99, but only half as many rounds.',
        'Instead of 100 growing boxes use 100 counters. First count how many numbers have each pair of digits. Then add up: a pair begins where all smaller pairs end. Now every number can be put straight to its place in a second list. The largest number is only needed to know how many rounds there are.',
      ],
      right: 'A round still sorts by one part of the number and keeps the order of numbers that agree in it, because they are placed from left to right, one behind the other. That is all the argument of the last solution needs, no matter whether a part is one digit wide or two.',
      use: 'What fast libraries do for long lists of numbers, mostly with 256 counters, so that one round reads one byte.',
      views: { list: { type: 'row', label: 'list' }, next: { type: 'map', label: 'pair of digits: count, then next place' }, sorted: { type: 'row', label: 'sorted' } },
      *steps({ nums }) {
        let list = [...nums]
        const largest = Math.max(0, ...nums), two = (g) => String(g).padStart(2, '0')
        yield { at: 'begin', say: largest ? `Looked for: the final place of each number, straight away and without boxes. ${largest} is the largest. ${largest > 99 ? 'Its last two digits are one round, the two before them another' : 'It has at most two digits, so one round is enough'}.` : 'No number has a digit other than 0, so no round is needed.', vars: { largest }, list: { cells: list }, next: { pairs: [] }, sorted: { cells: list.map(() => null) } }
        for (let unit = 1; largest / unit >= 1; unit *= 100) {
          const of = (x) => Math.floor(x / unit) % 100, next = new Map(), sorted = list.map(() => null)
          for (const x of list) next.set(of(x), (next.get(of(x)) ?? 0) + 1)
          const groups = [...next.keys()].sort((a, b) => a - b), many = groups.find((g) => next.get(g) > 1), pairs = () => groups.map((g) => [two(g), next.get(g)])
          yield { at: 'count', say: `${unit === 1 ? 'Count the last two digits of each number' : 'Now count the two digits in front of those'}. ${many === undefined ? 'No pair occurs twice' : `${two(many)} occurs ${next.get(many) === 2 ? 'twice' : `${next.get(many)} times`}`}.`, vars: { unit }, list: { cells: list }, next: { pairs: pairs() }, sorted: { cells: sorted } }
          let place = 0
          for (const g of groups) { const n = next.get(g); next.set(g, place); place += n }
          yield { at: 'start', say: groups.length > 1 ? `Turn the counts into places. Each pair begins where the smaller ones end: ${words(groups.map((g) => `${two(g)} at ${next.get(g)}`))}.` : `There is only the pair ${two(groups[0])}. It begins at place 0.`, vars: { unit }, next: { pairs: pairs(), tone: { good: groups.map(two) } } }
          for (let i = 0; i < list.length; i++) {
            const x = list[i], g = of(x), to = next.get(g)
            sorted[to] = x
            next.set(g, to + 1)
            yield { at: 'place', say: `${unit === 1 ? (x < 10 ? `${x} counts as ${two(x)}` : `${x} ends with ${two(g)}`) : `The front pair of ${x} is ${two(g)}`}. The next free place for ${two(g)} is ${to}, so put it there. After that it is ${to + 1}.`, vars: { unit, x, group: g }, list: { cells: list, tone: { gone: range(0, i), now: [i] } }, next: { pairs: pairs(), tone: { now: [two(g)] } }, sorted: { cells: sorted, tone: { good: [to] } } }
          }
          list = sorted
        }
        yield { at: 'end', say: 'All digits have been read, two at a time. The list is sorted.', vars: { largest }, list: { cells: list, tone: { good: range(0, list.length) } }, next: { pairs: [] } }
        return list
      },
      code: {
        python: `
def sort_parcels(nums):
    row, unit = list(nums), 1
    largest = max(nums, default=0)               #@ begin
    while largest // unit > 0:                   #@ begin
        following = [0] * 100
        for x in row:                            #@ count
            following[x // unit % 100] += 1      #@ count
        place = 0
        for g in range(100):                     #@ start
            following[g], place = place, place + following[g]   #@ start
        result = [0] * len(row)
        for x in row:
            g = x // unit % 100                  #@ place
            result[following[g]] = x             #@ place
            following[g] += 1                    #@ place
        row = result
        unit *= 100
    return row                                   #@ end
`,
        js: `
function sortParcels(nums) {
  let list = [...nums], largest = 0;
  for (const x of nums) largest = Math.max(largest, x);   //@ begin
  for (let unit = 1; largest / unit >= 1; unit *= 100) {  //@ begin
    const next = Array(100).fill(0);
    for (const x of list) next[Math.floor(x / unit) % 100]++;   //@ count
    let place = 0;
    for (let g = 0; g < 100; g++) {              //@ start
      const many = next[g];                      //@ start
      next[g] = place;                           //@ start
      place += many;
    }
    const sorted = Array(list.length).fill(0);
    for (const x of list) {
      const g = Math.floor(x / unit) % 100;      //@ place
      sorted[next[g]++] = x;                     //@ place
    }
    list = sorted;
  }
  return list;                                   //@ end
}
`,
        java: `
class Solution {
  static int[] sortParcels(int[] nums) {
    int[] list = nums.clone();
    int largest = 0;
    for (int x : nums) largest = Math.max(largest, x);    //@ begin
    for (long unit = 1; largest / unit > 0; unit *= 100) {   //@ begin
      int[] next = new int[100];
      for (int x : list) next[(int) (x / unit % 100)]++;  //@ count
      int place = 0;
      for (int g = 0; g < 100; g++) {            //@ start
        int many = next[g];                      //@ start
        next[g] = place;                         //@ start
        place += many;
      }
      int[] sorted = new int[list.length];
      for (int x : list) {
        int g = (int) (x / unit % 100);          //@ place
        sorted[next[g]++] = x;                   //@ place
      }
      list = sorted;
    }
    return list;                                 //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> sortParcels(const vector<int>& nums) {
  vector<int> list = nums;
  int largest = 0;
  for (int x : nums) if (x > largest) largest = x;        //@ begin
  for (long long unit = 1; largest / unit > 0; unit *= 100) {   //@ begin
    vector<int> next(100);
    for (int x : list) next[x / unit % 100]++;   //@ count
    int place = 0;
    for (int g = 0; g < 100; g++) {              //@ start
      int many = next[g];                        //@ start
      next[g] = place;                           //@ start
      place += many;
    }
    vector<int> sorted(list.size());
    for (int x : list) {
      int g = x / unit % 100;                    //@ place
      sorted[next[g]++] = x;                     //@ place
    }
    list = sorted;
  }
  return list;                                   //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Compares the numbers as text',
      js: `
function sortParcels(nums) {
  return [...nums].sort();
}
`,
    },
    {
      name: 'Does as many rounds as the first number has digits',
      js: `
function sortParcels(nums) {
  let list = [...nums];
  const rounds = nums.length ? String(nums[0]).length : 0;
  for (let round = 0, unit = 1; round < rounds; round++, unit *= 10) {
    const boxes = Array.from({ length: 10 }, () => []);
    for (const x of list) boxes[Math.floor(x / unit) % 10].push(x);
    list = boxes.flat();
  }
  return list;
}
`,
    },
    {
      name: 'Deals all numbers by the front digit first, by the ones last',
      js: `
function sortParcels(nums) {
  let list = [...nums], unit = 1;
  while (nums.some((x) => x / unit >= 10)) unit *= 10;
  for (; unit >= 1; unit /= 10) {
    const boxes = Array.from({ length: 10 }, () => []);
    for (const x of list) boxes[Math.floor(x / unit) % 10].push(x);
    list = boxes.flat();
  }
  return list;
}
`,
    },
    {
      name: 'Empties each box from the number that came last',
      js: `
function sortParcels(nums) {
  let list = [...nums];
  for (let unit = 1; nums.some((x) => x >= unit); unit *= 10) {
    const boxes = Array.from({ length: 10 }, () => []);
    for (const x of list) boxes[Math.floor(x / unit) % 10].push(x);
    list = boxes.flatMap((box) => box.reverse());
  }
  return list;
}
`,
    },
  ],
  mistakes: [
    { title: 'Going from the front digit back with one row', text: 'Front digit first needs boxes inside boxes. If all numbers are thrown together after each round, the last round decides, and that is the one by the ones: 21 comes before 13.', wrong: 'Deals all numbers by the front digit first, by the ones last', shows: { nums: [13, 21] } },
    { title: 'Emptying a box from the wrong end', text: 'Numbers with the same digit have to keep their order, because the rounds before have worked for it. Emptying a box like a stack turns that order around.', wrong: 'Empties each box from the number that came last', shows: { nums: [11, 12] } },
    { title: 'Stopping too early', text: 'The number of rounds comes from the longest number, not from the first one in the list. Shorter numbers just fall into box 0 in the later rounds.', wrong: 'Does as many rounds as the first number has digits', shows: { nums: [7, 20, 10] } },
    { title: 'Sorting the digits as text', text: 'In JavaScript, `sort()` without a comparison turns numbers into text. A dictionary puts 10 before 9, because it compares the first letters first, and 1 comes before 9.', wrong: 'Compares the numbers as text', shows: { nums: [9, 10] } },
    { title: 'Letting the unit grow too large', text: 'With two digits per round the unit goes 1, 100, 10,000 and so on up to 10,000,000,000. That does not fit into 32 bits: an `int` turns into 1,410,065,408 without a word. Here this is large enough to end the loop as well, but only by luck. With a `long` in Java and a `long long` in C++ it ends because it should.' },
  ],
  questions: [
    { q: 'Is sorting by digits faster than sorting by comparing?', a: 'For long lists of short numbers it often is: the work per number depends on its digits, not on the length of the list. With few numbers, or numbers of many digits, comparing wins, because each round has to handle all counters and move everything once.' },
    { q: 'Why does it start with the last digit?', a: 'Because then the most important round comes last and has the final word, and the earlier rounds survive among numbers that agree in it. That way one row and ten boxes are enough, without boxes inside boxes.' },
    { q: 'Why must every round be stable?', a: 'Stable means that numbers with the same digit keep their order. All the earlier rounds have left behind is this order. A round that mixes equal digits throws their work away.' },
    { q: 'What about negative numbers?', a: 'Add the same amount to all numbers so that the smallest becomes 0, sort, and subtract it again. Or sort the negative ones apart by their size, turn them around and put them in front.' },
    { q: 'Can words be sorted this way?', a: 'Yes, with a box for each letter. Words of the same length can go from the last letter to the first. For words of different lengths the way from the front suits better, with one more box for words that have ended.' },
    { q: 'How many digits should one round read?', a: 'About as many as keep the number of counters below the length of the list. For 100,000 numbers, three digits with 1,000 counters are fine. Six digits would mean a million counters for each round, mostly empty.' },
  ],
}
