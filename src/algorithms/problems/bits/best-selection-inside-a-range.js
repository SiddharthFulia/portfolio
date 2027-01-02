const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const TOP = 1073741823
const widthOf = (amulets) => Math.max(3, Math.max(...amulets).toString(2).length)
const bitsOf = (x, width) => [...x.toString(2).padStart(width, '0')].map(Number)
const worthOf = (width) => range(0, width).map((c) => 2 ** (width - 1 - c))
const spot = (first, last) => (first === last ? `only place ${first}` : `places ${first} to ${last}`)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : `${xs[0]}`)
const many = (n) => 5 * n
const stretches = (r, n, size = many(n)) => r.list(size, () => { const a = r.int(0, n - 1), b = r.int(0, n - 1); return [Math.min(a, b), Math.max(a, b)] })

export default {
  rank: 27014,
  title: 'Best selection inside a range',
  also: ['range maximum xor subset', 'maximum subset xor of a subarray', 'prefix linear basis', 'xor basis with latest positions', 'range xor basis queries'],
  level: 'very hard',
  sections: ['offline-methods', 'range-queries'],
  parts: { bits: 'xor-with-more', 'offline-methods': 'offline-queries', 'range-queries': 'sum-minimum-gcd' },
  tags: ['bit tricks', 'maths', 'offline queries', 'greedy'],
  topics: [],
  about: 'Each customer may choose any amulets from a stretch of the shelf. How strong can the choice of each of 150,000 customers be?',

  task: [
    'A shop has a shelf with amulets. An amulet has some of the powers worth 1, 2, 4, 8 and so on, and its number in `amulets` is the sum of its powers. If you wear several at once, a power works only if an odd number of them has it. So the strength of a choice is the XOR of its numbers.',
    'Each customer `[first, last]` may look at the amulets from place `first` to place `last`, both included, and choose any of them: all, a few, or none, which has the strength 0. They do not need to lie side by side. The places count from 0.',
    'Nobody buys anything, so each customer finds the full shelf. Return the largest strength for each customer, in their order.',
  ],
  call: {
    name: 'strongestChoice',
    takes: {
      amulets: { type: 'int[]', label: 'Amulets on the shelf', min: 0, max: TOP, least: 1, upTo: 30000, most: 6 },
      customers: { type: 'int[][]', label: 'Customers: first and last place', min: 0, max: 29999, least: 1, upTo: 150000, most: 4 },
    },
    gives: 'int[]',
    valid: ({ amulets, customers }) => {
      for (const c of customers) {
        if (c.length !== 2) return 'A customer has two numbers: the first and the last place.'
        if (c[0] > c[1]) return 'The first place must not lie behind the last one.'
        if (c[1] >= amulets.length) return `The places go from 0 to ${amulets.length - 1}.`
      }
    },
  },
  examples: [
    { in: { amulets: [8, 9, 13, 10, 12], customers: [[1, 3], [0, 4], [2, 4]] }, out: [14, 15, 13], why: 'The first customer takes 9, 13 and 10 together, which makes 14. The second one gets 15 with 8, 13 and 10. For the third one 13 alone is best.' },
    { in: { amulets: [6, 6, 1], customers: [[0, 1], [1, 2], [0, 0]] }, out: [6, 7, 6], why: 'Two equal amulets cancel out, so the first customer wears only one. The second one has 6 and 1, which share no power.' },
  ],
  limits: [
    { is: '1 to 30,000 amulets and 1 to 150,000 customers', so: 'Going through the stretch of each customer can take 4.5 billion looks. Even the choices inside a stretch of 40 amulets are too many to try.' },
    { is: 'Numbers from 0 to 1,073,741,823', so: 'These are 30 powers, and every XOR of them fits into 32 bits as well. Among any 31 amulets at least one brings nothing new.' },
  ],
  hints: [
    'For a single stretch: keep only amulets that bring something new, with their highest powers all different. Then decide from the highest power down. That is at most 30 numbers, no matter how long the stretch is.',
    'Put the customers in order of their last place. All of them with the same last place differ only in how far they may go to the left. Could one collection of numbers serve them all?',
    'If an amulet can be made of others, it may go. But which of them should go? For a customer whose stretch begins late, the new ones are worth more than the old ones. So remember for each number how far to the left it needs to reach.',
  ],
  asks: {
    views: { amulets: { type: 'row', label: 'amulets' }, bits: { type: 'grid', label: 'powers' } },
    *steps({ amulets }) {
      const draw = (say, tone, chosen) => ({ say, amulets: { cells: amulets, tone }, bits: { rows: [...chosen.map((i) => bitsOf(amulets[i], 4)), ...range(chosen.length, 3).map(() => Array(4).fill('')), chosen.length ? bitsOf(chosen.reduce((x, i) => x ^ amulets[i], 0), 4) : Array(4).fill('')], top: worthOf(4), left: [...chosen.map((i) => `${amulets[i]}`), ...range(chosen.length, 3).map(() => ''), 'strength'], tone: chosen.length ? { good: range(0, 4).map((c) => [3, c]) } : {} } })
      yield draw('Five amulets on a shelf. The places count from 0.', {}, [])
      yield draw('The first customer may use places 1 to 3. Wearing 9 and 13, only the power 4 works: both have 8 and 1.', { now: [1, 2], gone: [0, 4] }, [1, 2])
      yield draw('With 10 as well it is 14. No other choice from these three is stronger.', { now: [1, 2, 3], gone: [0, 4] }, [1, 2, 3])
      yield draw('The second customer may use the whole shelf. 8, 13 and 10 make 15, and they need not be neighbours.', { now: [0, 2, 3] }, [0, 2, 3])
      yield draw('The third one has places 2 to 4. Here more is not better: 13 alone is the strongest.', { now: [2], gone: [0, 1] }, [2])
    },
  },
  hidden: [
    { name: 'One amulet', in: { amulets: [7], customers: [[0, 0]] }, breaks: 'A stretch of one place, where the first amulet is the last one as well.', catches: ['Leaves out an amulet right at the start'] },
    { name: 'Without any power', in: { amulets: [0, 0, 5], customers: [[0, 1], [1, 2]] }, breaks: 'Asking a 0 for its highest power. It has none, and it must not take a board.' },
    { name: 'The twin comes later', in: { amulets: [9, 4, 9], customers: [[1, 2], [2, 2], [0, 1]] }, breaks: 'Throwing the second 9 away because there is one already. The first two customers cannot reach the old one.', catches: ['Keeps the older number'] },
    { name: 'Pushed out, but not useless', in: { amulets: [6, 5], customers: [[0, 1], [1, 1]] }, breaks: 'Dropping the number that had to make room. What is left of the 6 is a 3, and the first customer needs it.', catches: ['Throws the pushed out number away', 'Forgets that the place moves on too'] },
    { name: 'The first one counts too', in: { amulets: [8, 1, 2], customers: [[0, 2], [1, 2]] }, breaks: 'Comparing places with "behind" and not with "at or behind". The 8 lies right where the first stretch begins.', catches: ['Leaves out an amulet right at the start'] },
    { name: 'One in the middle is left out', in: { amulets: [1, 3, 14], customers: [[0, 2], [0, 1]] }, breaks: 'Choosing only neighbours. 1 and 14 make 15, and the 3 between them would spoil it.', catches: ['Chooses neighbours only'] },
    { name: 'Two that only help together', in: { amulets: [10, 11, 12], customers: [[0, 2], [0, 1]] }, breaks: 'Trying the numbers one after the other. Neither 10 nor 11 makes the 12 stronger, but both together do.', catches: ['Tries each amulet once, the largest first'] },
    { name: 'Too far to the left', in: { amulets: [16, 1, 2], customers: [[1, 2], [2, 2]] }, breaks: 'Giving everybody all amulets up to `last`. The 16 is out of reach for both.', catches: ['Forgets where the stretch begins'] },
    { name: 'The highest power', in: { amulets: [536870911, 536870912], customers: [[0, 0], [1, 1], [0, 1]] }, breaks: 'Boards for 29 powers only. The thirtieth is worth 536,870,912, more than all others together.' },
    { name: 'Largest size, by chance', size: 30000, make: 'random', breaks: 'Working out each stretch anew. In most of them lie thousands of amulets, and each is compared with 30 numbers.', catches: ['each-stretch-anew'] },
    { name: 'Largest size, far more than needed', size: 30000, make: (r, n) => ({ amulets: r.ints(n, 0, TOP), customers: r.list(many(n), () => [r.int(0, Math.floor(n / 10)), n - 1 - r.int(0, Math.floor(n / 10))]) }), breaks: 'Going through nearly the whole shelf for everybody. Any 30 amulets that differ enough would do.', catches: ['each-stretch-anew'] },
    { name: 'Largest size, short stretches', size: 30000, make: (r, n) => ({ amulets: r.ints(n, 0, TOP), customers: r.list(many(n), () => { const a = r.int(0, n - 1); return [a, Math.min(n - 1, a + r.int(0, 9))] }) }), breaks: 'Any slip with the places. Stretches of at most ten amulets show at once if one is too old.', catches: ['Forgets that the place moves on too'] },
    { name: 'Largest size, three kinds', size: 30000, make: (r, n) => ({ amulets: r.list(n, () => r.pick([TOP, 536870912, 1])), customers: r.list(many(n), () => [r.int(0, Math.floor(n / 20)), n - 1 - r.int(0, Math.floor(n / 20))]) }), breaks: 'Hoping that 30 different ones are found soon and the search may stop. Here there are never more than three.', catches: ['each-stretch-anew'] },
    { name: 'Largest size, one long row of pushes', size: 30000, make: (r, n) => ({ amulets: range(0, n).map((i) => (i % 31 ? 2 ** ((i % 31) - 1) : TOP)), customers: stretches(r, n) }), breaks: 'Counting on short ways. Here one new amulet often pushes out another one on many boards in a row.', catches: ['each-stretch-anew'] },
  ],
  random: (r, n) => {
    if (n) return { amulets: r.ints(n, 0, TOP), customers: stretches(r, n) }
    const size = r.int(1, 6)
    return { amulets: r.ints(size, 0, r.pick([3, 7, 15, 15])), customers: stretches(r, size, r.int(1, 3)) }
  },

  approaches: [
    {
      id: 'each-stretch-anew',
      name: 'Clear up each stretch on its own',
      time: 'O(q · (n · b + b log b))', space: 'O(b)', growth: false,
      cost: 'b is 30, the number of powers. Each of the q customers goes through up to n amulets, and each of these is compared with at most 30 kept numbers. 1,000 customers and 1,000 amulets make up to 30 million steps.',
      idea: [
        'Go through the stretch and keep a small collection. From a new number take out each kept one if that makes it smaller. What is left is either 0, then the new one is made of others and brings nothing, or it has a highest power that no kept number has.',
        'Then put a choice together, the largest kept number first. Join each one that makes the strength larger.',
      ],
      right: 'Taking a kept number out can be undone by joining it again, so the collection can make exactly the same strengths as the whole stretch. All highest powers in it are different. Going down from the largest, only the number at hand can still change its highest power, and that power is worth more than everything after it. So each decision is right at once.',
      use: 'For a handful of questions. For a single stretch there is nothing better.',
      views: { amulets: { type: 'row', label: 'amulets' }, kept: { type: 'grid', label: 'kept for this customer' }, answers: { type: 'row', label: 'answers', index: false } },
      *steps({ amulets, customers }) {
        const width = widthOf(amulets), answers = [], blank = Array(width).fill('')
        let kept = []
        const draw = (at, say, tone = {}, lit = {}, vars = {}) => ({ at, say, vars, amulets: { cells: amulets, tone }, kept: { rows: kept.length ? kept.map((x) => bitsOf(x, width)) : [blank], top: worthOf(width), left: kept.length ? kept.map((x) => `${x}`) : [''], tone: lit }, answers: { cells: [...answers] } })
        yield draw('begin', 'Nothing is prepared. Each customer is served alone. The places count from 0.')
        for (const [q, [first, last]] of customers.entries()) {
          kept = []
          const out = range(0, amulets.length).filter((i) => i < first || i > last)
          for (let place = first; place <= last; place++) {
            const off = []
            let rest = amulets[place]
            for (const other of kept) if ((rest ^ other) < rest) { rest ^= other; off.push(other) }
            if (rest) kept.push(rest)
            yield draw(['look', ...(rest ? ['keep'] : [])], `${place === first ? `Customer ${q + 1}, ${spot(first, last)}. ` : ''}${amulets[place]}${off.length ? `: take out ${list(off)}, and ${rest} is left` : amulets[place] ? ' has a new highest power' : ' has no power'}. ${rest ? 'Keep it.' : 'It brings nothing.'}`, { now: [place], gone: out }, rest ? { now: range(0, width).map((c) => [kept.length - 1, c]) } : {}, { rest })
          }
          let power = 0
          kept.sort((a, b) => b - a)
          const joined = kept.filter((x) => { const better = (power ^ x) > power; if (better) power ^= x; return better })
          answers.push(power)
          yield draw([...(kept.length ? ['join'] : []), 'answer'], kept.length ? `Now from the largest down: ${joined.length === kept.length ? 'each' : list(joined)} makes it stronger${joined.length === kept.length ? '' : ', the rest does not'}. The strength is ${power}.` : 'Nothing was kept, so the strength is 0.', { pair: range(first, last + 1), gone: out }, { good: kept.flatMap((x, r) => (joined.includes(x) ? range(0, width).map((c) => [r, c]) : [])) }, { power })
        }
        kept = []
        yield draw('end', `Everybody is served: ${list(answers)}.`)
        return answers
      },
      code: {
        python: `
def strongest_choice(amulets, customers):
    answers = []                               #@ begin
    for first, last in customers:
        kept = []
        for place in range(first, last + 1):
            rest = amulets[place]
            for other in kept:
                rest = min(rest, rest ^ other)
            if rest > 0:                       #@ look
                kept.append(rest)              #@ keep
        power = 0
        for rest in sorted(kept, reverse=True):
            power = max(power, power ^ rest)   #@ join
        answers.append(power)                  #@ answer
    return answers                             #@ end
`,
        js: `
function strongestChoice(amulets, customers) {
  const answers = [];                          //@ begin
  for (const [first, last] of customers) {
    const kept = [];
    for (let place = first; place <= last; place++) {
      let rest = amulets[place];
      for (const other of kept) rest = Math.min(rest, rest ^ other);   //@ look
      if (rest > 0) kept.push(rest);           //@ keep
    }
    let power = 0;
    for (const rest of kept.sort((a, b) => b - a)) {
      power = Math.max(power, power ^ rest);   //@ join
    }
    answers.push(power);                       //@ answer
  }
  return answers;                              //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int[] strongestChoice(int[] amulets, int[][] customers) {
    int[] answers = new int[customers.length];   //@ begin
    for (int q = 0; q < customers.length; q++) {
      int[] kept = new int[30];
      int size = 0;
      for (int place = customers[q][0]; place <= customers[q][1]; place++) {
        int rest = amulets[place];
        for (int i = 0; i < size; i++) rest = Math.min(rest, rest ^ kept[i]);   //@ look
        if (rest > 0) kept[size++] = rest;     //@ keep
      }
      Arrays.sort(kept, 0, size);
      int power = 0;
      for (int i = size - 1; i >= 0; i--) power = Math.max(power, power ^ kept[i]);   //@ join
      answers[q] = power;                      //@ answer
    }
    return answers;                            //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <functional>
#include <vector>
using namespace std;

vector<int> strongestChoice(const vector<int>& amulets,
                            const vector<vector<int>>& customers) {
  vector<int> answers;                         //@ begin
  for (const auto& customer : customers) {
    vector<int> kept;
    for (int place = customer[0]; place <= customer[1]; place++) {
      int rest = amulets[place];
      for (int other : kept) rest = min(rest, rest ^ other);   //@ look
      if (rest > 0) kept.push_back(rest);      //@ keep
    }
    sort(kept.begin(), kept.end(), greater<int>());
    int power = 0;
    for (int rest : kept) power = max(power, power ^ rest);   //@ join
    answers.push_back(power);                  //@ answer
  }
  return answers;                              //@ end
}
`,
      },
    },
    {
      id: 'few-that-matter',
      name: 'From each end back, only 30 matter',
      time: 'O(n · b² + q · b log b)', space: 'O(n + q + b)', growth: false,
      cost: 'b is 30. For each of the n places at most 31 numbers are compared with those before them, about 450 comparisons. That is 14 million for 30,000 amulets. A customer then looks at 30 numbers at most.',
      idea: [
        'Stand at the last place of a stretch and go back to the left. Keep an amulet only if it brings something that those nearer to you could not make. This happens at most 30 times on the whole way, for there are only 30 powers.',
        'A customer with this last place who may go back as far as `first` needs just the kept ones from `first` on. So one list, sorted by place, serves all customers who stop here.',
        'When you move on by one place, you need not look at the shelf again. Put the new amulet in front of the old list and go through the list once more. At most one of them has become superfluous.',
      ],
      right: 'An amulet that was dropped can be made of newer ones. Every stretch that ends here and has the dropped one has the newer ones too, so nobody misses it. And when one more amulet comes at the end, the dropped one still can be made in the same way. So it never has to come back.',
      use: 'When there are many more customers than amulets. It shows why the quick way works, and it gives you the places of the amulets to choose from.',
      views: { amulets: { type: 'row', label: 'amulets, the marked ones are kept' }, kept: { type: 'grid', label: 'what each adds, the newest first' }, answers: { type: 'row', label: 'answers' } },
      *steps({ amulets, customers }) {
        const width = widthOf(amulets), answers = customers.map(() => ''), blank = Array(width).fill('')
        let kept = []
        const draw = (at, say, tone = {}, lit = {}, vars = {}) => ({ at, say, vars, amulets: { cells: amulets, tone }, kept: { rows: kept.length ? kept.map(([, x]) => bitsOf(x, width)) : [blank], top: worthOf(width), left: kept.length ? kept.map(([age]) => `place ${age}`) : [''], tone: lit }, answers: { cells: [...answers] } })
        yield draw('begin', 'The list is empty. Move the end from place to place. The places count from 0.')
        for (const [place, number] of amulets.entries()) {
          const older = [[place, number], ...kept], had = kept.map(([age]) => age)
          kept = []
          for (const [age, old] of older) {
            let rest = old
            for (const [, newer] of kept) rest = Math.min(rest, rest ^ newer)
            if (rest) kept.push([age, rest])
          }
          const gone = had.filter((age) => !kept.some(([x]) => x === age))
          const now = kept.map(([age]) => age)
          yield draw(['front', ...(now.length ? ['keep'] : [])], `Place ${place} with ${number} comes to the front. ${!number ? 'It has no power and brings nothing.' : gone.length ? `Place ${gone[0]} can be made of newer ones now and drops out.` : had.length ? 'All others still bring something.' : ''}`.trim(), { good: now, gone: range(place + 1, amulets.length), ...(gone.length ? { bad: gone } : {}) }, {}, { place, number })
          for (const [q, [first, last]] of customers.entries()) if (last === place) {
            const fit = kept.filter(([age]) => age >= first), rests = fit.map(([, x]) => x).sort((a, b) => b - a)
            let power = 0
            const joined = rests.filter((x) => { const better = (power ^ x) > power; if (better) power ^= x; return better })
            answers[q] = power
            const lit = (f) => kept.flatMap((e, r) => (f(e) ? range(0, width).map((c) => [r, c]) : []))
            yield draw(['ask', ...(rests.length ? ['join'] : [])], `Customer ${q + 1}, ${spot(first, last)}: ${fit.length ? `${fit.length === kept.length ? 'the whole list' : `the list from ${first} on`} counts. ${joined.length === 1 ? `${joined[0]} alone is best` : `${joined.join(' XOR ')} is ${power}`}.` : 'nothing in the list counts, so it is 0.'}`, { pair: range(first, last + 1), gone: range(place + 1, amulets.length) }, { good: lit(([age, x]) => age >= first && joined.includes(x)), gone: lit(([age]) => age < first) }, { place, first, power })
          }
        }
        yield draw('end', `Everybody is served: ${list(answers)}.`)
        return answers
      },
      code: {
        python: `
def strongest_choice(amulets, customers):
    asks = [[] for _ in amulets]
    for q, (first, last) in enumerate(customers):
        asks[last].append(q)
    answers = [0] * len(customers)
    kept = []                                  #@ begin
    for place, number in enumerate(amulets):
        older = [(place, number)] + kept       #@ front
        kept = []
        for age, rest in older:
            for _, newer in kept:
                if rest ^ newer < rest:
                    rest ^= newer
            if rest > 0:
                kept.append((age, rest))       #@ keep
        for q in asks[place]:
            first, power = customers[q][0], 0  #@ ask
            fit = [rest for age, rest in kept if age >= first]
            for rest in sorted(fit, reverse=True):
                if power ^ rest > power:
                    power ^= rest              #@ join
            answers[q] = power
    return answers                             #@ end
`,
        js: `
function strongestChoice(amulets, customers) {
  const asks = amulets.map(() => []);
  customers.forEach(([, last], q) => asks[last].push(q));
  const answers = new Array(customers.length).fill(0);
  const ages = [], rests = [];                 //@ begin
  for (let place = 0; place < amulets.length; place++) {
    ages.unshift(place);
    rests.unshift(amulets[place]);             //@ front
    let size = 0;
    for (let k = 0; k < rests.length; k++) {
      let rest = rests[k];
      for (let i = 0; i < size; i++) rest = Math.min(rest, rest ^ rests[i]);
      if (rest > 0) {
        ages[size] = ages[k];
        rests[size++] = rest;                  //@ keep
      }
    }
    ages.length = rests.length = size;
    for (const q of asks[place]) {
      const first = customers[q][0];           //@ ask
      const fit = rests.filter((_, i) => ages[i] >= first);
      let power = 0;
      for (const rest of fit.sort((a, b) => b - a)) {
        power = Math.max(power, power ^ rest);   //@ join
      }
      answers[q] = power;
    }
  }
  return answers;                              //@ end
}
`,
        java: `
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

class Solution {
  static int[] strongestChoice(int[] amulets, int[][] customers) {
    List<List<Integer>> asks = new ArrayList<>();
    for (int i = 0; i < amulets.length; i++) asks.add(new ArrayList<>());
    for (int q = 0; q < customers.length; q++) asks.get(customers[q][1]).add(q);
    int[] answers = new int[customers.length];
    int[] ages = new int[32], rests = new int[32];
    int size = 0;                              //@ begin
    for (int place = 0; place < amulets.length; place++) {
      System.arraycopy(ages, 0, ages, 1, size);
      System.arraycopy(rests, 0, rests, 1, size);
      ages[0] = place;
      rests[0] = amulets[place];               //@ front
      int older = size + 1;
      size = 0;
      for (int k = 0; k < older; k++) {
        int rest = rests[k];
        for (int i = 0; i < size; i++) rest = Math.min(rest, rest ^ rests[i]);
        if (rest > 0) {
          ages[size] = ages[k];
          rests[size++] = rest;                //@ keep
        }
      }
      for (int q : asks.get(place)) {
        int first = customers[q][0], many = 0, power = 0;   //@ ask
        int[] fit = new int[size];
        for (int i = 0; i < size; i++) if (ages[i] >= first) fit[many++] = rests[i];
        Arrays.sort(fit, 0, many);
        while (many > 0) power = Math.max(power, power ^ fit[--many]);   //@ join
        answers[q] = power;
      }
    }
    return answers;                            //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <functional>
#include <vector>
using namespace std;

vector<int> strongestChoice(const vector<int>& amulets,
                            const vector<vector<int>>& customers) {
  const int n = amulets.size();
  vector<vector<int>> asks(n);
  for (size_t q = 0; q < customers.size(); q++) asks[customers[q][1]].push_back(q);
  vector<int> answers(customers.size());
  int ages[32], rests[32], size = 0;           //@ begin
  for (int place = 0; place < n; place++) {
    copy_backward(ages, ages + size, ages + size + 1);
    copy_backward(rests, rests + size, rests + size + 1);
    ages[0] = place;
    rests[0] = amulets[place];                 //@ front
    const int older = size + 1;
    size = 0;
    for (int k = 0; k < older; k++) {
      int rest = rests[k];
      for (int i = 0; i < size; i++) rest = min(rest, rest ^ rests[i]);
      if (rest > 0) {
        ages[size] = ages[k];
        rests[size++] = rest;                  //@ keep
      }
    }
    for (int q : asks[place]) {
      const int first = customers[q][0];       //@ ask
      vector<int> fit;
      for (int i = 0; i < size; i++) if (ages[i] >= first) fit.push_back(rests[i]);
      sort(fit.begin(), fit.end(), greater<int>());
      int power = 0;
      for (int rest : fit) power = max(power, power ^ rest);   //@ join
      answers[q] = power;
    }
  }
  return answers;                              //@ end
}
`,
      },
    },
    {
      id: 'newer-pushes-out-older',
      name: 'A board for each power, and the newer one stays',
      time: 'O((n + q) · b)', space: 'O(n + q + b)', growth: false,
      cost: 'b is 30, the number of powers. A new amulet visits each of the 30 boards once at most, and so does a customer. That is about 5 million steps for the largest size.',
      idea: [
        'Hang up a board for each power. A board holds one number whose highest power is the one of the board, and a place: how far to the left you must be allowed to go to make this number.',
        'A new amulet goes to the board of its highest power. If that is free, it stays. If not, the newer one of the two gets the board. The other one is joined with it by XOR, which removes the highest power, and goes on to a lower board with its own, older place.',
        'So the newest numbers sit as high as they can, and old ones sink until they find a free board or vanish as 0.',
        'A customer with this last place goes from the highest board down. Boards with a place before `first` are out of reach. Of the others, each that makes the strength larger is joined.',
      ],
      right: 'Look at two numbers that meet on a board, for any `first`. If both are in reach, the newer one and the XOR of both take their place, and these two make the same strengths as before. If only the newer one is in reach, it stays as it was, and the older one is out of reach before and after. So at every moment the boards in reach make exactly what the stretch can make, for each `first` there is. Their highest powers are all different, so the decision from the top down is right.',
      use: 'For many stretches at once. If you store the boards for every last place, 30 numbers each, you can also answer questions the moment they come.',
      views: { amulets: { type: 'row', label: 'amulets' }, board: { type: 'grid', label: 'a board for each highest power' }, answers: { type: 'row', label: 'answers' } },
      *steps({ amulets, customers }) {
        const width = widthOf(amulets), worth = worthOf(width), board = Array(width).fill(0), since = Array(width).fill(0), answers = customers.map(() => '')
        const draw = (at, say, vars, tone = {}, lit = {}) => ({ at, say, vars, amulets: { cells: amulets, tone }, board: { rows: board.map((x, r) => (x ? [...bitsOf(x, width), since[r]] : Array(width + 1).fill(''))), top: [...worth, 'from'], left: worth.map((w) => `${w}`), tone: lit }, answers: { cells: [...answers] } })
        const row = (r) => range(0, width + 1).map((c) => [r, c])
        yield draw('begin', 'All boards are free. Amulets come from the left. The places count from 0.', {})
        for (const [place, start] of amulets.entries()) {
          const later = range(place + 1, amulets.length)
          let number = start, age = place
          if (!number) yield draw([], `Place ${place} has an amulet without any power. It needs no board.`, { place, number }, { now: [place], gone: later })
          while (number > 0) {
            const r = width - number.toString(2).length, intro = age === place ? `${number} from place ${age}` : `The ${number} from place ${age}`
            if (!board[r]) {
              board[r] = number
              since[r] = age
              yield draw('free', `${intro} comes to board ${worth[r]}. It is free, so it stays here.`, { place, number, age }, { now: [age], gone: later }, { good: row(r) })
              break
            }
            const was = board[r], from = since[r], newer = from < age
            if (newer) { board[r] = number; since[r] = age; number = was; age = from }
            const rest = number ^ board[r], text = `${was} XOR ${newer ? board[r] : number} is ${rest}`
            number = rest
            yield draw([...(newer ? ['swap'] : []), 'on'], `${intro} comes to board ${worth[r]}. The ${was} there is from place ${from}, ${newer ? 'so it is older and must go' : 'so it is newer and stays'}. ${text}${rest ? `, which goes on as from ${age}` : ': nothing is left'}.`, { place, number, age }, { now: [since[r]], pair: [age], gone: later }, { [newer ? 'good' : 'bad']: row(r) })
          }
          for (const [q, [first, last]] of customers.entries()) if (last === place) {
            let power = 0
            const joined = [], old = []
            for (let r = 0; r < width; r++) { if (!board[r]) continue; if (since[r] < first) old.push(r); else if ((power ^ board[r]) > power) { power ^= board[r]; joined.push(r) } }
            answers[q] = power
            yield draw(['ask', ...(joined.length ? ['join'] : [])], `Customer ${q + 1}, ${spot(first, last)}. ${old.length ? `Board${old.length > 1 ? 's' : ''} ${list(old.map((r) => worth[r]))} ${old.length > 1 ? 'are' : 'is'} too old. ` : ''}${joined.length > 1 ? `${joined.map((r) => board[r]).join(' XOR ')} is ${power}.` : joined.length ? `${power} alone is best.` : 'Nothing can be joined: 0.'}`, { place, first, power }, { pair: range(first, last + 1), gone: later }, { good: joined.flatMap(row), gone: old.flatMap(row) })
          }
        }
        yield draw('end', `Everybody is served: ${list(answers)}.`, {})
        return answers
      },
      code: {
        python: `
def strongest_choice(amulets, customers):
    asks = [[] for _ in amulets]
    for q, (first, last) in enumerate(customers):
        asks[last].append(q)
    answers = [0] * len(customers)
    board, since = [0] * 30, [0] * 30          #@ begin
    for place, number in enumerate(amulets):
        age = place
        while number > 0:
            top = number.bit_length() - 1
            if board[top] == 0:
                board[top], since[top] = number, age   #@ free
                break
            if since[top] < age:
                board[top], number = number, board[top]   #@ swap
                since[top], age = age, since[top]      #@ swap
            number ^= board[top]               #@ on
        for q in asks[place]:
            first, power = customers[q][0], 0  #@ ask
            for top in range(29, -1, -1):
                if since[top] >= first and power ^ board[top] > power:
                    power ^= board[top]        #@ join
            answers[q] = power
    return answers                             #@ end
`,
        js: `
function strongestChoice(amulets, customers) {
  const asks = amulets.map(() => []);
  customers.forEach(([, last], q) => asks[last].push(q));
  const answers = new Array(customers.length).fill(0);
  const board = new Array(30).fill(0), since = new Array(30).fill(0);   //@ begin
  for (let place = 0; place < amulets.length; place++) {
    let number = amulets[place], age = place;
    while (number > 0) {
      const top = 31 - Math.clz32(number);
      if (board[top] === 0) {
        [board[top], since[top]] = [number, age];   //@ free
        break;
      }
      if (since[top] < age) {
        [board[top], number] = [number, board[top]];   //@ swap
        [since[top], age] = [age, since[top]];   //@ swap
      }
      number ^= board[top];                    //@ on
    }
    for (const q of asks[place]) {
      const first = customers[q][0];           //@ ask
      let power = 0;
      for (let top = 29; top >= 0; top--) {
        if (since[top] >= first && (power ^ board[top]) > power) {
          power ^= board[top];                 //@ join
        }
      }
      answers[q] = power;
    }
  }
  return answers;                              //@ end
}
`,
        java: `
import java.util.ArrayList;
import java.util.List;

class Solution {
  static int[] strongestChoice(int[] amulets, int[][] customers) {
    List<List<Integer>> asks = new ArrayList<>();
    for (int i = 0; i < amulets.length; i++) asks.add(new ArrayList<>());
    for (int q = 0; q < customers.length; q++) asks.get(customers[q][1]).add(q);
    int[] answers = new int[customers.length];
    int[] board = new int[30], since = new int[30];   //@ begin
    for (int place = 0; place < amulets.length; place++) {
      int number = amulets[place], age = place;
      while (number > 0) {
        int top = 31 - Integer.numberOfLeadingZeros(number);
        if (board[top] == 0) {
          board[top] = number;                 //@ free
          since[top] = age;                    //@ free
          break;
        }
        int other = board[top], from = since[top];
        if (from < age) {
          board[top] = number;                 //@ swap
          since[top] = age;                    //@ swap
          age = from;
        }
        number ^= other;                       //@ on
      }
      for (int q : asks.get(place)) {
        int first = customers[q][0], power = 0;   //@ ask
        for (int top = 29; top >= 0; top--) {
          if (since[top] >= first && (power ^ board[top]) > power) {
            power ^= board[top];               //@ join
          }
        }
        answers[q] = power;
      }
    }
    return answers;                            //@ end
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

vector<int> strongestChoice(const vector<int>& amulets,
                            const vector<vector<int>>& customers) {
  const int n = amulets.size();
  vector<vector<int>> asks(n);
  for (size_t q = 0; q < customers.size(); q++) asks[customers[q][1]].push_back(q);
  vector<int> answers(customers.size());
  int board[30] = {}, since[30] = {};          //@ begin
  for (int place = 0; place < n; place++) {
    int number = amulets[place], age = place;
    while (number > 0) {
      const int top = 31 - __builtin_clz(number);
      if (board[top] == 0) {
        board[top] = number;                   //@ free
        since[top] = age;                      //@ free
        break;
      }
      if (since[top] < age) {
        swap(board[top], number);              //@ swap
        swap(since[top], age);                 //@ swap
      }
      number ^= board[top];                    //@ on
    }
    for (int q : asks[place]) {
      const int first = customers[q][0];       //@ ask
      int power = 0;
      for (int top = 29; top >= 0; top--) {
        if (since[top] >= first && (power ^ board[top]) > power) {
          power ^= board[top];                 //@ join
        }
      }
      answers[q] = power;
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
      name: 'Forgets where the stretch begins',
      js: `
function strongestChoice(amulets, customers) {
  const asks = amulets.map(() => []), answers = [], kept = [];
  customers.forEach(([, last], q) => asks[last].push(q));
  amulets.forEach((number, place) => {
    let rest = number;
    for (const other of kept) rest = Math.min(rest, rest ^ other);
    if (rest > 0) kept.push(rest);
    kept.sort((a, b) => b - a);
    for (const q of asks[place]) answers[q] = kept.reduce((power, x) => Math.max(power, power ^ x), 0);
  });
  return answers;
}
`,
    },
    {
      name: 'Keeps the older number',
      js: `
function strongestChoice(amulets, customers) {
  const asks = amulets.map(() => []), answers = [], board = new Array(30).fill(0), since = new Array(30).fill(0);
  customers.forEach(([, last], q) => asks[last].push(q));
  for (let place = 0; place < amulets.length; place++) {
    let number = amulets[place];
    while (number > 0) {
      const top = 31 - Math.clz32(number);
      if (board[top] === 0) { board[top] = number; since[top] = place; break; }
      number ^= board[top];
    }
    for (const q of asks[place]) {
      let power = 0;
      for (let top = 29; top >= 0; top--) if (since[top] >= customers[q][0]) power = Math.max(power, power ^ board[top]);
      answers[q] = power;
    }
  }
  return answers;
}
`,
    },
    {
      name: 'Throws the pushed out number away',
      js: `
function strongestChoice(amulets, customers) {
  const asks = amulets.map(() => []), answers = [], board = new Array(30).fill(0), since = new Array(30).fill(0);
  customers.forEach(([, last], q) => asks[last].push(q));
  for (let place = 0; place < amulets.length; place++) {
    const number = amulets[place];
    if (number > 0) { const top = 31 - Math.clz32(number); board[top] = number; since[top] = place; }
    for (const q of asks[place]) {
      let power = 0;
      for (let top = 29; top >= 0; top--) if (since[top] >= customers[q][0]) power = Math.max(power, power ^ board[top]);
      answers[q] = power;
    }
  }
  return answers;
}
`,
    },
    {
      name: 'Forgets that the place moves on too',
      js: `
function strongestChoice(amulets, customers) {
  const asks = amulets.map(() => []), answers = [], board = new Array(30).fill(0), since = new Array(30).fill(0);
  customers.forEach(([, last], q) => asks[last].push(q));
  for (let place = 0; place < amulets.length; place++) {
    let number = amulets[place];
    while (number > 0) {
      const top = 31 - Math.clz32(number);
      if (board[top] === 0) { board[top] = number; since[top] = place; break; }
      [board[top], number] = [number, board[top]];
      since[top] = place;
      number ^= board[top];
    }
    for (const q of asks[place]) {
      let power = 0;
      for (let top = 29; top >= 0; top--) if (since[top] >= customers[q][0]) power = Math.max(power, power ^ board[top]);
      answers[q] = power;
    }
  }
  return answers;
}
`,
    },
    {
      name: 'Leaves out an amulet right at the start',
      js: `
function strongestChoice(amulets, customers) {
  const asks = amulets.map(() => []), answers = [], board = new Array(30).fill(0), since = new Array(30).fill(0);
  customers.forEach(([, last], q) => asks[last].push(q));
  for (let place = 0; place < amulets.length; place++) {
    let number = amulets[place], age = place;
    while (number > 0) {
      const top = 31 - Math.clz32(number);
      if (board[top] === 0) { board[top] = number; since[top] = age; break; }
      if (since[top] < age) { [board[top], number] = [number, board[top]]; [since[top], age] = [age, since[top]]; }
      number ^= board[top];
    }
    for (const q of asks[place]) {
      let power = 0;
      for (let top = 29; top >= 0; top--) if (since[top] > customers[q][0]) power = Math.max(power, power ^ board[top]);
      answers[q] = power;
    }
  }
  return answers;
}
`,
    },
    {
      name: 'Chooses neighbours only',
      js: `
function strongestChoice(amulets, customers) {
  if (amulets.length > 2000) return [];
  return customers.map(([first, last]) => {
    let best = 0;
    for (let i = first; i <= last; i++) for (let j = i, power = 0; j <= last; j++) { power ^= amulets[j]; best = Math.max(best, power); }
    return best;
  });
}
`,
    },
    {
      name: 'Tries each amulet once, the largest first',
      js: `
function strongestChoice(amulets, customers) {
  if (amulets.length > 2000) return [];
  return customers.map(([first, last]) => amulets.slice(first, last + 1).sort((a, b) => b - a).reduce((power, x) => Math.max(power, power ^ x), 0));
}
`,
    },
  ],
  mistakes: [
    { title: 'Keeping the older of two numbers', text: 'For a single list it does not matter which one you keep. Here it does: a customer whose stretch begins later can only use the newer one. So the newer one takes the board.', wrong: 'Keeps the older number', shows: { amulets: [5, 5], customers: [[1, 1]] } },
    { title: 'Forgetting the number that had to go', text: 'It lost its board, not its worth. Joined with the newer one, it is a smaller number that may fill a gap further down.', wrong: 'Throws the pushed out number away', shows: { amulets: [12, 11], customers: [[0, 1]] } },
    { title: 'Giving the sinking number the new place', text: 'What sinks needs the older amulet, so it also takes the older place along. Number and place are exchanged together.', wrong: 'Forgets that the place moves on too', shows: { amulets: [7, 4], customers: [[1, 1]] } },
    { title: 'Joining collections in a tree over the places', text: 'A collection for each block of a tree is right, but joining two of them costs 30 times 30 steps, and a stretch is made of up to 28 blocks. That is thousands of steps for each customer instead of 30.' },
    { title: 'Trying the amulets without clearing up', text: 'Neither a 4 nor a 5 makes a 6 stronger. But 4 and 5 together make 1, and with that the 6 becomes a 7. The decision from the top down needs numbers with different highest powers.', wrong: 'Tries each amulet once, the largest first', shows: { amulets: [5, 4, 6], customers: [[0, 2]] } },
  ],
  questions: [
    { q: 'Why is the older place the right one after joining two numbers?', a: 'The result needs both of them. A stretch that ends here and reaches back to the older one has the newer one as well. So the older place alone decides.' },
    { q: 'Can a customer be answered without sorting them by their end?', a: 'Yes, if you keep the boards of every moment: 30 numbers and 30 places for each of the n ends. That is 1.8 million entries for 30,000 amulets, and a question then costs 30 steps.' },
    { q: 'How many different strengths does a customer have to choose from?', a: 'Count the boards that are not older than `first`. Each may be joined or not, and every choice gives another strength. With k boards there are 2 to the power of k.' },
    { q: 'What if the smallest strength above 0 is wanted?', a: 'It is the number on the lowest board that is not too old. Every other choice has a higher power in it that nothing can take away.' },
    { q: 'What if an amulet is exchanged now and then?', a: 'Then the boards of all later ends would change. Use a tree over the places with a collection in each node. An exchange renews 16 nodes, and a question joins up to 28 of them.' },
  ],
  related: ['largest-xor-of-a-selection', 'largest-xor-with-a-partner-from-a-range', 'way-with-the-largest-xor'],
}
