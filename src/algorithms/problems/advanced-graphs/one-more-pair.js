const upTo = (k) => Array.from({ length: k }, (_, i) => i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const V = (p) => `v${p}`
const D = (d) => `d${d}`
const pairsOf = (dogOf) => dogOf.flatMap((d, p) => (d >= 0 ? [[p, d]] : []))
const stateOf = (people, dogs, plan) => {
  const dogOf = Array(people).fill(-1), walker = Array(dogs).fill(-1)
  for (const [p, d] of plan) { dogOf[p] = d; walker[d] = p }
  return { dogOf, walker }
}
// Volunteers in the upper row, dogs in the lower one
const shelter = (people, dogs, fits) => {
  const wide = Math.max(people, dogs, 2) - 1
  return {
    draw: ({ green = [], amber = [], now = [], free = [], asked = [], good = [] }) => ({
      nodes: [...upTo(people).map(V), ...upTo(dogs).map(D)], edges: fits.map(([p, d]) => [p, people + d]),
      pos: [...upTo(people).map((p) => [p * 4 / wide, 0]), ...upTo(dogs).map((d) => [d * 4 / wide, 1.7])],
      tone: { now: now.map((x) => (x[0] === 'v' ? Number(x.slice(1)) : people + Number(x.slice(1)))), bad: free, pair: asked.map((d) => people + d), good: good.flatMap(([p, d]) => [p, people + d]) },
      paths: { good: green.map(([p, d]) => [p, people + d]), now: amber.map(([p, d]) => [p, people + d]) },
    }),
  }
}
const VIEW = { type: 'graph', label: 'v: volunteers, d: dogs, green: the plan' }
const less = (pairs, gone) => pairs.filter(([p, d]) => !gone.some((q) => q[0] === p && q[1] === d))

export default {
  rank: 17017,
  title: 'One more dog goes for a walk',
  known: ['augmenting path in a bipartite matching'],
  also: ['increase a matching by one', 'alternating path', 'one step of Kuhn’s algorithm'],
  level: 'medium',
  sections: ['graph-search'],
  parts: { 'advanced-graphs': 'matching', 'graph-search': 'bfs-and-dfs' },
  tags: ['matching', 'breadth-first search', 'graph'],
  topics: ['graphs', 'graph-traversal'],
  about: 'The plan for walking the dogs is made, and somebody is still without a dog. Can one more pair go if others change partners?',

  task: [
    'In an animal shelter volunteers walk the dogs. There are `people` volunteers and `dogs` dogs, both numbered from 0. An entry `[p, d]` in `fits` says that volunteer `p` and dog `d` get along.',
    'The plan for today is `plan`, also a list of pairs `[p, d]` that get along. Each volunteer takes at most one dog, and each dog goes with at most one volunteer.',
    'Return a plan with exactly **one pair more**. The others may change partners for it. If several plans are right, any of them will do, in any order. If there is no such plan, return an empty list.',
  ],
  call: {
    name: 'oneMorePair',
    takes: {
      people: { type: 'int', label: 'Volunteers', min: 1, max: 100000, most: 6 },
      dogs: { type: 'int', label: 'Dogs', min: 1, max: 100000, most: 6 },
      fits: { type: 'int[][]', label: 'Who gets along (volunteer, dog)', min: 0, max: 99999, least: 0, upTo: 200000, most: 12 },
      plan: { type: 'int[][]', label: 'Plan (volunteer, dog)', min: 0, max: 99999, least: 0, upTo: 100000, most: 6 },
    },
    gives: 'int[][]',
    valid({ people, dogs, fits, plan }) {
      for (const [name, pairs] of [['Who gets along', fits], ['Plan', plan]]) {
        if (pairs.some((x) => x.length !== 2)) return `${name}: each pair needs a volunteer and a dog, such as [0, 3].`
        const out = pairs.find(([p, d]) => p >= people || d >= dogs)
        if (out) return `${name}: [${out.join(', ')}] is outside. The last volunteer is ${people - 1}, the last dog is ${dogs - 1}.`
      }
      const known = new Set(fits.map(([p, d]) => p * dogs + d))
      const odd = plan.find(([p, d]) => !known.has(p * dogs + d))
      if (odd) return `Plan: volunteer ${odd[0]} and dog ${odd[1]} do not get along.`
      if (new Set(plan.map((x) => x[0])).size < plan.length || new Set(plan.map((x) => x[1])).size < plan.length) return 'Plan: each volunteer and each dog may be in one pair only.'
    },
  },
  same(got, want, { people, dogs, fits }) {
    if (!Array.isArray(got) || got.length !== want.length) return false
    const known = new Set(fits.map(([p, d]) => p * dogs + d)), one = new Set(), other = new Set()
    for (const x of got) {
      if (!Array.isArray(x) || x.length !== 2 || !x.every(Number.isInteger) || x[0] < 0 || x[0] >= people || x[1] < 0 || x[1] >= dogs || !known.has(x[0] * dogs + x[1])) return false
      one.add(x[0])
      other.add(x[1])
    }
    return one.size === got.length && other.size === got.length
  },
  examples: [
    { in: { people: 6, dogs: 5, fits: [[1, 0], [3, 1], [0, 0], [4, 3], [2, 1], [5, 4], [3, 2], [1, 1], [5, 3], [2, 0], [4, 2]], plan: [[4, 2], [1, 0], [5, 3], [2, 1]] }, out: [[1, 0], [2, 1], [3, 2], [4, 3], [5, 4]], why: 'Volunteer 5 takes dog 4, which was left over. So dog 3 is free for volunteer 4, and dog 2 for volunteer 3, who had none.' },
    { in: { people: 2, dogs: 3, fits: [[1, 2], [0, 0], [1, 0]], plan: [] }, out: [[0, 0]], why: 'Nothing is planned yet, so any of the three pairs is right. Two pairs would be one too many.' },
    { in: { people: 3, dogs: 2, fits: [[0, 1], [1, 1], [2, 1]], plan: [[1, 1]] }, out: [], why: 'All three only get along with dog 1, and it can go out with one of them.' },
  ],
  limits: [
    { is: 'up to 100,000 volunteers and 100,000 dogs', so: 'If 50,000 of them are without a dog and each is looked at alone, every one of them may search half the shelter.' },
    { is: 'up to 200,000 pairs that get along', so: 'To look at each of them once is quick. That is the aim.' },
  ],
  hints: [
    'Somebody without a dog gets along with a dog that is in the plan already. Under which condition could its volunteer give it up?',
    'He needs another dog, and if that one is taken as well, the same question comes up again. When does such a chain end well?',
    'If a dog has been asked for once and it led to nothing, it leads to nothing for the next one as well. So who should begin the search?',
  ],
  asks: {
    views: { pairs: VIEW },
    *steps({ people, dogs, fits, plan }) {
      const { draw } = shelter(people, dogs, fits), next = [[1, 0], [2, 1], [3, 2], [4, 3], [5, 4]]
      yield { say: 'Lines show who gets along, and the green ones are the plan. v0 and v3 have no dog, and nobody walks d4.', pairs: draw({ green: plan, free: [0, 3], now: ['d4'] }) }
      yield { say: 'v0 and v3 do not get along with d4. So no pair can be added just like that.', pairs: draw({ green: plan, free: [0, 3], amber: [[0, 0], [3, 1], [3, 2]] }) }
      yield { say: 'But v5 can take d4. Then d3 is free for v4, and d2 for v3.', pairs: draw({ green: less(plan, [[4, 2], [5, 3]]), amber: [[5, 4], [4, 3], [3, 2]] }) }
      yield { say: 'Now there are five pairs, one more than before. v0 stays without a dog, and that is fine.', pairs: draw({ green: next, good: next }) }
    },
  },
  hidden: [
    { name: 'One volunteer, one dog', in: { people: 1, dogs: 1, fits: [[0, 0]], plan: [] }, breaks: 'Code that takes at least one pair in the plan for granted.' },
    { name: 'Nobody gets along', in: { people: 2, dogs: 3, fits: [], plan: [] }, breaks: 'Giving any dog to any volunteer. Only pairs from `fits` may go out.' },
    { name: 'One has to change', in: { people: 3, dogs: 4, fits: [[1, 0], [0, 3], [1, 3]], plan: [[1, 3]] }, breaks: 'Only adding a pair. Dog 3 is taken, but its volunteer also gets along with dog 0.', catches: ['Only adds a pair of two that are free', 'Forgets to take the old pairs away'] },
    { name: 'Two have to change', in: { people: 4, dogs: 3, fits: [[2, 0], [1, 0], [2, 2], [0, 1], [1, 1]], plan: [[2, 0], [1, 1]] }, breaks: 'Stopping after one change. Dog 1 moves on to volunteer 0, dog 0 to volunteer 1, and only then is dog 2 taken.', catches: ['Lets only one volunteer change'] },
    { name: 'The first one cannot be helped', in: { people: 4, dogs: 3, fits: [[0, 1], [2, 1], [3, 2], [1, 2], [1, 0]], plan: [[2, 1], [1, 2]] }, breaks: 'Trying only the first volunteer without a dog. Nothing can be done for 0, but 3 can get dog 2.', catches: ['Tries only the first one without a dog'] },
    { name: 'The last one of many', in: { people: 5, dogs: 2, fits: [[4, 1]], plan: [] }, breaks: 'Trying only the first volunteer without a dog. Four of them get along with no dog at all.', catches: ['Tries only the first one without a dog'] },
    { name: 'Three more would be possible', in: { people: 4, dogs: 4, fits: [[2, 2], [0, 3], [1, 1], [3, 0], [0, 1]], plan: [[1, 1]] }, breaks: 'Adding pairs as long as it works. Exactly one more is asked for, so the plan has two pairs.', catches: ['Adds every pair that still fits'] },
    { name: 'More volunteers than dogs', in: { people: 4, dogs: 2, fits: [[0, 0], [1, 0], [1, 1], [2, 1], [3, 0], [3, 1]], plan: [[3, 1], [1, 0]] }, breaks: 'Returning the old plan. Both dogs are out already, so the answer is an empty list.', catches: ['Returns the old plan when nothing fits'] },
    { name: 'Everybody has a dog already', size: 100000, make: (r, n) => allOut(r, n), want: () => [], breaks: 'Searching although nobody is left. All 100,000 volunteers are in the plan.', catches: ['Returns the old plan when nothing fits'] },
    { name: 'Half of them want the same dog', size: 100000, make: (r, n) => crowdBefore(n), want: () => [], breaks: 'Beginning a new search for each of the 50,000. All of them go the same way through 50,000 dogs and come back with nothing.', catches: ['each-one-alone'] },
    { name: 'A chain through the whole shelter', size: 100000, make: (r, n) => chain(r, n), want: ({ fits, plan, dogs }) => { const old = new Set(plan.map(([p, d]) => p * dogs + d)); return fits.filter(([p, d]) => !old.has(p * dogs + d)) }, breaks: 'A function that calls itself for each volunteer on the chain. There are 100,000 of them, and all have to change.', catches: ['Lets only one volunteer change'] },
    { name: 'Largest size, by chance', size: 100000, make: (r, n) => shelterOf(r, n, n, 2 * n, 0.9), breaks: 'Adding all pairs that still fit. There are thousands of them, and one is asked for.', catches: ['Adds every pair that still fits'] },
  ],
  random(r, n) {
    const people = n ?? r.int(1, 6), dogs = n ?? r.int(1, 6)
    return shelterOf(r, people, dogs, n ? 2 * n : r.int(1, Math.min(10, people * dogs)), n ? 1 : r.pick([0.4, 0.8, 1]))
  },
  worst: (n) => crowdBefore(n),

  approaches: [
    {
      id: 'each-one-alone',
      name: 'Search anew for each free volunteer',
      time: 'O(n · m)', space: 'O(n + m)',
      cost: 'One search may look at all m pairs that get along, and up to n volunteers begin one. With 50,000 of them in front of a chain of 50,000 dogs, that is 5 billion looks for nothing.',
      idea: [
        'Begin with a volunteer who has no dog, and let him ask for every dog he gets along with. If a dog has a walker, this one would have to give it up, so he is the next who asks.',
        'Remember who asked for each dog. If somebody asks for a dog without a walker, go back from there: everybody takes the dog he asked for. If the search ends without such a dog, begin anew with the next one who has none.',
      ],
      right: 'A search finds all dogs that can be reached by changes that begin with this volunteer. If there is a plan with one more pair, lay it over the old one: at least one chain then begins with a volunteer without a dog and ends with a dog without a walker, and the search from this volunteer finds such a chain.',
      use: 'When there is only one volunteer without a dog, as the two ways are the same then.',
      views: { pairs: { type: 'graph', label: 'blue: asked for, amber: by whom' } },
      *steps({ people, dogs, fits, plan }) { return yield* walk(people, dogs, fits, plan, false) },
      code: {
        python: `
def one_more_pair(people, dogs, fits, plan):
    near = [[] for _ in range(people)]
    for p, d in fits:
        near[p].append(d)
    dog_of, walker = [-1] * people, [-1] * dogs
    for p, d in plan:
        dog_of[p], walker[d] = d, p

    def search(start):
        asked_by = [-1] * dogs
        queue = [start]                           #@ start
        for p in queue:
            for d in near[p]:
                if asked_by[d] >= 0:
                    continue
                asked_by[d] = p                   #@ ask
                if walker[d] < 0:
                    while d >= 0:                 #@ swap
                        p = asked_by[d]
                        dog_of[p], d = d, dog_of[p]   #@ swap
                    return True
                queue.append(walker[d])
        return False

    for start in range(people):
        if dog_of[start] < 0 and search(start):
            return [[p, d] for p, d in enumerate(dog_of) if d >= 0]   #@ end
    return []                                     #@ none
`,
        js: `
function oneMorePair(people, dogs, fits, plan) {
  const near = Array.from({ length: people }, () => []);
  for (const [p, d] of fits) near[p].push(d);
  const dogOf = Array(people).fill(-1), walker = Array(dogs).fill(-1);
  for (const [p, d] of plan) {
    dogOf[p] = d;
    walker[d] = p;
  }

  function search(start) {
    const askedBy = new Int32Array(dogs).fill(-1);
    const queue = [start];                        //@ start
    for (const p of queue) {
      for (const d of near[p]) {
        if (askedBy[d] >= 0) continue;
        askedBy[d] = p;                           //@ ask
        if (walker[d] < 0) {
          for (let dog = d; dog >= 0;) {          //@ swap
            const taker = askedBy[dog];
            [dogOf[taker], dog] = [dog, dogOf[taker]];   //@ swap
          }
          return true;
        }
        queue.push(walker[d]);
      }
    }
    return false;
  }

  for (let p = 0; p < people; p++) {
    if (dogOf[p] < 0 && search(p)) {
      return dogOf.map((d, who) => [who, d]).filter(([, d]) => d >= 0);   //@ end
    }
  }
  return [];                                      //@ none
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<Integer>> near;
  static int[] dogOf, walker;

  static boolean search(int start) {
    int[] askedBy = new int[walker.length];
    Arrays.fill(askedBy, -1);
    Deque<Integer> queue = new ArrayDeque<>(List.of(start));   //@ start
    while (!queue.isEmpty()) {
      int p = queue.poll();
      for (int d : near.get(p)) {
        if (askedBy[d] >= 0) continue;
        askedBy[d] = p;                           //@ ask
        if (walker[d] < 0) {
          for (int dog = d; dog >= 0;) {          //@ swap
            int taker = askedBy[dog], old = dogOf[taker];
            dogOf[taker] = dog;                   //@ swap
            dog = old;                            //@ swap
          }
          return true;
        }
        queue.add(walker[d]);
      }
    }
    return false;
  }

  static int[][] oneMorePair(int people, int dogs, int[][] fits, int[][] plan) {
    near = new ArrayList<>();
    for (int p = 0; p < people; p++) near.add(new ArrayList<>());
    for (int[] pair : fits) near.get(pair[0]).add(pair[1]);
    dogOf = new int[people];
    walker = new int[dogs];
    Arrays.fill(dogOf, -1);
    Arrays.fill(walker, -1);
    for (int[] pair : plan) {
      dogOf[pair[0]] = pair[1];
      walker[pair[1]] = pair[0];
    }
    for (int start = 0; start < people; start++) {
      if (dogOf[start] >= 0 || !search(start)) continue;
      List<int[]> pairs = new ArrayList<>();
      for (int p = 0; p < people; p++) {
        if (dogOf[p] >= 0) pairs.add(new int[] {p, dogOf[p]});
      }
      return pairs.toArray(new int[0][]);         //@ end
    }
    return new int[0][];                          //@ none
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

vector<vector<int>> near;
vector<int> dogOf, walker;

bool search(int start) {
  vector<int> askedBy(walker.size(), -1);
  vector<int> line = {start};                     //@ start
  for (size_t i = 0; i < line.size(); i++) {
    int p = line[i];
    for (int d : near[p]) {
      if (askedBy[d] >= 0) continue;
      askedBy[d] = p;                             //@ ask
      if (walker[d] < 0) {
        for (int dog = d; dog >= 0;) {            //@ swap
          swap(dogOf[askedBy[dog]], dog);         //@ swap
        }
        return true;
      }
      line.push_back(walker[d]);
    }
  }
  return false;
}

vector<vector<int>> oneMorePair(int people, int dogs, const vector<vector<int>>& fits,
                                const vector<vector<int>>& plan) {
  near.assign(people, {});
  for (const auto& pair : fits) near[pair[0]].push_back(pair[1]);
  dogOf.assign(people, -1);
  walker.assign(dogs, -1);
  for (const auto& pair : plan) {
    dogOf[pair[0]] = pair[1];
    walker[pair[1]] = pair[0];
  }
  for (int start = 0; start < people; start++) {
    if (dogOf[start] >= 0 || !search(start)) continue;
    vector<vector<int>> pairs;
    for (int p = 0; p < people; p++) if (dogOf[p] >= 0) pairs.push_back({p, dogOf[p]});
    return pairs;                                 //@ end
  }
  return {};                                      //@ none
}
`,
      },
    },
    {
      id: 'all-together',
      name: 'One search from all free volunteers',
      time: 'O(n + m)', space: 'O(n + m)',
      cost: 'Each dog is asked for once, and each volunteer comes into the queue once. So every pair that gets along is looked at once: 200,000 looks at most.',
      idea: [
        'Put **all** volunteers without a dog into the queue at the beginning. Then go on as before: who is taken from it asks for his dogs, and the walkers of these dogs come into the queue behind him.',
        'A dog that was asked for is never asked for again, no matter by whom. What can be reached from it has been looked at or stands in the queue.',
        'When somebody asks for a dog without a walker, go back along those who asked. This chain ends with a volunteer who had no dog, and then there is one pair more.',
      ],
      right: [
        'The search reaches every dog to which some chain leads from any volunteer without a dog. If one of them has no walker, it finds one, and if none has, no such chain exists, and then no plan has more pairs.',
        'Going back never mixes up two chains, as every dog has only one who asked for it first. On the chain everybody gives one dog up and gets the next one, and only the first had none. So nobody has two dogs, and there is exactly one pair more.',
      ],
      use: 'As one step of the search for the largest plan, and whenever a plan that stands should be changed only as far as needed.',
      views: { pairs: { type: 'graph', label: 'blue: asked for, amber: by whom' }, queue: { type: 'queue', label: 'who will ask' } },
      *steps({ people, dogs, fits, plan }) { return yield* walk(people, dogs, fits, plan, true) },
      code: {
        python: `
def one_more_pair(people, dogs, fits, plan):
    near = [[] for _ in range(people)]
    for p, d in fits:
        near[p].append(d)
    dog_of, walker = [-1] * people, [-1] * dogs
    for p, d in plan:
        dog_of[p], walker[d] = d, p

    asked_by = [-1] * dogs
    queue = [p for p in range(people) if dog_of[p] < 0]   #@ start
    for p in queue:                               #@ take
        for d in near[p]:
            if asked_by[d] >= 0:
                continue
            asked_by[d] = p                       #@ ask
            if walker[d] >= 0:
                queue.append(walker[d])
                continue
            while d >= 0:                         #@ swap
                p = asked_by[d]
                dog_of[p], d = d, dog_of[p]       #@ swap
            return [[p, d] for p, d in enumerate(dog_of) if d >= 0]   #@ end
    return []                                     #@ none
`,
        js: `
function oneMorePair(people, dogs, fits, plan) {
  const near = Array.from({ length: people }, () => []);
  for (const [p, d] of fits) near[p].push(d);
  const dogOf = Array(people).fill(-1), walker = Array(dogs).fill(-1);
  for (const [p, d] of plan) {
    dogOf[p] = d;
    walker[d] = p;
  }

  const askedBy = Array(dogs).fill(-1), queue = [];
  for (let p = 0; p < people; p++) if (dogOf[p] < 0) queue.push(p);   //@ start
  for (const p of queue) {                        //@ take
    for (const d of near[p]) {
      if (askedBy[d] >= 0) continue;
      askedBy[d] = p;                             //@ ask
      if (walker[d] >= 0) {
        queue.push(walker[d]);
        continue;
      }
      for (let dog = d; dog >= 0;) {              //@ swap
        const taker = askedBy[dog];
        [dogOf[taker], dog] = [dog, dogOf[taker]];   //@ swap
      }
      return dogOf.map((d, who) => [who, d]).filter(([, d]) => d >= 0);   //@ end
    }
  }
  return [];                                      //@ none
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] oneMorePair(int people, int dogs, int[][] fits, int[][] plan) {
    List<List<Integer>> near = new ArrayList<>();
    for (int p = 0; p < people; p++) near.add(new ArrayList<>());
    for (int[] pair : fits) near.get(pair[0]).add(pair[1]);
    int[] dogOf = new int[people], walker = new int[dogs], askedBy = new int[dogs];
    Arrays.fill(dogOf, -1);
    Arrays.fill(walker, -1);
    Arrays.fill(askedBy, -1);
    for (int[] pair : plan) {
      dogOf[pair[0]] = pair[1];
      walker[pair[1]] = pair[0];
    }

    Deque<Integer> queue = new ArrayDeque<>();
    for (int p = 0; p < people; p++) if (dogOf[p] < 0) queue.add(p);   //@ start
    while (!queue.isEmpty()) {
      int p = queue.poll();                       //@ take
      for (int d : near.get(p)) {
        if (askedBy[d] >= 0) continue;
        askedBy[d] = p;                           //@ ask
        if (walker[d] >= 0) {
          queue.add(walker[d]);
          continue;
        }
        for (int dog = d; dog >= 0;) {            //@ swap
          int taker = askedBy[dog], old = dogOf[taker];
          dogOf[taker] = dog;                     //@ swap
          dog = old;                              //@ swap
        }
        return pairsOf(dogOf);                    //@ end
      }
    }
    return new int[0][];                          //@ none
  }

  static int[][] pairsOf(int[] dogOf) {
    List<int[]> pairs = new ArrayList<>();
    for (int p = 0; p < dogOf.length; p++) {
      if (dogOf[p] >= 0) pairs.add(new int[] {p, dogOf[p]});
    }
    return pairs.toArray(new int[0][]);
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

vector<vector<int>> oneMorePair(int people, int dogs, const vector<vector<int>>& fits,
                                const vector<vector<int>>& plan) {
  vector<vector<int>> near(people);
  for (const auto& pair : fits) near[pair[0]].push_back(pair[1]);
  vector<int> dogOf(people, -1), walker(dogs, -1), askedBy(dogs, -1), line;
  for (const auto& pair : plan) {
    dogOf[pair[0]] = pair[1];
    walker[pair[1]] = pair[0];
  }

  for (int p = 0; p < people; p++) if (dogOf[p] < 0) line.push_back(p);   //@ start
  for (size_t i = 0; i < line.size(); i++) {
    int p = line[i];                              //@ take
    for (int d : near[p]) {
      if (askedBy[d] >= 0) continue;
      askedBy[d] = p;                             //@ ask
      if (walker[d] >= 0) {
        line.push_back(walker[d]);
        continue;
      }
      for (int dog = d; dog >= 0;) {              //@ swap
        swap(dogOf[askedBy[dog]], dog);           //@ swap
      }
      vector<vector<int>> pairs;
      for (int w = 0; w < people; w++) if (dogOf[w] >= 0) pairs.push_back({w, dogOf[w]});
      return pairs;                               //@ end
    }
  }
  return {};                                      //@ none
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Only adds a pair of two that are free', js: planWith({ body: `
  const free = fits.find(([p, d]) => dogOf[p] < 0 && walker[d] < 0);
  return free ? [...plan, free] : [];` }) },
    { name: 'Lets only one volunteer change', js: planWith({ body: `
  const free = fits.find(([p, d]) => dogOf[p] < 0 && walker[d] < 0);
  if (free) return [...plan, free];
  for (const [p, d] of fits) {
    if (dogOf[p] >= 0) continue;
    const other = walker[d], dog = near[other].find((x) => walker[x] < 0);
    if (dog === undefined) continue;
    dogOf[other] = dog;
    dogOf[p] = d;
    return result();
  }
  return [];` }) },
    { name: 'Tries only the first one without a dog', js: planWith({ queue: '[dogOf.indexOf(-1)].filter((p) => p >= 0)' }) },
    { name: 'Forgets to take the old pairs away', js: planWith({ found: `
      const more = [...plan];
      for (let dog = d; dog >= 0; dog = dogOf[askedBy[dog]]) more.push([askedBy[dog], dog]);
      return more;` }) },
    { name: 'Adds every pair that still fits', js: planWith({ first: `
  const more = [...plan];
  for (const [p, d] of fits) {
    if (dogOf[p] >= 0 || walker[d] >= 0) continue;
    dogOf[p] = d;
    walker[d] = p;
    more.push([p, d]);
  }
  if (more.length > plan.length) return more;` }) },
    { name: 'Returns the old plan when nothing fits', js: planWith({ none: 'plan' }) },
  ],
  mistakes: [
    { title: 'Adding only what is free on both sides', text: 'If a volunteer without a dog gets along with a dog without a walker, that is the shortest chain. But often both are left over just because others took the dogs in between. So do not stop at the first dog that is taken.', wrong: 'Only adds a pair of two that are free', shows: { people: 2, dogs: 2, fits: [[1, 1], [0, 1], [1, 0]], plan: [[1, 1]] } },
    { title: 'Writing down new pairs and keeping the old ones', text: 'Whoever takes a new dog on the chain gives up the old one. If you only add the new pairs, some volunteers have two dogs. Keep one entry for each volunteer, and overwriting does the rest.', wrong: 'Forgets to take the old pairs away', shows: { people: 2, dogs: 3, fits: [[0, 2], [0, 1], [1, 2]], plan: [[0, 2]] } },
    { title: 'Giving up after the first volunteer', text: 'One of those without a dog may be stuck, and another one not. Only when **none** of them comes to a free dog is there no better plan. That is why all stand in the queue from the beginning.', wrong: 'Tries only the first one without a dog', shows: { people: 2, dogs: 1, fits: [[1, 0]], plan: [] } },
  ],
  questions: [
    { q: 'Can somebody who had a dog lose it?', a: 'No. Everybody on the chain gives up one dog and gets another one. The volunteers who had a dog before have one afterwards too, and so do the dogs that were out. That is why the plan grows by exactly one pair.' },
    { q: 'How do you get to the largest plan?', a: 'Repeat this until it returns nothing. Each time costs one look at all pairs. It becomes faster if each walk looks for many chains at once that share nobody, as then about √n walks are enough.' },
    { q: 'Could the search also begin with the dogs?', a: 'Yes, with those that have no walker. Then they ask for volunteers, and the chain ends with one who has no dog. It is the same chain, walked from the other end. Choose the side on which fewer are left over.' },
    { q: 'Is the chain as short as possible?', a: 'Yes. The queue takes volunteers in the order of their distance, so the first free dog that is found has a shortest chain. As few as possible have to change their dog. A walk in depth would find some chain, but maybe a long one.' },
  ],
  related: ['most-pairs-between-two-sides', 'is-there-room-for-more', 'pairs-when-there-are-no-two-sides', 'stable-pairs'],
}

/** Both searches for the pictures: from all free volunteers at once, or from one after the other. */
function* walk(people, dogs, fits, plan, together) {
  const { draw } = shelter(people, dogs, fits), { dogOf, walker } = stateOf(people, dogs, plan), near = upTo(people).map((p) => fits.filter((x) => x[0] === p).map((x) => x[1]))
  const free = upTo(people).filter((p) => dogOf[p] < 0), rounds = together ? [free] : free.map((p) => [p])
  const show = (x, queue) => ({ pairs: draw({ green: plan, ...x }), ...(together ? { queue: { cells: queue.map(V) } } : {}) })
  if (!free.length || together) yield { at: 'start', say: free.length ? `${list(free.map(V))} ${free.length > 1 ? 'have' : 'has'} no dog. ${free.length > 1 ? 'The search begins with all of them.' : 'The search begins there.'}` : 'Every volunteer has a dog already.', vars: {}, ...show({ free }, free) }
  for (const first of rounds) {
    const queue = [...first], by = Array(dogs).fill(-1)
    for (let i = 0; i < queue.length; i++) {
      const p = queue[i], got = []
      let end = -1
      for (const d of near[p]) { if (by[d] >= 0) continue; by[d] = p; got.push(d); if (walker[d] < 0) { end = d; break } queue.push(walker[d]) }
      const asked = upTo(dogs).filter((d) => by[d] >= 0), tree = asked.map((d) => [by[d], d])
      const lead = !together && i === 0, asks = `${V(p)}${lead ? ' has no dog and' : ''} asks for`
      const taken = got.filter((d) => d !== end)
      const say = end >= 0 ? `${asks} ${D(end)}, and nobody walks it. Here the chain ends.` : got.length ? `${asks} ${list(taken.map((d) => `${D(d)} (goes with ${V(walker[d])})`))}.` : `${near[p].filter((d) => d !== dogOf[p]).length ? `All other dogs of ${V(p)} have been asked for already` : `${V(p)} gets along with no ${dogOf[p] < 0 ? 'dog' : 'other dog'}`}.`
      yield { at: [lead ? 'start' : together ? 'take' : 'ask', 'ask'].filter((m, k, all) => (got.length || k === 0) && all.indexOf(m) === k), say, vars: {}, ...show({ free: first.filter((q) => q !== p), now: [V(p)], asked, amber: less(tree, plan) }, queue.slice(i + 1)) }
      if (end < 0) continue
      const gives = [], takes = []
      for (let d = end; d >= 0;) { const t = by[d], old = dogOf[t]; takes.push([t, d]); if (old >= 0) gives.push([t, old]); dogOf[t] = d; d = old }
      yield { at: 'swap', say: `Back along those who asked: ${list(takes.map(([t, d]) => `${V(t)} takes ${D(d)}`))}.`, vars: {}, ...show({ green: less(plan, gives), amber: takes, now: takes.flatMap(([t, d]) => [V(t), D(d)]) }, []) }
      const all = pairsOf(dogOf)
      yield { at: 'end', say: `That makes ${all.length === 1 ? '1 pair' : `${all.length} pairs`}, one more than before.`, vars: {}, ...show({ green: all, good: all }, []) }
      return all
    }
  }
  yield { at: 'none', say: free.length ? 'No search comes to a dog without a walker. So no plan has one pair more.' : 'So there is nobody for one more pair.', vars: {}, ...show({ free }, []) }
  return []
}
/** Some pairs that get along, and a plan that takes those that still fit, each with the given chance. */
function shelterOf(r, people, dogs, count, chance) {
  const fits = [], known = new Set(), one = new Set(), other = new Set(), plan = []
  for (let k = 0; k < 4 * count && fits.length < count; k++) { const p = r.int(0, people - 1), d = r.int(0, dogs - 1); if (!known.has(p * dogs + d)) { known.add(p * dogs + d); fits.push([p, d]) } }
  for (const [p, d] of r.shuffle(fits)) if (!one.has(p) && !other.has(d) && r.chance(chance)) { one.add(p); other.add(d); plan.push([p, d]) }
  return { people, dogs, fits, plan }
}
/** Half of the volunteers have no dog and want the same one. It stands at the beginning of a chain that ends nowhere. */
function crowdBefore(n) {
  const half = n >> 1, fits = [], plan = []
  for (let i = 0; i < n - half; i++) fits.push([i, 0])
  for (let i = 0; i < half; i++) { fits.push([n - half + i, i]); plan.push([n - half + i, i]); if (i + 1 < half) fits.push([n - half + i, i + 1]) }
  return { people: n, dogs: Math.max(1, half), fits: half ? fits : [], plan }
}
/** Everybody is in the plan, and everybody gets along with one more dog. */
function allOut(r, n) {
  const order = r.shuffle(upTo(n)), plan = upTo(n).map((p) => [p, order[p]])
  return { people: n, dogs: n, fits: r.shuffle([...plan, ...(n > 1 ? upTo(n).map((p) => [p, order[(p + 1) % n]]) : [])]), plan }
}
/** One volunteer without a dog and one dog without a walker, and between them a chain on which everybody has to change. */
function chain(r, n) {
  const who = r.shuffle(upTo(n)), dog = r.shuffle(upTo(n)), plan = upTo(n - 1).map((i) => [who[i], dog[i]])
  return { people: n, dogs: n, fits: r.shuffle([...plan, ...upTo(n).map((i) => [who[i], dog[(i + n - 1) % n]])]), plan: r.shuffle(plan) }
}
// The quick way with one thing changed, for the answers that are wrong
function planWith({ queue = 'dogOf.flatMap((d, p) => (d < 0 ? [p] : []))', found = 'for (let dog = d; dog >= 0;) { const taker = askedBy[dog]; [dogOf[taker], dog] = [dog, dogOf[taker]]; }\n      return result();', none = '[]', first = '', body }) {
  return `
function oneMorePair(people, dogs, fits, plan) {
  const near = Array.from({ length: people }, () => []);
  for (const [p, d] of fits) near[p].push(d);
  const dogOf = Array(people).fill(-1), walker = Array(dogs).fill(-1);
  for (const [p, d] of plan) { dogOf[p] = d; walker[d] = p; }
  const result = () => dogOf.map((d, who) => [who, d]).filter(([, d]) => d >= 0);
  ${body ?? `${first}
  const askedBy = Array(dogs).fill(-1), queue = ${queue};
  for (const p of queue) {
    for (const d of near[p]) {
      if (askedBy[d] >= 0) continue;
      askedBy[d] = p;
      if (walker[d] >= 0) { queue.push(walker[d]); continue; }
      ${found}
    }
  }
  return ${none};`}
}
`
}
