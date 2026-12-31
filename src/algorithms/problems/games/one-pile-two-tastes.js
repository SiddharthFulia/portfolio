const spoken = (xs, last = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}`)
const letter = (i) => (i < 26 ? String.fromCharCode(65 + i) : `${i}`)
const points = (n) => (n === 1 ? '1 point' : `${n} points`)
const total = (xs) => xs.reduce((s, x) => s + x, 0)
const all = (xs) => xs.map((_, i) => i)

export default {
  rank: 771,
  title: 'One pile, two tastes',
  also: ['stone game vi', 'stone game 6', 'optimal picks when both value things differently', 'greedy by the sum of both values'],
  level: 'medium',
  tags: ['game theory', 'greedy', 'sorting', 'counting', 'memoization'],
  topics: ['sorting', 'greedy-knapsack'],
  about: 'Two people take things from one pile in turn, and each thing is worth something else to each of them. By how much does the first one lead?',

  task: [
    'Nina and Tom have made jam all summer, and now they share out the jars. They take one jar in turn until none is left. Nina begins. Their tastes differ, so each of them has given points to every jar: `nina[i]` and `tom[i]` are the points for jar i.',
    'In the end Nina adds up her points for the jars she took, and Tom adds up his points for his jars. The **lead** is her sum minus his. Nina wants it as large as possible, Tom as small as possible, and both choose as well as they can. Return the lead. It may be negative.',
  ],
  call: {
    name: 'leadOfNina',
    takes: {
      nina: { type: 'int[]', label: 'Points from Nina', min: 0, max: 1000, least: 1, upTo: 100000, most: 5 },
      tom: { type: 'int[]', label: 'Points from Tom', min: 0, max: 1000, least: 1, upTo: 100000, most: 5 },
    },
    gives: 'int',
    valid: ({ nina, tom }) => (nina.length === tom.length ? undefined : 'Every jar needs points from both, so the two lists have to be equally long.'),
  },
  examples: [
    { in: { nina: [1, 2, 8, 5], tom: [4, 9, 1, 4] }, out: 2, why: 'Nina first takes the jar with 2 and 9, although it gives her only 2 points. In the end she has 10 or 7 points and Tom 8 or 5. The lead is 2 in both cases.' },
    { in: { nina: [6], tom: [3] }, out: 6, why: 'There is one jar, and Nina takes it. Tom gets nothing.' },
    { in: { nina: [4, 1, 6], tom: [4, 1, 6] }, out: 3, why: 'Here both like the same jars. They take 6, 4 and 1 in this order: 6 - 4 + 1 = 3.' },
    { in: { nina: [1, 1], tom: [9, 8] }, out: -7, why: 'Nina gets 1 point for either jar. She takes the one with 9 for Tom, and he takes the one with 8: 1 - 8 = -7.' },
  ],
  limits: [
    { is: '1 to 100,000 jars', so: 'For 100,000 jars there are far too many orders to try. Sorting them takes a fraction of a second.' },
    { is: '0 to 1000 points for a jar', so: 'No sum is larger than 100 million, so a plain int is large enough. The points of both together are at most 2000, and that allows a way without sorting.' },
  ],
  hints: [
    'Two jars only, with 5 and 1 points for Nina, 4 and 9 for Tom. Which one should Nina take? Work out both cases.',
    'If a jar goes to Nina and not to Tom, two things change: her points and his. How much does the lead change by that?',
    'Now ask the same for Tom. How much is a jar worth to him if he takes it before Nina does? Compare the two numbers.',
  ],
  asks: {
    views: { jars: { type: 'grid', label: 'points for each jar' } },
    *steps({ nina, tom }) {
      const draw = (say, tone = {}) => ({ say, jars: { rows: [nina, tom], top: nina.map((_, i) => letter(i)), left: ['Nina', 'Tom'], tone } })
      yield draw('Four jars, A to D. The upper line says how many points each jar is worth to Nina, the lower line how many to Tom.')
      yield draw('They take one jar in turn, and Nina begins. If she takes C, she gets her 8 points for it. What Tom thinks of C does not matter any more.', { now: [[0, 2]], gone: [[1, 2]] })
      yield draw('Then Tom takes B with 9 points, Nina takes D with 5, and A is left for Tom with 4.', { now: [[0, 2], [0, 3]], pair: [[1, 1], [1, 0]], gone: [[1, 2], [1, 3], [0, 1], [0, 0]] })
      yield draw('Nina has 8 + 5 = 13 points, and Tom has 9 + 4 = 13. The lead is 13 - 13 = 0. Nina can do better.', { now: [[0, 2], [0, 3]], pair: [[1, 1], [1, 0]], gone: [[1, 2], [1, 3], [0, 1], [0, 0]] })
      yield draw('How large is the lead if both choose as well as they can? Here it is 2.')
    },
  },
  cases: [
    { name: 'Tom has better points everywhere', in: { nina: [1, 2, 3], tom: [7, 8, 9] } },
    { name: 'All jars are worth the same together', in: { nina: [1, 5, 9, 3, 7], tom: [9, 5, 1, 7, 3] } },
    { name: 'No points at all', in: { nina: [0, 0], tom: [0, 0] } },
    { name: 'Three jars with equal sums, then one', in: { nina: [4, 2, 6, 3], tom: [4, 6, 2, 0] } },
    { name: 'Two groups of three equal sums', in: { nina: [3, 3, 3, 1, 1, 1], tom: [3, 3, 3, 1, 1, 1] } },
    { name: 'The largest points there are', in: { nina: [1000, 0, 1000], tom: [1000, 1000, 0] } },
    { name: 'Eight jars', in: { nina: [7, 2, 9, 4, 4, 1, 8, 3], tom: [1, 8, 9, 5, 2, 6, 3, 3] } },
  ],
  large: [1000, 100000],
  random(r, size) {
    const n = size ?? r.int(1, 5), high = size ? 1000 : r.pick([4, 9])
    return { nina: r.ints(n, 0, high), tom: r.ints(n, 0, high) }
  },
  worst: (n) => ({ nina: Array.from({ length: n }, (_, i) => (i * 389) % 1001), tom: Array.from({ length: n }, (_, i) => 1000 - ((i * 7) % 900)) }),

  approaches: [
    {
      id: 'every-rest-that-can-be-left',
      name: 'Work out every rest that can be left',
      time: 'O(n · 2ⁿ)', space: 'O(2ⁿ)',
      cost: 'Each jar is either still there or gone, so n jars can leave 2ⁿ different rests. For 4 jars these are 16, for 30 jars more than a billion.',
      idea: [
        'Call the jars that are left at some moment a **rest**. Whose turn it is follows from their number, and what was taken before does not matter for the best way to go on. So each rest has one certain lead **from here on**.',
        'To find it, try each jar that is left. If Nina takes it, her points count as plus. If Tom takes it, his points count as minus. Add the lead of the rest that remains then. Nina keeps the largest result, Tom the smallest.',
        'A rest needs only the results of smaller rests, so begin with a single jar and work up to all of them. In the code `left` is a number, and its digits in base two say which jars are there. The last digit stands for A, the one before it for B, so 0101 means A and C. Counting it upwards brings the rests in a good order.',
      ],
      right: 'If nothing is left, the lead from here on is 0. Every other rest is worked out from smaller ones, with all choices that there are. Taking a jar away makes the number `left` smaller, so counting upwards never needs a result that is not there yet.',
      use: 'For up to about 20 jars, and to check a faster way.',
      views: { jars: { type: 'grid', label: 'orange: the best choice now' }, known: { type: 'map', label: 'jars left, and the lead from here on' } },
      *steps({ nina, tom }) {
        const n = nina.length, lead = [0], names = [''], told = {}
        const draw = (at, say, rest, best, tone = {}) => ({
          at, say, vars: { left: all(nina).map((i) => (rest.includes(i) ? 1 : 0)).reverse().join('') },
          jars: { rows: [nina, tom], top: nina.map((_, i) => letter(i)), left: ['Nina', 'Tom'], tone: { gone: all(nina).filter((i) => !rest.includes(i)).flatMap((i) => [[0, i], [1, i]]), now: best === undefined ? [] : [[(n - rest.length) % 2, best]] } },
          known: { pairs: names.slice(1).map((name, i) => [name, lead[i + 1]]), tone },
        })
        yield draw('begin', `The lead when ${n === 1 ? 'the jar is' : n === 2 ? 'both jars are' : `all ${n} jars are`} left is what we look for. Begin with one jar left, and work up. If none is left, nothing changes any more: the lead from here on is 0.`, [])
        for (let left = 1; left < 2 ** n; left++) {
          const rest = all(nina).filter((i) => left & (1 << i)), mine = (n - rest.length) % 2 === 0, who = mine ? 'Nina' : 'Tom', key = rest.map(letter).join('')
          const gain = (i) => (mine ? nina[i] : -tom[i]), of = (i) => gain(i) + lead[left - (1 << i)]
          const best = rest.reduce((b, i) => ((mine ? of(i) > of(b) : of(i) < of(b)) ? i : b)), value = of(best)
          lead.push(value); names.push(key)
          const tone = { now: [key], pair: rest.length > 1 ? rest.map((i) => names[left - (1 << i)]) : [] }
          if (rest.length === 1) {
            yield draw(['take', 'keep'], told.one ? `Only ${key} is left for ${who}: ${value}.` : `Only ${key} is left. The other ${n - 1} are gone, so it is the turn of ${who}. ${mine ? `She gets ${points(nina[best])}, and the lead rises by ${value}` : `He gets ${points(tom[best])}, and the lead falls by ${-value}`}.`.replace('The other 0 are gone, so it', 'It').replace('The other 1 are gone', 'The other one is gone'), rest, best, tone)
            told.one = true
            continue
          }
          const sum = (i) => { const l = lead[left - (1 << i)]; return `${gain(i)} ${l < 0 ? '-' : '+'} ${Math.abs(l)} = ${gain(i) + l}` }
          const short = `${key}, ${who} to choose. ${rest.map((i) => `${letter(i)}: ${sum(i)}`).join('. ')}. Best for ${who}: ${value}.`
          const [i, ...more] = rest, last = names[left - (1 << i)]
          const long = `${key}: ${n - rest.length ? `${n - rest.length} ${n - rest.length === 1 ? 'jar is' : 'jars are'} gone, so ` : ''}${who} chooses${mine ? '' : ', and his points count as minus'}. If ${mine ? 'she' : 'he'} takes ${letter(i)}, ${last} ${last.length > 1 ? 'are' : 'is'} left: ${sum(i)}. ${more.map((j) => `With ${letter(j)}: ${sum(j)}`).join('. ')}. ${mine ? 'She' : 'He'} keeps the ${mine ? 'largest' : 'smallest'}, ${value}.`
          const fair = `${key}: ${who} takes ${letter(best)}, and that gives ${sum(best)}. The others are not better for ${mine ? 'her' : 'him'}.`
          yield draw(['take', 'keep'], !told[who] && long.length <= 170 ? long : short.length <= 170 ? short : fair, rest, best, tone)
          told[who] = true
        }
        yield draw('end', `Now the lead is known for ${n > 2 ? `all ${n} jars` : n > 1 ? 'both jars' : 'the jar'}. Return ${lead.at(-1)}.`, all(nina), undefined, { good: [names.at(-1)] })
        return lead.at(-1)
      },
      code: {
        python: `
def lead_of_nina(nina, tom):
    n = len(nina)
    lead = [0] * (1 << n)                              #@ begin
    for left in range(1, 1 << n):
        jars = [i for i in range(n) if left & (1 << i)]
        ninas_turn = (n - len(jars)) % 2 == 0
        results = []
        for i in jars:
            points = nina[i] if ninas_turn else -tom[i]
            results.append(points + lead[left - (1 << i)])          #@ take
        lead[left] = max(results) if ninas_turn else min(results)   #@ keep
    return lead[-1]                                    #@ end
`,
        js: `
function leadOfNina(nina, tom) {
  const n = nina.length;
  const lead = new Array(2 ** n).fill(0);              //@ begin
  for (let left = 1; left < lead.length; left++) {
    const jars = [];
    for (let i = 0; i < n; i++) {
      if (left & (1 << i)) jars.push(i);
    }
    const ninasTurn = (n - jars.length) % 2 === 0;
    let best = ninasTurn ? -Infinity : Infinity;
    for (const i of jars) {
      const points = ninasTurn ? nina[i] : -tom[i];
      const result = points + lead[left - (1 << i)];   //@ take
      best = ninasTurn ? Math.max(best, result) : Math.min(best, result);
    }
    lead[left] = best;                                 //@ keep
  }
  return lead[lead.length - 1];                        //@ end
}
`,
        java: `
class Solution {
  static int leadOfNina(int[] nina, int[] tom) {
    int n = nina.length;
    int[] lead = new int[1 << n];                      //@ begin
    for (int left = 1; left < lead.length; left++) {
      boolean ninasTurn = (n - Integer.bitCount(left)) % 2 == 0;
      int best = ninasTurn ? Integer.MIN_VALUE : Integer.MAX_VALUE;
      for (int i = 0; i < n; i++) {
        if ((left & (1 << i)) == 0) continue;
        int points = ninasTurn ? nina[i] : -tom[i];
        int result = points + lead[left - (1 << i)];   //@ take
        best = ninasTurn ? Math.max(best, result) : Math.min(best, result);
      }
      lead[left] = best;                               //@ keep
    }
    return lead[lead.length - 1];                      //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

int leadOfNina(const vector<int>& nina, const vector<int>& tom) {
  int n = nina.size();
  vector<int> lead(1 << n, 0);                         //@ begin
  for (int left = 1; left < (1 << n); left++) {
    int jars = 0;
    for (int i = 0; i < n; i++) jars += (left >> i) & 1;
    bool ninasTurn = (n - jars) % 2 == 0;
    int best = ninasTurn ? INT_MIN : INT_MAX;
    for (int i = 0; i < n; i++) {
      if (!(left & (1 << i))) continue;
      int points = ninasTurn ? nina[i] : -tom[i];
      int result = points + lead[left - (1 << i)];     //@ take
      best = ninasTurn ? max(best, result) : min(best, result);
    }
    lead[left] = best;                                 //@ keep
  }
  return lead.back();                                  //@ end
}
`,
      },
    },
    {
      id: 'sort-by-the-sum',
      name: 'Sort by the points of both together',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'One addition for each jar, then sorting. For 100,000 jars that is about 1.7 million comparisons.',
      idea: [
        'Suppose at first that Tom gets **all** jars. Then the lead is 0 minus all his points. Now hand over single jars to Nina.',
        'A jar with 2 points for her and 9 for him changes the lead twice: her 2 points are added, and his 9 are no longer taken away. The lead rises by 2 + 9 = 11. So a jar is worth the points of both together to her.',
        'And to Tom? If he takes this jar, the lead does not rise by these 11. So it is worth 11 to him too. As different as their tastes are, both see the **same value** in each jar, and both take the one with the largest sum first.',
        'Sort the sums, largest first. Nina gets the first, the third, the fifth and so on.',
      ],
      right: [
        'When Nina chooses for the first time, no jar is gone. When she chooses for the second time, 2 are gone, so one of the three largest sums is still there. The third time 4 are gone, and one of the five largest is there. So she can always get at least the 1st, 3rd and 5th sum, whatever Tom does.',
        'Tom can count in the same way: at his first turn only 1 jar is gone, at his second 3. So he gets at least the 2nd, 4th and 6th sum. Together that is everything there is. So neither of them can get more.',
      ],
      use: 'The usual way. It is short, and it works for points of any size.',
      views: { jars: { type: 'grid', label: 'points for each jar' }, lead: { type: 'line', label: 'the lead' } },
      *steps({ nina, tom }) {
        const n = nina.length, sum = nina.map((x, i) => x + tom[i]), low = -total(tom), high = Math.max(low + total(sum), low + 1), owner = []
        let order = all(nina), lead = low
        const draw = (at, say, { rows = 3, look = {}, span, vars = {} } = {}) => {
          const tone = { ...look }
          order.forEach((i, c) => { if (owner[i]) { (tone[owner[i] === 'Nina' ? 'good' : 'kept'] ??= []).push([owner[i] === 'Nina' ? 0 : 1, c]); (tone.gone ??= []).push([owner[i] === 'Nina' ? 1 : 0, c]) } })
          return {
            at, say, vars: { lead, ...vars },
            jars: { rows: [nina, tom, sum].map((r, k) => order.map((i) => (k < rows ? r[i] : ''))), top: order.map(letter), left: ['Nina', 'Tom', 'both'], tone },
            lead: { from: low, to: high, points: [lead], at: { lead }, tone: { now: [lead] }, span },
          }
        }
        yield draw('start', `As a start, suppose Tom gets all jars. He has ${tom.length > 1 && tom.length < 9 ? `${tom.join(' + ')} = ` : ''}${points(-low)} and Nina has none, so the lead is ${low}.`, { rows: 2, look: { pair: order.map((i) => [1, i]) } })
        const show = order.reduce((b, i) => (sum[i] > sum[b] ? i : b), 0), at = order.indexOf(show)
        yield draw([], `Take one jar, ${letter(show)}. If it goes to Nina instead, she gets ${points(nina[show])}, and Tom loses his ${tom[show]}. The lead rises by ${nina[show]} + ${tom[show]} = ${sum[show]}. So ${letter(show)} is worth ${sum[show]} to her.`, { rows: 2, look: { now: [[0, at], [1, at]] }, span: { [`+${sum[show]}`]: [low, low + sum[show]] } })
        yield draw('sums', `And to Tom? If he takes ${letter(show)}, the lead does not rise by ${sum[show]}. So it is worth ${sum[show]} to him too. Work out this sum for every jar.`, { look: { now: order.map((_, c) => [2, c]) } })
        order = [...order].sort((a, b) => sum[b] - sum[a])
        yield draw('sort', n > 1 ? 'Both want the largest sum that is still there. So put the jars in this order, largest sum first.' : 'With one jar there is nothing to sort.', { look: { now: order.map((_, c) => [2, c]) } })
        for (const [k, i] of order.entries()) {
          const mine = k % 2 === 0, before = lead
          owner[i] = mine ? 'Nina' : 'Tom'
          if (mine) lead += sum[i]
          yield draw(mine ? 'take' : [], mine
            ? `Nina takes ${letter(i)}, worth ${sum[i]}${k === 0 && nina[i] < Math.max(...nina) ? `, although she likes ${letter(nina.indexOf(Math.max(...nina)))} best` : ''}. The lead is ${before} + ${sum[i]} = ${lead}.`
            : k === 1 ? `Tom takes ${letter(i)}. The lead stays at ${lead}, because we counted all jars as his from the start.` : `Tom takes ${letter(i)}, and the lead stays at ${lead}.`,
          { look: { now: [[2, k]] }, span: mine && lead > before ? { [`+${sum[i]}`]: [before, lead] } : undefined })
        }
        yield draw('end', `All jars are shared out. Green ones belong to Nina, violet ones to Tom. Return ${lead}.`)
        return lead
      },
      code: {
        python: `
def lead_of_nina(nina, tom):
    lead = -sum(tom)                                   #@ start
    both = [a + b for a, b in zip(nina, tom)]          #@ sums
    both.sort(reverse=True)                            #@ sort
    for i in range(0, len(both), 2):
        lead += both[i]                                #@ take
    return lead                                        #@ end
`,
        js: `
function leadOfNina(nina, tom) {
  let lead = 0;
  for (const p of tom) lead -= p;                      //@ start
  const both = nina.map((p, i) => p + tom[i]);         //@ sums
  both.sort((a, b) => b - a);                          //@ sort
  for (let i = 0; i < both.length; i += 2) {
    lead += both[i];                                   //@ take
  }
  return lead;                                         //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int leadOfNina(int[] nina, int[] tom) {
    int n = nina.length;
    int lead = 0;
    int[] both = new int[n];
    for (int i = 0; i < n; i++) {
      lead -= tom[i];                                  //@ start
      both[i] = nina[i] + tom[i];                      //@ sums
    }
    Arrays.sort(both);                                 //@ sort
    for (int i = n - 1; i >= 0; i -= 2) {
      lead += both[i];                                 //@ take
    }
    return lead;                                       //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <functional>
#include <vector>
using namespace std;

int leadOfNina(const vector<int>& nina, const vector<int>& tom) {
  int lead = 0;
  vector<int> both;
  for (size_t i = 0; i < nina.size(); i++) {
    lead -= tom[i];                                    //@ start
    both.push_back(nina[i] + tom[i]);                  //@ sums
  }
  sort(both.begin(), both.end(), greater<int>());      //@ sort
  for (size_t i = 0; i < both.size(); i += 2) {
    lead += both[i];                                   //@ take
  }
  return lead;                                         //@ end
}
`,
      },
    },
    {
      id: 'count-equal-sums',
      name: 'Count how often each sum occurs',
      time: 'O(n + v)', space: 'O(v)', growth: false,
      cost: 'v is the largest sum there can be, here 2000. For 100,000 jars that is one walk over the jars and one over 2001 numbers, without sorting.',
      idea: [
        'The sums are at most 2000, and there may be 100,000 jars. So many jars have the same sum, and it makes no difference which of them is taken first. It is enough to know **how many** there are of each sum.',
        'Go through the sums from the largest down. If 6 jars share a sum, Nina and Tom get 3 each. If there are 7, the one whose turn it is gets 4, the other one gets 3, and after that it is the turn of the other one.',
      ],
      right: 'The order is the same as with sorting: from the largest sum to the smallest. Within a group of equal sums the two take in turn, so their shares differ by at most one jar. After an even number of jars the same person is at turn again, after an odd number the other one.',
      use: 'If the points are small whole numbers and there are very many jars. For points up to a billion the list would be too long, so sort then.',
      views: { sums: { type: 'grid', label: 'jars with each sum, and who gets them' }, lead: { type: 'line', label: 'the lead' } },
      *steps({ nina, tom }) {
        const sum = nina.map((x, i) => x + tom[i]), low = -total(tom), high = Math.max(low + total(sum), low + 1)
        const list = [...new Set(sum)].sort((a, b) => b - a), count = list.map((s) => sum.filter((x) => x === s).length), hers = []
        let lead = low, turn = 'Nina'
        const draw = (at, say, c, span, vars = {}, now = lead) => ({
          at, say, vars: { lead: now, turn, ...vars },
          sums: { rows: [count, list.map((_, i) => hers[i] ?? ''), list.map((_, i) => (hers[i] === undefined ? '' : count[i] - hers[i]))], top: list.map(String), left: ['jars', 'for Nina', 'for Tom'], tone: c === undefined ? {} : { now: [[0, c]], ...(hers[c] === undefined ? {} : { good: [[1, c]], kept: [[2, c]] }) } },
          lead: { from: low, to: high, points: [now], at: { lead: now }, tone: { now: [now] }, span },
        })
        yield draw('start', `Suppose again that Tom gets all jars, so the lead is ${low}. Each jar that goes to Nina lifts it by its sum, the points of both together.`)
        yield draw('count', `Count how many jars there are with each of these sums. ${list.some((_, i) => count[i] > 1) ? `${count.find((x) => x > 1)} jars have the sum ${list[count.findIndex((x) => x > 1)]}` : 'Here every sum occurs once'}. Nina begins with the largest sum.`)
        for (const [c, s] of list.entries()) {
          const many = count[c], mine = turn === 'Nina', share = mine ? Math.ceil(many / 2) : Math.floor(many / 2), before = lead, who = turn
          hers[c] = share
          lead += share * s
          if (many % 2) turn = mine ? 'Tom' : 'Nina'
          const split = many === 1 ? `one jar, and ${who} takes it` : many % 2 ? `${many} jars. ${who} is at turn and gets ${Math.ceil(many / 2)}, ${mine ? 'Tom' : 'Nina'} gets ${Math.floor(many / 2)}` : `${many} jars. ${who} is at turn, and both get ${many / 2}`
          yield draw(['share', ...(many % 2 ? ['turn'] : [])], `Sum ${s}: ${split}. ${share && s ? `The lead is ${before} + ${share > 1 ? `${share} · ${s}` : s} = ${lead}` : `The lead stays at ${lead}`}. ${many % 2 ? `Now it is the turn of ${turn}` : `It is the turn of ${turn} again`}.`, c, lead > before ? { [`+${share * s}`]: [before, lead] } : undefined, { forNina: share })
        }
        yield draw('end', `All sums are done. Return ${lead}.`)
        return lead
      },
      code: {
        python: `
def lead_of_nina(nina, tom):
    lead = -sum(tom)                                   #@ start
    count = [0] * 2001
    for a, b in zip(nina, tom):
        count[a + b] += 1                              #@ count
    ninas_turn = True
    for value in range(2000, -1, -1):
        for_nina = count[value] // 2
        if ninas_turn and count[value] % 2 == 1:
            for_nina += 1
        lead += for_nina * value                       #@ share
        if count[value] % 2 == 1:
            ninas_turn = not ninas_turn                #@ turn
    return lead                                        #@ end
`,
        js: `
function leadOfNina(nina, tom) {
  let lead = 0;
  const count = new Array(2001).fill(0);
  for (let i = 0; i < nina.length; i++) {
    lead -= tom[i];                                    //@ start
    count[nina[i] + tom[i]]++;                         //@ count
  }
  let ninasTurn = true;
  for (let value = 2000; value >= 0; value--) {
    const odd = count[value] % 2 === 1;
    let forNina = Math.floor(count[value] / 2);
    if (ninasTurn && odd) forNina++;
    lead += forNina * value;                           //@ share
    if (odd) ninasTurn = !ninasTurn;                   //@ turn
  }
  return lead;                                         //@ end
}
`,
        java: `
class Solution {
  static int leadOfNina(int[] nina, int[] tom) {
    int lead = 0;
    int[] count = new int[2001];
    for (int i = 0; i < nina.length; i++) {
      lead -= tom[i];                                  //@ start
      count[nina[i] + tom[i]]++;                       //@ count
    }
    boolean ninasTurn = true;
    for (int value = 2000; value >= 0; value--) {
      boolean odd = count[value] % 2 == 1;
      int forNina = count[value] / 2;
      if (ninasTurn && odd) forNina++;
      lead += forNina * value;                         //@ share
      if (odd) ninasTurn = !ninasTurn;                 //@ turn
    }
    return lead;                                       //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int leadOfNina(const vector<int>& nina, const vector<int>& tom) {
  int lead = 0;
  vector<int> jars(2001, 0);
  for (size_t i = 0; i < nina.size(); i++) {
    lead -= tom[i];                                    //@ start
    jars[nina[i] + tom[i]]++;                          //@ count
  }
  bool ninasTurn = true;
  for (int value = 2000; value >= 0; value--) {
    bool odd = jars[value] % 2 == 1;
    int forNina = jars[value] / 2;
    if (ninasTurn && odd) forNina++;
    lead += forNina * value;                           //@ share
    if (odd) ninasTurn = !ninasTurn;                   //@ turn
  }
  return lead;                                         //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Each takes the jar with the most own points',
      js: `
function leadOfNina(nina, tom) {
  const left = nina.map((_, i) => i);
  let lead = 0, turn = true;
  while (left.length) {
    const p = turn ? nina : tom;
    let best = 0;
    for (let k = 1; k < left.length; k++) if (p[left[k]] > p[left[best]]) best = k;
    const [i] = left.splice(best, 1);
    lead += turn ? nina[i] : -tom[i];
    turn = !turn;
  }
  return lead;
}
`,
    },
    {
      name: 'Each takes away what the other one likes best',
      js: `
function leadOfNina(nina, tom) {
  const left = nina.map((_, i) => i);
  let lead = 0, turn = true;
  while (left.length) {
    const p = turn ? tom : nina;
    let best = 0;
    for (let k = 1; k < left.length; k++) if (p[left[k]] > p[left[best]]) best = k;
    const [i] = left.splice(best, 1);
    lead += turn ? nina[i] : -tom[i];
    turn = !turn;
  }
  return lead;
}
`,
    },
    {
      name: 'Sorts by the difference of the points',
      js: `
function leadOfNina(nina, tom) {
  const order = nina.map((_, i) => i).sort((i, j) => nina[j] - tom[j] - (nina[i] - tom[i]));
  let lead = 0;
  order.forEach((i, k) => { lead += k % 2 ? -tom[i] : nina[i]; });
  return lead;
}
`,
    },
    {
      name: 'Adds and subtracts the sums instead of the points',
      js: `
function leadOfNina(nina, tom) {
  const both = nina.map((p, i) => p + tom[i]).sort((a, b) => b - a);
  let lead = 0;
  both.forEach((s, k) => { lead += k % 2 ? -s : s; });
  return lead;
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking the jar one likes best', text: 'Nina likes the first jar a little better, 5 against 4. But if she takes it, Tom gets 9 points from the other one, and the lead is -4. If she takes the second jar, he gets only 1 point, and the lead is 3.', wrong: 'Each takes the jar with the most own points', shows: { nina: [5, 4], tom: [1, 9] } },
    { title: 'Only spoiling it for the other one', text: 'The other extreme is just as wrong. Taking the second jar costs Tom 3 points, but it gives Nina nothing, and he has 2 points left. With the first jar she would have 9 points against his 3.', wrong: 'Each takes away what the other one likes best', shows: { nina: [9, 0], tom: [2, 3] } },
    { title: 'Subtracting the points of the other one', text: 'It sounds natural to look for jars that one likes much more than the other one does. But such a jar is not in danger: Tom does not want the first one. Nina should take the second one, which both like.', wrong: 'Sorts by the difference of the points', shows: { nina: [3, 9], tom: [0, 8] } },
    { title: 'Using the sums as points', text: 'The sums only tell the order. In the end each jar counts with the points of its owner. If you add sums, start from minus all points of Tom, and add only the jars of Nina.', wrong: 'Adds and subtracts the sums instead of the points', shows: { nina: [2, 2], tom: [6, 1] } },
  ],
  questions: [
    { q: 'What if two jars have the same sum?', a: 'Then it does not matter which one goes first. In the first example C and D are both worth 9. If Tom takes C, Nina ends with 7 points and Tom with 5. If he takes D, she has 10 and he has 8. The lead is 2 both times.' },
    { q: 'Would each of them play differently if only the own points counted?', a: 'Yes. Then Nina would only want to get more herself, and keeping Tom from his favourite jar would be of no use to her. The two would no longer want opposite things, and the rule with the sums is wrong for that game.' },
    { q: 'What if only the winner is asked for?', a: 'Look at the sign of the lead. Above 0 Nina wins, below 0 Tom wins, and 0 is a draw. The lead is found so quickly that a way of its own for this question would save nothing.' },
    { q: 'Is it an advantage to begin?', a: 'Never a disadvantage: Nina gets the 1st, 3rd and 5th sum, and these are at least as large as the 2nd, 4th and 6th. But she can still lose, because she may like the jars less than Tom does.' },
    { q: 'Where else does this trick help?', a: 'Whenever a thing goes to one of two sides and counts for its owner only. Start with everything on one side. Then each thing has one number, the change that it makes on the other side, and you sort by that number.' },
  ],
  related: ['take-from-either-end', 'which-first-move-wins', 'sort-small-numbers-by-counting', 'order-tasks-with-weights'],
}
