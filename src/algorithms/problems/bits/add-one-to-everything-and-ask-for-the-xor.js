const count = (n, one, many) => (n === 1 ? `1 ${one}` : `${n} ${many}`)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : `${xs[0]}`)
const HEAVY = 2147483647
const sorted = (xs) => [...xs].sort((a, b) => a - b)
const xorOf = (xs) => xs.reduce((all, x) => (all ^ x) >>> 0, 0)
// What the steps do to the readings, one after the other
const play = (steps, seen) => {
  let now = []
  for (const [i, [kind, x]] of steps.entries()) {
    const before = now
    now = kind === 1 ? [...now, x] : kind === 2 ? now.toSpliced(now.indexOf(x), 1) : kind === 3 ? now.map((y) => y + 1) : now
    seen(i, before, now)
  }
}
// XOR of 0, 1, 2, ... up to n, by the remainder of n
const upTo = (n) => [n, 1, n + 1, 0][n % 4]

export default {
  rank: 27007,
  title: 'Add one to everything and ask for the XOR',
  also: ['increment all elements and query xor', 'trie from the lowest bit', 'binary trie add one to all', 'xor of a multiset with global increment'],
  level: 'hard',
  sections: ['search-trees', 'design'],
  parts: { bits: 'bitmasks', 'search-trees': 'tries', design: 'small-machines' },
  tags: ['trie', 'bit tricks', 'design'],
  topics: ['tries'],
  about: 'All meters in a rack tick on together, and meters come and go. Keep the XOR of their readings without reading them one by one.',

  task: [
    'Meters hang in a test rack, and each shows a whole number. `steps` tells what happens, one step after the other. At the start the rack is empty.',
    '`[1, x]`: a meter that shows x is hung up. `[2, x]`: one meter that shows x right now is taken away, and there always is one. `[3]`: all meters in the rack tick, so each shows one more than before. `[4]`: you are asked for the check number, the XOR of all readings. In an empty rack it is 0.',
    'Return the check numbers in the order in which they are asked for. Several meters may show the same.',
  ],
  call: {
    name: 'checkNumbers',
    takes: { steps: { type: 'int[][]', label: 'Steps', min: 0, max: HEAVY, least: 1, upTo: 100000, most: 10 } },
    gives: 'long[]',
    valid: ({ steps }) => {
      const meters = new Map()
      let ticks = 0
      for (const step of steps) {
        const [kind, x] = step
        if (!(kind >= 1 && kind <= 4)) return 'The first number of a step is 1, 2, 3 or 4.'
        if (step.length !== (kind < 3 ? 2 : 1)) return 'Steps 1 and 2 have a reading behind them, steps 3 and 4 stand alone.'
        if (kind === 1) meters.set(x - ticks, (meters.get(x - ticks) ?? 0) + 1)
        if (kind === 2 && !meters.get(x - ticks)) return `No meter shows ${x} when one is to be taken away.`
        if (kind === 2) meters.set(x - ticks, meters.get(x - ticks) - 1)
        if (kind === 3) ticks++
      }
    },
  },
  examples: [
    { in: { steps: [[1, 5], [1, 2], [1, 7], [4], [3], [4], [2, 3], [1, 4], [3], [4]] }, out: [0, 13, 11], why: '5, 2 and 7 give 0. After the tick 6, 3 and 8 give 13. Then the 3 goes, a 4 comes, and after one more tick 7, 9 and 5 give 11.' },
    { in: { steps: [[4], [1, 3], [1, 3], [3], [4], [2, 4], [4]] }, out: [0, 0, 4], why: 'An empty rack gives 0. Two meters with the same reading cancel out. When one of them is gone, the other one counts.' },
  ],
  limits: [
    { is: '1 to 100,000 steps', so: 'With 50,000 meters and 25,000 check numbers, reading all meters each time takes 1.25 billion looks.' },
    { is: 'A new meter shows 0 to 2,147,483,647', so: 'After a tick a reading may need the 32nd place. Use 64 bits in Java and C++, and mind the sign after XOR in JavaScript.' },
  ],
  hints: [
    'Coming and going is no trouble, because XOR with a reading puts it in and takes it out again. So look at the tick alone. Which digits of a number change when you add one?',
    'The last digit always changes. The one before it only changes if the last digit was a 1, and so on. So what you need is the number of meters whose last k digits are all ones, for each k.',
    'Put the readings into a tree that begins with the last digit. What happens to the two branches at the top when everybody gets one more? And in which of them does something happen further down?',
  ],
  asks: {
    views: { meters: { type: 'row', label: 'meters in the rack', index: false }, answers: { type: 'row', label: 'check numbers', index: false } },
    *steps() {
      const draw = (say, cells, answers, tone = {}) => ({ say, meters: { cells, tone }, answers: { cells: answers } })
      yield draw('Three meters are hung up. They show 5, 2 and 7.', [5, 2, 7], [], { now: [0, 1, 2] })
      yield draw('The first question: 5 XOR 2 XOR 7 is 0.', [5, 2, 7], [0])
      yield draw('A tick: every meter shows one more. The XOR of 6, 3 and 8 is 13, not 0 + 1.', [6, 3, 8], [0, 13], { now: [0, 1, 2] })
      yield draw('The meter with 3 is taken away, and one with 4 comes. It missed the first tick.', [6, 8, 4], [0, 13], { now: [2] })
      yield draw('Another tick, for all that hang there now: 7 XOR 9 XOR 5 is 11.', [7, 9, 5], [0, 13, 11], { now: [0, 1, 2] })
    },
  },
  hidden: [
    { name: 'All digits turn over', in: { steps: [[1, 7], [3], [4], [3], [4]] }, breaks: 'Following the carry for one place only. 7 is 111, and a tick makes it 1000.', catches: ['Carries one place far only'] },
    { name: 'From nothing to one', in: { steps: [[1, 0], [4], [3], [4], [3], [4]] }, breaks: 'Leaving out a meter that shows 0. It ticks like all others and then shows 1 and 2.' },
    { name: 'Nothing but a question', in: { steps: [[4]] }, breaks: 'Beginning with the first meter without looking whether there is one. The XOR of nothing is 0.' },
    { name: 'A late meter', in: { steps: [[3], [4], [3], [1, 4], [4], [3], [4]] }, breaks: 'Counting ticks from before a meter came. Two ticks pass in an empty rack, and then this one shows 4, not 6.', catches: ['Gives a new meter the earlier ticks', 'Adds the tick to the check number'] },
    { name: 'Two carry together', in: { steps: [[1, 1], [1, 3], [3], [4]] }, breaks: 'Stopping where an even number of meters is left. Their turns cancel out at this place, but 2 and 4 still differ further up.', catches: ['Stops where the count is even'] },
    { name: 'Equal from now on', in: { steps: [[1, 4], [3], [1, 5], [4], [2, 5], [3], [4]] }, breaks: 'Treating a meter as new that came later and shows the same as an older one. They cancel out, until one of them leaves.', catches: ['Gives a new meter the earlier ticks', 'Hangs equal meters up only once', 'Takes away all meters with this reading'] },
    { name: 'All of them, then only one', in: { steps: [[1, 5], [1, 5], [1, 5], [2, 5], [4], [2, 5], [4]] }, breaks: 'Taking away every meter with this reading. After the first one leaves, two are still there, after the second one.', catches: ['Takes away all meters with this reading', 'Hangs equal meters up only once'] },
    { name: 'Gone and back again', in: { steps: [[1, 3], [1, 6], [3], [2, 4], [1, 4], [2, 7], [3], [4]] }, breaks: 'Leaving traces of a meter that is gone. 7 went away, and only the meter that went from 4 to 5 is left.' },
    { name: 'Into the 32nd place', in: { steps: [[1, 2147483647], [3], [4], [1, 2147483647], [4], [3], [4]] }, breaks: 'Numbers of 32 bits with a sign. 2,147,483,647 + 1 turns into −2,147,483,648 there.', catches: ['Keeps the sign of a 32-bit number'] },
    { name: 'Two thousand by chance', size: 2000, make: 'random', breaks: 'Any slip in the tree that only shows after many ticks and changes.', catches: ['Carries one place far only', 'Goes on in the wrong branch'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Reading all meters for each question, and slips that grow with each tick.', catches: ['each-meter'] },
    { name: 'Largest size, ticks and questions', size: 100000, make: (r, n) => ({ steps: [...r.ints(Math.floor(n / 2), 0, HEAVY).map((x) => [1, x]), ...Array.from({ length: n - Math.floor(n / 2) }, (_, i) => [3 + (i % 2)])] }), breaks: 'Reading the whole rack at each question: 25,000 questions with 50,000 meters.', catches: ['each-meter'] },
    { name: 'Largest size, always a long carry', size: 100000, make: (r, n) => { const m = Math.floor(n / 2); return { steps: [...Array.from({ length: m }, (_, i) => [1, HEAVY - i]), ...Array.from({ length: n - m }, (_, i) => [3 + (i % 2)])] } }, want: ({ steps }) => Array.from({ length: 25000 }, (_, t) => (upTo(HEAVY + t + 1) ^ upTo(HEAVY - 50000 + t + 1)) >>> 0), breaks: 'A short end that is taken for granted. Here one meter goes from thirty-one ones to a single one at each tick.', catches: ['each-meter', 'Keeps the sign of a 32-bit number'] },
    { name: 'Largest size, one reading for all', size: 100000, make: (r, n) => ({ steps: [...Array(Math.floor(n / 2) + 1).fill([1, HEAVY]), ...Array.from({ length: n - 1 - Math.floor(n / 2) }, (_, i) => [3 + (i % 2)])] }), want: () => Array.from({ length: 24999 }, (_, t) => HEAVY + t + 1), breaks: 'Counting in too small a type or only odd and even. There are 50,001 meters in each node on the way, and all of them carry at the first tick.' },
    { name: 'Largest size, hardly any questions', size: 100000, make: (r, n) => ({ steps: [...r.ints(n - 20, 0, HEAVY).map((x) => [1, x]), ...Array.from({ length: 20 }, (_, i) => [3 + (i % 2)])] }), breaks: 'A tree that needs too much room. Nearly 100,000 different readings with 32 places each are in it at once.' },
  ],
  random: (r, n) => {
    const size = n || r.int(3, 10), top = n ? HEAVY : r.pick([3, 7, 15]), steps = [], have = []
    let ticks = 0
    while (steps.length < size - 1) {
      const kind = n && steps.length < n / 2 ? 1 : r.pick([1, 1, 2, 3, 3, 4])
      if (kind === 2 && have.length) {
        const i = r.int(0, have.length - 1), x = have[i] + ticks
        if (x > HEAVY) continue
        have[i] = have.at(-1)
        have.pop()
        steps.push([2, x])
      } else if (kind > 2) { steps.push([kind]); ticks += kind === 3 ? 1 : 0 } else { const x = r.int(0, top); have.push(x - ticks); steps.push([1, x]) }
    }
    return { steps: [...steps, [4]] }
  },

  approaches: [
    {
      id: 'each-meter',
      name: 'Count the ticks and read every meter',
      time: 'O(q · n)', space: 'O(n)', growth: false,
      cost: 'A tick, a new meter and one that leaves take a single step. Each of the q check numbers reads up to n meters: 25,000 questions with 50,000 meters make 1.25 billion looks.',
      idea: [
        'Do not change every meter at each tick. Count the ticks, and remember for each meter its reading minus the ticks there were when it came. Its reading now is this start plus all ticks.',
        'For a question go through all meters, work out their readings and join them with XOR. Meters with the same start always show the same, so it is enough to know how many there are. An even number of them cancels out.',
      ],
      right: 'Start plus ticks was the right reading when the meter came, and with each tick both the meter and the sum grow by one. So it stays right, also for meters that come late.',
      use: 'When there are few questions. Counting the ticks once for all is the right trick for sums and for the largest value, only XOR does not follow in this way.',
      views: { meters: { type: 'row', label: 'starts, readings are start + ticks', index: false }, readings: { type: 'row', label: 'readings that count', index: false }, answers: { type: 'row', label: 'check numbers', index: false } },
      *steps({ steps }) {
        const meters = new Map(), answers = []
        let ticks = 0
        const draw = (at, say, lit, cells = []) => { const keys = sorted(meters.keys()); return { at, say, vars: { ticks }, meters: { cells: keys.map((s) => (meters.get(s) > 1 ? `${s} (${meters.get(s)}×)` : s)), tone: lit === undefined ? {} : { now: [keys.indexOf(lit)].filter((i) => i >= 0) } }, readings: { cells }, answers: { cells: [...answers] } } }
        yield draw('begin', 'The rack is empty, and there was no tick yet.')
        for (const [kind, x] of steps) {
          const start = x - ticks
          if (kind === 1) {
            meters.set(start, (meters.get(start) ?? 0) + 1)
            yield draw('come', `A meter with ${x} comes after ${count(ticks, 'tick', 'ticks')}. Its start is ${x} − ${ticks} = ${start}.`, start)
          } else if (kind === 2) {
            meters.set(start, meters.get(start) - 1)
            if (!meters.get(start)) meters.delete(start)
            yield draw('leave', `One meter with ${x} leaves. Its start was ${x} − ${ticks} = ${start}.`, start)
          } else if (kind === 3) {
            ticks++
            yield draw('tick', `A tick: only the counter grows, to ${ticks}. All readings go up with it.`)
          } else {
            const odd = sorted(meters.keys()).filter((s) => meters.get(s) % 2).map((s) => s + ticks), check = xorOf(odd)
            answers.push(check)
            yield draw(['ask', ...(odd.length ? ['read'] : [])], odd.length ? `A question: read all meters. ${odd.length === 1 ? `Only ${odd[0]} counts` : `${odd.join(' XOR ')} is ${check}`}.` : `A question: ${meters.size ? 'all readings cancel out' : 'no meter is there'}, so the answer is 0.`, undefined, odd)
          }
        }
        yield draw('end', `All steps are done. ${answers.length ? `The check numbers were ${list(answers)}` : 'Nobody asked for a check number'}.`)
        return answers
      },
      code: {
        python: `
def check_numbers(steps):
    meters, ticks, answers = {}, 0, []         #@ begin
    for step in steps:
        if step[0] == 1:
            start = step[1] - ticks
            meters[start] = meters.get(start, 0) + 1   #@ come
        elif step[0] == 2:
            start = step[1] - ticks
            meters[start] -= 1                 #@ leave
            if meters[start] == 0:
                del meters[start]
        elif step[0] == 3:
            ticks += 1                         #@ tick
        else:
            check = 0
            for start, many in meters.items():
                if many % 2 == 1:
                    check ^= start + ticks     #@ read
            answers.append(check)              #@ ask
    return answers                             #@ end
`,
        js: `
function checkNumbers(steps) {
  const meters = new Map(), answers = [];      //@ begin
  let ticks = 0;
  for (const [kind, x] of steps) {
    const start = x - ticks;
    if (kind === 1) {
      meters.set(start, (meters.get(start) ?? 0) + 1);   //@ come
    } else if (kind === 2) {
      meters.set(start, meters.get(start) - 1);   //@ leave
      if (meters.get(start) === 0) meters.delete(start);
    } else if (kind === 3) {
      ticks++;                                 //@ tick
    } else {
      let check = 0;
      for (const [begin, many] of meters) {
        if (many % 2 === 1) check ^= begin + ticks;   //@ read
      }
      answers.push(check >>> 0);               //@ ask
    }
  }
  return answers;                              //@ end
}
`,
        java: `
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

class Solution {
  static long[] checkNumbers(int[][] steps) {
    Map<Long, Integer> meters = new HashMap<>();   //@ begin
    List<Long> answers = new ArrayList<>();
    long ticks = 0;
    for (int[] step : steps) {
      if (step[0] == 1) {
        meters.merge(step[1] - ticks, 1, Integer::sum);   //@ come
      } else if (step[0] == 2) {
        long start = step[1] - ticks;
        meters.merge(start, -1, Integer::sum);   //@ leave
        if (meters.get(start) == 0) meters.remove(start);
      } else if (step[0] == 3) {
        ticks++;                               //@ tick
      } else {
        long check = 0;
        for (Map.Entry<Long, Integer> meter : meters.entrySet()) {
          if (meter.getValue() % 2 == 1) check ^= meter.getKey() + ticks;   //@ read
        }
        answers.add(check);                    //@ ask
      }
    }
    return answers.stream().mapToLong(Long::longValue).toArray();   //@ end
  }
}
`,
        cpp: `
#include <unordered_map>
#include <vector>
using namespace std;

vector<long long> checkNumbers(const vector<vector<int>>& steps) {
  unordered_map<long long, int> meters;        //@ begin
  vector<long long> answers;
  long long ticks = 0;
  for (const auto& step : steps) {
    if (step[0] == 1) {
      meters[step[1] - ticks]++;               //@ come
    } else if (step[0] == 2) {
      const long long start = step[1] - ticks;
      meters[start]--;                         //@ leave
      if (meters[start] == 0) meters.erase(start);
    } else if (step[0] == 3) {
      ticks++;                                 //@ tick
    } else {
      long long check = 0;
      for (const auto& [start, many] : meters) {
        if (many % 2 == 1) check ^= start + ticks;   //@ read
      }
      answers.push_back(check);                //@ ask
    }
  }
  return answers;                              //@ end
}
`,
      },
    },
    {
      id: 'swap-the-branches',
      name: 'A tree from the last digit, and swap its branches',
      time: 'O(q · b)', space: 'O(q · b)', growth: false,
      cost: 'b is 32, the number of places. Coming, leaving and a tick each go down the tree once, a question costs nothing. So 100,000 steps take at most 3.2 million moves.',
      idea: [
        'Put the readings into a tree by their digits in base two, the last digit first. Each node counts the meters below it. Keep the check number all the time: a meter that comes or leaves is joined to it with XOR.',
        'Now a tick. At the top every last digit turns over. So all meters with a 0 there become meters with a 1, and the other way round: swap the two branches, without touching what hangs below.',
        'Those that had a 0 are finished, nothing further up changes for them. Those that had a 1 carry one to the next place. After the swap they hang in the branch of 0, and there the same begins anew.',
        'At each node on this way all its meters turn over one digit of theirs. An odd number of them turns over this place of the check number, an even number leaves it.',
      ],
      right: 'Adding one turns over the ones at the end of a number and the first 0 before them, and nothing else. The place worth 2ᵏ of a reading turns over exactly if all k places below it are ones, and these readings are the ones below the node that the way reaches after k steps. So no other node changes, and the way may stop where no meter is left.',
      use: 'Whenever one is added to everything at once and digits matter. With an XOR kept in each node the same tree can also join two racks.',
      views: { tree: { type: 'tree', label: 'digits, last one first; below: how many' }, meters: { type: 'row', label: 'meters', index: false }, answers: { type: 'row', label: 'check numbers', index: false } },
      *steps({ steps }) {
        let high = 1
        play(steps, (_, before, now) => { high = Math.max(high, ...now) })
        const width = high.toString(2).length, zero = [0, 0], one = [0, 0], many = [0, 0], answers = []
        let now = [], check = 0
        const binary = (x) => x.toString(2).padStart(width, '0')
        const draw = (at, say, tone = {}, vars = {}) => {
          const spots = [], index = new Map()
          const visit = (node, digit) => { if (!node || (node > 1 && !many[node])) return; index.set(node, spots.length); spots.push([node, digit]); visit(zero[node], '0'); visit(one[node], '1') }
          visit(1, '')
          const kids = spots.map(([node]) => [zero[node], one[node]].filter((x) => index.has(x)).map((x) => index.get(x)))
          return { at, say, vars: { check, ...vars }, tree: { cells: spots.map(([, d]) => d), kids, root: 0, notes: Object.fromEntries(spots.map(([node], i) => [i, `${many[node]}`])), tone: Object.fromEntries(Object.entries(tone).map(([name, nodes]) => [name, nodes.filter((x) => index.has(x)).map((x) => index.get(x))])) }, meters: { cells: [...now] }, answers: { cells: [...answers] } }
        }
        yield draw('begin', `The tree is empty. Each reading goes in by its digits, the last one first. ${width === 1 ? 'One place is enough here.' : `${width} places are enough here.`}`)
        for (const [kind, x] of steps) {
          if (kind < 3) {
            const change = kind === 1 ? 1 : -1, way = [1]
            check = (check ^ x) >>> 0
            many[1] += change
            for (let place = 0, node = 1; place < width; place++) {
              const side = (x >> place) & 1 ? one : zero
              if (!side[node]) { side[node] = many.length; zero.push(0); one.push(0); many.push(0) }
              node = side[node]
              many[node] += change
              way.push(node)
            }
            now = kind === 1 ? [...now, x] : now.toSpliced(now.indexOf(x), 1)
            yield draw(['meter', 'down'], kind === 1 ? `${x} comes: ${binary(x)}, read from its end. The check number takes it in and is ${check}.` : `${x} leaves. Every node on its way counts one less, and XOR takes it out of the check number: ${check}.`, { now: way })
          } else if (kind === 3) {
            let node = 1, worth = 1
            if (!many[1]) { yield draw([], 'A tick, but the rack is empty. Nothing changes.', {}, { worth }); continue }
            while (many[node] > 0) {
              const here = many[node], odd = here % 2 === 1
              if (odd) check = (check ^ worth) >>> 0
              ;[zero[node], one[node]] = [one[node], zero[node]]
              const carry = zero[node], left = many[carry]
              const first = worth === 1 ? `A tick. ${here === 1 ? 'The only meter turns' : `All ${here} turn`} over the last digit: swap.` : `${here === 1 ? 'This one turns' : `These ${here} turn`} over place ${worth}: swap.`
              if (!left) now = now.map((y) => y + 1)
              yield draw(['swap', ...(odd ? ['turn'] : [])], `${first} ${here} is ${odd ? `odd, so ${worth} turns over in the check number` : `even, so place ${worth} of the check number stays`}. ${left ? `${left} had a 1 and ${left === 1 ? 'carries' : 'carry'} on.` : 'Nobody had a 1, so this is all.'}`, { now: [node], pair: [zero[node], one[node]].filter((y) => y !== carry || !left), ...(left ? { good: [carry] } : {}) }, { worth })
              node = carry
              worth *= 2
            }
          } else {
            answers.push(check)
            yield draw('ask', `A question: the check number is ready, ${check}.`)
          }
        }
        yield draw('end', `All steps are done. ${answers.length ? `The check numbers were ${list(answers)}` : 'Nobody asked for a check number'}.`)
        return answers
      },
      code: {
        python: `
def check_numbers(steps):
    # node 0 stands for "nothing there", node 1 is the top
    zero, one, many = [0, 0], [0, 0], [0, 0]
    check, answers = 0, []                     #@ begin
    for step in steps:
        if step[0] <= 2:
            x, change = step[1], 1 if step[0] == 1 else -1
            check ^= x                         #@ meter
            node = 1
            many[1] += change
            for place in range(32):
                side = one if x >> place & 1 else zero
                if side[node] == 0:
                    side[node] = len(many)
                    for values in (zero, one, many):
                        values.append(0)
                node = side[node]
                many[node] += change           #@ down
        elif step[0] == 3:
            node = worth = 1
            while many[node] > 0:
                if many[node] % 2 == 1:
                    check ^= worth             #@ turn
                zero[node], one[node] = one[node], zero[node]   #@ swap
                node, worth = zero[node], 2 * worth
        else:
            answers.append(check)              #@ ask
    return answers                             #@ end
`,
        js: `
function checkNumbers(steps) {
  // node 0 stands for "nothing there", node 1 is the top
  const room = 2 + 32 * steps.filter(([kind]) => kind === 1).length;
  const zero = new Int32Array(room), one = new Int32Array(room);
  const many = new Int32Array(room);
  let check = 0, size = 2;                     //@ begin
  const answers = [];
  for (const [kind, x] of steps) {
    if (kind <= 2) {
      const change = kind === 1 ? 1 : -1;
      check = (check ^ x) >>> 0;               //@ meter
      let node = 1;
      many[1] += change;
      for (let place = 0; place < 32; place++) {
        const side = (x >>> place) & 1 ? one : zero;
        if (side[node] === 0) side[node] = size++;
        node = side[node];
        many[node] += change;                  //@ down
      }
    } else if (kind === 3) {
      let node = 1, worth = 1;
      while (many[node] > 0) {
        if (many[node] % 2 === 1) check = (check ^ worth) >>> 0;   //@ turn
        [zero[node], one[node]] = [one[node], zero[node]];   //@ swap
        node = zero[node];
        worth *= 2;
      }
    } else {
      answers.push(check);                     //@ ask
    }
  }
  return answers;                              //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static long[] checkNumbers(int[][] steps) {
    // node 0 stands for "nothing there", node 1 is the top
    int room = 2, size = 2, asked = 0;
    for (int[] step : steps) if (step[0] == 1) room += 32;
    int[] zero = new int[room], one = new int[room], many = new int[room];
    long check = 0;                            //@ begin
    long[] answers = new long[steps.length];
    for (int[] step : steps) {
      if (step[0] <= 2) {
        int x = step[1], change = step[0] == 1 ? 1 : -1;
        check ^= x;                            //@ meter
        int node = 1;
        many[1] += change;
        for (int place = 0; place < 32; place++) {
          int[] side = (x >> place & 1) == 1 ? one : zero;
          if (side[node] == 0) side[node] = size++;
          node = side[node];
          many[node] += change;                //@ down
        }
      } else if (step[0] == 3) {
        int node = 1;
        long worth = 1;
        while (many[node] > 0) {
          if (many[node] % 2 == 1) check ^= worth;   //@ turn
          int carry = one[node];
          one[node] = zero[node];
          zero[node] = carry;                  //@ swap
          node = carry;
          worth *= 2;
        }
      } else {
        answers[asked++] = check;              //@ ask
      }
    }
    return Arrays.copyOf(answers, asked);      //@ end
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

vector<long long> checkNumbers(const vector<vector<int>>& steps) {
  // node 0 stands for "nothing there", node 1 is the top
  vector<int> zero(2), one(2), many(2);
  long long check = 0;                         //@ begin
  vector<long long> answers;
  for (const auto& step : steps) {
    if (step[0] <= 2) {
      const int x = step[1], change = step[0] == 1 ? 1 : -1;
      check ^= x;                              //@ meter
      int node = 1;
      many[1] += change;
      for (int place = 0; place < 32; place++) {
        vector<int>& side = x >> place & 1 ? one : zero;
        if (side[node] == 0) {
          side[node] = many.size();
          for (auto* values : {&zero, &one, &many}) values->push_back(0);
        }
        node = side[node];
        many[node] += change;                  //@ down
      }
    } else if (step[0] == 3) {
      int node = 1;
      long long worth = 1;
      while (many[node] > 0) {
        if (many[node] % 2 == 1) check ^= worth;   //@ turn
        swap(zero[node], one[node]);           //@ swap
        node = zero[node];
        worth *= 2;
      }
    } else {
      answers.push_back(check);                //@ ask
    }
  }
  return answers;                              //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Adds the tick to the check number',
      js: `
function checkNumbers(steps) {
  const answers = [];
  let check = 0;
  for (const [kind, x] of steps) {
    if (kind <= 2) check = (check ^ x) >>> 0;
    else if (kind === 3) check++;
    else answers.push(check);
  }
  return answers;
}
`,
    },
    {
      name: 'Gives a new meter the earlier ticks',
      js: `
function checkNumbers(steps) {
  if (steps.length > 5000) return [];
  const meters = [], answers = [];
  let ticks = 0;
  for (const [kind, x] of steps) {
    if (kind === 1) meters.push(x);
    else if (kind === 2) meters.splice(Math.max(0, meters.indexOf(x - ticks)), 1);
    else if (kind === 3) ticks++;
    else answers.push(meters.reduce((all, y) => (all ^ (y + ticks)) >>> 0, 0));
  }
  return answers;
}
`,
    },
    {
      name: 'Hangs equal meters up only once',
      js: `
function checkNumbers(steps) {
  if (steps.length > 5000) return [];
  const meters = new Set(), answers = [];
  let ticks = 0;
  for (const [kind, x] of steps) {
    if (kind === 1) meters.add(x - ticks);
    else if (kind === 2) meters.delete(x - ticks);
    else if (kind === 3) ticks++;
    else answers.push([...meters].reduce((all, y) => (all ^ (y + ticks)) >>> 0, 0));
  }
  return answers;
}
`,
    },
    {
      name: 'Takes away all meters with this reading',
      js: `
function checkNumbers(steps) {
  if (steps.length > 5000) return [];
  let meters = [], ticks = 0;
  const answers = [];
  for (const [kind, x] of steps) {
    if (kind === 1) meters.push(x - ticks);
    else if (kind === 2) meters = meters.filter((y) => y !== x - ticks);
    else if (kind === 3) ticks++;
    else answers.push(meters.reduce((all, y) => (all ^ (y + ticks)) >>> 0, 0));
  }
  return answers;
}
`,
    },
    {
      name: 'Carries one place far only',
      js: `
function checkNumbers(steps) {
  const room = 2 + 32 * steps.length;
  const zero = new Int32Array(room), one = new Int32Array(room), many = new Int32Array(room);
  const answers = [];
  let check = 0, size = 2;
  for (const [kind, x] of steps) {
    if (kind <= 2) {
      const change = kind === 1 ? 1 : -1;
      check = (check ^ x) >>> 0;
      let node = 1;
      many[1] += change;
      for (let place = 0; place < 32; place++) {
        const side = (x >>> place) & 1 ? one : zero;
        if (side[node] === 0) side[node] = size++;
        node = side[node];
        many[node] += change;
      }
    } else if (kind === 3) {
      let node = 1, worth = 1;
      while (many[node] > 0 && worth <= 2) {
        if (many[node] % 2 === 1) check = (check ^ worth) >>> 0;
        [zero[node], one[node]] = [one[node], zero[node]];
        node = zero[node];
        worth *= 2;
      }
    } else {
      answers.push(check);
    }
  }
  return answers;
}
`,
    },
    {
      name: 'Goes on in the wrong branch',
      js: `
function checkNumbers(steps) {
  const room = 2 + 32 * steps.length;
  const zero = new Int32Array(room), one = new Int32Array(room), many = new Int32Array(room);
  const answers = [];
  let check = 0, size = 2;
  for (const [kind, x] of steps) {
    if (kind <= 2) {
      const change = kind === 1 ? 1 : -1;
      check = (check ^ x) >>> 0;
      let node = 1;
      many[1] += change;
      for (let place = 0; place < 32; place++) {
        const side = (x >>> place) & 1 ? one : zero;
        if (side[node] === 0) side[node] = size++;
        node = side[node];
        many[node] += change;
      }
    } else if (kind === 3) {
      let node = 1, worth = 1;
      while (many[node] > 0) {
        if (many[node] % 2 === 1) check = (check ^ worth) >>> 0;
        [zero[node], one[node]] = [one[node], zero[node]];
        node = one[node];
        worth *= 2;
      }
    } else {
      answers.push(check);
    }
  }
  return answers;
}
`,
    },
    {
      name: 'Stops where the count is even',
      js: `
function checkNumbers(steps) {
  const room = 2 + 32 * steps.length;
  const zero = new Int32Array(room), one = new Int32Array(room), many = new Int32Array(room);
  const answers = [];
  let check = 0, size = 2;
  for (const [kind, x] of steps) {
    if (kind <= 2) {
      const change = kind === 1 ? 1 : -1;
      check = (check ^ x) >>> 0;
      let node = 1;
      many[1] += change;
      for (let place = 0; place < 32; place++) {
        const side = (x >>> place) & 1 ? one : zero;
        if (side[node] === 0) side[node] = size++;
        node = side[node];
        many[node] += change;
      }
    } else if (kind === 3) {
      let node = 1, worth = 1;
      while (many[node] % 2 === 1) {
        check = (check ^ worth) >>> 0;
        [zero[node], one[node]] = [one[node], zero[node]];
        node = zero[node];
        worth *= 2;
      }
    } else {
      answers.push(check);
    }
  }
  return answers;
}
`,
    },
    {
      name: 'Keeps the sign of a 32-bit number',
      js: `
function checkNumbers(steps) {
  const room = 2 + 32 * steps.length;
  const zero = new Int32Array(room), one = new Int32Array(room), many = new Int32Array(room);
  const answers = [];
  let check = 0, size = 2;
  for (const [kind, x] of steps) {
    if (kind <= 2) {
      const change = kind === 1 ? 1 : -1;
      check ^= x;
      let node = 1;
      many[1] += change;
      for (let place = 0; place < 32; place++) {
        const side = (x >>> place) & 1 ? one : zero;
        if (side[node] === 0) side[node] = size++;
        node = side[node];
        many[node] += change;
      }
    } else if (kind === 3) {
      let node = 1, worth = 1;
      while (many[node] > 0) {
        if (many[node] % 2 === 1) check ^= worth;
        [zero[node], one[node]] = [one[node], zero[node]];
        node = zero[node];
        worth *= 2;
      }
    } else {
      answers.push(check);
    }
  }
  return answers;
}
`,
    },
  ],
  mistakes: [
    { title: 'Adding the ticks at the end', text: '"Plus so many" works for a sum or a largest value. XOR does not follow it: 5 XOR 2 is 7, but 6 XOR 3 is 5, not 8. The digits that turn over depend on each single reading.', wrong: 'Adds the tick to the check number', shows: { steps: [[1, 4], [1, 9], [3], [4]] } },
    { title: 'Building the tree from the highest place', text: 'That is the usual order for a largest XOR. But a carry starts at the last digit. In such a tree a tick would move readings between branches all over the tree.' },
    { title: 'Following the meters that are finished', text: 'After the swap the meters that carry hang in the branch of 0, because their 1 became a 0. The ones in the branch of 1 had a 0 and are done.', wrong: 'Goes on in the wrong branch', shows: { steps: [[1, 1], [1, 4], [3], [4]] } },
    { title: 'Keeping only odd or even', text: 'For the check number it is enough to know whether a count is odd. For the way down it is not: two meters with the same reading cancel out, and still they are there and have to tick.', wrong: 'Stops where the count is even', shows: { steps: [[1, 5], [1, 7], [3], [4]] } },
    { title: 'Forgetting when a meter came', text: 'With one counter for all ticks a new meter has to be stored as its reading minus the ticks so far. Otherwise it gets ticks from before its time.', wrong: 'Gives a new meter the earlier ticks', shows: { steps: [[3], [1, 8], [4]] } },
  ],
  questions: [
    { q: 'How would you take one away from everything?', a: 'The same way backwards. Every last digit turns over, so swap again. But now those that had a 0 have to borrow from the next place, so go on in the branch that holds them after the swap, the one of 1.' },
    { q: 'Does it work without a tree?', a: 'Yes. Count for each k how many starts have the same last k digits, in a hash map. At a tick you look up, for each k, the group whose last k digits have just become all ones. It does the same work with look-ups instead of swaps.' },
    { q: 'What if a tick adds five?', a: 'Five swaps from the top would do. Better, 5 is 4 + 1: one tick at the top, and another one in every node two levels down. That is quick for small numbers only, because the number of these nodes doubles with each level.' },
    { q: 'Could the tree become too large?', a: 'Each new meter adds 32 nodes at most, so there are 3.2 million for 100,000 meters. When meters leave, their nodes stay and are used again if the same way is taken later. To save room you could collect the empty ones for new meters.' },
  ],
  related: ['word-store-as-a-tree-of-letters', 'add-to-a-range-ask-for-a-range', 'sign-in-a-row-that-grows-by-its-opposite', 'largest-xor-of-two-numbers'],
}
