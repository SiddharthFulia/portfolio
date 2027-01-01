const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const pieces = (n) => `${n} ${n === 1 ? 'piece' : 'pieces'}`
const big = (x) => String(x).replace(/\B(?=(\d{3})+$)/g, ',')

export default {
  rank: 253,
  title: 'Sum of the smallest values of all stretches',
  known: ['contribution technique'],
  also: ['sum of subarray minimums', 'sum of minimums of all subarrays'],
  level: 'hard',
  sections: ['arrays'],
  tags: ['monotonic stack', 'stack', 'combinations'],
  topics: ['stacks', 'arrays'],
  about: 'Take the smallest value of every stretch of neighbours and add them all up, without going through all the stretches.',

  task: [
    'A chain has links of different strength. `links` says for each of them how many kilograms it can carry, from one end of the chain to the other. A piece of the chain is one link or several neighbouring ones, and it carries only as much as its weakest link.',
    'Somebody wants to know what a piece carries on average, and for that needs the sum first. Return the sum of what all possible pieces carry. A chain of n links has n · (n + 1) / 2 pieces.',
  ],
  call: {
    name: 'totalStrength',
    takes: { links: { type: 'int[]', label: 'Strength of each link', min: 1, max: 1000000, least: 1, upTo: 100000, most: 9 } },
    gives: 'long',
  },
  examples: [
    { in: { links: [4, 2, 5, 3, 3] }, out: 40, why: 'There are 15 pieces. The five single links carry 17 together, the four pairs 10, the three triples 7, the two pieces of four links 4, and the whole chain 2.' },
    { in: { links: [6, 1] }, out: 8, why: 'The pieces are 6, 1 and the whole chain, which carries 1. 6 + 1 + 1 = 8.' },
    { in: { links: [3, 3, 3] }, out: 18, why: 'Six pieces, and each of them carries 3. Equal links do not make a piece count twice.' },
  ],
  limits: [
    { is: '1 to 100,000 links', so: 'A chain of that length has about 5 billion pieces. Nobody can look at each of them.' },
    { is: 'Strengths from 1 to 1,000,000', so: 'The sum can reach 5,000,050,000,000,000. That needs a 64 bit number.' },
  ],
  hints: [
    'How do the pieces that begin at one link hang together? What changes when a piece gets one link longer?',
    'Turn the question round. Do not ask which link is the weakest of a piece, but of how many pieces a link is the weakest.',
    'For one link you need only two places: the next weaker link on the left and the next weaker one on the right. A stack of rising strengths finds both.',
  ],
  asks: {
    views: { links: { type: 'row', bars: true, label: 'strength of each link' } },
    *steps({ links }) {
      const draw = (say, tone = {}, piece, vars = {}) => ({ say, vars, links: { cells: links, tone, span: piece ? { piece } : {} } })
      yield draw('A chain of five links. The numbers say how much each of them carries. We want to know what all its pieces carry together.')
      yield draw('A piece is a run of neighbours, such as 5, 3, 3. It breaks at its weakest link, so it carries 3.', { pair: [2], good: [3, 4] }, [2, 4], { carries: 3 })
      yield draw('The weakest link may stand in the middle. 4, 2, 5 carries only 2, although both ends are stronger.', { pair: [0, 2], good: [1] }, [0, 2], { carries: 2 })
      yield draw('4 and 5 without the 2 are not a piece, because they do not hang together.', { bad: [0, 2], gone: [1] })
      yield draw('A single link is a piece too. This one carries 5.', { good: [2] }, [2, 2], { carries: 5 })
      yield draw('In all there are 15 pieces. Asked for is one number, the sum of what they carry: 40.', {}, undefined, { answer: 40 })
    },
  },
  cases: [
    { name: 'One link', in: { links: [7] } },
    { name: 'Stronger from link to link', in: { links: [1, 2, 3, 4] } },
    { name: 'Weaker from link to link', in: { links: [9, 7, 4, 1] } },
    { name: 'All links equal', in: { links: [2, 2, 2, 2] } },
    { name: 'The weakest link in the middle', in: { links: [6, 5, 1, 5, 6] } },
    { name: 'The strongest link in the middle', in: { links: [2, 4, 8, 4, 2] } },
    { name: 'Two weakest links standing apart', in: { links: [3, 1, 4, 1, 5] } },
    { name: 'Up and down', in: { links: [4, 9, 4, 9, 4] } },
    { name: 'The strongest links there are', in: { links: [1000000, 1000000, 999999, 1000000] } },
  ],
  large: [1000, 100000],
  random: (r, n = r.int(1, 9)) => ({ links: r.ints(n, 1, n > 10 ? 1000000 : r.pick([3, 9, 20])) }),
  worst: (n) => ({ links: Array(n).fill(1000000) }),

  approaches: [
    {
      id: 'grow-each-piece',
      name: 'Grow a piece from each link',
      time: 'O(n²)', space: 'O(1)',
      cost: 'All n · (n + 1) / 2 pieces are looked at. The weakest link is carried along, so each piece takes only one comparison.',
      idea: 'Begin a piece at each link and let it grow to the right, one link at a time. Remember the weakest link so far. After each step this is what the piece carries, so add it to the sum.',
      right: 'Every piece has one first and one last link, so it is met exactly once. A piece that gets one link longer carries the smaller of two values: what it carried before, and the new link.',
      use: 'For up to a few thousand links, or to check a quicker solution.',
      views: { links: { type: 'row', bars: true, label: 'strength of each link' }, weakest: { type: 'row', label: 'weakest link of the piece that ends here' } },
      *steps({ links }) {
        const n = links.length
        let total = 0
        yield { at: 'begin', say: 'The sum begins at 0. No piece has been looked at.', vars: { total }, links: { cells: links }, weakest: { cells: links.map(() => null) } }
        for (let first = 0; first < n; first++) {
          let least = links[first], sum = 0
          const row = links.map(() => null)
          for (let last = first; last < n; last++) { least = Math.min(least, links[last]); row[last] = least; sum += least }
          total += sum
          const list = row.slice(first), parts = list.length > 1 && list.length < 7 ? `${list.map(big).join(' + ')} = ` : ''
          yield { at: ['grow', 'add'], say: `${pieces(list.length)} ${list.length === 1 ? 'begins' : 'begin'} at place ${first}. ${list.length === 1 ? 'It carries' : 'Together they carry'} ${parts}${big(sum)}, so the sum is ${big(total)}.`, vars: { first, total }, links: { cells: links, at: { first }, tone: { gone: range(0, first), pair: range(first, n) } }, weakest: { cells: row, tone: { good: range(first, n) } } }
        }
        yield { at: 'end', say: `All ${pieces((n * (n + 1)) / 2)} are added. The sum is ${big(total)}.`, vars: { total }, links: { cells: links }, weakest: { cells: links.map(() => null) } }
        return total
      },
      code: {
        python: `
def total_strength(links):
    total = 0                                    #@ begin
    for first in range(len(links)):
        weakest = links[first]
        for last in range(first, len(links)):
            if links[last] < weakest:            #@ grow
                weakest = links[last]            #@ grow
            total += weakest                     #@ add
    return total                                 #@ end
`,
        js: `
function totalStrength(links) {
  let total = 0;                                 //@ begin
  for (let first = 0; first < links.length; first++) {
    let weakest = links[first];
    for (let last = first; last < links.length; last++) {
      if (links[last] < weakest) weakest = links[last];   //@ grow
      total += weakest;                          //@ add
    }
  }
  return total;                                  //@ end
}
`,
        java: `
class Solution {
  static long totalStrength(int[] links) {
    long total = 0;                              //@ begin
    for (int first = 0; first < links.length; first++) {
      int weakest = links[first];
      for (int last = first; last < links.length; last++) {
        weakest = Math.min(weakest, links[last]);   //@ grow
        total += weakest;                        //@ add
      }
    }
    return total;                                //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

long long totalStrength(const vector<int>& links) {
  long long total = 0;                           //@ begin
  int n = links.size();
  for (int first = 0; first < n; first++) {
    int weakest = links[first];
    for (int last = first; last < n; last++) {
      weakest = min(weakest, links[last]);       //@ grow
      total += weakest;                          //@ add
    }
  }
  return total;                                  //@ end
}
`,
      },
    },
    {
      id: 'pieces-of-each-link',
      name: 'Count the pieces that each link decides',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each link is put on the stack once and taken off once, and then one multiplication is made for it.',
      idea: [
        'Every piece has one link that decides what it carries. So ask each link: how many pieces do you decide? Then it adds its strength times this number.',
        'A link decides as long as no weaker one is in the piece. So the piece begins somewhere behind the next weaker link on the left, and ends before the next weaker one on the right. Every beginning goes with every end: multiply the two numbers of places.',
        'Keep the links that have not met a weaker one yet on a stack. A new link takes off all that are not weaker. For the one taken off both borders are known then: the new link on the right, and what lies below it in the stack on the left.',
      ],
      right: 'What lies on the stack rises from bottom to top, so right below a link lies the nearest weaker one on its left. If several weakest links of a piece are equal, only the last of them counts it: an earlier one is taken off as soon as the equal one comes, and its pieces end before that. So no piece is missed and none is counted twice.',
      use: 'Whenever a sum runs over all stretches and one element decides for each. The same way counts the largest values, or the difference between largest and smallest.',
      views: { links: { type: 'row', bars: true, label: 'strength of each link' }, open: { type: 'stack', label: 'links that no weaker one has met' } },
      *steps({ links }) {
        const n = links.length, open = []
        let total = 0
        const draw = (at, say, vars, tone = {}, span, chips = {}) => ({ at, say, vars: { ...vars, total }, links: { cells: links, at: vars.i < n ? { i: vars.i } : {}, tone, span: span ? { decides: span } : {} }, open: { cells: open.map((k) => links[k]), tone: chips } })
        yield draw('begin', 'The stack is empty, and nothing has been added.', {})
        for (let i = 0; i <= n; i++) {
          while (open.length && (i === n || links[open.at(-1)] >= links[i])) {
            const k = open.at(-1), below = open.at(-2) ?? -1, starts = k - below, ends = i - k, v = links[k]
            total += v * starts * ends
            const why = i === n ? `The chain is over, so the ${v} on top is done.` : links[i] === v ? `Another ${v} comes and counts all longer pieces.` : `${links[i]} is weaker than the ${v} on top.`
            yield draw('count', `${why} ${i < n && links[i] === v ? 'The one on top' : `That ${v}`} decides ${starts} · ${ends} = ${pieces(starts * ends)}: ${starts} ${starts === 1 ? 'place' : 'places'} to begin, ${ends} to end. + ${big(v * starts * ends)}`, { i, starts, ends }, { good: [k], pair: range(below + 1, i).filter((j) => j !== k), bad: [below, i].filter((j) => j >= 0 && j < n) }, [below + 1, i - 1], { good: [open.length - 1] })
            open.pop()
          }
          if (i === n) break
          const below = open.at(-1)
          open.push(i)
          yield draw('open', below === undefined ? `${i ? 'No weaker link stands on the left of' : 'Nothing stands before'} the ${links[i]}. Its pieces can begin anywhere from place 0 on. It goes on the stack.` : `The ${links[below]} below is weaker, so pieces of this ${links[i]} begin behind place ${below}. How far they go to the right is still open.`, { i }, { now: [i], ...(below !== undefined && { bad: [below] }) }, undefined, { now: [open.length - 1] })
        }
        yield draw('end', `Every link has had its turn. All pieces together carry ${big(total)}.`, {})
        return total
      },
      code: {
        python: `
def total_strength(links):
    n = len(links)
    waiting = []                                 #@ begin
    total = 0                                    #@ begin
    for i in range(n + 1):
        while waiting and (i == n or links[waiting[-1]] >= links[i]):   #@ count
            k = waiting.pop()                    #@ count
            below = waiting[-1] if waiting else -1        #@ count
            total += links[k] * (k - below) * (i - k)     #@ count
        waiting.append(i)                        #@ open
    return total                                 #@ end
`,
        js: `
function totalStrength(links) {
  const n = links.length;
  const open = [];                               //@ begin
  let total = 0;                                 //@ begin
  for (let i = 0; i <= n; i++) {
    while (open.length && (i === n || links[open.at(-1)] >= links[i])) {   //@ count
      const k = open.pop();                      //@ count
      const below = open.at(-1) ?? -1;           //@ count
      total += links[k] * (k - below) * (i - k); //@ count
    }
    open.push(i);                                //@ open
  }
  return total;                                  //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long totalStrength(int[] links) {
    int n = links.length;
    Deque<Integer> open = new ArrayDeque<>();    //@ begin
    long total = 0;                              //@ begin
    for (int i = 0; i <= n; i++) {
      while (!open.isEmpty() && (i == n || links[open.peek()] >= links[i])) {   //@ count
        int k = open.pop();                      //@ count
        int below = open.isEmpty() ? -1 : open.peek();   //@ count
        total += (long) links[k] * (k - below) * (i - k);   //@ count
      }
      open.push(i);                              //@ open
    }
    return total;                                //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long totalStrength(const vector<int>& links) {
  int n = links.size();
  vector<int> open;                              //@ begin
  long long total = 0;                           //@ begin
  for (int i = 0; i <= n; i++) {
    while (!open.empty() && (i == n || links[open.back()] >= links[i])) {   //@ count
      int k = open.back();                       //@ count
      open.pop_back();                           //@ count
      int below = open.empty() ? -1 : open.back();   //@ count
      total += (long long)links[k] * (k - below) * (i - k);   //@ count
    }
    open.push_back(i);                           //@ open
  }
  return total;                                  //@ end
}
`,
      },
    },
    {
      id: 'pieces-that-end-here',
      name: 'Keep what the pieces ending here carry',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each link brings one group onto the stack, and each group is taken off at most once. The sum changes by one step for each of these moves.',
      idea: [
        'Go along the chain and look only at the pieces that end at the current link, one for each place where they can begin. Write down what each of them carries.',
        'When the next link comes, all these pieces get one link longer. Whatever carried more than the new link now carries only as much as this one. The rest does not change. And one new piece begins: the link alone.',
        'Values that were cut down to the same height never part again, so keep them as one group: strength and number of pieces. The groups rise from left to right, and only the last ones are cut. That is a stack. A running sum of all groups goes into the total after each link.',
      ],
      right: 'Each piece that ends at a link is either this link alone or a piece that ended at the link before, one longer. So the list is right after each step if it was right before. Each piece ends at exactly one link, and there its value is in the running sum once.',
      use: 'When links keep coming and the sum is wanted after each of them. It is also the way of thinking behind many tables: what do I know about everything that ends here?',
      views: { links: { type: 'row', label: 'strength of each link' }, carries: { type: 'row', bars: true, label: 'carried from here to the current link' }, groups: { type: 'stack', label: 'groups: pieces × strength' } },
      *steps({ links }) {
        const n = links.length, groups = []
        let here = 0, total = 0
        const level = () => { const row = groups.flatMap(([v, c]) => Array(c).fill(v)); return range(0, n).map((i) => row[i] ?? null) }
        const draw = (at, say, i, tone, chips = {}) => ({ at, say, vars: { here, total }, links: { cells: links, at: i === undefined ? {} : { i }, tone: i === undefined ? {} : { now: [i] } }, carries: { cells: level(), tone }, groups: { cells: groups.map(([v, c]) => `${c} × ${v}`), tone: chips } })
        yield draw('begin', 'Looked for: what all pieces carry together. Take them by the link at which they end, and keep what those ending here carry. No link yet, so both sums are 0.', undefined, {})
        for (let i = 0; i < n; i++) {
          const x = links[i]
          let count = 1, cut = 0
          for (let g = groups.length - 1; g >= 0 && groups[g][0] >= x; g--) { count += groups[g][1]; cut++ }
          const above = groups.slice(groups.length - cut).filter(([v]) => v > x).reduce((s, [, c]) => s + c, 0)
          for (const [v, c] of groups.slice(groups.length - cut)) here -= v * c
          const level0 = level(), grows = cut && !above
          if (above) yield draw('cut', `The ${x} comes. ${above === 1 ? 'One piece carried more and is' : `${above} pieces carried more and are`} cut down to ${x}, because ${above === 1 ? 'it has' : 'they have'} the new link in ${above === 1 ? 'it' : 'them'}.`, i, { bad: range(i - count + 1, i).filter((j) => level0[j] > x), kept: range(0, i - count + 1) }, { bad: range(groups.length - cut, groups.length) })
          groups.length -= cut
          groups.push([x, count])
          here += x * count
          total += here
          const row = level().slice(0, i + 1)
          yield draw(grows ? ['cut', 'group', 'add'] : ['group', 'add'], `${above ? '' : grows ? `The ${x} comes. No piece carried more, the group of ${x} grows. ` : i ? `The ${x} comes. No piece carried more, nothing is cut. ` : `The ${x} comes, a piece of its own. `}The pieces ending here carry ${row.length > 1 && row.length < 7 ? `${row.map(big).join(' + ')} = ` : ''}${big(here)}. The total is ${big(total)}.`, i, { good: range(i - count + 1, i + 1), kept: range(0, i - count + 1) }, { good: [groups.length - 1] })
        }
        yield draw('end', `The last link is done. The total of all pieces is ${big(total)}.`, undefined, {})
        return total
      },
      code: {
        python: `
def total_strength(links):
    groups = []                                  #@ begin
    here = total = 0                             #@ begin
    for x in links:
        count = 1
        while groups and groups[-1][0] >= x:     #@ cut
            strength, many = groups.pop()        #@ cut
            here -= strength * many              #@ cut
            count += many                        #@ cut
        groups.append((x, count))                #@ group
        here += x * count                        #@ group
        total += here                            #@ add
    return total                                 #@ end
`,
        js: `
function totalStrength(links) {
  const groups = [];                             //@ begin
  let here = 0, total = 0;                       //@ begin
  for (const x of links) {
    let count = 1;
    while (groups.length && groups.at(-1)[0] >= x) {   //@ cut
      const [strength, many] = groups.pop();     //@ cut
      here -= strength * many;                   //@ cut
      count += many;                             //@ cut
    }
    groups.push([x, count]);                     //@ group
    here += x * count;                           //@ group
    total += here;                               //@ add
  }
  return total;                                  //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long totalStrength(int[] links) {
    Deque<int[]> groups = new ArrayDeque<>();    //@ begin
    long here = 0, total = 0;                    //@ begin
    for (int x : links) {
      int count = 1;
      while (!groups.isEmpty() && groups.peek()[0] >= x) {   //@ cut
        int[] top = groups.pop();                //@ cut
        here -= (long) top[0] * top[1];          //@ cut
        count += top[1];                         //@ cut
      }
      groups.push(new int[] { x, count });       //@ group
      here += (long) x * count;                  //@ group
      total += here;                             //@ add
    }
    return total;                                //@ end
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

long long totalStrength(const vector<int>& links) {
  vector<pair<int, int>> groups;                 //@ begin
  long long here = 0, total = 0;                 //@ begin
  for (int x : links) {
    int count = 1;
    while (!groups.empty() && groups.back().first >= x) {   //@ cut
      auto [strength, many] = groups.back();     //@ cut
      groups.pop_back();                         //@ cut
      here -= (long long)strength * many;        //@ cut
      count += many;                             //@ cut
    }
    groups.push_back({x, count});                //@ group
    here += (long long)x * count;                //@ group
    total += here;                               //@ add
  }
  return total;                                  //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the weaker one of the two end links',
      js: `
function totalStrength(links) {
  let total = 0;
  for (let i = 0; i < links.length; i++) {
    for (let j = i; j < links.length; j++) total += Math.min(links[i], links[j]);
  }
  return total;
}
`,
    },
    {
      name: 'Counts a piece twice when its weakest links are equal',
      js: `
function totalStrength(links) {
  let total = 0;
  for (let k = 0; k < links.length; k++) {
    let a = k, b = k;
    while (a > 0 && links[a - 1] >= links[k]) a--;
    while (b + 1 < links.length && links[b + 1] >= links[k]) b++;
    total += links[k] * (k - a + 1) * (b - k + 1);
  }
  return total;
}
`,
    },
    {
      name: 'Leaves out pieces with two equally weak links',
      js: `
function totalStrength(links) {
  let total = 0;
  for (let k = 0; k < links.length; k++) {
    let a = k, b = k;
    while (a > 0 && links[a - 1] > links[k]) a--;
    while (b + 1 < links.length && links[b + 1] > links[k]) b++;
    total += links[k] * (k - a + 1) * (b - k + 1);
  }
  return total;
}
`,
    },
    {
      name: 'Counts only pieces that begin at their weakest link',
      js: `
function totalStrength(links) {
  let total = 0;
  for (let k = 0; k < links.length; k++) {
    let b = k;
    while (b + 1 < links.length && links[b + 1] >= links[k]) b++;
    total += links[k] * (b - k + 1);
  }
  return total;
}
`,
    },
  ],
  mistakes: [
    { title: 'Looking only at the ends', text: 'The weakest link can stand anywhere in the piece. If both ends are strong, that says nothing about what lies between them.', wrong: 'Takes the weaker one of the two end links', shows: { links: [5, 1, 5] } },
    { title: 'Treating equal links alike on both sides', text: 'If two weakest links are equal, both would say that the piece is theirs. Decide for one of them: let a link go past equal ones on the left, but stop at an equal one on the right.', wrong: 'Counts a piece twice when its weakest links are equal', shows: { links: [2, 2] } },
    { title: 'Stopping at equal links on both sides', text: 'That is the opposite mistake. A piece with two equal weakest links then belongs to neither of them and is missing from the sum.', wrong: 'Leaves out pieces with two equally weak links', shows: { links: [2, 5, 2] } },
    { title: 'Forgetting one direction', text: 'The pieces of a link do not have to begin there. They can reach to the left as well, up to the next weaker link. The two numbers are multiplied, not added.', wrong: 'Counts only pieces that begin at their weakest link', shows: { links: [6, 1] } },
  ],
  questions: [
    { q: 'Why are the places on the left and on the right multiplied?', a: 'Because the beginning and the end can be chosen freely of each other. With 3 places to begin and 2 to end there are 3 · 2 = 6 pieces, and each of them contains the link itself.' },
    { q: 'What is the sum of the largest values of all stretches?', a: 'The same with the comparison turned: a link then decides until a larger one comes. The sum of all differences between largest and smallest value is the one sum less the other.' },
    { q: 'Why do some versions ask for the remainder by a large prime?', a: 'So that the result fits into 32 bits whatever the values are. Here the sum stays below 2⁵³, so it is exact even in JavaScript, where numbers are stored as doubles.' },
    { q: 'How can I check my program?', a: 'Two quick checks: if all n links have strength 1, the answer is the number of pieces, n · (n + 1) / 2. And if you turn the chain round, the sum must stay the same. The first one finds mistakes with equal links, the second one mostly finds a direction that was forgotten.' },
    { q: 'What has this to do with the largest rectangle?', a: 'The borders are the same: the nearest lower value on both sides. There you look for the largest product of height and width, here you add up height times the number of pieces.' },
  ],
  related: ['largest-rectangle-under-a-skyline', 'next-larger-value-to-the-right', 'largest-value-in-every-window'],
}
