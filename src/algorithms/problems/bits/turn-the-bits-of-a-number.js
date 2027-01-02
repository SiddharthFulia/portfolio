const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const listed = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : `${xs[0]}`)
// The 32 fields in four rows of eight, the most valuable one first
const bitAt = (x, place) => Math.floor(x / 2 ** place) % 2
const rowsOf = (x) => range(0, 4).map((r) => range(0, 8).map((c) => bitAt(x, 31 - 8 * r - c)))
const cellOf = (place) => [3 - Math.floor(place / 8), 7 - (place % 8)]
const cells = (places) => places.map(cellOf)
const LEFT = ['31–24', '23–16', '15–8', '7–0']
const byteText = (b) => b.toString(2).padStart(8, '0')
const turnByte = (b) => parseInt([...byteText(b)].reverse().join(''), 2)

export default {
  rank: 398,
  title: 'Turn the bits of a number around',
  known: ['bit reversal'],
  also: ['reverse bits', 'mirror the bits of a 32 bit integer', 'bit reverse'],
  level: 'easy',
  tags: ['bit tricks', 'divide and conquer', 'digit by digit'],
  topics: ['divide-conquer'],
  about: 'Read the 32 bits of a number from the back to the front, and say which number comes out.',

  task: [
    'An old machine reads numbers from paper strips. A strip has 32 fields in a row, punched for a 1 and blank for a 0, and the field on the right is worth 1, the next one 2, then 4 and so on. The places are counted from the right as well, beginning with 0.',
    'Somebody has put a strip in the wrong way round. The machine shows the number `strip`. Return the number that would have come out with the strip the right way round: the first bit has become the last one, the second bit the last but one, for all 32 fields.',
  ],
  call: {
    name: 'turnStrip',
    takes: { strip: { type: 'long', label: 'Number shown', min: 0, max: 4294967295, most: 9999 } },
    gives: 'long',
  },
  examples: [
    { in: { strip: 44 }, out: 872415232, why: '44 is 32 + 8 + 4: ones at the places 5, 3 and 2. From the other side these are the places 26, 28 and 29.' },
    { in: { strip: 5 }, out: 2684354560, why: 'The ones at the places 0 and 2 go to 31 and 29. The result is above 2,147,483,647, the largest signed number with 32 bits.' },
    { in: { strip: 6144 }, out: 1572864, why: 'The ones at 11 and 12 stand near the middle, so they do not move far: to 20 and 19.' },
    { in: { strip: 0 }, out: 0, why: 'A blank strip looks the same from both sides.' },
  ],
  limits: [
    { is: 'A number from 0 to 4,294,967,295', so: 'The result can have a 1 at place 31. In a signed 32-bit number that is the minus sign.' },
    { is: 'Always all 32 fields', so: 'Leading zeros count. They become the zeros on the right and make the result large.', met: () => true },
  ],
  hints: [
    'How do you get the last bit of a number, and how do you get rid of it? The remainder and the division by 2 do both.',
    'If you attach the bits you read to a new number one after the other, in which order do they stand there?',
    'For a faster way think of the strip as cut in the middle. What has to happen to the two halves, and what inside each of them?',
  ],
  asks: {
    views: { strip: { type: 'grid', label: 'the strip in four rows, places 31 to 0' }, turned: { type: 'grid', label: 'the same strip from the other side' } },
    *steps({ strip }) {
      const draw = (say, tone, out, toneOut) => ({ say, strip: { rows: rowsOf(strip), left: LEFT, tone }, turned: { rows: out === null ? rowsOf(0).map((r) => r.map(() => '')) : rowsOf(out), left: LEFT, tone: toneOut } })
      yield draw('The machine shows 44. Its strip has 32 fields. It is drawn here in four rows, the field worth 1 is at the lower right.', {}, null)
      yield draw('Three fields are punched, those worth 32, 8 and 4. That makes 44.', { now: cells([5, 3, 2]) }, null)
      yield draw('Seen from the other side, the very first field is the last one. All 32 fields change their places.', { pair: cells([31]) }, null, { pair: cells([0]) })
      yield draw('Only turning 101100 into 001101 would give 13. That is wrong: the 26 zeros in front belong to the strip.', { gone: cells(range(6, 32)), bad: cells(range(0, 6)) }, 13, { bad: cells(range(0, 6)) })
      yield draw('So the ones go to the places 26, 28 and 29. Return the number that stands there: 872415232.', { now: cells([5, 3, 2]) }, 872415232, { good: cells([26, 28, 29]) })
    },
  },
  hidden: [
    { name: 'All fields punched', in: { strip: 4294967295 }, breaks: 'Code that gives a negative number when place 31 is set.', catches: ['Gives a negative number when place 31 is set'] },
    { name: 'Only the field worth 1', in: { strip: 1 }, breaks: 'Code that stops as soon as only zeros are left.', catches: ['Stops as soon as only zeros are left', 'Gives a negative number when place 31 is set', 'Turns the order of the bytes, but not the bits in them'] },
    { name: 'Only the most valuable field', in: { strip: 2147483648 }, breaks: 'Code that turns the order of the bytes, but not the bits in them.', catches: ['Turns the order of the bytes, but not the bits in them'] },
    { name: 'Every other field', in: { strip: 1431655765 }, breaks: 'Code that stops as soon as only zeros are left, or that gives a negative number when place 31 is set.', catches: ['Stops as soon as only zeros are left', 'Gives a negative number when place 31 is set', 'Turns the order of the bytes, but not the bits in them'] },
    { name: 'The right half', in: { strip: 65535 }, breaks: 'Code that stops as soon as only zeros are left, or that gives a negative number when place 31 is set.', catches: ['Stops as soon as only zeros are left', 'Gives a negative number when place 31 is set'] },
    { name: 'The same from both sides', in: { strip: 2147483649 }, breaks: 'Code that turns the order of the bytes, but not the bits in them.', catches: ['Gives a negative number when place 31 is set', 'Turns the order of the bytes, but not the bits in them'] },
    { name: 'Four different bytes', in: { strip: 305419896 }, breaks: 'Code that turns the order of the bytes, but not the bits in them.', catches: ['Stops as soon as only zeros are left', 'Turns the order of the bytes, but not the bits in them'] },
    { name: 'Bytes that are their own mirror', in: { strip: 411116610 }, breaks: 'Code that stops as soon as only zeros are left.', catches: ['Stops as soon as only zeros are left'] },
    { name: 'A large odd number', in: { strip: 3203386111 }, breaks: 'Code that gives a negative number when place 31 is set.', catches: ['Gives a negative number when place 31 is set', 'Turns the order of the bytes, but not the bits in them'] },
  ],
  random: (r) => ({ strip: r.chance(0.2) ? 2 ** r.int(0, 13) : r.int(0, r.pick([15, 255, 9999])) }),

  approaches: [
    {
      id: 'bit-by-bit',
      name: 'Move one bit at a time',
      time: 'O(b)', space: 'O(1)',
      cost: 'One round for each bit. b is the number of bits, here always 32, also when the number is small.',
      idea: [
        'Take the last bit of the strip and put it to the end of a new number, 32 times. Taking it is the remainder of the division by 2, and dividing by 2 removes it.',
        'To put a bit to the end of `turned`, double `turned` first. That moves everything in it one place to the left and makes room at the right.',
      ],
      right: 'The bit that is read first is moved to the left in all 31 rounds that follow. So it ends up at place 31. The bit of the second round is moved 30 times and ends up at place 30, and so on. That is exactly the order from the other side.',
      use: 'When only a few numbers have to be turned. It is short and works for other numbers of bits too: in Python for any, in Java and C++ up to 63, in JavaScript up to 53.',
      views: { strip: { type: 'grid', label: 'strip, read from the lower right' }, turned: { type: 'grid', label: 'turned' } },
      *steps({ strip }) {
        let turned = 0, left = strip, i = 0
        const draw = (at, say, tone, toneOut) => ({ at, say, vars: { round: i, turned }, strip: { rows: rowsOf(strip), left: LEFT, tone }, turned: { rows: rowsOf(turned), left: LEFT, tone: toneOut } })
        yield draw('begin', 'Begin with turned = 0. Read the strip from its last field on.', { now: cells([0]) }, {})
        while (i < 32) {
          if (left === 0 && i < 31) {
            const before = turned, rest = 32 - i
            while (i < 32) { turned *= 2; i++ }
            yield draw('move', `The other ${rest} bits are 0. Each one still moves turned a place to the left: ${rest} times doubled, ${before} becomes ${turned}.`, { gone: cells(range(0, 32 - rest)), now: cells(range(32 - rest, 32)) }, { good: cells(range(0, 32).filter((q) => bitAt(turned, q))) })
          } else {
            const bit = left % 2, before = turned
            turned = turned * 2 + bit
            left = Math.floor(left / 2)
            i++
            yield draw('move', turned === 1 ? `The bit at place ${i - 1} is 1, the first one that counts. Append it, and turned is 1.` : turned ? `The bit at place ${i - 1} is ${bit}. Double turned, from ${before} to ${before * 2}, and append the ${bit}: ${turned}.` : `The bit at place ${i - 1} is 0. A zero in front of a number changes nothing, so turned stays 0 for now.`, { gone: cells(range(0, i - 1)), now: cells([i - 1]) }, { now: cells([0]) })
          }
        }
        yield draw('end', `All 32 bits have changed over. The result is ${turned}.`, { gone: cells(range(0, 32)) }, { good: cells(range(0, 32).filter((q) => bitAt(turned, q))) })
        return turned
      },
      growth: false,
      code: {
        python: `
def turn_strip(strip):
    turned = 0                               #@ begin
    for _ in range(32):
        turned = turned * 2 + strip % 2      #@ move
        strip //= 2                          #@ move
    return turned                            #@ end
`,
        js: `
function turnStrip(strip) {
  let turned = 0;                            //@ begin
  for (let i = 0; i < 32; i++) {
    turned = turned * 2 + strip % 2;         //@ move
    strip = Math.floor(strip / 2);           //@ move
  }
  return turned;                             //@ end
}
`,
        java: `
class Solution {
  static long turnStrip(long strip) {
    long turned = 0;                         //@ begin
    for (int i = 0; i < 32; i++) {
      turned = turned * 2 + strip % 2;       //@ move
      strip /= 2;                            //@ move
    }
    return turned;                           //@ end
  }
}
`,
        cpp: `
long long turnStrip(long long strip) {
  long long turned = 0;                      //@ begin
  for (int i = 0; i < 32; i++) {
    turned = turned * 2 + strip % 2;         //@ move
    strip /= 2;                              //@ move
  }
  return turned;                             //@ end
}
`,
      },
    },
    {
      id: 'byte-by-byte',
      name: 'Look up whole bytes in a table',
      time: 'O(b / 8)', space: 'O(1)',
      cost: 'Four look-ups for the 32 bits. The table with its 256 entries is made once and then serves all later calls.',
      idea: [
        'Turning a number is cheap once, but what if it happens a million times? Then the same small pieces turn up again and again. A piece of 8 bits has only 256 forms, so write down the turned form of each one beforehand.',
        'Now take the last 8 bits instead of the last one, look up their turned form, and put it to the end of the new number. After four rounds everything has changed over.',
      ],
      right: 'Turning the whole strip means two things: the four bytes come in the opposite order, and each byte is turned in itself. The loop takes the bytes from the back, which turns their order. The table takes care of what is inside.',
      use: 'When very many numbers are turned one after the other, for example in the sound of a radio or in the pixels of a picture.',
      views: { strip: { type: 'grid', label: 'strip, one byte in each row' }, turned: { type: 'grid', label: 'turned' } },
      *steps({ strip }) {
        let turned = 0
        const bytes = range(0, 4).map((i) => Math.floor(strip / 256 ** i) % 256)
        const draw = (at, say, i, tone, toneOut) => ({ at, say, vars: { ...(i === null ? {} : { byte: bytes[i] }), turned }, strip: { rows: rowsOf(strip), left: LEFT, tone }, turned: { rows: rowsOf(turned), left: LEFT, tone: toneOut } })
        yield draw('table', `The table is ready. For ${byteText(bytes[0])}, for example, it holds ${byteText(turnByte(bytes[0]))}: ${bytes[0]} becomes ${turnByte(bytes[0])}.`, null, { pair: cells(range(0, 8)) }, {})
        for (const [i, b] of bytes.entries()) {
          turned = turned * 256 + turnByte(b)
          yield draw('byte', `Byte ${i + 1} from the back is ${b}, and turned it is ${turnByte(b)}. Move turned 8 places to the left and put it to the end.`, i, { gone: cells(range(0, 8 * i)), now: cells(range(8 * i, 8 * i + 8)) }, { now: cells(range(0, 8)), kept: cells(range(8, 8 * i + 8)) })
        }
        yield draw('end', `Four bytes, four look-ups. The result is ${turned}.`, null, { gone: cells(range(0, 32)) }, { good: cells(range(0, 32).filter((q) => bitAt(turned, q))) })
        return turned
      },
      growth: false,
      code: {
        python: `
TABLE = [0] * 256
for b in range(256):
    TABLE[b] = TABLE[b // 2] // 2 + b % 2 * 128       #@ table

def turn_strip(strip):
    turned = 0
    for _ in range(4):
        turned = turned * 256 + TABLE[strip % 256]    #@ byte
        strip //= 256                                 #@ byte
    return turned                                     #@ end
`,
        js: `
const TABLE = Array(256).fill(0);
for (let b = 0; b < 256; b++) {
  TABLE[b] = (TABLE[b >> 1] >> 1) + (b % 2) * 128;    //@ table
}

function turnStrip(strip) {
  let turned = 0;
  for (let i = 0; i < 4; i++) {
    turned = turned * 256 + TABLE[strip % 256];       //@ byte
    strip = Math.floor(strip / 256);                  //@ byte
  }
  return turned;                                      //@ end
}
`,
        java: `
class Solution {
  static final int[] TABLE = new int[256];
  static {
    for (int b = 0; b < 256; b++) {
      TABLE[b] = TABLE[b / 2] / 2 + b % 2 * 128;      //@ table
    }
  }

  static long turnStrip(long strip) {
    long turned = 0;
    for (int i = 0; i < 4; i++) {
      turned = turned * 256 + TABLE[(int) (strip % 256)];   //@ byte
      strip /= 256;                                   //@ byte
    }
    return turned;                                    //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> makeTable() {
  vector<int> table(256);
  for (int b = 0; b < 256; b++) {
    table[b] = table[b / 2] / 2 + b % 2 * 128;        //@ table
  }
  return table;
}
const vector<int> TABLE = makeTable();

long long turnStrip(long long strip) {
  long long turned = 0;
  for (int i = 0; i < 4; i++) {
    turned = turned * 256 + TABLE[strip % 256];       //@ byte
    strip /= 256;                                     //@ byte
  }
  return turned;                                      //@ end
}
`,
      },
    },
    {
      id: 'swap-halves',
      name: 'Swap halves, quarters, eighths',
      time: 'O(log b)', space: 'O(1)',
      cost: 'Five swaps for 32 bits, six for 64. Each swap moves all bits at once with two shifts and two masks.',
      idea: [
        'Swap the left and the right half of the strip. Each half is now on the correct side, but still the wrong way round in itself. So do the same inside each half: swap its two bytes. Then the halves of each byte, then the pairs, then the neighbours.',
        'A mask picks the blocks that move. The mask `0x00ff00ff` has ones at every second byte. What lies under it goes 8 places to the left, everything else 8 places to the right, and both parts are joined again.',
      ],
      right: [
        'Turning a strip means: swap the halves, and turn each half in itself. For a half the same rule holds with quarters, and it ends at single bits, where nothing is left to turn.',
        'All blocks of the same size can move in one step, because they do not get in the way of each other. That is why five steps are enough.',
      ],
      use: 'When it has to be fast and there is no room for a table. Many processors can do it in one instruction.',
      views: { bits: { type: 'grid', label: 'the 32 bits, one byte in each row' } },
      *steps({ strip }) {
        const names = { 16: 'Swap the two halves, so rows 1 and 2 with rows 3 and 4', 8: 'Swap the two bytes of each half, so each row with its neighbour', 4: 'Swap the halves of each byte, the left four with the right four', 2: 'Swap the pairs inside each group of four', 1: 'Swap each bit with its neighbour' }
        let x = strip
        const draw = (at, say, tone, width) => ({ at, say, vars: { x, ...(width && { width }) }, bits: { rows: rowsOf(x), left: LEFT, tone } })
        yield draw('begin', x ? `${x} has ones at ${partsAt(x)}. In five swaps they go to the other side.` : 'The strip is blank. The swaps move zeros only.', { now: cells(range(0, 32).filter((q) => bitAt(x, q))) })
        for (const width of [16, 8, 4, 2, 1]) {
          const from = range(0, 32).map((q) => bitAt(x, q)), low = (q) => Math.floor(q / width) % 2 === 0
          x = from.reduce((sum, bit, q) => sum + bit * 2 ** (low(q) ? q + width : q - width), 0)
          yield draw('swap', `${names[width]}. ${x ? `The ones are at ${partsAt(x)} now.` : 'Zeros change places with zeros.'}`, { now: cells(range(0, 32).filter((q) => !low(q))), pair: cells(range(0, 32).filter(low)) }, width)
        }
        yield draw('end', x ? `Every bit is on the other side. As a number that is ${x}.` : 'The result is 0 again.', { good: cells(range(0, 32).filter((q) => bitAt(x, q))) })
        return x
      },
      growth: false,
      code: {
        python: `
WIDTHS = [16, 8, 4, 2, 1]
MASKS = [0x0000ffff, 0x00ff00ff, 0x0f0f0f0f, 0x33333333, 0x55555555]

def turn_strip(strip):
    x = strip                                         #@ begin
    for width, mask in zip(WIDTHS, MASKS):
        x = (x & mask) << width | (x >> width) & mask   #@ swap
    return x                                          #@ end
`,
        js: `
const WIDTHS = [16, 8, 4, 2, 1];
const MASKS = [0x0000ffff, 0x00ff00ff, 0x0f0f0f0f, 0x33333333, 0x55555555];

function turnStrip(strip) {
  let x = strip;                                      //@ begin
  for (let i = 0; i < 5; i++) {
    x = (x & MASKS[i]) << WIDTHS[i] | (x >>> WIDTHS[i]) & MASKS[i];   //@ swap
  }
  return x >>> 0;                                     //@ end
}
`,
        java: `
class Solution {
  static final int[] WIDTHS = {16, 8, 4, 2, 1};
  static final long[] MASKS = {0x0000ffff, 0x00ff00ff, 0x0f0f0f0f, 0x33333333, 0x55555555};

  static long turnStrip(long strip) {
    long x = strip;                                   //@ begin
    for (int i = 0; i < 5; i++) {
      x = (x & MASKS[i]) << WIDTHS[i] | (x >> WIDTHS[i]) & MASKS[i];   //@ swap
    }
    return x;                                         //@ end
  }
}
`,
        cpp: `
const int WIDTHS[] = {16, 8, 4, 2, 1};
const long long MASKS[] = {0x0000ffff, 0x00ff00ff, 0x0f0f0f0f, 0x33333333, 0x55555555};

long long turnStrip(long long strip) {
  long long x = strip;                                //@ begin
  for (int i = 0; i < 5; i++) {
    x = (x & MASKS[i]) << WIDTHS[i] | ((x >> WIDTHS[i]) & MASKS[i]);   //@ swap
  }
  return x;                                           //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Stops as soon as only zeros are left',
      js: `
function turnStrip(strip) {
  let turned = 0;
  while (strip > 0) {
    turned = turned * 2 + strip % 2;
    strip = Math.floor(strip / 2);
  }
  return turned;
}
`,
    },
    {
      name: 'Gives a negative number when place 31 is set',
      js: `
function turnStrip(strip) {
  let turned = 0;
  for (let i = 0; i < 32; i++) {
    turned = (turned << 1) | (strip & 1);
    strip >>>= 1;
  }
  return turned;
}
`,
    },
    {
      name: 'Turns the order of the bytes, but not the bits in them',
      js: `
function turnStrip(strip) {
  let turned = 0;
  for (let i = 0; i < 4; i++) {
    turned = turned * 256 + strip % 256;
    strip = Math.floor(strip / 256);
  }
  return turned;
}
`,
    },
  ],
  mistakes: [
    { title: 'Stopping when the rest is 0', text: 'Only the used bits are turned then, and 44 becomes 13. The zeros in front are fields of the strip too. They have to move `turned` to the left, so always do all 32 rounds.', wrong: 'Stops as soon as only zeros are left', shows: { strip: 44 } },
    { title: 'A minus sign out of nowhere', text: 'In JavaScript `<<` and `|` give signed 32-bit numbers, and a 1 at place 31 is read as a minus. For 5 you get -1610612736. `turned >>> 0` at the end makes the same bits a positive number.', wrong: 'Gives a negative number when place 31 is set', shows: { strip: 5 } },
    { title: 'Turning only the order of the bytes', text: 'That is what programs do that exchange data between machines with different byte orders. Here the eight bits inside each byte have to be turned as well.', wrong: 'Turns the order of the bytes, but not the bits in them', shows: { strip: 44 } },
    { title: 'Shifting right with >> in JavaScript or Java', text: 'On a signed `int` with a 1 at place 31, `>>` fills up with ones from the left. In `x >> 16 | x << 16` they spoil the result, because no mask takes them away. `>>>` fills up with zeros. With 64-bit variables, as in the Java code above, the problem does not come up.' },
  ],
  questions: [
    { q: 'What is this good for?', a: 'The fast Fourier transform, which takes sounds and pictures apart into waves, needs its values in exactly this order. Some chips also send the lowest bit first and others the highest, and then somebody has to turn the bits.' },
    { q: 'Is there a ready-made function?', a: 'Java has `Integer.reverse`. Python, JavaScript and the C++17 library have none. In Python `int(f"{strip:032b}"[::-1], 2)` does it by way of a text, where the 032 is what keeps the leading zeros.' },
    { q: 'Why is the size of 32 bits part of the question?', a: 'Because a number has no fixed length by itself. 5 is 101, but also 00000101. With 8 fields it turns into 160, with 32 fields into 2,684,354,560.' },
    { q: 'Does the order of the five swaps matter?', a: 'No. Each swap changes one binary digit of all places: the one for the halves changes place 5 into 21, the one for the neighbours 5 into 4. After all five, every digit of the place is flipped, whichever came first.' },
  ],
  related: ['how-many-ones-in-base-two', 'power-by-halving'],
}

function partsAt(x) {
  const places = range(0, 32).filter((q) => bitAt(x, q)).reverse()
  return places.length > 6 ? `${places.length} places` : places.length > 1 ? `the places ${listed(places)}` : `place ${places[0]}`
}
