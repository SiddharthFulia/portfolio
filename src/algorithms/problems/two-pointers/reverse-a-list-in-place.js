const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const count = (n, one, many) => `${n} ${n === 1 ? one : many}`

export default {
  rank: 195,
  title: 'Reverse a list in place',
  also: ['reverse array', 'reverse string', 'turn a list around'],
  level: 'easy',
  sections: ['arrays'],
  tags: ['two pointers'],
  topics: ['arrays'],
  about: 'Turn the order of a list around inside the list itself, so that no second list is needed.',

  task: [
    'A toy train stands on a short track. The list `wagons` holds the numbers of its wagons from left to right. The whole train has to stand the other way round: the last wagon first, the first one last.',
    'Change the list itself and return it. There is no second track, so the best way gets along without another list. The tests look at the order only, so be your own judge there.',
  ],
  call: {
    name: 'turnAround',
    takes: { wagons: { type: 'int[]', label: 'Wagons', min: 0, max: 1000000, least: 0, upTo: 100000, most: 10 } },
    gives: 'int[]',
  },
  examples: [
    { in: { wagons: [5, 9, 2, 7, 1, 4] }, out: [4, 1, 7, 2, 9, 5], why: 'The 4 came last and is first now, the 5 went from the front to the back. Nothing is sorted here.' },
    { in: { wagons: [3, 8, 6] }, out: [6, 8, 3], why: 'With an odd number of wagons the one in the middle keeps its place.' },
    { in: { wagons: [2, 2, 7, 7] }, out: [7, 7, 2, 2], why: 'Equal numbers are no exception. Each place gets what stood at the same distance from the other end.' },
    { in: { wagons: [11] }, out: [11], why: 'One wagon alone looks the same from both sides.' },
  ],
  limits: [
    { is: '0 to 100,000 wagons', so: 'If all wagons move for each one that is put in front, that is 5 billion moves. Each wagon should move once.' },
    { is: 'Each number between 0 and 1,000,000', so: 'The numbers are only names. They are moved, never compared.' },
  ],
  hints: [
    'Which wagon has to stand at place 0 in the end? And where does the one go that stands there now?',
    'The first and the last exchange their places, and with that both are done for good. What is left is the same task on a shorter list.',
    'Use two places that walk towards each other. Think about when they have to stop, for an even and for an odd number of wagons.',
  ],
  asks: {
    views: { wagons: { type: 'row', label: 'wagons' } },
    *steps({ wagons }) {
      const draw = (say, cells, tone = {}) => ({ say, wagons: { cells, tone } })
      const turned = [...wagons].reverse()
      yield draw('A train of six wagons. Only the order in which they stand matters, not how large the numbers are.', wagons)
      yield draw('The 4 has to come to the front, the 5 to the back, and everything between them has to turn around too.', wagons, { pair: [0, 5] })
      yield draw('Moving the 4 to the front alone would not do. The others would still run from left to right.', [4, 5, 9, 2, 7, 1], { good: [0], bad: range(1, 6) })
      yield draw('This is right: 4, 1, 7, 2, 9, 5. Return the same list with its new order.', turned, { good: range(0, 6) })
    },
  },
  cases: [
    { name: 'No wagon', in: { wagons: [] } },
    { name: 'Two wagons', in: { wagons: [1, 2] } },
    { name: 'Reads the same from both ends', in: { wagons: [4, 7, 7, 4] } },
    { name: 'In rising order', in: { wagons: [1, 2, 3, 4, 5] } },
    { name: 'In falling order', in: { wagons: [9, 6, 3, 1] } },
    { name: 'Only the middle pair differs', in: { wagons: [3, 1, 2, 3] } },
    { name: 'Smallest and largest number', in: { wagons: [0, 1000000, 0] } },
    { name: 'Zero at the front', in: { wagons: [0, 0, 5] } },
  ],
  large: [1000, 100000],
  random: (r, n = r.int(0, 10)) => ({ wagons: r.ints(n, 0, n > 10 ? 1000000 : 30) }),
  worst: (n) => ({ wagons: range(0, n) }),

  approaches: [
    {
      id: 'last-to-the-front',
      name: 'Bring the last one forward, again and again',
      time: 'O(n²)', space: 'O(1)',
      cost: 'The first round moves all other wagons by one place, the next one fewer, and so on: n · (n − 1) / 2 moves. One wagon is held aside at a time.',
      idea: ['Take the last wagon off. Push all wagons that are not in their final place one step to the right, and put it into the gap.', 'Do the same with the wagon that is last now, but let it stop behind the one that was brought before. After n rounds the train is turned.'],
      right: 'The wagons come off the end in the order last, last but one, and so on. Each is placed directly behind the one before it, so the front part grows in exactly the reversed order. Pushing the others does not change the order among them, so the right one is at the end in every round.',
      use: 'It is what happens when you delete at the end of a list and insert at place 0, then 1, then 2 and so on. Good to recognise, not to use.',
      views: { wagons: { type: 'row', label: 'wagons' } },
      *steps({ wagons }) {
        const n = wagons.length
        for (let i = 0; i < n; i++) {
          const last = wagons[n - 1], pushed = n - 1 - i
          yield { at: 'take', say: `Take off the last wagon, the ${last}. It belongs at place ${i}.`, vars: { i, last }, wagons: { cells: wagons, at: { i }, tone: { good: range(0, i), now: [n - 1] } } }
          for (let j = n - 1; j > i; j--) wagons[j] = wagons[j - 1]
          wagons[i] = last
          yield { at: pushed ? ['push', 'move'] : 'push', say: pushed ? `${pushed === 1 ? `The wagon at place ${i} moves` : `The ${pushed} wagons from place ${i} on move`} one step to the right, and the ${last} goes into the gap.` : `It stands there already, so nothing has to move.`, vars: { i, last }, wagons: { cells: wagons, at: { i }, tone: { good: range(0, i + 1), pair: range(i + 1, n) } } }
        }
        yield { at: 'end', say: n ? 'Every wagon was the last one once. The train is turned.' : 'There is no wagon, so there is nothing to turn.', vars: {}, wagons: { cells: wagons, tone: { good: range(0, n) } } }
        return wagons
      },
      code: {
        python: `
def turn_around(wagons):
    n = len(wagons)
    for i in range(n):
        last = wagons[n - 1]                 #@ take
        for j in range(n - 1, i, -1):        #@ push
            wagons[j] = wagons[j - 1]        #@ move
        wagons[i] = last                     #@ push
    return wagons                            #@ end
`,
        js: `
function turnAround(wagons) {
  const n = wagons.length;
  for (let i = 0; i < n; i++) {
    const last = wagons[n - 1];              //@ take
    for (let j = n - 1; j > i; j--) {        //@ push
      wagons[j] = wagons[j - 1];             //@ move
    }
    wagons[i] = last;                        //@ push
  }
  return wagons;                             //@ end
}
`,
        java: `
class Solution {
  static int[] turnAround(int[] wagons) {
    int n = wagons.length;
    for (int i = 0; i < n; i++) {
      int last = wagons[n - 1];              //@ take
      for (int j = n - 1; j > i; j--) {      //@ push
        wagons[j] = wagons[j - 1];           //@ move
      }
      wagons[i] = last;                      //@ push
    }
    return wagons;                           //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int>& turnAround(vector<int>& wagons) {
  int n = wagons.size();
  for (int i = 0; i < n; i++) {
    int last = wagons[n - 1];                //@ take
    for (int j = n - 1; j > i; j--) {        //@ push
      wagons[j] = wagons[j - 1];             //@ move
    }
    wagons[i] = last;                        //@ push
  }
  return wagons;                             //@ end
}
`,
      },
    },
    {
      id: 'second-list',
      name: 'Write it backwards into a second list',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each number is read once and written twice, into the second list and back. The second list is as long as the first.',
      idea: ['Read the list from the last place to the first and add each number to a new list. That one is turned from the start.', 'Then copy it back over the old list, because the list itself is to be changed.'],
      right: 'The number that is read first comes from the last place and gets place 0, the next one gets place 1, and so on. So the number at place i ends up at place n − 1 − i, and that is what turning around means. The old list is only written to after it was read to the end, so nothing is lost.',
      use: 'When the old order is still needed: leave out the copying back, return the second list, and you have both. Most languages offer this as one short call.',
      views: { wagons: { type: 'row', label: 'wagons' }, turned: { type: 'row', label: 'turned: the second list' } },
      *steps({ wagons }) {
        const n = wagons.length, turned = []
        yield { at: 'begin', say: 'Read from the back, the train is turned already. So lay an empty list beside it and write the wagons down in that order.', vars: {}, wagons: { cells: wagons }, turned: { cells: turned } }
        for (let i = n - 1; i >= 0; i--) {
          turned.push(wagons[i])
          yield { at: 'read', say: `Read the ${wagons[i]} at place ${i} and write it to place ${turned.length - 1} of the second list.`, vars: { i }, wagons: { cells: wagons, at: { i }, tone: { gone: range(i + 1, n), now: [i] } }, turned: { cells: turned, tone: { good: [turned.length - 1] } } }
        }
        for (let i = 0; i < n; i++) wagons[i] = turned[i]
        yield { at: 'back', say: n ? 'The second list is right. Copy it back, so that the train itself is turned.' : 'Nothing was read, so nothing is copied.', vars: {}, wagons: { cells: wagons, tone: { good: range(0, n) } }, turned: { cells: turned } }
        return wagons
      },
      code: {
        python: `
def turn_around(wagons):
    turned = []                              #@ begin
    for i in range(len(wagons) - 1, -1, -1):
        turned.append(wagons[i])             #@ read
    for i in range(len(wagons)):             #@ back
        wagons[i] = turned[i]                #@ back
    return wagons
`,
        js: `
function turnAround(wagons) {
  const turned = [];                         //@ begin
  for (let i = wagons.length - 1; i >= 0; i--) {
    turned.push(wagons[i]);                  //@ read
  }
  for (let i = 0; i < wagons.length; i++) {  //@ back
    wagons[i] = turned[i];                   //@ back
  }
  return wagons;
}
`,
        java: `
class Solution {
  static int[] turnAround(int[] wagons) {
    int n = wagons.length;
    int[] turned = new int[n];               //@ begin
    for (int i = n - 1; i >= 0; i--) {
      turned[n - 1 - i] = wagons[i];         //@ read
    }
    for (int i = 0; i < n; i++) {            //@ back
      wagons[i] = turned[i];                 //@ back
    }
    return wagons;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int>& turnAround(vector<int>& wagons) {
  vector<int> turned;                        //@ begin
  for (int i = (int)wagons.size() - 1; i >= 0; i--) {
    turned.push_back(wagons[i]);             //@ read
  }
  for (size_t i = 0; i < wagons.size(); i++) {  //@ back
    wagons[i] = turned[i];                   //@ back
  }
  return wagons;
}
`,
      },
    },
    {
      id: 'swap-the-ends',
      name: 'Swap both ends and move inwards',
      time: 'O(n)', space: 'O(1)',
      cost: 'There are n / 2 swaps, rounded down, and every wagon is touched at most once. One number is held aside during a swap.',
      idea: ['The first and the last wagon have to change places. Do that, and both are where they belong.', 'Then go one place inwards from both ends and swap again. Stop as soon as the two places meet or have passed each other. A wagon in the middle stays where it is.'],
      right: 'The wagon at place i belongs at place n − 1 − i, and the one there belongs at place i. So one swap puts two wagons right, and no other wagon is concerned. After each step all places outside `lo` and `hi` are finished. When nothing is left between them, the whole train is.',
      use: 'Always, when the old order is not needed any more. It is also a building block: turning parts of a list around shifts it or changes the order of words.',
      views: { wagons: { type: 'row', label: 'wagons' } },
      *steps({ wagons }) {
        const n = wagons.length, done = (lo, hi) => [...range(0, lo), ...range(hi + 1, n)]
        let lo = 0, hi = n - 1
        yield { at: 'begin', say: n ? 'The first wagon belongs at the end and the last one in front, so they can trade places. Put lo on the first and hi on the last.' : 'The train is empty. hi stands in front of lo from the start, so nothing is swapped.', vars: { lo, hi }, wagons: { cells: wagons, at: n ? { lo, hi } : {} } }
        while (lo < hi) {
          const a = wagons[lo], b = wagons[hi]
          wagons[lo] = b
          wagons[hi] = a
          const left = hi - lo - 1
          yield { at: 'swap', say: `Swap the ${a} at place ${lo} and the ${b} at place ${hi}. Both are in their final place now${left ? `, ${count(left, 'wagon is', 'wagons are')} left between them` : ''}.`, vars: { lo, hi }, wagons: { cells: wagons, at: { lo, hi }, tone: { kept: done(lo, hi), good: [lo, hi] } } }
          lo++
          hi--
          if (lo < hi) yield { at: 'move', say: `Go one place inwards on both sides, to the ${wagons[lo]} and the ${wagons[hi]}.`, vars: { lo, hi }, wagons: { cells: wagons, at: { lo, hi }, tone: { kept: done(lo, hi), now: [lo, hi] } } }
        }
        yield { at: 'end', say: lo === hi ? `lo and hi meet at the ${wagons[lo]}. It is the middle and may stay. The train is turned.` : 'lo and hi have passed each other, so nothing is left to swap. The train is turned.', vars: { lo, hi }, wagons: { cells: wagons, tone: { good: range(0, n) } } }
        return wagons
      },
      code: {
        python: `
def turn_around(wagons):
    lo, hi = 0, len(wagons) - 1                          #@ begin
    while lo < hi:
        wagons[lo], wagons[hi] = wagons[hi], wagons[lo]  #@ swap
        lo += 1                                          #@ move
        hi -= 1                                          #@ move
    return wagons                                        #@ end
`,
        js: `
function turnAround(wagons) {
  let lo = 0, hi = wagons.length - 1;        //@ begin
  while (lo < hi) {
    const held = wagons[lo];                 //@ swap
    wagons[lo] = wagons[hi];                 //@ swap
    wagons[hi] = held;                       //@ swap
    lo++;                                    //@ move
    hi--;                                    //@ move
  }
  return wagons;                             //@ end
}
`,
        java: `
class Solution {
  static int[] turnAround(int[] wagons) {
    int lo = 0, hi = wagons.length - 1;      //@ begin
    while (lo < hi) {
      int held = wagons[lo];                 //@ swap
      wagons[lo] = wagons[hi];               //@ swap
      wagons[hi] = held;                     //@ swap
      lo++;                                  //@ move
      hi--;                                  //@ move
    }
    return wagons;                           //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int>& turnAround(vector<int>& wagons) {
  int lo = 0, hi = (int)wagons.size() - 1;   //@ begin
  while (lo < hi) {
    int held = wagons[lo];                   //@ swap
    wagons[lo] = wagons[hi];                 //@ swap
    wagons[hi] = held;                       //@ swap
    lo++;                                    //@ move
    hi--;                                    //@ move
  }
  return wagons;                             //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Swaps all the way through, so every pair is swapped twice',
      js: `
function turnAround(wagons) {
  const n = wagons.length;
  for (let i = 0; i < n; i++) {
    const held = wagons[i];
    wagons[i] = wagons[n - 1 - i];
    wagons[n - 1 - i] = held;
  }
  return wagons;
}
`,
    },
    {
      name: 'Overwrites a number before it was saved',
      js: `
function turnAround(wagons) {
  for (let lo = 0, hi = wagons.length - 1; lo < hi; lo++, hi--) {
    wagons[lo] = wagons[hi];
    wagons[hi] = wagons[lo];
  }
  return wagons;
}
`,
    },
    {
      name: 'Stops while two wagons are still left in the middle',
      js: `
function turnAround(wagons) {
  for (let lo = 0, hi = wagons.length - 1; lo < hi - 1; lo++, hi--) {
    const held = wagons[lo];
    wagons[lo] = wagons[hi];
    wagons[hi] = held;
  }
  return wagons;
}
`,
    },
    {
      name: 'Sorts from large to small',
      js: `
function turnAround(wagons) {
  return wagons.sort((a, b) => b - a);
}
`,
    },
  ],
  mistakes: [
    { title: 'Swapping everything twice', text: 'If the loop runs over all places, the second half swaps every pair back. The list comes out as it went in. Go to the middle only, or let two places run until they meet.', wrong: 'Swaps all the way through, so every pair is swapped twice', shows: { wagons: [1, 2, 3] } },
    { title: 'Losing a number in the swap', text: 'After `wagons[lo] = wagons[hi]` the old number at `lo` is gone. Hold it aside first, or swap both in one line where the language can do that.', wrong: 'Overwrites a number before it was saved', shows: { wagons: [6, 2] } },
    { title: 'Leaving the middle pair', text: 'With an even number of wagons the last swap is between neighbours. The loop has to go on as long as `lo < hi`, also when nothing lies between them.', wrong: 'Stops while two wagons are still left in the middle', shows: { wagons: [5, 6, 7, 8] } },
    { title: 'Mixing up reversed and sorted', text: 'The sizes of the numbers play no part. On a rising list sorting from large to small gives the same result, so a test with 1, 2, 3 alone does not notice it.', wrong: 'Sorts from large to small', shows: { wagons: [3, 9, 4] } },
  ],
  questions: [
    { q: 'What does “in place” mean?', a: 'The result stands in the same list, and besides it only a fixed number of variables is used, however long the list is. A second list of the same length would double the memory.' },
    { q: 'How do I reverse a string?', a: 'In the same way, if the letters can be changed. In Python, JavaScript and Java a string cannot be changed, so it is turned into a list of letters first and joined again afterwards. In C++ it works directly.' },
    { q: 'Why does the loop run only to the middle?', a: 'One swap finishes two places. After n / 2 swaps, rounded down, all places are finished. With an odd number the one in the middle is its own partner.' },
    { q: 'What is it good for?', a: 'For example to shift a list by k places to the left: reverse the first k, reverse the rest, then reverse everything. The same trick turns the order of words in a sentence around while each word stays readable.' },
    { q: 'Does it work for a linked list too?', a: 'Not like this, because there is no way to step back from the end. There you walk through once and turn the arrow of each node around.' },
  ],
  related: ['rotate-a-list-by-k', 'reverse-a-linked-list', 'is-a-sentence-a-palindrome', 'move-zeros-to-the-end'],
}
