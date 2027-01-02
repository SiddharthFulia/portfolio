const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const widthOf = (x) => Math.max(3, x.toString(2).length)
const bitsOf = (x, width) => [...x.toString(2).padStart(width, '0')].map(Number)
const worthOf = (width) => range(0, width).map((c) => 2 ** (width - 1 - c))
const lampsOf = (x) => { const row = bitsOf(x, 31); return worthOf(31).filter((_, c) => row[c]) }
const listed = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : `${xs[0]}`)
const lamps = (x) => `the lamp${lampsOf(x).length > 1 ? 's' : ''} ${listed(lampsOf(x))}`
const count = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`
const onesOf = (x) => lampsOf(x).length

export default {
  rank: 637,
  title: 'All patterns inside a pattern',
  known: ['Submask enumeration'],
  also: ['all submasks of a mask', 'enumerate subsets of a bitmask', 'submasks in descending order'],
  level: 'easy',
  sections: ['backtracking', 'dp-advanced'],
  tags: ['bit tricks', 'bitmask', 'combinations'],
  topics: [],
  about: 'List every number whose ones in base two all stand where a given number has ones too.',

  task: [
    'A ship shows signals with a row of lamps on its mast. The lamps are worth 1, 2, 4, 8 and so on, and a signal is the sum of the lamps that are on. After a storm some lamps are broken. The number `working` is the sum of those that still work.',
    'Which signals can the ship still show? Return all of them in a list, from the largest to the smallest. The signal 0, with all lamps dark, belongs to it.',
  ],
  call: {
    name: 'allSignals',
    takes: { working: { type: 'int', label: 'Working lamps', min: 0, max: 1000000000, most: 63 } },
    gives: 'int[]',
    valid: ({ working }) => (onesOf(working) > 14 ? `Working lamps: at most 14 lamps may work, and in this number it would be ${onesOf(working)}.` : undefined),
  },
  examples: [
    { in: { working: 38 }, out: [38, 36, 34, 32, 6, 4, 2, 0], why: '38 is 32 + 4 + 2. Each of these three lamps can be on or off, and that makes 2 · 2 · 2 = 8 signals.' },
    { in: { working: 5 }, out: [5, 4, 1, 0], why: 'The lamps 4 and 1 work. 3 and 2 would need the lamp 2.' },
    { in: { working: 7 }, out: [7, 6, 5, 4, 3, 2, 1, 0], why: 'All three lamps work, so every number from 7 down to 0 can be shown.' },
    { in: { working: 0 }, out: [0], why: 'Nothing works any more. The mast stays dark, and that is the signal 0.' },
  ],
  limits: [
    { is: '`working` is 0 to 1,000,000,000', so: 'Testing every number from there down to 0 takes up to a billion steps.' },
    { is: 'At most 14 lamps work', so: 'So there are never more than 16,384 signals. It would be good to visit only these.', met: ({ working }) => onesOf(working) === 14 },
  ],
  hints: [
    'When does a number need a broken lamp? Compare its row of ones and zeros with the row of `working`, column by column.',
    'Take 1 away from a signal and look at the row. Which lamps go off, and which ones go on? Some of those that go on may be broken.',
    'What happens if you just leave the broken ones dark? Which `&` does that, and is there a signal in between that you miss?',
  ],
  asks: {
    views: { bits: { type: 'grid', label: 'lamps that work, and lamps a signal needs' }, found: { type: 'set', label: 'possible signals' } },
    *steps({ working }) {
      const draw = (say, signal, look, list) => ({ say, bits: { rows: [bitsOf(working, 6), signal === null ? Array(6).fill('') : bitsOf(signal, 6)], top: worthOf(6), left: ['works', 'needs'], tone: signal === null ? { now: [[0, 0], [0, 3], [0, 4]] } : { [look]: bitsOf(signal, 6).flatMap((b, c) => (b && (look === 'good' || !bitsOf(working, 6)[c]) ? [[1, c]] : [])) } }, found: { cells: list, tone: {} } })
      yield draw('Six lamps hang on the mast. Only the lamps 32, 4 and 2 work, and 32 + 4 + 2 is 38.', null, 'now', [])
      yield draw('The signal 36 is possible. It needs the lamps 32 and 4, and both work.', 36, 'good', [36])
      yield draw('The signal 37 is not possible. It would need the lamp 1 as well, and that one is broken.', 37, 'bad', [36])
      yield draw('Three lamps can each be on or off, so there are 8 signals. Return them from the largest down to 0, where all is dark.', null, 'now', [38, 36, 34, 32, 6, 4, 2, 0])
    },
  },
  hidden: [
    { name: 'One lamp at the right end', in: { working: 1 }, breaks: 'Code that forgets the dark mast.', catches: ['Forgets the dark mast', 'Returns the signals from small to large'] },
    { name: 'One lamp further left', in: { working: 16 }, breaks: 'Code that lists every number up to the largest signal.', catches: ['Forgets the dark mast', 'Lists every number up to the largest signal', 'Returns the signals from small to large'] },
    { name: 'Only the lamp 1 is broken', in: { working: 14 }, breaks: 'Code that puts out one lamp after the other.', catches: ['Puts out one lamp after the other', 'Forgets the dark mast', 'Lists every number up to the largest signal', 'Returns the signals from small to large'] },
    { name: 'Every second lamp works', in: { working: 42 }, breaks: 'Code that returns the signals from small to large.', catches: ['Puts out one lamp after the other', 'Forgets the dark mast', 'Lists every number up to the largest signal', 'Returns the signals from small to large'] },
    { name: 'Two lamps far apart', in: { working: 33 }, breaks: 'Code that lists every number up to the largest signal, or that puts out one lamp after the other.', catches: ['Puts out one lamp after the other', 'Forgets the dark mast', 'Lists every number up to the largest signal', 'Returns the signals from small to large'] },
    { name: 'All six lamps work', in: { working: 63 }, breaks: 'Code that forgets the dark mast, or that returns the signals from small to large.', catches: ['Puts out one lamp after the other', 'Forgets the dark mast', 'Returns the signals from small to large'] },
    { name: 'A gap in the middle', in: { working: 51 }, breaks: 'Code that lists every number up to the largest signal, or that puts out one lamp after the other.', catches: ['Puts out one lamp after the other', 'Forgets the dark mast', 'Lists every number up to the largest signal', 'Returns the signals from small to large'] },
    { name: 'Four lamps far to the left', in: { working: 3840 }, breaks: 'Code that forgets the dark mast, or that returns the signals from small to large.', catches: ['Puts out one lamp after the other', 'Forgets the dark mast', 'Lists every number up to the largest signal', 'Returns the signals from small to large'] },
    { name: 'The first 14 lamps work', in: { working: 16383 }, breaks: 'Code that puts out one lamp after the other. Here every number below 16,384 is a signal.', catches: ['Puts out one lamp after the other', 'Forgets the dark mast', 'Returns the signals from small to large'] },
    { name: 'Random, size 1,000,000,000', size: 1000000000, make: 'random', breaks: 'Ways that are right but too slow. “Test every number on the way down” runs out of time here in Python.', catches: ['test-every-number: python', 'Puts out one lamp after the other', 'Forgets the dark mast', 'Lists every number up to the largest signal', 'Returns the signals from small to large'] },
    { name: 'Hardest, size 1,000,000,000', size: 1000000000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Test every number on the way down” runs out of time here in Python.', catches: ['test-every-number: python', 'Puts out one lamp after the other', 'Forgets the dark mast', 'Lists every number up to the largest signal', 'Returns the signals from small to large'], near: ['test-every-number: js, java, cpp'] },
  ],
  random(r, n) {
    if (!n) return { working: r.int(0, 63) }
    let working = r.int(Math.ceil(n / 2), n)
    while (onesOf(working) > 12) working -= r.pick(lampsOf(working).slice(1))
    return { working }
  },
  // A billion has 13 ones itself. Below that, as many lamps as allowed and the first one far to the left
  worst(n) {
    if (onesOf(n) > 12) return { working: n }
    const top = Math.floor(Math.log2(n)), places = Math.min(14, top), row = range(0, places).map((k) => top - 1 - Math.floor((k * top) / places))
    return { working: row.reduce((sum, place) => sum + 2 ** place, 0) }
  },

  approaches: [
    {
      id: 'test-every-number',
      name: 'Test every number on the way down',
      time: 'O(n)', space: 'O(1)',
      cost: 'n is the number `working`, and each number down to 0 gets one test. It does not matter how few lamps work: with the single lamp 536,870,912 there are only two signals, but half a billion tests. The answer list is not counted.',
      idea: [
        'A signal never needs more than all working lamps, so it is at most `working`. Go from there down to 0 and test each number.',
        'The test is one `&`. In `number & working` only those lamps stay on that the number needs and that work. If the number comes out unchanged, no lamp is missing.',
      ],
      right: 'Every number from the largest possible signal down to 0 is tested, so none is forgotten, and they come in the right order. A number changes in the test exactly when one of its lamps is broken.',
      use: 'When `working` is small, up to a few million, or when nearly all lamps work.',
      views: { bits: { type: 'grid', label: 'the test of one number' }, found: { type: 'set', label: 'possible signals' } },
      *steps({ working }) {
        const width = widthOf(working), found = [], blank = Array(width).fill('')
        const ones = (x, r) => bitsOf(x, width).flatMap((b, c) => (b ? [[r, c]] : []))
        const draw = (at, say, x, look) => ({ at, say, vars: {}, bits: { rows: [bitsOf(working, width), x === null ? blank : bitsOf(x, width), x === null ? blank : bitsOf(x & working, width)], top: worthOf(width), left: ['works', 'number', 'both'], tone: x === null ? {} : { pair: [...ones(x & working, 0), ...ones(x & working, 1)], bad: ones(x & ~working, 1), good: ones(x & working, 2) } }, found: { cells: found, tone: { good: look } } })
        yield draw('begin', working ? `The largest signal has all working lamps on: ${working}. Go down from there and test every number.` : 'No lamp works, so 0 is the only number to test.', null, [])
        for (let x = working; x >= 0; x--) {
          const broken = x & ~working
          if (!broken) {
            found.push(x)
            yield draw(['test', 'fits'], x ? `${x} needs ${lamps(x)}. ${lampsOf(x).length > 2 ? 'They all work' : lampsOf(x).length > 1 ? 'Both work' : 'It works'}, so the ship can show it.` : '0 needs no lamp at all. The dark mast is always possible.', x, [x])
            continue
          }
          let low = x
          while (low - 1 & ~working) low--
          if (x - low > 1) yield draw('test', `${x} needs ${lamps(broken)}, and ${lampsOf(broken).length > 1 ? 'these are' : 'this one is'} broken. Every number from there down to ${low} needs a broken lamp too: ${count(x - low + 1, 'test')} for nothing.`, x, [])
          else for (let y = x; y >= low; y--) yield draw('test', `${y} needs ${lamps(y & ~working)}, and ${lampsOf(y & ~working).length > 1 ? 'these are' : 'this one is'} broken. So this is no signal.`, y, [])
          x = low
        }
        yield draw('done', `All numbers down to 0 are tested. The ship can show ${count(found.length, 'signal')}.`, null, found)
        return found
      },
      code: {
        python: `
def all_signals(working):
    found = []                                    #@ begin
    for number in range(working, -1, -1):
        if number & working == number:            #@ test
            found.append(number)                  #@ fits
    return found                                  #@ done
`,
        js: `
function allSignals(working) {
  const found = [];                               //@ begin
  for (let number = working; number >= 0; number--) {
    if ((number & working) === number) {          //@ test
      found.push(number);                         //@ fits
    }
  }
  return found;                                   //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static List<Integer> allSignals(int working) {
    List<Integer> found = new ArrayList<>();      //@ begin
    for (int number = working; number >= 0; number--) {
      if ((number & working) == number) {         //@ test
        found.add(number);                        //@ fits
      }
    }
    return found;                                 //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> allSignals(int working) {
  vector<int> found;                              //@ begin
  for (int number = working; number >= 0; number--) {
    if ((number & working) == number) {           //@ test
      found.push_back(number);                    //@ fits
    }
  }
  return found;                                   //@ done
}
`,
      },
    },
    {
      id: 'count-down-and-put-out',
      name: 'Count down, and leave the broken lamps dark',
      time: 'O(2ᵏ)', space: 'O(1)', growth: false,
      cost: 'k is the number of lamps that work, and there are 2ᵏ signals. Each one takes a minus and an `&`. The value of `working` does not matter any more. The answer list is not counted.',
      idea: [
        'Begin with all working lamps on. To get to the next smaller signal, take 1 away. In the row of lamps, the lowest one that was on goes off, and all places to the right of it go on.',
        'Some of the places that go on may be broken. Leave those dark: that is `& working`. What is left is a possible signal again, and it is the next one. Go on like this until all is dark.',
      ],
      right: 'Cover the broken columns with your hand. The others show 111, then 110, then 101 and so on: an ordinary countdown from 7 to 0, in which no number is missing. That works because taking 1 away puts ones into all places to the right, the broken ones too, and so the change is passed on across them. The numbers that are skipped all need a broken lamp.',
      use: 'Whenever you have to go through all selections of a selection, for example when a group is split into two parts in every possible way. No list and no recursion are needed.',
      views: { bits: { type: 'grid', label: 'counting down, row by row' } },
      *steps({ working }) {
        const width = widthOf(working), ROWS = Math.min(8, 2 ** onesOf(working)), works = bitsOf(working, width), dead = range(0, width).filter((c) => !works[c]), found = [working]
        // The working columns alone, read as a number
        const own = (x) => bitsOf(x, width).reduce((sum, b, c) => (works[c] ? 2 * sum + b : sum), 0)
        const draw = (at, say, list, tone) => {
          // The first row stays, because it shows what works. Of the others the last ones are seen
          const seen = list.length > ROWS ? [list[0], ...list.slice(list.length - ROWS + 1)] : list, r = seen.length - 1
          const at2 = (name) => (tone[name] ?? []).map((c) => [r, c]), lit = new Set([...(tone.now ?? []), ...(tone.bad ?? []), ...(tone.good ?? [])])
          return { at, say, vars: {}, bits: { rows: range(0, ROWS).map((k) => (k < seen.length ? [...bitsOf(seen[k], width), k === r && tone.now ? '' : own(seen[k])] : Array(width + 1).fill(''))), top: [...worthOf(width), 'count'], left: range(0, ROWS).map((k) => (k < seen.length ? seen[k] : '')), tone: { gone: seen.flatMap((_, k) => dead.filter((c) => k < r || !lit.has(c)).map((c) => [k, c])), now: at2('now'), bad: at2('bad'), good: at2('good') } } }
        }
        const on = (x) => bitsOf(x, width).flatMap((b, c) => (b ? [c] : []))
        yield draw('begin', working ? `All working lamps on is ${working}, the largest signal. ${dead.length ? `Broken lamps are faint. The other columns alone read ${'1'.repeat(onesOf(working))}, and that is ${own(working)}, the start of the count.` : 'No lamp is broken.'}` : 'No lamp works. The only signal is 0.', found, { good: on(working) })
        let signal = working
        while (signal > 0) {
          const less = signal - 1, low = signal & -signal, broken = less & ~working, came = less & ~signal
          yield draw('less', `${signal} - 1 is ${less}. The lamp ${low} goes off${came ? `, and ${low === 2 ? 'the lamp 1 goes on' : 'all lamps to the right of it go on'}` : '. There is no lamp to the right of it'}.`, [...found, less], { now: [width - 1 - Math.log2(low), ...on(came & working)], bad: on(broken) })
          signal = less & working
          found.push(signal)
          yield draw('mask', `${broken ? `But ${lamps(broken)} ${onesOf(broken) > 1 ? 'are' : 'is'} broken and ${onesOf(broken) > 1 ? 'stay' : 'stays'} dark. ${less - signal > 1 ? `That leaves ${signal}. Every number from ${less} to ${signal + 1} would need ${onesOf(broken) > 1 ? 'one of them' : 'it'}.` : `That leaves ${signal}, the next signal.`}` : `No broken lamp is on. ${signal} is the next signal.`}`, found, { good: on(signal) })
        }
        yield draw('done', `Now all is dark, and nothing smaller is left. ${found.length > 1 ? `The columns that work have counted from ${own(working)} down to 0, without a gap. That makes ${found.length} signals.` : 'The list has 1 signal.'}`, found, {})
        return found
      },
      code: {
        python: `
def all_signals(working):
    signal = working
    found = [signal]                              #@ begin
    while signal > 0:
        less = signal - 1                         #@ less
        signal = less & working                   #@ mask
        found.append(signal)                      #@ mask
    return found                                  #@ done
`,
        js: `
function allSignals(working) {
  let signal = working;
  const found = [signal];                         //@ begin
  while (signal > 0) {
    const less = signal - 1;                      //@ less
    signal = less & working;                      //@ mask
    found.push(signal);                           //@ mask
  }
  return found;                                   //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static List<Integer> allSignals(int working) {
    List<Integer> found = new ArrayList<>();
    int signal = working;
    found.add(signal);                            //@ begin
    while (signal > 0) {
      int less = signal - 1;                      //@ less
      signal = less & working;                    //@ mask
      found.add(signal);                          //@ mask
    }
    return found;                                 //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> allSignals(int working) {
  int signal = working;
  vector<int> found = {signal};                   //@ begin
  while (signal > 0) {
    int less = signal - 1;                        //@ less
    signal = less & working;                      //@ mask
    found.push_back(signal);                      //@ mask
  }
  return found;                                   //@ done
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Puts out one lamp after the other',
      js: `
function allSignals(working) {
  const found = [working];
  while (working > 0) {
    working &= working - 1;
    found.push(working);
  }
  return found;
}
`,
    },
    {
      name: 'Forgets the dark mast',
      js: `
function allSignals(working) {
  const found = [];
  let signal = working;
  do {
    found.push(signal);
    signal = (signal - 1) & working;
  } while (signal > 0);
  return found;
}
`,
    },
    {
      name: 'Lists every number up to the largest signal',
      js: `
function allSignals(working) {
  const found = [];
  for (let number = working; number >= 0 && found.length < 65536; number--) found.push(number);
  return found;
}
`,
    },
    {
      name: 'Returns the signals from small to large',
      js: `
function allSignals(working) {
  const found = [];
  for (let signal = working; signal > 0; signal = (signal - 1) & working) found.unshift(signal);
  return [0, ...found];
}
`,
    },
  ],
  mistakes: [
    { title: 'Mixing up two masks', text: '`signal & (signal - 1)` puts out the lowest lamp and never lights one again. From 5 it goes to 4 and then to 0, and the signal 1 is missing. The second number has to be `working`, not the signal itself.', wrong: 'Puts out one lamp after the other', shows: { working: 5 } },
    { title: 'Leaving out 0', text: 'A loop that runs while the signal is larger than 0 ends before 0 gets into the list. Add it after the loop, or put each signal into the list right after it is made.', wrong: 'Forgets the dark mast', shows: { working: 1 } },
    { title: 'Going on after 0', text: '0 - 1 is -1, and in base two that is a row of ones only. `-1 & working` is `working` again, so the loop starts from the beginning and never ends. Stop when the signal is 0.' },
    { title: 'Forgetting the broken lamps', text: 'Not every smaller number is a signal. With the lamps 4 and 1 the numbers 3 and 2 are smaller than 5, but both need the lamp 2.', wrong: 'Lists every number up to the largest signal', shows: { working: 5 } },
  ],
  questions: [
    { q: 'How do I get the signals from small to large?', a: 'Turn the list round. Or count up: `(signal - working) & working` gives the next larger signal. Taking `working` away acts as if all broken places were ones, so that adding 1 is carried across them.' },
    { q: 'What has this to do with selections of a list?', a: 'Give every item of the list a place. A number is then a selection: a 1 means that the item is in it. So the signals are all selections that can be made from the selection `working`.' },
    { q: 'What if I do this for every number up to 2ᵏ?', a: 'Together that is 3ᵏ steps, not 4ᵏ. For each lamp there are three possibilities: it does not work, it works and is off, or it works and is on. This count comes up when a group is split into teams.' },
    { q: 'How do I split a group into two parts in every way?', a: 'Each signal is one part, and `working - signal` or `working ^ signal` is the other. Every split comes twice, once from each side. Stop in the middle if that is not wanted.' },
  ],
  related: ['all-selections-of-a-list', 'next-number-with-as-many-ones', 'lowest-one-of-a-number', 'sums-of-all-selections'],
}
