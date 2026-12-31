const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const places = (xs) => xs.map((_, i) => i)
const nodesOf = (n) => Array.from({ length: n }, (_, i) => i)
const links = (path) => path.slice(1).map((b, i) => [path[i], b])
const nearOf = (n, pairs) => { const near = nodesOf(n).map(() => []); for (const [a, b] of pairs) { near[a].push(b); near[b].push(a) } return near }
const many = (k, word) => `${k} ${word}${k === 1 ? '' : 's'}`

export default {
  rank: 133,
  title: 'Fewest links between two points',
  known: ['shortest path in an unweighted graph', 'six degrees of separation'],
  also: ['breadth-first search distance', 'bidirectional search', 'meet in the middle'],
  level: 'medium',
  tags: ['breadth-first search', 'graph', 'queue'],
  topics: ['graph-traversal', 'queues', 'graphs', 'dijkstra-bellman'],
  about: 'A secret note goes from friend to friend until it reaches its receiver. How few times can it be handed on?',

  task: [
    'There are `n` people, numbered from 0 to `n - 1`. The list `friends` holds pairs such as `[2, 5]`: these two are friends of each other.',
    'A note goes from `sender` to `receiver`. Whoever has it can hand it only to a friend. Return the smallest number of times it has to be handed on. If it can never arrive, return -1. If sender and receiver are the same person, the answer is 0.',
  ],
  call: {
    name: 'fewestHandovers',
    takes: {
      n: { type: 'int', label: 'People', min: 1, max: 50000, most: 8 },
      friends: { type: 'int[][]', label: 'Pairs of friends', min: 0, max: 49999, least: 0, upTo: 50000, most: 12 },
      sender: { type: 'int', label: 'Sender', min: 0, max: 49999 },
      receiver: { type: 'int', label: 'Receiver', min: 0, max: 49999 },
    },
    gives: 'int',
    valid({ n, friends, sender, receiver }) {
      if (friends.some((f) => f.length !== 2)) return 'Each entry needs two people, such as [0, 3].'
      const far = [...friends.flat(), sender, receiver].find((x) => x >= n)
      if (far !== undefined) return `There is no person ${far}. With ${n} people the last one is ${n - 1}.`
      const same = friends.find(([a, b]) => a === b)
      if (same) return `[${same.join(', ')}]: a pair of friends needs two different people.`
    },
  },
  examples: [
    { in: { n: 8, friends: [[0, 1], [0, 2], [1, 3], [2, 3], [3, 4], [2, 6], [4, 5], [6, 5]], sender: 0, receiver: 5 }, out: 3, why: '0 hands it to 2, 2 to 6, and 6 to 5. The ways over 3 and 4 also arrive, but they are longer.' },
    { in: { n: 4, friends: [[1, 0], [2, 1], [3, 2]], sender: 0, receiver: 3 }, out: 3, why: 'There is only one way, over 1 and 2. Friendship goes in both directions, so the order in a pair means nothing.' },
    { in: { n: 5, friends: [[2, 0], [1, 2], [4, 3]], sender: 0, receiver: 4 }, out: -1, why: 'The note gets to 1 and 2 at most. Neither of them knows 3 or 4.' },
  ],
  limits: [
    { is: '1 to 50,000 people', so: 'The number of different ways through such a crowd has thousands of digits. They cannot be tried one after the other.' },
    { is: '0 to 50,000 friendships', so: 'Looking at each of them once or twice is no problem.' },
    { is: 'Sender and receiver can be the same', met: ({ sender, receiver }) => sender === receiver },
  ],
  hints: [
    'Forget the receiver for a moment. Who can have the note after one handover, and who after two at the earliest?',
    'Give every person the smallest number of handovers as a mark. In which order do you have to look at the people so that the first mark is always the right one?',
    'The start knows its friends, but so does the goal. What if both of them ask around at the same time?',
  ],
  asks: {
    views: { graph: { type: 'graph', label: 'a line joins two friends' } },
    *steps({ n, friends }) {
      const draw = (say, tone = {}, paths = {}, vars = {}) => ({ say, vars, graph: { nodes: nodesOf(n), edges: friends, tone: { now: [0, 5], ...tone }, paths } })
      yield draw('Eight people. 0 has a note for 5, and it can only go along the lines.')
      yield draw('This way arrives: over 1, 3 and 4. The note is handed on 4 times.', { kept: [1, 3, 4] }, { kept: links([0, 1, 3, 4, 5]) }, { handed: 4 })
      yield draw('This one arrives too, but it goes back over 2 and needs 5.', { kept: [1, 3, 2, 6] }, { kept: links([0, 1, 3, 2, 6, 5]) }, { handed: 5 })
      yield draw('Over 2 and 6 it takes 3, and no way takes fewer. The answer is 3.', { now: [], good: [0, 2, 6, 5] }, { good: links([0, 2, 6, 5]) }, { handed: 3 })
      yield draw('A note for 7 would never arrive, as 7 has no friends here. Then the answer is -1.', { now: [0], bad: [7] })
    },
  },
  cases: [
    { name: 'One person alone', in: { n: 1, friends: [], sender: 0, receiver: 0 } },
    { name: 'A note to yourself', in: { n: 3, friends: [[0, 1], [1, 2]], sender: 1, receiver: 1 } },
    { name: 'Direct friends', in: { n: 3, friends: [[0, 1], [1, 2], [2, 0]], sender: 2, receiver: 0 } },
    { name: 'Nobody has a friend', in: { n: 2, friends: [], sender: 0, receiver: 1 } },
    { name: 'A ring, the short way is backwards', in: { n: 7, friends: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 0]], sender: 0, receiver: 5 } },
    { name: 'A direct line named last', in: { n: 5, friends: [[0, 1], [1, 2], [2, 3], [3, 4], [0, 4]], sender: 0, receiver: 4 } },
    { name: 'One person knows everybody', in: { n: 6, friends: [[3, 0], [3, 1], [3, 2], [3, 4], [3, 5]], sender: 1, receiver: 5 } },
    { name: 'Large circles of friends, no way', in: { n: 8, friends: [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4]], sender: 2, receiver: 6 } },
  ],
  large: [2000, 50000],
  random(r, size) {
    const n = size ?? r.int(2, 8), friends = r.list(size ?? r.int(1, 10), () => { const a = r.int(0, n - 1); return [a, (a + r.int(1, n - 1)) % n] })
    return { n, friends, sender: r.int(0, n - 1), receiver: r.int(0, n - 1) }
  },
  worst: (n) => ({ n, friends: nodesOf(n - 1).map((i) => [i, i + 1]), sender: 0, receiver: n - 1 }),

  approaches: [
    {
      id: 'try-every-way',
      name: 'Try every way and keep the shortest',
      time: 'O(n!)', space: 'O(n + m)',
      cost: 'If everybody knows everybody, the note can visit the other n - 2 people in every possible order, and each of these ways is walked to its end.',
      idea: [
        'From the sender, hand the note to one friend, from there to one of their friends, and so on. Nobody may be on the way twice, otherwise you would run in circles forever.',
        'When the receiver is reached, or nobody new is left, go back one step and try the next friend. A person who leaves the way becomes free again, since a shorter way may lead through them later.',
      ],
      right: 'A shortest way never visits a person twice, because the loop in between could be cut out. All ways without repeats are tried, so the shortest one is among them.',
      use: 'As a check for tiny groups, or if you really need all ways. To find the shortest one it does far too much.',
      growth: false,
      views: { graph: { type: 'graph', label: 'who is friends with whom' }, way: { type: 'stack', label: 'the way from the sender to here' } },
      *steps({ n, friends, sender, receiver }) {
        const near = nearOf(n, friends), nodes = nodesOf(n), way = []
        let shortest = n, shown = 0
        const draw = (at, say, tone = {}, line = 'pair') => ({ at, say, vars: { 'best so far': shortest === n ? 'none yet' : shortest }, graph: { nodes, edges: friends, tone: { pair: way, ...tone }, paths: { [line]: links(way) } }, way: { cells: way, tone: { pair: places(way), ...(tone.good && { good: places(way) }) } } })
        function* go(person) {
          way.push(person)
          if (person === receiver) {
            const better = way.length - 1 < shortest
            if (better) shortest = way.length - 1
            if (shown++ < 60) yield draw('there', `${receiver} is reached after ${many(way.length - 1, 'handover')}. ${better ? 'That is the shortest way so far.' : `That is not shorter than ${shortest}.`}`, { good: way }, 'good')
            way.pop()
            return
          }
          const fresh = new Set(near[person].filter((x) => !way.includes(x)))
          if (shown++ < 60) yield draw(fresh.size ? ['go', 'next'] : 'go', way.length === 1 ? `${sender} has the note. Try all friends, one after the other.` : `${way.at(-2)} hands it to ${person}, who is not on the way yet.`, { now: [person] })
          for (const other of fresh) yield* go(other)
          if (shown++ < 60) yield draw('back', fresh.size ? `All friends of ${person} are tried. Step back and set ${person} free.` : `${person} knows nobody who is not on the way. Step back.`, { bad: [person] })
          way.pop()
        }
        yield* go(sender)
        const answer = shortest === n ? -1 : shortest
        yield draw('end', answer < 0 ? 'No way arrived. The answer is -1.' : `All ways are tried. The answer is ${answer}.`)
        return answer
      },
      code: {
        python: `
def fewest_handovers(n, friends, sender, receiver):
    near = [[] for _ in range(n)]
    for a, b in friends:
        near[a].append(b)
        near[b].append(a)
    on_way = [False] * n

    def shortest(person):
        if person == receiver:                 #@ there
            return 0                           #@ there
        on_way[person] = True                  #@ go
        best = n                               #@ go
        for other in near[person]:             #@ go
            if not on_way[other]:              #@ go
                best = min(best, 1 + shortest(other))   #@ next
        on_way[person] = False                 #@ back
        return best                            #@ back

    best = shortest(sender)                    #@ end
    return best if best < n else -1            #@ end
`,
        js: `
function fewestHandovers(n, friends, sender, receiver) {
  const near = Array.from({ length: n }, () => []);
  for (const [a, b] of friends) {
    near[a].push(b);
    near[b].push(a);
  }
  const onWay = Array(n).fill(false);

  function shortest(person) {
    if (person === receiver) return 0;         //@ there
    onWay[person] = true;                      //@ go
    let best = n;                              //@ go
    for (const other of near[person]) {        //@ go
      if (!onWay[other]) best = Math.min(best, 1 + shortest(other));   //@ go next
    }
    onWay[person] = false;                     //@ back
    return best;                               //@ back
  }

  const best = shortest(sender);               //@ end
  return best < n ? best : -1;                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<Integer>> near;
  static boolean[] onWay;

  static int fewestHandovers(int n, int[][] friends, int sender, int receiver) {
    near = new ArrayList<>();
    for (int i = 0; i < n; i++) near.add(new ArrayList<>());
    for (int[] pair : friends) {
      near.get(pair[0]).add(pair[1]);
      near.get(pair[1]).add(pair[0]);
    }
    onWay = new boolean[n];

    int best = shortest(sender, receiver, n);  //@ end
    return best < n ? best : -1;               //@ end
  }

  private static int shortest(int person, int receiver, int n) {
    if (person == receiver) return 0;          //@ there
    onWay[person] = true;                      //@ go
    int best = n;                              //@ go
    for (int other : near.get(person)) {       //@ go
      if (!onWay[other]) best = Math.min(best, 1 + shortest(other, receiver, n));   //@ go next
    }
    onWay[person] = false;                     //@ back
    return best;                               //@ back
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

using Lists = vector<vector<int>>;

int shortest(int person, int receiver, const Lists& near, vector<bool>& onWay) {
  if (person == receiver) return 0;            //@ there
  onWay[person] = true;                        //@ go
  int best = near.size();                      //@ go
  for (int other : near[person]) {             //@ go
    if (onWay[other]) continue;                //@ go
    best = min(best, 1 + shortest(other, receiver, near, onWay));   //@ next
  }
  onWay[person] = false;                       //@ back
  return best;                                 //@ back
}

int fewestHandovers(int n, const Lists& friends, int sender, int receiver) {
  Lists near(n);
  for (const auto& pair : friends) {
    near[pair[0]].push_back(pair[1]);
    near[pair[1]].push_back(pair[0]);
  }
  vector<bool> onWay(n, false);

  int best = shortest(sender, receiver, near, onWay);   //@ end
  return best < n ? best : -1;                 //@ end
}
`,
      },
    },
    {
      id: 'rings-from-the-sender',
      name: 'Number the people from near to far',
      time: 'O(n + m)', space: 'O(n + m)',
      cost: 'With m friendships: each person is put into the queue once at most, and each friendship is looked at from both sides.',
      idea: [
        'The sender gets the number 0. All friends of the sender get 1, their friends 2, unless they have a number already, and so on. The number says after how many handovers the note can be there.',
        'A queue keeps the order: whoever got a number first is also the first whose friends are looked at. So all the people with 1 come before those with 2. When it is the turn of the receiver, their number is the answer.',
      ],
      right: 'The queue gives out the people in the order of their numbers. So a person is numbered by the earliest of their friends, and nobody could bring the note there sooner. If the queue runs empty before, the note cannot get to the receiver at all.',
      use: 'Always when every link counts the same. It gives the distances to all the others too. If the links have different lengths, you need Dijkstra instead.',
      views: { graph: { type: 'graph', label: 'who is friends with whom' }, number: { type: 'row', label: 'for each person: handovers from the sender' }, queue: { type: 'queue', label: 'still to be asked for their friends' } },
      *steps({ n, friends, sender, receiver }) {
        const near = nearOf(n, friends), nodes = nodesOf(n), number = Array(n).fill(null), from = Array(n).fill(null), queue = [sender], done = []
        const tree = () => nodes.filter((x) => from[x] !== null).map((x) => [from[x], x])
        const draw = (at, say, tone = {}, paths = {}) => { const all = { kept: done, pair: queue, ...tone }; return { at, say, graph: { nodes, edges: friends, tone: all, paths: { pair: tree(), ...paths } }, number: { cells: number.map((x) => x ?? '–'), tone: all }, queue: { cells: queue, tone: { pair: places(queue) } } } }
        number[sender] = 0
        yield draw('begin', `The note is at ${sender}, so ${sender} gets the number 0. Nobody else has a number yet.`, { now: [sender] })
        while (queue.length) {
          const person = queue.shift()
          if (person === receiver) {
            const path = []
            for (let x = person; x !== null; x = from[x]) path.unshift(x)
            yield draw('there', `It is the turn of ${person}, the receiver. The number is ${number[person]}, and that is the answer.`, { good: path }, { good: links(path) })
            return number[person]
          }
          const fresh = [...new Set(near[person])].filter((x) => number[x] === null)
          for (const other of fresh) { number[other] = number[person] + 1; from[other] = person; queue.push(other) }
          yield draw(fresh.length ? ['take', 'note'] : 'take', fresh.length ? `${person} has the number ${number[person]}. ${list(fresh)} ${fresh.length === 1 ? 'is' : 'are'} new here and ${fresh.length === 1 ? 'gets' : 'get'} ${number[person] + 1}.` : near[person].length ? `${person} has the number ${number[person]}. All friends of ${person} have a number already.` : `${person} has no friends to hand it to.`, { now: [person] }, { now: fresh.map((x) => [person, x]) })
          done.push(person)
        }
        yield draw('none', `The queue is empty, and ${receiver} never got a number. The answer is -1.`, { bad: [receiver] })
        return -1
      },
      code: {
        python: `
from collections import deque

def fewest_handovers(n, friends, sender, receiver):
    near = [[] for _ in range(n)]
    for a, b in friends:
        near[a].append(b)
        near[b].append(a)

    number = [None] * n                        #@ begin
    number[sender] = 0                         #@ begin
    queue = deque([sender])                    #@ begin
    while queue:
        person = queue.popleft()               #@ take
        if person == receiver:                 #@ there
            return number[person]              #@ there
        for other in near[person]:             #@ take
            if number[other] is None:          #@ note
                number[other] = number[person] + 1   #@ note
                queue.append(other)            #@ note

    return -1                                  #@ none
`,
        js: `
function fewestHandovers(n, friends, sender, receiver) {
  const near = Array.from({ length: n }, () => []);
  for (const [a, b] of friends) {
    near[a].push(b);
    near[b].push(a);
  }

  const number = Array(n).fill(null);          //@ begin
  number[sender] = 0;                          //@ begin
  const queue = [sender];                      //@ begin
  for (const person of queue) {                //@ take
    if (person === receiver) return number[person];   //@ there
    for (const other of near[person]) {        //@ take
      if (number[other] === null) {            //@ note
        number[other] = number[person] + 1;    //@ note
        queue.push(other);                     //@ note
      }
    }
  }

  return -1;                                   //@ none
}
`,
        java: `
import java.util.*;

class Solution {
  static int fewestHandovers(int n, int[][] friends, int sender, int receiver) {
    List<List<Integer>> near = new ArrayList<>();
    for (int i = 0; i < n; i++) near.add(new ArrayList<>());
    for (int[] pair : friends) {
      near.get(pair[0]).add(pair[1]);
      near.get(pair[1]).add(pair[0]);
    }

    int[] number = new int[n];                 //@ begin
    Arrays.fill(number, -1);                   //@ begin
    number[sender] = 0;                        //@ begin
    Queue<Integer> queue = new ArrayDeque<>(); //@ begin
    queue.add(sender);                         //@ begin
    while (!queue.isEmpty()) {
      int person = queue.remove();             //@ take
      if (person == receiver) return number[person];   //@ there
      for (int other : near.get(person)) {     //@ take
        if (number[other] == -1) {             //@ note
          number[other] = number[person] + 1;  //@ note
          queue.add(other);                    //@ note
        }
      }
    }

    return -1;                                 //@ none
  }
}
`,
        cpp: `
#include <queue>
#include <vector>
using namespace std;

int fewestHandovers(int n, const vector<vector<int>>& friends, int sender, int receiver) {
  vector<vector<int>> near(n);
  for (const auto& pair : friends) {
    near[pair[0]].push_back(pair[1]);
    near[pair[1]].push_back(pair[0]);
  }

  vector<int> number(n, -1);                   //@ begin
  number[sender] = 0;                          //@ begin
  queue<int> waiting;                          //@ begin
  waiting.push(sender);                        //@ begin
  while (!waiting.empty()) {
    int person = waiting.front();              //@ take
    waiting.pop();                             //@ take
    if (person == receiver) return number[person];   //@ there
    for (int other : near[person]) {           //@ take
      if (number[other] == -1) {               //@ note
        number[other] = number[person] + 1;    //@ note
        waiting.push(other);                   //@ note
      }
    }
  }

  return -1;                                   //@ none
}
`,
      },
    },
    {
      id: 'from-both-sides',
      name: 'Ask around from both ends',
      time: 'O(n + m)', space: 'O(n + m)',
      cost: 'At worst everybody is reached, as before. But if each person has 100 friends and the answer is 4, one search meets up to 100 million people, and two halves with 2 rings each only about 20,000.',
      idea: [
        'Let two circles of people grow, one around the sender and one around the receiver. In each round one of them grows by one ring: all friends of its outermost people who are in no circle yet.',
        'As soon as somebody in the one circle has a friend in the other, the way is closed. Its length is the number of rounds, this one included. Let the side with fewer people in its outer ring grow each time, because that is less work.',
      ],
      right: 'After a rounds on the one side and b on the other, the circles hold exactly the people up to a and b handovers away. As long as they do not touch, the way is longer than a + b. In the round in which they touch, it is one more, so nothing shorter was missed.',
      use: 'In very large networks, where each person has many links and you know both ends. It only gives this one distance, not those to all the others.',
      views: { graph: { type: 'graph', label: 'blue: around the sender, violet: the receiver' }, left: { type: 'set', label: 'outer ring of the sender' }, right: { type: 'set', label: 'outer ring of the receiver' } },
      *steps({ n, friends, sender, receiver }) {
        const near = nearOf(n, friends), nodes = nodesOf(n), side = Array(n).fill(null), from = Array(n).fill(null), edge = [[sender], [receiver]], names = ['sender', 'receiver']
        let rounds = 0
        const draw = (at, say, tone = {}, paths = {}) => ({
          at, say, vars: { rounds }, graph: { nodes, edges: friends, tone: { pair: nodes.filter((x) => side[x] === 0), kept: nodes.filter((x) => side[x] === 1), ...tone }, paths },
          left: { cells: edge[0], tone: { pair: edge[0] } }, right: { cells: edge[1], tone: { kept: edge[1] } },
        })
        if (sender === receiver) { side[sender] = 0; yield draw('same', `${sender} is sender and receiver in one. Nothing has to be handed on: 0.`, { good: [sender] }); return 0 }
        side[sender] = 0
        side[receiver] = 1
        yield draw('begin', `One circle holds only ${sender}, the other only ${receiver}.`)
        while (edge[0].length && edge[1].length) {
          const s = edge[1].length < edge[0].length ? 1 : 0, before = edge[s], next = [], grown = []
          rounds++
          for (const person of before) {
            for (const other of near[person]) {
              if (side[other] === 1 - s) {
                const path = [person, other]
                while (from[path[0]] !== null) path.unshift(from[path[0]])
                while (from[path.at(-1)] !== null) path.push(from[path.at(-1)])
                yield draw(['pick', 'meet'], `Round ${rounds}, the side of the ${names[s]}: ${person} has the friend ${other}, who is in the other circle. The way is closed, and the answer is ${rounds}.`, { good: path }, { good: links(path) })
                return rounds
              }
              if (side[other] === null) { side[other] = s; from[other] = person; next.push(other); grown.push([person, other]) }
            }
          }
          const why = before.length === edge[1 - s].length ? 'Both rings are equally large, so take' : 'The smaller ring is on'
          edge[s] = next
          yield draw(next.length ? ['pick', 'grow', 'join'] : ['pick', 'grow'], `Round ${rounds}: ${why} the side of the ${names[s]}. ${next.length ? `${list(next)} ${next.length === 1 ? 'joins' : 'join'} the circle.` : 'Nobody new is found there.'}`, { now: next }, { now: grown })
        }
        yield draw('none', 'One of the two circles cannot grow any more, and they never touched. The answer is -1.', { bad: [sender, receiver] })
        return -1
      },
      code: {
        python: `
def fewest_handovers(n, friends, sender, receiver):
    if sender == receiver:                     #@ same
        return 0                               #@ same
    near = [[] for _ in range(n)]
    for a, b in friends:
        near[a].append(b)
        near[b].append(a)

    side = [None] * n                          #@ begin
    side[sender], side[receiver] = 0, 1        #@ begin
    ring = [[sender], [receiver]]              #@ begin
    rounds = 0                                 #@ begin
    while ring[0] and ring[1]:
        me = 1 if len(ring[1]) < len(ring[0]) else 0   #@ pick
        rounds += 1                            #@ pick
        grown = []                             #@ grow
        for person in ring[me]:                #@ grow
            for other in near[person]:         #@ grow
                if side[other] == 1 - me:      #@ meet
                    return rounds              #@ meet
                if side[other] is None:        #@ grow
                    side[other] = me           #@ join
                    grown.append(other)        #@ join
        ring[me] = grown                       #@ grow

    return -1                                  #@ none
`,
        js: `
function fewestHandovers(n, friends, sender, receiver) {
  if (sender === receiver) return 0;           //@ same
  const near = Array.from({ length: n }, () => []);
  for (const [a, b] of friends) {
    near[a].push(b);
    near[b].push(a);
  }

  const side = Array(n).fill(null);            //@ begin
  side[sender] = 0;                            //@ begin
  side[receiver] = 1;                          //@ begin
  const ring = [[sender], [receiver]];         //@ begin
  let rounds = 0;                              //@ begin
  while (ring[0].length > 0 && ring[1].length > 0) {
    const me = ring[1].length < ring[0].length ? 1 : 0;   //@ pick
    rounds++;                                  //@ pick
    const grown = [];                          //@ grow
    for (const person of ring[me]) {           //@ grow
      for (const other of near[person]) {      //@ grow
        if (side[other] === 1 - me) return rounds;   //@ meet
        if (side[other] === null) {            //@ grow
          side[other] = me;                    //@ join
          grown.push(other);                   //@ join
        }
      }
    }
    ring[me] = grown;                          //@ grow
  }

  return -1;                                   //@ none
}
`,
        java: `
import java.util.*;

class Solution {
  static int fewestHandovers(int n, int[][] friends, int sender, int receiver) {
    if (sender == receiver) return 0;          //@ same
    List<List<Integer>> near = new ArrayList<>();
    for (int i = 0; i < n; i++) near.add(new ArrayList<>());
    for (int[] pair : friends) {
      near.get(pair[0]).add(pair[1]);
      near.get(pair[1]).add(pair[0]);
    }

    int[] side = new int[n];                   //@ begin
    Arrays.fill(side, -1);                     //@ begin
    side[sender] = 0;                          //@ begin
    side[receiver] = 1;                        //@ begin
    List<List<Integer>> ring = new ArrayList<>(List.of(List.of(sender), List.of(receiver)));   //@ begin
    int rounds = 0;                            //@ begin
    while (!ring.get(0).isEmpty() && !ring.get(1).isEmpty()) {
      int me = ring.get(1).size() < ring.get(0).size() ? 1 : 0;   //@ pick
      rounds++;                                //@ pick
      List<Integer> grown = new ArrayList<>(); //@ grow
      for (int person : ring.get(me)) {        //@ grow
        for (int other : near.get(person)) {   //@ grow
          if (side[other] == 1 - me) return rounds;   //@ meet
          if (side[other] == -1) {             //@ grow
            side[other] = me;                  //@ join
            grown.add(other);                  //@ join
          }
        }
      }
      ring.set(me, grown);                     //@ grow
    }

    return -1;                                 //@ none
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int fewestHandovers(int n, const vector<vector<int>>& friends, int sender, int receiver) {
  if (sender == receiver) return 0;            //@ same
  vector<vector<int>> near(n);
  for (const auto& pair : friends) {
    near[pair[0]].push_back(pair[1]);
    near[pair[1]].push_back(pair[0]);
  }

  vector<int> side(n, -1);                     //@ begin
  side[sender] = 0;                            //@ begin
  side[receiver] = 1;                          //@ begin
  vector<vector<int>> ring{{sender}, {receiver}};   //@ begin
  int rounds = 0;                              //@ begin
  while (!ring[0].empty() && !ring[1].empty()) {
    int me = ring[1].size() < ring[0].size() ? 1 : 0;   //@ pick
    rounds++;                                  //@ pick
    vector<int> grown;                         //@ grow
    for (int person : ring[me]) {              //@ grow
      for (int other : near[person]) {         //@ grow
        if (side[other] == 1 - me) return rounds;   //@ meet
        if (side[other] == -1) {               //@ grow
          side[other] = me;                    //@ join
          grown.push_back(other);              //@ join
        }
      }
    }
    ring[me] = grown;                          //@ grow
  }

  return -1;                                   //@ none
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the first way that arrives',
      js: `
function fewestHandovers(n, friends, sender, receiver) {
  const near = Array.from({ length: n }, () => []), seen = new Set([sender]);
  for (const [a, b] of friends) { near[a].push(b); near[b].push(a); }
  const stack = [[sender, 0]];
  while (stack.length) {
    const [person, steps] = stack.pop();
    if (person === receiver) return steps;
    for (const other of [...near[person]].reverse()) {
      if (!seen.has(other)) { seen.add(other); stack.push([other, steps + 1]); }
    }
  }
  return -1;
}
`,
    },
    {
      name: 'Lets the note go in one direction only',
      js: `
function fewestHandovers(n, friends, sender, receiver) {
  const near = Array.from({ length: n }, () => []), number = Array(n).fill(null), queue = [sender];
  for (const [a, b] of friends) near[a].push(b);
  number[sender] = 0;
  for (const person of queue) {
    for (const other of near[person]) if (number[other] === null) { number[other] = number[person] + 1; queue.push(other); }
  }
  return number[receiver] ?? -1;
}
`,
    },
    {
      name: 'Counts the people asked, not the rings',
      js: `
function fewestHandovers(n, friends, sender, receiver) {
  const near = Array.from({ length: n }, () => []), seen = new Set([sender]), queue = [sender];
  for (const [a, b] of friends) { near[a].push(b); near[b].push(a); }
  let steps = 0;
  for (const person of queue) {
    if (person === receiver) return steps;
    steps++;
    for (const other of near[person]) if (!seen.has(other)) { seen.add(other); queue.push(other); }
  }
  return -1;
}
`,
    },
    {
      name: 'Gives the last number when there is no way',
      js: `
function fewestHandovers(n, friends, sender, receiver) {
  const near = Array.from({ length: n }, () => []), number = Array(n).fill(null), queue = [sender];
  for (const [a, b] of friends) { near[a].push(b); near[b].push(a); }
  number[sender] = 0;
  let last = 0;
  for (const person of queue) {
    last = number[person];
    if (person === receiver) break;
    for (const other of near[person]) if (number[other] === null) { number[other] = last + 1; queue.push(other); }
  }
  return last;
}
`,
    },
  ],
  mistakes: [
    { title: 'Following one way to its end first', text: 'With a stack or recursion you do arrive, but on whichever way comes first, and that is often a detour. The queue makes the difference: near people come before far ones.', wrong: 'Takes the first way that arrives', shows: { n: 5, friends: [[0, 1], [1, 2], [2, 3], [0, 4], [4, 3], [1, 4]], sender: 0, receiver: 3 } },
    { title: 'Counting people instead of rings', text: 'A counter that goes up with every person taken from the queue says how many were asked, not how far the note went. Keep a number for each person, or count whole rings.', wrong: 'Counts the people asked, not the rings', shows: { n: 4, friends: [[0, 1], [0, 2], [0, 3]], sender: 0, receiver: 3 } },
    { title: 'Entering a friendship on one side only', text: 'The pair `[2, 1]` also lets 1 hand something to 2. If only 2 has 1 on its list, half of the ways are missing.', wrong: 'Lets the note go in one direction only', shows: { n: 2, friends: [[1, 0]], sender: 0, receiver: 1 } },
    { title: 'No answer for “impossible”', text: 'If the queue runs empty, the receiver was never reached. This needs an answer of its own, not the number that happens to stand there last.', wrong: 'Gives the last number when there is no way', shows: { n: 3, friends: [[0, 1]], sender: 0, receiver: 2 } },
    { title: 'Giving out the number too late', text: 'If you mark a person only when their turn comes, several friends put them into the queue before that. The answer stays right, but with many friendships the queue becomes very long.' },
  ],
  questions: [
    { q: 'How do I get the way itself and not only its length?', a: 'Note for each person who gave them the number. At the end go back from the receiver along these notes until you are at the sender, and turn the list round.' },
    { q: 'What if handing on takes a different time between different friends?', a: 'Then the first number is no longer always the smallest one, and a queue is not enough. Dijkstra takes the person with the smallest time so far next, with a heap in place of the queue.' },
    { q: 'What are the “six degrees of separation”?', a: 'The idea that any two people on Earth are connected by a chain of about six acquaintances. It goes back to a short story by Frigyes Karinthy from 1929. Studies of large online networks found even fewer, around four to five.' },
    { q: 'Why does the search from both sides help so much?', a: 'The number of people grows with each ring as a power. Two circles with half the radius together hold far fewer people than one with the full radius. In a chain, where each ring has one person, it helps nothing.' },
    { q: 'Must the smaller side always grow?', a: 'No, taking turns gives the same answer. The choice only saves work if one of the two knows many people and the other few.' },
  ],
  related: ['walk-a-graph-in-rings', 'is-there-a-way-between-two-points', 'shortest-path-in-a-weighted-graph', 'level-order-of-a-tree'],
}
