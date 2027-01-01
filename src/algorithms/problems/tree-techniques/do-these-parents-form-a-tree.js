const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const list = (xs) => (xs.length < 2 ? `${xs[0] ?? 'nobody'}` : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const edgesOf = (passesTo) => passesTo.flatMap((p, i) => (p < 0 ? [] : [[i, p]]))
const people = (passesTo, state = {}, pos) => ({ nodes: range(0, passesTo.length), edges: edgesOf(passesTo), ...(pos ? { pos } : {}), ...state })
// Who is met from `start`, up to the one who answers or up to the first who comes again
function follow(passesTo, start) {
  const met = []
  let v = start
  for (; v >= 0 && !met.includes(v); v = passesTo[v]) met.push(v)
  return { met, again: v }
}
const pairs = (way) => way.slice(1).map((v, i) => [way[i], v])
const answering = (passesTo) => passesTo.flatMap((p, i) => (p < 0 ? [i] : []))

export default {
  rank: 293,
  title: 'Do these parents form a tree',
  known: ['validate a parent array'],
  also: ['valid tree from parent pointers', 'cycle in a parent list', 'single root check'],
  level: 'easy',
  sections: ['graph-search'],
  tags: ['tree', 'cycle finding', 'graph'],
  topics: ['trees', 'graphs'],
  about: 'For every node one parent is given, or none. Check whether all of them hang together as one tree, with one root and no circle.',

  task: [
    'In a small town everybody who does not know something passes the question on to one certain person. `passesTo[i]` is the person who gets the questions of person `i`. A -1 stands there if person `i` answers all questions without asking anyone.',
    'Somebody new comes to town and may ask anyone first. Return whether every question ends at one and the same person, who answers it. It is not enough if two people give answers in different parts of the town, or if some pass their questions round in a circle forever.',
  ],
  call: {
    name: 'oneAnswersAll',
    takes: { passesTo: { type: 'int[]', label: 'Passes questions on to', min: -1, max: 49999, least: 1, upTo: 50000, most: 8 } },
    gives: 'bool',
    valid({ passesTo }) {
      if (passesTo.some((p) => p >= passesTo.length)) return `The people have the numbers 0 to ${passesTo.length - 1}.`
      if (passesTo.some((p, i) => p === i)) return 'Nobody passes a question on to the own number. Write -1 for someone who answers.'
      return undefined
    },
  },
  examples: [
    { in: { passesTo: [2, 5, 5, 2, 1, -1, 3, 2] }, out: true, why: 'Only person 5 gives answers, and everybody leads there. The longest way is 6, 3, 2, 5.' },
    { in: { passesTo: [1, -1, 3, 4, 2] }, out: false, why: 'Only person 1 gives answers. But 2, 3 and 4 pass their questions round in a circle and never get there.' },
    { in: { passesTo: [2, 3, -1, -1, 2] }, out: false, why: 'There is no circle, but two people give answers. Questions to 1 or 3 end at 3, all others at 2.' },
  ],
  limits: [
    { is: '1 to 50,000 people', so: 'One question can go through 50,000 hands. Following each of them to its end would be over a billion steps.' },
    { is: 'Nobody passes on to the own number', so: 'The smallest circle has two people. It can be anywhere, also far away from person 0.' },
  ],
  hints: [
    'How many people may have a -1? What if there is none, and what if there are two?',
    'Follow a question from hand to hand. After how many steps can you be certain that it runs in a circle?',
    'You come to somebody whose questions were followed before. What do you know without going on? And how can you tell that apart from coming to somebody again in the same walk?',
  ],
  asks: {
    views: { people: { type: 'graph', directed: true, label: 'an arrow leads to the person who is asked' } },
    *steps({ passesTo }) {
      const pos = [[1, -0.9], [2, 1.6], [2, 0], [1, -0.1], [1, 1.8], [3, 0.8], [0.1, 0.7], [1, 1]], turned = passesTo.map((p, i) => (i === 2 ? 6 : p)), two = passesTo.map((p, i) => (i === 1 ? -1 : p))
      const draw = (say, who, state) => ({ say, people: people(who, state, pos) })
      yield draw('Eight people. Each arrow says who gets the question next. Person 5 passes nothing on and answers.', passesTo, { tone: { good: [5] } })
      yield draw('Ask person 6. The question goes to 3, then to 2, then to 5, who answers it.', passesTo, { tone: { pair: [6, 3, 2], good: [5] }, paths: { pair: pairs([6, 3, 2, 5]) } })
      yield draw('It is the same from everybody: all questions end at 5. The answer is true.', passesTo, { tone: { good: range(0, 8) }, paths: { good: edgesOf(passesTo) } })
      yield draw('If 2 asked 6 instead, then 2, 6 and 3 would ask each other forever. The answer would be false.', turned, { tone: { bad: [2, 6, 3], good: [5] }, paths: { bad: pairs([2, 6, 3, 2]) } })
      yield draw('Or if 1 also answered and asked nobody: then questions end at 1 or at 5. That is false too.', two, { tone: { bad: [1, 5], pair: [4], kept: [0, 2, 3, 6, 7] } })
    },
  },
  cases: [
    { name: 'One person who answers', in: { passesTo: [-1] } },
    { name: 'Two ask each other', in: { passesTo: [1, 0] } },
    { name: 'Nobody answers', in: { passesTo: [3, 0, 1, 2, 0] } },
    { name: 'All ask the same person', in: { passesTo: [4, 4, 4, 4, -1, 4] } },
    { name: 'One long row', in: { passesTo: [1, 2, 3, 4, 5, 6, -1] } },
    { name: 'A way that runs into a circle', in: { passesTo: [-1, 0, 3, 4, 5, 3, 2] } },
    { name: 'Circle of two far from person 0', in: { passesTo: [-1, 0, 0, 1, 5, 4] } },
    { name: 'Two groups, both without a circle', in: { passesTo: [-1, 0, 1, -1, 3, 4] } },
    { name: 'Nobody asks anybody', in: { passesTo: [-1, -1, -1] } },
    { name: 'A long row, the end of it in a circle', in: { passesTo: [...range(1, 30), 20, -1] } },
  ],
  large: [1000, 50000],
  random(r, n) {
    const count = n === undefined ? r.int(1, 8) : n, near = r.chance(0.5), names = r.shuffle(range(0, count)), passesTo = Array(count).fill(-1)
    for (let i = 1; i < count; i++) passesTo[names[i]] = names[r.int(near ? Math.max(0, i - 3) : 0, i - 1)]
    if (count > 1 && r.chance(0.55)) {
      const v = names[r.int(1, count - 1)]
      const other = names[r.int(0, count - 1)]
      passesTo[v] = r.chance(0.25) || other === v ? -1 : other
    }
    return { passesTo }
  },
  worst: (n) => ({ passesTo: range(0, n).map((i) => (i + 1 < n ? i + 1 : -1)) }),

  approaches: [
    {
      id: 'follow-every-question',
      name: 'Follow every question to its end',
      time: 'O(n²)', space: 'O(1)',
      cost: 'Up to n hands for each of the n people. Two counters are enough, nothing has to be noted.',
      idea: [
        'Count who answers. If it is not exactly one person, the answer is false at once.',
        'Then ask everybody once and follow the question from hand to hand until somebody answers.',
        'Count the hands. With n people a question can be passed on at most n − 1 times if nobody gets it twice. When it happens n times, it is running in a circle.',
      ],
      right: 'Each person has only one arrow, so a question that comes to somebody for the second time goes the same way again, without end. And after n times passing on, n + 1 hands have held it, so someone was among them twice. If no question does that, all end at the only one who answers.',
      use: 'For short lists, or if no memory may be used. On a long row the same end is walked again and again.',
      views: { people: { type: 'graph', directed: true, label: 'in blue the way of one question' } },
      *steps({ passesTo }) {
        const n = passesTo.length, all = answering(passesTo), draw = (at, say, state, vars = {}) => ({ at, say, vars, people: people(passesTo, state) })
        yield draw('one', `${all.length === 1 ? `Exactly one person answers, ${all[0]}. That is needed, but not enough: some questions may never get there.` : all.length ? `${list(all)} give answers. So there is not one person for all. False.` : 'Nobody answers, so every question goes on forever. False.'}`, { tone: { [all.length === 1 ? 'good' : 'bad']: all } })
        if (all.length !== 1) return false
        for (let start = 0; start < n; start++) {
          const { met, again } = follow(passesTo, start), way = again < 0 ? met : [...met, again]
          if (again >= 0) {
            yield draw(['pass', 'circle'], `Ask ${start}. The question goes on to ${met.slice(1).join(', ')} and then to ${again} again. After ${n} times passing on we stop: with ${n} people that must be a circle. False.`, { tone: { bad: met }, paths: { bad: pairs(way) } }, { start, passes: n })
            return false
          }
          yield draw(met.length === 1 ? 'start' : ['start', 'pass'], met.length === 1 ? `Ask ${start}. This person answers at once.` : `Ask ${start}. The question goes on to ${met.slice(1).join(', ')} and is answered there, after ${met.length === 2 ? 'one step' : `${met.length - 1} steps`}.`, { tone: { now: [start], pair: met.slice(1, -1), good: [met.at(-1)] }, paths: { pair: pairs(way) } }, { start, passes: met.length - 1 })
        }
        yield draw('end', `Every question was answered, and only ${all[0]} answers. So all of them end there. True.`, { tone: { good: range(0, n) }, paths: { good: edgesOf(passesTo) } })
        return true
      },
      code: {
        python: `
def one_answers_all(passes_to):
    n = len(passes_to)
    if passes_to.count(-1) != 1:          #@ one
        return False
    for start in range(n):
        v, passes = start, 0              #@ start
        while passes_to[v] >= 0:
            v = passes_to[v] #@ pass
            passes += 1                   #@ pass
            if passes == n:               #@ circle
                return False
    return True                           #@ end
`,
        js: `
function oneAnswersAll(passesTo) {
  const n = passesTo.length;
  if (passesTo.reduce((ends, p) => ends + (p < 0), 0) !== 1) return false;   //@ one
  for (let start = 0; start < n; start++) {
    let v = start, passes = 0;                      //@ start
    while (passesTo[v] >= 0) {
      v = passesTo[v]; //@ pass
      passes++;                                     //@ pass
      if (passes === n) return false;               //@ circle
    }
  }
  return true;                                      //@ end
}
`,
        java: `
class Solution {
  static boolean oneAnswersAll(int[] passesTo) {
    int n = passesTo.length, answering = 0;
    for (int p : passesTo) if (p < 0) answering++;
    if (answering != 1) return false;               //@ one
    for (int start = 0; start < n; start++) {
      int v = start, passes = 0;                    //@ start
      while (passesTo[v] >= 0) {
        v = passesTo[v]; //@ pass
        passes++;                                   //@ pass
        if (passes == n) return false;              //@ circle
      }
    }
    return true;                                    //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool oneAnswersAll(const vector<int>& passesTo) {
  int n = passesTo.size(), answering = 0;
  for (int p : passesTo) if (p < 0) answering++;
  if (answering != 1) return false;                 //@ one
  for (int start = 0; start < n; start++) {
    int v = start, passes = 0;                      //@ start
    while (passesTo[v] >= 0) {
      v = passesTo[v]; //@ pass
      passes++;                                     //@ pass
      if (passes == n) return false;                //@ circle
    }
  }
  return true;                                      //@ end
}
`,
      },
    },
    {
      id: 'go-backwards-from-the-answer',
      name: 'Go backwards from the one who answers',
      time: 'O(n)', space: 'O(n)',
      cost: 'Writing down who asks whom takes one pass, and each person is reached at most once afterwards.',
      idea: [
        'Again there must be exactly one person who answers. Begin there and turn all arrows around.',
        'Who asks this person directly? Who asks those? Collect everybody you reach in this way.',
        'If all n people are reached, all questions end here. Whoever is not reached goes round in a circle.',
      ],
      right: 'Going backwards we reach exactly the people whose questions end at our starting point. Nobody is reached twice, because everybody passes on to only one person. If somebody is left over, the question of this person never meets a -1, since there is only one, so it has to run in a circle.',
      use: 'When you need the tree afterwards anyway: the lists of who asks whom are ready, and the order of the walk is useful for further sums.',
      views: { people: { type: 'graph', directed: true, label: 'in blue all who were reached' }, reached: { type: 'row', label: 'reached, in this order' } },
      *steps({ passesTo }) {
        const n = passesTo.length, all = answering(passesTo), reached = [], used = []
        const draw = (at, say, tone, vars = {}, paths = {}) => ({ at, say, vars, people: people(passesTo, { tone, paths: { pair: [...used], ...paths } }), reached: { cells: [...reached], tone: vars.v === undefined ? {} : { now: [reached.indexOf(vars.v)] } } })
        if (all.length !== 1) {
          yield draw('one', all.length ? `${list(all)} give answers. So there is not one person for all. False.` : 'Nobody answers, so there is no place to begin. False.', { bad: all })
          return false
        }
        reached.push(all[0])
        yield draw('one', `Only ${all[0]} answers. If all questions end there, we must be able to go backwards along the arrows from ${all[0]} to everybody.`, { good: all })
        for (const v of reached) {
          const more = range(0, n).filter((i) => passesTo[i] === v)
          const before = [...reached]
          reached.push(...more)
          used.push(...more.map((i) => [i, v]))
          yield draw('back', more.length ? `Who asks ${v}? ${more.length === 1 ? `Only ${more[0]}` : list(more)}. ${more.length === 1 ? 'This question ends' : 'Their questions end'} at ${all[0]} as well.` : `Who asks ${v}? Nobody. Go on with the next one reached.`, { pair: before, good: more, now: [v] }, { v, reached: reached.length })
        }
        const left = range(0, n).filter((i) => !reached.includes(i))
        yield draw('end', left.length ? `Reached are only ${reached.length} of ${n}. From ${list(left)} no way leads to ${all[0]}, so somewhere there is a circle. False.` : `All ${n} were reached, so every question ends at ${all[0]}. True.`, { [left.length ? 'pair' : 'good']: reached, bad: left }, { reached: reached.length }, { bad: edgesOf(passesTo).filter(([a]) => left.includes(a)) })
        return !left.length
      },
      code: {
        python: `
def one_answers_all(passes_to):
    n = len(passes_to)
    if passes_to.count(-1) != 1:          #@ one
        return False
    asked_by = [[] for _ in range(n)]
    for i, p in enumerate(passes_to):
        if p >= 0:
            asked_by[p].append(i)

    reached = [passes_to.index(-1)]
    for v in reached:
        reached.extend(asked_by[v])       #@ back
    return len(reached) == n              #@ end
`,
        js: `
function oneAnswersAll(passesTo) {
  const n = passesTo.length;
  if (passesTo.filter((p) => p < 0).length !== 1) return false;   //@ one
  const askedBy = passesTo.map(() => []);
  passesTo.forEach((p, i) => { if (p >= 0) askedBy[p].push(i); });

  const reached = [passesTo.indexOf(-1)];
  for (let i = 0; i < reached.length; i++) {
    for (const w of askedBy[reached[i]]) reached.push(w);   //@ back
  }
  return reached.length === n;                      //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean oneAnswersAll(int[] passesTo) {
    int n = passesTo.length;
    List<List<Integer>> askedBy = new ArrayList<>();
    for (int i = 0; i < n; i++) askedBy.add(new ArrayList<>());
    List<Integer> reached = new ArrayList<>();
    for (int i = 0; i < n; i++) {
      if (passesTo[i] < 0) reached.add(i);
      else askedBy.get(passesTo[i]).add(i);
    }
    if (reached.size() != 1) return false;          //@ one

    for (int i = 0; i < reached.size(); i++) {
      reached.addAll(askedBy.get(reached.get(i)));  //@ back
    }
    return reached.size() == n;                     //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool oneAnswersAll(const vector<int>& passesTo) {
  int n = passesTo.size();
  vector<vector<int>> askedBy(n);
  vector<int> reached;
  for (int i = 0; i < n; i++) {
    if (passesTo[i] < 0) reached.push_back(i);
    else askedBy[passesTo[i]].push_back(i);
  }
  if (reached.size() != 1) return false;            //@ one

  for (size_t i = 0; i < reached.size(); i++) {
    for (int w : askedBy[reached[i]]) reached.push_back(w);   //@ back
  }
  return (int) reached.size() == n;                 //@ end
}
`,
      },
    },
    {
      id: 'mark-ways-that-are-known',
      name: 'Mark the ways that are known already',
      time: 'O(n)', space: 'O(n)',
      cost: 'Everybody gets a mark once. Apart from that each walk has only one more step, the one at which it stops.',
      idea: [
        'Follow the questions as in the first way, but put a mark on everybody you come to: the number of the walk. A walk has the number of the person it begins with.',
        'When you come to a mark of an earlier walk, stop. That walk ended well, so this one does too.',
        'When you come to a mark of this very walk, the question has come back to the same person. That is a circle.',
      ],
      right: 'If an earlier walk had met a circle, we would have stopped with false. So everybody with an older mark leads to the one who answers. A mark of the own walk means that following the arrows leads from this person back to the same person. Any circle is found, because at some time a walk begins in it or comes into it for the first time.',
      use: 'The best choice for a plain list: one number for each person and no further lists. In the same way circles are found in any list of “who comes next”.',
      views: { people: { type: 'graph', directed: true, label: 'in blue this walk, in violet earlier ones' }, walk: { type: 'row', label: 'walk in which each person was marked' } },
      *steps({ passesTo }) {
        const n = passesTo.length, all = answering(passesTo), walk = Array(n).fill(null)
        const draw = (at, say, state, tone = {}, vars = {}) => ({ at, say, vars, people: people(passesTo, state), walk: { cells: [...walk], tone } })
        yield draw('one', all.length === 1 ? `Only ${all[0]} answers. Now make sure that no question runs in a circle, and look at each person only once.` : all.length ? `${list(all)} give answers. So there is not one person for all. False.` : 'Nobody answers, so every question goes on forever. False.', { tone: { [all.length === 1 ? 'good' : 'bad']: all } })
        if (all.length !== 1) return false
        for (let start = 0; start < n; start++) {
          const old = range(0, n).filter((i) => walk[i] !== null), way = []
          let v = start
          while (v >= 0 && walk[v] === null) {
            walk[v] = start
            way.push(v)
            yield draw('mark', way.length === 1 ? `Walk ${start} begins at ${start}. Mark ${start} with it${passesTo[v] < 0 ? ', this person answers' : ''}.` : `The question goes on to ${v}. No mark there yet, so write ${start}.${passesTo[v] < 0 ? ` And ${v} answers, so this walk ends well.` : ''}`, { tone: { kept: old, pair: way.slice(0, -1), now: [v] }, paths: { pair: pairs(way) } }, { now: [v] }, { start, v })
            v = passesTo[v]
          }
          if (v < 0) continue
          if (walk[v] === start && way.length) {
            const circle = way.slice(way.indexOf(v))
            yield draw('circle', `The question comes to ${v} again, and the mark ${start} is from this very walk. ${list(circle)} pass it round in a circle. False.`, { tone: { kept: old, pair: way.filter((x) => !circle.includes(x)), bad: circle }, paths: { bad: pairs([...circle, v]) } }, { bad: circle }, { start, v })
            return false
          }
          yield draw('known', way.length ? `Next would be ${v}. There is a mark of walk ${walk[v]}, and that one ended well. So this one does too, stop.` : `Walk ${start} would begin at ${start}, but that person has a mark of walk ${walk[v]}. This way is known.`, { tone: { kept: old, pair: way, good: [v] }, paths: { pair: pairs([...way, v]) } }, { good: [v] }, { start, v })
        }
        yield draw('end', `Everybody has a mark, and no walk met its own. So all questions end at ${all[0]}. True.`, { tone: { good: range(0, n) } }, { good: range(0, n) })
        return true
      },
      code: {
        python: `
def one_answers_all(passes_to):
    n = len(passes_to)
    if passes_to.count(-1) != 1:          #@ one
        return False
    walk = [-1] * n
    for start in range(n):
        v = start
        while v >= 0 and walk[v] < 0:
            walk[v] = start               #@ mark
            v = passes_to[v]
        if v < 0 or walk[v] < start:      #@ known
            continue
        return False                      #@ circle
    return True                           #@ end
`,
        js: `
function oneAnswersAll(passesTo) {
  const n = passesTo.length;
  if (passesTo.filter((p) => p < 0).length !== 1) return false;   //@ one
  const walk = Array(n).fill(-1);
  for (let start = 0; start < n; start++) {
    let v = start;
    while (v >= 0 && walk[v] < 0) {
      walk[v] = start;                              //@ mark
      v = passesTo[v];
    }
    if (v < 0 || walk[v] < start) continue;         //@ known
    return false;                                   //@ circle
  }
  return true;                                      //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean oneAnswersAll(int[] passesTo) {
    int n = passesTo.length, answering = 0;
    for (int p : passesTo) if (p < 0) answering++;
    if (answering != 1) return false;               //@ one
    int[] walk = new int[n];
    Arrays.fill(walk, -1);
    for (int start = 0; start < n; start++) {
      int v = start;
      while (v >= 0 && walk[v] < 0) {
        walk[v] = start;                            //@ mark
        v = passesTo[v];
      }
      if (v < 0 || walk[v] < start) continue;       //@ known
      return false;                                 //@ circle
    }
    return true;                                    //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool oneAnswersAll(const vector<int>& passesTo) {
  int n = passesTo.size(), answering = 0;
  for (int p : passesTo) if (p < 0) answering++;
  if (answering != 1) return false;                 //@ one
  vector<int> walk(n, -1);
  for (int start = 0; start < n; start++) {
    int v = start;
    while (v >= 0 && walk[v] < 0) {
      walk[v] = start;                              //@ mark
      v = passesTo[v];
    }
    if (v < 0 || walk[v] < start) continue;         //@ known
    return false;                                   //@ circle
  }
  return true;                                      //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Only counts who answers',
      js: `
function oneAnswersAll(passesTo) {
  return passesTo.filter((p) => p < 0).length === 1;
}
`,
    },
    {
      name: 'Only looks for circles',
      js: `
function oneAnswersAll(passesTo) {
  const n = passesTo.length, walk = Array(n).fill(-1);
  for (let start = 0; start < n; start++) {
    let v = start;
    while (v >= 0 && walk[v] < 0) { walk[v] = start; v = passesTo[v]; }
    if (v >= 0 && walk[v] === start) return false;
  }
  return true;
}
`,
    },
    {
      name: 'Follows only the question of person 0',
      js: `
function oneAnswersAll(passesTo) {
  if (passesTo.filter((p) => p < 0).length !== 1) return false;
  let v = 0, passes = 0;
  while (passesTo[v] >= 0) {
    v = passesTo[v];
    if (++passes === passesTo.length) return false;
  }
  return true;
}
`,
    },
    {
      name: 'Takes every second visit for a circle',
      js: `
function oneAnswersAll(passesTo) {
  if (passesTo.filter((p) => p < 0).length !== 1) return false;
  const seen = passesTo.map(() => false);
  for (let start = 0; start < passesTo.length; start++) {
    if (seen[start]) continue;
    for (let v = start; v >= 0; v = passesTo[v]) {
      if (seen[v] && passesTo[v] >= 0) return false;
      seen[v] = true;
    }
  }
  return true;
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting only the roots', text: 'One person who answers is needed, but some people can still pass their questions round among themselves. Then they are not connected with the others at all.', wrong: 'Only counts who answers', shows: { passesTo: [-1, 2, 1] } },
    { title: 'Checking only for circles', text: 'Without a circle every question ends somewhere, but not always at the same person. Two people with -1 make two trees.', wrong: 'Only looks for circles', shows: { passesTo: [-1, -1] } },
    { title: 'Beginning at one place only', text: 'From person 0 you see only one way. A circle can lie where this way never comes. Begin at everybody, or go backwards and count.', wrong: 'Follows only the question of person 0', shows: { passesTo: [-1, 2, 3, 1] } },
    { title: 'One mark for all walks', text: 'Two walks may come together, that is normal in a tree. Only a mark of the same walk means a circle. So note the number of the walk, not just “was here”.', wrong: 'Takes every second visit for a circle', shows: { passesTo: [1, 2, -1, 1] } },
  ],
  questions: [
    { q: 'What makes a parent list a tree?', a: 'Exactly one node has no parent, and from every node the way over the parents ends there. This also means that all nodes hang together and that there are no circles.' },
    { q: 'Why is n − 1 the longest possible way?', a: 'Without a circle nobody gets the question twice. With n people it can therefore change hands at most n − 1 times. One time more proves that somebody had it before.' },
    { q: 'Is it enough to count the links?', a: 'No. With one -1 there are always n − 1 links, whether there is a circle or not. The number of links helps only together with a check that all hang together.' },
    { q: 'Can circles be found without any memory?', a: 'For one way, yes: send two walkers, one with single and one with double steps. If they meet, there is a circle. But for all n people together that takes O(n²) again on a long row.' },
    { q: 'Where do such lists come up?', a: 'Wherever things name their superior: folders, comments with replies, parts of a machine, people in a firm. Data from outside can be broken, and a circle in it would keep many programs running forever. So check first.' },
  ],
  related: ['size-of-every-subtree', 'is-there-a-circle-of-arrows', 'k-th-node-above', 'does-the-list-run-in-a-circle'],
}
