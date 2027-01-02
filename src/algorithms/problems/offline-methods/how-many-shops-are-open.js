const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const words = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : String(list[0]))
const abc = (i) => 'ABCDEFGH'[i]
const shopsSaid = (k) => (k === 1 ? '1 shop' : `${k} shops`)
const openAt = (hours, t) => range(0, hours.length).filter((i) => hours[i][0] <= t && t <= hours[i][1])
// The shops as bars, each in a row of its own, and the moment that is looked at
const street = (hours, t, tone = {}) => ({ bars: hours.map(([from, to], i) => [from, to, abc(i)]), row: hours.map((_, i) => i), ...(t === undefined ? {} : { at: { t } }), tone })
const table = (visitors, answer, now = [], good = []) => ({ rows: [[...visitors], [...answer]], top: visitors.map((_, q) => q), left: ['comes at', 'open'], tone: { now: now.flatMap((q) => [[0, q], [1, q]]), good: good.map((q) => [1, q]) } })
const byNumber = (a, b) => a - b

// The two sorted lists once more, with one slip in them
const slip = ({ opens = 'hours.map((h) => h[0]).sort((a, b) => a - b)', closes = 'hours.map((h) => h[1]).sort((a, b) => a - b)', asked = 'visitors', count = 'upTo(opens, t) - upTo(closes, t - 1)' }) => `
function openShops(hours, visitors) {
  const opens = ${opens}, closes = ${closes};
  const upTo = (times, t) => {
    let low = 0, high = times.length;
    while (low < high) {
      const mid = (low + high) >> 1;
      if (times[mid] <= t) low = mid + 1;
      else high = mid;
    }
    return low;
  };
  return ${asked}.map((t) => ${count});
}
`

export default {
  rank: 29036,
  title: 'How many shops are open',
  also: ['number of intervals containing each point', 'flowers in full bloom', 'count active intervals at query times', 'how many ranges cover each query'],
  level: 'medium',
  sections: ['sorting', 'binary-search'],
  parts: { 'offline-methods': 'offline-queries' },
  tags: ['offline queries', 'binary search', 'sorting', 'sweep line', 'intervals'],
  topics: ['searching', 'sorting'],
  about: 'Every shop of a street opens and closes at a time of its own. Say for each visitor how many shops are open at the moment he comes.',

  task: [
    'In a shopping street every shop chooses its own hours. `hours[i] = [opens, closes]` says at which second shop `i` opens its door and at which one it locks it. All times are seconds on one large clock, and each shop opens only once.',
    'Visitors come at the times in the list `visitors`, which is in no special order. A shop takes in everybody who comes from its opening second to its closing second, **both included**.',
    'Return for each visitor how many shops are open at the moment he comes, in the order of the list `visitors`.',
  ],
  call: {
    name: 'openShops',
    takes: {
      hours: { type: 'int[][]', label: 'Hours: [opens, closes]', min: 0, max: 1000000000, least: 1, upTo: 200000, most: 6 },
      visitors: { type: 'int[]', label: 'Visitors, by the time they come', min: 0, max: 1000000000, least: 1, upTo: 200000, most: 6 },
    },
    gives: 'int[]',
    valid({ hours }) {
      for (const h of hours) {
        if (h.length !== 2) return 'Hours: each shop needs two times, when it opens and when it closes.'
        if (h[0] > h[1]) return `Hours: a shop cannot open at ${h[0]} and close at ${h[1]}.`
      }
    },
  },
  examples: [
    { in: { hours: [[3, 9], [1, 4], [6, 12], [4, 7]], visitors: [4, 11, 7, 0] }, out: [3, 1, 3, 0], why: 'At second 4 the shops 3 to 9 and 1 to 4 are open, and the shop 4 to 7 has just opened. At second 11 only the one from 6 to 12 is left.' },
    { in: { hours: [[2, 2], [2, 5]], visitors: [3, 2] }, out: [1, 2], why: 'The first shop is open during second 2 only. The visitor who comes at second 2 finds both open, the other one finds one.' },
  ],
  limits: [
    { is: '1 to 200,000 shops', so: 'Sorting their times is cheap.' },
    { is: '1 to 200,000 visitors', so: 'Asking every shop for every visitor makes 40 billion questions.' },
    { is: 'Times from 0 to 1,000,000,000', so: 'A list with a number for each second would be too long.' },
  ],
  hints: [
    'For one visitor you do not need to know which shops are open, only how many. Which shops are not open when he comes? There are two kinds of them.',
    'Every shop that has closed before had opened before too. So how many are open, if you know how many have opened by now and how many have closed already?',
    'Both numbers can be searched, each in a sorted list of its own. Does it matter that the lists no longer tell which opening belongs to which closing?',
  ],
  asks: {
    views: { street: { type: 'intervals', label: 'hours of the shops' }, visitors: { type: 'grid', look: 'table', label: 'visitors, numbered from 0' } },
    *steps({ hours, visitors }) {
      const answer = visitors.map(() => null)
      yield { say: `${hours.length} shops, A to ${abc(hours.length - 1)}, and ${visitors.length} visitors. When somebody comes, how many shops are open?`, street: street(hours), visitors: table(visitors, answer) }
      for (const [q, t] of visitors.entries()) {
        const open = openAt(hours, t), edge = open.filter((i) => hours[i][1] === t)
        answer[q] = open.length
        yield { say: `Visitor ${q} comes at second ${t}. ${open.length ? `${words(open.map(abc))} ${open.length === 1 ? 'is' : 'are'} open.${edge.length ? ` ${words(edge.map(abc))} closes in this second and still counts.` : ''}` : 'No shop has opened yet.'}`, street: street(hours, t, { good: open }), visitors: table(visitors, answer, [q]) }
      }
    },
  },
  hidden: [
    { name: 'Open for one second', in: { hours: [[5, 5]], visitors: [4, 5, 6] }, breaks: 'Leaving out the opening or the closing second. This shop has only one, and it is both.', catches: ['Closing second does not count', 'Opening second does not count'] },
    { name: 'A short one inside a long one', in: { hours: [[1, 10], [3, 5]], visitors: [6] }, breaks: 'Keeping the closing times in the order of the opening times. The shop that opens first closes last here.', catches: ['Closing times stay unsorted'] },
    { name: 'All have closed again', in: { hours: [[0, 2], [1, 3], [2, 4]], visitors: [9, 4] }, breaks: 'Counting every shop that has opened. At second 9 all three have locked up.', catches: ['Forgets that shops close'] },
    { name: 'Visitors in no order', in: { hours: [[2, 6], [4, 9]], visitors: [8, 1, 5] }, breaks: 'Returning the answers in the order of time and not of the list.', catches: ['Answers in order of time'] },
    { name: 'Shops in no order', in: { hours: [[7, 8], [1, 2], [4, 5]], visitors: [1, 4, 8] }, breaks: 'Halving lists that are not sorted.', catches: ['Opening times stay unsorted'] },
    { name: 'Three with the same hours', in: { hours: [[3, 6], [3, 6], [3, 6]], visitors: [3, 6, 7, 3] }, breaks: 'Treating equal times as one. Three shops open at second 3, and two visitors come then.' },
    { name: 'Open all the time', size: 200000, make: (r, n) => ({ hours: range(0, n).map(() => [0, 1000000000]), visitors: range(0, n).map((i) => (i % 2 ? 1000000000 : 0)) }), want: ({ hours, visitors }) => visitors.map(() => hours.length), breaks: 'Asking every shop for every visitor. All are open from the first second to the last, and somebody comes at both.', catches: ['ask-every-shop', 'Closing second does not count', 'Opening second does not count'] },
    { name: 'Largest size, one opens each second', size: 200000, make: (r, n) => ({ hours: r.shuffle(range(0, n).map((i) => [i, i + (n >> 2)])), visitors: r.list(n, () => r.int(0, n + (n >> 1))) }), want: ({ hours: { length: n }, visitors }) => visitors.map((t) => Math.max(0, Math.min(t, n - 1) - Math.max(0, t - (n >> 2)) + 1)), breaks: 'Asking every shop for every visitor. All shops are open equally long, so a formula gives the answers.', catches: ['ask-every-shop', 'Opening times stay unsorted'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Asking every shop for every visitor. That is 40 billion questions.', catches: ['ask-every-shop', 'Closing times stay unsorted'] },
  ],
  random(r, size) {
    const far = size ? 1000000000 : r.pick([6, 14])
    return { hours: r.list(size ?? r.int(1, 6), () => { const a = r.int(0, far), b = r.int(0, far); return [Math.min(a, b), Math.max(a, b)] }), visitors: r.list(size ?? r.int(1, 6), () => r.int(0, far)) }
  },
  worst: (n) => ({ hours: range(0, n).map((i) => [(i * 37) % 1000, 1000 + ((i * 53) % 1000)]), visitors: range(0, n).map((i) => (i * 71) % 2000) }),

  approaches: [
    {
      id: 'ask-every-shop',
      name: 'Ask every shop for each visitor',
      time: 'O(n · q)', space: 'O(1)', growth: false,
      cost: 'Each of the q visitors looks at all n shops. With 200,000 of both that is 40 billion looks.',
      idea: [
        'A shop is open when it has opened by now and has not closed before now: `opens <= t` and `t <= closes`.',
        'For each visitor go along the whole street and count the doors that are open.',
      ],
      right: 'It is the definition itself, checked for every shop. Nothing is left out and no shop is counted twice, because each has only one pair of times.',
      use: 'For a few visitors, or when you also want to know which shops are open.',
      views: { street: { type: 'intervals', label: 'green: open, grey: closed' }, visitors: { type: 'grid', look: 'table', label: 'visitors, numbered from 0' } },
      *steps({ hours, visitors }) {
        const answer = visitors.map(() => null)
        yield { at: 'begin', say: 'The shops stay in the order of the list. No visitor is served yet.', vars: {}, street: street(hours), visitors: table(visitors, answer) }
        for (const [q, t] of visitors.entries()) {
          const open = openAt(hours, t), shut = range(0, hours.length).filter((i) => !open.includes(i))
          answer[q] = open.length
          yield { at: ['visitor', 'ask', 'note'], say: `Visitor ${q} at second ${t}: all ${shopsSaid(hours.length)} are asked, and ${open.length ? `${words(open.map(abc))} ${open.length === 1 ? 'says' : 'say'} yes` : 'nobody says yes'}.`, vars: { t, open: open.length }, street: street(hours, t, { good: open, gone: shut }), visitors: table(visitors, answer, [q]) }
        }
        yield { at: 'end', say: `That took ${hours.length} · ${visitors.length} = ${hours.length * visitors.length} questions.`, vars: {}, street: street(hours), visitors: table(visitors, answer, [], range(0, visitors.length)) }
        return answer
      },
      code: {
        python: `
def open_shops(hours, visitors):
    answers = []                                      #@ begin
    for t in visitors:                                #@ visitor
        open_now = 0                                  #@ visitor
        for opens, closes in hours:                   #@ ask
            if opens <= t <= closes:                  #@ ask
                open_now += 1
        answers.append(open_now)                      #@ note
    return answers                                    #@ end
`,
        js: `
function openShops(hours, visitors) {
  const answers = [];                                 //@ begin
  for (const t of visitors) {                         //@ visitor
    let openNow = 0;                                  //@ visitor
    for (const [opens, closes] of hours) {            //@ ask
      if (opens <= t && t <= closes) openNow++;       //@ ask
    }
    answers.push(openNow);                            //@ note
  }
  return answers;                                     //@ end
}
`,
        java: `
class Solution {
  static int[] openShops(int[][] hours, int[] visitors) {
    int[] answers = new int[visitors.length];         //@ begin
    for (int q = 0; q < visitors.length; q++) {       //@ visitor
      int t = visitors[q], openNow = 0;               //@ visitor
      for (int[] shop : hours) {                      //@ ask
        if (shop[0] <= t && t <= shop[1]) openNow++;  //@ ask
      }
      answers[q] = openNow;                           //@ note
    }
    return answers;                                   //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> openShops(const vector<vector<int>>& hours, const vector<int>& visitors) {
  vector<int> answers;                                //@ begin
  for (int t : visitors) {                            //@ visitor
    int openNow = 0;                                  //@ visitor
    for (const auto& shop : hours) {                  //@ ask
      if (shop[0] <= t && t <= shop[1]) openNow++;    //@ ask
    }
    answers.push_back(openNow);                       //@ note
  }
  return answers;                                     //@ end
}
`,
      },
    },
    {
      id: 'let-the-clock-run',
      name: 'Sort everything and let the clock run',
      time: 'O((n + q) log (n + q))', space: 'O(n + q)', growth: false,
      cost: 'Two moments for each shop and one for each visitor are sorted, 600,000 in all. After that each one is a single step.',
      idea: [
        'Write all moments on one long list: a door opens, a visitor comes, a door closes. Sort it by time and go through it once, as if the clock were running.',
        'Carry the number of open doors along. Opening adds one, closing takes one away, and a visitor reads the number.',
        'Within the same second doors open first, then visitors come, and doors close last. So both edges count.',
      ],
      right: 'When a visitor is served, exactly those doors have been added that opened by his second, and exactly those taken away that closed in an earlier one. What is left are the doors that are open. Between two moments nothing changes, so no second has to be looked at in which nothing happens.',
      use: 'When more than a number is wanted, for example the largest number of open shops or which ones they are.',
      views: { street: { type: 'intervals', label: 'green: open now' }, moments: { type: 'row', label: 'moments in order of time' }, visitors: { type: 'grid', look: 'table', label: 'visitors, numbered from 0' } },
      *steps({ hours, visitors }) {
        const answer = visitors.map(() => null), moments = []
        hours.forEach(([from, to], i) => moments.push([from, 0, i], [to, 2, i]))
        visitors.forEach((t, q) => moments.push([t, 1, q]))
        moments.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2])
        const times = [...new Set(moments.map((m) => m[0]))], open = new Set()
        yield { at: ['moments', 'sort', 'begin'], say: `${moments.length} moments: ${2 * hours.length} of the shops and ${visitors.length} of the visitors. Sort them by time. They fall into ${times.length} different seconds.`, vars: { openNow: 0 }, street: street(hours), moments: { cells: times }, visitors: table(visitors, answer) }
        for (const [k, t] of times.entries()) {
          const here = moments.filter((m) => m[0] === t), part = (kind) => here.filter((m) => m[1] === kind).map((m) => m[2]), [opened, came, closed] = [part(0), part(1), part(2)], told = []
          for (const i of opened) open.add(i)
          if (opened.length) told.push(`${words(opened.map(abc))} ${opened.length === 1 ? 'opens' : 'open'}`)
          const during = [...open]
          for (const q of came) answer[q] = open.size
          if (came.length) told.push(`${came.length === 1 ? `visitor ${came[0]} finds` : `visitors ${words(came)} find`} ${open.size || 'none'} open`)
          for (const i of closed) open.delete(i)
          if (closed.length) told.push(`${words(closed.map(abc))} ${closed.length === 1 ? 'closes' : 'close'}`)
          yield { at: ['next', ...(opened.length ? ['open'] : []), ...(came.length ? ['read'] : []), ...(closed.length ? ['close'] : [])], say: `Second ${t}: ${told.join(', then ')}.${opened.length + closed.length ? ` Now ${open.size === 0 ? 'none is' : open.size === 1 ? '1 is' : `${open.size} are`} open.` : ''}`, vars: { openNow: open.size }, street: street(hours, t, { good: during }), moments: { cells: times, tone: { now: [k], gone: range(0, k) } }, visitors: table(visitors, answer, came) }
        }
        yield { at: 'end', say: 'The clock has run through once, and each visitor has read his number on the way.', vars: { openNow: open.size }, street: street(hours), moments: { cells: times }, visitors: table(visitors, answer, [], range(0, visitors.length)) }
        return answer
      },
      code: {
        python: `
def open_shops(hours, visitors):
    moments = [(t, 1, q) for q, t in enumerate(visitors)]  #@ moments
    for opens, closes in hours:                       #@ moments
        moments.append((opens, 0, 0))                 #@ moments
        moments.append((closes, 2, 0))                #@ moments
    moments.sort()                                    #@ sort
    answers, open_now = [0] * len(visitors), 0        #@ begin
    for _, kind, q in moments:                        #@ next
        if kind == 0:
            open_now += 1                             #@ open
        elif kind == 1:
            answers[q] = open_now                     #@ read
        else:
            open_now -= 1                             #@ close
    return answers                                    #@ end
`,
        js: `
function openShops(hours, visitors) {
  const pack = (time, kind, q) => (time * 3 + kind) * 262144 + q;
  const moments = visitors.map((t, q) => pack(t, 1, q));  //@ moments
  for (const [opens, closes] of hours) {              //@ moments
    moments.push(pack(opens, 0, 0), pack(closes, 2, 0));  //@ moments
  }
  const sorted = Float64Array.from(moments).sort();   //@ sort
  const answers = new Array(visitors.length).fill(0);  //@ begin
  let openNow = 0;                                    //@ begin
  for (const moment of sorted) {                      //@ next
    const q = moment % 262144, kind = ((moment - q) / 262144) % 3;  //@ next
    if (kind === 0) openNow++;                        //@ open
    else if (kind === 1) answers[q] = openNow;        //@ read
    else openNow--;                                   //@ close
  }
  return answers;                                     //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static long pack(long time, int kind, int q) {
    return (time * 3 + kind) * 262144 + q;
  }

  static int[] openShops(int[][] hours, int[] visitors) {
    long[] moments = new long[2 * hours.length + visitors.length];  //@ moments
    int size = 0, openNow = 0;                        //@ moments
    for (int q = 0; q < visitors.length; q++) moments[size++] = pack(visitors[q], 1, q);  //@ moments
    for (int[] shop : hours) {                        //@ moments
      moments[size++] = pack(shop[0], 0, 0);          //@ moments
      moments[size++] = pack(shop[1], 2, 0);          //@ moments
    }
    Arrays.sort(moments);                             //@ sort
    int[] answers = new int[visitors.length];         //@ begin
    for (long moment : moments) {                     //@ next
      int q = (int) (moment % 262144), kind = (int) (moment / 262144 % 3);  //@ next
      if (kind == 0) openNow++;                       //@ open
      else if (kind == 1) answers[q] = openNow;       //@ read
      else openNow--;                                 //@ close
    }
    return answers;                                   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <array>
#include <vector>
using namespace std;

vector<int> openShops(const vector<vector<int>>& hours, const vector<int>& visitors) {
  vector<array<int, 3>> moments;                      //@ moments
  for (int q = 0; q < (int)visitors.size(); q++) moments.push_back({visitors[q], 1, q});  //@ moments
  for (const auto& shop : hours) {                    //@ moments
    moments.push_back({shop[0], 0, 0});               //@ moments
    moments.push_back({shop[1], 2, 0});               //@ moments
  }
  sort(moments.begin(), moments.end());               //@ sort
  vector<int> answers(visitors.size());               //@ begin
  int openNow = 0;                                    //@ begin
  for (const auto& [time, kind, q] : moments) {       //@ next
    if (kind == 0) openNow++;                         //@ open
    else if (kind == 1) answers[q] = openNow;         //@ read
    else openNow--;                                   //@ close
  }
  return answers;                                     //@ end
}
`,
      },
    },
    {
      id: 'opened-minus-closed',
      name: 'Opened so far minus closed before',
      time: 'O((n + q) log n)', space: 'O(n)', growth: false,
      cost: 'Two lists of n times are sorted. Each visitor then needs two searches by halving, about 36 looks with 200,000 shops.',
      idea: [
        'Count how many shops have opened up to second t, and how many have closed before it. The difference is the number of open ones.',
        'For the first number only the opening times matter, for the second only the closing times. So sort both lists, each for itself, and search in them.',
        'The lists no longer tell which opening belongs to which closing. That does not matter, since nobody asks which shops are open.',
      ],
      right: 'No shop closes before it has opened. So the shops that have closed before t are all among those that have opened by t. Taking them away leaves exactly the shops that have opened and not closed yet.',
      use: 'When only the number is asked for, and visitors may also come in one by one.',
      views: { street: { type: 'intervals', label: 'blue: opened, red: closed before' }, opens: { type: 'row', label: 'opening times, sorted' }, closes: { type: 'row', label: 'closing times, sorted' }, visitors: { type: 'grid', look: 'table', label: 'visitors, numbered from 0' } },
      *steps({ hours, visitors }) {
        const opens = hours.map((h) => h[0]).sort(byNumber), closes = hours.map((h) => h[1]).sort(byNumber), answer = visitors.map(() => null)
        yield { at: 'sort', say: 'Sort the opening times and the closing times, each list for itself. Which ones belong together is forgotten.', vars: {}, street: street(hours), opens: { cells: opens }, closes: { cells: closes }, visitors: table(visitors, answer) }
        for (const [q, t] of visitors.entries()) {
          const a = opens.filter((x) => x <= t).length, b = closes.filter((x) => x < t).length
          const past = range(0, hours.length).filter((i) => hours[i][1] < t), open = openAt(hours, t)
          answer[q] = a - b
          yield { at: ['visitor', 'opened', 'closed', 'note'], say: `Visitor ${q} at second ${t}: ${a || 'none'} ${a < 2 ? 'has' : 'have'} opened by now and ${b || 'none'} closed before. ${a} − ${b} = ${a - b}.`, vars: { t, opened: a, closed: b }, street: street(hours, t, { pair: open, bad: past }), opens: { cells: opens, tone: { pair: range(0, a) } }, closes: { cells: closes, tone: { bad: range(0, b) } }, visitors: table(visitors, answer, [q]) }
        }
        yield { at: 'end', say: 'Two searches for each visitor, and no shop was looked at as a whole.', vars: {}, street: street(hours), opens: { cells: opens }, closes: { cells: closes }, visitors: table(visitors, answer, [], range(0, visitors.length)) }
        return answer
      },
      code: {
        python: `
from bisect import bisect_left, bisect_right

def open_shops(hours, visitors):
    opens = sorted(shop[0] for shop in hours)         #@ sort
    closes = sorted(shop[1] for shop in hours)        #@ sort
    answers = []
    for t in visitors:                                #@ visitor
        opened = bisect_right(opens, t)               #@ opened
        closed = bisect_left(closes, t)               #@ closed
        answers.append(opened - closed)               #@ note
    return answers                                    #@ end
`,
        js: `
function openShops(hours, visitors) {
  const opens = hours.map((shop) => shop[0]).sort((a, b) => a - b);  //@ sort
  const closes = hours.map((shop) => shop[1]).sort((a, b) => a - b);  //@ sort
  const before = (times, t) => {
    let low = 0, high = times.length;
    while (low < high) {
      const mid = (low + high) >> 1;
      if (times[mid] < t) low = mid + 1;
      else high = mid;
    }
    return low;
  };
  const answers = [];
  for (const t of visitors) {                         //@ visitor
    const opened = before(opens, t + 1);              //@ opened
    const closed = before(closes, t);                 //@ closed
    answers.push(opened - closed);                    //@ note
  }
  return answers;                                     //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int before(int[] times, int t) {
    int low = 0, high = times.length;
    while (low < high) {
      int mid = (low + high) / 2;
      if (times[mid] < t) low = mid + 1;
      else high = mid;
    }
    return low;
  }

  static int[] openShops(int[][] hours, int[] visitors) {
    int[] opens = Arrays.stream(hours).mapToInt(shop -> shop[0]).sorted().toArray();  //@ sort
    int[] closes = Arrays.stream(hours).mapToInt(shop -> shop[1]).sorted().toArray();  //@ sort
    int[] answers = new int[visitors.length];
    for (int q = 0; q < visitors.length; q++) {       //@ visitor
      int opened = before(opens, visitors[q] + 1);    //@ opened
      int closed = before(closes, visitors[q]);       //@ closed
      answers[q] = opened - closed;                   //@ note
    }
    return answers;                                   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> openShops(const vector<vector<int>>& hours, const vector<int>& visitors) {
  vector<int> opens, closes, answers;
  for (const auto& shop : hours) {                    //@ sort
    opens.push_back(shop[0]);                         //@ sort
    closes.push_back(shop[1]);                        //@ sort
  }
  sort(opens.begin(), opens.end());                   //@ sort
  sort(closes.begin(), closes.end());                 //@ sort
  for (int t : visitors) {                            //@ visitor
    int opened = upper_bound(opens.begin(), opens.end(), t) - opens.begin();  //@ opened
    int closed = lower_bound(closes.begin(), closes.end(), t) - closes.begin();  //@ closed
    answers.push_back(opened - closed);               //@ note
  }
  return answers;                                     //@ end
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Closing second does not count', js: slip({ count: 'Math.max(0, upTo(opens, t) - upTo(closes, t))' }) },
    { name: 'Opening second does not count', js: slip({ count: 'Math.max(0, upTo(opens, t - 1) - upTo(closes, t - 1))' }) },
    { name: 'Forgets that shops close', js: slip({ count: 'upTo(opens, t)' }) },
    { name: 'Closing times stay unsorted', js: slip({ closes: 'hours.slice().sort((a, b) => a[0] - b[0]).map((h) => h[1])' }) },
    { name: 'Opening times stay unsorted', js: slip({ opens: 'hours.map((h) => h[0])' }) },
    { name: 'Answers in order of time', js: slip({ asked: 'visitors.slice().sort((a, b) => a - b)' }) },
  ],
  mistakes: [
    { title: 'The last second', text: 'A shop that closes at second 8 still takes in whoever comes at 8. So count the closings before t, and not up to t. In the list of moments visitors have to come before the doors that close in the same second.', wrong: 'Closing second does not count', shows: { hours: [[2, 8], [5, 11]], visitors: [8] } },
    { title: 'Sorting only the shops', text: 'If you sort the pairs by their opening, the closing times beside them are in no order. A search by halving needs a list of its own for each.', wrong: 'Closing times stay unsorted', shows: { hours: [[0, 9], [1, 3], [2, 4]], visitors: [5] } },
    { title: 'What has opened may have closed', text: 'The number of openings only ever grows. Without the closings a shop stays open for good, and late visitors get far too large an answer.', wrong: 'Forgets that shops close', shows: { hours: [[1, 2], [4, 6]], visitors: [5] } },
    { title: 'Losing the order of the visitors', text: 'You may serve the visitors in the order of time, but each answer belongs to the place where the visitor stands in the list.', wrong: 'Answers in order of time', shows: { hours: [[3, 5]], visitors: [4, 1] } },
  ],
  questions: [
    { q: 'How do I find the moment with the most open shops?', a: 'Let the clock run and keep the largest number you see. It can only be reached at an opening, so no other second has to be checked.' },
    { q: 'What if a shop opens several times?', a: 'Put each of its openings in as a pair of its own. As long as the hours of one shop do not overlap, it is never counted twice.' },
    { q: 'What if I also want to know which shops are open?', a: 'Then the two lists are not enough, because they have forgotten what belongs together. Let the clock run and keep the open shops in a set. Writing all of them down for each visitor can take long, since every answer may hold every shop.' },
    { q: 'Could I keep a counter for each second instead?', a: 'For a clock with few seconds, yes: add 1 at the opening, take 1 away right after the closing, and make running totals. With a billion seconds the list would be too large. Then number only the seconds at which something happens.' },
  ],
  related: ['smallest-range-around-each-point', 'how-many-rooms-are-needed', 'cost-to-bring-all-to-one-height-many-questions', 'in-which-strip-does-a-point-lie'],
}
