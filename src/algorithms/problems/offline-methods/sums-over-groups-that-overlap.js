const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const words = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : String(list[0]))
const sum = (list) => list.reduce((a, b) => a + b, 0)
const plants = (k) => (k === 1 ? 'one plant' : `${k} plants`)
// What each plant has got after the first `done` steps, when nobody saves any work
function trueWater(water, programmes, steps, done) {
  const held = [...water]
  for (const [g, amount] of steps.slice(0, done)) for (const p of programmes[g]) held[p] += amount
  return held
}
// First the numbers of the plants, then a row for each programme with a dot for each of its plants
const garden = (programmes, numbers, left, tone = {}) => ({ rows: [numbers, ...programmes.map((list) => numbers.map((_, p) => (list.includes(p) ? '•' : null)))], top: range(0, numbers.length), left: [left, ...programmes.map((_, g) => `no. ${g}`)], tone })
const rowOf = (programmes, g, top = true) => programmes[g].flatMap((p) => (top ? [[0, p], [g + 1, p]] : [[g + 1, p]]))

// The quick way once more, with one slip in it: what people hand in who know the method and miss a detail
const slip = ({ tell = 'amount * common[row + i]', read = 'note[i] * common[row + i]', cut = '' }) => `
function waterUsed(water, programmes, steps) {
  const held = [...water], border = Math.sqrt(programmes.reduce((all, list) => all + list.length, 0));
  const place = programmes.map(() => -1), large = [];
  programmes.forEach((list, g) => { if (list.length > border) place[g] = large.push(g) - 1; });
  const K = large.length, note = large.map(() => 0), common = new Int32Array(programmes.length * K);
  const total = large.map((g) => programmes[g].reduce((all, p) => all + water[p], 0)${cut});
  large.forEach((big, i) => {
    const inside = new Uint8Array(water.length);
    for (const p of programmes[big]) inside[p] = 1;
    programmes.forEach((list, g) => { for (const p of list) common[g * K + i] += inside[p]; });
  });
  const answers = [];
  for (const [g, amount] of steps) {
    const k = place[g], row = g * K;
    if (amount === 0) {
      let all = k >= 0 ? total[k] : 0;
      if (k < 0) for (const p of programmes[g]) all = (all + held[p])${cut};
      for (let i = 0; i < K; i++) all = (all + ${read})${cut};
      answers.push(all);
    } else if (k >= 0) note[k] += amount;
    else {
      for (const p of programmes[g]) held[p] += amount;
      for (let i = 0; i < K; i++) total[i] = (total[i] + ${tell})${cut};
    }
  }
  return answers;
}
`

export default {
  rank: 29022,
  title: 'Sums over groups that overlap',
  known: ['square root decomposition', 'heavy and light sets'],
  also: ['sqrt decomposition on sets', 'heavy light sets', 'add to a set, sum of a set', 'small to large threshold'],
  level: 'hard',
  sections: ['hashing', 'graph-search'],
  parts: { 'offline-methods': 'square-root' },
  tags: ['square root blocks', 'counting', 'design', 'offline queries'],
  topics: ['arrays', 'hash-tables'],
  about: 'Watering programmes share plants. Some steps water a whole programme, others ask how much all of its plants have got.',

  task: [
    'A garden has an automatic watering system. Plant `i` has got `water[i]` millilitres so far. A programme is a list of plants, `programmes[g]`, and a plant may be in several of them, but at most once in each.',
    'Then come `steps`, each of the form `[g, amount]`. If `amount` is more than 0, every plant of programme `g` gets that many millilitres more. If it is 0, nothing is watered. Then somebody asks how much all plants of programme `g` have got in all up to now.',
    'Return the answers to these questions, in the order of the steps.',
  ],
  call: {
    name: 'waterUsed',
    takes: {
      water: { type: 'int[]', label: 'Water so far, plant by plant', min: 0, max: 1000000000, least: 1, upTo: 100000, most: 6 },
      programmes: { type: 'int[][]', label: 'Plants of each programme', min: 0, max: 99999, least: 1, upTo: 100000, most: 4 },
      steps: { type: 'int[][]', label: 'Steps: programme, amount', min: 0, max: 100000, least: 1, upTo: 50000, most: 9 },
    },
    gives: 'long[]',
    valid({ water, programmes, steps }) {
      let members = 0
      for (const list of programmes) {
        if (!list.length) return 'Programmes: each one needs at least one plant.'
        if (list.some((p) => p >= water.length)) return `Programmes: the last plant has the number ${water.length - 1}.`
        if (new Set(list).size < list.length) return `Programmes: in [${list.slice(0, 6).join(', ')}] a plant stands twice.`
        members += list.length
      }
      if (members > 100000) return 'Programmes: together they may name 100,000 plants at most.'
      for (const s of steps) {
        if (s.length !== 2) return 'Steps: each one needs two numbers, a programme and an amount.'
        if (s[0] >= programmes.length) return `Steps: there is no programme ${s[0]}. The last one is ${programmes.length - 1}.`
      }
    },
  },
  examples: [
    { in: { water: [4, 0, 7, 1, 3, 6], programmes: [[0, 1, 2, 3], [2, 3, 4, 5], [4, 1]], steps: [[0, 5], [1, 0], [2, 3], [0, 0], [1, 2], [2, 0], [0, 0]] }, out: [27, 35, 16, 39], why: 'Programme 0 gives 5 ml to plants 0 to 3, and two of them are in programme 1 as well: 12 + 6 + 3 + 6 = 27. Then plants 4 and 1 get 3, and programme 0 has 9 + 8 + 12 + 6 = 35. The 2 ml of programme 1 reach one plant of programme 2 and two of programme 0.' },
    { in: { water: [10, 20], programmes: [[1]], steps: [[0, 0]] }, out: [20], why: 'Only plant 1 is in the programme, and nothing has been watered yet.' },
  ],
  limits: [
    { is: '1 to 100,000 plants, programmes with 100,000 plants in all', so: 'A programme may hold the whole garden, or there may be hundreds of them with the same plants.', met: ({ programmes }) => programmes.length > 1 },
    { is: '1 to 50,000 steps', so: 'Going through all plants of a programme in every step takes up to 5 billion additions.' },
    { is: 'Up to 1,000,000,000 ml at the beginning, amounts up to 100,000', so: 'A sum can come to 600 trillion, so count with 64 bits.' },
  ],
  hints: [
    'Two ways come to mind: go through the plants in every step, or keep a total for each programme and bring it up to date. For which programmes is the first one cheap?',
    'Long lists are rare, because all of them together have 100,000 entries at most. Where would you draw the line, so that a short one is quick to walk through and only few long ones are left?',
    'For a large programme only write down the amount, without touching a plant. What does somebody who asks have to know about the plants that two programmes share?',
  ],
  asks: {
    views: { garden: { type: 'grid', look: 'table', label: 'water of each plant, and the programmes' }, answers: { type: 'row', label: 'answers' } },
    *steps({ water, programmes, steps }) {
      const answers = []
      yield { say: `${water.length} plants and ${programmes.length} programmes. A dot says that the plant is in the programme.`, garden: garden(programmes, water, 'ml'), answers: { cells: [] } }
      for (const [s, [g, amount]] of steps.slice(0, 5).entries()) {
        const held = trueWater(water, programmes, steps, s + 1), all = sum(programmes[g].map((p) => held[p]))
        if (!amount) answers.push(all)
        const others = programmes.flatMap((list, o) => (o !== g && list.some((p) => programmes[g].includes(p)) ? [o] : []))
        yield { say: amount ? `Programme ${g} waters: ${amount} ml for each of its ${plants(programmes[g].length)}.${others.length ? ` Programme${others.length > 1 ? 's' : ''} ${words(others)} ${others.length > 1 ? 'share' : 'shares'} some of them.` : ''}` : `Somebody asks for programme ${g}: ${programmes[g].map((p) => held[p]).join(' + ')} = ${all}.`, garden: garden(programmes, held, 'ml', { [amount ? 'now' : 'good']: rowOf(programmes, g) }), answers: { cells: [...answers], tone: amount ? {} : { good: [answers.length - 1] } } }
      }
      const rest = steps.flatMap(([g, amount], s) => (amount ? [] : [sum(programmes[g].map((p) => trueWater(water, programmes, steps, s)[p]))]))
      if (steps.length > 5) yield { say: `So it goes on to the last step. The answers are ${words(rest)}.`, garden: garden(programmes, trueWater(water, programmes, steps, steps.length), 'ml'), answers: { cells: rest } }
    },
  },
  hidden: [
    { name: 'One plant', in: { water: [5], programmes: [[0]], steps: [[0, 0], [0, 3], [0, 0]] }, breaks: 'Dividing the plants into blocks of a length that becomes 0. There is a single plant here, in a single programme.' },
    { name: 'A question before the first drop', in: { water: [2, 9, 4], programmes: [[2, 0], [1]], steps: [[0, 0], [1, 6], [1, 0]] }, breaks: 'Beginning every sum at 0. Each plant has got something already before the first step.' },
    { name: 'The same plants twice', in: { water: [1, 2, 3], programmes: [[0, 1, 2], [2, 1, 0]], steps: [[0, 10], [1, 0], [1, 1], [0, 0]] }, breaks: 'Bringing only the programme itself up to date. The other one has exactly the same plants.', catches: ['Forgets that programmes share plants', 'Adds the amount once, not for each plant'] },
    { name: 'Two large ones that share a plant', in: { water: [1, 1, 1, 1, 1], programmes: [[0, 1, 2], [4, 3, 2]], steps: [[0, 7], [1, 0], [1, 2], [0, 0]] }, breaks: 'Reading only the own note of a large programme. Plant 2 has also got what the other large one gives.', catches: ['Large ones do not read each other’s notes'] },
    { name: 'A small one inside a large one', in: { water: [3, 3, 3, 3], programmes: [[1], [0, 1, 2, 3]], steps: [[0, 4], [1, 0], [0, 1], [1, 0]] }, breaks: 'Watering a small programme by hand and telling nobody. The total of the large one has to grow as well.', catches: ['Small ones do not tell the large ones'] },
    { name: 'A large one over a small one', in: { water: [0, 0, 0, 0], programmes: [[0, 1, 2, 3], [3]], steps: [[0, 6], [1, 0], [0, 6], [1, 0]] }, breaks: 'Looking only at the plants when a small programme is asked. The large one has left a note and has not touched a plant.', catches: ['Small ones do not read the notes'] },
    { name: 'Billions of millilitres', in: { water: [1000000000, 1000000000, 1000000000], programmes: [[0, 1, 2], [1]], steps: [[0, 0], [1, 100000], [0, 0], [1, 0]] }, breaks: 'Counting with 32 bits. Three plants with a billion each are already too much for that.', catches: ['Adds up in 32 bits'] },
    { name: 'Largest size, one for the whole garden', size: 100000, make: (r, n) => ({ water: Array(n).fill(1000000000), programmes: [r.shuffle(range(0, n))], steps: range(0, n >> 1).map((i) => [0, i % 4 === 3 ? 0 : 100000]) }), want: ({ water, steps }) => { let one = 1000000000; return steps.flatMap(([, amount]) => { one += amount; return amount ? [] : [one * water.length] }) }, breaks: 'Going through the plants in each step. The programme has 100,000 of them, and that makes 5 billion additions.', catches: ['plant-by-plant', 'a-total-for-each', 'Adds up in 32 bits'] },
    { name: 'Largest size, many with the same plants', size: 100000, make: (r, n) => { const k = Math.floor(Math.sqrt(n)); return { water: r.ints(k, 0, 1000000000), programmes: range(0, k).map(() => r.shuffle(range(0, k))), steps: range(0, n >> 1).map((i) => [r.int(0, k - 1), i % 10 === 9 ? 0 : r.int(1, 100000)]) } }, breaks: 'Bringing all totals up to date in each step. Every plant is in 316 programmes here, so one watering changes 100,000 numbers.', catches: ['a-total-for-each: js, python', 'Forgets that programmes share plants'], near: ['a-total-for-each: java, cpp'] },
    { name: 'Largest size, few large and many tiny', size: 100000, make: (r, n) => { const wide = Math.min(n >> 1, Math.floor(Math.sqrt(n)) + 2), k = Math.max(1, Math.floor(n / 2 / wide)), tiny = n - k * wide, half = r.int(1, 9); return { water: r.ints(wide, 0, 1000000000), programmes: [...range(0, k).map(() => r.shuffle(range(0, wide))), ...range(0, tiny).map(() => [r.int(0, wide - 1)])], steps: range(0, n >> 1).map((i) => [r.chance(0.1) ? r.int(0, k - 1) : r.int(k, k + tiny - 1), i % half ? r.int(1, 100000) : 0]) } }, breaks: 'A table that says for any two programmes how many plants they share. With 50,000 programmes it would have 2.5 billion fields.', catches: ['a-total-for-each: python', 'Small ones do not read the notes'], near: ['a-total-for-each: js, java, cpp'] },
    { name: 'Largest size, one plant each', size: 100000, make: (r, n) => ({ water: r.ints(n, 0, 1000000000), programmes: range(0, n).map(() => [r.int(0, n - 1)]), steps: range(0, n >> 1).map((i) => [r.int(0, n - 1), i % 2 ? 0 : r.int(1, 100000)]) }), breaks: 'Taking for granted that there is a large programme. All 100,000 of them have a single plant here, and some have the same one.', catches: ['Forgets that programmes share plants'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Keeping only one of the two ways. Some programmes have a few plants, others tens of thousands, and all of them overlap.', catches: ['Forgets that programmes share plants'], near: ['plant-by-plant: python, js', 'a-total-for-each: python, js, cpp'] },
  ],
  random(r, size) {
    const n = size ?? r.int(2, 6), top = size ? 1000000000 : 9, give = size ? 100000 : 9, count = size ? Math.max(1, size >> 1) : r.int(2, 8)
    const programmes = [], all = range(0, n)
    for (let left = size ?? r.int(3, 14); left > 0 && (size || programmes.length < 4);) {
      const k = Math.min(left, n, size ? r.pick([1, 9, 90, 900, 9000]) : r.int(1, n))
      const begin = r.int(0, n - 1), list = size ? range(0, k).map((i) => all[(begin + i) % n]) : r.shuffle(range(0, n)).slice(0, k)
      programmes.push(list)
      left -= k
    }
    return { water: r.ints(n, 0, top), programmes, steps: r.list(count, () => [r.int(0, programmes.length - 1), r.chance(0.5) ? 0 : r.int(1, give)]) }
  },
  worst(size) {
    const k = Math.max(1, Math.floor(Math.sqrt(size)))
    return { water: range(0, k), programmes: range(0, k).map(() => range(0, k)), steps: range(0, Math.max(1, size >> 1)).map((i) => [i % k, i % 2 ? 0 : 1 + (i % 9)]) }
  },

  approaches: [
    {
      id: 'plant-by-plant',
      name: 'Go through the plants in each step',
      time: 'O(M + q · g)', space: 'O(n)', growth: false,
      cost: 'A step costs as many additions as its programme has plants, and the largest one can have g = 100,000. With q = 50,000 steps that is 5 billion.',
      idea: [
        'Keep for each plant how much it has got. A watering adds the amount to every plant of the programme.',
        'Who asks goes through the same plants and adds them up.',
      ],
      right: 'The list always holds the true amount of each plant, as no step is put off. Programmes that share plants need no special care, because there is only one number for each plant.',
      use: 'When all programmes are short. Then nothing beats it, and it needs no preparation.',
      views: { garden: { type: 'grid', look: 'table', label: 'water of each plant, and the programmes' }, answers: { type: 'row', label: 'answers' } },
      *steps({ water, programmes, steps }) {
        const held = [...water], answers = []
        yield { at: 'begin', say: 'Each plant has one number, whatever programmes it is in.', vars: {}, garden: garden(programmes, held, 'ml'), answers: { cells: [] } }
        for (const [g, amount] of steps) {
          const k = programmes[g].length
          if (amount) {
            for (const p of programmes[g]) held[p] += amount
            yield { at: 'add', say: `Programme ${g} gives ${amount} ml. Go to ${k === 1 ? 'its only plant' : `each of its ${k} plants`} and add it.`, vars: { g, amount }, garden: garden(programmes, held, 'ml', { now: rowOf(programmes, g) }), answers: { cells: [...answers] } }
          } else {
            answers.push(sum(programmes[g].map((p) => held[p])))
            yield { at: 'ask', say: `A question for programme ${g}. Add up ${k === 1 ? 'its only plant' : `its ${k} plants`}: ${answers.at(-1)}.`, vars: { g, amount }, garden: garden(programmes, held, 'ml', { good: rowOf(programmes, g) }), answers: { cells: [...answers], tone: { good: [answers.length - 1] } } }
          }
        }
        yield { at: 'end', say: 'The steps are done.', vars: {}, garden: garden(programmes, held, 'ml'), answers: { cells: [...answers] } }
        return answers
      },
      code: {
        python: `
def water_used(water, programmes, steps):
    held, answers = list(water), []                       #@ begin
    for g, amount in steps:
        if amount:
            for plant in programmes[g]:                   #@ add
                held[plant] += amount                     #@ add
        else:
            answers.append(sum(held[plant] for plant in programmes[g]))  #@ ask
    return answers                                        #@ end
`,
        js: `
function waterUsed(water, programmes, steps) {
  const held = [...water], answers = [];                  //@ begin
  for (const [g, amount] of steps) {
    if (amount) {
      for (const plant of programmes[g]) held[plant] += amount;  //@ add
    } else {
      let all = 0;                                        //@ ask
      for (const plant of programmes[g]) all += held[plant];  //@ ask
      answers.push(all);                                  //@ ask
    }
  }
  return answers;                                         //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static long[] waterUsed(int[] water, int[][] programmes, int[][] steps) {
    long[] held = new long[water.length], answers = new long[steps.length];  //@ begin
    for (int i = 0; i < water.length; i++) held[i] = water[i];  //@ begin
    int count = 0;                                        //@ begin
    for (int[] step : steps) {
      int amount = step[1];
      if (amount > 0) {
        for (int plant : programmes[step[0]]) held[plant] += amount;  //@ add
      } else {
        long all = 0;                                     //@ ask
        for (int plant : programmes[step[0]]) all += held[plant];  //@ ask
        answers[count++] = all;                           //@ ask
      }
    }
    return Arrays.copyOf(answers, count);                 //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<long long> waterUsed(const vector<int>& water, const vector<vector<int>>& programmes,
                            const vector<vector<int>>& steps) {
  vector<long long> held(water.begin(), water.end()), answers;  //@ begin
  for (const auto& step : steps) {
    const auto& plants = programmes[step[0]];
    int amount = step[1];
    if (amount) {
      for (int plant : plants) held[plant] += amount;     //@ add
    } else {
      long long all = 0;                                  //@ ask
      for (int plant : plants) all += held[plant];        //@ ask
      answers.push_back(all);                             //@ ask
    }
  }
  return answers;                                         //@ end
}
`,
      },
    },
    {
      id: 'a-total-for-each',
      name: 'Keep a total for each programme',
      time: 'O(M + q · M)', space: 'O(M)', growth: false,
      cost: 'M is the length of all lists together. A watering goes from each of its plants to all programmes with this plant, and in the worst case these are all M entries. Questions cost a single look.',
      idea: [
        'Turn the lists round first: for each plant, which programmes is it in? And add up each programme once.',
        'When a plant gets water, the total of each programme with this plant grows by the amount. So go through the plants, and for each of them through its programmes.',
        'Who asks reads the total.',
      ],
      right: 'The total of a programme changes only when one of its plants gets water. Every such plant names the programme once, so the total grows by the amount once for each shared plant, as it has to.',
      use: 'When there are many questions and few waterings, or when no plant is in more than a few programmes.',
      views: { garden: { type: 'grid', look: 'table', label: 'dots: who tells whom' }, totals: { type: 'row', label: 'total of each programme' }, answers: { type: 'row', label: 'answers' } },
      *steps({ water, programmes, steps }) {
        const total = programmes.map((list) => sum(list.map((p) => water[p]))), answers = []
        yield { at: 'begin', say: 'Add up each programme once. From now on only the totals count.', vars: {}, garden: garden(programmes, water, 'began'), totals: { cells: [...total] }, answers: { cells: [] } }
        for (const [g, amount] of steps) {
          if (amount) {
            const shared = programmes.map((list) => list.filter((p) => programmes[g].includes(p)))
            shared.forEach((list, o) => { total[o] += amount * list.length })
            const others = range(0, programmes.length).filter((o) => o !== g && shared[o].length)
            yield { at: 'add', say: `Programme ${g} gives ${amount} ml. ${others.length ? `Its plants are also in ${words(others)}: ${words(others.map((o) => `${amount} ml for ${plants(shared[o].length)}`))}.` : 'Its plants are in no other programme.'}`, vars: { g, amount }, garden: garden(programmes, water, 'began', { now: rowOf(programmes, g, false), pair: others.flatMap((o) => shared[o].map((p) => [o + 1, p])) }), totals: { cells: [...total], tone: { now: [g], pair: others } }, answers: { cells: [...answers] } }
          } else {
            answers.push(total[g])
            yield { at: 'ask', say: `A question for programme ${g}. Its total says ${total[g]}.`, vars: { g, amount }, garden: garden(programmes, water, 'began'), totals: { cells: [...total], tone: { good: [g] } }, answers: { cells: [...answers], tone: { good: [answers.length - 1] } } }
          }
        }
        yield { at: 'end', say: 'The steps are done.', vars: {}, garden: garden(programmes, water, 'began'), totals: { cells: [...total] }, answers: { cells: [...answers] } }
        return answers
      },
      code: {
        python: `
def water_used(water, programmes, steps):
    member_of = [[] for _ in water]                       #@ begin
    for g, plants in enumerate(programmes):               #@ begin
        for plant in plants:                              #@ begin
            member_of[plant].append(g)                    #@ begin
    total = [sum(water[p] for p in plants) for plants in programmes]  #@ begin
    answers = []
    for g, amount in steps:
        if amount:
            for plant in programmes[g]:                   #@ add
                for other in member_of[plant]:            #@ add
                    total[other] += amount                #@ add
        else:
            answers.append(total[g])                      #@ ask
    return answers                                        #@ end
`,
        js: `
function waterUsed(water, programmes, steps) {
  const memberOf = water.map(() => []), total = programmes.map(() => 0);  //@ begin
  programmes.forEach((plants, g) => {                     //@ begin
    for (const plant of plants) {                         //@ begin
      memberOf[plant].push(g);                            //@ begin
      total[g] += water[plant];                           //@ begin
    }
  });
  const answers = [];
  for (const [g, amount] of steps) {
    if (amount) {
      for (const plant of programmes[g]) {                //@ add
        for (const other of memberOf[plant]) total[other] += amount;  //@ add
      }
    } else answers.push(total[g]);                        //@ ask
  }
  return answers;                                         //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long[] waterUsed(int[] water, int[][] programmes, int[][] steps) {
    int[][] memberOf = new int[water.length][];           //@ begin
    int[] size = new int[water.length];                   //@ begin
    for (int[] plants : programmes) for (int p : plants) size[p]++;  //@ begin
    for (int p = 0; p < water.length; p++) memberOf[p] = new int[size[p]];  //@ begin
    long[] total = new long[programmes.length], answers = new long[steps.length];
    for (int g = 0; g < programmes.length; g++) {         //@ begin
      for (int p : programmes[g]) {                       //@ begin
        memberOf[p][--size[p]] = g;                       //@ begin
        total[g] += water[p];                             //@ begin
      }
    }
    int count = 0;
    for (int[] step : steps) {
      int amount = step[1];
      if (amount > 0) {
        for (int plant : programmes[step[0]]) {           //@ add
          for (int other : memberOf[plant]) total[other] += amount;  //@ add
        }
      } else answers[count++] = total[step[0]];           //@ ask
    }
    return Arrays.copyOf(answers, count);                 //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<long long> waterUsed(const vector<int>& water, const vector<vector<int>>& programmes,
                            const vector<vector<int>>& steps) {
  vector<vector<int>> memberOf(water.size());             //@ begin
  vector<long long> total(programmes.size()), answers;    //@ begin
  for (size_t g = 0; g < programmes.size(); g++) {        //@ begin
    for (int plant : programmes[g]) {                     //@ begin
      memberOf[plant].push_back(g);                       //@ begin
      total[g] += water[plant];                           //@ begin
    }
  }
  for (const auto& step : steps) {
    int amount = step[1];
    if (amount) {
      for (int plant : programmes[step[0]]) {             //@ add
        for (int other : memberOf[plant]) total[other] += amount;  //@ add
      }
    } else answers.push_back(total[step[0]]);             //@ ask
  }
  return answers;                                         //@ end
}
`,
      },
    },
    {
      id: 'notes-for-the-large-ones',
      name: 'Small ones by hand, notes for the large ones',
      time: 'O((M + q) · √M)', space: 'O(n + M · √M)', growth: false,
      cost: 'A small programme has at most √M = 316 plants, and there are fewer than 316 large ones, since each has more than √M of all M entries. So a step touches at most 632 numbers. The counting beforehand goes once through all lists for each large one.',
      idea: [
        'Call a programme large if it has more than √M plants, where M is the length of all lists together. The others are small. There can be fewer than √M large ones.',
        'Watering a large one only leaves a note: `note += amount`. No plant is touched. Watering a small one is done by hand, plant by plant, and each large one is told at once: its total grows by the amount times the number of plants both share.',
        'Who asks for a large one takes its total, and who asks for a small one adds up its plants. In both cases the notes are still missing. So go through all large ones and add `note · common`.',
        'How many plants a programme shares with each large one never changes. Count it once, before the first step.',
      ],
      right: 'Each watering is either done by hand or stands in a note, never both. What was done by hand is in the numbers of the plants, and through the common counts also in the totals of the large ones. What stands in the note of a large programme concerns exactly the plants both share, and each of them got it once. So the sum is complete, and nothing is counted twice.',
      use: 'When groups overlap in any way and both kinds of steps are mixed. The border between small and large keeps both sides short.',
      views: { garden: { type: 'grid', look: 'table', label: 'water given by hand, and the programmes' }, large: { type: 'grid', look: 'table', label: 'one column for each large programme' }, answers: { type: 'row', label: 'answers' } },
      *steps({ water, programmes, steps }) {
        const held = [...water], answers = [], M = sum(programmes.map((l) => l.length)), border = Math.sqrt(M), big = range(0, programmes.length).filter((g) => programmes[g].length > border)
        const common = programmes.map((list) => big.map((b) => list.filter((p) => programmes[b].includes(p)).length))
        const total = big.map((b) => sum(programmes[b].map((p) => water[p]))), note = big.map(() => 0)
        const show = (tone = {}) => (big.length ? { rows: [[...total], [...note], ...common], top: big.map((b) => `no. ${b}`), left: ['total', 'note', ...programmes.map((_, g) => `shares with ${g}`)], tone } : { rows: [['none']], top: [''], left: ['large'], tone: {} })
        yield { at: ['begin', 'count'], say: `All lists together have ${M} entries, and √${M} is about ${border.toFixed(1)}. ${big.length ? `Large ${big.length === 1 ? 'is' : 'are'} ${words(big)}. Count what each programme shares with ${big.length === 1 ? 'it' : 'them'}.` : 'No programme has more plants, so all are small.'}`, vars: {}, garden: garden(programmes, held, 'by hand', { kept: big.flatMap((b) => rowOf(programmes, b, false)) }), large: show(), answers: { cells: [] } }
        for (const [g, amount] of steps) {
          const k = big.indexOf(g), lines = big.map((_, i) => i)
          if (amount && k >= 0) {
            note[k] += amount
            yield { at: 'note', say: `Programme ${g} is large. Write ${amount} into its note and touch no plant.`, vars: { g, amount }, garden: garden(programmes, held, 'by hand'), large: show({ now: [[1, k]] }), answers: { cells: [...answers] } }
          } else if (amount) {
            for (const p of programmes[g]) held[p] += amount
            lines.forEach((i) => { total[i] += amount * common[g][i] })
            yield { at: ['hand', ...(big.length ? ['tell'] : [])], say: `Programme ${g} is small. Give ${amount} ml by hand${big.length ? `, and tell the large ones: ${words(lines.map((i) => `${amount} · ${common[g][i]} for ${big[i]}`))}.` : '.'}`, vars: { g, amount }, garden: garden(programmes, held, 'by hand', { now: rowOf(programmes, g) }), large: show({ now: lines.map((i) => [0, i]), pair: lines.map((i) => [g + 2, i]) }), answers: { cells: [...answers] } }
          } else {
            const base = k >= 0 ? total[k] : sum(programmes[g].map((p) => held[p])), all = base + sum(lines.map((i) => note[i] * common[g][i]))
            answers.push(all)
            yield { at: [k >= 0 ? 'total' : 'plants', ...(big.length ? ['notes'] : [])], say: `A question for programme ${g}: ${k >= 0 ? `the total ${base}` : `its plants have ${base}`}${big.length ? `, and the notes add ${lines.map((i) => `${note[i]} · ${common[g][i]}`).join(' + ')}` : ''}. That is ${all}.`, vars: { g, amount }, garden: garden(programmes, held, 'by hand', k >= 0 ? {} : { good: rowOf(programmes, g) }), large: show({ good: k >= 0 ? [[0, k]] : [], pair: lines.flatMap((i) => [[1, i], [g + 2, i]]) }), answers: { cells: [...answers], tone: { good: [answers.length - 1] } } }
          }
        }
        yield { at: 'end', say: 'The steps are done. No large programme ever went through its plants.', vars: {}, garden: garden(programmes, held, 'by hand'), large: show(), answers: { cells: [...answers] } }
        return answers
      },
      code: {
        python: `
from operator import mul

def water_used(water, programmes, steps):
    held, answers = list(water), []                                   #@ begin
    border = sum(map(len, programmes)) ** 0.5                         #@ begin
    large = [g for g, plants in enumerate(programmes) if len(plants) > border]  #@ begin
    place = {g: k for k, g in enumerate(large)}                       #@ begin
    sets = [set(programmes[g]) for g in large]                        #@ count
    in_large = [[] for _ in water]                                    #@ count
    for k, plants in enumerate(sets):                                 #@ count
        for plant in plants:                                          #@ count
            in_large[plant].append(k)                                 #@ count
    common = [[0] * len(large) for _ in programmes]                   #@ count
    for g, plants in enumerate(programmes):                           #@ count
        if g in place:                                                #@ count
            common[g] = [len(s.intersection(plants)) for s in sets]   #@ count
        else:
            for plant in plants:                                      #@ count
                for k in in_large[plant]:                             #@ count
                    common[g][k] += 1                                 #@ count
    total = [sum(water[p] for p in plants) for plants in sets]        #@ begin
    note = [0] * len(large)                                           #@ begin
    for g, amount in steps:
        if amount and g in place:
            note[place[g]] += amount                                  #@ note
        elif amount:
            for plant in programmes[g]:                               #@ hand
                held[plant] += amount                                 #@ hand
            total = [t + amount * c for t, c in zip(total, common[g])]  #@ tell
        else:
            if g in place:
                all_water = total[place[g]]                           #@ total
            else:
                all_water = sum([held[p] for p in programmes[g]])     #@ plants
            answers.append(all_water + sum(map(mul, note, common[g])))  #@ notes
    return answers                                                    #@ end
`,
        js: `
function waterUsed(water, programmes, steps) {
  const held = [...water], answers = [], place = programmes.map(() => -1), large = [];  //@ begin
  const border = Math.sqrt(programmes.reduce((sum, plants) => sum + plants.length, 0));  //@ begin
  programmes.forEach((plants, g) => {                                 //@ begin
    if (plants.length > border) place[g] = large.push(plants) - 1;    //@ begin
  });
  const total = large.map((plants) => plants.reduce((sum, p) => sum + water[p], 0));  //@ begin
  const note = large.map(() => 0), width = large.length;              //@ begin
  const common = new Int32Array(programmes.length * width);           //@ count
  large.forEach((many, i) => {                                        //@ count
    const inside = new Uint8Array(water.length);                      //@ count
    for (const p of many) inside[p] = 1;                              //@ count
    programmes.forEach((plants, g) => {                               //@ count
      for (const p of plants) common[g * width + i] += inside[p];     //@ count
    });
  });
  for (const [g, amount] of steps) {
    const k = place[g], row = g * width;
    if (amount && k >= 0) note[k] += amount;                          //@ note
    else if (amount) {
      for (const p of programmes[g]) held[p] += amount;               //@ hand
      for (let i = 0; i < width; i++) total[i] += amount * common[row + i];  //@ tell
    } else {
      let all = 0;
      if (k >= 0) all = total[k];                                     //@ total
      else for (const p of programmes[g]) all += held[p];             //@ plants
      for (let i = 0; i < width; i++) all += note[i] * common[row + i];  //@ notes
      answers.push(all);                                              //@ notes
    }
  }
  return answers;                                                     //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static long[] waterUsed(int[] water, int[][] programmes, int[][] steps) {
    int n = water.length, s = programmes.length, entries = 0, width = 0, count = 0;  //@ begin
    for (int[] plants : programmes) entries += plants.length;         //@ begin
    double border = Math.sqrt(entries);                               //@ begin
    int[] place = new int[s], large = new int[s];                     //@ begin
    for (int g = 0; g < s; g++) {                                     //@ begin
      place[g] = programmes[g].length > border ? width : -1;          //@ begin
      if (place[g] >= 0) large[width++] = g;                          //@ begin
    }
    long[] held = new long[n], total = new long[width], note = new long[width];  //@ begin
    for (int i = 0; i < n; i++) held[i] = water[i];                   //@ begin
    int[][] common = new int[s][width];                               //@ count
    for (int i = 0; i < width; i++) {                                 //@ count
      int[] inside = new int[n];                                      //@ count
      for (int p : programmes[large[i]]) {                            //@ count
        inside[p] = 1;                                                //@ count
        total[i] += water[p];                                         //@ begin
      }
      for (int g = 0; g < s; g++) {                                   //@ count
        for (int p : programmes[g]) common[g][i] += inside[p];        //@ count
      }
    }
    long[] answers = new long[steps.length];
    for (int[] step : steps) {
      int g = step[0], amount = step[1];
      int[] plants = programmes[g], shared = common[g];
      if (amount > 0 && place[g] >= 0) note[place[g]] += amount;      //@ note
      else if (amount > 0) {
        for (int p : plants) held[p] += amount;                       //@ hand
        for (int i = 0; i < width; i++) total[i] += (long) amount * shared[i];  //@ tell
      } else {
        long all = 0;
        if (place[g] >= 0) all = total[place[g]];                     //@ total
        else for (int p : plants) all += held[p];                     //@ plants
        for (int i = 0; i < width; i++) all += note[i] * shared[i];   //@ notes
        answers[count++] = all;                                       //@ notes
      }
    }
    return Arrays.copyOf(answers, count);                             //@ end
  }
}
`,
        cpp: `
#include <cmath>
#include <vector>
using namespace std;

vector<long long> waterUsed(const vector<int>& water, const vector<vector<int>>& programmes,
                            const vector<vector<int>>& steps) {
  const int s = programmes.size();
  size_t entries = 0;                                                 //@ begin
  for (const auto& plants : programmes) entries += plants.size();     //@ begin
  const double border = sqrt((double)entries);                        //@ begin
  vector<int> place(s, -1), large;                                    //@ begin
  for (int g = 0; g < s; g++) {                                       //@ begin
    if (programmes[g].size() <= border) continue;                     //@ begin
    place[g] = large.size();                                          //@ begin
    large.push_back(g);                                               //@ begin
  }
  const int width = large.size();                                     //@ begin
  vector<long long> held(water.begin(), water.end()), total(width), note(width), answers;  //@ begin
  vector<vector<int>> common(s, vector<int>(width));                  //@ count
  for (int i = 0; i < width; i++) {                                   //@ count
    vector<char> inside(water.size());                                //@ count
    for (int p : programmes[large[i]]) {                              //@ count
      inside[p] = 1;                                                  //@ count
      total[i] += water[p];                                           //@ begin
    }
    for (int g = 0; g < s; g++) {                                     //@ count
      for (int p : programmes[g]) common[g][i] += inside[p];          //@ count
    }
  }
  for (const auto& step : steps) {
    const int g = step[0];
    const long long amount = step[1];
    const auto &plants = programmes[g], &shared = common[g];
    if (amount && place[g] >= 0) note[place[g]] += amount;            //@ note
    else if (amount) {
      for (int p : plants) held[p] += amount;                         //@ hand
      for (int i = 0; i < width; i++) total[i] += amount * shared[i]; //@ tell
    } else {
      long long all = 0;
      if (place[g] >= 0) all = total[place[g]];                       //@ total
      else for (int p : plants) all += held[p];                       //@ plants
      for (int i = 0; i < width; i++) all += note[i] * shared[i];     //@ notes
      answers.push_back(all);                                         //@ notes
    }
  }
  return answers;                                                     //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Forgets that programmes share plants',
      js: `
function waterUsed(water, programmes, steps) {
  const total = programmes.map((plants) => plants.reduce((sum, p) => sum + water[p], 0)), answers = [];
  for (const [g, amount] of steps) {
    if (amount) total[g] += amount * programmes[g].length;
    else answers.push(total[g]);
  }
  return answers;
}
`,
    },
    {
      name: 'Adds the amount once, not for each plant',
      js: `
function waterUsed(water, programmes, steps) {
  const total = programmes.map((plants) => plants.reduce((sum, p) => sum + water[p], 0)), answers = [];
  const sets = programmes.map((plants) => new Set(plants));
  for (const [g, amount] of steps) {
    if (amount) sets.forEach((set, o) => { if (programmes[g].some((p) => set.has(p))) total[o] += amount; });
    else answers.push(total[g]);
  }
  return answers;
}
`,
    },
    { name: 'Large ones do not read each other’s notes', js: slip({ read: '(k < 0 || i === k ? note[i] * common[row + i] : 0)' }) },
    { name: 'Small ones do not tell the large ones', js: slip({ tell: '0' }) },
    { name: 'Small ones do not read the notes', js: slip({ read: '(k >= 0 ? note[i] * common[row + i] : 0)' }) },
    { name: 'Adds up in 32 bits', js: slip({ cut: ' | 0' }) },
  ],
  mistakes: [
    { title: 'A total that only its own programme changes', text: 'Water belongs to the plants, not to the programme. If two programmes share three plants, each watering of one raises the sum of the other by three times the amount.', wrong: 'Forgets that programmes share plants', shows: { water: [2, 2, 2], programmes: [[0, 1], [1, 2]], steps: [[0, 4], [1, 0]] } },
    { title: 'Large ones among themselves', text: 'It is easy to think of small and large, and to forget large and large. A large programme that is asked for needs the notes of all large ones, its own among them.', wrong: 'Large ones do not read each other’s notes', shows: { water: [0, 0, 0, 0, 0], programmes: [[0, 1, 2, 3], [1, 2, 3, 4]], steps: [[0, 2], [1, 0]] } },
    { title: 'Common plants for every pair', text: 'A table for any two programmes sounds handy. With 50,000 programmes it has 2.5 billion fields. Small ones never need to know of each other, since they meet at the plants. So count only with the large ones.' },
    { title: 'Small ones that say nothing', text: 'A total for a large programme is only right if everybody who changes its plants reports it. A small one that waters by hand has to add amount times common plants to each large total.', wrong: 'Small ones do not tell the large ones', shows: { water: [1, 1, 1, 1], programmes: [[0, 1, 2, 3], [2]], steps: [[1, 5], [0, 0]] } },
  ],
  questions: [
    { q: 'Why is the border at the square root?', a: 'With a border b a small step costs up to b, and there are up to M / b large programmes to go through. One falls while the other grows, and their sum is smallest when both are equal, at √M. The exact place does not matter much: half or double costs little.' },
    { q: 'How much memory does the table need?', a: 'One number for each programme and each large one. Large ones eat up many entries, so there cannot be many programmes and many large ones at the same time. The worst is about 158 large ones and 50,000 tiny ones, which makes 8 million numbers.' },
    { q: 'What if plants join or leave a programme later?', a: 'Then a single change moves the common counts with all large ones, which is another 316 steps at most. But a note says nothing about the time. Before a plant leaves a large programme, it has to get what the note holds, and one that joins has to get the same amount taken off.' },
    { q: 'Do I know this from graphs?', a: 'Yes. Points with many neighbours and points with few are treated the same way, for example to count triangles or to keep numbers for all neighbours. Programmes and plants are such a graph with two kinds of points.' },
  ],
  related: ['which-values-are-frequent', 'sum-of-every-k-th-place', 'add-to-a-range-count-the-large-ones', 'how-close-do-two-kinds-come'],
}
