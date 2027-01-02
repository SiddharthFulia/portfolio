const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const some = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`

/** The rings in which the notes lead, each from its smallest chair on. */
function ringsOf(later) {
  const seen = new Set(), rings = []
  later.forEach((_, i) => {
    if (seen.has(i)) return
    const ring = []
    for (let at = i; !seen.has(at); at = later[at]) { seen.add(at); ring.push(at) }
    rings.push(ring)
  })
  return rings
}
/** Notes whose rings have these lengths, over chairs in any order. */
function notes(r, sizes) {
  const chairs = r.shuffle(range(0, sizes.reduce((a, b) => a + b, 0))), later = []
  let first = 0
  for (const size of sizes) {
    for (let j = 0; j < size; j++) later[chairs[first + j]] = chairs[first + ((j + 1) % size)]
    first += size
  }
  return { later }
}
/** Every ring as a circle, side by side, and a new line when the picture gets too wide. */
function places(later) {
  const pos = [], rows = [[]]
  for (const ring of ringsOf(later)) {
    const size = ring.length, r = size < 2 ? 0 : 0.58 / Math.sin(Math.PI / size), half = size < 3 ? 0 : r
    const wide = rows[rows.length - 1].reduce((sum, one) => sum + 2 * one.half + 1.1, 0)
    if (wide && wide + 2 * half > 4.9) rows.push([])
    rows[rows.length - 1].push({ ring, r, half })
  }
  let y = 0
  for (const row of rows) {
    const high = Math.max(...row.map((one) => one.r))
    let x = 0
    for (const { ring, r, half } of row) {
      ring.forEach((c, j) => { const turn = -Math.PI / 2 + (2 * Math.PI * j) / ring.length; pos[c] = [x + half + r * Math.cos(turn), y + high + r * Math.sin(turn)] })
      x += 2 * half + 1.1
    }
    y += 2 * high + 1
  }
  return pos
}
const NOTES = { type: 'graph', directed: true, label: 'the notes: where two bells lead' }
const RULE = { type: 'graph', directed: true, label: 'the rule: where one bell leads' }
/** Both pictures, with the chairs at the same places. */
function pictures(later) {
  const pos = places(later), nodes = range(0, later.length)
  return (rule, tone = {}, fresh = []) => ({
    later: { nodes, pos, edges: later.map((b, a) => [a, b]), tone },
    rule: { nodes, pos, edges: rule.flatMap((b, a) => (b < 0 ? [] : [[a, b]])), tone, paths: { good: fresh.map((a) => [a, rule[a]]) } },
  })
}

/** A right answer as a text, and the wrong ones are this text with one place changed. */
const LACE = `
function findRule(later) {
  const n = later.length, rule = Array(n).fill(-1), seen = Array(n).fill(false), waiting = new Map();
  for (let chair = 0; chair < n; chair++) {
    if (seen[chair]) continue;
    const ring = [];
    for (let at = chair; !seen[at]; at = later[at]) { seen[at] = true; ring.push(at); }
    const size = ring.length;
    if (size % 2 === 1) {
      const ahead = (size + 1) / 2;
      for (let j = 0; j < size; j++) rule[ring[j]] = ring[(j + ahead) % size];
    } else if (waiting.has(size)) {
      const other = waiting.get(size);
      waiting.delete(size);
      for (let j = 0; j < size; j++) {
        rule[other[j]] = ring[j];
        rule[ring[j]] = other[(j + 1) % size];
      }
    } else waiting.set(size, ring);
  }
  return waiting.size ? [] : rule;
}
`
const but = (...changes) => changes.reduce((text, [old, now]) => text.split(old).join(now), LACE)

export default {
  rank: 9037,
  title: 'Arrows whose double step is known',
  known: ['Square root of a permutation', 'cycle decomposition'],
  also: ['find a permutation whose square is given', 'undo applying a permutation twice', 'permutation p with p(p(i)) = q(i)'],
  level: 'very hard',
  sections: ['graph-search', 'number-theory'],
  parts: { 'linked-lists': 'rings', 'graph-search': 'cycles' },
  tags: ['cycle finding', 'graph', 'maths'],
  topics: [],
  about: 'At each bell everybody changes the chair by a fixed rule. You know only where two bells lead. Find the rule, or say there is none.',

  task: [
    'Some friends sit on chairs with the numbers 0, 1, 2 and so on. At each bell whoever sits on chair `i` goes to chair `rule[i]`, or stays if that is the same chair. The rule is always the same, and after each bell there is again one person on every chair.',
    'The rule has been lost. What is left are notes from an evening with **two** bells: whoever sat on chair `i` at the beginning sat on chair `later[i]` at the end.',
    'Return a rule that fits the notes, as a list with one chair for each chair. If several rules fit, any of them is right. If none fits, return an empty list.',
  ],
  call: {
    name: 'findRule',
    takes: { later: { type: 'int[]', label: 'Chair after two bells', min: 0, max: 199999, least: 1, upTo: 200000, most: 9 } },
    gives: 'int[]',
    valid: ({ later }) => (later.some((x) => x >= later.length) || new Set(later).size < later.length ? `Each chair from 0 to ${later.length - 1} has to stand in the notes exactly once.` : undefined),
  },
  same: (got, want, { later }) => (want.length === 0 ? got.length === 0 : got.length === later.length && got.every((to, i) => to >= 0 && to < later.length && got[to] === later[i])),
  examples: [
    { in: { later: [3, 4, 6, 7, 0, 8, 2, 1, 5] }, out: [1, 3, 5, 4, 7, 6, 8, 0, 2], why: 'Try it with chair 0: the first bell leads to chair 1, and from there the second one leads to chair 3. That is what the notes say, and it is so for all nine chairs.' },
    { in: { later: [2, 1, 4, 0, 3] }, out: [], why: 'Chair 1 stays, but 0, 2, 4, 3 form a ring of four. No rule turns it by one place in two equal steps.' },
    { in: { later: [0, 1] }, out: [0, 1], why: 'After two bells both are back. Either nobody ever moves, or the two change places each time: [1, 0] is right as well.' },
  ],
  limits: [
    { is: '1 to 200,000 chairs', so: 'Trying every goal for every chair, and following each try until it fails, can be 10 billion steps.' },
    { is: 'After each bell every chair is taken', so: 'So the arrows of the rule, and those of the notes too, form rings. No arrow runs into a side road.' },
  ],
  hints: [
    'Draw a ring of five arrows and go along it in double steps. Then do the same with a ring of six. What happens to the rings?',
    'A ring of odd length stays one ring, only in another order. How many double steps along it make one single step?',
    'A ring of even length falls into two halves of the same length. So where in the notes can a ring of even length come from, and what has to be there besides?',
  ],
  asks: {
    views: { later: NOTES, rule: RULE },
    *steps({ later }) {
      const draw = pictures(later), rule = [1, 3, 5, 4, 7, 6, 8, 0, 2], none = rule.map(() => -1)
      const fit = rule.every((to, i) => rule[to] === later[i])
      yield { say: `${some(later.length, 'chair')}. The notes say where two bells lead, for example from chair 0 to chair ${later[0]}.`, ...draw(none, { now: [0, later[0]] }) }
      if (!fit) return
      yield { say: 'The rule is what you look for. If one bell leads from 0 to 1, the next one has to lead from 1 to 3.', ...draw(rule.map((to, i) => (i < 2 ? to : -1)), { now: [0, 3], pair: [1] }, [0, 1]) }
      yield { say: 'The direct arrow from 0 to 3 is no rule: a second bell would lead on to 7.', ...draw(later.map((to, i) => (i === 0 || i === 3 ? to : -1)), { now: [0, 3], bad: [7] }) }
      yield { say: 'This rule fits all notes: any two arrows in a row are one arrow above.', ...draw(rule, {}, range(0, 9)) }
    },
  },
  hidden: [
    { name: 'One chair', in: { later: [0] }, breaks: 'Returning an empty list for the smallest input. The person stays, and that is a rule: [0].' },
    { name: 'A ring of three', in: { later: [1, 2, 0] }, breaks: 'Walking one place too few. In a ring of three you have to go two places ahead, not one.', catches: ['Goes one place too few in an odd ring', 'Weaves odd rings too and gives up on a lonely one'] },
    { name: 'Everybody is back', in: { later: [0, 1, 2, 3, 4] }, breaks: 'Looking for a partner for everyone who stays. Five cannot be paired, and nobody needs a partner here.', catches: ['Weaves odd rings too and gives up on a lonely one'] },
    { name: 'Three rings of three', in: { later: [1, 2, 0, 4, 5, 3, 7, 8, 6] }, breaks: 'Pairing odd rings of the same length and saying that there is no rule because one is left.', catches: ['Weaves odd rings too and gives up on a lonely one', 'Goes one place too few in an odd ring'] },
    { name: 'Two rings of four', in: { later: [1, 2, 3, 0, 5, 6, 7, 4] }, breaks: 'Believing that an even ring is always the end. Two of the same length can be woven into one ring of eight.', catches: ['Gives up at the first even ring', 'Turns every ring by itself', 'Leads back to the same chair when weaving'] },
    { name: 'A ring of two and a ring of four', in: { later: [1, 0, 3, 4, 5, 2] }, breaks: 'Weaving two even rings without looking at their length. 2 and 4 do not fit together, so there is no rule.', catches: ['Weaves even rings of any length', 'Turns every ring by itself', 'Overlooks an even ring without a partner'] },
    { name: 'Three rings of two', in: { later: [1, 0, 3, 2, 5, 4] }, breaks: 'Forgetting to look for rings that are left. Two can be woven, the third one finds no partner.', catches: ['Overlooks an even ring without a partner', 'Turns every ring by itself'] },
    { name: 'Two thousand chairs by chance', size: 2000, make: 'random', breaks: 'Any slip where rings of many lengths stand side by side.', catches: ['Gives up at the first even ring', 'Turns every ring by itself'] },
    { name: 'Largest size, one odd ring', size: 199999, make: (r, n) => notes(r, n % 2 ? [n] : [n - 1, 1]), breaks: 'Trying one goal after the other. In a ring of 199,999 only a single one is right, and a wrong one often fails only after thousands of steps.', catches: ['guess-and-follow', 'Goes one place too few in an odd ring', 'Weaves odd rings too and gives up on a lonely one'] },
    { name: 'Largest size, one even ring', size: 200000, make: 'worst', want: () => [], breaks: 'Trying all goals although none can be right. A ring of 200,000 without a partner has no rule.', catches: ['guess-and-follow', 'Turns every ring by itself', 'Overlooks an even ring without a partner'] },
    { name: 'Largest size, each even length twice', size: 200000, make(r, n) {
      const sizes = []
      let left = n
      for (let size = 2; 2 * size <= left; size += 2) { sizes.push(size, size); left -= 2 * size }
      return notes(r, [...sizes, ...Array(left).fill(1)])
    }, breaks: 'Weaving even rings in the order in which they turn up. There are more than 300 lengths, and each ring has exactly one partner.', catches: ['Weaves even rings of any length', 'Gives up at the first even ring'], near: ['guess-and-follow'] },
    { name: 'Largest size, every length once', size: 200000, make(r, n) {
      const sizes = []
      let left = n
      for (let size = 1; size <= left; size++) { sizes.push(size); left -= size }
      return notes(r, [...sizes, ...Array(left).fill(1)])
    }, want: () => [], breaks: 'Overlooking a ring that has no partner. No two even rings have the same length, so there is no rule.', catches: ['Overlooks an even ring without a partner'], near: ['guess-and-follow'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Searching the goals of long rings by trying. The notes come from a real rule, so there is an answer.', catches: ['guess-and-follow'] },
  ],
  random(r, n = r.int(1, 9)) {
    const rule = r.shuffle(range(0, n))
    return { later: n > 9 || r.chance(0.65) ? rule.map((to) => rule[to]) : rule }
  },
  worst(n) {
    const size = n - (n % 2)
    return { later: range(0, n).map((i) => (i >= size ? i : (i + 1) % size)) }
  },

  approaches: [
    {
      id: 'guess-and-follow',
      name: 'Guess one arrow and follow what it forces',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For a chair up to n goals are tried, and a wrong one can be found out after up to n steps. In one ring of 200,000 chairs that makes more than 10 billion steps.',
      idea: [
        'If one bell leads from `a` to `b`, the next one has to lead from `b` to `later[a]`, because that is where two bells end. So a single arrow forces the next one, that one the one after it, and so on.',
        'Take a chair without an arrow and try the goals one after the other. Follow the forced arrows until you come to a chair that has one already. If it is the arrow you need, the ring is closed. If not, take all these arrows back and try the next goal.',
      ],
      right: 'Nothing is left out: every goal is tried, and after it each arrow is forced. A closed ring may stay for good. If the chair had another goal in some rule, two rings that were left without a partner by this choice are equally long as well, so they can take each other.',
      use: 'For a few hundred chairs, and to check the faster way. It needs no thought about rings.',
      views: { later: NOTES, rule: RULE },
      *steps({ later }) {
        const n = later.length, draw = pictures(later), rule = Array(n).fill(-1)
        yield { at: 'begin', say: `No arrow of the rule is known. Take the first chair and try where it could lead.`, ...draw(rule) }
        for (let chair = 0; chair < n; chair++) {
          if (rule[chair] !== -1) continue
          let fits = false
          for (let to = chair; to < n && !fits; to++) {
            if (rule[to] !== -1) continue
            const trail = []
            let a = chair, b = to
            while (rule[a] === -1) { rule[a] = b; trail.push(a); [a, b] = [b, later[a]] }
            fits = rule[a] === b
            if (!fits) {
              yield { at: ['guess', 'follow', 'undo'], say: to === chair ? `Does ${chair} stay? Then it is still on ${chair} after two bells, but the notes say ${later[chair]}.` : `Try ${chair} to ${to}. That forces more arrows, until ${a} would need two: to ${rule[a]} and to ${b}. Take them back.`, ...draw([...rule], { bad: [a], now: trail.filter((c) => c !== a) }) }
              for (const c of trail) rule[c] = -1
              continue
            }
            if (trail.length === 1) { yield { at: ['guess', 'follow', 'closed'], say: `Does ${chair} stay? Yes, the notes lead from ${chair} to ${chair} as well.`, ...draw([...rule], { now: [chair] }, [chair]) }; continue }
            const only = (k) => rule.map((x, i) => (trail.indexOf(i) >= k ? -1 : x))
            yield { at: ['guess', 'follow'], say: `Try ${chair} to ${to}. Two bells lead from ${chair} to ${later[chair]}, so ${to} has to go to ${later[chair]}.`, ...draw(only(2), { now: [chair, to], pair: [later[chair]] }, trail.slice(0, 2)) }
            yield { at: ['follow', 'closed'], say: `${trail.length > 2 ? `Each arrow forces the next: ${trail.slice(2).map((c) => `${c} to ${rule[c]}`).join(', ')}` : 'Nothing else is forced'}. The ring is closed without a contradiction.`, ...draw([...rule], { now: trail }, trail) }
          }
          if (!fits) { yield { at: 'none', say: `No goal is left for chair ${chair}. So no rule fits.`, ...draw([...rule], { bad: [chair] }) }; return [] }
        }
        yield { at: 'end', say: 'Every chair has its arrow. Return the rule.', ...draw([...rule], {}, range(0, n)) }
        return rule
      },
      code: {
        python: `
def find_rule(later):
    n = len(later)
    rule = [-1] * n                            #@ begin
    for chair in range(n):
        if rule[chair] != -1:
            continue
        fits = False
        for goal in range(chair, n):
            if rule[goal] != -1:
                continue
            a, b, trail = chair, goal, []      #@ guess
            while rule[a] == -1:
                rule[a] = b                    #@ follow
                trail.append(a)                #@ follow
                a, b = b, later[a]             #@ follow
            if rule[a] == b:
                fits = True                    #@ closed
                break
            for c in trail:
                rule[c] = -1                   #@ undo
        if not fits:
            return []                          #@ none
    return rule                                #@ end
`,
        js: `
function findRule(later) {
  const n = later.length, rule = Array(n).fill(-1);   //@ begin
  for (let chair = 0; chair < n; chair++) {
    if (rule[chair] !== -1) continue;
    let fits = false;
    for (let goal = chair; goal < n && !fits; goal++) {
      if (rule[goal] !== -1) continue;
      const trail = [];
      let a = chair, b = goal;                 //@ guess
      while (rule[a] === -1) {
        rule[a] = b;                           //@ follow
        trail.push(a);                         //@ follow
        const next = later[a];                 //@ follow
        a = b;                                 //@ follow
        b = next;                              //@ follow
      }
      if (rule[a] === b) {
        fits = true;                           //@ closed
      } else {
        for (const c of trail) rule[c] = -1;   //@ undo
      }
    }
    if (!fits) return [];                      //@ none
  }
  return rule;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] findRule(int[] later) {
    int n = later.length;
    int[] rule = new int[n], trail = new int[n];
    Arrays.fill(rule, -1);                     //@ begin
    for (int chair = 0; chair < n; chair++) {
      if (rule[chair] != -1) continue;
      boolean fits = false;
      for (int goal = chair; goal < n && !fits; goal++) {
        if (rule[goal] != -1) continue;
        int a = chair, b = goal, count = 0;    //@ guess
        while (rule[a] == -1) {
          rule[a] = b;                         //@ follow
          trail[count++] = a;                  //@ follow
          int next = later[a];                 //@ follow
          a = b;                               //@ follow
          b = next;                            //@ follow
        }
        if (rule[a] == b) {
          fits = true;                         //@ closed
        } else {
          for (int j = 0; j < count; j++) rule[trail[j]] = -1;   //@ undo
        }
      }
      if (!fits) return new int[0];            //@ none
    }
    return rule;                               //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> findRule(vector<int>& later) {
  int n = later.size();
  vector<int> rule(n, -1), trail;              //@ begin
  for (int chair = 0; chair < n; chair++) {
    if (rule[chair] != -1) continue;
    bool fits = false;
    for (int goal = chair; goal < n && !fits; goal++) {
      if (rule[goal] != -1) continue;
      trail.clear();
      int a = chair, b = goal;                 //@ guess
      while (rule[a] == -1) {
        rule[a] = b;                           //@ follow
        trail.push_back(a);                    //@ follow
        int next = later[a];                   //@ follow
        a = b;                                 //@ follow
        b = next;                              //@ follow
      }
      if (rule[a] == b) {
        fits = true;                           //@ closed
      } else {
        for (int c : trail) rule[c] = -1;      //@ undo
      }
    }
    if (!fits) return {};                      //@ none
  }
  return rule;                                 //@ end
}
`,
      },
    },
    {
      id: 'lace-and-weave',
      name: 'Lace the odd rings, weave the even ones in pairs',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each chair is put into one ring and gets one arrow. That is two steps for each of the 200,000 chairs, and a map from a length to the ring that waits.',
      idea: [
        'Think of the rule you look for, and of one of its rings. In double steps you meet every second chair. If the length is **odd**, the second time round you meet the others, so it stays one ring. If it is **even**, you never do, and the ring falls into two rings of half the length.',
        'So undo both. In the notes a ring of odd length `size` is laced: lead each chair `(size + 1) / 2` places ahead. Two such steps go once round and one place on.',
        'A ring of even length has to be one of two halves. Find another ring of the same length and weave them: from the first chair of one to the first of the other, back to the second of the first ring, and so on.',
      ],
      right: 'A ring of even length in the notes cannot come from a ring of the same length, because that one would be even and would have fallen apart. So it is a half, and its other half has the same length. That is why even rings of each length must come in pairs, and one left over means that there is no rule. Lacing and weaving both give arrows whose double step is the notes, as you can check at a single chair.',
      use: 'Whenever something is a rule in which every goal occurs once and it is applied several times: look at its rings.',
      views: { later: NOTES, rule: RULE },
      *steps({ later }) {
        const n = later.length, draw = pictures(later), rule = Array(n).fill(-1), waiting = new Map()
        const alone = (tone) => ({ ...(waiting.size ? { pair: [...waiting.values()].flat() } : {}), ...tone })
        yield { at: 'begin', say: 'Follow the notes from chair to chair. They always come back to where they began, so they form rings.', ...draw(rule) }
        for (const ring of ringsOf(later)) {
          const size = ring.length, other = waiting.get(size), ahead = (size + 1) / 2
          if (size === 1) {
            rule[ring[0]] = ring[0]
            yield { at: ['ring', 'odd'], say: `Chair ${ring[0]} is a ring of its own. Whoever sits there stays.`, ...draw([...rule], alone({ now: ring }), ring) }
            continue
          }
          yield { at: 'ring', say: `From ${ring[0]} the notes lead over ${ring.slice(1).join(', ')} and back to ${ring[0]}: a ring of ${size}.`, ...draw([...rule], alone({ now: ring })) }
          if (size % 2) {
            const two = [ring[0], ring[ahead]]
            ring.forEach((c, j) => { rule[c] = ring[(j + ahead) % size] })
            yield { at: 'odd', say: `${size} is odd. Go ${ahead} places ahead: from ${two[0]} to ${two[1]}, and again to ${ring[1]}. That is once round and one place on.`, ...draw(rule.map((to, c) => (ring.includes(c) && !two.includes(c) ? -1 : to)), alone({ now: [ring[0], ring[1]] }), two) }
            yield { at: 'odd', say: `The same ${ahead} places for all ${size}. One thread laces the whole ring.`, ...draw([...rule], alone({ now: ring }), ring) }
          } else if (!other) {
            waiting.set(size, ring)
            yield { at: 'wait', say: `${size} is even, so this is one half of a larger ring. It waits for another ring of ${size}.`, ...draw([...rule], alone({})) }
          } else {
            waiting.delete(size)
            ring.forEach((c, j) => { rule[other[j]] = c; rule[c] = other[(j + 1) % size] })
            const all = other.flatMap((c, j) => [c, ring[j]])
            yield { at: 'weave', say: `The ring ${other.join(', ')} has waited for it. Weave them: ${all.join(', ')} and back. Every second chair is one of the same ring.`, ...draw([...rule], alone({ now: all }), all) }
          }
        }
        const left = [...waiting.values()].flat()
        yield left.length
          ? { at: 'end', say: `A ring of even length has found no partner. So there is no rule, and the list is empty.`, ...draw([...rule], { bad: left }) }
          : { at: 'end', say: 'No ring is waiting any more. Return the rule.', ...draw([...rule], {}, range(0, n)) }
        return left.length ? [] : rule
      },
      code: {
        python: `
def find_rule(later):
    n = len(later)
    rule, seen = [-1] * n, [False] * n         #@ begin
    waiting = {}                               #@ begin
    for chair in range(n):
        if seen[chair]:
            continue
        ring, at = [], chair                   #@ ring
        while not seen[at]:
            seen[at] = True                    #@ ring
            ring.append(at)                    #@ ring
            at = later[at]                     #@ ring
        size = len(ring)
        if size % 2 == 1:
            ahead = (size + 1) // 2            #@ odd
            for j in range(size):
                rule[ring[j]] = ring[(j + ahead) % size]   #@ odd
        elif size not in waiting:
            waiting[size] = ring               #@ wait
        else:
            other = waiting.pop(size)          #@ weave
            for j in range(size):
                rule[other[j]] = ring[j]       #@ weave
                rule[ring[j]] = other[(j + 1) % size]      #@ weave
    return [] if waiting else rule             #@ end
`,
        js: `
function findRule(later) {
  const n = later.length;
  const rule = Array(n).fill(-1), seen = Array(n).fill(false);   //@ begin
  const waiting = new Map();                   //@ begin
  for (let chair = 0; chair < n; chair++) {
    if (seen[chair]) continue;
    const ring = [];                           //@ ring
    for (let at = chair; !seen[at]; at = later[at]) {
      seen[at] = true;                         //@ ring
      ring.push(at);                           //@ ring
    }
    const size = ring.length;
    if (size % 2 === 1) {
      const ahead = (size + 1) / 2;            //@ odd
      for (let j = 0; j < size; j++) {
        rule[ring[j]] = ring[(j + ahead) % size];   //@ odd
      }
    } else if (!waiting.has(size)) {
      waiting.set(size, ring);                 //@ wait
    } else {
      const other = waiting.get(size);         //@ weave
      waiting.delete(size);                    //@ weave
      for (let j = 0; j < size; j++) {
        rule[other[j]] = ring[j];              //@ weave
        rule[ring[j]] = other[(j + 1) % size]; //@ weave
      }
    }
  }
  return waiting.size ? [] : rule;             //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] findRule(int[] later) {
    int n = later.length;
    int[] rule = new int[n], way = new int[n];   //@ begin
    boolean[] seen = new boolean[n];           //@ begin
    Map<Integer, int[]> waiting = new HashMap<>();   //@ begin
    for (int chair = 0; chair < n; chair++) {
      if (seen[chair]) continue;
      int size = 0;                            //@ ring
      for (int at = chair; !seen[at]; at = later[at]) {
        seen[at] = true;                       //@ ring
        way[size++] = at;                      //@ ring
      }
      int[] ring = Arrays.copyOf(way, size);   //@ ring
      if (size % 2 == 1) {
        int ahead = (size + 1) / 2;            //@ odd
        for (int j = 0; j < size; j++) {
          rule[ring[j]] = ring[(j + ahead) % size];   //@ odd
        }
      } else if (!waiting.containsKey(size)) {
        waiting.put(size, ring);               //@ wait
      } else {
        int[] other = waiting.remove(size);    //@ weave
        for (int j = 0; j < size; j++) {
          rule[other[j]] = ring[j];            //@ weave
          rule[ring[j]] = other[(j + 1) % size];   //@ weave
        }
      }
    }
    return waiting.isEmpty() ? rule : new int[0];   //@ end
  }
}
`,
        cpp: `
#include <unordered_map>
#include <vector>
using namespace std;

vector<int> findRule(vector<int>& later) {
  int n = later.size();
  vector<int> rule(n, -1);                     //@ begin
  vector<bool> seen(n, false);                 //@ begin
  unordered_map<int, vector<int>> waiting;     //@ begin
  for (int chair = 0; chair < n; chair++) {
    if (seen[chair]) continue;
    vector<int> ring;                          //@ ring
    for (int at = chair; !seen[at]; at = later[at]) {
      seen[at] = true;                         //@ ring
      ring.push_back(at);                      //@ ring
    }
    int size = ring.size();
    if (size % 2 == 1) {
      int ahead = (size + 1) / 2;              //@ odd
      for (int j = 0; j < size; j++) {
        rule[ring[j]] = ring[(j + ahead) % size];   //@ odd
      }
    } else if (!waiting.count(size)) {
      waiting[size] = ring;                    //@ wait
    } else {
      vector<int> other = waiting[size];       //@ weave
      waiting.erase(size);                     //@ weave
      for (int j = 0; j < size; j++) {
        rule[other[j]] = ring[j];              //@ weave
        rule[ring[j]] = other[(j + 1) % size]; //@ weave
      }
    }
  }
  return waiting.empty() ? rule : vector<int>();   //@ end
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Gives up at the first even ring', js: but(['} else if (waiting.has(size)) {', '} else return [];\n    if (false) {'], ['} else waiting.set(size, ring);', '}']) },
    { name: 'Turns every ring by itself', js: but(['if (size % 2 === 1) {', 'if (true) {'], ['(size + 1) / 2', '(size + 1) >> 1']) },
    { name: 'Weaves even rings of any length', js: but(['waiting.has(size)', 'waiting.size'], ['const other = waiting.get(size);', 'const other = [...waiting.values()][0];'], ['waiting.delete(size);', 'waiting.clear();'], ['rule[other[j]] = ring[j];', 'rule[other[j % other.length]] = ring[j];'], ['other[(j + 1) % size]', 'other[(j + 1) % other.length]']) },
    { name: 'Goes one place too few in an odd ring', js: but(['(size + 1) / 2', '(size - 1) / 2']) },
    { name: 'Weaves odd rings too and gives up on a lonely one', js: but(['if (size % 2 === 1) {', 'if (false) {']) },
    { name: 'Leads back to the same chair when weaving', js: but(['other[(j + 1) % size]', 'other[j]']) },
    { name: 'Overlooks an even ring without a partner', js: but(['return waiting.size ? [] : rule;', 'return rule;']) },
  ],
  mistakes: [
    { title: 'Giving up at an even ring', text: 'A single ring of even length has no rule, that is true. But two of the same length have one: together they are the two halves of a ring that is twice as long.', wrong: 'Gives up at the first even ring', shows: { later: [2, 3, 0, 1] } },
    { title: 'Going half way in every ring', text: 'Half way round an even ring and half way again brings you back to where you began, and not one place on. Only an odd length leaves that one place over.', wrong: 'Turns every ring by itself', shows: { later: [2, 3, 0, 1] } },
    { title: 'Pairing rings of different length', text: 'If a short ring is woven with a long one, its chairs are used up before the long one is done. The two halves of a ring are always equally long, so keep the waiting rings by their length.', wrong: 'Weaves even rings of any length', shows: { later: [3, 2, 1, 4, 5, 0] } },
    { title: 'Rounding half the ring the wrong way', text: 'In a ring of 5 two steps have to end one place ahead. With 2 places each you go 4, which is one place **back**. With 3 you go 6, and that is once round and one place on.', wrong: 'Goes one place too few in an odd ring', shows: { later: [2, 0, 1] } },
    { title: 'Looking for a partner where none is needed', text: 'Two odd rings of the same length could be woven as well. But if there are three of them, one would be left, and then the answer would seem to be that no rule exists.', wrong: 'Weaves odd rings too and gives up on a lonely one', shows: { later: [2, 0, 1] } },
    { title: 'Weaving without moving on', text: 'From ring A to ring B and back to the **next** chair of A. If you go back to the same chair, two bells bring everybody home.', wrong: 'Leads back to the same chair when weaving', shows: { later: [2, 3, 0, 1] } },
  ],
  questions: [
    { q: 'How many rules can there be?', a: 'Often more than one. An odd ring alone has one, but two odd rings of the same length `k` can also be woven, in `k` ways. For a pair of even rings there are `k` ways too, depending on which chair of the second ring you begin with.' },
    { q: 'How do I find the rule for three bells?', a: 'With the same thought. A ring whose length can be divided by 3 falls into three thirds, all others stay whole. So rings of such a length are needed in groups of three, and the others are laced with a step that gives 1 when it is taken three times.' },
    { q: 'How can I check an answer?', a: 'Go through all chairs once and compare `rule[rule[i]]` with `later[i]`. That is also what happens to your answer here, because several rules can be right.' },
    { q: 'Why can a wrong guess not harm later chairs?', a: 'A guess is only kept when its ring is closed, and then it uses up whole rings of the notes: one of odd length, or two that are equally long. What is left can still be paired as well as before.' },
  ],
  related: ['where-am-i-after-k-steps', 'fewest-swaps-to-sort', 'how-long-is-the-circle', 'last-one-in-the-counting-ring'],
}
