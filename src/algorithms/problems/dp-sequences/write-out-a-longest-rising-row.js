const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const spoken = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const count = (n) => (n === 1 ? '1 wagon' : `${n} wagons`)
const marks = (...rows) => Object.fromEntries(['now', 'pair', 'good', 'bad', 'kept', 'gone'].map((t) => [t, rows.flatMap((row, r) => (row[t] ?? []).map((i) => [r, i]))]).filter(([, list]) => list.length))
// Arrows from these wagons to the one in front of each in its train
const links = (before, places) => places.filter((i) => before[i] >= 0).map((i) => [[0, i], [0, before[i]]])
// The notes about who is in front, as places in the list
const notes = (before, n) => range(0, n).map((i) => (before[i] === undefined ? '' : before[i] < 0 ? '-' : before[i]))

export default {
  rank: 514,
  title: 'Write out a longest rising row',
  also: ['print the longest increasing subsequence', 'reconstruct the longest increasing subsequence', 'longest rising selection itself'],
  level: 'medium',
  tags: ['dynamic programming', 'binary search'],
  topics: ['dp-lis'],
  about: 'Take as few wagons as possible out of a train so that their numbers rise, and return the train that is left, not only its length.',

  task: [
    'Every wagon of a train has a number. `wagons` lists the numbers from front to back. You may take out wagons wherever you like. The others close up and keep their order.',
    'In the train that is left, each number has to be larger than the one in front of it. Return the numbers of the longest train that can be made, from front to back. If there are several longest ones, return any of them.',
  ],
  call: {
    name: 'longestTrain',
    takes: { wagons: { type: 'int[]', label: 'Numbers of the wagons', min: 1, max: 1000000, least: 1, upTo: 20000, most: 8 } },
    gives: 'int[]',
  },
  examples: [
    { in: { wagons: [4, 7, 5, 8, 6, 9, 2, 3] }, out: [4, 5, 6, 9], why: '4, 7, 8, 9 and 4, 5, 8, 9 are right as well. No train of five has rising numbers.' },
    { in: { wagons: [6, 1, 2, 5, 5, 3] }, out: [1, 2, 5], why: 'The 6 in front has to go. Of the two wagons with a 5 only one can stay, because equal numbers do not rise.' },
    { in: { wagons: [9, 7, 4] }, out: [9], why: 'The numbers only fall, so one wagon is left. Any of the three is right.' },
  ],
  limits: [
    { is: '1 to 20,000 wagons', so: 'Comparing each wagon with all in front of it takes 200 million steps. That is possible, but slow.' },
    { is: 'Numbers from 1 to 1,000,000', so: 'Only larger or smaller matters. Two wagons may have the same number.' },
  ],
  hints: [
    'For each wagon, how long is the longest train that ends with it? And which wagon stands in front of it in that train?',
    'If every wagon knows only the one in front of it, how do you get the whole train? At which wagon do you begin?',
    'The fast way to the length keeps a list of smallest last numbers. That list is not a train. But at the moment a wagon goes into it, you can see who stands in front.',
  ],
  asks: {
    views: { wagons: { type: 'row', label: 'wagons from front to back' } },
    *steps({ wagons }) {
      const draw = (say, tone = {}) => ({ say, wagons: { cells: wagons, tone } })
      yield draw('A train with eight wagons. Behind the 7 comes a 5, so the numbers do not rise.', { bad: [1, 2] })
      yield draw('Without three wagons 4, 7, 8, 9 and 2, 3 are left. The 2 behind the 9 is still wrong.', { gone: [2, 4], good: [0, 1, 3, 5], bad: [6, 7] })
      yield draw('2, 3, 4, 5, 6, 9 cannot be made. The 2 and the 3 stand at the back, and wagons do not change places.', { bad: [6, 7], pair: [0, 2, 4, 5] })
      yield draw('4, 5, 6, 9 is a train with rising numbers. A longer one does not exist.', { good: [0, 2, 4, 5], gone: [1, 3, 6, 7] })
      yield draw('Return the numbers themselves from front to back: [4, 5, 6, 9]. Another train of four would be right too.', { good: [0, 2, 4, 5], gone: [1, 3, 6, 7] })
    },
  },
  cases: [
    { name: 'One wagon', in: { wagons: [5] } },
    { name: 'All numbers equal', in: { wagons: [3, 3, 3, 3] } },
    { name: 'Rising already', in: { wagons: [1, 2, 4, 6, 7] } },
    { name: 'Smallest number at the end', in: { wagons: [3, 5, 8, 1] } },
    { name: 'Two small numbers come late', in: { wagons: [5, 6, 7, 1, 2] } },
    { name: 'The largest number comes first', in: { wagons: [9, 2, 4, 7] } },
    { name: 'The longest train ends early', in: { wagons: [1, 4, 6, 8, 2, 3] } },
    { name: 'A number too large in the middle', in: { wagons: [2, 8, 3, 9, 4, 5] } },
    { name: 'Smallest and largest number', in: { wagons: [1000000, 1, 999999] } },
  ],
  large: [1000, 20000],
  random: (r, n = null) => ({ wagons: r.ints(n ?? r.int(1, 8), 1, n ? 1000000 : r.pick([5, 9, 30])) }),
  worst: (n) => ({ wagons: range(0, n).map((i) => 1 + i * 40 + ((i * 7919) % 1000)) }),
  same(got, want, { wagons }) {
    if (!Array.isArray(got) || got.length !== want.length) return false
    let at = -1
    return got.every((x, k) => (k === 0 || x > got[k - 1]) && (at = wagons.indexOf(x, at + 1)) >= 0)
  },

  approaches: [
    {
      id: 'look-back-and-remember',
      name: 'Look back and remember who stood in front',
      time: 'O(n²)', space: 'O(n)',
      cost: 'Each wagon is compared with all in front of it. For 20,000 wagons that is 200 million comparisons. Walking back at the end takes only n steps.',
      idea: [
        'For each wagon find the longest train that ends with it. Look at all wagons in front that have a smaller number, choose the one with the longest train, and stand behind it.',
        'Write down two things: how long the train is now, and which wagon stands directly in front. More is not needed. When all wagons are done, begin at the one with the longest train and go from wagon to wagon along these notes. That gives the train from back to front, so turn it around.',
      ],
      right: 'The wagon in front was chosen when its own train was finished, and nothing in that train changes later. So one note for each wagon holds the whole train: the last wagon knows the one before it, that one knows the next, and so on to the front.',
      use: 'Up to a few thousand numbers. The note about where an answer came from works for every table of this kind.',
      views: { wagons: { type: 'grid', label: 'before: place of the wagon in front' } },
      *steps({ wagons }) {
        const n = wagons.length, length = [], before = []
        const draw = (at, say, vars, top, below = {}, third = {}, from = []) => ({ at, say, vars, wagons: { rows: [wagons, range(0, n).map((i) => length[i] ?? ''), notes(before, n)], top: range(0, n), left: ['number', 'length', 'before'], tone: marks(top, below, third), arrows: links(before, from) } })
        for (const [i, w] of wagons.entries()) {
          const fits = range(0, i).filter((j) => wagons[j] < w), j = fits.reduce((a, b) => (a < 0 || length[b] > length[a] ? b : a), -1)
          before[i] = j
          length[i] = j < 0 ? 1 : length[j] + 1
          yield draw(['look', 'link'], j < 0 ? `${i ? `No wagon in front of the ${w} has a smaller number` : `The ${w} is the first wagon`}. It begins a train of its own, length 1.` : `${fits.length === 1 ? `In front of the ${w} only the ${wagons[j]} is smaller. Its train has` : `Of the smaller ones in front of the ${w}, the ${wagons[j]} has the longest train,`} length ${length[j]}. Behind it the length is ${length[i]}.`, { i, j: j < 0 ? 'none' : j }, { now: [i], pair: j < 0 ? [] : [j], gone: range(0, i).filter((k) => wagons[k] >= w) }, { good: [i], pair: j < 0 ? [] : [j] }, { good: [i] }, [i])
        }
        const best = Math.max(...length), train = []
        let at = length.indexOf(best)
        yield draw('last', `The greatest length is ${best}, first reached at the ${wagons[at]}. The train ends there. Now walk back: the row \`before\` always says where to go next.`, { at }, { now: [at] }, { good: [at] })
        const places = []
        while (at >= 0) {
          places.unshift(at)
          train.push(wagons[at])
          const next = before[at]
          if (next >= 0) yield draw('back', `Write down the ${wagons[at]}. In front of it stood the wagon at place ${next}, the ${wagons[next]}.`, { at }, { good: places, now: [next] }, {}, { good: [at] }, places)
          at = next
        }
        train.reverse()
        yield draw(['back', 'turn'], `${best > 1 ? `The ${train[0]} has nobody in front. Turned around, the train is` : 'The train has one wagon:'} ${spoken(train)}.`, {}, { good: places, gone: range(0, n).filter((k) => !places.includes(k)) }, {}, {}, places)
        return train
      },
      code: {
        python: `
def longest_train(wagons):
    length, before = [], []
    for i, number in enumerate(wagons):
        best, front = 0, -1
        for j in range(i):
            if wagons[j] < number and length[j] > best:   #@ look
                best, front = length[j], j
        length.append(best + 1)
        before.append(front)                         #@ link

    at = length.index(max(length))                   #@ last
    train = []
    while at >= 0:
        train.append(wagons[at])                     #@ back
        at = before[at]
    return train[::-1]                               #@ turn
`,
        js: `
function longestTrain(wagons) {
  const length = [], before = [];
  let at = 0;
  wagons.forEach((number, i) => {
    let best = 0, front = -1;
    for (let j = 0; j < i; j++) {
      if (wagons[j] < number && length[j] > best) {   //@ look
        best = length[j];
        front = j;
      }
    }
    length.push(best + 1);
    before.push(front);                              //@ link
    if (length[i] > length[at]) at = i;              //@ last
  });

  const train = [];
  while (at >= 0) {
    train.push(wagons[at]);                          //@ back
    at = before[at];
  }
  return train.reverse();                            //@ turn
}
`,
        java: `
class Solution {
  static int[] longestTrain(int[] wagons) {
    int n = wagons.length, at = 0;
    int[] length = new int[n], before = new int[n];
    for (int i = 0; i < n; i++) {
      before[i] = -1;
      for (int j = 0; j < i; j++) {
        if (wagons[j] < wagons[i] && length[j] > length[i]) {   //@ look
          length[i] = length[j];
          before[i] = j;                             //@ link
        }
      }
      length[i]++;
      if (length[i] > length[at]) at = i;            //@ last
    }

    int[] train = new int[length[at]];
    for (int k = train.length - 1; k >= 0; k--) {    //@ turn
      train[k] = wagons[at];                         //@ back
      at = before[at];
    }
    return train;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> longestTrain(const vector<int>& wagons) {
  int n = wagons.size(), at = 0;
  vector<int> length(n, 0), before(n, -1);
  for (int i = 0; i < n; i++) {
    for (int j = 0; j < i; j++) {
      if (wagons[j] < wagons[i] && length[j] > length[i]) {   //@ look
        length[i] = length[j];
        before[i] = j;                               //@ link
      }
    }
    length[i]++;
    if (length[i] > length[at]) at = i;              //@ last
  }

  vector<int> train;
  while (at >= 0) {
    train.push_back(wagons[at]);                     //@ back
    at = before[at];
  }
  reverse(train.begin(), train.end());               //@ turn
  return train;
}
`,
      },
    },
    {
      id: 'smallest-ends-with-notes',
      name: 'Smallest last numbers, with notes',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'One binary search for each wagon, about 15 looks for 20,000 of them. The walk back adds n steps.',
      idea: [
        'The fast way to the length keeps a list `ends`: for trains of 1, 2, 3 … wagons the smallest number one can end with. A new wagon takes the place of the first number that is not smaller than its own.',
        'At the end this list looks like the answer, but it is not. Small numbers from the back of the train have pushed out others, and they never stood in front of what follows in the list. So store places instead of numbers, and let each wagon note who is directly in front of it in the list **at the moment it goes in**. The walk back follows these notes.',
      ],
      right: 'When wagon i goes in at position k, the entry before it is the end of a train with k wagons, it stands further in front, and its number is smaller. So the note is a proper neighbour, and it is never changed again, whatever happens to the list later. By following the notes from the last entry you get a train as long as the list.',
      use: 'The usual way for long lists. The notes work the same if equal numbers are allowed or if other things than numbers are compared.',
      views: { wagons: { type: 'grid', label: 'before: place of the wagon in front' }, ends: { type: 'row', label: 'ends: smallest last number for each length', index: false } },
      *steps({ wagons }) {
        const n = wagons.length, ends = [], before = []
        const draw = (at, say, vars, top, tone = {}, below = {}, from = []) => ({ at, say, vars, wagons: { rows: [wagons, notes(before, n)], top: range(0, n), left: ['number', 'before'], tone: marks(top, below), arrows: links(before, from) }, ends: { cells: ends.map((i) => wagons[i]), tone } })
        for (const [i, w] of wagons.entries()) {
          const k = ends.filter((j) => wagons[j] < w).length, old = ends[k], front = k ? ends[k - 1] : -1
          ends[k] = i
          before[i] = front
          const place = old === undefined ? i ? `The ${w} is larger than all of \`ends\`, so it goes behind them` : `The ${w} is the first entry of \`ends\`` : wagons[old] === w ? `The ${w} takes the place of the other ${w}` : `The ${w} takes the place of the ${wagons[old]}`
          yield draw(['find', 'link'], `${place}. ${front < 0 ? 'Nobody stands in front of it there, so it begins a train.' : `In front of it stands the ${wagons[front]} now, so note that.`}`, { i, k }, { now: [i], pair: front < 0 ? [] : [front], gone: range(i + 1, n) }, { good: [k], pair: k ? [k - 1] : [] }, { good: [i] }, [i])
        }
        const list = ends.map((i) => wagons[i]), wrong = range(1, ends.length).filter((k) => ends[k] < ends[k - 1])
        yield draw('last', `${count(ends.length)} ${ends.length === 1 ? 'is' : 'are'} possible. ${wrong.length ? `But ${spoken(list)} is no train: the ${list[wrong[0]]} stands in front of the ${list[wrong[0] - 1]}.` : 'This time the list happens to be a train.'} Begin at the last entry.`, { at: ends.at(-1) }, { now: [ends.at(-1)], bad: wrong.length ? ends.slice(0, wrong[0]) : [] }, { now: [ends.length - 1], bad: wrong.length ? range(0, wrong[0]) : [] })
        const places = [], train = []
        for (let at = ends.at(-1); at >= 0; at = before[at]) {
          places.unshift(at)
          train.unshift(wagons[at])
          if (before[at] >= 0) yield draw('back', `Write down the ${wagons[at]}. Its note leads to place ${before[at]}: the ${wagons[before[at]]} was in front.`, { at }, { good: places, now: [before[at]] }, {}, { good: [at] }, places)
        }
        yield draw(['back', 'turn'], `${train.length > 1 ? `The ${train[0]} has nobody in front. Turned around, the train is` : 'The train has one wagon:'} ${spoken(train)}.`, {}, { good: places, gone: range(0, n).filter((i) => !places.includes(i)) }, {}, {}, places)
        return train
      },
      code: {
        python: `
from bisect import bisect_left

def longest_train(wagons):
    ends, places, before = [], [], []
    for i, number in enumerate(wagons):
        k = bisect_left(ends, number)                #@ find
        ends[k:k + 1] = [number]
        places[k:k + 1] = [i]
        before.append(places[k - 1] if k else -1)    #@ link

    at = places[-1]                                  #@ last
    train = []
    while at >= 0:
        train.append(wagons[at])                     #@ back
        at = before[at]
    return train[::-1]                               #@ turn
`,
        js: `
function longestTrain(wagons) {
  const ends = [], before = [];           // places, not numbers
  wagons.forEach((number, i) => {
    let low = 0, high = ends.length;
    while (low < high) {
      const middle = (low + high) >> 1;
      if (wagons[ends[middle]] < number) low = middle + 1;   //@ find
      else high = middle;
    }
    ends[low] = i;
    before.push(low ? ends[low - 1] : -1);           //@ link
  });

  const train = [];
  let at = ends[ends.length - 1];                    //@ last
  while (at >= 0) {
    train.push(wagons[at]);                          //@ back
    at = before[at];
  }
  return train.reverse();                            //@ turn
}
`,
        java: `
class Solution {
  static int[] longestTrain(int[] wagons) {
    int n = wagons.length, size = 0;
    int[] ends = new int[n], before = new int[n];    // places, not numbers
    for (int i = 0; i < n; i++) {
      int low = 0, high = size;
      while (low < high) {
        int middle = (low + high) / 2;
        if (wagons[ends[middle]] < wagons[i]) low = middle + 1;   //@ find
        else high = middle;
      }
      ends[low] = i;
      before[i] = low > 0 ? ends[low - 1] : -1;      //@ link
      if (low == size) size++;
    }

    int[] train = new int[size];
    int at = ends[size - 1];                         //@ last
    for (int k = size - 1; k >= 0; k--) {            //@ turn
      train[k] = wagons[at];                         //@ back
      at = before[at];
    }
    return train;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> longestTrain(const vector<int>& wagons) {
  vector<int> ends, places, before;
  for (int i = 0; i < (int)wagons.size(); i++) {
    int k = lower_bound(ends.begin(), ends.end(), wagons[i]) - ends.begin();   //@ find
    if (k == (int)ends.size()) {
      ends.push_back(0);
      places.push_back(0);
    }
    ends[k] = wagons[i];
    places[k] = i;
    before.push_back(k ? places[k - 1] : -1);        //@ link
  }

  vector<int> train;
  int at = places.back();                            //@ last
  while (at >= 0) {
    train.push_back(wagons[at]);                     //@ back
    at = before[at];
  }
  reverse(train.begin(), train.end());               //@ turn
  return train;
}
`,
      },
    },
    {
      id: 'only-the-lengths',
      name: 'Only the lengths, read from the back',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'The same binary searches as before. Instead of notes there is one length for each wagon, and a single walk from the back collects the train.',
      idea: [
        'Do you need the notes at all? Write down for each wagon only how long the longest train is that ends with it. That is the position at which it goes into `ends`, plus 1.',
        'Then walk from the back to the front. You want a wagon with the greatest length, say 4, then one with length 3, then 2, then 1. Take the first one you meet each time. No comparison of numbers is needed.',
      ],
      right: 'Take two wagons with the same length. The one further back cannot have the larger number, or it could stand behind the other and its length would be greater. So on the way to the front the first wagon with length 3 has the smallest number of all that are still to come with length 3. One of those stands in front of the chosen wagon and has a smaller number, so the first one has it too.',
      use: 'When memory counts, or as the shortest way to write it down. It is also a good test of whether you know what the lengths mean.',
      views: { wagons: { type: 'grid', label: 'numbers, and the longest train that ends there' }, ends: { type: 'row', label: 'ends: smallest last number for each length', index: false } },
      *steps({ wagons }) {
        const n = wagons.length, ends = [], length = []
        const draw = (at, say, vars, top, below = {}, tone = {}) => ({ at, say, vars, wagons: { rows: [wagons, range(0, n).map((i) => length[i] ?? '')], top: range(0, n), left: ['number', 'length'], tone: marks(top, below), arrows: [] }, ends: { cells: [...ends], tone } })
        for (const [i, w] of wagons.entries()) {
          const k = ends.filter((e) => e < w).length
          ends[k] = w
          length[i] = k + 1
          yield draw(['find', 'write'], `${k === 0 ? 'No entry' : k === 1 ? 'One entry' : `${k} entries`} of \`ends\` ${k > 1 ? 'are' : 'is'} smaller than ${w}. So the longest train that ends with it has ${count(k + 1)}.`, { i, k }, { now: [i] }, { good: [i] }, { good: [k], pair: range(0, k) })
        }
        const taken = [], train = []
        let need = ends.length, skipped = []
        yield draw('start', `The greatest length is ${need}. Walk from the back and look for a wagon with length ${need}${need > 1 ? `, then for one with ${need - 1}, and so on` : ''}.`, { need }, {}, { now: range(0, n).filter((i) => length[i] === need) })
        for (let i = n - 1; i >= 0 && need; i--) {
          if (length[i] !== need) { skipped.push(i); continue }
          const passed = skipped.filter((j) => !taken.length || j < taken[0])
          taken.unshift(i)
          train.unshift(wagons[i])
          yield draw('take', `${passed.length ? `Pass the ${spoken(passed.map((j) => wagons[j]))}. ` : ''}The ${wagons[i]} has length ${need}, so it is taken.${need > 1 ? ` Next we need length ${need - 1}.` : ''}`, { need: need - 1 }, { good: taken, gone: skipped }, { good: [i] })
          need--
          skipped = [...skipped]
        }
        yield draw('turn', `All lengths from ${ends.length} down to 1 are found. ${ends.length > 1 ? 'Turned around, the' : 'The'} train is ${spoken(train)}.`, { need }, { good: taken, gone: range(0, n).filter((i) => !taken.includes(i)) }, { good: taken })
        return train
      },
      code: {
        python: `
from bisect import bisect_left

def longest_train(wagons):
    ends, length = [], []
    for number in wagons:
        k = bisect_left(ends, number)                #@ find
        ends[k:k + 1] = [number]
        length.append(k + 1)                         #@ write

    need = len(ends)                                 #@ start
    train = []
    for number, own in zip(reversed(wagons), reversed(length)):
        if own == need:
            train.append(number)                     #@ take
            need -= 1
    return train[::-1]                               #@ turn
`,
        js: `
function longestTrain(wagons) {
  const ends = [];
  const length = wagons.map((number) => {
    let low = 0, high = ends.length;
    while (low < high) {
      const middle = (low + high) >> 1;
      if (ends[middle] < number) low = middle + 1;   //@ find
      else high = middle;
    }
    ends[low] = number;
    return low + 1;                                  //@ write
  });

  const train = [];
  let need = ends.length;                            //@ start
  for (let i = wagons.length - 1; i >= 0; i--) {
    if (length[i] === need) {
      train.push(wagons[i]);                         //@ take
      need--;
    }
  }
  return train.reverse();                            //@ turn
}
`,
        java: `
class Solution {
  static int[] longestTrain(int[] wagons) {
    int n = wagons.length, size = 0;
    int[] ends = new int[n], length = new int[n];
    for (int i = 0; i < n; i++) {
      int low = 0, high = size;
      while (low < high) {
        int middle = (low + high) / 2;
        if (ends[middle] < wagons[i]) low = middle + 1;   //@ find
        else high = middle;
      }
      ends[low] = wagons[i];
      length[i] = low + 1;                           //@ write
      if (low == size) size++;
    }

    int[] train = new int[size];
    int need = size;                                 //@ start
    for (int i = n - 1; i >= 0; i--) {
      if (length[i] == need) train[--need] = wagons[i];   //@ take
    }
    return train;                                    //@ turn
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> longestTrain(const vector<int>& wagons) {
  vector<int> ends, length;
  for (int number : wagons) {
    size_t k = lower_bound(ends.begin(), ends.end(), number) - ends.begin();   //@ find
    if (k == ends.size()) ends.push_back(number);
    ends[k] = number;
    length.push_back(k + 1);                         //@ write
  }

  int need = ends.size();                            //@ start
  vector<int> train(need);
  for (int i = wagons.size() - 1; i >= 0; i--) {
    if (length[i] == need) train[--need] = wagons[i];   //@ take
  }
  return train;                                      //@ turn
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Returns the list of smallest last numbers',
      js: `
function longestTrain(wagons) {
  const ends = [];
  for (const number of wagons) {
    let low = 0, high = ends.length;
    while (low < high) { const middle = (low + high) >> 1; if (ends[middle] < number) low = middle + 1; else high = middle; }
    ends[low] = number;
  }
  return ends;
}
`,
    },
    {
      name: 'Keeps each wagon that is larger than the last one kept',
      js: `
function longestTrain(wagons) {
  const train = [];
  for (const number of wagons) if (!train.length || number > train[train.length - 1]) train.push(number);
  return train;
}
`,
    },
    {
      name: 'Walks back from the last wagon of the list',
      js: `
function longestTrain(wagons) {
  const ends = [], before = [];
  wagons.forEach((number, i) => {
    let low = 0, high = ends.length;
    while (low < high) { const middle = (low + high) >> 1; if (wagons[ends[middle]] < number) low = middle + 1; else high = middle; }
    ends[low] = i;
    before.push(low ? ends[low - 1] : -1);
  });
  const train = [];
  for (let at = wagons.length - 1; at >= 0; at = before[at]) train.push(wagons[at]);
  return train.reverse();
}
`,
    },
    {
      name: 'Forgets to turn the train around',
      js: `
function longestTrain(wagons) {
  const ends = [], length = [];
  for (const number of wagons) {
    let low = 0, high = ends.length;
    while (low < high) { const middle = (low + high) >> 1; if (ends[middle] < number) low = middle + 1; else high = middle; }
    ends[low] = number;
    length.push(low + 1);
  }
  const train = [];
  let need = ends.length;
  for (let i = wagons.length - 1; i >= 0; i--) if (length[i] === need) { train.push(wagons[i]); need--; }
  return train;
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking the helper list for the answer', text: '`ends` has the right length, but its numbers come from different trains. Here it ends as 1, 5, 8, although the 1 is the very last wagon.', wrong: 'Returns the list of smallest last numbers', shows: { wagons: [3, 5, 8, 1] } },
    { title: 'Keeping whatever is larger', text: 'A large number near the front blocks everything behind it. After the 9 nothing fits any more, although 2, 4, 7 would be three wagons.', wrong: 'Keeps each wagon that is larger than the last one kept', shows: { wagons: [9, 2, 4, 7] } },
    { title: 'Beginning the walk at the wrong wagon', text: 'The longest train does not have to end with the last wagon. Begin where the greatest length stands, that is at the last entry of `ends`.', wrong: 'Walks back from the last wagon of the list', shows: { wagons: [1, 4, 6, 2] } },
    { title: 'Returning the train backwards', text: 'The walk goes from the last wagon to the first. Turn the result around, or fill a list of the known length from its end.', wrong: 'Forgets to turn the train around', shows: { wagons: [1, 2] } },
  ],
  questions: [
    { q: 'Which of the longest trains do I get?', a: 'That depends on the way. Looking back takes the first wagon with the greatest length, the walk from the back takes the last one. All of them have the same number of wagons, and the test accepts each one.' },
    { q: 'Why not keep a whole train for each wagon?', a: 'It works, but costs far more memory. With rising numbers the trains of 20,000 wagons would hold 200 million numbers together. One note for each wagon says the same.' },
    { q: 'What if equal numbers may follow each other?', a: 'Then search for the first entry that is larger, not for the first that is not smaller. In the last way the reason changes a little: of two wagons with the same length the one further back is truly smaller, and the first one you meet is still right.' },
    { q: 'Where else do such notes help?', a: 'In every table that is filled from smaller answers: the way through a grid, the coins for an amount, the edits between two words. The table gives the best value, and a note about where each entry came from gives the choices.' },
  ],
  related: ['longest-increasing-subsequence', 'piles-in-a-game-of-patience', 'how-many-longest-rising-selections', 'longest-chain-of-divisors'],
}
