const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const some = (k, one) => (k === 1 ? `1 ${one}` : `${k} ${one}s`)
const ABC = 'abcdefghijklmnopqrstuvwxyz'
const block = (top, left, tall, wide) => range(top, top + tall).flatMap((r) => range(left, left + wide).map((c) => [r, c]))
const paint = (rows, cols, letter) => range(0, rows).map((r) => range(0, cols).map((c) => letter(r, c)).join(''))
const turned = (rows) => range(0, rows[0].length).map((c) => rows.map((row) => row[c]).reverse())
const flipped = (rows) => rows.map((row) => [...row].reverse())
// The photos of a land as texts, each at its place
const photosOf = (land, tall, wide) => range(0, land.length - tall + 1).map((r) => range(0, land[0].length - wide + 1).map((c) => land.slice(r, r + tall).map((row) => [...row].slice(c, c + wide).join('')).join('/')))
const short = (text) => { const all = text.replaceAll('/', ''); return all.length > 4 ? `${all.slice(0, 4)}…` : all }
// A fingerprint small enough for a picture: the letters as digits, read row by row
const digits = (text) => { const all = [...text.replaceAll('/', '')].map((x) => ABC.indexOf(x) + 1); return all.length < 5 && all.every((x) => x < 10) ? Number(all.join('')) : all.reduce((v, x) => (v * 31 + x) % 9973, 0) }
const countOf = (table) => { const count = new Map(); for (const x of table.flat()) count.set(x, (count.get(x) ?? 0) + 1); return count }
const half = (n) => Math.max(1, n >> 1)
// The quick way in JavaScript, with the parts exchanged in which the wrong ones differ
const quick = ({ sides = 8, use = 'side % 2 === 0 || tall === wide', bases = '[[48271, 16807], [69621, 40692]]', value = 'x.charCodeAt(0)', keep = 'Math.min(v, p[r][c])', kinds = 'count.size' }) => `
function photoGroups(land, tall, wide) {
  const MOD = 67108859, power = (x, n) => { let p = 1; while (n--) p = (p * x) % MOD; return p; };
  const one = (g, across, down) => {
    const x = power(across, wide), y = power(down, tall);
    const strips = g.map((row) => { let v = 0; return row.map((n, c) => (v = (((v * across + n - (c >= wide ? row[c - wide] * x : 0)) % MOD) + MOD) % MOD)).slice(wide - 1); });
    let now = strips[0].map(() => 0);
    return strips.map((row, r) => (now = now.map((v, c) => (((v * down + row[c] - (r >= tall ? strips[r - tall][c] * y : 0)) % MOD) + MOD) % MOD))).slice(tall - 1);
  };
  const prints = (g) => { const [a, b] = ${bases}.map(([x, y]) => one(g, x, y)); return a.map((row, r) => row.map((v, c) => v * MOD + b[r][c])); };
  const turned = (g) => g[0].map((_, c) => g.map((row) => row[c]).reverse()), flipped = (g) => g.map((row) => [...row].reverse());
  let g = land.map((row) => [...row].map((x) => ${value})), names = null, plain = null;
  for (let side = 0; side < ${sides}; side++) {
    if (side === 4) { g = flipped(g); names = flipped(names); }
    if (${use}) {
      const p = prints(g);
      plain ??= new Set(p.flat());
      names = names ? names.map((row, r) => row.map((v, c) => ${keep})) : p;
    }
    g = turned(g);
    names = turned(names);
  }
  const count = new Map();
  let most = 0;
  for (const row of names) for (const x of row) { count.set(x, (count.get(x) ?? 0) + 1); most = Math.max(most, count.get(x)); }
  return [${kinds}, most];
}
`

export default {
  rank: 24010,
  title: 'Same picture seen from four sides',
  also: ['count submatrices up to rotation and reflection', 'rolling hash in two dimensions', 'canonical form under the symmetries of a square', 'different windows of a grid'],
  level: 'very hard',
  sections: ['hashing', 'strings'],
  parts: { matrices: 'rotate-and-transform', hashing: 'random-fingerprints', strings: 'pattern-search' },
  tags: ['matrix', 'rolling hash', 'hash map', 'sliding window'],
  topics: [],
  about: 'A balloon takes photos of the land, and nobody knows which side is up. Count how many really different ones there are.',

  task: [
    'A land is divided into squares. In `land` each text is one row of them, and a letter stands for the kind of ground. A balloon takes photos that show `tall` rows and `wide` columns, one at every place where the whole photo lies on the land.',
    'On the slides nobody has noted which side is up, and a slide may also lie in the box the wrong way round. So two photos count as the same if one of them can be turned by quarters, flipped over, or both, so that it lies on the other one square for square.',
    'Return two numbers: how many different photos there are, and at how many places the most frequent one is taken.',
  ],
  call: {
    name: 'photoGroups',
    takes: {
      land: { type: 'string[]', label: 'Rows of the land', least: 1, upTo: 350, most: 5 },
      tall: { type: 'int', label: 'Rows of a photo', min: 1, max: 350 },
      wide: { type: 'int', label: 'Columns of a photo', min: 1, max: 350 },
    },
    gives: 'int[]',
    valid({ land, tall, wide }) {
      const cols = land[0].length
      if (!cols || land.some((row) => row.length !== cols)) return 'Land: all rows need the same number of squares, at least one.'
      if (cols > 350) return 'Land: at most 350 squares in a row.'
      if (land.some((row) => /[^a-z]/.test(row))) return 'Land: use small letters from a to z.'
      if (tall > land.length || wide > cols) return 'A photo may not be larger than the land.'
    },
  },
  examples: [
    { in: { land: ['abac', 'bcbb', 'aaac', 'cbab'], tall: 2, wide: 2 }, out: [4, 4], why: 'No two of the 9 photos look alike as they are. Turned and flipped there are only 4 kinds, and the one with two a side by side, a b and a c is taken at 4 places.' },
    { in: { land: ['abcab'], tall: 1, wide: 3 }, out: [3, 1], why: 'The photos are abc, bca and cab. Read backwards they are cba, acb and bac, so none of them lies on another.' },
    { in: { land: ['zzz', 'zzz'], tall: 2, wide: 2 }, out: [1, 2], why: 'Both photos show the same ground everywhere. It does not matter that this one looks the same from all sides.' },
  ],
  limits: [
    { is: '1 to 350 rows with 1 to 350 squares', met: ({ land }) => land.length === 350 && land[0].length === 350, so: 'There can be 122,500 photos. Comparing each with each would be far too much, so every photo needs a name of its own.' },
    { is: 'A photo has 1 to 350 rows and columns', met: ({ tall, wide }) => tall === 350 && wide === 350, so: 'With half the land on each side there are about 31,000 photos of 30,625 squares. Looking at each square of each photo is too slow, and so is keeping them all.' },
    { is: 'Small letters from a to z', so: 'The land can be all of one kind, or repeat itself. Then a comparison of two photos does not end early.' },
  ],
  hints: [
    'How many forms can one photo take? Give each photo a name that all of its forms share, for example the smallest of them if you sort them like words.',
    'Writing the forms down costs too much. A number that stands for the content can slide on by one square with a few sums, first along the rows, then down the columns.',
    'You need not work out eight different formulas. What happens if you turn the whole land and slide over it again? Take care that each photo finds its earlier number again.',
  ],
  asks: {
    views: { land: { type: 'grid', label: 'land' }, kinds: { type: 'row', label: 'places of each kind of photo' } },
    *steps({ land, tall, wide }) {
      const draw = (say, tone, cells = ['', '', '', ''], marks = {}) => ({ say, land: { rows: land.map((row) => [...row]), top: range(0, 4), left: range(0, 4), tone }, kinds: { cells, tone: marks } })
      const at = (r, c) => block(r, c, tall, wide)
      yield draw('A land of 4 by 4 squares. A photo shows 2 by 2 of them, so there are 9 places for one. This is the first.', { now: at(0, 0) })
      yield draw('These two count as the same. Flip one over and turn it by a quarter, and it lies on the other.', { good: at(1, 0), pair: at(2, 2) })
      yield draw('These two do not. Both show one a, two b and one c, but on the left the two b only touch at a corner.', { bad: [...at(0, 0), ...at(0, 2)] })
      yield draw('Of this kind there are 4 photos. Here are the upper left corners of their places.', { good: [[1, 0], [1, 1], [2, 0], [2, 2]] }, [4, '', '', ''], { good: [0] })
      yield draw('The other five photos make three more kinds. So there are 4 different ones, and the most frequent is taken at 4 places.', {}, [4, 2, 2, 1], { good: [0] })
    },
  },
  hidden: [
    { name: 'A single square', in: { land: ['q'], tall: 1, wide: 1 }, breaks: 'Sliding on before the first photo is complete. There is just one, and it is one square large.' },
    { name: 'One row', in: { land: ['abcbaabb'], tall: 1, wide: 3 }, breaks: 'Turning photos that are not square by a quarter. Three squares side by side never lie on three above each other.' },
    { name: 'One column', in: { land: ['a', 'b', 'b', 'a', 'b'], tall: 2, wide: 1 }, breaks: 'Mixing up rows and columns. The photos are high and narrow here, and so is the land.' },
    { name: 'The same in all four corners', in: { land: ['bcab', 'aaac', 'caaa', 'bacb'], tall: 2, wide: 2 }, breaks: 'Turning only by half. Each corner shows the same ground, turned by one more quarter.', catches: ['Turns only by half'] },
    { name: 'Flipped over', in: { land: ['aaaa', 'cbbc'], tall: 2, wide: 2 }, breaks: 'Turning without flipping. The left and the right photo mirror each other, and no turn brings them together.', catches: ['Turns but does not flip'] },
    { name: 'The same letters, other neighbours', in: { land: ['abxab', 'cdxdc'], tall: 2, wide: 2 }, breaks: 'Comparing only which letters are in a photo. On the left a lies beside c, on the right it does not.', catches: ['Compares only the letters'] },
    { name: 'Only the edges change', in: { land: ['caccbc', 'bbbaba', 'eadebd'], tall: 3, wide: 3 }, breaks: 'Using one multiplier for rows and columns. Then a letter counts the same everywhere on a slanted line.', catches: ['One multiplier for both directions'] },
    { name: 'Two rows of three', in: { land: ['aabaa', 'babab', 'aabaa'], tall: 2, wide: 3 }, breaks: 'Giving up turns altogether when a photo is not square. By half it can still be turned, and flipped too.', catches: ['Turns but does not flip'] },
    { name: 'Forty rows, two letters', size: 40, make: (r, n) => ({ land: paint(n, n, () => r.pick(['a', 'b'])), tall: Math.min(3, n), wide: Math.min(3, n) }), breaks: 'Taking each kind for eight forms. A photo that looks alike from several sides has fewer.', catches: ['Divides by eight', 'Turns only by half', 'Turns but does not flip', 'One multiplier for both directions'] },
    { name: 'Thirty rows, photos of two by four', size: 30, make: (r, n) => ({ land: paint(n, n + 5, () => r.pick(['a', 'b'])), tall: 2, wide: 4 }), breaks: 'Dividing the number of photos by four. Many of these look the same after half a turn or after a flip.', catches: ['Divides by eight', 'Adds the forms up'] },
    { name: 'One very long row', size: 350, make: (r, n) => ({ land: [paint(1, n, () => r.pick(['a', 'b', 'c']))[0]], tall: 1, wide: Math.max(1, n >> 3) }), breaks: 'Making tables as high as they are wide. The land has one row here and 350 columns.' },
    { name: 'Largest size, one kind of ground', size: 350, make: 'worst', want: ({ land, tall, wide }) => [1, (land.length - tall + 1) * (land[0].length - wide + 1)], breaks: 'Writing out the forms of each photo. All of them are equal, so no comparison ends before the last square.', catches: ['write-out-all-forms'] },
    { name: 'Largest size, by chance', size: 350, make: 'random', breaks: 'Keeping the photos themselves as names. All of them are different, and together they have almost a billion squares.', catches: ['write-out-all-forms'] },
    { name: 'Largest size, a pattern', size: 350, make: (r, n) => ({ land: paint(n, n, (i, k) => ABC[(i * i + 2 * k * k + i * k) % 11]), tall: half(n), wide: half(n) }), breaks: 'Hoping that two photos differ early. The ground repeats itself every 11 squares, so many photos are equal.', catches: ['write-out-all-forms', 'Divides by eight'] },
    { name: 'Largest size, a single photo', size: 350, make: (r, n) => ({ land: paint(n, n, () => r.pick([...ABC])), tall: n, wide: n }), want: () => [1, 1], breaks: 'Leaving no room for a photo that covers the whole land. It is the only one.' },
  ],
  random(r, n) {
    if (n) return { land: paint(n, n, () => r.pick([...ABC])), tall: half(n), wide: half(n) }
    const rows = r.int(1, 5), cols = r.int(1, 6), letters = r.pick([['a', 'b'], ['a', 'b', 'c']]), side = r.int(1, Math.min(rows, cols)), even = r.chance(0.6)
    return { land: paint(rows, cols, () => r.pick(letters)), tall: even ? side : r.int(1, rows), wide: even ? side : r.int(1, cols) }
  },
  worst: (n) => ({ land: paint(n, n, () => 'm'), tall: half(n), wide: half(n) }),

  approaches: [
    {
      id: 'write-out-all-forms',
      name: 'Write out all forms of each photo',
      time: 'O(r · c · tall · wide)', space: 'O(r · c · tall · wide)', growth: false,
      cost: 'Each photo is written down up to eight times, square by square. With 31,000 photos of 30,625 squares that makes more than 7 billion letters, and the names alone can need a gigabyte.',
      idea: [
        'A square photo has eight forms: four sides can be up, and the same four once more after a flip. A photo that is not square has only four, because after a quarter turn it has another shape.',
        'Write down all forms as texts and take the one that comes first in the alphabet. This is the name of the photo. Count how often each name comes.',
      ],
      right: 'If two photos are the same up to turns and flips, they have the same set of forms, so the first of them is the same too. And if two names are equal, both photos can be brought into this one form, and so onto each other.',
      use: 'For small photos. The name can be read, and no chance is involved.',
      views: { land: { type: 'grid', label: 'land' }, forms: { type: 'grid', label: 'forms of this photo, read row by row' }, count: { type: 'grid', label: 'places for each name' } },
      *steps({ land, tall, wide }) {
        const photos = photosOf(land, tall, wide), count = new Map(), square = tall === wide
        const draw = (at, say, tone, forms, now) => ({ at, say, vars: {}, land: { rows: land.map((row) => [...row]), top: range(0, land[0].length), left: range(0, land.length), tone }, forms, count: { rows: [count.size ? [...count.values()] : ['']], top: count.size ? [...count.keys()].map(short) : [''], left: [''], tone: now === undefined ? {} : { good: [[0, [...count.keys()].indexOf(now)]] } } })
        const none = { rows: [['', '', '', ''], ['', '', '', '']], top: range(0, 4), left: ['as is', 'flipped'], tone: {} }
        for (const [r, row] of photos.entries()) for (const [c, photo] of row.entries()) {
          const all = []
          let form = photo.split('/').map((x) => [...x])
          for (let side = 0; side < 8; side++) { if (side === 4) form = flipped(form); all.push(square || side % 2 === 0 ? form.map((x) => x.join('')).join('/') : null); form = turned(form) }
          const fit = all.filter((x) => x !== null), name = fit.reduce((a, b) => (b < a ? b : a)), old = count.get(name) ?? 0, different = new Set(fit).size
          count.set(name, old + 1)
          yield draw(['cut', 'forms', 'name', 'count'], `The photo at row ${r}, column ${c} has ${some(different, 'different form')}. The first in the alphabet is ${short(name)}, and that is its name. ${old ? `Now it has ${old + 1} places.` : 'It is new.'}`, { now: block(r, c, tall, wide) }, { ...none, rows: range(0, 2).map((m) => range(0, 4).map((k) => (all[m * 4 + k] === null ? '–' : short(all[m * 4 + k])))), tone: { good: all.flatMap((x, i) => (x === name ? [[i >> 2, i % 4]] : [])) } }, name)
        }
        const most = Math.max(...count.values())
        yield draw('end', `${some(count.size, 'different name')}, and the most frequent one has ${some(most, 'place')}. That is the answer.`, {}, none, [...count.keys()].find((x) => count.get(x) === most))
        return [count.size, most]
      },
      code: {
        python: `
def photo_groups(land, tall, wide):
    places = {}
    for r in range(len(land) - tall + 1):
        for c in range(len(land[0]) - wide + 1):
            photo = [row[c:c + wide] for row in land[r:r + tall]]  #@ cut
            name = None
            for side in range(8):                    #@ forms
                if side == 4:                        #@ forms
                    photo = [row[::-1] for row in photo]           #@ forms
                if side % 2 == 0 or tall == wide:
                    form = "/".join(photo)           #@ name
                    if name is None or form < name:  #@ name
                        name = form                  #@ name
                photo = ["".join(line) for line in zip(*photo[::-1])]      #@ forms
            places[name] = places.get(name, 0) + 1   #@ count
    return [len(places), max(places.values())]       #@ end
`,
        js: `
function turned(photo) {
  const lines = [];
  for (let c = 0; c < photo[0].length; c++) {
    let line = '';
    for (let r = photo.length - 1; r >= 0; r--) line += photo[r][c];
    lines.push(line);
  }
  return lines;
}

function photoGroups(land, tall, wide) {
  const places = new Map();
  for (let r = 0; r + tall <= land.length; r++) {
    for (let c = 0; c + wide <= land[0].length; c++) {
      let photo = land.slice(r, r + tall).map((row) => row.slice(c, c + wide));    //@ cut
      let name = null;
      for (let side = 0; side < 8; side++) {         //@ forms
        if (side === 4) {                            //@ forms
          photo = photo.map((row) => [...row].reverse().join(''));         //@ forms
        }
        if (side % 2 === 0 || tall === wide) {
          const form = photo.join('/');              //@ name
          if (name === null || form < name) name = form;           //@ name
        }
        photo = turned(photo);                       //@ forms
      }
      places.set(name, (places.get(name) ?? 0) + 1); //@ count
    }
  }
  return [places.size, Math.max(...places.values())];              //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static String[] turned(String[] photo) {
    String[] lines = new String[photo[0].length()];
    for (int c = 0; c < lines.length; c++) {
      StringBuilder line = new StringBuilder();
      for (int r = photo.length - 1; r >= 0; r--) line.append(photo[r].charAt(c));
      lines[c] = line.toString();
    }
    return lines;
  }

  static int[] photoGroups(String[] land, int tall, int wide) {
    Map<String, Integer> places = new HashMap<>();
    for (int r = 0; r + tall <= land.length; r++) {
      for (int c = 0; c + wide <= land[0].length(); c++) {
        String[] photo = new String[tall];           //@ cut
        for (int i = 0; i < tall; i++) photo[i] = land[r + i].substring(c, c + wide);  //@ cut
        String name = null;
        for (int side = 0; side < 8; side++) {       //@ forms
          if (side == 4) {                           //@ forms
            for (int i = 0; i < tall; i++) {         //@ forms
              photo[i] = new StringBuilder(photo[i]).reverse().toString();     //@ forms
            }
          }
          if (side % 2 == 0 || tall == wide) {
            String form = String.join("/", photo);   //@ name
            if (name == null || form.compareTo(name) < 0) name = form;     //@ name
          }
          photo = turned(photo);                     //@ forms
        }
        places.merge(name, 1, Integer::sum);         //@ count
      }
    }
    return new int[] {places.size(), Collections.max(places.values())};    //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <unordered_map>
#include <vector>
using namespace std;

vector<string> turned(const vector<string>& photo) {
  vector<string> lines(photo[0].size());
  for (size_t c = 0; c < lines.size(); c++) {
    for (int r = photo.size() - 1; r >= 0; r--) lines[c] += photo[r][c];
  }
  return lines;
}

vector<int> photoGroups(const vector<string>& land, int tall, int wide) {
  unordered_map<string, int> places;
  int most = 0, rows = land.size(), cols = land[0].size();
  for (int r = 0; r + tall <= rows; r++) {
    for (int c = 0; c + wide <= cols; c++) {
      vector<string> photo;                          //@ cut
      for (int i = 0; i < tall; i++) photo.push_back(land[r + i].substr(c, wide));     //@ cut
      string name;
      for (int side = 0; side < 8; side++) {         //@ forms
        if (side == 4) {                             //@ forms
          for (string& row : photo) reverse(row.begin(), row.end());       //@ forms
        }
        if (side % 2 == 0 || tall == wide) {
          string form;                               //@ name
          for (const string& row : photo) form += row + '/';       //@ name
          if (name.empty() || form < name) name = form;            //@ name
        }
        photo = turned(photo);                       //@ forms
      }
      most = max(most, ++places[name]);              //@ count
    }
  }
  return {(int)places.size(), most};                 //@ end
}
`,
      },
    },
    {
      id: 'turn-the-land-instead',
      name: 'Turn the land, and let fingerprints slide over it',
      time: 'O(r · c)', space: 'O(r · c)', growth: false,
      cost: 'For each of the eight sides the land is walked once along the rows and once down the columns, with a few sums for every square. The size of the photos does not matter. For the largest land that makes a few million steps.',
      idea: [
        'Give each photo a number that stands for its content, a fingerprint. Along a row it slides: multiply by a base, add the new letter, and take off the one that leaves. Then the same down the columns, with another base, over the numbers of the rows.',
        'To get the other forms, turn the whole land by a quarter and slide over it again. All photos are turned at once. Turn the table with the names as well, and each photo finds its own entry again. After four turns flip both and go round once more.',
        'The smallest of its fingerprints is the name of a photo. If a photo is not square, the sides after a quarter turn are left out.',
      ],
      right: 'Turning the land turns every photo in it, so after eight sides each photo has met all its forms. Two photos that are the same have the same set of fingerprints and so the same smallest one. Two different ones get the same number only by chance, and with about 60 bits for 122,500 photos that will not happen in practice.',
      use: 'When all pieces of one size in a large plan have to be compared, and it does not count how they lie. Turning the input instead of the formula helps with many tables.',
      views: { land: { type: 'grid', label: 'land, as it is turned now' }, prints: { type: 'grid', label: 'fingerprints from this side' }, names: { type: 'grid', label: 'names: the smallest so far' } },
      *steps({ land, tall, wide }) {
        const square = tall === wide
        let g = land.map((row) => [...row]), prints = photosOf(land, tall, wide), names = prints
        const small = tall * wide < 5 && !/[j-z]/.test(land.join(''))
        const grid = (rows, tone = {}) => ({ rows, top: range(0, rows[0].length), left: range(0, rows.length), tone })
        const draw = (at, say, vars, tones = {}) => ({ at, say, vars, land: grid(g, tones.land), prints: grid(prints ? prints.map((row) => row.map(digits)) : names.map((row) => row.map(() => '')), tones.prints), names: grid(names.map((row) => row.map(digits)), tones.names) })
        yield draw(['across', 'down', 'first'], small ? 'Each photo gets a fingerprint. To keep them short here, a is 1, b is 2 and so on, read row by row. The code takes large bases.' : 'Each photo gets a fingerprint, first along the rows and then down the columns. The numbers here are small ones, the code takes large ones.', {}, { land: { now: block(0, 0, tall, wide) }, prints: { now: [[0, 0]] }, names: { now: [[0, 0]] } })
        for (let side = 1; side < 8; side++) {
          g = turned(g)
          names = turned(names)
          if (side === 4) { g = flipped(g); names = flipped(names) }
          const how = side === 4 ? 'After a fourth turn the land lies as it did in the beginning. Now flip it over, and the names with it.' : side === 1 ? 'Turn the land by a quarter, and the names with it, so that each stays with its photo.' : 'Turn both by another quarter.'
          const marks = ['turn', ...(side === 4 ? ['flip'] : [])]
          if (!square && side % 2) { prints = null; yield draw(marks, `${how} The photos have another shape now, so this side does not count.`, { side }); continue }
          prints = photosOf(g, tall, wide)
          const less = prints.flatMap((row, r) => row.flatMap((x, c) => (x < names[r][c] ? [[r, c]] : [])))
          names = names.map((row, r) => row.map((x, c) => (prints[r][c] < x ? prints[r][c] : x)))
          yield draw([...marks, 'across', 'down', 'smaller'], `${how} ${less.length ? `${some(less.length, 'photo')} ${less.length === 1 ? 'gets' : 'get'} a smaller name from here.` : 'No photo gets a smaller name from here.'}`, { side }, { prints: { good: less }, names: { good: less } })
        }
        const count = countOf(names), most = Math.max(...count.values()), first = [...count.keys()].find((x) => count.get(x) === most)
        yield draw(['count', 'end'], `${some(count.size, 'different name')} ${count.size === 1 ? 'is' : 'are'} left. The most frequent one is ${digits(first)}, and it has ${some(most, 'place')}. That is the answer.`, {}, { names: { good: names.flatMap((row, r) => row.flatMap((x, c) => (x === first ? [[r, c]] : []))) } })
        return [count.size, most]
      },
      code: {
        python: `
from collections import Counter
from random import randrange

MOD = (1 << 61) - 1
ACROSS, DOWN = randrange(1000, 1 << 30), randrange(1000, 1 << 30)

def fingerprints(land, tall, wide):
    lost, strips = pow(ACROSS, wide, MOD), []
    for row in land:                                 #@ across
        value, line = 0, []                          #@ across
        for new, old in zip(row, [0] * wide + row):  #@ across
            value = (value * ACROSS + new - old * lost) % MOD      #@ across
            line.append(value)                       #@ across
        strips.append(line[wide - 1:])               #@ across
    lost, now, table = pow(DOWN, tall, MOD), [0] * len(strips[0]), []
    for new, old in zip(strips, [now] * tall + strips):            #@ down
        now = [(v * DOWN + x - y * lost) % MOD for v, x, y in zip(now, new, old)]      #@ down
        table.append(now)                            #@ down
    return table[tall - 1:]                          #@ down

def turned(table):
    return [list(line) for line in zip(*table[::-1])]

def photo_groups(land, tall, wide):
    land = [[ord(x) for x in row] for row in land]
    names = fingerprints(land, tall, wide)           #@ first
    for side in range(1, 8):
        land, names = turned(land), turned(names)    #@ turn
        if side == 4:
            land = [row[::-1] for row in land]       #@ flip
            names = [row[::-1] for row in names]     #@ flip
        if side % 2 == 0 or tall == wide:
            prints = fingerprints(land, tall, wide)  #@ smaller
            names = [list(map(min, a, b)) for a, b in zip(names, prints)]  #@ smaller
    places = Counter(name for row in names for name in row)        #@ count
    return [len(places), max(places.values())]       #@ end
`,
        js: `
const MOD = 67108859;                                // products stay below 2^53

function power(base, times) {
  let value = 1;
  while (times-- > 0) value = (value * base) % MOD;
  return value;
}

function onePrint(land, tall, wide, across, down) {
  let lost = power(across, wide);
  const strips = land.map((row) => {                 //@ across
    let value = 0;                                   //@ across
    const line = row.map((x, c) => {                 //@ across
      value = value * across + x - (c < wide ? 0 : row[c - wide] * lost);  //@ across
      value = ((value % MOD) + MOD) % MOD;           //@ across
      return value;                                  //@ across
    });
    return line.slice(wide - 1);                     //@ across
  });
  lost = power(down, tall);
  let now = strips[0].map(() => 0);
  const table = strips.map((strip, r) => {           //@ down
    now = now.map((v, c) => {                        //@ down
      const value = v * down + strip[c] - (r < tall ? 0 : strips[r - tall][c] * lost);   //@ down
      return ((value % MOD) + MOD) % MOD;            //@ down
    });
    return now;                                      //@ down
  });
  return table.slice(tall - 1);                      //@ down
}

const turned = (table) => table[0].map((_, c) => table.map((row) => row[c]).reverse());
const flipped = (table) => table.map((row) => [...row].reverse());

function photoGroups(land, tall, wide) {
  const base = () => 1000 + Math.floor(Math.random() * (MOD - 1000));
  const [a, b, c, d] = [base(), base(), base(), base()];
  const fingerprints = () => {                       // 26 bits are too few, so join two
    const high = onePrint(land, tall, wide, a, b), low = onePrint(land, tall, wide, c, d);
    return high.map((row, i) => row.map((x, k) => x * MOD + low[i][k]));
  };
  land = land.map((row) => [...row].map((x) => x.charCodeAt(0)));
  let names = fingerprints();                        //@ first
  for (let side = 1; side < 8; side++) {
    land = turned(land);                             //@ turn
    names = turned(names);                           //@ turn
    if (side === 4) {
      land = flipped(land);                          //@ flip
      names = flipped(names);                        //@ flip
    }
    if (side % 2 === 0 || tall === wide) {
      const prints = fingerprints();                 //@ smaller
      names = names.map((row, i) => row.map((x, k) => Math.min(x, prints[i][k])));     //@ smaller
    }
  }
  const places = new Map();                          //@ count
  let most = 0;                                      //@ count
  for (const name of names.flat()) {                 //@ count
    places.set(name, (places.get(name) ?? 0) + 1);   //@ count
    most = Math.max(most, places.get(name));         //@ count
  }
  return [places.size, most];                        //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static final long MOD = (1L << 61) - 1;

  static long times(long a, long b) {
    long high = Math.multiplyHigh(a, b), low = a * b;
    return ((low & MOD) + (low >>> 61 | high << 3)) % MOD;
  }

  static long power(long base, int times) {
    long value = 1;
    while (times-- > 0) value = times(value, base);
    return value;
  }

  static long[][] fingerprints(long[][] land, int tall, int wide, long across, long down) {
    int rows = land.length, cols = land[0].length;
    long[][] strips = new long[rows][cols - wide + 1], table = new long[rows - tall + 1][];
    long lost = power(across, wide);
    for (int r = 0; r < rows; r++) {                 //@ across
      long value = 0;                                //@ across
      for (int c = 0; c < cols; c++) {               //@ across
        value = (times(value, across) + land[r][c]) % MOD;         //@ across
        if (c >= wide) value = (value + MOD - times(land[r][c - wide], lost)) % MOD;   //@ across
        if (c >= wide - 1) strips[r][c - wide + 1] = value;        //@ across
      }
    }
    lost = power(down, tall);
    long[] now = new long[cols - wide + 1];
    for (int r = 0; r < rows; r++) {                 //@ down
      for (int c = 0; c < now.length; c++) {         //@ down
        now[c] = (times(now[c], down) + strips[r][c]) % MOD;       //@ down
        if (r < tall) continue;                      //@ down
        now[c] = (now[c] + MOD - times(strips[r - tall][c], lost)) % MOD;  //@ down
      }
      if (r >= tall - 1) table[r - tall + 1] = now.clone();        //@ down
    }
    return table;                                    //@ down
  }

  static long[][] turned(long[][] table) {
    long[][] lines = new long[table[0].length][table.length];
    for (int r = 0; r < table.length; r++) {
      for (int c = 0; c < lines.length; c++) lines[c][table.length - 1 - r] = table[r][c];
    }
    return lines;
  }

  static long[][] flipped(long[][] table) {
    int cols = table[0].length;
    long[][] lines = new long[table.length][cols];
    for (int r = 0; r < lines.length; r++) {
      for (int c = 0; c < cols; c++) lines[r][c] = table[r][cols - 1 - c];
    }
    return lines;
  }

  static int[] photoGroups(String[] land, int tall, int wide) {
    SplittableRandom random = new SplittableRandom();
    long across = random.nextLong(1000, MOD), down = random.nextLong(1000, MOD);
    long[][] now = new long[land.length][];
    for (int r = 0; r < now.length; r++) now[r] = land[r].chars().asLongStream().toArray();
    long[][] names = fingerprints(now, tall, wide, across, down);          //@ first
    for (int side = 1; side < 8; side++) {
      now = turned(now);                             //@ turn
      names = turned(names);                         //@ turn
      if (side == 4) {
        now = flipped(now);                          //@ flip
        names = flipped(names);                      //@ flip
      }
      if (side % 2 == 0 || tall == wide) {
        long[][] prints = fingerprints(now, tall, wide, across, down);     //@ smaller
        for (int r = 0; r < names.length; r++) {     //@ smaller
          for (int c = 0; c < names[0].length; c++) {              //@ smaller
            names[r][c] = Math.min(names[r][c], prints[r][c]);     //@ smaller
          }
        }
      }
    }
    Map<Long, Integer> places = new HashMap<>();     //@ count
    for (long[] row : names) {                       //@ count
      for (long name : row) places.merge(name, 1, Integer::sum);   //@ count
    }
    return new int[] {places.size(), Collections.max(places.values())};    //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <random>
#include <string>
#include <unordered_map>
#include <vector>
using namespace std;

typedef vector<vector<long long>> Table;
const long long MOD = (1LL << 61) - 1;
long long times(long long a, long long b) { return (__int128)a * b % MOD; }

long long power(long long base, int many) {
  long long value = 1;
  while (many-- > 0) value = times(value, base);
  return value;
}

Table fingerprints(const Table& land, int tall, int wide,
                   long long across, long long down) {
  int rows = land.size(), cols = land[0].size();
  Table strips(rows, vector<long long>(cols - wide + 1)), table;
  long long lost = power(across, wide);
  for (int r = 0; r < rows; r++) {                   //@ across
    long long value = 0;                             //@ across
    for (int c = 0; c < cols; c++) {                 //@ across
      value = (times(value, across) + land[r][c]) % MOD;           //@ across
      if (c >= wide) value = (value + MOD - times(land[r][c - wide], lost)) % MOD;     //@ across
      if (c >= wide - 1) strips[r][c - wide + 1] = value;          //@ across
    }
  }
  lost = power(down, tall);
  vector<long long> now(cols - wide + 1);
  for (int r = 0; r < rows; r++) {                   //@ down
    for (size_t c = 0; c < now.size(); c++) {        //@ down
      now[c] = (times(now[c], down) + strips[r][c]) % MOD;         //@ down
      if (r >= tall) now[c] = (now[c] + MOD - times(strips[r - tall][c], lost)) % MOD; //@ down
    }
    if (r >= tall - 1) table.push_back(now);         //@ down
  }
  return table;                                      //@ down
}

Table turned(const Table& table) {
  Table lines(table[0].size(), vector<long long>(table.size()));
  for (size_t r = 0; r < table.size(); r++) {
    for (size_t c = 0; c < lines.size(); c++) lines[c][table.size() - 1 - r] = table[r][c];
  }
  return lines;
}

void flip(Table& table) {
  for (auto& row : table) reverse(row.begin(), row.end());
}

vector<int> photoGroups(const vector<string>& land, int tall, int wide) {
  random_device seed;
  mt19937_64 random(seed());
  long long across = 1000 + random() % (MOD - 1000), down = 1000 + random() % (MOD - 1000);
  Table now;
  for (const string& row : land) now.emplace_back(row.begin(), row.end());
  Table names = fingerprints(now, tall, wide, across, down);       //@ first
  for (int side = 1; side < 8; side++) {
    now = turned(now);                               //@ turn
    names = turned(names);                           //@ turn
    if (side == 4) {
      flip(now);                                     //@ flip
      flip(names);                                   //@ flip
    }
    if (side % 2 == 0 || tall == wide) {
      Table prints = fingerprints(now, tall, wide, across, down);  //@ smaller
      for (size_t r = 0; r < names.size(); r++) {    //@ smaller
        for (size_t c = 0; c < names[0].size(); c++) {             //@ smaller
          names[r][c] = min(names[r][c], prints[r][c]);            //@ smaller
        }
      }
    }
  }
  unordered_map<long long, int> places;              //@ count
  int most = 0;                                      //@ count
  for (auto& row : names) {                          //@ count
    for (long long name : row) most = max(most, ++places[name]);   //@ count
  }
  return {(int)places.size(), most};                 //@ end
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Turns but does not flip', js: quick({ sides: 4 }) },
    { name: 'Turns only by half', js: quick({ use: 'side % 2 === 0' }) },
    { name: 'Compares only the letters', js: quick({ bases: '[[1, 1], [1, 1]]', value: '(x.charCodeAt(0) ** 4) % 9999991' }) },
    { name: 'One multiplier for both directions', js: quick({ bases: '[[48271, 48271], [69621, 69621]]' }) },
    { name: 'Adds the forms up', js: quick({ keep: '((Math.floor(v / MOD) + Math.floor(p[r][c] / MOD)) % MOD) * MOD + (((v % MOD) + (p[r][c] % MOD)) % MOD)' }) },
    { name: 'Divides by eight', js: quick({ kinds: 'Math.ceil(plain.size / (tall === wide ? 8 : 4))' }) },
  ],
  mistakes: [
    { title: 'Four forms instead of eight', text: 'Turning alone gives four forms. A photo whose left and right side differ never lies on its mirror image that way. So after four turns flip it and turn it four more times.', wrong: 'Turns but does not flip', shows: { land: ['aaaa', 'cbbc'], tall: 2, wide: 2 } },
    { title: 'No quarter turns', text: 'For photos that are not square a quarter turn makes no sense. For square ones it does, and two of the four sides are missing without it.', wrong: 'Turns only by half', shows: { land: ['abaa', 'abbb'], tall: 2, wide: 2 } },
    { title: 'The same base twice', text: 'With one base for rows and columns a square counts by its row plus its column. Letters may then change places along a slanted line, and the number stays the same.', wrong: 'One multiplier for both directions', shows: { land: ['caccbc', 'bbbaba', 'eadebd'], tall: 3, wide: 3 } },
    { title: 'Adding instead of choosing', text: 'The sum of all forms does not depend on the order either, and looks like a good name. But in the sum each letter stands on all squares it can be turned to, and what its neighbours were is lost.', wrong: 'Adds the forms up', shows: { land: ['abxab', 'cdxdc'], tall: 2, wide: 2 } },
    { title: 'Not every photo has eight forms', text: 'Counting the different photos as they are and dividing by eight goes wrong in two ways. Some look the same from several sides, and of others not all forms are there.', wrong: 'Divides by eight', shows: { land: ['abcd'], tall: 1, wide: 1 } },
  ],
  questions: [
    { q: 'Why does the order of turning and flipping not matter?', a: 'However you mix them, you end in one of the same eight forms. Four turns, a flip and four more turns go through each of them once.' },
    { q: 'How sure is the answer?', a: 'With about 60 bits two given photos get the same number with a chance of far less than one in a trillion, even for large photos. Choose the bases by chance, so that nobody can build a land that fools them.' },
    { q: 'Can it be done without chance?', a: 'Yes. Give every strip of a row a number by sorting, so that equal strips get equal numbers, and then do the same with the columns of these numbers. That is exact and takes a little more time and code.' },
    { q: 'What if the colours may be exchanged too?', a: 'Then write for each square how far away the same letter stood last, or 0 if it is new. But this depends on the direction in which you read, so it has to be worked out for each of the eight sides.' },
    { q: 'What changes if photos of all sizes count?', a: 'Each size needs a walk of its own, so 350 sizes of squares make 350 times the work. If only the largest repeated photo is asked for, you can halve the range of sizes.' },
  ],
  related: ['largest-picture-that-occurs-twice', 'turn-a-grid-by-a-quarter', 'group-words-with-the-same-letters', 'largest-square-with-both-halves-alike'],
}
