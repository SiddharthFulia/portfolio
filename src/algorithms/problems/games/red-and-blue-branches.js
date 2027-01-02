const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const sayAll = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const ribbons = (k) => (k === 1 ? '1 ribbon' : `${k} ribbons`)
// A worth as a fraction. Small numbers only, so they are exact
const part = (x) => { let under = 1; while (!Number.isInteger(x * under) && under < 4096) under *= 2; return under === 1 ? String(x) : `${x * under}/${under}` }
const kidsOf = (above) => above.map((_, i) => upTo(above.length).filter((j) => above[j] === i))
const tops = (above) => upTo(above.length).filter((i) => above[i] < 0)
// The ribbons as they hang: the letter is the colour, the number the ribbon. `extra` are single ones at the end
const room = (above, colour, more = {}, extra = '') => ({
  cells: [...above.map((_, i) => `${colour[i]}${i}`), ...[...extra].map((c) => `${c}+`)],
  kids: [...kidsOf(above), ...[...extra].map(() => [])],
  root: [...tops(above), ...upTo(extra.length).map((i) => above.length + i)], ...more,
})
// What still hangs when `cut` is cut through: all ribbons but this one and those below it
const without = (above, on, cut) => { const gone = new Set([cut]); return on.filter((i) => { if (gone.has(above[i])) gone.add(i); return !gone.has(i) }) }
const ahead = (x) => { let k = 1; while (x + k <= 1) k++; return (x + k) / 2 ** (k - 1) }
const ROOM = { type: 'tree', label: 'ribbons below the ceiling, B blue, R red' }
const RULER = { type: 'line', label: 'worth, right of 0 is good for you' }
const ruler = (points, more = {}) => ({ from: Math.min(-2, Math.floor(Math.min(...points))), to: Math.max(2, Math.ceil(Math.max(...points))), points: [...new Set(points)], ...more })
// The way from 0 to a worth: whole steps until the first turn, then each step half as long as the last
function wayTo(x) {
  const way = [0]
  let at = 0, step = 1, side = Math.sign(x), turned = false
  while (at !== x && way.length < 40) { const to = Math.sign(x - at); if (to !== side) turned = true; side = to; if (turned) step /= 2; at += side * step; way.push(at) }
  return way
}

export default {
  rank: 23043,
  title: 'Red and blue branches',
  known: ['Red-Blue Hackenbush', 'surreal numbers'],
  also: ['Blue-Red Hackenbush', 'partisan game on trees', 'simplest number between two numbers', 'dyadic rationals', 'cutting coloured edges of a tree'],
  level: 'very hard',
  sections: ['binary-trees', 'numbers'],
  parts: { games: 'several-games-at-once' },
  tags: ['game theory', 'tree', 'recursion', 'maths'],
  topics: ['trees'],
  about: 'You may cut only the blue ribbons under the ceiling, your brother only the red ones. How many extra ribbons does he need so that he wins?',

  task: [
    'After a party ribbons hang from the ceiling, and more ribbons are tied to their lower ends. `above[i]` is the ribbon at whose end ribbon i hangs, with the numbers counted from 0, or −1 if it hangs on the ceiling itself. `colour[i]` is `B` for blue or `R` for red.',
    'You and your brother take turns. In a turn **you** cut through one blue ribbon, and **he** cuts through one red ribbon. Everything that is then no longer held by the ceiling falls down and is out of the game, whatever its colour. Whoever finds no ribbon of his colour loses.',
    'To make the game fair, `k` single ribbons are added on the ceiling before it begins: red ones for your brother, or, if k is negative, −k blue ones for you. Then you begin, and both play as well as they can. Return the smallest `k` with which your brother wins.',
  ],
  call: {
    name: 'extraRibbons',
    takes: {
      above: { type: 'int[]', label: 'Hangs on (−1: the ceiling)', min: -1, max: 9998, least: 1, upTo: 10000, most: 9 },
      colour: { type: 'string', label: 'Colours', letters: 'BR', lettersSay: 'only B for blue and R for red', least: 1, upTo: 10000, most: 9 },
    },
    gives: 'int',
    valid({ above, colour }) {
      if (above.length !== colour.length) return 'Each ribbon needs one colour.'
      if (above.some((a, i) => a >= i)) return 'Each ribbon hangs on one with a smaller number, or on the ceiling, which is -1.'
      const top = [], size = []
      above.forEach((a, i) => { top[i] = a < 0 ? i : top[a]; size[top[i]] = (size[top[i]] ?? 0) + 1 })
      if (size.some((s) => s > 60)) return 'At most 60 ribbons may hang together on one place of the ceiling.'
    },
  },
  examples: [
    { in: { above: [-1, 0, 1, -1, 3, 3], colour: 'BRBRBB' }, out: 1, why: 'There are two more blue ribbons than red ones, but one extra red ribbon is enough. When your brother cuts ribbon 1 or 3, blue ones fall as well. With k = 0 you win: cut ribbon 2, and later ribbon 0.' },
    { in: { above: [-1, -1, 0, 1], colour: 'BRRB' }, out: 0, why: 'Both halves of the room are equal with the colours exchanged. So your brother can answer every cut with the same cut on the other side.' },
    { in: { above: [-1, 0, -1, -1], colour: 'RBRR' }, out: -2, why: 'With two extra blue ribbons for you your brother is still ahead by half a cut, and he wins. With a third one you are ahead.' },
  ],
  limits: [
    { is: '1 to 10,000 ribbons', so: 'The ribbons at different places of the ceiling belong to one game. All together can hang in more ways than could ever be tried.' },
    { is: 'At most 60 ribbons on one place of the ceiling, those below counted', so: 'Somebody can be ahead by 1 divided by 2 fifty-nine times. Beside a whole number that is too fine for a decimal number with its 53 binary places.', met: ({ above }) => above.length >= 60 && above.slice(1, 60).every((a) => a >= 0) },
  ],
  hints: [
    'Look at single rows first, and find k by playing: one blue ribbon, two blue ones in a row, a blue one with a red one at its end, two of these. The last one shows that somebody can be ahead by half a cut.',
    'So each tree of ribbons is worth a number, positive if you are ahead, and the worths of all trees are added. Your brother wins against your first cut exactly if the sum minus k is 0 or less.',
    'Every worth is a place on a ruler. Go there from 0 with whole steps until the first turn, and from then on with steps that are each half as long as the last. What happens to this way if everything hangs on one more blue ribbon?',
  ],
  asks: {
    views: { room: ROOM },
    *steps({ above, colour }) {
      const all = upTo(above.length), draw = (on, tone = {}, extra = 'R') => room(above, colour, { tone: { ...tone, gone: [...all.filter((i) => !on.includes(i)), ...(extra ? [] : [6])] } }, 'R')
      yield { say: 'Two trees of ribbons hang from the ceiling. B is blue and yours, R is red and your brother’s.', room: room(above, colour) }
      yield { say: 'If your brother cuts red ribbon 3, the blue ribbons 4 and 5 fall with it. They are lost for you.', room: room(above, colour, { tone: { now: [3], gone: [4, 5] } }) }
      yield { say: 'Your brother gets k extra ribbons. Here k is 1, so one more red ribbon hangs on the ceiling. You begin.', room: draw(all, { now: [6] }, 'R') }
      yield { say: 'You cut 5, he cuts 1, and 2 falls as well.', room: draw([0, 3, 4]) }
      yield { say: 'You cut 0, he cuts 3, and 4 falls. Nothing blue is left for you, and he still has his extra ribbon.', room: draw([], { good: [6] }) }
      yield { say: 'Other first cuts do not help you either. Without the extra ribbon you would win, so return 1.', room: draw(all, { good: [6] }) }
    },
  },
  hidden: [
    { name: 'One red ribbon', in: { above: [-1], colour: 'R' }, breaks: 'Looking for k from 0 upwards. With one blue ribbon for you both have one cut, you begin, and you are the first who finds nothing.', catches: ['Takes a balanced room for your win'] },
    { name: 'A blue row', in: { above: [-1, 0, 1, 2], colour: 'BBBB' }, breaks: 'Halving from the first ribbon on. Nobody can disturb you here, so four blue ribbons in a row are four whole cuts.', catches: ['Halves with every ribbon below'] },
    { name: 'Two halves', in: { above: [-1, -1, 0, 1], colour: 'BBRR' }, breaks: 'Rounding the worth of each tree. Each of these two is worth a half, together they are worth one cut and not two.', catches: ['Rounds each tree', 'Counts the ribbons of each colour'] },
    { name: 'Two red ones below a blue one', in: { above: [-1, 0, 0], colour: 'BRR' }, breaks: 'Following each way from the ceiling by itself. 1 − 1/2 − 1/2 would be nothing, but you are ahead by a quarter.', catches: ['Adds up the single ways'] },
    { name: 'Two trees in balance', in: { above: [-1, 0, 0, -1, -1, -1, -1], colour: 'BRRRBRB' }, breaks: 'Forgetting who is stuck when nobody is ahead. You begin, and so you run out of ribbons first if the sum is exactly k.', catches: ['Counts the ribbons of each colour', 'Adds up the single ways'] },
    { name: 'Blue below red below blue', in: { above: [-1, 0, 1, 1, 0, -1, 5], colour: 'BRBBRRB' }, breaks: 'Rounding before the trees are added. 7/16 and −1/2 are together a little less than nothing, so your brother needs no extra ribbon.', catches: ['Rounds each tree', 'Counts the ribbons of each colour'] },
    { name: 'A whole number and a hair', size: 61, make: (r, n) => ({ above: [-1, ...upTo(n - 1).map((i) => (i ? i : -1))], colour: `BB${'R'.repeat(n - 2)}` }), want: () => 2, breaks: 'Numbers with a decimal point. The long tree is worth 1 divided by 2 fifty-nine times, and beside the whole 1 that is rounded away.', catches: ['Uses numbers with a decimal point'] },
    { name: 'A hair that is left over', size: 62, make: (r, n) => ({ above: [-1, -1, -1, ...upTo(n - 3).map((i) => i + 2)], colour: `RBB${'R'.repeat(n - 3)}` }), want: () => 1, breaks: 'Adding with a decimal point. One blue and one red ribbon cancel out, and the tiny advantage of the long tree has to be there again after that.', catches: ['Uses numbers with a decimal point'] },
    { name: 'A hair inside one tree', size: 60, make: (r, n) => ({ above: [-1, 0, 0, ...upTo(n - 3).map((i) => i + 2)], colour: `BBB${'R'.repeat(n - 3)}` }), want: () => 3, breaks: 'Exact numbers only for the sum at the ceiling. Here the whole number and the tiny one meet at the end of the first ribbon.', catches: ['Uses numbers with a decimal point'] },
    { name: 'A few ribbons more', size: 120, make: (r, n) => ({ above: upTo(n).map((i) => (i % 12 ? r.int(i - (i % 12), i - 1) : -1)), colour: r.list(n, () => r.pick(['B', 'R'])).join('') }), breaks: 'Playing with all trees at the same time. Ten trees of twelve ribbons are ten small games, but together they have more positions than any memory holds.', catches: ['play-it'] },
    { name: 'Most ribbons, long rows', size: 10000, make: (r, n) => ({ above: upTo(n).map((i) => (i % 60 ? i - 1 : -1)), colour: r.list(n, () => r.pick(['B', 'R'])).join('') }), breaks: 'A search over the whole room. In a row the worth hangs on every change of colour, down to the sixtieth ribbon.', catches: ['play-it'] },
    { name: 'Most ribbons, one among many', size: 10000, make: (r, n) => ({ above: upTo(n).map((i) => (i % 60 ? i - (i % 60) : -1)), colour: upTo(n).map((i) => ((i % 60 === 0) === (i % 120 < 60) ? 'B' : 'R')).join('') }), want: ({ above }) => (above.length % 120 && above.length % 120 < 60 ? 1 : 0), breaks: 'Working out a worth for each set of ribbons that can be left. Under one ribbon with 59 others there are 2 to the power of 59 such sets.', catches: ['play-it', 'simplest-between'] },
    { name: 'Most ribbons, by chance', size: 10000, make: 'random', breaks: 'Any search, and any sum with a decimal point. Each of the trees can hang in millions of ways.', catches: ['play-it', 'simplest-between'] },
  ],
  random: (r, n) => {
    const many = n ?? r.int(1, 7), blue = n ? 0.5 : r.pick([0.35, 0.5, 0.65])
    const above = upTo(many).map((i) => { const low = i - (i % 60); return i === low || (!n && r.chance(0.3)) ? -1 : r.int(Math.max(low, n ? i - 12 : low), i - 1) })
    return { above, colour: r.list(many, () => (r.chance(blue) ? 'B' : 'R')).join('') }
  },
  worst: (n) => ({ above: upTo(n).map((i) => (i % 60 ? i - 1 - (i % 3 === 0 && i % 60 > 2 ? 1 : 0) : -1)), colour: upTo(n).map((i) => ((i * 7) % 5 < 3 ? 'B' : 'R')).join('') }),

  approaches: [
    {
      id: 'play-it',
      name: 'Play for each k until your brother wins',
      time: 'O(2ⁿ · n²)', space: 'O(2ⁿ · n)', growth: false,
      cost: 'n is the number of ribbons. Nearly every choice of ribbons can be left at some time, and each of them comes up with several numbers of extra ribbons.',
      idea: [
        'A position is the set of ribbons that still hang, the number of extra ribbons, and whose turn it is. The one to move tries each ribbon of his colour, and also an extra one if they are his.',
        'He wins if one cut leads to a position in which the other one loses. Keep each answer, because the same ribbons are left after many different orders.',
        'Your brother has one cut for each red ribbon at most. So begin with so many blue ribbons for you that he cannot win with fewer, and take one step at a time towards him.',
      ],
      right: 'Each cut takes at least one ribbon away, so every game ends with somebody who finds none, and from there all answers follow backwards. Another red ribbon can only help your brother. So once he wins for some k, he wins for all larger ones, and the first k found is the smallest.',
      use: 'For up to about twelve ribbons. It uses no theory, so it can check every rule that somebody claims.',
      views: { room: ROOM },
      *steps({ above, colour }) {
        const all = upTo(above.length), known = new Map(), red = [...colour].filter((c) => c === 'R').length
        function cuts(turn, on, extra) {
          const list = on.filter((i) => colour[i] === turn).map((i) => [i, without(above, on, i), extra])
          if (turn === 'B' ? extra < 0 : extra > 0) list.push([-1, on, extra - Math.sign(extra)])
          return list
        }
        function wins(turn, on, extra) {
          const key = `${turn} ${extra} ${on}`
          if (!known.has(key)) known.set(key, cuts(turn, on, extra).some(([, left, more]) => !wins(turn === 'B' ? 'R' : 'B', left, more)))
          return known.get(key)
        }
        const draw = (on, extra, tone = {}) => room(above, colour, { tone: { ...tone, gone: all.filter((i) => !on.includes(i)) } }, (extra > 0 ? 'R' : 'B').repeat(Math.abs(extra)))
        const given = (k) => (k ? `${Math.abs(k)} extra ${k > 0 ? 'red' : 'blue'} ${Math.abs(k) === 1 ? 'ribbon' : 'ribbons'}` : 'no extra ribbon')
        yield { at: 'begin', say: `There ${red === 1 ? 'is 1 red ribbon' : `are ${red} red ribbons`}, so your brother has at most ${red === 1 ? 'one cut' : `${red} cuts`}. Begin with k = ${-red}.`, vars: { k: -red }, room: draw(all, 0) }
        for (let k = -red; ; k++) {
          const good = cuts('B', all, k).find(([, left, more]) => !wins('R', left, more))
          if (!good) {
            yield { at: ['play', 'found'], say: `k = ${k}, ${given(k)}: each first cut of yours has an answer, or there is none. Your brother wins. Return ${k}.`, vars: { k }, room: draw(all, k) }
            return k
          }
          yield { at: 'play', say: `k = ${k}, ${given(k)}: ${good[0] < 0 ? 'you begin with one of your extra ribbons' : `you begin with ribbon ${good[0]}`}, and no answer helps your brother. You win.`, vars: { k }, room: draw(good[0] < 0 ? all : good[1], good[2], {}) }
        }
      },
      code: {
        python: `
def extra_ribbons(above, colour):
    known = {}

    def without(on, cut):
        gone, left = {cut}, []
        for i in on:                                 # what hangs on i comes after i
            if i in gone or above[i] in gone:
                gone.add(i)
            else:
                left.append(i)
        return tuple(left)

    def wins(turn, on, extra):
        key = (turn, on, extra)
        if key not in known:
            other = "R" if turn == "B" else "B"
            good = any(not wins(other, without(on, i), extra)
                       for i in on if colour[i] == turn)
            if not good and turn == "B" and extra < 0:
                good = not wins(other, on, extra + 1)
            if not good and turn == "R" and extra > 0:
                good = not wins(other, on, extra - 1)
            known[key] = good
        return known[key]

    every = tuple(range(len(above)))
    k = -colour.count("R")                           #@ begin
    while wins("B", every, k):                       #@ play
        k += 1
    return k                                         #@ found
`,
        js: `
function extraRibbons(above, colour) {
  const known = new Map();
  function without(on, cut) {
    const gone = new Set([cut]), left = [];
    for (const i of on) {   // what hangs on i comes after i
      if (gone.has(i) || gone.has(above[i])) gone.add(i);
      else left.push(i);
    }
    return left;
  }
  function wins(turn, on, extra) {
    const key = turn + extra + ':' + on.join();
    if (known.has(key)) return known.get(key);
    const other = turn === 'B' ? 'R' : 'B';
    let good = on.some((i) => colour[i] === turn && !wins(other, without(on, i), extra));
    if (!good && turn === 'B' && extra < 0) good = !wins(other, on, extra + 1);
    if (!good && turn === 'R' && extra > 0) good = !wins(other, on, extra - 1);
    known.set(key, good);
    return good;
  }
  const every = above.map((_, i) => i);
  let k = 0;
  for (const c of colour) if (c === 'R') k--;        //@ begin
  while (wins('B', every, k)) k++;                   //@ play
  return k;                                          //@ found
}
`,
        java: `
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

class Solution {
  static int[] above;
  static String colour;
  static Map<List<Integer>, Boolean> known;

  static List<Integer> without(List<Integer> on, int cut) {
    Set<Integer> gone = new HashSet<>(Set.of(cut));
    List<Integer> left = new ArrayList<>();
    for (int i : on) {   // what hangs on i comes after i
      if (gone.contains(i) || gone.contains(above[i])) gone.add(i);
      else left.add(i);
    }
    return left;
  }

  static boolean wins(char turn, List<Integer> on, int extra) {
    List<Integer> key = new ArrayList<>(on);
    key.add(extra);
    key.add((int) turn);
    Boolean mark = known.get(key);
    if (mark != null) return mark;
    char other = turn == 'B' ? 'R' : 'B';
    boolean good = false;
    for (int i : on) {
      if (!good && colour.charAt(i) == turn) good = !wins(other, without(on, i), extra);
    }
    if (!good && turn == 'B' && extra < 0) good = !wins(other, on, extra + 1);
    if (!good && turn == 'R' && extra > 0) good = !wins(other, on, extra - 1);
    known.put(key, good);
    return good;
  }

  static int extraRibbons(int[] given, String colours) {
    above = given;
    colour = colours;
    known = new HashMap<>();
    List<Integer> every = new ArrayList<>();
    int k = 0;
    for (int i = 0; i < above.length; i++) {
      every.add(i);
      if (colour.charAt(i) == 'R') k--;              //@ begin
    }
    while (wins('B', every, k)) k++;                 //@ play
    return k;                                        //@ found
  }
}
`,
        cpp: `
#include <map>
#include <string>
#include <tuple>
#include <vector>
using namespace std;

struct Room {
  const vector<int>& above;
  const string& colour;
  map<tuple<char, int, vector<int>>, bool> known;

  vector<int> without(const vector<int>& on, int cut) const {
    vector<char> gone(above.size(), 0);
    vector<int> left;
    gone[cut] = 1;
    for (int i : on) {   // what hangs on i comes after i
      if (above[i] >= 0 && gone[above[i]]) gone[i] = 1;
      if (!gone[i]) left.push_back(i);
    }
    return left;
  }

  bool wins(char turn, const vector<int>& on, int extra) {
    const auto key = make_tuple(turn, extra, on);
    const auto mark = known.find(key);
    if (mark != known.end()) return mark->second;
    const char other = turn == 'B' ? 'R' : 'B';
    bool good = false;
    for (int i : on) {
      if (!good && colour[i] == turn) good = !wins(other, without(on, i), extra);
    }
    if (!good && turn == 'B' && extra < 0) good = !wins(other, on, extra + 1);
    if (!good && turn == 'R' && extra > 0) good = !wins(other, on, extra - 1);
    return known[key] = good;
  }
};

int extraRibbons(const vector<int>& above, const string& colour) {
  Room room{above, colour, {}};
  vector<int> every;
  int k = 0;
  for (size_t i = 0; i < above.size(); i++) {
    every.push_back((int)i);
    if (colour[i] == 'R') k--;                       //@ begin
  }
  while (room.wins('B', every, k)) k++;              //@ play
  return k;                                          //@ found
}
`,
      },
    },
    {
      id: 'simplest-between',
      name: 'The simplest number between what both can reach',
      time: 'O(t · 2ˢ · s²)', space: 'O(2ˢ · s)', growth: false,
      cost: 't is the number of trees, s the number of ribbons in the largest one. Each tree is looked at by itself, but under one ribbon with 59 others there are 2 to the power of 59 sets that can be left.',
      idea: [
        'Give each position a **worth**, which says by how many cuts you are ahead: 0 when nothing hangs, 1 for a blue ribbon, −1 for a red one. The worths of trees that hang side by side are added.',
        'Work out the worth of a tree from its cuts. Yours lead to some worths, your brother’s to others, and his are always larger: cutting costs a player something. The worth of the tree is the **simplest number** in between: a whole number as close to 0 as possible, otherwise the one with the fewest halvings.',
        'In a tree with a blue ribbon at the ceiling all of these are 0 or more, because you can always cut everything down. For a red one exchange the two colours and turn the sign round. At the end k has to be at least the sum, so round it up.',
      ],
      right: [
        'If the sum of all worths is 0, whoever begins makes it worse for himself, and the other one can bring it back to 0 or beyond. If it is above 0, you win, whoever begins. So your brother wins against your first cut exactly if the sum minus k is 0 or less.',
        'Why the simplest number: take a worth x between both sides and add a tree worth −x. Nobody wants to begin there. A cut in the first tree is bad by the choice of x, and a cut in the second one leads to a simpler number than x, which then does not lie between both sides any more.',
      ],
      use: 'For games with few positions in each part, also when the parts are no trees of ribbons at all.',
      views: { room: ROOM, ruler: RULER },
      *steps({ above, colour }) {
        const all = upTo(above.length), known = new Map(), steps = []
        const topOf = (i) => (above[i] < 0 ? i : topOf(above[i]))
        function worth(on) {
          if (!on.length) return 0
          const key = on.join()
          if (known.has(key)) return known.get(key)
          const own = colour[on[0]], sign = own === 'B' ? 1 : -1
          let low = 0, high = Infinity
          for (const i of on) { const w = sign * worth(without(above, on, i)); if (colour[i] === own) low = Math.max(low, w); else high = Math.min(high, w) }
          let step = 1
          while ((Math.floor(low / step) + 1) * step >= high) step /= 2
          const value = sign * (Math.floor(low / step) + 1) * step, far = high === Infinity ? null : sign * high, near = sign * low
          known.set(key, value)
          const you = own === 'B' ? near : far, he = own === 'B' ? far : near, both = far === null ? [near] : [near, far]
          steps.push({ at: ['reach', 'simple'], say: `${you === null ? 'You have no cut here' : `Your best cut leads to ${part(you)}`}, ${he === null ? 'and your brother has none' : `${you === null ? 'and ' : ''}his best one to ${part(he)}`}. The simplest number ${far === null ? (sign > 0 ? 'above' : 'below') : 'between'} is ${part(value)}.`, vars: {}, room: room(above, colour, { tone: { now: on, gone: all.filter((i) => topOf(i) === on[0] && !on.includes(i)) } }), ruler: ruler([...both, value], { tone: { pair: both.filter((x) => x !== value), good: [value] } }) })
          return value
        }
        yield { at: 'begin', say: 'Take each tree by itself. What is a position worth for you, if nothing at all is worth 0?', vars: {}, room: room(above, colour), ruler: ruler([0]) }
        let sum = 0
        const each = []
        for (const t of tops(above)) {
          steps.length = 0
          const w = worth(all.filter((i) => topOf(i) === t))
          yield* steps
          sum += w
          each.push(w)
          yield { at: 'add', say: `The tree at ribbon ${t} is worth ${part(w)}. ${each.length > 1 ? `All trees so far: ${each.map(part).join(' + ').replaceAll('+ -', '− ')} = ${part(sum)}.` : 'Keep that as the sum.'}`, vars: {}, room: room(above, colour, { tone: { good: all.filter((i) => topOf(i) === t) } }), ruler: ruler([0, sum], { at: { sum } }) }
        }
        const k = Math.ceil(sum) + 0
        yield { at: 'end', say: `The sum is ${part(sum)}. The smallest whole number that is not below it is ${k}. Return ${k}.`, vars: {}, room: room(above, colour), ruler: ruler([sum, k], { at: { k }, tone: { good: [k] } }) }
        return k
      },
      code: {
        python: `
def extra_ribbons(above, colour):
    ONE = 1 << 60                                    # a whole cut, so that parts stay exact
    known = {}

    def without(on, cut):
        gone, left = {cut}, []
        for i in on:
            if i in gone or above[i] in gone:
                gone.add(i)
            else:
                left.append(i)
        return tuple(left)

    def worth(on):
        if not on:
            return 0
        if on not in known:
            own = colour[on[0]]
            sign = 1 if own == "B" else -1
            low, high = 0, ONE << 20
            for i in on:
                w = sign * worth(without(on, i))     #@ reach
                if colour[i] == own:
                    low = max(low, w)
                else:
                    high = min(high, w)
            step = ONE
            while (low // step + 1) * step >= high:
                step //= 2
            known[on] = sign * (low // step + 1) * step   #@ simple
        return known[on]

    trees = {}
    top = []
    for i, a in enumerate(above):                    #@ begin
        top.append(i if a < 0 else top[a])
        trees.setdefault(top[i], []).append(i)
    total = 0
    for tree in trees.values():
        total += worth(tuple(tree))                  #@ add
        known.clear()
    return -(-total // ONE)                          #@ end
`,
        js: `
function extraRibbons(above, colour) {
  const ONE = 1n << 60n, known = new Map();   // a whole cut, so that parts stay exact
  function without(on, cut) {
    const gone = new Set([cut]), left = [];
    for (const i of on) {
      if (gone.has(i) || gone.has(above[i])) gone.add(i);
      else left.push(i);
    }
    return left;
  }
  function worth(on) {
    if (!on.length) return 0n;
    const key = on.join();
    if (known.has(key)) return known.get(key);
    const own = colour[on[0]], sign = own === 'B' ? 1n : -1n;
    let low = 0n, high = ONE << 20n, step = ONE;
    for (const i of on) {
      const w = sign * worth(without(on, i));        //@ reach
      if (colour[i] === own) low = w > low ? w : low;
      else high = w < high ? w : high;
    }
    while ((low / step + 1n) * step >= high) step /= 2n;
    const value = sign * (low / step + 1n) * step;   //@ simple
    known.set(key, value);
    return value;
  }
  const trees = new Map(), top = [];
  above.forEach((a, i) => {                          //@ begin
    top.push(a < 0 ? i : top[a]);
    if (a < 0) trees.set(i, []);
    trees.get(top[i]).push(i);
  });
  let total = 0n;
  for (const tree of trees.values()) {
    total += worth(tree);                            //@ add
    known.clear();
  }
  return Number(total > 0n ? (total + ONE - 1n) / ONE : total / ONE);   //@ end
}
`,
        java: `
import java.math.BigInteger;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;

class Solution {
  static final BigInteger ONE = BigInteger.ONE.shiftLeft(60);   // a whole cut
  static int[] above;
  static String colour;
  static Map<List<Integer>, BigInteger> known;

  static List<Integer> without(List<Integer> on, int cut) {
    Set<Integer> gone = new HashSet<>(Set.of(cut));
    List<Integer> left = new ArrayList<>();
    for (int i : on) {
      if (gone.contains(i) || gone.contains(above[i])) gone.add(i);
      else left.add(i);
    }
    return left;
  }

  static BigInteger worth(List<Integer> on) {
    if (on.isEmpty()) return BigInteger.ZERO;
    BigInteger mark = known.get(on);
    if (mark != null) return mark;
    char own = colour.charAt(on.get(0));
    BigInteger low = BigInteger.ZERO, high = ONE.shiftLeft(20), value;
    for (int i : on) {
      BigInteger w = worth(without(on, i));          //@ reach
      if (own == 'R') w = w.negate();
      if (colour.charAt(i) == own) low = low.max(w);
      else high = high.min(w);
    }
    int step = 60;
    do {
      value = low.shiftRight(step).add(BigInteger.ONE).shiftLeft(step--);
    } while (value.compareTo(high) >= 0);
    if (own == 'R') value = value.negate();
    known.put(on, value);                            //@ simple
    return value;
  }

  static int extraRibbons(int[] given, String colours) {
    above = given;
    colour = colours;
    known = new HashMap<>();
    Map<Integer, List<Integer>> trees = new TreeMap<>();
    int[] top = new int[above.length];
    for (int i = 0; i < above.length; i++) {         //@ begin
      top[i] = above[i] < 0 ? i : top[above[i]];
      trees.computeIfAbsent(top[i], x -> new ArrayList<>()).add(i);
    }
    BigInteger total = BigInteger.ZERO;
    for (List<Integer> tree : trees.values()) {
      total = total.add(worth(tree));                //@ add
      known.clear();
    }
    return -total.negate().shiftRight(60).intValue();   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <map>
#include <string>
#include <vector>
using namespace std;

typedef __int128 Big;
static const Big ONE = (Big)1 << 60;   // a whole cut, so that parts stay exact

struct Room {
  const vector<int>& above;
  const string& colour;
  map<vector<int>, Big> known;

  vector<int> without(const vector<int>& on, int cut) const {
    vector<int> gone{cut}, left;
    for (int i : on) {
      const bool falls = i == cut || find(gone.begin(), gone.end(), above[i]) != gone.end();
      (falls ? gone : left).push_back(i);
    }
    return left;
  }

  Big worth(const vector<int>& on) {
    if (on.empty()) return 0;
    const auto mark = known.find(on);
    if (mark != known.end()) return mark->second;
    const char own = colour[on[0]];
    const int sign = own == 'B' ? 1 : -1;
    Big low = 0, high = ONE << 20, step = ONE;
    for (int i : on) {
      const Big w = sign * worth(without(on, i));    //@ reach
      if (colour[i] == own) low = max(low, w);
      else high = min(high, w);
    }
    while ((low / step + 1) * step >= high) step /= 2;
    return known[on] = sign * (low / step + 1) * step;   //@ simple
  }
};

int extraRibbons(const vector<int>& above, const string& colour) {
  Room room{above, colour, {}};
  map<int, vector<int>> trees;
  vector<int> top;
  for (size_t i = 0; i < above.size(); i++) {        //@ begin
    top.push_back(above[i] < 0 ? (int)i : top[above[i]]);
    trees[top[i]].push_back((int)i);
  }
  Big total = 0;
  for (const auto& tree : trees) {
    total += room.worth(tree.second);                //@ add
    room.known.clear();
  }
  return (int)(total > 0 ? (total + ONE - 1) / ONE : total / ONE);   //@ end
}
`,
      },
    },
    {
      id: 'one-step-in-front',
      name: 'Put one step in front of the way',
      time: 'O(n)', space: 'O(n)',
      cost: 'n is the number of ribbons. Each one is handled once, with one addition and one shift of a number that has about 75 binary places at most.',
      idea: [
        'Think of a worth as a **way on a ruler** that starts at 0. First come whole steps in one direction. After the first turn every step is half as long as the one before. So 3/4 is one step right, a half left, a quarter right. Each number is reached by exactly one such way.',
        'A single row of ribbons **is** its way: blue is a step to the right, red one to the left. In general everything that hangs on a blue ribbon keeps its way and gets one step to the right in front of it.',
        'If the worth x below is above 0, the step in front makes it x + 1. If not, the whole steps to the left become halves, quarters and so on. With m as the smallest whole number for which x + m is more than 1, the new worth is (x + m) / 2^(m − 1). A red ribbon does the same with the signs turned round.',
      ],
      right: [
        'Say x hangs on a blue ribbon. You can cut that ribbon and reach 0, and every cut below it changes x only. So the worth is the simplest number that is above 0, above all you can reach below, and under all your brother can reach.',
        'The numbers above 0 form a copy of the whole ruler: 1 is the simplest of them as 0 is among all, and from 1 the ways go on as they do from 0. Putting a step to the right in front of each way keeps the order and keeps what is simpler. So the simplest number between the new bounds is the old one with that step in front.',
      ],
      use: 'For every size of this game, and to see quickly what a tree of ribbons is worth.',
      views: { room: ROOM, ruler: RULER },
      *steps({ above, colour }) {
        const n = above.length, below = Array(n).fill(0), worth = Array(n)
        let sum = 0
        const draw = (tone) => room(above, colour, { tone, notes: Object.fromEntries(upTo(n).filter((i) => worth[i] !== undefined).map((i) => [i, part(worth[i])])) })
        yield { at: 'begin', say: 'Begin with the ribbons that carry nothing, so go from the last one to the first.', vars: {}, room: draw({}), ruler: ruler([0]) }
        for (let i = n - 1; i >= 0; i--) {
          const sign = colour[i] === 'B' ? 1 : -1, x = below[i], way = wayTo(sign * ahead(sign * x))
          worth[i] = way.at(-1)
          const side = sign > 0 ? 'right' : 'left', stops = way.slice(1).map(part)
          yield { at: ['front', above[i] < 0 ? 'add' : 'hang'], say: x === 0 ? `Nothing ${above.includes(i) ? 'is ahead' : 'hangs'} below ribbon ${i}. It is ${sign > 0 ? 'blue' : 'red'}, so go one step ${side}: worth ${part(worth[i])}.` : `Below ribbon ${i} hangs ${part(x)}. With a step ${side} in front the way goes over ${sayAll(stops)}.`, vars: {}, room: draw({ now: [i], pair: upTo(n).filter((j) => above[j] === i) }), ruler: ruler(way, { tone: { good: [worth[i]], kept: way.slice(0, -1) } }) }
          if (above[i] < 0) sum += worth[i]; else below[above[i]] += worth[i]
        }
        const each = tops(above).map((i) => part(worth[i])), k = Math.ceil(sum) + 0
        yield { at: 'end', say: `${each.length > 1 ? `All trees together: ${each.join(' + ').replaceAll('+ -', '− ')} = ${part(sum)}.` : `The tree is worth ${part(sum)}.`} Rounded up that is ${k}. Return ${k}.`, vars: {}, room: draw({ good: tops(above) }), ruler: ruler([sum, k], { at: { k }, tone: { good: [k] } }) }
        return k
      },
      code: {
        python: `
def extra_ribbons(above, colour):
    ONE = 1 << 60                                    # a whole cut, so that parts stay exact

    def in_front(x):
        m = max(1, (ONE - x) // ONE + 1)
        return (x + m * ONE) >> (m - 1)

    below = [0] * len(above)
    total = 0
    for i in range(len(above) - 1, -1, -1):          #@ begin
        sign = 1 if colour[i] == "B" else -1
        worth = sign * in_front(sign * below[i])     #@ front
        if above[i] < 0:
            total += worth                           #@ add
        else:
            below[above[i]] += worth                 #@ hang
    return -(-total // ONE)                          #@ end
`,
        js: `
function extraRibbons(above, colour) {
  const ONE = 1n << 60n;   // a whole cut, so that parts stay exact
  function inFront(x) {
    const m = x > 0n ? 1n : (ONE - x) / ONE + 1n;
    return (x + m * ONE) >> (m - 1n);
  }
  const below = Array(above.length).fill(0n);
  let total = 0n;
  for (let i = above.length - 1; i >= 0; i--) {      //@ begin
    const sign = colour[i] === 'B' ? 1n : -1n;
    const worth = sign * inFront(sign * below[i]);   //@ front
    if (above[i] < 0) total += worth;                //@ add
    else below[above[i]] += worth;                   //@ hang
  }
  return Number(total > 0n ? (total + ONE - 1n) / ONE : total / ONE);   //@ end
}
`,
        java: `
import java.math.BigInteger;
import java.util.Arrays;

class Solution {
  static final BigInteger ONE = BigInteger.ONE.shiftLeft(60);   // a whole cut

  static BigInteger inFront(BigInteger x) {
    int m = x.signum() > 0 ? 1 : ONE.subtract(x).shiftRight(60).intValue() + 1;
    return x.add(ONE.multiply(BigInteger.valueOf(m))).shiftRight(m - 1);
  }

  static int extraRibbons(int[] above, String colour) {
    BigInteger[] below = new BigInteger[above.length];
    Arrays.fill(below, BigInteger.ZERO);
    BigInteger total = BigInteger.ZERO;
    for (int i = above.length - 1; i >= 0; i--) {    //@ begin
      boolean blue = colour.charAt(i) == 'B';
      BigInteger worth = inFront(blue ? below[i] : below[i].negate());   //@ front
      if (!blue) worth = worth.negate();
      if (above[i] < 0) total = total.add(worth);    //@ add
      else below[above[i]] = below[above[i]].add(worth);   //@ hang
    }
    return -total.negate().shiftRight(60).intValue();   //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

typedef __int128 Big;
static const Big ONE = (Big)1 << 60;   // a whole cut, so that parts stay exact

static Big inFront(Big x) {
  const int m = x > 0 ? 1 : (int)((ONE - x) / ONE) + 1;
  return (x + m * ONE) >> (m - 1);
}

int extraRibbons(const vector<int>& above, const string& colour) {
  vector<Big> below(above.size(), 0);
  Big total = 0;
  for (int i = (int)above.size() - 1; i >= 0; i--) {   //@ begin
    const int sign = colour[i] == 'B' ? 1 : -1;
    const Big worth = sign * inFront(sign * below[i]);   //@ front
    if (above[i] < 0) total += worth;                //@ add
    else below[above[i]] += worth;                   //@ hang
  }
  return (int)(total > 0 ? (total + ONE - 1) / ONE : total / ONE);   //@ end
}
`,
      },
    },
  ],
  // All of them go from the last ribbon to the first. They differ in what a ribbon makes of the worth below it, and in the end
  wrong: [
    ['Counts the ribbons of each colour', 's + x', 'all += w', 'Math.ceil(all)'],
    ['Halves with every ribbon below', 's + x / 2', 'all += w', 'Math.ceil(all)'],
    ['Adds up the single ways', 'null', '', 'Math.ceil(all)'],
    ['Takes a balanced room for your win', 's * inFront(s * x)', 'all += w', 'Math.floor(all) + 1'],
    ['Rounds each tree', 's * inFront(s * x)', 'all += Math.ceil(w)', 'all'],
    ['Uses numbers with a decimal point', 's * inFront(s * x)', 'all += w', 'Math.ceil(all)'],
  ].map(([name, hang, add, end]) => ({
    name,
    js: hang === 'null' ? `
function extraRibbons(above, colour) {
  const weight = [], turned = [];
  let all = 0;
  above.forEach((a, i) => {
    turned[i] = a >= 0 && (turned[a] || colour[a] !== colour[i]);
    weight[i] = a < 0 ? 1 : turned[i] ? weight[a] / 2 : 1;
    all += colour[i] === 'B' ? weight[i] : -weight[i];
  });
  return ${end} + 0;
}
` : `
function extraRibbons(above, colour) {
  const inFront = (x) => { let m = 1; while (x + m <= 1) m++; return (x + m) / 2 ** (m - 1); };
  const below = Array(above.length).fill(0);
  let all = 0;
  for (let i = above.length - 1; i >= 0; i--) {
    const s = colour[i] === 'B' ? 1 : -1, x = below[i], w = ${hang};
    if (above[i] < 0) ${add};
    else below[above[i]] += w;
  }
  return ${end} + 0;
}
`,
  })),
  mistakes: [
    { title: 'Counting the ribbons', text: 'A blue ribbon that hangs on a red one is not a safe cut, since your brother can take it away together with his own. It is worth less than one, and how much less depends on everything around it.', wrong: 'Counts the ribbons of each colour', shows: { above: [-1, 0, 0, 0], colour: 'RBBB' } },
    { title: 'Halving too early', text: 'As long as only blue ribbons follow each other, each is a whole cut for you: take them from the end upwards. The halves begin with the first change of colour.', wrong: 'Halves with every ribbon below', shows: { above: [-1, 0, 1], colour: 'RRR' } },
    { title: 'Using the rule for rows at a fork', text: 'In a single row each ribbon after the first change counts half as much as the one before. At a fork the branches are added first, and only then the ribbon above is put in front of the sum.', wrong: 'Adds up the single ways', shows: { above: [-1, 0, 0, 0], colour: 'BRRR' } },
    { title: 'Rounding too early', text: 'Halves and quarters of different trees add up to whole cuts. Only the sum of all trees may be rounded, and it has to be exact until then, down to 59 halvings.', wrong: 'Rounds each tree', shows: { above: [-1, 0, -1, 2, -1, 4], colour: 'BRBRBR' } },
  ],
  questions: [
    { q: 'What does it mean to be ahead by half a cut?', a: 'Hang up the same tree twice, and together they are as good for you as one free blue ribbon. For a blue ribbon with a red one below it that is so: two of these and one single red ribbon make a room in which whoever begins loses.' },
    { q: 'Why does your brother win when the sum is exactly 0?', a: 'Because you begin. Each cut costs the one who makes it a part of his advantage. From 0 your first cut leads below 0, and from there he can always hold what he has. If he had to begin, he would lose in the same way.' },
    { q: 'Which cut is the best one?', a: 'The one that costs least. Work out the worth of the tree after each of your cuts and take the largest. In a row that is the blue ribbon furthest down, because its step is the smallest.' },
    { q: 'Why are whole numbers with 60 binary places used?', a: 'Every worth here is a whole number divided by a power of 2, and in a tree of 60 ribbons there are at most 59 halvings. Multiplied by 2 to the power of 60 every worth is a whole number, so adding and shifting lose nothing.' },
    { q: 'What changes if both may cut all ribbons?', a: 'Then nobody can be ahead by a number, since every cut is open to both. Trees are worth piles of stones and are joined with XOR instead of being added.' },
  ],
  related: ['saw-a-network-that-stands-on-the-ground', 'piles-of-stones', 'split-a-pile-into-two-unequal-ones'],
}
