const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const list = (xs) => (xs.length < 2 ? `${xs[0] ?? ''}` : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
// The houses of a round: first, first + 2 and so on, never beyond last
const visited = (first, last) => range(0, ((last - first) >> 1) + 1).map((k) => first + 2 * k)
const side = (i) => (i % 2 ? 'odd' : 'even')
const STREET = { type: 'row', label: 'post for each house, in grams' }
const many = (n) => Math.max(1, Math.floor(n * 0.75))
const heavy = (r, n) => r.ints(n, 22000, 30000)

// Wrong answers that go along the street for each round
const slow = (look) => `
function weightOfRounds(grams, rounds) {
  return rounds.map(([first, last]) => {
    let sum = 0;
    ${look}
    return sum;
  });
}
`

export default {
  rank: 28008,
  title: 'Sum of every second place in a range',
  known: ['prefix sums with step 2'],
  also: ['even and odd prefix sums', 'sum of alternate elements in a range', 'stride two range sum'],
  level: 'easy',
  sections: ['arrays'],
  parts: { 'range-queries': 'basics' },
  tags: ['prefix sums'],
  topics: ['arrays'],
  about: 'A postman serves one side of a street, so he stops at every second house. How heavy is his bag for each of many rounds?',

  task: [
    'In a long street the houses with even numbers stand on one side and those with odd numbers on the other. The first house is number 0. `grams[i]` is the weight of the post for house `i`.',
    'A round `[first, last]` starts at house `first` and stays on its side of the street: the postman stops at `first`, `first + 2`, `first + 4` and so on, and never goes beyond house `last`. If `last` is on the other side, he does not stop there.',
    'Return for each round the weight of all its post. The rounds have nothing to do with each other, each one starts with a full bag.',
  ],
  call: {
    name: 'weightOfRounds',
    takes: {
      grams: { type: 'int[]', label: 'Post for each house', min: 0, max: 30000, least: 1, upTo: 200000, most: 10 },
      rounds: { type: 'int[][]', label: 'Rounds: first, last', min: 0, max: 199999, least: 1, upTo: 150000, most: 5 },
    },
    gives: 'long[]',
    valid({ grams, rounds }) {
      if (rounds.some((x) => x.length !== 2)) return 'Each round has two numbers: the first house and the last one.'
      if (rounds.some(([a, b]) => a > b)) return 'A round ends before it begins.'
      if (rounds.some((x) => x[1] >= grams.length)) return `A round goes beyond the street. The last house is ${grams.length - 1}.`
      return undefined
    },
  },
  examples: [
    { in: { grams: [5, 2, 8, 1, 4, 7, 3, 6], rounds: [[1, 6], [2, 6], [4, 4], [0, 7]] }, out: [10, 15, 4, 20], why: 'From house 1 the postman stops at 1, 3 and 5: 2 + 1 + 7. House 6 is on the other side. From house 2 it is 8 + 4 + 3, this time with house 6.' },
    { in: { grams: [300, 50, 20], rounds: [[0, 1], [1, 2], [0, 2]] }, out: [300, 50, 320], why: 'Two neighbours are never in one round. Only from 0 to 2 there are two stops.' },
  ],
  limits: [
    { is: '1 to 200,000 houses and 1 to 150,000 rounds', so: 'A round has up to 100,000 stops. Going along all of them takes 15 billion steps.' },
    { is: 'Each house gets 0 to 30,000 grams', so: 'A round can weigh 3 billion grams, which is more than an `int` holds in Java and C++.' },
  ],
  hints: [
    'Without the two sides this would be a plain running total: everything up to `last`, less everything before `first`. What gets in the way here?',
    'Keep one running total for each side of the street. Which of the two does a round need?',
    'With a total that stands at every place, also at houses of the other side, you do not even have to ask whether `last` is a stop.',
  ],
  asks: {
    views: { street: STREET },
    *steps({ grams }) {
      const draw = (say, tone = {}, vars = {}, span) => ({ say, vars, street: { cells: grams, tone, span: span ? { round: span } : {} } })
      yield draw('Eight houses. 0, 2, 4 and 6 stand on one side, 1, 3, 5 and 7 on the other.', { pair: [0, 2, 4, 6] })
      yield draw('The round from 1 to 6 stops at 1, 3 and 5: 2 + 1 + 7 = 10. House 6 is on the other side.', { good: [1, 3, 5], gone: [2, 4, 6] }, { answer: 10 }, [1, 6])
      yield draw('From 2 to 6 the stops are 2, 4 and 6: 8 + 4 + 3 = 15. Now house 6 counts.', { good: [2, 4, 6], gone: [3, 5] }, { answer: 15 }, [2, 6])
      yield draw('A round from 4 to 4 has one stop.', { good: [4] }, { answer: 4 }, [4, 4])
      yield draw('From 0 to 7 it is the whole even side, 5 + 8 + 4 + 3 = 20.', { good: [0, 2, 4, 6], gone: [1, 3, 5, 7] }, { answer: 20 }, [0, 7])
    },
  },
  hidden: [
    { name: 'One house', in: { grams: [7], rounds: [[0, 0]] }, breaks: 'A total that misses the very first house, or one that needs two houses.', catches: ['Forgets house 0 in its totals'] },
    { name: 'The last house is on the other side', in: { grams: [1, 10, 100, 1000], rounds: [[0, 3], [1, 2], [0, 1]] }, breaks: 'Adding house `last` in any case. From 0 to 3 the stops are 0 and 2, which makes 101.', catches: ['Always adds the last house'] },
    { name: 'The last house is a stop', in: { grams: [1, 10, 100, 1000, 2], rounds: [[0, 2], [1, 3], [0, 4]] }, breaks: 'Stopping before house `last`. It is a stop if it stands on the side of `first`.', catches: ['Leaves out the last house'] },
    { name: 'Rounds on the odd side', in: { grams: [4, 9, 4, 9, 4, 9], rounds: [[1, 5], [3, 5], [1, 4]] }, breaks: 'Serving the even houses in every round. The side is that of house `first`.', catches: ['Always serves the even side', 'Forgets which side the last house is on'] },
    { name: 'From the first house to the last', in: { grams: [3, 1, 4, 1, 5, 9, 2], rounds: [[0, 6], [0, 5], [1, 6]] }, breaks: 'A slip at the border of the list. The round 0 to 6 has four stops: 3 + 4 + 5 + 2 = 14.', catches: ['Forgets house 0 in its totals'] },
    { name: 'Houses without post', in: { grams: [0, 0, 30000, 0, 0], rounds: [[0, 4], [1, 3], [2, 2]] }, breaks: 'Serving both sides. From 1 to 3 the postman passes the heavy parcel and leaves it alone.', catches: ['Serves both sides of the street'] },
    { name: 'Three thousand houses, by chance', size: 3000, make: 'random', breaks: 'Mixing up the two sides in one of four cases: first even or odd, last even or odd.', catches: ['Forgets which side the last house is on', 'Always adds the last house'] },
    { name: 'Largest size, always the whole street', size: 200000, make: (r, n) => ({ grams: Array(n).fill(30000), rounds: r.list(many(n), (i) => [i % 2, n - 1 - (i % 3 === 0 ? 1 : 0)]) }), breaks: 'Going from stop to stop, about 100,000 of them in each of 150,000 rounds. And sums of 3 billion do not fit in 32 bits.', catches: ['stop-by-stop', 'Keeps the sums in 32 bits'] },
    { name: 'Largest size, long rounds', size: 200000, make: (r, n) => ({ grams: heavy(r, n), rounds: r.list(many(n), () => [r.int(0, n >> 4), r.int(n - 1 - (n >> 4), n - 1)]) }), breaks: 'Going from stop to stop. Nearly every round has other ends, so keeping old answers does not help.', catches: ['stop-by-stop', 'Keeps the sums in 32 bits'] },
    { name: 'Largest size, one side only', size: 200000, make: (r, n) => ({ grams: range(0, n).map((i) => (i % 2 ? 30000 - (i % 7) : 0)), rounds: r.list(many(n), () => [r.int(0, n >> 4), r.int(n - 1 - (n >> 4), n - 1)]) }), breaks: 'Going from stop to stop. The even side gets no post at all, so whoever mixes up the sides is far off.', catches: ['stop-by-stop', 'Keeps the sums in 32 bits'] },
  ],
  random: (r, n = 0) => {
    const size = n || r.int(1, 9), round = () => { const a = r.int(0, size - 1); return [a, r.int(a, size - 1)] }
    return { grams: r.ints(size, 0, n ? 30000 : 9), rounds: r.list(n ? many(n) : r.int(1, 5), round) }
  },
  worst: (n) => ({ grams: range(0, n).map((i) => (i * 7919) % 30001), rounds: range(0, many(n)).map(() => [0, n - 1]) }),

  approaches: [
    {
      id: 'stop-by-stop',
      name: 'Go from stop to stop',
      time: 'O(n · q)', space: 'O(1)',
      growth: false,
      cost: 'For q rounds. Each one can have n / 2 stops. Besides the answers nothing is stored.',
      idea: 'Start at house `first` and go on in steps of 2 as long as the house is not beyond `last`. Add up what each stop gets.',
      right: 'Steps of 2 never change the side, and no house of this side between `first` and `last` is skipped. So every house he serves is counted once, and no other one.',
      use: 'For a few rounds, and as a check for the quicker ways.',
      views: { street: STREET },
      *steps({ grams, rounds }) {
        const out = []
        for (const [first, last] of rounds) {
          const stops = visited(first, last), sum = stops.reduce((a, i) => a + grams[i], 0)
          yield { at: 'begin', say: `Round ${first} to ${last}: begin at house ${first}, on the ${side(first)} side.`, vars: { sum: 0 }, street: { cells: grams, tone: { now: [first] }, span: { round: [first, last] } } }
          yield { at: ['walk', 'add'], say: stops.length === 1 ? `House ${first} is the only stop, with ${sum}.` : `The stops are ${list(stops)}. Together that is ${stops.map((i) => grams[i]).join(' + ')} = ${sum}.`, vars: { sum }, street: { cells: grams, tone: { good: stops }, span: { round: [first, last] } } }
          out.push(sum)
        }
        yield { at: 'end', say: `All rounds are done: ${list(out)}.`, vars: {}, street: { cells: grams } }
        return out
      },
      code: {
        python: `
def weight_of_rounds(grams, rounds):
    answers = []
    for first, last in rounds:
        total = 0                                   #@ begin
        for i in range(first, last + 1, 2):         #@ walk
            total += grams[i]                       #@ add
        answers.append(total)
    return answers                                  #@ end
`,
        js: `
function weightOfRounds(grams, rounds) {
  const answers = [];
  for (const [first, last] of rounds) {
    let sum = 0;                                    //@ begin
    for (let i = first; i <= last; i += 2) {        //@ walk
      sum += grams[i];                              //@ add
    }
    answers.push(sum);
  }
  return answers;                                   //@ end
}
`,
        java: `
class Solution {
  static long[] weightOfRounds(int[] grams, int[][] rounds) {
    long[] answers = new long[rounds.length];
    for (int k = 0; k < rounds.length; k++) {
      long sum = 0;                                 //@ begin
      for (int i = rounds[k][0]; i <= rounds[k][1]; i += 2) {  //@ walk
        sum += grams[i];                            //@ add
      }
      answers[k] = sum;
    }
    return answers;                                 //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<long long> weightOfRounds(vector<int>& grams, vector<vector<int>>& rounds) {
  vector<long long> answers;
  for (auto& round : rounds) {
    long long sum = 0;                              //@ begin
    for (int i = round[0]; i <= round[1]; i += 2) { //@ walk
      sum += grams[i];                              //@ add
    }
    answers.push_back(sum);
  }
  return answers;                                   //@ end
}
`,
      },
    },
    {
      id: 'one-total-per-side',
      name: 'A running total for each side',
      time: 'O(n + q)', space: 'O(n)',
      growth: false,
      cost: 'For q rounds. The two totals are made in one walk along the street, and a round is one subtraction.',
      idea: [
        'Keep two running totals, one for the even and one for the odd houses. Both have an entry for each place `i`: the weight of all houses of this side before `i`.',
        'The side of a round is that of house `first`. Take the total of this side behind `last` and subtract the one before `first`. If `last` stands on the other side, this total did not grow there, and nothing wrong comes in.',
      ],
      right: 'The total behind `last` holds all houses of the side from 0 to `last`, the one before `first` holds those before the round. What is left are exactly the houses of this side from `first` to `last`.',
      use: 'When places fall into a few classes that repeat: sides, weekdays, colours of a board. Each class gets a total of its own.',
      views: { street: STREET, even: { type: 'row', label: 'even houses before this place, in grams' }, odd: { type: 'row', label: 'odd houses before this place, in grams' } },
      *steps({ grams, rounds }) {
        const n = grams.length, totals = [[0], [0]], out = []
        grams.forEach((g, i) => { for (const s of [0, 1]) totals[s].push(totals[s][i] + (i % 2 === s ? g : 0)) })
        const draw = (at, say, tone = {}, good = [], vars = {}, span) => ({
          at, say, vars,
          street: { cells: grams, tone, span: span ? { round: span } : {} },
          even: { cells: totals[0], tone: { good: good[0] ?? [] } },
          odd: { cells: totals[1], tone: { good: good[1] ?? [] } },
        })
        yield draw(['start', 'grow'], `One walk along the street. Each house makes only the total of its own side grow. At the end the even side has ${totals[0][n]}, the odd side ${totals[1][n]}.`)
        for (const [first, last] of rounds) {
          const s = first % 2, sum = totals[s][last + 1] - totals[s][first]
          yield draw(['round', 'answer'], `Round ${first} to ${last} is on the ${side(first)} side. ${totals[s][last + 1]} before place ${last + 1}, less ${totals[s][first]} before place ${first}, makes ${sum}.`, { good: visited(first, last) }, s ? [[], [first, last + 1]] : [[first, last + 1], []], { sum }, [first, last])
          out.push(sum)
        }
        yield draw('end', `All rounds are done: ${list(out)}.`)
        return out
      },
      code: {
        python: `
def weight_of_rounds(grams, rounds):
    totals = [[0], [0]]                             #@ start
    for i, g in enumerate(grams):
        here, there = totals[i % 2], totals[1 - i % 2]  #@ grow
        here.append(here[-1] + g)                   #@ grow
        there.append(there[-1])                     #@ grow
    answers = []
    for first, last in rounds:
        side = totals[first % 2]                    #@ round
        answers.append(side[last + 1] - side[first])  #@ answer
    return answers                                  #@ end
`,
        js: `
function weightOfRounds(grams, rounds) {
  const totals = [[0], [0]];                        //@ start
  grams.forEach((g, i) => {
    const here = totals[i % 2], there = totals[1 - (i % 2)];  //@ grow
    here.push(here[i] + g);                         //@ grow
    there.push(there[i]);                           //@ grow
  });
  return rounds.map(([first, last]) => {            //@ end
    const side = totals[first % 2];                 //@ round
    return side[last + 1] - side[first];            //@ answer
  });
}
`,
        java: `
class Solution {
  static long[] weightOfRounds(int[] grams, int[][] rounds) {
    long[][] totals = new long[2][grams.length + 1];  //@ start
    for (int i = 0; i < grams.length; i++) {
      totals[i % 2][i + 1] = totals[i % 2][i] + grams[i];  //@ grow
      totals[1 - i % 2][i + 1] = totals[1 - i % 2][i];     //@ grow
    }
    long[] answers = new long[rounds.length];
    for (int k = 0; k < rounds.length; k++) {
      long[] side = totals[rounds[k][0] % 2];       //@ round
      answers[k] = side[rounds[k][1] + 1] - side[rounds[k][0]];  //@ answer
    }
    return answers;                                 //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<long long> weightOfRounds(vector<int>& grams, vector<vector<int>>& rounds) {
  vector<vector<long long>> totals(2, vector<long long>(grams.size() + 1));  //@ start
  for (int i = 0; i < (int)grams.size(); i++) {
    totals[i % 2][i + 1] = totals[i % 2][i] + grams[i];  //@ grow
    totals[1 - i % 2][i + 1] = totals[1 - i % 2][i];     //@ grow
  }
  vector<long long> answers;
  for (auto& round : rounds) {
    auto& side = totals[round[0] % 2];              //@ round
    answers.push_back(side[round[1] + 1] - side[round[0]]);  //@ answer
  }
  return answers;                                   //@ end
}
`,
      },
    },
    {
      id: 'one-total-in-steps-of-two',
      name: 'One total that skips a place',
      time: 'O(n + q)', space: 'O(n)',
      growth: false,
      cost: 'For q rounds. The list has only two entries more than there are houses, half as many as two lists.',
      idea: [
        'One list is enough if each entry builds on the one two places before. `before[i]` is the weight of the houses `i - 2`, `i - 4` and so on, so of all houses before `i` on the same side.',
        'Even and odd entries never meet. For a round take the last real stop first: it is `last`, or `last - 1` if `last` is on the other side. Then subtract the entry of `first` from the one two places behind this stop.',
      ],
      right: 'The entry two places behind the stop holds this stop and all houses of its side before it. The entry of `first` holds those before the round. Both are on the same side, and so the difference is the round.',
      use: 'When memory counts, or when the step is not 2 but any fixed number: one list does for all steps of this length.',
      views: { street: STREET, before: { type: 'row', label: 'before: houses of the same side to the left' } },
      *steps({ grams, rounds }) {
        const before = [0, 0], out = []
        for (const g of grams) before.push(before.at(-2) + g)
        const draw = (at, say, tone = {}, good = [], vars = {}, span) => ({ at, say, vars, street: { cells: grams, tone, span: span ? { round: span } : {} }, before: { cells: before, tone: { good } } })
        yield draw(['start', 'grow'], `Two zeros to begin with, one for each side. Then each entry is the one two places before it plus one house.`, {}, [], {})
        for (const [first, last] of rounds) {
          const stop = last - ((last - first) % 2), sum = before[stop + 2] - before[first]
          yield draw('stop', stop === last ? `Round ${first} to ${last}: house ${last} is on the ${side(first)} side too, so it is the last stop.` : `Round ${first} to ${last}: house ${last} is on the other side. The last stop is ${stop}.`, { now: [stop] }, [], { stop }, [first, last])
          yield draw('answer', `Entry ${stop + 2} says ${before[stop + 2]}, entry ${first} says ${before[first]}. The difference is ${sum}.`, { good: visited(first, last) }, [first, stop + 2], { stop, sum }, [first, last])
          out.push(sum)
        }
        yield draw('end', `All rounds are done: ${list(out)}.`)
        return out
      },
      code: {
        python: `
def weight_of_rounds(grams, rounds):
    before = [0, 0]                                 #@ start
    for g in grams:
        before.append(before[-2] + g)               #@ grow
    answers = []
    for first, last in rounds:
        stop = last - (last - first) % 2            #@ stop
        answers.append(before[stop + 2] - before[first])  #@ answer
    return answers                                  #@ end
`,
        js: `
function weightOfRounds(grams, rounds) {
  const before = [0, 0];                            //@ start
  grams.forEach((g, i) => before.push(before[i] + g));  //@ grow
  return rounds.map(([first, last]) => {            //@ end
    const stop = last - ((last - first) % 2);       //@ stop
    return before[stop + 2] - before[first];        //@ answer
  });
}
`,
        java: `
class Solution {
  static long[] weightOfRounds(int[] grams, int[][] rounds) {
    long[] before = new long[grams.length + 2];     //@ start
    for (int i = 0; i < grams.length; i++) before[i + 2] = before[i] + grams[i];  //@ grow
    long[] answers = new long[rounds.length];
    for (int k = 0; k < rounds.length; k++) {
      int first = rounds[k][0], last = rounds[k][1];
      int stop = last - (last - first) % 2;         //@ stop
      answers[k] = before[stop + 2] - before[first];  //@ answer
    }
    return answers;                                 //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<long long> weightOfRounds(vector<int>& grams, vector<vector<int>>& rounds) {
  vector<long long> before(grams.size() + 2);       //@ start
  for (size_t i = 0; i < grams.size(); i++) before[i + 2] = before[i] + grams[i];  //@ grow
  vector<long long> answers;
  for (auto& round : rounds) {
    int first = round[0], last = round[1];
    int stop = last - (last - first) % 2;           //@ stop
    answers.push_back(before[stop + 2] - before[first]);  //@ answer
  }
  return answers;                                   //@ end
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Serves both sides of the street', js: slow('for (let i = first; i <= last; i++) sum += grams[i];') },
    { name: 'Always serves the even side', js: slow('for (let i = first + (first % 2); i <= last; i += 2) sum += grams[i];') },
    { name: 'Always adds the last house', js: slow('for (let i = first; i < last; i += 2) sum += grams[i];\n    sum += grams[last];') },
    { name: 'Leaves out the last house', js: slow('for (let i = first; i < last; i += 2) sum += grams[i];') },
    {
      name: 'Forgets which side the last house is on',
      js: `
function weightOfRounds(grams, rounds) {
  const before = [0, 0];
  grams.forEach((g, i) => before.push(before[i] + g));
  return rounds.map(([first, last]) => before[last + 2] - before[first]);
}
`,
    },
    {
      name: 'Forgets house 0 in its totals',
      js: `
function weightOfRounds(grams, rounds) {
  const before = [0, 0, 0];
  for (let i = 1; i < grams.length; i++) before.push(before[i] + grams[i]);
  return rounds.map(([first, last]) => before[last - ((last - first) % 2) + 2] - before[first]);
}
`,
    },
    {
      name: 'Keeps the sums in 32 bits',
      js: `
function weightOfRounds(grams, rounds) {
  const before = [0, 0];
  grams.forEach((g, i) => before.push((before[i] + g) | 0));
  return rounds.map(([first, last]) => (before[last - ((last - first) % 2) + 2] - before[first]) | 0);
}
`,
    },
  ],
  mistakes: [
    { title: 'The end on the other side', text: 'With a total in steps of two, both entries must be on the same side. If `last` is on the other one, go back by one house first. Otherwise two totals are subtracted that have nothing in common.', wrong: 'Forgets which side the last house is on', shows: { grams: [1, 2, 3, 4], rounds: [[0, 3]] } },
    { title: 'Adding the last house in any case', text: 'The round names `last` as a border, not as a stop. Whether he stops there depends on `first`.', wrong: 'Always adds the last house', shows: { grams: [6, 1, 2], rounds: [[0, 1]] } },
    { title: 'Taking the even houses for every round', text: 'The side depends on where the round starts. From house 1 the odd houses are served.', wrong: 'Always serves the even side', shows: { grams: [5, 3, 5, 3], rounds: [[1, 3]] } },
    { title: 'The first house of the street', text: 'A running total needs an entry for “nothing before me”. In steps of two it needs two of them, one for house 0 and one for house 1.', wrong: 'Forgets house 0 in its totals', shows: { grams: [8, 1, 1], rounds: [[0, 2]] } },
  ],
  questions: [
    { q: 'What changes if he stops at every third house?', a: 'Nearly nothing. Each entry builds on the one three places before, the list begins with three zeros, and the last stop is `last - (last - first) % 3`.' },
    { q: 'And if every round has its own step?', a: 'For a small step a list of totals per step pays off. For a large step there are few stops, and going along them is quick. With the limit at the root of n both parts stay small.' },
    { q: 'How do you get the other side of the same round?', a: 'It is the plain sum of the range minus the answer. Or ask for the round that starts one house later.' },
    { q: 'What if the post for single houses changes between two rounds?', a: 'Then a running total would have to be mended behind this house. A Fenwick tree for each side does both in O(log n).' },
  ],
  related: ['sum-of-a-range-many-questions', 'sum-of-every-k-th-place', 'is-the-range-in-order', 'range-sums-while-values-change'],
}
