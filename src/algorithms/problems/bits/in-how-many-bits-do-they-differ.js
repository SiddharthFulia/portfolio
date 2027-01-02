const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const listed = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : `${xs[0]}`)
// Base two in as many places as the larger number needs, but at least four
const widthOf = (a, b) => Math.max(4, Math.max(a, b).toString(2).length)
const bitsOf = (x, width) => range(0, width).map((c) => Math.floor(x / 2 ** (width - 1 - c)) % 2)
const worthOf = (width) => range(0, width).map((c) => 2 ** (width - 1 - c))
const marks = (x, width, r) => bitsOf(x, width).flatMap((b, c) => (b ? [[r, c]] : []))
const count = (x) => x.toString(2).split('1').length - 1
const switches = (n) => (n === 1 ? '1 switch' : `${n} switches`)

export default {
  rank: 399,
  title: 'In how many bits do two numbers differ',
  known: ['Hamming distance'],
  also: ['number of bits to flip', 'bit difference of two integers'],
  level: 'easy',
  tags: ['bit tricks', 'counting'],
  topics: [],
  about: 'Write two whole numbers in base two, one below the other. At how many places do they have different digits?',

  task: [
    'In a theatre every spotlight has a switch: on or off. A lighting scene is stored as one number. The switches are worth 1, 2, 4, 8 and so on, and the number is the sum of those that are on.',
    'The stage goes from the scene `before` to the scene `after`. How many switches have to be flipped? In other words: at how many places do the two numbers differ in base two?',
  ],
  call: {
    name: 'switchesToFlip',
    takes: {
      before: { type: 'int', label: 'Scene before', min: 0, max: 2147483647, most: 255 },
      after: { type: 'int', label: 'Scene after', min: 0, max: 2147483647, most: 255 },
    },
    gives: 'int',
  },
  examples: [
    { in: { before: 13, after: 6 }, out: 3, why: '13 is 1101 and 6 is 0110. Only the switch worth 4 is on in both scenes. The other three have to be flipped.' },
    { in: { before: 8, after: 7 }, out: 4, why: 'The numbers are neighbours, but 1000 and 0111 have no digit in common.' },
    { in: { before: 21, after: 21 }, out: 0, why: 'The same scene twice. Nobody has to touch a switch.' },
  ],
  limits: [
    { is: 'Both from 0 to 2,147,483,647', so: 'That makes at most 31 switches. Every way is fast here, so choose the one that is easy to get right.' },
  ],
  hints: [
    'Write 13 and 6 in base two, one below the other. The shorter number gets zeros in front.',
    'Which operation on two bits gives a 1 exactly when they are different?',
    'After `before ^ after` there is only one number left, and the question is an old one: how many ones does it have?',
  ],
  asks: {
    views: { bits: { type: 'grid', label: 'both scenes in base two' } },
    *steps({ before, after }) {
      const draw = (say, tone, rows = [before, after]) => ({ say, bits: { rows: rows.map((x) => bitsOf(x, 4)), top: worthOf(4), left: ['before', 'after'].slice(0, rows.length), tone } })
      yield draw('The scene before is 13. That is 8 + 4 + 1, so these three switches are on.', { now: marks(13, 4, 0) }, [before])
      yield draw('The scene after is 6, that is 4 + 2. It gets a 0 in front, so that equal places stand below each other.', { now: marks(6, 4, 1) })
      yield draw('The switch worth 4 is on in both scenes. It does not count.', { kept: [[0, 1], [1, 1]] })
      yield draw('The switches worth 8, 2 and 1 are different. Three have to be flipped, so return 3.', { good: [0, 2, 3].flatMap((c) => [[0, c], [1, c]]) })
    },
  },
  hidden: [
    { name: 'Everything goes on', in: { before: 0, after: 31 }, breaks: 'Code that stops when one of the numbers is used up.', catches: ['Stops when one of the numbers is used up', 'Compares the digits in base ten'] },
    { name: 'Everything goes off', in: { before: 9, after: 0 }, breaks: 'Code that compares the digits in base ten.', catches: ['Stops when one of the numbers is used up', 'Compares the digits in base ten'] },
    { name: 'Just as many on, but others', in: { before: 12, after: 3 }, breaks: 'Code that subtracts the numbers of ones.', catches: ['Subtracts the numbers of ones', 'Counts the ones of the difference', 'Stops when one of the numbers is used up', 'Compares the digits in base ten'] },
    { name: 'The second number is longer', in: { before: 5, after: 69 }, breaks: 'Code that stops when one of the numbers is used up, or that compares the digits in base ten.', catches: ['Stops when one of the numbers is used up', 'Compares the digits in base ten'] },
    { name: 'Only the highest switch', in: { before: 1073741823, after: 2147483647 }, breaks: 'Code that stops when one of the numbers is used up, or that compares the digits in base ten.', catches: ['Stops when one of the numbers is used up', 'Compares the digits in base ten'] },
    { name: 'Only the lowest switch', in: { before: 6, after: 7 }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'All 31 switches', in: { before: 1431655765, after: 715827882 }, breaks: 'Code that counts the ones of the difference.', catches: ['Subtracts the numbers of ones', 'Counts the ones of the difference', 'Stops when one of the numbers is used up', 'Compares the digits in base ten'] },
    { name: 'Both dark', in: { before: 0, after: 0 }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'Differences in the upper half', in: { before: 2147418112, after: 65535 }, breaks: 'Code that subtracts the numbers of ones, or that counts the ones of the difference.', catches: ['Subtracts the numbers of ones', 'Counts the ones of the difference', 'Stops when one of the numbers is used up', 'Compares the digits in base ten'] },
  ],
  random: (r) => ({ before: r.int(0, 255), after: r.int(0, 255) }),

  approaches: [
    {
      id: 'place-by-place',
      name: 'Compare place by place',
      time: 'O(b)', space: 'O(1)', growth: false,
      cost: 'b is the number of places of the larger number in base two, at most 31. Each of them takes one step, whether the digits differ or not.',
      idea: [
        'Compare the last digits of both numbers: `before & 1` and `after & 1`. If they are different, count one.',
        'Then cut the last digit off both numbers with `>> 1`, and compare the next ones. Go on as long as at least one of the numbers is not 0.',
      ],
      right: 'Each round compares the two digits of one place, from the lowest up. When both numbers have become 0, only zeros are left in both, and they do not differ. So every place at which a difference is possible was looked at once.',
      use: 'When you want to know which places differ and do something for each. It works in any other base too: `% base` takes the place of `& 1`, and a division by the base, rounded down, takes the place of the shift.',
      views: { bits: { type: 'grid', label: 'both scenes in base two' } },
      *steps({ before, after }) {
        const width = widthOf(before, after), worth = worthOf(width), top = Math.max(before, after).toString(2).length
        const draw = (at, say, found, tone) => ({ at, say, vars: { count: found }, bits: { rows: [bitsOf(before, width), bitsOf(after, width)], top: worth, left: ['before', 'after'], tone } })
        const pairs = (cols) => cols.flatMap((c) => [[0, c], [1, c]])
        let found = 0
        const differ = [], same = []
        yield draw('begin', 'Count the places at which the two scenes differ. Write them in base two, one below the other, and begin at the right end.', 0, {})
        for (let c = width - 1; c >= width - top && Math.max(before, after) > 0; c--) {
          const [a, b] = [bitsOf(before, width)[c], bitsOf(after, width)[c]]
          if (a !== b) found++
          yield draw(a !== b ? ['compare', 'differ', 'cut'] : ['compare', 'cut'], `The switch worth ${worth[c]}: ${a} before and ${b} after. ${a !== b ? `That is different, so count it: ${found}.` : `That is the same, so the count stays at ${found}.`}`, found, { good: pairs(differ), gone: pairs(same), now: pairs([c]) })
          ;(a !== b ? differ : same).push(c)
        }
        yield draw('done', `${Math.max(before, after) ? 'Nothing is left of either number' : 'Both numbers are 0, so there is nothing to compare'}. The answer is ${found}.`, found, { good: pairs(differ), gone: pairs(same) })
        return found
      },
      code: {
        python: `
def switches_to_flip(before, after):
    count = 0                                 #@ begin
    while before > 0 or after > 0:
        if before & 1 != after & 1:           #@ compare
            count += 1                        #@ differ
        before >>= 1                          #@ cut
        after >>= 1                           #@ cut
    return count                              #@ done
`,
        js: `
function switchesToFlip(before, after) {
  let count = 0;                              //@ begin
  while (before > 0 || after > 0) {
    if ((before & 1) !== (after & 1)) count++;   //@ compare differ
    before >>= 1;                             //@ cut
    after >>= 1;                              //@ cut
  }
  return count;                               //@ done
}
`,
        java: `
class Solution {
  static int switchesToFlip(int before, int after) {
    int count = 0;                            //@ begin
    while (before > 0 || after > 0) {
      if ((before & 1) != (after & 1)) count++;   //@ compare differ
      before >>= 1;                           //@ cut
      after >>= 1;                            //@ cut
    }
    return count;                             //@ done
  }
}
`,
        cpp: `
int switchesToFlip(int before, int after) {
  int count = 0;                              //@ begin
  while (before > 0 || after > 0) {
    if ((before & 1) != (after & 1)) count++;   //@ compare differ
    before >>= 1;                             //@ cut
    after >>= 1;                              //@ cut
  }
  return count;                               //@ done
}
`,
      },
    },
    {
      id: 'four-at-a-time',
      name: 'Combine with XOR, count four places at a time',
      time: 'O(b)', space: 'O(1)', growth: false,
      cost: 'For 31 places there are at most eight rounds, one for each group of four. The table has 16 entries, however large the numbers are.',
      idea: [
        '`before ^ after` is called XOR. It has a 1 at each place where the two differ, and a 0 where they are the same. So the two numbers become one, and its ones have to be counted.',
        'Four places together are a number from 0 to 15. Write down once how many ones each of these 16 numbers has. Then look up the last four places, cut them off and go on.',
      ],
      right: 'XOR compares each place by itself: 1 with 0 gives 1, two equal digits give 0. The groups of four cut the result into pieces that do not overlap, so each 1 lies in exactly one piece and is counted there once.',
      use: 'When very many pairs have to be compared, for instance the fingerprints of images. Then the table has 256 or 65,536 entries, so that there are fewer rounds.',
      views: { bits: { type: 'grid', label: 'both scenes and what differs' }, table: { type: 'row', label: 'ones of the numbers 0 to 15' } },
      *steps({ before, after }) {
        const width = Math.ceil(widthOf(before, after) / 4) * 4, worth = worthOf(width), table = range(0, 16).map(count), all = before ^ after
        const draw = (at, say, found, rows, tone, look = {}) => ({ at, say, vars: { count: found }, bits: { rows: rows.map((x) => (x === null ? Array(width).fill('') : bitsOf(x, width))), top: worth, left: ['before', 'after', 'differ'], tone }, table: { cells: table, tone: look } })
        let rest = all, found = 0, group = 0
        yield draw('begin', 'Prepare a table: how many ones do the numbers from 0 to 15 have? With it four places can be counted at one look.', 0, [before, after, null], {})
        yield draw('xor', `XOR of both numbers has a 1 wherever they differ: ${all} is ${all.toString(2)} in base two.`, 0, [before, after, all], { now: marks(all, width, 2) })
        while (rest > 0) {
          const four = rest & 15, cols = range(width - 4 * group - 4, width - 4 * group)
          found += table[four]
          yield draw('look', `${group ? 'The next' : 'The last'} four places are ${bitsOf(four, 4).join('')}, that is ${four}. The table says ${table[four]}, so the count is ${found}.`, found, [before, after, all], { now: cols.map((c) => [2, c]), gone: range(width - 4 * group, width).map((c) => [2, c]) }, { now: [four] })
          rest >>= 4
          group++
        }
        yield draw('done', `${all ? 'Nothing is left' : 'The numbers are the same, there is nothing to look up'}. The answer is ${found}.`, found, [before, after, all], { good: marks(all, width, 2) })
        return found
      },
      code: {
        python: `
ONES = [0, 1, 1, 2, 1, 2, 2, 3, 1, 2, 2, 3, 2, 3, 3, 4]   #@ begin

def switches_to_flip(before, after):
    differ = before ^ after                   #@ xor
    count = 0
    while differ > 0:
        count += ONES[differ & 15]            #@ look
        differ >>= 4                          #@ look
    return count                              #@ done
`,
        js: `
const ONES = [0, 1, 1, 2, 1, 2, 2, 3, 1, 2, 2, 3, 2, 3, 3, 4];   //@ begin

function switchesToFlip(before, after) {
  let differ = before ^ after;                //@ xor
  let count = 0;
  while (differ > 0) {
    count += ONES[differ & 15];               //@ look
    differ >>= 4;                             //@ look
  }
  return count;                               //@ done
}
`,
        java: `
class Solution {
  static final int[] ONES = {0, 1, 1, 2, 1, 2, 2, 3, 1, 2, 2, 3, 2, 3, 3, 4};   //@ begin

  static int switchesToFlip(int before, int after) {
    int differ = before ^ after;              //@ xor
    int count = 0;
    while (differ > 0) {
      count += ONES[differ & 15];             //@ look
      differ >>= 4;                           //@ look
    }
    return count;                             //@ done
  }
}
`,
        cpp: `
const int ONES[] = {0, 1, 1, 2, 1, 2, 2, 3, 1, 2, 2, 3, 2, 3, 3, 4};   //@ begin

int switchesToFlip(int before, int after) {
  int differ = before ^ after;                //@ xor
  int count = 0;
  while (differ > 0) {
    count += ONES[differ & 15];               //@ look
    differ >>= 4;                             //@ look
  }
  return count;                               //@ done
}
`,
      },
    },
    {
      id: 'one-round-per-difference',
      name: 'Combine with XOR, remove one difference a round',
      time: 'O(k)', space: 'O(1)', growth: false,
      cost: 'k is the answer itself. There are as many rounds as there are differences, wherever they lie. Two equal scenes take no round at all.',
      idea: [
        'Combine both numbers with `before ^ after`, called XOR. The result has a 1 for each place where they differ, and a 0 everywhere else.',
        'Now remove the lowest 1 with `differ & (differ - 1)` and count. Repeat this until the number is 0. The places at which both scenes agree are skipped without being looked at.',
      ],
      right: 'Taking 1 away turns the lowest 1 into a 0 and the zeros behind it into ones. In front of it nothing changes. `&` with the number before therefore removes exactly this 1. So every round takes away one difference, and at 0 all of them are counted.',
      use: 'As the usual answer when the language has no ready command, above all when the numbers differ at few places. That is how errors in a transmission are counted: few bits are wrong, and each costs one round.',
      views: { bits: { type: 'grid', label: 'what differs, and what one round does to it' } },
      *steps({ before, after }) {
        const width = widthOf(before, after), worth = worthOf(width), all = before ^ after
        let rest = all, found = 0
        // The last two rows show a round: the number less 1, and what & leaves of both
        const draw = (at, say, now, tone, round) => ({ at, say, vars: { count: found, differ: round ? round[1] : now }, bits: { rows: [before, after, now, ...(round ?? [null, null])].map((x) => (x === null ? Array(width).fill('') : bitsOf(x, width))), top: worth, left: ['before', 'after', 'differ', 'less 1', '& gives'], tone } })
        yield draw('xor', all ? `Combine both with XOR. The ones show where they differ, at ${count(all) > 6 ? `${count(all)} places` : listed(worth.filter((w) => Math.floor(all / w) % 2))}. Now count them.` : 'Combine both with XOR. They are the same, so nothing but zeros is left.', all, { now: marks(all, width, 2) })
        while (rest > 0) {
          const next = rest & (rest - 1), off = rest - next, c = width - 1 - Math.log2(off)
          found++
          yield draw('remove', `Less 1, everything from the lowest one on turns over. So & drops just this one, worth ${off}. The count is ${found}, ${next ? `and ${next} is left` : 'and nothing is left'}.`, rest, { now: [[2, c]], bad: range(c, width).map((k) => [3, k]), pair: [[0, c], [1, c]], good: marks(next, width, 4) }, [rest - 1, next])
          rest = next
        }
        yield draw('done', `The number is 0, so all differences are counted. The answer is ${switches(found)}.`, 0, { good: marks(all, width, 0).concat(marks(all, width, 1), range(0, width).flatMap((c) => (bitsOf(all, width)[c] ? [[0, c], [1, c]] : []))) })
        return found
      },
      code: {
        python: `
def switches_to_flip(before, after):
    differ = before ^ after                   #@ xor
    count = 0
    while differ > 0:
        differ &= differ - 1                  #@ remove
        count += 1                            #@ remove
    return count                              #@ done
`,
        js: `
function switchesToFlip(before, after) {
  let differ = before ^ after;                //@ xor
  let count = 0;
  while (differ > 0) {
    differ &= differ - 1;                     //@ remove
    count++;                                  //@ remove
  }
  return count;                               //@ done
}
`,
        java: `
class Solution {
  static int switchesToFlip(int before, int after) {
    int differ = before ^ after;              //@ xor
    int count = 0;
    while (differ > 0) {
      differ &= differ - 1;                   //@ remove
      count++;                                //@ remove
    }
    return count;                             //@ done
  }
}
`,
        cpp: `
int switchesToFlip(int before, int after) {
  int differ = before ^ after;                //@ xor
  int count = 0;
  while (differ > 0) {
    differ &= differ - 1;                     //@ remove
    count++;                                  //@ remove
  }
  return count;                               //@ done
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Subtracts the numbers of ones',
      js: `
function switchesToFlip(before, after) {
  const ones = (x) => x.toString(2).split("1").length - 1;
  return Math.abs(ones(before) - ones(after));
}
`,
    },
    {
      name: 'Counts the ones of the difference',
      js: `
function switchesToFlip(before, after) {
  return Math.abs(before - after).toString(2).split("1").length - 1;
}
`,
    },
    {
      name: 'Stops when one of the numbers is used up',
      js: `
function switchesToFlip(before, after) {
  let count = 0;
  while (before > 0 && after > 0) {
    if ((before & 1) !== (after & 1)) count++;
    before >>= 1;
    after >>= 1;
  }
  return count;
}
`,
    },
    {
      name: 'Compares the digits in base ten',
      js: `
function switchesToFlip(before, after) {
  const width = Math.max(String(before).length, String(after).length);
  const a = String(before).padStart(width, "0"), b = String(after).padStart(width, "0");
  return [...a].filter((digit, i) => digit !== b[i]).length;
}
`,
    },
  ],
  mistakes: [
    { title: 'Comparing only how many are on', text: 'Two scenes may have the same number of lights and still be quite different. 12 and 3 both have two ones, but not a single one in common.', wrong: 'Subtracts the numbers of ones', shows: { before: 12, after: 3 } },
    { title: 'Subtracting instead of combining', text: 'A subtraction borrows from the next place, so one place changes the others. 8 − 7 is 1, although all four digits differ. XOR looks at each place by itself.', wrong: 'Counts the ones of the difference', shows: { before: 8, after: 7 } },
    { title: 'Ending the loop too early', text: 'When the smaller number is used up, the larger one may still have ones. Each of them is a difference. The loop has to run while one or the other is not 0.', wrong: 'Stops when one of the numbers is used up', shows: { before: 1, after: 9 } },
    { title: 'Leaving out brackets around `&`', text: 'In JavaScript, Java and C++ the comparison is done before `&`. So `before & 1 != after & 1` does not mean what it says. In Java it does not even compile. Put brackets around both sides.' },
  ],
  questions: [
    { q: 'Is there a ready command?', a: 'Yes. In Python `(before ^ after).bit_count()`, in Java `Integer.bitCount(before ^ after)`, in C++20 `popcount` for unsigned numbers. JavaScript has none, there you write the loop.' },
    { q: 'What is this number used for?', a: 'To correct errors, for example. If any two allowed words differ in at least three bits, a single wrong bit can be found and put right, because the right word is still the nearest one.' },
    { q: 'Does it also work for two texts?', a: 'Yes, if they have the same length: count the places with different letters. Bits are the case with only two letters.' },
    { q: 'What if I want to compare every two numbers of a long list?', a: 'If you only need the sum of all differences, do not take the pairs one by one. For each place count how many numbers have a 1 there and how many a 0. The product of the two counts says how many pairs differ at this place. Add up these products.' },
    { q: 'What about negative numbers?', a: 'XOR works as before, but the result may be negative, and then `differ > 0` ends the loop at once. Test for `!= 0`. In Java and JavaScript also shift with `>>>`, because `>>` fills a negative number up with ones and never gets to 0. In C++ store the result as `unsigned`. In Python cut it to 32 places first with `& 0xffffffff`.' },
  ],
  related: ['how-many-ones-in-base-two', 'ones-for-all-numbers-up-to-n', 'number-without-a-partner'],
}
