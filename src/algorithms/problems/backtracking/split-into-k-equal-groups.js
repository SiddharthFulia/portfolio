const falling = (xs) => [...xs].sort((a, b) => b - a)
const total = (xs) => xs.reduce((a, b) => a + b, 0)
const LETTERS = 'ABCDEFGH'
const words = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const big = (n) => n.toLocaleString('en-US')
const range = (n) => Array.from({ length: n }, (_, i) => i)
const HARD = [77, 57, 38, 85, 38, 100, 57, 53, 94, 79, 41, 90, 76, 80, 77, 46]

// The choices so far as a tree that grows. A red circle is a branch nobody enters, its note says how much hangs there.
function sprout() {
  const cells = [''], kids = [[]], notes = {}
  const add = (under, text, note) => { const id = cells.push(text) - 1; kids.push([]); kids[under].push(id); if (note) notes[id] = `−${note}`; return id }
  // With more than nine ends only what hangs beside the way down stays open, or a phone is too narrow
  const draw = (way, tone) => {
    const shown = kids.filter((k) => !k.length).length > 9 ? kids.map((k, id) => (way.includes(id) ? k : [])) : kids, seen = new Set([0, ...shown.flat()])
    return { cells, kids: shown, notes, tone: Object.fromEntries(Object.entries(tone).map(([name, ids]) => [name, ids.filter((id) => seen.has(id))])) }
  }
  return { add, draw }
}
// The carts as rows of a table, with the load in front
const board = (rows, tone = {}) => ({ rows, left: rows.map((row, c) => `${LETTERS[c]} ${total(row)}`), tone })

export default {
  rank: 547,
  title: 'Split into k equal groups',
  also: ['partition to k equal sum subsets', 'k partition', 'matchsticks to square', 'fair distribution'],
  level: 'hard',
  sections: ['dp-advanced'],
  tags: ['backtracking', 'recursion', 'bitmask', 'memoization', 'sorting'],
  topics: ['stacks'],
  about: 'Can a list of weights be shared out into k groups so that each group weighs the same?',

  task: [
    'After the harvest, crates of apples have to go down from a mountain farm. `carts` ponies stand ready, each with a cart of its own. `crates` holds the weight of each crate.',
    'The ponies only walk side by side if all carts weigh the same. Can the crates be shared out like that? Every crate has to go onto one of the carts, in one piece. Return true or false.',
  ],
  call: {
    name: 'canBalance',
    takes: {
      crates: { type: 'int[]', label: 'Weights of the crates', min: 1, max: 100, least: 1, upTo: 16, most: 7 },
      carts: { type: 'int', label: 'Carts', min: 1, max: 8, most: 4 },
    },
    gives: 'bool',
  },
  examples: [
    { in: { crates: [7, 2, 9, 1, 8, 3, 6], carts: 3 }, out: false, why: 'Each cart would have to carry 36 / 3 = 12. 9, 8, 7 and 6 would each need a cart of their own, because any two of them weigh more than 12.' },
    { in: { crates: [3, 4, 2, 8, 3, 4], carts: 3 }, out: true, why: '8 goes alone, 4 with 4, and 3 with 3 and 2. Each cart carries 8.' },
    { in: { crates: [5, 1, 4, 3], carts: 2 }, out: false, why: 'Together 13, and half of that is no whole number.' },
    { in: { crates: [6, 5, 1, 4, 2], carts: 2 }, out: true, why: '6 + 2 + 1 and 5 + 4 are 9 each.' },
  ],
  limits: [
    { is: '1 to 16 crates, 1 to 8 carts', so: '16 crates on 8 carts can be placed in 8¹⁶ ways, 281 trillion. Many of these ways differ only in the names of the carts.' },
    { is: 'Weights from 1 to 100', so: 'Whole numbers only. If the sum cannot be divided by the number of carts, there is nothing to try.' },
  ],
  hints: [
    'How much does each cart have to carry? When does this number alone tell you that the answer is no?',
    'Two carts are still empty. Does it matter onto which of them you put the next crate? And two carts that carry 7 each?',
    'Load one cart after the other. When a cart is full, what do you have to know about the past: which crates went where, or only which are gone?',
  ],
  asks: {
    views: { crates: { type: 'row', label: 'crates', index: false }, carts: { type: 'grid', label: 'the three carts with their loads' } },
    *steps({ crates }) {
      const draw = (say, rows, tone = {}, look = {}) => ({ say, crates: { cells: crates, tone: look }, carts: board(rows, tone) })
      yield draw('Seven crates and three carts. Every crate has to go onto a cart.', [[], [], []])
      yield draw('All crates together weigh 36. Three carts with the same load means 12 for each.', [[], [], []], {}, { now: range(7) })
      yield draw('9 and 3 make 12. This cart is fine.', [[9, 3], [], []], { good: [[0, 0], [0, 1]] }, { good: [2, 5] })
      yield draw('But 8 with 2 and 1 is only 11, and 8 with 6 would be 14. Nearly the same does not count.', [[9, 3], [8, 2, 1], []], { good: [[0, 0], [0, 1]], bad: [[1, 0], [1, 1], [1, 2]] }, { good: [2, 5], bad: [1, 3, 4] })
      yield draw('No other way of loading works either, so the answer is false. You do not have to say why.', [[], [], []])
    },
  },
  hidden: [
    { name: 'One cart gets its share, no other', in: { crates: [8, 3, 8, 8, 9], carts: 4 }, breaks: 'Code that is content when one cart gets its share. 9 kilograms are right for one, but 3 and 8 make 11.', catches: ['Is content when one cart gets its share'] },
    { name: 'One cart takes everything', in: { crates: [4, 9, 2], carts: 1 }, breaks: 'Code that leaves out a special case, one that is easy to forget when only the samples are tried.' },
    { name: 'One crate for each cart', in: { crates: [5, 5, 5, 5], carts: 4 }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'More carts than crates', in: { crates: [2, 2], carts: 4 }, breaks: 'Code that only looks whether the sum can be divided. It can, but each crate is heavier than the share of a cart.' },
    { name: 'One crate is too heavy', in: { crates: [10, 1, 1], carts: 3 }, breaks: 'Code that only looks whether the sum can be divided: 12 makes 4 for each cart, but one crate alone weighs 10.' },
    { name: 'The first cart with room is wrong', in: { crates: [2, 6, 3, 4, 3, 4], carts: 2 }, breaks: 'Code that uses the first cart with room and never steps back.', catches: ['Uses the first cart with room and never steps back'] },
    { name: 'The heaviest pair does not go together', in: { crates: [8, 2, 6, 3, 2, 3], carts: 2 }, breaks: 'Code that always puts the next crate on the lightest cart.', catches: ['Always puts the next crate on the lightest cart', 'Uses the first cart with room and never steps back'] },
    { name: 'All even but the share', in: { crates: [4, 2, 6, 2], carts: 2 }, breaks: 'Code that only checks that the sum can be divided.', catches: ['Only checks that the sum can be divided'] },
    { name: 'The largest weights', in: { crates: [100, 60, 40, 100, 30, 70], carts: 4 }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'Eight carts', in: { crates: [8, 1, 7, 8, 2, 6, 8, 8, 8, 8], carts: 8 }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'A single crate on a single cart', in: { crates: [100], carts: 1 }, breaks: 'Code that looks for a second cart before it is finished.' },
    { name: 'Two heavy ones against three', in: { crates: [6, 6, 5, 4, 3], carts: 2 }, breaks: 'Code that always puts the next crate on the lightest cart.', catches: ['Always puts the next crate on the lightest cart'] },
    { name: 'The seven goes with the five', in: { crates: [6, 7, 9, 4, 5, 7], carts: 2 }, breaks: 'Code that uses the first cart with room and never steps back.', catches: ['Uses the first cart with room and never steps back'] },
    { name: 'Random, size 16', size: 16, make: 'random', breaks: 'Code that does much more than it has to. This is the largest size there is.', near: ['every-placement: python'] },
    { name: 'Hardest, size 16', size: 16, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Put every crate on every cart” runs out of time here.', catches: ['every-placement', 'Only checks that the sum can be divided', 'Is content when one cart gets its share'] },
  ],
  random: (r, n = r.int(1, 7)) => {
    const carts = Math.min(n, n > 8 ? r.int(3, 6) : r.int(1, 4))
    if (r.chance(0.5)) {
      const parts = Array(carts).fill(1), share = n > 8 ? r.int(40, 100) : r.int(6, 12), crates = []
      for (let i = carts; i < n; i++) parts[r.int(0, carts - 1)]++
      for (const m of parts) {
        if (m > share) return { crates: r.ints(n, 1, 9), carts }
        const cuts = r.shuffle(range(share - 1).map((x) => x + 1)).slice(0, m - 1).sort((a, b) => a - b)
        crates.push(...[...cuts, share].map((x, i) => x - (cuts[i - 1] ?? 0)))
      }
      return { crates: r.shuffle(crates), carts }
    }
    const crates = r.ints(n, 1, n > 8 ? 90 : 9)
    crates[0] += (carts - (total(crates) % carts)) % carts
    return { crates, carts }
  },
  worst: (n) => {
    const crates = range(n).map((i) => HARD[i % 16])
    crates[0] -= total(crates) % 4
    return { crates, carts: 4 }
  },

  approaches: [
    {
      id: 'every-placement',
      name: 'Put every crate on every cart',
      time: 'O(k · kⁿ)', space: 'O(n + k)',
      cost: 'k is the number of carts, n the number of crates. Each crate has k choices, so there are k · k · … · k placements with n factors, and each time k loads to compare. Seven crates on three carts make 2,187, sixteen crates on four carts more than 4 billion.',
      idea: [
        'Take the crates one by one. Put the first one on cart A and go on with the second. When the last crate has its place, compare the loads.',
        'If they are not all equal, take the last crate off and put it on the next cart. When it has been on every cart, take the one before it off as well, and so on.',
      ],
      right: 'A placement says for each crate on which cart it is. The method goes through all combinations of these choices and compares all loads each time. If there is a fair placement, it is among them, and if none is found, there is none.',
      use: 'Only for up to about eight crates, or to check a better solution.',
      views: { carts: { type: 'grid', label: 'carts with their loads' } },
      *steps({ crates, carts }) {
        const rows = range(carts).map(() => []), all = carts ** crates.length, share = total(crates) / carts
        let tried = 0, close = false, best = Infinity
        const gap = (loads) => Math.max(...loads) - Math.min(...loads)
        const draw = (at, say, tone = {}) => ({ at, say, vars: { tried }, carts: board(rows, tone) })
        const every = () => rows.flatMap((row, c) => row.map((_, i) => [c, i]))
        yield draw('begin', `${crates.length === 1 ? '1 crate' : `${crates.length} crates`}, and ${carts === 1 ? 'only one cart' : `${carts} carts to choose from for each`}. That makes ${all === 1 ? '1 placement' : `${big(all)} placements`}, and we compare the loads at the end of each.`)
        function* put(i) {
          if (i === crates.length) {
            tried++
            const loads = rows.map(total), fair = loads.every((x) => x === loads[0])
            if (fair) yield draw('compare', `Placement ${big(tried)}: every cart carries ${loads[0]}. That is fair, so the answer is true.`, { good: every() })
            else if (tried <= 3) yield draw('compare', `Placement ${tried}: the loads are ${words(loads)}, not equal.${tried < all ? ' Take the last crate off and put it on the next cart.' : ''}`, { bad: every() })
            else if (gap(loads) < best && gap(loads) < share / 3 && !close) { best = gap(loads); close = best < 3; yield draw('compare', `Placement ${big(tried)}: ${words(loads)}. Nearer, but still not equal.`, { bad: every() }) }
            return fair
          }
          for (let c = 0; c < carts; c++) {
            rows[c].push(crates[i])
            if (yield* put(i + 1)) return true
            rows[c].pop()
          }
          return false
        }
        const answer = yield* put(0)
        if (!answer) yield draw('end', `All ${big(tried)} placements are compared, and in none of them the loads are equal. The answer is false.`)
        return answer
      },
      code: {
        python: `
def can_balance(crates, carts):
    load = [0] * carts                          #@ begin

    def put(i):
        if i == len(crates):
            return min(load) == max(load)       #@ compare
        for cart in range(carts):
            load[cart] += crates[i]
            if put(i + 1):
                return True
            load[cart] -= crates[i]
        return False                            #@ end

    return put(0)
`,
        js: `
function canBalance(crates, carts) {
  const load = Array(carts).fill(0);            //@ begin

  function put(i) {
    if (i === crates.length) {
      return load.every((x) => x === load[0]);  //@ compare
    }
    for (let cart = 0; cart < carts; cart++) {
      load[cart] += crates[i];
      if (put(i + 1)) return true;
      load[cart] -= crates[i];
    }
    return false;                               //@ end
  }

  return put(0);
}
`,
        java: `
class Solution {
  static boolean canBalance(int[] crates, int carts) {
    return put(crates, 0, new int[carts]);      //@ begin
  }

  static boolean put(int[] crates, int i, int[] load) {
    if (i == crates.length) {
      for (int x : load) if (x != load[0]) return false;   //@ compare
      return true;
    }
    for (int cart = 0; cart < load.length; cart++) {
      load[cart] += crates[i];
      if (put(crates, i + 1, load)) return true;
      load[cart] -= crates[i];
    }
    return false;                               //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool put(const vector<int>& crates, size_t i, vector<int>& load) {
  if (i == crates.size()) {
    for (int x : load) if (x != load[0]) return false;   //@ compare
    return true;
  }
  for (int& cart : load) {
    cart += crates[i];
    if (put(crates, i + 1, load)) return true;
    cart -= crates[i];
  }
  return false;                                 //@ end
}

bool canBalance(const vector<int>& crates, int carts) {
  vector<int> load(carts, 0);                   //@ begin
  return put(crates, 0, load);
}
`,
      },
    },
    {
      id: 'carts-alike',
      name: 'Heaviest first, and equal carts count once',
      time: 'O(kⁿ)', space: 'O(n + k)',
      cost: 'With n crates and k carts the bound is as before, but far away. Of the 2,187 placements of the first sample this way tries the beginning of one. The worst list of 16 crates for 4 carts that we found took about 1.1 million choices.',
      idea: [
        'Work out the share first: the weight of all crates divided by the number of carts. If that is no whole number, or one crate weighs more, the answer is no. And as soon as a cart would carry more than the share, that choice is dead.',
        'Begin with the heaviest crate. Heavy crates have few places, so a contradiction shows up after a few choices and not after all the small ones have been moved around.',
        'Two carts with the same load are the same to us. If the crate did not work out on one of them, it will not work out on the other: only the names have changed.',
      ],
      right: 'Loads only grow, so a cart above its share can never be right again. And if two carts A and B carry the same, swap their names in any placement that puts the crate on B: you get one that puts it on A, and that one has been looked for already. So nothing that could be an answer is lost.',
      use: 'The first thing to try, and mostly the quickest. Look for things that can be swapped without changing anything: empty boxes, equal machines, colours without a meaning.',
      views: { carts: { type: 'grid', label: 'carts with their loads' }, tree: { type: 'tree', label: 'one level per crate, red: placements cut off' } },
      *steps({ crates, carts }) {
        const sorted = falling(crates), n = sorted.length, sum = total(sorted), share = sum / carts
        const rows = range(carts).map(() => []), way = [0], cut = [], gone = [], tree = sprout()
        let tries = 0
        const draw = (at, say, i, tone = {}, look = 'now') => ({ at, say, vars: { crate: sorted[i] ?? 'none', share }, carts: board(rows, tone), tree: tree.draw(way, { gone, bad: cut, [look]: way.slice(1) }) })
        if (sum % carts || sorted[0] > share) {
          yield draw(['share', 'no'], sum % carts ? `All crates weigh ${sum}. ${sum} cannot be divided by ${carts}, so the carts can never be equal.` : `Each cart has to carry ${share}, but one crate alone weighs ${sorted[0]}. It fits nowhere.`, 0)
          return false
        }
        yield draw('share', `All crates weigh ${sum}, so each cart has to carry ${share}. We begin with the heaviest crate, ${sorted[0]}.`, 0)
        function* put(i) {
          if (i === n) return true
          const w = sorted[i], tried = [], below = carts ** (n - i - 1)
          let left = null
          for (;;) {
            const full = [], same = []
            let next = -1
            for (let c = tried.length ? tried.at(-1) + 1 : 0; c < carts && next < 0; c++) {
              const load = total(rows[c])
              if (load + w > share) full.push(c)
              else if (rows.slice(0, c).some((row) => total(row) === load)) same.push(c)
              else next = c
              if (next < 0) cut.push(tree.add(way.at(-1), LETTERS[c], big(below)))
            }
            const names = (cs) => words(cs.map((c) => LETTERS[c])), twin = same.length ? rows.slice(0, carts).findIndex((row) => total(row) === total(rows[same[0]])) : -1
            const why = [left === null ? '' : `Take the ${w} off ${LETTERS[left]} again.`,
              full.length ? `On ${names(full).replace(' and ', ' or ')} the ${w} would be too much.` : '',
              same.length ? `${names(same)} ${same.length > 1 ? 'are' : 'is'} as ${rows[twin].length ? 'full' : 'empty'} as ${LETTERS[twin]}, so there it would fail the same way.` : ''].filter(Boolean).join(' ')
            const at = [...(left === null ? [] : ['back']), ...(full.length ? ['full'] : []), ...(same.length ? ['same'] : [])]
            if (next < 0) {
              yield draw(at.length ? at : 'back', `${why || `The ${w} has no place.`} ${i ? 'So an earlier choice was wrong.' : `So the answer is false, after ${tries === 1 ? '1 choice' : `${tries} choices`}.`}`, i, { bad: full.flatMap((c) => rows[c].map((_, j) => [c, j])), pair: same.flatMap((c) => rows[c].map((_, j) => [c, j])) })
              return false
            }
            const id = tree.add(way.at(-1), LETTERS[next])
            tries++
            rows[next].push(w); way.push(id); tried.push(next)
            const load = total(rows[next])
            if (i === n - 1) {
              yield draw([...at, 'put', 'done'].slice(-3), `${why ? `${why} ` : ''}Put the last crate, ${w}, on ${LETTERS[next]}. Every cart carries ${share}. The answer is true, after ${tries} choices.`, i, { good: rows.flatMap((row, c) => row.map((_, j) => [c, j])) }, 'good')
              return true
            }
            yield draw([...at, 'put'].slice(-3), `${why ? `${why} ` : ''}Put the ${w} on ${LETTERS[next]}, which now carries ${load}${load === share ? ' and is full' : ''}.`, i, { now: [[next, rows[next].length - 1]] })
            if (yield* put(i + 1)) return true
            rows[next].pop(); way.pop(); gone.push(id); left = next
          }
        }
        return yield* put(0)
      },
      code: {
        python: `
def can_balance(crates, carts):
    crates = sorted(crates, reverse=True)
    share, rest = divmod(sum(crates), carts)    #@ share
    if rest or crates[0] > share:
        return False                            #@ no
    load = [0] * carts

    def put(i):
        if i == len(crates):
            return True                         #@ done
        tried = set()
        for cart in range(carts):
            if load[cart] + crates[i] > share:  #@ full
                continue
            if load[cart] in tried:             #@ same
                continue
            tried.add(load[cart])
            load[cart] += crates[i]             #@ put
            if put(i + 1):
                return True
            load[cart] -= crates[i]             #@ back
        return False

    return put(0)
`,
        js: `
function canBalance(crates, carts) {
  const sorted = [...crates].sort((a, b) => b - a);
  const share = sorted.reduce((a, b) => a + b, 0) / carts;    //@ share
  if (!Number.isInteger(share) || sorted[0] > share) return false;   //@ no
  const load = Array(carts).fill(0);

  function put(i) {
    if (i === sorted.length) return true;       //@ done
    const tried = new Set();
    for (let cart = 0; cart < carts; cart++) {
      if (load[cart] + sorted[i] > share) continue;   //@ full
      if (tried.has(load[cart])) continue;      //@ same
      tried.add(load[cart]);
      load[cart] += sorted[i];                  //@ put
      if (put(i + 1)) return true;
      load[cart] -= sorted[i];                  //@ back
    }
    return false;
  }

  return put(0);
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean canBalance(int[] crates, int carts) {
    int[] sorted = crates.clone();
    Arrays.sort(sorted);
    int sum = Arrays.stream(sorted).sum(), share = sum / carts;   //@ share
    if (sum % carts != 0 || sorted[sorted.length - 1] > share) return false;   //@ no
    return put(sorted, sorted.length - 1, share, new int[carts]);
  }

  static boolean put(int[] sorted, int i, int share, int[] load) {
    if (i < 0) return true;                     //@ done
    Set<Integer> tried = new HashSet<>();
    for (int cart = 0; cart < load.length; cart++) {
      if (load[cart] + sorted[i] > share) continue;   //@ full
      if (!tried.add(load[cart])) continue;     //@ same
      load[cart] += sorted[i];                  //@ put
      if (put(sorted, i - 1, share, load)) return true;
      load[cart] -= sorted[i];                  //@ back
    }
    return false;
  }
}
`,
        cpp: `
#include <algorithm>
#include <functional>
#include <numeric>
#include <set>
#include <vector>
using namespace std;

bool put(const vector<int>& crates, size_t i, int share, vector<int>& load) {
  if (i == crates.size()) return true;          //@ done
  set<int> tried;
  for (int& cart : load) {
    if (cart + crates[i] > share) continue;     //@ full
    if (!tried.insert(cart).second) continue;   //@ same
    cart += crates[i];                          //@ put
    if (put(crates, i + 1, share, load)) return true;
    cart -= crates[i];                          //@ back
  }
  return false;
}

bool canBalance(vector<int> crates, int carts) {
  sort(crates.begin(), crates.end(), greater<int>());
  int sum = accumulate(crates.begin(), crates.end(), 0), share = sum / carts;   //@ share
  if (sum % carts || crates[0] > share) return false;   //@ no
  vector<int> load(carts, 0);
  return put(crates, 0, share, load);
}
`,
      },
    },
    {
      id: 'remember-what-is-gone',
      name: 'Cart after cart, remember what failed',
      time: 'O(n · 2ⁿ)', space: 'O(2ⁿ)',
      cost: 'There are 2ⁿ sets of crates that can be gone, each is worked through once at most, and each looks at n crates. For 16 crates these are 65,536 sets. The number of carts no longer counts.',
      idea: [
        'Load one cart until it is full, then the next one. The heaviest crate that is left has to be on some cart, so let it be the first one on the next cart. No other beginning has to be tried.',
        'Now ask what the future depends on. Only on which crates are gone: their weight says how many carts are full and how much is on the one being loaded. In which order they went, or with whom, makes no difference.',
        'So write down each set of crates that led nowhere. When the same crates are gone again, by another way, turn round at once.',
        'When all carts but one are full, stop. What is left weighs exactly one share.',
      ],
      right: 'From the same set of crates gone, the same choices follow, with the same end. So a set that failed once fails always. All other choices are tried, except for another first crate on an empty cart: the heaviest one left must ride somewhere, and carts can be named in any order.',
      use: 'When many ways lead to the same situation. Then a memory beats every clever order: a list of 16 crates with many equal weights took 7,721 choices, and 71 million without the memory.',
      views: {
        crates: { type: 'row', label: 'crates, heaviest first, coloured when gone', index: false },
        tree: { type: 'tree', label: 'crate after crate, red: known to fail' }, failed: { type: 'set', label: 'what was left when it failed' },
      },
      *steps({ crates, carts }) {
        const sorted = falling(crates), n = sorted.length, sum = total(sorted), share = sum / carts
        const failed = new Map(), way = [0], done = [], cut = [], tree = sprout(), full = [], now = []
        let tries = 0, fresh = [], other = false
        const leftOver = (used) => sorted.filter((_, i) => !((used >> i) & 1)).join(' '), choices = (x) => (x === 1 ? '1 choice' : `${x} choices`)
        const draw = (at, say, vars, look = 'now', chips = {}) => ({
          at, say, vars: { ...vars, share }, crates: { cells: sorted, tone: { kept: [...full], [look]: [...now] } },
          tree: tree.draw(way, { gone: done, bad: cut, [look]: way.slice(1) }), failed: { cells: [...new Set([...failed.keys()].filter((used) => used && (chips.bad || !fresh.includes(used))).map(leftOver))], tone: chips },
        })
        // Several steps back in a row are one thought
        function* back(vars) {
          if (!fresh.length) return
          const list = [...new Set(fresh.map(leftOver))]
          yield draw(other ? ['heaviest', 'fail'] : 'fail', `Nothing else can go on${other ? ', and no other crate has to begin that cart' : ''}. ${list.length > 3 ? `These ${list.length} leftovers have` : `With ${words(list.map((t) => `“${t}”`)).replace(' and ', ' or ')} left there is`} no way. Remember ${list.length > 1 ? 'them' : 'it'} and step back.`.replace('have no way', 'lead nowhere'), vars, 'now', { bad: list })
          fresh = []; other = false
        }
        if (sum % carts || sorted[0] > share) {
          yield draw(['share', 'no'], sum % carts ? `All crates weigh ${sum}, and ${sum} cannot be divided by ${carts}. No try is needed.` : `Each cart has to carry ${share}. The crate of ${sorted[0]} is too heavy for that.`, {})
          return false
        }
        yield draw('share', `Each cart has to carry ${sum} / ${carts} = ${share}. We load the first cart until it is full, then the next.`, { open: carts })
        // Answers whether it worked, and how many choices hang below
        function* load(used, free, open) {
          if (open === 1) {
            const before = [...now]
            sorted.forEach((_, i) => { if (!((used >> i) & 1)) now.push(i) })
            yield draw('last', `${carts > 1 ? 'Only one cart is still empty, and what is left weighs' : 'There is only one cart, and it carries'} exactly ${share}. The answer is true${tries ? `, after ${choices(tries)}` : ''}.`, { open }, 'good')
            now.splice(0, now.length, ...before)
            return [true, 0]
          }
          let below = 0
          for (let i = 0; i < n; i++) {
            if ((used >> i) & 1 || sorted[i] > free) continue
            yield* back({ free, open })
            const w = sorted[i], next = used | (1 << i), left = free - w, first = free === share
            if (failed.has(next)) {
              const lost = failed.get(next)
              cut.push(tree.add(way.at(-1), w, lost))
              yield draw(['take', 'known'], `With the ${w} next, “${leftOver(next)}” would be left. That has failed before, whatever the order. Do not go there, it saves ${choices(lost)}.`, { free, open }, 'now', { bad: [leftOver(next)] })
            } else {
              const id = tree.add(way.at(-1), w)
              tries++
              way.push(id); now.push(i)
              const fits = left ? sorted.some((x, j) => !((next >> j) & 1) && x <= left) : true
              const say = first ? `The heaviest crate left is ${w}. It has to be on some cart, so begin this one with it.` : `Add the ${w}.`
              const end = !left ? ` The cart is full${open > 2 ? ', go on with the next one' : ''}.` : fits ? ` ${left} ${left === 1 ? 'is' : 'are'} still free.` : ` ${left} ${left === 1 ? 'is' : 'are'} still free, but nothing left is that light. A dead end.`
              const held = now.length
              if (!fits) failed.set(next, 1)
              yield draw(fits ? 'take' : ['take', 'fail'], say + end, { free: left, open: left ? open : open - 1 }, 'now', fits ? {} : { bad: [leftOver(next)] })
              const packed = left ? [] : now.splice(0)
              full.push(...packed)
              const [ok, more] = fits ? yield* load(next, left || share, left ? open : open - 1) : [false, 0]
              if (ok) return [true, 0]
              if (packed.length) { full.splice(full.length - packed.length); now.push(...packed) }
              now.length = held - 1; way.pop(); done.push(id); below += more + 1
            }
            if (first) break
          }
          if (used && !failed.has(used)) { fresh.push(used); other ||= free === share }
          failed.set(used, below + 1)
          return [false, below]
        }
        const [answer] = yield* load(0, share, carts)
        if (!answer) yield draw('end', `The heaviest crate has been tried with everything that fits. The answer is false, after ${choices(tries)}.`, { open: carts })
        return answer
      },
      code: {
        python: `
def can_balance(crates, carts):
    crates = sorted(crates, reverse=True)
    share, rest = divmod(sum(crates), carts)              #@ share
    if rest or crates[0] > share:
        return False                                      #@ no
    failed = set()

    def load(used, free, open_carts):
        if open_carts == 1:
            return True                                   #@ last
        for i, weight in enumerate(crates):
            if used >> i & 1 or weight > free:
                continue
            after, left = used | 1 << i, free - weight    #@ take
            if after not in failed:                       #@ known
                if left and load(after, left, open_carts):
                    return True
                if not left and load(after, share, open_carts - 1):
                    return True
            if free == share:
                break                                     #@ heaviest
        failed.add(used)                                  #@ fail
        return False

    return load(0, share, carts)                          #@ end
`,
        js: `
function canBalance(crates, carts) {
  const sorted = [...crates].sort((a, b) => b - a), n = sorted.length;
  const share = sorted.reduce((a, b) => a + b, 0) / carts;    //@ share
  if (!Number.isInteger(share) || sorted[0] > share) return false;   //@ no
  const failed = new Set();

  function load(used, free, open) {
    if (open === 1) return true;                          //@ last
    for (let i = 0; i < n; i++) {
      if (used >> i & 1 || sorted[i] > free) continue;
      const next = used | 1 << i, left = free - sorted[i];   //@ take
      if (!failed.has(next)) {                            //@ known
        if (left && load(next, left, open)) return true;
        if (!left && load(next, share, open - 1)) return true;
      }
      if (free === share) break;                          //@ heaviest
    }
    failed.add(used);                                     //@ fail
    return false;
  }

  return load(0, share, carts);                           //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] sorted;
  static int share;
  static boolean[] failed;

  static boolean canBalance(int[] crates, int carts) {
    sorted = crates.clone();
    Arrays.sort(sorted);
    int sum = Arrays.stream(sorted).sum();
    share = sum / carts;                                  //@ share
    if (sum % carts != 0 || sorted[sorted.length - 1] > share) return false;   //@ no
    failed = new boolean[1 << sorted.length];
    return load(0, share, carts);                         //@ end
  }

  static boolean load(int used, int free, int open) {
    if (open == 1) return true;                           //@ last
    for (int i = sorted.length - 1; i >= 0; i--) {
      if ((used >> i & 1) == 1 || sorted[i] > free) continue;
      int next = used | 1 << i, left = free - sorted[i];  //@ take
      if (!failed[next]) {                                //@ known
        if (left > 0 && load(next, left, open)) return true;
        if (left == 0 && load(next, share, open - 1)) return true;
      }
      if (free == share) break;                           //@ heaviest
    }
    failed[used] = true;                                  //@ fail
    return false;
  }
}
`,
        cpp: `
#include <algorithm>
#include <functional>
#include <numeric>
#include <vector>
using namespace std;

struct Loader {
  vector<int> crates;
  int share;
  vector<bool> failed;

  bool load(int used, int left, int open) {
    if (open == 1) return true;                           //@ last
    for (size_t i = 0; i < crates.size(); i++) {
      if (used >> i & 1 || crates[i] > left) continue;
      int next = used | 1 << i, after = left - crates[i];   //@ take
      if (!failed[next]) {                                //@ known
        if (after && load(next, after, open)) return true;
        if (!after && load(next, share, open - 1)) return true;
      }
      if (left == share) break;                           //@ heaviest
    }
    failed[used] = true;                                  //@ fail
    return false;
  }
};

bool canBalance(vector<int> crates, int carts) {
  sort(crates.begin(), crates.end(), greater<int>());
  int sum = accumulate(crates.begin(), crates.end(), 0), share = sum / carts;   //@ share
  if (sum % carts || crates[0] > share) return false;     //@ no
  Loader loader{crates, share, vector<bool>(1 << crates.size(), false)};
  return loader.load(0, share, carts);                    //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Only checks that the sum can be divided',
      js: `
function canBalance(crates, carts) {
  const sum = crates.reduce((a, b) => a + b, 0);
  return sum % carts === 0 && Math.max(...crates) <= sum / carts;
}
`,
    },
    {
      name: 'Always puts the next crate on the lightest cart',
      js: `
function canBalance(crates, carts) {
  const load = Array(carts).fill(0);
  for (const w of [...crates].sort((a, b) => b - a)) load[load.indexOf(Math.min(...load))] += w;
  return load.every((x) => x === load[0]);
}
`,
    },
    {
      name: 'Is content when one cart gets its share',
      js: `
function canBalance(crates, carts) {
  const sum = crates.reduce((a, b) => a + b, 0), share = sum / carts;
  if (sum % carts || Math.max(...crates) > share) return false;
  const sums = new Set([0]);
  for (const w of crates) for (const s of [...sums]) sums.add(s + w);
  return sums.has(share);
}
`,
    },
    {
      name: 'Uses the first cart with room and never steps back',
      js: `
function canBalance(crates, carts) {
  const share = crates.reduce((a, b) => a + b, 0) / carts, load = Array(carts).fill(0);
  for (const w of [...crates].sort((a, b) => b - a)) {
    const cart = load.findIndex((x) => x + w <= share);
    if (cart < 0) return false;
    load[cart] += w;
  }
  return true;
}
`,
    },
  ],
  mistakes: [
    { title: 'Trusting the sum', text: 'That 36 can be divided by 3 says only what each cart would have to carry. Whether crates make exactly 12, three times over, is the real question.', wrong: 'Only checks that the sum can be divided', shows: { crates: [7, 2, 9, 1, 8, 3, 6], carts: 3 } },
    { title: 'Always feeding the lightest cart', text: 'It feels fair, and it is often near. With 3, 3, 2, 2 and 2 for two carts it puts the two 3s apart and ends at 7 against 5. Only 3 + 3 against the three 2s is equal.', wrong: 'Always puts the next crate on the lightest cart', shows: { crates: [3, 3, 2, 2, 2], carts: 2 } },
    { title: 'Stopping after one good cart', text: 'For two carts that would be enough, because the other one gets the rest. With three carts the rest still has to be split evenly.', wrong: 'Is content when one cart gets its share', shows: { crates: [5, 1, 4, 4, 4], carts: 3 } },
    { title: 'Forgetting the step back', text: 'A crate that fits now can be in the way later. With 6, 4, 4, 3, 3 and 2 for two carts, 6 + 4 leaves one unit of room that nothing can fill. The 4 has to come off again.', wrong: 'Uses the first cart with room and never steps back', shows: { crates: [6, 4, 4, 3, 3, 2], carts: 2 } },
  ],
  questions: [
    { q: 'Why does it help to begin with the heaviest crate?', a: 'A heavy crate has few places where it fits, so few branches begin there. Small crates fit nearly everywhere. If they came first, every one of their placements would run into the same trouble with the heavy ones at the end.' },
    { q: 'Which way should I choose for 16 crates?', a: 'Both quick ones mostly take well under a second. The second needs hardly any memory and is short. The third has a guarantee: never more than 2ⁿ sets, however nasty the weights are.' },
    { q: 'Why is it enough to know which crates are gone?', a: 'Add up their weight. Divided by the share it gives the number of full carts, and the remainder is what lies on the cart being loaded. So nothing else about the past can make a difference.' },
    { q: 'Is there a fast method for hundreds of crates?', a: 'None is known that always works. The question belongs to the NP-complete ones, already with three crates for each cart. In practice people take a rule that gets near to equal loads and then swap crates.' },
    { q: 'How is this different from splitting into two equal halves?', a: 'With two groups one of them decides everything, and a table of reachable sums answers it. With three groups a table of single sums is not enough. It has to hold pairs of sums, and with every further cart it gets much larger.' },
  ],
  related: ['split-into-two-equal-sums', 'each-number-at-most-once', 'colour-a-map-with-k-colours'],
}
