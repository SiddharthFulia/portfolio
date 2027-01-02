const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const sum = (list) => list.reduce((a, b) => a + b, 0)
const upTo = (line, x) => line.filter((y) => y <= x).length
const ready = (line) => line.map((_, i) => sum(line.slice(0, i + 1)))
const minutes = (x) => `${x} ${x === 1 ? 'minute' : 'minutes'}`
const LINE = { type: 'row', bars: true, label: 'repairs that wait, the shortest first' }
const READY = { type: 'row', label: 'ready after so many minutes' }

// The line after one change, and the place of the repair that came or went
function change(line, c) {
  const x = Math.abs(c), at = upTo(line, x) - (c < 0 ? 1 : 0)
  return { x, at, next: c > 0 ? [...line.slice(0, at), x, ...line.slice(at)] : [...line.slice(0, at), ...line.slice(at + 1)], shown: c > 0 ? [...line.slice(0, at), x, ...line.slice(at)] : line }
}

// Changes that are allowed: only a repair that is there can go
function comeAndGo(r, repairs, count, longest) {
  const here = [...repairs]
  return r.list(count, () => {
    if (here.length && r.chance(0.5)) {
      const k = r.int(0, here.length - 1), x = here[k]
      here[k] = here[here.length - 1]
      here.pop()
      return -x
    }
    here.push(r.int(1, longest))
    return here[here.length - 1]
  })
}
const oneToN = (n) => (n * (n + 1) * (n + 2)) / 6

export default {
  rank: 28017,
  title: 'Weighted sum while values come and go',
  known: ['order statistics with sums', 'Fenwick tree'],
  also: ['sum of i times a sorted', 'sum of completion times with insertions and deletions', 'weighted rank sum queries'],
  level: 'hard',
  sections: ['search-trees', 'sorting'],
  parts: { 'range-queries': 'several-facts' },
  tags: ['segment tree', 'fenwick tree', 'sorting', 'prefix sums', 'binary search'],
  topics: ['segment-trees', 'fenwick-trees', 'sorting'],
  about: 'Repairs are done shortest first, and customers come and go. After each change, say how long all of them wait together.',

  task: [
    'A bicycle workshop plans its day. `repairs` holds the length of each waiting repair in minutes. There is one mechanic, and he will do the shortest repair first, then the next longer one, and so on. Each customer waits until his own bicycle is ready.',
    'Before the work begins the list changes. In `changes` a positive number `x` means that a repair of `x` minutes is added. A negative number `-x` means that one repair of `x` minutes is withdrawn. If several have this length, only one of them goes.',
    'Return a list with one number for each change: how many minutes all customers on the list would wait together, if the work began right after it. Without customers that is 0.',
  ],
  call: {
    name: 'waitingTimes',
    takes: {
      repairs: { type: 'int[]', label: 'Repairs in minutes', min: 1, max: 100000, least: 1, upTo: 100000, most: 4 },
      changes: { type: 'int[]', label: 'Changes (x comes, -x goes)', min: -100000, max: 100000, least: 1, upTo: 100000, most: 4 },
    },
    gives: 'long[]',
    valid({ repairs, changes }) {
      const here = new Map()
      for (const x of repairs) here.set(x, (here.get(x) ?? 0) + 1)
      for (const c of changes) {
        if (c === 0) return 'A change of 0 minutes says nothing.'
        if (c < 0 && !here.get(-c)) return `No repair of ${-c} minutes is there when ${c} comes.`
        here.set(Math.abs(c), (here.get(Math.abs(c)) ?? 0) + Math.sign(c))
      }
      return undefined
    },
  },
  examples: [
    { in: { repairs: [5, 2, 8, 3], changes: [4, -5, 8, 1] }, out: [52, 33, 58, 64], why: 'After the first change the order is 2, 3, 4, 5, 8. These are ready after 2, 5, 9, 14 and 22 minutes, together 52.' },
    { in: { repairs: [10], changes: [3, 10] }, out: [16, 39], why: 'With 3 and 10 the customers wait 3 and 13 minutes. Two repairs of the same length are done one after the other: 3 + 13 + 23 = 39.' },
    { in: { repairs: [7, 7], changes: [-7, -7] }, out: [7, 0], why: 'Each −7 takes one of them away. At the end nobody waits.' },
  ],
  limits: [
    { is: '1 to 100,000 repairs at the beginning, and 1 to 100,000 changes', so: 'Adding up the whole line after each change can take 10 billion steps and more.' },
    { is: 'Lengths from 1 to 100,000 minutes', so: 'With 200,000 repairs of that length the sum is 2,000,010,000,000,000. That needs 64 bits.', met: ({ repairs, changes }) => [...repairs, ...changes].some((x) => x === 1) && repairs.some((x) => x === 100000) },
  ],
  hints: [
    'How many customers wait for one repair? Its own, and all who come after it in the line. So the sum is weighted: the shortest counts for everybody, the longest once.',
    'Look only at what one new repair changes. Its customer waits for all shorter ones and for his own. And who waits longer than before, and by how much?',
    'Two questions are left: how many minutes do the repairs up to length x take together, and how many are longer? Both are sums over a range of lengths, and single lengths change in between.',
  ],
  asks: {
    views: { line: LINE, ready: READY },
    *steps({ repairs, changes }) {
      const draw = (say, line, tone = {}, shown = true) => ({ say, line: { cells: line, tone }, ready: { cells: shown ? ready(line) : [] } })
      const before = [...repairs].sort((a, b) => a - b), first = change(before, changes[0]), second = change(first.next, changes[1])
      yield draw('Four repairs in the order in which they will be done. Below stands when each bicycle is ready.', before)
      yield draw('The customer of the 5 waits 2 + 3 + 5 = 10 minutes. All four wait 2 + 5 + 10 + 18 = 35.', before, { pair: [0, 1], now: [2] })
      yield draw('The first change is 4: a repair of 4 minutes joins the line. The two behind it are ready 4 minutes later now.', first.next, { now: [2], pair: [3, 4] })
      yield draw('2 + 5 + 9 + 14 + 22 = 52. This is the first number of the answer.', first.next)
      yield draw('The second change is −5: a repair of 5 minutes is withdrawn.', first.next, { bad: [3] })
      yield draw('Without it the sum is 2 + 5 + 9 + 17 = 33. Every change gives one number.', second.next)
    },
  },
  hidden: [
    { name: 'A new shortest one', in: { repairs: [6, 9], changes: [2] }, breaks: 'Adding only what the new customer waits. The two others get their bicycles 2 minutes later as well.', catches: ['Forgets those who wait behind the new one', 'Works in the order of the list'] },
    { name: 'A new longest one', in: { repairs: [6, 2], changes: [9] }, breaks: 'Doing the longest repair first. Then everybody waits for the 9.', catches: ['Does the longest repair first'] },
    { name: 'The same length three times', in: { repairs: [5, 5], changes: [5] }, breaks: 'Counting repairs of equal length as shorter and as longer ones at once.', catches: ['Counts equal repairs on both sides'] },
    { name: 'One of two equal ones goes', in: { repairs: [4, 4, 1], changes: [-4] }, breaks: 'Striking out every repair of this length. Only one is withdrawn.', catches: ['Takes away all repairs of that length'] },
    { name: 'The only one goes', in: { repairs: [3], changes: [-3, 5] }, breaks: 'Going back with the formula while the repair is still in the list. It would count itself as an earlier one.', catches: ['Counts the one that leaves among the earlier ones'] },
    { name: 'Comes and goes at once', in: { repairs: [8, 3], changes: [5, -5, 5, -5] }, breaks: 'A way back that is not the exact opposite of the way there. After each −5 the sum has to be 14 again.', catches: ['Counts the one that leaves among the earlier ones'] },
    { name: 'Lengths from one end to the other', in: { repairs: [100000, 1], changes: [100000, 1, -100000] }, breaks: 'A tree over the lengths that forgets the first or the last of them.' },
    { name: 'Three hundred of the longest', size: 300, make: (r, n) => ({ repairs: Array(n).fill(100000), changes: range(0, n).map((i) => (i % 3 ? 100000 : -100000)) }), want: ({ repairs, changes }) => { let n = repairs.length; return changes.map((c) => { n += Math.sign(c); return ((n * (n + 1)) / 2) * 100000 }) }, breaks: 'Sums in 32 bits. 300 repairs of 100,000 minutes give more than 4 billion. And lengths that all are equal.', catches: ['Adds up in 32 bits', 'Counts equal repairs on both sides', 'Takes away all repairs of that length'] },
    { name: 'Four hundred steps, longest goes first', size: 400, make: (r, n) => ({ repairs: range(0, n).map((i) => 250 * (i + 1)), changes: range(0, n).map((i) => -250 * (n - i)) }), want: ({ repairs }) => repairs.map((_, i) => 250 * oneToN(repairs.length - 1 - i)), breaks: 'Changes that only take away, down to an empty list.', catches: ['Adds up in 32 bits', 'Counts the one that leaves among the earlier ones'] },
    { name: 'Six hundred repairs, by chance', size: 600, make: 'random', breaks: 'Any order but the one from short to long, and any mix-up between coming and going.', catches: ['Adds up in 32 bits', 'Works in the order of the list', 'Does the longest repair first', 'Forgets those who wait behind the new one'] },
    { name: 'Largest size, only the longest repairs', size: 100000, make: (r, n) => ({ repairs: Array(n).fill(100000), changes: Array(n).fill(100000) }), want: ({ repairs, changes }) => changes.map((_, i) => { const n = repairs.length + i + 1; return ((n * (n + 1)) / 2) * 100000 }), breaks: 'Adding up a line that grows to 200,000 repairs. The last sum has 16 digits.', catches: ['line-up-and-add'] },
    { name: 'Largest size, changes at the front', size: 100000, make: (r, n) => ({ repairs: r.shuffle(range(1, n + 1)), changes: range(0, n).map((i) => (i % 2 ? 1 : -1)) }), want: ({ repairs, changes }) => changes.map((c) => oneToN(repairs.length) - (c < 0 ? repairs.length : 0)), breaks: 'Renewing everything behind the change. The shortest repair stands in front, so that is the whole line each time.', catches: ['line-up-and-add'] },
    { name: 'Largest size, until nobody waits', size: 100000, make: (r, n) => ({ repairs: range(1, n + 1), changes: range(0, n).map((i) => i - n) }), want: ({ repairs }) => repairs.map((_, i) => oneToN(repairs.length - 1 - i)), breaks: 'Walking through the line once per change. It gets shorter, but on average 50,000 repairs are left.', catches: ['line-up-and-add: js, python, cpp'], near: ['line-up-and-add: java'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'About 100,000 repairs the whole time, with changes everywhere in the line.', catches: ['line-up-and-add'] },
  ],
  random: (r, n = 0) => {
    const longest = n ? 100000 : 9, repairs = r.ints(n || r.int(1, 4), 1, longest)
    return { repairs, changes: comeAndGo(r, repairs, n || r.int(1, 4), longest) }
  },
  worst: (n) => ({ repairs: range(0, n).map((i) => n - i), changes: range(0, n).map((i) => (i % 2 ? 1 : -1)) }),

  approaches: [
    {
      id: 'line-up-and-add',
      name: 'Keep the line sorted, add up anew',
      time: 'O(n · q)', space: 'O(n)',
      growth: false,
      cost: 'The place of a change is found with a binary search. But then everything behind it moves by one place, and the walk over all n repairs happens after each of the q changes.',
      idea: [
        'Keep the repairs in a sorted list. A new one goes in where it belongs, one that is withdrawn is taken out.',
        'After each change walk through the list once. `finish` says when the current repair is done, and it is added to the sum of all waiting times.',
      ],
      right: 'The mechanic works in exactly this order, so `finish` is the time at which a bicycle is ready. Every customer on the list is counted once.',
      use: 'For a few thousand repairs, or if the sum is asked for only now and then.',
      views: { line: LINE, ready: READY },
      *steps({ repairs, changes }) {
        let line = [...repairs].sort((a, b) => a - b)
        const answer = []
        yield { at: 'sort', say: `Sort the repairs: ${line.join(', ')}.`, vars: {}, line: { cells: line }, ready: { cells: [] } }
        for (const c of changes) {
          const { x, at, next, shown } = change(line, c)
          yield { at: c > 0 ? 'in' : 'out', say: c > 0 ? `A repair of ${minutes(x)} comes. ${at === 0 ? 'It is the shortest and goes to the front.' : at === line.length ? 'None is longer, so it goes to the end.' : `It goes in behind the ${shown[at - 1]}, and ${line.length - at === 1 ? 'one repair moves' : `${line.length - at} repairs move`} on.`}` : `One repair of ${minutes(x)} goes.${at < line.length - 1 ? ' The ones behind it move up.' : ''}`, vars: { change: c }, line: { cells: shown, tone: { [c > 0 ? 'now' : 'bad']: [at], pair: range(at + 1, shown.length) } }, ready: { cells: [] } }
          line = next
          const times = ready(line), total = sum(times)
          answer.push(total)
          yield { at: ['walk', 'note'], say: line.length ? `Walk through the line: ${times.join(' + ')}${times.length > 1 ? ` = ${total}` : ''}.` : 'Nobody is left, so the sum is 0.', vars: { change: c, total }, line: { cells: line }, ready: { cells: times, tone: { good: range(0, times.length) } } }
        }
        yield { at: 'end', say: `One sum for each change: ${answer.join(', ')}.`, vars: {}, line: { cells: line }, ready: { cells: [] } }
        return answer
      },
      code: {
        python: `
from bisect import bisect_left, insort


def waiting_times(repairs, changes):
    line = sorted(repairs)               #@ sort
    answer = []
    for c in changes:
        if c > 0:
            insort(line, c)              #@ in
        else:
            del line[bisect_left(line, -c)]  #@ out
        finish = total = 0               #@ walk
        for x in line:                   #@ walk
            finish += x                  #@ walk
            total += finish              #@ walk
        answer.append(total)             #@ note
    return answer                        #@ end
`,
        js: `
function waitingTimes(repairs, changes) {
  const line = [...repairs].sort((a, b) => a - b);  //@ sort
  const answer = [];
  for (const c of changes) {
    const x = Math.abs(c);
    let at = 0, end = line.length;
    while (at < end) {
      const mid = (at + end) >> 1;
      if (line[mid] < x) at = mid + 1;
      else end = mid;
    }
    if (c > 0) line.splice(at, 0, x);               //@ in
    else line.splice(at, 1);                        //@ out
    let finish = 0, total = 0;                      //@ walk
    for (const y of line) {                         //@ walk
      finish += y;                                  //@ walk
      total += finish;                              //@ walk
    }
    answer.push(total);                             //@ note
  }
  return answer;                                    //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static long[] waitingTimes(int[] repairs, int[] changes) {
    int n = repairs.length;
    int[] line = Arrays.copyOf(repairs, n + changes.length);
    Arrays.sort(line, 0, n);                                 //@ sort
    long[] answer = new long[changes.length];
    for (int k = 0; k < changes.length; k++) {
      int x = Math.abs(changes[k]), at = Arrays.binarySearch(line, 0, n, x);
      if (at < 0) at = -at - 1;
      if (changes[k] > 0) {
        System.arraycopy(line, at, line, at + 1, n++ - at);  //@ in
        line[at] = x;                                        //@ in
      } else {
        System.arraycopy(line, at + 1, line, at, --n - at);  //@ out
      }
      long finish = 0, total = 0;                            //@ walk
      for (int i = 0; i < n; i++) {                          //@ walk
        finish += line[i];                                   //@ walk
        total += finish;                                     //@ walk
      }
      answer[k] = total;                                     //@ note
    }
    return answer;                                           //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <cstdlib>
#include <vector>
using namespace std;

vector<long long> waitingTimes(const vector<int>& repairs, const vector<int>& changes) {
  vector<int> line = repairs;
  sort(line.begin(), line.end());                            //@ sort
  vector<long long> answer;
  for (int c : changes) {
    auto at = lower_bound(line.begin(), line.end(), abs(c));
    if (c > 0) line.insert(at, c);                           //@ in
    else line.erase(at);                                     //@ out
    long long finish = 0, total = 0;                         //@ walk
    for (int x : line) {                                     //@ walk
      finish += x;                                           //@ walk
      total += finish;                                       //@ walk
    }
    answer.push_back(total);                                 //@ note
  }
  return answer;                                             //@ end
}
`,
      },
    },
    {
      id: 'only-the-difference',
      name: 'Add only the difference',
      time: 'O((n + q) log m)', space: 'O(m)',
      growth: false,
      cost: 'For q changes and lengths up to m = 100,000. Each change reads and corrects two Fenwick trees, and that takes at most 17 steps each time.',
      idea: [
        'One new repair of x minutes changes little. Its own customer waits for all repairs up to length x and for his own. All customers with longer repairs wait x minutes more. For the others everything stays as it was.',
        'So two numbers are enough: how many minutes the repairs up to length x take together, and how many repairs are longer. Two Fenwick trees over the lengths 1 to 100,000 give both. One counts the repairs, the other adds up their minutes.',
        'A repair that goes is the same film played backwards. Take it out of the trees first. What it would add to the others is now what the sum loses.',
      ],
      right: 'Repairs of equal length are done in any order, because the sum is the same. Let the new one be the last among them. Then exactly the longer ones stand behind it, and everything up to length x before it. Taking a repair out and putting it in again gives the old list, so both differences have the same size.',
      use: 'The quickest of the three here. It needs a formula for what one value changes, and not every rule has one.',
      views: { line: LINE, facts: { type: 'grid', look: 'table', label: 'what the two trees say' } },
      *steps({ repairs, changes }) {
        let line = [...repairs].sort((a, b) => a - b), total = sum(ready(line))
        const answer = [], none = { rows: [['', ''], ['', '']], top: ['count', 'work'], left: ['up to x', 'longer'] }
        yield { at: 'start', say: `Fill the trees with all repairs, and add up the waiting times once: ${ready(line).join(' + ')}${line.length > 1 ? ` = ${total}` : ''}.`, vars: { total }, line: { cells: line }, facts: none }
        for (const c of changes) {
          const { x, at, next, shown } = change(line, c), before = sum(shown.slice(0, at)), longer = shown.length - at - 1, more = before + x + longer * x
          const facts = (tone) => ({ ...none, rows: [[at, before], [longer, '']], left: [`up to ${x}`, 'longer'], tone }), tone = { [c > 0 ? 'now' : 'bad']: [at], good: range(0, at), pair: range(at + 1, shown.length) }
          yield { at: ['out', 'ask', 'self'], say: `${c > 0 ? `A repair of ${minutes(x)} comes.` : `One repair of ${minutes(x)} goes, so take it out first.`} ${at === 0 ? 'None is done before it' : `Before it ${at === 1 ? 'is one repair' : `are ${at} repairs`} with ${minutes(before)}`}. Its own customer ${c > 0 ? 'waits' : 'waited'} ${at ? `${before} + ${x} = ` : ''}${before + x}.`, vars: { x, total }, line: { cells: shown, tone }, facts: facts({ good: [[0, 1]] }) }
          const old = total
          total += Math.sign(c) * more
          line = next
          answer.push(total)
          yield { at: ['others', 'in'], say: `${longer === 0 ? 'None is longer.' : `${longer === 1 ? 'One longer repair is' : `${longer} longer ones are`} done ${minutes(x)} ${c > 0 ? 'later' : 'earlier'}${longer > 1 ? ` each, that is ${longer * x}` : ''}.`} ${old} ${c > 0 ? '+' : '−'} ${before + x}${longer ? ` ${c > 0 ? '+' : '−'} ${longer * x}` : ''} = ${total}.`, vars: { x, total }, line: { cells: shown, tone }, facts: facts({ good: [[0, 1]], pair: [[1, 0]] }) }
        }
        yield { at: 'end', say: `Nothing was added up twice. The sums: ${answer.join(', ')}.`, vars: { total }, line: { cells: line }, facts: none }
        return answer
      },
      code: {
        python: `
def waiting_times(repairs, changes):
    longest = 100000
    count, work = [0] * (longest + 1), [0] * (longest + 1)

    def put(x, way):
        i = x
        while i <= longest:
            count[i] += way
            work[i] += way * x
            i += i & -i

    finish = total = 0
    for x in sorted(repairs):                 #@ start
        put(x, 1)                             #@ start
        finish += x                           #@ start
        total += finish                       #@ start
    people, answer = len(repairs), []
    for c in changes:
        x, way = abs(c), 1 if c > 0 else -1
        if way < 0:                           #@ out
            put(x, -1)                        #@ out
            people -= 1                       #@ out
        up_to = before = 0
        i = x
        while i > 0:                          #@ ask
            up_to += count[i]                 #@ ask
            before += work[i]                 #@ ask
            i -= i & -i                       #@ ask
        total += way * (before + x)           #@ self
        total += way * (people - up_to) * x   #@ others
        if way > 0:                           #@ in
            put(x, 1)                         #@ in
            people += 1                       #@ in
        answer.append(total)
    return answer                             #@ end
`,
        js: `
function waitingTimes(repairs, changes) {
  const longest = 100000;
  const count = new Array(longest + 1).fill(0), work = new Array(longest + 1).fill(0);
  const put = (x, way) => {
    for (let i = x; i <= longest; i += i & -i) {
      count[i] += way;
      work[i] += way * x;
    }
  };
  let finish = 0, total = 0, people = repairs.length;
  for (const x of [...repairs].sort((a, b) => a - b)) {  //@ start
    put(x, 1);                                           //@ start
    finish += x;                                         //@ start
    total += finish;                                     //@ start
  }
  return changes.map((c) => {
    const x = Math.abs(c), way = Math.sign(c);
    if (way < 0) {                                       //@ out
      put(x, -1);                                        //@ out
      people--;                                          //@ out
    }
    let upTo = 0, before = 0;
    for (let i = x; i > 0; i -= i & -i) {                //@ ask
      upTo += count[i];                                  //@ ask
      before += work[i];                                 //@ ask
    }
    total += way * (before + x);                         //@ self
    total += way * (people - upTo) * x;                  //@ others
    if (way > 0) {                                       //@ in
      put(x, 1);                                         //@ in
      people++;                                          //@ in
    }
    return total;                                        //@ end
  });
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static final int LONGEST = 100000;

  static void put(int[] count, long[] work, int x, int way) {
    for (int i = x; i <= LONGEST; i += i & -i) {
      count[i] += way;
      work[i] += way * x;
    }
  }

  static long[] waitingTimes(int[] repairs, int[] changes) {
    int[] count = new int[LONGEST + 1], line = repairs.clone();
    long[] work = new long[LONGEST + 1], answer = new long[changes.length];
    long finish = 0, total = 0;
    int people = repairs.length;
    Arrays.sort(line);                           //@ start
    for (int x : line) {                         //@ start
      put(count, work, x, 1);                    //@ start
      finish += x;                               //@ start
      total += finish;                           //@ start
    }
    for (int k = 0; k < changes.length; k++) {
      int x = Math.abs(changes[k]), way = changes[k] > 0 ? 1 : -1;
      if (way < 0) {                             //@ out
        put(count, work, x, -1);                 //@ out
        people--;                                //@ out
      }
      long upTo = 0, before = 0;
      for (int i = x; i > 0; i -= i & -i) {      //@ ask
        upTo += count[i];                        //@ ask
        before += work[i];                       //@ ask
      }
      total += way * (before + x);               //@ self
      total += way * (people - upTo) * x;        //@ others
      if (way > 0) {                             //@ in
        put(count, work, x, 1);                  //@ in
        people++;                                //@ in
      }
      answer[k] = total;
    }
    return answer;                               //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <cstdlib>
#include <vector>
using namespace std;

vector<long long> waitingTimes(const vector<int>& repairs, const vector<int>& changes) {
  const int longest = 100000;
  vector<long long> count(longest + 1), work(longest + 1), answer;
  auto put = [&](int x, int way) {
    for (int i = x; i <= longest; i += i & -i) {
      count[i] += way;
      work[i] += way * x;
    }
  };
  vector<int> line = repairs;
  long long finish = 0, total = 0, people = repairs.size();
  sort(line.begin(), line.end());              //@ start
  for (int x : line) {                         //@ start
    put(x, 1);                                 //@ start
    finish += x;                               //@ start
    total += finish;                           //@ start
  }
  for (int c : changes) {
    int x = abs(c), way = c > 0 ? 1 : -1;
    if (way < 0) {                             //@ out
      put(x, -1);                              //@ out
      people--;                                //@ out
    }
    long long upTo = 0, before = 0;
    for (int i = x; i > 0; i -= i & -i) {      //@ ask
      upTo += count[i];                        //@ ask
      before += work[i];                       //@ ask
    }
    total += way * (before + x);               //@ self
    total += way * (people - upTo) * x;        //@ others
    if (way > 0) {                             //@ in
      put(x, 1);                               //@ in
      people++;                                //@ in
    }
    answer.push_back(total);
  }
  return answer;                               //@ end
}
`,
      },
    },
    {
      id: 'three-facts-in-each-part',
      name: 'Three facts in each part of a tree',
      time: 'O((n + q) log (n + q))', space: 'O(n + q)',
      growth: false,
      cost: 'There are at most n + q different lengths, here 200,000, so the tree has 18 levels above its leaves. A change joins one part on each level again.',
      idea: [
        'Cut the lengths in two: short ones on the left, long ones on the right. What does the waiting time of both together look like? Left and right have their own sums. And everybody on the right waits for all the work on the left, in addition.',
        'So a part has to know three facts: how many repairs it has, how many minutes they take, and how long their customers wait if only this part is done. Joined: `waiting = left + right + minutes of the left · repairs of the right`.',
        'A segment tree keeps these facts for halves, quarters and so on. Each leaf is one length that occurs. k repairs of x minutes wait x + 2x + … + kx together. A change touches one leaf and everything above it, and the answer stands at the top.',
      ],
      right: 'Within the left part nobody waits for the right one, because all repairs there are shorter. Within the right part the order stays the same, only the start is later, by the same time for each customer. So nothing but the three facts of both parts is needed.',
      use: 'Also when parts are asked for, such as only repairs up to one hour, or when no formula for a single change comes to mind.',
      views: { parts: { type: 'intervals', label: 'below: repairs × length, above: waiting time' }, join: { type: 'grid', label: 'facts of the parts in this step' } },
      *steps({ repairs, changes }) {
        const lengths = [...new Set([...repairs, ...changes.map(Math.abs)])].sort((a, b) => a - b), answer = []
        let size = 1
        while (size < lengths.length) size *= 2
        const levelOf = (i) => 31 - Math.clz32(i), wide = (i) => size / 2 ** levelOf(i), start = (i) => (i - 2 ** levelOf(i)) * wide(i)
        const facts = Array.from({ length: 2 * size }, () => [0, 0, 0]), all = range(1, 2 * size), used = (i) => start(i) < lengths.length
        const leaf = (i, more) => { const k = facts[i][0] + more, x = lengths[i - size]; facts[i] = [k, k * x, ((k * (k + 1)) / 2) * x] }
        const join = (i) => { const [a, b] = [facts[2 * i], facts[2 * i + 1]]; facts[i] = [a[0] + b[0], a[1] + b[1], a[2] + b[2] + a[1] * b[0]] }
        const name = (i) => { const a = lengths[start(i)], b = lengths[Math.min(lengths.length, start(i) + wide(i)) - 1]; return a === b ? `length ${a}` : `lengths ${a} to ${b}` }
        let ready = size
        const draw = (at, say, vars, tone, rows) => ({
          at, say, vars,
          parts: { bars: all.map((i) => [start(i), start(i) + wide(i), !used(i) || i < ready ? '' : i >= size ? `${facts[i][0]}×${lengths[i - size]}` : `${facts[i][2]}`]), row: all.map(levelOf), tone: Object.fromEntries(Object.entries({ ...tone, gone: all.filter((i) => !used(i)) }).map(([t, list]) => [t, list.map((i) => i - 1)])) },
          join: { rows: rows.map((r) => r[1]), left: rows.map((r) => r[0]), top: ['count', 'work', 'wait'], tone: rows.length === 3 ? { pair: [[0, 1], [1, 0]], now: [[2, 2]] } : {} },
        })
        const three = (i) => [['left', facts[2 * i]], ['right', facts[2 * i + 1]], ['both', facts[i]]]
        const sentence = (i) => { const [a, b] = [facts[2 * i], facts[2 * i + 1]]; return `${a[2]} on the left, ${b[2]} on the right${b[0] === 0 || a[0] === 0 ? '. Nobody has to wait for the other side' : `, and ${b[0] === 1 ? 'one on the right waits' : `${b[0]} on the right wait`} ${a[1]} longer${b[0] > 1 ? ' each' : ''}`}: ${facts[i][2]}.` }
        for (const x of repairs) leaf(size + lengths.indexOf(x), 1)
        const one = range(size, 2 * size).find((i) => facts[i][0])
        yield draw('leaves', `One leaf for each length that ever occurs: ${lengths.join(', ')}. Those that come later have 0 repairs now.`, {}, { now: range(size, size + lengths.length) }, [[name(one), facts[one]]])
        if (size > 1) {
          for (let i = size - 1; i > 1; i--) join(i)
          ready = 2
          if (size > 2) yield draw('join', 'Join two parts at a time, up to the two halves. Each bar above shows how long its own customers wait.', {}, { now: range(2, size) }, [['left half', facts[2]], ['right half', facts[3]]])
          join(1)
          ready = 1
          yield draw('join', `The whole line: ${sentence(1)}`, {}, { now: [1], pair: [2, 3] }, three(1))
        }
        for (const c of changes) {
          let i = size + lengths.indexOf(Math.abs(c))
          leaf(i, Math.sign(c))
          const k = facts[i][0]
          yield draw('leaf', `${c > 0 ? 'One more' : 'One less'} of length ${Math.abs(c)}. ${k === 0 ? 'None is left there, so nobody waits.' : k === 1 ? `It is the only one of its length and waits ${minutes(facts[i][2])}.` : `Now there are ${k}. Alone they wait ${range(1, Math.min(k, 4) + 1).map((j) => j * Math.abs(c)).join(' + ')}${k > 4 ? ' + …' : ''} = ${facts[i][2]} minutes.`}`, { change: c }, { now: [i] }, [[name(i), facts[i]]])
          for (i >>= 1; i > 0; i >>= 1) {
            join(i)
            yield draw(i === 1 ? ['up', 'top'] : 'up', `${i === 1 ? 'All' : name(i).replace('l', 'L')}: ${used(2 * i + 1) ? sentence(i) : `there is no length on the right, so it stays at ${facts[i][2]}.`}`, { change: c }, { now: [i], pair: [2 * i, 2 * i + 1].filter(used) }, three(i))
          }
          answer.push(facts[1][2])
        }
        yield draw('end', `What stood at the top after each change: ${answer.join(', ')}.`, {}, { good: [1] }, [['all', facts[1]]])
        return answer
      },
      code: {
        python: `
def waiting_times(repairs, changes):
    lengths = sorted(set(repairs) | {abs(c) for c in changes})
    leaf = {}
    size = 1
    while size < len(lengths):
        size *= 2
    count, work, waiting = [0] * (2 * size), [0] * (2 * size), [0] * (2 * size)
    for i, x in enumerate(lengths, size):             #@ leaves
        leaf[x] = i                                   #@ leaves
    for x in repairs:                                 #@ leaves
        count[leaf[x]] += 1                           #@ leaves
    for x, i in leaf.items():                         #@ leaves
        k = count[i]                                  #@ leaves
        work[i], waiting[i] = k * x, k * (k + 1) // 2 * x   #@ leaves
    for i in range(size - 1, 0, -1):                  #@ join
        a, b = 2 * i, 2 * i + 1                       #@ join
        count[i] = count[a] + count[b]                #@ join
        work[i] = work[a] + work[b]                   #@ join
        waiting[i] = waiting[a] + waiting[b] + work[a] * count[b]   #@ join
    answer = []
    for c in changes:
        x = abs(c)
        i = leaf[x]
        k = count[i] + (1 if c > 0 else -1)           #@ leaf
        w, t = k * x, k * (k + 1) // 2 * x            #@ leaf
        count[i], work[i], waiting[i] = k, w, t       #@ leaf
        while i > 1:                                  #@ up
            other = i ^ 1                             #@ up
            # an odd place is a right part, so the other one holds the shorter repairs
            extra = work[other] * k if i & 1 else w * count[other]  #@ up
            t += waiting[other] + extra               #@ up
            k += count[other]                         #@ up
            w += work[other]                          #@ up
            i >>= 1                                   #@ up
            count[i], work[i], waiting[i] = k, w, t   #@ up
        answer.append(waiting[1])                     #@ top
    return answer                                     #@ end
`,
        js: `
function waitingTimes(repairs, changes) {
  const all = [...repairs, ...changes.map(Math.abs)];
  const lengths = [...new Set(all)].sort((a, b) => a - b);
  let size = 1;
  while (size < lengths.length) size *= 2;
  const leaf = new Map(lengths.map((x, i) => [x, size + i]));
  const count = new Array(2 * size).fill(0);
  const work = new Array(2 * size).fill(0), waiting = new Array(2 * size).fill(0);

  const put = (x, way) => {
    const i = leaf.get(x);
    const k = (count[i] += way);
    work[i] = k * x;
    waiting[i] = ((k * (k + 1)) / 2) * x;
    return i;
  };
  const join = (i) => {
    const a = 2 * i, b = 2 * i + 1;
    count[i] = count[a] + count[b];
    work[i] = work[a] + work[b];
    waiting[i] = waiting[a] + waiting[b] + work[a] * count[b];
  };

  for (const x of repairs) put(x, 1);               //@ leaves
  for (let i = size - 1; i > 0; i--) join(i);       //@ join
  return changes.map((c) => {
    let i = put(Math.abs(c), Math.sign(c));         //@ leaf
    for (i >>= 1; i > 0; i >>= 1) join(i);          //@ up
    return waiting[1];                              //@ top end
  });
}
`,
        java: `
import java.util.Arrays;
import java.util.stream.IntStream;

class Solution {
  static int[] count;
  static long[] work, waiting;

  static void put(int i, int x, int way) {
    long k = count[i] += way;
    work[i] = k * x;
    waiting[i] = k * (k + 1) / 2 * x;
  }

  static void join(int i) {
    int a = 2 * i, b = 2 * i + 1;
    count[i] = count[a] + count[b];
    work[i] = work[a] + work[b];
    waiting[i] = waiting[a] + waiting[b] + work[a] * count[b];
  }

  static int leaf(int[] lengths, int size, int x) {
    return size + Arrays.binarySearch(lengths, x);
  }

  static long[] waitingTimes(int[] repairs, int[] changes) {
    IntStream later = Arrays.stream(changes).map(Math::abs);
    IntStream all = IntStream.concat(Arrays.stream(repairs), later);
    int[] lengths = all.sorted().distinct().toArray();
    int size = 1;
    while (size < lengths.length) size *= 2;
    count = new int[2 * size];
    work = new long[2 * size];
    waiting = new long[2 * size];
    for (int x : repairs) put(leaf(lengths, size, x), x, 1);     //@ leaves
    for (int i = size - 1; i > 0; i--) join(i);                  //@ join
    long[] answer = new long[changes.length];
    for (int k = 0; k < changes.length; k++) {
      int x = Math.abs(changes[k]), i = leaf(lengths, size, x);
      put(i, x, changes[k] > 0 ? 1 : -1);                        //@ leaf
      for (i >>= 1; i > 0; i >>= 1) join(i);                     //@ up
      answer[k] = waiting[1];                                    //@ top
    }
    return answer;                                               //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <cstdlib>
#include <vector>
using namespace std;

vector<long long> waitingTimes(const vector<int>& repairs, const vector<int>& changes) {
  vector<int> lengths = repairs;
  for (int c : changes) lengths.push_back(abs(c));
  sort(lengths.begin(), lengths.end());
  lengths.erase(unique(lengths.begin(), lengths.end()), lengths.end());
  int size = 1;
  while (size < (int)lengths.size()) size *= 2;
  struct Part { long long count = 0, work = 0, waiting = 0; };
  vector<Part> tree(2 * size);

  auto put = [&](int x, int way) {
    const auto first = lengths.begin();
    int place = lower_bound(first, lengths.end(), x) - first, i = size + place;
    long long k = tree[i].count + way;
    tree[i] = {k, k * x, k * (k + 1) / 2 * x};
    return i;
  };
  auto join = [&](int i) {
    const Part &a = tree[2 * i], &b = tree[2 * i + 1];
    long long waiting = a.waiting + b.waiting + a.work * b.count;
    tree[i] = {a.count + b.count, a.work + b.work, waiting};
  };

  for (int x : repairs) put(x, 1);                    //@ leaves
  for (int i = size - 1; i > 0; i--) join(i);         //@ join
  vector<long long> answer;
  for (int c : changes) {
    int i = put(abs(c), c > 0 ? 1 : -1);              //@ leaf
    for (i >>= 1; i > 0; i >>= 1) join(i);            //@ up
    answer.push_back(tree[1].waiting);                //@ top
  }
  return answer;                                      //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Forgets those who wait behind the new one',
      js: `
function waitingTimes(repairs, changes) {
  const line = [...repairs];
  const sumUpTo = (x) => line.filter((y) => y <= x).reduce((a, b) => a + b, 0);
  let total = 0, finish = 0;
  for (const x of [...line].sort((a, b) => a - b)) {
    finish += x;
    total += finish;
  }
  return changes.map((c) => {
    if (c < 0) line.splice(line.indexOf(-c), 1);
    total += Math.sign(c) * (sumUpTo(Math.abs(c)) + Math.abs(c));
    if (c > 0) line.push(c);
    return total;
  });
}
`,
    },
    {
      name: 'Works in the order of the list',
      js: `
function waitingTimes(repairs, changes) {
  const line = [...repairs];
  return changes.map((c) => {
    if (c > 0) line.push(c);
    else line.splice(line.indexOf(-c), 1);
    let finish = 0, total = 0;
    for (const x of line) {
      finish += x;
      total += finish;
    }
    return total;
  });
}
`,
    },
    {
      name: 'Does the longest repair first',
      js: `
function waitingTimes(repairs, changes) {
  const line = [...repairs];
  return changes.map((c) => {
    if (c > 0) line.push(c);
    else line.splice(line.indexOf(-c), 1);
    line.sort((a, b) => b - a);
    let finish = 0, total = 0;
    for (const x of line) {
      finish += x;
      total += finish;
    }
    return total;
  });
}
`,
    },
    {
      name: 'Counts equal repairs on both sides',
      js: `
function waitingTimes(repairs, changes) {
  const line = [...repairs];
  let total = 0, finish = 0;
  for (const x of [...line].sort((a, b) => a - b)) {
    finish += x;
    total += finish;
  }
  return changes.map((c) => {
    const x = Math.abs(c);
    if (c < 0) line.splice(line.indexOf(x), 1);
    let more = x;
    for (const y of line) {
      if (y <= x) more += y;
      if (y >= x) more += x;
    }
    if (c > 0) line.push(x);
    total += Math.sign(c) * more;
    return total;
  });
}
`,
    },
    {
      name: 'Takes away all repairs of that length',
      js: `
function waitingTimes(repairs, changes) {
  let line = [...repairs];
  return changes.map((c) => {
    if (c > 0) line.push(c);
    else line = line.filter((x) => x !== -c);
    line.sort((a, b) => a - b);
    let finish = 0, total = 0;
    for (const x of line) {
      finish += x;
      total += finish;
    }
    return total;
  });
}
`,
    },
    {
      name: 'Counts the one that leaves among the earlier ones',
      js: `
function waitingTimes(repairs, changes) {
  const line = [...repairs];
  let total = 0, finish = 0;
  for (const x of [...line].sort((a, b) => a - b)) {
    finish += x;
    total += finish;
  }
  return changes.map((c) => {
    const x = Math.abs(c);
    let more = x;
    for (const y of line) more += y <= x ? y : x;
    total += Math.sign(c) * more;
    if (c > 0) line.push(x);
    else line.splice(line.indexOf(x), 1);
    return total;
  });
}
`,
    },
    {
      name: 'Adds up in 32 bits',
      js: `
function waitingTimes(repairs, changes) {
  const line = [...repairs];
  return changes.map((c) => {
    if (c > 0) line.push(c);
    else line.splice(line.indexOf(-c), 1);
    line.sort((a, b) => a - b);
    let finish = 0, total = 0;
    for (const x of line) {
      finish = (finish + x) | 0;
      total = (total + finish) | 0;
    }
    return total;
  });
}
`,
    },
  ],
  mistakes: [
    { title: 'Seeing only the new customer', text: 'A short repair in front costs its own customer little. But everybody behind it gets the bicycle later, and with many customers that is the larger share.', wrong: 'Forgets those who wait behind the new one', shows: { repairs: [5, 8], changes: [1] } },
    { title: 'Counting a repair before itself', text: 'The formula for one repair speaks about all the others. When one goes, take it out of the trees before you ask, or it counts itself as an earlier one. When one comes, ask first and put it in afterwards.', wrong: 'Counts the one that leaves among the earlier ones', shows: { repairs: [4, 6], changes: [-4] } },
    { title: 'Equal lengths on both sides', text: 'Repairs of the same length are either all before the new one or all behind it. Use “up to x” on one side and “longer than x” on the other, then none counts twice.', wrong: 'Counts equal repairs on both sides', shows: { repairs: [3], changes: [3] } },
    { title: 'Withdrawing too much', text: 'With a set of lengths a −x removes every repair of x minutes. A count for each length keeps them apart.', wrong: 'Takes away all repairs of that length', shows: { repairs: [6, 6], changes: [-6] } },
  ],
  questions: [
    { q: 'Why is this a weighted sum?', a: 'A repair keeps its own customer waiting, and everybody behind it. With n repairs the shortest counts n times, the next one n − 1 times and the longest once. Each new value shifts the weights of all shorter ones by one.' },
    { q: 'Why does the mechanic begin with the shortest repair?', a: 'Because that makes the sum as small as it can be. If a longer repair stands directly before a shorter one, swapping the two makes one customer wait longer by the short time and the other shorter by the long time.' },
    { q: 'What if the lengths may be as large as a billion?', a: 'Then a tree with one cell per length is too large. If all changes are known beforehand, give each length that occurs its place in the sorted order, as the third solution does.' },
    { q: 'How do you find the facts that a part has to know?', a: 'Write down what you want to know of two joined parts, here the waiting time. Look which numbers of the two halves occur in it. Each that is missing becomes a fact of its own, until nothing new turns up.' },
  ],
  related: ['best-stretch-inside-a-range', 'range-sums-while-values-change', 'how-many-scored-better', 'the-k-th-number-still-in-the-row'],
}
