const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const times = (n) => (n === 1 ? '1 swap' : `${n} swaps`)
const word = (painted) => (painted ? 'painted' : 'bare')
const placesOf = (n) => n.toString(2).split('').map((b, i, all) => [Number(b), 2 ** (all.length - 1 - i)])
const isPaintedStone = (i) => placesOf(i).filter(([b]) => b).length % 2 === 1
const spot = (i) => [Math.floor(i / 8), i % 8]
const linesFor = (place) => Math.max(2, Math.ceil((place + 1) / 8))
// The first `count` stones, eight to a line. `marked` puts a letter on some of them.
const floor = (count, marked = {}) => range(0, Math.ceil(count / 8)).map((r) => range(8 * r, Math.min(count, 8 * r + 8)).map((i) => marked[i] ?? (isPaintedStone(i) ? '#' : '.')))
const firsts = (count) => range(0, Math.ceil(count / 8)).map((r) => 8 * r)
const FLOOR = { type: 'grid', look: 'map', label: 'the floor, each line with its first number' }

export default {
  rank: 803,
  title: 'A row that grows by its opposite',
  known: ['Thue-Morse sequence'],
  also: ['k-th symbol in grammar', 'thue morse', 'append the complement of the string', 'fair turn order'],
  level: 'medium',
  tags: ['bit tricks', 'recursion', 'maths'],
  topics: [],
  about: 'A row doubles again and again by adding its own opposite. Say what stands at a place that is far too distant to build.',

  task: [
    'A floor is laid with bare and painted stones, eight to a line, in the order in which words stand on a page. The first stone is bare. Then everything that lies there is laid once more right behind it, but swapped: for a bare stone there comes a painted one, and for a painted stone a bare one.',
    'So after 1 stone there are 2, then 4, 8, 16 and so on, without end. The row begins with bare, painted, painted, bare, painted, bare, bare, painted.',
    'The stones are numbered in this order, and the first one has the number 0. Is the stone with the number `place` painted? Return true if it is, and false if it is bare.',
  ],
  call: {
    name: 'isPainted',
    takes: { place: { type: 'long', label: 'Number of the stone', min: 0, max: 1000000000000000, most: 63 } },
    gives: 'bool',
  },
  examples: [
    { in: { place: 37 }, out: true, why: 'Stone 37 is laid when 32 stones lie there. It is the copy of stone 37 − 32 = 5. Stone 5 is bare, so stone 37 is painted.' },
    { in: { place: 5 }, out: false, why: 'The row begins with bare, painted, painted, bare, painted, bare. The last of these has the number 5, because counting begins with 0.' },
    { in: { place: 2 }, out: true, why: 'When stones 0 and 1 lie there, both are copied and swapped. Stone 2 is the copy of stone 0, which is bare.' },
    { in: { place: 0 }, out: false, why: 'The very first stone is bare.' },
  ],
  limits: [
    { is: 'Stones from 0 to 1,000,000,000,000,000', so: 'At one byte for each stone that is a million gigabytes. So the answer has to be found without laying the floor.' },
    { is: 'Stones far beyond number 4,294,967,296', so: 'That is 2 to the power of 32. In JavaScript `&` and `>>` lose everything above it, `%` and a division do not.', met: ({ place }) => place > 4294967295 },
  ],
  hints: [
    'Stone 37 is the copy of another stone. Which one? How many stones lay there before this copy was made?',
    'The other stone is a copy too. Follow the copies back until you come to a stone that you know already, and count the swaps.',
    'Write the number of the stone as a sum of 1, 2, 4, 8 and so on, each used once at most. What does this sum have to do with the jumps back?',
  ],
  asks: {
    views: { floor: FLOOR },
    *steps() {
      const draw = (say, count, extra = {}, marked) => ({ say, floor: { rows: floor(count, marked), left: firsts(count), tone: {}, ...extra } })
      yield draw('The first stone lies there. It has the number 0, and it is bare.', 1)
      yield draw('Lay it once more, but swapped: stone 1 is painted, and that is drawn as a filled square.', 2, { arrows: [[[0, 0], [0, 1]]] })
      yield draw('Lay both of them once more, each one swapped. Stone 2 is painted, stone 3 is bare.', 4, { arrows: [[[0, 0], [0, 2]], [[0, 1], [0, 3]]] })
      yield draw('Bare and painted do not take turns. Stones 1 and 2 are both painted (P). So it is not enough to ask whether the number is odd.', 4, { tone: { bad: [[0, 1], [0, 2]] } }, { 1: 'P', 2: 'P' })
      yield draw('Four more stones, and the first line is full. The second line is the first one with every stone swapped.', 16, { arrows: [[[0, 0], [1, 0]], [[0, 7], [1, 7]]] })
      yield draw('Two more copies, and 64 stones lie there. The line with the 32 in front begins with stone 32, so stone 37 is the sixth one in it. It is painted, return true.', 64, { tone: { good: [spot(37)] } }, { 37: 'P' })
    },
  },
  hidden: [
    { name: 'The second stone', in: { place: 1 }, breaks: 'Code that counts the stones from 1.', catches: ['Counts the stones from 1'] },
    { name: 'The last stone of the first line', in: { place: 7 }, breaks: 'Code that counts the stones from 1.', catches: ['Counts the stones from 1'] },
    { name: 'The first stone of a new copy', in: { place: 32 }, breaks: 'Code that lets bare and painted take turns.', catches: ['Lets bare and painted take turns', 'Swaps at every digit, also at a 0'] },
    { name: 'The last stone before a new copy', in: { place: 63 }, breaks: 'Code that lets bare and painted take turns, or that counts the stones from 1.', catches: ['Lets bare and painted take turns', 'Counts the stones from 1'] },
    { name: 'An even number of swaps, far away', in: { place: 1023 }, breaks: 'Code that lets bare and painted take turns, or that counts the stones from 1.', catches: ['Lets bare and painted take turns', 'Counts the stones from 1'] },
    { name: 'An odd number of swaps, far away', in: { place: 2047 }, breaks: 'Code that counts the stones from 1.', catches: ['Counts the stones from 1'] },
    { name: 'Stone 100,000', in: { place: 100000 }, breaks: 'Code that swaps at every digit, also at a 0.', catches: ['Swaps at every digit, also at a 0'] },
    { name: 'Stone 65,537', in: { place: 65537 }, breaks: 'Code that swaps at every digit, also at a 0.', catches: ['Lets bare and painted take turns', 'Swaps at every digit, also at a 0', 'Counts the stones from 1'] },
    { name: 'One stone far beyond 2 billion', size: 2147483648, make: () => ({ place: 2147483648 }), want: () => true, breaks: 'Code that cuts large numbers down to 32 bits. This one turns negative there.', catches: ['lay-the-stones', 'Cuts large numbers down to 32 bits'] },
    { name: 'The same, twice as far', size: 4294967296, make: () => ({ place: 4294967296 }), want: () => true, breaks: 'Code that cuts large numbers down to 32 bits. Nothing but zeros is left of this one.', catches: ['lay-the-stones', 'Cuts large numbers down to 32 bits'] },
    { name: 'Two ones, the higher one far away', size: 1099511627777, make: () => ({ place: 1099511627777 }), want: () => false, breaks: 'Code that cuts large numbers down to 32 bits. It sees only the lower of the two ones.', catches: ['lay-the-stones', 'Cuts large numbers down to 32 bits'] },
    { name: 'Random, size 1,000,000,000,000,000', size: 1000000000000000, make: 'random', breaks: 'Ways that are right but too slow. “Lay all stones up to this one” runs out of memory here.', catches: ['lay-the-stones', 'Swaps at every digit, also at a 0', 'Counts the stones from 1'] },
    { name: 'Hardest, size 1,000,000,000,000,000', size: 1000000000000000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Lay all stones up to this one” runs out of memory here.', catches: ['lay-the-stones'] },
  ],
  random: (r, n) => ({ place: n ? r.int(Math.ceil(n / 2), n) : r.int(0, 63) }),
  worst: (n) => ({ place: n }),

  approaches: [
    {
      id: 'lay-the-stones',
      name: 'Lay all stones up to this one',
      time: 'O(n)', space: 'O(n)',
      cost: 'n is the number of the stone. Every stone before it is laid and kept.',
      idea: [
        'Do what the task says. `painted` holds one entry for each stone up to `place`: true for a painted one, false for a bare one. At first all of them are false, and for stone 0 that is right.',
        '`laid` is the number of stones that lie there already. The next `laid` stones are the copy: stone `i` gets the opposite of stone `i - laid`. Then twice as many lie there.',
        'The last copy is cut off at stone `place`, since nobody asks for the ones behind it.',
      ],
      right: 'Each round copies stones that are finished already, and it fills the row up to the next power of two. So every stone is decided exactly once, just as the task describes it.',
      use: 'For stones up to some millions, or when you need all of them.',
      views: { floor: FLOOR },
      *steps({ place }) {
        const painted = [false]
        let laid = 1
        const draw = (at, say, count, extra = {}, marked) => ({ at, say, vars: { laid }, floor: { rows: floor(count, marked), left: firsts(count), tone: {}, ...extra } })
        yield draw('first', 'Stone 0 is bare. So far one stone lies there.', 1)
        while (laid <= place) {
          const end = Math.min(2 * laid, place + 1)
          for (let i = laid; i < end; i++) painted[i] = !painted[i - laid]
          const last = end - 1, cut = end < 2 * laid
          const what = laid === 1 ? 'Copy it and swap it: stone 1 is painted.' : last === laid ? `Copy the row and swap it. Only stone ${laid} is needed, the opposite of stone 0.` : `Copy ${cut ? `the first ${end - laid} of the ${laid} stones` : laid === 2 ? 'both stones' : `all ${laid} stones`} and swap them. They become the stones ${laid} ${last === laid + 1 ? 'and' : 'to'} ${last}${cut ? ', and more are not needed' : ''}.`
          const arrows = [[spot(0), spot(laid)], ...(last > laid ? [[spot(last - laid), spot(last)]] : [])]
          laid *= 2
          yield draw(['copy', 'double'], what, end, { arrows })
        }
        yield draw('done', `Stone ${place} lies there now, and it is ${word(painted[place])}${place ? `, the opposite of stone ${place - laid / 2}` : ''}. The answer is ${painted[place]}.`, place + 1, { tone: { good: [spot(place)] } }, { [place]: painted[place] ? 'P' : 'B' })
        return painted[place]
      },
      code: {
        python: `
def is_painted(place):
    painted = [False] * (place + 1)                     #@ first
    laid = 1
    while laid <= place:
        for i in range(laid, min(2 * laid, place + 1)):
            painted[i] = not painted[i - laid]             #@ copy
        laid *= 2                                    #@ double
    return painted[place]                               #@ done
`,
        js: `
function isPainted(place) {
  const painted = new Array(place + 1).fill(false);     //@ first
  let laid = 1;
  while (laid <= place) {
    for (let i = laid; i < 2 * laid && i <= place; i++) {
      painted[i] = !painted[i - laid];                     //@ copy
    }
    laid *= 2;                                       //@ double
  }
  return painted[place];                                //@ done
}
`,
        java: `
class Solution {
  static boolean isPainted(long place) {
    boolean[] painted = new boolean[Math.toIntExact(place + 1)]; //@ first
    long laid = 1;
    while (laid <= place) {
      for (long i = laid; i < 2 * laid && i <= place; i++) {
        painted[(int) i] = !painted[(int) (i - laid)];     //@ copy
      }
      laid *= 2;                                     //@ double
    }
    return painted[(int) place];                        //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool isPainted(long long place) {
  vector<bool> painted(place + 1, false);               //@ first
  long long laid = 1;
  while (laid <= place) {
    for (long long i = laid; i < 2 * laid && i <= place; i++) {
      painted[i] = !painted[i - laid];                     //@ copy
    }
    laid *= 2;                                       //@ double
  }
  return painted[place];                                //@ done
}
`,
      },
    },
    {
      id: 'jump-back',
      name: 'Jump back to the stone it was copied from',
      time: 'O(log n)', space: 'O(1)',
      cost: 'Every jump takes away more than half of the number. So even for a million billion stones there are fewer than 50 jumps.',
      idea: [
        'Every stone but the first is a copy. If `laid` stones lay there when it was added, then it was copied from the stone `laid` places before it, and it is the opposite of that stone.',
        '`laid` is always 1, 2, 4, 8 and so on. For stone `place` it is the largest of these that is not above `place`.',
        'So jump back by `laid` and note one swap in `painted`. The stone you come to is a copy as well, only from an earlier time. Halve `laid` until it is not above the new `place`, and jump again. Go on until you are at stone 0, which is bare.',
        '`painted` changes with every jump. After an even number of swaps the asked stone is like stone 0, after an odd number it is the opposite.',
      ],
      right: 'When `laid` stones lie there, the copy makes the stones from `laid` up to `2 * laid - 1`. So the largest power of two that is not above the number of a stone tells which copy it belongs to. Each jump makes the number smaller, so the way always ends at stone 0.',
      use: 'When a thing is made of copies of itself: do not build it, ask where the wanted piece comes from. The same helps with folded paper, with patterns in patterns and with long texts that are described by a short rule.',
      views: { floor: FLOOR },
      *steps({ place }) {
        const asked = place, arrows = []
        let laid = 1, painted = false, jumps = 0
        const size = 8 * linesFor(asked)
        const draw = (at, say, more = {}, marked = { [asked]: '?' }) => ({ at, say, vars: { place, laid, painted }, floor: { rows: floor(size, marked), left: firsts(size), tone: { now: [spot(asked)] }, arrows: [...arrows], ...more } })
        yield draw('begin', `Is stone ${asked} painted, the one with the question mark? The floor is drawn only to look at, the way back does not need it.`)
        while (2 * laid <= place) laid *= 2
        if (laid > 1) yield draw('find', `The largest of 1, 2, 4, 8 and so on that is not above ${asked} is ${laid}. So ${laid} stones lay there when stone ${asked} was added.`)
        while (place > 0) {
          let halved = false
          while (laid > place) { laid /= 2; halved = true }
          const from = place
          place -= laid
          painted = !painted
          jumps++
          arrows.push([spot(from), spot(place)])
          const back = `${from} − ${laid} = ${place}`
          const say = asked === 1 ? 'One stone lay there when stone 1 was added. So stone 1 is the copy of stone 0, and one swap makes it the opposite.'
            : jumps === 1 ? `So it is the copy of the stone ${laid} place${laid === 1 ? '' : 's'} before it: ${back}. One swap, so stone ${asked} is the opposite of stone ${place}.`
            : `Stone ${from} is a copy too, made when ${laid === 1 ? '1 stone' : `${laid} stones`} lay there. ${back}. After ${jumps} swaps stone ${asked} ${jumps % 2 ? 'is the opposite of' : 'looks like'} stone ${place}.`
          yield draw(halved ? ['half', 'jump'] : 'jump', say)
        }
        yield draw('done', `Stone 0 is bare. ${jumps ? `With ${times(jumps)}, ${jumps % 2 ? 'an odd number' : 'an even number'}, stone ${asked} is ${word(painted)}.` : 'No swap is needed.'} The answer is ${painted}.`, { tone: { good: [spot(asked)] } }, { [asked]: painted ? 'P' : 'B' })
        return painted
      },
      code: {
        python: `
def is_painted(place):
    painted = False              #@ begin
    laid = 1
    while 2 * laid <= place:
        laid *= 2             #@ find
    while place > 0:
        if laid <= place:
            place -= laid     #@ jump
            painted = not painted   #@ jump
        laid //= 2            #@ half
    return painted               #@ done
`,
        js: `
function isPainted(place) {
  let painted = false;           //@ begin
  let laid = 1;
  while (2 * laid <= place) {
    laid *= 2;                //@ find
  }
  while (place > 0) {
    if (laid <= place) {
      place -= laid;          //@ jump
      painted = !painted;           //@ jump
    }
    laid /= 2;                //@ half
  }
  return painted;                //@ done
}
`,
        java: `
class Solution {
  static boolean isPainted(long place) {
    boolean painted = false;     //@ begin
    long laid = 1;
    while (2 * laid <= place) {
      laid *= 2;              //@ find
    }
    while (place > 0) {
      if (laid <= place) {
        place -= laid;        //@ jump
        painted = !painted;         //@ jump
      }
      laid /= 2;              //@ half
    }
    return painted;              //@ done
  }
}
`,
        cpp: `
bool isPainted(long long place) {
  bool painted = false;          //@ begin
  long long laid = 1;
  while (2 * laid <= place) {
    laid *= 2;                //@ find
  }
  while (place > 0) {
    if (laid <= place) {
      place -= laid;          //@ jump
      painted = !painted;           //@ jump
    }
    laid /= 2;                //@ half
  }
  return painted;                //@ done
}
`,
      },
    },
    {
      id: 'count-the-ones',
      name: 'Count the ones in base two',
      time: 'O(log n)', space: 'O(1)',
      cost: 'One step for each place in base two. A million billion has 50 places.',
      idea: [
        'Look at the jumps of stone 37: they were 32, 4 and 1, and 32 + 4 + 1 is 37. The jumps are always different powers of two, and together they are the number of the stone.',
        'That is how a number is written in base two. 37 is 100101: it has a 1 at the places worth 32, 4 and 1. So there is one jump for each 1.',
        'So the stone is painted exactly when its number has an odd number of ones in base two. In which order they are counted does not matter.',
        'The last digit is the easiest to read: it is a 1 when `place` is odd. Then change `painted`. After that divide `place` by 2 and drop the remainder, and all other digits move one to the right.',
      ],
      right: 'Each jump takes the largest power of two out of the number. In base two this removes the first 1 and leaves all other places as they are. So the number of jumps is the number of ones, and each of them is one swap, beginning with bare.',
      use: 'As the usual answer. Whether the number of ones is odd is called the parity of a number. It is also used to notice that a single bit was changed on the way through a cable.',
      views: { places: { type: 'grid', label: 'the number in base two, read from the right' } },
      *steps({ place }) {
        const asked = place, bits = placesOf(asked), last = bits.length - 1, jumps = bits.filter(([b]) => b).map(([, w]) => w), after = bits.map(() => '')
        let painted = false, ones = 0
        const draw = (at, say, tone) => ({ at, say, vars: { place, painted }, places: { rows: [bits.map(([b]) => b), [...after]], top: bits.map(([, w]) => w), left: [asked, 'painted'], tone } })
        const all = bits.flatMap(([b], c) => (b ? [[0, c]] : []))
        const start = !asked ? 'Stone 0 needs no jump, and the number 0 has no ones.' : jumps.length === 1 ? `From stone ${asked} one jump by ${asked} leads back to stone 0. In base two that is a single 1. So count the ones.` : `${asked} = ${jumps.join(' + ')}. Each of these is one jump back, and in base two each of them is a 1. So count the ones.`
        yield draw('begin', start, { now: all })
        for (let c = last; place > 0; c--) {
          const odd = place % 2 === 1, was = place
          if (odd) { painted = !painted; ones++ }
          place = Math.floor(place / 2)
          after[c] = painted ? 'yes' : 'no'
          yield draw(odd ? ['one', 'next'] : 'next', `${was} is ${odd ? `odd, so the last digit is a 1: one swap, from ${word(!painted)} to ${word(painted)}` : `even, so the last digit is a 0: no swap, it stays ${word(painted)}`}. ${place ? `Half of ${was}${odd ? ', rounded down,' : ''} is ${place}, go on with that.` : 'Nothing is left of the number.'}`, { [odd ? 'good' : 'bad']: [[0, c]], now: [[1, c]] })
        }
        yield draw('done', `${asked} has ${ones === 1 ? '1 one' : ones ? `${ones} ones` : 'no ones'} in base two, ${ones % 2 ? 'an odd number' : 'an even number'}. So stone ${asked} is ${word(painted)}. The answer is ${painted}.`, { good: all })
        return painted
      },
      code: {
        python: `
def is_painted(place):
    painted = False              #@ begin
    while place > 0:
        if place % 2 == 1:
            painted = not painted   #@ one
        place //= 2           #@ next
    return painted               #@ done
`,
        js: `
function isPainted(place) {
  let painted = false;           //@ begin
  while (place > 0) {
    if (place % 2 === 1) {
      painted = !painted;           //@ one
    }
    place = Math.floor(place / 2);   //@ next
  }
  return painted;                //@ done
}
`,
        java: `
class Solution {
  static boolean isPainted(long place) {
    boolean painted = false;     //@ begin
    while (place > 0) {
      if (place % 2 == 1) {
        painted = !painted;         //@ one
      }
      place /= 2;             //@ next
    }
    return painted;              //@ done
  }
}
`,
        cpp: `
bool isPainted(long long place) {
  bool painted = false;          //@ begin
  while (place > 0) {
    if (place % 2 == 1) {
      painted = !painted;           //@ one
    }
    place /= 2;               //@ next
  }
  return painted;                //@ done
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Lets bare and painted take turns',
      js: `
function isPainted(place) {
  return place % 2 === 1;
}
`,
    },
    {
      name: 'Swaps at every digit, also at a 0',
      js: `
function isPainted(place) {
  let painted = false;
  while (place > 0) { painted = !painted; place = Math.floor(place / 2); }
  return painted;
}
`,
    },
    {
      name: 'Counts the stones from 1',
      js: `
function isPainted(place) {
  let painted = false;
  place = Math.max(0, place - 1);
  while (place > 0) { if (place % 2 === 1) painted = !painted; place = Math.floor(place / 2); }
  return painted;
}
`,
    },
    {
      name: 'Cuts large numbers down to 32 bits',
      js: `
function isPainted(place) {
  let painted = false;
  while (place > 0) { if (place & 1) painted = !painted; place >>= 1; }
  return painted;
}
`,
    },
  ],
  mistakes: [
    { title: 'Swapping the last stone and not the whole row', text: 'If you only add the opposite of the last stone each time, bare and painted take turns. But the whole row is copied, and that puts equal stones side by side: stones 1 and 2 are both painted.', wrong: 'Lets bare and painted take turns', shows: { place: 5 } },
    { title: 'Counting the digits and not the ones', text: 'A digit 0 stands for a copy the stone did not come from. No jump belongs to it, so there is no swap.', wrong: 'Swaps at every digit, also at a 0', shows: { place: 5 } },
    { title: 'Beginning with stone 1', text: 'With numbers from 0 the copies begin exactly at the stones 1, 2, 4, 8 and so on. Counted from 1 they begin at 2, 3, 5, 9, so stone 4 would jump by 4 and not by 2. So take away 1 first.', wrong: 'Counts the stones from 1', shows: { place: 37 } },
    { title: 'Using signs that work on 32 bits only', text: 'In JavaScript `place & 1` and `place >> 1` first cut the number down to 32 bits, and the first of these stands for the sign. From 2,147,483,648 on the answer can be wrong. `% 2` and `Math.floor(place / 2)` stay right.' },
  ],
  questions: [
    { q: 'What do the lines of the floor look like?', a: 'There are only two kinds. Every line is the first line, or the first line with every stone swapped. The number of a stone is 8 times its line plus its column, both counted from 0. In base two the last three places are the column, and the places before them are the line. So the ones of both are added up.' },
    { q: 'What is this row good for?', a: 'It gives fair turns. Two captains choose players, and the first choice is worth the most. If they take turns, the first one is ahead in every round. In the order A B B A the second one gets two choices in a row to make up for it, and with 8 or 16 choices the row goes on in the same way.' },
    { q: 'Does the pattern repeat at some point?', a: 'No, and more than that: no group of stones ever lies there three times in a row. Three equal stones side by side are one case of this, they never come up.' },
    { q: 'Is there a ready-made way to count the ones?', a: 'Yes. Python has `place.bit_count()`, Java `Long.bitCount(place)` and C++ `popcount` for numbers without a sign. In JavaScript `place.toString(2)` gives the digits in base two as a text.' },
    { q: 'How many of the first n stones are painted?', a: 'If n is even, exactly half of them: of the stones 0 and 1, of 2 and 3 and so on always one is painted, because their numbers differ only in the last place. If n is odd, look at the last stone in addition.' },
  ],
  related: ['how-many-ones-in-base-two', 'ones-for-all-numbers-up-to-n', 'xor-of-one-to-n', 'is-it-a-power-of-two'],
}
