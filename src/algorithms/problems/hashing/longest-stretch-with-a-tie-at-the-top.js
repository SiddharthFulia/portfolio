const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const join = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : `${list[0]}`)
const sign = (x) => `${x}`.replace('-', '−')
const salesOf = (k) => (k === 1 ? '1 sale' : `${k} sales`)
const countOf = (list) => list.reduce((map, x) => map.set(x, (map.get(x) ?? 0) + 1), new Map())
// The flavours that come most often, all of them when several share the first place
const leaders = (list) => { const count = countOf(list), most = Math.max(...count.values()); return [...count.keys()].filter((x) => count.get(x) === most) }
// Two flavours in two blocks, then 18 others in turns
const blocks = (n) => { const top = Math.ceil(n * 0.3), second = Math.floor(n * 0.2); return range(0, n).map((i) => (i < second ? 2 : i < second + top ? 1 : 3 + ((i - second - top) % 18))) }

export default {
  rank: 2019,
  title: 'Longest stretch with a tie at the top',
  also: ['longest subarray with two most frequent values', 'most frequent element not unique', 'no single most frequent value'],
  level: 'very hard',
  sections: ['arrays'],
  parts: { hashing: 'longest-runs' },
  tags: ['hash map', 'prefix sums', 'counting'],
  topics: ['hash-tables', 'arrays'],
  about: 'An ice cream van sells 20 flavours. Find the longest stretch of sales in which two flavours share the first place.',

  task: [
    'An ice cream van writes down the flavour of every scoop it sells. `sales` holds the numbers of the flavours in the order of the day.',
    'Look at a stretch of neighbouring sales. It has a **tie at the top** if at least two flavours were sold most often in it, so equally often and no other flavour more often. What happens below the first place does not matter.',
    'Return the length of the longest such stretch, or 0 if there is none. That happens only when a single flavour was sold all day.',
  ],
  call: {
    name: 'longestTie',
    takes: { sales: { type: 'int[]', label: 'Flavours sold', min: 1, max: 20, least: 1, upTo: 100000, most: 9 } },
    gives: 'int',
  },
  examples: [
    { in: { sales: [4, 7, 7, 9, 7, 4, 9, 7, 9] }, out: 7, why: 'In the last seven sales 7 and 9 come three times each and 4 only once. With one sale more in front 7 comes four times and leads alone.' },
    { in: { sales: [2, 2, 1, 1, 1, 3, 4, 5, 6] }, out: 5, why: 'The sales 1, 3, 4, 5, 6 are five flavours with one scoop each. The tie between 2 and 1 is shorter: 2, 2, 1, 1.' },
    { in: { sales: [8, 8, 8] }, out: 0, why: 'Only one flavour was sold, so there is nobody to share the first place with.' },
  ],
  limits: [
    { is: '1 to 100,000 sales', so: 'There are 5 billion stretches, too many to look at each one, even in a single step.' },
    { is: 'Flavours from 1 to 20', so: 'One walk over the day for each flavour is fine: 20 times 100,000 steps.' },
  ],
  hints: [
    'Suppose two flavours tie at the top of a stretch, and the best seller of the whole day is behind them there. What happens when you make the stretch longer, sale by sale, until it is the whole day?',
    'So the best seller of the day can always be one of the two. Try each other flavour as the second one. How do you find the longest stretch in which two given flavours come equally often?',
    'Count +1 for the best seller and −1 for the other one. Equal balances mean equally many in between. And if a third flavour is ahead in such a stretch, do you have to care?',
  ],
  asks: {
    views: { sales: { type: 'row', label: 'sales' } },
    *steps({ sales }) {
      const draw = (say, tone = {}, span = {}) => ({ say, sales: { cells: sales, tone, span } })
      yield draw('Nine sales in the order of the day. The numbers are flavours.')
      yield draw('In these two sales 4 and 7 come once each. They share the first place: a tie of length 2.', { good: [0, 1] }, { tie: [0, 1] })
      yield draw('Here 4 and 9 come twice each, but 7 comes three times and leads alone. That is no tie at the top.', { pair: [0, 3, 5, 6], bad: [1, 2, 4] }, { 'no tie': [0, 6] })
      yield draw('In the last seven sales 7 and 9 come three times each. That 4 comes once does not matter.', { good: [2, 3, 4, 6, 7, 8] }, { tie: [2, 8] })
      yield draw('No longer stretch has a tie at the top, so the answer is 7.', { good: range(2, 9) }, { tie: [2, 8] })
    },
  },
  hidden: [
    { name: 'One sale', in: { sales: [12] }, breaks: 'Taking a stretch with a first place for a tie. It needs two flavours, so the answer is 0.' },
    { name: 'Tied all day', in: { sales: [1, 2, 2, 1] }, breaks: 'Forgetting that the balance is 0 before the first sale. Only from there does the whole day count.', catches: ['Forgets the balance before the first sale', 'Remembers the last place of each balance'] },
    { name: 'The rest is behind', in: { sales: [1, 1, 2, 2, 3, 3, 4] }, breaks: 'Asking that all flavours come equally often. 4 comes only once, and the whole day is still a tie.', catches: ['Asks for all flavours equally often'] },
    { name: 'A third one in front', in: { sales: [4, 3, 1, 1, 1, 3] }, breaks: 'Looking only at the two that are equal. 4 and 3 are so in the first five sales, but 1 comes three times there.', catches: ['Lets two tie behind a third one'] },
    { name: 'The runner-up in the wrong place', in: { sales: [9, 9, 5, 5, 5, 1, 2, 3, 4, 6] }, breaks: 'Comparing the best seller only with the second best of the day. The longest tie is 5, 1, 2, 3, 4, 6.', catches: ['Tries only the second best of the day'] },
    { name: 'Cut in front or behind', in: { sales: [4, 1, 1, 2, 1, 2] }, breaks: 'Cutting sales away until a tie appears. Whether to cut in front or behind cannot be seen at the time.', catches: ['Cuts the ends until there is a tie'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Looking at each of 5 billion stretches once.', catches: ['every-start'] },
    { name: 'Largest size, one flavour', size: 100000, make: (r, n) => ({ sales: Array(n).fill(20) }), want: () => 0, breaks: 'Expecting a second flavour. There is none to compare with.', catches: ['every-start'] },
    { name: 'Largest size, all in turns', size: 100000, make: (r, n) => ({ sales: range(0, n).map((i) => 1 + (i % 20)) }), want: ({ sales }) => sales.length - (sales.length % 20 === 1 ? 1 : 0), breaks: 'Remembering the last place of a balance instead of the first. The balance is 0 again after every 20 sales.', catches: ['every-start', 'Forgets the balance before the first sale', 'Remembers the last place of each balance'] },
    { name: 'Largest size, two blocks and many others', size: 100000, make: (r, n) => ({ sales: blocks(n) }), want: ({ sales }) => { const rest = sales.length - Math.ceil(sales.length * 0.3) - Math.floor(sales.length * 0.2); return rest + Math.ceil(rest / 18) }, breaks: 'Comparing only the two best sellers. They stand side by side, and the longest tie is with flavour 3.', catches: ['every-start', 'Tries only the second best of the day', 'Cuts the ends until there is a tie'] },
  ],
  random: (r, n = 0) => {
    const size = n || r.int(1, 9), kinds = n ? 20 : r.int(1, 6), best = r.int(1, kinds)
    return { sales: r.list(size, () => (r.chance(n ? 0.15 : 0.35) ? best : r.int(1, kinds))) }
  },
  worst: (n) => ({ sales: blocks(n) }),

  approaches: [
    {
      id: 'every-start',
      name: 'Walk from each sale and watch the first place',
      time: 'O(n²)', space: 'O(k)',
      cost: 'Each of the n · (n + 1) / 2 stretches takes one step, with one counter for each of the k flavours. For 1,000 sales that is half a million steps, for 100,000 it is 5 billion.',
      idea: [
        'Begin at every sale once and take in one sale after the other. Count each flavour, and keep two numbers: the largest count, and how many flavours have it.',
        'When a count grows beyond the largest one, this flavour leads alone. When it just reaches it, one more flavour shares the first place. With two or more there is a tie.',
      ],
      right: 'Counts only grow along a walk, so the largest one changes only through the flavour that was just sold. That makes both numbers right after each step, and every stretch is seen once, at its last sale.',
      use: 'For a few thousand sales, and as a check for the quick way, whose proof is easy to doubt.',
      views: { sales: { type: 'row', label: 'sales' }, count: { type: 'map', label: 'flavour → sales from this start to the end' } },
      *steps({ sales }) {
        const n = sales.length
        let best = 0
        yield { at: 'begin', say: 'Try each sale as the first one of a stretch. The places count from 0.', vars: { best }, sales: { cells: sales }, count: { pairs: [] } }
        for (const left of range(0, n)) {
          const ends = range(left, n).filter((r) => leaders(sales.slice(left, r + 1)).length > 1), last = ends.at(-1), long = ends.length ? last - left + 1 : 0, better = long > best
          best = Math.max(best, long)
          yield { at: ['start', 'walk', ...(ends.length ? ['tie'] : [])], say: `From place ${left}: ${ends.length ? `the last tie at the top is at place ${last}, between ${join(leaders(sales.slice(left, last + 1)))}. That is ${salesOf(long)}${better ? ', the most so far' : ''}.` : 'one flavour leads alone all the way.'}`, vars: { left, best }, sales: { cells: sales, at: { left }, span: ends.length ? { tie: [left, last] } : {}, tone: { good: ends, gone: range(0, left) } }, count: { pairs: [...countOf(sales.slice(left))] } }
        }
        yield { at: 'end', say: `All starts have been tried. The longest tie at the top has ${salesOf(best)}.`, vars: { best }, sales: { cells: sales }, count: { pairs: [] } }
        return best
      },
      code: {
        python: `
def longest_tie(sales):
    best = 0                                       #@ begin
    for left in range(len(sales)):
        count = [0] * 21                           #@ start
        largest = share = 0                        #@ start
        for r in range(left, len(sales)):          #@ walk
            count[sales[r]] += 1                   #@ walk
            if count[sales[r]] > largest:          #@ walk
                largest, share = count[sales[r]], 1        #@ walk
            elif count[sales[r]] == largest:       #@ tie
                share += 1                         #@ tie
            if share > 1:
                best = max(best, r - left + 1)     #@ tie
    return best                                    #@ end
`,
        js: `
function longestTie(sales) {
  let best = 0;                                    //@ begin
  for (let left = 0; left < sales.length; left++) {
    const count = new Array(21).fill(0);           //@ start
    let largest = 0, share = 0;                    //@ start
    for (let r = left; r < sales.length; r++) {    //@ walk
      const many = ++count[sales[r]];              //@ walk
      if (many > largest) {                        //@ walk
        largest = many;                            //@ walk
        share = 1;                                 //@ walk
      } else if (many === largest) {               //@ tie
        share++;                                   //@ tie
      }
      if (share > 1) best = Math.max(best, r - left + 1);          //@ tie
    }
  }
  return best;                                     //@ end
}
`,
        java: `
class Solution {
  static int longestTie(int[] sales) {
    int best = 0;                                  //@ begin
    for (int left = 0; left < sales.length; left++) {
      int[] count = new int[21];                   //@ start
      int largest = 0, share = 0;                  //@ start
      for (int r = left; r < sales.length; r++) {  //@ walk
        int many = ++count[sales[r]];              //@ walk
        if (many > largest) {                      //@ walk
          largest = many;                          //@ walk
          share = 1;                               //@ walk
        } else if (many == largest) {              //@ tie
          share++;                                 //@ tie
        }
        if (share > 1) best = Math.max(best, r - left + 1);        //@ tie
      }
    }
    return best;                                   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int longestTie(const vector<int>& sales) {
  int best = 0;                                    //@ begin
  for (int left = 0; left < (int)sales.size(); left++) {
    vector<int> count(21);                         //@ start
    int largest = 0, share = 0;                    //@ start
    for (int r = left; r < (int)sales.size(); r++) {       //@ walk
      int many = ++count[sales[r]];                //@ walk
      if (many > largest) {                        //@ walk
        largest = many;                            //@ walk
        share = 1;                                 //@ walk
      } else if (many == largest) {                //@ tie
        share++;                                   //@ tie
      }
      if (share > 1) best = max(best, r - left + 1);       //@ tie
    }
  }
  return best;                                     //@ end
}
`,
      },
    },
    {
      id: 'best-seller-against-each',
      name: 'The best seller of the day against each other one',
      time: 'O(k · n)', space: 'O(n)',
      growth: false,
      cost: 'One walk over all n sales for each of the k flavours but one, with one look into a map for each sale. 20 flavours and 100,000 sales take about 2 million steps.',
      idea: [
        'The flavour that was sold most often in the whole day may always be one of the two at the top. So only the other one is open, and there are at most 19 to try.',
        'For one rival walk along the day with a balance: +1 for the best seller, −1 for the rival, 0 for the others. Between two moments with the same balance both were sold equally often. So note when each balance came first, and measure from there.',
        'Whether a third flavour is ahead in such a stretch is not even checked. If one is, a longer tie exists, and another rival finds it.',
      ],
      right: 'Take a stretch in which some flavour is ahead of the best seller of the day, and let it grow sale by sale to the whole day. In the end nobody is ahead of the best seller. So at some moment on the way it catches up with the one in front, and there is a tie at the top, in a longer stretch. This shows both. In the longest tie the best seller is among the first, otherwise there would be a longer one. And a stretch that is found although a third flavour is ahead is shorter than the longest tie, so it cannot spoil the answer.',
      use: 'When there are few different values. For many different ones a walk can be limited to the places near the rival, which makes it quicker still.',
      views: { sales: { type: 'row', label: 'sales' }, walk: { type: 'grid', label: 'balance after 0, 1, 2 … sales' }, count: { type: 'map', label: 'flavour → sales in the stretch' } },
      *steps({ sales }) {
        const n = sales.length, count = countOf(sales), top = leaders(sales)[0]
        let best = 0
        const draw = (rival, balances, { tone = {}, at = {}, span = {} } = {}) => ({ sales: { cells: sales, at, tone: { pair: range(0, n).filter((i) => sales[i] === top), now: range(0, n).filter((i) => sales[i] === rival) }, span }, walk: { top: range(0, n + 1), rows: [range(0, n + 1).map((i) => (i < balances.length ? sign(balances[i]) : ''))], tone } })
        yield { at: 'top', say: count.size === 1 ? `Only ${top} was sold, so there is no rival.` : `${top} was sold most often, ${count.get(top)} times. It may always be one of the two at the top. The places count from 0.`, vars: { top, best }, ...draw(null, []), count: { pairs: [...count], tone: { now: [top] } } }
        for (const rival of count.keys()) {
          if (rival === top) continue
          const balances = [0], first = new Map([[0, 0]])
          yield { at: 'rival', say: `${top} against ${rival}: +1 for each ${top}, −1 for each ${rival}. Before the first sale the balance is 0.`, vars: { top, rival, best }, ...draw(rival, balances, { tone: { now: [[0, 0]] } }), count: { pairs: [] } }
          for (const [i, flavour] of sales.entries()) {
            const balance = balances.at(-1) + (flavour === top) - (flavour === rival), from = first.get(balance), turn = flavour === top ? ['up'] : flavour === rival ? ['down'] : []
            balances.push(balance)
            const lead = `Place ${i} is ${flavour}${turn.length ? `, ${turn[0]} to ${sign(balance)}` : `, the balance stays at ${sign(balance)}`}.`
            if (from === undefined) {
              first.set(balance, i + 1)
              yield { at: ['walk', ...turn, 'note'], say: `${lead} That is new, so note: first after ${salesOf(i + 1)}.`, vars: { top, rival, balance, best }, ...draw(rival, balances, { tone: { now: [[0, i + 1]] }, at: { i } }), count: { pairs: [] } }
              continue
            }
            const part = sales.slice(from, i + 1), long = i + 1 - from, better = long > best, front = leaders(part), third = !front.includes(top), here = countOf(part)
            best = Math.max(best, long)
            const end = !better ? `${long} ${long === 1 ? 'sale' : 'sales'}, not more than ${best}` : third ? `${long} sales. ${front[0]} is ahead there, but then a longer tie is still to come` : `${long} sales, the most so far`
            yield { at: ['walk', ...turn, 'same'], say: `${lead} The same as after ${salesOf(from)}. In between: ${end}.`, vars: { top, rival, balance, best }, ...draw(rival, balances, { tone: { [better ? 'good' : 'kept']: [[0, from], [0, i + 1]] }, at: { i }, span: { equal: [from, i] } }), count: { pairs: [...here], tone: third ? { bad: front } : { good: [top, rival].filter((x) => here.has(x)) } } }
          }
        }
        yield { at: 'end', say: `All rivals are done. The longest tie at the top has ${salesOf(best)}.`, vars: { top, best }, ...draw(null, []), count: { pairs: [...count] } }
        return best
      },
      code: {
        python: `
def longest_tie(sales):
    count = {}                                     #@ top
    for flavour in sales:
        count[flavour] = count.get(flavour, 0) + 1 #@ top
    top, best = max(count, key=count.get), 0       #@ top
    for rival in count:
        if rival == top:
            continue
        first, balance = {0: 0}, 0                 #@ rival
        for i, flavour in enumerate(sales):        #@ walk
            if flavour == top:                     #@ up
                balance += 1                       #@ up
            elif flavour == rival:                 #@ down
                balance -= 1                       #@ down
            if balance not in first:
                first[balance] = i + 1             #@ note
            else:
                best = max(best, i + 1 - first[balance])   #@ same
    return best                                    #@ end
`,
        js: `
function longestTie(sales) {
  const count = new Map();                         //@ top
  for (const flavour of sales) {
    count.set(flavour, (count.get(flavour) ?? 0) + 1);     //@ top
  }
  let top = sales[0], best = 0;                    //@ top
  for (const [flavour, many] of count) {
    if (many > count.get(top)) top = flavour;      //@ top
  }
  for (const rival of count.keys()) {
    if (rival === top) continue;
    const first = new Map([[0, 0]]);               //@ rival
    let balance = 0;                               //@ rival
    for (let i = 0; i < sales.length; i++) {       //@ walk
      if (sales[i] === top) balance++;             //@ up
      else if (sales[i] === rival) balance--;      //@ down
      if (!first.has(balance)) {
        first.set(balance, i + 1);                 //@ note
      } else {
        best = Math.max(best, i + 1 - first.get(balance));         //@ same
      }
    }
  }
  return best;                                     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int longestTie(int[] sales) {
    Map<Integer, Integer> count = new HashMap<>(); //@ top
    for (int flavour : sales) count.merge(flavour, 1, Integer::sum);           //@ top
    int top = sales[0], best = 0;                  //@ top
    for (int flavour : count.keySet()) {
      if (count.get(flavour) > count.get(top)) top = flavour;      //@ top
    }
    for (int rival : count.keySet()) {
      if (rival == top) continue;
      Map<Integer, Integer> first = new HashMap<>();       //@ rival
      first.put(0, 0);                             //@ rival
      int balance = 0;                             //@ rival
      for (int i = 0; i < sales.length; i++) {     //@ walk
        if (sales[i] == top) balance++;            //@ up
        else if (sales[i] == rival) balance--;     //@ down
        if (!first.containsKey(balance)) {
          first.put(balance, i + 1);               //@ note
        } else {
          best = Math.max(best, i + 1 - first.get(balance));       //@ same
        }
      }
    }
    return best;                                   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <unordered_map>
#include <vector>
using namespace std;

int longestTie(const vector<int>& sales) {
  unordered_map<int, int> count;                   //@ top
  for (int flavour : sales) count[flavour]++;      //@ top
  int top = sales[0], best = 0;                    //@ top
  for (auto& entry : count) {
    if (entry.second > count[top]) top = entry.first;      //@ top
  }
  for (auto& entry : count) {
    int rival = entry.first;
    if (rival == top) continue;
    unordered_map<int, int> first = {{0, 0}};      //@ rival
    int balance = 0;                               //@ rival
    for (int i = 0; i < (int)sales.size(); i++) {  //@ walk
      if (sales[i] == top) balance++;              //@ up
      else if (sales[i] == rival) balance--;       //@ down
      if (!first.count(balance)) {
        first[balance] = i + 1;                    //@ note
      } else {
        best = max(best, i + 1 - first[balance]);  //@ same
      }
    }
  }
  return best;                                     //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Lets two tie behind a third one',
      js: `
function longestTie(sales) {
  const flavours = [...new Set(sales)];
  let best = 0;
  for (const a of flavours) {
    for (const b of flavours) {
      if (a >= b) continue;
      const first = new Map([[0, 0]]);
      let balance = 0;
      sales.forEach((flavour, i) => {
        if (flavour === a) balance++;
        if (flavour === b) balance--;
        if (first.has(balance)) best = Math.max(best, i + 1 - first.get(balance));
        else first.set(balance, i + 1);
      });
    }
  }
  return best;
}
`,
    },
    {
      name: 'Tries only the second best of the day',
      js: `
function longestTie(sales) {
  const count = new Map();
  for (const flavour of sales) count.set(flavour, (count.get(flavour) ?? 0) + 1);
  if (count.size < 2) return 0;
  const [[top], [second]] = [...count].sort((a, b) => b[1] - a[1]);
  const first = new Map([[0, 0]]);
  let balance = 0, best = 0;
  sales.forEach((flavour, i) => {
    if (flavour === top) balance++;
    if (flavour === second) balance--;
    if (first.has(balance)) best = Math.max(best, i + 1 - first.get(balance));
    else first.set(balance, i + 1);
  });
  return best;
}
`,
    },
    {
      name: 'Asks for all flavours equally often',
      js: `
function longestTie(sales) {
  let best = 0;
  for (let left = 0; left < sales.length; left++) {
    const count = new Map();
    let largest = 0;
    for (let r = left; r < sales.length; r++) {
      count.set(sales[r], (count.get(sales[r]) ?? 0) + 1);
      largest = Math.max(largest, count.get(sales[r]));
      if (count.size > 1 && largest * count.size === r - left + 1) best = Math.max(best, r - left + 1);
    }
  }
  return best;
}
`,
    },
    {
      name: 'Forgets the balance before the first sale',
      js: `
function longestTie(sales) {
  const count = new Map();
  for (const flavour of sales) count.set(flavour, (count.get(flavour) ?? 0) + 1);
  const top = [...count].sort((a, b) => b[1] - a[1])[0][0];
  let best = 0;
  for (const rival of count.keys()) {
    if (rival === top) continue;
    const first = new Map();
    let balance = 0;
    sales.forEach((flavour, i) => {
      if (flavour === top) balance++;
      if (flavour === rival) balance--;
      if (first.has(balance)) best = Math.max(best, i + 1 - first.get(balance));
      else first.set(balance, i + 1);
    });
  }
  return best;
}
`,
    },
    {
      name: 'Remembers the last place of each balance',
      js: `
function longestTie(sales) {
  const count = new Map();
  for (const flavour of sales) count.set(flavour, (count.get(flavour) ?? 0) + 1);
  const top = [...count].sort((a, b) => b[1] - a[1])[0][0];
  let best = 0;
  for (const rival of count.keys()) {
    if (rival === top) continue;
    const last = new Map([[0, 0]]);
    let balance = 0;
    sales.forEach((flavour, i) => {
      if (flavour === top) balance++;
      if (flavour === rival) balance--;
      if (last.has(balance)) best = Math.max(best, i + 1 - last.get(balance));
      last.set(balance, i + 1);
    });
  }
  return best;
}
`,
    },
    {
      name: 'Cuts the ends until there is a tie',
      js: `
function longestTie(sales) {
  const count = new Array(21).fill(0);
  for (const flavour of sales) count[flavour]++;
  const tied = () => { const sorted = [...count].sort((a, b) => b - a); return sorted[0] === sorted[1]; };
  let left = 0, right = sales.length - 1;
  while (left <= right && !tied()) {
    const top = count.indexOf(Math.max(...count));
    if (sales[right] !== top && sales[left] === top) count[sales[left++]]--;
    else count[sales[right--]]--;
  }
  return right - left + 1;
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking any two flavours', text: 'Two flavours that come equally often are no tie at the top while a third one is ahead. If you try all pairs, you have to check the others as well. With the best seller of the day as one of the two that check is not needed.', wrong: 'Lets two tie behind a third one', shows: { sales: [4, 3, 1, 1, 1, 3] } },
    { title: 'Trying only the runner-up', text: 'The second best of the day looks like the natural rival. But its sales may lie in one corner, while a weaker flavour keeps up with the best seller over a longer part of the day.', wrong: 'Tries only the second best of the day', shows: { sales: [2, 2, 1, 1, 1, 3, 4, 5, 6] } },
    { title: 'Starting without the balance 0', text: 'The balance is 0 before the first sale, and a stretch that begins there is measured from there. Without this entry all stretches from the start of the day get lost.', wrong: 'Forgets the balance before the first sale', shows: { sales: [1, 2] } },
    { title: 'Overwriting the first place', text: 'For the longest stretch each balance needs its earliest moment. If every new visit replaces it, you measure only to the one before, and that is the shortest.', wrong: 'Remembers the last place of each balance', shows: { sales: [1, 2, 2, 1] } },
  ],
  questions: [
    { q: 'What if several flavours share the first place over the whole day?', a: 'Then the whole day is the answer. The walk finds it without a special case: the balance against such a rival is 0 at the end, as it was at the beginning.' },
    { q: 'What about stretches in which neither of the two was sold?', a: 'The balance stays the same there, so they are measured too, although the two have no sale at all. Some other flavour is ahead of the best seller then, so a longer tie exists. They do no harm either.' },
    { q: 'Does it work with 100,000 different flavours?', a: 'Not like this, it would be 10 billion steps. But a rival with few sales can keep up only near its own sales. If each walk visits just those places and as many sales of the best seller around them, all walks together stay short.' },
  ],
  related: ['longest-stretch-with-as-many-zeros-as-ones', 'most-frequent-value-in-a-range', 'longest-stretch-with-more-good-days-than-bad', 'count-stretches-with-a-majority'],
}
