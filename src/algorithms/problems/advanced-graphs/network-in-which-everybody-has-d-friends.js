const upTo = (k) => Array.from({ length: k }, (_, i) => i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const many = (k, one, more) => `${k} ${k === 1 ? one : more}`
const VILLAGE = { type: 'graph', label: 'houses and tubes' }
const OPEN = { type: 'graph', label: 'small numbers: openings still free' }
/** The houses stand in a circle. `left[i]`: openings still free, written beside the house. */
const village = (houses) => {
  const pos = upTo(houses).map((i) => { const turn = (2 * Math.PI * i) / houses; return [2 + 1.9 * Math.sin(turn), 1.9 - 1.9 * Math.cos(turn)].map((x) => Math.round(x * 100) / 100) })
  return (tubes, tone = {}, paths = {}, left = null) => ({ nodes: upTo(houses), edges: tubes.map(([a, b]) => [a, b]), pos, tone, paths, ...(left ? { notes: Object.fromEntries(left.flatMap((x, i) => (x ? [[i, `${x}`]] : []))) } : {}) })
}
/** Why there is no such village, or an empty text. */
const whyNot = (houses, openings) => (openings >= houses
  ? `A house has only ${many(houses - 1, 'other', 'others')}, but ${openings} openings. That does not work, return an empty list.`
  : (houses * openings) % 2 ? `${houses} · ${openings} = ${houses * openings} openings in all. Each tube closes two, so one stays open. Return an empty list.` : '')
/** Which houses hang together with house 0. */
const around0 = (houses, tubes) => {
  const seen = new Set([0])
  for (let size = 0; size < seen.size;) { size = seen.size; for (const [a, b] of tubes) { if (seen.has(a)) seen.add(b); if (seen.has(b)) seen.add(a) } }
  return upTo(houses).filter((x) => !seen.has(x))
}

export default {
  rank: 17019,
  title: 'Tubes for a hamster village',
  known: ['connected k-regular graph'],
  also: ['network in which everybody has d friends', 'circulant graph', 'regular graph on n vertices', 'handshake lemma'],
  level: 'medium',
  sections: ['graph-search'],
  parts: { 'advanced-graphs': 'build-a-network' },
  tags: ['graph', 'maths', 'remainders'],
  topics: ['graphs'],
  about: 'Each house of a hamster village has the same number of openings. Join them with tubes so that no opening is left and all hang together.',

  task: [
    'For a show a hamster village is built. It has `houses` houses, numbered from 0, and each of them has exactly `openings` openings. A tube joins an opening of one house with one of another house.',
    '- No opening may stay open.\n- Between two houses there is at most one tube.\n- From each house a hamster can get to every other one, through other houses too.',
    'Return the tubes as pairs, such as `[0, 4]`, in any order. There are often many right answers, and any one will do. If it cannot be done, return an empty list.',
  ],
  call: {
    name: 'buildTubes',
    takes: {
      houses: { type: 'int', label: 'Houses', min: 2, max: 10000, most: 8 },
      openings: { type: 'int', label: 'Openings in each house', min: 1, max: 9999, most: 9 },
    },
    gives: 'int[][]',
    valid({ houses, openings }) {
      if (houses * openings > 200000) return `That makes ${houses * openings} openings in all. At most 200000 are allowed.`
    },
  },
  same(got, want, { houses, openings }) {
    if (!Array.isArray(got)) return false
    if (!want.length) return got.length === 0
    if (2 * got.length !== houses * openings) return false
    const left = Array(houses).fill(openings), up = upTo(houses), seen = new Set()
    const top = (x) => { while (up[x] !== x) { up[x] = up[up[x]]; x = up[x] } return x }
    let parts = houses
    for (const tube of got) {
      if (!Array.isArray(tube) || tube.length !== 2) return false
      const [a, b] = tube
      for (const x of tube) if (!Number.isInteger(x) || x < 0 || x >= houses || --left[x] < 0) return false
      const key = Math.min(a, b) * houses + Math.max(a, b)
      if (a === b || seen.has(key)) return false
      seen.add(key)
      if (top(a) !== top(b)) { up[top(a)] = top(b); parts-- }
    }
    return parts === 1
  },
  examples: [
    { in: { houses: 8, openings: 3 }, out: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 0], [0, 4], [1, 5], [2, 6], [3, 7]], why: 'Each number stands in three tubes. From 0 you get along the ring to every other house.' },
    { in: { houses: 5, openings: 3 }, out: [], why: 'There are 15 openings. A tube closes two of them, so one is always left.' },
    { in: { houses: 4, openings: 1 }, out: [], why: 'With one opening each, 0 can be joined with 1, and 2 with 3. But nobody gets from 0 to 2.' },
    { in: { houses: 5, openings: 4 }, out: [[0, 1], [0, 2], [0, 3], [0, 4], [1, 2], [1, 3], [1, 4], [2, 3], [2, 4], [3, 4]], why: 'Each house has four others, so every two of them are joined. This is the only right list.' },
  ],
  limits: [
    { is: '2 to 10,000 houses', so: 'Trying and going back is not possible. You need a plan that is right from the first tube on.' },
    { is: '1 to 9,999 openings in each house, two hundred thousand in all', so: 'So there are at most a hundred thousand tubes. Writing down each of them once is fast enough.' },
  ],
  hints: [
    'Think first about when it cannot be done. Add up all openings. How many of them does a tube close?',
    'Put the houses in a circle. With two openings each, the answer is a ring. What do you do with four?',
    'With an odd number one opening is left in each house. The number of houses is even then, or it would not work at all. So everybody has a house right opposite.',
  ],
  asks: {
    views: { village: VILLAGE },
    *steps({ houses, openings }) {
      const draw = village(houses), two = upTo(4).flatMap((a) => upTo(4).filter((b) => b > a).flatMap((b) => [[a, b], [a + 4, b + 4]])), ring = upTo(houses).map((a) => [a, (a + 1) % houses]), across = upTo(houses >> 1).map((a) => [a, a + (houses >> 1)])
      yield { say: `${houses} houses with ${openings} openings each, ${houses * openings} in all. So ${(houses * openings) / 2} tubes are needed.`, village: draw([], {}, {}, Array(houses).fill(openings)) }
      yield { say: 'Here each house has three tubes, and still it is wrong: nobody gets from 0 to 4. There are two villages.', village: draw(two, { bad: [4, 5, 6, 7], now: [0, 1, 2, 3] }) }
      yield { say: 'This one is right. All openings are used, no two tubes join the same houses, and you get everywhere.', village: draw([...ring, ...across], { good: upTo(houses) }) }
    },
  },
  hidden: [
    { name: 'Two houses', in: { houses: 2, openings: 1 }, breaks: 'Saying no to one opening at once. With two houses it works, and one tube is enough.', catches: ['Gives up at any odd number', 'Joins the opposite houses from both sides'] },
    { name: 'As many openings as houses', in: { houses: 6, openings: 6 }, breaks: 'Forgetting that a house has one neighbour fewer than there are houses.', catches: ['Lets as many openings as houses through'] },
    { name: 'Two openings, three houses', in: { houses: 3, openings: 2 }, breaks: 'Joining each house with the next two. Then every two houses are joined twice.', catches: ['Uses all openings for the next houses'] },
    { name: 'Both numbers are odd', in: { houses: 7, openings: 3 }, breaks: 'Looking for the house opposite. With seven houses there is none, and 21 openings cannot be closed by twos.', catches: ['Does not notice that both are odd'] },
    { name: 'Odd houses, even openings', in: { houses: 7, openings: 4 }, breaks: 'Giving up because one of the numbers is odd. Only both together are a problem.', catches: ['Gives up at any odd number'] },
    { name: 'Everybody with everybody', in: { houses: 6, openings: 5 }, breaks: 'Going too far round the ring and meeting the same house from both sides.', catches: ['Joins the opposite houses from both sides'] },
    { name: 'Two groups would fit', in: { houses: 6, openings: 2 }, breaks: 'Joining 0, 1 and 2 in a ring and 3, 4 and 5 in another one. All openings are used, but there are two villages.', catches: ['Builds group after group'] },
    { name: 'One opening in each of ten', in: { houses: 10, openings: 1 }, breaks: 'Joining houses in twos and being content. Nobody gets any further.', catches: ['Joins twos when there is one opening'] },
    { name: 'Many more openings than houses', in: { houses: 20, openings: 9999 }, breaks: 'Going round the ring again and again. There are only 19 other houses.' },
    { name: 'Largest size, both odd', size: 9999, make: (r, n) => ({ houses: n - 1 + (n % 2), openings: n > 20 ? 19 : 3 }), want: () => [], breaks: 'Looking for the house opposite where there is none. One of 189,981 openings is left over.', catches: ['Does not notice that both are odd'] },
    { name: 'Largest size, as many openings as houses', size: 446, make: (r, n) => ({ houses: n - (n % 2), openings: n - (n % 2) }), want: () => [], breaks: 'Comparing with “larger than” only. With as many openings as houses one is left over everywhere.', catches: ['Lets as many openings as houses through'] },
    { name: 'Largest size, twenty openings', size: 10000, make: (r, n) => ({ houses: n, openings: n > 20 ? 20 : n - 1 - (n % 2 ? 0 : 1) }), want: circle, breaks: 'Trying tube after tube. Near the end some openings are left, and the mistake lies 90,000 tubes back.', catches: ['try-tube-after-tube', 'Builds group after group'] },
    { name: 'Largest size, nineteen openings', size: 10000, make: (r, n) => ({ houses: n - (n % 2), openings: n > 20 ? 19 : 3 }), want: circle, breaks: 'Leaving out the last opening of each house. Ten thousand of them stay open then.', catches: ['try-tube-after-tube', 'Forgets the last opening of an odd number'] },
    { name: 'Largest size, one opening', size: 10000, make: (r, n) => ({ houses: n - (n % 2), openings: 1 }), want: () => [], breaks: 'Trying all ways to join the houses in twos, and never coming to an end.', catches: ['try-tube-after-tube', 'Joins twos when there is one opening'] },
    { name: 'Nearly everybody with everybody', size: 448, make: (r, n) => ({ houses: n - (n % 2), openings: n - (n % 2) - 2 }), want: circle, breaks: 'Joining somebody twice. Each house has to leave out just one other.', catches: ['try-tube-after-tube', 'Uses all openings for the next houses', 'Builds group after group'] },
  ],
  random(r, n) {
    const houses = n ?? r.int(2, 8)
    return { houses, openings: r.int(1, Math.min(houses, Math.floor(200000 / houses))) }
  },
  worst: (n) => ({ houses: n, openings: 20 }),

  approaches: [
    {
      id: 'try-tube-after-tube',
      name: 'Lay tube after tube and go back when it gets stuck',
      time: 'O(2^(n²))', space: 'O(n · d)',
      growth: false,
      cost: 'n is the number of houses and d that of openings. Each of the n²/2 possible tubes is laid or not. Eight houses with five openings take a thousand tries, 14 with four already 24 million.',
      idea: [
        'If there are as many openings as houses, or an odd number in all, it cannot be done.',
        'Otherwise take the first house with a free opening and lay a tube to the next house behind it that has one too. Go on like that.',
        'If nobody behind has a free opening, the last tube was a mistake. Take it back and try the house after that one. Do the same if all openings are used, but the village falls into several parts. If all tubes are taken back and nothing is left to try, there is no such village.',
      ],
      right: 'The first house with a free opening needs a tube in any case, and all houses before it are full. So its partner has to be behind it. The search tries all of them in order, so it misses no village.',
      use: 'To check a rule on small villages, or if some tubes are forbidden and no simple rule fits.',
      views: { village: OPEN },
      *steps({ houses, openings }) {
        const draw = village(houses), no = whyNot(houses, openings)
        if (no) { yield { at: 'no', say: no, vars: {}, village: draw([], { bad: upTo(houses) }) }; return [] }
        const left = Array(houses).fill(openings), tubes = []
        let a = 0, b = 1, shown = 0, silent = 0, fresh = [], gone = [], why = ''
        const nets = (ps) => list(ps.map((p) => p.join('–')))
        const laid = () => { const ps = fresh; fresh = []; return { at: 'lay', say: `House ${ps[0][0]} gets ${ps.length > 1 ? 'tubes' : 'a tube'} to ${list(ps.map((p) => p[1]))}.`, vars: {}, village: draw(tubes, { now: [ps[0][0]], pair: ps.map((p) => p[1]) }, { now: ps }, left) } }
        const back = () => { const ps = gone; gone = []; return { at: 'back', say: `${why} Take back ${nets(ps)}.`, vars: {}, village: draw([...tubes, ...ps], {}, { bad: ps }, left) } }
        for (;;) {
          while (a < houses && left[a] === 0) { a++; b = a + 1 }
          const apart = a === houses ? around0(houses, tubes) : []
          if (a === houses && !apart.length) {
            if (fresh.length && shown < 24) yield laid()
            if (silent) yield { at: 'back', say: `It goes on like that. ${many(silent, 'more tube is', 'more tubes are')} taken back until all fits.`, vars: {}, village: draw(tubes, {}, {}, left) }
            yield { at: 'whole', say: 'All openings are used, and you get from 0 to every house. Done.', vars: {}, village: draw(tubes, { good: upTo(houses) }, { good: tubes }, left) }
            return tubes
          }
          while (b < houses && left[b] === 0) b++
          if (a < houses && b < houses) {
            if (gone.length) { if (shown++ < 24) yield back(); else gone = [] }
            if (fresh.length && fresh[0][0] !== a) { if (shown++ < 24) yield laid(); else fresh = [] }
            tubes.push([a, b]); fresh.push([a, b]); left[a]--; left[b]--; b++
          } else {
            if (fresh.length) { if (shown++ < 24) yield laid(); else fresh = [] }
            if (!gone.length) why = a === houses ? `All openings are used, but nobody gets from 0 to ${list(apart)}.` : `House ${a} has ${many(left[a], 'free opening', 'free openings')}, but nobody is left for it.`
            if (!tubes.length) {
              if (gone.length && shown < 24) yield back()
              yield { at: 'none', say: `${silent ? `${many(silent, 'more tube is', 'more tubes are')} taken back. Then everything` : 'Everything'} was tried. There is no such village.`, vars: {}, village: draw([], { bad: upTo(houses) }, {}, left) }
              return []
            }
            [a, b] = tubes.pop(); gone.push([a, b]); left[a]++; left[b]++; b++
            if (shown >= 24) silent++
          }
        }
      },
      code: {
        python: `
def in_one_piece(houses, tubes):
    near = [[] for _ in range(houses)]
    for a, b in tubes:
        near[a].append(b)
        near[b].append(a)
    seen, todo = {0}, [0]
    while todo:
        for b in near[todo.pop()]:
            if b not in seen:
                seen.add(b)
                todo.append(b)
    return len(seen) == houses


def build_tubes(houses, openings):
    if openings >= houses or houses * openings % 2 == 1:
        return []                              #@ no
    left = [openings] * houses
    tubes = []
    a, b = 0, 1
    while True:
        while a < houses and left[a] == 0:
            a, b = a + 1, a + 2
        if a == houses and in_one_piece(houses, tubes):
            return tubes                       #@ whole
        while b < houses and left[b] == 0:
            b += 1
        if a < houses and b < houses:
            tubes.append([a, b])               #@ lay
            left[a] -= 1
            left[b] -= 1
        elif not tubes:
            return []                          #@ none
        else:
            a, b = tubes.pop()                 #@ back
            left[a] += 1
            left[b] += 1
        b += 1
`,
        js: `
function inOnePiece(houses, tubes) {
  const near = Array.from({ length: houses }, () => []);
  for (const [a, b] of tubes) {
    near[a].push(b);
    near[b].push(a);
  }
  const seen = new Set([0]), todo = [0];
  while (todo.length) {
    for (const b of near[todo.pop()]) {
      if (!seen.has(b)) {
        seen.add(b);
        todo.push(b);
      }
    }
  }
  return seen.size === houses;
}

function buildTubes(houses, openings) {
  if (openings >= houses || (houses * openings) % 2 === 1) return []; //@ no
  const left = Array(houses).fill(openings);
  const tubes = [];
  let a = 0, b = 1;
  while (true) {
    while (a < houses && left[a] === 0) {
      a++;
      b = a + 1;
    }
    if (a === houses && inOnePiece(houses, tubes)) return tubes; //@ whole
    while (b < houses && left[b] === 0) b++;
    if (a < houses && b < houses) {
      tubes.push([a, b]);                      //@ lay
      left[a]--;
      left[b]--;
    } else if (!tubes.length) {
      return [];                               //@ none
    } else {
      [a, b] = tubes.pop();                    //@ back
      left[a]++;
      left[b]++;
    }
    b++;
  }
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean inOnePiece(int houses, List<int[]> tubes) {
    List<List<Integer>> near = new ArrayList<>();
    for (int i = 0; i < houses; i++) near.add(new ArrayList<>());
    for (int[] t : tubes) {
      near.get(t[0]).add(t[1]);
      near.get(t[1]).add(t[0]);
    }
    boolean[] seen = new boolean[houses];
    seen[0] = true;
    List<Integer> todo = new ArrayList<>(List.of(0));
    for (int i = 0; i < todo.size(); i++) {
      for (int b : near.get(todo.get(i))) {
        if (!seen[b]) {
          seen[b] = true;
          todo.add(b);
        }
      }
    }
    return todo.size() == houses;
  }

  static int[][] buildTubes(int houses, int openings) {
    if (openings >= houses || houses * openings % 2 == 1) return new int[0][]; //@ no
    int[] left = new int[houses];
    Arrays.fill(left, openings);
    List<int[]> tubes = new ArrayList<>();
    int a = 0, b = 1;
    while (true) {
      while (a < houses && left[a] == 0) {
        a++;
        b = a + 1;
      }
      if (a == houses && inOnePiece(houses, tubes)) return tubes.toArray(new int[0][]); //@ whole
      while (b < houses && left[b] == 0) b++;
      if (a < houses && b < houses) {
        tubes.add(new int[] {a, b});           //@ lay
        left[a]--;
        left[b]--;
      } else if (tubes.isEmpty()) {
        return new int[0][];                   //@ none
      } else {
        int[] last = tubes.remove(tubes.size() - 1); //@ back
        a = last[0];
        b = last[1];
        left[a]++;
        left[b]++;
      }
      b++;
    }
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool inOnePiece(int houses, const vector<vector<int>>& tubes) {
  vector<vector<int>> near(houses);
  for (const auto& t : tubes) {
    near[t[0]].push_back(t[1]);
    near[t[1]].push_back(t[0]);
  }
  vector<bool> seen(houses, false);
  seen[0] = true;
  vector<int> todo = {0};
  for (size_t i = 0; i < todo.size(); i++) {
    for (int b : near[todo[i]]) {
      if (!seen[b]) {
        seen[b] = true;
        todo.push_back(b);
      }
    }
  }
  return (int)todo.size() == houses;
}

vector<vector<int>> buildTubes(int houses, int openings) {
  if (openings >= houses || houses * openings % 2 == 1) return {}; //@ no
  vector<int> left(houses, openings);
  vector<vector<int>> tubes;
  int a = 0, b = 1;
  while (true) {
    while (a < houses && left[a] == 0) {
      a++;
      b = a + 1;
    }
    if (a == houses && inOnePiece(houses, tubes)) return tubes; //@ whole
    while (b < houses && left[b] == 0) b++;
    if (a < houses && b < houses) {
      tubes.push_back({a, b});                 //@ lay
      left[a]--;
      left[b]--;
    } else if (tubes.empty()) {
      return {};                               //@ none
    } else {
      a = tubes.back()[0];                     //@ back
      b = tubes.back()[1];
      tubes.pop_back();
      left[a]++;
      left[b]++;
    }
    b++;
  }
}
`,
      },
    },
    {
      id: 'ring-with-longer-steps',
      name: 'A ring, longer steps, and the house opposite',
      time: 'O(n · d)', space: 'O(1)',
      growth: false,
      cost: 'n is the number of houses and d that of openings. Each tube is written down once, and there are half of n · d. For the largest input that makes a hundred thousand.',
      idea: [
        'First say no where it cannot be done: as many openings as houses or more, an odd number of openings in all, or one opening each with more than two houses.',
        'Otherwise put the houses in a circle. Join each one with the next. That is a ring, and every house has used two openings. Then join each one with the house two places on, then three, and so on. Each round uses two openings per house, so `openings // 2` rounds are needed.',
        'With an odd number one opening is left everywhere. Join each house with the one right opposite, half a circle away.',
      ],
      right: 'In a round each house gets a tube forwards and one backwards. The steps are all shorter than half a circle, so these are always two different houses, and other ones in each round. An odd number of openings is only left over when the number of houses is even, and then everybody has one house opposite that no step has reached yet. The first round is a ring through all houses, so everything hangs together. And with one opening each there is no ring, so only two houses work.',
      use: 'When all points should be alike and a simple rule is wanted: for tests, for computers joined in a ring, for a plan who checks whose work.',
      views: { village: OPEN },
      *steps({ houses, openings }) {
        const draw = village(houses), left = Array(houses).fill(openings), tubes = []
        const no = whyNot(houses, openings) || (openings === 1 && houses > 2 ? 'With one opening each, two houses are joined, and nobody else gets to them. Return an empty list.' : '')
        if (no) { yield { at: 'no', say: no, vars: { houses, openings }, village: draw([], { bad: upTo(houses) }, {}, left) }; return [] }
        const lay = (a, b) => { tubes.push([a, b]); left[a]--; left[b]-- }
        yield { at: 'check', say: `${houses} · ${openings} = ${houses * openings} is even, and there are enough houses. So it can be done.`, vars: { houses, openings }, village: draw([], {}, {}, left) }
        for (let step = 1; step <= openings >> 1; step++) {
          const before = tubes.length, far = step === 1 ? 'the next house' : `the house ${step} places on`
          lay(0, step % houses)
          yield { at: 'ring', say: `Join each house with ${far}. Begin with 0 and ${step}.`, vars: { step }, village: draw(tubes, { now: [0, step] }, { now: [tubes.at(-1)] }, left) }
          for (let a = 1; a < houses; a++) lay(a, (a + step) % houses)
          yield { at: 'ring', say: `${step === 1 ? 'Once round. Now there is a way from each house to every other one' : 'Once round'}. Each house has used two ${step === 1 ? '' : 'more '}openings.`, vars: { step }, village: draw(tubes, {}, { now: tubes.slice(before) }, left) }
        }
        if (openings % 2) {
          const before = tubes.length, half = houses / 2
          lay(0, half)
          yield { at: 'across', say: `One opening is left everywhere. Join 0 with the house opposite, ${half}.`, vars: { houses, openings }, village: draw(tubes, { now: [0, half] }, { now: [tubes.at(-1)] }, left) }
          for (let a = 1; a < half; a++) lay(a, a + half)
          if (half > 1) yield { at: 'across', say: `The same for 1${half > 2 ? ` to ${half - 1}` : ''}. The other half has got its tubes by that already.`, vars: { houses, openings }, village: draw(tubes, {}, { now: tubes.slice(before) }, left) }
        }
        yield { at: 'end', say: `No opening is left. Return the ${many(tubes.length, 'tube', 'tubes')}.`, vars: { houses, openings }, village: draw(tubes, { good: upTo(houses) }, { good: tubes }, left) }
        return tubes
      },
      code: {
        python: `
def build_tubes(houses, openings):
    too_many = openings >= houses              #@ check
    one_left = houses * openings % 2 == 1
    only_twos = openings == 1 and houses > 2
    if too_many or one_left or only_twos:
        return []                              #@ no

    tubes = []
    for step in range(1, openings // 2 + 1):
        for a in range(houses):
            tubes.append([a, (a + step) % houses])         #@ ring
    if openings % 2 == 1:
        for a in range(houses // 2):
            tubes.append([a, a + houses // 2])  #@ across
    return tubes                               #@ end
`,
        js: `
function buildTubes(houses, openings) {
  const tooMany = openings >= houses;          //@ check
  const oneLeft = (houses * openings) % 2 === 1;
  const onlyTwos = openings === 1 && houses > 2;
  if (tooMany || oneLeft || onlyTwos) return []; //@ no

  const tubes = [];
  for (let step = 1; step <= Math.floor(openings / 2); step++) {
    for (let a = 0; a < houses; a++) {
      tubes.push([a, (a + step) % houses]);    //@ ring
    }
  }
  if (openings % 2 === 1) {
    for (let a = 0; a < houses / 2; a++) {
      tubes.push([a, a + houses / 2]);         //@ across
    }
  }
  return tubes;                                //@ end
}
`,
        java: `
class Solution {
  static int[][] buildTubes(int houses, int openings) {
    boolean tooMany = openings >= houses;      //@ check
    boolean oneLeft = houses * openings % 2 == 1;
    boolean onlyTwos = openings == 1 && houses > 2;
    if (tooMany || oneLeft || onlyTwos) return new int[0][]; //@ no

    int[][] tubes = new int[houses * openings / 2][];
    int count = 0;
    for (int step = 1; step <= openings / 2; step++) {
      for (int a = 0; a < houses; a++) {
        tubes[count++] = new int[] {a, (a + step) % houses}; //@ ring
      }
    }
    if (openings % 2 == 1) {
      for (int a = 0; a < houses / 2; a++) {
        tubes[count++] = new int[] {a, a + houses / 2}; //@ across
      }
    }
    return tubes;                              //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<vector<int>> buildTubes(int houses, int openings) {
  bool tooMany = openings >= houses;           //@ check
  bool oneLeft = houses * openings % 2 == 1;
  bool onlyTwos = openings == 1 && houses > 2;
  if (tooMany || oneLeft || onlyTwos) return {}; //@ no

  vector<vector<int>> tubes;
  for (int step = 1; step <= openings / 2; step++) {
    for (int a = 0; a < houses; a++) {
      tubes.push_back({a, (a + step) % houses}); //@ ring
    }
  }
  if (openings % 2 == 1) {
    for (int a = 0; a < houses / 2; a++) {
      tubes.push_back({a, a + houses / 2});    //@ across
    }
  }
  return tubes;                                //@ end
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Forgets the last opening of an odd number', js: ringWith({ across: '0' }) },
    { name: 'Uses all openings for the next houses', js: ringWith({ rounds: 'openings', across: '0' }) },
    { name: 'Joins the opposite houses from both sides', js: ringWith({ across: 'houses' }) },
    { name: 'Does not notice that both are odd', js: ringWith({ odd: 'false' }) },
    { name: 'Joins twos when there is one opening', js: ringWith({ twos: 'false' }) },
    { name: 'Lets as many openings as houses through', js: ringWith({ many: 'openings > houses' }) },
    { name: 'Gives up at any odd number', js: ringWith({ odd: 'houses % 2 === 1 || openings % 2 === 1' }) },
    { name: 'Builds group after group', js: `
function buildTubes(houses, openings) {
  if (openings >= houses || (houses * openings) % 2 === 1) return [];
  if (openings === 1 && houses > 2) return [];
  const left = Array(houses).fill(openings), tubes = [];
  for (let a = 0; a < houses; a++) {
    for (let b = a + 1; b < houses && left[a] > 0; b++) {
      if (left[b] > 0) { tubes.push([a, b]); left[a]--; left[b]--; }
    }
  }
  return tubes;
}
` },
  ],
  mistakes: [
    { title: 'Each tube closes two openings', text: 'Whoever joins each house with the next `openings` ones forgets the tubes that come in from behind. Every house then gets twice as many. Half the number of steps is enough.', wrong: 'Uses all openings for the next houses', shows: { houses: 5, openings: 2 } },
    { title: 'The house opposite', text: 'With an odd number of openings every house needs the one opposite too. But go through half of the houses only: 0 to 4 and 4 to 0 are the same tube.', wrong: 'Joins the opposite houses from both sides', shows: { houses: 4, openings: 3 } },
    { title: 'Full, and still two villages', text: 'Always taking the next houses with a free opening makes a closed group first and then another one. Or some openings are left over at the end. A ring through all houses as the first round avoids both.', wrong: 'Builds group after group', shows: { houses: 6, openings: 2 } },
    { title: 'One opening each', text: 'The numbers look fine: ten houses with one opening make five tubes. But then there are five pairs, and nobody gets out of them. It works for two houses only.', wrong: 'Joins twos when there is one opening', shows: { houses: 4, openings: 1 } },
  ],
  questions: [
    { q: 'Why does an odd sum never work?', a: 'Count the openings by tubes: each tube closes exactly two, so the sum is twice the number of tubes. That is true for every network, also if the houses have different numbers of openings.' },
    { q: 'Is a ring like that a good village?', a: 'For short ways it is not. With 10,000 houses and 20 openings a hamster has to run through 500 tubes to get half round. If the tubes are laid by chance, a handful is enough. That is why real networks mix near and far links.' },
    { q: 'How do I add one house to a finished village?', a: 'With an even number of openings cut half as many tubes, no two of them at the same house, and lead each cut tube through the new house. All old houses keep their number, and the new one has all its openings closed.' },
    { q: 'And if each house wishes for another number of openings?', a: 'Then the sum has to be even too, but that is not enough any more. Serve the house with the most free openings first, and join it with those that have the most left.' },
  ],
  related: ['network-from-the-number-of-links', 'everybody-plays-everybody', 'line-ring-or-star', 'count-connected-groups'],
}

/** One right village for the large tests. Whether another one is right too, `same` decides. */
function circle({ houses, openings }) {
  const half = houses >> 1
  return upTo(houses).flatMap((a) => [...upTo(openings >> 1).map((i) => [a, (a + i + 1) % houses]), ...(openings % 2 && a < half ? [[a, a + half]] : [])])
}
// The good way with one thing changed, for the answers that are wrong
function ringWith({ many: full = 'openings >= houses', odd = '(houses * openings) % 2 === 1', twos = 'openings === 1 && houses > 2', rounds = 'openings >> 1', across = 'houses >> 1' }) {
  return `
function buildTubes(houses, openings) {
  if (${full} || ${odd} || ${twos}) return [];
  const tubes = [], half = houses >> 1;
  for (let step = 1; step <= ${rounds}; step++) {
    for (let a = 0; a < houses; a++) tubes.push([a, (a + step) % houses]);
  }
  if (openings % 2 === 1) for (let a = 0; a < ${across}; a++) tubes.push([a, (a + half) % houses]);
  return tubes;
}
`
}
