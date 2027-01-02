const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const widthOf = (x) => Math.max(4, x.toString(2).length)
const digits = (x, width) => x.toString(2).padStart(width, '0')
const bitsOf = (x, width) => [...digits(x, width)].map(Number)
const worthOf = (width) => range(0, width).map((c) => 2 ** (width - 1 - c))
const listed = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : `${xs[0]}`)
const lampsOf = (x) => bitsOf(x, 31).flatMap((b, c) => (b ? [2 ** (30 - c)] : []))
const lamps = (x) => (lampsOf(x).length > 1 ? `the lamps ${listed(lampsOf(x))}` : `the lamp ${lampsOf(x)[0]}`)

export default {
  rank: 631,
  title: 'AND of a whole range',
  known: ['Common binary prefix'],
  also: ['bitwise and of numbers range', 'and of all numbers between m and n', 'range bitwise and'],
  level: 'medium',
  tags: ['bit tricks', 'maths'],
  topics: [],
  about: 'Which ones stay where they are when you count from one number up to another, written in base two?',

  task: [
    'A water meter counts litres with a row of lamps. They are worth 1, 2, 4, 8 and so on, and the lamps that are on add up to the reading. In the morning it shows `first`. It counts up one litre at a time, and in the evening it shows `last`.',
    'Which lamps were on all day, without going off for a single reading? Return the sum of what they are worth, or 0 if there is none. In other words: combine all whole numbers from `first` to `last`, both included, with AND, written `&`.',
  ],
  call: {
    name: 'alwaysOn',
    takes: {
      first: { type: 'int', label: 'First reading', min: 0, max: 2147483647, most: 255 },
      last: { type: 'int', label: 'Last reading', min: 0, max: 2147483647, most: 255 },
    },
    gives: 'int',
    valid: ({ first, last }) => (first > last ? 'Last reading: the meter only counts up, so it cannot be smaller than the first one.' : undefined),
  },
  examples: [
    { in: { first: 18, last: 23 }, out: 16, why: 'The lamp 2 is on in the morning and in the evening, but it was off at 20 and 21. Only the lamp 16 never went off.' },
    { in: { first: 24, last: 27 }, out: 24, why: '11000, 11001, 11010 and 11011 all begin with 110. The lamps 16 and 8 stay on, and 16 + 8 is 24.' },
    { in: { first: 7, last: 8 }, out: 0, why: 'One litre more turns 0111 into 1000. Not one lamp is on at both readings.' },
    { in: { first: 45, last: 45 }, out: 45, why: 'No water was used. There is only one reading, so all of its lamps stayed on.' },
  ],
  limits: [
    { is: '0 to 2,147,483,647 for both readings', so: 'Up to 2 billion readings in between take seconds when you go through them. The number has only 31 lamps.' },
    { is: '`last` is never smaller than `first`', so: 'There is always at least one reading, and with a single one the answer is that reading.', met: ({ first, last }) => first === last },
  ],
  hints: [
    'Write the numbers from 18 to 23 in base two, one below the other. Which columns never change on the way?',
    'What happens in the columns on the right when the meter steps from 0111 to 1000? And what does that say about every lamp to the right of one that changes?',
    'Compare only the first and the last reading, from the left. As long as both have the same digits, nothing has changed there. What about all columns behind the first difference?',
  ],
  asks: {
    views: { bits: { type: 'grid', label: 'one row for each reading, 1 is a lamp on' } },
    *steps({ first, last }) {
      const all = range(first, last + 1), column = (c) => all.map((_, r) => [r, c])
      const draw = (say, shown, tone) => ({ say, bits: { rows: all.map((x, r) => (r < shown || shown > 9 || (shown < 0 && r === all.length - 1) ? bitsOf(x, 5) : Array(5).fill(''))), top: worthOf(5), left: all, tone } })
      yield draw('In the morning the meter shows 18. The lamps 16 and 2 are on, and 16 + 2 is 18.', 1, { now: range(0, 5).map((c) => [0, c]) })
      yield draw('It counts up litre by litre until the evening, and then it shows 23. That makes six readings.', 10, {})
      yield draw('The lamp 2 is on at the beginning and at the end. But at 20 and 21 it was off, so it does not count.', 10, { bad: [[2, 3], [3, 3]], pair: [0, 1, 4, 5].map((r) => [r, 3]) })
      yield draw('Only the lamp 16 was on at every reading. Return 16. If more lamps had stayed on, you would add them up.', 10, { good: column(0) })
    },
  },
  hidden: [
    { name: 'The meter starts at 0', in: { first: 0, last: 5 }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'All lamps go off at the last step', in: { first: 12, last: 16 }, breaks: 'Code that leaves out the last reading.', catches: ['Leaves out the last reading'] },
    { name: 'Two readings, one lamp less', in: { first: 5, last: 6 }, breaks: 'Code that forgets the places that were cut off.', catches: ['Forgets the places that were cut off', 'Leaves out the last reading'] },
    { name: 'The last reading decides', in: { first: 43, last: 44 }, breaks: 'Code that keeps only the highest lamp.', catches: ['Forgets the places that were cut off', 'Leaves out the last reading', 'Keeps only the highest lamp'] },
    { name: 'All lamps on', in: { first: 255, last: 255 }, breaks: 'Code that keeps only the highest lamp.', catches: ['Keeps only the highest lamp'] },
    { name: 'A gap in the lamps that stay', in: { first: 80, last: 87 }, breaks: 'Code that forgets the places that were cut off, or that keeps only the highest lamp.', catches: ['Forgets the places that were cut off', 'Keeps only the highest lamp'] },
    { name: 'Four lamps stay on', in: { first: 105, last: 106 }, breaks: 'Code that leaves out the last reading, or that forgets the places that were cut off.', catches: ['Forgets the places that were cut off', 'Leaves out the last reading', 'Keeps only the highest lamp'] },
    { name: 'The largest reading', in: { first: 2147483645, last: 2147483647 }, breaks: 'Code that combines only the first and the last reading.', catches: ['Combines only the first and the last reading', 'Forgets the places that were cut off', 'Keeps only the highest lamp'] },
    { name: 'The highest lamp has just gone on', in: { first: 1073741823, last: 1073741824 }, breaks: 'Code that leaves out the last reading.', catches: ['Leaves out the last reading'] },
    { name: 'From 0 to 0', in: { first: 0, last: 0 }, breaks: 'A loop that waits for the two to become equal only after its first round.' },
    { name: 'Random, size 2,147,483,647', size: 2147483647, make: 'random', breaks: 'Code that combines only the first and the last reading, or that keeps only the highest lamp.', catches: ['Combines only the first and the last reading', 'Forgets the places that were cut off', 'Keeps only the highest lamp'], near: ['every-reading: python'] },
    { name: 'Hardest, size 2,147,483,647', size: 2147483647, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Combine every reading” runs out of time here in Python.', catches: ['every-reading: python', 'Forgets the places that were cut off'], near: ['every-reading: java'] },
  ],
  random(r, n) {
    if (!n) { const last = r.int(0, 120); return { first: Math.max(0, last - r.pick([0, 1, 2, 3, 5, 9, 20])), last } }
    const last = r.int(Math.ceil(n / 2), n)
    return { first: Math.max(0, last - r.int(0, Math.floor(n / 8))), last }
  },
  worst: (n) => ({ first: Math.floor(n / 2) + 1, last: n }),

  approaches: [
    {
      id: 'every-reading',
      name: 'Combine every reading',
      time: 'O(n)', space: 'O(1)',
      cost: 'n is the last reading. There is one step for each reading on the way, and that can be nearly all numbers up to n.',
      idea: [
        'Begin with the lamps of the first reading. Then go through all readings and keep only the lamps that are on in this one too. That is exactly what `&` does: a 1 stays only where both numbers have a 1.',
        'A lamp that has gone off once never comes back into the result, even if the meter switches it on again.',
      ],
      right: 'This is the question word for word. After each reading, `on` holds the lamps that have been on at all readings so far. After the last one these are the lamps that were on all day.',
      use: 'When the two readings are close together, or to check the faster ways. It works for any list of numbers, not only for a range.',
      views: { bits: { type: 'grid', label: 'the readings so far, and the lamps still on' } },
      *steps({ first, last }) {
        const width = widthOf(last), many = last - first + 1, rows = Math.min(many, 6), long = many > 14
        let on = first
        const draw = (at, say, reading, off = 0) => {
          const from = Math.max(first, reading - rows + 1), shown = range(from, from + rows)
          return { at, say, vars: { on }, bits: { rows: [...shown.map((x) => (x <= reading ? bitsOf(x, width) : Array(width).fill(''))), bitsOf(on, width)], top: worthOf(width), left: [...shown.map((x) => (x <= reading ? x : '')), 'on'], tone: { now: range(0, width).map((c) => [reading - from, c]), bad: bitsOf(off, width).flatMap((b, c) => (b ? [[reading - from, c], [rows, c]] : [])), good: bitsOf(on, width).flatMap((b, c) => (b ? [[rows, c]] : [])) } } }
        }
        yield draw('begin', first ? `The first reading is ${first}. So far ${lamps(first)} ${lampsOf(first).length > 1 ? 'have' : 'has'} not gone off.` : 'The first reading is 0. All lamps are off, so none can have been on all day.', first)
        for (let reading = first + 1; reading <= last; reading++) {
          if (long && reading === first + 9) {
            const to = last - 1, before = on
            for (; reading <= to; reading++) on &= reading
            yield draw('next', `The meter runs on, up to ${to}. ${before & ~on ? `On the way ${lamps(before & ~on)} went off.` : 'None of these lamps goes off on the way.'}`, to, before & ~on)
          }
          const off = on & ~reading
          on &= reading
          yield draw('next', `The meter shows ${reading}. ${off ? `Here ${lamps(off)} ${lampsOf(off).length > 1 ? 'are' : 'is'} off, and ${lampsOf(off).length > 1 ? 'they do' : 'it does'} not count any more.` : on ? `${lampsOf(on).length > 1 ? `${lamps(on).replace('the', 'The')} are` : `${lamps(on).replace('the', 'The')} is`} still on.` : 'No lamp is left that was on all day.'}`, reading, off)
        }
        yield draw('done', on ? `That was the last reading. What was on all day adds up to ${on}.` : 'That was the last reading. No lamp was on all day, so the answer is 0.', last)
        return on
      },
      code: {
        python: `
def always_on(first, last):
    on = first                                #@ begin
    for reading in range(first + 1, last + 1):
        on &= reading                         #@ next
    return on                                 #@ done
`,
        js: `
function alwaysOn(first, last) {
  let on = first;                             //@ begin
  for (let reading = first + 1; reading <= last; reading++) {
    on &= reading;                            //@ next
  }
  return on;                                  //@ done
}
`,
        java: `
class Solution {
  static int alwaysOn(int first, int last) {
    int on = first;                           //@ begin
    for (long reading = first + 1L; reading <= last; reading++) {
      on &= (int) reading;                    //@ next
    }
    return on;                                //@ done
  }
}
`,
        cpp: `
int alwaysOn(int first, int last) {
  int on = first;                             //@ begin
  for (long long reading = first + 1LL; reading <= last; reading++) {
    on &= (int)reading;                       //@ next
  }
  return on;                                  //@ done
}
`,
      },
    },
    {
      id: 'common-beginning',
      name: 'Keep the beginning that both readings share',
      time: 'O(log n)', space: 'O(1)',
      cost: 'Each round cuts one column off. A number up to n has about log₂ n columns in base two, that is at most 31 here.',
      idea: [
        'Look at the two readings only, one below the other. If they are different, cut off the last column of both. Go on until the rest is the same. That rest is the beginning they share.',
        'The lamps of this beginning did not change all day. In the place of the columns that were cut off come zeros.',
      ],
      right: 'Say the beginnings are still different. Then the meter has stepped from one beginning to the next at least once. At such a step the last lamp of the beginning changes, so it was off either before or after. And all lamps to the right of it have just gone from all on to all off. So every column that is cut off had a 0 at some reading. If the beginnings are the same, nothing in them has ever changed, because counting up never goes back.',
      use: 'As the explanation that is easiest to remember: only the common beginning stays. The same idea finds the common part of two network addresses.',
      views: { bits: { type: 'grid', label: 'the readings, and what stays on' } },
      *steps({ first, last }) {
        const width = widthOf(last), blank = Array(width).fill('')
        let [low, high, cut] = [first, last, 0]
        // `turn` is the reading at which the column of the first difference goes on
        const draw = (at, say, stays, tone, turn) => ({ at, say, vars: { cut }, bits: { rows: [bitsOf(first, width), ...(turn ? [bitsOf(turn - 1, width), bitsOf(turn, width)] : [blank, blank]), bitsOf(last, width), stays], top: worthOf(width), left: [first, ...(turn ? [turn - 1, turn] : ['', '']), last, 'stays'], tone: { gone: range(width - cut, width).flatMap((c) => [[0, c], [3, c]]), ...tone } } })
        const differ = () => range(0, width - cut).filter((c) => bitsOf(first, width)[c] !== bitsOf(last, width)[c]).flatMap((c) => [[0, c], [3, c]])
        yield draw('begin', first === last ? `Both readings are ${first}. There is no difference, so nothing has to be cut off.` : `Compare only the first and the last reading, ${first} and ${last}. ${differ().length > 2 ? 'The orange columns are' : 'The orange column is'} different.`, blank, { now: differ() })
        while (low !== high) {
          low >>= 1
          high >>= 1
          cut++
          const same = low === high, [a, b] = [digits(low, width - cut), digits(high, width - cut)]
          yield draw('cut', `Cut off the column worth ${2 ** (cut - 1)}. ${same ? (low ? `Now both begin with ${a}. That is the part that did not change.` : 'Now only zeros are left in both.') : `${a} and ${b} are left, and they are still different.`}`, blank, { [same ? 'good' : 'now']: same ? range(0, width - cut).flatMap((c) => [[0, c], [3, c]]) : differ() })
        }
        const answer = low << cut, turn = cut ? (last >> (cut - 1)) << (cut - 1) : 0, right = range(width - cut + 1, width)
        if (cut) yield draw('done', `Why did no lamp of the cut columns stay on? From ${turn - 1} to ${turn} the ${right.length ? 'orange lamp goes on, and all to the right of it go off' : 'last lamp goes on'}. So each was off once.`, blank, { now: [[2, width - cut]], bad: [[1, width - cut], ...right.map((c) => [2, c])] }, turn)
        yield draw('done', cut ? `So the beginning stays, and zeros take the place of the columns that were cut off: ${digits(answer, width)} is ${answer}.` : `The answer is the reading itself, ${answer}.`, bitsOf(answer, width), { good: range(0, width).map((c) => [4, c]) }, turn)
        return answer
      },
      code: {
        python: `
def always_on(first, last):
    cut = 0                                   #@ begin
    while first != last:
        first >>= 1                           #@ cut
        last >>= 1                            #@ cut
        cut += 1                              #@ cut
    return first << cut                       #@ done
`,
        js: `
function alwaysOn(first, last) {
  let cut = 0;                                //@ begin
  while (first !== last) {
    first >>= 1;                              //@ cut
    last >>= 1;                               //@ cut
    cut++;                                    //@ cut
  }
  return first << cut;                        //@ done
}
`,
        java: `
class Solution {
  static int alwaysOn(int first, int last) {
    int cut = 0;                              //@ begin
    while (first != last) {
      first >>= 1;                            //@ cut
      last >>= 1;                             //@ cut
      cut++;                                  //@ cut
    }
    return first << cut;                      //@ done
  }
}
`,
        cpp: `
int alwaysOn(int first, int last) {
  int cut = 0;                                //@ begin
  while (first != last) {
    first >>= 1;                              //@ cut
    last >>= 1;                               //@ cut
    cut++;                                    //@ cut
  }
  return first << cut;                        //@ done
}
`,
      },
    },
    {
      id: 'drop-the-lowest-lamp',
      name: 'Drop lamps of the last reading from the right',
      time: 'O(log n)', space: 'O(1)',
      cost: 'One round for each lamp that is dropped. The last reading has at most log₂ n lamps, 31 here, and often only a few of them have to go.',
      idea: [
        'Begin with the last reading and look at its lowest lamp, the 1 furthest to the right. One litre earlier this lamp was off, because taking 1 away switches it off.',
        'So if the number is larger than `first`, the reading one litre earlier belongs to the day as well, and the lamp cannot stay. Drop it with `last & (last - 1)`, and look at the next one. When the number is no longer larger than `first`, stop.',
      ],
      right: 'A lamp is dropped only when there is a reading without it: the number just before. When the loop ends, the rest is not larger than `first`, and `last` is the rest plus some lower lamps. So the whole day lies between the rest and the rest with all lower lamps on. On this whole way the lamps of the rest stay as they are.',
      use: 'As the shortest answer. It is also a good exercise in reading `x & (x - 1)`: it takes the lowest 1 out of a number.',
      views: { bits: { type: 'grid', label: 'what is left, and the reading before it' } },
      *steps({ first, last }) {
        const width = widthOf(last), blank = Array(width).fill('')
        let rest = last
        const draw = (at, say, before, tone) => ({ at, say, vars: { last: rest }, bits: { rows: [bitsOf(first, width), bitsOf(rest, width), before === null ? blank : bitsOf(before, width)], top: worthOf(width), left: ['first', 'last', 'before'], tone } })
        const line = (r) => range(0, width).map((c) => [r, c])
        yield draw('begin', `The day ends at ${last}. Which of its lamps were off at some time since ${first}? Begin with the lowest one.`, null, { now: line(1) })
        while (rest > first) {
          const next = rest & (rest - 1), lamp = rest - next, c = width - 1 - Math.log2(lamp)
          yield draw('look', `${rest} is larger than ${first}, so ${rest - 1} was a reading of this day too. There the lamp ${lamp} is off.`, rest - 1, { pair: line(2).filter(([, k]) => k !== c), now: [[1, c]], bad: [[2, c]] })
          rest = next
          yield draw('drop', `So drop the lamp ${lamp}. ${rest} is left.`, null, { bad: [[1, c]] })
        }
        yield draw('done', rest === last ? `${rest} is not larger than ${first}: it is the only reading, and all its lamps stayed on.` : rest ? `${rest === first ? `${rest} is the first reading` : `${rest} is not larger than ${first}`}. From there up to ${last} ${lampsOf(rest).length > 1 ? 'these lamps' : 'this lamp'} stayed on. The answer is ${rest}.` : 'Nothing is left. The answer is 0.', null, { good: line(1) })
        return rest
      },
      code: {
        python: `
def always_on(first, last):                   #@ begin
    while last > first:                       #@ look
        last &= last - 1                      #@ drop
    return last                               #@ done
`,
        js: `
function alwaysOn(first, last) {              //@ begin
  while (last > first) {                      //@ look
    last &= last - 1;                         //@ drop
  }
  return last;                                //@ done
}
`,
        java: `
class Solution {
  static int alwaysOn(int first, int last) {  //@ begin
    while (last > first) {                    //@ look
      last &= last - 1;                       //@ drop
    }
    return last;                              //@ done
  }
}
`,
        cpp: `
int alwaysOn(int first, int last) {           //@ begin
  while (last > first) {                      //@ look
    last &= last - 1;                         //@ drop
  }
  return last;                                //@ done
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Combines only the first and the last reading',
      js: `
function alwaysOn(first, last) {
  return first & last;
}
`,
    },
    {
      name: 'Forgets the places that were cut off',
      js: `
function alwaysOn(first, last) {
  while (first !== last) {
    first >>= 1;
    last >>= 1;
  }
  return first;
}
`,
    },
    {
      name: 'Leaves out the last reading',
      js: `
function alwaysOn(first, last) {
  let on = first;
  for (let reading = first + 1; reading < last; reading++) on &= reading;
  return on;
}
`,
    },
    {
      name: 'Keeps only the highest lamp',
      js: `
function alwaysOn(first, last) {
  const a = first.toString(2), b = last.toString(2);
  if (first === 0 || a.length !== b.length) return 0;
  return 2 ** (a.length - 1);
}
`,
    },
  ],
  mistakes: [
    { title: 'Looking only at morning and evening', text: 'A lamp can be on at both ends and off in between. From 9 to 13 the lamp 1 is on at both ends, but it goes off at 10 and at 12.', wrong: 'Combines only the first and the last reading', shows: { first: 9, last: 13 } },
    { title: 'Returning the bare beginning', text: 'Cutting off columns moves everything to the right. 24 and 27 share the beginning 110, and that alone is 6. The two columns that are missing have to come back as zeros, so shift to the left as often as you cut.', wrong: 'Forgets the places that were cut off', shows: { first: 24, last: 27 } },
    { title: 'Stopping one reading too early', text: 'The last reading belongs to the day. From 7 to 8 it is the only one that switches the three lower lamps off.', wrong: 'Leaves out the last reading', shows: { first: 7, last: 8 } },
    { title: 'Keeping only the highest lamp', text: 'If both readings have equally many digits, the highest lamp stays on, that is true. But so do all others up to the first difference: 12 and 13 share 110.', wrong: 'Keeps only the highest lamp', shows: { first: 12, last: 13 } },
    { title: 'A loop that never ends', text: 'When `last` is 2,147,483,647, an `int` that counts up to it can never become larger. In Java it jumps to a negative number and starts again. Count in 64 bits, or do not go through the range at all.' },
  ],
  questions: [
    { q: 'What comes out for OR instead of AND?', a: 'Then ask which lamps were on at least once. The common beginning stays as it is, and behind it every lamp is on at some time, from the first difference on. So take the beginning and fill up with ones: from 18 to 23 that is 10111, or 23.' },
    { q: 'And for XOR?', a: 'That is a different matter, because lamps go on and off again. There the numbers come in groups of four that cancel each other, so work out the XOR from 0 to `last` and the one from 0 to `first - 1`, and combine the two.' },
    { q: 'When is the answer 0?', a: 'As soon as the last reading has more digits in base two than the first one. On the way the meter then passes a power of two, such as 8, and just before it is 7: the two have no lamp in common.' },
    { q: 'What has this to do with network addresses?', a: 'A network is a block of addresses that all begin with the same bits. The common beginning of the lowest and the highest address says how many bits belong to the network, and the rest numbers the devices in it.' },
    { q: 'Can I stop early when I go through all readings?', a: 'Yes, once nothing is left on, it stays that way. That helps often, but not when a high lamp stays on: from 1,073,741,824 to 2,147,483,647 there are a billion readings and the lamp in front never goes off.' },
  ],
  related: ['lowest-one-of-a-number', 'xor-of-one-to-n', 'how-many-ones-in-base-two'],
}
