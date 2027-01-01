const words = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : String(list[0]))
const some = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`
const guest = (g) => 'ABCDEFGH'[g]
const placesOf = (stalls) => { const map = new Map(); stalls.forEach((dish, i) => map.set(dish, [...(map.get(dish) ?? []), i])); return map }
const named = (list) => `${list.length === 1 ? 'place' : 'places'} ${words(list)}`
// The nearest two places of two lists, tried out in full
const closest = (a, b) => a.flatMap((i) => b.map((j) => [i, j])).reduce((x, y) => (Math.abs(y[0] - y[1]) < Math.abs(x[0] - x[1]) ? y : x))
// The guests as a table: what they want and what they are told
function table(wishes, answer, now = [], good = now) {
  return { rows: [wishes.map((w) => w.join(', ')), answer], top: wishes.map((_, g) => guest(g)), left: ['dishes', 'apart'], tone: { now: now.map((g) => [0, g]), good: good.filter((g) => answer[g] !== null).map((g) => [1, g]) } }
}
// What needs no search: a dish that nobody sells, or the same dish twice
const quick = (map, [first, second], g) => {
  const none = [first, second].find((d) => !map.has(d))
  if (none !== undefined) return [-1, `${guest(g)} wants ${first} and ${second}. Nobody sells ${none}, so the answer is -1.`]
  return first === second ? [0, `${guest(g)} wants ${first} twice. One stall is enough, so the answer is 0.`] : null
}

export default {
  rank: 780,
  title: 'How close do two kinds come',
  known: ['square root decomposition'],
  also: ['sqrt decomposition', 'shortest distance between two words', 'heavy and light values', 'smallest distance between two colours', 'closest pair of two types'],
  level: 'hard',
  sections: ['two-pointers'],
  tags: ['offline queries', 'square root blocks', 'hash map', 'two pointers'],
  topics: ['hash-tables', 'arrays'],
  about: 'Things of many kinds stand in a row. For many pairs of kinds: how far apart are the nearest two of them?',

  task: [
    'At a night market the stalls stand in a row along a street. `stalls[i]` is the number of the dish that is sold at place `i`. Every stall sells one dish, but the same dish can be sold at many stalls.',
    'Each guest wants two dishes and does not like to walk far with a full plate. The list `wishes` holds a pair `[first, second]` of dish numbers for each guest. How far apart are the nearest two stalls that sell the one and the other? The stalls at the places 4 and 6, for example, are 2 apart. It does not matter which of them comes first in the street.',
    'Return this distance for each guest, in the order of the list. If a dish is sold nowhere, the answer is -1. If a guest wants the same dish twice, one stall is enough, and the answer is 0.',
  ],
  call: {
    name: 'howFar',
    takes: {
      stalls: { type: 'int[]', label: 'Dish sold at each place', min: 1, max: 1000000, least: 1, upTo: 20000, most: 10 },
      wishes: { type: 'int[][]', label: 'Guests: [first, second]', min: 1, max: 1000000, least: 1, upTo: 20000, most: 4 },
    },
    gives: 'int[]',
    valid({ wishes }) {
      if (wishes.some((w) => w.length !== 2)) return 'Guests: each one wants two dishes, such as [11, 44].'
    },
  },
  examples: [
    { in: { stalls: [11, 22, 22, 44, 44, 33, 11, 11, 11, 33], wishes: [[11, 44], [22, 33], [33, 11]] }, out: [2, 3, 1], why: 'The first guest finds dish 44 at place 4 and dish 11 at place 6. The stalls at the places 0 and 3 sell the same two dishes, but they are 3 apart.' },
    { in: { stalls: [7, 5, 7, 9], wishes: [[5, 9], [7, 7], [5, 8]] }, out: [2, 0, -1], why: 'Dish 5 is sold at place 1 and dish 9 at place 3. For dish 7 twice one stall is enough. Dish 8 is sold nowhere.' },
  ],
  limits: [
    { is: '1 to 20,000 stalls, 1 to 20,000 guests', so: 'One walk along the whole street for each guest would be 400 million looks.' },
    { is: 'Dish numbers from 1 to 1,000,000', so: 'More numbers than stalls. Keep what belongs to a dish in a map, or number the dishes anew.' },
  ],
  hints: [
    'One guest wants two dishes that are sold at three stalls each. Do you have to walk along the whole street for that? What would you write down before the first guest comes?',
    'Half of all stalls sell noodles, and a thousand guests want noodles together with something else. What could a single walk along the street find out for all of them?',
    'So there are two methods: one is good for dishes with few stalls, the other for dishes with many. How many dishes can have more than √n stalls, if there are only n stalls?',
  ],
  asks: {
    views: { stalls: { type: 'row', label: 'dish sold at each place' }, guests: { type: 'grid', label: 'guests, and what they are told' } },
    *steps({ stalls, wishes }) {
      const map = placesOf(stalls), out = [2, 3, 1]
      const draw = (say, tone = {}, known = 0, now = [], good = now) => ({ say, vars: {}, stalls: { cells: stalls, tone }, guests: table(wishes, out.map((x, g) => (g < known ? x : null)), now, good) })
      yield draw('Ten stalls along a street, and the number of the dish that each one sells. Three guests, A to C, want two dishes each.')
      yield draw('Guest A wants the dishes 11 and 44. They are sold at these places.', { now: map.get(11), pair: map.get(44) }, 0, [0])
      yield draw('The stalls at the places 0 and 3 would do. They are 3 apart, but there is something nearer.', { bad: [0, 3], pair: [4], now: [6, 7, 8] }, 0, [0])
      yield draw('Places 4 and 6 are only 2 apart, and nothing is nearer. It does not matter that 44 comes before 11 here. A is told 2.', { good: [4, 6] }, 1, [0])
      yield draw('Guest B wants 22 and 33. The nearest two are at the places 2 and 5, so B is told 3.', { good: [2, 5] }, 2, [1])
      yield draw('Asked for is one distance for each guest, in the order of the list.', {}, 3, [], [0, 1, 2])
    },
  },
  cases: [
    { name: 'A single stall', in: { stalls: [5], wishes: [[5, 5], [5, 6], [6, 6]] } },
    { name: 'All stalls sell the same', in: { stalls: [8, 8, 8, 8, 8, 8], wishes: [[8, 8], [8, 9]] } },
    { name: 'A popular dish at both ends', in: { stalls: [1, 1, 5, 6, 7, 8, 9, 1, 1], wishes: [[1, 6], [8, 1], [7, 1], [5, 9]] } },
    { name: 'The popular dish only on the right', in: { stalls: [4, 6, 5, 3, 2, 9, 9, 9, 9], wishes: [[9, 4], [2, 9], [6, 9], [4, 2]] } },
    { name: 'The popular dish only on the left', in: { stalls: [9, 9, 9, 9, 2, 3, 5, 6, 4], wishes: [[9, 4], [2, 9], [6, 9], [4, 2]] } },
    { name: 'Two popular dishes', in: { stalls: [1, 1, 1, 1, 3, 2, 2, 2, 2, 3], wishes: [[1, 2], [2, 1], [3, 1], [3, 2]] } },
    { name: 'Just not popular', in: { stalls: [3, 1, 1, 6, 1, 2, 5, 2, 2], wishes: [[1, 2], [3, 2], [6, 1], [5, 3]] } },
    { name: 'The second stalls are nearer', in: { stalls: [10, 30, 40, 20, 50, 10, 20], wishes: [[10, 20], [20, 10], [30, 20], [50, 30]] } },
    { name: 'The largest number', in: { stalls: [1000000, 3, 999999, 1000000], wishes: [[999999, 1000000], [1000000, 1000000], [1, 1000000]] } },
    { name: 'A single guest', in: { stalls: [5, 8], wishes: [[5, 8]] } },
  ],
  large: [1000, 20000],
  random(r, size) {
    // Some dishes are sold everywhere, most of them at a few stalls
    const n = size ?? r.int(1, 10), dish = size === undefined ? () => 11 * r.int(1, 5) : () => (r.chance(0.5) ? r.int(1, 12) : r.int(1, 3 * Math.floor(Math.sqrt(size))) * 97)
    return { stalls: r.list(n, dish), wishes: r.list(size ?? r.int(1, 4), () => [dish(), dish()]) }
  },
  // Every dish is just popular, and all of them are wanted
  worst(n) {
    const kinds = Math.max(2, Math.floor(n / (Math.floor(Math.sqrt(n)) + 1)))
    return { stalls: Array.from({ length: n }, (_, i) => 1 + (i % kinds)), wishes: Array.from({ length: n }, (_, g) => [1 + (g % kinds), 1 + ((g * 7 + Math.floor(g / kinds)) % kinds)]) }
  },

  approaches: [
    {
      id: 'walk-along-the-street',
      name: 'Walk along the street for each guest',
      time: 'O(n · q)', space: 'O(1)',
      cost: 'n stalls and q guests. For each guest the walk passes every stall once, also the many that sell neither of the two dishes.',
      idea: [
        'Walk along the street from left to right and remember two places: where you saw the first dish last, and where you saw the second dish last.',
        'At each stall with one of the two dishes compare its place with the last place of the other dish. The smallest distance on the way is the answer.',
      ],
      right: 'Take the nearest two stalls. When you come to the right one of them, the left one is the last stall of its dish that you have seen: if there were a later one, it would be nearer. So exactly this pair is compared.',
      use: 'For one guest or a few. Nothing has to be written down before, and stalls may change between two guests.',
      views: { stalls: { type: 'row', label: 'dish sold at each place' }, guests: { type: 'grid', label: 'guests, and what they are told' } },
      *steps({ stalls, wishes }) {
        const map = placesOf(stalls), answer = wishes.map(() => null)
        yield { at: 'begin', say: 'Wanted: for each guest the distance of the nearest two stalls. Walk along the whole street for one guest after the other.', vars: {}, stalls: { cells: stalls }, guests: table(wishes, answer) }
        for (const [g, [first, second]] of wishes.entries()) {
          const known = quick(map, [first, second], g), looked = `${guest(g)} wants ${first} and ${second}. Pass ${stalls.length === 1 ? 'the only stall' : `all ${stalls.length} stalls`} and remember the last place of each.`
          const [i, j] = known ? [] : closest(map.get(first), map.get(second))
          answer[g] = known ? known[0] : Math.abs(i - j)
          yield { at: known ? 'save' : ['look', 'save'], say: known ? known[1] : `${looked} The nearest are ${Math.min(i, j)} and ${Math.max(i, j)}: ${answer[g]} apart.`, vars: {}, stalls: { cells: stalls, tone: known ? { now: map.get(first) ?? [], ...(first !== second && { pair: map.get(second) ?? [] }) } : { now: map.get(first), pair: map.get(second), good: [i, j] } }, guests: table(wishes, answer, [g]) }
        }
        yield { at: 'end', say: `${wishes.length} ${wishes.length === 1 ? 'walk' : 'walks'} past ${some(stalls.length, 'stall')}. With 20,000 guests and 20,000 stalls it would be 400 million looks.`, vars: {}, stalls: { cells: stalls }, guests: table(wishes, answer, [], wishes.map((_, g) => g)) }
        return answer
      },
      code: {
        python: `
def how_far(stalls, wishes):
    answer = []                                    #@ begin
    for first, second in wishes:
        last_first = last_second = best = None
        for i, dish in enumerate(stalls):
            if dish == first:
                last_first = i
            if dish == second:
                last_second = i
            if last_first is not None and last_second is not None:
                apart = abs(last_first - last_second)
                if best is None or apart < best:   #@ look
                    best = apart
        answer.append(-1 if best is None else best)   #@ save
    return answer                                  #@ end
`,
        js: `
function howFar(stalls, wishes) {
  const answer = [];                               //@ begin
  for (const [first, second] of wishes) {
    let lastFirst = -1, lastSecond = -1, best = -1;
    for (let i = 0; i < stalls.length; i++) {
      if (stalls[i] !== first && stalls[i] !== second) continue;
      if (stalls[i] === first) lastFirst = i;
      if (stalls[i] === second) lastSecond = i;
      if (lastFirst < 0 || lastSecond < 0) continue;
      const apart = Math.abs(lastFirst - lastSecond);
      if (best < 0 || apart < best) best = apart;  //@ look
    }
    answer.push(best);                             //@ save
  }
  return answer;                                   //@ end
}
`,
        java: `
class Solution {
  static int[] howFar(int[] stalls, int[][] wishes) {
    int[] answer = new int[wishes.length];         //@ begin
    for (int g = 0; g < wishes.length; g++) {
      int first = wishes[g][0], second = wishes[g][1];
      int lastFirst = -1, lastSecond = -1, best = -1;
      for (int i = 0; i < stalls.length; i++) {
        if (stalls[i] == first) lastFirst = i;
        if (stalls[i] == second) lastSecond = i;
        if (lastFirst < 0 || lastSecond < 0) continue;
        int apart = Math.abs(lastFirst - lastSecond);
        if (best < 0 || apart < best) best = apart;   //@ look
      }
      answer[g] = best;                            //@ save
    }
    return answer;                                 //@ end
  }
}
`,
        cpp: `
#include <cstdlib>
#include <vector>
using namespace std;

vector<int> howFar(const vector<int>& stalls, const vector<vector<int>>& wishes) {
  vector<int> answer;                              //@ begin
  for (const vector<int>& w : wishes) {
    int lastFirst = -1, lastSecond = -1, best = -1;
    for (int i = 0; i < int(stalls.size()); i++) {
      if (stalls[i] == w[0]) lastFirst = i;
      if (stalls[i] == w[1]) lastSecond = i;
      if (lastFirst < 0 || lastSecond < 0) continue;
      int apart = abs(lastFirst - lastSecond);
      if (best < 0 || apart < best) best = apart;  //@ look
    }
    answer.push_back(best);                        //@ save
  }
  return answer;                                   //@ end
}
`,
      },
    },
    {
      id: 'compare-two-lists-of-places',
      name: 'Compare the places of the two dishes',
      time: 'O(n + q · m)', space: 'O(n)',
      growth: false, // m does not grow with n in the hardest input of the last way
      cost: 'n stalls, q guests, and m stalls sell the most popular dish. Each comparison moves one pointer on, so a guest costs at most 2m looks.',
      idea: [
        'Most stalls sell neither of the two dishes, so do not walk past them again and again. Walk along the street once and write down for each dish the **list of its places**, from left to right.',
        'For a guest take the two lists and point at the first place of each. Compare the two places. Then move on in the list whose place lies further left, and compare again, until one of the lists ends.',
      ],
      right: 'Say the pointers stand at the places 0 and 3. All later places of the second list are even further to the right, so 0 cannot come nearer to any of them. It is done, and its pointer may move on. So a pair is only left out when a better one with the same stall was compared.',
      use: 'When no dish is sold at very many stalls. It answers each guest at once, without knowing the others.',
      views: { stalls: { type: 'row', label: 'dish sold at each place' }, places: { type: 'map', label: 'dish and the places where it is sold' }, guests: { type: 'grid', label: 'guests, and what they are told' } },
      *steps({ stalls, wishes }) {
        const map = placesOf(stalls), answer = wishes.map(() => null), pairs = [...map].sort((a, b) => a[0] - b[0]).map(([d, list]) => [d, list.join(' ')])
        const draw = (at, say, tone = {}, dishes = {}, now = [], vars = {}, pointer = {}) => ({ at, say, vars, stalls: { cells: stalls, tone, at: pointer }, places: { pairs, tone: dishes }, guests: table(wishes, answer, now) })
        yield draw('places', 'Wanted: for each guest the distance of the nearest two stalls. First write down once where each dish is sold.')
        for (const [g, wish] of wishes.entries()) {
          const [first, second] = wish, known = quick(map, wish, g)
          if (known) { answer[g] = known[0]; yield draw(known[0] ? 'none' : 'same', known[1], {}, { now: map.has(first) ? [first] : [] }, [g]); continue }
          const a = map.get(first), b = map.get(second), look = { now: [first], pair: [second] }
          let i = 0, j = 0, best = Infinity
          while (i < a.length && j < b.length) {
            const [p, q] = [a[i], b[j]], apart = Math.abs(p - q), better = apart < best, start = i + j === 0 ? `${guest(g)} wants ${first} and ${second}. ` : ''
            best = Math.min(best, apart)
            const left = p < q ? p : q, over = p < q ? i + 1 === a.length : j + 1 === b.length
            const end = over ? `${left} lies further left and was the last in its list, so ${guest(g)} is told ${best}.` : i + j === 0 && (p < q ? b : a).length > 1 ? `All other ${p < q ? second : first}s lie even further right, so ${left} cannot come nearer to one. Its list moves on.` : `${left} lies further left, so its list moves on.`
            if (over) answer[g] = best
            yield draw(['compare', over ? 'save' : 'move'], `${start}Places ${p} and ${q} are ${apart} apart${i + j === 0 ? '' : better ? ', that is better' : best === apart ? ', just as good' : `, but ${best} is better`}. ${end}`, { now: a.slice(i), pair: b.slice(j), gone: [...a.slice(0, i), ...b.slice(0, j)], ...(over && { good: closest(a, b) }) }, look, [g], { best }, { a: p, b: q })
            if (p < q) i++; else j++
          }
        }
        yield draw('end', 'Rare dishes were quick. But a dish with 10,000 stalls would be read from the beginning for each guest who wants it.', {}, {}, [])
        return answer
      },
      code: {
        python: `
def how_far(stalls, wishes):
    places = {}
    for i, dish in enumerate(stalls):
        places.setdefault(dish, []).append(i)      #@ places
    answer = []
    for first, second in wishes:
        a, b = places.get(first), places.get(second)
        if not a or not b:
            answer.append(-1)                      #@ none
        elif first == second:
            answer.append(0)                       #@ same
        else:
            i = j = 0
            best = len(stalls)
            while i < len(a) and j < len(b):
                best = min(best, abs(a[i] - b[j]))   #@ compare
                if a[i] < b[j]:                    #@ move
                    i += 1
                else:
                    j += 1
            answer.append(best)                    #@ save
    return answer                                  #@ end
`,
        js: `
function howFar(stalls, wishes) {
  const places = new Map();
  stalls.forEach((dish, i) => {
    if (!places.has(dish)) places.set(dish, []);
    places.get(dish).push(i);                      //@ places
  });
  const answer = [];
  for (const [first, second] of wishes) {
    const a = places.get(first), b = places.get(second);
    if (!a || !b) {
      answer.push(-1);                             //@ none
    } else if (first === second) {
      answer.push(0);                              //@ same
    } else {
      let i = 0, j = 0, best = stalls.length;
      while (i < a.length && j < b.length) {
        best = Math.min(best, Math.abs(a[i] - b[j]));   //@ compare
        if (a[i] < b[j]) i++;                      //@ move
        else j++;
      }
      answer.push(best);                           //@ save
    }
  }
  return answer;                                   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] howFar(int[] stalls, int[][] wishes) {
    Map<Integer, List<Integer>> places = new HashMap<>();
    for (int i = 0; i < stalls.length; i++) {
      places.computeIfAbsent(stalls[i], d -> new ArrayList<>()).add(i);   //@ places
    }
    int[] answer = new int[wishes.length];
    for (int g = 0; g < wishes.length; g++) {
      List<Integer> a = places.get(wishes[g][0]), b = places.get(wishes[g][1]);
      if (a == null || b == null) {
        answer[g] = -1;                            //@ none
      } else if (a == b) {
        answer[g] = 0;                             //@ same
      } else {
        int i = 0, j = 0, best = stalls.length;
        while (i < a.size() && j < b.size()) {
          int p = a.get(i), q = b.get(j);
          best = Math.min(best, Math.abs(p - q));  //@ compare
          if (p < q) i++;                          //@ move
          else j++;
        }
        answer[g] = best;                          //@ save
      }
    }
    return answer;                                 //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <cstdlib>
#include <unordered_map>
#include <vector>
using namespace std;

vector<int> howFar(const vector<int>& stalls, const vector<vector<int>>& wishes) {
  unordered_map<int, vector<int>> places;
  for (int i = 0; i < int(stalls.size()); i++) places[stalls[i]].push_back(i);   //@ places
  vector<int> answer;
  for (const vector<int>& w : wishes) {
    if (!places.count(w[0]) || !places.count(w[1])) {
      answer.push_back(-1);                        //@ none
    } else if (w[0] == w[1]) {
      answer.push_back(0);                         //@ same
    } else {
      const vector<int>&a = places[w[0]], &b = places[w[1]];
      size_t i = 0, j = 0;
      int best = stalls.size();
      while (i < a.size() && j < b.size()) {
        best = min(best, abs(a[i] - b[j]));        //@ compare
        if (a[i] < b[j]) i++;                      //@ move
        else j++;
      }
      answer.push_back(best);                      //@ save
    }
  }
  return answer;                                   //@ end
}
`,
      },
    },
    {
      id: 'one-walk-for-each-popular-dish',
      name: 'One walk for each popular dish',
      time: 'O((n + q)√n)', space: 'O(n + q)',
      cost: 'At most √n dishes are popular, and each gets one walk to the right and one back. A guest with two rare dishes compares at most 2√n places, all others read one number.',
      idea: [
        'Comparing two lists of places is quick when both are short. It gets slow when a dish is sold at thousands of stalls and thousands of guests want it.',
        'For such a **popular dish** turn it round. Walk along the street once to the right and once back, and note at every stall how far away the nearest stall with the popular dish is (the list `near`). The smallest note at the stalls of another dish (kept in `best`) is the answer for everybody who wants these two. So one walk serves all guests of the popular dish, whatever else they want.',
        'Which dish is popular? With `n` stalls, one that is sold at more than √n of them. In the code this border is called `many`. There are few such dishes, because each one takes up so many stalls: with 20,000 stalls and √n about 141, there can be at most 141. And two rare dishes have at most 282 stalls together, so their lists are compared as before.',
      ],
      right: 'The nearest popular stall is the last one on the way to the right or the last one on the way back. Both distances are looked at, and the smaller one stays. In the code `last` is its place. Before the first one it lies so far outside the street that the distance never counts. So each note is right, and the smallest note at the stalls of the other dish belongs to the nearest two. For two rare dishes the lists are compared in the way that was right for any two lists. If both dishes are popular, the walk of one of them is enough.',
      use: 'When a few things are frequent and many are rare, as with words in a text. If the guests come one at a time, keep what a walk has found and use it again for the next guest.',
      views: { stalls: { type: 'row', label: 'dish sold at each place' }, near: { type: 'row', index: false, label: 'how far to the popular dish' }, best: { type: 'map', label: 'smallest note of each dish' }, guests: { type: 'grid', label: 'guests, and what they are told' } },
      *steps({ stalls, wishes }) {
        const n = stalls.length, map = placesOf(stalls), many = Math.floor(Math.sqrt(n)), answer = wishes.map(() => null), waiting = new Map(), none = stalls.map(() => null)
        const popular = [...map].filter(([, list]) => list.length > many).map(([d]) => d).sort((a, b) => a - b)
        const draw = (at, say, tone = {}, now = [], near = none, look = {}, best = [], bright = {}) => ({ at, say, vars: { many }, stalls: { cells: stalls, tone }, near: { cells: near, tone: look }, best: { pairs: best, tone: bright }, guests: table(wishes, answer, now) })
        yield draw('many', `Wanted: the nearest two stalls for each guest. The border is the root of ${some(n, 'stall')}, √${n}${Number.isInteger(Math.sqrt(n)) ? '' : ' rounded down'} is ${many}. A dish with more than ${some(many, 'stall')} is popular: ${popular.length ? `here ${words(popular)}` : 'here there is none'}.`, { pair: popular.flatMap((d) => map.get(d)) })
        for (const [g, wish] of wishes.entries()) {
          const [first, second] = wish, known = quick(map, wish, g)
          if (known) { answer[g] = known[0]; yield draw(known[0] ? 'none' : 'same', known[1], { now: map.get(first) ?? [] }, [g]); continue }
          const a = map.get(first), b = map.get(second), dish = a.length > many ? first : b.length > many ? second : null
          if (dish === null) {
            const [i, j] = closest(a, b)
            answer[g] = Math.abs(i - j)
            yield draw('rare', `${guest(g)} wants ${first} and ${second}, both rare. Compare their few places as before, ${words(a)} with ${words(b)}: ${i} and ${j} are ${answer[g]} apart.`, { now: a, pair: b, good: [i, j] }, [g])
          } else {
            waiting.set(dish, [...(waiting.get(dish) ?? []), [g, dish === first ? second : first]])
            yield draw(dish === first ? 'wait' : 'turned', `${guest(g)} wants ${first} and ${second}. Dish ${dish} is popular, so ${guest(g)} waits for the walk of ${dish}.`, { now: map.get(dish) }, [g])
          }
        }
        for (const [dish, guests] of waiting) {
          const own = map.get(dish), near = [], back = []
          let last = -1
          for (let i = 0; i < n; i++) { if (stalls[i] === dish) last = i; near.push(last < 0 ? null : i - last) }
          yield draw('right', `The walk of dish ${dish}, first to the right. Each stall notes how far back the last ${dish} is.${near[0] === null ? ' Before the first one there is nothing to note.' : ''}`, { pair: own }, [], near, { now: near.flatMap((x, i) => (x ? [i] : [])), pair: own })
          last = -1
          for (let i = n - 1; i >= 0; i--) { if (stalls[i] === dish) last = i; back[i] = last < 0 ? null : last - i }
          const both = near.map((x, i) => Math.min(x ?? n, back[i] ?? n)), less = both.flatMap((x, i) => (x !== near[i] ? [i] : []))
          yield draw('left', `Now back to the left. ${less.length ? `${less.length === 1 ? 'At one stall' : `At ${less.length} stalls`} the next ${dish} on this way is nearer, so the smaller number counts.` : `No stall finds a nearer ${dish} on this way, so nothing changes.`}`, { pair: own }, [], both, { now: less, pair: own })
          const best = new Map()
          both.forEach((x, i) => { if (stalls[i] !== dish) best.set(stalls[i], Math.min(best.get(stalls[i]) ?? n, x)) })
          const pairs = [...best].sort((a, b) => a[0] - b[0])
          yield draw('best', `On the way back the smallest note of each dish is kept${pairs.length ? `: ${pairs.slice(0, 3).map(([d, x]) => `${x} for dish ${d}`).join(', ')}${pairs.length > 3 ? ' and so on' : ''}` : ''}.`, { pair: own }, [], both, { pair: own, good: both.flatMap((x, i) => (x && x === best.get(stalls[i]) ? [i] : [])) }, pairs)
          for (const [k, [g, other]] of guests.entries()) {
            answer[g] = best.get(other)
            const at = map.get(other)
            yield draw('read', `${guest(g)} wants ${other} with ${dish}. The smallest note of ${other} is ${answer[g]}, so ${guest(g)} is told ${answer[g]}.${k ? ' No new walk was needed for that.' : ''}`, { pair: own, now: at }, [g], both, { now: at, good: at.filter((i) => both[i] === answer[g]) }, pairs, { good: [other] })
          }
        }
        const top = [...waiting].sort((a, b) => b[1].length - a[1].length)[0]
        yield draw('end', top ? `One walk for dish ${top[0]} served ${some(top[1].length, 'guest')}. If a thousand more wanted ${top[0]}, they could read their numbers from the same walk.` : 'Nobody here needed a walk. All answers came from short lists.', {}, [], none)
        return answer
      },
      code: {
        python: `
from math import isqrt

def nearest(a, b):
    i = j = 0
    best = abs(a[0] - b[0])
    while i < len(a) and j < len(b):
        best = min(best, abs(a[i] - b[j]))
        if a[i] < b[j]:
            i += 1
        else:
            j += 1
    return best

def how_far(stalls, wishes):
    n, places, waiting = len(stalls), {}, {}
    for i, dish in enumerate(stalls):
        places.setdefault(dish, []).append(i)
    many = isqrt(n)                                        #@ many
    answer = [-1] * len(wishes)                            #@ none
    for g, (first, second) in enumerate(wishes):
        a, b = places.get(first, []), places.get(second, [])
        if not a or not b:
            continue
        if first == second:
            answer[g] = 0                                  #@ same
        elif len(a) > many:
            waiting.setdefault(first, []).append((g, second))   #@ wait
        elif len(b) > many:
            waiting.setdefault(second, []).append((g, first))   #@ turned
        else:
            answer[g] = nearest(a, b)                      #@ rare
    for dish, guests in waiting.items():
        near, best, last = [], {}, -n
        for i, other in enumerate(stalls):
            if other == dish:
                last = i
            near.append(i - last)                          #@ right
        last = 2 * n
        for i in range(n - 1, -1, -1):
            other = stalls[i]
            if other == dish:
                last = i
            apart = near[i] if near[i] < last - i else last - i   #@ left
            if apart < best.get(other, n):
                best[other] = apart                        #@ best
        for g, other in guests:
            answer[g] = best[other]                        #@ read
    return answer                                          #@ end
`,
        js: `
function nearest(a, b) {
  let i = 0, j = 0, best = Infinity;
  while (i < a.length && j < b.length) {
    best = Math.min(best, Math.abs(a[i] - b[j]));
    if (a[i] < b[j]) i++;
    else j++;
  }
  return best;
}

function howFar(stalls, wishes) {
  const n = stalls.length, places = new Map(), waiting = new Map();
  const add = (map, key, x) => (map.has(key) ? map.get(key).push(x) : map.set(key, [x]));
  stalls.forEach((dish, i) => add(places, dish, i));
  const many = Math.floor(Math.sqrt(n));                   //@ many
  const answer = Array(wishes.length).fill(-1);            //@ none
  wishes.forEach(([first, second], g) => {
    const a = places.get(first), b = places.get(second);
    if (!a || !b) return;
    if (first === second) answer[g] = 0;                   //@ same
    else if (a.length > many) add(waiting, first, [g, second]);    //@ wait
    else if (b.length > many) add(waiting, second, [g, first]);    //@ turned
    else answer[g] = nearest(a, b);                        //@ rare
  });
  for (const [dish, guests] of waiting) {
    const near = [], best = new Map();
    let last = -n;
    for (let i = 0; i < n; i++) {
      if (stalls[i] === dish) last = i;
      near.push(i - last);                                 //@ right
    }
    last = 2 * n;
    for (let i = n - 1; i >= 0; i--) {
      if (stalls[i] === dish) last = i;
      const apart = Math.min(near[i], last - i);           //@ left
      if (apart < (best.get(stalls[i]) ?? n)) best.set(stalls[i], apart);   //@ best
    }
    for (const [g, other] of guests) answer[g] = best.get(other);   //@ read
  }
  return answer;                                           //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int nearest(List<Integer> a, List<Integer> b) {
    int i = 0, j = 0, best = Integer.MAX_VALUE;
    while (i < a.size() && j < b.size()) {
      int p = a.get(i), q = b.get(j);
      best = Math.min(best, Math.abs(p - q));
      if (p < q) i++;
      else j++;
    }
    return best;
  }

  static int[] howFar(int[] stalls, int[][] wishes) {
    int n = stalls.length;
    Map<Integer, List<Integer>> places = new HashMap<>();
    Map<Integer, List<int[]>> waiting = new HashMap<>();
    for (int i = 0; i < n; i++) {
      places.computeIfAbsent(stalls[i], d -> new ArrayList<>()).add(i);
    }
    int many = (int) Math.sqrt(n);                         //@ many
    int[] answer = new int[wishes.length];
    Arrays.fill(answer, -1);                               //@ none
    for (int g = 0; g < wishes.length; g++) {
      int first = wishes[g][0], second = wishes[g][1];
      List<Integer> a = places.get(first), b = places.get(second);
      if (a == null || b == null) continue;
      if (first == second) {
        answer[g] = 0;                                     //@ same
      } else if (a.size() > many) {
        waiting.computeIfAbsent(first, d -> new ArrayList<>()).add(new int[]{g, second});   //@ wait
      } else if (b.size() > many) {
        waiting.computeIfAbsent(second, d -> new ArrayList<>()).add(new int[]{g, first});   //@ turned
      } else {
        answer[g] = nearest(a, b);                         //@ rare
      }
    }
    for (int dish : waiting.keySet()) {
      int[] near = new int[n];
      Map<Integer, Integer> best = new HashMap<>();
      int last = -n;
      for (int i = 0; i < n; i++) {
        if (stalls[i] == dish) last = i;
        near[i] = i - last;                                //@ right
      }
      last = 2 * n;
      for (int i = n - 1; i >= 0; i--) {
        if (stalls[i] == dish) last = i;
        int apart = Math.min(near[i], last - i);           //@ left
        best.merge(stalls[i], apart, Math::min);           //@ best
      }
      for (int[] w : waiting.get(dish)) answer[w[0]] = best.get(w[1]);   //@ read
    }
    return answer;                                         //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <cmath>
#include <cstdlib>
#include <unordered_map>
#include <utility>
#include <vector>
using namespace std;

int nearest(const vector<int>& a, const vector<int>& b) {
  size_t i = 0, j = 0;
  int best = INT_MAX;
  while (i < a.size() && j < b.size()) {
    best = min(best, abs(a[i] - b[j]));
    if (a[i] < b[j]) i++;
    else j++;
  }
  return best;
}

vector<int> howFar(const vector<int>& stalls, const vector<vector<int>>& wishes) {
  int n = stalls.size();
  unordered_map<int, vector<int>> places;
  unordered_map<int, vector<pair<int, int>>> waiting;
  for (int i = 0; i < n; i++) places[stalls[i]].push_back(i);
  size_t many = sqrt(n);                                   //@ many
  vector<int> answer(wishes.size(), -1);                   //@ none
  for (int g = 0; g < int(wishes.size()); g++) {
    int first = wishes[g][0], second = wishes[g][1];
    if (!places.count(first) || !places.count(second)) continue;
    const vector<int>&a = places[first], &b = places[second];
    if (first == second) answer[g] = 0;                    //@ same
    else if (a.size() > many) waiting[first].push_back({g, second});    //@ wait
    else if (b.size() > many) waiting[second].push_back({g, first});    //@ turned
    else answer[g] = nearest(a, b);                        //@ rare
  }
  for (auto& [dish, guests] : waiting) {
    vector<int> near(n);
    unordered_map<int, int> best;
    int last = -n;
    for (int i = 0; i < n; i++) {
      if (stalls[i] == dish) last = i;
      near[i] = i - last;                                  //@ right
    }
    last = 2 * n;
    for (int i = n - 1; i >= 0; i--) {
      if (stalls[i] == dish) last = i;
      int apart = min(near[i], last - i);                  //@ left
      auto [spot, fresh] = best.insert({stalls[i], apart});
      spot->second = min(spot->second, apart);             //@ best
    }
    for (auto [g, other] : guests) answer[g] = best[other];   //@ read
  }
  return answer;                                           //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'looks only at the first stall of each dish',
      js: `
function howFar(stalls, wishes) {
  return wishes.map(([first, second]) => {
    const a = stalls.indexOf(first), b = stalls.indexOf(second);
    return a < 0 || b < 0 ? -1 : Math.abs(a - b);
  });
}`,
    },
    {
      name: 'searches for the second dish only to the right of the first',
      js: `
function howFar(stalls, wishes) {
  return wishes.map(([first, second]) => {
    let last = -1, best = -1;
    stalls.forEach((dish, i) => {
      if (dish === first) last = i;
      if (dish === second && last >= 0 && (best < 0 || i - last < best)) best = i - last;
    });
    return best;
  });
}`,
    },
    {
      name: 'compares the k-th stall of one dish with the k-th of the other',
      js: `
function howFar(stalls, wishes) {
  const placesOf = (dish) => stalls.flatMap((d, i) => (d === dish ? [i] : []));
  return wishes.map(([first, second]) => {
    const a = placesOf(first), b = placesOf(second);
    if (!a.length || !b.length) return -1;
    let best = Infinity;
    for (let k = 0; k < Math.min(a.length, b.length); k++) best = Math.min(best, Math.abs(a[k] - b[k]));
    return best;
  });
}`,
    },
    {
      name: 'looks for two different stalls when both dishes are the same',
      js: `
function howFar(stalls, wishes) {
  return wishes.map(([first, second]) => {
    let best = -1;
    stalls.forEach((d, i) => stalls.forEach((e, j) => {
      if (i !== j && d === first && e === second && (best < 0 || Math.abs(i - j) < best)) best = Math.abs(i - j);
    }));
    return best;
  });
}`,
    },
  ],
  mistakes: [
    { title: 'Taking the first stall of each dish', text: 'A map from the dish to one place is quickly written, but a dish is sold at several stalls. Which of them is the right one depends on the second dish. So a list of all places is needed, or a walk past all of them.', wrong: 'looks only at the first stall of each dish', shows: { stalls: [1, 3, 3, 2, 1], wishes: [[1, 2]] } },
    { title: 'Looking in one direction only', text: 'The stall with the second dish can also stand to the left of the first one. In the walk of a popular dish this means: go to the right and back again. With the first half alone each stall knows only the popular stalls to its left.', wrong: 'searches for the second dish only to the right of the first', shows: { stalls: [2, 1, 3, 2], wishes: [[1, 2]] } },
    { title: 'Moving both pointers at once', text: 'If both lists move on together, the first place is only compared with the first one, the second with the second. But one stall can be the nearest for several others. Only the pointer at the place further left may move.', wrong: 'compares the k-th stall of one dish with the k-th of the other', shows: { stalls: [1, 1, 2], wishes: [[1, 2]] } },
    { title: 'The same dish twice', text: 'Whoever compares a list with itself and leaves out equal places finds two neighbouring stalls. The task says that one stall is enough, so this wish is answered before any search: 0 if the dish is sold, otherwise -1.', wrong: 'looks for two different stalls when both dishes are the same', shows: { stalls: [4, 6, 4], wishes: [[4, 4]] } },
    { title: 'A new walk for every guest of a popular dish', text: 'If the walk is made at the moment a guest asks, a thousand guests who want the same popular dish cause a thousand walks. Let them wait and serve them together, or keep the smallest notes of each popular dish after its first walk.' },
  ],
  questions: [
    { q: 'Why is the border between popular and rare the square root?', a: 'Two costs pull in opposite directions. With a border of `b` stalls there are at most n / b popular dishes, each with a walk past n stalls, there and back. A guest with two rare dishes compares up to 2b places. If there are about as many guests as stalls, both sides cost about the same when b · b = n.' },
    { q: 'What if both dishes are popular?', a: 'Then one of the two walks is enough, because the distance is the same in both directions. The solution takes the first dish of the wish. The walk past all stalls also meets every stall of the second one.' },
    { q: 'Does it work if the guests come one after the other?', a: 'Yes. Make the walk of a popular dish when it is wanted for the first time, and keep its smallest notes. For each popular dish that is one number per dish. With 20,000 stalls it adds up to fewer than a million numbers.' },
    { q: 'Could I look up the few places in the long list instead?', a: 'Yes. Take the shorter list and search for each of its places the neighbours in the longer one by halving. If you also remember the answers of pairs that were asked before, this is nearly as fast, about O(n√q · log n) for all guests together.' },
    { q: 'Where is this used outside of a market?', a: 'For example with words in a text: how near do two words stand to each other? Words such as “the” are popular and stand everywhere, most others are rare. The same border helps with friends in a network, where a few people have very many.' },
  ],
  related: ['sum-of-every-k-th-place', 'smallest-difference-between-two-lists', 'most-frequent-value-in-a-range', 'distance-to-the-nearest-zero', 'nearest-of-many-starts'],
}
