const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const tilesOf = (n) => `${n} ${n === 1 ? 'tile' : 'tiles'}`
const lights = (n) => `${n} light ${n === 1 ? 'tile' : 'tiles'}`

export default {
  rank: 4003,
  title: 'Fewest tiles to paint for a dark stripe',
  also: ['minimum recolors to get k consecutive black blocks', 'fewest changes for k equal neighbours'],
  level: 'easy',
  parts: { 'sliding-window': 'fixed-size' },
  tags: ['sliding window', 'counting', 'prefix sums'],
  topics: ['arrays'],
  about: 'A row has dark and light tiles. Find the fewest light ones to paint until k dark tiles lie side by side.',

  task: [
    'A wall has one row of `tiles`, written as a text: `D` is a dark tile, `L` a light one. Somewhere in it you want a dark stripe of at least `k` tiles without a gap.',
    'You may paint light tiles dark, as many as you like. Return the fewest tiles that have to be painted. If such a stripe is there already, the answer is 0.',
  ],
  call: {
    name: 'fewestPaints',
    takes: {
      tiles: { type: 'string', label: 'Tiles, D or L', letters: 'DL', lettersSay: 'only the letters D and L', least: 1, upTo: 200000, most: 12 },
      k: { type: 'int', label: 'Length of the stripe k', min: 1, max: 200000, most: 12 },
    },
    gives: 'int',
    valid: ({ tiles, k }) => (k > tiles.length ? `Length of the stripe k: the row has only ${tilesOf(tiles.length)}, so k can be ${tiles.length} at most.` : undefined),
  },
  examples: [
    { in: { tiles: 'LDLLDDLDDL', k: 5 }, out: 1, why: 'Counted from 0, the tiles 4 to 8 are DDLDD. Paint the light one in the middle, and five dark tiles lie side by side.' },
    { in: { tiles: 'LDDD', k: 4 }, out: 1, why: 'The whole row has to be dark, and only its first tile is light.' },
    { in: { tiles: 'DLDDDL', k: 3 }, out: 0, why: 'Three dark tiles lie side by side already.' },
  ],
  limits: [
    { is: '1 to 200,000 tiles, k from 1 to their number', so: 'Counting the light tiles again for every possible stripe can take 10 billion looks.', met: ({ tiles, k }) => tiles.length === 200000 && k === 100000 },
  ],
  hints: [
    'Choose a place for the stripe first. How many tiles do you have to paint if it goes exactly there?',
    'It is the number of light tiles under the stripe. So look for the place with the fewest of them, and move the stripe along by one tile at a time.',
  ],
  asks: {
    views: { tiles: { type: 'row', label: 'tiles: D is dark, L is light' } },
    *steps({ tiles }) {
      const draw = (say, tone = {}, stripe, cells = tiles) => ({ say, tiles: { cells, tone, span: stripe ? { stripe } : {} } })
      yield draw('A row of ten tiles, five dark and five light. The stripe shall be five tiles long.')
      yield draw('The dark ones are enough in number, but they do not lie side by side.', { bad: [1, 4, 5, 7, 8] })
      yield draw('With the stripe at the far left, three tiles have to be painted.', { now: [0, 2, 3] }, [0, 4])
      yield draw('From tile 4 to tile 8 only one light tile is in the way.', { now: [6] }, [4, 8])
      yield draw('Paint it, and the stripe is there. The answer is 1.', { good: [4, 5, 6, 7, 8] }, [4, 8], 'LDLLDDDDDL')
    },
  },
  hidden: [
    { name: 'One light tile', in: { tiles: 'L', k: 1 }, breaks: 'Beginning the search for the smallest number at 0. Nothing is smaller than that, so it stays 0.', catches: ['Begins the smallest number at 0'] },
    { name: 'No dark tile at all', in: { tiles: 'LLLLL', k: 3 }, breaks: 'Code that looks for dark tiles to build on. There are none, so all three have to be painted.', catches: ['Begins the smallest number at 0', 'Puts the stripe only where a dark tile begins'] },
    { name: 'Two short runs beat a long one', in: { tiles: 'DDDLLLDDLDD', k: 5 }, breaks: 'Going on from the longest dark run. The three on the left need two more, the two pairs on the right only one.', catches: ['Builds on the longest dark run'] },
    { name: 'Dark tiles at both ends', in: { tiles: 'DLLLLD', k: 2 }, breaks: 'Counting how many dark tiles there are in all. Two are enough for the stripe, but they lie far apart.', catches: ['Uses dark tiles from anywhere'] },
    { name: 'The stripe begins on a light tile', in: { tiles: 'LLDDLD', k: 5 }, breaks: 'Trying only stripes that begin on a dark tile. From there the row is too short here.', catches: ['Puts the stripe only where a dark tile begins'] },
    { name: 'The first place is the best', in: { tiles: 'DDLLL', k: 2 }, breaks: 'Comparing only after the stripe has moved once. It was right where it lay at first.', catches: ['Forgets the first place'] },
    { name: 'The last place is the best', in: { tiles: 'LLLDD', k: 2 }, breaks: 'A loop that ends one place too early.', catches: ['Stops before the last place'] },
    { name: 'The whole row', in: { tiles: 'DLDL', k: 4 }, breaks: 'A loop that does not run at all when there is only one place for the stripe.', catches: ['Stops before the last place', 'Forgets the first place'] },
    { name: 'Largest size, twenty in a row', size: 200000, make: (r, n) => ({ tiles: Array.from({ length: n }, () => (r.chance(0.3) ? 'D' : 'L')).join(''), k: Math.min(20, n) }), breaks: 'Any shortcut over dark runs. With tiles by chance the best place mixes several short runs.', catches: ['Builds on the longest dark run', 'Uses dark tiles from anywhere'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Counting 100,000 tiles again for each of the 100,001 places.', catches: ['count-each-place', 'Builds on the longest dark run'] },
    { name: 'Largest size, one light tile in the way', size: 200000, make: (r, n, part = n >> 2) => ({ tiles: `${'L'.repeat(part)}${'D'.repeat(part - 1)}L${'D'.repeat(part)}${'L'.repeat(part)}`, k: 2 * part }), want: () => 1, breaks: 'Taking the longest dark run and painting on from there. That costs 50,000 tiles, and one is enough.', catches: ['count-each-place', 'Builds on the longest dark run'] },
    { name: 'Largest size, everything light', size: 200000, make: (r, n) => ({ tiles: 'L'.repeat(n), k: n }), want: ({ k }) => k, breaks: 'A smallest number that begins at 0 or at some fixed limit. All 200,000 tiles have to be painted.', catches: ['Begins the smallest number at 0'] },
  ],
  random: (r, n = r.int(1, 10)) => ({ tiles: r.word(n, r.pick(['DL', 'DLL', 'DDL'])), k: n > 12 ? n >> 1 : r.int(1, n) }),
  worst: (n) => ({ tiles: Array.from({ length: n }, (_, i) => ((i * i) % 7 < 3 ? 'D' : 'L')).join(''), k: Math.max(1, n >> 1) }),

  approaches: [
    {
      id: 'count-each-place',
      name: 'Count the light tiles at every place',
      time: 'O(n · k)', space: 'O(1)',
      cost: 'The stripe has n − k + 1 places, and at each one k tiles are looked at. For ten tiles and a stripe of five that is 30 looks.',
      idea: 'Lay the stripe on the left end of the row and count the light tiles under it. Move it one tile to the right and count again, until it reaches the right end. Keep the smallest count.',
      right: 'If the stripe is to lie at a certain place, exactly the light tiles under it have to be painted, and no others help. Every stripe of `k` tiles lies at one of these places, and a longer one contains such a stripe, so the smallest count is the fewest.',
      use: 'For short rows, or as a check for the other ways.',
      views: { tiles: { type: 'row', label: 'tiles' } },
      *steps({ tiles, k }) {
        const n = tiles.length
        let fewest = k
        yield { at: 'begin', say: `At worst all ${k} ${k === 1 ? 'tile has' : 'tiles have'} to be painted. Begin with that number.`, vars: { k, fewest }, tiles: { cells: tiles } }
        for (let start = 0; start + k <= n; start++) {
          const under = range(start, start + k), light = under.filter((i) => tiles[i] === 'L'), better = light.length < fewest
          fewest = Math.min(fewest, light.length)
          yield { at: ['count', ...(better ? ['best'] : [])], say: `Stripe from tile ${start}: ${lights(light.length)} under it${better ? '. That is the fewest so far.' : `, no better than ${fewest}.`}`, vars: { k, fewest }, tiles: { cells: tiles, span: { stripe: [start, start + k - 1] }, tone: { now: light, kept: under.filter((i) => tiles[i] === 'D') } } }
        }
        yield { at: 'end', say: `Every place was tried. Painting ${tilesOf(fewest)} is enough.`, vars: { k, fewest }, tiles: { cells: tiles } }
        return fewest
      },
      code: {
        python: `
def fewest_paints(tiles, k):
    fewest = k                                   #@ begin
    for start in range(len(tiles) - k + 1):
        light = 0                                #@ count
        for i in range(start, start + k):        #@ count
            if tiles[i] == "L":                  #@ count
                light += 1                       #@ count
        if light < fewest:
            fewest = light                       #@ best
    return fewest                                #@ end
`,
        js: `
function fewestPaints(tiles, k) {
  let fewest = k;                                    //@ begin
  for (let start = 0; start + k <= tiles.length; start++) {
    let light = 0;                                   //@ count
    for (let i = start; i < start + k; i++) {        //@ count
      if (tiles[i] === 'L') light++;                 //@ count
    }
    if (light < fewest) fewest = light;              //@ best
  }
  return fewest;                                     //@ end
}
`,
        java: `
class Solution {
  static int fewestPaints(String tiles, int k) {
    int fewest = k;                                  //@ begin
    for (int start = 0; start + k <= tiles.length(); start++) {
      int light = 0;                                 //@ count
      for (int i = start; i < start + k; i++) {      //@ count
        if (tiles.charAt(i) == 'L') light++;         //@ count
      }
      if (light < fewest) fewest = light;            //@ best
    }
    return fewest;                                   //@ end
  }
}
`,
        cpp: `
#include <string>
using namespace std;

int fewestPaints(const string& tiles, int k) {
  int fewest = k, n = tiles.size();                  //@ begin
  for (int start = 0; start + k <= n; start++) {
    int light = 0;                                   //@ count
    for (int i = start; i < start + k; i++) {        //@ count
      if (tiles[i] == 'L') light++;                  //@ count
    }
    if (light < fewest) fewest = light;              //@ best
  }
  return fewest;                                     //@ end
}
`,
      },
    },
    {
      id: 'count-from-the-left',
      name: 'Count once from the left end',
      time: 'O(n)', space: 'O(n)',
      cost: 'One walk writes down n + 1 counts. After that each place of the stripe is one subtraction.',
      idea: [
        'Write down for every place how many light tiles lie to the left of it. Call this list `before`. It begins with 0, and each light tile raises it by one.',
        'The light tiles under a stripe are then those before its right end, without those before its left end: `before[start + k] − before[start]`.',
      ],
      right: 'Everything to the left of the right end is either under the stripe or to the left of it. So the difference of the two counts is exactly what lies under it, for every place and every length.',
      use: 'When you need the answer for several lengths of the stripe. The list stays the same for all of them.',
      views: { tiles: { type: 'row', label: 'tiles' }, before: { type: 'row', label: 'before: light tiles to the left of this place' } },
      *steps({ tiles, k }) {
        const n = tiles.length, before = [0]
        for (const tile of tiles) before.push(before.at(-1) + (tile === 'L' ? 1 : 0))
        yield { at: 'fill', say: `Walk along the row once and count the light tiles. In front of tile 0 there are none, behind the last one it is ${before[n]}.`, vars: { k }, tiles: { cells: tiles, tone: { now: range(0, n).filter((i) => tiles[i] === 'L') } }, before: { cells: before } }
        let fewest = k
        for (let start = 0; start + k <= n; start++) {
          const light = before[start + k] - before[start], better = light < fewest
          if (better) fewest = light
          yield { at: ['ask', ...(better ? ['best'] : [])], say: `Stripe from tile ${start}: ${before[start + k]} up to its end, ${before[start]} of them before it. ${before[start + k]} − ${before[start]} = ${light}${better ? ', the fewest so far' : ''}.`, vars: { k, fewest }, tiles: { cells: tiles, span: { stripe: [start, start + k - 1] }, tone: { now: range(start, start + k).filter((i) => tiles[i] === 'L') } }, before: { cells: before, tone: { good: [start + k], bad: [start] } } }
        }
        yield { at: 'end', say: `Each place took one subtraction. The fewest is ${fewest}.`, vars: { k, fewest }, tiles: { cells: tiles }, before: { cells: before } }
        return fewest
      },
      code: {
        python: `
def fewest_paints(tiles, k):
    before = [0]                                 #@ fill
    for tile in tiles:                           #@ fill
        before.append(before[-1] + (tile == "L"))  #@ fill
    fewest = k
    for start in range(len(tiles) - k + 1):
        light = before[start + k] - before[start]  #@ ask
        if light < fewest:
            fewest = light                       #@ best
    return fewest                                #@ end
`,
        js: `
function fewestPaints(tiles, k) {
  const before = [0];                                //@ fill
  for (let i = 0; i < tiles.length; i++) {           //@ fill
    before.push(before[i] + (tiles[i] === 'L' ? 1 : 0));  //@ fill
  }
  let fewest = k;
  for (let start = 0; start + k <= tiles.length; start++) {
    const light = before[start + k] - before[start]; //@ ask
    if (light < fewest) fewest = light;              //@ best
  }
  return fewest;                                     //@ end
}
`,
        java: `
class Solution {
  static int fewestPaints(String tiles, int k) {
    int n = tiles.length(), fewest = k;
    int[] before = new int[n + 1];                   //@ fill
    for (int i = 0; i < n; i++) {                    //@ fill
      before[i + 1] = before[i] + (tiles.charAt(i) == 'L' ? 1 : 0);  //@ fill
    }
    for (int start = 0; start + k <= n; start++) {
      int light = before[start + k] - before[start]; //@ ask
      if (light < fewest) fewest = light;            //@ best
    }
    return fewest;                                   //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

int fewestPaints(const string& tiles, int k) {
  int n = tiles.size(), fewest = k;
  vector<int> before(n + 1, 0);                      //@ fill
  for (int i = 0; i < n; i++) {                      //@ fill
    before[i + 1] = before[i] + (tiles[i] == 'L');   //@ fill
  }
  for (int start = 0; start + k <= n; start++) {
    int light = before[start + k] - before[start];   //@ ask
    if (light < fewest) fewest = light;              //@ best
  }
  return fewest;                                     //@ end
}
`,
      },
    },
    {
      id: 'move-the-stripe',
      name: 'Move the stripe and mend the count',
      time: 'O(n)', space: 'O(1)',
      cost: 'Each move looks at two tiles: the one that comes under the stripe and the one that is free again. Three numbers are all that is kept.',
      idea: 'One move to the right uncovers the tile at the left end and covers a new one on the right. All others stay under the stripe. So the count changes only by these two: one more if the new tile is light, one less if the old one was.',
      right: 'The tiles that stay covered count the same before and after the move, and the two that change are both looked at. From the first full stripe on, the count is therefore right at every place, and the smallest is kept.',
      use: 'The usual choice. It reads the row once from left to right, so it also works while the tiles are still coming in, if the last `k` are kept.',
      views: { tiles: { type: 'row', label: 'tiles' }, counts: { type: 'row', label: 'light tiles under the stripe, by its first tile' } },
      *steps({ tiles, k }) {
        const n = tiles.length, counts = Array(n - k + 1).fill(null)
        let light = 0, fewest = k
        yield { at: 'begin', say: 'The stripe comes in from the left, tile by tile. Count the light ones under it.', vars: { k, light, fewest }, tiles: { cells: tiles }, counts: { cells: [...counts] } }
        for (let i = 0; i < n; i++) {
          const first = i - k + 1, full = first >= 0, inLight = tiles[i] === 'L', outLight = i >= k && tiles[i - k] === 'L'
          light += (inLight ? 1 : 0) - (outLight ? 1 : 0)
          if (full) counts[first] = light
          const better = full && light < fewest
          if (better) fewest = light
          const change = i < k ? `Tile ${i} is ${inLight ? 'light' : 'dark'}.` : `Tile ${i} comes under it and is ${inLight ? 'light: plus 1' : 'dark'}. Tile ${i - k} is free again${outLight ? ': minus 1' : ', a dark one'}.`
          yield { at: ['cover', ...(inLight ? ['plus'] : []), ...(i >= k ? ['free'] : []), ...(outLight ? ['minus'] : []), ...(better ? ['best'] : [])], say: `${change} ${full ? `${light} light under the stripe${better ? ', the fewest so far' : ''}.` : `${light} light so far, and the stripe does not lie fully yet.`}`, vars: { k, light, fewest }, tiles: { cells: tiles, span: { stripe: [Math.max(0, first), i] }, tone: { now: range(Math.max(0, first), i + 1).filter((j) => tiles[j] === 'L'), ...(i >= k ? { bad: outLight ? [i - k] : [], gone: range(0, i - k + (outLight ? 0 : 1)) } : {}) } }, counts: { cells: [...counts], tone: better ? { good: [first] } : full ? { pair: [first] } : {} } }
        }
        yield { at: 'end', say: `The stripe has reached the right end. The smallest count was ${fewest}.`, vars: { k, fewest }, tiles: { cells: tiles }, counts: { cells: counts, tone: { good: range(0, counts.length).filter((i) => counts[i] === fewest) } } }
        return fewest
      },
      code: {
        python: `
def fewest_paints(tiles, k):
    light, fewest = 0, k                         #@ begin
    for i, tile in enumerate(tiles):
        if tile == "L":                          #@ cover
            light += 1                           #@ plus
        if i >= k and tiles[i - k] == "L":       #@ free
            light -= 1                           #@ minus
        if i >= k - 1 and light < fewest:
            fewest = light                       #@ best
    return fewest                                #@ end
`,
        js: `
function fewestPaints(tiles, k) {
  let light = 0, fewest = k;                         //@ begin
  for (let i = 0; i < tiles.length; i++) {
    if (tiles[i] === 'L') light++;                   //@ cover plus
    if (i >= k && tiles[i - k] === 'L') light--;     //@ free minus
    if (i >= k - 1 && light < fewest) fewest = light;  //@ best
  }
  return fewest;                                     //@ end
}
`,
        java: `
class Solution {
  static int fewestPaints(String tiles, int k) {
    int light = 0, fewest = k;                       //@ begin
    for (int i = 0; i < tiles.length(); i++) {
      if (tiles.charAt(i) == 'L') light++;           //@ cover plus
      if (i >= k && tiles.charAt(i - k) == 'L') light--;  //@ free minus
      if (i >= k - 1 && light < fewest) fewest = light;   //@ best
    }
    return fewest;                                   //@ end
  }
}
`,
        cpp: `
#include <string>
using namespace std;

int fewestPaints(const string& tiles, int k) {
  int light = 0, fewest = k, n = tiles.size();       //@ begin
  for (int i = 0; i < n; i++) {
    if (tiles[i] == 'L') light++;                    //@ cover plus
    if (i >= k && tiles[i - k] == 'L') light--;      //@ free minus
    if (i >= k - 1 && light < fewest) fewest = light;  //@ best
  }
  return fewest;                                     //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Builds on the longest dark run',
      js: `
function fewestPaints(tiles, k) {
  let run = 0, longest = 0;
  for (const tile of tiles) {
    run = tile === 'D' ? run + 1 : 0;
    longest = Math.max(longest, run);
  }
  return Math.max(0, k - longest);
}
`,
    },
    {
      name: 'Uses dark tiles from anywhere',
      js: `
function fewestPaints(tiles, k) {
  let dark = 0;
  for (const tile of tiles) if (tile === 'D') dark++;
  return Math.max(0, k - dark);
}
`,
    },
    {
      name: 'Begins the smallest number at 0',
      js: `
function fewestPaints(tiles, k) {
  let light = 0, fewest = 0;
  for (let i = 0; i < tiles.length; i++) {
    if (tiles[i] === 'L') light++;
    if (i >= k && tiles[i - k] === 'L') light--;
    if (i >= k - 1) fewest = Math.min(fewest, light);
  }
  return fewest;
}
`,
    },
    {
      name: 'Puts the stripe only where a dark tile begins',
      js: `
function fewestPaints(tiles, k) {
  let fewest = tiles.length;
  for (let start = 0; start + k <= tiles.length; start++) {
    if (tiles[start] === 'L') continue;
    let light = 0;
    for (let i = start; i < start + k; i++) if (tiles[i] === 'L') light++;
    fewest = Math.min(fewest, light);
  }
  return fewest;
}
`,
    },
    {
      name: 'Forgets the first place',
      js: `
function fewestPaints(tiles, k) {
  let light = 0, fewest = k;
  for (let i = 0; i < k; i++) if (tiles[i] === 'L') light++;
  for (let i = k; i < tiles.length; i++) {
    if (tiles[i] === 'L') light++;
    if (tiles[i - k] === 'L') light--;
    fewest = Math.min(fewest, light);
  }
  return fewest;
}
`,
    },
    {
      name: 'Stops before the last place',
      js: `
function fewestPaints(tiles, k) {
  let fewest = k;
  for (let start = 0; start < tiles.length - k; start++) {
    let light = 0;
    for (let i = start; i < start + k; i++) if (tiles[i] === 'L') light++;
    fewest = Math.min(fewest, light);
  }
  return fewest;
}
`,
    },
  ],
  mistakes: [
    { title: 'Going on from the longest dark run', text: 'The longest run looks like a good start, but the tiles beside it may all be light. In DDDLLLDDLDD the run of three needs two more tiles, while the two pairs on the right are joined by painting one.', wrong: 'Builds on the longest dark run', shows: { tiles: 'DDDLLLDDLDD', k: 5 } },
    { title: 'Beginning the smallest number at 0', text: 'A search for the smallest value needs a start that is not too small. Here `k` is right, because no place can have more than `k` light tiles.', wrong: 'Begins the smallest number at 0', shows: { tiles: 'LLLLL', k: 3 } },
    { title: 'Only stripes that begin on a dark tile', text: 'It seems a waste to begin with a light tile. But near the right end the row may be too short for a later start, as in LLDDLD with a stripe of five.', wrong: 'Puts the stripe only where a dark tile begins', shows: { tiles: 'LLDDLD', k: 5 } },
    { title: 'Checking whether the count is 0 too late', text: 'If the first `k` tiles are counted in a loop of their own, compare before the stripe moves. In DDLLL with k = 2 the stripe is there from the start.', wrong: 'Forgets the first place', shows: { tiles: 'DDLLL', k: 2 } },
  ],
  questions: [
    { q: 'The stripe may be longer than k. Why are only places of length k looked at?', a: 'A longer stripe contains one of length k, and painting for the shorter one never costs more. So the fewest is always found at exactly k tiles.' },
    { q: 'How do I find out which tiles to paint?', a: 'Remember where the stripe began when the smallest count was found. Then go over its k tiles once more and note the light ones.' },
    { q: 'And if the number of tiles I may paint is given, and the longest stripe is asked for?', a: 'Then the window has no fixed width. It grows on the right and shrinks on the left whenever it holds more light tiles than you may paint.' },
  ],
  related: ['longest-run-of-ones-with-k-flips', 'fewest-flips-of-k-neighbours', 'bring-all-ones-together-in-a-ring', 'largest-sum-of-k-neighbours'],
}
