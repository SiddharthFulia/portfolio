const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const log = (x) => 31 - Math.clz32(x)
const count = (n) => (n === 1 ? 'one plank' : `${n} planks`)
const span = (a, b) => (a === b ? `plank ${a}` : b === a + 1 ? `planks ${a} and ${b}` : `planks ${a} to ${b}`)
const VIEWS = { planks: { type: 'row', label: 'kilograms each plank holds' }, table: { type: 'grid', label: 'weakest of 1, 2, 4, 8 planks from a place on' } }
const names = (table) => ({ rows: table, top: table[0].map((_, i) => i), left: table.map((_, k) => 2 ** k) })

// The two quick ways prepare the same table: row k holds the weakest of 2^k planks from each place on.
function* prepare(planks, table) {
  table.push([...planks])
  yield { at: 'begin', say: `One entry of the table stands for the weakest plank of a piece. The row says how long the piece is, the column where it begins. Pieces of 1 are the planks themselves.`, vars: {}, planks: { cells: planks }, table: { ...names(table), tone: { good: planks.map((_, i) => [0, i]) } } }
  for (let size = 1; 2 * size <= planks.length; size *= 2) {
    const half = table.at(-1), k = table.length, all = range(0, half.length - size).map((i) => Math.min(half[i], half[i + size]))
    table.push([all[0]])
    yield { at: 'row', say: `Row ${2 * size}, column 0: ${span(0, 2 * size - 1)} are a piece of ${size} from place 0 and one from place ${size}. The weaker of ${half[0]} and ${half[size]} is ${all[0]}.`, vars: { size }, planks: { cells: planks, span: { piece: [0, 2 * size - 1] } }, table: { ...names(table), tone: { pair: [[k - 1, 0], [k - 1, size]], now: [[k, 0]] } } }
    table[k] = all
    if (all.length > 1) yield { at: 'row', say: `The rest of row ${2 * size} in the same way, each entry from two entries of the row above. The last piece begins at place ${all.length - 1}, a later one would stick out.`, vars: { size }, planks: { cells: planks, span: { piece: [all.length - 1, planks.length - 1] } }, table: { ...names(table), tone: { good: all.map((_, i) => [k, i]) } } }
  }
}

export default {
  rank: 405,
  title: 'Smallest value in a range of a fixed list',
  known: ['sparse table', 'range minimum query'],
  also: ['static RMQ', 'range minimum without updates', 'min of subarray queries'],
  level: 'medium',
  sections: ['offline-methods'],
  tags: ['sparse table', 'dynamic programming', 'bit tricks'],
  topics: ['segment-trees'],
  about: 'A list never changes, but thousands of questions ask for the smallest number between two of its places.',

  task: [
    'A long rope bridge is made of planks. `planks[i]` says how many kilograms plank `i` holds. A wheelbarrow that is pushed from one plank to another may only be as heavy as the weakest plank on its way.',
    'Each entry of `stretches` is a pair of places, `[first, last]`. Return for each pair the smallest number among the planks `first` to `last`, these two included, in the order of the questions. Planks are counted from 0, and none of them is ever replaced.',
  ],
  call: {
    name: 'weakestPlanks',
    takes: {
      planks: { type: 'int[]', label: 'Kilograms each plank holds', min: 1, max: 999, least: 1, upTo: 50000, most: 8 },
      stretches: { type: 'int[][]', label: 'Stretches, first and last plank', min: 0, max: 49999, least: 1, upTo: 50000, most: 5 },
    },
    gives: 'int[]',
    valid({ planks, stretches }) {
      for (const s of stretches) {
        if (s.length !== 2) return 'Stretches: each one needs two places, the first and the last plank.'
        if (s[1] >= planks.length) return `Stretches: there is no plank ${s[1]}. The last one is ${planks.length - 1}.`
        if (s[0] > s[1]) return `Stretches: [${s.join(', ')}] ends before it begins.`
      }
      return undefined
    },
  },
  examples: [
    { in: { planks: [34, 21, 57, 40, 62, 25, 48, 36], stretches: [[2, 6], [3, 5], [2, 4]] }, out: [25, 25, 40], why: 'Planks 2 to 6 hold 57, 40, 62, 25 and 48, the weakest 25. Planks 3 to 5 end with the same 25. Planks 2 to 4 stop just before it.' },
    { in: { planks: [80, 15, 90], stretches: [[0, 0], [0, 2], [2, 2], [1, 2]] }, out: [80, 15, 90, 15], why: 'A stretch may be a single plank. Then the answer is what this plank holds.' },
    { in: { planks: [70, 70, 60, 70], stretches: [[0, 1], [0, 3]] }, out: [70, 60], why: 'Asked for are the kilograms, not the place of the plank. So it does not matter that 70 occurs twice in the first stretch.' },
  ],
  limits: [
    { is: '1 to 50,000 planks' },
    { is: '1 to 50,000 stretches', so: 'Looking at every plank of every stretch can mean 2.5 billion looks.' },
    { is: 'Each plank holds 1 to 999 kilograms' },
  ],
  hints: [
    'The planks never change. So you may work something out once, before the first question, and use it for all of them.',
    'If you know the weakest plank of two neighbouring pieces, you know it for both together. How do you get from pieces of 4 to pieces of 8?',
    'A plank that is looked at twice does not change the smallest number. So two pieces that cover a stretch may overlap. How long do they have to be?',
  ],
  asks: {
    views: { planks: { type: 'row', label: 'kilograms each plank holds' } },
    *steps({ planks }) {
      const draw = (say, tone = {}, stretch) => ({ say, planks: { cells: planks, tone, span: stretch ? { stretch } : {} } })
      yield draw('You get the planks of a bridge. Plank 0 holds 34 kilograms, plank 1 only 21.')
      yield draw('Somebody pushes a wheelbarrow from plank 2 to plank 6. How heavy may it be? The weakest plank decides: 25.', { pair: [2, 3, 4, 6], good: [5] }, [2, 6])
      yield draw('Plank 1 is weaker still, but it does not lie on this way. So it does not count.', { pair: [2, 3, 4, 6], good: [5], bad: [1] }, [2, 6])
      yield draw('From 3 to 5, the last plank belongs to the stretch as well. It is the weakest one: 25.', { pair: [3, 4], good: [5] }, [3, 5])
      yield draw('From 2 to 4, the way stops before the 25. Now it is 40.', { pair: [2, 4], good: [3] }, [2, 4])
      yield draw('Return one number for each stretch, in the order of the questions: 25, 25, 40.')
    },
  },
  cases: [
    { name: 'One plank', in: { planks: [7], stretches: [[0, 0]] } },
    { name: 'All stretches from the first plank', in: { planks: [90, 80, 70, 60, 50, 40, 30, 20], stretches: range(0, 8).map((b) => [0, b]) } },
    { name: 'All stretches up to the last plank', in: { planks: [20, 30, 40, 50, 60, 70, 80, 90], stretches: range(0, 8).map((a) => [a, 7]) } },
    { name: 'All stretches of five planks', in: { planks: [30, 10, 50, 20, 40], stretches: range(0, 5).flatMap((a) => range(a, 5).map((b) => [a, b])) } },
    { name: 'The weakest planks lie just outside', in: { planks: [1, 55, 66, 77, 2, 88], stretches: [[1, 3], [5, 5], [2, 3]] } },
    { name: 'All equally strong', in: { planks: [500, 500, 500, 500, 500, 500], stretches: [[0, 5], [2, 4], [3, 3]] } },
    { name: 'Weakest and strongest', in: { planks: [999, 999, 1, 999, 999], stretches: [[0, 1], [0, 4], [3, 4], [2, 2]] } },
    { name: 'The same stretch twice', in: { planks: [45, 35, 65, 25], stretches: [[1, 2], [1, 2], [0, 3]] } },
  ],
  large: [1000, 50000],
  random(r, n) {
    const many = n ?? r.int(1, 8)
    return {
      planks: n ? r.ints(n, 1, 999) : r.ints(many, 10, 99),
      stretches: r.list(n ?? r.int(1, 5), () => { const a = r.int(0, many - 1); return [a, r.int(a, many - 1)] }),
    }
  },
  worst: (n) => ({ planks: range(0, n).map((i) => 999 - (i % 990)), stretches: range(0, n).map((i) => [Math.min(i % 3, n - 1), n - 1]) }),

  approaches: [
    {
      id: 'look-at-every-plank',
      name: 'Look at every plank of the stretch',
      time: 'O(n · q)', space: 'O(1)',
      cost: 'With q stretches: each of them can go over the whole bridge, and then n planks are compared again. Nothing is stored except the answers.',
      idea: [
        'For each question begin at the first plank and note what it holds. Walk to the last plank, and whenever one holds less, note that number instead.',
        'Then forget everything and begin anew with the next question.',
      ],
      right: 'After each plank the noted number is the smallest one between the beginning of the stretch and this plank. At the last plank that is the whole stretch, and no plank outside of it was looked at.',
      use: 'For a handful of questions, or if all stretches are short.',
      views: { planks: VIEWS.planks },
      *steps({ planks, stretches }) {
        const answers = []
        for (const [first, last] of stretches) {
          let best = first
          yield { at: 'first', say: `From ${first} to ${last} the weakest plank is wanted. Begin with plank ${first}, it holds ${planks[first]}.`, vars: { weakest: planks[first] }, planks: { cells: planks, span: { stretch: [first, last] }, at: { i: first }, tone: { good: [first] } } }
          for (let i = first + 1; i <= last; i++) {
            const old = planks[best], less = planks[i] < old
            if (less) best = i
            yield { at: less ? ['look', 'weaker'] : 'look', say: less ? `Plank ${i} holds ${planks[i]}, less than ${old}. It is the weakest so far.` : `Plank ${i} holds ${planks[i]}, not less than ${old}. It cannot be the weakest.`, vars: { weakest: planks[best] }, planks: { cells: planks, span: { stretch: [first, last] }, at: { i }, tone: { gone: range(first, i).filter((j) => j !== best), now: [i], good: [best] } } }
          }
          answers.push(planks[best])
          yield { at: 'answer', say: `The stretch is at its end. ${planks[best]} is the answer, after ${last === first ? 'one look' : `${last - first + 1} looks`}.`, vars: { answers }, planks: { cells: planks, span: { stretch: [first, last] }, at: {}, tone: { good: [best] } } }
        }
        return answers
      },
      code: {
        python: `
def weakest_planks(planks, stretches):
    answers = []
    for first, last in stretches:
        weakest = planks[first]                         #@ first
        for i in range(first + 1, last + 1):
            if planks[i] < weakest:                     #@ look
                weakest = planks[i]                     #@ weaker
        answers.append(weakest)                         #@ answer
    return answers
`,
        js: `
function weakestPlanks(planks, stretches) {
  const answers = [];
  for (const [first, last] of stretches) {
    let weakest = planks[first];                        //@ first
    for (let i = first + 1; i <= last; i++) {
      if (planks[i] < weakest) weakest = planks[i];     //@ look weaker
    }
    answers.push(weakest);                              //@ answer
  }
  return answers;
}
`,
        java: `
class Solution {
  static int[] weakestPlanks(int[] planks, int[][] stretches) {
    int[] answers = new int[stretches.length];
    for (int q = 0; q < stretches.length; q++) {
      int first = stretches[q][0], last = stretches[q][1];
      int weakest = planks[first];                          //@ first
      for (int i = first + 1; i <= last; i++) {
        if (planks[i] < weakest) weakest = planks[i];       //@ look weaker
      }
      answers[q] = weakest;                                 //@ answer
    }
    return answers;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> weakestPlanks(const vector<int>& planks, const vector<vector<int>>& stretches) {
  vector<int> answers;
  for (const auto& stretch : stretches) {
    int first = stretch[0], last = stretch[1];
    int weakest = planks[first];                            //@ first
    for (int i = first + 1; i <= last; i++) {
      if (planks[i] < weakest) weakest = planks[i];         //@ look weaker
    }
    answers.push_back(weakest);                             //@ answer
  }
  return answers;
}
`,
      },
    },
    {
      id: 'pieces-side-by-side',
      name: 'Put the stretch together from prepared pieces',
      time: 'O((n + q) log n)', space: 'O(n log n)',
      cost: 'The table has a row for each piece length 1, 2, 4, 8 …, so 16 rows for 50,000 planks. The pieces of a stretch get shorter from one to the next, so a question takes at most 16 of them.',
      idea: [
        'Before the first question, work out the weakest plank of many pieces: of all pieces with 2 planks, then of all with 4, then 8. A piece of 8 consists of two pieces of 4 that are finished already, so one comparison is enough for each entry.',
        'For a question begin at the first plank and take the longest prepared piece that does not go beyond the last one. Go on behind it in the same way until the stretch is covered.',
      ],
      right: 'The pieces lie side by side, from the first plank to the last, without a gap and without going too far. The smallest number of a stretch is the smallest of the smallest numbers of its pieces, however it is cut. A piece of 1 always fits, so the walk never gets stuck.',
      use: 'When a plank may be used only once, as with sums. For the smallest number there is an even shorter way, the next one.',
      views: VIEWS,
      *steps({ planks, stretches }) {
        const table = [], answers = []
        yield* prepare(planks, table)
        for (const [first, last] of stretches) {
          const used = []
          let i = first, weakest = Infinity
          while (i <= last) {
            const left = last - i + 1, k = log(left), size = 2 ** k, x = table[k][i], old = weakest
            if (x < weakest) weakest = x
            yield { at: 'piece', say: `${i === first ? `From ${first} to ${last}: ${count(left)} to cover` : `${count(left)[0].toUpperCase()}${count(left).slice(1)} left`}. The longest piece that fits has ${size}. Row ${size}, column ${i} says ${x} for ${span(i, i + size - 1)}.${old === Infinity ? '' : x < old ? ` Less than ${old}.` : ` Not less than ${old}.`}`, vars: { i, size, weakest }, planks: { cells: planks, span: { stretch: [first, last], piece: [i, i + size - 1] }, tone: { kept: range(first, i), pair: range(i, i + size) } }, table: { ...names(table), tone: { kept: used, now: [[k, i]] } } }
            used.push([k, i])
            i += size
          }
          answers.push(weakest)
          yield { at: 'answer', say: `The stretch is covered by ${used.length === 1 ? 'one piece' : `${used.length} pieces`}. Its weakest plank holds ${weakest}.`, vars: { answers }, planks: { cells: planks, span: { stretch: [first, last] }, tone: { good: range(first, last + 1).filter((j) => planks[j] === weakest).slice(0, 1) } }, table: { ...names(table), tone: { kept: used } } }
        }
        return answers
      },
      code: {
        python: `
def weakest_planks(planks, stretches):
    table = [planks]                                    #@ begin
    size = 1
    while 2 * size <= len(planks):
        half = table[-1]
        table.append([min(half[i], half[i + size])      #@ row
                      for i in range(len(half) - size)])   #@ row
        size *= 2

    answers = []
    for first, last in stretches:
        weakest, i = float("inf"), first
        while i <= last:
            k = (last - i + 1).bit_length() - 1         #@ piece
            weakest = min(weakest, table[k][i])         #@ piece
            i += 2 ** k                                 #@ piece
        answers.append(weakest)                         #@ answer
    return answers
`,
        js: `
function weakestPlanks(planks, stretches) {
  const table = [planks];                               //@ begin
  for (let size = 1; 2 * size <= planks.length; size *= 2) {
    const half = table[table.length - 1], row = [];
    for (let i = 0; i + size < half.length; i++) {
      row.push(half[i + size] < half[i] ? half[i + size] : half[i]);   //@ row
    }
    table.push(row);
  }

  const answers = [];
  for (const [first, last] of stretches) {
    let weakest = Infinity, i = first;
    while (i <= last) {
      const k = 31 - Math.clz32(last - i + 1);          //@ piece
      weakest = Math.min(weakest, table[k][i]);         //@ piece
      i += 1 << k;                                      //@ piece
    }
    answers.push(weakest);                              //@ answer
  }
  return answers;
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] weakestPlanks(int[] planks, int[][] stretches) {
    List<int[]> table = new ArrayList<>();
    table.add(planks);                                      //@ begin
    for (int size = 1; 2 * size <= planks.length; size *= 2) {
      int[] half = table.get(table.size() - 1), row = new int[half.length - size];
      for (int i = 0; i < row.length; i++) {
        row[i] = Math.min(half[i], half[i + size]);         //@ row
      }
      table.add(row);
    }

    int[] answers = new int[stretches.length];
    for (int q = 0; q < stretches.length; q++) {
      int i = stretches[q][0], last = stretches[q][1], weakest = Integer.MAX_VALUE;
      while (i <= last) {
        int k = 31 - Integer.numberOfLeadingZeros(last - i + 1);   //@ piece
        weakest = Math.min(weakest, table.get(k)[i]);       //@ piece
        i += 1 << k;                                        //@ piece
      }
      answers[q] = weakest;                                 //@ answer
    }
    return answers;
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

vector<int> weakestPlanks(const vector<int>& planks, const vector<vector<int>>& stretches) {
  vector<vector<int>> table{planks};                        //@ begin
  for (size_t size = 1; 2 * size <= planks.size(); size *= 2) {
    const vector<int>& half = table.back();
    vector<int> row;
    for (size_t i = 0; i + size < half.size(); i++) {
      row.push_back(min(half[i], half[i + size]));          //@ row
    }
    table.push_back(row);
  }

  vector<int> answers;
  for (const auto& stretch : stretches) {
    int i = stretch[0], last = stretch[1], weakest = INT_MAX;
    while (i <= last) {
      int k = 31 - __builtin_clz(last - i + 1);             //@ piece
      weakest = min(weakest, table[k][i]);                  //@ piece
      i += 1 << k;                                          //@ piece
    }
    answers.push_back(weakest);                             //@ answer
  }
  return answers;
}
`,
      },
    },
    {
      id: 'two-pieces-that-overlap',
      name: 'Two pieces from both ends that may overlap',
      time: 'O(n log n + q)', space: 'O(n log n)',
      cost: 'The table is the same as before: at most 16 rows for 50,000 planks. But each question now takes two entries and one comparison, no matter how long the stretch is.',
      idea: [
        'Prepare the table with the weakest plank of all pieces of 1, 2, 4, 8 … planks, each row from the one above it.',
        'For a question take the longest prepared size that fits into the stretch. Lay one piece of this size at the left end, and another one so that it ends at the last plank. The smaller of their two entries is the answer.',
      ],
      right: 'The size is the largest power of two that fits, so twice the size is more than the stretch has. Two such pieces from both ends therefore leave no gap, and neither sticks out. In the middle they usually overlap. A plank that is compared twice is still the same number, so the smallest one stays right.',
      use: 'The best choice when nothing changes and many questions come. It works for the largest number and the greatest common divisor too, but not for sums, where a plank must not count twice.',
      views: VIEWS,
      *steps({ planks, stretches }) {
        const table = [], answers = []
        yield* prepare(planks, table)
        for (const [first, last] of stretches) {
          const long = last - first + 1, k = log(long), size = 2 ** k, from = last - size + 1, a = table[k][first], b = table[k][from], x = Math.min(a, b)
          const both = range(from, first + size)
          yield { at: 'size', say: `From ${first} to ${last} it is ${count(long)}. The longest prepared size that fits is ${size}.${from === first ? ' That is the whole stretch.' : ` Two pieces of ${size} are more than ${long}, so they cover everything.`}`, vars: { size }, planks: { cells: planks, span: { stretch: [first, last] }, tone: { pair: range(first, last + 1) } }, table: { ...names(table), tone: { pair: table[k].map((_, i) => [k, i]) } } }
          yield { at: 'pieces', say: from === first ? `Both pieces are the same one. Row ${size}, column ${first} says ${a}, and that is the answer.` : `Row ${size}: from the left end, column ${first}, ${a}. Up to the right end, column ${from}, ${b}. The smaller is ${x}.${both.length ? ` ${span(both[0], both.at(-1)).replace('p', 'P')} ${both.length === 1 ? 'was' : 'were'} compared twice, which does no harm.` : ''}`, vars: { size, answers: [...answers, x] }, planks: { cells: planks, span: { stretch: [first, last], left: [first, first + size - 1], right: [from, last] }, tone: { pair: both } }, table: { ...names(table), tone: { good: [[k, first], [k, from]] } } }
          answers.push(x)
        }
        yield { at: 'done', say: `All questions are answered, each with two looks into the table: ${answers.join(', ')}.`, vars: { answers }, planks: { cells: planks, span: {}, tone: {} }, table: names(table) }
        return answers
      },
      code: {
        python: `
def weakest_planks(planks, stretches):
    table = [planks]                                    #@ begin
    size = 1
    while 2 * size <= len(planks):
        half = table[-1]
        table.append([min(half[i], half[i + size])      #@ row
                      for i in range(len(half) - size)])   #@ row
        size *= 2

    answers = []
    for first, last in stretches:
        k = (last - first + 1).bit_length() - 1         #@ size
        left, right = table[k][first], table[k][last - 2 ** k + 1]   #@ pieces
        answers.append(min(left, right))                #@ pieces
    return answers                                      #@ done
`,
        js: `
function weakestPlanks(planks, stretches) {
  const table = [planks];                               //@ begin
  for (let size = 1; 2 * size <= planks.length; size *= 2) {
    const half = table[table.length - 1], row = [];
    for (let i = 0; i + size < half.length; i++) {
      row.push(half[i + size] < half[i] ? half[i + size] : half[i]);   //@ row
    }
    table.push(row);
  }

  const answers = [];
  for (const [first, last] of stretches) {
    const k = 31 - Math.clz32(last - first + 1);        //@ size
    const left = table[k][first], right = table[k][last - (1 << k) + 1];   //@ pieces
    answers.push(Math.min(left, right));                //@ pieces
  }
  return answers;                                       //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] weakestPlanks(int[] planks, int[][] stretches) {
    List<int[]> table = new ArrayList<>();
    table.add(planks);                                      //@ begin
    for (int size = 1; 2 * size <= planks.length; size *= 2) {
      int[] half = table.get(table.size() - 1), row = new int[half.length - size];
      for (int i = 0; i < row.length; i++) {
        row[i] = Math.min(half[i], half[i + size]);         //@ row
      }
      table.add(row);
    }

    int[] answers = new int[stretches.length];
    for (int q = 0; q < stretches.length; q++) {
      int first = stretches[q][0], last = stretches[q][1];
      int k = 31 - Integer.numberOfLeadingZeros(last - first + 1);   //@ size
      int[] row = table.get(k);
      answers[q] = Math.min(row[first], row[last - (1 << k) + 1]);   //@ pieces
    }
    return answers;                                         //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> weakestPlanks(const vector<int>& planks, const vector<vector<int>>& stretches) {
  vector<vector<int>> table{planks};                        //@ begin
  for (size_t size = 1; 2 * size <= planks.size(); size *= 2) {
    const vector<int>& half = table.back();
    vector<int> row;
    for (size_t i = 0; i + size < half.size(); i++) {
      row.push_back(min(half[i], half[i + size]));          //@ row
    }
    table.push_back(row);
  }

  vector<int> answers;
  for (const auto& stretch : stretches) {
    int first = stretch[0], last = stretch[1];
    int k = 31 - __builtin_clz(last - first + 1);           //@ size
    answers.push_back(min(table[k][first], table[k][last - (1 << k) + 1]));   //@ pieces
  }
  return answers;                                           //@ done
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Leaves out the last plank of the stretch',
      js: `
function weakestPlanks(planks, stretches) {
  return stretches.map(([first, last]) => {
    let weakest = planks[first];
    for (let i = first; i < last; i++) weakest = Math.min(weakest, planks[i]);
    return weakest;
  });
}
`,
    },
    {
      name: 'Looks only at the planks at both ends',
      js: `
function weakestPlanks(planks, stretches) {
  return stretches.map(([first, last]) => Math.min(planks[first], planks[last]));
}
`,
    },
    {
      name: 'Takes only the piece at the left end',
      js: `
function weakestPlanks(planks, stretches) {
  return stretches.map(([first, last]) => {
    const size = 2 ** Math.floor(Math.log2(last - first + 1));
    let weakest = planks[first];
    for (let i = first; i < first + size; i++) weakest = Math.min(weakest, planks[i]);
    return weakest;
  });
}
`,
    },
    {
      name: 'Lets the second piece begin right behind the first',
      js: `
function weakestPlanks(planks, stretches) {
  return stretches.map(([first, last]) => {
    const size = 2 ** Math.floor(Math.log2(last - first + 1));
    let weakest = planks[first];
    for (let i = first; i < first + 2 * size && i < planks.length; i++) weakest = Math.min(weakest, planks[i]);
    return weakest;
  });
}
`,
    },
  ],
  mistakes: [
    { title: 'Stopping one plank too early', text: 'Both ends belong to the stretch. The number of planks is `last - first + 1`, and this number also decides which row of the table fits.', wrong: 'Leaves out the last plank of the stretch', shows: { planks: [40, 30], stretches: [[0, 1]] } },
    { title: 'Laying the second piece behind the first', text: 'Two pieces of 4 side by side cover 8 planks, but the stretch may have only 5. The second piece has to end at `last`, so it begins at `last - size + 1`.', wrong: 'Lets the second piece begin right behind the first', shows: { planks: [50, 40, 60, 10], stretches: [[0, 2]] } },
    { title: 'Forgetting the right end', text: 'One piece covers the whole stretch only when its length is exactly 1, 2, 4, 8 and so on. Otherwise the planks at the right end were never looked at.', wrong: 'Takes only the piece at the left end', shows: { planks: [50, 40, 30], stretches: [[0, 2]] } },
    { title: 'Using the same trick for sums', text: 'Planks in the middle lie in both pieces. For the smallest number this does not matter, but a sum would count them twice. For sums keep running totals, or put pieces side by side.' },
    { title: 'Comparing just the ends', text: 'The two ends say nothing about what lies between them. A weak plank in the middle breaks all the same.', wrong: 'Looks only at the planks at both ends', shows: { planks: [50, 20, 60], stretches: [[0, 2]] } },
  ],
  questions: [
    { q: 'Why does the table use only the lengths 1, 2, 4, 8 …?', a: 'A table for every beginning and every end would answer each question with one look, but for 50,000 planks it has over a billion entries. With doubled lengths there are 16 rows, and two of their pieces are always enough.' },
    { q: 'What if a plank is replaced?', a: 'Then every entry whose piece holds this plank is out of date. With 50,000 planks that can be 50,000 entries. If numbers change between the questions, take a segment tree: a change costs log n steps there, and so does a question.' },
    { q: 'How do I get the place of the weakest plank, too?', a: 'Store places in the table instead of kilograms and compare the planks at these places. The rest stays as it is.' },
    { q: 'For which other questions does it work?', a: 'For all where looking twice does no harm: largest number, greatest common divisor, “and” and “or” of bits. For sums and products it does not work with overlapping pieces.' },
    { q: 'How do I find the right row without a loop?', a: 'The row is the number of digits of the length in base two, minus 1. Most languages have a quick function for that, such as `bit_length` in Python or `Math.clz32` in JavaScript, which counts the zeros at the front.' },
  ],
  related: ['smallest-value-in-a-range-with-changes', 'largest-value-in-every-window'],
}
