const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const isPrime = (n) => { if (n < 2) return false; for (let d = 2; d * d <= n; d++) if (n % d === 0) return false; return true }
const power = (a, e, p) => { let out = 1n, x = BigInt(a), m = BigInt(p); for (let k = BigInt(e); k > 0n; k /= 2n) { if (k % 2n) out = out * x % m; x = x * x % m } return Number(out % m) }
const most = (list) => list.reduce((a, b) => (b > a ? b : a), 0)
const tooMany = (n, k) => `Only ${n} ${n === 1 ? 'singer is' : 'singers are'} there, so ${k} cannot be chosen. The answer is 0.`

export default {
  rank: 392,
  title: 'Choose k of n, as a remainder',
  known: ['binomial coefficients', "Pascal's triangle", "Fermat's little theorem"],
  also: ['n choose k modulo a prime', 'nCr mod p', 'binomial coefficient modulo p', 'inverse factorials'],
  level: 'medium',
  tags: ['combinations', 'remainders', 'primes', 'maths'],
  topics: [],
  about: 'In how many ways can k of n things be chosen? Answer many such questions, each by its remainder by a prime.',

  task: [
    'A choir with `n` singers is asked to send `k` of them to a wedding. In how many ways can these be chosen? It only matters who goes, not in which order the names are called.',
    '`questions` holds many such pairs `[n, k]`. The numbers get far too long to be written down, so give each answer as the rest it leaves when it is divided by the prime number `p`. This `p` is larger than every `n`. Nobody goes in exactly one way, and if `k` is larger than `n` there is no way at all: 0.',
  ],
  call: {
    name: 'waysToChoose',
    takes: {
      questions: { type: 'int[][]', label: 'Questions, singers and places', min: 0, max: 100000, least: 1, upTo: 30000, most: 4 },
      p: { type: 'int', label: 'Prime number p', min: 2, max: 89999999, most: 17 },
    },
    gives: 'int[]',
    valid({ questions, p }) {
      if (questions.some((q) => q.length !== 2)) return 'Each question needs exactly two numbers: the singers n and the places k.'
      if (!isPrime(p)) return `${p} is not a prime number.`
      const top = most(questions.map((q) => q[0]))
      if (top >= p) return `p has to be larger than every n, and there is a question with ${top} singers.`
    },
  },
  examples: [
    { in: { questions: [[6, 3], [5, 1], [4, 6], [7, 4]], p: 11 }, out: [9, 5, 0, 2], why: 'There are 20 ways to choose 3 of 6, and 20 leaves 9. One of 5 can be chosen in 5 ways. 6 of 4 is not possible. 4 of 7 gives 35, which leaves 2.' },
    { in: { questions: [[10, 5]], p: 13 }, out: [5], why: 'There are 252 ways, and 252 is 19 times 13 and 5 more.' },
    { in: { questions: [[3, 0], [3, 3], [0, 0]], p: 5 }, out: [1, 1, 1], why: 'To send nobody or to send all is one way each, also when there is nobody at all.' },
  ],
  limits: [
    { is: 'n and k from 0 to 100,000', so: 'The triangle of all answers would have five billion places. A row of 100,000 products is quickly made.' },
    { is: '1 to 30,000 questions', so: 'Each one should need a few multiplications only. What they all share is worked out once, before the first.' },
    { is: 'p up to 89,999,999', so: 'Two rests multiply to at most 16 digits. That is exact in JavaScript, and in Java and C++ with 64 bits.' },
  ],
  hints: [
    'Call the names one after the other: 6 · 5 · 4 ways for three of six. In how many orders can the same three be called?',
    'The number of ways is `n! / (k! · (n - k)!)`. The products are easy to keep as rests. Why can the rests not be divided like this?',
    'Dividing by a number is the same as multiplying by its inverse, and for a prime p this is the number to the power of p - 2. How do you get by with a single power for all questions?',
  ],
  asks: {
    views: { answers: { type: 'grid', label: 'ways to choose k of n, and the rest by 11' } },
    *steps() {
      const rows = [], draw = (tone) => ({ vars: { p: 11 }, answers: { rows, top: ['n', 'k', 'ways', 'rest'], tone } })
      rows.push([6, 3, '', ''])
      yield { say: 'In how many ways can three of six singers go? Six can be called first, five second and four third: 6 · 5 · 4 = 120 rows of names.', ...draw({ now: [[0, 0], [0, 1]] }) }
      rows[0] = [6, 3, 120, '']
      yield { say: 'But the same three can be called in 6 orders. An order does not count, so 120 is not the number of ways.', ...draw({ bad: [[0, 2]] }) }
      rows[0] = [6, 3, 20, 9]
      yield { say: '120 / 6 = 20 ways are left. Divided by 11 they leave 9, and this rest is the first answer.', ...draw({ now: [[0, 2]], good: [[0, 3]] }) }
      rows.push([5, 1, 5, 5], [4, 6, 0, 0])
      yield { say: 'One of five: 5 ways. Six of four is not possible, so that is 0 ways.', ...draw({ good: [[0, 3], [1, 3], [2, 3]] }) }
      rows.push([7, 4, 35, 2])
      yield { say: 'Four of seven are 35 ways, three times 11 and 2 more. The answer is the list of the rests: 9, 5, 0, 2.', ...draw({ good: [[0, 3], [1, 3], [2, 3], [3, 3]] }) }
    },
  },
  cases: [
    { name: 'Nobody there, one to go', in: { questions: [[0, 0], [0, 1]], p: 2 } },
    { name: 'The smallest prime', in: { questions: [[1, 0], [1, 1], [1, 2]], p: 2 } },
    { name: 'One less than p', in: { questions: [[12, 6], [12, 1], [12, 11]], p: 13 } },
    { name: 'The same question twice', in: { questions: [[8, 3], [2, 1], [8, 3], [8, 5]], p: 11 } },
    { name: 'An answer of 18 digits', in: { questions: [[60, 30], [59, 28]], p: 97 } },
    { name: 'An answer of 30 digits', in: { questions: [[100, 50], [99, 49], [100, 3]], p: 1009 } },
    { name: 'A large prime', in: { questions: [[90, 40], [75, 37], [33, 16]], p: 89999999 } },
    { name: 'All of one row', in: { questions: range(0, 18).map((k) => [16, k]), p: 17 } },
  ],
  large: [1000, 100000],
  random(r, n) {
    if (!n) { const p = r.pick([5, 7, 11, 13, 17]); return { questions: r.list(r.int(1, 4), () => [r.int(0, p - 1), r.int(0, p - 1)]), p } }
    const questions = r.list(Math.min(n, 30000), () => { const a = r.int(0, n); return [a, r.chance(0.05) ? r.int(0, n) : r.int(0, a)] })
    return { questions, p: r.pick([89999999, 1000003, 7654337].filter(isPrime)) }
  },
  worst: (n) => ({ questions: range(0, Math.min(n, 30000)).map((i) => [n - (i % 7), Math.floor(n / 2) - (i % 11)]).map(([a, k]) => [Math.max(a, 0), Math.max(k, 0)]), p: 89999999 }),

  approaches: [
    {
      id: 'the-triangle',
      name: 'Fill the triangle row by row',
      time: 'O(n² + q)', space: 'O(n + q)',
      cost: 'n is the largest choir, q the number of questions. Every place of the triangle up to row n is one addition, and only one row is kept.',
      idea: [
        'Pick one singer, say the youngest. Either she stays at home, then all `k` come from the other `n - 1`. Or she goes, then `k - 1` more come from the others. So each number is the sum of two numbers in the row before: the one straight above and the one to the left of it.',
        'Begin with row 0, which holds a single 1, and make one row after the other. In each row answer the questions that ask for this `n`.',
      ],
      right: 'Every choice either has the youngest singer in it or not, and never both. So the two numbers together count each choice exactly once. Only additions happen here, and for those the rests may be used at every step.',
      use: 'When n is at most a few thousand, or when p is not a prime number: nothing is ever divided.',
      views: { triangle: { type: 'grid', label: 'row n, column k: ways as a rest by p' } },
      *steps({ questions, p }) {
        const last = most(questions.map((q) => q[0])), rows = [], good = [], answers = questions.map(() => 0)
        const draw = (tone) => ({ triangle: { rows, left: range(0, rows.length), top: range(0, last + 1), tone: { good, ...tone } } })
        let row = [1]
        for (let n = 0; n <= last; n++) {
          if (n) row = range(0, n + 1).map((k) => ((row[k] ?? 0) + (row[k - 1] ?? 0)) % p)
          rows.push(row)
          const here = questions.map(([a, k], i) => [a, k, i]).filter(([a]) => a === n), k = Math.ceil(n / 2)
          yield { at: n ? 'row' : 'first', say: n ? `Row ${n}: each number is the one above plus its left neighbour${n > 1 ? `, such as ${rows[n - 1][k - 1]} + ${rows[n - 1][k] ?? 0} = ${rows[n - 1][k - 1] + (rows[n - 1][k] ?? 0)}${rows[n - 1][k - 1] + (rows[n - 1][k] ?? 0) >= p ? `, rest ${row[k]}` : ''}` : ''}.` : 'Row 0: from no singers one can only choose nobody, and that is 1 way.', vars: { n }, ...draw(n > 1 ? { pair: [[n - 1, k - 1], ...(k < n ? [[n - 1, k]] : [])], now: [[n, k]] } : { now: [[n, 0]] }) }
          for (const [, ask, i] of here) {
            answers[i] = ask <= n ? row[ask] : 0
            if (ask <= n) good.push([n, ask])
            yield { at: 'answer', say: ask <= n ? `A question asks for ${ask} of ${n}. In row ${n}, column ${ask} stands ${row[ask]}.` : `A question asks for ${ask} of ${n}. The row ends before column ${ask}, so there is no way: 0.`, vars: { n, k: ask, answer: answers[i] }, ...draw({}) }
          }
        }
        yield { at: 'end', say: `Row ${last} was the last one that is asked for. The answers in the order of the questions: ${answers.join(', ')}.`, vars: {}, ...draw({}) }
        return answers
      },
      code: {
        python: `
def ways_to_choose(questions, p):
    last = max(n for n, k in questions)
    waiting = [[] for _ in range(last + 1)]
    for i, (n, k) in enumerate(questions):
        waiting[n].append(i)
    answers = [0] * len(questions)
    row = [1]                          #@ first
    for n in range(last + 1):
        if n > 0:
            row.append(0)
            for k in range(n, 0, -1):
                row[k] = (row[k] + row[k - 1]) % p   #@ row
        for i in waiting[n]:
            k = questions[i][1]
            answers[i] = row[k] if k <= n else 0     #@ answer
    return answers                     #@ end
`,
        js: `
function waysToChoose(questions, p) {
  let last = 0;
  for (const [n] of questions) last = Math.max(last, n);
  const waiting = Array.from({ length: last + 1 }, () => []);
  questions.forEach(([n], i) => waiting[n].push(i));
  const answers = new Array(questions.length).fill(0);
  const row = [1];                     //@ first
  for (let n = 0; n <= last; n++) {
    if (n > 0) row.push(0);
    for (let k = n; k > 0; k--) {
      row[k] = (row[k] + row[k - 1]) % p;   //@ row
    }
    for (const i of waiting[n]) {
      const k = questions[i][1];
      answers[i] = k <= n ? row[k] : 0;     //@ answer
    }
  }
  return answers;                      //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] waysToChoose(int[][] questions, int p) {
    int last = 0;
    for (int[] q : questions) last = Math.max(last, q[0]);
    List<List<Integer>> waiting = new ArrayList<>();
    for (int n = 0; n <= last; n++) waiting.add(new ArrayList<>());
    for (int i = 0; i < questions.length; i++) waiting.get(questions[i][0]).add(i);
    int[] answers = new int[questions.length];
    int[] row = new int[last + 1];
    row[0] = 1;                        //@ first
    for (int n = 0; n <= last; n++) {
      for (int k = n; k > 0; k--) {
        row[k] = (row[k] + row[k - 1]) % p;   //@ row
      }
      for (int i : waiting.get(n)) {
        int k = questions[i][1];
        answers[i] = k <= n ? row[k] : 0;     //@ answer
      }
    }
    return answers;                    //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> waysToChoose(const vector<vector<int>>& questions, int p) {
  int last = 0;
  for (const auto& q : questions) last = max(last, q[0]);
  vector<vector<int>> waiting(last + 1);
  for (size_t i = 0; i < questions.size(); i++) waiting[questions[i][0]].push_back(i);
  vector<int> answers(questions.size());
  vector<int> row(last + 1);
  row[0] = 1;                          //@ first
  for (int n = 0; n <= last; n++) {
    for (int k = n; k > 0; k--) {
      row[k] = (row[k] + row[k - 1]) % p;   //@ row
    }
    for (int i : waiting[n]) {
      int k = questions[i][1];
      answers[i] = k <= n ? row[k] : 0;     //@ answer
    }
  }
  return answers;                      //@ end
}
`,
      },
    },
    {
      id: 'products-and-one-inverse-each',
      name: 'Prepare the products, one inverse per question',
      time: 'O(n + q · log p)', space: 'O(n)',
      cost: 'The products up to n are made once. Then each question takes one power with the exponent p - 2, which is about 27 rounds of squaring.',
      idea: [
        'Let `product[i]` be 1 · 2 · … · i, kept as a rest. The number of ways is `product[n]` divided by `product[k]` and by `product[n - k]`.',
        'Rests cannot be divided like ordinary numbers. Instead multiply by the inverse, the number that gives the rest 1 together with the divisor. For a prime `p` this is the divisor to the power of `p - 2`.',
      ],
      right: '`product[n]` counts all orders of the choir. Cut each order after the first `k` names: the same choice appears once for each order of the `k` and each order of the others, so `product[k] · product[n - k]` times. The divisor is made of factors below `p`, and `p` is prime, so they share no factor and the inverse exists. Multiplying by it undoes the multiplication, and that is what dividing means.',
      use: 'When only a few questions come, or when they come one by one and the largest `n` is not known before.',
      views: { products: { type: 'row', label: 'product of 1 to i, as a rest by p' }, sum: { type: 'grid', label: 'the question that is worked on' } },
      *steps({ questions, p }) {
        const last = most(questions.map((q) => q[0])), product = [1], top = ['above', 'below', 'inverse', 'ways'], answers = []
        const none = { rows: [['', '', '', '']], top }
        yield { at: 'start', say: `Every answer is one product 1 · 2 · 3 … divided by two others. So note all these products first, as rests by ${p}. Place 0 holds a 1.`, vars: { p }, products: { cells: product, tone: { now: [0] } }, sum: none }
        for (let i = 1; i <= last; i++) {
          const full = product[i - 1] * i
          product.push(full % p)
          yield { at: 'product', say: `Place ${i}: ${product[i - 1]} · ${i} = ${full}${full >= p ? `, and that leaves ${full % p}` : ''}.`, vars: { i, p }, products: { cells: product, tone: { pair: [i - 1], now: [i] } } }
        }
        for (const [n, k] of questions) {
          if (k > n) {
            answers.push(0)
            yield { at: 'none', say: tooMany(n, k), vars: { n, k, answer: 0 }, products: { cells: product, tone: {} }, sum: { rows: [['', '', '', 0]], top, tone: { good: [[0, 3]] } } }
            continue
          }
          const below = product[k] * product[n - k] % p, back = power(below, p - 2, p), ways = product[n] * back % p
          const places = { cells: product, tone: { now: [n], pair: [...new Set([k, n - k])].filter((x) => x !== n) } }
          yield { at: 'below', say: `${k} of ${n}: above stands place ${n}, a ${product[n]}. Below stand places ${k} and ${n - k}: ${product[k]} · ${product[n - k]} leaves ${below}.`, vars: { n, k, below }, products: places, sum: { rows: [[product[n], below, '', '']], top, tone: { now: [[0, 0], [0, 1]] } } }
          answers.push(ways)
          yield { at: 'answer', say: `The inverse of ${below} is ${back}, since ${below} · ${back} = ${below * back} leaves 1. So take ${product[n]} · ${back} = ${product[n] * back}, rest ${ways}.`, vars: { n, k, answer: ways }, products: places, sum: { rows: [[product[n], below, back, ways]], top, tone: { now: [[0, 2]], good: [[0, 3]] } } }
        }
        yield { at: 'end', say: `All questions are answered: ${answers.join(', ')}.`, vars: {}, products: { cells: product, tone: {} } }
        return answers
      },
      code: {
        python: `
def ways_to_choose(questions, p):
    product = [1]                      #@ start
    for i in range(1, max(n for n, k in questions) + 1):
        product.append(product[-1] * i % p)          #@ product
    answers = []
    for n, k in questions:
        if k > n:
            answers.append(0)          #@ none
            continue
        below = product[k] * product[n - k] % p      #@ below
        answers.append(product[n] * pow(below, p - 2, p) % p)   #@ answer
    return answers                     #@ end
`,
        js: `
function power(base, exponent, p) {
  let result = 1;
  while (exponent > 0) {
    if (exponent % 2 === 1) result = result * base % p;
    base = base * base % p;
    exponent = Math.floor(exponent / 2);
  }
  return result;
}

function waysToChoose(questions, p) {
  let last = 0;
  for (const [n] of questions) last = Math.max(last, n);
  const product = [1];                 //@ start
  for (let i = 1; i <= last; i++) {
    product.push(product[i - 1] * i % p);            //@ product
  }
  return questions.map(([n, k]) => {
    if (k > n) return 0;               //@ none
    const below = product[k] * product[n - k] % p;   //@ below
    return product[n] * power(below, p - 2, p) % p;  //@ answer end
  });
}
`,
        java: `
class Solution {
  static long power(long base, long exponent, long p) {
    long result = 1;
    while (exponent > 0) {
      if (exponent % 2 == 1) result = result * base % p;
      base = base * base % p;
      exponent /= 2;
    }
    return result;
  }

  static int[] waysToChoose(int[][] questions, int p) {
    int last = 0;
    for (int[] q : questions) last = Math.max(last, q[0]);
    long[] product = new long[last + 1];
    product[0] = 1;                    //@ start
    for (int i = 1; i <= last; i++) {
      product[i] = product[i - 1] * i % p;           //@ product
    }
    int[] answers = new int[questions.length];
    for (int i = 0; i < questions.length; i++) {
      int n = questions[i][0], k = questions[i][1];
      if (k > n) continue;             //@ none
      long below = product[k] * product[n - k] % p;  //@ below
      answers[i] = (int) (product[n] * power(below, p - 2, p) % p);   //@ answer
    }
    return answers;                    //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

long long power(long long base, long long exponent, long long p) {
  long long result = 1;
  while (exponent > 0) {
    if (exponent % 2 == 1) result = result * base % p;
    base = base * base % p;
    exponent /= 2;
  }
  return result;
}

vector<int> waysToChoose(const vector<vector<int>>& questions, int p) {
  int last = 0;
  for (const auto& q : questions) last = max(last, q[0]);
  vector<long long> product(last + 1, 1);            //@ start
  for (int i = 1; i <= last; i++) {
    product[i] = product[i - 1] * i % p;             //@ product
  }
  vector<int> answers;
  for (const auto& q : questions) {
    int n = q[0], k = q[1];
    if (k > n) {
      answers.push_back(0);            //@ none
      continue;
    }
    long long below = product[k] * product[n - k] % p;       //@ below
    answers.push_back(product[n] * power(below, p - 2, p) % p);   //@ answer
  }
  return answers;                      //@ end
}
`,
      },
    },
    {
      id: 'products-and-all-inverses',
      name: 'Prepare the products and all their inverses',
      time: 'O(n + q + log p)', space: 'O(n)',
      cost: 'Two walks over the numbers up to n and a single power. After that every question is answered with two multiplications.',
      idea: [
        'Every question needs inverses of products only. So prepare those too, in a second list `undo`: `undo[i]` is the inverse of `product[i]`.',
        'Work out just the last one with a power. Then go backwards: the inverse of 1 · 2 · … · (i - 1) is the inverse of 1 · 2 · … · i, times `i`. The `i` cancels out one factor of the divisor.',
        'The answer to a question is `product[n] · undo[k] · undo[n - k]`.',
      ],
      right: '`undo[i] · product[i]` leaves the rest 1, and `product[i]` is `i · product[i - 1]`. So `undo[i] · i`, times `product[i - 1]`, leaves 1 as well. This is exactly what the inverse of `product[i - 1]` has to do. From the last place on all others are right, one after the other.',
      use: 'The usual way whenever choices are counted by their remainder. The two lists are made once and serve for any number of questions.',
      views: { products: { type: 'row', label: 'product of 1 to i, as a rest by p' }, undo: { type: 'row', label: 'undo: the inverse of each product' } },
      *steps({ questions, p }) {
        const last = most(questions.map((q) => q[0])), product = [1], undo = range(0, last + 1).map(() => ''), answers = []
        const draw = (one, two) => ({ products: { cells: product, tone: one }, undo: { cells: undo, tone: two } })
        for (let i = 1; i <= last; i++) product.push(product[i - 1] * i % p)
        yield { at: 'product', say: last ? `First the products as rests by ${p}, each from the one before: ${product[last - 1]} · ${last} leaves ${product[last]} at place ${last}.` : 'The only product needed is the empty one, a 1.', vars: { last, p }, ...draw({ now: [last] }, {}) }
        undo[last] = power(product[last], p - 2, p)
        yield { at: 'power', say: `Only the last inverse needs a power. For ${product[last]} it is ${undo[last]}, because ${product[last]} · ${undo[last]} = ${product[last] * undo[last]} leaves 1.`, vars: { last, p }, ...draw({ pair: [last] }, { now: [last] }) }
        for (let i = last; i > 0; i--) {
          undo[i - 1] = undo[i] * i % p
          yield { at: 'back', say: `Place ${i - 1}: ${undo[i]} · ${i} = ${undo[i] * i}, rest ${undo[i - 1]}. The factor ${i} is taken out of the divisor.`, vars: { i, p }, ...draw({ pair: [i - 1] }, { pair: [i], now: [i - 1] }) }
        }
        for (const [n, k] of questions) {
          if (k > n) {
            answers.push(0)
            yield { at: 'none', say: tooMany(n, k), vars: { n, k, answer: 0 }, ...draw({}, {}) }
            continue
          }
          const full = product[n] * undo[k] * undo[n - k]
          answers.push(full % p)
          yield { at: 'answer', say: `${k} of ${n}: product ${n} times undo ${k} times undo ${n - k}. ${product[n]} · ${undo[k]} · ${undo[n - k]} = ${full}, rest ${full % p}.`, vars: { n, k, answer: full % p }, ...draw({ now: [n] }, { now: [...new Set([k, n - k])] }) }
        }
        yield { at: 'end', say: `All questions are answered: ${answers.join(', ')}.`, vars: {}, ...draw({}, {}) }
        return answers
      },
      code: {
        python: `
def ways_to_choose(questions, p):
    last = max(n for n, k in questions)
    product = [1] * (last + 1)
    for i in range(1, last + 1):
        product[i] = product[i - 1] * i % p          #@ product
    undo = [1] * (last + 1)
    undo[last] = pow(product[last], p - 2, p)        #@ power
    for i in range(last, 0, -1):
        undo[i - 1] = undo[i] * i % p                #@ back
    answers = []
    for n, k in questions:
        if k > n:
            answers.append(0)          #@ none
        else:
            answers.append(product[n] * undo[k] % p * undo[n - k] % p)   #@ answer
    return answers                     #@ end
`,
        js: `
function power(base, exponent, p) {
  let result = 1;
  while (exponent > 0) {
    if (exponent % 2 === 1) result = result * base % p;
    base = base * base % p;
    exponent = Math.floor(exponent / 2);
  }
  return result;
}

function waysToChoose(questions, p) {
  let last = 0;
  for (const [n] of questions) last = Math.max(last, n);
  const product = new Array(last + 1).fill(1);
  for (let i = 1; i <= last; i++) {
    product[i] = product[i - 1] * i % p;             //@ product
  }
  const undo = new Array(last + 1).fill(1);
  undo[last] = power(product[last], p - 2, p);       //@ power
  for (let i = last; i > 0; i--) {
    undo[i - 1] = undo[i] * i % p;                   //@ back
  }
  return questions.map(([n, k]) => {
    if (k > n) return 0;               //@ none
    return product[n] * undo[k] % p * undo[n - k] % p;   //@ answer end
  });
}
`,
        java: `
class Solution {
  static long power(long base, long exponent, long p) {
    long result = 1;
    while (exponent > 0) {
      if (exponent % 2 == 1) result = result * base % p;
      base = base * base % p;
      exponent /= 2;
    }
    return result;
  }

  static int[] waysToChoose(int[][] questions, int p) {
    int last = 0;
    for (int[] q : questions) last = Math.max(last, q[0]);
    long[] product = new long[last + 1], undo = new long[last + 1];
    product[0] = 1;
    for (int i = 1; i <= last; i++) {
      product[i] = product[i - 1] * i % p;           //@ product
    }
    undo[last] = power(product[last], p - 2, p);     //@ power
    for (int i = last; i > 0; i--) {
      undo[i - 1] = undo[i] * i % p;                 //@ back
    }
    int[] answers = new int[questions.length];
    for (int i = 0; i < questions.length; i++) {
      int n = questions[i][0], k = questions[i][1];
      if (k > n) continue;             //@ none
      answers[i] = (int) (product[n] * undo[k] % p * undo[n - k] % p);   //@ answer
    }
    return answers;                    //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

long long power(long long base, long long exponent, long long p) {
  long long result = 1;
  while (exponent > 0) {
    if (exponent % 2 == 1) result = result * base % p;
    base = base * base % p;
    exponent /= 2;
  }
  return result;
}

vector<int> waysToChoose(const vector<vector<int>>& questions, int p) {
  int last = 0;
  for (const auto& q : questions) last = max(last, q[0]);
  vector<long long> product(last + 1, 1), undo(last + 1, 1);
  for (int i = 1; i <= last; i++) {
    product[i] = product[i - 1] * i % p;             //@ product
  }
  undo[last] = power(product[last], p - 2, p);       //@ power
  for (int i = last; i > 0; i--) {
    undo[i - 1] = undo[i] * i % p;                   //@ back
  }
  vector<int> answers;
  for (const auto& q : questions) {
    int n = q[0], k = q[1];
    if (k > n) answers.push_back(0);   //@ none
    else answers.push_back(product[n] * undo[k] % p * undo[n - k] % p);   //@ answer
  }
  return answers;                      //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Divides the rests as if they were the numbers themselves',
      js: `
function waysToChoose(questions, p) {
  const product = (n) => { let out = 1; for (let i = 2; i <= n; i++) out = out * i % p; return out; };
  return questions.map(([n, k]) => (k > n ? 0 : Math.floor(product(n) / (product(k) * product(n - k) % p)) % p));
}
`,
    },
    {
      name: 'Counts every order of the chosen ones',
      js: `
function waysToChoose(questions, p) {
  return questions.map(([n, k]) => {
    if (k > n) return 0;
    let out = 1;
    for (let i = 0; i < k; i++) out = out * (n - i) % p;
    return out;
  });
}
`,
    },
    {
      name: 'Works out the full number and takes the rest at the end',
      js: `
function waysToChoose(questions, p) {
  return questions.map(([n, k]) => {
    if (k > n) return 0;
    let ways = 1;
    for (let i = 1; i <= k; i++) ways = ways * (n - k + i) / i;
    return Math.round(ways) % p || 0;
  });
}
`,
    },
    {
      name: 'Gives 1 when more are asked for than there are',
      js: `
function waysToChoose(questions, p) {
  const pick = (n, k) => {
    if (k === 0 || k >= n) return 1;
    let row = [1];
    for (let i = 1; i <= n; i++) row = Array.from({ length: i + 1 }, (_, j) => ((row[j] ?? 0) + (row[j - 1] ?? 0)) % p);
    return row[k];
  };
  return questions.map(([n, k]) => pick(n, k));
}
`,
    },
  ],
  mistakes: [
    { title: 'Dividing the rests', text: 'By 11, the product of 1 to 6 leaves 5, and 3! · 3! leaves 3. But 5 / 3 is no whole number, and rounded down it is 1 and not 9. The full numbers can be divided, their rests cannot. Multiply by the inverse.', wrong: 'Divides the rests as if they were the numbers themselves', shows: { questions: [[6, 3]], p: 11 } },
    { title: 'Counting the order too', text: '6 · 5 · 4 counts Ada, Ben, Cleo and Cleo, Ben, Ada as two choices. For the wedding they are the same three. Divide by 3 · 2 · 1, the number of their orders.', wrong: 'Counts every order of the chosen ones', shows: { questions: [[5, 2]], p: 7 } },
    { title: 'Taking the rest only at the end', text: 'With 60 singers and 30 places the number of ways has 18 digits already, more than a decimal number keeps. With 100,000 singers it has 30,000 digits. Take the rest after every multiplication.' },
    { title: 'Forgetting that k can be larger than n', text: '`n - k` is then below 0, and there is no such place in the list. JavaScript goes on without a word, Python counts from the end of the list. Ask for this case first.', wrong: 'Gives 1 when more are asked for than there are', shows: { questions: [[4, 6]], p: 11 } },
    { title: 'Using this with a small p', text: 'If `n` reaches `p`, the product has the factor `p`, so its rest is 0 and it has no inverse. The task rules this out. Without that promise use the triangle, or split n and k into digits in base p.' },
  ],
  questions: [
    { q: 'Why is the inverse the number to the power of p - 2?', a: 'Multiplying 1, 2, …, p - 1 by a number a only changes their order when p is prime. So p - 1 factors a change nothing in the product of all, which means that together they leave the rest 1. One factor less is therefore the number that turns a into 1.' },
    { q: 'What if n is as large as p or larger?', a: 'Write n and k in base p, choose digit by digit and multiply the results. This is known as the theorem of Lucas. It works for every prime p, and the products only have to be prepared up to p - 1.' },
    { q: 'What if p is not a prime number?', a: 'Then some numbers have no inverse. The triangle still works because it only adds. For large n split the number of ways into its prime factors, and multiply these.' },
    { q: 'Do I have to prepare the list for each question again?', a: 'No, that is the point of it. Find the largest n once and make both lists up to there. They also hold everything for smaller choirs.' },
    { q: 'Why are the numbers for k and for n - k the same?', a: 'Whoever chooses 4 of 7 singers to go also chooses the 3 who stay at home. So there are as many ways for the one as for the other, and the triangle is the same from the left and from the right.' },
  ],
  related: ['power-by-halving', 'greatest-common-divisor'],
}
