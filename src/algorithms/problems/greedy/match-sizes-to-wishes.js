const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)


export default {
  rank: 149,
  title: 'Match sizes to wishes',
  also: ['assign cookies', 'greedy matching of two sorted lists'],
  level: 'easy',
  sections: ['two-pointers', 'sorting'],
  tags: ['greedy', 'sorting', 'two pointers'],
  topics: ['greedy-knapsack', 'sorting'],
  about: 'Everyone wants a piece of at least a certain size and gets one at most. How many can go home satisfied?',

  task: [
    'Children want to fly kites and need string. `wishes` says for each child how many centimetres it needs at least. In a box lie leftover pieces, their lengths are in `pieces`.',
    'A child gets one piece at most and is satisfied if this piece is at least as long as wished. Pieces cannot be tied together, and one piece cannot be cut for two children. Return the largest number of children that can be satisfied.',
  ],
  call: {
    name: 'mostSatisfied',
    takes: {
      wishes: { type: 'int[]', label: 'Wishes (cm)', min: 1, max: 1000000, least: 0, upTo: 20000, most: 7 },
      pieces: { type: 'int[]', label: 'Pieces (cm)', min: 1, max: 1000000, least: 0, upTo: 20000, most: 7 },
    },
    gives: 'int',
  },
  examples: [
    { in: { wishes: [60, 30, 90, 45], pieces: [50, 95, 20, 35, 55] }, out: 3, why: '35 for 30, 50 for 45 and 95 for 90 or 60. For the fourth child no piece is long enough any more.' },
    { in: { wishes: [40, 70], pieces: [70, 40] }, out: 2, why: 'Exactly as long as wished is long enough.' },
    { in: { wishes: [80, 90, 85], pieces: [10, 20, 79] }, out: 0, why: 'Even the longest piece is too short for the smallest wish.' },
  ],
  limits: [
    { is: '0 to 20,000 children and just as many pieces', so: 'Going over all pieces for each child takes up to 400 million looks. Sorting both lists takes about 600,000 steps.', met: ({ wishes, pieces }) => wishes.length === 20000 && pieces.length === 20000 },
    { is: 'Lengths from 1 to 1,000,000 cm', so: 'Only comparisons are needed, nothing is added up.', met: ({ wishes, pieces }) => [...wishes, ...pieces].includes(1000000) && [...wishes, ...pieces].includes(1) },
  ],
  hints: [
    'A child wants 30. You have pieces of 35 and 95. Which one do you hand over, and why not the other?',
    'Which child is the easiest to satisfy? If a piece is too short even for that one, what is it still good for?',
    'Sort both lists. Then hold up one piece after the other, from the shortest on, and always compare it with the smallest wish that is still open.',
  ],
  asks: {
    views: { wishes: { type: 'row', label: 'wishes, one for each child' }, pieces: { type: 'row', label: 'pieces in the box' } },
    *steps({ wishes, pieces }) {
      const draw = (say, a = {}, b = {}) => ({ say, wishes: { cells: wishes, tone: a }, pieces: { cells: pieces, tone: b } })
      yield draw('Four children say how much string they need. Five pieces lie in the box.')
      yield draw('A piece of 50 is enough for a wish of 45. The 5 cm left over are of no use to anyone else.', { good: [3] }, { good: [0] })
      yield draw('The same piece is too short for a wish of 60.', { bad: [0] }, { bad: [0] })
      yield draw('Two pieces may not be tied together: 50 and 20 do not help the child that wants 60.', { bad: [0] }, { bad: [0, 2] })
      yield draw('Three children can be satisfied, for instance like this: 35 for 30, 50 for 45, 95 for 90.', { good: [1, 2, 3], gone: [0] }, { good: [0, 1, 3], gone: [2, 4] })
      yield draw('All four is not possible. Asked for is the number 3, not who gets what.', { good: [1, 2, 3], gone: [0] }, { good: [0, 1, 3], gone: [2, 4] })
    },
  },
  cases: [
    { name: 'No children', in: { wishes: [], pieces: [5, 8] } },
    { name: 'No pieces', in: { wishes: [5, 8], pieces: [] } },
    { name: 'One long piece for many', in: { wishes: [10, 10, 10], pieces: [1000000] } },
    { name: 'More pieces than children', in: { wishes: [7], pieces: [3, 9, 8, 7] } },
    { name: 'All wishes the same', in: { wishes: [6, 6, 6, 6], pieces: [5, 6, 7, 6] } },
    { name: 'The long piece is needed later', in: { wishes: [20, 90], pieces: [95, 25] } },
    { name: 'Short pieces first', in: { wishes: [50, 60], pieces: [10, 20, 30, 55, 65] } },
    { name: 'One, two and three digits', in: { wishes: [100, 9, 10], pieces: [100, 10, 9] } },
    { name: 'A wish with more digits than the pieces', in: { wishes: [5, 10], pieces: [6, 7] } },
    { name: 'Smallest and largest length', in: { wishes: [1000000, 1], pieces: [1, 1000000] } },
  ],
  large: [1000, 20000],
  random(r, n = null) {
    if (n) return { wishes: r.ints(n, 1, 1000000), pieces: r.ints(n, 1, 1000000) }
    return { wishes: r.ints(r.int(0, 6), 1, 20), pieces: r.ints(r.int(0, 7), 1, 24) }
  },
  worst: (n) => ({ wishes: range(0, n).map((i) => 1 + ((i * 7919) % n)), pieces: range(0, n).map((i) => 1 + ((i * 6007) % n)) }),

  approaches: [
    {
      id: 'shortest-piece-that-is-enough',
      name: 'For each child the shortest piece that is enough',
      time: 'O(n · m)', space: 'O(m)',
      cost: 'With n children and m pieces, the whole box is searched for every child. The space marks which pieces are gone.',
      idea: [
        'Serve the children in the order in which they stand. For each of them go through the whole box and look for pieces that are long enough and still there.',
        'Among these take the shortest. A longer one would also do, but it might be needed for a larger wish. If there is none, the child goes without.',
      ],
      right: 'Look at any best plan and at the child whose turn it is. If the plan gives it a longer piece than ours, exchange the two pieces: whoever had ours now gets a longer one, and that is enough too. If the plan leaves the child out and gives ours to someone else, let the two change roles. The number of satisfied children stays the same each time.',
      use: 'When children come one after another and you have to decide at once. Each one can be served without knowing who comes next.',
      views: { wishes: { type: 'row', label: 'wishes' }, pieces: { type: 'row', label: 'pieces' } },
      *steps({ wishes, pieces }) {
        const taken = [], happy = []
        for (let c = 0; c < wishes.length; c++) {
          let best = -1
          const fits = range(0, pieces.length).filter((i) => !taken.includes(i) && pieces[i] >= wishes[c])
          for (const i of fits) if (best < 0 || pieces[i] < pieces[best]) best = i
          const draw = (at, say, tone, own = 'now') => ({ at, say, vars: { wish: wishes[c], satisfied: happy.length }, wishes: { cells: wishes, tone: { kept: happy.filter((i) => i !== c), [own]: [c] } }, pieces: { cells: pieces, tone: { kept: taken.filter((i) => i !== best), ...tone } } })
          yield draw(fits.length ? ['search', 'fit'] : 'search', !fits.length ? `The child wants ${wishes[c]}. No piece in the box is that long any more.` : fits.length === 1 ? `The child wants ${wishes[c]}. Only the piece of ${pieces[best]} is long enough.` : `The child wants ${wishes[c]}. ${fits.length} pieces are long enough, and ${pieces[best]} is the shortest of them.`, { pair: fits })
          if (best < 0) continue
          taken.push(best)
          happy.push(c)
          yield draw('give', `Hand over the piece of ${pieces[best]}. ${happy.length === 1 ? 'One child is' : `${happy.length} children are`} satisfied.`, { good: [best] }, 'good')
        }
        yield { at: 'end', say: wishes.length ? `Everyone has had a turn. ${happy.length} of ${wishes.length} got a piece.` : 'Nobody wants string, so the answer is 0.', vars: { satisfied: happy.length }, wishes: { cells: wishes, tone: { good: happy } }, pieces: { cells: pieces, tone: { kept: taken } } }
        return happy.length
      },
      code: {
        python: `
def most_satisfied(wishes, pieces):
    taken = [False] * len(pieces)
    satisfied = 0
    for wish in wishes:
        best = -1                                 #@ search
        for i in range(len(pieces)):              #@ search
            if not taken[i] and pieces[i] >= wish:                  #@ search
                if best < 0 or pieces[i] < pieces[best]:            #@ fit
                    best = i                      #@ fit
        if best >= 0:
            taken[best] = True                    #@ give
            satisfied += 1                        #@ give
    return satisfied                              #@ end
`,
        js: `
function mostSatisfied(wishes, pieces) {
  const taken = pieces.map(() => false);
  let satisfied = 0;
  for (const wish of wishes) {
    let best = -1;                                //@ search
    for (let i = 0; i < pieces.length; i++) {     //@ search
      if (!taken[i] && pieces[i] >= wish) {       //@ search
        if (best < 0 || pieces[i] < pieces[best]) best = i;         //@ fit
      }
    }
    if (best >= 0) {
      taken[best] = true;                         //@ give
      satisfied++;                                //@ give
    }
  }
  return satisfied;                               //@ end
}
`,
        java: `
class Solution {
  static int mostSatisfied(int[] wishes, int[] pieces) {
    boolean[] taken = new boolean[pieces.length];
    int satisfied = 0;
    for (int wish : wishes) {
      int best = -1;                              //@ search
      for (int i = 0; i < pieces.length; i++) {   //@ search
        if (!taken[i] && pieces[i] >= wish) {     //@ search
          if (best < 0 || pieces[i] < pieces[best]) best = i;       //@ fit
        }
      }
      if (best >= 0) {
        taken[best] = true;                       //@ give
        satisfied++;                              //@ give
      }
    }
    return satisfied;                             //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int mostSatisfied(const vector<int>& wishes, const vector<int>& pieces) {
  int m = pieces.size(), satisfied = 0;
  vector<bool> taken(m, false);
  for (int wish : wishes) {
    int best = -1;                                //@ search
    for (int i = 0; i < m; i++) {                 //@ search
      if (!taken[i] && pieces[i] >= wish) {       //@ search
        if (best < 0 || pieces[i] < pieces[best]) best = i;         //@ fit
      }
    }
    if (best >= 0) {
      taken[best] = true;                         //@ give
      satisfied++;                                //@ give
    }
  }
  return satisfied;                               //@ end
}
`,
      },
    },
    {
      id: 'sort-both-lists',
      name: 'Sort both, smallest wish first',
      time: 'O(n log n + m log m)', space: 'O(n + m)',
      cost: 'Both lists are sorted. The walk afterwards looks at each of the m pieces once. The space is for the sorted copies.',
      idea: [
        'Sort the wishes and the pieces from small to large. Point at the smallest wish that is still open.',
        'Take the pieces in order. If a piece is long enough for this wish, hand it over and point at the next wish. If it is too short, put it aside: all other wishes are at least as large, so nobody can use it.',
      ],
      right: 'A piece is put aside only if it is too short for every child still waiting, so nothing is lost. A piece that is long enough goes to the smallest open wish. Suppose a best plan gives it to a child with a larger wish instead. Then let the two children swap. The other child now gets a piece from further back in the order, which is at least as long and so enough for it. And if the smallest wish had nothing in that plan, one child takes the place of the other. The number stays the same.',
      use: 'Whenever all wishes and all pieces are known beforehand.',
      views: { wishes: { type: 'row', label: 'wishes, sorted' }, pieces: { type: 'row', label: 'pieces, sorted' } },
      *steps({ wishes, pieces }) {
        const wants = [...wishes].sort((a, b) => a - b), has = [...pieces].sort((a, b) => a - b), used = [], short = []
        let w = 0
        const draw = (at, say, i, a = {}, b = {}) => ({ at, say, vars: { satisfied: at === 'give' ? w + 1 : w }, wishes: { cells: wants, at: { w: w < wants.length ? w : null }, tone: { kept: range(0, w), ...a } }, pieces: { cells: has, at: { i: i ?? null }, tone: { kept: used, gone: short, ...b } } })
        yield draw('sort', wants.length ? `Sort both lists. The smallest wish is ${wants[0]}.` : 'There are no wishes, so nothing can be handed out.')
        for (let i = 0; i < has.length && w < wants.length; i++) {
          if (has[i] >= wants[w]) {
            yield draw('give', `${has[i]} is enough for ${wants[w]}. Hand it over${w + 1 < wants.length ? `; the next wish is ${wants[w + 1]}` : ''}.`, i, { good: [w] }, { good: [i] })
            used.push(i)
            w++
          } else {
            yield draw('short', `${has[i]} is too short for ${wants[w]}${w + 1 < wants.length ? ', and all other wishes are no smaller' : ''}. Put it aside.`, i, { now: [w] }, { bad: [i] })
            short.push(i)
          }
        }
        yield draw('end', w === wants.length ? `All ${w} wishes are met.` : `No pieces are left. ${w} of ${wants.length} wishes ${w === 1 ? 'is' : 'are'} met.`)
        return w
      },
      code: {
        python: `
def most_satisfied(wishes, pieces):
    wishes = sorted(wishes)                       #@ sort
    satisfied = 0
    for piece in sorted(pieces):                  #@ short
        if satisfied == len(wishes):
            break
        if piece >= wishes[satisfied]:            #@ give
            satisfied += 1                        #@ give
    return satisfied                              #@ end
`,
        js: `
function mostSatisfied(wishes, pieces) {
  const wants = [...wishes].sort((a, b) => a - b);          //@ sort
  const has = [...pieces].sort((a, b) => a - b);            //@ sort
  let satisfied = 0;
  for (const piece of has) {                      //@ short
    if (satisfied === wants.length) break;
    if (piece >= wants[satisfied]) {              //@ give
      satisfied++;                                //@ give
    }
  }
  return satisfied;                               //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int mostSatisfied(int[] wishes, int[] pieces) {
    int[] wants = wishes.clone(), has = pieces.clone();
    Arrays.sort(wants);                           //@ sort
    Arrays.sort(has);                             //@ sort
    int satisfied = 0;
    for (int piece : has) {                       //@ short
      if (satisfied == wants.length) break;
      if (piece >= wants[satisfied]) {            //@ give
        satisfied++;                              //@ give
      }
    }
    return satisfied;                             //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int mostSatisfied(vector<int> wishes, vector<int> pieces) {
  sort(wishes.begin(), wishes.end());             //@ sort
  sort(pieces.begin(), pieces.end());             //@ sort
  size_t satisfied = 0;
  for (int piece : pieces) {                      //@ short
    if (satisfied == wishes.size()) break;
    if (piece >= wishes[satisfied]) {             //@ give
      satisfied++;                                //@ give
    }
  }
  return satisfied;                               //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Gives each child the first piece that is long enough',
      js: `
function mostSatisfied(wishes, pieces) {
  const box = [...pieces];
  let satisfied = 0;
  for (const wish of wishes) {
    const i = box.findIndex((p) => p >= wish);
    if (i >= 0) { box.splice(i, 1); satisfied++; }
  }
  return satisfied;
}
`,
    },
    {
      name: 'Counts the children for whom some piece would do',
      js: `
function mostSatisfied(wishes, pieces) {
  const longest = Math.max(0, ...pieces);
  return Math.min(pieces.length, wishes.filter((w) => w <= longest).length);
}
`,
    },
    {
      name: 'Pairs the sorted lists place by place',
      js: `
function mostSatisfied(wishes, pieces) {
  const w = [...wishes].sort((a, b) => a - b), p = [...pieces].sort((a, b) => a - b);
  return w.filter((x, i) => p[i] >= x).length;
}
`,
    },
    {
      name: 'Wants pieces that are longer than the wish',
      js: `
function mostSatisfied(wishes, pieces) {
  const w = [...wishes].sort((a, b) => a - b);
  let k = 0;
  for (const p of [...pieces].sort((a, b) => a - b)) if (k < w.length && p > w[k]) k++;
  return k;
}
`,
    },
  ],
  mistakes: [
    { title: 'Handing over the first piece that is long enough', text: 'The rule sounds fair, but it can give the longest piece to the smallest wish. The child that really needs it then goes without. Take the shortest that is enough.', wrong: 'Gives each child the first piece that is long enough', shows: { wishes: [20, 90], pieces: [95, 25] } },
    { title: 'Comparing place by place after sorting', text: 'A piece that is too short must not use up a child. Move on in the pieces, but stay with the same wish.', wrong: 'Pairs the sorted lists place by place', shows: { wishes: [50, 60], pieces: [10, 55, 65] } },
    { title: 'Counting without handing out', text: 'That a long enough piece exists for each child does not mean that there is one for each at the same time. Every piece can be given away only once.', wrong: 'Counts the children for whom some piece would do', shows: { wishes: [30, 30], pieces: [40, 5] } },
    { title: 'Leaving out the equal case', text: 'The wish names the smallest length that is enough. A piece of exactly 40 satisfies a wish of 40, so the test is `>=`.', wrong: 'Wants pieces that are longer than the wish', shows: { wishes: [40], pieces: [40] } },
  ],
  questions: [
    { q: 'Could I also begin with the largest wish?', a: 'Yes. Then give the longest piece to the largest wish if it is enough. If it is not, no other piece is either, and that child is left out. The number comes out the same.' },
    { q: 'Why do I not have to try all ways of handing out?', a: 'Because the wishes can be put in order: a piece that is enough for a large wish is enough for every smaller one too. Without such an order, for instance with colours the children like, you need a matching in a graph.' },
    { q: 'What if a piece may be cut?', a: 'That is another problem. Serving the smallest wishes first is not enough then, because you also have to decide which wishes share a piece. This is a kind of bin packing, and no quick way is known for it.' },
    { q: 'How do I find out who gets which piece?', a: 'Sort the places of the children by their wishes instead of the wishes themselves, and note the piece beside the place when you hand it over.' },
  ],
}
