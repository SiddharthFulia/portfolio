const COLOURS = ['R', 'G', 'B', 'Y']
const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const lampsOf = (n) => `${n} ${n === 1 ? 'lamp' : 'lamps'}`
const nth = (i) => `${i + 1}${['th', 'st', 'nd', 'rd'][(i + 1) % 100 > 10 && (i + 1) % 100 < 14 ? 0 : (i + 1) % 10] ?? 'th'}`
const counted = (text) => { const many = { R: 0, G: 0, B: 0, Y: 0 }; for (const c of text) many[c]++; return many }
const pairsOf = (many) => COLOURS.map((c) => [c, many[c]])
const over = (many, quarter) => COLOURS.filter((c) => many[c] > quarter)
const listed = (many) => COLOURS.map((c) => many[c]).join(', ')
const fours = (n) => Math.max(4, n - (n % 4))
// A row of n lamps, given how many of each colour, in an order by chance
const mixed = (r, n, shares) => { const list = []; for (const [c, part] of Object.entries(shares)) for (let i = 0; i < Math.floor(part * n); i++) list.push(c); while (list.length < n) list.push('R'); return r.shuffle(list).join('') }

export default {
  rank: 4018,
  title: 'Shortest stretch to rewrite for equal letters',
  also: ['replace the substring for balanced string', 'balance four letters by one replacement', 'shortest substring to make counts equal'],
  level: 'medium',
  sections: ['strings'],
  parts: { 'sliding-window': 'shortest-window', strings: 'rearrange-letters' },
  tags: ['sliding window', 'counting', 'binary search'],
  topics: ['arrays', 'searching'],
  about: 'One piece of a text may be written anew. Find the shortest piece that lets all four letters occur equally often.',

  task: [
    'A string of party lights has lamps in four colours. The text `lights` gives them in order: `R` for red, `G` for green, `B` for blue and `Y` for yellow. The number of lamps can be divided by 4.',
    'For the party each colour has to occur equally often. You may cut out **one** connected piece and put in a new piece with the same number of lamps, in any colours you like. Return how many lamps the shortest piece has with which this works.',
    'If the colours are equally frequent already, nothing is cut out: return 0.',
  ],
  call: {
    name: 'shortestPiece',
    takes: { lights: { type: 'string', label: 'Lights in order', letters: 'RGBY', lettersSay: 'only the letters R, G, B and Y', least: 4, upTo: 200000, most: 12 } },
    gives: 'int',
    valid: ({ lights }) => (lights.length % 4 ? `Lights in order: ${lights.length} lamps cannot be shared out equally among four colours. Take a number that 4 divides.` : undefined),
  },
  examples: [
    { in: { lights: 'RYGGGBRR' }, out: 3, why: 'With 8 lamps each colour may occur twice. There is one red and one green too many, and no red stands next to a green. “RYG” at the front holds both: written as “YBY” it makes two of each.' },
    { in: { lights: 'GRBGGYGG' }, out: 4, why: 'Three green lamps have to go. Three greens in a row do not exist, so the piece needs four lamps: “GGYG” or “GYGG”.' },
    { in: { lights: 'YGBRRYBG' }, out: 0, why: 'Each colour occurs twice already.' },
  ],
  limits: [
    { is: '4 to 200,000 lamps', so: 'A piece has one of 20 billion pairs of first and last lamp. Most of them must never be looked at.' },
    { is: 'Only R, G, B and Y', so: 'With four counters the check whether a piece works costs the same for short and long pieces.' },
  ],
  hints: [
    'The lamps in the piece you cut out do not matter, you choose them anew. So which lamps decide whether it works?',
    'Outside the piece no colour may occur more than a quarter of the time. Is that enough as well? Count how many new lamps each colour still needs.',
    'Move a window over the row and count only what is **outside**. When the outside is fine, make the window smaller from the left as long as it stays fine.',
  ],
  asks: {
    views: { lights: { type: 'row', label: 'lights' }, count: { type: 'map', label: 'how often each colour occurs' } },
    *steps({ lights }) {
      const n = lights.length, all = counted(lights)
      const draw = (say, cells = lights, tone = {}, piece, tones = {}) => ({ say, lights: { cells, tone, span: piece ? { piece } : {} }, count: { pairs: pairsOf(cells.includes('·') ? counted(cells.replace(/·/g, '')) : counted(cells)), tone: tones } })
      yield draw(`${n} lamps in four colours. Each colour should occur ${n / 4} times.`)
      yield draw(`Red and green occur ${all.R} times, blue and yellow only once.`, lights, { bad: [] }, undefined, { bad: ['R', 'G'], pair: ['B', 'Y'] })
      yield draw('Changing one red and one green lamp at two places is not allowed. It has to be one piece.', lights, { bad: [0, 4] })
      yield draw('So cut out one piece, here the first three lamps.', '···GGBRR', { gone: [0, 1, 2] }, [0, 2])
      yield draw('Put in three new lamps: yellow, blue, yellow. Now each colour occurs twice.', 'YBYGGBRR', { good: [0, 1, 2] }, [0, 2], { good: ['R', 'G', 'B', 'Y'] })
      yield draw('No piece of two lamps is enough, so return 3.', lights, { good: [0, 1, 2] }, [0, 2])
    },
  },
  hidden: [
    { name: 'Equal already', in: { lights: 'GGYRBRYB' }, breaks: 'Starting with the smallest piece of one lamp. Nothing has to be cut out here.', catches: ['Never returns 0'] },
    { name: 'One colour only', in: { lights: 'BBBB' }, breaks: 'Sharing the lamps out among the colours that occur. All four have to occur, also the three that are missing.', catches: ['Shares among the colours that occur'] },
    { name: 'Two colours, far apart', in: { lights: 'RRRBYGGG' }, breaks: 'Adding up what is too much. One red and one green are too many, but between them stand two other lamps.', catches: ['Adds up the surplus', 'Looks at the most frequent colour only'] },
    { name: 'The short piece comes last', in: { lights: 'RRBYBRGRRRRG' }, breaks: 'Giving back one lamp at most each time. The first piece that works has eight lamps, and such a window never shrinks to the four reds near the end.', catches: ['Gives back one lamp at most'] },
    { name: 'The short piece comes first', in: { lights: 'RRRRGBRYGBYR' }, breaks: 'Keeping the longest front that may stay, then the longest back. The front uses up the reds, and the best piece lies right there.', catches: ['Trims the left end first, then the right'] },
    { name: 'The best piece at the very end', in: { lights: 'YRGYBRYGBRYY' }, breaks: 'A loop that stops before the last lamp is inside. Only there stand two yellow lamps side by side.', catches: ['Gives back one lamp at most'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Walking on from every lamp. The shortest piece takes up nearly half of the row here, and every start has to go at least that far.', catches: ['from-every-lamp', 'Adds up the surplus'] },
    { name: 'Largest size, one colour', size: 200000, make: (r, n) => ({ lights: 'Y'.repeat(fours(n)) }), want: ({ lights }) => (lights.length / 4) * 3, breaks: 'Walking on from every lamp, and sharing among the colours that occur. Three quarters have to be written anew.', catches: ['from-every-lamp', 'Shares among the colours that occur'] },
    { name: 'Largest size, a wide gap', size: 200000, make: (r, n, q = fours(n) / 4) => ({ lights: 'R'.repeat(q + 1) + 'BY'.repeat(q - 1) + 'G'.repeat(q + 1) }), want: ({ lights }) => lights.length / 2, breaks: 'Adding up what is too much: that is 2. But the one red and the one green have half of the row between them.', catches: ['from-every-lamp', 'Adds up the surplus', 'Looks at the most frequent colour only'] },
    { name: 'Largest size, equal already', size: 200000, make: (r, n) => ({ lights: r.shuffle([...'RGBY'.repeat(fours(n) / 4)]).join('') }), want: () => 0, breaks: 'A window that is never allowed to be empty. All four colours occur 50,000 times.', catches: ['Never returns 0'] },
  ],
  random: (r, n = 4 * r.int(1, 3)) => (n > 12 ? { lights: mixed(r, fours(n), r.pick([{ R: 0.5, G: 0.25, B: 0.15, Y: 0.1 }, { Y: 0.45, B: 0.35, R: 0.15, G: 0.05 }])) } : { lights: r.word(n, r.pick(['RGBY', 'RRGBY', 'RRGGBY', 'GGGGBY'])) }),
  worst: (n) => ({ lights: Array.from({ length: fours(n) }, (_, i) => 'RGRBRGRY'[i % 8]).join('') }),

  approaches: [
    {
      id: 'from-every-lamp',
      name: 'Begin at every lamp',
      time: 'O(n²)', space: 'O(1)',
      cost: 'There are n starts, and from each one you walk until the piece is long enough, often half of the row. For 200,000 lamps that makes billions of steps.',
      idea: [
        'What you cut out is made anew, so only the lamps **outside** count. If a colour occurs there more than a quarter of the time, it is too late for it. If none does, the new lamps can fill up every colour to exactly a quarter.',
        'So take each lamp as the beginning of a piece. Take lamps away to the right until no colour is too frequent outside. That is the shortest piece with this beginning.',
      ],
      right: 'The new piece has as many lamps as are missing in all: the four quarters make the whole row, and outside each colour has at most its quarter. So the missing lamps fit in exactly. And the longer the piece, the fewer lamps are outside, so the first length that works is the shortest for its beginning.',
      use: 'To check the quick ways on short rows.',
      views: { lights: { type: 'row', label: 'lights' }, outside: { type: 'map', label: 'outside the piece' } },
      *steps({ lights }) {
        const n = lights.length, quarter = n / 4, total = counted(lights)
        let best = n
        yield { at: 'begin', say: `${n} lamps, so outside the piece each colour may occur ${quarter} ${quarter === 1 ? 'time' : 'times'} at most.`, vars: { quarter, best }, lights: { cells: lights }, outside: { pairs: pairsOf(total), tone: { bad: over(total, quarter) } } }
        for (let start = 0; start < n; start++) {
          const outside = { ...total }
          let end = start
          while (end < n && over(outside, quarter).length) outside[lights[end++]]--
          const works = !over(outside, quarter).length, size = end - start, better = works && size < best
          if (better) best = size
          yield { at: ['walk', ...(size ? ['grow'] : []), ...(better ? ['best'] : [])], say: works ? `Begin at the ${nth(start)} lamp: ${size ? `${lampsOf(size)} out` : 'nothing has to go'}, and outside is ${listed(outside)}. ${better ? 'The shortest so far.' : 'Not shorter.'}` : `Begin at the ${nth(start)} lamp: even up to the end, ${over(outside, quarter).join(' and ')} stays too frequent outside.`, vars: { quarter, best }, lights: { cells: lights, span: size ? { piece: [start, end - 1] } : {}, tone: works ? { good: range(start, end) } : { bad: range(0, start).filter((i) => over(outside, quarter).includes(lights[i])), now: range(start, end) } }, outside: { pairs: pairsOf(outside), tone: { bad: over(outside, quarter) } } }
        }
        yield { at: 'end', say: `Every lamp was the beginning once. The shortest piece has ${lampsOf(best)}.`, vars: { best }, lights: { cells: lights }, outside: { pairs: pairsOf(total) } }
        return best
      },
      code: {
        python: `
def shortest_piece(lights):
    n, quarter = len(lights), len(lights) // 4       #@ begin
    total = {c: lights.count(c) for c in "RGBY"}     #@ begin
    best = n                                         #@ begin
    for start in range(n):
        outside, end = dict(total), start            #@ walk
        while end < n and max(outside.values()) > quarter:   #@ walk
            outside[lights[end]] -= 1                #@ grow
            end += 1                                 #@ grow
        if max(outside.values()) <= quarter and end - start < best:
            best = end - start                       #@ best
    return best                                      #@ end
`,
        js: `
function shortestPiece(lights) {
  const n = lights.length, quarter = n / 4;          //@ begin
  const total = { R: 0, G: 0, B: 0, Y: 0 };          //@ begin
  for (const light of lights) total[light]++;        //@ begin
  let best = n;                                      //@ begin
  for (let start = 0; start < n; start++) {
    const outside = { ...total };                    //@ walk
    let end = start;                                 //@ walk
    while (end < n && !fits(outside, quarter)) {     //@ walk
      outside[lights[end]]--;                        //@ grow
      end++;                                         //@ grow
    }
    if (fits(outside, quarter) && end - start < best) best = end - start;  //@ best
  }
  return best;                                       //@ end
}

function fits(many, quarter) {
  return many.R <= quarter && many.G <= quarter && many.B <= quarter && many.Y <= quarter;
}
`,
        java: `
class Solution {
  static int shortestPiece(String lights) {
    int n = lights.length(), quarter = n / 4;        //@ begin
    int[] total = new int[128];                      //@ begin
    for (char light : lights.toCharArray()) total[light]++;  //@ begin
    int best = n;                                    //@ begin
    for (int start = 0; start < n; start++) {
      int[] outside = total.clone();                 //@ walk
      int end = start;                               //@ walk
      while (end < n && !fits(outside, quarter)) {   //@ walk
        outside[lights.charAt(end)]--;               //@ grow
        end++;                                       //@ grow
      }
      if (fits(outside, quarter) && end - start < best) best = end - start;  //@ best
    }
    return best;                                     //@ end
  }

  static boolean fits(int[] many, int quarter) {
    return many['R'] <= quarter && many['G'] <= quarter
        && many['B'] <= quarter && many['Y'] <= quarter;
  }
}
`,
        cpp: `
#include <array>
#include <string>
using namespace std;

bool fits(const array<int, 128>& many, int quarter) {
  return many['R'] <= quarter && many['G'] <= quarter
      && many['B'] <= quarter && many['Y'] <= quarter;
}

int shortestPiece(const string& lights) {
  int n = lights.size(), quarter = n / 4;            //@ begin
  array<int, 128> total{};                           //@ begin
  for (char light : lights) total[light]++;          //@ begin
  int best = n;                                      //@ begin
  for (int start = 0; start < n; start++) {
    array<int, 128> outside = total;                 //@ walk
    int end = start;                                 //@ walk
    while (end < n && !fits(outside, quarter)) {     //@ walk
      outside[lights[end]]--;                        //@ grow
      end++;                                         //@ grow
    }
    if (fits(outside, quarter) && end - start < best) best = end - start;  //@ best
  }
  return best;                                       //@ end
}
`,
      },
    },
    {
      id: 'halve-the-length',
      name: 'Halve the range of lengths',
      time: 'O(n log n)', space: 'O(1)',
      cost: 'For one length the window passes the row once. With 200,000 lamps the range of lengths is halved 18 times at most.',
      idea: [
        'Ask an easier question first: is there a piece of exactly this length that works? A window of fixed length answers it in one pass. One lamp comes back at its left end, one goes out at its right end.',
        'If a length works, every larger one works too. So try the middle of all lengths and throw half of them away each time.',
      ],
      right: 'Take a piece that works and make it one lamp longer. Outside no colour gets more frequent, so the longer piece works as well, and there is room for it as long as it is shorter than the row. Below the answer no length works, from the answer on all do. Halving finds exactly this border. The whole row always works.',
      use: 'When you see that longer stays possible, but not at once how a window should shrink. It costs a few passes more and hardly any thought.',
      views: { lights: { type: 'row', label: 'lights' }, outside: { type: 'map', label: 'outside the window' } },
      *steps({ lights }) {
        const n = lights.length, quarter = n / 4
        let low = 0, high = n
        yield { at: 'begin', say: `The answer lies between 0 and ${n}. Outside each colour may occur ${quarter} ${quarter === 1 ? 'time' : 'times'} at most.`, vars: { quarter, low, high }, lights: { cells: lights }, outside: { pairs: pairsOf(counted(lights)), tone: { bad: over(counted(lights), quarter) } } }
        while (low < high) {
          const size = (low + high) >> 1, out = (at) => counted(lights.slice(0, at) + lights.slice(at + size)), works = (at) => !over(out(at), quarter).length
          const at = range(0, n - size + 1).find(works), found = at !== undefined, show = found ? at : n - size
          if (found) high = size; else low = size + 1
          yield { at: ['try', 'count', ...(found ? (at ? ['move', 'yes', 'less'] : ['once', 'less']) : ['move', 'no', 'more'])], say: found ? `Length ${size}: ${size ? `“${lights.slice(at, at + size)}” from the ${nth(at)} lamp on works` : 'it works without any change'}. Longer pieces are not needed any more.` : `Length ${size}: ${size ? `none of the ${n - size + 1} windows works, here the last one` : 'without any change it does not work'}. So the piece has to be longer.`, vars: { quarter, low, high, size }, lights: { cells: lights, span: size ? { window: [show, show + size - 1] } : {}, tone: { [found ? 'good' : 'now']: range(show, show + size), ...(found ? {} : { bad: range(0, show).filter((i) => over(out(show), quarter).includes(lights[i])) }) } }, outside: { pairs: pairsOf(out(show)), tone: { bad: over(out(show), quarter) } } }
        }
        yield { at: 'end', say: `Only one length is left: ${low}.`, vars: { low, high }, lights: { cells: lights }, outside: { pairs: pairsOf(counted(lights)) } }
        return low
      },
      code: {
        python: `
def shortest_piece(lights):
    low, high = 0, len(lights)                       #@ begin
    while low < high:
        size = (low + high) // 2                     #@ try
        if works(lights, size):
            high = size                              #@ less
        else:
            low = size + 1                           #@ more
    return low                                       #@ end

def works(lights, size):
    quarter = len(lights) // 4                       #@ count
    rest = lights[size:]                             #@ count
    outside = {c: rest.count(c) for c in "RGBY"}     #@ count
    if max(outside.values()) <= quarter:             #@ count
        return True                                  #@ once
    for back, out in zip(lights, rest):
        outside[back] += 1                           #@ move
        outside[out] -= 1                            #@ move
        if outside[back] <= quarter and max(outside.values()) <= quarter:
            return True                              #@ yes
    return False                                     #@ no
`,
        js: `
function shortestPiece(lights) {
  let low = 0, high = lights.length;                 //@ begin
  while (low < high) {
    const size = (low + high) >> 1;                  //@ try
    if (works(lights, size)) high = size;            //@ less
    else low = size + 1;                             //@ more
  }
  return low;                                        //@ end
}

function works(lights, size) {
  const n = lights.length, quarter = n / 4;          //@ count
  const outside = { R: 0, G: 0, B: 0, Y: 0 };        //@ count
  for (let i = size; i < n; i++) outside[lights[i]]++;  //@ count
  if (fits(outside, quarter)) return true;           //@ count once
  for (let i = size; i < n; i++) {
    outside[lights[i - size]]++;                     //@ move
    outside[lights[i]]--;                            //@ move
    if (fits(outside, quarter)) return true;         //@ yes
  }
  return false;                                      //@ no
}

function fits(many, quarter) {
  return many.R <= quarter && many.G <= quarter && many.B <= quarter && many.Y <= quarter;
}
`,
        java: `
class Solution {
  static int shortestPiece(String lights) {
    int low = 0, high = lights.length();             //@ begin
    while (low < high) {
      int size = (low + high) / 2;                   //@ try
      if (works(lights, size)) high = size;          //@ less
      else low = size + 1;                           //@ more
    }
    return low;                                      //@ end
  }

  static boolean works(String lights, int size) {
    int n = lights.length(), quarter = n / 4;        //@ count
    int[] outside = new int[128];                    //@ count
    for (int i = size; i < n; i++) outside[lights.charAt(i)]++;  //@ count
    if (fits(outside, quarter)) return true;         //@ count once
    for (int i = size; i < n; i++) {
      outside[lights.charAt(i - size)]++;            //@ move
      outside[lights.charAt(i)]--;                   //@ move
      if (fits(outside, quarter)) return true;       //@ yes
    }
    return false;                                    //@ no
  }

  static boolean fits(int[] many, int quarter) {
    return many['R'] <= quarter && many['G'] <= quarter
        && many['B'] <= quarter && many['Y'] <= quarter;
  }
}
`,
        cpp: `
#include <array>
#include <string>
using namespace std;

bool fits(const array<int, 128>& many, int quarter) {
  return many['R'] <= quarter && many['G'] <= quarter
      && many['B'] <= quarter && many['Y'] <= quarter;
}

bool works(const string& lights, int size) {
  int n = lights.size(), quarter = n / 4;            //@ count
  array<int, 128> outside{};                         //@ count
  for (int i = size; i < n; i++) outside[lights[i]]++;  //@ count
  if (fits(outside, quarter)) return true;           //@ count once
  for (int i = size; i < n; i++) {
    outside[lights[i - size]]++;                     //@ move
    outside[lights[i]]--;                            //@ move
    if (fits(outside, quarter)) return true;         //@ yes
  }
  return false;                                      //@ no
}

int shortestPiece(const string& lights) {
  int low = 0, high = lights.size();                 //@ begin
  while (low < high) {
    int size = (low + high) / 2;                     //@ try
    if (works(lights, size)) high = size;            //@ less
    else low = size + 1;                             //@ more
  }
  return low;                                        //@ end
}
`,
      },
    },
    {
      id: 'count-outside',
      name: 'A window, and counters for the outside',
      time: 'O(n)', space: 'O(1)',
      cost: 'Each lamp goes into the window once and comes out once at most. That makes 400,000 small changes for the longest row.',
      idea: [
        'The counters hold what is **outside** the window. Let it grow on the right: the new lamp goes inside, its counter falls.',
        'As soon as no counter is above a quarter, the window is a piece that works. Note its length, give back its left lamp and look again. Go on until a colour is too frequent outside, and only then let the window grow again.',
      ],
      right: [
        'For a given right end the loop gives back lamps as long as the piece works, so it stops at the shortest piece that ends there, and its length has been noted.',
        'The left end never has to go back. A lamp was given back when the rest still worked. With the next right end the window has one lamp more, so the rest without that lamp still works, and taking the lamp in again only makes the piece longer.',
      ],
      use: 'The way to keep. It fits whenever the rule is about what stays **outside**, and one more lamp inside can only help.',
      views: { lights: { type: 'row', label: 'lights' }, outside: { type: 'map', label: 'outside the window' } },
      *steps({ lights }) {
        const n = lights.length, quarter = n / 4, outside = counted(lights)
        const draw = (left, right, tone = {}) => ({ lights: { cells: lights, span: left <= right ? { window: [left, right] } : {}, tone }, outside: { pairs: pairsOf(outside), tone: { bad: over(outside, quarter) } } })
        yield { at: 'begin', say: over(outside, quarter).length ? `The window is empty. Outside ${over(outside, quarter).join(' and ')} ${over(outside, quarter).length === 1 ? 'is' : 'are'} above ${quarter}.` : `Each colour occurs ${quarter} ${quarter === 1 ? 'time' : 'times'}.`, vars: { quarter, best: n }, ...draw(0, -1) }
        if (!over(outside, quarter).length) { yield { at: 'even', say: 'Nothing is too frequent, so nothing is cut out.', vars: { quarter, best: 0 }, ...draw(0, -1) }; return 0 }
        let left = 0, best = n
        for (let right = 0; right < n; right++) {
          outside[lights[right]]--
          const still = over(outside, quarter)
          yield { at: 'take', say: `${lights[right]} goes inside. ${still.length ? `Outside, ${still.join(' and ')} ${still.length === 1 ? 'is' : 'are'} still too frequent.` : `Outside is ${listed(outside)}: nothing is above ${quarter}.`}`, vars: { left, best }, ...draw(left, right, { now: [right], kept: range(left, right) }) }
          if (still.length) continue
          const size = right - left + 1, from = left
          while (!over(outside, quarter).length) { best = Math.min(best, right - left + 1); outside[lights[left++]]++ }
          const last = right - left + 2, back = lights.slice(from, left)
          yield { at: ['fits', 'back'], say: `${lampsOf(size)} ${size === 1 ? 'works' : 'work'}${size > last ? `, and so ${last === 1 ? 'does' : 'do'} ${last}` : ''}. Give back ${[...back].join(', ')} from the left: then ${lights[left - 1]} is ${quarter + 1} times outside, too often.`, vars: { left, best }, ...draw(left, right, { bad: [left - 1], kept: range(left, right + 1), gone: range(0, left - 1) }) }
        }
        yield { at: 'end', say: `The right end has passed all lamps. The shortest piece had ${lampsOf(best)}.`, vars: { best }, ...draw(0, -1), outside: { pairs: pairsOf(counted(lights)) } }
        return best
      },
      code: {
        python: `
def shortest_piece(lights):
    quarter = len(lights) // 4                       #@ begin
    outside = {c: lights.count(c) for c in "RGBY"}   #@ begin
    if max(outside.values()) == quarter:             #@ begin
        return 0                                     #@ even
    left, best = 0, len(lights)                      #@ begin
    for right, light in enumerate(lights):
        outside[light] -= 1                          #@ take
        while max(outside.values()) <= quarter:      #@ take
            best = min(best, right - left + 1)       #@ fits
            outside[lights[left]] += 1               #@ back
            left += 1                                #@ back
    return best                                      #@ end
`,
        js: `
function shortestPiece(lights) {
  const n = lights.length, quarter = n / 4;          //@ begin
  const outside = { R: 0, G: 0, B: 0, Y: 0 };        //@ begin
  for (const light of lights) outside[light]++;      //@ begin
  if (fits(outside, quarter)) return 0;              //@ begin even
  let left = 0, best = n;                            //@ begin
  for (let right = 0; right < n; right++) {
    outside[lights[right]]--;                        //@ take
    while (fits(outside, quarter)) {                 //@ take
      best = Math.min(best, right - left + 1);       //@ fits
      outside[lights[left]]++;                       //@ back
      left++;                                        //@ back
    }
  }
  return best;                                       //@ end
}

function fits(many, quarter) {
  return many.R <= quarter && many.G <= quarter && many.B <= quarter && many.Y <= quarter;
}
`,
        java: `
class Solution {
  static int shortestPiece(String lights) {
    int n = lights.length(), quarter = n / 4;        //@ begin
    int[] outside = new int[128];                    //@ begin
    for (char light : lights.toCharArray()) outside[light]++;  //@ begin
    if (fits(outside, quarter)) return 0;            //@ begin even
    int left = 0, best = n;                          //@ begin
    for (int right = 0; right < n; right++) {
      outside[lights.charAt(right)]--;               //@ take
      while (fits(outside, quarter)) {               //@ take
        best = Math.min(best, right - left + 1);     //@ fits
        outside[lights.charAt(left)]++;              //@ back
        left++;                                      //@ back
      }
    }
    return best;                                     //@ end
  }

  static boolean fits(int[] many, int quarter) {
    return many['R'] <= quarter && many['G'] <= quarter
        && many['B'] <= quarter && many['Y'] <= quarter;
  }
}
`,
        cpp: `
#include <algorithm>
#include <array>
#include <string>
using namespace std;

bool fits(const array<int, 128>& many, int quarter) {
  return many['R'] <= quarter && many['G'] <= quarter
      && many['B'] <= quarter && many['Y'] <= quarter;
}

int shortestPiece(const string& lights) {
  int n = lights.size(), quarter = n / 4;            //@ begin
  array<int, 128> outside{};                         //@ begin
  for (char light : lights) outside[light]++;        //@ begin
  if (fits(outside, quarter)) return 0;              //@ begin even
  int left = 0, best = n;                            //@ begin
  for (int right = 0; right < n; right++) {
    outside[lights[right]]--;                        //@ take
    while (fits(outside, quarter)) {                 //@ take
      best = min(best, right - left + 1);            //@ fits
      outside[lights[left]]++;                       //@ back
      left++;                                        //@ back
    }
  }
  return best;                                       //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Adds up the surplus',
      js: `
function shortestPiece(lights) {
  const many = { R: 0, G: 0, B: 0, Y: 0 }, quarter = lights.length / 4;
  for (const light of lights) many[light]++;
  let surplus = 0;
  for (const colour of 'RGBY') surplus += Math.max(0, many[colour] - quarter);
  return surplus;
}
`,
    },
    {
      name: 'Looks at the most frequent colour only',
      js: `
function shortestPiece(lights) {
  const many = { R: 0, G: 0, B: 0, Y: 0 }, n = lights.length, quarter = n / 4;
  for (const light of lights) many[light]++;
  let top = 'R';
  for (const colour of 'GBY') if (many[colour] > many[top]) top = colour;
  const need = many[top] - quarter;
  if (need === 0) return 0;
  let left = 0, inside = 0, best = n;
  for (let right = 0; right < n; right++) {
    if (lights[right] === top) inside++;
    while (inside >= need) {
      best = Math.min(best, right - left + 1);
      if (lights[left] === top) inside--;
      left++;
    }
  }
  return best;
}
`,
    },
    {
      name: 'Trims the left end first, then the right',
      js: `
function shortestPiece(lights) {
  const quarter = lights.length / 4, outside = { R: 0, G: 0, B: 0, Y: 0 };
  let left = 0, right = lights.length;
  while (left < right && outside[lights[left]] < quarter) outside[lights[left++]]++;
  while (left < right && outside[lights[right - 1]] < quarter) outside[lights[--right]]++;
  return right - left;
}
`,
    },
    {
      name: 'Shares among the colours that occur',
      js: `
function shortestPiece(lights) {
  const many = {}, n = lights.length;
  for (const light of lights) many[light] = (many[light] ?? 0) + 1;
  const quarter = Math.floor(n / Object.keys(many).length);
  const fits = () => Object.values(many).every((x) => x <= quarter);
  if (fits()) return 0;
  let left = 0, best = n;
  for (let right = 0; right < n; right++) {
    many[lights[right]]--;
    while (fits()) {
      best = Math.min(best, right - left + 1);
      many[lights[left]]++;
      left++;
    }
  }
  return best;
}
`,
    },
    {
      name: 'Gives back one lamp at most',
      js: `
function shortestPiece(lights) {
  const many = { R: 0, G: 0, B: 0, Y: 0 }, n = lights.length, quarter = n / 4;
  for (const light of lights) many[light]++;
  const fits = () => many.R <= quarter && many.G <= quarter && many.B <= quarter && many.Y <= quarter;
  if (fits()) return 0;
  let left = 0, best = n;
  for (let right = 0; right < n; right++) {
    many[lights[right]]--;
    if (fits()) {
      best = Math.min(best, right - left + 1);
      many[lights[left]]++;
      left++;
    }
  }
  return best;
}
`,
    },
    {
      name: 'Never returns 0',
      js: `
function shortestPiece(lights) {
  const many = { R: 0, G: 0, B: 0, Y: 0 }, n = lights.length, quarter = n / 4;
  for (const light of lights) many[light]++;
  const fits = () => many.R <= quarter && many.G <= quarter && many.B <= quarter && many.Y <= quarter;
  let left = 0, best = n;
  for (let right = 0; right < n; right++) {
    many[lights[right]]--;
    while (left <= right && fits()) {
      best = Math.min(best, right - left + 1);
      many[lights[left]]++;
      left++;
    }
  }
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting what has to go', text: 'One red and one green too many make two lamps, but the piece has to hold them both. Everything that stands between them goes out as well, even if its colour is fine.', wrong: 'Adds up the surplus', shows: { lights: 'RRRBYGGG' } },
    { title: 'Caring for one colour only', text: 'The piece with enough lamps of the most frequent colour may miss the second colour that is too frequent. All four counters have to be fine at the same time.', wrong: 'Looks at the most frequent colour only', shows: { lights: 'RRRBYGGG' } },
    { title: 'Trimming one side after the other', text: 'The longest front that may stay uses up the lamps that are allowed outside, and nothing is left for the back. The best piece can lie in between, so both ends have to move together.', wrong: 'Trims the left end first, then the right', shows: { lights: 'RRRRGBRYGBYR' } },
    { title: 'Forgetting the row that is fine already', text: 'If each colour occurs equally often from the start, the answer is 0. Ask that before the window begins, because a window with one lamp would be a wrong answer there.', wrong: 'Never returns 0', shows: { lights: 'GGYRBRYB' } },
  ],
  questions: [
    { q: 'Why is it enough that no colour is too frequent outside?', a: 'The piece has as many places as the other colours are short of in total. Each colour gets as many new lamps as it is missing up to a quarter, and with that all places are used.' },
    { q: 'How do I find the piece itself and the new lamps?', a: 'Keep the left end together with the best length. Count once more what is outside that piece. What each colour lacks up to a quarter goes into the piece, in any order.' },
    { q: 'Does it work with more than four letters?', a: 'Yes. With m letters each one gets its share of n / m, and the check looks at m counters. To save even that, keep one number that says how many letters are above their share.' },
    { q: 'What if the lamps hang in a ring?', a: 'Then the piece may run over the end of the row. Write the row twice and let the window have at most n lamps, or ask the other way round for the longest piece that may stay.' },
  ],
  related: ['smallest-window-with-all-letters', 'longest-stretch-of-one-letter-after-k-changes', 'shortest-stretch-with-enough-sum', 'count-windows-of-k-different-letters'],
}
