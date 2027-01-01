const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const LEFT = ['upper', 'lower']
const swaps = (n) => (n === 1 ? '1 swap' : `${n} swaps`)
const places = (list) => `${list.length === 1 ? 'place' : 'places'} ${list.length < 2 ? list.join() : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`} (counted from 0)`
const column = (i) => [[0, i], [1, i]]
// Can the pair at place i follow the one before it as both stand, and crosswise?
const linkOf = ({ upper, lower }, i) => [upper[i - 1] < upper[i] && lower[i - 1] < lower[i], upper[i - 1] < lower[i] && lower[i - 1] < upper[i]]
const swappedAt = ({ upper, lower }, turned) => [upper.map((x, i) => (turned.includes(i) ? lower[i] : x)), lower.map((x, i) => (turned.includes(i) ? upper[i] : x))]

export default {
  rank: 19011,
  title: 'Swap between two rows so both rise',
  also: ['minimum swaps to make sequences increasing', 'two increasing sequences by swapping at the same index'],
  level: 'medium',
  sections: ['greedy'],
  parts: { 'dp-sequences': 'increasing-subsequences' },
  tags: ['dynamic programming', 'greedy'],
  topics: [],
  about: 'Two rows of cards hang one above the other, and a pair may change places. Find the fewest swaps after which both rows rise.',

  task: [
    'Cards with numbers hang on a wall in two rows of the same length, `upper` and `lower`. At each place one card hangs above the other.',
    'A swap exchanges the two cards at one place. The cards never move to the left or right.',
    'Return the fewest swaps after which both rows rise strictly from left to right, each card larger than the one before it in its row. The input is always one in which this is possible.',
  ],
  call: {
    name: 'fewestSwaps',
    takes: {
      upper: { type: 'int[]', label: 'Upper row', min: 0, max: 1000000000, least: 1, upTo: 200000, most: 8 },
      lower: { type: 'int[]', label: 'Lower row', min: 0, max: 1000000000, least: 1, upTo: 200000, most: 8 },
    },
    gives: 'int',
    valid(input) {
      if (input.upper.length !== input.lower.length) return 'Both rows need the same number of cards.'
      for (let i = 1; i < input.upper.length; i++) if (!linkOf(input, i).includes(true)) return `No swaps can make both rows rise from place ${i - 1} to place ${i}, counted from 0.`
      return undefined
    },
  },
  examples: [
    { in: { upper: [2, 7, 6, 10, 16, 20, 21], lower: [4, 3, 9, 13, 11, 13, 15] }, out: 2, why: 'Counted from 0, swap at places 1 and 3. Then the rows are 2, 3, 6, 13, 16, 20, 21 and 4, 7, 9, 10, 11, 13, 15. Going from left to right and swapping wherever a row falls takes 4 swaps.' },
    { in: { upper: [5, 2, 3, 4], lower: [1, 6, 7, 8] }, out: 1, why: 'Only the first pair is the wrong way round. Swapping the three others would do as well, but takes three swaps.' },
    { in: { upper: [3, 3], lower: [1, 5] }, out: 1, why: 'A 3 after a 3 does not rise. After one swap the rows are 3, 5 and 1, 3.' },
  ],
  limits: [
    { is: '1 to 200,000 places', so: 'Each place can be swapped or not. For 200,000 places the number of ways to do that has 60,206 digits.' },
    { is: 'Cards from 0 to 1,000,000,000', so: 'They are only compared, so their size does not matter.' },
  ],
  hints: [
    'Look at two neighbouring places. Is there a case in which they have to be treated alike? One in which exactly one of them must be swapped? And one in which it does not matter?',
    'Whether place 5 is swapped depends only on place 4. So two numbers for each place are enough: the fewest swaps if this pair stays, and if it is swapped.',
    'Where it does not matter, everything before is settled for good. What is left between two such places can only be done in two ways.',
  ],
  asks: {
    views: { cards: { type: 'grid', label: 'the two rows of cards' } },
    *steps({ upper, lower }) {
      const draw = (say, tone = {}, turned = []) => ({ say, cards: { rows: swappedAt({ upper, lower }, turned), top: range(0, upper.length), left: LEFT, tone } })
      yield draw('Two rows of cards, one above the other. Both should rise from left to right.')
      yield draw('The upper row falls from 7 to 6, the lower one from 4 to 3 and from 13 to 11.', { bad: [[0, 1], [0, 2], [1, 0], [1, 1], [1, 3], [1, 4]] })
      yield draw('A swap exchanges the two cards at one place. Here that puts the 3 above the 7.', { now: column(1) }, [1])
      yield draw('Cards never move sideways. Putting the 7 behind the 6 does not count.', { bad: [[0, 1], [0, 2]] })
      yield draw('With one more swap, of the 10 and the 13, both rows rise. Fewer are not enough, so return 2.', { good: [...column(1), ...column(3)] }, [1, 3])
    },
  },
  hidden: [
    { name: 'One pair', in: { upper: [7], lower: [3] }, breaks: 'Code that wants the larger card in a certain row. A single card rises on its own, so nothing has to be done.' },
    { name: 'The first pair', in: { upper: [9, 2, 3, 4, 5], lower: [1, 10, 11, 12, 13] }, breaks: 'Taking the first pair as settled. Then all four others have to be swapped, and one swap at the start would do.', catches: ['Swaps wherever a row stops rising', 'Never swaps the first pair'] },
    { name: 'The first two pairs', in: { upper: [10, 11, 3, 4, 5, 6], lower: [1, 2, 12, 13, 14, 15] }, breaks: 'Forgetting to count a swap at the first place. Both pairs at the start have to be swapped, and that makes 2.', catches: ['Does not count a swap at the first place', 'Swaps wherever a row stops rising'] },
    { name: 'Equal cards side by side', in: { upper: [4, 4, 9], lower: [2, 8, 8] }, breaks: 'Comparing with “not smaller”. 4 after 4 and 8 after 8 would pass as rising, and nothing would be swapped.', catches: ['Lets equal neighbours pass'] },
    { name: 'Equal cards crosswise', in: { upper: [10, 11, 3, 12], lower: [1, 2, 12, 14] }, breaks: 'Letting the 12 below at the third place and the 12 above at the fourth pass crosswise. Then these two seem free of each other, and 1 swap seems enough.', catches: ['Lets equal neighbours pass'] },
    { name: 'A joint where both ways are open', in: { upper: [2, 6, 5, 8], lower: [0, 3, 7, 9] }, breaks: 'Trying the crossed way only if the straight one fails. At the second place both are open, so a swap there costs 1. Without the crossed way it seems to cost 2.', catches: ['Tries the crossed way only when it has to'] },
    { name: 'Two parts, two different choices', in: { upper: [1, 7, 3, 21, 12, 13, 14], lower: [6, 2, 8, 11, 22, 23, 24] }, breaks: 'One choice for the whole list: either these places or all others. The first three pairs need a swap in their middle, the last four one at their start.', catches: ['Chooses once for the whole list'] },
    { name: 'Nothing to do', in: { upper: [1, 2, 3, 4], lower: [11, 12, 13, 1000000000] }, breaks: 'Code that always swaps something, or that expects the two rows to mix.' },
    { name: 'Smallest and largest card', in: { upper: [0, 1000000000], lower: [999999999, 1] }, breaks: 'Not counting a swap at the first place. The two pairs fit only crosswise, so one of them is swapped, and either one costs 1.', catches: ['Does not count a swap at the first place'] },
    { name: 'Largest size, only the first is wrong', size: 200000, make: (r, n) => ({ upper: range(0, n).map((i) => (i ? i : 500000)), lower: range(0, n).map((i) => (i ? 500000 + i : 0)) }), want: () => 1, breaks: 'Repairing each fall where it shows. That swaps 199,999 pairs, although one is enough.', catches: ['every-set', 'Swaps wherever a row stops rising', 'Never swaps the first pair'] },
    { name: 'Largest size, every second pair', size: 200000, make: (r, n) => ({ upper: range(0, n).map((i) => (i % 2 ? 500000 : 0) + i), lower: range(0, n).map((i) => (i % 2 ? 0 : 500000) + i) }), want: ({ upper }) => upper.length >> 1, breaks: 'Trying sets of swaps, smaller ones first. The smallest set that works has 100,000 places.', catches: ['every-set'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'All shortcuts at once: thousands of short parts, each with a choice of its own.', catches: ['every-set', 'Swaps wherever a row stops rising', 'Chooses once for the whole list', 'Tries the crossed way only when it has to'] },
  ],
  random(r, n = r.int(1, 8)) {
    const step = n > 8 ? 4000 : 4, x = [r.int(0, step)], y = [r.int(0, step)]
    for (let i = 1; i < n; i++) {
      const top = r.chance(0.3) ? Math.max(x[i - 1], y[i - 1]) : 0
      x.push(Math.max(top, x[i - 1]) + r.int(1, step))
      y.push(Math.max(top, y[i - 1]) + r.int(1, step))
    }
    const turned = r.list(n, () => r.chance(0.45))
    return { upper: x.map((v, i) => (turned[i] ? y[i] : v)), lower: y.map((v, i) => (turned[i] ? x[i] : v)) }
  },
  worst: (n) => ({ upper: range(0, n).map((i) => 3 * i + (i % 5 ? 0 : 1)), lower: range(0, n).map((i) => 3 * i + 2) }),

  approaches: [
    {
      id: 'every-set',
      name: 'Try every set of swaps',
      time: 'O(2ⁿ · n)', space: 'O(1)',
      cost: 'Swapped or not at each of n places makes 2ⁿ sets, and checking one takes up to n steps. For 20 places that is 20 million steps.',
      idea: [
        'Give each place a bit: 1 for swapped, 0 for left alone. Counting from 0 up to 2ⁿ − 1 then runs through all sets of places.',
        'For each set look whether both rows would rise. Of those that work, keep the smallest number of ones.',
      ],
      right: 'Two swaps at the same place cancel out, so only the set of places counts, not the order. Every set is tried once, so the smallest one that works cannot be missed.',
      use: 'For up to 20 places, and to compare a faster solution with.',
      views: { cards: { type: 'grid', label: 'the two rows of cards' } },
      *steps({ upper, lower }) {
        const n = upper.length, all = 2 ** n
        const draw = (at, say, vars, turned = [], tone = 'good') => ({ at, say, vars, cards: { rows: swappedAt({ upper, lower }, turned), top: range(0, n), left: LEFT, tone: { [tone]: turned.flatMap(column) } } })
        yield draw('plan', `Each of the ${n} ${n === 1 ? 'place' : 'places'} is swapped or not. That makes ${all} sets to try.`, {})
        let best = n, kept = [], since = 0
        for (let plan = 0; plan < all; plan++) {
          const turned = range(0, n).filter((i) => (plan >> i) & 1), [a, b] = swappedAt({ upper, lower }, turned)
          const fall = range(1, n).find((i) => a[i - 1] >= a[i] || b[i - 1] >= b[i]), said = turned.length ? `Swap at ${places(turned)}` : 'No swap at all'
          if (fall !== undefined) {
            if (!plan) yield draw(['plan', 'check'], `${said}: ${a[fall - 1] >= a[fall] ? `the upper row does not rise from ${a[fall - 1]} to ${a[fall]}` : `the lower row does not rise from ${b[fall - 1]} to ${b[fall]}`}. This set is out.`, { plan, best }, turned)
            else since++
          } else if (turned.length < best || !plan) {
            best = turned.length
            kept = turned
            yield draw(['check', 'better'], `${said}: both rows rise, with ${swaps(best)}.${since ? ` The ${since === 1 ? 'set' : `${since} sets`} in between did not work${best < n ? ' or had more swaps' : ''}.` : ''}`, { plan, best }, turned)
            since = 0
          } else since++
        }
        yield draw('end', `All ${all} sets are tried. The smallest one that works has ${swaps(best)}.`, { best }, kept)
        return best
      },
      code: {
        python: `
def fewest_swaps(upper, lower):
    n = len(upper)
    best = n
    for plan in range(2 ** n):                          #@ plan
        rising, count = True, bin(plan).count('1')
        a, b = upper[0], lower[0]
        if plan & 1:
            a, b = b, a
        for i in range(1, n):
            c, d = upper[i], lower[i]
            if plan >> i & 1:
                c, d = d, c
            rising = rising and a < c and b < d         #@ check
            a, b = c, d
        if rising and count < best:
            best = count                                #@ better
    return best                                         #@ end
`,
        js: `
function fewestSwaps(upper, lower) {
  const n = upper.length;
  let best = n;
  for (let plan = 0; plan < 2 ** n; plan++) {           //@ plan
    let rising = true, count = 0, a = -1, b = -1;
    for (let i = 0; i < n; i++) {
      const turned = (plan >> i) & 1;
      const c = turned ? lower[i] : upper[i], d = turned ? upper[i] : lower[i];
      if (a >= c || b >= d) rising = false;             //@ check
      count += turned;
      a = c;
      b = d;
    }
    if (rising && count < best) best = count;           //@ better
  }
  return best;                                          //@ end
}
`,
        java: `
class Solution {
  static int fewestSwaps(int[] upper, int[] lower) {
    int n = upper.length, best = n;
    // From 62 places on there are more sets than could ever be tried.
    long all = n < 62 ? 1L << n : Long.MAX_VALUE;
    for (long plan = 0; plan < all; plan++) {           //@ plan
      boolean rising = true;
      int count = 0, a = -1, b = -1;
      for (int i = 0; i < n; i++) {
        boolean turned = (plan >> i & 1) == 1;
        int c = turned ? lower[i] : upper[i], d = turned ? upper[i] : lower[i];
        if (a >= c || b >= d) rising = false;           //@ check
        if (turned) count++;
        a = c;
        b = d;
      }
      if (rising && count < best) best = count;         //@ better
    }
    return best;                                        //@ end
  }
}
`,
        cpp: `
#include <climits>
#include <vector>
using namespace std;

int fewestSwaps(const vector<int>& upper, const vector<int>& lower) {
  int n = upper.size(), best = n;
  // From 62 places on there are more sets than could ever be tried.
  long long all = n < 62 ? 1LL << n : LLONG_MAX;
  for (long long plan = 0; plan < all; plan++) {        //@ plan
    bool rising = true;
    int count = 0, a = -1, b = -1;
    for (int i = 0; i < n; i++) {
      bool turned = plan >> i & 1;
      int c = turned ? lower[i] : upper[i], d = turned ? upper[i] : lower[i];
      if (a >= c || b >= d) rising = false;             //@ check
      count += turned;
      a = c;
      b = d;
    }
    if (rising && count < best) best = count;           //@ better
  }
  return best;                                          //@ end
}
`,
      },
    },
    {
      id: 'kept-or-swapped',
      name: 'Two numbers: last pair kept or swapped',
      time: 'O(n)', space: 'O(1)',
      cost: 'Four comparisons and two small sums for each place. Only the two numbers of the place before are needed.',
      idea: [
        'Go from left to right and carry two numbers: the fewest swaps if the pair at hand stays as it is, and the fewest if it is swapped.',
        'Compare the next pair with the one before, straight (upper with upper, lower with lower) and crosswise. If only straight works, both pairs are treated alike. If only crosswise works, exactly one of them is swapped.',
        'If both work, the next pair may follow either of them, so it takes the smaller number. A swap of its own always costs one more.',
      ],
      right: 'Two pairs fit together in the same way whether both are swapped or none, so the two comparisons cover all four cases. What comes later sees only the last pair and how it hangs, never the pairs further left. So for each way the last pair can hang, the smallest count so far is all that has to be kept.',
      use: 'The one to write down first. It also works when each swap has a price of its own.',
      views: { cards: { type: 'grid', label: 'the two rows of cards' }, fewest: { type: 'grid', label: 'fewest swaps up to this place' } },
      *steps({ upper, lower }) {
        const n = upper.length, table = [[0], [1]], from = [[0], [0]]
        const cards = (i, arrows = []) => ({ rows: [upper, lower], top: range(0, n), left: LEFT, tone: i < 0 ? {} : { now: column(i), ...(i && { pair: column(i - 1) }) }, arrows })
        const counts = (i, tone) => ({ rows: table.map((row) => range(0, n).map((k) => row[k] ?? '')), top: range(0, n), left: ['kept', 'swapped'], tone, arrows: range(1, i + 1).flatMap((k) => [0, 1].map((s) => [[from[s][k], k - 1], [s, k]])) })
        yield { at: 'begin', say: 'The first pair: keeping it takes no swap, swapping it takes one.', vars: { kept: 0, swapped: 1 }, cards: cards(0), fewest: counts(0, { now: column(0) }) }
        for (let i = 1; i < n; i++) {
          const [straight, crossed] = linkOf({ upper, lower }, i), kept = table[0][i - 1], swapped = table[1][i - 1]
          const at = straight && crossed ? 'both' : straight ? 'straight' : 'crossed'
          from[0][i] = at === 'both' ? (kept <= swapped ? 0 : 1) : at === 'straight' ? 0 : 1
          from[1][i] = at === 'both' ? from[0][i] : 1 - from[0][i]
          table[0][i] = table[from[0][i]][i - 1]
          table[1][i] = table[from[1][i]][i - 1] + 1
          const now = `${upper[i]} over ${lower[i]}`, before = `${upper[i - 1]} over ${lower[i - 1]}`
          const say = { both: `${now}: both are larger than both before them, so either way fits. Go on from the smaller count, ${Math.min(kept, swapped)}.`, straight: `${now} can only follow straight after ${before}. So both are kept or both are swapped.`, crossed: `${now} cannot follow straight after ${before}, only crosswise. So exactly one of the two pairs is swapped.` }[at]
          yield { at: ['look', at], say, vars: { i, kept: table[0][i], swapped: table[1][i] }, cards: cards(i, [...(straight ? [[[0, i - 1], [0, i]], [[1, i - 1], [1, i]]] : []), ...(crossed ? [[[0, i - 1], [1, i]], [[1, i - 1], [0, i]]] : [])]), fewest: counts(i, { now: column(i), kept: column(i - 1) }) }
        }
        const [kept, swapped] = table.map((row) => row[n - 1]), best = Math.min(kept, swapped), way = []
        for (let i = n - 1, s = kept <= swapped ? 0 : 1; i >= 0; i--) { way.unshift([s, i]); s = from[s][i] }
        const turned = way.filter(([s]) => s).map(([, i]) => i)
        yield { at: 'end', say: `The last pair kept: ${kept}. Swapped: ${swapped}. So ${swaps(best)}${turned.length ? `, and the arrows lead back to ${places(turned)}` : ''}.`, vars: { kept, swapped }, cards: { rows: swappedAt({ upper, lower }, turned), top: range(0, n), left: LEFT, tone: { good: turned.flatMap(column) }, arrows: [] }, fewest: counts(n - 1, { good: way }) }
        return best
      },
      code: {
        python: `
def fewest_swaps(upper, lower):
    kept, swapped = 0, 1                                #@ begin
    for i in range(1, len(upper)):
        a, b, c, d = upper[i - 1], lower[i - 1], upper[i], lower[i]
        straight = a < c and b < d                      #@ look
        crossed = a < d and b < c                       #@ look
        if straight and crossed:
            kept = min(kept, swapped)                   #@ both
            swapped = kept + 1                          #@ both
        elif straight:
            swapped += 1                                #@ straight
        else:
            kept, swapped = swapped, kept + 1           #@ crossed
    return min(kept, swapped)                           #@ end
`,
        js: `
function fewestSwaps(upper, lower) {
  let kept = 0, swapped = 1;                            //@ begin
  for (let i = 1; i < upper.length; i++) {
    const a = upper[i - 1], b = lower[i - 1], c = upper[i], d = lower[i];
    const straight = a < c && b < d;                    //@ look
    const crossed = a < d && b < c;                     //@ look
    if (straight && crossed) {
      kept = Math.min(kept, swapped);                   //@ both
      swapped = kept + 1;                               //@ both
    } else if (straight) {
      swapped++;                                        //@ straight
    } else {
      [kept, swapped] = [swapped, kept + 1];            //@ crossed
    }
  }
  return Math.min(kept, swapped);                       //@ end
}
`,
        java: `
class Solution {
  static int fewestSwaps(int[] upper, int[] lower) {
    int kept = 0, swapped = 1;                          //@ begin
    for (int i = 1; i < upper.length; i++) {
      int a = upper[i - 1], b = lower[i - 1], c = upper[i], d = lower[i];
      boolean straight = a < c && b < d;                //@ look
      boolean crossed = a < d && b < c;                 //@ look
      if (straight && crossed) {
        kept = Math.min(kept, swapped);                 //@ both
        swapped = kept + 1;                             //@ both
      } else if (straight) {
        swapped++;                                      //@ straight
      } else {
        int before = kept;
        kept = swapped;                                 //@ crossed
        swapped = before + 1;                           //@ crossed
      }
    }
    return Math.min(kept, swapped);                     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int fewestSwaps(const vector<int>& upper, const vector<int>& lower) {
  int kept = 0, swapped = 1;                            //@ begin
  for (int i = 1; i < (int)upper.size(); i++) {
    int a = upper[i - 1], b = lower[i - 1], c = upper[i], d = lower[i];
    bool straight = a < c && b < d;                     //@ look
    bool crossed = a < d && b < c;                      //@ look
    if (straight && crossed) {
      kept = min(kept, swapped);                        //@ both
      swapped = kept + 1;                               //@ both
    } else if (straight) {
      swapped++;                                        //@ straight
    } else {
      int before = kept;
      kept = swapped;                                   //@ crossed
      swapped = before + 1;                             //@ crossed
    }
  }
  return min(kept, swapped);                            //@ end
}
`,
      },
    },
    {
      id: 'cut-into-blocks',
      name: 'Cut the rows where nothing is forced',
      time: 'O(n)', space: 'O(1)',
      cost: 'One walk with four comparisons for each place. Three counters for the present block are all it remembers.',
      idea: [
        'Between two neighbours there are only three cases. Straight only: treat them alike. Crosswise only: swap exactly one of them. Both: the new pair is larger than both cards before, so it does not matter what happened there. Cut the rows at such a place.',
        'Inside a block every link is forced. Once the first pair of the block is decided, all others follow. So mark each place 0 if it goes along with the first one and 1 if it is treated the other way.',
        'A block then has just two solutions: swap all ones, or swap all zeros. Take the smaller group and add up over the blocks.',
      ],
      right: 'The cuts lie exactly where any two solutions fit together, so the blocks do not influence each other and each can be solved by itself. Within a block no link leaves a choice, so there are two solutions and no third one: the marks as they are, or all turned round. The smaller of two numbers in each block gives the smallest sum.',
      use: 'When you want to see which pairs hang together, or to list all best solutions: a block with two groups of the same size has two of them.',
      views: { cards: { type: 'grid', label: 'the two rows of cards' }, marks: { type: 'row', label: '0: like the first of its block, 1: the other way' } },
      *steps({ upper, lower }) {
        const n = upper.length, states = [0], chosen = []
        let total = 0, start = 0
        const tone = (i, late = {}) => ({ good: chosen, pair: range(start, i + 1).filter((k) => !states[k]), kept: range(start, i + 1).filter((k) => states[k]), gone: range(0, start).filter((k) => !chosen.includes(k)), ...late })
        const both = (t) => Object.fromEntries(Object.entries(t).map(([name, list]) => [name, list.flatMap(column)]))
        const draw = (at, say, i, vars, arrows = [], t = tone(i)) => ({ at, say, vars, cards: { rows: [upper, lower], top: range(0, n), left: LEFT, tone: both(t), arrows }, marks: { cells: range(0, n).map((k) => states[k] ?? ''), tone: t, span: { block: [start, i] } } })
        const close = (end) => {
          const ones = range(start, end).filter((k) => states[k]), zeros = range(start, end).filter((k) => !states[k]), few = ones.length <= zeros.length ? ones : zeros
          return { ones, zeros, few, text: `${zeros.length} ${zeros.length === 1 ? 'place has' : 'places have'} a 0 and ${ones.length} a 1, so this block takes ${swaps(few.length)}` }
        }
        yield draw('begin', 'The first pair begins a block and gets a 0. Whether it is swapped is decided later.', 0, { total })
        for (let i = 1; i < n; i++) {
          const [straight, crossed] = linkOf({ upper, lower }, i), lines = [...(straight ? [[[0, i - 1], [0, i]], [[1, i - 1], [1, i]]] : []), ...(crossed ? [[[0, i - 1], [1, i]], [[1, i - 1], [0, i]]] : [])]
          if (straight && crossed) {
            const { few, text } = close(i)
            total += few.length
            chosen.push(...few)
            start = i
            states[i] = 0
            yield draw(['look', 'close', 'join'], `${upper[i]} and ${lower[i]} both lie above ${upper[i - 1]} and ${lower[i - 1]}. Cut here: ${text}.`, i, { i, total }, lines)
          } else {
            states[i] = crossed ? 1 - states[i - 1] : states[i - 1]
            yield draw(crossed ? ['look', 'turn', 'join'] : ['look', 'join'], crossed ? `${upper[i]} and ${lower[i]} fit only crosswise, so this pair is treated the other way: ${states[i]}.` : `${upper[i]} and ${lower[i]} fit only straight, so this pair goes along with the one before: ${states[i]}.`, i, { i, total }, lines)
          }
        }
        const { few, text } = close(n)
        total += few.length
        chosen.push(...few)
        yield draw('end', `The last block: ${text}. That makes ${total} in all.`, n - 1, { total }, [], { good: chosen, gone: range(0, n).filter((k) => !chosen.includes(k)) })
        const turned = chosen.sort((a, b) => a - b)
        yield { at: 'end', say: turned.length ? `Swap at ${places(turned)}, and both rows rise.` : 'Nothing has to be swapped, both rows rise already.', vars: { total }, cards: { rows: swappedAt({ upper, lower }, turned), top: range(0, n), left: LEFT, tone: { good: turned.flatMap(column) }, arrows: [] }, marks: { cells: states, tone: { good: turned }, span: {} } }
        return total
      },
      code: {
        python: `
def fewest_swaps(upper, lower):
    total = state = ones = 0                            #@ begin
    length = 1                                          #@ begin
    for i in range(1, len(upper)):
        a, b, c, d = upper[i - 1], lower[i - 1], upper[i], lower[i]
        straight = a < c and b < d                      #@ look
        crossed = a < d and b < c                       #@ look
        if straight and crossed:
            total += min(ones, length - ones)           #@ close
            length = ones = state = 0                   #@ close
        elif crossed:
            state = 1 - state                           #@ turn
        length += 1                                     #@ join
        ones += state                                   #@ join
    return total + min(ones, length - ones)             #@ end
`,
        js: `
function fewestSwaps(upper, lower) {
  let total = 0, length = 1, ones = 0, state = 0;       //@ begin
  for (let i = 1; i < upper.length; i++) {
    const a = upper[i - 1], b = lower[i - 1], c = upper[i], d = lower[i];
    const straight = a < c && b < d;                    //@ look
    const crossed = a < d && b < c;                     //@ look
    if (straight && crossed) {
      total += Math.min(ones, length - ones);           //@ close
      length = ones = state = 0;                        //@ close
    } else if (crossed) {
      state = 1 - state;                                //@ turn
    }
    length++;                                           //@ join
    ones += state;                                      //@ join
  }
  return total + Math.min(ones, length - ones);         //@ end
}
`,
        java: `
class Solution {
  static int fewestSwaps(int[] upper, int[] lower) {
    int total = 0, length = 1, ones = 0, state = 0;     //@ begin
    for (int i = 1; i < upper.length; i++) {
      int a = upper[i - 1], b = lower[i - 1], c = upper[i], d = lower[i];
      boolean straight = a < c && b < d;                //@ look
      boolean crossed = a < d && b < c;                 //@ look
      if (straight && crossed) {
        total += Math.min(ones, length - ones);         //@ close
        length = ones = state = 0;                      //@ close
      } else if (crossed) {
        state = 1 - state;                              //@ turn
      }
      length++;                                         //@ join
      ones += state;                                    //@ join
    }
    return total + Math.min(ones, length - ones);       //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int fewestSwaps(const vector<int>& upper, const vector<int>& lower) {
  int total = 0, length = 1, ones = 0, state = 0;       //@ begin
  for (int i = 1; i < (int)upper.size(); i++) {
    int a = upper[i - 1], b = lower[i - 1], c = upper[i], d = lower[i];
    bool straight = a < c && b < d;                     //@ look
    bool crossed = a < d && b < c;                      //@ look
    if (straight && crossed) {
      total += min(ones, length - ones);                //@ close
      length = ones = state = 0;                        //@ close
    } else if (crossed) {
      state = 1 - state;                                //@ turn
    }
    length++;                                           //@ join
    ones += state;                                      //@ join
  }
  return total + min(ones, length - ones);              //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Swaps wherever a row stops rising',
      js: `
function fewestSwaps(upper, lower) {
  const a = [...upper], b = [...lower];
  let count = 0;
  for (let i = 1; i < a.length; i++) {
    if (a[i - 1] >= a[i] || b[i - 1] >= b[i]) {
      [a[i], b[i]] = [b[i], a[i]];
      count++;
    }
  }
  return count;
}
`,
    },
    {
      name: 'Chooses once for the whole list',
      js: `
function fewestSwaps(upper, lower) {
  const a = [...upper], b = [...lower];
  let count = 0;
  for (let i = 1; i < a.length; i++) {
    if (a[i - 1] >= a[i] || b[i - 1] >= b[i]) {
      [a[i], b[i]] = [b[i], a[i]];
      count++;
    }
  }
  return Math.min(count, a.length - count);
}
`,
    },
    {
      name: 'Tries the crossed way only when it has to',
      js: `
function fewestSwaps(upper, lower) {
  let kept = 0, swapped = 1;
  for (let i = 1; i < upper.length; i++) {
    const straight = upper[i - 1] < upper[i] && lower[i - 1] < lower[i];
    if (straight) swapped++;
    else [kept, swapped] = [swapped, kept + 1];
  }
  return Math.min(kept, swapped);
}
`,
    },
    {
      name: 'Does not count a swap at the first place',
      js: `
function fewestSwaps(upper, lower) {
  let kept = 0, swapped = 0;
  for (let i = 1; i < upper.length; i++) {
    const a = upper[i - 1], b = lower[i - 1], c = upper[i], d = lower[i];
    const straight = a < c && b < d, crossed = a < d && b < c;
    if (straight && crossed) {
      kept = Math.min(kept, swapped);
      swapped = kept + 1;
    } else if (straight) swapped++;
    else [kept, swapped] = [swapped, kept + 1];
  }
  return Math.min(kept, swapped);
}
`,
    },
    {
      name: 'Never swaps the first pair',
      js: `
function fewestSwaps(upper, lower) {
  let kept = 0, swapped = Infinity;
  for (let i = 1; i < upper.length; i++) {
    const a = upper[i - 1], b = lower[i - 1], c = upper[i], d = lower[i];
    const straight = a < c && b < d, crossed = a < d && b < c;
    if (straight && crossed) {
      kept = Math.min(kept, swapped);
      swapped = kept + 1;
    } else if (straight) swapped++;
    else [kept, swapped] = [swapped, kept + 1];
  }
  return Math.min(kept, swapped);
}
`,
    },
    {
      name: 'Lets equal neighbours pass',
      js: `
function fewestSwaps(upper, lower) {
  let kept = 0, swapped = 1;
  for (let i = 1; i < upper.length; i++) {
    const a = upper[i - 1], b = lower[i - 1], c = upper[i], d = lower[i];
    const straight = a <= c && b <= d, crossed = a <= d && b <= c;
    if (straight && crossed) {
      kept = Math.min(kept, swapped);
      swapped = kept + 1;
    } else if (straight) swapped++;
    else [kept, swapped] = [swapped, kept + 1];
  }
  return Math.min(kept, swapped);
}
`,
    },
  ],
  mistakes: [
    { title: 'Repairing each fall where it shows', text: 'When a row falls, one of the two pairs has to be swapped, but not always the second one. Here the first pair is the odd one out. Going on from left to right swaps the three others.', wrong: 'Swaps wherever a row stops rising', shows: { upper: [5, 2, 3, 4], lower: [1, 6, 7, 8] } },
    { title: 'Using else between the two cases', text: 'Straight and crosswise can both be allowed at the same place. With `else` the second case is never looked at, and the two counts stay tied to an old decision that no longer matters.', wrong: 'Tries the crossed way only when it has to', shows: { upper: [1, 2, 7, 8], lower: [0, 5, 4, 9] } },
    { title: 'Turning the whole list round', text: 'If a set of swaps works, all other places together work as well, so the smaller of both seems to be the answer. But where both ways are open, each part may choose for itself, and a mixture can need even fewer swaps.', wrong: 'Chooses once for the whole list', shows: { upper: [2, 7, 6, 10, 16, 20, 21], lower: [4, 3, 9, 13, 11, 13, 15] } },
    { title: 'Letting equal cards pass', text: 'Both rows have to rise strictly. Two equal cards next to each other in one row are not allowed, so compare with `<`, not with `<=`.', wrong: 'Lets equal neighbours pass', shows: { upper: [3, 3], lower: [1, 5] } },
  ],
  questions: [
    { q: 'Why are two comparisons enough for four cases?', a: 'Keep both pairs or swap both: then the upper card follows the upper one and the lower card the lower one. Swap just one of them, and they follow crosswise, no matter which. So four cases give only two different comparisons.' },
    { q: 'How do I find out which places to swap?', a: 'Write down for both numbers of each place which number of the place before they came from. At the end follow these notes back from the smaller one. Each time you stand on “swapped”, that place belongs to the set.' },
    { q: 'What if it is not sure that a solution exists?', a: 'If neither straight nor crosswise works between two neighbours, there is none. Return −1, or whatever is asked for in that case. Nothing else can go wrong, because every other link can be satisfied.' },
    { q: 'What if a swap costs more at some places than at others?', a: 'Add the price of the place instead of 1. The two numbers then hold the lowest price so far, and the rest stays the same. With blocks, compare the total price of the ones with that of the zeros.' },
  ],
  related: ['rising-after-one-removal', 'longest-rising-stretch', 'paint-a-row-of-houses'],
}
