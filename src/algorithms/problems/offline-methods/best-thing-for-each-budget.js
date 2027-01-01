const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const words = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : String(list[0]))
const byPrice = (models) => [...models].sort((a, b) => a[0] - b[0])
const table = (models, tone = {}) => ({ rows: [models.map((m) => m[0]), models.map((m) => m[1])], left: ['price', 'sound'], tone })
const columns = (at, rows = [0, 1]) => at.flatMap((c) => rows.map((r) => [r, c]))

export default {
  rank: 414,
  title: 'Best thing for each budget',
  known: ['running maximum', 'offline queries'],
  also: ['best item for each query', 'prefix maximum with binary search', 'best quality under a price'],
  level: 'medium',
  sections: ['binary-search'],
  tags: ['offline queries', 'sorting', 'binary search', 'two pointers', 'prefix sums'],
  topics: ['sorting', 'searching'],
  about: 'Things have a price and a quality, and many people have a budget. Find the highest quality that each of them can pay for.',

  task: [
    'A shop sells several guitar models. The list `models` holds `[price, sound]` for each of them, and `sound` is the mark a magazine gave: the higher, the better. A dear guitar does not have to sound good.',
    'Each pupil of a music school has some money, and the amounts are in the list `budgets`. Return for every pupil the highest mark among the models that cost no more than the budget, or 0 if there is none. The shop has enough of every model, so all pupils choose from the same list.',
  ],
  call: {
    name: 'bestSounds',
    takes: {
      models: { type: 'int[][]', label: 'Models: [price, sound]', min: 1, max: 1000000000, least: 1, upTo: 100000, most: 7 },
      budgets: { type: 'int[]', label: 'Budgets', min: 1, max: 1000000000, least: 1, upTo: 100000, most: 6 },
    },
    gives: 'int[]',
    valid({ models }) {
      if (models.some((m) => m.length !== 2)) return 'Models: each one needs two numbers, the price and the sound.'
    },
  },
  examples: [
    { in: { models: [[30, 5], [12, 3], [45, 4], [20, 7], [60, 9]], budgets: [25, 10, 45, 100] }, out: [7, 0, 7, 9], why: 'With 25 one can buy the models for 12 and 20, and the second one sounds better: 7. For 10 there is nothing. With 45 the dearest one within reach has only a 4, so the guitar for 20 stays the best.' },
    { in: { models: [[8, 2], [15, 6]], budgets: [15, 14] }, out: [6, 2], why: 'A model may cost exactly the budget. One coin less, and only the cheap one is left.' },
  ],
  limits: [
    { is: '1 to 100,000 models', so: 'They may be sorted once, that is quick.' },
    { is: '1 to 100,000 budgets', so: 'Looking through all models for every pupil takes up to 10 billion looks.' },
    { is: 'Prices and budgets up to 1,000,000,000', so: 'A list with an answer for every possible amount of money would be far too long.' },
  ],
  hints: [
    'Put the models in order of price. Which of them can a pupil with a budget of 25 pay for? Where do they stand?',
    'Those are always the first ones, up to some place. So you need the best mark of the first few, for every possible number of them.',
    'Go along the sorted models once and note at each place the best mark so far. How do you find the right place for a budget quickly?',
  ],
  asks: {
    views: { models: { type: 'grid', label: 'the models of the shop' }, answer: { type: 'row', label: 'best mark for the budgets 25, 10, 45, 100', index: false } },
    *steps({ models }) {
      const out = [7, 0, 7, 9], show = (say, tone, known) => ({ say, vars: {}, models: table(models, tone), answer: { cells: out.map((x, i) => (i < known ? x : null)), tone: known ? { good: [known - 1] } : {} } })
      yield show('Five models, each with a price and a mark for its sound.', {}, 0)
      yield show('A pupil with 25 can pay for the models that cost 12 and 20. The other three are too dear.', { pair: columns([1, 3]), gone: columns([0, 2, 4]) }, 0)
      yield show('The better one of the two has a 7. That is the answer for this pupil.', { good: columns([3]), pair: columns([1]), gone: columns([0, 2, 4]) }, 1)
      yield show('With 10 nothing can be bought. The answer is 0.', { gone: columns(range(0, 5)) }, 2)
      yield show('With 45 there are four models to choose from. The dearest of them has only a 4, so the 7 is still the best.', { good: columns([3]), bad: columns([2]), pair: columns([0, 1]), gone: columns([4]) }, 3)
      yield show('With 100 everything can be paid, and 9 is the highest mark. Asked for are these four answers in the order of the budgets.', { good: columns([4]), pair: columns([0, 1, 2, 3]) }, 4)
    },
  },
  cases: [
    { name: 'One model, just affordable', in: { models: [[50, 4]], budgets: [50] } },
    { name: 'Nobody has enough money', in: { models: [[90, 4], [70, 8]], budgets: [10, 69] } },
    { name: 'Dearer is always better', in: { models: [[10, 1], [20, 2], [30, 3], [40, 4]], budgets: [35, 10, 40] } },
    { name: 'The cheapest sounds best', in: { models: [[40, 1], [30, 2], [20, 3], [10, 9]], budgets: [40, 25, 10] } },
    { name: 'Several models for one price', in: { models: [[10, 3], [10, 8], [10, 5], [20, 6]], budgets: [10, 9, 20] } },
    { name: 'The same budget several times', in: { models: [[5, 2], [9, 7]], budgets: [9, 6, 9, 4, 6] } },
    { name: 'Budgets from rich to poor', in: { models: [[3, 1], [6, 5], [9, 2], [12, 8]], budgets: [12, 9, 6, 3, 1] } },
    { name: 'Largest numbers', in: { models: [[1000000000, 1000000000], [999999999, 7]], budgets: [999999999, 1000000000, 1] } },
  ],
  large: [1000, 100000],
  random(r, size) {
    const top = size === undefined ? r.pick([9, 40, 300]) : 1000000000
    return { models: r.list(size ?? r.int(1, 7), () => [r.int(1, top), r.int(1, top)]), budgets: r.ints(size ?? r.int(1, 6), 1, Math.round(top * 1.1) > 1000000000 ? 1000000000 : Math.round(top * 1.1)) }
  },
  worst: (n) => ({ models: range(0, n).map((i) => { const price = 1 + ((i * 7919) % 1000003) * 900; return [price, 1 + Math.floor(price / 3) + ((i * 104729) % 100003)] }), budgets: range(0, n).map((i) => 1 + ((i * 611953) % 1000003) * 900) }),

  approaches: [
    {
      id: 'look-at-every-model',
      name: 'Look at every model for every pupil',
      time: 'O(n · q)', space: 'O(1)',
      cost: 'n models and q budgets. Each pupil walks past all n models, however little money there is.',
      idea: ['For each budget begin with 0 and go through all models. If a model is not too dear and has a higher mark than the best one so far, take its mark.'],
      right: 'Every model the pupil can pay for is compared once, and the highest mark is kept. If none can be paid, the 0 from the beginning stays.',
      use: 'For a handful of questions. Nothing has to be sorted or stored, and the models may change between two questions.',
      views: { models: { type: 'grid', label: 'models' }, answer: { type: 'row', label: 'answers', index: false } },
      *steps({ models, budgets }) {
        const answer = budgets.map(() => null)
        yield { at: 'begin', say: 'Looked for: the highest mark that each budget can pay for. Take one budget after the other.', vars: {}, models: table(models), answer: { cells: answer } }
        for (const [b, money] of budgets.entries()) {
          const fits = range(0, models.length).filter((i) => models[i][0] <= money), best = fits.reduce((top, i) => Math.max(top, models[i][1]), 0), at = fits.find((i) => models[i][1] === best)
          answer[b] = best
          yield { at: ['look', 'save'], say: !fits.length ? `Budget ${money}: look at all ${models.length}, none is cheap enough. The answer is 0.` : `Budget ${money}: look at all ${models.length}. ${fits.length === models.length ? 'Every model fits' : `${fits.length} ${fits.length === 1 ? 'fits' : 'fit'}`}, and the best mark ${fits.length === 1 ? 'is' : 'among them is'} ${best}.`, vars: { money, best }, models: table(models, { gone: columns(range(0, models.length).filter((i) => !fits.includes(i))), pair: columns(fits.filter((i) => i !== at)), good: at === undefined ? [] : columns([at]) }), answer: { cells: answer, tone: { good: [b] } } }
        }
        yield { at: 'end', say: `That was ${models.length} × ${budgets.length} = ${models.length * budgets.length} looks. Models that fit for a small budget were looked at again for every larger one.`, vars: {}, models: table(models), answer: { cells: answer, tone: { good: range(0, answer.length) } } }
        return answer
      },
      code: {
        python: `
def best_sounds(models, budgets):
    answer = []                                  #@ begin
    for money in budgets:
        best = 0
        for price, sound in models:
            if price <= money and sound > best:  #@ look
                best = sound                     #@ look
        answer.append(best)                      #@ save
    return answer                                #@ end
`,
        js: `
function bestSounds(models, budgets) {
  const answer = [];                             //@ begin
  for (const money of budgets) {
    let best = 0;
    for (const [price, sound] of models) {
      if (price <= money && sound > best) best = sound;   //@ look
    }
    answer.push(best);                           //@ save
  }
  return answer;                                 //@ end
}
`,
        java: `
class Solution {
  static int[] bestSounds(int[][] models, int[] budgets) {
    int[] answer = new int[budgets.length];      //@ begin
    for (int b = 0; b < budgets.length; b++) {
      int best = 0;
      for (int[] m : models) {
        if (m[0] <= budgets[b] && m[1] > best) best = m[1];   //@ look
      }
      answer[b] = best;                          //@ save
    }
    return answer;                               //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> bestSounds(const vector<vector<int>>& models, const vector<int>& budgets) {
  vector<int> answer;                            //@ begin
  for (int money : budgets) {
    int best = 0;
    for (const vector<int>& m : models) {
      if (m[0] <= money && m[1] > best) best = m[1];   //@ look
    }
    answer.push_back(best);                      //@ save
  }
  return answer;                                 //@ end
}
`,
      },
    },
    {
      id: 'poorest-pupil-first',
      name: 'Sort both and serve the smallest budget first',
      time: 'O(n log n + q log q)', space: 'O(n + q)',
      cost: 'Two sorts. After them each model is taken in once and each pupil served once, which is n + q steps.',
      idea: [
        'What a small budget can pay for, a larger one can pay for as well. So serve the pupils from the smallest budget to the largest, and never look at a model twice.',
        'Sort the models by price. Keep one best mark for all. For the next pupil take in the models that have come within reach since the last one, raise the best mark if one of them is better, and that mark is the answer.',
      ],
      right: 'When a pupil is served, all models up to this budget were taken in: the cheaper ones for earlier pupils, the rest now. The next one in the sorted list is too dear, and so are all behind it. So the best mark kept is the best of precisely the models that can be paid.',
      use: 'When all budgets are known at the start. The walk needs no search and no second list, and it works as well with a structure that can only take things in.',
      views: { models: { type: 'grid', label: 'models, sorted by price' }, budgets: { type: 'row', label: 'budgets', index: false }, answer: { type: 'row', label: 'answers', index: false } },
      *steps({ models, budgets }) {
        const sorted = byPrice(models), order = range(0, budgets.length).sort((a, b) => budgets[a] - budgets[b]), answer = budgets.map(() => null), n = sorted.length
        yield { at: 'sort', say: 'Looked for: the best mark within each budget. A larger budget can pay for all that a smaller one can. So sort the models by price and begin with the smallest budget.', vars: { best: 0 }, models: table(sorted), budgets: { cells: budgets }, answer: { cells: answer } }
        let best = 0, i = 0
        for (const [turn, b] of order.entries()) {
          const money = budgets[b], old = i, before = best
          while (i < n && sorted[i][0] <= money) { best = Math.max(best, sorted[i][1]); i++ }
          answer[b] = best
          const fresh = range(old, i), marks = words(fresh.map((j) => sorted[j][1]))
          yield { at: fresh.length ? ['take', 'save'] : 'save', say: !fresh.length ? (i ? `Budget ${money}: no further model comes within reach. ${best} stays the best mark.` : `Budget ${money}: even the cheapest model costs ${sorted[0][0]}. The answer is 0.`) : `Budget ${money}: ${fresh.length === 1 ? `one more model comes within reach, with the mark ${marks}` : `${fresh.length} more models come within reach, with the marks ${marks}`}. ${best > before ? `The best is now ${best}.` : `${before} from before is still the best.`}`, vars: { money, i, best }, models: table(sorted, { kept: columns(range(0, old)), now: columns(fresh), gone: columns(range(i, n)) }), budgets: { cells: budgets, tone: { gone: order.slice(0, turn), now: [b] } }, answer: { cells: answer, tone: { good: [b] } } }
        }
        yield { at: 'end', say: `${i === n ? 'Every model was' : i ? `${i} of ${n} models were` : 'No model was'} taken in, and none of them twice.`, vars: { best }, models: table(sorted, { kept: columns(range(0, i)), gone: columns(range(i, n)) }), budgets: { cells: budgets }, answer: { cells: answer, tone: { good: range(0, answer.length) } } }
        return answer
      },
      code: {
        python: `
def best_sounds(models, budgets):
    by_price = sorted(models)                    #@ sort
    order = sorted(range(len(budgets)), key=lambda b: budgets[b])   #@ sort
    answer = [0] * len(budgets)
    best, i = 0, 0
    for b in order:
        while i < len(by_price) and by_price[i][0] <= budgets[b]:   #@ take
            best = max(best, by_price[i][1])     #@ take
            i += 1
        answer[b] = best                         #@ save
    return answer                                #@ end
`,
        js: `
function bestSounds(models, budgets) {
  const sorted = [...models].sort((a, b) => a[0] - b[0]);   //@ sort
  const order = budgets.map((_, b) => b);
  order.sort((a, b) => budgets[a] - budgets[b]);   //@ sort
  const answer = Array(budgets.length).fill(0);
  let best = 0, i = 0;
  for (const b of order) {
    while (i < sorted.length && sorted[i][0] <= budgets[b]) {   //@ take
      best = Math.max(best, sorted[i][1]);       //@ take
      i++;
    }
    answer[b] = best;                            //@ save
  }
  return answer;                                 //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int[] bestSounds(int[][] models, int[] budgets) {
    int[][] sorted = models.clone();
    Arrays.sort(sorted, (a, b) -> a[0] - b[0]);  //@ sort
    Integer[] order = new Integer[budgets.length];
    for (int b = 0; b < order.length; b++) order[b] = b;
    Arrays.sort(order, (a, b) -> budgets[a] - budgets[b]);   //@ sort
    int[] answer = new int[budgets.length];
    int best = 0, i = 0;
    for (int b : order) {
      while (i < sorted.length && sorted[i][0] <= budgets[b]) {   //@ take
        best = Math.max(best, sorted[i][1]);     //@ take
        i++;
      }
      answer[b] = best;                          //@ save
    }
    return answer;                               //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <vector>
using namespace std;

vector<int> bestSounds(vector<vector<int>> models, const vector<int>& budgets) {
  sort(models.begin(), models.end());            //@ sort
  vector<int> order(budgets.size()), answer(budgets.size());
  iota(order.begin(), order.end(), 0);
  sort(order.begin(), order.end(), [&](int a, int b) {
    return budgets[a] < budgets[b];              //@ sort
  });
  int best = 0;
  size_t i = 0;
  for (int b : order) {
    while (i < models.size() && models[i][0] <= budgets[b]) {   //@ take
      best = max(best, models[i][1]);            //@ take
      i++;
    }
    answer[b] = best;                            //@ save
  }
  return answer;                                 //@ end
}
`,
      },
    },
    {
      id: 'note-the-best-so-far',
      name: 'Note the best so far and search the budget',
      time: 'O((n + q) log n)', space: 'O(n)',
      cost: 'One sort and one walk for the notes. Then every budget needs a binary search with at most 17 looks among 100,000 prices.',
      idea: [
        'Sort the models by price. A budget can pay for the first few of them, and the only question is how many. So note for every number `k` the best mark among the `k` cheapest models. For none it is 0.',
        'Each note comes from the one before it: the better of the old best mark and the mark of the next model. For a budget find by **binary search** how many prices are not above it: look at the middle price, and half of the rest is out. Then read the note.',
      ],
      right: 'In the sorted list no model that can be paid stands behind one that is too dear. So the models within reach are always the `k` cheapest, for some `k`, and their best mark was noted. The notes never go down, because with more models to choose from the best one cannot get worse.',
      use: 'When budgets come one at a time, as in a shop on the web: after one preparation every question is answered in a few looks, in any order.',
      views: { notes: { type: 'grid', label: 'sorted by price, best mark of the first k' }, answer: { type: 'row', label: 'answers', index: false } },
      *steps({ models, budgets }) {
        const sorted = byPrice(models), n = sorted.length, best = [0], answer = budgets.map(() => null)
        const draw = (tone = {}) => ({ notes: { rows: [['', ...sorted.map((m) => m[0])], ['', ...sorted.map((m) => m[1])], range(0, n + 1).map((k) => best[k] ?? '')], top: range(0, n + 1), left: ['price', 'sound', 'best'], tone } })
        yield { at: 'sort', say: 'Looked for: the best mark within a budget. Sorted by price, all models that a budget can pay for stand side by side at the front.', vars: {}, ...draw({ good: [[2, 0]] }), answer: { cells: answer } }
        for (let k = 1; k <= n; k++) {
          const mark = sorted[k - 1][1], old = best[k - 1]
          best.push(Math.max(old, mark))
          yield { at: 'note', say: mark > old ? `The model for ${sorted[k - 1][0]} has a ${mark}. ${k === 1 ? 'Best of one model' : `That beats ${old}. Best of the first ${k}`}: ${mark}.` : `The model for ${sorted[k - 1][0]} has a ${mark}, no better than ${old}. Best of the first ${k}: still ${old}.`, vars: { k }, ...draw({ now: [[1, k]], pair: [[2, k - 1]], [mark > old ? 'good' : 'kept']: [[2, k]] }) }
        }
        for (const [b, money] of budgets.entries()) {
          const k = sorted.filter((m) => m[0] <= money).length
          answer[b] = best[k]
          yield { at: ['search', 'read'], say: `Budget ${money}: ${k === n ? `it pays for all ${n === 1 ? 'models, and there is one' : `${n} models`}` : k ? `${sorted[k - 1][0]} still fits and ${sorted[k][0]} does not, so ${k === 1 ? 'one model is' : `${k} models are`} within reach` : `the cheapest model costs ${sorted[0][0]}, so none is within reach`}. The note there says ${best[k]}.`, vars: { money, k }, ...draw({ pair: columns(range(1, k + 1)), gone: columns(range(k + 1, n + 1)), good: [[2, k]] }), answer: { cells: answer, tone: { good: [b] } } }
        }
        return answer
      },
      code: {
        python: `
from bisect import bisect_right

def best_sounds(models, budgets):
    by_price = sorted(models)                    #@ sort
    prices = [price for price, _ in by_price]
    best = [0]
    for _, sound in by_price:
        best.append(max(best[-1], sound))        #@ note
    answer = []
    for money in budgets:
        k = bisect_right(prices, money)          #@ search
        answer.append(best[k])                   #@ read
    return answer
`,
        js: `
function bestSounds(models, budgets) {
  const sorted = [...models].sort((a, b) => a[0] - b[0]);   //@ sort
  const best = [0], answer = [];
  for (const [, sound] of sorted) {
    best.push(Math.max(best[best.length - 1], sound));   //@ note
  }
  for (const money of budgets) {
    let k = 0, high = sorted.length;
    while (k < high) {                           //@ search
      const middle = (k + high) >> 1;
      if (sorted[middle][0] <= money) k = middle + 1;   //@ search
      else high = middle;                        //@ search
    }
    answer.push(best[k]);                        //@ read
  }
  return answer;
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int[] bestSounds(int[][] models, int[] budgets) {
    int[][] sorted = models.clone();
    Arrays.sort(sorted, (a, b) -> a[0] - b[0]);  //@ sort
    int[] best = new int[sorted.length + 1], answer = new int[budgets.length];
    for (int i = 0; i < sorted.length; i++) {
      best[i + 1] = Math.max(best[i], sorted[i][1]);   //@ note
    }
    for (int b = 0; b < budgets.length; b++) {
      int k = 0, high = sorted.length;
      while (k < high) {                         //@ search
        int middle = (k + high) / 2;
        if (sorted[middle][0] <= budgets[b]) k = middle + 1;   //@ search
        else high = middle;                      //@ search
      }
      answer[b] = best[k];                       //@ read
    }
    return answer;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> bestSounds(vector<vector<int>> models, const vector<int>& budgets) {
  sort(models.begin(), models.end());            //@ sort
  vector<int> prices, best = {0}, answer;
  for (const vector<int>& m : models) {
    prices.push_back(m[0]);
    best.push_back(max(best.back(), m[1]));      //@ note
  }
  for (int money : budgets) {
    auto end = upper_bound(prices.begin(), prices.end(), money);   //@ search
    answer.push_back(best[end - prices.begin()]);   //@ read
  }
  return answer;
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the dearest model within the budget',
      js: `
function bestSounds(models, budgets) {
  return budgets.map((money) => {
    let price = 0, answer = 0;
    for (const [p, sound] of models) if (p <= money && (p > price || (p === price && sound > answer))) { price = p; answer = sound; }
    return answer;
  });
}
`,
    },
    {
      name: 'Leaves out a model that costs exactly the budget',
      js: `
function bestSounds(models, budgets) {
  return budgets.map((money) => {
    let best = 0;
    for (const [price, sound] of models) if (price < money && sound > best) best = sound;
    return best;
  });
}
`,
    },
    {
      name: 'Gives the cheapest model to those who can afford none',
      js: `
function bestSounds(models, budgets) {
  const sorted = [...models].sort((a, b) => a[0] - b[0] || b[1] - a[1]);
  return budgets.map((money) => {
    let best = sorted[0][1];
    for (const [price, sound] of sorted) if (price <= money && sound > best) best = sound;
    return best;
  });
}
`,
    },
    {
      name: 'Returns the answers from the smallest budget to the largest',
      js: `
function bestSounds(models, budgets) {
  return [...budgets].sort((a, b) => a - b).map((money) => {
    let best = 0;
    for (const [price, sound] of models) if (price <= money && sound > best) best = sound;
    return best;
  });
}
`,
    },
  ],
  mistakes: [
    { title: 'Thinking that dear means good', text: 'The binary search finds the dearest model a budget can pay for. Its own mark is not the answer, because a cheaper one can sound better. That is what the notes of the best so far are for.', wrong: 'Takes the dearest model within the budget', shows: { models: [[10, 8], [20, 3]], budgets: [20] } },
    { title: 'Being strict about the price', text: 'A model that costs exactly the budget can be bought. With `<` in place of `<=` it is lost, and the same slip hides in the binary search.', wrong: 'Leaves out a model that costs exactly the budget', shows: { models: [[10, 4]], budgets: [10] } },
    { title: 'Forgetting the empty choice', text: 'If even the cheapest model is too dear, the answer is 0. A note for “no model at all” in front of the others covers this without an extra question in the code.', wrong: 'Gives the cheapest model to those who can afford none', shows: { models: [[10, 4]], budgets: [9] } },
    { title: 'Stopping at the first of several equal prices', text: 'If three models cost 10, a budget of 10 pays for all of them. The search has to go on to the last one with this price, so ask for the number of prices that are not above the budget.' },
    { title: 'Answering in the sorted order', text: 'Pupils are served from the smallest budget on, but the answers belong into the order in which they were given. Sort the numbers of the pupils, not the budgets alone.', wrong: 'Returns the answers from the smallest budget to the largest', shows: { models: [[10, 4]], budgets: [12, 5] } },
  ],
  questions: [
    { q: 'Which of the two fast ways is better?', a: 'Both take about the same time. The walk needs all budgets beforehand. The notes with the search answer one budget at a time, so they also serve a pupil who comes in tomorrow.' },
    { q: 'Do I have to keep all models?', a: 'No. A model that costs as much as another one or more, and sounds no better, is not needed (of two equal ones keep one). Without these, price and mark both rise along the list, and the search finds the answer without notes.' },
    { q: 'How do I return the model instead of its mark?', a: 'Note the place of the best model so far instead of the mark, and compare the marks behind the places. Say beforehand which one shall win if two have the same mark, for example the cheaper one.' },
    { q: 'What if new models come in all the time?', a: 'Then keep a balanced search tree by price that holds only models which sound better than every cheaper one. A new model is put in if it is better than its cheaper neighbour, and dearer ones that are no better any more are taken out.' },
    { q: 'What if there is only one guitar of each model?', a: 'Then the pupils get in each other’s way, and it has to be said what counts: the sum of all marks, or as many pupils as possible with a guitar. That is a task of assigning, and it needs other methods.' },
  ],
}
