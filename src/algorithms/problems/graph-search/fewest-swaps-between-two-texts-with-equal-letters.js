const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const KINDS = 'BGPRWY'
const some = (k, one) => (k === 1 ? `1 ${one}` : `${k} ${one}s`)
const wrongPlaces = (now, plan) => range(0, now.length).filter((i) => now[i] !== plan[i])
const change = (text, i, j) => { const s = [...text]; [s[i], s[j]] = [s[j], s[i]]; return s.join('') }
const strings = (now, plan, tone = {}, arrows = []) => ({ rows: [[...now], [...plan]], left: ['now', 'plan'], tone, arrows })
// Lanterns that make these circles of colours, hung in any order. Takes as many whole circles as n lanterns allow.
const hang = (r, circles, n) => {
  const arrows = []
  for (const c of circles.split(' ')) { if (arrows.length + c.length > n) break; arrows.push(...[...c].map((from, i) => [from, c[(i + 1) % c.length]])) }
  const mixed = r.shuffle(arrows)
  return { now: mixed.map((a) => a[0]).join(''), plan: mixed.map((a) => a[1]).join('') }
}
const ONE_WAY = 'BYWR BYWGRP BYPWGR BYRPG BYPWG BYGRPW BYWR BYRP'
const TRIANGLES = `${'RGY GBW BRP '.repeat(4)}RG RG`
// Found by a search for strings in which choosing by chance hardly ever gets it right: about one try in five hundred
const THREES = 'BGY BRW PYR BGY BGY GPW BRW GPW PYR PYR BRW GPW PYR'
// Where the six colours stand: one triangle in the middle, and one on each of its sides
const SPOTS = { B: [2, 1.9], G: [3, 0.95], P: [0, 1.9], R: [1, 0.95], W: [4, 1.9], Y: [2, 0] }

// Goes through the places from left to right and brings the right lantern to each. \`choose\` picks it, for the wrong answers.
const inOrder = (choose) => `
function fewestSwaps(now, plan) {
  const text = [...now];
  let swaps = 0;
  for (let i = 0; i < text.length; i++) {
    if (text[i] === plan[i]) continue;
    const fits = [];
    for (let j = i + 1; j < text.length; j++) if (text[j] === plan[i]) fits.push(j);
    const j = ${choose};
    [text[i], text[j]] = [text[j], text[i]];
    swaps++;
  }
  return swaps;
}
`

export default {
  rank: 15028,
  title: 'Fewest swaps between two texts with equal letters',
  known: ['cycle decomposition', 'breadth-first search', 'memoization'],
  also: ['k-similar strings', 'minimum swaps to turn one string into its anagram', 'swap letters with duplicates'],
  level: 'very hard',
  sections: ['strings', 'backtracking'],
  parts: { 'graph-search': 'states-as-points' },
  tags: ['graph', 'breadth-first search', 'cycle finding', 'memoization', 'string matching'],
  topics: ['graphs', 'graph-traversal', 'hash-tables'],
  about: 'A string of coloured lanterns hangs in the wrong order. How few swaps of two lanterns bring it into the planned one?',

  task: [
    'A string of lanterns hangs across a street. Each lantern has one of six colours, and the text `now` names them from left to right: `R` red, `G` green, `B` blue, `Y` yellow, `W` white and `P` pink. The text `plan` says how they are meant to hang. It has the same letters, each equally often, but usually in another order.',
    'In one swap you take down any two lanterns, however far apart they hang, and hang each of them in the place of the other. Lanterns of one colour look alike, so it does not matter which of them hangs where.',
    'Return the fewest swaps after which the string looks like `plan`. If it already does, that is 0.',
  ],
  call: {
    name: 'fewestSwaps',
    takes: {
      now: { type: 'string', label: 'How they hang now', least: 1, upTo: 40, most: 10, letters: 'RGBYWP', lettersSay: 'only the letters R, G, B, Y, W and P' },
      plan: { type: 'string', label: 'How they should hang', least: 1, upTo: 40, most: 10, letters: 'RGBYWP', lettersSay: 'only the letters R, G, B, Y, W and P' },
    },
    gives: 'int',
    valid: ({ now, plan }) => ([...now].sort().join('') === [...plan].sort().join('') ? undefined : 'Both texts need the same letters, each of them equally often.'),
  },
  examples: [
    { in: { now: 'RBWBPYGRG', plan: 'GRGWBRBPY' }, out: 6, why: 'Nine lanterns hang in a wrong place. Six swaps are enough if the right twins are chosen. Whoever always takes the first lantern that fits needs seven.' },
    { in: { now: 'PGWYWR', plan: 'WGPRWY' }, out: 2, why: 'Swap the pink one with the first white one, and the yellow one with the red one. The green one and the other white one stay where they are.' },
    { in: { now: 'WYW', plan: 'WYW' }, out: 0, why: 'Everything hangs as planned.' },
  ],
  limits: [
    { is: '1 to 40 lanterns', so: 'They can hang in more than a billion billion orders, so nobody can look at all of them.' },
    { is: 'Six colours', so: 'Many lanterns have twins. Which of them goes where is your choice, and a bad choice costs swaps.' },
  ],
  hints: [
    'If all colours were different, every wrong lantern would have one place where it belongs. Follow it there, look which lantern hangs in that place, and go on. What kind of path is that, and how many swaps does it take to put all of its lanterns right?',
    'Draw the colours as points, and for every wrong lantern an arrow from its colour to the colour that should hang there. Each colour gets as many arrows as it sends out. What does one swap do to the circles you can walk along these arrows?',
    'So you want to split the arrows into as many circles as possible. Two arrows that run against each other are always worth taking. For the rest, try every circle that one arrow is in. Do you need the places to recognize a tangle you have met before?',
  ],
  asks: {
    views: { string: { type: 'grid', look: 'table', label: 'above: as it hangs now, below: the plan' } },
    *steps({ now, plan }) {
      const n = now.length, wrong = wrongPlaces(now, plan)
      let text = now
      yield { say: 'Nine lanterns. The upper row hangs across the street, the lower one is the plan. Every single one is in a wrong place.', string: strings(now, plan, { bad: wrong.map((i) => [0, i]) }) }
      yield { say: 'The first place needs a green lantern. There are two of them, and both look the same.', string: strings(now, plan, { now: [[0, 0], [1, 0]], pair: range(0, n).filter((j) => now[j] === plan[0]).map((j) => [0, j]) }) }
      text = change(now, 0, 6)
      yield { say: 'One swap: red and green change places. Green hangs right now, red still does not. The swapped lanterns need not be neighbours.', string: strings(text, plan, { good: [[0, 0]], bad: [[0, 6]] }, [[[0, 6], [0, 0]]]) }
      yield { say: 'If each swap puts just one right, and the last one two, that makes eight swaps for nine lanterns.', string: strings(text, plan, { good: [[0, 0]], bad: range(1, n).map((i) => [0, i]) }) }
      yield { say: 'With well chosen twins three of the swaps put two lanterns right at once. Then six swaps do it, and five never will. The answer is 6.', string: strings(plan, plan, { good: range(0, n).map((i) => [0, i]) }) }
    },
  },
  hidden: [
    { name: 'One lantern', in: { now: 'P', plan: 'P' }, breaks: 'Making a swap before looking at the plan. There is nothing to swap with, and nothing is wrong.' },
    { name: 'A circle of four', in: { now: 'GWRY', plan: 'WRYG' }, breaks: 'Halving the number of wrong places. No single swap puts two of these four right, so three are needed.', catches: ['Believes that each swap puts two right'] },
    { name: 'The two ends', in: { now: 'YBBR', plan: 'RBBY' }, breaks: 'Moving lanterns only to the place beside them. That takes five steps, one swap of both ends is enough.', catches: ['Swaps neighbours only'] },
    { name: 'A twin that hangs right', in: { now: 'WYPYP', plan: 'PYWYP' }, breaks: 'Searching for a pink lantern from the right. The last one already hangs where it should.', catches: ['Takes the last lantern that fits'] },
    { name: 'The first one fits only half', in: { now: 'YRRB', plan: 'RBYR' }, breaks: 'Taking the first red lantern for the first place. The second one brings yellow home as well.', catches: ['Takes the first lantern that fits'] },
    { name: 'None for two at once', in: { now: 'PGWWR', plan: 'WWGRP' }, breaks: 'Looking one swap ahead. At the first place no swap puts two right, but the two white lanterns are not equally good.', catches: ['Puts two right if it can, else takes the first'] },
    { name: 'A triangle in the middle', in: { now: 'GBRPWGBYR', plan: 'YRPBGBWRG' }, breaks: 'Taking the circle red, green, blue because it is short. The six arrows around it make two more circles only if their neighbours are still there.', catches: ['Takes the shortest circles first'] },
    { name: 'Twenty lanterns', size: 20, make: 'random', breaks: 'Any rule that never looks further than the next swap. Twenty lanterns in six colours give it many chances to choose the wrong twin.', catches: ['Takes the first lantern that fits', 'Puts two right if it can, else takes the first'] },
    { name: 'Forty lanterns, by chance', size: 40, make: 'random', want: () => 19, breaks: 'Keeping all texts that come up. There are many millions of them before the plan is among them.', catches: ['ring-by-ring', 'Takes the first lantern that fits'] },
    { name: 'Forty lanterns, no direct swaps', size: 40, make: (r, n) => hang(r, ONE_WAY, n), want: () => 28, breaks: 'Hoping for swaps that put two right. At the beginning there is none, and the circles can be chosen in thousands of ways.', catches: ['ring-by-ring'] },
    { name: 'Forty lanterns, triangles', size: 40, make: (r, n) => hang(r, TRIANGLES, n), want: () => 26, breaks: 'Taking the first circle of three that turns up. Red, green and blue make one, and each time it is taken, three others fall apart.', catches: ['ring-by-ring', 'Takes the shortest circles first'] },
    { name: 'Thirty-nine lanterns, only threes', size: 39, make: (r, n) => hang(r, THREES, n), want: () => 26, breaks: 'Rolling a die for the twins and keeping the best of a hundred tries. Only about one try in five hundred finds all thirteen circles.', catches: ['ring-by-ring', 'Puts two right if it can, else takes the first'] },
    { name: 'Forty lanterns, two colours', size: 40, make: (r, n) => hang(r, 'RG '.repeat(20).trim(), n), want: () => 20, breaks: 'Keeping all texts that come up. With two colours every swap of a wrong pair is a good one, so nothing rules out any of the millions of texts.', catches: ['ring-by-ring'] },
    { name: 'Forty lanterns, one colour', size: 40, make: (r, n) => ({ now: 'B'.repeat(n), plan: 'B'.repeat(n) }), want: () => 0, breaks: 'Searching for a swap although the string is right from the start. All forty are blue.' },
  ],
  random(r, n = r.int(1, 8)) {
    const k = r.int(2, 6), now = range(0, n).map((i) => KINDS[n > 8 ? i % 6 : r.int(0, k - 1)])
    return { now: r.shuffle([...now]).join(''), plan: r.shuffle([...now]).join('') }
  },
  worst: (n) => { const at = range(0, n); return { now: at.map((i) => KINDS[i % 6]).join(''), plan: at.map((i) => KINDS[(n - 1 - i) % 6]).join('') } },

  approaches: [
    {
      id: 'ring-by-ring',
      name: 'Search all texts, one swap at a time',
      time: 'O(s · n²)', space: 'O(s · n)',
      growth: false,
      cost: 's is the number of texts that come up. With 20 lanterns that is a few thousand, and every two more make it about three times as many. With 40 it is far too many to keep.',
      idea: [
        'Every order of the lanterns is a point, and a swap leads from one to another. The fewest swaps are the fewest steps, so go outwards in rings: first all texts that are one swap away, then two, and so on.',
        'Not every swap is worth a try. Look at the **first wrong place**: it has to get its lantern some time, so let the next swap do that. Only the lanterns of the right colour that hang wrong themselves come into question.',
        'Keep all texts that were reached, so that none is looked at twice. The ring in which the plan turns up is the answer.',
      ],
      right: 'A best row of swaps puts the lanterns right in circles, and inside a circle one may begin at any place. So one of the best rows begins at the first wrong place, and the search tries every lantern that this row could bring there. A lantern that hangs right is never needed, because moving it away only joins it to a circle and costs one swap more. As the rings are complete, the plan cannot be reached in fewer swaps than the number of its ring.',
      use: 'For up to about 20 lanterns, with any number of colours. It also gives the swaps themselves when each text remembers where it came from.',
      views: { string: { type: 'grid', look: 'table', label: 'one text of this ring, and the plan' } },
      *steps({ now, plan }) {
        const n = now.length, known = new Set([now])
        let ring = [now], swaps = 0
        const right = (text) => range(0, n).filter((i) => text[i] === plan[i]).map((i) => [0, i])
        yield { at: 'begin', say: 'The search begins with the string as it hangs now. No swap has been made.', vars: { swaps: 0, texts: 1 }, string: strings(now, plan, { good: right(now) }) }
        while (!known.has(plan)) {
          const after = [], text = ring[0]
          let first = 0
          while (text[first] === plan[first]) first++
          const fits = range(first + 1, n).filter((j) => text[j] === plan[first] && text[j] !== plan[j])
          for (const t of ring) {
            let i = 0
            while (t[i] === plan[i]) i++
            for (let j = i + 1; j < n; j++) if (t[j] === plan[i] && t[j] !== plan[j]) { const other = change(t, i, j); if (!known.has(other)) { known.add(other); after.push(other) } }
          }
          const many = ring.length
          swaps++
          ring = after
          yield { at: ['ring', 'wrong', 'swap'], say: `${many > 1 ? `One of ${many} texts: its` : 'The'} first wrong place needs ${plan[first]}, and ${fits.length > 1 ? `${fits.length} lanterns fit` : 'one lantern fits'}. ${many > 1 ? `All together lead to ${some(after.length, 'new text')}.` : `That gives ${some(after.length, 'text')} after ${some(swaps, 'swap')}.`}`, vars: { swaps, texts: known.size }, string: strings(text, plan, { good: right(text), now: [[0, first], [1, first]], pair: fits.map((j) => [0, j]) }, fits.map((j) => [[0, j], [0, first]])) }
        }
        yield { at: 'end', say: swaps ? `The plan is among the texts after ${some(swaps, 'swap')}, and it was in no ring before.` : 'This text is the plan already, so the answer is 0.', vars: { swaps, texts: known.size }, string: strings(plan, plan, { good: range(0, n).map((i) => [0, i]) }) }
        return swaps
      },
      code: {
        python: `
def fewest_swaps(now, plan):
    ring, known, swaps = [now], {now}, 0               #@ begin
    while plan not in known:
        after = []
        swaps += 1                                     #@ ring
        for text in ring:
            i = 0
            while text[i] == plan[i]:
                i += 1
            need = plan[i]                             #@ wrong
            for j in range(i + 1, len(text)):
                if text[j] != need or plan[j] == need:
                    continue
                other = text[:i] + need + text[i + 1:j] + text[i] + text[j + 1:]    #@ swap
                if other not in known:
                    known.add(other)
                    after.append(other)
        ring = after
    return swaps                                       #@ end
`,
        js: `
function fewestSwaps(now, plan) {
  const known = new Set([now]);                        //@ begin
  let ring = [now], swaps = 0;                         //@ begin
  while (!known.has(plan)) {
    const after = [];
    swaps++;                                           //@ ring
    for (const text of ring) {
      let i = 0;
      while (text[i] === plan[i]) i++;
      const need = plan[i];                            //@ wrong
      for (let j = i + 1; j < text.length; j++) {
        if (text[j] !== need || plan[j] === need) continue;
        const middle = text.slice(i + 1, j);           //@ swap
        const other = text.slice(0, i) + need + middle + text[i] + text.slice(j + 1);    //@ swap
        if (known.has(other)) continue;
        known.add(other);
        after.push(other);
      }
    }
    ring = after;
  }
  return swaps;                                        //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int fewestSwaps(String now, String plan) {
    Set<String> known = new HashSet<>(List.of(now));   //@ begin
    List<String> ring = List.of(now);                  //@ begin
    int swaps = 0;                                     //@ begin
    while (!known.contains(plan)) {
      List<String> after = new ArrayList<>();
      swaps++;                                         //@ ring
      for (String text : ring) {
        int i = 0;
        while (text.charAt(i) == plan.charAt(i)) i++;
        char need = plan.charAt(i);                    //@ wrong
        for (int j = i + 1; j < text.length(); j++) {
          if (text.charAt(j) != need || plan.charAt(j) == need) continue;
          char[] letters = text.toCharArray();         //@ swap
          letters[j] = letters[i];                     //@ swap
          letters[i] = need;                           //@ swap
          String other = new String(letters);
          if (known.add(other)) after.add(other);
        }
      }
      ring = after;
    }
    return swaps;                                      //@ end
  }
}
`,
        cpp: `
#include <string>
#include <unordered_set>
#include <vector>
using namespace std;

int fewestSwaps(const string& now, const string& plan) {
  unordered_set<string> known = {now};                 //@ begin
  vector<string> ring = {now};                         //@ begin
  int swaps = 0;                                       //@ begin
  while (!known.count(plan)) {
    vector<string> after;
    swaps++;                                           //@ ring
    for (const string& text : ring) {
      size_t i = 0;
      while (text[i] == plan[i]) i++;
      const char need = plan[i];                       //@ wrong
      for (size_t j = i + 1; j < text.size(); j++) {
        if (text[j] != need || plan[j] == need) continue;
        string other = text;                           //@ swap
        swap(other[i], other[j]);                      //@ swap
        if (known.insert(other).second) after.push_back(other);
      }
    }
    ring = after;
  }
  return swaps;                                        //@ end
}
`,
      },
    },
    {
      id: 'most-circles',
      name: 'Split the arrows into the most circles',
      time: 'O(r · c)', space: 'O(r)',
      growth: false,
      cost: 'r is the number of different rests that come up, c the number of circles through one arrow, at most 65 with six colours. In the hardest case we found for 40 lanterns r is about 7,000.',
      idea: [
        'Draw the colours as points. Each lantern that hangs wrong is an arrow from its own colour to the colour that belongs in its place. As both texts have the same letters, as many arrows leave a colour as arrive there, so all arrows can be split into **circles**.',
        'A circle of five arrows is put right with four swaps: each swap brings one lantern home, and the last one brings two. So every circle saves one swap, and the answer is the number of arrows minus the largest number of circles.',
        'Equal colours leave the choice how to split. Two arrows that run against each other are a circle of two, and taking it is never wrong. For the rest take the first arrow that is left, try every circle it is in, and split what remains in the same way.',
        'Where a lantern hangs plays no part any more, just **how many arrows of each kind** are left. That makes few different rests, and each is worked out once.',
      ],
      right: 'Take any row of swaps that ends at the plan. It decides which lantern goes to which place, and so how the arrows join into circles. A swap exchanges the ends of two arrows, which cuts one circle in two or joins two to one. So it adds one circle at most, and in the end every lantern is a circle of its own. From c circles of m arrows that takes at least m − c swaps, and circle by circle it takes exactly that many. Opposite arrows may be paired at once: if they were in two circles, the two remains close to one circle, so their number stays the same.',
      use: 'When there are few kinds of things but many of each. Then count kinds and not places.',
      views: { tangle: { type: 'graph', directed: true, label: 'hangs there → belongs there' }, circles: { type: 'set', label: 'circles taken out' } },
      *steps({ now, plan }) {
        const k = KINDS.length, left = Array(k * k).fill(0), wrong = wrongPlaces(now, plan), known = new Map(), taken = [], shown = () => [...new Set(taken)].map((c) => { const times = taken.filter((x) => x === c).length; return times > 1 ? `${times} × ${c}` : c })
        for (const i of wrong) left[KINDS.indexOf(now[i]) * k + KINDS.indexOf(plan[i])]++
        const nodes = [...KINDS].filter((c) => now.includes(c)), kinds = left.map((v, e) => (v ? e : -1)).filter((e) => e >= 0), all = [...left]
        const line = (e) => [nodes.indexOf(KINDS[Math.floor(e / k)]), nodes.indexOf(KINDS[e % k])]
        const edges = kinds.map((e) => (all[e] > 1 ? [...line(e), all[e]] : line(e)))
        const linesOf = (c) => [...c].map((x, i) => [nodes.indexOf(x), nodes.indexOf(c[(i + 1) % c.length])])
        const sum = () => left.reduce((a, b) => a + b, 0)
        const draw = (at, say, lit, vars = {}, tone = {}) => ({ at, say, vars, tangle: { nodes, edges, ...(nodes.length === k ? { pos: nodes.map((c) => SPOTS[c]) } : {}), tone, paths: { ...lit, gone: kinds.filter((e) => !left[e] && !(lit.now ?? []).some((l) => String(l) === String(line(e)))).map(line) } }, circles: { cells: shown() } })
        yield draw(wrong.length ? 'arrow' : [], wrong.length ? `${some(wrong.length, 'lantern')} ${wrong.length === 1 ? 'hangs' : 'hang'} wrong, which makes ${wrong.length} arrows. Each colour gets as many as it sends out.` : 'No lantern hangs wrong, so there are no arrows.', { pair: kinds.map(line) }, { arrows: wrong.length })
        let pairs = 0
        const both = []
        for (let a = 0; a < k; a++) for (let b = 0; b < a; b++) { const t = Math.min(left[a * k + b], left[b * k + a]); pairs += t; left[a * k + b] -= t; left[b * k + a] -= t; for (let i = 0; i < t; i++) { both.push(`${KINDS[b]}${KINDS[a]}`); taken.push(`${KINDS[b]}${KINDS[a]}`) } }
        yield draw('pair', pairs ? `${some(pairs, 'pair')} of arrows ${pairs === 1 ? 'runs' : 'run'} against each other. One swap puts both lanterns of a pair right, so take ${pairs === 1 ? 'it' : 'them'} out.` : 'No two arrows run against each other. So no swap puts two right at the beginning.', { now: both.flatMap(linesOf) }, { arrows: wrong.length, pairs })
        const most = function* () {
          const key = left.join()
          if (known.has(key)) { yield draw([], `These ${sum()} arrows were left before: they give ${some(known.get(key), 'circle')}.`, { kept: kinds.filter((e) => left[e]).map(line) }, { arrows: wrong.length, pairs }); return known.get(key) }
          const first = left.findIndex((v) => v > 0)
          if (first < 0) return 0
          const start = Math.floor(first / k), found = []
          const walk = (path) => { const at = path.at(-1); if (at === start) { found.push(path.slice(0, -1)); return } for (let to = 0; to < k; to++) if (left[at * k + to] && !path.slice(1).includes(to)) { left[at * k + to]--; walk([...path, to]); left[at * k + to]++ } }
          left[first]--
          walk([start, first % k])
          left[first]++
          let best = 0
          for (const [i, circle] of found.entries()) {
            const name = circle.map((x) => KINDS[x]).join(''), es = circle.map((x, j) => x * k + circle[(j + 1) % circle.length])
            for (const e of es) left[e]--
            const rest = sum(), arrow = `${KINDS[start]} to ${KINDS[first % k]}`
            yield draw(i ? 'circle' : ['first', 'circle'], `${i ? `The arrow from ${arrow} is in another circle as well:` : `The first arrow left goes from ${arrow}. It is in the circle`} ${[...name].join(', ')}. Take it out, and ${rest ? `${rest} are left` : 'nothing is left'}.`, { now: linesOf(name) }, { arrows: wrong.length, pairs })
            taken.push(name)
            const count = 1 + (yield* most())
            const better = count > best
            if (found.length > 1) yield draw('best', `With ${[...name].join(', ')} first, ${some(rest + es.length, 'arrow')} make ${some(count, 'circle')}${i ? (better ? `, more than the ${best} from before.` : ', which is no better.') : '.'}`, { kept: linesOf(name) }, { arrows: wrong.length, pairs, best: Math.max(best, count) })
            taken.pop()
            best = Math.max(best, count)
            for (const e of es) left[e]++
          }
          known.set(key, best)
          return best
        }
        const rest = yield* most()
        yield draw('end', `${wrong.length} arrows and ${some(pairs + rest, 'circle')}: ${wrong.length} − ${pairs + rest} = ${some(wrong.length - pairs - rest, 'swap')}.`, { good: kinds.map(line) }, { arrows: wrong.length, pairs })
        return wrong.length - pairs - rest
      },
      code: {
        python: `
def fewest_swaps(now, plan):
    k, left, known = 6, [0] * 36, {}
    arrows = pairs = 0
    for a, b in zip(now, plan):
        if a != b:
            left['BGPRWY'.index(a) * k + 'BGPRWY'.index(b)] += 1    #@ arrow
            arrows += 1                                #@ arrow
    for a in range(k):
        for b in range(a):
            both = min(left[a * k + b], left[b * k + a])            #@ pair
            left[a * k + b] -= both                    #@ pair
            left[b * k + a] -= both                    #@ pair
            pairs += both                              #@ pair

    def most():
        key = tuple(left)
        if key in known:
            return known[key]
        if not any(left):
            return 0
        first = next(i for i in range(k * k) if left[i])
        start, used, best = first // k, [False] * k, 0

        def walk(at):
            nonlocal best
            if at == start:
                count = 1 + most()                     #@ circle
                best = max(best, count)                #@ best
                return
            used[at] = True
            for to in range(k):
                if left[at * k + to] and not used[to]:
                    left[at * k + to] -= 1
                    walk(to)
                    left[at * k + to] += 1
            used[at] = False

        left[first] -= 1                               #@ first
        walk(first % k)                                #@ first
        left[first] += 1
        known[key] = best
        return best

    return arrows - pairs - most()                     #@ end
`,
        js: `
function fewestSwaps(now, plan) {
  const k = 6, left = Array(k * k).fill(0), known = new Map();
  const place = (colour) => 'BGPRWY'.indexOf(colour);
  let arrows = 0, pairs = 0;
  for (let i = 0; i < now.length; i++) {
    if (now[i] === plan[i]) continue;
    left[place(now[i]) * k + place(plan[i])]++;        //@ arrow
    arrows++;                                          //@ arrow
  }
  for (let a = 0; a < k; a++) {
    for (let b = 0; b < a; b++) {
      const both = Math.min(left[a * k + b], left[b * k + a]);    //@ pair
      left[a * k + b] -= both;                         //@ pair
      left[b * k + a] -= both;                         //@ pair
      pairs += both;                                   //@ pair
    }
  }
  const most = () => {
    const key = left.join();
    if (known.has(key)) return known.get(key);
    const first = left.findIndex((count) => count > 0);
    if (first < 0) return 0;
    const start = Math.floor(first / k), used = Array(k).fill(false);
    let best = 0;
    const walk = (at) => {
      if (at === start) {
        const count = 1 + most();                      //@ circle
        best = Math.max(best, count);                  //@ best
        return;
      }
      used[at] = true;
      for (let to = 0; to < k; to++) {
        if (left[at * k + to] === 0 || used[to]) continue;
        left[at * k + to]--;
        walk(to);
        left[at * k + to]++;
      }
      used[at] = false;
    };
    left[first]--;                                     //@ first
    walk(first % k);                                   //@ first
    left[first]++;
    known.set(key, best);
    return best;
  };
  return arrows - pairs - most();                      //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static final int K = 6;
  static int[] left;
  static Map<String, Integer> known;

  // Walks on from one colour. Gives the most circles if this one ends at start.
  static int walk(int at, int start, boolean[] used) {
    int best = 0;
    if (at == start) {
      int count = 1 + most();                          //@ circle
      best = Math.max(best, count);                    //@ best
      return best;
    }
    used[at] = true;
    for (int to = 0; to < K; to++) {
      if (left[at * K + to] == 0 || used[to]) continue;
      left[at * K + to]--;
      best = Math.max(best, walk(to, start, used));
      left[at * K + to]++;
    }
    used[at] = false;
    return best;
  }

  static int most() {
    String key = Arrays.toString(left);
    if (known.containsKey(key)) return known.get(key);
    int first = 0;
    while (first < K * K && left[first] == 0) first++;
    if (first == K * K) return 0;
    left[first]--;                                     //@ first
    int best = walk(first % K, first / K, new boolean[K]);    //@ first
    left[first]++;
    known.put(key, best);
    return best;
  }

  static int fewestSwaps(String now, String plan) {
    left = new int[K * K];
    known = new HashMap<>();
    int arrows = 0, pairs = 0;
    for (int i = 0; i < now.length(); i++) {
      int a = "BGPRWY".indexOf(now.charAt(i)), b = "BGPRWY".indexOf(plan.charAt(i));
      if (a == b) continue;
      left[a * K + b]++;                               //@ arrow
      arrows++;                                        //@ arrow
    }
    for (int a = 0; a < K; a++) {
      for (int b = 0; b < a; b++) {
        int both = Math.min(left[a * K + b], left[b * K + a]);    //@ pair
        left[a * K + b] -= both;                       //@ pair
        left[b * K + a] -= both;                       //@ pair
        pairs += both;                                 //@ pair
      }
    }
    return arrows - pairs - most();                    //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <map>
#include <string>
#include <vector>
using namespace std;

const int K = 6;

struct Tangle {
  vector<int> left = vector<int>(K * K, 0);
  map<vector<int>, int> known;

  // Walks on from one colour. Gives the most circles if this one ends at start.
  int walk(int at, int start, vector<bool>& used) {
    int best = 0;
    if (at == start) {
      const int count = 1 + most();                    //@ circle
      best = max(best, count);                         //@ best
      return best;
    }
    used[at] = true;
    for (int to = 0; to < K; to++) {
      if (left[at * K + to] == 0 || used[to]) continue;
      left[at * K + to]--;
      best = max(best, walk(to, start, used));
      left[at * K + to]++;
    }
    used[at] = false;
    return best;
  }

  int most() {
    const auto old = known.find(left);
    if (old != known.end()) return old->second;
    int first = 0;
    while (first < K * K && left[first] == 0) first++;
    if (first == K * K) return 0;
    vector<bool> used(K, false);
    left[first]--;                                     //@ first
    const int best = walk(first % K, first / K, used); //@ first
    left[first]++;
    return known[left] = best;
  }
};

int fewestSwaps(const string& now, const string& plan) {
  const string kinds = "BGPRWY";
  Tangle tangle;
  vector<int>& left = tangle.left;
  int arrows = 0, pairs = 0;
  for (size_t i = 0; i < now.size(); i++) {
    if (now[i] == plan[i]) continue;
    left[kinds.find(now[i]) * K + kinds.find(plan[i])]++;    //@ arrow
    arrows++;                                          //@ arrow
  }
  for (int a = 0; a < K; a++) {
    for (int b = 0; b < a; b++) {
      const int both = min(left[a * K + b], left[b * K + a]);    //@ pair
      left[a * K + b] -= both;                         //@ pair
      left[b * K + a] -= both;                         //@ pair
      pairs += both;                                   //@ pair
    }
  }
  return arrows - pairs - tangle.most();               //@ end
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Takes the first lantern that fits', js: inOrder('fits.find((x) => plan[x] !== text[x])') },
    { name: 'Puts two right if it can, else takes the first', js: inOrder('fits.find((x) => plan[x] === text[i]) ?? fits.find((x) => plan[x] !== text[x])') },
    { name: 'Takes the last lantern that fits', js: inOrder('fits.at(-1)') },
    {
      name: 'Takes the shortest circles first',
      js: `
function fewestSwaps(now, plan) {
  const left = {}, kinds = [...new Set(now)].sort();
  let arrows = 0, circles = 0;
  for (let i = 0; i < now.length; i++) if (now[i] !== plan[i]) { left[now[i] + plan[i]] = (left[now[i] + plan[i]] ?? 0) + 1; arrows++; }
  const find = (path, size) => {
    const at = path[path.length - 1];
    if (path.length === size) return left[at + path[0]] ? path : null;
    for (const to of kinds) if (left[at + to] && !path.includes(to)) { const whole = find(path + to, size); if (whole) return whole; }
    return null;
  };
  let rest = arrows;
  for (let size = 2; rest > 0; size++) {
    for (const start of kinds) {
      for (let circle = find(start, size); circle; circle = find(start, size)) {
        for (let i = 0; i < size; i++) left[circle[i] + circle[(i + 1) % size]]--;
        rest -= size;
        circles++;
      }
    }
  }
  return arrows - circles;
}
`,
    },
    {
      name: 'Believes that each swap puts two right',
      js: `
function fewestSwaps(now, plan) {
  let wrong = 0;
  for (let i = 0; i < now.length; i++) if (now[i] !== plan[i]) wrong++;
  return Math.ceil(wrong / 2);
}
`,
    },
    {
      name: 'Swaps neighbours only',
      js: `
function fewestSwaps(now, plan) {
  const text = [...now];
  let swaps = 0;
  for (let i = 0; i < text.length; i++) {
    let j = i;
    while (text[j] !== plan[i]) j++;
    swaps += j - i;
    text.splice(i, 0, text.splice(j, 1)[0]);
  }
  return swaps;
}
`,
    },
  ],
  mistakes: [
    { title: 'Any lantern of the right colour', text: 'Twins look alike, but they hang in different places. Bringing one of them here sends the lantern that hung here to the old place of that twin, and only one of the two places may be the right one for it.', wrong: 'Takes the first lantern that fits', shows: { now: 'WGGP', plan: 'GPWG' } },
    { title: 'Looking just one swap ahead', text: 'If some swap puts two lanterns right, take it, that is never wrong. But when there is none, the first lantern that fits is a guess, and a bad guess joins circles that could have stayed apart.', wrong: 'Puts two right if it can, else takes the first', shows: { now: 'YBGGR', plan: 'GGBRY' } },
    { title: 'Circles of three are not always good', text: 'Short circles are what you want, but not each of them. Here red, green and blue make a circle of three. Once it is gone, the other six arrows are one large circle. Leave it alone, and the nine arrows fall into three circles of three.', wrong: 'Takes the shortest circles first', shows: { now: 'RYGWPBRBG', plan: 'GRYGBRPWB' } },
    { title: 'Taking a lantern away from its right place', text: 'A lantern that hangs right has no arrow. Whoever uses it draws it into a circle, and the circle then takes one swap more.', wrong: 'Takes the last lantern that fits', shows: { now: 'RYBY', plan: 'YRBY' } },
  ],
  questions: [
    { q: 'Why does a circle of k lanterns take k − 1 swaps?', a: 'Each swap inside a circle can bring one lantern home, and the circle gets shorter by one. When two are left, a single swap puts both right. Fewer are not possible, because one swap splits off at most one circle, and in the end every lantern has to be one of its own.' },
    { q: 'And if all letters were different?', a: 'Then every lantern has exactly one place, the circles are given, and counting them is a single walk through the text. The equal letters are the whole difficulty.' },
    { q: 'From when on does the choice of circles matter?', a: 'Once all pairs are taken out, every circle has three arrows at least. So with fewer than nine arrows there are two circles at most, and every split into circles that pass no colour twice gives the same number. With nine arrows it can be three or only two, as in the first example.' },
    { q: 'Can I remember sets of places with a bitmask?', a: 'Yes. Take the arrows out one after the other and count how often the rest is balanced, for every set of places. That needs 2ⁿ sets, which works for about 20 lanterns but not for 40. Counting arrows of each kind treats all sets that differ only in twins as one.' },
    { q: 'Why are there so few different rests?', a: 'With six colours there are 15 pairs of colours, and after the opposite arrows are gone each pair has arrows in one direction only. A rest is balanced too, so most combinations of 15 numbers never come up.' },
  ],
  related: ['fewest-swaps-to-sort', 'fewest-neighbour-swaps-between-two-texts', 'word-ladder', 'cheapest-swaps-to-sort', 'push-a-crate-to-its-place'],
}
