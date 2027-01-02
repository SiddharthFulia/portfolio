const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const sum = (list) => list.reduce((x, y) => x + y, 0)
// The camps on a circle, camp 0 at the top, clockwise
const circle = (n) => range(0, n).map((i) => [2 + 1.9 * Math.sin((2 * Math.PI * i) / n), 1 - Math.cos((2 * Math.PI * i) / n)].map((x) => Math.round(x * 100) / 100))
const picture = (pieces) => ({ nodes: range(0, pieces.length), edges: pieces.map((km, i) => [i, (i + 1) % pieces.length, km]), pos: circle(pieces.length) })
// The pieces from one camp to another, clockwise
const along = (n, a, b) => { const list = []; for (let i = a; i !== b; i = (i + 1) % n) list.push([i, (i + 1) % n]); return list }
const ride = (r, n) => [r.int(0, n - 1), r.int(0, n - 1)]
// The best solution with some lines changed, for the wrong answers
const changed = ({ ring = 'ring', way = 'Math.abs(from[a] - from[b])', least = 'Math.min(way, ring - way)', first = '' }) => `
function shorterWays(pieces, rides) {
  const from = [0];
  for (const km of pieces) from.push(from.at(-1) + km);
  const ring = from.pop();
  return rides.map(([a, b]) => {
    ${first}
    const way = ${way}, whole = ${ring};
    return ${least.replaceAll('ring', 'whole')};
  });
}
`

export default {
  rank: 16007,
  title: 'Shorter way round a ring road',
  also: ['distance on a circle', 'circular distance', 'two directions round a ring'],
  level: 'easy',
  sections: ['arrays'],
  parts: { 'shortest-paths': 'best-place' },
  tags: ['prefix sums', 'maths'],
  topics: ['arrays'],
  about: 'One road runs round a lake, with up to 120,000 camps beside it. For many rides, say how long the shorter direction is.',

  task: [
    'A single road runs all the way round a lake. Beside it lie `n` camps, numbered clockwise from 0 to `n - 1`. `pieces[i]` is the length of the road from camp `i` to the next one in metres, and the last piece leads from camp `n - 1` back to camp 0.',
    'Each entry `[a, b]` of `rides` is a ride by bike from camp `a` to camp `b`. You can set off in either direction.',
    'Return the length of the shorter direction for every ride, in the order of the list. Who wants to get to the camp where they are rides 0 metres.',
  ],
  call: {
    name: 'shorterWays',
    takes: {
      pieces: { type: 'int[]', label: 'Metres to the next camp', min: 1, max: 1000000000, least: 2, upTo: 120000, most: 8 },
      rides: { type: 'int[][]', label: 'Rides [from, to]', min: 0, max: 119999, least: 1, upTo: 120000, most: 5, width: 2 },
    },
    gives: 'long[]',
    valid({ pieces, rides }) {
      for (const [a, b] of rides) if (a >= pieces.length || b >= pieces.length) return `There is no camp ${Math.max(a, b)}. The last one is ${pieces.length - 1}.`
    },
  },
  examples: [
    { in: { pieces: [4, 24, 2, 7, 5, 3], rides: [[1, 2], [5, 1], [4, 2], [3, 3]] }, out: [21, 7, 9, 0], why: 'From 1 to 2 there is one piece of 24 metres. The other direction has five pieces, but only 4 + 3 + 5 + 7 + 2 = 21 metres. From 5 to 1 it is 3 + 4 over camp 0, and from 4 back to 2 it is 7 + 2. The last ride ends where it begins.' },
    { in: { pieces: [8, 5], rides: [[0, 1], [1, 0]] }, out: [5, 5], why: 'With two camps there are still two directions. The second piece is the shorter one, there and back.' },
  ],
  limits: [
    { is: '2 to 120,000 camps', so: 'There is always more than one direction.', met: ({ pieces }) => pieces.length === 120000 || pieces.length === 2 },
    { is: '1 to 120,000 rides', so: 'Driving round the lake for each of them makes 14 billion pieces. Prepare something once.' },
    { is: 'Each piece has 1 to 1,000,000,000 metres', so: 'The whole ring can have 120 trillion metres. Use 64 bits for the sums.', met: ({ pieces }) => pieces.includes(1) || pieces.includes(1000000000) },
  ],
  hints: [
    'If you know the length of the whole ring and the length of one direction, what is the other one?',
    'Note for each camp how far it is from camp 0, clockwise. How do you get the way between two camps out of two such numbers?',
  ],
  asks: {
    views: { lake: { type: 'graph', label: 'camps round the lake, with metres' } },
    *steps({ pieces }) {
      const n = pieces.length, draw = (says, paths = {}, tone = {}, vars = {}) => ({ say: says, vars, lake: { ...picture(pieces), paths, tone } })
      yield draw('Six camps on one road round a lake. Camp 0 is at the top, and the numbers go clockwise.')
      yield draw('From 1 to 2 it is one piece, but this piece has 24 metres.', { bad: along(n, 1, 2) }, { now: [1], good: [2] }, { metres: 24 })
      yield draw('The other direction has five pieces and only 21 metres. So the answer is 21.', { good: along(n, 2, 1) }, { now: [1], good: [2] }, { metres: 21 })
      yield draw('From 5 to 1 the shorter direction goes over camp 0, where the numbers begin again: 3 + 4 = 7.', { good: along(n, 5, 1) }, { now: [5], good: [1] }, { metres: 7 })
    },
  },
  hidden: [
    { name: 'Two camps', in: { pieces: [6, 11], rides: [[1, 0], [0, 0]] }, breaks: 'Forgetting that two pieces join the same two camps. The answers are 6 and 0.', catches: ['Forgets the last piece'] },
    { name: 'Both directions equally long', in: { pieces: [5, 3, 4, 4], rides: [[2, 0]] }, breaks: 'Asking for a shorter direction and finding none. Both have 8 metres, so the answer is 8.' },
    { name: 'The larger number first', in: { pieces: [3, 2, 6, 1, 9], rides: [[3, 1], [4, 0], [2, 1]] }, breaks: 'Subtracting without looking which camp comes first. A length below 0 is never right.', catches: ['Subtracts in the order of the ride'] },
    { name: 'One very long piece', in: { pieces: [1, 1, 1, 70, 1, 1, 1], rides: [[3, 4], [0, 5], [4, 2]] }, breaks: 'Counting pieces in place of metres. From 3 to 4 all six short pieces together are better than the long one.', catches: ['Takes the direction with fewer pieces'] },
    { name: 'There and back again', in: { pieces: [10, 20, 30], rides: [[0, 0], [1, 1], [2, 2]] }, breaks: 'Going once round the lake to get to the same camp. It is 0 each time.', catches: ['Rides once round to the same camp'] },
    { name: 'Long pieces', in: { pieces: [1000000000, 1000000000, 1000000000, 1000000000, 1000000000, 1], rides: [[0, 3], [1, 4], [5, 2]] }, breaks: 'Adding up in 32 bits. Three pieces are already more than 2,147,483,647.', catches: ['Adds up in 32 bits'] },
    { name: 'Forty camps', size: 40, make: (r, n) => ({ pieces: r.ints(n, 1, 99), rides: r.list(60, () => ride(r, n)) }), breaks: 'Being right only for rides that do not pass camp 0.', catches: ['Always rides clockwise', 'Forgets the last piece'] },
    { name: 'Largest size, by chance', size: 120000, make: 'random', breaks: 'Adding up piece by piece for each ride, 14 billion pieces in all.', catches: ['piece-by-piece'] },
    { name: 'Largest size, across the lake', size: 120000, make: 'worst', breaks: 'The same, with the longest pieces there are. Each direction has about 60 trillion metres.', catches: ['piece-by-piece', 'Adds up in 32 bits'] },
  ],
  random(r, n) {
    if (n) return { pieces: r.ints(n, 1, 1000000000), rides: r.list(n, () => ride(r, n)) }
    const camps = r.int(2, 7), pieces = r.ints(camps, 1, 9)
    if (r.chance(0.5)) pieces[r.int(0, camps - 1)] = r.int(20, 60)
    return { pieces, rides: r.list(r.int(1, 4), () => ride(r, camps)) }
  },
  worst: (n) => ({ pieces: Array(n).fill(1000000000), rides: range(0, n).map((i) => [i, (i + (n >> 1)) % n]) }),

  approaches: [
    {
      id: 'piece-by-piece',
      name: 'Ride in both directions',
      time: 'O(n · q)', space: 'O(1)', growth: false,
      cost: 'For each of the q rides all n pieces are added up once, some of them for one direction and the rest for the other. With 120,000 camps and as many rides that is 14 billion additions.',
      idea: [
        'Start at camp `a` and go clockwise, piece by piece, until you are at camp `b`. Then you know the first direction.',
        'Go on from `b`, still clockwise, until you are back at `a`. These are the pieces that the other direction uses, only the other way round. Take the smaller sum.',
      ],
      right: 'On a ring there are only two ways between two camps, and together they use every piece exactly once. Both are added up, so the smaller sum is the answer. If both camps are the same, no piece is added at all, and it stays 0.',
      use: 'For a few rides, or when the pieces change between two rides.',
      views: { lake: { type: 'graph', label: 'blue: clockwise, violet: the other way' }, answer: { type: 'row', label: 'answers' } },
      *steps({ pieces, rides }) {
        const n = pieces.length, answer = [], draw = (at, says, vars, paths = {}, tone = {}, cells = {}) => ({ at, say: says, vars, lake: { ...picture(pieces), paths, tone }, answer: { cells: [...answer], tone: cells } })
        for (const [a, b] of rides) {
          if (a === b) { answer.push(0); yield draw(['begin', 'less'], `From ${a} to ${a} no piece is added. The answer is 0.`, { clockwise: 0, rest: 0 }, {}, { now: [a] }, { now: [answer.length - 1] }); continue }
          const one = sum(along(n, a, b).map(([i]) => pieces[i])), two = sum(along(n, b, a).map(([i]) => pieces[i])), list = (x, y) => along(n, x, y).map(([i]) => pieces[i]).join(' + ')
          yield draw(['begin', 'forward'], `From ${a} clockwise to ${b}: ${list(a, b)}${along(n, a, b).length > 1 ? ` = ${one}` : ''}.`, { clockwise: one, rest: 0 }, { pair: along(n, a, b) }, { now: [a], good: [b] })
          answer.push(Math.min(one, two))
          yield draw(['back', 'less'], `On from ${b} to ${a}: ${list(b, a)}${along(n, b, a).length > 1 ? ` = ${two}` : ''}. ${one === two ? 'Both are equal' : `${Math.min(one, two)} is less`}.`, { clockwise: one, rest: two }, { pair: along(n, a, b), kept: along(n, b, a) }, { now: [a], good: [b] }, { now: [answer.length - 1] })
        }
        yield draw('end', `All rides are measured: ${answer.join(', ')}.`, {})
        return answer
      },
      code: {
        python: `
def shorter_ways(pieces, rides):
    answer = []
    for a, b in rides:
        clockwise = rest = 0                         #@ begin
        camp = a                                     #@ begin
        while camp != b:
            clockwise += pieces[camp]                #@ forward
            camp = (camp + 1) % len(pieces)          #@ forward
        while camp != a:
            rest += pieces[camp]                     #@ back
            camp = (camp + 1) % len(pieces)          #@ back
        answer.append(min(clockwise, rest))          #@ less
    return answer                                    #@ end
`,
        js: `
function shorterWays(pieces, rides) {
  const answer = [];
  for (const [a, b] of rides) {
    let clockwise = 0, rest = 0, camp = a;           //@ begin
    while (camp !== b) {
      clockwise += pieces[camp];                     //@ forward
      camp = (camp + 1) % pieces.length;             //@ forward
    }
    while (camp !== a) {
      rest += pieces[camp];                          //@ back
      camp = (camp + 1) % pieces.length;             //@ back
    }
    answer.push(Math.min(clockwise, rest));          //@ less
  }
  return answer;                                     //@ end
}
`,
        java: `
class Solution {
  static long[] shorterWays(int[] pieces, int[][] rides) {
    long[] answer = new long[rides.length];
    for (int i = 0; i < rides.length; i++) {
      long clockwise = 0, rest = 0;                  //@ begin
      int camp = rides[i][0];                        //@ begin
      while (camp != rides[i][1]) {
        clockwise += pieces[camp];                   //@ forward
        camp = (camp + 1) % pieces.length;           //@ forward
      }
      while (camp != rides[i][0]) {
        rest += pieces[camp];                        //@ back
        camp = (camp + 1) % pieces.length;           //@ back
      }
      answer[i] = Math.min(clockwise, rest);         //@ less
    }
    return answer;                                   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<long long> shorterWays(const vector<int>& pieces, const vector<vector<int>>& rides) {
  vector<long long> answer;
  int n = pieces.size();
  for (const auto& ride : rides) {
    long long clockwise = 0, rest = 0;               //@ begin
    int camp = ride[0];                              //@ begin
    while (camp != ride[1]) {
      clockwise += pieces[camp];                     //@ forward
      camp = (camp + 1) % n;                         //@ forward
    }
    while (camp != ride[0]) {
      rest += pieces[camp];                          //@ back
      camp = (camp + 1) % n;                         //@ back
    }
    answer.push_back(min(clockwise, rest));          //@ less
  }
  return answer;                                     //@ end
}
`,
      },
    },
    {
      id: 'totals',
      name: 'Running totals and the rest of the ring',
      time: 'O(n + q)', space: 'O(n)', growth: false,
      cost: 'One walk round the lake fills the totals. After that each ride needs two looks, a subtraction and a comparison, so 120,000 camps and 120,000 rides take well under a million steps.',
      idea: [
        'Ride round the lake once and note for each camp how far it is from camp 0. At the end you also know the whole ring.',
        'Between two camps the part that does not pass camp 0 is the larger total minus the smaller one. It does not matter which camp is the start, because both directions are allowed.',
        'The other direction is what is left of the ring. The smaller one of the two is the answer.',
      ],
      right: 'The total of a camp is the sum of all pieces before it. In the difference of two totals all pieces before the first camp cancel out, and what remains are the pieces between both. Everything else on the ring belongs to the other direction.',
      use: 'Whenever sums of neighbours are asked for again and again and the numbers stay as they are. On a ring, take the rest as well.',
      views: { lake: { type: 'graph', label: 'camps round the lake, with metres' }, from: { type: 'row', label: 'from camp 0, clockwise' }, answer: { type: 'row', label: 'answers' } },
      *steps({ pieces, rides }) {
        const n = pieces.length, answer = [], from = [0]
        const draw = (at, says, vars, { paths = {}, tone = {}, cells = {}, last = {} } = {}) => ({ at, say: says, vars, lake: { ...picture(pieces), paths, tone }, from: { cells: range(0, n).map((i) => from[i] ?? ''), tone: cells }, answer: { cells: [...answer], tone: last } })
        yield draw('zero', 'Camp 0 is 0 metres away from itself.', {}, { tone: { now: [0] }, cells: { now: [0] } })
        for (let i = 1; i < n; i++) from.push(from[i - 1] + pieces[i - 1])
        yield draw('totals', `Ride round once. Each camp is as far as the one before and the piece between them: ${from.slice(0, 4).join(', ')}${n > 4 ? ' and so on' : ''}.`, {}, { paths: { now: along(n, 0, n - 1) }, cells: { now: range(1, n) } })
        const ring = from[n - 1] + pieces[n - 1]
        yield draw('ring', `With the last piece back to camp 0 the ring has ${from[n - 1]} + ${pieces[n - 1]} = ${ring} metres.`, { ring }, { paths: { now: [[n - 1, 0]] } })
        for (const [a, b] of rides) {
          const low = Math.min(a, b), high = Math.max(a, b), way = from[high] - from[low], best = Math.min(way, ring - way)
          answer.push(best)
          yield draw(['way', 'less'], a === b ? `From ${a} to ${a}: ${from[a]} − ${from[a]} = 0, and nothing is shorter.` : `From ${a} to ${b}: ${from[high]} − ${from[low]} = ${way}. The rest of the ring has ${ring} − ${way} = ${ring - way}. ${way === ring - way ? 'Both are equal.' : `Take ${best}.`}`, { ring, way }, { paths: a === b ? {} : way <= ring - way ? { good: along(n, low, high) } : { good: along(n, high, low) }, tone: { now: a === b ? [a] : [a, b] }, cells: { now: a === b ? [a] : [low, high] }, last: { now: [answer.length - 1] } })
        }
        yield draw('end', `All rides are answered: ${answer.join(', ')}.`, { ring })
        return answer
      },
      code: {
        python: `
def shorter_ways(pieces, rides):
    start = [0]                                      #@ zero
    for piece in pieces:
        start.append(start[-1] + piece)              #@ totals
    ring = start.pop()                               #@ ring
    answer = []
    for a, b in rides:
        way = abs(start[a] - start[b])               #@ way
        answer.append(min(way, ring - way))          #@ less
    return answer                                    #@ end
`,
        js: `
function shorterWays(pieces, rides) {
  const from = [0];                                  //@ zero
  for (const piece of pieces) {
    from.push(from[from.length - 1] + piece);        //@ totals
  }
  const ring = from.pop();                           //@ ring
  const answer = [];
  for (const [a, b] of rides) {
    const way = Math.abs(from[a] - from[b]);         //@ way
    answer.push(Math.min(way, ring - way));          //@ less
  }
  return answer;                                     //@ end
}
`,
        java: `
class Solution {
  static long[] shorterWays(int[] pieces, int[][] rides) {
    int n = pieces.length;
    long[] from = new long[n + 1];                   //@ zero
    for (int i = 0; i < n; i++) {
      from[i + 1] = from[i] + pieces[i];             //@ totals
    }
    long ring = from[n];                             //@ ring
    long[] answer = new long[rides.length];
    for (int i = 0; i < rides.length; i++) {
      long way = Math.abs(from[rides[i][0]] - from[rides[i][1]]);      //@ way
      answer[i] = Math.min(way, ring - way);         //@ less
    }
    return answer;                                   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <cstdlib>
#include <vector>
using namespace std;

vector<long long> shorterWays(const vector<int>& pieces, const vector<vector<int>>& rides) {
  vector<long long> from = {0};                      //@ zero
  for (int piece : pieces) {
    from.push_back(from.back() + piece);             //@ totals
  }
  long long ring = from.back();                      //@ ring
  vector<long long> answer;
  for (const auto& ride : rides) {
    long long way = llabs(from[ride[0]] - from[ride[1]]);      //@ way
    answer.push_back(min(way, ring - way));          //@ less
  }
  return answer;                                     //@ end
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Takes the direction with fewer pieces', js: changed({ least: 'Math.abs(a - b) * 2 <= pieces.length ? way : ring - way' }) },
    { name: 'Always rides clockwise', js: changed({ least: 'a <= b ? way : ring - way' }) },
    { name: 'Subtracts in the order of the ride', js: changed({ way: 'from[b] - from[a]' }) },
    { name: 'Forgets the last piece', js: changed({ ring: 'from.at(-1)' }) },
    { name: 'Rides once round to the same camp', js: changed({ first: 'if (a === b) return ring;' }) },
    { name: 'Adds up in 32 bits', js: changed({}).replace('from.at(-1) + km', '(from.at(-1) + km) | 0') },
  ],
  mistakes: [
    { title: 'Counting pieces', text: 'The direction with fewer camps on it is not always the shorter one. Compare metres, and let the numbers of the camps only tell you where to look.', wrong: 'Takes the direction with fewer pieces', shows: { pieces: [30, 4, 6, 5], rides: [[0, 1]] } },
    { title: 'Looking in one direction only', text: 'The road leads both ways. Once you know one direction, the other one costs a single subtraction from the whole ring.', wrong: 'Always rides clockwise', shows: { pieces: [7, 9, 2], rides: [[0, 2]] } },
    { title: 'Subtracting in the order of the ride', text: 'If the ride goes from a large number to a small one, the difference is below 0, and a number below 0 always wins the comparison. Take it without its sign.', wrong: 'Subtracts in the order of the ride', shows: { pieces: [7, 9, 2], rides: [[1, 0]] } },
    { title: 'Forgetting the piece that closes the ring', text: 'The total of the last camp is not the whole ring. The way from there back to camp 0 is missing.', wrong: 'Forgets the last piece', shows: { pieces: [6, 6, 20], rides: [[0, 2]] } },
  ],
  questions: [
    { q: 'Which direction do I have to ride in?', a: 'If `a` is smaller than `b`, the difference of the totals is the clockwise direction. If `a` is larger, it is the other one. So compare the two lengths as before and turn the name round when `a` is larger.' },
    { q: 'What if a piece changes from time to time?', a: 'Then all totals behind it change as well. For many changes use a Fenwick tree or a segment tree: both give a sum and take a change in about 17 steps for 120,000 camps.' },
    { q: 'Which two camps are farthest apart on the ring?', a: 'For each camp look for the last one that is at most half a ring away. This second camp only moves forward while the first one goes round, so two pointers find the farthest pair in one round.' },
  ],
  related: ['sum-of-a-range-many-questions', 'widest-spread-and-best-centre', 'length-of-a-given-way', 'shortest-path-in-a-weighted-graph'],
}
