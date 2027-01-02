const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const FIRST = [[5, 2], [2, 0], [3, 1], [1, 2], [1, 4]]
const spots = (calls) => (String(calls) === String(FIRST) ? { pos: [[3, 1.1], [1, 0.1], [2, 1.1], [0, 0.1], [2, 0], [0, 1.1], [3, 0]] } : {})
const chain = (n, calls, tone = {}, paths = {}) => ({ nodes: range(0, n), edges: calls, ...spots(calls), tone, paths })
const ringsOf = (n, calls) => { const rings = range(0, n).map(() => []); for (const [a, b] of calls) rings[a].push(b); return rings }
// How many people are left over when everybody without an open call towards them is taken away, again and again
function inCircles(n, calls) {
  const rings = ringsOf(n, calls), open = Array(n).fill(0)
  for (const [, b] of calls) open[b]++
  const free = range(0, n).filter((x) => !open[x])
  for (const x of free) for (const y of rings[x]) if (--open[y] === 0) free.push(y)
  return n - free.length
}

export default {
  rank: 15003,
  title: 'Fewest messengers to reach everybody',
  known: ['sources of a directed graph', 'in-degree'],
  also: ['minimum number of vertices to reach all nodes', 'nodes without incoming edges', 'starting points of a dag'],
  level: 'easy',
  sections: ['advanced-graphs'],
  parts: { 'graph-search': 'neighbours' },
  tags: ['graph', 'counting', 'topological order'],
  topics: ['graphs', 'topological-sort'],
  about: 'News travels through a chain of phone calls. Who has to be told in person, so that it gets to every single gardener?',

  task: [
    'The caretaker of a garden colony has news for all `n` gardeners, who are numbered from 0 to `n - 1`. They have agreed on a chain of calls: `[a, b]` in `calls` means that `a` rings `b` as soon as `a` has heard the news. `b` does not ring back.',
    'The calls never run in a circle, so the news never comes back to somebody who has passed it on.',
    'The caretaker goes to a few gardeners in person, and the calls do the rest. Everybody has to hear the news, and the caretaker wants to visit as few people as possible. Return their numbers, from small to large.',
  ],
  call: {
    name: 'whoToTell',
    takes: {
      n: { type: 'int', label: 'Gardeners', min: 1, max: 100000, most: 8 },
      calls: { type: 'int[][]', label: 'Calls (who, whom)', min: 0, max: 99999, least: 0, upTo: 100000, most: 9 },
    },
    gives: 'int[]',
    valid({ n, calls }) {
      if (calls.some((c) => c.length !== 2)) return 'Each call needs two gardeners, such as [3, 1].'
      const far = calls.flat().find((x) => x >= n)
      if (far !== undefined) return `There is no gardener ${far}. With ${n} of them the last one is ${n - 1}.`
      if (inCircles(n, calls)) return 'These calls run in a circle, and that is not allowed here.'
    },
  },
  examples: [
    { in: { n: 7, calls: FIRST }, out: [3, 5, 6], why: '3 rings 1, who rings 2 and 4, and 2 rings 0. Nobody rings 3, 5 and 6, so these three need a visit.' },
    { in: { n: 4, calls: [[2, 0], [2, 3], [1, 3]] }, out: [1, 2], why: 'All four hang together, but still one visit is not enough: nobody rings 1, and nobody rings 2.' },
    { in: { n: 3, calls: [] }, out: [0, 1, 2], why: 'Without any calls the caretaker has to visit everybody.' },
  ],
  limits: [
    { is: '1 to 100,000 gardeners', so: 'Going through all calls again for each gardener would be up to 10 billion looks.' },
    { is: '0 to 100,000 calls', so: 'Look at each call once, and you are done in a moment.' },
    { is: 'The same call may stand there twice', met: ({ calls }) => new Set(calls.map(String)).size < calls.length },
  ],
  hints: [
    'Is there anybody who can hear the news only from the caretaker? How do you see that in the list of calls?',
    'All of those need a visit in any case. Is somebody still without the news when they have been told? Walk back from that person, call by call.',
  ],
  asks: {
    views: { chain: { type: 'graph', directed: true, label: 'an arrow: rings that one' } },
    *steps({ n, calls }) {
      yield { say: 'Seven gardeners, 0 to 6, and five calls. The arrow from 3 to 1 says: when 3 has heard the news, 3 rings 1.', chain: chain(n, calls, { pair: [3, 1] }, { pair: [[3, 1]] }) }
      yield { say: 'The caretaker visits 5. Then 5 rings 2, and 2 rings 0. These three know it now.', chain: chain(n, calls, { now: [5], kept: [2, 0] }, { now: [[5, 2], [2, 0]] }) }
      yield { say: 'The news does not run against an arrow. 1 would ring 2, but 2 never rings 1.', chain: chain(n, calls, { kept: [5, 2, 0], bad: [1] }, { bad: [[1, 2]] }) }
      yield { say: 'With a visit to 1 the news gets to 4 as well. But 3 and 6 still know nothing.', chain: chain(n, calls, { now: [1], kept: [5, 2, 0, 4], bad: [3, 6] }, { now: [[1, 4]] }) }
      yield { say: 'Visits to 3, 5 and 6 reach all seven. Nobody manages it with two, so the answer is [3, 5, 6].', chain: chain(n, calls, { good: [3, 5, 6], kept: [0, 1, 2, 4] }, { good: calls }) }
    },
  },
  hidden: [
    { name: 'One gardener', in: { n: 1, calls: [] }, breaks: 'Collecting the people from the calls. There are none, but the only gardener still has to hear it.', catches: ['Forgets those who stand in no call'] },
    { name: 'Two without a call', in: { n: 4, calls: [[3, 1]] }, breaks: 'Looking only at those who ring somebody. 0 and 2 stand in no call at all, and both need a visit.', catches: ['Forgets those who stand in no call'] },
    { name: 'Two ring the same one', in: { n: 3, calls: [[0, 1], [2, 1]] }, breaks: 'One visit for each group that hangs together. Here it is one group, but neither 0 nor 2 gets a call.', catches: ['Makes one visit for each group'] },
    { name: 'From the last to the first', in: { n: 5, calls: [[1, 0], [3, 2], [2, 1], [4, 3]] }, breaks: 'Visiting everybody who does not know it yet, beginning with 0. In the end 4 would have been enough for all.', catches: ['Visits whoever has not heard it yet'] },
    { name: 'One rings all the others', in: { n: 4, calls: [[1, 0], [1, 2], [1, 3]] }, breaks: 'Mixing up the two ends of an arrow. 0, 2 and 3 ring nobody, but 1 is the one to visit.', catches: ['Takes those who ring nobody'] },
    { name: 'The same call twice', in: { n: 3, calls: [[2, 0], [2, 0], [0, 1]] }, breaks: 'Believing that somebody in two calls needs no visit. 2 makes both of them and gets none.', catches: ['Takes those who ring nobody', 'Visits whoever has not heard it yet'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Asking all calls for each gardener, which is billions of looks here.', catches: ['ask-every-call', 'Takes those who ring nobody'] },
    { name: 'Largest size, all ring the same one', size: 100000, make: (r, n) => ({ n, calls: r.shuffle(range(0, n - 1)).map((x) => [x, n - 1]) }), breaks: 'Asking all calls for each gardener. Nobody is rung but the last one, so every search goes on to the end of the list.', catches: ['ask-every-call', 'Makes one visit for each group'] },
    { name: 'Largest size, two long chains from one', size: 100000, make: (r, n, half = n >> 1) => ({ n, calls: r.shuffle(range(1, n)).map((x) => (x <= half ? [x, x - 1] : [x - 1, x])) }), breaks: 'Following the calls with a function that calls itself: from the middle it goes 50,000 deep. And beginning with 0 makes 50,001 visits out of one.', catches: ['Visits whoever has not heard it yet', 'ask-every-call'] },
    { name: 'Largest size, no calls', size: 100000, make: (r, n) => ({ n, calls: [] }), breaks: 'Collecting the people from the calls. The list is empty, and all 100,000 need a visit.', catches: ['Forgets those who stand in no call'] },
  ],
  random(r, n = r.int(1, 7)) {
    const name = r.shuffle(range(0, n)), many = n < 2 ? 0 : n > 8 ? n : r.int(0, n + 1)
    return { n, calls: range(0, many).map(() => { const i = r.int(0, n - 2); return [name[i], name[r.int(i + 1, n - 1)]] }) }
  },
  worst: (n) => ({ n, calls: range(1, n).map((x) => [x, x - 1]) }),

  approaches: [
    {
      id: 'ask-every-call',
      name: 'Ask all calls about each gardener',
      time: 'O(n · m)', space: 'O(1)',
      growth: false,
      cost: 'For each of the n gardeners the m calls are read until one rings this person. Whoever gets no call costs the whole list: 100,000 times 100,000 looks.',
      idea: [
        'A gardener whom nobody rings can hear the news only from the caretaker. So take one after the other and search the list for a call to this person.',
        'If there is none, the caretaker has to go there.',
      ],
      right: 'Those without a call have to be visited, there is no other way for the news to get to them. All others have somebody who rings them. That person was visited or is rung by someone too, and so on. As the calls make no circle, this chain of questions ends at a gardener who was visited, and from there the news comes forward again.',
      use: 'For a short list, or for a question about a single gardener.',
      views: { chain: { type: 'graph', directed: true, label: 'an arrow: rings that one' }, visits: { type: 'set', label: 'visits' } },
      *steps({ n, calls }) {
        const visits = []
        for (let person = 0; person < n; person++) {
          const call = calls.find(([, b]) => b === person)
          if (!call) visits.push(person)
          yield { at: ['person', 'look', ...(call ? [] : ['visit'])], say: call ? `Is there a call to ${person}? Yes, from ${call[0]}. So ${person} needs no visit.` : `No call in the list goes to ${person}. Only the caretaker can bring the news.`, vars: { person }, chain: chain(n, calls, { now: [person], good: visits.filter((x) => x !== person), ...(call ? { pair: [call[0]] } : {}) }, call ? { pair: [call] } : {}), visits: { cells: [...visits], tone: call ? {} : { now: [person] } } }
        }
        yield { at: 'end', say: `${n > 1 ? `All ${n} are` : 'The only one is'} checked. The caretaker visits ${list(visits)}.`, vars: {}, chain: chain(n, calls, { good: visits }), visits: { cells: [...visits], tone: { good: visits } } }
        return visits
      },
      code: {
        python: `
def who_to_tell(n, calls):
    visits = []
    for person in range(n):                         #@ person
        if all(b != person for a, b in calls):      #@ look
            visits.append(person)                   #@ visit
    return visits                                   #@ end
`,
        js: `
function whoToTell(n, calls) {
  const visits = [];
  for (let person = 0; person < n; person++) {      //@ person
    if (calls.every(([a, b]) => b !== person)) {    //@ look
      visits.push(person);                          //@ visit
    }
  }
  return visits;                                    //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] whoToTell(int n, int[][] calls) {
    List<Integer> visits = new ArrayList<>();
    for (int person = 0; person < n; person++) {    //@ person
      boolean rung = false;
      for (int i = 0; i < calls.length && !rung; i++) {
        rung = calls[i][1] == person;               //@ look
      }
      if (!rung) visits.add(person);                //@ visit
    }
    return visits.stream().mapToInt(x -> x).toArray();    //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> whoToTell(int n, const vector<vector<int>>& calls) {
  vector<int> visits;
  for (int person = 0; person < n; person++) {      //@ person
    bool rung = false;
    for (size_t i = 0; i < calls.size() && !rung; i++) {
      rung = calls[i][1] == person;                 //@ look
    }
    if (!rung) visits.push_back(person);            //@ visit
  }
  return visits;                                    //@ end
}
`,
      },
    },
    {
      id: 'visit-and-cross-off',
      name: 'Visit, follow the calls, cross off',
      time: 'O(n + m)', space: 'O(n + m)',
      cost: 'Everybody hears the news once and makes their calls once, so each call is followed a single time. The lists of calls take n + m places.',
      idea: [
        'Act it out. Take the gardeners from 0 on. Whoever has not heard the news yet gets a visit, and from there the calls are followed until they go quiet.',
        'Now and then a call gets to somebody who was visited earlier. That visit was not needed, because the news would have come by phone. So cross it off.',
        'What is left in the end are the visits that nobody can save.',
      ],
      right: 'Everybody has heard the news in the end and has made all their calls. So if somebody is rung at all, this call was followed, and a visit to that person was crossed off or never made. Whoever is still on the list gets no call from anyone and could not do without the visit.',
      use: 'When you also want to know who hears the news through whom. For the visits alone the next way is shorter.',
      views: { chain: { type: 'graph', directed: true, label: 'violet: has heard it · green: visited' }, visits: { type: 'set', label: 'visits' } },
      *steps({ n, calls }) {
        const rings = ringsOf(n, calls), heard = new Set(), visited = new Set()
        const draw = (at, say, vars, now, lit, off = []) => ({ at, say, vars, chain: chain(n, calls, { now, bad: off, good: [...visited].filter((x) => !now.includes(x)), kept: [...heard].filter((x) => !visited.has(x) && !now.includes(x) && !off.includes(x)) }, { now: lit }), visits: { cells: [...visited, ...off], tone: { bad: off, now: now.filter((x) => visited.has(x)) } } })
        yield draw('begin', 'Nobody has heard the news yet. Go through the gardeners from 0 on.', {}, [], [])
        for (let person = 0; person < n; person++) {
          if (heard.has(person)) continue
          heard.add(person)
          visited.add(person)
          const waiting = [person], lit = [], off = [], fresh = []
          while (waiting.length) {
            const from = waiting.pop()
            for (const to of rings[from]) {
              lit.push([from, to])
              if (visited.delete(to)) off.push(to)
              if (!heard.has(to)) { heard.add(to); fresh.push(to); waiting.push(to) }
            }
          }
          const news = fresh.length ? `The calls go on to ${list(fresh)}.` : lit.length ? `${list([...new Set(lit.map((l) => l[1]))])} has heard it before.` : 'No call goes out from there.'
          yield draw(['visit', ...(lit.length ? ['call'] : []), ...(fresh.length ? ['pass'] : [])], `${person} has not heard it: a visit. ${news}${off.length ? ` ${list(off)} gets a call now, so that visit is crossed off.` : ''}`, { person }, [person], lit, off)
        }
        const visits = [...visited].sort((a, b) => a - b)
        yield { ...draw('end', `Everybody has heard it. The ${visits.length > 1 ? 'visits' : 'visit'} to ${list(visits)} could not be saved.`, {}, [], []), visits: { cells: visits, tone: { good: visits } } }
        return visits
      },
      code: {
        python: `
def who_to_tell(n, calls):
    rings = [[] for _ in range(n)]
    for a, b in calls:
        rings[a].append(b)
    heard, visited = [False] * n, [False] * n       #@ begin
    for person in range(n):
        if heard[person]:
            continue
        heard[person] = visited[person] = True      #@ visit
        waiting = [person]                          #@ visit
        while waiting:
            for to in rings[waiting.pop()]:
                visited[to] = False                 #@ call
                if not heard[to]:
                    heard[to] = True                #@ pass
                    waiting.append(to)              #@ pass
    return [x for x in range(n) if visited[x]]      #@ end
`,
        js: `
function whoToTell(n, calls) {
  const rings = Array.from({ length: n }, () => []);
  for (const [a, b] of calls) rings[a].push(b);
  const heard = Array(n).fill(false), visited = Array(n).fill(false);    //@ begin
  for (let person = 0; person < n; person++) {
    if (heard[person]) continue;
    heard[person] = visited[person] = true;         //@ visit
    const waiting = [person];                       //@ visit
    while (waiting.length > 0) {
      for (const to of rings[waiting.pop()]) {
        visited[to] = false;                        //@ call
        if (heard[to]) continue;
        heard[to] = true;                           //@ pass
        waiting.push(to);                           //@ pass
      }
    }
  }
  const visits = [];
  for (let x = 0; x < n; x++) if (visited[x]) visits.push(x);    //@ end
  return visits;                                    //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] whoToTell(int n, int[][] calls) {
    List<List<Integer>> rings = new ArrayList<>();
    for (int i = 0; i < n; i++) rings.add(new ArrayList<>());
    for (int[] call : calls) rings.get(call[0]).add(call[1]);
    boolean[] heard = new boolean[n], visited = new boolean[n];    //@ begin
    for (int person = 0; person < n; person++) {
      if (heard[person]) continue;
      heard[person] = visited[person] = true;       //@ visit
      Deque<Integer> waiting = new ArrayDeque<>(List.of(person));    //@ visit
      while (!waiting.isEmpty()) {
        for (int to : rings.get(waiting.pop())) {
          visited[to] = false;                      //@ call
          if (heard[to]) continue;
          heard[to] = true;                         //@ pass
          waiting.push(to);                         //@ pass
        }
      }
    }
    List<Integer> visits = new ArrayList<>();
    for (int x = 0; x < n; x++) if (visited[x]) visits.add(x);    //@ end
    return visits.stream().mapToInt(x -> x).toArray();            //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> whoToTell(int n, const vector<vector<int>>& calls) {
  vector<vector<int>> rings(n);
  for (const auto& call : calls) rings[call[0]].push_back(call[1]);
  vector<bool> heard(n, false), visited(n, false);  //@ begin
  for (int person = 0; person < n; person++) {
    if (heard[person]) continue;
    heard[person] = visited[person] = true;         //@ visit
    vector<int> waiting = {person};                 //@ visit
    while (!waiting.empty()) {
      const int from = waiting.back();
      waiting.pop_back();
      for (int to : rings[from]) {
        visited[to] = false;                        //@ call
        if (heard[to]) continue;
        heard[to] = true;                           //@ pass
        waiting.push_back(to);                      //@ pass
      }
    }
  }
  vector<int> visits;
  for (int x = 0; x < n; x++) if (visited[x]) visits.push_back(x);    //@ end
  return visits;                                    //@ end
}
`,
      },
    },
    {
      id: 'strike-out-the-rung',
      name: 'Strike out everybody who gets a call',
      time: 'O(n + m)', space: 'O(n)',
      cost: 'One look at each of the m calls and one walk over the n names, 200,000 small steps at the largest size. A tick for each gardener is all that is kept.',
      idea: [
        'Turn the question round. Do not ask for each gardener whether a call exists, but let each call say whom it saves.',
        'Write down all numbers. Go once through the calls and strike out the second one of each, the person who is rung.',
        'The numbers that are left are the answer, and they are in order already.',
      ],
      right: 'A number is left only if no arrow leads to it. This gardener cannot be reached by phone, so every plan has to contain a visit there. And these visits are enough: from anybody else go back along an arrow, and back again. Without circles nobody comes up twice, so the walk back ends, and it can only end where no arrow arrives. That is a gardener with a visit, and the news takes the same way forward.',
      use: 'Whenever arrows never make a circle and you need the points at which everything begins.',
      views: { chain: { type: 'graph', directed: true, label: 'an arrow: rings that one' }, names: { type: 'row', label: 'struck out: gets a call' } },
      *steps({ n, calls }) {
        const rung = new Set(), draw = (at, say, tone, paths, more) => ({ at, say, vars: {}, chain: chain(n, calls, tone, paths), names: { cells: range(0, n), tone: { gone: [...rung], ...more } } })
        yield draw('begin', `${n > 1 ? `All ${n} numbers stand` : 'The number 0 stands'} on the list. Nobody is struck out yet.`, {}, {}, {})
        for (const [i, [a, b]] of calls.entries()) {
          const again = rung.has(b), before = [...rung]
          rung.add(b)
          yield draw('strike', again ? `${a} rings ${b} as well, but ${b} is struck out already.` : `${a} rings ${b}. So ${b} hears it by phone, strike out ${b}.`, { now: [b], pair: [a], gone: before.filter((x) => x !== a && x !== b) }, { now: [[a, b]], gone: calls.slice(0, i) }, { gone: before.filter((x) => x !== b), now: [b] })
        }
        const visits = range(0, n).filter((x) => !rung.has(x))
        yield draw('end', `${list(visits)} ${visits.length > 1 ? 'are' : 'is'} left: no arrow leads there. Every arrow in the picture can be followed back to ${visits.length > 1 ? 'one of them' : 'that one'}.`, { good: visits }, { kept: calls }, { good: visits })
        return visits
      },
      code: {
        python: `
def who_to_tell(n, calls):
    rung = [False] * n                              #@ begin
    for a, b in calls:
        rung[b] = True                              #@ strike
    return [x for x in range(n) if not rung[x]]     #@ end
`,
        js: `
function whoToTell(n, calls) {
  const rung = Array(n).fill(false);                //@ begin
  for (const [a, b] of calls) rung[b] = true;       //@ strike
  const visits = [];
  for (let x = 0; x < n; x++) if (!rung[x]) visits.push(x);    //@ end
  return visits;                                    //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] whoToTell(int n, int[][] calls) {
    boolean[] rung = new boolean[n];                //@ begin
    for (int[] call : calls) rung[call[1]] = true;  //@ strike
    List<Integer> visits = new ArrayList<>();
    for (int x = 0; x < n; x++) if (!rung[x]) visits.add(x);    //@ end
    return visits.stream().mapToInt(x -> x).toArray();          //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> whoToTell(int n, const vector<vector<int>>& calls) {
  vector<bool> rung(n, false);                      //@ begin
  for (const auto& call : calls) rung[call[1]] = true;    //@ strike
  vector<int> visits;
  for (int x = 0; x < n; x++) if (!rung[x]) visits.push_back(x);    //@ end
  return visits;                                    //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes those who ring nobody',
      js: `
function whoToTell(n, calls) {
  const rings = new Set(calls.map(([a]) => a)), visits = [];
  for (let x = 0; x < n; x++) if (!rings.has(x)) visits.push(x);
  return visits;
}
`,
    },
    {
      name: 'Forgets those who stand in no call',
      js: `
function whoToTell(n, calls) {
  const rung = new Set(calls.map(([, b]) => b));
  const visits = new Set(calls.map(([a]) => a).filter((a) => !rung.has(a)));
  return [...visits].sort((a, b) => a - b);
}
`,
    },
    {
      name: 'Visits whoever has not heard it yet',
      js: `
function whoToTell(n, calls) {
  const rings = Array.from({ length: n }, () => []), heard = Array(n).fill(false), visits = [];
  for (const [a, b] of calls) rings[a].push(b);
  for (let person = 0; person < n; person++) {
    if (heard[person]) continue;
    visits.push(person);
    heard[person] = true;
    const waiting = [person];
    while (waiting.length) for (const to of rings[waiting.pop()]) if (!heard[to]) { heard[to] = true; waiting.push(to); }
  }
  return visits;
}
`,
    },
    {
      name: 'Makes one visit for each group',
      js: `
function whoToTell(n, calls) {
  const links = Array.from({ length: n }, () => []), rung = Array(n).fill(false), seen = Array(n).fill(false), visits = [];
  for (const [a, b] of calls) { links[a].push(b); links[b].push(a); rung[b] = true; }
  for (let x = 0; x < n; x++) {
    if (seen[x] || rung[x]) continue;
    visits.push(x);
    seen[x] = true;
    const waiting = [x];
    while (waiting.length) for (const y of links[waiting.pop()]) if (!seen[y]) { seen[y] = true; waiting.push(y); }
  }
  return visits;
}
`,
    },
  ],
  mistakes: [
    { title: 'The wrong end of the arrow', text: 'In `[a, b]` it is `b` who gets a call and is saved a visit. Whoever strikes out `a` keeps those who ring nobody, the very last ones to hear the news.', wrong: 'Takes those who ring nobody', shows: { n: 3, calls: [[1, 0], [1, 2]] } },
    { title: 'Reading the people from the calls', text: 'A gardener without any agreement does not appear in `calls` at all. Go over all numbers from 0 to `n - 1`, not over the names in the list.', wrong: 'Forgets those who stand in no call', shows: { n: 3, calls: [[2, 0]] } },
    { title: 'Keeping a visit that was made too early', text: 'Visiting whoever has not heard it yet does reach everybody. But if 0 is visited first and later gets a call from 1, the visit was one too many.', wrong: 'Visits whoever has not heard it yet', shows: { n: 2, calls: [[1, 0]] } },
    { title: 'One visit for each group', text: 'That a group hangs together says nothing about the direction of its arrows. Two people who both ring a third one never hear of each other.', wrong: 'Makes one visit for each group', shows: { n: 3, calls: [[0, 2], [1, 2]] } },
  ],
  questions: [
    { q: 'Is there always exactly one best answer?', a: 'Yes. Everybody whom nobody rings needs a visit in every plan, and these visits are already enough. So no other choice is as small.' },
    { q: 'What changes if the calls may run in a circle?', a: 'Then three people could ring each other in a round, and if nobody outside rings one of them, none of the three would be found. One visit to any of them is needed. So first join the people of every circle into one, and then look for those without an arrow towards them.' },
    { q: 'What is an in-degree?', a: 'The number of arrows that lead to a point. The points looked for here have the in-degree 0 and are called sources. Every network of arrows without circles has at least one.' },
    { q: 'How is this related to an order of tasks?', a: 'A plan for tasks that wait for each other also begins with those that wait for nothing. There one goes on and takes the next ones, here the first step is the whole answer.' },
  ],
  related: ['which-tasks-can-start-now', 'everybody-knows-but-knows-nobody', 'do-the-maps-lead-to-every-island', 'fewest-arrows-until-all-are-connected', 'points-that-never-run-in-a-circle'],
}
