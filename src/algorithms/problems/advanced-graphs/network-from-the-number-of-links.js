const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const upTo = (k) => Array.from({ length: k }, (_, i) => i)
const link = ([a, b]) => `${a}–${b}`
const pieces = (k) => `${k} ${k === 1 ? 'bracelet' : 'bracelets'}`
const inWords = (k) => ['no', 'one', 'two', 'three', 'four', 'five', 'six'][k] ?? k
const kids = (xs) => `${xs.length === 1 ? 'child' : 'children'} ${list(xs)}`
// The children sit in a ring, so that every swap is a line through the middle
const ring = (n) => upTo(n).map((i) => { const a = Math.PI * ((2 * i) / n - (n % 2 ? 0.5 : 1)); return [2.6 * Math.cos(a), Math.sin(a)] })
const partners = (swaps, child) => swaps.filter((s) => s.includes(child)).map(([a, b]) => (a === child ? b : a))
function camp(wishes) {
  const pos = ring(wishes.length)
  // Under each child stands how many bracelets it still wants
  return (wanted, swaps, tone = {}, paths = {}, notes) => ({
    nodes: upTo(wishes.length), edges: swaps, pos, tone, paths,
    notes: Object.fromEntries(wanted.map((k, i) => [i, notes ? `has ${wishes[i]}` : k ? `wants ${k}` : 'done'])),
  })
}
// A right list in which child 0 swaps with somebody although another one, who wants more, is left out
function tradeFor(wishes) {
  const n = wishes.length, wanted = [...wishes], swaps = []
  let best = null, looked = 0
  const look = () => {
    looked++
    const mine = partners(swaps, 0)
    for (const small of mine) for (let big = 1; big < n; big++) {
      const more = wishes[big] - wishes[small]
      if (more <= (best?.more ?? 0) || mine.includes(big)) continue
      const third = partners(swaps, big).find((x) => x !== small && !partners(swaps, small).includes(x))
      best = { more, small, big, third, swaps: [...swaps] }
    }
  }
  const go = (child, other) => {
    if (looked >= 200) return
    if (child === n) return look()
    if (!wanted[child]) return go(child + 1, child + 2)
    if (other >= n) return
    if (wanted[other]) {
      wanted[child]--; wanted[other]--; swaps.push([child, other])
      go(child, other + 1)
      wanted[child]++; wanted[other]++; swaps.pop()
    }
    go(child, other + 1)
  }
  go(0, 1)
  return best
}
const same2 = ([a, b], [c, d]) => (a === c && b === d) || (a === d && b === c)
// The wishes as stacks of boxes, one stack for each child of the line
function stacks(line, wanted, high, tone = {}) {
  const at = ({ now = [], pair = [], good = [], bad = [] }) => ({ now: tops(now), pair: tops(pair), bad: tops(bad), good: good.flatMap((i) => upTo(wanted[i]).map((k) => [high - 1 - k, i])) })
  const tops = (xs) => xs.filter((i) => wanted[i]).map((i) => [high - wanted[i], i])
  return { rows: upTo(high).map((r) => wanted.map((k) => (k >= high - r ? '●' : ''))), top: line.map(String), left: upTo(high).map((r) => String(high - r)), tone: at(tone) }
}

export default {
  rank: 787,
  title: 'Network from the number of links',
  known: ['Havel–Hakimi algorithm'],
  also: ['graphic sequence', 'graph with given degrees', 'degree sequence', 'erdős gallai theorem', 'havel hakimi'],
  level: 'medium',
  tags: ['graph', 'greedy', 'sorting'],
  topics: ['graphs', 'sorting'],
  about: 'Children swap friendship bracelets, and each says how many it would like. Who swaps with whom, so that every wish comes true?',

  task: [
    'It is the last day of a holiday camp. When two children swap friendship bracelets, each gives away one it has made and gets one for its own arm. So after a swap both have one more on their arm. Two children swap **only once** with each other, and nobody swaps with themselves.',
    'The children are numbered from 0. In the list `wishes` stands for each child how many bracelets it wants to go home with. Everybody wants at least one.',
    'Make a list of swaps so that each child gets exactly the number it wished for. A swap is a pair of two children, such as `[0, 4]`. If there are several right lists, any one will do. If there is none, return an empty list.',
  ],
  call: {
    name: 'swapBracelets',
    takes: { wishes: { type: 'int[]', label: 'Bracelets wished for', min: 1, max: 999, least: 1, upTo: 1000, most: 7 } },
    gives: 'int[][]',
    valid({ wishes }) {
      if (wishes.reduce((a, b) => a + b, 0) > 40000) return 'All wishes together may be 40,000 bracelets at most.'
    },
  },
  same: (got, want, { wishes }) => {
    if (!Array.isArray(got)) return false
    if (!want.length) return !got.length
    const has = wishes.map(() => 0), seen = new Set(), n = wishes.length
    for (const pair of got) {
      if (!Array.isArray(pair) || pair.length !== 2) return false
      const [a, b] = pair
      if (![a, b].every((x) => Number.isInteger(x) && x >= 0 && x < n) || a === b) return false
      const key = Math.min(a, b) * n + Math.max(a, b)
      if (seen.has(key)) return false
      seen.add(key)
      has[a]++
      has[b]++
    }
    return has.every((k, i) => k === wishes[i])
  },
  examples: [
    { in: { wishes: [2, 3, 1, 2, 1, 3] }, out: [[0, 1], [0, 5], [1, 3], [1, 5], [2, 3], [4, 5]], why: 'Child 1 swaps with 0, 3 and 5, so it has 3 bracelets. The others get their number as well.' },
    { in: { wishes: [3, 3, 1, 1] }, out: [], why: 'Children 0 and 1 want 3 bracelets each, so both have to swap with everybody. Then 2 and 3 have two bracelets each, but they want only one.' },
    { in: { wishes: [1, 1, 1] }, out: [], why: 'Two of them swap, and nobody is left for the third. With every swap two bracelets are handed out, so an odd sum can never come true.' },
    { in: { wishes: [2, 2, 2] }, out: [[0, 1], [0, 2], [1, 2]], why: 'Everybody swaps with everybody.' },
  ],
  limits: [
    { is: '1 to 1,000 children', so: 'That makes up to 499,500 pairs. You can look at each pair once, but you cannot try out all lists of swaps.' },
    { is: 'All wishes together are at most 40,000 bracelets', so: 'So a list has at most 20,000 swaps.', met: ({ wishes }) => wishes.reduce((a, b) => a + b, 0) === 40000 },
  ],
  hints: [
    'Take one child and give it all its partners at once, so that you never have to think of it again. Whom should it swap with?',
    'If a child that wants many bracelets is left waiting, it may run out of partners later. What does that say about the best partners?',
    'Suppose somebody has a right list in which a child does not swap with those who want most. Can you change two swaps so that it does, and all numbers stay the same?',
  ],
  asks: {
    views: { camp: { type: 'graph', label: 'a line: these two have swapped' } },
    *steps({ wishes }) {
      const draw = camp(wishes), none = wishes, all = [[0, 1], [0, 5], [1, 3], [1, 5], [2, 3], [4, 5]]
      const after = (swaps) => wishes.map((w, i) => w - partners(swaps, i).length)
      yield { say: 'Six children at a camp. Child 0 wants 2 bracelets, child 1 wants 3, and so on.', camp: draw(none, []) }
      yield { say: 'Children 0 and 1 swap. Both have one bracelet more now, so both want one less.', camp: draw(after([[0, 1]]), [[0, 1]], { now: [0, 1] }, { now: [[0, 1]] }) }
      yield { say: 'The same two must not swap a second time. Child 0 needs somebody else for its other bracelet.', camp: draw(after([[0, 1]]), [[0, 1]], { bad: [0, 1] }, { bad: [[0, 1]] }) }
      yield { say: 'With these six swaps every wish comes true. Child 5, for example, has bracelets from 0, 1 and 4.', camp: draw(after(all), all, { now: [5], pair: [0, 1, 4] }, { pair: [[0, 5], [1, 5], [4, 5]] }) }
      yield { say: 'Return the six pairs in any order. If no list of swaps makes all wishes come true, return an empty list.', camp: draw(after(all), all, { good: upTo(6) }, { good: all }) }
    },
  },
  hidden: [
    { name: 'A child alone', in: { wishes: [1] }, breaks: 'Code that takes it for granted that there is more than one. Here there is just one.' },
    { name: 'One swap', in: { wishes: [1, 1] }, breaks: 'A start value that is not quite right, such as 1 where nothing has been counted yet.' },
    { name: 'Two children, two bracelets each', in: { wishes: [2, 2] }, breaks: 'Code that only checks that the sum of the wishes is even.', catches: ['Only checks that the sum of the wishes is even', 'Always lets the two who want most swap'] },
    { name: 'More than there are children', in: { wishes: [1, 4, 1, 2] }, breaks: 'Code that always lets the two who want most swap.', catches: ['Only checks that the sum of the wishes is even', 'Always lets the two who want most swap'] },
    { name: 'The large wish comes last', in: { wishes: [1, 1, 2] }, breaks: 'Code that swaps with the first ones who still want a bracelet.', catches: ['Swaps with the first ones who still want a bracelet'] },
    { name: 'One swaps with all', in: { wishes: [1, 1, 4, 1, 1] }, breaks: 'Code that swaps with the first ones who still want a bracelet.', catches: ['Swaps with the first ones who still want a bracelet'] },
    { name: 'The order changes on the way', in: { wishes: [3, 2, 2, 3, 2, 2] }, breaks: 'Code that sorts at the beginning and never again.', catches: ['Always lets the two who want most swap', 'Sorts at the beginning and never again'] },
    { name: 'Even sum, and still impossible', in: { wishes: [4, 4, 1, 4, 1, 2] }, breaks: 'Code that only checks that the sum of the wishes is even, or that always lets the two who want most swap.', catches: ['Only checks that the sum of the wishes is even', 'Always lets the two who want most swap'] },
    { name: 'One child wants 999 bracelets', in: { wishes: [999, ...Array(999).fill(1)] }, breaks: 'Code that gives its bracelets to the wrong ones first: here every single child has to swap with the one at the front.' },
    { name: 'Random, size 1,000', size: 1000, make: 'random', breaks: 'Ways that are right but too slow. “Try every pair, with a swap and without” runs out of time here.', catches: ['try-every-pair', 'Swaps with the first ones who still want a bracelet', 'Always lets the two who want most swap', 'Sorts at the beginning and never again'] },
    { name: 'Hardest, size 1,000', size: 1000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Try every pair, with a swap and without” runs out of time here.', catches: ['try-every-pair', 'Swaps with the first ones who still want a bracelet', 'Always lets the two who want most swap', 'Sorts at the beginning and never again'] },
  ],
  random(r, n) {
    const size = n || r.int(2, 6), seen = new Set(), wishes = Array(size).fill(0)
    const swap = (a, b) => { const key = Math.min(a, b) * size + Math.max(a, b); if (a !== b && !seen.has(key)) { seen.add(key); wishes[a]++; wishes[b]++ } }
    // Some children are popular, most are not
    const some = () => Math.floor(size * Math.min(r.int(0, 999), r.int(0, 999), r.int(0, 999)) / 1000)
    for (let k = n ? Math.min(16 * n, n * n) : r.int(1, 8); k > 0; k--) swap(n ? some() : r.int(0, size - 1), r.int(0, size - 1))
    for (let i = 0; i < size; i++) if (!wishes[i]) { if (n) swap(i, (i + 1) % size); else wishes[i] = 1 }
    if (!n && r.chance(0.3)) wishes[r.int(0, size - 1)]++
    return { wishes: r.shuffle(wishes) }
  },
  // All want the same, so the whole line is one block of equals
  worst: (n) => ({ wishes: Array(n).fill(Math.max(1, Math.min(40, n - 1 - (n % 2 ? 0 : n > 2 ? 1 : 0)))) }),

  approaches: [
    {
      id: 'try-every-pair',
      name: 'Try every pair, with a swap and without',
      time: 'O(2ᵖ)', space: 'O(p)',
      growth: false,
      cost: 'p is the number of pairs. Each one can swap or not, so there are up to 2 · 2 · … · 2 = 2ᵖ lists. Six children are 15 pairs and 32,768 lists, ten children are 45 pairs and more than 35 trillion.',
      idea: [
        'Go from child to child. Let it swap with the first one after it that still wants a bracelet, then with the next, until it has enough. Then the next child follows.',
        'If a child still wants something and nobody is left for it, the list was wrong somewhere. Take back the last swap, leave this pair out, and go on from there.',
        'In the code `serve` finds partners for `child`, and `other` is the next one that is asked. `serve` gives back whether everybody got what they wanted in the end.',
      ],
      right: 'For each pair both ways are tried, with a swap and without. So every possible list comes up, unless a child in it cannot get its number any more. If a right list exists, it is found.',
      use: 'For very few children, and to check a quicker way.',
      views: { camp: { type: 'graph', label: 'a line: a swap that is being tried' } },
      *steps({ wishes }) {
        const n = wishes.length, draw = camp(wishes), wanted = [...wishes], swaps = [], ends = []
        const serve = (child, other) => {
          if (child === n) return true
          if (!wanted[child]) return serve(child + 1, child + 2)
          if (other >= n) { ends.push({ child, swaps: [...swaps], wanted: [...wanted] }); return false }
          if (wanted[other]) {
            wanted[child]--; wanted[other]--; swaps.push([child, other])
            if (serve(child, other + 1)) return true
            wanted[child]++; wanted[other]++; swaps.pop()
          }
          return serve(child, other + 1)
        }
        const found = serve(0, 1), shown = ends.length > 9 ? 7 : ends.length
        yield { at: 'begin', say: 'Child after child swaps with the first ones behind it that still want a bracelet. If somebody is left over, go back and leave out a pair.', vars: { tried: 0 }, camp: draw(wishes, []) }
        for (const [i, e] of ends.slice(0, shown).entries()) {
          const old = ends[i - 1]?.swaps ?? [], k = old.findIndex((s, j) => !e.swaps[j] || !same2(s, e.swaps[j])), more = e.swaps.slice(Math.max(0, k))
          const how = !i ? (more.length ? `Try ${more.map(link).join(', ')}. ` : '') : `Leave out ${link(old[k])}${more.length ? ` and go on with ${more.map(link).join(', ')}` : ''}. `
          yield { at: 'dead', say: `${how}Child ${e.child} still wants ${pieces(e.wanted[e.child])}, and nobody is left for it.${i + 1 < ends.length || found ? '' : ' Now all is tried.'}`, vars: { tried: i + 1 }, camp: draw(e.wanted, e.swaps, { bad: [e.child] }, { now: e.swaps }) }
        }
        if (shown < ends.length) yield { at: 'dead', say: `So it goes on. After ${ends.length} tries that came to nothing${found ? ' the right list turns up' : ' there is no pair left to change'}.`, vars: { tried: ends.length }, camp: draw(ends.at(-1).wanted, ends.at(-1).swaps, { bad: [ends.at(-1).child] }, { now: ends.at(-1).swaps }) }
        if (!found) { yield { at: 'end', say: 'No list makes every wish come true. Return an empty list.', vars: { tried: ends.length }, camp: draw(wishes, []) }; return [] }
        yield { at: 'end', say: `${swaps.map(link).join(', ')}: now nobody wants anything any more. This is a right list.`, vars: { tried: ends.length + 1 }, camp: draw(wanted, swaps, { good: upTo(n) }, { good: swaps }) }
        return swaps
      },
      code: {
        python: `
def swap_bracelets(wishes):
    n = len(wishes)
    wanted = list(wishes)
    swaps = []

    def serve(child, other):
        if child == n:
            return True
        if wanted[child] == 0:
            return serve(child + 1, child + 2)
        if other >= n:                         #@ dead
            return False                       #@ dead
        if wanted[other] > 0:
            wanted[child] -= 1
            wanted[other] -= 1
            swaps.append([child, other])
            if serve(child, other + 1):
                return True
            swaps.pop()
            wanted[child] += 1
            wanted[other] += 1
        return serve(child, other + 1)

    found = serve(0, 1)                        #@ begin
    return swaps if found else []              #@ end
`,
        js: `
function swapBracelets(wishes) {
  const n = wishes.length;
  const wanted = [...wishes];
  const swaps = [];

  function serve(child, other) {
    if (child === n) return true;
    if (wanted[child] === 0) return serve(child + 1, child + 2);
    if (other >= n) return false;              //@ dead
    if (wanted[other] > 0) {
      wanted[child]--;
      wanted[other]--;
      swaps.push([child, other]);
      if (serve(child, other + 1)) return true;
      swaps.pop();
      wanted[child]++;
      wanted[other]++;
    }
    return serve(child, other + 1);
  }

  const found = serve(0, 1);                   //@ begin
  return found ? swaps : [];                   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean serve(int[] wanted, List<int[]> swaps, int child, int other) {
    int n = wanted.length;
    if (child == n) return true;
    if (wanted[child] == 0) return serve(wanted, swaps, child + 1, child + 2);
    if (other >= n) return false;              //@ dead
    if (wanted[other] > 0) {
      wanted[child]--;
      wanted[other]--;
      swaps.add(new int[]{child, other});
      if (serve(wanted, swaps, child, other + 1)) return true;
      swaps.remove(swaps.size() - 1);
      wanted[child]++;
      wanted[other]++;
    }
    return serve(wanted, swaps, child, other + 1);
  }

  static int[][] swapBracelets(int[] wishes) {
    int[] wanted = wishes.clone();
    List<int[]> swaps = new ArrayList<>();
    boolean found = serve(wanted, swaps, 0, 1);   //@ begin
    if (!found) return new int[0][];           //@ end
    return swaps.toArray(new int[0][]);        //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool serve(vector<int>& wanted, vector<vector<int>>& swaps, int child, int other) {
  int n = wanted.size();
  if (child == n) return true;
  if (wanted[child] == 0) return serve(wanted, swaps, child + 1, child + 2);
  if (other >= n) return false;                //@ dead
  if (wanted[other] > 0) {
    wanted[child]--;
    wanted[other]--;
    swaps.push_back({child, other});
    if (serve(wanted, swaps, child, other + 1)) return true;
    swaps.pop_back();
    wanted[child]++;
    wanted[other]++;
  }
  return serve(wanted, swaps, child, other + 1);
}

vector<vector<int>> swapBracelets(const vector<int>& wishes) {
  vector<int> wanted = wishes;
  vector<vector<int>> swaps;
  bool found = serve(wanted, swaps, 0, 1);     //@ begin
  if (!found) return {};                       //@ end
  return swaps;                                //@ end
}
`,
      },
    },
    {
      id: 'swap-with-those-who-want-most',
      name: 'Child by child, with those who want most',
      time: 'O(n² log n)', space: 'O(n)',
      cost: 'Each of the n children gets its partners once. For that the others are sorted by what they still want, which takes n log n steps.',
      idea: [
        'Take child 0 and give it all its partners at once. Choose those who still want the most bracelets. Everybody who was chosen wants one less now. Then child 0 is done, and you go on with child 1 and only those behind it.',
        'Why those who want most? They need many different partners, so they are the ones who might be left over. And it can do no harm: a right list with other partners can always be changed into one with these, by trading two swaps for two others.',
        '`need` is how many partners the child is looking for. If the last one it would have to take wants no bracelet any more, there are too few, and no list can work.',
      ],
      right: 'Say child 0 swaps with S in a right list, but not with B, who wants at least as many. One bracelet of S comes from child 0, all those of B come from others. So B has one from a child X who does not swap with S. Take out 0–S and B–X, put in 0–B and S–X: all four have as many as before. Do this until child 0 has the partners who want most. So if there is a right list at all, there is one that begins like ours, and the same holds for each child after it.',
      use: 'When you want to understand it, or write it down quickly. It makes no difference which child you take first.',
      views: { camp: { type: 'graph', label: 'a line: these two swap' } },
      *steps({ wishes }) {
        const n = wishes.length, draw = camp(wishes), wanted = [...wishes], swaps = [], trade = tradeFor(wishes)
        yield { at: 'begin', say: `\`wanted\` says how many bracelets each child still wants. Child 0 is first and wants ${wishes[0]}. Whom should it swap with?`, vars: { child: 0 }, camp: draw(wanted, [], { now: [0] }) }
        if (trade) {
          const { small, big, third, swaps: old } = trade, out = [[0, small], [big, third]], fresh = [[0, big], [small, third]]
          const after = [...old.filter((s) => !out.some((o) => same2(o, s))), ...fresh]
          yield { at: 'pick', say: `Suppose somebody has a right list, such as this one. Here child 0 swaps with ${small}, who wants ${wishes[small]}, and not with ${big}, who wants ${wishes[big]}.`, vars: { child: 0 }, camp: draw(wanted, old, { now: [0], pair: [small, big] }, { pair: [[0, small]] }, true) }
          yield { at: 'pick', say: `Child ${big} has more bracelets than child ${small}. So it has one from somebody who does not swap with ${small}. Here this is child ${third}.`, vars: { child: 0 }, camp: draw(wanted, old, { now: [0, third], pair: [small, big] }, { bad: out }, true) }
          yield { at: 'pick', say: `Take out ${link(out[0])} and ${link(out[1])}, and put in ${link(fresh[0])} and ${link(fresh[1])}. All four have as many bracelets as before.`, vars: { child: 0 }, camp: draw(wanted, after, { good: [0, small, big, third] }, { good: fresh }, true) }
          yield { at: 'pick', say: 'The list is still right, and child 0 has a partner who wants more. Trade on until it has those who want most. So it may just as well take these at once.', vars: { child: 0 }, camp: draw(wanted, after, { now: [0], good: [big] }, { good: [[0, big]] }, true) }
        }
        let idle = []
        for (let child = 0; child < n; child++) {
          const need = wanted[child]
          if (!need) { idle.push(child); continue }
          const done = idle.length ? `${idle.length > 1 ? 'Children' : 'Child'} ${list(idle)} ${idle.length > 1 ? 'have' : 'has'} enough already. ` : ''
          idle = []
          const others = upTo(n).slice(child + 1).sort((a, b) => wanted[b] - wanted[a]), chosen = others.slice(0, need), free = others.filter((x) => wanted[x])
          if (free.length < need) {
            yield { at: ['pick', 'fail'], say: `${done}Child ${child} ${child ? 'still ' : ''}wants ${need}, but ${free.length ? `behind it only ${list(free)} still ${free.length > 1 ? 'want' : 'wants'} a bracelet` : 'nobody behind it wants a bracelet any more'}. No list can work, so return an empty one.`, vars: { child, need }, camp: draw(wanted, swaps, { bad: [child], pair: free }, { kept: swaps }) }
            return []
          }
          const each = chosen.map((x) => wanted[x]), equal = others.filter((x) => wanted[x] === each[0]), before = [...swaps]
          wanted[child] = 0
          for (const x of chosen) { wanted[x]--; swaps.push([child, x]) }
          const alike = each.every((k) => k === each[0])
          yield { at: ['pick', 'swap'], say: `${done}${child ? '' : 'Now for the real start. '}Child ${child} ${child ? 'still ' : ''}wants ${need}. Of those behind it, ${alike && equal.length > need ? `${kids(equal)} want most: ${each[0]} each. Any of them will do, so it swaps with ${kids(chosen)}` : `${kids(chosen)} ${chosen.length > 1 ? 'want' : 'wants'} most: ${alike ? `${each[0]}${chosen.length > 1 ? ' each' : ''}` : list(each)}. So it swaps with ${chosen.length > 1 ? 'them' : 'this one'}`}.`, vars: { child, need }, camp: draw(wanted, swaps, { now: [child], pair: chosen }, { kept: before, pair: chosen.map((x) => [child, x]) }) }
        }
        yield { at: 'end', say: `Nobody wants anything any more. ${swaps.length === 1 ? 'The only swap is' : `The ${swaps.length} swaps are`} ${swaps.length > 10 ? 'the lines in the drawing' : list(swaps.map(link))}.`, vars: { child: n - 1 }, camp: draw(wanted, swaps, { good: upTo(n) }, { good: swaps }) }
        return swaps
      },
      code: {
        python: `
def swap_bracelets(wishes):
    n = len(wishes)
    wanted = list(wishes)                      #@ begin
    swaps = []
    for child in range(n):
        need = wanted[child]
        others = list(range(child + 1, n))
        others.sort(key=lambda other: -wanted[other])   #@ pick
        if need > len(others) or need > 0 and wanted[others[need - 1]] == 0:
            return []                          #@ fail
        wanted[child] = 0
        for other in others[:need]:            #@ swap
            wanted[other] -= 1                 #@ swap
            swaps.append([child, other])       #@ swap
    return swaps                               #@ end
`,
        js: `
function swapBracelets(wishes) {
  const n = wishes.length;
  const wanted = [...wishes];                  //@ begin
  const swaps = [];
  for (let child = 0; child < n; child++) {
    const need = wanted[child];
    const others = [];
    for (let other = child + 1; other < n; other++) others.push(other);
    others.sort((a, b) => wanted[b] - wanted[a]);   //@ pick
    if (need > others.length || (need > 0 && wanted[others[need - 1]] === 0)) {
      return [];                               //@ fail
    }
    wanted[child] = 0;
    for (const other of others.slice(0, need)) {   //@ swap
      wanted[other]--;                         //@ swap
      swaps.push([child, other]);              //@ swap
    }
  }
  return swaps;                                //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] swapBracelets(int[] wishes) {
    int n = wishes.length;
    int[] wanted = wishes.clone();             //@ begin
    List<int[]> swaps = new ArrayList<>();
    for (int child = 0; child < n; child++) {
      int need = wanted[child];
      List<Integer> others = new ArrayList<>();
      for (int other = child + 1; other < n; other++) others.add(other);
      others.sort((a, b) -> wanted[b] - wanted[a]);   //@ pick
      if (need > others.size() || (need > 0 && wanted[others.get(need - 1)] == 0)) {
        return new int[0][];                   //@ fail
      }
      wanted[child] = 0;
      for (int other : others.subList(0, need)) {   //@ swap
        wanted[other]--;                       //@ swap
        swaps.add(new int[]{child, other});    //@ swap
      }
    }
    return swaps.toArray(new int[0][]);        //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<vector<int>> swapBracelets(const vector<int>& wishes) {
  int n = wishes.size();
  vector<int> wanted = wishes;                 //@ begin
  vector<vector<int>> swaps;
  for (int child = 0; child < n; child++) {
    int need = wanted[child];
    vector<int> others;
    for (int other = child + 1; other < n; other++) others.push_back(other);
    sort(others.begin(), others.end(), [&](int a, int b) { return wanted[a] > wanted[b]; });   //@ pick
    if (need > (int)others.size() || (need > 0 && wanted[others[need - 1]] == 0)) {
      return {};                               //@ fail
    }
    wanted[child] = 0;
    for (int i = 0; i < need; i++) {           //@ swap
      wanted[others[i]]--;                     //@ swap
      swaps.push_back({child, others[i]});     //@ swap
    }
  }
  return swaps;                                //@ end
}
`,
      },
    },
    {
      id: 'keep-the-staircase',
      name: 'Sort once and keep the staircase',
      time: 'O(n²)', space: 'O(n)',
      cost: 'You sort once. Then each child in the line looks at its partners and at the block of equals around the last of them, at most n steps each time.',
      idea: [
        'Let the children stand in a `line`, those who want most in front. Give each one a stack of dots, one for each bracelet it still wants. The stacks form a **staircase** that only goes down.',
        'The first child swaps with the next ones in the line, so each of them loses its top dot. Can a stack be lower now than the one behind it? Only if the last partner had equals behind it, for these keep all their dots.',
        'But equals are equals. If two of a block of four equal stacks are needed, take the two at the back of the block. So the staircase stays, and you never have to sort again.',
        'In the code `last` is the place of the last partner and `height` its stack. The block of equals goes from `start` to `end`, and those taken from it begin at `back`. The block has to give `last - start + 1` children, so `back` is that many places from the end. If the last partner has no dot left, no list can work.',
      ],
      right: 'Each child in front swaps with those who want most of all, for among equals any choice is as good as another. As the way before this one shows, a right list that begins like this exists if there is any. And the line stays sorted: the stacks before the block all lose one dot, so they stay at least as high as the block, and in the block the lower ones are at the back.',
      use: 'For many children. If you find the two ends of a block by binary search, there is hardly more work left than writing down the swaps.',
      views: { stacks: { type: 'grid', label: 'a stack of dots: bracelets still wanted' }, swaps: { type: 'set', label: 'swaps' } },
      *steps({ wishes }) {
        const n = wishes.length, line = upTo(n).sort((a, b) => wishes[b] - wishes[a]), wanted = line.map((c) => wishes[c]), high = wanted[0], swaps = []
        const turn = (first) => (first ? `Now child ${line[first]} is first` : `Child ${line[first]} is first`)
        const show = (at, say, vars, tone = {}, fresh = []) => ({ at, say, vars, stacks: stacks(line, wanted, high, tone), swaps: { cells: swaps.map(link), tone: { good: fresh } } })
        yield show('sort', `Put the children in a line, those who want most in front. Below its number each one has a dot for every bracelet it wants. ${high > wanted.at(-1) ? 'That makes a staircase.' : 'All stacks are equal.'}`, { first: 0 })
        let first = 0
        for (; first < n; first++) {
          const need = wanted[first]
          if (!need) break
          const last = first + need, child = line[first]
          if (last >= n || !wanted[last]) {
            const free = upTo(n).filter((i) => i > first && wanted[i])
            yield show(['first', 'fail'], `Child ${child} wants ${need}, but behind it ${free.length ? `only ${inWords(free.length)}` : 'no'} ${free.length === 1 ? 'child still wants' : 'children still want'} a bracelet. So no list can work. Return an empty one.`, { first, need }, { bad: [first], pair: free })
            return []
          }
          const height = wanted[last]
          let from = last, end = last
          while (from - 1 > first && wanted[from - 1] === height) from--
          while (end + 1 < n && wanted[end + 1] === height) end++
          const many = last - from + 1, chosen = [...upTo(n).slice(first + 1, from), ...upTo(n).slice(end - many + 1, end + 1)]
          if (end > last) {
            yield show('first', `${turn(first)} and wants ${need}. Next in the line ${need === 1 ? 'is' : 'are'} ${kids(line.slice(first + 1, last + 1))}. But then the stack of ${line[last]} would be lower than the one behind it.`, { first, need, height }, { good: [first], bad: upTo(n).slice(first + 1, last + 1) })
            yield show(['block', 'swap'], `Children ${list(line.slice(from, end + 1))} all want ${height}, so it makes no difference which of them ${many === 1 ? 'swaps' : 'swap'}. Take the ${inWords(many)} at the back: ${kids(line.slice(end - many + 1, end + 1))}.`, { first, need, height }, { good: [first], now: chosen })
          } else yield show(['first', 'swap'], `${turn(first)} and wants ${need}. It swaps with the next ${need === 1 ? '' : `${inWords(need)} `}in the line: ${kids(chosen.map((i) => line[i]))}. ${need === 1 ? 'Its' : 'Their'} top ${need === 1 ? 'dot' : 'dots'} will go.`, { first, need, height }, { good: [first], now: chosen })
          const fresh = chosen.map((i) => link([child, line[i]]))
          for (const i of chosen) { wanted[i]--; swaps.push([child, line[i]]) }
          wanted[first] = 0
          yield show('swap', `Child ${child} is done, and ${kids(chosen.map((i) => line[i]))} ${chosen.length === 1 ? 'wants' : 'want'} one less. ${first ? 'It is still a staircase.' : 'The stacks still go down from left to right, so there is no need to sort again.'}`, { first, need, height }, {}, fresh)
        }
        yield show('end', `No dot is left, so every wish has come true, with ${swaps.length === 1 ? '1 swap' : `${swaps.length} swaps`}.`, { first: Math.min(first, n - 1) }, {}, swaps.map(link))
        return swaps
      },
      code: {
        python: `
def swap_bracelets(wishes):
    n = len(wishes)
    line = sorted(range(n), key=lambda child: -wishes[child])   #@ sort
    wanted = [wishes[child] for child in line]   #@ sort
    swaps = []
    for first in range(n):
        need = wanted[first]                   #@ first
        if need == 0:
            break
        last = first + need                    #@ first
        if last >= n or wanted[last] == 0:
            return []                          #@ fail
        height = wanted[last]
        start = end = last
        while start - 1 > first and wanted[start - 1] == height:
            start -= 1
        while end + 1 < n and wanted[end + 1] == height:   #@ block
            end += 1                           #@ block
        back = end - (last - start)            #@ block
        for i in [*range(first + 1, start), *range(back, end + 1)]:   #@ swap
            wanted[i] -= 1                     #@ swap
            swaps.append([line[first], line[i]])   #@ swap
        wanted[first] = 0
    return swaps                               #@ end
`,
        js: `
function swapBracelets(wishes) {
  const n = wishes.length;
  const line = wishes.map((_, child) => child);
  line.sort((a, b) => wishes[b] - wishes[a]);   //@ sort
  const wanted = line.map((child) => wishes[child]);   //@ sort
  const swaps = [];
  for (let first = 0; first < n; first++) {
    const need = wanted[first];                //@ first
    if (need === 0) break;
    const last = first + need;                 //@ first
    if (last >= n || wanted[last] === 0) return [];   //@ fail
    const height = wanted[last];
    let start = last, end = last;
    while (start - 1 > first && wanted[start - 1] === height) start--;
    while (end + 1 < n && wanted[end + 1] === height) end++;   //@ block
    const back = end - (last - start);         //@ block
    for (let i = first + 1; i <= end; i++) {
      if (i >= start && i < back) continue;    // equal, but not at the back
      wanted[i]--;                             //@ swap
      swaps.push([line[first], line[i]]);      //@ swap
    }
    wanted[first] = 0;
  }
  return swaps;                                //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] swapBracelets(int[] wishes) {
    int n = wishes.length;
    Integer[] line = new Integer[n];
    for (int i = 0; i < n; i++) line[i] = i;
    Arrays.sort(line, (a, b) -> wishes[b] - wishes[a]);   //@ sort
    int[] wanted = new int[n];
    for (int i = 0; i < n; i++) wanted[i] = wishes[line[i]];   //@ sort
    List<int[]> swaps = new ArrayList<>();
    for (int first = 0; first < n; first++) {
      int need = wanted[first];                //@ first
      if (need == 0) break;
      int last = first + need;                 //@ first
      if (last >= n || wanted[last] == 0) return new int[0][];   //@ fail
      int height = wanted[last], start = last, end = last;
      while (start - 1 > first && wanted[start - 1] == height) start--;
      while (end + 1 < n && wanted[end + 1] == height) end++;   //@ block
      int back = end - (last - start);         //@ block
      for (int i = first + 1; i <= end; i++) {
        if (i >= start && i < back) continue;   // equal, but not at the back
        wanted[i]--;                           //@ swap
        swaps.add(new int[]{line[first], line[i]});   //@ swap
      }
      wanted[first] = 0;
    }
    return swaps.toArray(new int[0][]);        //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<vector<int>> swapBracelets(const vector<int>& wishes) {
  int n = wishes.size();
  vector<int> line(n), wanted(n);
  for (int i = 0; i < n; i++) line[i] = i;
  sort(line.begin(), line.end(), [&](int a, int b) { return wishes[a] > wishes[b]; });   //@ sort
  for (int i = 0; i < n; i++) wanted[i] = wishes[line[i]];   //@ sort
  vector<vector<int>> swaps;
  for (int first = 0; first < n; first++) {
    int need = wanted[first];                  //@ first
    if (need == 0) break;
    int last = first + need;                   //@ first
    if (last >= n || wanted[last] == 0) return {};   //@ fail
    int height = wanted[last], start = last, end = last;
    while (start - 1 > first && wanted[start - 1] == height) start--;
    while (end + 1 < n && wanted[end + 1] == height) end++;   //@ block
    int back = end - (last - start);           //@ block
    for (int i = first + 1; i <= end; i++) {
      if (i >= start && i < back) continue;    // equal, but not at the back
      wanted[i]--;                             //@ swap
      swaps.push_back({line[first], line[i]});   //@ swap
    }
    wanted[first] = 0;
  }
  return swaps;                                //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Swaps with the first ones who still want a bracelet',
      js: `
function swapBracelets(wishes) {
  const wanted = [...wishes], swaps = [];
  for (let child = 0; child < wanted.length; child++) {
    for (let other = child + 1; other < wanted.length && wanted[child] > 0; other++) {
      if (wanted[other] === 0) continue;
      wanted[child]--;
      wanted[other]--;
      swaps.push([child, other]);
    }
    if (wanted[child] > 0) return [];
  }
  return swaps;
}
`,
    },
    {
      name: 'Only checks that the sum of the wishes is even',
      js: `
function swapBracelets(wishes) {
  if (wishes.reduce((a, b) => a + b, 0) % 2) return [];
  const n = wishes.length, wanted = [...wishes], swaps = [];
  for (let child = 0; child < n; child++) {
    const others = wanted.map((_, i) => i).slice(child + 1).sort((a, b) => wanted[b] - wanted[a]);
    for (const other of others.slice(0, wanted[child])) {
      if (wanted[other] === 0) continue;
      wanted[child]--;
      wanted[other]--;
      swaps.push([child, other]);
    }
  }
  return swaps;
}
`,
    },
    {
      name: 'Always lets the two who want most swap',
      js: `
function swapBracelets(wishes) {
  const wanted = [...wishes], swaps = [], line = wishes.map((_, i) => i);
  for (;;) {
    line.sort((a, b) => wanted[b] - wanted[a]);
    if (wanted[line[0]] === 0) return swaps;
    if (line.length < 2 || wanted[line[1]] === 0) return [];
    wanted[line[0]]--;
    wanted[line[1]]--;
    swaps.push([line[0], line[1]]);
  }
}
`,
    },
    {
      name: 'Sorts at the beginning and never again',
      js: `
function swapBracelets(wishes) {
  const line = wishes.map((_, i) => i).sort((a, b) => wishes[b] - wishes[a]);
  const wanted = [...wishes], swaps = [];
  for (let i = 0; i < line.length; i++) {
    for (let j = i + 1; j < line.length && wanted[line[i]] > 0; j++) {
      if (wanted[line[j]] === 0) continue;
      wanted[line[i]]--;
      wanted[line[j]]--;
      swaps.push([line[i], line[j]]);
    }
    if (wanted[line[i]] > 0) return [];
  }
  return swaps;
}
`,
    },
  ],
  mistakes: [
    { title: 'Swapping with whoever comes next', text: 'Then the small wishes are used up first, and a child with a large wish finds nobody later. Here 0 swaps with 1, and child 2 is left alone with its wish for two. With 0–2 and 1–2 everybody would be happy.', wrong: 'Swaps with the first ones who still want a bracelet', shows: { wishes: [1, 1, 2] } },
    { title: 'Trusting an even sum', text: 'An odd sum is impossible, that is true. But an even one proves nothing. Look at each child whether there are enough others left who still want a bracelet.', wrong: 'Only checks that the sum of the wishes is even', shows: { wishes: [3, 3, 1, 1] } },
    { title: 'The same two swap twice', text: 'The two who want most are a good pair, but after the swap they are often still the two who want most. Give one child all its partners at once, then every partner is a different one.', wrong: 'Always lets the two who want most swap', shows: { wishes: [2, 2] } },
    { title: 'Sorting only once', text: 'When child 0 is done, children 2 and 3 want one bracelet, but 4 and 5 behind them still want two. In the old order 2 and 3 are used up first, and at the end 4 and 5 have only each other. Sort again, or take the back ones of a block of equals.', wrong: 'Sorts at the beginning and never again', shows: { wishes: [3, 3, 2, 2, 2, 2] } },
  ],
  questions: [
    { q: 'Do I have to begin with the child that wants most?', a: 'No, and that surprises many. You may take the children in any order you like. What counts is only **with whom** a child swaps: with those who still want most. Beginning with the largest wish is only handy: the line can then stay sorted.' },
    { q: 'Can the numbers alone tell whether it is possible?', a: 'Yes. The sum has to be even, and the k children with the largest wishes must not want too much together: at most k · (k − 1) bracelets from each other, and from every other child at most k and no more than that child wants. If this is true for every k, a list exists. Erdős and Gallai proved it in 1960.' },
    { q: 'What does that look like for 3, 3, 1, 1?', a: 'Take the two largest wishes, so k = 2. Together they want 6 bracelets. From each other they get 2 · 1 = 2, and from the other two children 1 each, because those want only one. That is 4 in all, and 4 is less than 6.' },
    { q: 'Is there only one right list?', a: 'Mostly there are several. For the first example there are 17. All of them can be turned into each other by trades of two swaps, like the one in the drawing.' },
    { q: 'Where is this used?', a: 'To make up networks for a test. Somebody has counted how many contacts people have, but not who knows whom. Then a network with the same numbers is built, mixed by many trades of two links, and compared with the real one.' },
  ],
  related: ['can-it-be-drawn-in-one-stroke', 'most-pairs-between-two-sides', 'colours-when-no-point-has-many-neighbours'],
}
