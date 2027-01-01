const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const listed = (list) => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
const shown = (answer) => listed(answer.length > 8 ? [...answer.slice(0, 7), '…'] : answer)
// What is missing in turn: a low number, a high one, a low one … of 0 to k
const zigzag = (k) => range(0, k + 1).map((i) => (i % 2 ? k - (i >> 1) : i >> 1))

export default {
  rank: 4020,
  title: 'Smallest missing number in every window',
  known: ['mex'],
  also: ['sliding window mex', 'smallest non-negative integer not in each subarray of size k', 'minimum excluded value of every window'],
  level: 'hard',
  sections: ['hashing', 'arrays'],
  parts: { 'sliding-window': 'counts-in-a-window', hashing: 'frequency-counting', arrays: 'missing-and-repeated' },
  tags: ['sliding window', 'square root blocks', 'counting', 'union-find'],
  topics: ['hash-tables', 'arrays', 'dsu'],
  about: 'A window of k places moves over a list. Name at every stop the smallest number from 0 on that is not in it.',

  task: [
    'The lockers of a swimming pool are numbered 0, 1, 2 and so on. Every visitor writes the number of his locker into the list `lockers`. To be on the safe side, a locker counts as taken as long as its number is among the last `k` entries of the list.',
    'As soon as the list has `k` entries, the cashier wants to know the smallest free locker, and again after every further entry. Return all these numbers. For n entries there are n − k + 1 of them.',
    'A number can stand in the list several times, also among the same `k` entries.',
  ],
  call: {
    name: 'freeLockers',
    takes: {
      lockers: { type: 'int[]', label: 'Locker of each visitor', min: 0, max: 1000000, least: 1, upTo: 300000, most: 10 },
      k: { type: 'int', label: 'Entries that count k', min: 1, max: 300000, most: 8 },
    },
    gives: 'int[]',
    valid: ({ lockers, k }) => (k > lockers.length ? `Entries that count k: the list has only ${lockers.length}, so k can be ${lockers.length} at most.` : undefined),
  },
  examples: [
    { in: { lockers: [0, 1, 3, 0, 2, 1, 7, 5, 2], k: 4 }, out: [2, 4, 4, 3, 0, 0], why: 'Among 0, 1, 3, 0 the first free locker is 2. Among 2, 1, 7, 5 there is no 0 any more, so the answer falls from 3 to 0 at once.' },
    { in: { lockers: [1, 2, 3, 4], k: 2 }, out: [0, 0, 0], why: 'Nobody has locker 0, so it is free all the time.' },
    { in: { lockers: [2, 0, 1, 0, 2, 1], k: 6 }, out: [3], why: 'There is one window with 0, 1 and 2 in it. The first number that is not there is 3.' },
  ],
  limits: [
    { is: '1 to 300,000 entries, k from 1 to their number', so: 'If k is half of that and the answer is large, searching from 0 each time takes 22 billion looks.', met: ({ lockers, k }) => lockers.length === 300000 && k === 150000 },
    { is: 'Locker numbers from 0 to 1,000,000', so: 'The answer is never above k, because k entries cannot take the k + 1 lockers from 0 to k.' },
  ],
  hints: [
    'Keep a count for each locker number in the window. Then it is easy to say whether a number is free. Which numbers can be the answer at all, if the window has k entries?',
    'The answer can jump up and down by a lot. Put the numbers into blocks and count how many of each block are taken. What do you learn from a block that is full?',
    'Or turn it round: take one number and ask in which windows it is missing. If you go through the numbers from 0 upwards, when is a window finished?',
  ],
  asks: {
    views: { lockers: { type: 'row', label: 'locker of each visitor' }, answer: { type: 'row', label: 'smallest free locker', index: false } },
    *steps({ lockers }) {
      const draw = (say, tone = {}, window, answer = [], fresh = []) => ({ say, lockers: { cells: lockers, tone, span: window ? { window } : {} }, answer: { cells: range(0, 6).map((i) => answer[i] ?? null), tone: { good: fresh } } })
      yield draw('Nine visitors wrote down their lockers. Only the last four entries count.')
      yield draw('First these four: 0, 1 and 3 are taken, the 0 twice. Locker 2 is the smallest free one.', { kept: [0, 1, 2, 3] }, [0, 3], [2], [0])
      yield draw('One entry further, 0, 1, 2 and 3 are all taken, so it is 4.', { kept: [1, 2, 3, 4] }, [1, 4], [2, 4], [1])
      yield draw('Now the window begins at the second 0. The 3 has dropped out and is free again.', { kept: [3, 4, 5, 6], bad: [2] }, [3, 6], [2, 4, 4, 3], [2, 3])
      yield draw('In the last two windows there is no 0. The 7 and the 5 do not matter, the answer is 0.', { kept: [5, 6, 7, 8], bad: [3] }, [5, 8], [2, 4, 4, 3, 0, 0], [4, 5])
      yield draw('Return the six numbers in this order.', {}, undefined, [2, 4, 4, 3, 0, 0], range(0, 6))
    },
  },
  hidden: [
    { name: 'One visitor with locker 0', in: { lockers: [0], k: 1 }, breaks: 'A list of counts without a place for the answer k itself. Locker 0 is taken, so the answer is 1.', catches: ['Crosses a locker out at the first exit'] },
    { name: 'The answer falls from 4 to 0', in: { lockers: [0, 1, 2, 3, 9], k: 4 }, breaks: 'Searching only upwards from the last answer. When the 0 drops out, it has to fall back to 0.', catches: ['Searches only upwards'] },
    { name: 'A copy is still there', in: { lockers: [0, 1, 0, 2], k: 3 }, breaks: 'Calling a locker free as soon as one entry of it drops out. The other 0 still counts.', catches: ['Crosses a locker out at the first exit', 'Trusts the number that has just left'] },
    { name: 'Nobody takes locker 0', in: { lockers: [3, 1, 2, 1, 3], k: 3 }, breaks: 'Counting from 1. The lockers begin at 0, and 0 is free all the time.', catches: ['Begins at locker 1'] },
    { name: 'Everybody has the same locker', in: { lockers: [1, 1, 1, 1], k: 2 }, breaks: 'Taking the number of different lockers as the answer. One is taken, but it is not locker 0.', catches: ['Counts the different lockers'] },
    { name: 'The highest number there is', in: { lockers: [1000000, 0, 1000000, 1, 0], k: 3 }, breaks: 'Making room for k numbers only and then writing to place 1,000,000.', catches: ['Counts the different lockers'] },
    { name: 'Backwards', in: { lockers: [5, 4, 3, 2, 1, 0], k: 3 }, breaks: 'A window that is one entry too wide. Only the last one holds a 0, and there the 3 is free already.', catches: ['Lets each entry go one step too late'] },
    { name: 'Largest size, by chance', size: 300000, make: 'random', breaks: 'Small slips that need many windows: the answer goes up and down thousands of times.', catches: ['Searches only upwards', 'Crosses a locker out at the first exit'] },
    { name: 'Largest size, all numbers in turn', size: 300000, make: 'worst', want: ({ lockers, k }) => Array(lockers.length - k + 1).fill(k), breaks: 'Searching from 0 for every window. Here 0 to 149,999 are always taken.', catches: ['search-from-zero'] },
    { name: 'Largest size, low and high in turn', size: 300000, make: (r, n) => { const k = (n >> 1) - 1, turn = zigzag(k); return { lockers: range(0, n).map((i) => turn[i % (k + 1)]), k } }, breaks: 'Going back to the number that left and searching on from there. Every second time that is a walk of up to 149,999 numbers.', catches: ['search-from-zero'] },
    { name: 'Largest size, one window', size: 300000, make: (r, n, gap = Math.floor((n * 299) / 300)) => ({ lockers: r.shuffle([...range(0, gap), ...range(gap + 1, n + 1)]), k: n }), want: ({ k }) => [k - 1000], breaks: 'Code that lets entries go before the window is full. The gap is near the top, at 299,000.' },
  ],
  random: (r, n = r.int(1, 9)) => {
    if (n > 10) return { lockers: r.ints(n, 0, n >> 2), k: n >> 1 }
    return { lockers: r.ints(n, 0, r.pick([2, 3, 5])), k: r.int(1, Math.min(n, 8)) }
  },
  worst: (n) => ({ lockers: Array.from({ length: n }, (_, i) => i % Math.max(1, n >> 1)), k: Math.max(1, n >> 1) }),

  approaches: [
    {
      id: 'search-from-zero',
      name: 'Count the window, search from 0',
      time: 'O(n · k)', space: 'O(k)',
      cost: 'Moving the window takes two steps. But after each move the search can pass up to k taken numbers, and that again for all n − k + 1 windows.',
      idea: [
        'Keep a count for every locker number in the window. When an entry comes in, its count goes up, when one drops out, its count goes down.',
        'For the answer begin at 0 and go up until a count is 0. Numbers above `k` need no count, they can never be the answer.',
      ],
      right: 'The counts say exactly how often each number is in the window, so a number is free when its count is 0. The search meets the numbers in rising order and stops at the first free one. It stops at `k` at the latest, because `k` entries cannot take `k + 1` numbers.',
      use: 'Quick when the answers stay small, which is often so with real data. It gets slow when many low numbers are taken all the time.',
      views: { lockers: { type: 'row', label: 'locker of each visitor' }, count: { type: 'row', label: 'count: entries for each locker number' }, answer: { type: 'row', label: 'answer', index: false } },
      *steps({ lockers, k }) {
        const count = Array(k + 1).fill(0), answer = []
        yield { at: 'begin', say: `Locker numbers up to ${k} get a count. A higher one can’t be the answer.`, vars: { k }, lockers: { cells: lockers }, count: { cells: [...count] }, answer: { cells: [] } }
        for (let i = 0; i < lockers.length; i++) {
          const came = lockers[i], gone = i >= k ? lockers[i - k] : null, first = Math.max(0, i - k + 1), says = []
          if (came <= k) count[came]++
          if (gone !== null && gone <= k) count[gone]--
          says.push(gone === null ? `${came} comes in.` : `${came} comes in, a ${gone} drops out.`)
          let free = 0
          if (i >= k - 1) { while (count[free] > 0) free++; answer.push(free); says.push(free ? `From 0 on, ${free} ${free === 1 ? 'number is' : 'numbers are'} taken. The first free one is ${free}.` : 'The very first number, 0, is free.') } else says.push('The window is not full yet.')
          yield { at: ['enter', ...(came <= k ? ['plus'] : []), ...(gone !== null ? ['leave'] : []), ...(gone !== null && gone <= k ? ['minus'] : []), ...(i >= k - 1 ? ['search'] : []), ...(free > 0 ? ['taken'] : [])], say: says.join(' '), vars: { k }, lockers: { cells: lockers, span: { window: [first, i] }, tone: { now: [i], gone: range(0, first) } }, count: { cells: [...count], at: i >= k - 1 ? { free } : {}, tone: i >= k - 1 ? { bad: range(0, free), good: [free] } : { now: came <= k ? [came] : [] } }, answer: { cells: [...answer], tone: i >= k - 1 ? { good: [answer.length - 1] } : {} } }
        }
        yield { at: 'end', say: `The answer is ${shown(answer)}.`, vars: { k }, lockers: { cells: lockers }, count: { cells: count }, answer: { cells: answer } }
        return answer
      },
      code: {
        python: `
def free_lockers(lockers, k):
    count, answer = [0] * (k + 2), []            #@ begin
    for i, came in enumerate(lockers):
        if came <= k:                            #@ enter
            count[came] += 1                     #@ plus
        if i >= k and lockers[i - k] <= k:       #@ leave
            count[lockers[i - k]] -= 1           #@ minus
        if i >= k - 1:
            free = 0                             #@ search
            while count[free] > 0:               #@ search
                free += 1                        #@ taken
            answer.append(free)                  #@ search
    return answer                                #@ end
`,
        js: `
function freeLockers(lockers, k) {
  const count = new Array(k + 2).fill(0), answer = [];           //@ begin
  for (let i = 0; i < lockers.length; i++) {
    if (lockers[i] <= k) count[lockers[i]]++;                    //@ enter plus
    if (i >= k && lockers[i - k] <= k) count[lockers[i - k]]--;  //@ leave minus
    if (i >= k - 1) {
      let free = 0;                                              //@ search
      while (count[free] > 0) free++;                            //@ search taken
      answer.push(free);                                         //@ search
    }
  }
  return answer;                                                 //@ end
}
`,
        java: `
class Solution {
  static int[] freeLockers(int[] lockers, int k) {
    int[] count = new int[k + 2];                                  //@ begin
    int[] answer = new int[lockers.length - k + 1];                //@ begin
    for (int i = 0; i < lockers.length; i++) {
      if (lockers[i] <= k) count[lockers[i]]++;                    //@ enter plus
      if (i >= k && lockers[i - k] <= k) count[lockers[i - k]]--;  //@ leave minus
      if (i >= k - 1) {
        int free = 0;                                              //@ search
        while (count[free] > 0) free++;                            //@ search taken
        answer[i - k + 1] = free;                                  //@ search
      }
    }
    return answer;                                                 //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> freeLockers(const vector<int>& lockers, int k) {
  int n = lockers.size();
  vector<int> count(k + 2, 0), answer;                           //@ begin
  for (int i = 0; i < n; i++) {
    if (lockers[i] <= k) count[lockers[i]]++;                    //@ enter plus
    if (i >= k && lockers[i - k] <= k) count[lockers[i - k]]--;  //@ leave minus
    if (i >= k - 1) {
      int free = 0;                                              //@ search
      while (count[free] > 0) free++;                            //@ search taken
      answer.push_back(free);                                    //@ search
    }
  }
  return answer;                                                 //@ end
}
`,
      },
    },
    {
      id: 'skip-full-blocks',
      name: 'Skip blocks that are full',
      time: 'O(n · √k)', space: 'O(k)',
      cost: 'There are about √k blocks with about √k numbers each. A search passes some blocks and then looks into a single one: about 780 steps instead of up to 150,000.',
      idea: [
        'Cut the numbers from 0 to `k` into blocks of equal size, about √k numbers in each. Beside the counts, keep for every block how many of its numbers are taken at the moment.',
        'A block in which all numbers are taken cannot hold the answer, and one look is enough to know that. So jump over full blocks, and search only inside the first block that is not full.',
        'An entry changes one count and at most one block, so moving the window stays cheap. In Python, `find` does both searches in a list of bytes.',
      ],
      right: 'All numbers in front of the first block that is not full are taken, so none of them is the answer. Inside that block at least one number is free, so the answer lies there, and the search from its beginning finds the smallest. The block count changes exactly when a count leaves 0 or comes back to 0.',
      use: 'When every answer is needed at once, before the next entry is known. It needs no tree and is short.',
      views: { lockers: { type: 'row', label: 'locker of each visitor' }, blocks: { type: 'grid', look: 'table', label: 'entries for each number, one row for a block' }, answer: { type: 'row', label: 'answer', index: false } },
      *steps({ lockers, k }) {
        const size = Math.ceil(Math.sqrt(k + 1)), count = Array(size * size).fill(0), taken = Array(size).fill(0), answer = []
        const cell = (v) => [Math.floor(v / size), v % size]
        const grid = (tone = {}) => ({ rows: range(0, size).map((b) => count.slice(b * size, b * size + size)), left: range(0, size).map((b) => (size > 1 ? `${b * size} to ${b * size + size - 1}` : `${b}`)), tone })
        yield { at: 'begin', say: `The numbers 0 to ${k} go into ${size === 1 ? 'one block' : `blocks of ${size}`}. Each row shows how often its numbers are in the window.`, vars: { k, size }, lockers: { cells: lockers }, blocks: grid(), answer: { cells: [] } }
        for (let i = 0; i < lockers.length; i++) {
          const came = lockers[i], gone = i >= k ? lockers[i - k] : null, first = Math.max(0, i - k + 1), says = []
          const at = ['enter']
          if (came <= k) { at.push('plus'); if (count[came]++ === 0) { taken[cell(came)[0]]++; at.push('first') } }
          if (gone !== null) at.push('leave')
          if (gone !== null && gone <= k) { at.push('minus'); if (--count[gone] === 0) { taken[cell(gone)[0]]--; at.push('last') } }
          says.push(gone === null ? `${came} comes in.` : `${came} comes in, a ${gone} drops out.`)
          let tone = { now: came <= k ? [cell(came)] : [] }
          const full = i >= k - 1
          if (full) {
            let block = 0
            while (taken[block] === size) block++
            let free = block * size
            while (count[free] > 0) free++
            answer.push(free)
            says.push(block ? `${block === 1 ? 'The first row is' : `The first ${block} rows are`} full: jump over ${block === 1 ? 'it' : 'them'}. In the next row ${free} is free.` : `The first row is not full, ${free} is free there.`)
            tone = { gone: range(0, block * size).map(cell), bad: range(block * size, free).map(cell), good: [cell(free)] }
          } else says.push('The window is not full yet.')
          yield { at: [...at, ...(full ? ['jump', 'search'] : [])], say: says.join(' '), vars: { k, size }, lockers: { cells: lockers, span: { window: [first, i] }, tone: { now: [i], gone: range(0, first) } }, blocks: grid(tone), answer: { cells: [...answer], tone: full ? { good: [answer.length - 1] } : {} } }
        }
        yield { at: 'end', say: `The answer is ${shown(answer)}.`, vars: { k }, lockers: { cells: lockers }, blocks: grid(), answer: { cells: answer } }
        return answer
      },
      code: {
        python: `
def free_lockers(lockers, k):
    size = int(k ** 0.5) + 1                     #@ begin
    count, there = [0] * size * size, bytearray(size * size)  #@ begin
    taken, full = [0] * size, bytearray(size)    #@ begin
    answer = []
    for i, came in enumerate(lockers):
        if came <= k:                            #@ enter
            count[came] += 1                     #@ plus
            if count[came] == 1:                 #@ plus
                there[came] = 1                  #@ first
                taken[came // size] += 1         #@ first
                full[came // size] = taken[came // size] == size  #@ first
        if i >= k and lockers[i - k] <= k:       #@ leave
            gone = lockers[i - k]                #@ minus
            count[gone] -= 1                     #@ minus
            if count[gone] == 0:                 #@ minus
                there[gone] = 0                  #@ last
                taken[gone // size] -= 1         #@ last
                full[gone // size] = 0           #@ last
        if i >= k - 1:
            block = full.find(0)                 #@ jump
            answer.append(there.find(0, block * size))  #@ search
    return answer                                #@ end
`,
        js: `
function freeLockers(lockers, k) {
  const size = Math.ceil(Math.sqrt(k + 1)), answer = [];           //@ begin
  const count = new Array(size * size).fill(0);                    //@ begin
  const taken = new Array(size).fill(0);                           //@ begin
  for (let i = 0; i < lockers.length; i++) {
    const came = lockers[i];                                       //@ enter
    if (came <= k && ++count[came] === 1) {                        //@ enter plus
      taken[Math.floor(came / size)]++;                            //@ first
    }
    const gone = i >= k ? lockers[i - k] : k + 1;                  //@ leave
    if (gone <= k && --count[gone] === 0) {                        //@ leave minus
      taken[Math.floor(gone / size)]--;                            //@ last
    }
    if (i >= k - 1) {
      let block = 0;                                               //@ jump
      while (taken[block] === size) block++;                       //@ jump
      let free = block * size;                                     //@ search
      while (count[free] > 0) free++;                              //@ search
      answer.push(free);                                           //@ search
    }
  }
  return answer;                                                   //@ end
}
`,
        java: `
class Solution {
  static int[] freeLockers(int[] lockers, int k) {
    int size = (int) Math.ceil(Math.sqrt(k + 1));                  //@ begin
    int[] count = new int[size * size], taken = new int[size];     //@ begin
    int[] answer = new int[lockers.length - k + 1];                //@ begin
    for (int i = 0; i < lockers.length; i++) {
      int came = lockers[i];                                       //@ enter
      if (came <= k && ++count[came] == 1) taken[came / size]++;   //@ enter plus first
      int gone = i >= k ? lockers[i - k] : k + 1;                  //@ leave
      if (gone <= k && --count[gone] == 0) taken[gone / size]--;   //@ leave minus last
      if (i >= k - 1) {
        int block = 0;                                             //@ jump
        while (taken[block] == size) block++;                      //@ jump
        int free = block * size;                                   //@ search
        while (count[free] > 0) free++;                            //@ search
        answer[i - k + 1] = free;                                  //@ search
      }
    }
    return answer;                                                 //@ end
  }
}
`,
        cpp: `
#include <cmath>
#include <vector>
using namespace std;

vector<int> freeLockers(const vector<int>& lockers, int k) {
  int n = lockers.size(), size = ceil(sqrt(k + 1.0));              //@ begin
  vector<int> count(size * size, 0), taken(size, 0), answer;       //@ begin
  for (int i = 0; i < n; i++) {
    int came = lockers[i];                                         //@ enter
    if (came <= k && ++count[came] == 1) taken[came / size]++;     //@ enter plus first
    int gone = i >= k ? lockers[i - k] : k + 1;                    //@ leave
    if (gone <= k && --count[gone] == 0) taken[gone / size]--;     //@ leave minus last
    if (i >= k - 1) {
      int block = 0;                                               //@ jump
      while (taken[block] == size) block++;                        //@ jump
      int free = block * size;                                     //@ search
      while (count[free] > 0) free++;                              //@ search
      answer.push_back(free);                                      //@ search
    }
  }
  return answer;                                                   //@ end
}
`,
      },
    },
    {
      id: 'numbers-claim-windows',
      name: 'Let each number claim its windows',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'All gaps together are at most n + k + 1, and each window is filled once. Jumping over filled windows takes log n steps on average at most, in practice one or two.',
      idea: [
        'Do not ask each window for its number. Take a number and ask in which windows it is missing. Between two entries of the same number lies a gap, and a window that fits into the gap does not hold the number.',
        'Go through the numbers from 0 to `k`. Each one writes itself into all windows in which it is missing and that are still empty. Once a window is filled, its answer is final.',
        'A later number must not walk over filled windows again and again. So each filled window points to the next one, and while following these pointers they are shortened.',
      ],
      right: 'A window gets the first number that claims it. All smaller numbers came before and did not claim it, so they are in the window. That makes the first claim the smallest missing number. And no window stays empty: `k` entries cannot hold all the numbers from 0 to `k`.',
      use: 'When the whole list is known from the start. It never lets anything leave, so it also works for windows of different lengths.',
      views: { lockers: { type: 'row', label: 'locker of each visitor' }, answer: { type: 'row', label: 'answer of the window that begins here' } },
      *steps({ lockers, k }) {
        const n = lockers.length, windows = n - k + 1, answer = Array(windows).fill(null)
        yield { at: 'begin', say: `${windows === 1 ? 'One window is' : `${windows} windows are`} empty. The numbers 0 to ${k} come one after the other, and each fills the windows in which it is missing.`, vars: { k }, lockers: { cells: lockers }, answer: { cells: [...answer] } }
        for (let v = 0; v <= k; v++) {
          const places = range(0, n).filter((i) => lockers[i] === v), ends = [-1, ...places, n], gaps = range(0, ends.length - 1).map((i) => [ends[i], ends[i + 1]]).filter(([a, b]) => b - a > k).reverse()
          const where = places.length ? `${v} stands at ${places.length === 1 ? 'place' : 'places'} ${listed(places)}` : `${v} is not in the list at all`
          if (!gaps.length) yield { at: 'number', say: `${where}. No gap has room for ${k} ${k === 1 ? 'entry' : 'entries'}, so every window holds a ${v}.`, vars: { k, v }, lockers: { cells: lockers, tone: { pair: places } }, answer: { cells: [...answer], tone: { kept: range(0, windows).filter((s) => answer[s] !== null) } } }
          for (const [g, [a, b]] of gaps.entries()) {
            const all = range(a + 1, b - k + 1), fresh = all.filter((s) => answer[s] === null), old = all.filter((s) => answer[s] !== null)
            for (const s of fresh) answer[s] = v
            yield { at: ['number', 'gap', ...(fresh.length ? ['claim'] : [])], say: `${g ? `Another gap without ${v}` : `${where}. In a gap`} ${all.length === 1 ? `fits window ${all[0]}` : `fit the windows ${all[0]} to ${all.at(-1)}`}. ${!fresh.length ? 'All filled before.' : old.length ? `Still empty ${fresh.length === 1 ? 'is' : 'are'} ${listed(fresh)}: write ${v}.` : `Write ${v} there.`}`, vars: { k, v }, lockers: { cells: lockers, span: { gap: [a + 1, b - 1] }, tone: { pair: places } }, answer: { cells: [...answer], tone: { good: fresh, kept: range(0, windows).filter((s) => answer[s] !== null && !fresh.includes(s)) } } }
          }
        }
        yield { at: 'end', say: `Every window has its number: ${shown(answer)}.`, vars: { k }, lockers: { cells: lockers }, answer: { cells: [...answer] } }
        return answer
      },
      code: {
        python: `
def free_lockers(lockers, k):
    n, windows = len(lockers), len(lockers) - k + 1  #@ begin
    last, before = [-1] * (k + 1), [-1] * n      #@ begin
    for i, v in enumerate(lockers):              #@ begin
        if v <= k:                               #@ begin
            before[i], last[v] = last[v], i      #@ begin
    answer, jump = [0] * windows, list(range(windows + 1))  #@ begin

    def first_empty(s):
        while jump[s] != s:
            jump[s] = jump[jump[s]]
            s = jump[s]
        return s

    for v in range(k + 1):                       #@ number
        right, left = n, last[v]                 #@ number
        while True:
            if right - left > k:
                s = first_empty(left + 1)        #@ gap
                while s <= right - k:            #@ gap
                    answer[s] = v                #@ claim
                    jump[s] = s + 1              #@ claim
                    s = first_empty(s)           #@ claim
            if left < 0:
                break
            right, left = left, before[left]
    return answer                                #@ end
`,
        js: `
function freeLockers(lockers, k) {
  const n = lockers.length, windows = n - k + 1;                 //@ begin
  const last = new Array(k + 1).fill(-1), before = new Array(n).fill(-1);  //@ begin
  for (let i = 0; i < n; i++) {                                  //@ begin
    const v = lockers[i];                                        //@ begin
    if (v <= k) { before[i] = last[v]; last[v] = i; }            //@ begin
  }
  const answer = new Array(windows).fill(0), jump = [];          //@ begin
  for (let s = 0; s <= windows; s++) jump.push(s);               //@ begin
  for (let v = 0; v <= k; v++) {                                 //@ number
    let right = n, left = last[v];                               //@ number
    for (;;) {
      if (right - left > k) {
        let s = firstEmpty(jump, left + 1);                      //@ gap
        while (s <= right - k) {                                 //@ gap
          answer[s] = v;                                         //@ claim
          jump[s] = s + 1;                                       //@ claim
          s = firstEmpty(jump, s);                               //@ claim
        }
      }
      if (left < 0) break;
      right = left;
      left = before[left];
    }
  }
  return answer;                                                 //@ end
}

function firstEmpty(jump, s) {
  while (jump[s] !== s) {
    jump[s] = jump[jump[s]];
    s = jump[s];
  }
  return s;
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int[] freeLockers(int[] lockers, int k) {
    int n = lockers.length, windows = n - k + 1;                 //@ begin
    int[] last = new int[k + 1], before = new int[n];            //@ begin
    Arrays.fill(last, -1);                                       //@ begin
    for (int i = 0; i < n; i++) {                                //@ begin
      int v = lockers[i];                                        //@ begin
      if (v <= k) { before[i] = last[v]; last[v] = i; }          //@ begin
    }
    int[] answer = new int[windows], jump = new int[windows + 1];  //@ begin
    for (int s = 0; s <= windows; s++) jump[s] = s;              //@ begin
    for (int v = 0; v <= k; v++) {                               //@ number
      int right = n, left = last[v];                             //@ number
      while (true) {
        if (right - left > k) {
          int s = firstEmpty(jump, left + 1);                    //@ gap
          while (s <= right - k) {                               //@ gap
            answer[s] = v;                                       //@ claim
            jump[s] = s + 1;                                     //@ claim
            s = firstEmpty(jump, s);                             //@ claim
          }
        }
        if (left < 0) break;
        right = left;
        left = before[left];
      }
    }
    return answer;                                               //@ end
  }

  static int firstEmpty(int[] jump, int s) {
    while (jump[s] != s) {
      jump[s] = jump[jump[s]];
      s = jump[s];
    }
    return s;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int firstEmpty(vector<int>& jump, int s) {
  while (jump[s] != s) {
    jump[s] = jump[jump[s]];
    s = jump[s];
  }
  return s;
}

vector<int> freeLockers(const vector<int>& lockers, int k) {
  int n = lockers.size(), windows = n - k + 1;                   //@ begin
  vector<int> last(k + 1, -1), before(n, -1);                    //@ begin
  for (int i = 0; i < n; i++) {                                  //@ begin
    int v = lockers[i];                                          //@ begin
    if (v <= k) { before[i] = last[v]; last[v] = i; }            //@ begin
  }
  vector<int> answer(windows, 0), jump(windows + 1);             //@ begin
  for (int s = 0; s <= windows; s++) jump[s] = s;                //@ begin
  for (int v = 0; v <= k; v++) {                                 //@ number
    int right = n, left = last[v];                               //@ number
    while (true) {
      if (right - left > k) {
        int s = firstEmpty(jump, left + 1);                      //@ gap
        while (s <= right - k) {                                 //@ gap
          answer[s] = v;                                         //@ claim
          jump[s] = s + 1;                                       //@ claim
          s = firstEmpty(jump, s);                               //@ claim
        }
      }
      if (left < 0) break;
      right = left;
      left = before[left];
    }
  }
  return answer;                                                 //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Searches only upwards',
      js: `
function freeLockers(lockers, k) {
  const count = new Map(), answer = [];
  let free = 0;
  for (let i = 0; i < lockers.length; i++) {
    count.set(lockers[i], (count.get(lockers[i]) ?? 0) + 1);
    if (i >= k) count.set(lockers[i - k], count.get(lockers[i - k]) - 1);
    if (i < k - 1) continue;
    while (count.get(free) > 0) free++;
    answer.push(free);
  }
  return answer;
}
`,
    },
    {
      name: 'Crosses a locker out at the first exit',
      js: `
function freeLockers(lockers, k) {
  const taken = new Set(), answer = [];
  for (let i = 0; i < lockers.length; i++) {
    taken.add(lockers[i]);
    if (i >= k) taken.delete(lockers[i - k]);
    if (i < k - 1) continue;
    let free = 0;
    while (free < k && taken.has(free)) free++;
    answer.push(k === 1 ? 0 : free);
  }
  return answer;
}
`,
    },
    {
      name: 'Trusts the number that has just left',
      js: `
function freeLockers(lockers, k) {
  const count = new Map(), answer = [];
  let free = 0;
  for (let i = 0; i < lockers.length; i++) {
    count.set(lockers[i], (count.get(lockers[i]) ?? 0) + 1);
    if (i >= k) count.set(lockers[i - k], count.get(lockers[i - k]) - 1);
    if (i < k - 1) continue;
    while (count.get(free) > 0) free++;
    if (i >= k && lockers[i - k] < free) free = lockers[i - k];
    answer.push(free);
  }
  return answer;
}
`,
    },
    {
      name: 'Begins at locker 1',
      js: `
function freeLockers(lockers, k) {
  const answer = [];
  for (let start = 0; start + k <= lockers.length; start++) {
    const taken = new Set(lockers.slice(start, start + k));
    let free = 1;
    while (taken.has(free)) free++;
    answer.push(free);
  }
  return answer;
}
`,
    },
    {
      name: 'Counts the different lockers',
      js: `
function freeLockers(lockers, k) {
  const count = new Map(), answer = [];
  for (let i = 0; i < lockers.length; i++) {
    count.set(lockers[i], (count.get(lockers[i]) ?? 0) + 1);
    if (i >= k) {
      const left = count.get(lockers[i - k]) - 1;
      if (left) count.set(lockers[i - k], left);
      else count.delete(lockers[i - k]);
    }
    if (i >= k - 1) answer.push(count.size);
  }
  return answer;
}
`,
    },
    {
      name: 'Lets each entry go one step too late',
      js: `
function freeLockers(lockers, k) {
  const answer = [];
  for (let end = k - 1; end < lockers.length; end++) {
    const taken = new Set(lockers.slice(Math.max(0, end - k), end + 1));
    let free = 0;
    while (taken.has(free)) free++;
    answer.push(free);
  }
  return answer;
}
`,
    },
  ],
  mistakes: [
    { title: 'Going only upwards from the last answer', text: 'A new entry can push the answer up, and there the search may go on from the old one. But an entry that drops out can open a much smaller number. In 0, 1, 2, 3, 9 with `k` = 4 the answer falls from 4 to 0.', wrong: 'Searches only upwards', shows: { lockers: [0, 1, 2, 3, 9], k: 4 } },
    { title: 'A set instead of counts', text: 'A set forgets a number as soon as it is taken out once. In 0, 1, 0, 2 the first 0 drops out while the second one still counts, and locker 0 would be given away twice.', wrong: 'Crosses a locker out at the first exit', shows: { lockers: [0, 1, 0, 2], k: 3 } },
    { title: 'Falling back to what has just left', text: 'The answer can fall to the number that dropped out, but only if it was the last one of its kind. Look at its count first. And even then, searching on from there can take `k` steps every time.', wrong: 'Trusts the number that has just left', shows: { lockers: [0, 1, 0, 2], k: 3 } },
    { title: 'Counting instead of looking', text: 'How many different lockers are taken says something only when they are 0, 1, 2 without a gap. For 1, 1, 1, 1 it is one locker, and still 0 is free.', wrong: 'Counts the different lockers', shows: { lockers: [1, 1, 1, 1], k: 2 } },
  ],
  questions: [
    { q: 'Why can the answer never be larger than k?', a: 'The numbers from 0 to k are k + 1 numbers, and the window has only k entries. So at least one of them is missing. Everything above k can be ignored when it comes in and when it goes out.' },
    { q: 'What does mex mean?', a: 'It is short for “minimum excluded value”: the smallest whole number from 0 on that does not occur in a collection. It is known from the theory of games, where it gives each position its number.' },
    { q: 'Can a tree do it as well?', a: 'Yes. Store for each number the place of its last entry, and in a tree over the numbers the smallest place of each part. The answer is the first number whose last place lies before the window. That takes O(log k) for each step, and nothing ever has to leave.' },
    { q: 'How large should the blocks be?', a: 'A search passes at most all blocks and then one block from inside. With b numbers in a block that is k / b + b steps, and this is smallest when b is about the square root of k.' },
  ],
  related: ['smallest-missing-positive-number', 'smallest-missing-number-in-a-range', 'different-values-in-every-window', 'most-frequent-value-in-every-window', 'largest-value-in-every-window'],
}
