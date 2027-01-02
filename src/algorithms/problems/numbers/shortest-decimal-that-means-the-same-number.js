const LEAST = -56
const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const clamp = (x, a, b) => Math.max(a, Math.min(b, x))
const big = (base, n) => BigInt(base) ** BigInt(Math.max(0, n))
const NAMES = { 3: 'Thousands', 2: 'Hundreds', 1: 'Tens', 0: 'Ones', '-1': 'Tenths', '-2': 'Hundredths', '-3': 'Thousandths' }
const stepOf = (place) => (place >= 0 ? `1${'0'.repeat(place)}` : `0.${'0'.repeat(-place - 1)}1`)
const write = (count, place) => { if (place >= 0) return count + '0'.repeat(place); const t = count.padStart(1 - place, '0'); return `${t.slice(0, place)}.${t.slice(place)}` }
// The stored number, its two neighbours and the ends of its piece. Exact, because small inputs are drawn only.
const around = ({ m, e, places }) => {
  const gap = 2 ** e, value = m * gap, half = m === 2 ** (places - 1) && e > LEAST
  return { value, under: value - (half ? gap / 2 : gap), over: value + gap, low: value - (half ? gap / 4 : gap / 2), high: value + gap / 2 }
}
// The line goes from one neighbour to the other. Its own scale would have no place for such small gaps.
const piece = (input, found = {}) => {
  const { value, under, over, low, high } = around(input), x = (v) => 0.04 + (0.92 * (v - under)) / (over - under)
  const near = Object.entries(found).map(([name, tone]) => [name.length > 9 ? `…${name.slice(-4)}` : name, x(Number(name)), tone]).filter(([, p]) => p > 0 && p < 1), tone = { kept: [x(value)] }
  for (const [, p, look] of near) (tone[look] ??= []).push(p)
  return { from: 0.01, to: 0.99, points: [...new Set([x(under), x(value), x(over), ...near.map(([, p]) => p)])], at: { stored: x(value), ...Object.fromEntries(near.map(([name, p]) => [name, p])) }, span: { piece: [x(low), x(high)] }, tone }
}

// Small numbers with an end of their piece at a multiple of ten
const MIDDLES = range(16, 64).flatMap((m) => [2, 3, 4].filter((e) => (m * 2 ** e + 2 ** (e - 1)) % 10 === 0 || (m > 32 && (m * 2 ** e - 2 ** (e - 1)) % 10 === 0)).map((e) => ({ m, e, places: m < 32 ? 5 : 6 })))

// Growing the digits as JavaScript, with the places open where people go wrong
const grow = ({ below = 'm === 2 ** (places - 1) && e > -56 ? up : above', equal = 'm % 2 === 0', stop = 'low || high', raise = 'high && (!low || 2n * rest > unit)', zeros = `'0'.repeat(place)` } = {}) => `
function shortestText(m, e, places) {
  const up = 2n ** BigInt(Math.max(e, 0));
  let unit = 4n * 2n ** BigInt(Math.max(-e, 0)), rest = 4n * BigInt(m) * up, above = 2n * up;
  let below = ${below}, place = 0, text = '';
  while (unit * 10n <= rest + above) { unit *= 10n; place++; }
  while (text.length < 80) {
    let digit = rest / unit;
    rest %= unit;
    const low = rest < below || (rest === below && ${equal});
    const high = rest + above > unit || (rest + above === unit && ${equal});
    if (${stop}) {
      if (${raise}) digit++;
      return text + digit + ${zeros};
    }
    text += digit;
    if (place > 0) { place--; unit /= 10n; continue; }
    if (!text.includes('.')) text += '.';
    rest *= 10n; above *= 10n; below *= 10n;
  }
  return text;
}
`

export default {
  rank: 25017,
  title: 'Shortest decimal that means the same number',
  known: ['shortest round-trip printing', 'Steele and White\'s algorithm', 'Dragon4'],
  also: ['print a float with as few digits as possible', 'float to string', 'double to decimal', 'shortest representation that reads back'],
  level: 'very hard',
  sections: ['bits'],
  parts: { numbers: 'digits' },
  tags: ['maths', 'digit by digit', 'bit tricks'],
  topics: [],
  about: 'A machine cannot store 0.1, only a number close to it. Find the shortest decimal that still leads to the stored number.',

  task: [
    'A measuring device stores numbers as `m · 2^e`, where `m` has exactly `places` binary places. Only for the smallest exponent, -56, `m` may have fewer. So there are gaps between the stored numbers. A decimal that is typed in becomes the **nearest** stored number. If it lies exactly in the middle of two, it becomes the one with the even `m`.',
    'Given is a stored number. Which decimal do you have to type in to get it back, with **as few digits as possible**? Zeros before the first and after the last other digit don\'t count.',
    'If several of them have so few digits, take the one that is nearest to the stored number, and of two equally near ones the smaller. Return it as a plain text such as `"0.05"` or `"3200"`, without needless zeros.',
  ],
  call: {
    name: 'shortestText',
    takes: {
      m: { type: 'int', label: 'Factor m', min: 1, max: 16777215, most: 63 },
      e: { type: 'int', label: 'Exponent e', min: LEAST, max: 36, most: 8 },
      places: { type: 'int', label: 'Binary places of m', min: 5, max: 24, most: 6 },
    },
    gives: 'string',
    valid: ({ m, e, places }) => (m >= 2 ** places ? `With ${places} binary places m is at most ${2 ** places - 1}.` : m < 2 ** (places - 1) && e > LEAST ? `With ${places} binary places m is at least ${2 ** (places - 1)}.` : undefined),
  },
  examples: [
    { in: { m: 21, e: -5, places: 5 }, out: '0.66', why: 'Stored is 21 / 32 = 0.65625. All decimals between 0.640625 and 0.671875 lead there. With one digit there is none, with two there are 0.65 and 0.66, and 0.66 is nearer.' },
    { in: { m: 16, e: 5, places: 5 }, out: '510', why: 'Stored is 512. The next ones are 496 and 544, because below a power of two the gap is half as large. So 500 already leads to 496, but 510 fits.' },
    { in: { m: 18, e: 2, places: 5 }, out: '70', why: '70 lies exactly in the middle between 68 and 72. It becomes 72, since 18 is even and 17 is not.' },
  ],
  limits: [
    { is: 'e goes from -56 to 36, places from 5 to 24', so: 'The numbers go from about 10⁻¹⁷ to 10¹⁸. 4 · m · 2³⁶ stays below 2⁶², so 64 bits are enough if you build the digits one by one. In JavaScript use BigInt.' },
    { is: 'The device has numbers with e above 36 too', so: 'You only don\'t get them. So above each number there is always another one.' },
    { is: 'The usual `float` has 24 places', so: 'It works in the same way, only with a smaller least exponent. `m = 13421773` with `e = -27` is what it stores for 0.1.', met: ({ places }) => places === 24 },
  ],
  hints: [
    'Which decimals become the stored number? They form a piece of the line. Where does it begin and end, and when do its ends belong to it?',
    'Look at a number whose m is a power of two. How far is it to the next one above, and how far to the one below?',
    'Write down the digits one after the other, as in a division. At each place ask two things: may I leave out what is left, and may I raise the last digit by 1? Both answers depend on how much room the piece has on that side.',
  ],
  asks: {
    views: { line: { type: 'line', label: 'stored numbers, and the piece of one' } },
    *steps() {
      const s = { m: 21, e: -5, places: 5 }
      yield { say: 'Three stored numbers: 20/32, 21/32 and 22/32. Everything in the piece around 21/32 = 0.65625 becomes 21/32.', vars: {}, line: piece(s) }
      yield { say: '0.65625 itself leads there, but it has five digits. Is there something shorter?', vars: {}, line: piece(s) }
      yield { say: '0.68 has two digits. But it lies outside and becomes 22/32.', vars: {}, line: piece(s, { 0.68: 'bad' }) }
      yield { say: '0.65 and 0.66 both lie inside. With one digit there are only 0.6 and 0.7, far outside.', vars: {}, line: piece(s, { 0.65: 'now', 0.66: 'now' }) }
      yield { say: '0.66 is nearer to the stored number than 0.65, so return 0.66.', vars: {}, line: piece(s, { 0.66: 'good' }) }
    },
  },
  hidden: [
    { name: 'The largest number of all', in: { m: 16777215, e: 36, places: 24 }, breaks: 'An overflow beyond 64 bits, or returning only the digits that were found. Ten zeros belong behind them.', catches: ['Forgets the zeros of large numbers'] },
    { name: 'The middle belongs to it', in: { m: 22, e: 2, places: 5 }, breaks: 'Leaving out the ends of the piece. 90 is the middle between 88 and 92, and 22 is even.', catches: ['Leaves out the ends of the piece'] },
    { name: 'The middle belongs to it, with 24 places', in: { m: 15470542, e: 2, places: 24 }, breaks: 'Comparing with < only. 61882170 is the exact middle and becomes the stored number, so the last digit is a 0.', catches: ['Leaves out the ends of the piece'] },
    { name: 'The middle belongs to the next one', in: { m: 23, e: 2, places: 5 }, breaks: 'Counting the ends always. 90 would become 88, so 92 needs both digits.', catches: ['Counts the ends always'] },
    { name: 'The middle, with 24 places', in: { m: 10138767, e: 2, places: 24 }, breaks: 'The same at the upper end. 40555070 lies exactly in the middle and becomes the next number.', catches: ['Counts the ends always'] },
    { name: 'A power of two, 2048', in: { m: 16, e: 7, places: 5 }, breaks: 'Taking the same gap on both sides. 2000 is nearer, but it becomes 1984.', catches: ['Takes the same room on both sides', 'Takes the nearer one without a look'] },
    { name: 'One sixteenth', in: { m: 32, e: -9, places: 6 }, breaks: '0.062 and 0.063 are equally near. But below the number there is less room, and 0.062 is outside.', catches: ['Takes the nearer one without a look'] },
    { name: 'A power of two far behind the point', in: { m: 16, e: -16, places: 5 }, breaks: 'Checking only the decimal that is nearest. Here it lies outside, and the one above does it with the same digits.', catches: ['Takes the same room on both sides', 'Takes the nearer one without a look'] },
    { name: 'Three eighths', in: { m: 24, e: -6, places: 5 }, breaks: 'Rounding 0.375 up. 0.37 and 0.38 are equally near and both inside, so the smaller one counts.', catches: ['Takes the larger of two equally near'] },
    { name: 'Equally near, with 24 places', in: { m: 12718605, e: -2, places: 24 }, breaks: 'Rounding 3179651.25 up, or cutting it to seven digits. Eight are needed here.', catches: ['Takes the larger of two equally near'] },
    { name: 'The smallest number of all', in: { m: 1, e: LEAST, places: 24 }, breaks: 'Treating m as if it always had all places. Here the piece reaches from half of the number to one and a half.' },
    { name: 'Smallest exponent, 6 places', in: { m: 32, e: LEAST, places: 6 }, breaks: 'Halving the gap below every power of two. At the smallest exponent the numbers below are not closer together.', catches: ['Halves the gap at the smallest exponent too'] },
    { name: 'What a float makes of 0.1', in: { m: 13421773, e: -27, places: 24 }, breaks: 'Writing the number as it is, or with a fixed number of digits. It is 0.100000001490116119384765625.' },
    { name: 'A large power of two', in: { m: 8388608, e: 33, places: 24 }, breaks: 'Calculating with usual numbers in JavaScript. 2⁵⁶ is there exactly, but its neighbours in the middle of the gaps need more care.', catches: ['Takes the same room on both sides', 'Forgets the zeros of large numbers'] },
    { name: 'Any number, 24 places', size: 24, make: 'random', breaks: 'Cutting digits off where the next number up is nearer, or an overflow in 32 bits.', catches: ['Cuts the digits off'] },
  ],
  random: (r, size) => {
    if (!size && r.chance(0.5)) return r.pick([r.pick(MIDDLES), r.pick(MIDDLES), { m: 2 * r.int(8, 15) + 1, e: -2, places: 5 }, { m: 4 * r.int(4, 7) + 2, e: -3, places: 5 }, { m: 2 * r.int(16, 31) + 1, e: -2, places: 6 }, { m: 24, e: -6, places: 5 }])
    const places = size ? clamp(size, 5, 24) : r.int(5, 6), e = size ? r.int(LEAST, 36) : r.int(-8, 8)
    return { m: !size && r.chance(0.3) ? 2 ** (places - 1) : r.int(2 ** (places - 1), 2 ** places - 1), e, places }
  },
  worst: (n) => { const places = clamp(n, 5, 24); return { m: 2 ** places - 1, e: LEAST, places } },

  approaches: [
    {
      id: 'large-steps-first',
      name: 'Try steps of 100, 10, 1, 0.1 and so on',
      time: 'O(d²)', space: 'O(d)', growth: false,
      cost: 'd is the number of decimal places that are looked at, 36 at most. Each try needs products with up to d digits, more than 64 bits can hold.',
      idea: [
        'All decimals that end at the tenths are multiples of 0.1, and those that end at the hundreds are multiples of 100. So go from **large steps to small ones**. The first step with a multiple inside the piece gives the fewest digits.',
        'For each step look only at two multiples: the last one below the stored number and the first one above it. If both are outside, all others are too.',
        'How far may they be away? Half of the gap to the neighbour. The gap above is 2^e, and the gap below is the same, except under a power of two: there it is only half as large.',
        'To stay exact, multiply everything until it is whole. In **quarters of a gap** the room is 2 above and 2 or 1 below.',
      ],
      right: 'A decimal becomes the stored number if it lies in the piece between the two middles, and at an end if m is even. Both multiples next to the stored number are checked against just these ends. No larger step had one inside. So every decimal of the piece needs at least this last place. With five binary places or more the piece is too narrow to make a shorter number out of a smaller step: for that it had to hold something like 9 and 10 together.',
      use: 'If your language has long whole numbers. The idea can be seen in the code, and nothing can overflow.',
      views: { line: { type: 'line', label: 'stored numbers, and the piece of one' }, tries: { type: 'grid', label: 'nearest multiples of each step' } },
      *steps(input) {
        const { m, e, places } = input, below = m === 2 ** (places - 1) && e > LEAST ? 1n : 2n, rows = [], left = [], bad = [], { value } = around(input)
        const fits = (gap, room) => gap < room || (gap === room && m % 2 === 0)
        let place = 18
        const look = () => {
          const size = big(10, place) * big(2, 2 - e), scale = big(10, -place) * big(2, e - 2), all = 4n * BigInt(m) * scale
          return { size, count: all / size, rest: all % size, scale }
        }
        while (look().count === 0n && !fits(look().size - look().rest, 2n * look().scale) && place > 0) place--
        yield { at: 'begin', say: `Stored is ${value}. ${below === 1n ? `${m} is a power of two, so there is half as much room below as above.` : 'There is the same room below and above.'} ${m % 2 ? 'The ends don\'t belong to it.' : `${m} is even, so the ends belong to it.`}`, vars: { m, e }, line: piece(input), tries: { rows: [['', '']], top: ['under', 'over'], left: [''] } }
        for (; ; place--) {
          const { size, count, rest, scale } = look(), low = fits(rest, below * scale), high = fits(size - rest, 2n * scale)
          const a = write(String(count), place), b = write(String(count + 1n), place), up = high && (!low || 2n * rest > size)
          rows.push([a, b]); left.push(stepOf(place))
          const n = rows.length - 1, at = { [a]: low ? 'now' : 'bad', [b]: high ? 'now' : 'bad' }
          if (!low && !high) {
            bad.push([n, 0], [n, 1])
            yield { at: 'step', say: `Steps of ${stepOf(place)}: the nearest are ${a} and ${b}. Both lie outside of the piece.`, vars: { place }, line: piece(input, at), tries: { rows: [...rows], top: ['under', 'over'], left: [...left], tone: { bad: [...bad] } } }
            continue
          }
          if (!low) bad.push([n, 0])
          if (!high) bad.push([n, 1])
          yield { at: 'step', say: `Steps of ${stepOf(place)}: ${low && high ? `${a} and ${b} both lie inside.` : `${low ? a : b} lies inside, ${low ? b : a} does not.`} So no smaller step is needed.`, vars: { place }, line: piece(input, at), tries: { rows: [...rows], top: ['under', 'over'], left: [...left], tone: { bad: [...bad], now: [...(low ? [[n, 0]] : []), ...(high ? [[n, 1]] : [])] } } }
          const answer = up ? b : a
          yield { at: 'end', say: low && high ? (2n * rest === size ? `Both are equally near, so take the smaller one: ${answer}.` : `${answer} is nearer to ${value}. That is the answer.`) : `${answer} is the only one that fits. That is the answer.`, vars: { place }, line: piece(input, { [answer]: 'good' }), tries: { rows: [...rows], top: ['under', 'over'], left: [...left], tone: { bad: [...bad], good: [[n, up ? 1 : 0]] } } }
          return answer
        }
      },
      code: {
        python: `
def shortest_text(m, e, places):
    power = m == 2 ** (places - 1) and e > -56
    below = 1 if power else 2            #@ begin

    def fits(gap, room):
        return gap < room or (gap == room and m % 2 == 0)

    for place in range(18, -19, -1):
        size = 10 ** max(place, 0) * 2 ** max(2 - e, 0)   #@ step
        scale = 10 ** max(-place, 0) * 2 ** max(e - 2, 0)
        count, rest = divmod(4 * m * scale, size)   #@ step
        low = fits(rest, below * scale)
        high = fits(size - rest, 2 * scale)
        if low or high:
            if high and (not low or 2 * rest > size):
                count += 1
            text = str(count)            #@ end
            if place >= 0:
                return text + "0" * place
            text = text.rjust(1 - place, "0")
            return text[:place] + "." + text[place:]
`,
        js: `
function shortestText(m, e, places) {
  const power = m === 2 ** (places - 1) && e > -56;
  const below = power ? 1n : 2n;         //@ begin
  const fits = (gap, room) => gap < room || (gap === room && m % 2 === 0);
  const raise = (base, n) => base ** BigInt(Math.max(n, 0));
  for (let place = 18; ; place--) {
    const size = raise(10n, place) * raise(2n, 2 - e);   //@ step
    const scale = raise(10n, -place) * raise(2n, e - 2);
    const stored = 4n * BigInt(m) * scale, rest = stored % size;   //@ step
    let count = stored / size;
    const low = fits(rest, below * scale), high = fits(size - rest, 2n * scale);
    if (!low && !high) continue;
    if (high && (!low || 2n * rest > size)) count++;
    let text = String(count);            //@ end
    if (place >= 0) return text + '0'.repeat(place);
    text = text.padStart(1 - place, '0');
    return text.slice(0, place) + '.' + text.slice(place);
  }
}
`,
        java: `
import java.math.BigInteger;

class Solution {
  static BigInteger raise(long base, int n) {
    return BigInteger.valueOf(base).pow(Math.max(n, 0));
  }

  static boolean fits(BigInteger gap, BigInteger room, int m) {
    int order = gap.compareTo(room);
    return order < 0 || (order == 0 && m % 2 == 0);
  }

  static String shortestText(int m, int e, int places) {
    boolean power = m == 1 << (places - 1) && e > -56;
    BigInteger below = BigInteger.valueOf(power ? 1 : 2), two = BigInteger.valueOf(2);   //@ begin
    for (int place = 18; ; place--) {
      BigInteger size = raise(10, place).multiply(raise(2, 2 - e));   //@ step
      BigInteger scale = raise(10, -place).multiply(raise(2, e - 2));
      BigInteger stored = scale.multiply(BigInteger.valueOf(4L * m));
      BigInteger count = stored.divide(size), rest = stored.mod(size);   //@ step
      boolean low = fits(rest, below.multiply(scale), m);
      boolean high = fits(size.subtract(rest), two.multiply(scale), m);
      if (!low && !high) continue;
      if (high && (!low || two.multiply(rest).compareTo(size) > 0)) {
        count = count.add(BigInteger.ONE);
      }
      String text = count.toString();    //@ end
      if (place >= 0) return text + "0".repeat(place);
      text = "0".repeat(Math.max(0, 1 - place - text.length())) + text;
      int point = text.length() + place;
      return text.substring(0, point) + "." + text.substring(point);
    }
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
using namespace std;

using Big = __int128;                    // 128 bits, known to GCC and Clang

Big raise(int base, int n) {
  Big out = 1;
  for (int i = 0; i < n; i++) out *= base;
  return out;
}

string shortestText(int m, int e, int places) {
  bool power = m == 1 << (places - 1) && e > -56;
  int below = power ? 1 : 2;             //@ begin
  auto fits = [&](Big gap, Big room) {
    return gap < room || (gap == room && m % 2 == 0);
  };
  for (int place = 18; ; place--) {
    Big size = raise(10, place) * raise(2, 2 - e);   //@ step
    Big scale = raise(10, -place) * raise(2, e - 2);
    Big stored = scale * 4 * m, count = stored / size, rest = stored % size;   //@ step
    bool low = fits(rest, below * scale), high = fits(size - rest, 2 * scale);
    if (!low && !high) continue;
    if (high && (!low || 2 * rest > size)) count++;
    string text = to_string((long long) count);   //@ end
    if (place >= 0) return text + string(place, '0');
    text = string(max(0, 1 - place - (int) text.size()), '0') + text;
    return text.insert(text.size() + place, ".");
  }
}
`,
      },
    },
    {
      id: 'grow-the-digits',
      name: 'Let the digits grow until they are good enough',
      time: 'O(d)', space: 'O(d)', growth: false,
      cost: 'One division for each digit, with numbers that always fit into 64 bits. d is at most 18.',
      idea: [
        'Begin at the front, as in a written division. How many hundreds, tens, ones, tenths go into the number? After each digit something is left, and it is divided by the next smaller place.',
        'Carry the **room** of the piece along with what is left. Then two questions are enough at each place. May I leave out the rest? Yes, if it is within the room below. May I raise this digit by 1? Yes, if what that adds is within the room above.',
        'If neither is allowed, write the digit and go on. As soon as one is allowed, stop. If both are, take the nearer one.',
        'Behind the point the place does not get smaller. Instead the rest and the room get ten times as large. That keeps all numbers whole and short.',
      ],
      right: [
        'The digits written so far plus the rest are always exactly the stored number. So leaving out the rest gives the last multiple of this place below it, and raising the digit gives the first one above. These are the only two that can be the nearest at this place, and both are compared with the exact ends of the piece.',
        'The loop stops at the first place where one of them is inside, so no shorter decimal exists. A 9 is never raised to 10: then the digit before could have been raised already, and the loop had ended there.',
      ],
      use: 'In the libraries that print `float` and `double`. Newer ways do the same with tables of powers, so that a whole number is ready in some nanoseconds.',
      views: { room: { type: 'grid', label: 'lost or added, and how much may be' }, text: { type: 'row', index: false, label: 'written so far' } },
      *steps(input) {
        const { m, e, places } = input, up = big(2, e), rows = [], left = [], bad = [], good = [], n = (x) => Number(x), short = (x) => (x > 99999n ? n(x).toExponential(0).replace('+', '') : n(x)), { value } = around(input)
        let unit = 4n * big(2, -e), rest = 4n * BigInt(m) * up, above = 2n * up, below = m === 2 ** (places - 1) && e > LEAST ? up : above, place = 0, text = '', level = 0
        const factor = unit, grid = () => ({ rows: rows.length ? [...rows] : [['', '', '', '', '']], top: ['digit', 'lose', 'may', 'add', 'may'], left: left.length ? [...left] : [''], tone: { bad: [...bad], good: [...good] } })
        yield { at: 'begin', say: `Multiply all by ${factor}, then every number is whole: ${value} becomes ${rest}. The room is ${below} below and ${above} above.`, vars: { unit: n(unit), rest: n(rest), below: n(below), above: n(above) }, room: grid(), text: { cells: ['–'] } }
        while (unit <= (rest + above) / 10n) { unit *= 10n; place++; level++ }
        for (;; level--) {
          const before = rest
          let digit = rest / unit
          rest %= unit
          const equal = m % 2 === 0, low = rest < below || (rest === below && equal), high = rest + above > unit || (rest + above === unit && equal), i = rows.length, name = NAMES[level] ?? (level > 0 ? `Steps of ${stepOf(level)}` : `Place ${-level} behind the point`), add = unit - rest
          rows.push([n(digit), short(rest), short(below), short(add), short(above)]); left.push(stepOf(level))
          ;(low ? good : bad).push([i, 1]); (high ? good : bad).push([i, 3])
          if (low || high) {
            const raised = high && (!low || 2n * rest > unit)
            yield { at: 'digit', say: `${name}: ${before} / ${unit} is ${digit}. Losing ${rest} is ${low ? 'allowed' : 'too much'}, and adding ${add} is ${high ? `allowed${low ? ' too' : ''}` : 'too much'}.`, vars: { digit: n(digit), rest: n(rest) }, room: grid(), text: { cells: [...text, '?'], tone: { now: [text.length] } } }
            if (raised) digit++
            text += digit
            const answer = text + '0'.repeat(place)
            yield { at: 'end', say: `${low && high ? (2n * rest === unit ? 'Both are equally far, so keep the digit as it is.' : raised ? `${add} is less than ${rest}, so raise it to ${digit}.` : `${rest} is less than ${add}, so leave the rest out.`) : raised ? `So raise it to ${digit}.` : 'So leave the rest out.'} ${place ? `Fill up with zeros: ${answer}.` : `The text is ${answer}.`}`, vars: { digit: n(digit) }, room: grid(), text: { cells: [...answer], tone: { good: range(0, answer.length) } } }
            return answer
          }
          text += digit
          const at = place > 0 ? 'smaller' : 'finer'
          yield { at: ['digit', 'write', at], say: `${name}: ${before} / ${unit} is ${digit}. Losing ${rest} or adding ${add} is too much, so write ${digit}.`, vars: { digit: n(digit) }, room: grid(), text: { cells: [...text], tone: { now: [text.length - 1] } } }
          if (place > 0) { place--; unit /= 10n } else { if (!text.includes('.')) text += '.'; rest *= 10n; above *= 10n; below *= 10n }
        }
      },
      code: {
        python: `
def shortest_text(m, e, places):
    up = 1 << max(e, 0)
    unit, rest = 4 << max(-e, 0), 4 * m * up   #@ begin
    above = 2 * up                       #@ begin
    below = up if m == 1 << (places - 1) and e > -56 else above   #@ begin
    text, place = "", 0
    while unit <= (rest + above) // 10:  # the first place
        unit *= 10
        place += 1
    while True:
        digit, rest = divmod(rest, unit)   #@ digit
        even = m % 2 == 0
        low = rest < below or (even and rest == below)
        high = rest + above > unit or (even and rest + above == unit)
        if low or high:
            break
        text += str(digit)               #@ write
        if place > 0:
            place -= 1                   #@ smaller
            unit //= 10                  #@ smaller
        else:
            if "." not in text:
                text += "."
            rest, above, below = rest * 10, above * 10, below * 10   #@ finer
    if high and (not low or 2 * rest > unit):
        digit += 1
    return text + str(digit) + "0" * place   #@ end
`,
        js: `
function shortestText(m, e, places) {
  const up = 2n ** BigInt(Math.max(e, 0)), even = m % 2 === 0;
  let unit = 4n * 2n ** BigInt(Math.max(-e, 0)), rest = 4n * BigInt(m) * up;   //@ begin
  let above = 2n * up;                   //@ begin
  let below = m === 2 ** (places - 1) && e > -56 ? up : above;   //@ begin
  let text = '', place = 0;
  while (unit <= (rest + above) / 10n) { // the first place
    unit *= 10n;
    place++;
  }
  for (;;) {
    let digit = rest / unit;             //@ digit
    rest %= unit;                        //@ digit
    const low = rest < below || (even && rest === below);
    const high = rest + above > unit || (even && rest + above === unit);
    if (low || high) {
      if (high && (!low || 2n * rest > unit)) digit++;
      return text + digit + '0'.repeat(place);   //@ end
    }
    text += digit;                       //@ write
    if (place > 0) {
      place--;                           //@ smaller
      unit /= 10n;                       //@ smaller
    } else {
      if (!text.includes('.')) text += '.';
      rest *= 10n;                       //@ finer
      above *= 10n;                      //@ finer
      below *= 10n;                      //@ finer
    }
  }
}
`,
        java: `
class Solution {
  static String shortestText(int m, int e, int places) {
    long up = 1L << Math.max(e, 0);
    boolean even = m % 2 == 0;
    long unit = 4L << Math.max(-e, 0), rest = 4 * m * up;   //@ begin
    long above = 2 * up;                 //@ begin
    long below = m == 1 << (places - 1) && e > -56 ? up : above;   //@ begin
    StringBuilder text = new StringBuilder();
    int place = 0;
    while (unit <= (rest + above) / 10) {   // the first place
      unit *= 10;
      place++;
    }
    for (;;) {
      long digit = rest / unit;          //@ digit
      rest %= unit;                      //@ digit
      boolean low = rest < below || (even && rest == below);
      boolean high = rest + above > unit || (even && rest + above == unit);
      if (low || high) {
        if (high && (!low || 2 * rest > unit)) digit++;
        return text.append(digit).append("0".repeat(place)).toString();   //@ end
      }
      text.append(digit);                //@ write
      if (place > 0) {
        place--;                         //@ smaller
        unit /= 10;                      //@ smaller
      } else {
        if (text.indexOf(".") < 0) text.append('.');
        rest *= 10;                      //@ finer
        above *= 10;                     //@ finer
        below *= 10;                     //@ finer
      }
    }
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
using namespace std;

string shortestText(int m, int e, int places) {
  long long up = 1LL << max(e, 0);
  bool even = m % 2 == 0;
  long long unit = 4LL << max(-e, 0), rest = 4 * m * up;   //@ begin
  long long above = 2 * up;              //@ begin
  long long below = m == 1 << (places - 1) && e > -56 ? up : above;   //@ begin
  string text;
  int place = 0;
  while (unit <= (rest + above) / 10) {  // the first place
    unit *= 10;
    place++;
  }
  for (;;) {
    long long digit = rest / unit;       //@ digit
    rest %= unit;                        //@ digit
    bool low = rest < below || (even && rest == below);
    bool high = rest + above > unit || (even && rest + above == unit);
    if (low || high) {
      if (high && (!low || 2 * rest > unit)) digit++;
      return text + to_string(digit) + string(place, '0');   //@ end
    }
    text += to_string(digit);            //@ write
    if (place > 0) {
      place--;                           //@ smaller
      unit /= 10;                        //@ smaller
    } else {
      if (text.find('.') == string::npos) text += '.';
      rest *= 10;                        //@ finer
      above *= 10;                       //@ finer
      below *= 10;                       //@ finer
    }
  }
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Cuts the digits off', js: grow({ stop: 'low', raise: 'false' }) },
    { name: 'Takes the same room on both sides', js: grow({ below: 'above' }) },
    { name: 'Leaves out the ends of the piece', js: grow({ equal: 'false' }) },
    { name: 'Counts the ends always', js: grow({ equal: 'true' }) },
    { name: 'Halves the gap at the smallest exponent too', js: grow({ below: 'm === 2 ** (places - 1) ? up : above' }), why: 'For each number of places there is one such number only, and for most of them both answers agree. With 6 places they differ.' },
    { name: 'Takes the nearer one without a look', js: grow({ raise: '2n * rest > unit' }) },
    { name: 'Takes the larger of two equally near', js: grow({ raise: 'high && (!low || 2n * rest >= unit)' }) },
    { name: 'Forgets the zeros of large numbers', js: grow({ zeros: `''` }) },
  ],
  mistakes: [
    { title: 'Only leaving out, never raising', text: 'Whoever cuts digits off looks at the decimals below only. The one above can be inside with fewer digits, or nearer with the same number.', wrong: 'Cuts the digits off', shows: { m: 23, e: -7, places: 5 } },
    { title: 'The same gap below a power of two', text: 'With 16 a new group of numbers begins, and the one before it has half the gaps. So the piece is lopsided there. Almost all tests pass without it, because only one m of each group is concerned.', wrong: 'Takes the same room on both sides', shows: { m: 16, e: 8, places: 5 } },
    { title: 'Never counting the ends', text: 'A decimal exactly in the middle goes to the even m. If that is yours, it is a good answer, and often the shortest one.', wrong: 'Leaves out the ends of the piece', shows: { m: 28, e: 2, places: 5 } },
    { title: 'Counting the ends for odd numbers too', text: 'For an odd m the middle belongs to the neighbour. The text looks fine, but it reads back as another number.', wrong: 'Counts the ends always', shows: { m: 17, e: 2, places: 5 } },
    { title: 'Testing with the numbers of the machine', text: 'Rounding to 7 or 17 digits and comparing looks tempting. But a fixed number of digits is too many for some numbers and too few for others, and only the nearest decimal of each length is looked at. Below a power of two that one can be outside, while the next one fits.' },
  ],
  questions: [
    { q: 'Why does 0.1 + 0.2 give 0.30000000000000004?', a: 'Each of the three numbers is stored only nearly. The sum falls on the stored number right after the one that belongs to 0.3. So 0.3 does not lead to it, and the shortest decimal that does has 17 digits.' },
    { q: 'How many digits are needed at most?', a: 'Nine for 24 binary places and 17 for the 53 of a `double`. Then the decimals are closer together than the stored numbers, so each piece holds one.' },
    { q: 'And how do I read a decimal back correctly?', a: 'Compare it exactly with the middle between two stored numbers, with long whole numbers if it is close. Multiplying by powers of ten in the numbers of the machine makes small errors.' },
    { q: 'Would a `double` fit into 64 bits here as well?', a: 'No. Its numbers alone have 53 places, and the exponents go beyond 1,000. The same loop works with long whole numbers, and faster ways keep 128 bits of each power of ten in a table.' },
  ],
  related: ['decimal-digits-of-a-fraction', 'number-in-the-middle-of-two-fractions', 'write-a-number-in-another-base', 'digits-of-a-number-in-base-minus-two'],
}
