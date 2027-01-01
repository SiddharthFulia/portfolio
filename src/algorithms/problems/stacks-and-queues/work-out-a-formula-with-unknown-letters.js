const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const spoken = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const MOST = 1e9, CARDS = 1000
const partsOf = (formula) => formula.match(/\d+|[^]/g) ?? []

// The formula as a tree of [sign, left, right] with letters and numbers as leaves. Throws a sentence when it is not complete
function parse(formula) {
  const parts = partsOf(formula)
  let at = 0
  const leaf = () => {
    const part = parts[at++]
    if (part === '(') {
      const inside = sum()
      if (parts[at] === undefined) throw new Error('Formula: an opening bracket is never closed.')
      if (parts[at++] !== ')') throw new Error(`Formula: a sign is missing before ${parts[at - 1]}.`)
      return inside
    }
    if (part === undefined) throw new Error('Formula: it ends before the last part.')
    if (!/[a-z0-9]/.test(part)) throw new Error(`Formula: a letter or a number is missing before ${part}. A minus always stands between two parts here.`)
    if (part.length > 3) throw new Error(`Formula: ${part.slice(0, 8)} is too long, numbers have up to three digits.`)
    return part
  }
  const chain = (signs, next) => () => {
    let left = next()
    while (signs.includes(parts[at])) left = [parts[at++], left, next()]
    return left
  }
  const sum = chain(['+', '-'], chain(['*'], leaf)), tree = sum()
  if (at < parts.length) throw new Error(parts[at] === ')' ? 'Formula: a closing bracket has no partner.' : `Formula: a sign is missing before ${parts[at]}.`)
  return tree
}

// How large it could get: a plus for every minus, no value below 0, and nothing left out
function weigh(tree, value) {
  if (typeof tree === 'string') return new Map([/\d/.test(tree) ? ['', Number(tree)] : value.has(tree) ? ['', Math.abs(value.get(tree))] : [tree, 1]])
  const left = weigh(tree[1], value), right = weigh(tree[2], value), both = tree[0] === '*' ? new Map() : left
  const add = (key, x) => {
    both.set(key, (both.get(key) ?? 0) + x)
    if (both.size > CARDS) throw new Error('Formula: more than 1,000 different terms come up on the way.')
    if (both.get(key) > MOST) throw new Error('Formula: a factor on the way could get larger than 1,000,000,000.')
  }
  if (tree[0] !== '*') right.forEach((x, key) => add(key, x))
  else left.forEach((x, a) => right.forEach((y, b) => add([...a + b].sort().join(''), x * y)))
  return both
}
const valueOf = (known, values) => new Map([...known].map((x, i) => [x, values[i]]))
// How many terms there are when nothing is joined
const choices = (tree) => (typeof tree === 'string' ? 1 : tree[0] === '*' ? choices(tree[1]) * choices(tree[2]) : choices(tree[1]) + choices(tree[2]))

const join = (sign, left, right) => {
  const both = sign === '*' ? new Map() : new Map(left), add = (key, x) => both.set(key, (both.get(key) ?? 0) + x)
  if (sign === '*') left.forEach((x, a) => right.forEach((y, b) => add([...a + b].sort().join(''), x * y)))
  else right.forEach((y, b) => add(b, sign === '-' ? -y : y))
  return both
}
const card = (letters, x) => (letters && Math.abs(x) === 1 ? (x < 0 ? '-' : '') : x) + letters
const written = (pile) => [...pile].filter(([, x]) => x).sort(([a], [b]) => b.length - a.length || (a < b ? -1 : 1)).map(([a, x]) => card(a, x))
const short = (pile) => written(pile).join('+').replace(/\+-/g, '-') || '0'
// The same with brackets around it when there is more than one term
const held = (pile) => (written(pile).length > 1 ? `(${short(pile)})` : short(pile))
const pileOf = (leaf, value) => new Map([/\d/.test(leaf) ? ['', Number(leaf)] : value.has(leaf) ? ['', value.get(leaf)] : [leaf, 1]])
const knownText = (value) => (value.size ? `${spoken([...value].map(([x, v]) => `${x} counts as ${v}`))}.` : 'No letter is known.')

// The tree for the drawing: labels, kids, and the values of known letters as notes
function drawn(tree, value) {
  const cells = [], kids = [], notes = {}
  const go = (t) => {
    const id = cells.push(typeof t === 'string' ? t : t[0]) - 1
    kids.push([])
    if (typeof t !== 'string') kids[id] = [go(t[1]), go(t[2])]
    else if (value.has(t)) notes[id] = `${value.get(t)}`
    return id
  }
  go(tree)
  return { cells, kids, root: 0, notes }
}

const SOME = 'abhkmnpqwxyz'
function piece(r, n, few) {
  if (n < 3) return n > 1 ? String(r.int(10, 20)) : r.chance(0.75) ? r.pick([...SOME.slice(0, few)]) : String(r.int(0, 9))
  if (n > 4 && r.chance(0.45)) return `(${piece(r, n - 2, few)})`
  const a = r.int(1, n - 2)
  return piece(r, a, few) + r.pick('+--**') + piece(r, n - 1 - a, few)
}
// A formula of about n signs in which nothing gets too large, and which also the slow way can do
function sound(r, n) {
  for (;;) {
    const few = r.int(2, n > 20 ? 8 : 3), formula = piece(r, n, few), known = r.shuffle([...SOME.slice(0, few)]).slice(0, r.int(0, 2)).join('')
    const values = [...known].map(() => (r.chance(0.3) ? 0 : r.int(-9, 9)))
    try { const tree = parse(formula); weigh(tree, valueOf(known, values)); if (choices(tree) <= 5000) return { formula, known, values } } catch { /* the next one */ }
  }
}
const brackets = (n, letters, most) => Array(Math.max(1, Math.min(most, (n + 1) / (letters.length * 2 + 2) | 0))).fill(`(${letters.join('+')})`).join('*')

// The right program once more, and with one change each for the wrong answers
const slip = ({ letters = "[...a + b].sort().join('')", turn = "sign === '-' ? -y : y", sort = 'b.length - a.length || (a < b ? -1 : 1)', keep = '.filter(([, x]) => x)', leaf = 'value.get(part)', keeps = '>=', one = 'a && ', times = 2 }) => `
function workOut(formula, known, values) {
  const value = new Map([...known].map((x, i) => [x, values[i]])), rank = { '+': 1, '-': 1, '*': ${times} };
  const piles = [], signs = [];
  function join() {
    const sign = signs.pop(), right = piles.pop(), left = piles.pop(), both = sign === '*' ? new Map() : left;
    const add = (key, x) => both.set(key, (both.get(key) ?? 0) + x);
    let count = 0;
    if (sign === '*') left.forEach((x, a) => right.forEach((y, b) => add(${letters}, x * y)));
    else right.forEach((y, b) => { add(b, ${turn}); count++; });
    piles.push(both);
  }
  for (const part of formula.match(/\\d+|./g)) {
    if (part === '(') signs.push(part);
    else if (part === ')') {
      while (signs.at(-1) !== '(') join();
      signs.pop();
    } else if (rank[part]) {
      while (rank[signs.at(-1)] ${keeps} rank[part]) join();
      signs.push(part);
    } else {
      const number = /\\d/.test(part) ? Number(part) : ${leaf};
      piles.push(new Map([number === undefined ? [part, 1] : ['', number]]));
    }
  }
  while (signs.length) join();
  return [...piles[0]]${keep}.sort(([a], [b]) => ${sort})
    .map(([a, x]) => (${one}Math.abs(x) === 1 ? (x < 0 ? '-' : '') : x) + a);
}
`

export default {
  rank: 10026,
  title: 'Work out a formula with unknown letters',
  known: ['polynomial arithmetic', 'symbolic computation'],
  also: ['basic calculator with variables', 'expand and simplify an algebraic expression', 'polynomial expression parser', 'evaluate an expression with free variables'],
  level: 'very hard',
  sections: ['hashing', 'strings'],
  parts: { 'stacks-and-queues': 'expressions' },
  tags: ['stack', 'hash map', 'recursion', 'sorting'],
  topics: ['stacks', 'hash-tables'],
  about: 'A carpenter’s formula full of letters, and only some are measured yet. Multiply it out and join what belongs together.',

  task: [
    'A carpenter keeps formulas such as `(w+h)*(h-d)-2*h*w`. Each small letter stands for a length. Some lengths are measured already: `known` holds these letters, and `values` their values in the same order. All other letters stay as they are.',
    'Put in the known values, multiply all brackets out and join the terms with the same letters, no matter in which order they were multiplied. `*` comes before `+` and `-`, and signs of the same rank go from left to right.',
    'Return the terms as texts: the factor, then the letters in dictionary order, so 4 times w·h·w is `4hww`. Terms with more letters come first, those with equally many in dictionary order. A factor of 1 or -1 is written as `hw` or `-hw`. A term without letters is just its number, and terms with the factor 0 are left out.',
  ],
  call: {
    name: 'workOut',
    takes: {
      formula: { type: 'string', label: 'Formula', least: 1, upTo: 200, most: 20, letters: 'a-z0-9+*()\\-', lettersSay: 'only small letters, digits, the signs + - * and round brackets, without spaces' },
      known: { type: 'string', label: 'Known letters', least: 0, upTo: 26, most: 4, letters: 'a-z', lettersSay: 'only small letters' },
      values: { type: 'int[]', label: 'Their values', min: -100, max: 100, least: 0, upTo: 26, most: 4 },
    },
    gives: 'string[]',
    valid({ formula, known, values }) {
      if (new Set(known).size < known.length) return 'Known letters: each letter may come only once.'
      if (known.length !== values.length) return `There ${known.length === 1 ? 'is 1 known letter' : `are ${known.length} known letters`}, so there have to be as many values.`
      try { weigh(parse(formula), valueOf(known, values)) } catch (e) { return e.message }
    },
  },
  examples: [
    { in: { formula: '(w+h)*(h-d)-2*h*w', known: 'd', values: [3] }, out: ['hh', '-hw', '-3h', '-3w'], why: 'With d = 3 the brackets give wh − 3w + hh − 3h. Then 2hw is taken away. wh and hw are the same, so 1 − 2 = -1 of them is left.' },
    { in: { formula: '(m-n)*(m+n)-m*m+n*n', known: '', values: [] }, out: [], why: 'The brackets give mm + mn − nm − nn, and mn and nm cancel out. Then mm goes and nn comes back. Nothing is left, so the list is empty.' },
    { in: { formula: '5-(k-(2-k))*3+k', known: 'z', values: [8] }, out: ['-5k', '11'], why: 'k − (2 − k) is 2k − 2, and three times that is 6k − 6. Then 5 − 6k + 6 + k = -5k + 11. The z does not come up at all.' },
  ],
  limits: [
    { is: 'The formula has 1 to 200 signs', so: 'That is room for 30 brackets such as (a+b). Multiplied out term by term they give over a billion terms, but only 31 different ones.' },
    { is: 'At most 1,000 different terms, also on the way', so: 'So a list of joined terms always stays short.', met: ({ formula, known, values }) => weigh(parse(formula), valueOf(known, values)).size > 960 },
    { is: 'Factors up to 1,000,000,000, also with a plus for every minus', so: 'So `int` is enough, in whichever order you add.', met: ({ formula, known, values }) => Math.max(...weigh(parse(formula), valueOf(known, values)).values()) > 990000000 },
    { is: 'Numbers of up to three digits, values from -100 to 100', so: 'A number can have several digits, and a value can be 0 or negative.' },
  ],
  hints: [
    'Forget the letters for a moment. How would you work out a formula of numbers only, with brackets and with `*` before `+`? Two stacks or a few functions that call each other do it.',
    'With letters, a bracket has no number as its result. What could it have instead, so that you can still add, take away and multiply?',
    'Let every result be a pile of cards: letters in dictionary order on the left, the factor on the right. Join equal cards right away at each sign, not only at the end.',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'the formula as a tree' }, terms: { type: 'items', label: 'terms' } },
    *steps({ formula, known, values }) {
      const picture = drawn(parse(formula), valueOf(known, values))
      const draw = (say, tone = {}, cells = [], marks = {}) => ({ say, tree: { ...picture, tone }, terms: { cells, tone: marks } })
      yield draw('Two brackets are multiplied, and 2·h·w is taken away. Only d is measured, it is 3.', { now: [7] })
      yield draw('w and h in the left bracket each meet h and -3 in the right one. That makes four terms.', { now: [1], pair: [3, 4, 6, 7] }, ['hw', '-3w', 'hh', '-3h'], { now: [0, 1, 2, 3] })
      yield draw('Now 2·h·w is taken away. That these letters came in another order does not matter: it is hw again.', { now: [0, 8] }, ['hw', '-3w', 'hh', '-3h', '-2hw'], { pair: [0, 4] })
      yield draw('1 and -2 of the same make -1. But hh and hw must not be joined, and neither must -3h and -3w.', {}, ['-hw', '-3w', 'hh', '-3h'], { good: [0], bad: [1, 3] })
      yield draw('In order: two letters before one letter, and then as in a dictionary.', {}, ['hh', '-hw', '-3h', '-3w'], { good: [0, 1, 2, 3] })
    },
  },
  hidden: [
    { name: 'A single letter', in: { formula: 'y', known: '', values: [] }, breaks: 'Expecting at least one sign. The whole formula is one letter, and it is its own answer.' },
    { name: 'Large numbers', in: { formula: '999*999*f*999', known: '', values: [] }, breaks: 'Reading digit by digit, or a number type that is too short. The factor is close to 1 billion, and no digit may get lost.' },
    { name: 'Every letter is known', in: { formula: 'z-a*m', known: 'abcdefghijklmnopqrstuvwxyz', values: range(0, 26).map((i) => (i === 12 ? 0 : i * 8 - 100)) }, breaks: 'Taking away first and multiplying later. Only the a meets the m, which is 0, so the 100 of the z is all that remains.', catches: ['Takes the value 0 for unknown', 'Knows no rank of the signs'] },
    { name: 'A lonely one', in: { formula: 'b-1-b', known: '', values: [] }, breaks: 'Leaving out every factor of 1. Without letters the 1 is all there is to write.', catches: ['Writes no 1 at all, also without letters'] },
    { name: 'The other way round', in: { formula: 'p*q*p-q*p*p+p', known: '', values: [] }, breaks: 'Keeping the letters in the order in which they came. Both products are ppq, and they cancel out.', catches: ['Keeps the letters in the order they came'] },
    { name: 'Two minus signs in a row', in: { formula: 'a-b-a', known: '', values: [] }, breaks: 'Beginning at the right end. That would take away b - a, not b and then a.', catches: ['Works from right to left'] },
    { name: 'A minus before a bracket', in: { formula: '9-(x-4-y)', known: '', values: [] }, breaks: 'Turning only the first term of the bracket. The 4 and the y change their sign too.', catches: ['Turns only the first term behind a minus'] },
    { name: 'A value of 0', in: { formula: '(u+v)*u', known: 'v', values: [0] }, breaks: 'Asking whether a letter has a value in a way that takes 0 for no. The v has to vanish.', catches: ['Takes the value 0 for unknown'] },
    { name: 'More letters first', in: { formula: '1+a+c*b', known: '', values: [] }, breaks: 'Sorting like a dictionary only. Two letters come before one, and the number without letters is last.', catches: ['Sorts like a dictionary only'] },
    { name: 'All gone', in: { formula: '0*(s+t)+s*0', known: '', values: [] }, breaks: 'Writing terms with the factor 0. Nothing is left here, so the list is empty.', catches: ['Writes terms with the factor 0'] },
    { name: 'Brackets around everything', in: { formula: '((e)*((e-(2))))-1', known: '', values: [] }, breaks: 'Brackets that hold a single part. There is nothing to work out in them, they just have to go.', catches: ['Writes no 1 at all, also without letters'] },
    { name: 'Largest size, by chance', size: 200, make: 'random', breaks: 'Any small slip with the order of signs, a minus or a bracket shows in a formula of 200 signs.', catches: ['Turns only the first term behind a minus', 'Works from right to left'] },
    { name: 'Largest size, brackets in brackets', size: 200, make: (r, n) => { const a = r.shuffle([...SOME]); let formula = a[0]; for (let k = 1; k <= n - 1 >> 2; k++) formula = `${a[k % 8]}-(${formula})`; return { formula, known: a[0], values: [0] } }, breaks: 'Turning the signs only once. Here 49 brackets lie inside each other, each behind a minus.', catches: ['Turns only the first term behind a minus', 'Takes the value 0 for unknown'] },
    { name: 'Largest size, thirty brackets', size: 200, make: 'worst', breaks: 'Multiplying out first and joining later. 30 brackets with two terms each make over a billion products.', catches: ['one-choice-at-a-time'] },
    { name: 'Largest size, 969 terms', size: 200, make: (r, n) => ({ formula: brackets(n, r.shuffle([...SOME]).slice(0, 4), 16), known: '', values: [] }), breaks: 'Multiplying out first and joining later: four to the power of 16 products, more than 4 billion, for 969 terms.', catches: ['one-choice-at-a-time'] },
  ],
  random: (r, n = r.int(1, 13)) => sound(r, n),
  worst: (n) => ({ formula: brackets(n, ['a', 'b'], 30), known: '', values: [] }),

  approaches: [
    {
      id: 'one-choice-at-a-time',
      name: 'One term from each bracket, every possible choice',
      time: 'O(2ᵏ · n)', space: 'O(n + t)',
      growth: false,
      cost: 'For k brackets with two terms each there are 2ᵏ choices, and each one is looked at, even if only t different terms come out. The letters of a choice still have to be sorted.',
      idea: [
        'Multiplying out on paper means: pick one term from each factor, multiply them, and do that for every possible choice.',
        'First turn the formula into a tree. A sign has two branches, and a letter or a number is a leaf. The sign that is worked out last stands at the top.',
        'Then let each branch hand over its terms one after the other. At a `+` the terms of both sides come, at a `-` those of the right side with the other sign. At a `*` each term of the left side meets each one of the right side. What arrives at the top goes onto the card with the same letters.',
      ],
      right: 'A product of sums is the sum over all choices of one term from each factor, so no term is missing and none comes twice. Each term knows its sign, because every minus above it has turned it once. Only terms with the same letters are added, and two products are equal exactly when they have the same letters equally often, which the sorted letters show.',
      use: 'For short formulas, or when the terms are wanted one by one, for example to stop early.',
      views: { tree: { type: 'tree', label: 'the formula as a tree' }, cards: { type: 'map', label: 'letters, and their factor so far' } },
      *steps({ formula, known, values }) {
        const value = valueOf(known, values), picture = drawn(parse(formula), value), cards = new Map()
        const pairs = () => [...cards].map(([a, x]) => [a || 'number', x])
        const draw = (at, say, tone = {}, marks = {}) => ({ at, say, vars: {}, tree: { ...picture, tone }, cards: { pairs: pairs(), tone: marks } })
        yield draw('begin', `The formula becomes a tree, and the sign that is worked out last is at the top. ${knownText(value)}`)
        function* terms(id) {
          const [left, right] = picture.kids[id], sign = picture.cells[id]
          if (left === undefined) { const [[a, x]] = pileOf(sign, value); yield { x, a, leaves: [id], marks: ['leaf'] } }
          else if (sign === '*') for (const p of terms(left)) for (const q of terms(right)) yield { x: p.x * q.x, a: p.a + q.a, leaves: [...p.leaves, ...q.leaves], marks: [...p.marks, ...q.marks, 'meet'] }
          else {
            for (const p of terms(left)) yield { ...p, marks: [...p.marks, 'left'] }
            for (const q of terms(right)) yield { ...q, x: sign === '-' ? -q.x : q.x, marks: [...q.marks, 'right'] }
          }
        }
        for (const { x, a, leaves, marks } of terms(0)) {
          const key = [...a].sort().join(''), had = cards.get(key)
          cards.set(key, (had ?? 0) + x)
          const names = spoken(leaves.map((id) => picture.cells[id]))
          yield draw([...new Set([...marks, 'add'])], `The choice ${names.length > 60 ? `of ${leaves.length} leaves` : names} gives ${card(key, x)}. ${had === undefined ? 'These letters are new.' : `The factor of this card goes from ${had} to ${cards.get(key)}.`}`, { now: leaves }, { now: [key || 'number'] })
        }
        const all = written(cards)
        yield draw('write', `All choices are made. ${all.length ? `In order: ${all.join(', ').slice(0, 90)}.` : 'Every factor is 0, so nothing is left.'}`, {}, { good: [...cards].filter(([, x]) => x).map(([a]) => a || 'number') })
        return all
      },
      code: {
        python: `
import re

def work_out(formula, known, values):
    value = dict(zip(known, values))             #@ begin
    parts = re.findall(r'\\d+|.', formula)[::-1]   #@ begin

    def single():
        part = parts.pop()                       #@ begin
        if part != '(':
            return part                          #@ begin
        inside = chain(('+', '-'), product)
        parts.pop()                              # the closing bracket
        return inside

    def product():
        return chain(('*',), single)             #@ begin

    def chain(signs, side):
        left = side()                            #@ begin
        while parts and parts[-1] in signs:      #@ begin
            left = (parts.pop(), left, side())   # a sign and its two branches
        return left                              #@ begin

    def terms(tree):
        if isinstance(tree, str):
            number = int(tree) if tree.isdigit() else value.get(tree)   #@ leaf
            yield (1, tree) if number is None else (number, '')   #@ leaf
        elif tree[0] == '*':
            for x, a in terms(tree[1]):          #@ meet
                for y, b in terms(tree[2]):      #@ meet
                    yield x * y, a + b           #@ meet
        else:
            yield from terms(tree[1])            #@ left
            for y, b in terms(tree[2]):          #@ right
                yield (y if tree[0] == '+' else -y), b   #@ right

    cards = {}                                   #@ begin
    for x, letters in terms(chain(('+', '-'), product)):
        key = ''.join(sorted(letters))           #@ add
        cards[key] = cards.get(key, 0) + x       #@ add
    return write(cards)                          #@ write

def write(cards):
    answer = []                                  #@ write
    for key in sorted(cards, key=lambda a: (-len(a), a)):   #@ write
        x = cards[key]                           #@ write
        factor = {1: '', -1: '-'}.get(x, str(x)) if key else str(x)   #@ write
        if x != 0:                               #@ write
            answer.append(factor + key)
    return answer                                #@ write
`,
        js: `
function workOut(formula, known, values) {
  const value = new Map([...known].map((x, i) => [x, values[i]]));   //@ begin
  const parts = formula.match(/\\d+|./g).reverse();   //@ begin

  function single() {
    const part = parts.pop();                    //@ begin
    if (part !== '(') return part;               //@ begin
    const inside = chain('+-', product);
    parts.pop();                                 // the closing bracket
    return inside;
  }
  function product() {
    return chain('*', single);                   //@ begin
  }
  function chain(signs, side) {
    let left = side();                           //@ begin
    while (parts.length && signs.includes(parts.at(-1))) {   //@ begin
      left = [parts.pop(), left, side()];        // a sign and its two branches
    }
    return left;                                 //@ begin
  }

  function* terms(tree) {
    const [sign, left, right] = tree;
    if (typeof tree === 'string') {
      const number = /\\d/.test(tree) ? Number(tree) : value.get(tree);   //@ leaf
      yield number === undefined ? [1, tree] : [number, ''];   //@ leaf
    } else if (sign === '*') {
      for (const [x, a] of terms(left)) {        //@ meet
        for (const [y, b] of terms(right)) yield [x * y, a + b];   //@ meet
      }
    } else {
      yield* terms(left);                        //@ left
      for (const [y, b] of terms(right)) yield [sign === '+' ? y : -y, b];   //@ right
    }
  }

  const cards = new Map();                       //@ begin
  for (const [x, letters] of terms(chain('+-', product))) {
    const key = [...letters].sort().join('');    //@ add
    cards.set(key, (cards.get(key) ?? 0) + x);   //@ add
  }
  return write(cards);                           //@ write
}

function write(cards) {
  return [...cards].filter(([, x]) => x !== 0)   //@ write
    .sort(([a], [b]) => b.length - a.length || (a < b ? -1 : 1))   //@ write
    .map(([key, x]) => (key && Math.abs(x) === 1 ? (x < 0 ? '-' : '') : x) + key);   //@ write
}
`,
        java: `
import java.util.*;
import java.util.function.*;
import java.util.regex.*;
import java.util.stream.*;

class Solution {
  private static class Node {
    String text;
    Node left, right;
    Node(String text, Node left, Node right) {
      this.text = text;
      this.left = left;
      this.right = right;
    }
  }
  private static Deque<String> parts;
  private static Map<String, Integer> value;

  static String[] workOut(String formula, String known, int[] values) {
    value = new HashMap<>();                     //@ begin
    for (int i = 0; i < values.length; i++) value.put(known.substring(i, i + 1), values[i]);   //@ begin
    parts = Pattern.compile("\\\\d+|.").matcher(formula).results()   //@ begin
        .map(MatchResult::group).collect(Collectors.toCollection(ArrayDeque::new));   //@ begin
    Node tree = sum();                           //@ begin
    Map<String, Integer> cards = new HashMap<>();   //@ begin
    terms(tree, (x, letters) -> {
      char[] sorted = letters.toCharArray();     //@ add
      Arrays.sort(sorted);                       //@ add
      cards.merge(new String(sorted), x, Integer::sum);   //@ add
    });
    return write(cards);                         //@ write
  }

  private static Node sum() {
    Node left = product();                       //@ begin
    while ("+".equals(parts.peek()) || "-".equals(parts.peek())) {   //@ begin
      left = new Node(parts.poll(), left, product());
    }
    return left;                                 //@ begin
  }

  private static Node product() {
    Node left = single();                        //@ begin
    while ("*".equals(parts.peek())) {           //@ begin
      left = new Node(parts.poll(), left, single());
    }
    return left;                                 //@ begin
  }

  private static Node single() {
    String part = parts.poll();                  //@ begin
    if (!part.equals("(")) return new Node(part, null, null);   //@ begin
    Node inside = sum();
    parts.poll();                                // the closing bracket
    return inside;
  }

  private static void terms(Node tree, BiConsumer<Integer, String> use) {
    if (tree.left == null) {
      boolean digits = Character.isDigit(tree.text.charAt(0));   //@ leaf
      Integer number = digits ? Integer.valueOf(tree.text) : value.get(tree.text);   //@ leaf
      use.accept(number == null ? 1 : number, number == null ? tree.text : "");   //@ leaf
    } else if (tree.text.equals("*")) {
      terms(tree.left, (x, a) ->                 //@ meet
          terms(tree.right, (y, b) -> use.accept(x * y, a + b)));   //@ meet
    } else {
      int turn = tree.text.equals("+") ? 1 : -1;   //@ left
      terms(tree.left, use);                     //@ left
      terms(tree.right, (y, b) -> use.accept(turn * y, b));   //@ right
    }
  }

  private static String[] write(Map<String, Integer> cards) {
    return cards.keySet().stream().filter((key) -> cards.get(key) != 0)   //@ write
        .sorted(Comparator.comparing((String key) -> -key.length())   //@ write
            .thenComparing(Comparator.naturalOrder()))   //@ write
        .map((key) -> {                          //@ write
          int x = cards.get(key);                //@ write
          if (key.isEmpty() || Math.abs(x) != 1) return x + key;   //@ write
          return (x < 0 ? "-" : "") + key;
        }).toArray(String[]::new);               //@ write
  }
}
`,
        cpp: `
#include <algorithm>
#include <functional>
#include <string>
#include <unordered_map>
#include <vector>
using namespace std;

struct Node { string text; int left, right; };

vector<string> write(const unordered_map<string, int>& cards) {
  vector<pair<string, int>> rest;                //@ write
  for (auto& [key, x] : cards) if (x) rest.push_back({key, x});   //@ write
  sort(rest.begin(), rest.end(), [](auto& p, auto& q) {   //@ write
    const string &a = p.first, &b = q.first;
    return a.size() != b.size() ? a.size() > b.size() : a < b;
  });
  vector<string> answer;                         //@ write
  for (auto& [key, x] : rest) {                  //@ write
    bool one = !key.empty() && abs(x) == 1;
    answer.push_back((one ? (x < 0 ? "-" : "") : to_string(x)) + key);
  }
  return answer;                                 //@ write
}

vector<string> workOut(string formula, string known, vector<int>& values) {
  unordered_map<string, int> value;              //@ begin
  for (size_t i = 0; i < values.size(); i++) value[known.substr(i, 1)] = values[i];   //@ begin
  vector<Node> nodes;                            //@ begin
  size_t at = 0;                                 //@ begin

  function<int()> sum, product, single;
  auto add = [&](string text, int left, int right) {
    nodes.push_back({text, left, right});        //@ begin
    return (int) nodes.size() - 1;               //@ begin
  };
  single = [&]() {
    string part;                                 //@ begin
    do part += formula[at++];                    //@ begin
    while (isdigit(part[0]) && at < formula.size() && isdigit(formula[at]));   //@ begin
    if (part != "(") return add(part, -1, -1);   //@ begin
    int inside = sum();
    at++;                                        // the closing bracket
    return inside;
  };
  product = [&]() {
    int left = single();                         //@ begin
    while (at < formula.size() && formula[at] == '*') {   //@ begin
      at++;
      int right = single();
      left = add("*", left, right);
    }
    return left;                                 //@ begin
  };
  sum = [&]() {
    int left = product();                        //@ begin
    while (at < formula.size() && (formula[at] == '+' || formula[at] == '-')) {   //@ begin
      string sign(1, formula[at++]);
      int right = product();
      left = add(sign, left, right);
    }
    return left;                                 //@ begin
  };

  using Use = function<void(int, const string&)>;
  function<void(int, const Use&)> terms = [&](int id, const Use& use) {
    const Node& tree = nodes[id];
    if (tree.left < 0) {
      if (isdigit(tree.text[0])) use(stoi(tree.text), "");   //@ leaf
      else if (value.count(tree.text)) use(value[tree.text], "");
      else use(1, tree.text);
    } else if (tree.text == "*") {
      terms(tree.left, [&](int x, const string& a) {   //@ meet
        terms(tree.right, [&](int y, const string& b) { use(x * y, a + b); });   //@ meet
      });
    } else {
      int turn = tree.text == "+" ? 1 : -1;      //@ left
      terms(tree.left, use);                     //@ left
      terms(tree.right, [&](int y, const string& b) { use(turn * y, b); });   //@ right
    }
  };

  int root = sum();                              //@ begin
  unordered_map<string, int> cards;              //@ begin
  terms(root, [&](int x, const string& letters) {
    string key = letters;                        //@ add
    sort(key.begin(), key.end());                //@ add
    cards[key] += x;                             //@ add
  });
  return write(cards);                           //@ write
}
`,
      },
    },
    {
      id: 'functions-that-return-piles',
      name: 'Three functions that hand back piles of cards',
      time: 'O(p · d · log p)', space: 'O(t · d)',
      growth: false,
      cost: 'p counts how often two cards meet, d is the number of letters on the longest card, and t the most cards at any moment. For 30 brackets with two terms each p is below 2,000, not a billion.',
      idea: [
        'Give every part of the formula the same kind of result: a pile of cards. On each card stand letters in dictionary order and their factor. A single letter is a pile with one card, and a number is a card without letters.',
        'Two piles can be put together like two numbers. For `+` lay them together and join equal cards. For `-` turn all signs of the right pile first. For `*` every card of the left pile meets every card of the right one, and equal results are joined at once.',
        'Three functions read the formula. The one for sums asks the one for products, which asks the one for single parts. That last one asks the one for sums again when it meets a bracket. So the rank of the signs is right by itself.',
      ],
      right: 'Each pile has the same value as its part of the formula, whatever the unknown letters stand for: that is true for a single part, and the three rules are the rules for adding, taking away and multiplying sums. Joining equal cards does not change the value, and it keeps one card for each set of letters. So the last pile is the whole formula, with every term once.',
      use: 'Whenever the grammar may grow, by powers, a minus in front or functions: each new rule gets a function or a few lines in one.',
      views: { tree: { type: 'tree', label: 'the formula as a tree' }, meet: { type: 'grid', look: 'table', label: 'cards that meet' }, pile: { type: 'items', label: 'the new pile' } },
      *steps({ formula, known, values }) {
        const value = valueOf(known, values), picture = drawn(parse(formula), value), ready = []
        const draw = (at, say, tone = {}, meet = { rows: [['']] }, cells = [], marks = {}) => ({ at, say, vars: {}, tree: { ...picture, tone: { kept: ready.filter((id) => !Object.values(tone).flat().includes(id)), ...tone } }, meet, pile: { cells, tone: marks } })
        const below = (id) => [id, ...picture.kids[id].flatMap(below)]
        yield draw('begin', `Each part of the tree will become a pile of cards, from the leaves up. ${knownText(value)}`)
        function* go(id) {
          const sign = picture.cells[id], kids = picture.kids[id]
          if (!kids.length) return pileOf(sign, value)
          const left = yield* go(kids[0]), right = yield* go(kids[1]), both = join(sign, left, right)
          const at = [...(kids.some((k) => !picture.kids[k].length) ? ['leaf'] : []), sign === '*' ? 'times' : 'plus']
          const [L, R] = [[...left], [...right]], gone = L.length * R.length - both.size, zero = [...both.values()].filter((x) => !x).length
          const meet = sign === '*'
            ? { rows: L.map(([a, x]) => R.map(([b, y]) => card([...a + b].sort().join(''), x * y))), left: L.map(([a, x]) => card(a, x)), top: R.map(([b, y]) => card(b, y)), tone: { now: L.flatMap((_, i) => R.map((_, k) => [i, k])) } }
            : { rows: [[...L.map(([a, x]) => card(a, x)), ...R.map(([b, y]) => card(b, sign === '-' ? -y : y))]], top: [...L.map((_, i) => (i ? '' : 'left')), ...R.map((_, i) => (i ? '' : 'right'))], tone: { pair: L.map((_, i) => [0, i]), now: R.map((_, k) => [0, L.length + k]) } }
          const melt = sign === '*' ? gone : L.length + R.length - both.size
          const say = sign === '*'
            ? `${L.length === 1 && R.length === 1 ? 'One card meets one card' : `${L.length} times ${R.length} cards meet`}: ${held(left)} times ${held(right)}.`
            : `${short(right)} ${sign === '-' ? 'is taken away from' : 'is added to'} ${short(left)}${sign !== '-' ? '' : R.length > 1 ? ', so the right cards change their sign' : ', so the right card changes its sign'}.`
          yield draw(at, `${say.length > 110 ? `Two piles with ${L.length} and ${R.length} cards are put together.` : say}${melt > 0 ? ` ${melt === 1 ? 'One card joins' : `${melt} cards join`} an equal one${zero ? `, and ${zero} ${zero === 1 ? 'gets' : 'get'} the factor 0` : ''}.` : ''}`,
            { now: [id], pair: kids }, meet, [...both].map(([a, x]) => card(a, x)), { now: range(0, both.size) })
          ready.push(...below(id).filter((k) => !ready.includes(k)))
          return both
        }
        const last = yield* go(0), all = written(last)
        yield draw('write', `The pile at the top is the whole formula. ${all.length ? 'Sort the cards: more letters first, then as in a dictionary.' : 'No card has a factor other than 0, so nothing is left.'}`, { good: [0] }, undefined, all, { good: range(0, all.length) })
        return all
      },
      code: {
        python: `
import re

def work_out(formula, known, values):
    value = dict(zip(known, values))             #@ begin
    parts = re.findall(r'\\d+|.', formula)[::-1]   #@ begin

    def single():
        part = parts.pop()
        if part == '(':
            pile = total()
            parts.pop()                          # the closing bracket
            return pile
        number = int(part) if part.isdigit() else value.get(part)   #@ leaf
        return {part: 1} if number is None else {'': number}   #@ leaf

    def product():
        left = single()
        while parts and parts[-1] == '*':
            parts.pop()                          #@ times
            right, both = single(), {}           #@ times
            for a, x in left.items():            #@ times
                for b, y in right.items():       #@ times
                    key = ''.join(sorted(a + b))   #@ times
                    both[key] = both.get(key, 0) + x * y   #@ times
            left = both                          #@ times
        return left

    def total():
        left = product()
        while parts and parts[-1] in '+-':
            turn = 1 if parts.pop() == '+' else -1   #@ plus
            for b, y in product().items():       #@ plus
                left[b] = left.get(b, 0) + turn * y   #@ plus
        return left

    pile, answer = total(), []
    for key in sorted(pile, key=lambda a: (-len(a), a)):   #@ write
        x = pile[key]                            #@ write
        factor = {1: '', -1: '-'}.get(x, str(x)) if key else str(x)   #@ write
        if x != 0:                               #@ write
            answer.append(factor + key)
    return answer                                #@ write
`,
        js: `
function workOut(formula, known, values) {
  const value = new Map([...known].map((x, i) => [x, values[i]]));   //@ begin
  const parts = formula.match(/\\d+|./g).reverse();   //@ begin
  const add = (pile, key, x) => pile.set(key, (pile.get(key) ?? 0) + x);

  function single() {
    const part = parts.pop();
    if (part === '(') {
      const pile = sum();
      parts.pop();                               // the closing bracket
      return pile;
    }
    const number = /\\d/.test(part) ? Number(part) : value.get(part);   //@ leaf
    return new Map([number === undefined ? [part, 1] : ['', number]]);   //@ leaf
  }

  function product() {
    let left = single();
    while (parts.at(-1) === '*') {
      parts.pop();                               //@ times
      const right = single(), both = new Map();  //@ times
      for (const [a, x] of left) {               //@ times
        for (const [b, y] of right) {            //@ times
          add(both, [...a + b].sort().join(''), x * y);   //@ times
        }
      }
      left = both;                               //@ times
    }
    return left;
  }

  function sum() {
    const left = product();
    while (parts.at(-1) === '+' || parts.at(-1) === '-') {
      const turn = parts.pop() === '+' ? 1 : -1;   //@ plus
      for (const [b, y] of product()) {          //@ plus
        add(left, b, turn * y);                  //@ plus
      }
    }
    return left;
  }

  return [...sum()].filter(([, x]) => x !== 0)   //@ write
    .sort(([a], [b]) => b.length - a.length || (a < b ? -1 : 1))   //@ write
    .map(([key, x]) => (key && Math.abs(x) === 1 ? (x < 0 ? '-' : '') : x) + key);   //@ write
}
`,
        java: `
import java.util.*;
import java.util.regex.*;
import java.util.stream.*;

class Solution {
  private static Deque<String> parts;
  private static Map<String, Integer> value;

  static String[] workOut(String formula, String known, int[] values) {
    value = new HashMap<>();                     //@ begin
    for (int i = 0; i < values.length; i++) value.put(known.substring(i, i + 1), values[i]);   //@ begin
    parts = Pattern.compile("\\\\d+|.").matcher(formula).results()   //@ begin
        .map(MatchResult::group).collect(Collectors.toCollection(ArrayDeque::new));   //@ begin
    Map<String, Integer> pile = sum();
    return pile.keySet().stream().filter((key) -> pile.get(key) != 0)   //@ write
        .sorted(Comparator.comparing((String key) -> -key.length())   //@ write
            .thenComparing(Comparator.naturalOrder()))   //@ write
        .map((key) -> {                          //@ write
          int x = pile.get(key);                 //@ write
          if (key.isEmpty() || Math.abs(x) != 1) return x + key;   //@ write
          return (x < 0 ? "-" : "") + key;
        }).toArray(String[]::new);               //@ write
  }

  private static Map<String, Integer> sum() {
    Map<String, Integer> left = product();
    while ("+".equals(parts.peek()) || "-".equals(parts.peek())) {
      int turn = parts.poll().equals("+") ? 1 : -1;   //@ plus
      product().forEach((b, y) -> left.merge(b, turn * y, Integer::sum));   //@ plus
    }
    return left;
  }

  private static Map<String, Integer> product() {
    Map<String, Integer> left = single();
    while ("*".equals(parts.peek())) {
      parts.poll();                              //@ times
      Map<String, Integer> right = single(), both = new HashMap<>();   //@ times
      for (String a : left.keySet()) {           //@ times
        for (String b : right.keySet()) {        //@ times
          char[] letters = (a + b).toCharArray();   //@ times
          Arrays.sort(letters);                  //@ times
          both.merge(new String(letters), left.get(a) * right.get(b), Integer::sum);   //@ times
        }
      }
      left = both;                               //@ times
    }
    return left;
  }

  private static Map<String, Integer> single() {
    String part = parts.poll();
    if (part.equals("(")) {
      Map<String, Integer> pile = sum();
      parts.poll();                              // the closing bracket
      return pile;
    }
    boolean digits = Character.isDigit(part.charAt(0));   //@ leaf
    Integer number = digits ? Integer.valueOf(part) : value.get(part);   //@ leaf
    Map<String, Integer> pile = new HashMap<>();   //@ leaf
    pile.put(number == null ? part : "", number == null ? 1 : number);   //@ leaf
    return pile;                                 //@ leaf
  }
}
`,
        cpp: `
#include <algorithm>
#include <map>
#include <string>
#include <unordered_map>
#include <vector>
using namespace std;

using Pile = unordered_map<string, int>;

struct Reader {
  string formula;
  map<char, int> value;
  size_t at = 0;

  bool sees(char sign) { return at < formula.size() && formula[at] == sign; }

  Pile single() {
    char part = formula[at++];
    if (part == '(') {
      Pile pile = sum();
      at++;                                      // the closing bracket
      return pile;
    }
    if (isdigit(part)) {                         //@ leaf
      int number = part - '0';
      while (at < formula.size() && isdigit(formula[at])) {
        number = number * 10 + formula[at++] - '0';
      }
      return {{"", number}};
    }
    if (value.count(part)) return {{"", value[part]}};
    return {{string(1, part), 1}};
  }

  Pile product() {
    Pile left = single();
    while (sees('*')) {
      at++;                                      //@ times
      Pile right = single(), both;               //@ times
      for (auto& [a, x] : left) {                //@ times
        for (auto& [b, y] : right) {             //@ times
          string key = a + b;                    //@ times
          sort(key.begin(), key.end());          //@ times
          both[key] += x * y;                    //@ times
        }
      }
      left = move(both);                         //@ times
    }
    return left;
  }

  Pile sum() {
    Pile left = product();
    while (sees('+') || sees('-')) {
      int turn = formula[at++] == '+' ? 1 : -1;   //@ plus
      for (auto& [b, y] : product()) left[b] += turn * y;   //@ plus
    }
    return left;
  }
};

vector<string> workOut(string formula, string known, vector<int>& values) {
  Reader reader;                                 //@ begin
  reader.formula = formula;                      //@ begin
  for (size_t i = 0; i < values.size(); i++) reader.value[known[i]] = values[i];   //@ begin
  vector<pair<string, int>> cards;
  for (auto& [key, x] : reader.sum()) if (x) cards.push_back({key, x});
  sort(cards.begin(), cards.end(), [](auto& p, auto& q) {   //@ write
    const string &a = p.first, &b = q.first;
    return a.size() != b.size() ? a.size() > b.size() : a < b;
  });
  vector<string> answer;                         //@ write
  for (auto& [key, x] : cards) {                 //@ write
    bool one = !key.empty() && abs(x) == 1;
    answer.push_back((one ? (x < 0 ? "-" : "") : to_string(x)) + key);
  }
  return answer;                                 //@ write
}
`,
      },
    },
    {
      id: 'two-stacks-of-piles-and-signs',
      name: 'One walk with two stacks',
      time: 'O(p · d · log p)', space: 'O(t · d)',
      growth: false,
      cost: 'The walk itself takes one step for each sign. All the work is in the p meetings of two cards with up to d letters. Nothing calls itself, so brackets inside brackets cost no call stack.',
      idea: [
        'Read the formula once from left to right. One stack holds the piles that wait, the other one the signs and the opening brackets that wait.',
        'A letter or a number becomes a pile with a single card. Before a new sign is put down, every waiting sign of the same or a higher rank is worked out: take off two piles, put them together, and lay the new pile back. A closing bracket works out everything down to its opening one.',
        'This is the calculator with two stacks. Only the values are new: piles of joined cards instead of numbers. So the stacks decide when two parts are put together, and the piles decide how.',
      ],
      right: 'A waiting sign is worked out exactly when its right side is complete: the next sign binds no stronger, or the bracket or the formula ends. So each sign gets the two piles that belong to it, from left to right within a rank. And a pile always has the value of the part it stands for, since equal cards are joined and nothing else is changed.',
      use: 'When the formula can be deeply nested or comes in piece by piece. The same two stacks work for any kind of value that can be added and multiplied.',
      views: { formula: { type: 'grid', label: 'formula' }, signs: { type: 'stack', label: 'signs that wait' }, piles: { type: 'stack', label: 'piles that wait' } },
      *steps({ formula, known, values }) {
        const value = valueOf(known, values), parts = partsOf(formula), rank = { '+': 1, '-': 1, '*': 2 }, piles = [], signs = []
        const wide = 9, place = (i) => [i / wide | 0, i % wide], rows = range(0, Math.ceil(parts.length / wide)).map((k) => range(0, wide).map((i) => parts[k * wide + i] ?? ''))
        const draw = (at, say, seen, now = [], tone = {}) => ({ at, say, vars: {}, formula: { rows, tone: { gone: range(0, seen).filter((i) => !now.includes(i)).map(place), now: now.map(place) } }, signs: { cells: [...signs] }, piles: { cells: piles.map(short), tone } })
        yield draw('begin', `Both stacks are empty, and the walk begins at the left end. ${knownText(value)}`, 0)
        let fresh = [], marks = new Set()
        function* flush() {
          if (!fresh.length) return
          const text = fresh.map((i) => parts[i]).join(' ')
          yield draw([...marks], `Read ${text.length > 60 ? `${fresh.length} parts` : text}. Nothing can be worked out yet.`, fresh[0], fresh)
          fresh = []
          marks = new Set()
        }
        function* work(why, i, mark, after) {
          const sign = signs.pop(), right = piles.pop(), left = piles.pop(), both = join(sign, left, right)
          piles.push(both)
          after()
          const say = `${why}: ${held(left)} ${sign === '*' ? 'times' : sign === '+' ? 'plus' : 'minus'} ${held(right)} is ${short(both)}.`
          yield draw([mark, 'join', sign === '*' ? 'times' : 'plus'], say.length > 165 ? `${why}: two piles become one with ${both.size} cards.` : say, i, i < parts.length ? [i] : [], { now: [piles.length - 1] })
        }
        for (const [i, part] of parts.entries()) {
          const due = () => (part === ')' ? signs.at(-1) !== '(' : rank[signs.at(-1)] >= rank[part])
          const after = () => { if (!due()) { if (part === ')') signs.pop(); else signs.push(part) } }
          if (part === ')' || rank[part]) {
            if (due()) {
              yield* flush()
              const why = part === ')' ? 'The bracket closes' : `The ${part} does not bind stronger than the ${signs.at(-1)} before it`
              for (let more = true; more;) { more = false; yield* work(why, i, part === ')' ? 'close' : 'sign', () => { more = due(); after() }) }
              continue
            }
            after()
          } else if (part === '(') signs.push(part)
          else piles.push(pileOf(part, value))
          fresh.push(i)
          marks.add(part === ')' ? 'close' : part === '(' ? 'open' : rank[part] ? 'sign' : 'leaf')
        }
        yield* flush()
        while (signs.length) yield* work('The formula is over', parts.length, 'rest', () => {})
        const all = written(piles[0])
        yield draw('write', all.length ? 'One pile is left. Sort its cards: more letters first, then as in a dictionary.' : 'One pile is left, and all its factors are 0. So the list is empty.', parts.length, [], { good: [0] })
        return all
      },
      code: {
        python: `
import re

def work_out(formula, known, values):
    value = dict(zip(known, values))             #@ begin
    rank = {'+': 1, '-': 1, '*': 2, '(': 0}      #@ begin
    piles, signs = [], []                        #@ begin

    def join():
        sign, right, left = signs.pop(), piles.pop(), piles.pop()   #@ join
        if sign == '*':
            both = {}                            #@ times
            for a, x in left.items():            #@ times
                for b, y in right.items():       #@ times
                    key = ''.join(sorted(a + b))   #@ times
                    both[key] = both.get(key, 0) + x * y   #@ times
            piles.append(both)                   #@ times
        else:
            for b, y in right.items():           #@ plus
                left[b] = left.get(b, 0) + (y if sign == '+' else -y)   #@ plus
            piles.append(left)                   #@ plus

    for part in re.findall(r'\\d+|.', formula):
        if part == '(':
            signs.append(part)                   #@ open
        elif part == ')':
            while signs[-1] != '(':              #@ close
                join()
            signs.pop()                          #@ close
        elif part in rank:
            while signs and rank[signs[-1]] >= rank[part]:   #@ sign
                join()
            signs.append(part)                   #@ sign
        else:
            number = int(part) if part.isdigit() else value.get(part)   #@ leaf
            piles.append({part: 1} if number is None else {'': number})   #@ leaf
    while signs:
        join()                                   #@ rest

    pile, answer = piles[0], []                  #@ write
    for key in sorted(pile, key=lambda a: (-len(a), a)):   #@ write
        x = pile[key]                            #@ write
        factor = {1: '', -1: '-'}.get(x, str(x)) if key else str(x)   #@ write
        if x != 0:                               #@ write
            answer.append(factor + key)
    return answer                                #@ write
`,
        js: `
function workOut(formula, known, values) {
  const value = new Map([...known].map((x, i) => [x, values[i]]));   //@ begin
  const rank = { '+': 1, '-': 1, '*': 2, '(': 0 };   //@ begin
  const piles = [], signs = [];                  //@ begin
  const add = (pile, key, x) => pile.set(key, (pile.get(key) ?? 0) + x);

  function join() {
    const sign = signs.pop(), right = piles.pop(), left = piles.pop();   //@ join
    if (sign === '*') {
      const both = new Map();                    //@ times
      for (const [a, x] of left) {               //@ times
        for (const [b, y] of right) {            //@ times
          add(both, [...a + b].sort().join(''), x * y);   //@ times
        }
      }
      piles.push(both);                          //@ times
    } else {
      for (const [b, y] of right) {              //@ plus
        add(left, b, sign === '+' ? y : -y);     //@ plus
      }
      piles.push(left);                          //@ plus
    }
  }

  for (const part of formula.match(/\\d+|./g)) {
    if (part === '(') {
      signs.push(part);                          //@ open
    } else if (part === ')') {
      while (signs.at(-1) !== '(') {             //@ close
        join();
      }
      signs.pop();                               //@ close
    } else if (part in rank) {
      while (signs.length && rank[signs.at(-1)] >= rank[part]) {   //@ sign
        join();
      }
      signs.push(part);                          //@ sign
    } else {
      const number = /\\d/.test(part) ? Number(part) : value.get(part);   //@ leaf
      piles.push(new Map([number === undefined ? [part, 1] : ['', number]]));   //@ leaf
    }
  }
  while (signs.length) {
    join();                                      //@ rest
  }

  return [...piles[0]].filter(([, x]) => x !== 0)   //@ write
    .sort(([a], [b]) => b.length - a.length || (a < b ? -1 : 1))   //@ write
    .map(([key, x]) => (key && Math.abs(x) === 1 ? (x < 0 ? '-' : '') : x) + key);   //@ write
}
`,
        java: `
import java.util.*;

class Solution {
  static String[] workOut(String formula, String known, int[] values) {
    Map<Character, Integer> value = new HashMap<>();   //@ begin
    for (int i = 0; i < values.length; i++) value.put(known.charAt(i), values[i]);   //@ begin
    Deque<Map<String, Integer>> piles = new ArrayDeque<>();   //@ begin
    Deque<Character> signs = new ArrayDeque<>();   //@ begin
    for (int i = 0; i < formula.length(); i++) {
      char part = formula.charAt(i);
      if (part == '(') {
        signs.push(part);                        //@ open
      } else if (part == ')') {
        while (signs.peek() != '(') {            //@ close
          join(piles, signs.pop());
        }
        signs.pop();                             //@ close
      } else if (rank(part) > 0) {
        while (!signs.isEmpty() && rank(signs.peek()) >= rank(part)) {   //@ sign
          join(piles, signs.pop());
        }
        signs.push(part);                        //@ sign
      } else {
        Integer number = value.get(part);        //@ leaf
        if (Character.isDigit(part)) {           //@ leaf
          int from = i;
          while (i + 1 < formula.length() && Character.isDigit(formula.charAt(i + 1))) i++;
          number = Integer.valueOf(formula.substring(from, i + 1));
        }
        Map<String, Integer> pile = new HashMap<>();   //@ leaf
        pile.put(number == null ? "" + part : "", number == null ? 1 : number);   //@ leaf
        piles.push(pile);                        //@ leaf
      }
    }
    while (!signs.isEmpty()) {
      join(piles, signs.pop());                  //@ rest
    }

    Map<String, Integer> pile = piles.pop();     //@ write
    return pile.keySet().stream().filter((key) -> pile.get(key) != 0)   //@ write
        .sorted(Comparator.comparing((String key) -> -key.length())   //@ write
            .thenComparing(Comparator.naturalOrder()))   //@ write
        .map((key) -> {                          //@ write
          int x = pile.get(key);                 //@ write
          if (key.isEmpty() || Math.abs(x) != 1) return x + key;   //@ write
          return (x < 0 ? "-" : "") + key;
        }).toArray(String[]::new);               //@ write
  }

  private static int rank(char sign) {
    return sign == '*' ? 2 : sign == '+' || sign == '-' ? 1 : 0;
  }

  private static void join(Deque<Map<String, Integer>> piles, char sign) {
    Map<String, Integer> right = piles.pop(), left = piles.pop();   //@ join
    if (sign == '*') {
      Map<String, Integer> both = new HashMap<>();   //@ times
      for (String a : left.keySet()) {           //@ times
        for (String b : right.keySet()) {        //@ times
          char[] letters = (a + b).toCharArray();   //@ times
          Arrays.sort(letters);                  //@ times
          both.merge(new String(letters), left.get(a) * right.get(b), Integer::sum);   //@ times
        }
      }
      piles.push(both);                          //@ times
    } else {
      right.forEach((b, y) -> left.merge(b, sign == '+' ? y : -y, Integer::sum));   //@ plus
      piles.push(left);                          //@ plus
    }
  }
}
`,
        cpp: `
#include <algorithm>
#include <map>
#include <string>
#include <unordered_map>
#include <vector>
using namespace std;

using Pile = unordered_map<string, int>;

int rankOf(char sign) {
  return sign == '*' ? 2 : sign == '+' || sign == '-' ? 1 : 0;
}

void join(vector<Pile>& piles, vector<char>& signs) {
  char sign = signs.back();                      //@ join
  Pile right = move(piles.back());               //@ join
  signs.pop_back();                              //@ join
  piles.pop_back();                              //@ join
  Pile& left = piles.back();                     //@ join
  if (sign == '*') {
    Pile both;                                   //@ times
    for (auto& [a, x] : left) {                  //@ times
      for (auto& [b, y] : right) {               //@ times
        string key = a + b;                      //@ times
        sort(key.begin(), key.end());            //@ times
        both[key] += x * y;                      //@ times
      }
    }
    left = move(both);                           //@ times
  } else {
    for (auto& [b, y] : right) {                 //@ plus
      left[b] += sign == '+' ? y : -y;           //@ plus
    }
  }
}

vector<string> workOut(string formula, string known, vector<int>& values) {
  map<char, int> value;                          //@ begin
  for (size_t i = 0; i < values.size(); i++) value[known[i]] = values[i];   //@ begin
  vector<Pile> piles;                            //@ begin
  vector<char> signs;                            //@ begin
  for (size_t i = 0; i < formula.size(); i++) {
    char part = formula[i];
    if (part == '(') {
      signs.push_back(part);                     //@ open
    } else if (part == ')') {
      while (signs.back() != '(') {              //@ close
        join(piles, signs);
      }
      signs.pop_back();                          //@ close
    } else if (rankOf(part)) {
      while (!signs.empty() && rankOf(signs.back()) >= rankOf(part)) {   //@ sign
        join(piles, signs);
      }
      signs.push_back(part);                     //@ sign
    } else {
      string key;                                //@ leaf
      int number = 1;                            //@ leaf
      if (isdigit(part)) {                       //@ leaf
        number = part - '0';
        while (i + 1 < formula.size() && isdigit(formula[i + 1])) {
          number = number * 10 + formula[++i] - '0';
        }
      } else if (value.count(part)) {
        number = value[part];
      } else {
        key = part;
      }
      piles.push_back({{key, number}});          //@ leaf
    }
  }
  while (!signs.empty()) {
    join(piles, signs);                          //@ rest
  }

  vector<pair<string, int>> cards;               //@ write
  for (auto& [key, x] : piles[0]) if (x) cards.push_back({key, x});   //@ write
  sort(cards.begin(), cards.end(), [](auto& p, auto& q) {   //@ write
    const string &a = p.first, &b = q.first;
    return a.size() != b.size() ? a.size() > b.size() : a < b;
  });
  vector<string> answer;                         //@ write
  for (auto& [key, x] : cards) {                 //@ write
    bool one = !key.empty() && abs(x) == 1;
    answer.push_back((one ? (x < 0 ? "-" : "") : to_string(x)) + key);
  }
  return answer;                                 //@ write
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Keeps the letters in the order they came', js: slip({ letters: 'a + b' }) },
    { name: 'Turns only the first term behind a minus', js: slip({ turn: "sign === '-' && !count ? -y : y" }) },
    { name: 'Sorts like a dictionary only', js: slip({ sort: '(a < b ? -1 : 1)' }) },
    { name: 'Writes terms with the factor 0', js: slip({ keep: '' }) },
    { name: 'Takes the value 0 for unknown', js: slip({ leaf: '(value.get(part) || undefined)' }) },
    { name: 'Works from right to left', js: slip({ keeps: '>' }) },
    { name: 'Knows no rank of the signs', js: slip({ times: 1 }) },
    { name: 'Writes no 1 at all, also without letters', js: slip({ one: '' }) },
  ],
  mistakes: [
    { title: 'Two names for the same product', text: 'p·q and q·p are one term, but as texts they differ. Sort the letters of every new product before you look for an equal one. Then equal products have equal texts, and a hash map finds them.', wrong: 'Keeps the letters in the order they came', shows: { formula: 'p*q*p-q*p*p+p', known: '', values: [] } },
    { title: 'A minus that reaches one term only', text: 'A minus before a bracket turns every term inside. This goes right by itself when the whole bracket is one value and is taken away as a whole. It goes wrong when you cross out the brackets and only copy the sign.', wrong: 'Turns only the first term behind a minus', shows: { formula: '9-(x-4-y)', known: '', values: [] } },
    { title: 'The value 0 is a value', text: 'A question such as “does this letter have a value?” must not be answered by the value itself. In many languages 0 counts as no, and then the letter stays in the formula. Ask whether the letter is in the table.', wrong: 'Takes the value 0 for unknown', shows: { formula: '(u+v)*u', known: 'v', values: [0] } },
    { title: 'Terms that have cancelled out', text: 'When equal terms cancel each other, their card stays in the pile with the factor 0. It must not be written. Look at it only at the very end: on the way a later term can still bring the card back to life.', wrong: 'Writes terms with the factor 0', shows: { formula: '0*(s+t)+s*0', known: '', values: [] } },
  ],
  questions: [
    { q: 'How would I add powers, such as w^3?', a: 'Give `^` a rank above `*` and multiply the pile by itself that many times. The exponent has to be a plain number, so check that its pile has no card with letters.' },
    { q: 'Why not put numbers in for the letters and work backwards?', a: 'That is possible for one letter: a few values fix all factors. With several letters you need as many clever values as there can be terms, and then a system of equations. Carrying the terms along is less work here.' },
    { q: 'Could a card store counts of letters instead of a text?', a: 'Yes, 26 small counts are just as good, and then multiplying means adding counts. A sorted text is shorter for few letters and is already what you have to write at the end.' },
    { q: 'What about a minus at the very beginning?', a: 'It does not come up here. To allow it, lay down a pile with the number 0 whenever a minus follows an opening bracket or the start. Then it is a normal minus between two parts.' },
    { q: 'Why is a bracket worth a whole pile and not just a text?', a: 'A text such as w+h would have to be read again at the next sign, and w+h times 3 is not w+h*3. A pile is closed: nothing inside can be torn apart by a sign outside.' },
  ],
  related: ['calculator-with-brackets', 'turn-a-formula-into-postfix', 'work-out-a-postfix-row'],
}
