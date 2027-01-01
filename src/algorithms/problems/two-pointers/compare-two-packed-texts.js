const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const stripesOf = (note) => [...note.matchAll(/([a-z])(\d+)/g)].map(([, colour, length]) => [colour, Number(length)])
// The same stripes as { colour, start, end } on the scale
function placed(note) {
  let at = 0
  return stripesOf(note).map(([colour, length]) => ({ colour, start: at, end: (at += length) }))
}
const packed = (stripes) => stripes.map(([colour, length]) => colour + length).join('')
const LANES = { type: 'intervals', label: 'both ribbons, then the pieces' }

// Both ribbons, with what is left of the two stripes at the cut on top of them, and the pieces found so far below
function lanes(a, b, pieces, cut, mark = 'cut') {
  const bars = [], row = [], tone = { now: [], gone: [], good: [], bad: [] }
  const add = (bar, r, t) => { if (t) tone[t].push(bars.length); bars.push(bar); row.push(r) }
  const isLeft = (s) => cut !== undefined && s.start <= cut && cut < s.end
  ;[a, b].forEach((list, r) => list.forEach((s) => add([s.start, s.end, isLeft(s) ? '' : s.colour + (s.end - s.start)], r, cut !== undefined && s.start < cut ? 'gone' : undefined)))
  if (cut !== undefined) [a, b].forEach((list, r) => { const s = list.find(isLeft); if (s) add([cut, s.end, s.colour + (s.end - cut)], r, 'now'); else add([list.at(-1).start, list.at(-1).end, ''], r, 'gone') })
  for (const [from, to, good] of pieces) add([from, to, String(to - from)], 2, good ? 'good' : 'bad')
  return { bars, row, tone, ...(cut === undefined ? {} : { at: { [mark]: cut } }) }
}
// All pieces [from, to, same colour] that lie between two neighbouring cuts
function piecesOf(a, b) {
  const end = Math.min(a.at(-1).end, b.at(-1).end), cuts = [...new Set([0, ...a.map((s) => s.end), ...b.map((s) => s.end)])].filter((x) => x <= end).sort((x, y) => x - y)
  const on = (list, x) => list.find((s) => s.start <= x && x < s.end).colour
  return cuts.slice(1).map((to, i) => [cuts[i], to, on(a, cuts[i]) === on(b, cuts[i])])
}
const alone = (a, b) => {
  const [x, y] = [a.at(-1).end, b.at(-1).end]
  return x === y ? 'Both ribbons end here.' : `The ${x < y ? 'first' : 'second'} ribbon ends here. ${Math.abs(x - y)} cm of the other one ${Math.abs(x - y) === 1 ? 'lies' : 'lie'} alone.`
}

// The usual mistakes differ in one line each. This is what they share
const walk = ({ split = '(\\d+)', add = 'same += piece;', go = 'a[i][1] -= piece; b[j][1] -= piece; if (a[i][1] === 0) i++; if (b[j][1] === 0) j++;' }) => `
function equalPlaces(first, second) {
  const stripes = (note) => [...note.matchAll(/([a-z])${split}/g)].map(([, colour, length]) => [colour, Number(length)]);
  const a = stripes(first), b = stripes(second);
  let i = 0, j = 0, same = 0;
  while (i < a.length && j < b.length) {
    const piece = Math.min(a[i][1], b[j][1]);
    if (a[i][0] === b[j][0]) { ${add} }
    ${go}
  }
  return same;
}
`

export default {
  rank: 3006,
  title: 'Compare two packed texts',
  known: ['run-length encoding'],
  also: ['compare two RLE strings', 'matching positions of run-length encoded texts', 'product of two run-length encoded lists', 'a3b2 compressed text comparison'],
  level: 'medium',
  sections: ['strings'],
  parts: { 'two-pointers': 'side-by-side', strings: 'compare-words' },
  tags: ['two pointers', 'simulation'],
  topics: ['arrays'],
  about: 'Notes such as r2g5 stand for striped ribbons, up to billions of centimetres long. Over how many do two of them agree?',

  task: [
    'A weaver writes down the stripes of a ribbon in short form. `r3g12` stands for 3 centimetres of red and then 12 centimetres of green: a small letter for the colour, then the length as a number. Two stripes next to each other may have the same colour.',
    'You get the notes of two ribbons, `first` and `second`. The ribbons are laid side by side so that both begin at the same edge. Return over how many centimetres they show the same colour at the same place. Where the longer ribbon lies alone, nothing is counted.',
  ],
  call: {
    name: 'equalPlaces',
    takes: {
      first: { type: 'string', label: 'Note of the first ribbon', letters: 'a-z0-9', lettersSay: 'only small letters and digits', least: 2, upTo: 550000, most: 12 },
      second: { type: 'string', label: 'Note of the second ribbon', letters: 'a-z0-9', lettersSay: 'only small letters and digits', least: 2, upTo: 550000, most: 12 },
    },
    gives: 'long',
    valid: ({ first, second }) => {
      for (const note of [first, second]) {
        if (note.replace(/[a-z][1-9]\d{0,9}/g, '') !== '') return 'A note is made of letters, each followed by a length from 1 on without zeros in front.'
        const stripes = stripesOf(note)
        if (stripes.length > 50000) return 'A note has at most 50,000 stripes.'
        if (stripes.some(([, length]) => length > 1e9)) return 'A stripe is at most 1,000,000,000 centimetres long.'
      }
      return undefined
    },
  },
  examples: [
    { in: { first: 'r2g5b2', second: 'r4b1g5' }, out: 4, why: 'Both are r from 0 to 2 cm and g from 5 to 7 cm. From 9 to 10 cm the second ribbon lies alone.' },
    { in: { first: 'w10', second: 'w7w2' }, out: 9, why: 'The second ribbon is 9 cm long and w all the way, in two stripes of the same colour. The first one is 1 cm longer.' },
    { in: { first: 'o3k3', second: 'k3o3' }, out: 0, why: 'Both have the same stripes, but at every place an o lies beside a k.' },
  ],
  limits: [
    { is: '1 to 50,000 stripes in each note', met: ({ first }) => first.length === 550000, so: 'Holding each stripe against each of the other ribbon would be 2.5 billion comparisons.' },
    { is: 'Each stripe is 1 to 1,000,000,000 centimetres long', met: ({ first }) => first.includes('1000000000'), so: 'Nobody can unpack such a ribbon. The answer goes up to 50,000,000,000,000, far beyond 32 bits.' },
  ],
  hints: [
    'Lay a finger on the first stripe of each ribbon. For how many centimetres can you say at once whether the colours agree?',
    'Until the shorter of the two stripes ends, nothing changes. What is left of the longer one after that?',
    'Take the same length off both stripes. At least one of them is used up then, and only there the finger moves on to the next stripe.',
  ],
  asks: {
    views: { ribbons: { type: 'intervals', label: 'both ribbons, then what agrees' } },
    *steps({ first, second }) {
      const a = placed(first), b = placed(second)
      const draw = (say, pieces = [], tone = {}) => ({ say, ribbons: { bars: [...a.map((s) => [s.start, s.end, s.colour + (s.end - s.start)]), ...b.map((s) => [s.start, s.end, s.colour + (s.end - s.start)]), ...pieces.map(([from, to]) => [from, to, String(to - from)])], row: [...a.map(() => 0), ...b.map(() => 1), ...pieces.map(() => 2)], tone: { good: pieces.map((_, k) => 6 + k), ...tone } } })
      yield draw('The note r2g5b2 stands for the upper ribbon, r4b1g5 for the lower one. The scale counts centimetres.')
      yield draw('From 0 to 2 both ribbons are r. These 2 centimetres count.', [[0, 2]], { pair: [0, 3] })
      yield draw('From 2 to 5 there is g above, but r and then b below. That does not count.', [[0, 2]], { bad: [1, 3, 4] })
      yield draw('From 5 to 7 both are g. It does not matter that the two stripes began at different places.', [[0, 2], [5, 7]], { pair: [1, 5] })
      yield draw('From 7 to 9 b lies beside g. The last centimetre of the lower ribbon lies alone, so it does not count either.', [[0, 2], [5, 7]], { bad: [2, 5] })
      yield draw('Return 2 + 2 = 4.', [[0, 2], [5, 7]])
    },
  },
  hidden: [
    { name: 'One short stripe each', in: { first: 'k1', second: 'k1' }, breaks: 'Code that looks at a stripe only when the next one begins. Here there is no next one, and the only centimetre counts.' },
    { name: 'One stripe against three', in: { first: 'a6', second: 'a1a2a3' }, breaks: 'Going on to the next stripe in both ribbons. The long stripe has to stay until all three short ones are used up.', catches: ['Moves on in both ribbons each time', 'Counts pieces, not centimetres'] },
    { name: 'The long stripe twice', in: { first: 'd5c1', second: 'd3d4' }, breaks: 'Forgetting that 3 of the 5 centimetres are used up. Then the second piece gets 4 centimetres of d and not 2.', catches: ['Forgets that a part is used up'] },
    { name: 'Lengths with several digits', in: { first: 'd12e30', second: 'd11e31' }, breaks: 'Reading one digit after the letter. Then 12 and 11 both become 1, and 30 becomes 3.', catches: ['Reads only one digit'] },
    { name: 'The same stripes in another order', in: { first: 'a2b3c2', second: 'c3a2b2' }, breaks: 'Adding up how much there is of each colour. Both ribbons have all three, but only 2 centimetres of b lie side by side.', catches: ['Compares how much there is of each colour'] },
    { name: 'The second ribbon ends first', in: { first: 'n4s4n9', second: 'n5' }, breaks: 'Running past the end of the shorter ribbon, or counting n again that has no neighbour any more.', catches: ['Compares how much there is of each colour'] },
    { name: 'A colour that comes back', in: { first: 'x1y1x1y1x1', second: 'x1z1x2y1' }, breaks: 'Keeping one entry for each colour. Here x and y come more than once, and each stripe needs its own place.' },
    { name: 'Ten stripes of a billion', size: 10, make: (r, n) => ({ first: packed(Array(n).fill(['q', 1e9])), second: packed(Array(n).fill(['q', 1e9])) }), want: ({ first }) => stripesOf(first).length * 1e9, breaks: 'Walking centimetre by centimetre. The notes are short, but 10 billion steps are not done in time.', catches: ['centimetre-by-centimetre', 'Counts in 32 bits'] },
    { name: 'Largest size, every length at its limit', size: 50000, make: (r, n) => ({ first: packed(Array(n).fill(['u', 1e9])), second: packed(range(0, n).map((i) => [i % 2 ? 'v' : 'u', 1e9])) }), want: ({ first }) => Math.ceil(stripesOf(first).length / 2) * 1e9, breaks: 'A sum in 32 bits. 25,000 stripes of a billion centimetres agree, and that makes 25,000,000,000,000.', catches: ['centimetre-by-centimetre', 'Counts in 32 bits'] },
    { name: 'Largest size, one stripe against many', size: 50000, make: (r, n) => ({ first: packed([['m', 1e9]]), second: packed(range(0, n).map((i) => ['mno'[i % 3], 2])) }), want: ({ second }) => Math.ceil(stripesOf(second).length / 3) * 2, breaks: 'Leaving the long stripe after the first short one. It lies beside all 50,000 stripes of the other ribbon.' },
    { name: 'Largest size, cuts that never meet', size: 50000, make: (r, n) => ({ first: packed(range(0, n).map((i) => ['gh'[i % 2], 2])), second: packed([['g', 1], ...range(1, n).map((i) => ['hg'[i % 2], 2])]) }), breaks: 'Waiting for a place where both ribbons change their colour. Here one of them always changes in the middle of a stripe of the other.' },
    { name: 'Largest size, by chance', size: 50000, make: 'random', breaks: 'Comparing each stripe with each. That would be 2.5 billion comparisons, and most of these stripes never lie side by side.', catches: ['centimetre-by-centimetre', 'Counts in 32 bits'] },
  ],
  random: (r, n) => {
    const some = (k, most, letters) => packed(r.list(k, () => [r.pick(letters), r.int(1, most)]))
    return n === undefined ? { first: some(r.int(1, 4), 4, ['a', 'b', 'c']), second: some(r.int(1, 4), 4, ['a', 'b', 'c']) } : { first: some(n, 1e9, [...'abcd']), second: some(n, 1e9, [...'abcd']) }
  },
  worst: (n) => ({ first: packed(range(0, n).map((i) => ['gh'[i % 2], 2])), second: packed([['g', 1], ...range(1, n).map((i) => ['hg'[i % 2], 2])]) }),

  approaches: [
    {
      id: 'centimetre-by-centimetre',
      name: 'Walk along centimetre by centimetre',
      time: 'O(L)', space: 'O(n + m)', growth: false,
      cost: 'L is the length of the shorter ribbon in centimetres, and each of them is one step. Two notes of 12 letters can stand for a billion steps.',
      idea: [
        'Lay both ribbons side by side and walk along them. At each centimetre look at both colours, and count it when they are the same.',
        'Nothing has to be unpacked for that. It is enough to know in which stripe of the second ribbon you are, and how many centimetres of it are left.',
      ],
      right: 'The task asks about each centimetre, and each one is looked at once with the two colours that lie there. The walk stops when one ribbon ends, so nothing is counted where the other lies alone.',
      use: 'For notes with small numbers, or to check a faster solution.',
      views: { ribbons: LANES },
      *steps({ first, second }) {
        const a = placed(first), b = placed(second), end = Math.min(a.at(-1).end, b.at(-1).end), pieces = piecesOf(a, b)
        const on = (list, x) => list.find((s) => s.start <= x && x < s.end).colour
        let same = 0
        yield { at: 'read', say: 'Split the notes into stripes and begin at the left edge of both ribbons.', vars: { same }, ribbons: lanes(a, b, []) }
        for (const [k, [from, to, equal]] of pieces.entries()) {
          if (equal) same += to - from
          const n = to - from, one = n === 1
          yield { at: ['look', ...(equal ? ['add'] : [])], say: `${one ? 'One step' : `${n} steps`} from ${from} to ${to} cm, and ${one ? 'it says' : 'each says'} ${on(a, from)} beside ${on(b, from)}. ${equal ? `${one ? 'That counts' : 'All of them count'}, so same is ${same}.` : one ? 'It does not count.' : 'None of them counts.'}`, vars: { same }, ribbons: lanes(a, b, pieces.slice(0, k + 1), to, 'place') }
        }
        yield { at: 'end', say: `${alone(a, b)} ${end} ${end === 1 ? 'step was' : 'steps were'} needed. Return ${same}.`, vars: { same }, ribbons: lanes(a, b, pieces, end, 'place') }
        return same
      },
      code: {
        python: `
import re


def equal_places(first, second):
    a, b = stripes(first), stripes(second)                #@ read
    same, j, left = 0, 0, b[0][1]                         #@ read
    for colour, length in a:
        for _ in range(length):
            if left == 0:
                j += 1
                if j == len(b):
                    return same                           #@ end
                left = b[j][1]
            left -= 1                                     #@ look
            if colour == b[j][0]:                         #@ look
                same += 1                                 #@ add
    return same                                           #@ end


def stripes(note):
    return [(c, int(n)) for c, n in re.findall(r"([a-z])(\\d+)", note)]
`,
        js: `
function equalPlaces(first, second) {
  const a = stripes(first), b = stripes(second);          //@ read
  let same = 0, j = 0, left = b[0][1];                    //@ read
  for (const [colour, length] of a) {
    for (let cm = 0; cm < length; cm++) {
      if (left === 0) {
        j++;
        if (j === b.length) return same;                  //@ end
        left = b[j][1];
      }
      left--;                                             //@ look
      if (colour === b[j][0]) same++;                     //@ look add
    }
  }
  return same;                                            //@ end
}

function stripes(note) {
  return [...note.matchAll(/([a-z])(\\d+)/g)].map(([, c, n]) => [c, Number(n)]);
}
`,
        java: `
import java.util.*;

class Solution {
  static long equalPlaces(String first, String second) {
    List<int[]> a = stripes(first), b = stripes(second);  //@ read
    long same = 0;                                        //@ read
    int j = 0, left = b.get(0)[1];                        //@ read
    for (int[] stripe : a) {
      for (int cm = 0; cm < stripe[1]; cm++) {
        if (left == 0) {
          j++;
          if (j == b.size()) return same;                 //@ end
          left = b.get(j)[1];
        }
        left--;                                           //@ look
        if (stripe[0] == b.get(j)[0]) same++;             //@ look add
      }
    }
    return same;                                          //@ end
  }

  static List<int[]> stripes(String note) {
    List<int[]> list = new ArrayList<>();
    for (char c : note.toCharArray()) {
      if (c >= 'a') {
        list.add(new int[] {c, 0});
      } else {
        int[] last = list.get(list.size() - 1);
        last[1] = last[1] * 10 + (c - '0');
      }
    }
    return list;
  }
}
`,
        cpp: `
#include <array>
#include <string>
#include <vector>
using namespace std;

vector<array<int, 2>> stripes(const string& note) {
  vector<array<int, 2>> list;
  for (char c : note) {
    if (c >= 'a') list.push_back({c, 0});
    else list.back()[1] = list.back()[1] * 10 + (c - '0');
  }
  return list;
}

long long equalPlaces(const string& first, const string& second) {
  auto a = stripes(first), b = stripes(second);           //@ read
  long long same = 0;                                     //@ read
  size_t j = 0;                                           //@ read
  int left = b[0][1];                                     //@ read
  for (auto [colour, length] : a) {
    for (int cm = 0; cm < length; cm++) {
      if (left == 0) {
        j++;
        if (j == b.size()) return same;                   //@ end
        left = b[j][1];
      }
      left--;                                             //@ look
      if (colour == b[j][0]) same++;                      //@ look add
    }
  }
  return same;                                            //@ end
}
`,
      },
    },
    {
      id: 'search-the-neighbours',
      name: 'Note the places, search the neighbours',
      time: 'O((n + m) · log m)', space: 'O(n + m)',
      cost: 'Each of the n stripes of the first ribbon costs one search among the m stripes of the second, 16 looks at most. The steps to further neighbours add up to less than n + m.',
      idea: [
        'Add the lengths up, and you know for each stripe at which centimetre it starts and where it ends.',
        'Now take the stripes of the first ribbon one by one. Binary search in the second ribbon finds the first stripe that ends behind the start of yours. From there on go to the right as long as the stripes still begin before yours ends.',
        'Two stripes of the same colour share the centimetres from the later start to the earlier end.',
      ],
      right: 'A centimetre counts if it lies in two stripes of the same colour, one in each ribbon. In each ribbon it lies in exactly one stripe, so it is added once at most. And it is not missed: all stripes before the one that is found end too early to meet yours, and all behind the last one begin too late.',
      use: 'When one ribbon stays the same and short notes are compared with it again and again. Its places are added up only once.',
      views: { ribbons: LANES },
      *steps({ first, second }) {
        const a = placed(first), b = placed(second), pieces = []
        let same = 0
        yield { at: 'read', say: 'Add up the lengths, so that each stripe knows from where to where it goes.', vars: { same }, ribbons: lanes(a, b, []) }
        const look = (i, at, near) => ({ bars: [...a, ...b].map((s) => [s.start, s.end, s.colour + (s.end - s.start)]).concat(pieces.map(([from, to]) => [from, to, String(to - from)])), row: [...a.map(() => 0), ...b.map(() => 1), ...pieces.map(() => 2)], tone: { now: [i], gone: range(0, i), pair: near.map((j) => a.length + j), good: pieces.map((_, k) => a.length + b.length + k) }, at: { start: at } })
        for (const [i, s] of a.entries()) {
          const near = range(0, b.length).filter((j) => b[j].end > s.start && b[j].start < s.end), twins = near.filter((j) => b[j].colour === s.colour)
          let gain = 0
          for (const j of twins) { const from = Math.max(s.start, b[j].start), to = Math.min(s.end, b[j].end); pieces.push([from, to]); gain += to - from }
          same += gain
          const names = near.map((j) => b[j].colour), all = names.length < 2 ? names[0] : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`
          yield { at: ['search', ...(near.length ? ['meet'] : []), ...(gain ? ['add'] : [])], say: near.length ? `${s.colour} goes from ${s.start} to ${s.end} cm. Below it the search finds ${all}. ${gain ? `They share ${gain} cm of ${s.colour}, so same is ${same}.` : `None of it is ${s.colour}.`}` : `${s.colour} starts at ${s.start} cm, and the second ribbon ends at ${b.at(-1).end}. Nothing lies beside it.`, vars: { same }, ribbons: look(i, s.start, near) }
        }
        yield { at: 'end', say: `Each stripe of the first ribbon had its turn. Return ${same}.`, vars: { same }, ribbons: look(a.length - 1, a.at(-1).start, []) }
        return same
      },
      code: {
        python: `
import re
from bisect import bisect_right


def equal_places(first, second):
    a, b = stripes(first), stripes(second)                #@ read
    ends = [end for _, _, end in b]                       #@ read
    same = 0
    for colour, start, end in a:
        j = bisect_right(ends, start)                     #@ search
        while j < len(b) and b[j][1] < end:
            if b[j][0] == colour:                         #@ meet
                same += min(end, b[j][2]) - max(start, b[j][1])  #@ add
            j += 1                                        #@ meet
    return same                                           #@ end


def stripes(note):
    result, place = [], 0
    for colour, length in re.findall(r"([a-z])(\\d+)", note):
        result.append((colour, place, place + int(length)))
        place += int(length)
    return result
`,
        js: `
function equalPlaces(first, second) {
  const a = stripes(first), b = stripes(second);          //@ read
  let same = 0;
  for (const { colour, start, end } of a) {
    let j = firstEndBehind(b, start);                     //@ search
    while (j < b.length && b[j].start < end) {
      if (b[j].colour === colour) {                       //@ meet
        same += Math.min(end, b[j].end) - Math.max(start, b[j].start);  //@ add
      }
      j++;                                                //@ meet
    }
  }
  return same;                                            //@ end
}

function stripes(note) {
  let place = 0;
  return [...note.matchAll(/([a-z])(\\d+)/g)].map(([, colour, length]) => {
    const start = place;
    place += Number(length);
    return { colour, start, end: place };
  });
}

function firstEndBehind(b, start) {
  let low = 0, high = b.length;
  while (low < high) {
    const middle = (low + high) >> 1;
    if (b[middle].end > start) high = middle;
    else low = middle + 1;
  }
  return low;
}
`,
        java: `
import java.util.*;

class Solution {
  static long equalPlaces(String first, String second) {
    List<Stripe> a = stripes(first), b = stripes(second); //@ read
    long same = 0;
    for (Stripe s : a) {
      int j = firstEndBehind(b, s.start);                 //@ search
      while (j < b.size() && b.get(j).start < s.end) {
        Stripe t = b.get(j);                              //@ meet
        if (t.colour == s.colour) {                       //@ meet
          same += Math.min(s.end, t.end) - Math.max(s.start, t.start);  //@ add
        }
        j++;                                              //@ meet
      }
    }
    return same;                                          //@ end
  }

  static class Stripe {
    char colour;
    long start, end;
  }

  static List<Stripe> stripes(String note) {
    List<Stripe> list = new ArrayList<>();
    long place = 0;
    for (int i = 0; i < note.length();) {
      Stripe s = new Stripe();
      s.colour = note.charAt(i++);
      int length = 0;
      while (i < note.length() && note.charAt(i) <= '9') {
        length = length * 10 + (note.charAt(i++) - '0');
      }
      s.start = place;
      s.end = place += length;
      list.add(s);
    }
    return list;
  }

  static int firstEndBehind(List<Stripe> b, long start) {
    int low = 0, high = b.size();
    while (low < high) {
      int middle = (low + high) / 2;
      if (b.get(middle).end > start) high = middle;
      else low = middle + 1;
    }
    return low;
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

struct Stripe {
  char colour;
  long long start, end;
};

vector<Stripe> stripes(const string& note) {
  vector<Stripe> list;
  long long place = 0;
  for (size_t i = 0; i < note.size();) {
    char colour = note[i++];
    int length = 0;
    while (i < note.size() && note[i] <= '9') length = length * 10 + (note[i++] - '0');
    list.push_back({colour, place, place + length});
    place += length;
  }
  return list;
}

long long equalPlaces(const string& first, const string& second) {
  auto a = stripes(first), b = stripes(second);           //@ read
  long long same = 0;
  for (const Stripe& s : a) {
    auto t = upper_bound(b.begin(), b.end(), s.start,     //@ search
                         [](long long x, const Stripe& y) { return x < y.end; });  //@ search
    while (t != b.end() && t->start < s.end) {
      if (t->colour == s.colour) {                        //@ meet
        same += min(s.end, t->end) - max(s.start, t->start);  //@ add
      }
      t++;                                                //@ meet
    }
  }
  return same;                                            //@ end
}
`,
      },
    },
    {
      id: 'take-the-shorter-rest',
      name: 'Always take the shorter rest off both',
      time: 'O(n + m)', space: 'O(n + m)',
      cost: 'Each round uses up at least one stripe, so there are at most n + m rounds. That is 100,000 for the largest notes, no matter how long the stripes are.',
      idea: [
        'Keep a pointer on one stripe of each ribbon. As long as neither of the two ends, nothing changes: the colours agree all the way or nowhere.',
        'So go at once to the next end. That is the shorter of the two rests. If the colours agree, add it to the answer.',
        'Then take this length off both stripes. One of them is used up, perhaps both, and its pointer moves on. The other one keeps what is left of it.',
      ],
      right: 'The ends of all stripes cut both ribbons into pieces. Inside a piece both colours stay the same, so looking once is as good as looking at each centimetre. The pointers go from each cut to the next one and never jump over one, because the shorter rest ends first. When a ribbon is used up, no later centimetre has a neighbour.',
      use: 'Whenever two lists of lengths, times or amounts run side by side and have to be held against each other.',
      views: { ribbons: LANES },
      *steps({ first, second }) {
        const a = placed(first), b = placed(second), pieces = piecesOf(a, b)
        let same = 0
        yield { at: 'read', say: `Split the notes into stripes, ${a.length} and ${b.length}. Nothing is unpacked, however long they are.`, vars: { same }, ribbons: lanes(a, b, []) }
        for (const [k, [from, to, equal]] of pieces.entries()) {
          const s = a.find((x) => x.start <= from && from < x.end), t = b.find((x) => x.start <= from && from < x.end), piece = to - from
          if (equal) same += piece
          const done = s.end === to && t.end === to ? 'Both stripes are used up.' : `The ${s.end === to ? 'upper' : 'lower'} stripe is used up.`
          yield { at: ['piece', ...(equal ? ['add'] : []), 'take', ...(s.end === to ? ['upper'] : []), ...(t.end === to ? ['lower'] : [])], say: `${s.colour}${s.end - from} and ${t.colour}${t.end - from} are left, so nothing changes for ${piece} cm. ${equal ? `Both are ${s.colour}: add ${piece}.` : `${s.colour} is not ${t.colour}, nothing to add.`} ${done}`, vars: { piece, same }, ribbons: lanes(a, b, pieces.slice(0, k + 1), from) }
        }
        yield { at: 'end', say: `${alone(a, b)} Return ${same}.`, vars: { same }, ribbons: lanes(a, b, pieces, pieces.at(-1)[1]) }
        return same
      },
      code: {
        python: `
import re


def equal_places(first, second):
    a, b = stripes(first), stripes(second)                #@ read
    i, j, same = 0, 0, 0                                  #@ read
    while i < len(a) and j < len(b):
        piece = min(a[i][1], b[j][1])                     #@ piece
        if a[i][0] == b[j][0]:                            #@ piece
            same += piece                                 #@ add
        a[i][1] -= piece                                  #@ take
        b[j][1] -= piece                                  #@ take
        if a[i][1] == 0:                                  #@ take
            i += 1                                        #@ upper
        if b[j][1] == 0:                                  #@ take
            j += 1                                        #@ lower
    return same                                           #@ end


def stripes(note):
    return [[c, int(n)] for c, n in re.findall(r"([a-z])(\\d+)", note)]
`,
        js: `
function equalPlaces(first, second) {
  const a = stripes(first), b = stripes(second);          //@ read
  let i = 0, j = 0, same = 0;                             //@ read
  while (i < a.length && j < b.length) {
    const piece = Math.min(a[i][1], b[j][1]);             //@ piece
    if (a[i][0] === b[j][0]) same += piece;               //@ piece add
    a[i][1] -= piece;                                     //@ take
    b[j][1] -= piece;                                     //@ take
    if (a[i][1] === 0) i++;                               //@ take upper
    if (b[j][1] === 0) j++;                               //@ take lower
  }
  return same;                                            //@ end
}

function stripes(note) {
  return [...note.matchAll(/([a-z])(\\d+)/g)].map(([, c, n]) => [c, Number(n)]);
}
`,
        java: `
import java.util.*;

class Solution {
  static long equalPlaces(String first, String second) {
    List<int[]> a = stripes(first), b = stripes(second);  //@ read
    int i = 0, j = 0;                                     //@ read
    long same = 0;                                        //@ read
    while (i < a.size() && j < b.size()) {
      int[] s = a.get(i), t = b.get(j);                   //@ piece
      int piece = Math.min(s[1], t[1]);                   //@ piece
      if (s[0] == t[0]) same += piece;                    //@ piece add
      s[1] -= piece;                                      //@ take
      t[1] -= piece;                                      //@ take
      if (s[1] == 0) i++;                                 //@ take upper
      if (t[1] == 0) j++;                                 //@ take lower
    }
    return same;                                          //@ end
  }

  static List<int[]> stripes(String note) {
    List<int[]> list = new ArrayList<>();
    for (char c : note.toCharArray()) {
      if (c >= 'a') {
        list.add(new int[] {c, 0});
      } else {
        int[] last = list.get(list.size() - 1);
        last[1] = last[1] * 10 + (c - '0');
      }
    }
    return list;
  }
}
`,
        cpp: `
#include <algorithm>
#include <array>
#include <string>
#include <vector>
using namespace std;

vector<array<int, 2>> stripes(const string& note) {
  vector<array<int, 2>> list;
  for (char c : note) {
    if (c >= 'a') list.push_back({c, 0});
    else list.back()[1] = list.back()[1] * 10 + (c - '0');
  }
  return list;
}

long long equalPlaces(const string& first, const string& second) {
  auto a = stripes(first), b = stripes(second);           //@ read
  size_t i = 0, j = 0;                                    //@ read
  long long same = 0;                                     //@ read
  while (i < a.size() && j < b.size()) {
    int piece = min(a[i][1], b[j][1]);                    //@ piece
    if (a[i][0] == b[j][0]) same += piece;                //@ piece add
    a[i][1] -= piece;                                     //@ take
    b[j][1] -= piece;                                     //@ take
    if (a[i][1] == 0) i++;                                //@ take upper
    if (b[j][1] == 0) j++;                                //@ take lower
  }
  return same;                                            //@ end
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Moves on in both ribbons each time', js: walk({ go: 'i++; j++;' }) },
    { name: 'Forgets that a part is used up', js: walk({ go: 'if (a[i][1] === piece) { i++; if (b[j][1] === piece) j++; } else j++;' }) },
    { name: 'Reads only one digit', js: walk({ split: '(\\d)' }) },
    { name: 'Counts pieces, not centimetres', js: walk({ add: 'same++;' }) },
    {
      name: 'Compares how much there is of each colour',
      js: `
function equalPlaces(first, second) {
  const amounts = (note) => {
    const of = {};
    for (const [, colour, length] of note.matchAll(/([a-z])(\\d+)/g)) of[colour] = (of[colour] ?? 0) + Number(length);
    return of;
  };
  const a = amounts(first), b = amounts(second);
  let same = 0;
  for (const colour in a) same += Math.min(a[colour], b[colour] ?? 0);
  return same;
}
`,
    },
    { name: 'Counts in 32 bits', js: walk({ add: 'same = (same + piece) | 0;' }) },
  ],
  mistakes: [
    { title: 'Both pointers move on together', text: 'After a piece it is tempting to go to the next stripe in both ribbons. But only the shorter one is used up. The longer one still lies beside the next stripe of the other ribbon.', wrong: 'Moves on in both ribbons each time', shows: { first: 'p3q1', second: 'p1p3' } },
    { title: 'The longer stripe starts afresh', text: 'The pointer on the longer stripe stays where it is, and that is right. But its first centimetres have been compared already. Without taking them off, they are counted a second time.', wrong: 'Forgets that a part is used up', shows: { first: 'd4', second: 'd2e1d3' } },
    { title: 'A length has more than one digit', text: 'After the letter up to ten digits follow. Whoever takes one sign only reads `g12` as 1 centimetre.', wrong: 'Reads only one digit', shows: { first: 'g12', second: 'g20' } },
    { title: 'The place matters, not the amount', text: 'Two ribbons can have the same amount of every colour and still agree nowhere. Totals for each colour lose the place.', wrong: 'Compares how much there is of each colour', shows: { first: 's2t2', second: 't2s2' } },
    { title: 'The sum is larger than one stripe', text: 'Each single length fits into 32 bits, their sum does not. In Java and C++ the answer needs a `long` or `long long`, and so does every place that you add up.' },
  ],
  questions: [
    { q: 'Do I have to split the notes into lists first?', a: 'No. Two pointers can stand in the notes themselves. When a stripe is used up, read the next letter and its digits there. Then the extra space is O(1), but the code for reading stands twice or needs a small helper.' },
    { q: 'How do I find out whether two notes mean the same ribbon?', a: 'Compare the notes directly only if no two neighbouring stripes have the same colour. Otherwise `a5` and `a2a3` look different and mean the same. With this solution you ask whether the two total lengths and the answer are all equal.' },
    { q: 'What if the second ribbon is moved by some centimetres?', a: 'Put a stripe in front of it whose length is that distance and whose colour occurs in neither ribbon. Then both begin at the same edge again.' },
    { q: 'Why is the answer not limited by the length of the notes?', a: 'A note of 11 letters can stand for a billion centimetres. So the work has to depend on the number of stripes and not on their length. Anything that takes a step for each centimetre is lost.' },
  ],
  related: ['shorten-runs-of-letters', 'common-time-of-two-calendars', 'merge-two-texts-letter-by-letter', 'compare-texts-with-delete-keys', 'best-way-along-two-sorted-lists'],
}
