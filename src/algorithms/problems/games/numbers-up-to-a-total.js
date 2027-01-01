const spoken = (xs, last = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}`)
const upTo = (n) => Array.from({ length: n }, (_, i) => i + 1)
const total = (xs) => xs.reduce((s, x) => s + x, 0)
const kilos = (n) => (n === 1 ? '1 kilo' : `${n} kilos`)
const allOf = (largest) => (largest * (largest + 1)) / 2
// Who is at turn after so many weights
const side = (n) => (n % 2 ? { who: 'She', whose: 'her turn', win: 'She wins', gets: 'she gets', me: 'her', other: 'you', gain: 'bad', loss: 'good' } : { who: 'You', whose: 'your turn', win: 'You win', gets: 'you get', me: 'you', other: 'her', gain: 'good', loss: 'bad' })
const never = (largest, pumpkin) => `All weights together are ${largest > 1 && largest < 9 ? `${upTo(largest).join(' + ')} = ` : ''}${kilos(allOf(largest))}, and the pumpkin has ${pumpkin}. Nobody can ever win, so return false.`

export default {
  rank: 772,
  title: 'Numbers up to a total',
  also: ['can i win', 'race to a total with each number once', 'numbers game without repetition', 'win by reaching the sum first'],
  level: 'medium',
  sections: ['dp-advanced'],
  tags: ['game theory', 'memoization', 'recursion', 'bitmask'],
  topics: [],
  about: 'Two players add numbers from 1 to k, each number only once. Whoever reaches the total first wins. Can the first player make sure of it?',

  task: [
    'At the market you play for a pumpkin with the greengrocer. The pumpkin of `pumpkin` kilos lies on one pan of her old scale. In a box are the weights of 1, 2, 3 and so on up to `largest` kilos, **one of each**. In turn each of you takes a weight out of the box and puts it on the other pan, where it stays.',
    'As soon as the weights are at least as heavy as the pumpkin, the game is over, and whoever put on the last weight takes it home. You begin, and both of you play as well as possible. Return true if you can make sure that you get the pumpkin. If the weights run out before, nobody gets it, and the answer is false.',
  ],
  call: {
    name: 'canWinThePumpkin',
    takes: {
      largest: { type: 'int', label: 'Heaviest weight', min: 1, max: 16, most: 4 },
      pumpkin: { type: 'int', label: 'Kilos of the pumpkin', min: 1, max: 200, most: 20 },
    },
    gives: 'bool',
  },
  examples: [
    { in: { largest: 4, pumpkin: 8 }, out: true, why: 'Put on the 3. With the 4 she gets to 7, and you add the 1. After the 1 or the 2 you win with the 4.' },
    { in: { largest: 4, pumpkin: 9 }, out: false, why: 'After every first weight she has a good answer. If you put on the 4, she takes the 1. You add the 2 or the 3, and she finishes with the other one.' },
    { in: { largest: 3, pumpkin: 7 }, out: false, why: '1 + 2 + 3 is only 6. The pumpkin stays where it is, and nobody wins.' },
    { in: { largest: 4, pumpkin: 3 }, out: true, why: 'Put on the 3 or the 4, and the game is over at once.' },
  ],
  limits: [
    { is: 'Weights up to 16 kilos', so: 'There are over 20 million million orders of 16 weights. But each weight is only in the box or not in the box, and that makes 65,536 different boxes.' },
    { is: 'A pumpkin of 1 to 200 kilos', so: 'All 16 weights together are 136 kilos. So there are pumpkins that nobody can win.' },
  ],
  hints: [
    'What do you have to know in the middle of a game to play on as well as possible? Everything that has happened, or less?',
    'First 1 and then 2, or first 2 and then 1: what is different for the rest of the game?',
    'If you know which weights are gone, do you still have to remember how heavy they are together? And how many different boxes are there for 16 weights?',
  ],
  asks: {
    views: { box: { type: 'row', index: false, label: 'weights: orange yours, blue hers' }, scale: { type: 'line', label: 'kilos on the scale' } },
    *steps({ largest, pumpkin }) {
      const cells = upTo(largest), high = Math.max(pumpkin, allOf(largest))
      const draw = (say, yours = [], hers = []) => {
        const on = total([...yours, ...hers])
        return { say, box: { cells, tone: { now: yours.map((w) => w - 1), pair: hers.map((w) => w - 1) } }, scale: { from: 0, to: high, points: [...new Set([on, pumpkin])], at: { weights: on, pumpkin }, tone: { [on >= pumpkin ? 'good' : 'now']: [on] } } }
      }
      yield draw('A pumpkin of 8 kilos, and one weight each of 1, 2, 3 and 4 kilos. You take turns with the greengrocer, and you begin.')
      yield draw('Say you put on the 3. It is not in the box any more, so she cannot use it, and you cannot use it again.', [3])
      yield draw('She puts on the 4. That makes 3 + 4 = 7 kilos, 1 too few.', [3], [4])
      yield draw('You add the 1. Now the weights are as heavy as the pumpkin. You put on the last one, so it is yours.', [3, 1], [4])
      yield draw('Can you make sure of that, whatever she puts on? With these weights and this pumpkin you can. Return true.')
    },
  },
  cases: [
    { name: 'One weight is enough', in: { largest: 1, pumpkin: 1 } },
    { name: 'One weight is not enough', in: { largest: 1, pumpkin: 2 } },
    { name: 'All four weights are needed', in: { largest: 4, pumpkin: 10 } },
    { name: 'All five weights are needed', in: { largest: 5, pumpkin: 15 } },
    { name: 'Lost if weights could be used twice', in: { largest: 5, pumpkin: 12 } },
    { name: 'One kilo more than the heaviest weight', in: { largest: 7, pumpkin: 8 } },
    { name: 'Seven weights, 15 kilos', in: { largest: 7, pumpkin: 15 } },
    { name: 'Eight weights, 23 kilos', in: { largest: 8, pumpkin: 23 } },
    { name: 'Eight weights, 31 kilos', in: { largest: 8, pumpkin: 31 } },
    { name: 'A pumpkin nobody can win', in: { largest: 16, pumpkin: 200 } },
  ],
  large: [12, 16],
  random(r, size) {
    if (size) return { largest: size, pumpkin: r.int(2 * size, allOf(size) - size) }
    const largest = r.int(1, 4)
    return { largest, pumpkin: r.int(1, allOf(largest) + 1) }
  },
  worst: (n) => ({ largest: n, pumpkin: n === 16 ? 108 : Math.round(allOf(n) * 0.72) }),

  approaches: [
    {
      id: 'every-order-of-the-weights',
      name: 'Try the weights in every order',
      time: 'O(k!)', space: 'O(k)', growth: false,
      cost: 'k is the number of weights. For 4 weights and 8 kilos these are 15 positions. For 10 weights and 50 kilos there are already 15,341, and for 13 weights 159,532.',
      idea: [
        'Put yourself in the place of the one whose turn it is. Take each weight that is still in the box. If the kilos are enough with it, the game is won.',
        'If they are not enough, the other one is at turn with one weight less. Then ask the same question for her. If she cannot win from there, the weight was a good one.',
        'As soon as one good weight is found, stop. If none is good, the one at turn loses. The function `wins` does this: it calls itself for the turn of the other player.',
        'Before all that, add up the weights. If they are too light together, nobody can win.',
      ],
      right: 'Each call has one weight less in the box, so the calls come to an end. The weights are not too light together, so the total is reached before the box is empty, and every game has a winner. Every weight is tried until a good one is found, so no chance to win is overlooked.',
      use: 'For up to about 10 weights. It is short, and good for testing the faster ways.',
      views: { orders: { type: 'tree', label: 'weights put on so far, in this order' }, box: { type: 'row', index: false, label: 'weights still in the box' } },
      *steps({ largest, pumpkin }) {
        const cells = [''], kids = [[]], paths = [[]], tone = { good: [], bad: [] }, told = {}, before = new Map()
        // First the whole tree, so that every circle keeps its place, then the walk through it.
        const grow = (i, path) => {
          for (const w of upTo(largest)) {
            if (path.includes(w)) continue
            if (total(path) + w >= pumpkin) return true
            const j = cells.push('') - 1
            kids.push([]); paths.push([...path, w]); kids[i].push(j)
            if (!grow(j, [...path, w])) return true
          }
          return false
        }
        const possible = allOf(largest) >= pumpkin
        if (possible) grow(0, [])
        const draw = (at, say, path, i, w) => ({
          at, say, vars: { kilos: total(path), pumpkin },
          orders: { cells: [...cells], kids, tone: { good: [...tone.good], bad: [...tone.bad], now: i === undefined || [...tone.good, ...tone.bad].includes(i) ? [] : [i] } },
          box: { cells: upTo(largest), tone: { gone: path.map((x) => x - 1), now: w ? [w - 1] : [] } },
        })
        cells[0] = 'start'
        if (!possible) { yield draw('never', never(largest, pumpkin), [], 0); return false }
        yield draw('begin', `No weight is on the scale, and it is your turn. Try the 1 first, then the others. Green will mean that you win from there, red that she does.`, [], 0)
        function* visit(i) {
          const path = paths[i], sum = total(path), s = side(path.length), name = i ? path.join(', ') : 'Start'
          cells[i] = i ? path.join(' ') : 'start'
          const key = [...path].sort().join(' '), first = before.get(key)
          if (!first) before.set(key, name)
          let next = 0
          const lost = []
          for (const w of upTo(largest)) {
            if (path.includes(w)) continue
            if (sum + w >= pumpkin) {
              tone[s.gain].push(i)
              yield draw('enough', first ? `${name}: ${s.whose}, and the same weights as in ${first}. Again ${s.who === 'You' ? 'you win' : 'she wins'} with the ${w}.`
                : told.enough ? `${name}: ${kilos(sum)}, ${s.whose}. ${lost.length ? `The ${spoken(lost)} would help ${s.other}, but with` : 'With'} the ${w} ${s.gets} to ${sum + w}. ${s.win}.`
                : `${name}: ${sum ? `these are ${kilos(sum)}, and it is ${s.whose}` : `it is ${s.whose}`}. With the ${w} ${s.gets} to ${sum + w}, and the pumpkin has ${pumpkin}. ${s.win} from here.`, path, i, w)
              told.enough = true
              return true
            }
            const child = kids[i][next++], theirs = yield* visit(child)
            if (theirs) { lost.push(w); continue }
            tone[s.gain].push(i)
            yield draw('good', i ? `${name}: ${s.whose}. With the ${w} ${s.who === 'You' ? 'you bring' : 'she brings'} ${s.other} to ${[...path, w].join(', ')}, where ${s.other === 'you' ? 'you lose' : 'she loses'}. So ${s.win.toLowerCase()}${told.good ? '' : ', and the other weights need not be tried'}.`
              : `Start: your turn. ${lost.length ? `${spoken(lost)} ${lost.length > 1 ? 'lead' : 'leads'} to her winning, but after` : 'After'} the ${w} she loses. That is your first weight. Return true.`, path, i, w)
            told.good = true
            return true
          }
          tone[s.loss].push(i)
          yield draw('none', first ? `${name}: ${s.whose}, and again ${s.who === 'You' ? 'you lose' : 'she loses'} after every weight. All this was worked out before for ${first}, only the order was another one.`
            : i ? `${name}: ${s.whose}. ${lost.length > 1 ? `${spoken(lost)} were tried, and after each of them ${s.other === 'you' ? 'you win' : 'she wins'}` : `Only the ${lost[0]} could be tried, and after it ${s.other === 'you' ? 'you win' : 'she wins'}`}. So ${s.who === 'You' ? 'you lose' : 'she loses'} here.` : 'Start: whatever you put on first, she wins. Return false.', path, i)
          return false
        }
        return yield* visit(0)
      },
      code: {
        python: `
def can_win_the_pumpkin(largest, pumpkin):
    if largest * (largest + 1) // 2 < pumpkin:
        return False                                   #@ never
    on_scale = [False] * (largest + 1)

    def wins(kilos):
        for w in range(1, largest + 1):
            if on_scale[w]:
                continue
            if kilos + w >= pumpkin:
                return True                            #@ enough
            on_scale[w] = True
            other_wins = wins(kilos + w)
            on_scale[w] = False
            if not other_wins:
                return True                            #@ good
        return False                                   #@ none

    return wins(0)                                     #@ begin
`,
        js: `
function canWinThePumpkin(largest, pumpkin) {
  if ((largest * (largest + 1)) / 2 < pumpkin) return false;   //@ never
  const onScale = new Array(largest + 1).fill(false);

  function wins(kilos) {
    for (let w = 1; w <= largest; w++) {
      if (onScale[w]) continue;
      if (kilos + w >= pumpkin) return true;           //@ enough
      onScale[w] = true;
      const otherWins = wins(kilos + w);
      onScale[w] = false;
      if (!otherWins) return true;                     //@ good
    }
    return false;                                      //@ none
  }

  return wins(0);                                      //@ begin
}
`,
        java: `
class Solution {
  static boolean canWinThePumpkin(int largest, int pumpkin) {
    if (largest * (largest + 1) / 2 < pumpkin) return false;   //@ never
    return wins(0, new boolean[largest + 1], pumpkin);   //@ begin
  }

  static boolean wins(int kilos, boolean[] onScale, int pumpkin) {
    for (int w = 1; w < onScale.length; w++) {
      if (onScale[w]) continue;
      if (kilos + w >= pumpkin) return true;           //@ enough
      onScale[w] = true;
      boolean otherWins = wins(kilos + w, onScale, pumpkin);
      onScale[w] = false;
      if (!otherWins) return true;                     //@ good
    }
    return false;                                      //@ none
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool wins(int kilos, vector<bool>& onScale, int pumpkin) {
  for (int w = 1; w < (int)onScale.size(); w++) {
    if (onScale[w]) continue;
    if (kilos + w >= pumpkin) return true;             //@ enough
    onScale[w] = true;
    bool otherWins = wins(kilos + w, onScale, pumpkin);
    onScale[w] = false;
    if (!otherWins) return true;                       //@ good
  }
  return false;                                        //@ none
}

bool canWinThePumpkin(int largest, int pumpkin) {
  if (largest * (largest + 1) / 2 < pumpkin) return false;   //@ never
  vector<bool> onScale(largest + 1, false);
  return wins(0, onScale, pumpkin);                    //@ begin
}
`,
      },
    },
    {
      id: 'remember-each-box',
      name: 'Remember the result for each box',
      time: 'O(k · 2ᵏ)', space: 'O(2ᵏ)',
      cost: 'Each weight is on the scale or in the box, so there are at most 2ᵏ boxes. For 10 weights and 50 kilos only 404 of them come up, instead of 15,341 positions.',
      idea: [
        'First 1 and then 2, or first 2 and then 1: the same weights are gone, and the same player is at turn. So the rest of the game is the same, and there is no need to work it out twice.',
        'What has to be remembered is **which weights are gone**, nothing else. Their kilos follow from that, and so does whose turn it is.',
        'Write down each result under this name. In the code the name is a text of 0 and 1: `1100` means that of four weights the 1 and the 2 are gone. Before working out a box, look whether its name is known.',
      ],
      right: 'Two games with the same weights gone allow the same moves, now and later. So the same player wins in both, and a result that was found once holds each time.',
      use: 'The usual way for up to about 20 weights.',
      views: { boxes: { type: 'graph', directed: true, label: 'weights that are gone, in any order' }, box: { type: 'row', index: false, label: 'weights still in the box' } },
      *steps({ largest, pumpkin }) {
        const possible = allOf(largest) >= pumpkin, sets = [], nodeOf = new Map(), edges = [], result = [], told = {}
        const keyOf = (set) => set.join(' ') || 'start'
        // The whole walk once without drawing, to give every box its place
        const visited = [], links = [], seen = new Map()
        const walk = (set) => {
          const key = keyOf(set)
          seen.set(key, false); visited.push(set)
          for (const w of upTo(largest)) {
            if (set.includes(w)) continue
            if (total(set) + w >= pumpkin) { seen.set(key, true); return true }
            const next = [...set, w].sort((a, b) => a - b), k = keyOf(next)
            links.push([key, k])
            if (!(seen.has(k) ? seen.get(k) : walk(next))) { seen.set(key, true); return true }
          }
          return false
        }
        if (possible) walk([])
        else visited.push([])
        const place = new Map([['start', [0, 0]]])
        for (let level = 1; visited.some((s) => s.length === level); level++) {
          const row = visited.filter((s) => s.length === level).map(keyOf), from = (k) => { const xs = links.filter(([, b]) => b === k).map(([a]) => place.get(a)[1]); return total(xs) / xs.length }
          const order = new Map(row.map((k) => [k, from(k)]))
          row.sort((a, b) => order.get(a) - order.get(b)).forEach((k, c) => place.set(k, [level * 1.45, c - (row.length - 1) / 2]))
        }
        const draw = (at, say, set, w, path) => {
          const i = nodeOf.get(keyOf(set)), good = [], bad = []
          result.forEach((r, j) => { if (r !== undefined) (r === (sets[j].length % 2 === 0) ? good : bad).push(j) })
          return {
            at, say, vars: { kilos: total(set), known: result.filter((r) => r !== undefined).length },
            boxes: { nodes: sets.map(keyOf), edges: edges.map((e) => [...e]), pos: sets.map((s) => place.get(keyOf(s))), tone: { good, bad, now: result[i] === undefined ? [i] : [] }, paths: path ? { now: [path] } : {} },
            box: { cells: upTo(largest), tone: { gone: set.map((x) => x - 1), now: w ? [w - 1] : [] } },
          }
        }
        const enter = (set) => { const j = sets.push(set) - 1; nodeOf.set(keyOf(set), j); result.push(undefined); return j }
        enter([])
        if (!possible) { yield draw('never', never(largest, pumpkin), []); return false }
        yield draw('begin', 'The same walk as before. But now a circle names the weights that are gone, no matter in which order. Green means that you win from there, red that she does.', [])
        function* visit(set) {
          const i = nodeOf.get(keyOf(set)), sum = total(set), s = side(set.length), name = set.length ? set.join(', ') : 'Start', lost = []
          for (const w of upTo(largest)) {
            if (set.includes(w)) continue
            if (sum + w >= pumpkin) {
              result[i] = true
              yield draw(['enough', 'keep'], `${name}: ${sum ? `${kilos(sum)}, ` : ''}${s.whose}. ${lost.length ? `The ${spoken(lost)} would help ${s.other}, but with` : 'With'} the ${w} ${s.gets} to ${sum + w}. ${s.win}${told.enough ? '' : ', and we write that down'}.`, set, w)
              told.enough = true
              return true
            }
            const next = [...set, w].sort((a, b) => a - b), k = keyOf(next), met = nodeOf.has(k), j = met ? nodeOf.get(k) : enter(next)
            edges.push([i, j])
            if (met) {
              yield draw('known', told.known ? `${name}, then the ${w}: that is ${k} again. ${result[j] === (next.length % 2 === 0) ? 'You win' : 'She wins'} there, as we know.` : `${name}, then the ${w}: now ${spoken(next)} are gone. We had that before, in another order, and wrote down who wins: ${result[j] === (next.length % 2 === 0) ? 'you do' : 'she does'}. So the work is saved.`, set, w, [i, j])
              told.known = true
            }
            const theirs = met ? result[j] : yield* visit(next)
            if (theirs) { lost.push(w); continue }
            result[i] = true
            yield draw(['good', 'keep'], set.length ? `${name}: ${s.whose}. With the ${w} ${s.who === 'You' ? 'you bring' : 'she brings'} ${s.other} to ${k}, where ${s.other === 'you' ? 'you lose' : 'she loses'}. ${s.win}.` : `Start: your turn. After the ${w} she loses, so put it on first. Return true.`, set, w)
            return true
          }
          result[i] = false
          yield draw(['none', 'keep'], set.length ? `${name}: ${s.whose}. After ${spoken(lost, 'or')} ${s.other === 'you' ? 'you win' : 'she wins'}, and there is no other weight. So ${s.who === 'You' ? 'you lose' : 'she loses'} here.` : 'Start: whatever you put on first, she wins. Return false.', set)
          return false
        }
        return yield* visit([])
      },
      code: {
        python: `
def can_win_the_pumpkin(largest, pumpkin):
    if largest * (largest + 1) // 2 < pumpkin:
        return False                                   #@ never
    known = {}

    def wins(gone, kilos):
        if gone in known:
            return known[gone]                         #@ known
        result = False
        for w in range(1, largest + 1):
            if gone[w - 1] == "1":
                continue
            if kilos + w >= pumpkin:
                result = True                          #@ enough
                break
            if not wins(gone[:w - 1] + "1" + gone[w:], kilos + w):
                result = True                          #@ good
                break
        known[gone] = result                           #@ keep
        return result                                  #@ none

    return wins("0" * largest, 0)                      #@ begin
`,
        js: `
function canWinThePumpkin(largest, pumpkin) {
  if ((largest * (largest + 1)) / 2 < pumpkin) return false;   //@ never
  const known = new Map();

  function wins(gone, kilos) {
    if (known.has(gone)) return known.get(gone);       //@ known
    let result = false;
    for (let w = 1; w <= largest && !result; w++) {
      if (gone[w - 1] === '1') continue;
      if (kilos + w >= pumpkin) {
        result = true;                                 //@ enough
      } else if (!wins(gone.slice(0, w - 1) + '1' + gone.slice(w), kilos + w)) {
        result = true;                                 //@ good
      }
    }
    known.set(gone, result);                           //@ keep
    return result;                                     //@ none
  }

  return wins('0'.repeat(largest), 0);                 //@ begin
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean canWinThePumpkin(int largest, int pumpkin) {
    if (largest * (largest + 1) / 2 < pumpkin) return false;   //@ never
    return wins("0".repeat(largest), 0, pumpkin, new HashMap<>());   //@ begin
  }

  static boolean wins(String gone, int kilos, int pumpkin, Map<String, Boolean> known) {
    if (known.containsKey(gone)) return known.get(gone);   //@ known
    boolean result = false;
    for (int w = 1; w <= gone.length() && !result; w++) {
      if (gone.charAt(w - 1) == '1') continue;
      if (kilos + w >= pumpkin) {
        result = true;                                 //@ enough
      } else {
        String next = gone.substring(0, w - 1) + "1" + gone.substring(w);
        if (!wins(next, kilos + w, pumpkin, known)) result = true;   //@ good
      }
    }
    known.put(gone, result);                           //@ keep
    return result;                                     //@ none
  }
}
`,
        cpp: `
#include <string>
#include <unordered_map>
using namespace std;

bool wins(const string& gone, int kilos, int pumpkin, unordered_map<string, bool>& known) {
  auto found = known.find(gone);
  if (found != known.end()) return found->second;      //@ known
  bool result = false;
  for (int w = 1; w <= (int)gone.size() && !result; w++) {
    if (gone[w - 1] == '1') continue;
    if (kilos + w >= pumpkin) {
      result = true;                                   //@ enough
    } else {
      string next = gone;
      next[w - 1] = '1';
      if (!wins(next, kilos + w, pumpkin, known)) result = true;   //@ good
    }
  }
  known[gone] = result;                                //@ keep
  return result;                                       //@ none
}

bool canWinThePumpkin(int largest, int pumpkin) {
  if (largest * (largest + 1) / 2 < pumpkin) return false;   //@ never
  unordered_map<string, bool> known;
  return wins(string(largest, '0'), 0, pumpkin, known);   //@ begin
}
`,
      },
    },
    {
      id: 'count-down-in-base-two',
      name: 'Count down with a number in base two',
      time: 'O(k · 2ᵏ)', space: 'O(2ᵏ)',
      cost: 'There are 2ᵏ numbers, and for each one all k digits are looked at. That is as much as before in the worst case. But a plain list replaces the texts and the calls, so each step is much faster.',
      idea: [
        'A text of 0 and 1 is a **number in base two**. Let the last digit stand for the weight 1, the digit before it for the 2, and so on. Then 0011 means that 1 and 2 are gone, the box called 1100 before, and its value is 3. So the numbers from 0 to 2ᵏ - 1 name all boxes, and a plain list can hold the results.',
        'Putting on a weight turns a 0 into a 1, and that makes the number larger. So begin with the largest number and **count down**. Then every result that is needed is already in the list.',
        'If the weights that are gone are heavy enough, the game is over. The other one has just put on the last weight, so whoever would be at turn has lost. In every other box a player wins if some weight leads to a lost one.',
        'In the code `1 << i` stands for the weight `i + 1`. `gone & (1 << i)` is 0 as long as it is in the box, and adding `1 << i` takes it out.',
      ],
      right: 'Each number is worked out only from larger ones, and those come earlier. The first entry in the list, 0000, is the box in which nothing is gone, and that is the beginning of the game.',
      use: 'If k is close to 20 and time matters. The way before may be faster if only few boxes come up.',
      views: { gone: { type: 'grid', label: 'above: the weights, 1 means gone' }, wins: { type: 'map', label: 'for the one at turn this box is' } },
      *steps({ largest, pumpkin }) {
        const k = largest, bin = (g) => g.toString(2).padStart(k, '0'), weights = (g) => upTo(k).filter((w) => g & (1 << (w - 1))), wins = [], told = {}
        const done = []
        const draw = (at, say, g, now = [], pair = [], w) => ({
          at, say, vars: { gone: g, kilos: total(weights(g)) },
          gone: { rows: [[...bin(g)]], top: upTo(k).reverse().map(String), left: ['gone'], tone: w ? { now: [[0, k - w]] } : {} },
          wins: { pairs: done.map((x) => [bin(x), wins[x] ? 'won' : 'lost']), tone: { now: now.map(bin), pair: pair.map(bin) } },
        })
        const all = 2 ** k - 1
        if (allOf(k) < pumpkin) { yield draw('never', never(largest, pumpkin), 0); return false }
        yield draw('begin', `${bin(all)}: ${k === 1 ? 'the weight is' : 'all weights are'} gone. Start with this number and count down to ${bin(0)}, where every weight is still in the box.`, all)
        let g = all
        const over = []
        for (; g >= 0 && total(weights(g)) >= pumpkin; g--) { over.push(g); wins[g] = false; done.push(g) }
        yield draw('over', `${over.length > 4 ? `${over.slice(0, 2).map(bin).join(', ')} and ${over.length - 2} more` : spoken(over.map(bin))}: ${over.length > 1 ? `each time at least ${kilos(pumpkin)} are` : `${kilos(total(weights(over[0])))} ${allOf(k) === 1 ? 'is' : 'are'}`} on the scale. The game is over, and the other one put on the last weight. So the one at turn has lost.`, over.at(-1), over)
        for (; g >= 0; g--) {
          const sum = total(weights(g)), free = upTo(k).filter((w) => !(g & (1 << (w - 1)))), end = g === 0
          if (sum >= pumpkin) {
            wins[g] = false; done.push(g)
            yield draw('over', `${bin(g)}: ${kilos(sum)}, that is enough. The game is over, so this counts as lost again.`, g, [g])
            continue
          }
          const w = free.find((x) => !wins[g | (1 << (x - 1))])
          wins[g] = w !== undefined; done.push(g)
          const next = (x) => g | (1 << (x - 1))
          if (w) {
            yield draw(end ? ['try', 'won', 'end'] : ['try', 'won'], end ? `${bin(0)}: the beginning of the game. The ${w} leads to ${bin(next(w))}, and that is lost for her. So you win with the ${w} as your first weight. Return true.`
              : told.won ? `${bin(g)}: the ${w} leads to ${bin(next(w))}, which is lost. So this is won.`
                : `${bin(g)}: ${kilos(sum)}. Put on the ${w}, and the 0 below it becomes a 1. That is ${bin(next(w))}, which is lost for the other one. So this box is won.`, g, [g], [next(w)], w)
            told.won = true
          } else {
            yield draw(end ? ['try', 'end'] : 'try', end ? `${bin(0)}: the beginning of the game. ${free.length > 1 ? 'Every weight leads' : 'The only weight leads'} to a box that is won for her. Return false.`
              : `${bin(g)}: ${spoken(free.map((x) => `the ${x}`), 'or')} would lead to ${spoken(free.map((x) => bin(next(x))), 'or')}, and ${free.length > 2 ? 'all of them are' : free.length > 1 ? 'both are' : 'that is'} won for the other one. So this is lost.`, g, [g], free.map(next))
          }
        }
        return wins[0]
      },
      code: {
        python: `
def can_win_the_pumpkin(largest, pumpkin):
    if largest * (largest + 1) // 2 < pumpkin:
        return False                                   #@ never
    wins = [False] * (1 << largest)                    #@ begin
    for gone in range((1 << largest) - 1, -1, -1):     #@ begin
        kilos = 0
        for i in range(largest):
            if gone & (1 << i):
                kilos += i + 1
        if kilos >= pumpkin:
            continue                                   #@ over
        for i in range(largest):
            if not gone & (1 << i) and not wins[gone + (1 << i)]:   #@ try
                wins[gone] = True                      #@ won
                break
    return wins[0]                                     #@ end
`,
        js: `
function canWinThePumpkin(largest, pumpkin) {
  if ((largest * (largest + 1)) / 2 < pumpkin) return false;   //@ never
  const wins = new Array(1 << largest).fill(false);    //@ begin
  for (let gone = (1 << largest) - 1; gone >= 0; gone--) {   //@ begin
    let kilos = 0;
    for (let i = 0; i < largest; i++) {
      if (gone & (1 << i)) kilos += i + 1;
    }
    if (kilos >= pumpkin) continue;                    //@ over
    for (let i = 0; i < largest; i++) {
      if (!(gone & (1 << i)) && !wins[gone + (1 << i)]) {   //@ try
        wins[gone] = true;                             //@ won
        break;
      }
    }
  }
  return wins[0];                                      //@ end
}
`,
        java: `
class Solution {
  static boolean canWinThePumpkin(int largest, int pumpkin) {
    if (largest * (largest + 1) / 2 < pumpkin) return false;   //@ never
    boolean[] wins = new boolean[1 << largest];        //@ begin
    for (int gone = (1 << largest) - 1; gone >= 0; gone--) {   //@ begin
      int kilos = 0;
      for (int i = 0; i < largest; i++) {
        if ((gone & (1 << i)) != 0) kilos += i + 1;
      }
      if (kilos >= pumpkin) continue;                  //@ over
      for (int i = 0; i < largest; i++) {
        if ((gone & (1 << i)) == 0 && !wins[gone + (1 << i)]) {   //@ try
          wins[gone] = true;                           //@ won
          break;
        }
      }
    }
    return wins[0];                                    //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool canWinThePumpkin(int largest, int pumpkin) {
  if (largest * (largest + 1) / 2 < pumpkin) return false;   //@ never
  vector<bool> wins(1 << largest, false);              //@ begin
  for (int gone = (1 << largest) - 1; gone >= 0; gone--) {   //@ begin
    int kilos = 0;
    for (int i = 0; i < largest; i++) {
      if (gone & (1 << i)) kilos += i + 1;
    }
    if (kilos >= pumpkin) continue;                    //@ over
    for (int i = 0; i < largest; i++) {
      if (!(gone & (1 << i)) && !wins[gone + (1 << i)]) {   //@ try
        wins[gone] = true;                             //@ won
        break;
      }
    }
  }
  return wins[0];                                      //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Forgets that each weight is there only once',
      js: `
function canWinThePumpkin(largest, pumpkin) {
  if ((largest * (largest + 1)) / 2 < pumpkin) return false;
  return pumpkin % (largest + 1) !== 0;
}
`,
    },
    {
      name: 'Always puts on the heaviest weight that is left',
      js: `
function canWinThePumpkin(largest, pumpkin) {
  if ((largest * (largest + 1)) / 2 < pumpkin) return false;
  let kilos = 0, turns = 0;
  for (let w = largest; kilos < pumpkin; w--) { kilos += w; turns++; }
  return turns % 2 === 1;
}
`,
    },
    {
      name: 'Remembers the kilos and not the weights',
      js: `
function canWinThePumpkin(largest, pumpkin) {
  if ((largest * (largest + 1)) / 2 < pumpkin) return false;
  const known = new Map();
  function wins(gone, kilos) {
    if (known.has(kilos)) return known.get(kilos);
    let result = false;
    for (let i = 0; i < largest && !result; i++) {
      if (gone & (1 << i)) continue;
      if (kilos + i + 1 >= pumpkin || !wins(gone | (1 << i), kilos + i + 1)) result = true;
    }
    known.set(kilos, result);
    return result;
  }
  return wins(0, 0);
}
`,
    },
    {
      name: 'Takes an empty box for a defeat',
      js: `
function canWinThePumpkin(largest, pumpkin) {
  const known = new Map();
  function wins(gone, kilos) {
    if (known.has(gone)) return known.get(gone);
    let result = false;
    for (let i = 0; i < largest && !result; i++) {
      if (gone & (1 << i)) continue;
      if (kilos + i + 1 >= pumpkin || !wins(gone | (1 << i), kilos + i + 1)) result = true;
    }
    known.set(gone, result);
    return result;
  }
  return wins(0, 0);
}
`,
    },
  ],
  mistakes: [
    { title: 'Using a rule for games with repetition', text: 'If weights could be used again, you would put on the 4 and answer her next weight so that both together are 5: 4 + 5 = 9. But when she takes the 1, there is no second 4 for you.', wrong: 'Forgets that each weight is there only once', shows: { largest: 4, pumpkin: 9 } },
    { title: 'Always taking the heaviest weight', text: 'With the 4 you only help her: she adds the 2 or the 3 and has the pumpkin. Put on the 1 instead. She cannot reach 6 yet, and whatever she adds, you can.', wrong: 'Always puts on the heaviest weight that is left', shows: { largest: 4, pumpkin: 6 } },
    { title: 'Remembering only the kilos', text: '3 kilos can be the weight 3 alone, or 1 and 2 together. In the first case she is at turn, in the second you are, and other weights are left. So the kilos do not tell who wins.', wrong: 'Remembers the kilos and not the weights', shows: { largest: 4, pumpkin: 10 } },
    { title: 'Treating an empty box as a defeat', text: 'If no weight is left and the pumpkin is still heavier, nobody has won. But the function finds no good weight and says that the one at turn loses, so the other one seems to win. Compare the sum of all weights with the pumpkin before you start.', wrong: 'Takes an empty box for a defeat', shows: { largest: 1, pumpkin: 2 } },
  ],
  questions: [
    { q: 'Why is it not necessary to remember whose turn it is?', a: 'It follows from the number of weights that are gone. After an even number you are at turn, after an odd number she is. So one box can never come up for both of you.' },
    { q: 'Is there a rule for who wins, without all this work?', a: 'Only for some pumpkins. With 16 weights and up to 60 kilos you lose for 17, 33, 34, 38, 51 and 59, and there is no simple pattern in that. But one case is always the same: if the pumpkin has 1 kilo more than the heaviest weight, she can finish after any weight of yours.' },
    { q: 'What if the pumpkin is as heavy as all weights together?', a: 'Then every weight is needed, and nobody has a real choice. With an odd number of weights you put on the last one and win, with an even number she does.' },
    { q: 'What if the weights have to match the pumpkin exactly?', a: 'Then a weight that makes them too heavy is not allowed. In the code `>=` becomes `==`, and heavier sums are skipped. The box can then have weights left and still allow no move, so decide first who wins in that case.' },
    { q: 'How far can this go?', a: 'Each further weight doubles the number of boxes. 20 weights are about a million, which is fine. 30 weights are over a billion: a gigabyte with one byte for each box, and about 30 billion steps.' },
  ],
  related: ['take-one-to-k-stones', 'token-on-a-network-of-arrows', 'split-into-k-equal-groups', 'value-of-a-game-tree'],
}
