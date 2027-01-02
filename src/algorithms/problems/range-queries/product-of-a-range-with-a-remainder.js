const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const mul = (a, b, p) => (((a * (b >> 15)) % p) * 32768 + a * (b & 32767)) % p
const isPrime = (p) => { if (p < 2) return false; for (let d = 2; d * d <= p; d++) if (p % d === 0) return false; return true }
const power = (x, k, p) => { let out = 1; for (; k > 0; k = Math.floor(k / 2)) { if (k % 2) out = mul(out, x, p); x = mul(x, x, p) } return out }
const run = (cards, p, a, b) => cards.slice(a, b + 1).reduce((x, c) => mul(x, c % p, p), 1)
const span = (a, b) => (a === b ? `card ${a}` : `cards ${a} to ${b}`)
const into = (a, b, p) => `${a} · ${b} = ${a * b}${a * b < p ? '' : `, so ${(a * b) % p}`}`
// The tree in two lines of n places each, so the second line has the cards
const lines = (tree, tone = {}) => {
  const n = tree.length / 2, cell = (i) => [i < n ? 1 : 3, i % n]
  return { rows: [range(0, n), tree.slice(0, n), range(n, 2 * n), tree.slice(n)], left: ['place', 'field', 'place', 'field'], tone: { gone: range(0, n).flatMap((c) => [[0, c], [2, c]]), ...Object.fromEntries(Object.entries(tone).map(([t, list]) => [t, list.map(cell)])) } }
}
const CARDS = { type: 'row', label: 'the cards' }
// The ring is only drawn when it is small
const ring = (p, tone = {}) => (p <= 13 ? { cells: range(0, p), tone } : { cells: [] })

export default {
  rank: 28013,
  title: 'The product of a range, as a remainder',
  known: ['segment tree', 'modular inverse', 'prefix products'],
  also: ['range product modulo prime', 'product queries mod p', 'prefix products with zeros'],
  level: 'medium',
  sections: ['number-theory'],
  parts: { 'range-queries': 'basics' },
  tags: ['segment tree', 'prefix sums', 'remainders'],
  topics: ['segment-trees', 'arrays'],
  about: 'A robot jumps round a ring, and each card multiplies the number of its field. Say where it stands after the cards first to last.',

  task: [
    'A toy robot stands on a ring of `p` fields, numbered from 0 to p − 1. `p` is a prime number. A card with the number c sends it from field x to field x · c. It counts round the ring, and behind field p − 1 comes field 0 again. So it ends on the remainder of x · c divided by p.',
    'The cards lie in a row. `cards[i]` is the number on the card at place `i`, and the first place is 0. For each entry `[first, last]` of `questions` the robot begins on field 1 and follows the cards `first` to `last`, both included. Return the fields on which it ends, one for each question, in the same order.',
  ],
  call: {
    name: 'endFields',
    takes: {
      p: { type: 'int', label: 'Fields of the ring, a prime', min: 2, max: 1000000007 },
      cards: { type: 'int[]', label: 'Number on each card', min: 0, max: 1000000000, least: 1, upTo: 100000, most: 8 },
      questions: { type: 'int[][]', label: 'First and last card', min: 0, max: 99999, least: 1, upTo: 100000, most: 5 },
    },
    gives: 'int[]',
    valid({ p, cards, questions }) {
      if (!isPrime(p)) return `${p} is not a prime number.`
      for (const q of questions) {
        if (q.length !== 2) return 'Each question has two numbers: the first and the last card.'
        if (q[0] > q[1]) return 'The first card may not come after the last one.'
        if (q[1] >= cards.length) return `The last card has the place ${cards.length - 1}.`
      }
      return undefined
    },
  },
  examples: [
    { in: { p: 7, cards: [3, 5, 2, 14, 4, 6], questions: [[0, 2], [1, 4], [4, 5], [2, 2]] }, out: [2, 0, 3, 2], why: 'Cards 0 to 2: from 1 to 3, then 15 is field 1, then 2. Card 3 has a 14, and 14 steps of any size end on field 0. Cards 4 and 5: 4 · 6 = 24, and 24 = 3 · 7 + 3.' },
    { in: { p: 9973, cards: [9999, 8000, 1234], questions: [[0, 1], [2, 2], [0, 2]] }, out: [8540, 1234, 6872], why: 'A card with 9999 does the same as one with 26, because 9999 is one round and 26 more. 26 · 8000 = 208,000, and that is 20 rounds and 8540.' },
    { in: { p: 2, cards: [3, 4, 5], questions: [[0, 0], [0, 2], [2, 2]] }, out: [1, 0, 1], why: 'With two fields only one thing counts: whether there is an even number among the cards.' },
  ],
  limits: [
    { is: '1 to 100,000 cards', so: 'A product of all of them would have hundreds of thousands of digits. Only the remainder may be carried along.', met: ({ cards }) => cards.length === 100000 },
    { is: '1 to 100,000 questions', so: 'Following every card for each question takes up to 10 billion multiplications.', met: ({ questions }) => questions.length === 100000 },
    { is: 'p is a prime number from 2 to 1,000,000,007', so: 'Two fields multiplied have up to 19 digits. That is too much for 32 bits, and in JavaScript also for a plain number.', met: ({ p }) => p === 1000000007 },
    { is: 'Numbers from 0 to 1,000,000,000 on the cards', so: 'A card may have 0 or a multiple of p on it. Both lead to field 0, and from there no card leads away.' },
  ],
  hints: [
    'For sums you would subtract two totals. What would you have to do with two products, and when does that fail?',
    'Put the cards together in pairs, the pairs in fours, and so on. How many of these parts do you need for one question?',
    'Dividing by x is multiplying by the number that gives 1 together with x. On a ring with p fields, every x except 0 has one. So treat cards that lead to 0 on their own.',
  ],
  asks: {
    views: { ring: { type: 'row', label: 'fields of the ring' }, cards: CARDS },
    *steps({ p, cards }) {
      const draw = (say, field, cardTone = {}, tone = 'now') => ({ say, ring: ring(p, { [tone]: [field] }), cards: { cells: cards, tone: cardTone } })
      yield draw('A ring with seven fields, and the robot begins on field 1. Below are six cards.', 1)
      yield draw('Card 0 has a 3: from field 1 to 1 · 3 = 3.', 3, { now: [0] })
      yield draw('Card 1 has a 5: 3 · 5 = 15. That is twice round the ring and one more, so field 1.', 1, { now: [1], gone: [0] })
      yield draw('Card 2 has a 2: 1 · 2 = 2. For the cards 0 to 2 the answer is 2.', 2, { good: [0, 1, 2] }, 'good')
      yield draw('Card 3 has a 14. From field 5, for example, 5 · 14 = 70, and that is ten times round: field 0. It ends there from every field.', 0, { bad: [3] }, 'bad')
      yield draw('Each question begins on field 1 again. Cards 4 and 5: 4 · 6 = 24, so field 3.', 3, { good: [4, 5] }, 'good')
    },
  },
  hidden: [
    { name: 'One card, and it leads to 0', in: { p: 13, cards: [26], questions: [[0, 0]] }, breaks: 'Returning field 1 because the 26 is not a 0. It is twice round the ring of 13 fields.', catches: ['Leaves out the last card'] },
    { name: 'A zero between other cards', in: { p: 5, cards: [2, 0, 3, 4], questions: [[0, 0], [1, 1], [2, 3], [0, 3], [3, 3]] }, breaks: 'Dividing by a product that is 0. Behind the zero everything stays 0 then.', catches: ['Divides although there is a 0', 'Divides the two remainders'] },
    { name: 'A multiple between other cards', in: { p: 5, cards: [2, 10, 3, 4], questions: [[0, 0], [1, 1], [2, 3], [0, 3], [3, 3]] }, breaks: 'The same with a 10. For a ring of five fields it is a 0 as well.', catches: ['Only takes a 0 for a 0', 'Divides although there is a 0'] },
    { name: 'Two zeros and a gap', in: { p: 11, cards: [0, 7, 22, 9, 10], questions: [[1, 1], [0, 2], [3, 4], [1, 3], [2, 4]] }, breaks: 'Remembering only where the last zero was, or only the first one.', catches: ['Divides although there is a 0'] },
    { name: 'Just one field back each time', in: { p: 3, cards: [2, 2, 2, 2, 2], questions: [[0, 4], [0, 3], [1, 4], [4, 4], [2, 2]] }, breaks: 'Leaving out one end. With one card more or less the field is another one.', catches: ['Leaves out the last card'] },
    { name: 'The largest numbers', in: { p: 1000000007, cards: [999999999, 999999998, 1000000000, 999999999], questions: [[0, 3], [0, 2], [1, 3], [3, 3]] }, breaks: 'Products beyond 32 bits, and in JavaScript beyond 53 bits.', catches: ['Multiplies with 32 bits', 'Multiplies as plain numbers'] },
    { name: 'A thousand cards, by chance', size: 1000, make: (r, n) => ({ p: 1000000007, cards: r.ints(n, 0, 1000000000), questions: r.list(n, () => { const a = r.int(0, n - 1); return [a, r.int(a, n - 1)] }) }), breaks: 'Anything that is only right for small rings.', catches: ['Multiplies with 32 bits', 'Multiplies as plain numbers', 'Divides the two remainders'] },
    { name: 'Largest size, nearly all cards', size: 100000, make: (r, n) => ({ p: 1000000007, cards: r.ints(n, 2, 1000000000), questions: r.list(n, () => [r.int(0, Math.floor(n / 9)), n - 1 - r.int(0, Math.floor(n / 9))]) }), breaks: 'Following all cards for each question, almost 9 billion in all.', catches: ['card-after-card', 'Multiplies as plain numbers'] },
    { name: 'Largest size, back and forth', size: 100000, make: (r, n) => ({ p: 999999937, cards: Array(n).fill(999999936), questions: r.list(n, () => [r.int(0, Math.floor(n / 9)), n - 1 - r.int(0, Math.floor(n / 9))]) }), want: ({ p, questions }) => questions.map(([a, b]) => ((b - a) % 2 ? 1 : p - 1)), breaks: 'Following all cards again. The robot only jumps between field 1 and the last field.', catches: ['card-after-card', 'Leaves out the last card'] },
    { name: 'Largest size, zeros here and there', size: 100000, make: (r, n) => ({ p: 97, cards: r.list(n, (i) => (i % 150 === 75 ? 97 * r.int(0, 10) : r.int(1, 96))), questions: r.list(n, () => { const a = r.int(0, n - 1); return [a, Math.min(n - 1, a + r.int(0, 200))] }) }), breaks: 'Dividing by 0 after the first multiple of p. More than half of the questions have one in their range.', catches: ['Divides although there is a 0', 'Only takes a 0 for a 0'] },
  ],
  random: (r, n) => {
    const small = n === undefined, count = n ?? r.int(1, 8), p = r.pick(small ? [2, 3, 5, 7, 11, 13] : [1009, 1000003, 1000000007])
    return { p, cards: r.ints(count, 0, small ? 15 : 1000000000), questions: r.list(n ?? r.int(1, 5), () => { const a = r.int(0, count - 1), b = r.int(0, count - 1); return [Math.min(a, b), Math.max(a, b)] }) }
  },
  worst: (n) => ({ p: 1000000007, cards: Array(n).fill(3), questions: Array.from({ length: n }, () => [0, n - 1]) }),

  approaches: [
    {
      id: 'card-after-card',
      name: 'Follow the cards, one after the other',
      time: 'O(n · q)', space: 'O(1)',
      cost: 'For q questions. 100,000 cards and as many questions are 10 billion multiplications, each with a division for the remainder.',
      idea: [
        'For each question start on field 1, go through the cards from `first` to `last`, and multiply.',
        'Take the remainder after every card, not at the end. Then the number never gets larger than the square of p.',
      ],
      right: 'The remainder of a product does not change if you replace a factor by its own remainder. So it makes no difference whether you take it after each card or once at the end.',
      use: 'For a few questions. It works for every p, prime or not.',
      views: { ring: { type: 'row', label: 'fields of the ring' }, cards: CARDS },
      *steps({ p, cards, questions }) {
        const out = []
        for (const [first, last] of questions) {
          let field = 1
          for (let i = first; i <= last; i++) {
            const before = field
            field = mul(field, cards[i] % p, p)
            yield { at: [...(i === first ? ['begin'] : []), 'jump', ...(i === last ? ['write'] : [])], say: `${i === first ? `Question ${first} to ${last}, from field 1. ` : ''}Card ${i}: ${before} · ${cards[i]} = ${before * cards[i]}, so field ${field}.${i === last ? ' That is the answer.' : ''}`, vars: { first, last, i, field }, ring: ring(p, { [i === last ? 'good' : 'now']: [field] }), cards: { cells: cards, tone: { now: [i], good: range(first, i) }, span: { asked: [first, last] } } }
          }
          out.push(field)
        }
        yield { at: 'done', say: `The robot ended on the fields ${out.join(', ')}.`, vars: {}, ring: ring(p), cards: { cells: cards } }
        return out
      },
      code: {
        python: `
def end_fields(p, cards, questions):
    fields = []
    for first, last in questions:
        field = 1                            #@ begin
        for i in range(first, last + 1):
            field = field * cards[i] % p     #@ jump
        fields.append(field)                 #@ write
    return fields                            #@ done
`,
        js: `
// a · b modulo p without a number above 2^53: b is split into two halves
function times(a, b, p) {
  return (((a * (b >> 15)) % p) * 32768 + a * (b & 32767)) % p;
}

function endFields(p, cards, questions) {
  return questions.map(([first, last]) => {  //@ done
    let field = 1;                           //@ begin
    for (let i = first; i <= last; i++) {
      field = times(field, cards[i], p);     //@ jump
    }
    return field;                            //@ write
  });
}
`,
        java: `
class Solution {
  static int[] endFields(int p, int[] cards, int[][] questions) {
    int[] fields = new int[questions.length];
    for (int q = 0; q < questions.length; q++) {
      long field = 1;                        //@ begin
      for (int i = questions[q][0]; i <= questions[q][1]; i++) {
        field = field * cards[i] % p;        //@ jump
      }
      fields[q] = (int) field;               //@ write
    }
    return fields;                           //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> endFields(int p, vector<int>& cards, vector<vector<int>>& questions) {
  vector<int> fields;
  for (auto& q : questions) {
    long long field = 1;                     //@ begin
    for (int i = q[0]; i <= q[1]; i++) {
      field = field * cards[i] % p;          //@ jump
    }
    fields.push_back(field);                 //@ write
  }
  return fields;                             //@ done
}
`,
      },
    },
    {
      id: 'products-of-parts',
      name: 'A segment tree of products',
      time: 'O(n + q log n)', space: 'O(n)',
      cost: 'n − 1 multiplications for the tree. A question takes two parts per level at most, and 100,000 cards make 17 levels.',
      idea: [
        'Put neighbouring cards together: one field number for two cards, then for four, for eight and so on. All go into one list. The whole row is at place 1, and the cards are at the places n to 2 · n − 1.',
        'For a question begin at the two ends in the lowest line. If the left end is a right half, multiply it in and go one further. If the place before the right end is a left half, do the same. Then move both one line up, until they meet.',
        'The number of cards need not be a power of two. Some places near the front then mix cards from both ends of the row, but no question ever uses them.',
      ],
      right: 'In each line the parts between the two ends are exactly the cards that are still missing. What is multiplied in leaves the range, and what stays consists of whole pairs, so the line above covers it exactly. Nothing is ever divided, so a 0 does no harm. And the order does not matter, because a · b = b · a.',
      use: 'If single cards change between the questions, or if p is not a prime number. Both are fine here.',
      views: { cards: CARDS, tree: { type: 'grid', label: 'the tree, in the last line the cards' } },
      *steps({ p, cards, questions }) {
        const n = cards.length, tree = [null, ...Array(n - 1).fill(null), ...cards.map((c) => c % p)], out = []
        yield { at: 'begin', say: `${n === 1 ? 'The only card goes' : `The ${n} cards go`} to the last places of the list, from place ${n} on, as remainders.`, vars: { n }, cards: { cells: cards }, tree: lines(tree, { now: range(n, 2 * n) }) }
        for (let i = n - 1; i > 0; i--) {
          tree[i] = mul(tree[2 * i], tree[2 * i + 1], p)
          yield { at: 'join', say: `Place ${i} joins the places ${2 * i} and ${2 * i + 1}: ${into(tree[2 * i], tree[2 * i + 1], p)}.`, vars: { i }, cards: { cells: cards }, tree: lines(tree, { now: [i], pair: [2 * i, 2 * i + 1] }) }
        }
        for (const [first, last] of questions) {
          const used = []
          let field = 1
          for (let a = first + n, b = last + n + 1; a < b; a = Math.floor(a / 2), b = Math.floor(b / 2)) {
            if (a % 2) { field = mul(field, tree[a], p); used.push(a++) }
            if (b % 2) { field = mul(field, tree[--b], p); used.push(b) }
          }
          out.push(field)
          yield { at: ['left', 'right', 'up', 'write'], say: `Question ${first} to ${last}: ${used.length === 1 ? `place ${used[0]} alone covers the range and has` : `the places ${used.join(', ').replace(/, (?=[^,]*$)/, ' and ')} cover the range. ${used.map((i) => tree[i]).join(' · ')} leads to`} field ${field}.`, vars: { first, last, field }, cards: { cells: cards, span: { asked: [first, last] } }, tree: lines(tree, { good: used }) }
        }
        yield { at: 'done', say: `All questions are answered: ${out.join(', ')}.`, vars: {}, cards: { cells: cards }, tree: lines(tree) }
        return out
      },
      code: {
        python: `
def end_fields(p, cards, questions):
    n = len(cards)
    tree = [1] * n + [c % p for c in cards]  #@ begin
    for i in range(n - 1, 0, -1):
        tree[i] = tree[2 * i] * tree[2 * i + 1] % p  #@ join
    fields = []
    for first, last in questions:
        field = 1
        a, b = first + n, last + n + 1
        while a < b:
            if a & 1:                        #@ left
                field = field * tree[a] % p  #@ left
                a += 1                       #@ left
            if b & 1:                        #@ right
                b -= 1                       #@ right
                field = field * tree[b] % p  #@ right
            a >>= 1                          #@ up
            b >>= 1                          #@ up
        fields.append(field)                 #@ write
    return fields                            #@ done
`,
        js: `
// a · b modulo p without a number above 2^53: b is split into two halves
function times(a, b, p) {
  return (((a * (b >> 15)) % p) * 32768 + a * (b & 32767)) % p;
}

function endFields(p, cards, questions) {
  const n = cards.length;
  const tree = new Array(n).fill(1).concat(cards.map((c) => c % p));  //@ begin
  for (let i = n - 1; i > 0; i--) {
    tree[i] = times(tree[2 * i], tree[2 * i + 1], p);  //@ join
  }
  return questions.map(([first, last]) => {  //@ done
    let field = 1;
    for (let a = first + n, b = last + n + 1; a < b; a >>= 1, b >>= 1) {  //@ up
      if (a & 1) field = times(field, tree[a++], p);  //@ left
      if (b & 1) field = times(field, tree[--b], p);  //@ right
    }
    return field;                            //@ write
  });
}
`,
        java: `
class Solution {
  static int[] endFields(int p, int[] cards, int[][] questions) {
    int n = cards.length;
    long[] tree = new long[2 * n];
    for (int i = 0; i < n; i++) tree[n + i] = cards[i] % p;  //@ begin
    for (int i = n - 1; i > 0; i--) {
      tree[i] = tree[2 * i] * tree[2 * i + 1] % p;  //@ join
    }
    int[] fields = new int[questions.length];
    for (int q = 0; q < questions.length; q++) {
      long field = 1;
      int a = questions[q][0] + n, b = questions[q][1] + n + 1;
      for (; a < b; a /= 2, b /= 2) {        //@ up
        if (a % 2 == 1) field = field * tree[a++] % p;  //@ left
        if (b % 2 == 1) field = field * tree[--b] % p;  //@ right
      }
      fields[q] = (int) field;               //@ write
    }
    return fields;                           //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> endFields(int p, vector<int>& cards, vector<vector<int>>& questions) {
  int n = cards.size();
  vector<long long> tree(2 * n);
  for (int i = 0; i < n; i++) tree[n + i] = cards[i] % p;  //@ begin
  for (int i = n - 1; i > 0; i--) {
    tree[i] = tree[2 * i] * tree[2 * i + 1] % p;  //@ join
  }
  vector<int> fields;
  for (auto& q : questions) {
    long long field = 1;
    int a = q[0] + n, b = q[1] + n + 1;
    for (; a < b; a /= 2, b /= 2) {          //@ up
      if (a % 2 == 1) field = field * tree[a++] % p;  //@ left
      if (b % 2 == 1) field = field * tree[--b] % p;  //@ right
    }
    fields.push_back(field);                 //@ write
  }
  return fields;                             //@ done
}
`,
      },
    },
    {
      id: 'products-from-the-front-and-inverses',
      name: 'Products from the front, zeros counted apart',
      time: 'O(n + q)', space: 'O(n)',
      cost: 'Two walks over the cards and a single power with about 30 steps. Then a question takes one subtraction and one multiplication.',
      idea: [
        'Keep two lists from the front. `zeros[i]` counts how many of the first i cards lead to field 0. `upto[i]` is the product of all others among them, so it is never 0.',
        'For a question subtract the two counts first. If a zero lies in the range, the answer is 0. If not, `upto[last + 1]` has to be divided by `upto[first]`.',
        'Dividing means multiplying by the inverse, the number that gives 1 together with `upto[first]`. Since p is prime, x to the power p − 2 is the inverse of x. Work that out once, for the whole row. Walking back, the inverse of a shorter product is the inverse of the longer one times the card in between.',
      ],
      right: 'No factor of `upto` is a multiple of p, and p is prime, so the product is none either and has an inverse. If no zero lies in the range, `upto[last + 1]` is `upto[first]` times the cards of the range. The inverse takes the first part away, and exactly the cards of the range are left.',
      use: 'For a row that does not change and a prime p. If p is not prime, some numbers have no inverse, and the tree is the way to go.',
      views: { cards: CARDS, table: { type: 'grid', label: 'for the first i cards' } },
      *steps({ p, cards, questions }) {
        const n = cards.length, upto = [1], zeros = [0], back = Array(n + 1).fill(null), out = []
        const draw = (at, say, vars, tone = {}, cardTone = {}) => ({ at, say, vars, cards: { cells: cards, ...cardTone }, table: { rows: [zeros, upto, back].map((list) => range(0, n + 1).map((i) => list[i] ?? null)), top: range(0, n + 1), left: ['zeros', 'upto', 'back'], tone } })
        yield draw('begin', 'With no card there is no zero, and the product is 1.', {}, { now: [[0, 0], [1, 0]] })
        for (let i = 0; i < n; i++) {
          const c = cards[i] % p
          zeros.push(zeros[i] + (c === 0 ? 1 : 0))
          upto.push(c === 0 ? upto[i] : mul(upto[i], c, p))
          yield draw(c === 0 ? 'zero' : 'multiply', c === 0 ? `Card ${i} has ${cards[i]}, and that leads to field 0. Count it and leave the product at ${upto[i]}.` : `Card ${i}: ${into(upto[i], c, p)}.`, { i }, { now: [[0, i + 1], [1, i + 1]] }, { tone: { [c === 0 ? 'bad' : 'now']: [i] } })
        }
        back[n] = power(upto[n], p - 2, p)
        yield draw('power', `The inverse of the last product: ${upto[n]} · ${back[n]} = ${upto[n] * back[n]}, and that is field 1.`, {}, { now: [[2, n]], pair: [[1, n]] })
        for (let i = n - 1; i >= 0; i--) back[i] = cards[i] % p === 0 ? back[i + 1] : mul(back[i + 1], cards[i] % p, p)
        yield draw('backwards', 'Walk back with the same cards, and each product gets its inverse. In every column the two lower numbers multiply to field 1.', {}, { now: range(0, n).map((i) => [2, i]) })
        for (const [first, last] of questions) {
          const count = zeros[last + 1] - zeros[first], field = count ? 0 : mul(upto[last + 1], back[first], p)
          out.push(field)
          yield draw(count ? 'count' : ['count', 'divide'], count ? `Question ${first} to ${last}: ${zeros[last + 1]} − ${zeros[first]} = ${count}, so there ${count === 1 ? 'is a zero' : `are ${count} zeros`} in the range. Field 0.` : `Question ${first} to ${last}: no zero in the range. ${upto[last + 1]} · ${back[first]} = ${upto[last + 1] * back[first]}, so field ${field}.`, { first, last }, { [count ? 'bad' : 'pair']: [[0, first], [0, last + 1]], ...(count ? {} : { good: [[1, last + 1], [2, first]] }) }, { span: { asked: [first, last] } })
        }
        yield draw('done', `The fields in the order of the questions: ${out.join(', ')}.`, {})
        return out
      },
      code: {
        python: `
def end_fields(p, cards, questions):
    n = len(cards)
    zeros, upto = [0], [1]                   #@ begin
    for c in cards:
        c %= p
        if c == 0:
            zeros.append(zeros[-1] + 1)      #@ zero
            upto.append(upto[-1])            #@ zero
        else:
            zeros.append(zeros[-1])          #@ multiply
            upto.append(upto[-1] * c % p)    #@ multiply
    back = [1] * (n + 1)
    back[n] = pow(upto[n], p - 2, p)         #@ power
    for i in range(n - 1, -1, -1):
        back[i] = back[i + 1] * (cards[i] % p or 1) % p  #@ backwards
    fields = []
    for first, last in questions:
        if zeros[last + 1] > zeros[first]:   #@ count
            fields.append(0)
        else:
            fields.append(upto[last + 1] * back[first] % p)  #@ divide
    return fields                            #@ done
`,
        js: `
// a · b modulo p without a number above 2^53: b is split into two halves
function times(a, b, p) {
  return (((a * (b >> 15)) % p) * 32768 + a * (b & 32767)) % p;
}

function endFields(p, cards, questions) {
  const n = cards.length, zeros = [0], upto = [1], back = new Array(n + 1);  //@ begin
  for (let i = 0; i < n; i++) {
    const c = cards[i] % p;
    if (c === 0) {
      zeros.push(zeros[i] + 1);              //@ zero
      upto.push(upto[i]);                    //@ zero
    } else {
      zeros.push(zeros[i]);                  //@ multiply
      upto.push(times(upto[i], c, p));       //@ multiply
    }
  }
  back[n] = 1;
  for (let k = p - 2, x = upto[n]; k > 0; k >>= 1) {
    if (k & 1) back[n] = times(back[n], x, p);  //@ power
    x = times(x, x, p);                      //@ power
  }
  for (let i = n - 1; i >= 0; i--) {
    back[i] = times(back[i + 1], cards[i] % p || 1, p);  //@ backwards
  }
  return questions.map(([first, last]) => {  //@ done
    if (zeros[last + 1] > zeros[first]) return 0;  //@ count
    return times(upto[last + 1], back[first], p);  //@ divide
  });
}
`,
        java: `
class Solution {
  static int[] endFields(int p, int[] cards, int[][] questions) {
    int n = cards.length;
    int[] zeros = new int[n + 1];
    long[] upto = new long[n + 1], back = new long[n + 1];
    upto[0] = 1;                             //@ begin
    for (int i = 0; i < n; i++) {
      int c = cards[i] % p;
      if (c == 0) {
        zeros[i + 1] = zeros[i] + 1;         //@ zero
        upto[i + 1] = upto[i];               //@ zero
      } else {
        zeros[i + 1] = zeros[i];             //@ multiply
        upto[i + 1] = upto[i] * c % p;       //@ multiply
      }
    }
    back[n] = 1;
    long x = upto[n];
    for (int k = p - 2; k > 0; k /= 2) {
      if (k % 2 == 1) back[n] = back[n] * x % p;  //@ power
      x = x * x % p;                         //@ power
    }
    for (int i = n - 1; i >= 0; i--) {
      int c = cards[i] % p;
      back[i] = c == 0 ? back[i + 1] : back[i + 1] * c % p;  //@ backwards
    }
    int[] fields = new int[questions.length];
    for (int q = 0; q < questions.length; q++) {
      int first = questions[q][0], last = questions[q][1];
      if (zeros[last + 1] > zeros[first]) continue;  //@ count
      fields[q] = (int) (upto[last + 1] * back[first] % p);  //@ divide
    }
    return fields;                           //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> endFields(int p, vector<int>& cards, vector<vector<int>>& questions) {
  int n = cards.size();
  vector<int> zeros(n + 1, 0);
  vector<long long> upto(n + 1, 1), back(n + 1, 1);  //@ begin
  for (int i = 0; i < n; i++) {
    int c = cards[i] % p;
    if (c == 0) {
      zeros[i + 1] = zeros[i] + 1;           //@ zero
      upto[i + 1] = upto[i];                 //@ zero
    } else {
      zeros[i + 1] = zeros[i];               //@ multiply
      upto[i + 1] = upto[i] * c % p;         //@ multiply
    }
  }
  long long x = upto[n];
  for (int k = p - 2; k > 0; k /= 2) {
    if (k % 2 == 1) back[n] = back[n] * x % p;  //@ power
    x = x * x % p;                           //@ power
  }
  for (int i = n - 1; i >= 0; i--) {
    int c = cards[i] % p;
    back[i] = c == 0 ? back[i + 1] : back[i + 1] * c % p;  //@ backwards
  }
  vector<int> fields;
  for (auto& q : questions) {
    int first = q[0], last = q[1];
    bool zero = zeros[last + 1] > zeros[first];  //@ count
    fields.push_back(zero ? 0 : upto[last + 1] * back[first] % p);  //@ divide
  }
  return fields;                             //@ done
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Divides although there is a 0',
      js: `
const times = (a, b, p) => (((a * (b >> 15)) % p) * 32768 + a * (b & 32767)) % p;
function endFields(p, cards, questions) {
  const upto = [1];
  for (const c of cards) upto.push(times(upto[upto.length - 1], c % p, p));
  const inverse = (x) => {
    let out = 1;
    for (let k = p - 2; k > 0; k >>= 1) {
      if (k & 1) out = times(out, x, p);
      x = times(x, x, p);
    }
    return out;
  };
  return questions.map(([first, last]) => times(upto[last + 1], inverse(upto[first]), p));
}
`,
    },
    {
      name: 'Divides the two remainders',
      js: `
const times = (a, b, p) => (((a * (b >> 15)) % p) * 32768 + a * (b & 32767)) % p;
function endFields(p, cards, questions) {
  const upto = [1];
  for (const c of cards) upto.push(times(upto[upto.length - 1], c % p, p));
  return questions.map(([first, last]) => Math.floor(upto[last + 1] / (upto[first] || 1)));
}
`,
    },
    {
      name: 'Only takes a 0 for a 0',
      js: `
const times = (a, b, p) => (((a * (b >> 15)) % p) * 32768 + a * (b & 32767)) % p;
function endFields(p, cards, questions) {
  const upto = [1], zeros = [0];
  for (const c of cards) {
    upto.push(c === 0 ? upto[upto.length - 1] : times(upto[upto.length - 1], c % p, p));
    zeros.push(zeros[zeros.length - 1] + (c === 0 ? 1 : 0));
  }
  const inverse = (x) => {
    let out = 1;
    for (let k = p - 2; k > 0; k >>= 1) {
      if (k & 1) out = times(out, x, p);
      x = times(x, x, p);
    }
    return out;
  };
  return questions.map(([first, last]) => (zeros[last + 1] > zeros[first] ? 0 : times(upto[last + 1], inverse(upto[first]), p)));
}
`,
    },
    {
      name: 'Leaves out the last card',
      js: `
const times = (a, b, p) => (((a * (b >> 15)) % p) * 32768 + a * (b & 32767)) % p;
function endFields(p, cards, questions) {
  const n = cards.length;
  const tree = new Array(n).fill(1).concat(cards.map((c) => c % p));
  for (let i = n - 1; i > 0; i--) tree[i] = times(tree[2 * i], tree[2 * i + 1], p);
  return questions.map(([first, last]) => {
    let field = 1;
    for (let a = first + n, b = last + n; a < b; a >>= 1, b >>= 1) {
      if (a & 1) field = times(field, tree[a++], p);
      if (b & 1) field = times(field, tree[--b], p);
    }
    return field;
  });
}
`,
    },
    {
      name: 'Multiplies with 32 bits',
      js: `
function endFields(p, cards, questions) {
  const n = cards.length;
  const times = (a, b) => Math.abs(Math.imul(a, b) % p);
  const tree = new Array(n).fill(1).concat(cards.map((c) => c % p));
  for (let i = n - 1; i > 0; i--) tree[i] = times(tree[2 * i], tree[2 * i + 1]);
  return questions.map(([first, last]) => {
    let field = 1;
    for (let a = first + n, b = last + n + 1; a < b; a >>= 1, b >>= 1) {
      if (a & 1) field = times(field, tree[a++]);
      if (b & 1) field = times(field, tree[--b]);
    }
    return field;
  });
}
`,
    },
    {
      name: 'Multiplies as plain numbers',
      js: `
function endFields(p, cards, questions) {
  const n = cards.length;
  const tree = new Array(n).fill(1).concat(cards.map((c) => c % p));
  for (let i = n - 1; i > 0; i--) tree[i] = (tree[2 * i] * tree[2 * i + 1]) % p;
  return questions.map(([first, last]) => {
    let field = 1;
    for (let a = first + n, b = last + n + 1; a < b; a >>= 1, b >>= 1) {
      if (a & 1) field = (field * tree[a++]) % p;
      if (b & 1) field = (field * tree[--b]) % p;
    }
    return field;
  });
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking a product away like a sum', text: 'The product up to `last` divided by the product before `first` is right for plain numbers. Of remainders you may not take a quotient: with p = 7, the cards 5 and 3 give 15, so field 1, and 1 divided by 5 is not 3. Multiply by the inverse.', wrong: 'Divides the two remainders', shows: { p: 7, cards: [5, 3], questions: [[1, 1]] } },
    { title: 'One zero spoils everything behind it', text: 'After the first card that leads to field 0, every product from the front is 0. And 0 has no inverse. So leave these cards out of the products and count them.', wrong: 'Divides although there is a 0', shows: { p: 11, cards: [0, 6], questions: [[1, 1]] } },
    { title: 'Forgetting the multiples of p', text: 'On a ring with 5 fields a card with 15 does the same as one with 0. Take the remainder of the card first and ask then whether it is 0.', wrong: 'Only takes a 0 for a 0', shows: { p: 5, cards: [15, 2], questions: [[1, 1]] } },
    { title: 'Numbers that do not fit', text: 'Two fields below 1,000,000,007 multiply to up to 19 digits. In Java and C++ take 64 bits before the multiplication. JavaScript is exact up to 15 digits only, so split one of the two numbers.' },
  ],
  questions: [
    { q: 'Why is x to the power p − 2 the inverse of x?', a: 'For a prime p and every x that is no multiple of it, x to the power p − 1 leaves the remainder 1. That is a theorem by Fermat. Split off one x: x times x to the power p − 2 is 1, and that is just what an inverse is.' },
    { q: 'Why not work out an inverse for each question?', a: 'You can. A power takes about 30 steps with two multiplications each, so 100,000 questions need some six million. The walk back needs one multiplication per card and saves the rest.' },
    { q: 'Would a sparse table work?', a: 'Not in the usual way with two stretches that overlap, because the cards in both would count twice. For the smallest value that does no harm, for a product it does.' },
  ],
  related: ['is-the-product-of-a-range-negative', 'inverse-for-dividing-with-remainders', 'remainder-of-sums-and-products', 'product-of-all-other-numbers'],
}
