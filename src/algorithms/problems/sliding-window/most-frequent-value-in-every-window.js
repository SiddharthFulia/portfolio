const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const times = (n) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`)
const listed = (list) => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
const shown = (answer) => listed(answer.length > 8 ? [...answer.slice(0, 7), '…'] : answer)

export default {
  rank: 4016,
  title: 'Most frequent value in every window',
  also: ['highest frequency in each subarray of size k', 'sliding window mode count', 'maximum frequency sliding window'],
  level: 'medium',
  sections: ['hashing'],
  parts: { 'sliding-window': 'counts-in-a-window', hashing: 'frequency-counting' },
  tags: ['sliding window', 'hash map', 'counting'],
  topics: ['hash-tables', 'arrays'],
  about: 'A window of k places moves over a list. Say at every stop how often the value that occurs most is in it.',

  task: [
    'A drinks machine writes down the number of the drink at each sale. That gives the list `sales`, in the order in which people came.',
    'Look at every stretch of `k` sales in a row and find the drink that was bought most in it. Return how many times that was, for each stretch from left to right. Which drink it was is not asked for, so it does not matter when several are level.',
    'For n sales the answer has n − k + 1 numbers.',
  ],
  call: {
    name: 'topCounts',
    takes: {
      sales: { type: 'int[]', label: 'Drink of each sale', min: 0, max: 1000000000, least: 1, upTo: 200000, most: 10 },
      k: { type: 'int', label: 'Sales in the window k', min: 1, max: 200000, most: 10 },
    },
    gives: 'int[]',
    valid: ({ sales, k }) => (k > sales.length ? `Sales in the window k: the list has only ${sales.length} ${sales.length === 1 ? 'sale' : 'sales'}, so k can be ${sales.length} at most.` : undefined),
  },
  examples: [
    { in: { sales: [2, 5, 2, 2, 5, 5, 1], k: 4 }, out: [3, 2, 2, 2], why: 'In 2, 5, 2, 2 the drink 2 was bought three times. After that it is twice each time, at the end for the 5 in 2, 5, 5, 1.' },
    { in: { sales: [6, 6, 3], k: 1 }, out: [1, 1, 1], why: 'With one sale in the window, its drink was bought once.' },
    { in: { sales: [1, 4, 4, 1, 4], k: 5 }, out: [3], why: 'One window covers all sales. The three sales of 4 need not stand side by side.' },
  ],
  limits: [
    { is: '1 to 200,000 sales, k from 1 to their number', so: 'With k at half of the list there are 100,001 windows with 100,000 sales each, 10 billion looks in all.', met: ({ sales, k }) => sales.length === 200000 && k === 100000 },
    { is: 'Drink numbers from 0 to 1,000,000,000', so: 'A list with a place for every possible number would be far too long. Count in a map.' },
  ],
  hints: [
    'From one window to the next, one sale leaves and one comes in. By how much can the highest count change because of that?',
    'The highest count falls only when the drink that leaves was the last one that had it. How can you know this without asking all drinks?',
    'Keep a second list beside the counts: how many drinks have been bought exactly once in the window, exactly twice, and so on.',
  ],
  asks: {
    views: { sales: { type: 'row', label: 'drink of each sale' }, answer: { type: 'row', label: 'most sales of one drink', index: false } },
    *steps({ sales }) {
      const draw = (say, tone = {}, window, answer = [], fresh = []) => ({ say, sales: { cells: sales, tone, span: window ? { window } : {} }, answer: { cells: range(0, 4).map((i) => answer[i] ?? null), tone: { good: fresh } } })
      yield draw('Seven sales, each with the number of its drink. The window is four sales wide.')
      yield draw('In the first four the drink 2 was bought three times, more than any other.', { good: [0, 2, 3] }, [0, 3], [3], [0])
      yield draw('One sale further, 2 and 5 were bought twice each. That is no problem: only the number 2 counts.', { good: [2, 3], pair: [1, 4], gone: [0] }, [1, 4], [3, 2], [1])
      yield draw('The first 2 does not count here any more. It lies outside the window.', { bad: [0], good: [2, 3], pair: [4, 5] }, [2, 5], [3, 2, 2], [2])
      yield draw('The last window holds 2, 5, 5, 1. Here the 5 leads, with two sales.', { good: [4, 5], gone: [0, 1, 2] }, [3, 6], [3, 2, 2, 2], [3])
      yield draw('Return the four numbers in this order.', {}, undefined, [3, 2, 2, 2], [0, 1, 2, 3])
    },
  },
  hidden: [
    { name: 'A single sale', in: { sales: [7], k: 1 }, breaks: 'Returning which drink it was. Asked for is how often it was bought, and that is once.', catches: ['Returns the drink, not its count'] },
    { name: 'One sale in the window', in: { sales: [4, 4, 9, 4], k: 1 }, breaks: 'A window that is one sale too wide. The two 4s side by side would then give a 2.', catches: ['Lets each sale leave one step too late', 'Returns the drink, not its count'] },
    { name: 'The leader leaves', in: { sales: [3, 3, 8, 1], k: 2 }, breaks: 'A highest count that can only rise. The 3 was bought twice at first, later no drink is.', catches: ['Never lets the highest count fall'] },
    { name: 'Two drinks level', in: { sales: [6, 6, 8, 8, 1], k: 4 }, breaks: 'Lowering the highest count as soon as the leading drink loses a sale. The 8 still has two.', catches: ['Lowers the count although another drink has it'] },
    { name: 'The new sale is a rare drink', in: { sales: [5, 5, 5, 2], k: 4 }, breaks: 'Looking only at the drink that has just come in. The 2 was bought once, the 5 three times.', catches: ['Looks only at the newest drink'] },
    { name: 'Never the same twice in a row', in: { sales: [2, 9, 2, 9, 2, 9], k: 5 }, breaks: 'Counting only sales of a drink that follow each other. Here none do, and still the 2 comes three times.', catches: ['Counts only equal neighbours'] },
    { name: 'Smallest and largest number', in: { sales: [0, 1000000000, 0, 999999999, 1000000000, 1000000000], k: 3 }, breaks: 'A list with one place for every drink number. A map only keeps the drinks that occur.', catches: ['Counts only equal neighbours'] },
    { name: 'Two thousand sales', size: 2000, make: (r, n) => ({ sales: r.ints(n, 1, 12), k: n / 2 }), breaks: 'Any slip in the counts that only shows after many windows. The lead changes between a dozen drinks.', catches: ['Never lets the highest count fall', 'Lowers the count although another drink has it'] },
    { name: 'Largest size, one window for all', size: 200000, make: (r, n) => ({ sales: r.ints(n, 1, 300), k: n }), breaks: 'Code that lets a sale leave before the first window is full.' },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Counting each window anew: 100,001 windows with 100,000 sales each.', catches: ['count-anew', 'Never lets the highest count fall'] },
    { name: 'Largest size, one drink fades away', size: 200000, make: (r, n) => ({ sales: range(0, n).map((i) => (i < n / 2 ? 7 : 1000 + i)), k: n / 2 }), want: ({ k }) => [...range(0, k).map((i) => k - i), 1], breaks: 'Searching all drinks for the new highest count after each fall. Here it falls 99,999 times.', catches: ['count-anew', 'Never lets the highest count fall'] },
  ],
  random: (r, n = r.int(1, 8)) => ({ sales: r.ints(n, 1, n > 10 ? 300 : r.pick([2, 3, 5])), k: n > 10 ? n >> 1 : r.int(1, n) }),
  worst: (n) => ({ sales: Array.from({ length: n }, (_, i) => (i * i) % 1009), k: Math.max(1, n >> 1) }),

  approaches: [
    {
      id: 'count-anew',
      name: 'Count every window from scratch',
      time: 'O(n · k)', space: 'O(k)',
      cost: 'There are n − k + 1 windows, and each one reads all its k sales again, although only one of them is new.',
      idea: 'Take the windows one after the other. For each one begin with an empty map, count its drinks, and remember the highest count that came up on the way.',
      right: 'Every window gets a count of its own from exactly its k sales. A count only grows while the window is read, so the highest value seen on the way is the count of the most wanted drink at the end.',
      use: 'For windows of a few dozen sales, or to check the faster way with.',
      views: { sales: { type: 'row', label: 'drink of each sale' }, count: { type: 'map', label: 'sales of each drink in this window' }, answer: { type: 'row', label: 'answer', index: false } },
      *steps({ sales, k }) {
        const n = sales.length, answer = []
        yield { at: 'begin', say: `${n === k ? 'There is one window' : `There are ${n - k + 1} windows`} of ${k} ${k === 1 ? 'sale' : 'sales'}. Each one is counted on its own.`, vars: { k }, sales: { cells: sales }, count: { pairs: [] }, answer: { cells: [] } }
        for (let start = 0; start + k <= n; start++) {
          const count = new Map()
          for (let i = start; i < start + k; i++) count.set(sales[i], (count.get(sales[i]) ?? 0) + 1)
          const top = Math.max(...count.values()), first = [...count].filter(([, c]) => c === top).map(([d]) => d)
          answer.push(top)
          yield { at: ['count', 'show'], say: `${start ? `From place ${start} everything is counted again: ` : ''}${first.length > 1 ? `${listed(first.slice(0, 4))} ${first.length > 4 ? 'and others ' : ''}were bought ${times(top)} each.` : `${first[0]} was bought ${times(top)}, no drink more often.`}`, vars: { start, top, k }, sales: { cells: sales, at: { start }, span: { window: [start, start + k - 1] }, tone: { gone: range(0, start), good: range(start, start + k).filter((i) => first.includes(sales[i])) } }, count: { pairs: count, tone: { good: first } }, answer: { cells: [...answer], tone: { good: [start] } } }
        }
        yield { at: 'end', say: `All windows are counted. The answer is ${shown(answer)}.${(n - k + 1) * k > 2 * n ? ` Most of the ${(n - k + 1) * k} looks went to sales that the window before had counted already.` : ''}`, vars: { k }, sales: { cells: sales }, count: { pairs: [] }, answer: { cells: answer } }
        return answer
      },
      code: {
        python: `
def top_counts(sales, k):
    answer = []                                          #@ begin
    for start in range(len(sales) - k + 1):
        count, top = {}, 0                               #@ count
        for i in range(start, start + k):                #@ count
            count[sales[i]] = count.get(sales[i], 0) + 1 #@ count
            top = max(top, count[sales[i]])              #@ count
        answer.append(top)                               #@ show
    return answer                                        #@ end
`,
        js: `
function topCounts(sales, k) {
  const answer = [];                                       //@ begin
  for (let start = 0; start + k <= sales.length; start++) {
    const count = new Map();                               //@ count
    let top = 0;                                           //@ count
    for (let i = start; i < start + k; i++) {              //@ count
      const c = (count.get(sales[i]) ?? 0) + 1;            //@ count
      count.set(sales[i], c);                              //@ count
      if (c > top) top = c;                                //@ count
    }
    answer.push(top);                                      //@ show
  }
  return answer;                                           //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] topCounts(int[] sales, int k) {
    int[] answer = new int[sales.length - k + 1];          //@ begin
    for (int start = 0; start < answer.length; start++) {
      Map<Integer, Integer> count = new HashMap<>();       //@ count
      int top = 0;                                         //@ count
      for (int i = start; i < start + k; i++) {            //@ count
        int c = count.merge(sales[i], 1, Integer::sum);    //@ count
        if (c > top) top = c;                              //@ count
      }
      answer[start] = top;                                 //@ show
    }
    return answer;                                         //@ end
  }
}
`,
        cpp: `
#include <unordered_map>
#include <vector>
using namespace std;

vector<int> topCounts(const vector<int>& sales, int k) {
  int n = sales.size();
  vector<int> answer;                                      //@ begin
  for (int start = 0; start + k <= n; start++) {
    unordered_map<int, int> count;                         //@ count
    int top = 0;                                           //@ count
    for (int i = start; i < start + k; i++) {              //@ count
      int c = ++count[sales[i]];                           //@ count
      if (c > top) top = c;                                //@ count
    }
    answer.push_back(top);                                 //@ show
  }
  return answer;                                           //@ end
}
`,
      },
    },
    {
      id: 'count-the-counts',
      name: 'Count the counts as well',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each sale comes in once and leaves at most once, and both take a handful of steps. The map keeps an entry for every drink that ever came.',
      idea: [
        'Move the window by one sale: one leaves, one comes in. Two counts change, each by one. The highest count is easy to raise, because only the drink that came in can be the new leader.',
        'The fall is the hard part. So keep a second list, `having`: at place c it says how many drinks have been bought exactly c times in the window. When a drink goes from 3 sales to 2, place 3 gets one less and place 2 one more.',
        'If place `top` of this list becomes 0, nobody has the highest count any more. Then lower `top` by one. There is never anything to search.',
      ],
      right: 'When the last drink with the highest count loses a sale, it does not disappear. It now stands exactly one lower, and no other drink stands higher than that. So the new highest count is `top − 1`, always. And when another drink still has the old one, place `top` is not 0 and nothing falls.',
      use: 'For long lists and wide windows. Any question about the largest count in a moving window can be answered like this.',
      views: { sales: { type: 'row', label: 'drink of each sale' }, count: { type: 'map', label: 'sales of each drink in the window' }, having: { type: 'row', label: 'having: how many drinks have 1, 2, 3 … sales' }, answer: { type: 'row', label: 'answer', index: false } },
      *steps({ sales, k }) {
        const n = sales.length, count = new Map(), having = Array(k + 1).fill(0), answer = []
        let top = 0
        const inside = () => new Map([...count].filter(([, c]) => c))
        const draw = (at, say, tone, keys, places, window) => ({ at, say, vars: { top, k }, sales: { cells: sales, tone, span: window ? { window } : {} }, count: { pairs: inside(), tone: keys }, having: { cells: having.map((x, c) => (c ? x : null)), at: top ? { top } : {}, tone: places }, answer: { cells: [...answer] } })
        yield draw('begin', `No sale is counted yet. The list below will say how many drinks have one sale, two sales and so on, up to ${k}.`, {}, {}, {})
        for (let i = 0; i < n; i++) {
          if (i >= k) {
            const out = sales[i - k], c = count.get(out), was = top
            count.set(out, c - 1); having[c]--; having[c - 1]++
            const falls = having[top] === 0
            if (falls) top--
            yield draw(['leave', ...(falls ? ['fall'] : [])], `The oldest sale leaves, and drink ${out} ${c - 1 ? `is down to ${c - 1}` : 'is gone'}. ${falls ? `No drink has ${was} any more, so the top falls by one${top ? `, to where drink ${out} stands now` : ''}.` : c === was ? `Another drink still has ${was}, so the top stays.` : `The top of ${was} is not touched.`}`, { gone: range(0, i - k), bad: [i - k] }, { bad: c > 1 ? [out] : [] }, falls && top ? { good: [top] } : {}, k > 1 ? [i - k + 1, i - 1] : undefined)
          }
          const drink = sales[i], c = (count.get(drink) ?? 0) + 1, first = Math.max(0, i - k + 1), rises = c > top, full = i >= k - 1
          count.set(drink, c); having[c - 1]--; having[c]++
          if (rises) top = c
          if (full) answer.push(top)
          yield draw(['enter', ...(rises ? ['rise'] : []), ...(full ? ['show'] : [])], `Drink ${drink} comes in${c === 1 && count.size > 1 ? ' as a new one' : `, now ${times(c)} in the window`}. ${rises ? `${c > 1 ? 'That is the new top' : 'The top is 1'}.` : `The top stays ${top}.`}${full ? ` ${answer.length === 1 ? 'The window is full, so write' : 'Write'} down ${top}.` : ''}`, { gone: range(0, first), now: [i] }, { now: [drink] }, { now: [c] }, [first, i])
        }
        yield draw('end', `Done after one walk. The answer is ${shown(answer)}.`, {}, {}, {})
        return answer
      },
      code: {
        python: `
def top_counts(sales, k):
    count, having = {}, [0] * (k + 1)        #@ begin
    top, answer = 0, []                      #@ begin
    for i, drink in enumerate(sales):
        if i >= k:                           #@ leave
            out = sales[i - k]               #@ leave
            c = count[out]                   #@ leave
            count[out] = c - 1               #@ leave
            having[c] -= 1                   #@ leave
            having[c - 1] += 1               #@ leave
            if having[top] == 0:             #@ leave
                top -= 1                     #@ fall
        c = count.get(drink, 0) + 1          #@ enter
        count[drink] = c                     #@ enter
        having[c - 1] -= 1                   #@ enter
        having[c] += 1                       #@ enter
        if c > top:                          #@ enter
            top = c                          #@ rise
        if i >= k - 1:
            answer.append(top)               #@ show
    return answer                            #@ end
`,
        js: `
function topCounts(sales, k) {
  const count = new Map(), having = new Array(k + 1).fill(0);  //@ begin
  const answer = [];                                           //@ begin
  let top = 0;                                                 //@ begin
  for (let i = 0; i < sales.length; i++) {
    if (i >= k) {                                              //@ leave
      const out = sales[i - k], c = count.get(out);            //@ leave
      count.set(out, c - 1);                                   //@ leave
      having[c]--;                                             //@ leave
      having[c - 1]++;                                         //@ leave
      if (having[top] === 0) top--;                            //@ fall
    }
    const c = (count.get(sales[i]) ?? 0) + 1;                  //@ enter
    count.set(sales[i], c);                                    //@ enter
    having[c - 1]--;                                           //@ enter
    having[c]++;                                               //@ enter
    if (c > top) top = c;                                      //@ rise
    if (i >= k - 1) answer.push(top);                          //@ show
  }
  return answer;                                               //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] topCounts(int[] sales, int k) {
    Map<Integer, Integer> count = new HashMap<>();             //@ begin
    int[] having = new int[k + 1];                             //@ begin
    int[] answer = new int[sales.length - k + 1];              //@ begin
    int top = 0;                                               //@ begin
    for (int i = 0; i < sales.length; i++) {
      if (i >= k) {                                            //@ leave
        int left = count.merge(sales[i - k], -1, Integer::sum);  //@ leave
        having[left + 1]--;                                    //@ leave
        having[left]++;                                        //@ leave
        if (having[top] == 0) top--;                           //@ fall
      }
      int c = count.merge(sales[i], 1, Integer::sum);          //@ enter
      having[c - 1]--;                                         //@ enter
      having[c]++;                                             //@ enter
      if (c > top) top = c;                                    //@ rise
      if (i >= k - 1) answer[i - k + 1] = top;                 //@ show
    }
    return answer;                                             //@ end
  }
}
`,
        cpp: `
#include <unordered_map>
#include <vector>
using namespace std;

vector<int> topCounts(const vector<int>& sales, int k) {
  unordered_map<int, int> count;                               //@ begin
  vector<int> having(k + 1, 0), answer;                        //@ begin
  int top = 0, n = sales.size();                               //@ begin
  for (int i = 0; i < n; i++) {
    if (i >= k) {                                              //@ leave
      int left = --count[sales[i - k]];                        //@ leave
      having[left + 1]--;                                      //@ leave
      having[left]++;                                          //@ leave
      if (having[top] == 0) top--;                             //@ fall
    }
    int c = ++count[sales[i]];                                 //@ enter
    having[c - 1]--;                                           //@ enter
    having[c]++;                                               //@ enter
    if (c > top) top = c;                                      //@ rise
    if (i >= k - 1) answer.push_back(top);                     //@ show
  }
  return answer;                                               //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Never lets the highest count fall',
      js: `
function topCounts(sales, k) {
  const count = new Map(), answer = [];
  let top = 0;
  for (let i = 0; i < sales.length; i++) {
    if (i >= k) count.set(sales[i - k], count.get(sales[i - k]) - 1);
    count.set(sales[i], (count.get(sales[i]) ?? 0) + 1);
    top = Math.max(top, count.get(sales[i]));
    if (i >= k - 1) answer.push(top);
  }
  return answer;
}
`,
    },
    {
      name: 'Lowers the count although another drink has it',
      js: `
function topCounts(sales, k) {
  const count = new Map(), answer = [];
  let top = 0;
  for (let i = 0; i < sales.length; i++) {
    if (i >= k) {
      const c = count.get(sales[i - k]);
      if (c === top) top--;
      count.set(sales[i - k], c - 1);
    }
    count.set(sales[i], (count.get(sales[i]) ?? 0) + 1);
    top = Math.max(top, count.get(sales[i]));
    if (i >= k - 1) answer.push(top);
  }
  return answer;
}
`,
    },
    {
      name: 'Looks only at the newest drink',
      js: `
function topCounts(sales, k) {
  const count = new Map(), answer = [];
  for (let i = 0; i < sales.length; i++) {
    if (i >= k) count.set(sales[i - k], count.get(sales[i - k]) - 1);
    count.set(sales[i], (count.get(sales[i]) ?? 0) + 1);
    if (i >= k - 1) answer.push(count.get(sales[i]));
  }
  return answer;
}
`,
    },
    {
      name: 'Counts only equal neighbours',
      js: `
function topCounts(sales, k) {
  const answer = [];
  for (let start = 0; start + k <= sales.length; start++) {
    let run = 1, top = 1;
    for (let i = start + 1; i < start + k; i++) {
      run = sales[i] === sales[i - 1] ? run + 1 : 1;
      top = Math.max(top, run);
    }
    answer.push(top);
  }
  return answer;
}
`,
    },
    {
      name: 'Lets each sale leave one step too late',
      js: `
function topCounts(sales, k) {
  const answer = [];
  for (let end = k - 1; end < sales.length; end++) {
    const count = new Map();
    let top = 0;
    for (let i = Math.max(0, end - k); i <= end; i++) {
      count.set(sales[i], (count.get(sales[i]) ?? 0) + 1);
      top = Math.max(top, count.get(sales[i]));
    }
    answer.push(top);
  }
  return answer;
}
`,
    },
    {
      name: 'Returns the drink, not its count',
      js: `
function topCounts(sales, k) {
  const answer = [];
  for (let start = 0; start + k <= sales.length; start++) {
    const count = new Map();
    let leader = sales[start];
    for (let i = start; i < start + k; i++) {
      count.set(sales[i], (count.get(sales[i]) ?? 0) + 1);
      if (count.get(sales[i]) > count.get(leader)) leader = sales[i];
    }
    answer.push(leader);
  }
  return answer;
}
`,
    },
  ],
  mistakes: [
    { title: 'A highest count that only rises', text: 'Updating `top` only when a drink comes in forgets that the leader can leave. In 3, 3, 8, 1 with windows of two, the first window gives 2, and after that every drink stands there once.', wrong: 'Never lets the highest count fall', shows: { sales: [3, 3, 8, 1], k: 2 } },
    { title: 'Lowering it when another drink is level', text: 'That the leaving drink had the highest count is not enough. In 6, 6, 8, 8, 1 a 6 leaves the first window, but the 8 still has two sales, so the highest count stays 2.', wrong: 'Lowers the count although another drink has it', shows: { sales: [6, 6, 8, 8, 1], k: 4 } },
    { title: 'Keeping all counts sorted', text: 'A tree or a heap of the counts gives the right numbers, but each move then costs a walk through it. A count only ever changes by one, and that makes a plain list enough.' },
    { title: 'A window that is one sale too wide', text: 'When sale `i` comes in, the one that has to go is sale `i − k`. Taking it away one step later leaves k + 1 sales inside.', wrong: 'Lets each sale leave one step too late', shows: { sales: [4, 4, 9, 4], k: 1 } },
  ],
  questions: [
    { q: 'Why can the highest count never fall by more than one?', a: 'Only one sale leaves at a time. The drink it belongs to had at most `top` sales and now has one less, so if it was the last leader, it still has `top − 1` itself.' },
    { q: 'How do I find out which drink it is?', a: 'Keep a set of drinks for each count instead of only their number. A drink moves from one set to the next when its count changes, and any drink in the set at `top` is an answer.' },
    { q: 'Does it matter whether the old sale leaves before the new one comes in?', a: 'The numbers written down are the same. If the new one comes first, the window holds k + 1 sales for a moment, so `having` needs one place more.' },
    { q: 'Would a heap of the counts work too?', a: 'Yes, if old entries are thrown away when they reach the top. That takes O(n log n) time. Counting the counts needs no order at all and stays at a few steps for each sale.' },
  ],
  related: ['different-values-in-every-window', 'most-frequent-value-in-a-range', 'largest-value-in-every-window', 'most-frequent-value-after-k-steps'],
}
