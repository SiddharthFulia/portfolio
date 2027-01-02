const upTo = (k) => Array.from({ length: k }, (_, i) => i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const signed = (x) => (x > 0 ? `+${x}` : x ? `−${-x}` : '0')
// The people of sample 1 and the shared purse, so that no two lines cross
const SPOTS = { '0,1;1,2;0,3;3,2;4,2;4,5': [[0, 1], [1.2, 0], [2.4, 1], [1.2, 2], [3.6, 0], [4.8, 1], [3.6, 2]] }
const places = (lunches, nodes) => { const pos = SPOTS[lunches.map((l) => l.join()).join(';')]; return pos ? { pos: pos.slice(0, nodes) } : {} }
const EATEN = { type: 'graph', label: 'who eats with whom' }
const PAID = { type: 'graph', directed: true, label: 'an arrow: pays for' }
const BALANCE = { type: 'graph', directed: true, label: 'arrow: pays for, number: paid − received' }
/** Lunches paid minus lunches received, for each person. */
const balance = (people, lunches, payer) => { const more = Array(people).fill(0); lunches.forEach(([a, b], i) => { more[payer[i]]++; more[a + b - payer[i]]-- }); return more }

export default {
  rank: 17020,
  title: 'Who pays for which lunch',
  known: ['balanced orientation of a graph', 'Eulerian orientation'],
  also: ['a direction for each link', 'as many arrows in as out', 'orient edges so that in- and out-degree are nearly equal'],
  level: 'medium',
  sections: ['graph-search'],
  parts: { 'advanced-graphs': 'euler-paths' },
  tags: ['graph', 'depth-first search'],
  topics: ['graphs', 'graph-traversal'],
  about: 'Two eat together, and one pays for both. Choose who pays for which lunch, so that everybody pays as often as they are invited.',

  task: [
    'In a firm two people always go to lunch together, and one of them pays for both. The people have the numbers from 0 to `people - 1`, and `lunches[i] = [a, b]` says that `a` and `b` go together. The same two may go several times.',
    'Choose for each lunch who pays. It is fair if for **each person** the number of lunches they pay and the number they are invited to differ by **at most one**. That is always possible.',
    'Return a list with the one who pays for lunch 0, for lunch 1, and so on. There are often many fair lists, and any one will do.',
  ],
  call: {
    name: 'whoPays',
    takes: {
      people: { type: 'int', label: 'People', min: 1, max: 100000, most: 7 },
      lunches: { type: 'int[][]', label: 'Lunches', min: 0, max: 99999, least: 0, upTo: 100000, most: 10 },
    },
    gives: 'int[]',
    valid({ people, lunches }) {
      for (const lunch of lunches) {
        if (lunch.length !== 2) return 'For each lunch there are two people, such as [0, 3].'
        if (lunch[0] === lunch[1]) return `Person ${lunch[0]} cannot go to lunch with themselves.`
        if (Math.max(...lunch) >= people) return `There is no person ${Math.max(...lunch)}. The last one is ${people - 1}.`
      }
    },
  },
  same(got, want, { people, lunches }) {
    if (!Array.isArray(got) || got.length !== lunches.length) return false
    for (let i = 0; i < got.length; i++) if (got[i] !== lunches[i][0] && got[i] !== lunches[i][1]) return false
    return balance(people, lunches, got).every((x) => Math.abs(x) <= 1)
  },
  examples: [
    { in: { people: 6, lunches: [[0, 1], [1, 2], [0, 3], [3, 2], [4, 2], [4, 5]] }, out: [1, 2, 0, 3, 4, 5], why: 'Persons 0, 1, 3 and 4 have two lunches each. They pay one and are invited to the other. Person 2 has three and is invited to two of them. Person 5 has only one and pays it.' },
    { in: { people: 5, lunches: [[1, 2], [3, 4], [1, 3]] }, out: [2, 3, 1], why: 'Person 1 is invited by 2 and pays for 3, and 3 pays for 4. Person 0 never goes along, and 0 and 0 are equal too.' },
    { in: { people: 2, lunches: [[0, 1], [0, 1], [1, 0]] }, out: [0, 1, 0], why: 'With three lunches one of the two has to pay twice. A difference of one is allowed.' },
  ],
  limits: [
    { is: '1 to 100,000 people', so: 'Somebody can have nearly all the lunches. Then balancing them one by one takes too long.' },
    { is: '0 to 100,000 lunches', so: 'Each lunch should be looked at a few times only. A walk that calls itself for every lunch goes too deep.' },
  ],
  hints: [
    'Draw a point for each person and a line for each lunch. Choosing who pays means giving each line an arrow.',
    'Walk along the lines and let each one you leave pay for the one you come to. What happens to the numbers of those you only pass?',
    'If everybody had an even number of lunches, where could such a walk get stuck? And how do you make the odd numbers even?',
  ],
  asks: {
    views: { eaten: EATEN, paid: PAID },
    *steps({ people, lunches }) {
      const at = places(lunches, people), nodes = upTo(people), fair = [1, 2, 0, 3, 4, 5], arrows = (payer) => lunches.map(([a, b], i) => [payer[i], a + b - payer[i]])
      const first = lunches.map((l) => l[0])
      yield { say: 'Six people and six lunches. In each one, one of the two has to pay.', eaten: { nodes, edges: lunches, ...at }, paid: { nodes, edges: [], ...at } }
      yield { say: 'If the one named first pays, it is not fair: 0 and 4 pay two and are never invited, 2 never pays.', eaten: { nodes, edges: lunches, ...at }, paid: { nodes, edges: arrows(first), ...at, tone: { bad: [0, 2, 4] } } }
      yield { say: 'This is fair. 2 has three lunches, pays one and is invited to two. With an odd number a difference of one has to stay.', eaten: { nodes, edges: lunches, ...at }, paid: { nodes, edges: arrows(fair), ...at, tone: { good: nodes } } }
    },
  },
  hidden: [
    { name: 'Nobody goes to lunch', in: { people: 1, lunches: [] }, breaks: 'Code that begins with the first lunch without asking if there is one.' },
    { name: 'One in the middle', in: { people: 6, lunches: [[0, 1], [0, 2], [0, 3], [0, 4], [0, 5]] }, breaks: 'Letting the first one pay. Person 0 would pay five times.', catches: ['The one named first always pays'] },
    { name: 'Invited by everybody', in: { people: 5, lunches: [[1, 0], [2, 0], [3, 0], [4, 0]] }, breaks: 'Looking only for people who pay too much. Nobody does here, but person 0 never pays.', catches: ['Helps only those who pay too much'] },
    { name: 'Who has paid less so far', in: { people: 6, lunches: [[5, 2], [0, 4], [5, 0], [1, 3]] }, breaks: 'Choosing lunch after lunch by looking at the numbers so far. What seems fair at first cannot be mended later.', catches: ['Lets the one pay who has paid less so far'] },
    { name: 'Two groups and a loner', in: { people: 7, lunches: [[0, 1], [1, 2], [2, 0], [5, 4], [5, 6], [4, 6]] }, breaks: 'Going only where you get to from person 0. People 4, 5 and 6 never eat with that group.', catches: ['Goes only through the group of person 0'] },
    { name: 'Two with an odd number', in: { people: 6, lunches: [[5, 3], [1, 0], [1, 4], [2, 3], [2, 0], [4, 0], [3, 0], [4, 2], [1, 3], [1, 2]] }, breaks: 'Walking without thinking of the odd numbers. Then a walk ends somewhere else than it began, and a line stays open.', catches: ['Walks without evening out the odd numbers'] },
    { name: 'The same two again and again', in: { people: 3, lunches: [[0, 1], [1, 0], [0, 1], [1, 0], [0, 1], [2, 1]] }, breaks: 'Keeping one entry for every two people. They have five lunches, and each one needs somebody who pays.', catches: ['Leaves the lunches with the purse in the list'] },
    { name: 'Two rings that share a person', in: { people: 5, lunches: [[2, 0], [2, 1], [0, 1], [2, 3], [2, 4], [4, 3]] }, breaks: 'Letting somebody pay every second time by the order of the list only. The others need their turn too.', catches: ['The one named first pays every second time'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', want: fair, breaks: 'Going only through one group. There are some ten thousand of them, and many people never go along.', catches: ['Goes only through the group of person 0', 'Lets the one pay who has paid less so far'] },
    { name: 'Largest size, one eats with all', size: 100000, make: (r, n) => ({ people: n, lunches: r.shuffle(upTo(n - 1)).map((i) => [0, i + 1]) }), want: fair, breaks: 'Repairing one lunch after the other. Person 0 has 99,999 of them, and 50,000 repairs each look at all.', catches: ['one-repair-after-the-other', 'The one named first always pays'] },
    { name: 'Largest size, the two ends far apart', size: 66668, make: (r, n) => wide(r, n), want: fair, breaks: 'Searching the whole network for each repair. The ones who pay too little sit at its other end.', catches: ['one-repair-after-the-other', 'Leaves the lunches with the purse in the list'] },
    { name: 'Largest size, one long ring', size: 100000, make: (r, n) => ({ people: n, lunches: r.shuffle(upTo(n)).map((i) => (i < n >> 1 ? [i, (i + 1) % n] : [(i + 1) % n, i])) }), want: fair, breaks: 'A walk that calls itself for the next person. It goes 100,000 calls deep here.', catches: ['The one named first always pays', 'Lets the one pay who has paid less so far'] },
  ],
  random(r, n) {
    const people = n ?? r.int(1, 7), few = Math.max(1, people - r.int(0, 2))
    return { people, lunches: people < 2 || few < 2 ? [] : r.list(n ?? r.int(0, 10), () => { const a = r.int(0, few - 1), b = (a + r.int(1, few - 1)) % few; return [a, b] }) }
  },
  worst: (n) => wide(null, n),

  approaches: [
    {
      id: 'one-repair-after-the-other',
      name: 'Begin somehow and repair one after the other',
      time: 'O(m · (n + m))', space: 'O(n + m)',
      growth: false,
      cost: 'n is the number of people and m that of lunches. Each repair can need a search through the whole network, and up to m/2 repairs are needed. With 100,000 lunches that makes billions of looks.',
      idea: [
        'Let the one named first pay for each lunch. Write down for everybody how many lunches they pay more than they are invited to.',
        'If somebody pays at least two more, search along the arrows, from the one who pays to the one who is invited, for a person who pays too little, so one below 0. On the way there let the other one pay for each lunch. The first person then pays one less and is invited once more, the last one the other way round. For those between nothing changes.',
        'When nobody pays too much any more, do the same backwards for those who are invited too often.',
      ],
      right: 'Take all people you get to from somebody who pays too much. None of them pays for anybody outside. So together they do not pay more than they are invited to, and one of them must be below 0. The search finds that one. It gets at most to +1, the first one comes nearer to 0, and nobody gets worse. So it comes to an end.',
      use: 'When a plan exists already and only a few people are unhappy. Or if new lunches come in from time to time.',
      views: { paid: BALANCE },
      *steps({ people, lunches }) {
        const at = places(lunches, people), payer = lunches.map((l) => l[0]), near = upTo(people).map(() => [])
        lunches.forEach(([a, b], i) => { near[a].push([b, i]); near[b].push([a, i]) })
        const more = balance(people, lunches, payer), other = (x, i) => lunches[i][0] + lunches[i][1] - x
        const draw = (tone = {}, paths = {}) => ({ nodes: upTo(people), edges: lunches.map((_, i) => [payer[i], other(payer[i], i)]), ...at, notes: Object.fromEntries(more.map((x, p) => [p, signed(x)])), tone, paths: Object.fromEntries(Object.entries(paths).map(([k, v]) => [k, v.map((i) => [payer[i], other(payer[i], i)])])) })
        yield { at: 'first', say: lunches.length ? 'In each lunch the one named first pays. The small numbers say how many more somebody pays than they are invited to.' : 'There is no lunch, so nobody has to pay.', vars: {}, paid: draw() }
        for (const sign of [1, -1]) {
          for (let person = 0; person < people; person++) {
            while (sign * more[person] >= 2) {
              const came = Array(people).fill(-1), seen = new Set([person]), todo = [person]
              let end = -1
              for (const x of todo) {
                if (sign * more[x] < 0) { end = x; break }
                for (const [y, i] of near[x]) if (!seen.has(y) && (payer[i] === x) === (sign === 1)) { seen.add(y); came[y] = i; todo.push(y) }
              }
              const way = [end], used = []
              while (way[0] !== person) { used.unshift(came[way[0]]); way.unshift(other(way[0], came[way[0]])) }
              yield { at: 'found', say: sign === 1 ? `Person ${person} pays ${more[person]} too many. ${way.length > 2 ? `Along the arrows, over ${list(way.slice(1, -1))}, you get` : 'One arrow leads'} to ${end}, who has ${signed(more[end])}.` : `Person ${person} is invited ${-more[person]} times too often. Against the arrows${way.length > 2 ? `, over ${list(way.slice(1, -1))},` : ''} you get to ${end}, who has ${signed(more[end])}.`, vars: { person, sign }, paid: draw({ bad: [person], good: [end], pair: way.slice(1, -1) }, { now: used }) }
              for (const i of used) payer[i] = other(payer[i], i)
              more[person] -= 2 * sign; more[end] += 2 * sign
              yield { at: 'turn', say: `${used.length > 1 ? `Turn round these ${used.length} arrows` : 'Turn round this arrow'}. Now ${person} has ${signed(more[person])} and ${end} has ${signed(more[end])}.${way.length > 2 ? ` Nothing changes for ${list(way.slice(1, -1))}.` : ''}`, vars: { person, sign }, paid: draw({ now: [person, end] }, { now: used }) }
            }
          }
        }
        yield { at: 'end', say: 'Nobody is further from 0 than one. Return who pays.', vars: {}, paid: draw({ good: upTo(people) }) }
        return payer
      },
      code: {
        python: `
def who_pays(people, lunches):
    near = [[] for _ in range(people)]
    payer = []
    more = [0] * people
    for i, (a, b) in enumerate(lunches):
        near[a].append((b, i))
        near[b].append((a, i))
        payer.append(a)                        #@ first
        more[a] += 1
        more[b] -= 1

    for sign in (1, -1):
        for person in range(people):
            while sign * more[person] >= 2:
                came = {person: -1}
                todo = [person]
                for x in todo:
                    if sign * more[x] < 0:
                        break                  #@ found
                    for y, i in near[x]:
                        if y not in came and (payer[i] == x) == (sign == 1):
                            came[y] = i
                            todo.append(y)
                more[x] += 2 * sign
                more[person] -= 2 * sign
                while x != person:
                    i = came[x]
                    y = lunches[i][0] + lunches[i][1] - x
                    payer[i] = x if sign == 1 else y       #@ turn
                    x = y
    return payer                               #@ end
`,
        js: `
function whoPays(people, lunches) {
  const near = Array.from({ length: people }, () => []);
  const payer = [], more = Array(people).fill(0);
  lunches.forEach(([a, b], i) => {
    near[a].push([b, i]);
    near[b].push([a, i]);
    payer.push(a);                             //@ first
    more[a]++;
    more[b]--;
  });

  for (const sign of [1, -1]) {
    for (let person = 0; person < people; person++) {
      while (sign * more[person] >= 2) {
        const came = new Map([[person, -1]]), todo = [person];
        let x = person;
        for (x of todo) {
          if (sign * more[x] < 0) break;       //@ found
          for (const [y, i] of near[x]) {
            if (!came.has(y) && (payer[i] === x) === (sign === 1)) {
              came.set(y, i);
              todo.push(y);
            }
          }
        }
        more[x] += 2 * sign;
        more[person] -= 2 * sign;
        while (x !== person) {
          const i = came.get(x), y = lunches[i][0] + lunches[i][1] - x;
          payer[i] = sign === 1 ? x : y;       //@ turn
          x = y;
        }
      }
    }
  }
  return payer;                                //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] whoPays(int people, int[][] lunches) {
    List<List<int[]>> near = new ArrayList<>();
    for (int p = 0; p < people; p++) near.add(new ArrayList<>());
    int[] payer = new int[lunches.length], more = new int[people];
    for (int i = 0; i < lunches.length; i++) {
      int a = lunches[i][0], b = lunches[i][1];
      near.get(a).add(new int[] {b, i});
      near.get(b).add(new int[] {a, i});
      payer[i] = a;                            //@ first
      more[a]++;
      more[b]--;
    }
    for (int sign = 1; sign >= -1; sign -= 2) {
      for (int person = 0; person < people; person++) {
        while (sign * more[person] >= 2) {
          Map<Integer, Integer> came = new HashMap<>(Map.of(person, -1));
          List<Integer> todo = new ArrayList<>(List.of(person));
          int x = person;
          for (int k = 0; k < todo.size(); k++) {
            x = todo.get(k);
            if (sign * more[x] < 0) break;     //@ found
            for (int[] e : near.get(x)) {
              if ((payer[e[1]] == x) == (sign == 1) && !came.containsKey(e[0])) {
                came.put(e[0], e[1]);
                todo.add(e[0]);
              }
            }
          }
          more[x] += 2 * sign;
          more[person] -= 2 * sign;
          while (x != person) {
            int i = came.get(x), y = lunches[i][0] + lunches[i][1] - x;
            payer[i] = sign == 1 ? x : y;      //@ turn
            x = y;
          }
        }
      }
    }
    return payer;                              //@ end
  }
}
`,
        cpp: `
#include <unordered_map>
#include <vector>
using namespace std;

vector<int> whoPays(int people, const vector<vector<int>>& lunches) {
  vector<vector<pair<int, int>>> near(people);
  vector<int> payer, more(people, 0);
  for (size_t i = 0; i < lunches.size(); i++) {
    int a = lunches[i][0], b = lunches[i][1];
    near[a].push_back({b, i});
    near[b].push_back({a, i});
    payer.push_back(a);                        //@ first
    more[a]++;
    more[b]--;
  }
  for (int sign : {1, -1}) {
    for (int person = 0; person < people; person++) {
      while (sign * more[person] >= 2) {
        unordered_map<int, int> came = {{person, -1}};
        vector<int> todo = {person};
        int x = person;
        for (size_t k = 0; k < todo.size(); k++) {
          x = todo[k];
          if (sign * more[x] < 0) break;       //@ found
          for (auto [y, i] : near[x]) {
            if ((payer[i] == x) == (sign == 1) && !came.count(y)) {
              came[y] = i;
              todo.push_back(y);
            }
          }
        }
        more[x] += 2 * sign;
        more[person] -= 2 * sign;
        while (x != person) {
          int i = came[x], y = lunches[i][0] + lunches[i][1] - x;
          payer[i] = sign == 1 ? x : y;        //@ turn
          x = y;
        }
      }
    }
  }
  return payer;                                //@ end
}
`,
      },
    },
    {
      id: 'rounds-with-a-shared-purse',
      name: 'Walk in rounds, with a shared purse for the odd ones',
      time: 'O(n + m)', space: 'O(n + m)',
      cost: 'n is the number of people and m that of lunches. Each lunch is walked once and taken out of two lists. At most n lunches with the purse are added. That makes a few hundred thousand steps.',
      idea: [
        'Draw the people as points and the lunches as lines. Whoever has an **odd** number of lunches gets one more, with a shared purse `K` that takes part like a person. Now every number is even, that of the purse too.',
        'Begin with any person and walk along a line that was not used yet. Whoever you leave pays for the one you come to. Go on like that until no line is left where you stand. Then begin again at the next person who has one.',
        'The lunches with the purse only helped to walk. Leave them out of the answer.',
      ],
      right: 'Whenever a walk passes somebody, it uses two lines: one lunch they are invited to, and one they pay. So the number of unused lines stays even for everybody but the one where you began. Only there can the walk get stuck, and with that the round is closed. In closed rounds everybody pays as often as they are invited. Leaving out the purse takes one lunch at most from each person, so the difference is at most one.',
      use: 'Whenever links need a direction, and in and out have to be equal: one-way streets, games at home and away, lending and borrowing.',
      views: { eaten: { type: 'graph', label: 'lunches without an arrow yet' }, paid: PAID },
      *steps({ people, lunches }) {
        const near = upTo(people + 1).map(() => []), links = lunches.map((l) => [...l])
        lunches.forEach(([a, b], i) => { near[a].push([b, i]); near[b].push([a, i]) })
        const odd = upTo(people).filter((p) => near[p].length % 2)
        for (const p of odd) { near[p].push([people, links.length]); near[people].push([p, links.length]); links.push([p, people]) }
        const nodes = [...upTo(people), ...(odd.length ? ['K'] : [])], at = places(lunches, nodes.length), name = (x) => (x === people ? 'K' : `${x}`)
        const used = Array(links.length).fill(false), payer = lunches.map((l) => l[0]), arrows = []
        const open = (tone = {}) => ({ nodes, edges: links.filter((_, i) => !used[i]), ...at, tone }), paid = (tone = {}, paths = {}) => ({ nodes, edges: [...arrows], ...at, tone, paths })
        yield { at: 'purse', say: odd.length ? `${list(odd)} ${odd.length > 1 ? 'have' : 'has'} an odd number of lunches. Each of them gets one more, with the purse K.` : 'Everybody has an even number of lunches. The purse is not needed.', vars: {}, eaten: open({ pair: odd, ...(odd.length ? { kept: [people] } : {}) }), paid: paid() }
        for (let start = 0; start < people; start++) {
          let here = start, steps = 0
          while (near[here].length) {
            const [other, i] = near[here].pop()
            if (used[i]) continue
            used[i] = true; steps++; arrows.push([here, other])
            if (i < lunches.length) payer[i] = here
            yield { at: i < lunches.length ? ['walk', 'pay'] : 'walk', say: `${steps === 1 ? `Begin at ${start}. ` : ''}${i < lunches.length ? `${here} pays for ${other}.` : other === people ? `From ${here} to the purse. That is no real lunch.` : `From the purse on to ${other}.`}`, vars: { start }, eaten: open({ now: [other] }), paid: paid({ now: [other], pair: [here] }, { now: [[here, other]] }) }
            here = other
          }
          if (steps) yield { at: 'round', say: `Back at ${name(here)}, and no line is left there. This round is closed.`, vars: { start }, eaten: open({ good: [here] }), paid: paid({ good: [here] }) }
        }
        arrows.length = 0
        lunches.forEach(([a, b], i) => arrows.push([payer[i], a + b - payer[i]]))
        yield { at: 'end', say: `${odd.length ? 'Leave out the purse. ' : ''}Everybody pays as often as they are invited${odd.length ? ', or the two differ by one' : ''}.`, vars: {}, eaten: open(), paid: paid({ good: upTo(people) }) }
        return payer
      },
      code: {
        python: `
def who_pays(people, lunches):
    near = [[] for _ in range(people + 1)]
    for i, (a, b) in enumerate(lunches):
        near[a].append((b, i))
        near[b].append((a, i))
    count = len(lunches)
    for p in range(people):
        if len(near[p]) % 2 == 1:              #@ purse
            near[p].append((people, count))
            near[people].append((p, count))
            count += 1

    used = [False] * count
    payer = [0] * len(lunches)
    for start in range(people):
        here = start
        while near[here]:                      #@ round
            other, i = near[here].pop()
            if used[i]:
                continue
            used[i] = True                     #@ walk
            if i < len(lunches):
                payer[i] = here                #@ pay
            here = other
    return payer                               #@ end
`,
        js: `
function whoPays(people, lunches) {
  const near = Array.from({ length: people + 1 }, () => []);
  lunches.forEach(([a, b], i) => {
    near[a].push([b, i]);
    near[b].push([a, i]);
  });
  let count = lunches.length;
  for (let p = 0; p < people; p++) {
    if (near[p].length % 2 === 1) {            //@ purse
      near[p].push([people, count]);
      near[people].push([p, count]);
      count++;
    }
  }
  const used = Array(count).fill(false);
  const payer = Array(lunches.length).fill(0);
  for (let start = 0; start < people; start++) {
    let here = start;
    while (near[here].length) {                //@ round
      const [other, i] = near[here].pop();
      if (used[i]) continue;
      used[i] = true;                          //@ walk
      if (i < lunches.length) payer[i] = here; //@ pay
      here = other;
    }
  }
  return payer;                                //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] whoPays(int people, int[][] lunches) {
    List<ArrayList<int[]>> near = new ArrayList<>();
    for (int p = 0; p <= people; p++) near.add(new ArrayList<>());
    for (int i = 0; i < lunches.length; i++) {
      int a = lunches[i][0], b = lunches[i][1];
      near.get(a).add(new int[] {b, i});
      near.get(b).add(new int[] {a, i});
    }
    int count = lunches.length;
    for (int p = 0; p < people; p++) {
      if (near.get(p).size() % 2 == 1) {       //@ purse
        near.get(p).add(new int[] {people, count});
        near.get(people).add(new int[] {p, count});
        count++;
      }
    }
    boolean[] used = new boolean[count];
    int[] payer = new int[lunches.length];
    for (int start = 0; start < people; start++) {
      int here = start;
      while (!near.get(here).isEmpty()) {      //@ round
        ArrayList<int[]> lines = near.get(here);
        int[] line = lines.remove(lines.size() - 1);
        int other = line[0], i = line[1];
        if (used[i]) continue;
        used[i] = true;                        //@ walk
        if (i < lunches.length) payer[i] = here; //@ pay
        here = other;
      }
    }
    return payer;                              //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> whoPays(int people, const vector<vector<int>>& lunches) {
  vector<vector<pair<int, int>>> near(people + 1);
  int m = lunches.size();
  for (int i = 0; i < m; i++) {
    near[lunches[i][0]].push_back({lunches[i][1], i});
    near[lunches[i][1]].push_back({lunches[i][0], i});
  }
  int count = m;
  for (int p = 0; p < people; p++) {
    if (near[p].size() % 2 == 1) {             //@ purse
      near[p].push_back({people, count});
      near[people].push_back({p, count});
      count++;
    }
  }
  vector<bool> used(count, false);
  vector<int> payer(m);
  for (int start = 0; start < people; start++) {
    int here = start;
    while (!near[here].empty()) {              //@ round
      auto [other, i] = near[here].back();
      near[here].pop_back();
      if (used[i]) continue;
      used[i] = true;                          //@ walk
      if (i < m) payer[i] = here;              //@ pay
      here = other;
    }
  }
  return payer;                                //@ end
}
`,
      },
    },
  ],

  wrong: [
    { name: 'The one named first always pays', js: `
function whoPays(people, lunches) {
  return lunches.map(([a]) => a);
}
` },
    { name: 'Lets the one pay who has paid less so far', js: `
function whoPays(people, lunches) {
  const more = Array(people).fill(0);
  return lunches.map(([a, b]) => {
    const payer = more[a] <= more[b] ? a : b;
    more[payer]++;
    more[a + b - payer]--;
    return payer;
  });
}
` },
    { name: 'The one named first pays every second time', js: `
function whoPays(people, lunches) {
  const turn = Array(people).fill(0);
  return lunches.map(([a, b]) => (turn[a]++ % 2 === 0 ? a : b));
}
` },
    { name: 'Helps only those who pay too much', js: `
function whoPays(people, lunches) {
  const near = Array.from({ length: people }, () => []), more = Array(people).fill(0), payer = lunches.map(([a]) => a);
  lunches.forEach(([a, b], i) => { near[a].push([b, i]); near[b].push([a, i]); more[a]++; more[b]--; });
  for (let person = 0; person < people; person++) {
    while (more[person] >= 2) {
      const came = new Map([[person, -1]]), todo = [person];
      let x = person;
      for (x of todo) {
        if (more[x] < 0) break;
        for (const [y, i] of near[x]) if (!came.has(y) && payer[i] === x) { came.set(y, i); todo.push(y); }
      }
      more[x] += 2;
      more[person] -= 2;
      while (x !== person) { const i = came.get(x); payer[i] = x; x = lunches[i][0] + lunches[i][1] - x; }
    }
  }
  return payer;
}
` },
    { name: 'Walks without evening out the odd numbers', js: roundsWith({ purse: 'false' }) },
    { name: 'Goes only through the group of person 0', js: roundsWith({ starts: '1' }) },
    { name: 'Leaves the lunches with the purse in the list', js: roundsWith({ out: 'payer' }) },
  ],
  mistakes: [
    { title: 'Fair so far is not fair in the end', text: 'Letting the one pay who has paid less sounds right. But two who have both just paid may meet next, and then one of them is two ahead and has no lunch left to make up for it.', wrong: 'Lets the one pay who has paid less so far', shows: { people: 4, lunches: [[0, 2], [1, 3], [0, 1]] } },
    { title: 'Odd numbers without the purse', text: 'A walk that begins at somebody with two lunches can end at somebody with one. Then the second line stays open behind you, and nobody has chosen who pays. With the purse every number is even, and each walk comes back.', wrong: 'Walks without evening out the odd numbers', shows: { people: 4, lunches: [[0, 1], [0, 2], [1, 3]] } },
    { title: 'Several groups', text: 'A round ends when nothing is left at its beginning. Elsewhere there may be open lines, and people who never ate with this group. So try every person as a beginning.', wrong: 'Goes only through the group of person 0', shows: { people: 4, lunches: [[1, 2], [1, 3]] } },
    { title: 'Lunches that nobody had', text: 'The lines to the purse have numbers of their own behind the real ones. Write down who pays only for real lunches, or cut off the rest at the end.', wrong: 'Leaves the lunches with the purse in the list', shows: { people: 2, lunches: [[0, 1]] } },
  ],
  questions: [
    { q: 'Could the difference be 0 for everybody?', a: 'For all with an even number of lunches it is, in this solution. With an odd number it can never be 0. So nobody can do better for anybody.' },
    { q: 'Does it work without the purse?', a: 'Yes. Begin the first walks at those with an odd number of unused lines. Such a walk ends at another odd one, and then both are even. When no odd one is left, go on with rounds.' },
    { q: 'What has this to do with drawing in one stroke?', a: 'It is the same idea: a figure can be drawn in one stroke back to the beginning if every point has an even number of lines. Here several strokes are allowed, so the rounds need not be joined to one.' },
    { q: 'And if the lunches have different prices?', a: 'Then it becomes really hard. Already for two people who share many lunches you would have to split the prices into two equal halves, and no quick way is known for that.' },
  ],
  related: ['walk-over-every-link-once', 'can-it-be-drawn-in-one-stroke', 'fewest-strokes-for-a-figure', 'one-way-streets-that-cut-nobody-off', 'does-the-walk-use-every-link-once'],
}

/** One who pays for a third of all, they all pay for the same one, and that one pays for the last third. */
function wide(r, n) {
  const k = Math.max(0, (n - 2) >> 1), lunches = [...upTo(k).map((i) => [0, i + 1]), ...upTo(k).map((i) => [i + 1, k + 1]), ...upTo(k).map((i) => [k + 1, k + 2 + i])]
  return { people: n, lunches: r ? r.shuffle(lunches) : lunches }
}
/** One fair list for the large tests. Whether another one is fair too, `same` decides. */
function fair({ people, lunches }) {
  const near = upTo(people + 1).map(() => []), payer = [], used = []
  let count = lunches.length
  lunches.forEach(([a, b], i) => { near[a].push([b, i]); near[b].push([a, i]) })
  for (let p = 0; p < people; p++) if (near[p].length % 2) { near[p].push([people, count]); near[people].push([p, count++]) }
  for (let start = 0; start < people; start++) for (let here = start; near[here].length;) { const [other, i] = near[here].pop(); if (used[i]) continue; used[i] = true; payer[i] = here; here = other }
  return payer.slice(0, lunches.length)
}
// The good way with one thing changed, for the answers that are wrong
function roundsWith({ purse = 'near[p].length % 2 === 1', starts = 'people', out = 'payer.slice(0, lunches.length)' }) {
  return `
function whoPays(people, lunches) {
  const near = Array.from({ length: people + 1 }, () => []), used = [], payer = lunches.map(([a]) => a);
  let count = lunches.length;
  lunches.forEach(([a, b], i) => { near[a].push([b, i]); near[b].push([a, i]); });
  for (let p = 0; p < people; p++) {
    if (${purse}) { near[p].push([people, count]); near[people].push([p, count]); count++; }
  }
  for (let start = 0; start < ${starts}; start++) {
    let here = start;
    while (near[here].length) {
      const [other, i] = near[here].pop();
      if (used[i]) continue;
      used[i] = true;
      payer[i] = here;
      here = other;
    }
  }
  return ${out};
}
`
}
