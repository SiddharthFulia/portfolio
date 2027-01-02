const MOST = 1000000000000000
const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const counted = (n) => `${n.toLocaleString('en-US')} ${n === 1 ? 'letter' : 'letters'}`

// What a reader of a note does, one thing after the other
function* reading(note) {
  const open = []
  let number = 0
  for (let i = 0; i < note.length; i++) {
    const sign = note[i], top = open.at(-1)
    if (/\d/.test(sign)) number = 10 * number + Number(sign)
    else if (sign === '[') { open.push({ at: i, left: number }); yield { does: 'open', left: number, open }; number = 0 }
    else if (sign === ']') { if (--top.left > 0) { i = top.at; yield { does: 'back', left: top.left, open } } else { open.pop(); yield { does: 'close', open } } }
    else { for (let k = Math.max(number, 1); k > 0; k--) yield { does: 'letter', sign, open }; number = 0 }
  }
}
// The first letters of what a note stands for, never more than `most`
function written(note, most) {
  let out = ''
  for (const { sign } of reading(note)) { if (sign) out += sign; if (out.length === most) break }
  return out
}

// Fingerprints for the pictures and for checking the answers, with other primes than in the solutions
const M = 94906249, N = 94906247, NONE = { a: 0, b: 0, u: 1, v: 1, size: 0 }
const join = (x, y) => ({ a: (x.a * y.u + y.a) % M, b: (x.b * y.v + y.b) % N, u: (x.u * y.u) % M, v: (x.v * y.v) % N, size: x.size + y.size })
const copies = (x, times) => { let all = NONE; for (; times > 0; times = Math.floor(times / 2)) { if (times % 2) all = join(all, x); x = join(x, x) } return all }
const newPart = (times = 1) => ({ times, items: [], upTo: [NONE] })
const put = (part, item) => { part.items.push(item); part.upTo.push(join(part.upTo.at(-1), copies(item.one, item.times))) }
const letterItem = (sign, times) => ({ label: sign, one: { a: sign.charCodeAt(0), b: sign.charCodeAt(0), u: 7919, v: 104729, size: 1 }, times })
function fold(note) {
  const open = [newPart()], starts = []
  let number = 0
  for (const [i, sign] of [...note].entries()) {
    if (/\d/.test(sign)) { number = 10 * number + Number(sign); continue }
    if (sign === '[') { open.push(newPart(number)); starts.push(i) }
    else if (sign === ']') { const inner = open.pop(); put(open.at(-1), { label: note.slice(starts.pop(), i + 1), one: inner.upTo.at(-1), times: inner.times, inner }) }
    else put(open.at(-1), letterItem(sign, Math.max(number, 1)))
    number = 0
  }
  return open[0]
}
// The fingerprint of the first m letters, and a note for just these letters
function beginning(part, m) {
  const short = (times, { label, inner }) => `${times > 1 || inner ? times : ''}${label}`
  let used = ''
  let all = NONE
  while (m > 0) {
    let k = 0
    while (k < part.items.length && part.upTo[k + 1].size <= m) k++
    all = join(all, part.upTo[k])
    m -= part.upTo[k].size
    used += part.items.slice(0, k).map((item) => short(item.times, item)).join('')
    if (!m) break
    const item = part.items[k], { one, inner } = item, times = Math.floor(m / one.size)
    if (times) { all = join(all, copies(one, times)); used += short(times, item) }
    m %= one.size
    part = inner
  }
  return { all, used }
}
const same = (x, y) => x.a === y.a && x.b === y.b && x.size === y.size
function place({ first, second }) {
  const one = fold(first), two = fold(second), sizes = [one, two].map((part) => part.upTo.at(-1).size)
  let low = 0, high = Math.min(...sizes)
  while (low < high) { const middle = Math.ceil((low + high) / 2); if (same(beginning(one, middle).all, beginning(two, middle).all)) low = middle; else high = middle - 1 }
  return low === sizes[0] && low === sizes[1] ? 0 : low + 1
}

// Two notes for the same text, folded in different ways. At most `n` signs and `most` letters.
function twins(r, n, most) {
  let one = r.word(2, 'ab'), two = one, size = 2
  for (let tries = 0; tries < 60; tries++) {
    const k = r.int(2, 4), x = r.pick(['a', 'b', 'c']), way = r.int(0, 3)
    const [a, b, long] = way === 0 ? [`${k}[${one}]`, k === 4 ? `2[2[${two}]]` : `${k}[${two}]`, size * k]
      : way === 1 ? [`${k}[${x}${one}]`, `${x}${k - 1}[${two}${x}]${two}`, (size + 1) * k]
        : way === 2 ? [`${one}${k}[${one}]`, `${k + 1}[${two}]`, size * (k + 1)] : [`${one}${x.repeat(k)}`, `${two}${k}${x}`, size + k]
    if (Math.max(a.length, b.length) > n || long > most) continue
    ;[one, two] = r.chance(0.5) ? [a, b] : [b, a]
    size = long
  }
  return [one, two]
}
// Both notes stand for d letters c more, one has them one by one and is n signs long then
const filled = (n, [one, two]) => { const d = n - two.length; return d > 0 && one.length + `${d}c`.length <= n ? [`${one}${d}c`, `${two}${'c'.repeat(d)}`] : [one, two] }
// A text without a piece that comes three times in a row, and the same with a and b changed over
const thue = (n, x = 'a', y = 'b') => range(0, n).map((i) => (i.toString(2).replace(/0/g, '').length % 2 ? y : x)).join('')

// The quick solution in JavaScript. Some of the mistakes are made out of it below.
const QUICK = `
const P = 1000000007, Q = 1000000009, B = 911382323, C = 972663749;
const NONE = [0, 0, 1, 1, 0];  // two fingerprints, two powers, number of letters

// (x * y) % prime without leaving the range of exact numbers
const times = (x, y, prime) => {
  const rest = (Math.imul(x, y) - Math.imul(Math.floor((x * y) / prime), prime)) | 0;
  return rest < 0 ? rest + prime : rest >= prime ? rest - prime : rest;
};
const join = (x, y) => [
  (times(x[0], y[2], P) + y[0]) % P,
  (times(x[1], y[3], Q) + y[1]) % Q,
  times(x[2], y[2], P),
  times(x[3], y[3], Q),
  x[4] + y[4],
];
const repeat = (x, copies) => {
  let all = NONE;
  for (; copies > 0; copies >>= 1) {                      //@ add
    if (copies & 1) all = join(all, x);                   //@ add
    x = join(x, x);                                       //@ add
  }
  return all;
};

const fold = (note) => {
  const open = [{ copies: 1, one: [], inner: [], upTo: [NONE] }];
  let number = 0;
  for (const sign of note) {
    if (sign >= '0' && sign <= '9') {
      number = 10 * number + Number(sign);
      continue;
    }
    if (sign === '[') {                                   //@ open
      open.push({ copies: number, one: [], inner: [], upTo: [NONE] });  //@ open
    } else {
      let inner = null, one = [sign.charCodeAt(0), sign.charCodeAt(0), B, C, 1];  //@ letter
      let copies = Math.max(number, 1);                   //@ letter
      if (sign === ']') {
        inner = open.pop();                               //@ close
        one = inner.upTo.at(-1);                          //@ close
        copies = inner.copies;                            //@ close
      }
      const part = open.at(-1);                           //@ add
      part.one.push(one);                                 //@ add
      part.inner.push(inner);                             //@ add
      part.upTo.push(join(part.upTo.at(-1), repeat(one, copies)));  //@ add
    }
    number = 0;
  }
  return open[0];
};

const beginning = (part, m) => {
  let all = NONE;
  while (m > 0) {                                         //@ walk
    let k = 0;                                            //@ walk
    while (k < part.one.length && part.upTo[k + 1][4] <= m) k++;  //@ walk
    all = join(all, part.upTo[k]);                        //@ walk
    m -= part.upTo[k][4];                                 //@ walk
    if (m > 0) {                                          //@ walk
      const one = part.one[k], size = one[4];
      all = join(all, repeat(one, Math.floor(m / size)));
      m %= size;
      part = part.inner[k];
    }
  }
  return all;
};

function firstDifference(first, second) {
  const one = fold(first), two = fold(second);
  const sizes = [one.upTo.at(-1)[4], two.upTo.at(-1)[4]];
  let low = 0, high = Math.min(...sizes);                 //@ begin
  while (low < high) {
    const middle = Math.floor((low + high + 1) / 2);      //@ half
    const x = beginning(one, middle), y = beginning(two, middle);
    if (x[0] === y[0] && x[1] === y[1]) low = middle;     //@ agree
    else high = middle - 1;                               //@ differ
  }
  return low === sizes[0] && low === sizes[1] ? 0 : low + 1;  //@ end
}
`
const plain = QUICK.replace(/ *\/\/@.*$/gm, '')

export default {
  rank: 6028,
  title: 'First place where two folded texts differ',
  known: ['rolling hash', 'hash of nested repeats'],
  also: ['compare two compressed strings with nested brackets', 'longest common prefix of run-length grammars', 'first mismatch of two decoded strings'],
  level: 'very hard',
  sections: ['two-pointers', 'stacks-and-queues'],
  parts: { 'advanced-strings': 'rolling-hash', 'two-pointers': 'side-by-side', 'stacks-and-queues': 'brackets-and-expressions' },
  tags: ['rolling hash', 'binary search', 'stack', 'two pointers'],
  topics: ['stacks', 'searching', 'hash-tables'],
  about: 'Two short notes such as 3[ab2c] stand for light signals over millions of years. In which second do they differ for the first time?',

  task: [
    'Two lighthouses flash by a program. Each small letter is a signal of one second. To keep the notes short, a number says how often the next letter or the next pair of brackets comes: `3[ab2c]` stands for abccabccabcc. Brackets may stand inside brackets.',
    'Both lamps are switched on at the same moment, one with the note `first`, the other with the note `second`. Return the number of the first second in which they do not show the same, counted from 1. If one program ends before the other and all was equal up to there, that is the second after its end. Return 0 if both show the same from beginning to end.',
    'The notes are always correct: each pair of brackets has a number in front of it and is not empty. A number before a single letter may be missing, then the letter comes once.',
  ],
  call: {
    name: 'firstDifference',
    takes: {
      first: { type: 'string', label: 'First note', least: 1, upTo: 5000, most: 10, letters: 'a-z0-9\\[\\]', lettersSay: 'only small letters, digits and the brackets [ ]' },
      second: { type: 'string', label: 'Second note', least: 1, upTo: 5000, most: 10, letters: 'a-z0-9\\[\\]', lettersSay: 'only small letters, digits and the brackets [ ]' },
    },
    gives: 'long',
    valid(input) {
      for (const [name, note] of [['First note', input.first], ['Second note', input.second]]) {
        if (/\d\]|\d$/.test(note)) return `${name}: after each number there must be a letter or an opening bracket.`
        if (/(^|\D)0/.test(note)) return `${name}: numbers begin with 1 to 9.`
        if (/(^|[^\d])\[/.test(note)) return `${name}: before each opening bracket there must be a number.`
        if (/\[\]/.test(note)) return `${name}: no pair of brackets may be empty.`
        if ((note.match(/\d+/g) ?? []).some((number) => Number(number) > 1e9)) return `${name}: each number is 1,000,000,000 at most.`
        let depth = 0
        for (const sign of note) { depth += sign === '[' ? 1 : sign === ']' ? -1 : 0; if (depth < 0) break }
        if (depth) return `${name}: each opening bracket needs a closing one.`
        if (fold(note).upTo.at(-1).size > MOST) return `${name}: written out it may have at most 1,000,000,000,000,000 letters.`
      }
    },
  },
  examples: [
    { in: { first: '2[ab2c]', second: 'abc2[cab]' }, out: 8, why: 'Written out they are abccabcc and abccabcab. Seven letters agree, then c meets a.' },
    { in: { first: '6[ok]', second: 'o5[ko]k' }, out: 0, why: 'Both stand for okokokokokok. The brackets begin at different places, but that is not seen in the light.' },
    { in: { first: '12x', second: '4[3x]x' }, out: 13, why: 'The first one is x for 12 seconds and then goes out, the second one for 13.' },
  ],
  limits: [
    { is: 'Notes of 1 to 5,000 signs', so: 'There can be more than a thousand brackets inside each other. A function that calls itself for each of them stops with an error in Python.' },
    { is: 'At most 1,000,000,000,000,000 seconds', met: ({ first, second }) => [first, second].some((note) => fold(note).upTo.at(-1).size === MOST), so: 'That is more than 30 million years. You cannot write the signals out, and you cannot go through them one by one.' },
    { is: 'Numbers from 1 to 1,000,000,000', met: ({ first, second }) => /(^|\D)1000000000\D/.test(first + second), so: 'A number can have ten digits, and it can stand before a bracket or before a single letter.' },
  ],
  hints: [
    'If the two agree in the first m letters, they agree in every shorter beginning as well. So the question can be answered by halving, if you can compare two beginnings quickly.',
    'Two long texts can be compared by their fingerprints. From the fingerprints of x and y you get the one of x and y one behind the other. How do you get the one of a billion copies with about 30 such steps?',
    'Give each pair of brackets its length and its fingerprint, and keep them for each beginning of its content. A beginning of the whole text then is some whole parts, some whole copies, and a beginning inside one pair of brackets.',
  ],
  asks: {
    views: { one: { type: 'row', label: '2[ab2c] written out', index: false }, two: { type: 'row', label: 'abc2[cab] written out', index: false } },
    *steps() {
      const one = 'abccabcc', two = 'abccabcab'
      const draw = (say, a = {}, b = {}) => ({ say, one: { cells: one, tone: a }, two: { cells: two, tone: b } })
      yield draw('In 2[ab2c] the brackets hold a, b and two c. All of it comes twice.', { now: range(0, 4), pair: range(4, 8) })
      yield draw('In abc2[cab] three letters come once, then cab twice.', {}, { now: range(0, 3), pair: range(3, 9) })
      yield draw('Side by side seven letters agree, though the brackets begin at different places.', { good: range(0, 7) }, { good: range(0, 7) })
      yield draw('In second 8 a c meets an a. The answer is 8.', { good: range(0, 7), bad: [7] }, { good: range(0, 7), bad: [7] })
    },
  },
  hidden: [
    { name: 'One signal each', in: { first: 'a', second: 'a' }, breaks: 'Searching for a difference where there is none.' },
    { name: 'The first second', in: { first: 'x2y', second: 'y2x' }, breaks: 'Counting from 0. The very first signals differ, and that is second 1.', catches: ['Counts the seconds from 0'] },
    { name: 'A number before a single letter', in: { first: '3[a2b]', second: 'abbabba2b' }, breaks: 'Reading a number only if a bracket follows. `2b` stands for two b.', catches: ['Skips numbers before single letters', 'Compares the notes sign by sign'] },
    { name: 'Brackets at different places', in: { first: 'ab4[cab]c', second: '5[abc]' }, breaks: 'Comparing bracket with bracket. Both show abc five times.', catches: ['Compares the notes sign by sign', 'Leaves out what follows whole copies'] },
    { name: 'One is the beginning of the other', in: { first: '10[ab]', second: '5[abab]a' }, breaks: 'Saying 0 because nothing differs. The first lamp goes out after 20 seconds, the second one shines on.', catches: ['Forgets that one may end first', 'Takes only the last digit of a number'] },
    { name: 'Brackets inside brackets', in: { first: '2[2[2[ab]c]d]', second: 'ababcababcd2[2[ab]c]c' }, breaks: 'Mixing up which bracket is closed. 21 letters agree, then the outer d is missing.' },
    { name: '60 signs, the same text twice', size: 60, make: (r, n) => { const [first, second] = twins(r, n, 5000); return { first, second } }, want: () => 0, breaks: 'Any slip with the lengths or with copies that are cut off in the middle.', catches: ['Compares the notes sign by sign', 'Skips numbers before single letters'] },
    { name: '60 signs, a letter added', size: 60, make: (r, n) => { const [first, second] = twins(r, n - 1, 5000); return { first, second: `${second}x` } }, want: ({ first }) => fold(first).upTo.at(-1).size + 1, breaks: 'Forgetting the lengths. All seconds of the first program agree.', catches: ['Forgets that one may end first'] },
    { name: 'A billion times a million', size: 5000, make: () => ({ first: '1000000000[1000000x]', second: '1000000[1000000000x]' }), want: () => 0, breaks: 'Writing out, or going from letter to letter. There are 10^15 of them.', catches: ['letter-by-letter'] },
    { name: 'Only the very last second', size: 5000, make: () => ({ first: '1000000000[1000000x]', second: '999999999[1000000x]999999xy' }), want: () => MOST, breaks: 'Giving up after some time, or numbers of 32 bits. The lamps agree for 30 million years, except in the last second.', catches: ['letter-by-letter', 'Takes only the last digit of a number'] },
    { name: 'Made against overflow', size: 4096, make: (r, n) => ({ first: thue(n), second: thue(n, 'b', 'a') }), want: () => 1, breaks: 'Letting the fingerprints overflow. For these two texts they come out equal for many beginnings, for every base.', catches: ['Lets the fingerprints overflow'] },
    { name: 'Made against overflow, in brackets', size: 4096, make: (r, n) => { const long = 2 ** Math.floor(Math.log2(Math.max(1, n - 4))); return { first: `x3[${thue(long)}]`, second: `x3[${thue(long, 'b', 'a')}]` } }, want: () => 2, breaks: 'Letting the fingerprints overflow. The remainder of a prime number does not have this weakness.', catches: ['Lets the fingerprints overflow'] },
    { name: 'Largest size, folded in two ways', size: 5000, make: (r, n) => { const [first, second] = filled(n, twins(r, Math.max(2, n - 5), 1e13)); return { first, second } }, want: () => 0, breaks: 'Going from letter to letter. The texts are equal to the end, and the brackets hardly ever begin together.', catches: ['letter-by-letter'] },
    { name: 'Largest size, one letter in the middle', size: 5000, make: (r, n) => { const size = Math.max(5, (n >> 1) - 3), [a, b] = twins(r, size, 1e13), [c, d] = twins(r, size, 1e13); return { first: `${a}xy${c}`, second: `${b}2x${d}` } }, want: (input) => place(input), breaks: 'Going from letter to letter. Before and behind this one second all is equal.', catches: ['letter-by-letter', 'Skips numbers before single letters'] },
    { name: 'Largest size, deep brackets', size: 5000, make: (r, n) => { const two = Math.min(45, Math.max(0, Math.floor((n - 2) / 3))), rest = Math.max(0, Math.floor((n - 2 - 3 * two) / 3)), more = (n - 2 - 3 * two) - 3 * rest; return { first: `${'1['.repeat(rest)}${'2['.repeat(two)}ab${']'.repeat(rest + two)}${'c'.repeat(Math.max(0, more))}`, second: `${'2['.repeat(two)}ab${']'.repeat(two)}${'c'.repeat(Math.max(0, more))}` } }, want: () => 0, breaks: 'A function that calls itself for each bracket. Here more than 1,600 lie inside each other.', catches: ['letter-by-letter'] },
  ],
  random(r, n = r.int(2, 10)) {
    const [first, second] = twins(r, Math.max(5, n), 400)
    return r.chance(0.4) ? { first, second } : { first, second: second.replace(/[abc](?=[^abc]*$)/, r.pick(['a', 'b', 'c'])) }
  },

  approaches: [
    {
      id: 'letter-by-letter',
      name: 'Read both notes letter by letter',
      time: 'O(n · D)', space: 'O(n)', growth: false,
      cost: 'D is the number of letters up to the first difference, and for each one up to n signs of a note may have to be passed. With 10^15 letters a fast computer would be busy for weeks.',
      idea: [
        'You need not write the texts out. A note can be read like a tape: go from sign to sign and give out one letter at a time.',
        'At an opening bracket put its place and its number on a pile. At the closing one take one off the number on top. If there are copies left, jump back to the place behind the opening bracket, else take the pair off the pile.',
        'Ask both notes for their next letter in turn, until the letters differ or one note is at its end.',
      ],
      right: 'The pile holds all brackets that are open at the moment, and for each one how many copies are still to come, the current one included. So each letter comes as often and in the order in which it would stand in the written text. The first pair of letters that differs is the first place asked for.',
      use: 'When the texts are short once they are written out, or when a difference comes early.',
      views: { one: { type: 'row', label: 'first, letter by letter', index: false }, two: { type: 'row', label: 'second, letter by letter', index: false }, open: { type: 'map', label: 'open brackets: copies still to come' } },
      *steps({ first, second }) {
        const answer = place({ first, second }), notes = [first, second], readers = notes.map(reading), given = ['', ''], open = [[], []]
        const names = ['first', 'second'], from = (w) => Math.max(0, given[w].length - 8)
        const row = (w, last) => ({ cells: given[w].slice(from(w)) || [''], tone: given[w] ? { good: range(0, given[w].length - from(w)), ...(last ? { [last]: [given[w].length - from(w) - 1] } : {}) } : {} })
        const draw = (tone, now = []) => ({ one: row(0, tone), two: row(1, tone), open: { pairs: open.flatMap((list, w) => list.map((left, i) => [`${names[w]} ${i + 1}`, left])), tone: { now } } })
        yield { at: 'begin', say: 'Both notes are read from the left. Nothing has been given out yet.', vars: { place: 0 }, ...draw() }
        for (let now = 1; now <= 30; now++) {
          const signs = []
          for (const w of [0, 1]) {
            for (let next = readers[w].next(); !next.done; next = readers[w].next()) {
              const { does, sign, left } = next.value
              open[w] = next.value.open.map((entry) => entry.left)
              if (does === 'letter') { signs[w] = sign; break }
              const say = does === 'open' ? `The ${names[w]} note: a bracket opens, ${left} ${left === 1 ? 'copy is' : 'copies are'} to come.` : does === 'back' ? `The ${names[w]} note: its bracket is closed, ${left} ${left === 1 ? 'copy is' : 'copies are'} left. Jump back behind the opening one.` : `The ${names[w]} note: its bracket is closed and no copy is left.`
              yield { at: does, say, vars: {}, ...draw('', does === 'close' ? [] : [`${names[w]} ${open[w].length}`]) }
            }
          }
          const [a, b] = signs, stop = a !== b
          for (const w of [0, 1]) given[w] += signs[w] ?? ''
          const say = !a && !b ? 'Both notes are at their end.' : !a || !b ? `The ${a ? 'second' : 'first'} note is at its end, the other one gives ${a ?? b}.` : stop ? `The first gives ${a}, the second ${b}.` : `Both give ${a}.`
          yield { at: a || b ? ['letter', 'compare'] : 'compare', say: `Second ${now}. ${say}`, vars: { place: now }, ...draw(!a && !b ? '' : stop ? 'bad' : 'now') }
          if (stop || !a) break
        }
        if (answer > 30 || (!answer && given[0].length === 30)) yield { at: 'compare', say: answer ? `It goes on like this for ${counted(answer - 1)}.` : 'It goes on like this until both are at their end.', vars: {}, ...draw('') }
        yield { at: 'end', say: answer ? `The first difference is in second ${answer.toLocaleString('en-US')}.` : 'There was no difference, so the answer is 0.', vars: {}, ...draw('') }
        return answer
      },
      code: {
        python: `
from itertools import zip_longest

def signals(note):
    open_, number, i = [], 0, 0
    while i < len(note):
        sign = note[i]
        if sign.isdigit():
            number = 10 * number + int(sign)
        elif sign == '[':                                 #@ open
            open_.append([i, number])                     #@ open
            number = 0
        elif sign == ']':                                 #@ back close
            open_[-1][1] -= 1                             #@ back close
            if open_[-1][1] > 0:                          #@ back close
                i = open_[-1][0]                          #@ back
            else:
                open_.pop()                               #@ close
        else:
            for _ in range(max(number, 1)):               #@ letter
                yield sign                                #@ letter
            number = 0
        i += 1

def first_difference(first, second):
    place = 0                                             #@ begin
    for x, y in zip_longest(signals(first), signals(second)):
        place += 1                                        #@ compare
        if x != y:                                        #@ compare
            return place                                  #@ end
    return 0                                              #@ end
`,
        js: `
function* signals(note) {
  const open = [];
  let number = 0;
  for (let i = 0; i < note.length; i++) {
    const sign = note[i];
    if (sign >= '0' && sign <= '9') {
      number = 10 * number + Number(sign);
    } else if (sign === '[') {                            //@ open
      open.push({ at: i, left: number });                 //@ open
      number = 0;
    } else if (sign === ']') {                            //@ back close
      const top = open[open.length - 1];                  //@ back close
      if (--top.left > 0) i = top.at;                     //@ back
      else open.pop();                                    //@ close
    } else {
      for (let k = Math.max(number, 1); k > 0; k--) yield sign;  //@ letter
      number = 0;
    }
  }
}

function firstDifference(first, second) {
  const one = signals(first), two = signals(second);
  for (let place = 1; ; place++) {                        //@ begin
    const x = one.next().value, y = two.next().value;     //@ compare
    if (x !== y) return place;                            //@ compare end
    if (x === undefined) return 0;                        //@ compare end
  }
}
`,
        java: `
class Solution {
  static class Signals {
    final String note;
    final int[] at;
    final long[] left;
    int i = 0, open = 0;
    long same = 0;

    Signals(String note) {
      this.note = note;
      at = new int[note.length()];
      left = new long[note.length()];
    }

    char next() {
      long number = 0;
      while (i < note.length()) {
        char sign = note.charAt(i);
        if (Character.isDigit(sign)) {
          number = 10 * number + sign - '0';
        } else if (sign == '[') {                         //@ open
          at[open] = i;                                   //@ open
          left[open++] = number;                          //@ open
          number = 0;
        } else if (sign == ']') {                         //@ back close
          if (--left[open - 1] > 0) i = at[open - 1];     //@ back
          else open--;                                    //@ close
        } else {
          if (same == 0) same = Math.max(number, 1);      //@ letter
          if (--same == 0) i++;                           //@ letter
          return sign;                                    //@ letter
        }
        i++;
      }
      return 0;
    }
  }

  static long firstDifference(String first, String second) {
    Signals one = new Signals(first), two = new Signals(second);
    for (long place = 1; ; place++) {                     //@ begin
      char x = one.next(), y = two.next();                //@ compare
      if (x != y) return place;                           //@ compare end
      if (x == 0) return 0;                               //@ compare end
    }
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <utility>
#include <vector>
using namespace std;

struct Signals {
  const string& note;
  vector<pair<int, long long>> open;
  int i = 0;
  long long same = 0;

  char next() {
    long long number = 0;
    for (; i < (int)note.size(); i++) {
      const char sign = note[i];
      if (sign >= '0' && sign <= '9') {
        number = 10 * number + sign - '0';
      } else if (sign == '[') {                           //@ open
        open.push_back({i, number});                      //@ open
        number = 0;
      } else if (sign == ']') {                           //@ back close
        if (--open.back().second > 0) i = open.back().first;  //@ back
        else open.pop_back();                             //@ close
      } else {
        if (same == 0) same = max(number, 1LL);           //@ letter
        if (--same == 0) i++;                             //@ letter
        return sign;                                      //@ letter
      }
    }
    return 0;
  }
};

long long firstDifference(const string& first, const string& second) {
  Signals one{first}, two{second};
  for (long long place = 1; ; place++) {                  //@ begin
    const char x = one.next(), y = two.next();            //@ compare
    if (x != y) return place;                             //@ compare end
    if (x == 0) return 0;                                 //@ compare end
  }
}
`,
      },
    },
    {
      id: 'fingerprints-and-halving',
      name: 'Fingerprints of the brackets, then halving',
      time: 'O(n log D)', space: 'O(n)', growth: false,
      cost: 'D is the number of letters, up to 10^15, and log D is about 50. So 50 times the beginnings of both texts are put together, each in one walk down the brackets with at most n parts and about 50 doublings. That is under a million steps.',
      idea: [
        'A fingerprint is a number for a text: times `B` for each letter, plus the letter, and of all that the remainder by a prime number. Two texts one behind the other get theirs from `join`, without looking at any letter. Copies come from `repeat`: doubling gives 2, 4, 8 copies, and the fitting ones are joined.',
        'Read each note once with a pile of open brackets. When a bracket is closed, its content has its length and its fingerprint, and it goes into the bracket around it like a single letter. `upTo` keeps both for each beginning of the content.',
        'Then `beginning` puts the first `m` letters together: whole parts first, then whole copies of the next part, and if something is missing, the same again inside this part.',
        'Now halve. If the first `middle` letters agree, the difference lies behind them, else among them.',
      ],
      right: [
        'If two texts agree in the first m letters, they do so in every shorter beginning, and if they differ there, in every longer one. So halving ends at the longest beginning in which both agree. One letter further they differ, or one of them has ended. If both end there, they are equal.',
        'Equal fingerprints are nearly a proof that two texts are equal, not quite. With two prime numbers above 10^9 a mistake in the 50 comparisons is very unlikely.',
      ],
      use: 'For texts that are given by a short rule and are too long to be written out. It works for every rule that puts texts one behind the other or repeats them.',
      views: { note: { type: 'row', label: 'note, sign by sign', index: false }, tree: { type: 'tree', label: 'its parts and how many letters they have' }, one: { type: 'row', label: 'first, written out for the picture', index: false }, two: { type: 'row', label: 'second, written out for the picture', index: false } },
      *steps({ first, second }) {
        const answer = place({ first, second }), shown = [written(first, 10), written(second, 10)]
        const parts = [fold(first), fold(second)], sizes = parts.map((part) => part.upTo.at(-1).size)
        const line = (w, m = 0, tone = 'pair') => { const more = sizes[w] > 9, cells = more ? [...shown[w].slice(0, 8), '…'] : [...shown[w]]; return { cells, tone: m ? { [tone]: range(0, m > 8 && more ? 9 : Math.min(m, cells.length)) } : {} } }
        const trees = []
        for (const [w, note] of [first, second].entries()) {
          const cells = [w ? 'second' : 'first'], kids = [[]], notes = {}, open = [0], sums = [0]
          const draw = (i, now) => ({ note: { cells: note, tone: { now: [i], gone: range(i + 1, note.length) } }, tree: { cells: [...cells], kids: kids.map((k) => [...k]), root: 0, notes: { ...notes }, tone: { now: [now] } }, one: line(0), two: line(1) })
          // Up to three single letters side by side share one node, or the tree gets too wide for a phone
          const add = (label) => {
            const before = kids[open.at(-1)].at(-1)
            if (/^[a-z]$/.test(label) && /^[a-z]{1,2}$/.test(cells[before] ?? '')) { cells[before] += label; return before }
            kids[open.at(-1)].push(cells.length)
            cells.push(label)
            kids.push([])
            return cells.length - 1
          }
          let number = 0
          for (let i = 0; i < note.length; i++) {
            const sign = note[i]
            if (/\d/.test(sign)) { number = 10 * number + Number(sign); continue }
            if (sign === '[') {
              const at = add(`${number}[ ]`)
              open.push(at)
              sums.push(0)
              yield { at: 'open', say: `The ${w ? 'second' : 'first'} note: a bracket opens, its content will come ${number === 1 ? 'once' : `${number} times`}.`, vars: { sign }, ...draw(i, at) }
            } else if (sign === ']') {
              const at = open.pop(), size = sums.pop(), times = Number(cells[at].slice(0, -3))
              notes[at] = (size * times).toLocaleString('en-US')
              sums[sums.length - 1] += size * times
              yield { at: ['close', 'add'], say: `The bracket is closed. Its content has ${counted(size)}, ${times === 1 ? 'taken once' : `${times} copies make ${(size * times).toLocaleString('en-US')}`}. Doubling gives their fingerprint.`, vars: { sign, copies: times }, ...draw(i, at) }
            } else {
              const times = Math.max(number, 1), at = add(`${times > 1 ? times : ''}${sign}`)
              notes[at] = Math.max(times, cells[at].replace(/\d/g, '').length).toLocaleString('en-US')
              sums[sums.length - 1] += times
              yield { at: ['letter', 'add'], say: `${times === 1 ? `The letter ${sign} goes` : `${times} times ${sign} goes`} into the part that is open.`, vars: { sign, copies: times }, ...draw(i, at) }
            }
            number = 0
          }
          notes[0] = sizes[w].toLocaleString('en-US')
          trees.push({ cells, kids, root: 0, notes, tone: {} })
        }
        const rest = (w) => ({ note: { cells: w ? second : first, tone: {} }, tree: trees[w] })
        let low = 0, high = Math.min(...sizes)
        yield { at: 'begin', say: `${sizes[0].toLocaleString('en-US')} and ${counted(sizes[1])}. So between 0 and ${high.toLocaleString('en-US')} letters agree at the beginning.`, vars: { low, high }, ...rest(0), one: line(0), two: line(1) }
        while (low < high) {
          const middle = Math.ceil((low + high) / 2), [x, y] = parts.map((part) => beginning(part, middle))
          yield { at: ['half', 'walk'], say: middle === 1 ? `The first letter of the first is ${x.used}.` : `The first ${counted(middle)} of the first are ${x.used}.`, vars: { low, high, middle }, ...rest(0), one: line(0, middle), two: line(1) }
          const agree = same(x.all, y.all)
          yield { at: ['walk', agree ? 'agree' : 'differ'], say: `Of the second ${middle === 1 ? 'it is' : 'they are'} ${y.used}. The fingerprints ${agree ? 'agree' : 'differ'}.`, vars: { low, high, middle }, ...rest(1), one: line(0, middle, agree ? 'good' : 'bad'), two: line(1, middle, agree ? 'good' : 'bad') }
          if (agree) low = middle; else high = middle - 1
        }
        yield { at: 'end', say: answer ? `${counted(low)} agree, one more does not. So second ${answer.toLocaleString('en-US')}.` : 'All letters agree, and both texts end there: 0.', vars: { low, high }, ...rest(1), one: line(0, low, 'good'), two: line(1, low, 'good') }
        return answer
      },
      code: {
        python: `
P, Q, B, C = 1_000_000_007, 1_000_000_009, 911382323, 972663749
NONE = (0, 0, 1, 1, 0)  # two fingerprints, two powers, number of letters

class Part:
    def __init__(self, copies):
        self.copies, self.one, self.inner, self.up_to = copies, [], [], [NONE]

def join(x, y):
    return ((x[0] * y[2] + y[0]) % P, (x[1] * y[3] + y[1]) % Q,
            x[2] * y[2] % P, x[3] * y[3] % Q, x[4] + y[4])

def repeat(x, copies):
    done = NONE
    while copies > 0:                                     #@ add
        if copies % 2 == 1:                               #@ add
            done = join(done, x)                          #@ add
        x = join(x, x)                                    #@ add
        copies //= 2                                      #@ add
    return done

def fold(note):
    open_, number = [Part(1)], 0
    for sign in note:
        if sign.isdigit():
            number = 10 * number + int(sign)
            continue
        if sign == '[':                                   #@ open
            open_.append(Part(number))                    #@ open
        else:
            inner, one = None, (ord(sign), ord(sign), B, C, 1)  #@ letter
            copies = max(number, 1)                       #@ letter
            if sign == ']':
                inner = open_.pop()                       #@ close
                one, copies = inner.up_to[-1], inner.copies  #@ close
            part = open_[-1]                              #@ add
            part.one.append(one)                          #@ add
            part.inner.append(inner)                      #@ add
            part.up_to.append(join(part.up_to[-1], repeat(one, copies)))  #@ add
        number = 0
    return open_[0]

def beginning(part, m):
    done = NONE
    while m > 0:                                          #@ walk
        k = 0                                             #@ walk
        while k < len(part.one) and part.up_to[k + 1][4] <= m:  #@ walk
            k += 1                                        #@ walk
        done = join(done, part.up_to[k])                  #@ walk
        m -= part.up_to[k][4]                             #@ walk
        if m > 0:                                         #@ walk
            one = part.one[k]
            done = join(done, repeat(one, m // one[4]))
            m %= one[4]
            part = part.inner[k]
    return done

def first_difference(first, second):
    one, two = fold(first), fold(second)
    sizes = one.up_to[-1][4], two.up_to[-1][4]
    low, high = 0, min(sizes)                             #@ begin
    while low < high:
        middle = (low + high + 1) // 2                    #@ half
        if beginning(one, middle) == beginning(two, middle):  #@ agree differ
            low = middle                                  #@ agree
        else:
            high = middle - 1                             #@ differ
    return 0 if low == sizes[0] == sizes[1] else low + 1  #@ end
`,
        js: QUICK,
        java: `
import java.util.*;

class Solution {
  static final long P = 1000000007, Q = 1000000009, B = 911382323, C = 972663749;
  static final long[] NONE = {0, 0, 1, 1, 0};  // two fingerprints, two powers, letters

  static class Part {
    final long copies;
    final List<long[]> one = new ArrayList<>(), upTo = new ArrayList<>(List.of(NONE));
    final List<Part> inner = new ArrayList<>();
    Part(long copies) { this.copies = copies; }
    long[] all() { return upTo.get(upTo.size() - 1); }
  }

  static long[] join(long[] x, long[] y) {
    return new long[] {(x[0] * y[2] + y[0]) % P, (x[1] * y[3] + y[1]) % Q,
        x[2] * y[2] % P, x[3] * y[3] % Q, x[4] + y[4]};
  }

  static long[] repeat(long[] x, long copies) {
    long[] all = NONE;
    for (; copies > 0; copies /= 2) {                     //@ add
      if (copies % 2 == 1) all = join(all, x);            //@ add
      x = join(x, x);                                     //@ add
    }
    return all;
  }

  static Part fold(String note) {
    ArrayDeque<Part> open = new ArrayDeque<>(List.of(new Part(1)));
    long number = 0;
    for (char sign : note.toCharArray()) {
      if (Character.isDigit(sign)) {
        number = 10 * number + sign - '0';
        continue;
      }
      if (sign == '[') {                                  //@ open
        open.push(new Part(number));                      //@ open
      } else {
        Part inner = null;
        long[] one = {sign, sign, B, C, 1};               //@ letter
        long copies = Math.max(number, 1);                //@ letter
        if (sign == ']') {
          inner = open.pop();                             //@ close
          one = inner.all();                              //@ close
          copies = inner.copies;                          //@ close
        }
        Part part = open.peek();                          //@ add
        part.one.add(one);                                //@ add
        part.inner.add(inner);                            //@ add
        part.upTo.add(join(part.all(), repeat(one, copies)));  //@ add
      }
      number = 0;
    }
    return open.peek();
  }

  static long[] beginning(Part part, long m) {
    long[] all = NONE;
    while (m > 0) {                                       //@ walk
      int k = 0;                                          //@ walk
      while (k < part.one.size() && part.upTo.get(k + 1)[4] <= m) k++;  //@ walk
      all = join(all, part.upTo.get(k));                  //@ walk
      m -= part.upTo.get(k)[4];                           //@ walk
      if (m > 0) {                                        //@ walk
        long[] one = part.one.get(k);
        all = join(all, repeat(one, m / one[4]));
        m %= one[4];
        part = part.inner.get(k);
      }
    }
    return all;
  }

  static long firstDifference(String first, String second) {
    Part one = fold(first), two = fold(second);
    long a = one.all()[4], b = two.all()[4];
    long low = 0, high = Math.min(a, b);                  //@ begin
    while (low < high) {
      long middle = (low + high + 1) / 2;                 //@ half
      if (Arrays.equals(beginning(one, middle), beginning(two, middle))) low = middle;  //@ agree
      else high = middle - 1;                             //@ differ
    }
    return low == a && low == b ? 0 : low + 1;            //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

const long long P = 1000000007, Q = 1000000009, B = 911382323, C = 972663749;
struct Print { long long a = 0, b = 0, u = 1, v = 1, size = 0; };
struct Part {
  long long copies = 1;
  vector<Print> one, upTo = {Print()};
  vector<int> inner;
};

Print join(const Print& x, const Print& y) {
  return {(x.a * y.u + y.a) % P, (x.b * y.v + y.b) % Q,
          x.u * y.u % P, x.v * y.v % Q, x.size + y.size};
}

Print repeat(Print x, long long copies) {
  Print all;
  for (; copies > 0; copies /= 2) {                       //@ add
    if (copies % 2 == 1) all = join(all, x);              //@ add
    x = join(x, x);                                       //@ add
  }
  return all;
}

vector<Part> fold(const string& note) {
  vector<Part> parts(1);
  vector<int> open = {0};
  long long number = 0;
  for (char sign : note) {
    if (sign >= '0' && sign <= '9') {
      number = 10 * number + sign - '0';
      continue;
    }
    if (sign == '[') {                                    //@ open
      open.push_back(parts.size());                       //@ open
      parts.push_back({number});                          //@ open
    } else {
      int inner = -1;
      Print one = {sign, sign, B, C, 1};                  //@ letter
      long long copies = max(number, 1LL);                //@ letter
      if (sign == ']') {
        inner = open.back();                              //@ close
        open.pop_back();                                  //@ close
        one = parts[inner].upTo.back();                   //@ close
        copies = parts[inner].copies;                     //@ close
      }
      Part& part = parts[open.back()];                    //@ add
      part.one.push_back(one);                            //@ add
      part.inner.push_back(inner);                        //@ add
      part.upTo.push_back(join(part.upTo.back(), repeat(one, copies)));  //@ add
    }
    number = 0;
  }
  return parts;
}

Print beginning(const vector<Part>& parts, long long m) {
  Print all;
  int at = 0;
  while (m > 0) {                                         //@ walk
    const Part& part = parts[at];                         //@ walk
    size_t k = 0;                                         //@ walk
    while (k < part.one.size() && part.upTo[k + 1].size <= m) k++;  //@ walk
    all = join(all, part.upTo[k]);                        //@ walk
    m -= part.upTo[k].size;                               //@ walk
    if (m > 0) {                                          //@ walk
      const Print& one = part.one[k];
      all = join(all, repeat(one, m / one.size));
      m %= one.size;
      at = part.inner[k];
    }
  }
  return all;
}

long long firstDifference(const string& first, const string& second) {
  const vector<Part> one = fold(first), two = fold(second);
  const long long a = one[0].upTo.back().size, b = two[0].upTo.back().size;
  long long low = 0, high = min(a, b);                    //@ begin
  while (low < high) {
    const long long middle = (low + high + 1) / 2;        //@ half
    const Print x = beginning(one, middle), y = beginning(two, middle);
    if (x.a == y.a && x.b == y.b) low = middle;           //@ agree
    else high = middle - 1;                               //@ differ
  }
  return low == a && low == b ? 0 : low + 1;              //@ end
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Compares the notes sign by sign', js: `
function firstDifference(first, second) {
  if (first === second) return 0;
  for (let i = 0; ; i++) if (first[i] !== second[i]) return i + 1;
}
` },
    { name: 'Forgets that one may end first', js: plain.replace('low === sizes[0] && low === sizes[1]', 'low === Math.min(...sizes)') },
    { name: 'Takes only the last digit of a number', js: plain.replace('number = 10 * number + Number(sign);', 'number = Number(sign);') },
    { name: 'Skips numbers before single letters', js: plain.replace('let copies = Math.max(number, 1);', 'let copies = 1;') },
    { name: 'Counts the seconds from 0', js: plain.replace('? 0 : low + 1', '? 0 : low') },
    { name: 'Leaves out what follows whole copies', js: plain.replace('m %= size;', 'm = 0;') },
    { name: 'Lets the fingerprints overflow', why: 'Only texts that are made for it come out wrong, and two of the tests are such texts.', js: plain.replace(/const times = [\s\S]*?\n\};/, 'const times = (x, y) => Math.imul(x, y);').replace('+ y[0]) % P', '+ y[0]) | 0').replace('+ y[1]) % Q', '+ y[1]) | 0') },
  ],
  mistakes: [
    { title: 'Brackets against brackets', text: 'The same light can be noted in many ways. If the two notes look different, that says nothing, and where they look different the light may still be equal. Only the letters that are meant can be compared.', wrong: 'Compares the notes sign by sign', shows: { first: '3[ab]', second: 'a2[ba]b' } },
    { title: 'One lamp goes out first', text: 'If the shorter text is a beginning of the longer one, no letter differs, but the lamps do: one of them shines on. So after the search the two lengths have to be compared as well.', wrong: 'Forgets that one may end first', shows: { first: '3[no]', second: 'nonon' } },
    { title: 'Fingerprints without a remainder', text: 'If the numbers run over, one computes with the remainder by 2^32 or 2^64. For such a remainder there are texts of a few thousand letters that differ everywhere and still get equal fingerprints, for every base. Take the remainder by a prime number.' },
    { title: 'Numbers with more than one digit', text: 'The digits of a number come one by one. Each new one makes the old number ten times as large before it is added. And after a letter or a bracket the number has to begin again at 0.', wrong: 'Takes only the last digit of a number', shows: { first: '12x', second: '2x' } },
  ],
  questions: [
    { q: 'Why does `repeat` need only about 30 rounds?', a: 'Each round doubles the number of copies in `x`. A billion is below 2^30, so after 30 rounds every number of copies has been put together from 1, 2, 4, 8 and so on. The order does not matter, because all copies are the same.' },
    { q: 'What is the power in each fingerprint for?', a: 'If y is written behind x, every letter of x moves to the left by the length of y. Its weight grows by B for each place, so by B to the power of this length. With 10^15 letters one cannot work that out each time, so it is carried along and multiplied.' },
    { q: 'Can one find the difference without halving over all lengths?', a: 'Yes. Walk down both trees at the same time and skip a whole part where its fingerprint agrees with the piece of the other text. That saves most of the comparisons, but the code has to handle many cases where the parts do not begin together.' },
    { q: 'How can one be completely sure that two such texts are equal?', a: 'There are exact ways that turn both notes into the same kind of short rules and compare these step by step. They take much more code and more time. Here two fingerprints do, because nobody who writes a test can know a pair of texts that fools both primes at once.' },
  ],
  related: ['decode-nested-repeats', 'compare-two-packed-texts', 'which-of-two-pieces-comes-first', 'are-two-pieces-of-a-text-equal'],
}
