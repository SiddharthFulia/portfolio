const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const spoken = (xs, last = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}`)
const sum = (xs) => xs.reduce((a, b) => a + b, 0)
const signed = (x) => String(x).replace('-', '−')
// A coin that is not smaller than both neighbours melts with them
const meltOf = (tube) => { const s = []; for (const coin of tube) { s.push(coin); while (s.length > 2 && s.at(-2) >= s.at(-1) && s.at(-2) >= s.at(-3)) { const [a, b, c] = s.splice(-3); s.push(a + c - b) } } return s }
const leadOf = (left) => sum(left.toSorted((a, b) => b - a).map((x, i) => (i % 2 ? -x : x)))
const TUBES = { type: 'grid', label: 'tubes, one in each line' }
const DEAL = { type: 'row', label: 'all numbers in order, dealt in turn', index: false }
const draw = (tubes, tone = {}) => ({ rows: tubes.map((t) => (t.length ? t.map((x) => (x === '' ? '' : signed(x))) : [''])), left: tubes.map((_, i) => String(i)), tone })
const places = (left, turn) => left.map((_, i) => i).filter((i) => i % 2 === turn)
function* dealt(tubes, left) {
  const order = left.toSorted((a, b) => b - a), total = sum(tubes.flat()), lead = leadOf(left), cells = order.map(signed)
  yield { at: 'deal', say: `Every tube is now largest at its ends. So put all numbers in order and deal them in turn: you take the green ones. Your lead is ${signed(lead)}.`, vars: {}, tubes: draw(tubes.map(meltOf)), deal: { cells, tone: { good: places(order, 0), pair: places(order, 1) } } }
  const out = [(total + lead) / 2, (total - lead) / 2]
  yield { at: 'end', say: `All coins are worth ${total}. With a lead of ${signed(lead)} you get (${total} ${lead < 0 ? '−' : '+'} ${Math.abs(lead)}) / 2 = ${out[0]}, and the other one gets ${out[1]}.`, vars: {}, tubes: draw(tubes), deal: { cells, tone: { good: places(order, 0), pair: places(order, 1) } } }
  return out
}

export default {
  rank: 23038,
  title: 'Rows of coins, only from the ends',
  also: ['take coins from either end of several rows', 'game on several deques', 'fusion of three neighbours', 'a + c - b', 'greedy game with stacks'],
  level: 'very hard',
  sections: ['stacks-and-queues', 'greedy'],
  parts: { games: 'minimax' },
  tags: ['game theory', 'stack', 'greedy', 'sorting'],
  topics: ['stacks', 'sorting'],
  about: 'Coins lie in glass tubes that are open at both ends. Two players take one coin in turn from any end. How much does each of them get?',

  task: [
    'At a fair stands a table with glass tubes, and in each tube lies a row of coins. The tubes are open at both ends. Two visitors take turns, and each turn is **one** coin from the left or the right end of any tube. They go on until all tubes are empty.',
    'In `tubes` there is one list for each tube, with the worth of its coins from left to right. Everybody can see all coins, and each of the two wants to have as much as possible in the end.',
    'You begin, and both play as well as possible. Return two numbers: what your coins are worth together, and what those of the other one are worth.',
  ],
  call: {
    name: 'shares',
    takes: { tubes: { type: 'int[][]', label: 'Coins in each tube', min: 1, max: 1000000000, least: 1, upTo: 1000, most: 3 } },
    gives: 'long[]',
    valid: ({ tubes }) => (tubes.some((t) => !t.length) ? 'Each tube needs at least one coin.' : sum(tubes.map((t) => t.length)) > 100000 ? 'At most 100,000 coins in all tubes together.' : undefined),
  },
  examples: [
    { in: { tubes: [[4, 9, 3], [2, 6]] }, out: [13, 11], why: 'You take the 6, the other one the 2. Now you have to take the 3 or the 4, and that opens the 9. In the end you have 6 + 3 + 4.' },
    { in: { tubes: [[1, 10, 1, 10, 1]] }, out: [3, 20], why: 'Whatever end you take, a 10 lies open after it. So you get the three small coins, and the other one gets both large ones.' },
    { in: { tubes: [[5, 8, 7], [6]] }, out: [14, 12], why: 'If you take the 7, the 8 is gone. So take the 6 first. Now the other one has to open the tube, and the 8 is yours: 6 + 8 = 14.' },
  ],
  limits: [
    { is: '1 to 1,000 tubes', so: 'The state of a game is what is left in all tubes at once. Already three tubes of 20 coins can be left in over nine million ways.' },
    { is: 'Up to 100,000 coins in all tubes together', met: ({ tubes }) => sum(tubes.map((t) => t.length)) === 100000, so: 'They may all lie in one tube. Going through it again after each change is too slow, so each coin should be touched only a few times.' },
    { is: 'A coin is worth 1 to 1,000,000,000', so: 'The shares can reach 100 trillion, which does not fit into 32 bits. And on the way numbers below 0 turn up.' },
  ],
  hints: [
    'Look at three neighbours such as 4, 9, 3. Who wants to take the 4 or the 3? What happens right after that, and who gets which of the three coins?',
    'If the middle coin is at least as large as both neighbours, these three are always taken one right after the other. So one coin can stand for all three. What is it worth for the one who takes it?',
    'Melt as long as there is such a coin. After that each tube is largest at its ends, so the largest of all numbers can always be reached. What is the best play then?',
  ],
  asks: {
    views: { tubes: TUBES },
    *steps({ tubes }) {
      const show = (say, now, tone) => ({ say, tubes: draw(now, tone) })
      yield show('Two tubes, one with 4, 9 and 3 and one with 2 and 6. You begin.', tubes)
      yield show('Four coins can be taken now: the ones at the ends. The 9 is shut in.', tubes, { now: [[0, 0], [0, 2], [1, 0], [1, 1]], gone: [[0, 1]] })
      yield show('You take the 6. The other one leaves the first tube alone and takes the 2.', [[4, 9, 3], [2, 6]], { good: [[1, 1]], pair: [[1, 0]] })
      yield show('Now you have no choice: you take the 3, and the 9 lies open.', [[4, 9, 3], ['', '']], { good: [[0, 2]], now: [[0, 1]] })
      yield show('The other one takes the 9, and the 4 is left for you.', [[4, 9, 3], ['', '']], { good: [[0, 0], [0, 2]], pair: [[0, 1]] })
      yield show('You have 6 + 3 + 4 = 13, the other one has 2 + 9 = 11. Nobody can do better. Return [13, 11].', tubes, { good: [[1, 1], [0, 2], [0, 0]], pair: [[1, 0], [0, 1]] })
    },
  },
  hidden: [
    { name: 'A single coin', in: { tubes: [[7]] }, breaks: 'Looking for neighbours where there are none. You take the coin, and the other one gets nothing.' },
    { name: 'Each tube with one coin', in: { tubes: [[3], [8], [5]] }, breaks: 'Taking the tubes in the order in which they are given. Here you take the 8, then comes the 5, then the 3.' },
    { name: 'The bait at the end', in: { tubes: [[4], [7, 8, 3]] }, breaks: 'Taking the largest coin in sight each time. Whoever takes the 7 hands over the 8, so the 4 is better here.', catches: ['Always takes the largest coin at an end'] },
    { name: 'A melted coin melts again', in: { tubes: [[1, 2, 3, 9, 1]] }, breaks: 'Going through the tube once without looking back. A melted number can make its neighbour the largest of three.', catches: ['Does not look back after melting'] },
    { name: 'Less than nothing', in: { tubes: [[1, 9, 2], [2, 3, 8, 8, 1]] }, breaks: 'Cutting the melted number off at 0. Having to open such a tube is a loss, and the minus says how large it is.', catches: ['Cuts a melted number off at 0'] },
    { name: 'Equal neighbours', in: { tubes: [[3, 4, 5, 5, 2]] }, breaks: 'Melting only if the middle coin is larger than both. An equal one counts as well: 4, 5, 5 is worth as much as a 4.', catches: ['Melts only a coin that is strictly larger'] },
    { name: 'All coins in one mountain', size: 100000, make: (r, n) => ({ tubes: [upTo(n).map((i) => Math.min(i, n - 1 - i) * 3 + 1 + r.int(0, 2))] }), breaks: 'Searching for the next hill from the left end again after each change. The top of the mountain is 50,000 coins away.', catches: ['search-all-states', 'begin-again-after-each-hill: python', 'Does not look back after melting'], near: ['begin-again-after-each-hill: js, java, cpp'] },
    { name: 'A long slope, then a saw', size: 100000, make: 'worst', breaks: 'Going over the long slope for each tooth of the saw. Nothing melts there, but it is looked at each time.', catches: ['search-all-states', 'begin-again-after-each-hill: python'], near: ['begin-again-after-each-hill: js, java, cpp'] },
    { name: 'Most tubes, by chance', size: 100000, make: 'random', breaks: 'Playing each tube on its own, or keeping the state of 1,000 tubes. Who has to open a tube is decided by all of them together.', catches: ['search-all-states', 'Cuts a melted number off at 0', 'Sorts all coins without melting'] },
    { name: 'Nothing to melt', size: 100000, make: (r, n) => ({ tubes: upTo(10).map(() => { const t = r.ints(Math.max(1, Math.floor(n / 10)), 1, 1000000000).sort((a, b) => a - b); return [...t.filter((_, i) => i % 2).reverse(), ...t.filter((_, i) => !(i % 2))] }) }), breaks: 'Keeping all states. Each tube falls to its middle and rises again, so the largest coin is always free and sorting is enough.', catches: ['search-all-states'] },
  ],
  random: (r, n) => {
    if (!n) { const many = r.int(1, 3); return { tubes: r.list(many, () => r.ints(r.int(1, [6, 5, 3][many - 1]), 1, r.pick([4, 9]))) } }
    const many = Math.min(1000, n), each = Math.max(1, Math.floor(n / many))
    return { tubes: r.list(many, () => r.ints(each, 1, 1000000000)) }
  },
  worst: (n) => { const half = Math.ceil(n / 2); return { tubes: [upTo(n).map((i) => (i < half ? 1000000000 - i : (i - half) % 2 ? 900000000 + i : 1000 - Math.floor((i - half) / 200)))] } },

  approaches: [
    {
      id: 'search-all-states',
      name: 'Search all states of the tubes',
      time: 'O(k · m²ᵏ)', space: 'O(m²ᵏ)', growth: false,
      cost: 'In a tube of m coins any part without gaps can be left, which makes about m² / 2 states. With k tubes these numbers are multiplied, so more than three short tubes are too much.',
      idea: [
        'What is left in a tube is always one piece without gaps. So two numbers describe a tube, and a list of them describes the whole table.',
        'Let the **lead** of a state be how much more the one to move can get from here on than the other one. To take a coin brings its worth, and then the other one is to move, so their lead is subtracted. Try both ends of each tube and keep the best.',
        'Each state is worked out once and kept. At the end all coins together and the lead give both shares.',
      ],
      right: 'All coins end up with one of the two, so wanting much and wanting a large lead is the same. The function tries each allowed turn for both, and with every turn a coin is gone, so the search ends.',
      use: 'For a single tube of up to some 1,000 coins, or for a few very short ones.',
      views: { tubes: TUBES },
      *steps({ tubes }) {
        const known = new Map()
        const show = (state, tone) => draw(tubes.map((t, i) => t.map((x, c) => (c < state[2 * i] || c > state[2 * i + 1] ? '' : x))), tone)
        const begin = tubes.flatMap((t) => [0, t.length - 1])
        yield { at: 'total', say: `All coins together are worth ${sum(tubes.flat())}. Look for the largest lead from each state. Shown are only the states after two turns at most.`, vars: {}, tubes: show(begin) }
        function* lead(state) {
          const key = state.join(' ')
          if (known.has(key)) return known.get(key)
          let best, from
          for (let i = 0; i < tubes.length; i++) {
            const a = state[2 * i], b = state[2 * i + 1]
            if (a > b) continue
            for (const [c, next] of [[a, state.with(2 * i, a + 1)], ...(a < b ? [[b, state.with(2 * i + 1, b - 1)]] : [])]) { const x = tubes[i][c] - (yield* lead(next)); if (best === undefined || x > best) { best = x; from = [i, c] } }
          }
          known.set(key, best ?? 0)
          if (from && begin[1] !== undefined && sum(state.map((x, i) => (i % 2 ? begin[i] - x : x))) < 3) yield { at: 'best', say: `From here the best turn is the ${tubes[from[0]][from[1]]}. It leaves a lead of ${signed(best)}.`, vars: {}, tubes: show(state, { now: [from] }) }
          return best ?? 0
        }
        const d = yield* lead(begin), total = sum(tubes.flat()), out = [(total + d) / 2, (total - d) / 2]
        yield { at: 'end', say: `The lead at the beginning is ${signed(d)}. Return [${out.join(', ')}].`, vars: {}, tubes: show(begin) }
        return out
      },
      code: {
        python: `
def shares(tubes):
    known = {}

    def lead(state):
        if state not in known:
            best = None
            for i, (a, b) in enumerate(state):
                if a <= b:
                    ends = (tubes[i][a], (a + 1, b)), (tubes[i][b], (a, b - 1))
                    for coin, rest in ends:
                        now = coin - lead(state[:i] + (rest,) + state[i + 1:])
                        if best is None or now > best:
                            best = now
            known[state] = best or 0                 #@ best
        return known[state]

    total = sum(sum(tube) for tube in tubes)         #@ total
    first = lead(tuple((0, len(tube) - 1) for tube in tubes))
    return [(total + first) // 2, (total - first) // 2]   #@ end
`,
        js: `
function shares(tubes) {
  const known = new Map();
  // state holds the first and the last place that is left for each tube
  function lead(state) {
    const key = state.join(' ');
    if (known.has(key)) return known.get(key);
    let best = -Infinity;
    for (let i = 0; i < tubes.length; i++) {
      const a = state[2 * i], b = state[2 * i + 1];
      if (a > b) continue;
      state[2 * i]++;
      best = Math.max(best, tubes[i][a] - lead(state));
      state[2 * i]--;
      state[2 * i + 1]--;
      best = Math.max(best, tubes[i][b] - lead(state));
      state[2 * i + 1]++;
    }
    if (best === -Infinity) best = 0;
    known.set(key, best);                            //@ best
    return best;
  }
  let total = 0;
  for (const tube of tubes) for (const coin of tube) total += coin;   //@ total
  const first = lead(tubes.flatMap((tube) => [0, tube.length - 1]));
  return [(total + first) / 2, (total - first) / 2];   //@ end
}
`,
        java: `
import java.util.Arrays;
import java.util.HashMap;
import java.util.Map;

class Solution {
  static final Map<String, Long> known = new HashMap<>();

  // state holds the first and the last place that is left for each tube
  static long lead(int[][] tubes, int[] state) {
    String key = Arrays.toString(state);
    Long mark = known.get(key);
    if (mark != null) return mark;
    long best = Long.MIN_VALUE;
    for (int i = 0; i < tubes.length; i++) {
      int a = state[2 * i], b = state[2 * i + 1];
      if (a > b) continue;
      state[2 * i]++;
      best = Math.max(best, tubes[i][a] - lead(tubes, state));
      state[2 * i]--;
      state[2 * i + 1]--;
      best = Math.max(best, tubes[i][b] - lead(tubes, state));
      state[2 * i + 1]++;
    }
    if (best == Long.MIN_VALUE) best = 0;
    known.put(key, best);                            //@ best
    return best;
  }

  static long[] shares(int[][] tubes) {
    known.clear();
    long total = 0;
    int[] state = new int[2 * tubes.length];
    for (int i = 0; i < tubes.length; i++) {
      for (int coin : tubes[i]) total += coin;       //@ total
      state[2 * i + 1] = tubes[i].length - 1;
    }
    long first = lead(tubes, state);
    return new long[] {(total + first) / 2, (total - first) / 2};   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <map>
#include <vector>
using namespace std;

struct Table {
  const vector<vector<int>>& tubes;
  map<vector<int>, long long> known;

  // state holds the first and the last place that is left for each tube
  long long lead(vector<int>& state) {
    auto mark = known.find(state);
    if (mark != known.end()) return mark->second;
    long long best = LLONG_MIN;
    for (size_t i = 0; i < tubes.size(); i++) {
      const int a = state[2 * i], b = state[2 * i + 1];
      if (a > b) continue;
      state[2 * i]++;
      best = max(best, tubes[i][a] - lead(state));
      state[2 * i]--;
      state[2 * i + 1]--;
      best = max(best, tubes[i][b] - lead(state));
      state[2 * i + 1]++;
    }
    if (best == LLONG_MIN) best = 0;
    return known[state] = best;                      //@ best
  }
};

vector<long long> shares(const vector<vector<int>>& tubes) {
  Table table{tubes, {}};
  long long total = 0;
  vector<int> state;
  for (const auto& tube : tubes) {
    for (int coin : tube) total += coin;             //@ total
    state.push_back(0);
    state.push_back((int)tube.size() - 1);
  }
  const long long first = table.lead(state);
  return {(total + first) / 2, (total - first) / 2}; //@ end
}
`,
      },
    },
    {
      id: 'begin-again-after-each-hill',
      name: 'Melt one hill, then look again from the left',
      time: 'O(n²)', space: 'O(n)',
      cost: 'n is the number of coins in all tubes. Each hill takes two numbers away, so there are at most n / 2 of them, but for each one the tube is searched from its left end again.',
      idea: [
        'Call a coin b a **hill** if it is at least as large as both neighbours a and c. Whoever takes a, for example, opens b. The other one takes b at once, and then c is the best that is left here for the first one.',
        'So these three coins are taken together, and the one who opens them gets a + c and gives b away. Put one number in their place: `a + c - b`. It may be below 0, for opening a tube can be a loss.',
        'Go on until no hill is left. Then every tube falls from its left end and rises to its right end, and the largest number of all lies at an end. Take the largest one each time: sort all numbers and deal them in turn. The sum of the first, third, fifth and so on minus the others is the lead.',
      ],
      right: [
        'After a was taken, b is at least as large as c. So for the other one nothing is gained by leaving b: the first one would take it. And nobody opens a hill as long as something better lies at an end.',
        'In tubes without hills every coin that comes free later is smaller than the one it lay behind. So waiting brings nothing, and the largest number is the best turn. That nobody can gain by interrupting the three coins needs a longer proof over the number of coins. Here it was also compared with the full search, for 6,000 small tables.',
      ],
      use: 'To see the melting at work, or for a few thousand coins.',
      views: { tubes: TUBES, deal: DEAL },
      *steps({ tubes }) {
        const now = tubes.map((t) => [...t])
        yield { at: 'begin', say: 'Look for hills: coins that are at least as large as both neighbours.', vars: {}, tubes: draw(now), deal: { cells: [] } }
        for (let t = 0; t < now.length; t++) {
          const row = now[t]
          for (let i = 1; i < row.length - 1;) {
            const [a, b, c] = row.slice(i - 1, i + 2)
            if (b < a || b < c) { i++; continue }
            yield { at: 'hill', say: `Tube ${t}: ${signed(b)} is a hill between ${signed(a)} and ${signed(c)}. Whoever opens it gets ${signed(a)} and ${signed(c)} and gives away ${signed(b)}.`, vars: {}, tubes: draw(now, { now: [[t, i]], pair: [[t, i - 1], [t, i + 1]] }), deal: { cells: [] } }
            row.splice(i - 1, 3, a + c - b)
            yield { at: 'melt', say: `The three become one number: ${signed(a)} + ${signed(c)} − ${signed(b)} = ${signed(a + c - b)}. Look again from the left end.`.replace('− −', '− (−').replace(/\(−(\d+) =/, '(−$1) ='), vars: {}, tubes: draw(now, { now: [[t, i - 1]] }), deal: { cells: [] } }
            i = 1
          }
        }
        return yield* dealt(tubes, now.flat())
      },
      code: {
        python: `
def shares(tubes):
    left = []                                        #@ begin
    for tube in tubes:
        row, i = list(tube), 1
        while i < len(row) - 1:
            a, b, c = row[i - 1], row[i], row[i + 1]
            if b >= a and b >= c:                    #@ hill
                row[i - 1:i + 2] = [a + c - b]       #@ melt
                i = 1
            else:
                i += 1
        left += row
    left.sort(reverse=True)                          #@ deal
    lead = sum(left[0::2]) - sum(left[1::2])         #@ deal
    total = sum(sum(tube) for tube in tubes)
    return [(total + lead) // 2, (total - lead) // 2]   #@ end
`,
        js: `
function shares(tubes) {
  const left = [];                                   //@ begin
  let total = 0, lead = 0;
  for (const tube of tubes) {
    const row = [...tube];
    for (const coin of tube) total += coin;
    let i = 1;
    while (i < row.length - 1) {
      const a = row[i - 1], b = row[i], c = row[i + 1];
      if (b >= a && b >= c) {                        //@ hill
        row.splice(i - 1, 3, a + c - b);             //@ melt
        i = 1;
      } else {
        i++;
      }
    }
    for (const x of row) left.push(x);
  }
  left.sort((a, b) => b - a);                        //@ deal
  left.forEach((x, i) => { lead += i % 2 ? -x : x; });   //@ deal
  return [(total + lead) / 2, (total - lead) / 2];   //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static long[] shares(int[][] tubes) {
    int n = 0, size = 0;
    long total = 0, lead = 0;
    for (int[] tube : tubes) n += tube.length;
    long[] left = new long[n];                       //@ begin
    for (int[] tube : tubes) {
      long[] row = new long[tube.length];
      int length = 0, i = 1;
      for (int coin : tube) {
        row[length++] = coin;
        total += coin;
      }
      while (i < length - 1) {
        long a = row[i - 1], b = row[i], c = row[i + 1];
        if (b >= a && b >= c) {                      //@ hill
          row[i - 1] = a + c - b;                    //@ melt
          System.arraycopy(row, i + 2, row, i, length - i - 2);
          length -= 2;
          i = 1;
        } else {
          i++;
        }
      }
      for (int j = 0; j < length; j++) left[size++] = row[j];
    }
    Arrays.sort(left, 0, size);                      //@ deal
    for (int i = size - 1, sign = 1; i >= 0; i--, sign = -sign) lead += sign * left[i];   //@ deal
    return new long[] {(total + lead) / 2, (total - lead) / 2};   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <functional>
#include <vector>
using namespace std;

vector<long long> shares(const vector<vector<int>>& tubes) {
  vector<long long> left;                            //@ begin
  long long total = 0, lead = 0;
  for (const auto& tube : tubes) {
    vector<long long> row(tube.begin(), tube.end());
    for (int coin : tube) total += coin;
    size_t i = 1;
    while (i + 1 < row.size()) {
      const long long a = row[i - 1], b = row[i], c = row[i + 1];
      if (b >= a && b >= c) {                        //@ hill
        row[i - 1] = a + c - b;                      //@ melt
        row.erase(row.begin() + i, row.begin() + i + 2);
        i = 1;
      } else {
        i++;
      }
    }
    left.insert(left.end(), row.begin(), row.end());
  }
  sort(left.begin(), left.end(), greater<long long>());   //@ deal
  for (size_t i = 0; i < left.size(); i++) lead += i % 2 ? -left[i] : left[i];   //@ deal
  return {(total + lead) / 2, (total - lead) / 2};   //@ end
}
`,
      },
    },
    {
      id: 'melt-on-a-stack',
      name: 'Melt on a stack, then deal in order',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Each coin is put on the stack once, and each melting takes two numbers away for good. So the melting takes O(n) in all, and only the sorting at the end is more.',
      idea: [
        'After a hill has melted, the new number is not larger than a or c. What was no hill further left stays as it is, apart from the number right before the new one. So there is no need to begin again from the left: looking back a little is enough.',
        'Keep what is melted so far on a **stack**. Put the next coin on top and look at the three top numbers. As long as the middle one is a hill, take all three off and put `a + c - b` back. Then the same question is asked for the new top three.',
        'When all tubes are done, the stacks hold no hills. Sort all numbers from all tubes, the largest first, and deal them in turn. Lead and total give the two shares.',
      ],
      right: 'The stack never holds a hill below its top, since each triple was looked at when its last number came. So in the end no tube has a hill, just as with the slow way, and the order of melting does not change the lead: each melting keeps the value of the whole game. The rest is the same as before.',
      use: 'For any number of tubes. The same stack helps whenever three neighbours melt into one.',
      views: { tubes: TUBES, deal: DEAL },
      *steps({ tubes }) {
        const now = tubes.map(() => [])
        yield { at: 'begin', say: 'Each tube gets a stack. Its top is at the right.', vars: {}, tubes: draw(now), deal: { cells: [] } }
        for (let t = 0; t < tubes.length; t++) for (const coin of tubes[t]) {
          const s = now[t], melted = []
          s.push(coin)
          while (s.length > 2 && s.at(-2) >= s.at(-1) && s.at(-2) >= s.at(-3)) { const [a, b, c] = s.splice(-3); s.push(a + c - b); melted.push([a, b, c]) }
          yield { at: melted.length ? ['push', 'melt'] : 'push', say: `Tube ${t}: put the ${coin} on the stack. ${melted.length ? melted.map(([a, b, c], i) => `${i ? 'Then' : 'Now'} ${spoken([a, b, c].map(signed))} become ${signed(a + c - b)}.`).join(' ') : s.length < 3 ? 'There are not three numbers yet.' : `The middle of the three, ${signed(s.at(-2))}, is no hill.`}`, vars: {}, tubes: draw(now, { now: [[t, s.length - 1]] }), deal: { cells: [] } }
        }
        return yield* dealt(tubes, now.flat())
      },
      code: {
        python: `
def shares(tubes):
    left = []                                        #@ begin
    for tube in tubes:
        stack = []
        for coin in tube:
            stack.append(coin)                       #@ push
            while len(stack) > 2 and stack[-2] >= stack[-1] and stack[-2] >= stack[-3]:
                c, b, a = stack.pop(), stack.pop(), stack.pop()
                stack.append(a + c - b)              #@ melt
        left += stack
    left.sort(reverse=True)                          #@ deal
    lead = sum(left[0::2]) - sum(left[1::2])         #@ deal
    total = sum(sum(tube) for tube in tubes)
    return [(total + lead) // 2, (total - lead) // 2]   #@ end
`,
        js: `
function shares(tubes) {
  const left = [];                                   //@ begin
  let total = 0, lead = 0;
  for (const tube of tubes) {
    const stack = [];
    for (const coin of tube) {
      total += coin;
      stack.push(coin);                              //@ push
      while (stack.length > 2) {
        const c = stack.at(-1), b = stack.at(-2), a = stack.at(-3);
        if (b < a || b < c) break;
        stack.length -= 2;
        stack[stack.length - 1] = a + c - b;         //@ melt
      }
    }
    for (const x of stack) left.push(x);
  }
  left.sort((a, b) => b - a);                        //@ deal
  left.forEach((x, i) => { lead += i % 2 ? -x : x; });   //@ deal
  return [(total + lead) / 2, (total - lead) / 2];   //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static long[] shares(int[][] tubes) {
    int n = 0, size = 0;
    long total = 0, lead = 0;
    for (int[] tube : tubes) n += tube.length;
    long[] left = new long[n];   // the stacks lie one behind the other  //@ begin
    for (int[] tube : tubes) {
      int bottom = size;
      for (int coin : tube) {
        total += coin;
        left[size++] = coin;                         //@ push
        while (size - bottom > 2) {
          long c = left[size - 1], b = left[size - 2], a = left[size - 3];
          if (b < a || b < c) break;
          size -= 2;
          left[size - 1] = a + c - b;                //@ melt
        }
      }
    }
    Arrays.sort(left, 0, size);                      //@ deal
    for (int i = size - 1, sign = 1; i >= 0; i--, sign = -sign) lead += sign * left[i];   //@ deal
    return new long[] {(total + lead) / 2, (total - lead) / 2};   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <functional>
#include <vector>
using namespace std;

vector<long long> shares(const vector<vector<int>>& tubes) {
  vector<long long> left;   // the stacks lie one behind the other  //@ begin
  long long total = 0, lead = 0;
  for (const auto& tube : tubes) {
    const size_t bottom = left.size();
    for (int coin : tube) {
      total += coin;
      left.push_back(coin);                          //@ push
      while (left.size() - bottom > 2) {
        const size_t top = left.size() - 1;
        const long long c = left[top], b = left[top - 1], a = left[top - 2];
        if (b < a || b < c) break;
        left.resize(top - 1);
        left.back() = a + c - b;                     //@ melt
      }
    }
  }
  sort(left.begin(), left.end(), greater<long long>());   //@ deal
  for (size_t i = 0; i < left.size(); i++) lead += i % 2 ? -left[i] : left[i];   //@ deal
  return {(total + lead) / 2, (total - lead) / 2};   //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Always takes the largest coin at an end',
      js: `
function shares(tubes) {
  const a = tubes.map(() => 0), b = tubes.map((t) => t.length - 1), out = [0, 0];
  const coins = tubes.reduce((x, t) => x + t.length, 0);
  for (let turn = 0; turn < coins; turn++) {
    let best = -1, from = 0;
    for (let i = 0; i < tubes.length; i++) {
      if (a[i] > b[i]) continue;
      const x = Math.max(tubes[i][a[i]], tubes[i][b[i]]);
      if (x > best) { best = x; from = i; }
    }
    if (tubes[from][a[from]] === best) a[from]++; else b[from]--;
    out[turn % 2] += best;
  }
  return out;
}
`,
    },
    ...[
      ['Does not look back after melting', 'if', 'a + c - b'],
      ['Melts only a coin that is strictly larger', 'while', 'a + c - b', '>'],
      ['Cuts a melted number off at 0', 'while', 'Math.max(0, a + c - b)'],
      ['Sorts all coins without melting', 'if (false) while', 'a + c - b'],
    ].map(([name, loop, value, than = '>=']) => ({
      name,
      js: `
function shares(tubes) {
  const left = [];
  let total = 0, lead = 0;
  for (const tube of tubes) {
    const stack = [];
    for (const coin of tube) {
      total += coin;
      stack.push(coin);
      ${loop} (stack.length > 2 && stack.at(-2) ${than} stack.at(-1) && stack.at(-2) ${than} stack.at(-3)) {
        const c = stack.pop(), b = stack.pop(), a = stack.pop();
        stack.push(${value});
      }
    }
    for (const x of stack) left.push(x);
  }
  left.sort((a, b) => b - a);
  left.forEach((x, i) => { lead += i % 2 ? -x : x; });
  return [Math.floor((total + lead) / 2), total - Math.floor((total + lead) / 2)];
}
`,
    })),
  ],
  mistakes: [
    { title: 'Grabbing the largest coin in sight', text: 'The largest coin at an end is the best one only if nothing larger lies behind it. In a tube such as 5, 7, 5 the 5 is a trap: who takes it hands over the 7.', wrong: 'Always takes the largest coin at an end', shows: { tubes: [[5, 9, 2], [4]] } },
    { title: 'Not looking back after melting', text: 'The new number is smaller than the two it stands for. So the number before it, which was no hill until now, may have become one. Ask again until the three top numbers stay.', wrong: 'Does not look back after melting', shows: { tubes: [[2, 3, 4, 8, 1]] } },
    { title: 'Not daring to go below 0', text: 'A melted number is not a coin but a result: what the one who opens the tube gains or loses by it. If it is set to 0, the loss disappears, and the lead gets too large.', wrong: 'Cuts a melted number off at 0', shows: { tubes: [[1, 9, 2]] } },
    { title: 'Sorting the coins at once', text: 'Dealing in order is right only if the largest coin can always be reached. A coin between smaller ones is shut in, and it goes to the one who did not open it.', wrong: 'Sorts all coins without melting', shows: { tubes: [[1, 9, 2]] } },
  ],
  questions: [
    { q: 'Why can I not work out each tube on its own?', a: 'Because nobody has to answer in the same tube. In the first sample the tube with 4, 9 and 3 is bad for whoever opens it, and the other tube decides who that is. One number for each tube is not enough, but the melted numbers are.' },
    { q: 'How do I find the coin that I should take first?', a: 'The largest number of all stacks lies at an end of its tube. If it is a coin, take it. If it was melted, take the coin at the outer side of it, or of what it was melted from, and go on with the answer for the rest.' },
    { q: 'What if the tubes are closed at one end?', a: 'Then the melting works in the same way, but afterwards a small number may shut in a larger one at the closed end. These tails have to wait until all else is gone, and whether the number of the other coins is odd or even decides who begins with them.' },
    { q: 'What if equal coins lie side by side?', a: 'A coin is a hill also if a neighbour is just as large. Then a + c − b is the other neighbour, so the two equal ones cancel out: each player takes one of them, one right after the other.' },
  ],
  related: ['take-from-either-end', 'one-pile-two-tastes', 'take-up-to-twice-as-many'],
}
