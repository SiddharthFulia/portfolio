// The songs as a drawing: the way in as a line, the circle as a ring, songs never played below.
function played(next) {
  const way = []
  let at = 0
  while (at !== -1 && !way.includes(at)) { way.push(at); at = next[at] }
  const lead = at === -1 ? way.length : way.indexOf(at), ring = way.slice(lead), pos = []
  const R = ring.length < 2 ? 0 : 0.5 / Math.sin(Math.PI / ring.length)
  ring.forEach((s, k) => { const turn = Math.PI * (1 + (2 * k) / ring.length); pos[s] = [R + R * Math.cos(turn), R * Math.sin(turn)] })
  way.slice(0, lead).reverse().forEach((s, k) => { pos[s] = k < 4 ? [-1 - k, 0] : [k - 8, -1] })
  const left = Math.min(...way.map((s) => pos[s][0]))
  next.map((_, i) => i).filter((i) => !way.includes(i)).forEach((s, k) => { pos[s] = [left + (k % 4), R + 1.1 + Math.floor(k / 4)] })
  return { nodes: next.map((_, i) => i), edges: next.flatMap((to, i) => (to === -1 ? [] : [[i, to]])), pos }
}
const on = (i) => (i === -1 ? null : i)
const songs = (n) => `${n} ${n === 1 ? 'song' : 'songs'}`

export default {
  rank: 113,
  title: 'Where does the circle begin',
  known: ["Floyd's cycle finding", 'tortoise and hare'],
  also: ['start of the cycle in a linked list', 'linked list cycle II', 'cycle entry point'],
  level: 'medium',
  sections: ['two-pointers'],
  tags: ['linked list', 'cycle finding', 'fast and slow pointers', 'hash set'],
  topics: ['linked-lists', 'hash-tables'],
  about: 'A linked list runs into a circle. Find the first node of the circle, the one at which everything starts to repeat.',

  task: [
    'A music player knows for each song which one comes next: after song i it plays `next[i]`, and -1 means that the music stops. It starts with song 0.',
    'Often some songs are played only once, and then the same ones go round and round. Return the number of the first song that is played a second time. If the music stops at some point, return -1.',
    'This is a linked list in which the nodes have numbers and the arrow of the last node may lead back to an earlier one.',
  ],
  call: {
    name: 'circleStart',
    takes: { next: { type: 'int[]', label: 'Song after each song', min: -1, max: 99999, least: 1, upTo: 100000, most: 8 } },
    gives: 'int',
    valid: ({ next }) => (next.some((x) => x >= next.length) ? `Song after each song: there are only songs 0 to ${next.length - 1}.` : undefined),
  },
  examples: [
    { in: { next: [4, 5, 1, 2, 3, 3] }, out: 3, why: 'The player goes 0, 4, 3, 2, 1, 5 and then 3 again. Songs 0 and 4 are played once, from 3 on it repeats.' },
    { in: { next: [2, 0, 1] }, out: 0, why: 'All songs belong to the circle, so the first one to come again is the very first.' },
    { in: { next: [2, 1, -1] }, out: -1, why: 'After songs 0 and 2 the music stops. Song 1 would repeat for ever, but it is never played.' },
  ],
  limits: [
    { is: '1 to 100,000 songs', so: 'A set with all songs played so far works. The two other ways need a few numbers only.' },
    { is: 'The music may stop or run for ever', so: 'So a loop that waits for a -1 may never end.', met: ({ next }) => next.every((x) => x !== -1) },
  ],
  hints: [
    'With a set of the songs played so far, which is the first one that you find in it?',
    'Without a set: a slow and a fast walker meet somewhere in the circle. The meeting point is seldom the beginning, but it tells you how long the circle is.',
    'Take two walkers with the same speed, one of them ahead by exactly the length of the circle. Where are they when the rear one enters the circle?',
  ],
  asks: {
    views: { music: { type: 'graph', directed: true, label: 'which song follows which' } },
    *steps({ next }) {
      const look = played(next)
      const draw = (say, tone = {}) => ({ say, music: { ...look, tone } })
      yield draw('Six songs, and for each an arrow to the one that is played after it. The player starts with 0.', { now: [0] })
      yield draw('After 0 comes 4, after 4 comes 3, then 2, 1 and 5.', { kept: [0, 4, 3, 2, 1, 5] })
      yield draw('After 5 comes 3 again. From now on it goes round: 3, 2, 1, 5, 3, 2, 1, 5.', { pair: [3, 2, 1, 5] })
      yield draw('Songs 0 and 4 are heard once and never again. They lead to the circle, but are not in it.', { bad: [0, 4], pair: [3, 2, 1, 5] })
      yield draw('The circle is entered at song 3. Return this number.', { good: [3] })
    },
  },
  cases: [
    { name: 'A single song on repeat', in: { next: [0] } },
    { name: 'A single song, then silence', in: { next: [-1] } },
    { name: 'Only the last song repeats', in: { next: [1, 2, 3, 3] } },
    { name: 'A long way in, a circle of two', in: { next: [1, 2, 3, 4, 5, 6, 5] } },
    { name: 'One song before a large circle', in: { next: [1, 2, 3, 4, 5, 6, 1] } },
    { name: 'All songs in one circle', in: { next: [3, 0, 1, 2] } },
    { name: 'A way in as long as the circle', in: { next: [1, 2, 3, 4, 5, 3] } },
    { name: 'Other songs lead into the circle', in: { next: [2, 3, 4, 2, 5, 2] } },
    { name: 'No repetition', in: { next: [4, -1, 1, 2, 3] } },
  ],
  large: [1000, 100000],
  random(r, n = r.int(1, 8)) {
    const way = [0, ...r.shuffle(r.list(n - 1, (i) => i + 1))].slice(0, n > 8 ? n - r.int(0, 9) : r.int(1, n))
    const next = r.list(n, () => r.int(-1, n - 1))
    way.forEach((at, k) => { next[at] = k + 1 < way.length ? way[k + 1] : r.chance(0.2) ? -1 : r.pick(way) })
    return { next }
  },
  worst: (n) => ({ next: Array.from({ length: n }, (_, i) => (i + 1 < n ? i + 1 : Math.floor(n / 2))) }),

  approaches: [
    {
      id: 'heard',
      name: 'Keep a set of the songs played so far',
      time: 'O(n)', space: 'O(n)',
      cost: 'No song enters the set twice, so there are at most n rounds with one look and one entry each.',
      idea: ['Play song after song and put each into a set. The first song that is in the set already is the answer. When the music stops, there is no circle.'],
      right: 'A song before the circle never comes again, or it would be part of it. So the first one to repeat is in the circle. The circle was entered at its first song, which was therefore played before all the others in it. When the round is complete, it is also the first to come again.',
      use: 'The way to write down first. A map with the number of the step in place of the set also gives the length of the circle.',
      views: { music: { type: 'graph', directed: true, label: 'which song follows which' }, heard: { type: 'set', label: 'heard' } },
      *steps({ next }) {
        const look = played(next), heard = new Set()
        const draw = (name, say, song, tone = {}, mark = {}) => ({ at: name, say, vars: { song }, music: { ...look, at: { song: on(song) }, tone: { kept: [...heard], ...tone } }, heard: { cells: heard, tone: mark } })
        let song = 0
        while (song !== -1 && !heard.has(song)) {
          heard.add(song)
          yield draw('play', `Song ${song} was not played before. Note it. ${next[song] === -1 ? 'Then the music stops.' : `Song ${next[song]} is next.`}`, song, { now: [song] }, { now: [song] })
          song = next[song]
        }
        yield song === -1 ? draw('end', `The music has stopped after ${songs(heard.size)}. Nothing repeats, so the answer is -1.`, song)
          : draw('end', `Song ${song} is in the set: it is the first to come again. Here the circle begins.`, song, { good: [song] }, { good: [song] })
        return song
      },
      code: {
        python: `
def circle_start(next):
    heard = set()
    song = 0
    while song != -1 and song not in heard:
        heard.add(song)    #@ play
        song = next[song]  #@ play
    return song            #@ end
`,
        js: `
function circleStart(next) {
  const heard = new Set();
  let song = 0;
  while (song !== -1 && !heard.has(song)) {
    heard.add(song);    //@ play
    song = next[song];  //@ play
  }
  return song;          //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int circleStart(int[] next) {
    Set<Integer> heard = new HashSet<>();
    int song = 0;
    while (song != -1 && !heard.contains(song)) {
      heard.add(song);    //@ play
      song = next[song];  //@ play
    }
    return song;          //@ end
  }
}
`,
        cpp: `
#include <unordered_set>
#include <vector>
using namespace std;

int circleStart(const vector<int>& next) {
  unordered_set<int> heard;
  int song = 0;
  while (song != -1 && !heard.count(song)) {
    heard.insert(song);  //@ play
    song = next[song];   //@ play
  }
  return song;           //@ end
}
`,
      },
    },
    {
      id: 'measure',
      name: 'Measure the circle, then walk that far apart',
      time: 'O(n)', space: 'O(1)',
      cost: 'Up to 3n steps until the walkers meet, one round to measure, and then two walks of at most n steps.',
      idea: [
        'Let a slow and a fast walker run until they meet. Then you are in the circle. Walk round once and count its songs.',
        'Start again at song 0 with two walkers of equal speed. The first gets a lead of exactly that many songs. Where the two stand together, the circle begins.',
      ],
      right: 'The leader is always one full circle ahead. While the rear walker is still on the way in, they cannot stand together: a song there is passed only once, and the leader was there earlier. When the rear walker enters the circle at its first song, the leader has gone the same way plus one whole round, and so it stands there too.',
      use: 'When the memory has to stay small and you want an argument that fits into two sentences. It gives you the length of the circle as well.',
      views: { music: { type: 'graph', directed: true, label: 'which song follows which' } },
      *steps({ next }) {
        const look = played(next)
        const draw = (name, say, places, vars, tone) => ({ at: name, say, vars, music: { ...look, at: Object.fromEntries(Object.entries(places).map(([k, i]) => [k, on(i)])), tone } })
        let slow = 0, fast = 0
        do {
          if (fast === -1 || next[fast] === -1) { yield draw('stops', 'The fast walker has come to the end of the music. There is no circle, the answer is -1.', { slow, fast }, {}, {}); return -1 }
          slow = next[slow]; fast = next[next[fast]]
          yield draw('meet', slow === fast ? `Both walkers stand at song ${slow}. So this song is in the circle.` : `Slow goes on to ${slow}, fast ${fast === -1 ? 'leaves the list' : `takes two steps to ${fast}`}.`, { slow, fast }, {}, slow === fast ? { good: [slow] } : { kept: [slow], now: fast === -1 ? [] : [fast] })
        } while (slow !== fast)
        let size = 1
        const round = [slow]
        for (let at = next[slow]; at !== slow; at = next[at]) { size++; round.push(at) }
        yield draw('measure', `Go round once from ${slow} until you are back: ${round.join(', ')}. The circle has ${songs(size)}.`, { slow }, { size }, { pair: round })
        let first = 0, ahead = 0
        for (let i = 0; i < size; i++) ahead = next[ahead]
        yield draw('lead', `Begin again at song 0. The leader walks ${size} ahead and stands at ${ahead}.`, { first, ahead }, { size }, { kept: [first], now: [ahead] })
        while (first !== ahead) {
          first = next[first]; ahead = next[ahead]
          yield draw('together', `Both take one step, to ${first} and ${ahead}. ${first === ahead ? 'They stand together.' : `The leader is still ${size} ahead.`}`, { first, ahead }, { size }, first === ahead ? { good: [first] } : { kept: [first], now: [ahead] })
        }
        yield draw('end', `At song ${first} the rear walker has just entered the circle. This is where it begins.`, { first }, { size }, { good: [first], pair: round.filter((x) => x !== first) })
        return first
      },
      code: {
        python: `
def circle_start(next):
    slow = fast = 0
    while True:
        if fast == -1 or next[fast] == -1:         #@ stops
            return -1                              #@ stops
        slow, fast = next[slow], next[next[fast]]  #@ meet
        if slow == fast:                           #@ meet
            break

    size, at = 1, next[slow]                       #@ measure
    while at != slow:                              #@ measure
        size, at = size + 1, next[at]              #@ measure

    first = ahead = 0                              #@ lead
    for _ in range(size):                          #@ lead
        ahead = next[ahead]                        #@ lead
    while first != ahead:
        first, ahead = next[first], next[ahead]    #@ together
    return first                                   #@ end
`,
        js: `
function circleStart(next) {
  let slow = 0, fast = 0;
  do {
    if (fast === -1 || next[fast] === -1) return -1;             //@ stops
    slow = next[slow];                                           //@ meet
    fast = next[next[fast]];                                     //@ meet
  } while (slow !== fast);

  let size = 1;                                                  //@ measure
  for (let at = next[slow]; at !== slow; at = next[at]) size++;  //@ measure

  let first = 0, ahead = 0;                                      //@ lead
  for (let i = 0; i < size; i++) ahead = next[ahead];            //@ lead
  while (first !== ahead) {
    first = next[first];                                         //@ together
    ahead = next[ahead];                                         //@ together
  }
  return first;                                                  //@ end
}
`,
        java: `
class Solution {
  static int circleStart(int[] next) {
    int slow = 0, fast = 0;
    do {
      if (fast == -1 || next[fast] == -1) return -1;              //@ stops
      slow = next[slow];                                          //@ meet
      fast = next[next[fast]];                                    //@ meet
    } while (slow != fast);

    int size = 1;                                                 //@ measure
    for (int at = next[slow]; at != slow; at = next[at]) size++;  //@ measure

    int first = 0, ahead = 0;                                     //@ lead
    for (int i = 0; i < size; i++) ahead = next[ahead];           //@ lead
    while (first != ahead) {
      first = next[first];                                        //@ together
      ahead = next[ahead];                                        //@ together
    }
    return first;                                                 //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int circleStart(const vector<int>& next) {
  int slow = 0, fast = 0;
  do {
    if (fast == -1 || next[fast] == -1) return -1;              //@ stops
    slow = next[slow];                                          //@ meet
    fast = next[next[fast]];                                    //@ meet
  } while (slow != fast);

  int size = 1;                                                 //@ measure
  for (int at = next[slow]; at != slow; at = next[at]) size++;  //@ measure

  int first = 0, ahead = 0;                                     //@ lead
  for (int i = 0; i < size; i++) ahead = next[ahead];           //@ lead
  while (first != ahead) {
    first = next[first];                                        //@ together
    ahead = next[ahead];                                        //@ together
  }
  return first;                                                 //@ end
}
`,
      },
    },
    {
      id: 'meet-and-walk',
      name: 'Meet, then walk on from the start and from there',
      time: 'O(n)', space: 'O(1)',
      cost: 'Up to 3n steps until the meeting, then two walkers take as many steps as there are songs before the circle.',
      idea: [
        'Run a slow and a fast walker until they meet. Leave one where it is and send a second one from song 0.',
        'From now on both take one step at a time. The song at which they meet again is the first of the circle.',
      ],
      right: [
        'When they meet, slow has taken some number of steps and fast twice as many. Both stand at the same song, so the difference, which is just the number of steps of slow, consists of whole rounds.',
        'So the walker at the meeting point is whole rounds ahead of one who starts at song 0. When the one from the start enters the circle, the other one has gone the same way plus whole rounds, and stands at the same song. Before that they cannot meet, because one of them is still outside.',
      ],
      use: 'The shortest code for this question, with two numbers of memory. It also finds a value that occurs twice when a list of numbers is read as arrows.',
      views: { music: { type: 'graph', directed: true, label: 'which song follows which' } },
      *steps({ next }) {
        const look = played(next)
        let slow = 0, fast = 0, taken = 0
        const draw = (name, say, places, tone, vars) => ({ at: name, say, vars, music: { ...look, at: Object.fromEntries(Object.entries(places).map(([k, i]) => [k, on(i)])), tone } })
        do {
          if (fast === -1 || next[fast] === -1) { yield draw('stops', 'Fast cannot take two more steps, the music stops there. Nothing repeats, so return -1.', { slow, fast }, {}, {}); return -1 }
          slow = next[slow]; fast = next[next[fast]]; taken++
          yield draw('meet', slow === fast ? `They meet at song ${slow}. Slow has taken ${taken} ${taken === 1 ? 'step' : 'steps'}, fast ${2 * taken}: the difference of ${taken} is made of whole rounds.` : `One step for slow, two for fast: they are at ${slow} and ${fast === -1 ? 'the end' : fast}.`, { slow, fast }, slow === fast ? { pair: [slow] } : { kept: [slow], now: fast === -1 ? [] : [fast] }, { slow, fast })
        } while (slow !== fast)
        let first = 0
        yield draw('back', `A second walker begins at song 0. The one at ${slow} is whole rounds ahead of it.`, { first, slow }, { kept: [slow], now: [0] }, { first, slow })
        while (first !== slow) {
          first = next[first]; slow = next[slow]
          yield draw('walk', `Each takes one step, to ${first} and ${slow}.${first === slow ? ' They have met again.' : ''}`, { first, slow }, first === slow ? { good: [first] } : { kept: [slow], now: [first] }, { first, slow })
        }
        yield draw('end', `The walker from the start has reached the circle, and the other one is there too. It begins at song ${first}.`, { first }, { good: [first] }, { first })
        return first
      },
      code: {
        python: `
def circle_start(next):
    slow = fast = 0
    while True:
        if fast == -1 or next[fast] == -1:         #@ stops
            return -1                              #@ stops
        slow, fast = next[slow], next[next[fast]]  #@ meet
        if slow == fast:                           #@ meet
            break

    first = 0                                      #@ back
    while first != slow:
        first, slow = next[first], next[slow]      #@ walk
    return first                                   #@ end
`,
        js: `
function circleStart(next) {
  let slow = 0, fast = 0;
  do {
    if (fast === -1 || next[fast] === -1) return -1;  //@ stops
    slow = next[slow];                                //@ meet
    fast = next[next[fast]];                          //@ meet
  } while (slow !== fast);

  let first = 0;                                      //@ back
  while (first !== slow) {
    first = next[first];                              //@ walk
    slow = next[slow];                                //@ walk
  }
  return first;                                       //@ end
}
`,
        java: `
class Solution {
  static int circleStart(int[] next) {
    int slow = 0, fast = 0;
    do {
      if (fast == -1 || next[fast] == -1) return -1;  //@ stops
      slow = next[slow];                              //@ meet
      fast = next[next[fast]];                        //@ meet
    } while (slow != fast);

    int first = 0;                                    //@ back
    while (first != slow) {
      first = next[first];                            //@ walk
      slow = next[slow];                              //@ walk
    }
    return first;                                     //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int circleStart(const vector<int>& next) {
  int slow = 0, fast = 0;
  do {
    if (fast == -1 || next[fast] == -1) return -1;  //@ stops
    slow = next[slow];                              //@ meet
    fast = next[next[fast]];                        //@ meet
  } while (slow != fast);

  int first = 0;                                    //@ back
  while (first != slow) {
    first = next[first];                            //@ walk
    slow = next[slow];                              //@ walk
  }
  return first;                                     //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Returns the place where slow and fast meet',
      js: `
function circleStart(next) {
  let slow = 0, fast = 0;
  do {
    if (fast === -1 || next[fast] === -1) return -1;
    slow = next[slow];
    fast = next[next[fast]];
  } while (slow !== fast);
  return slow;
}
`,
    },
    {
      name: 'Returns the last song before the way turns back',
      js: `
function circleStart(next) {
  const heard = new Set();
  let song = 0;
  while (!heard.has(next[song])) {
    if (next[song] === -1) return -1;
    heard.add(song);
    if (heard.has(next[song])) return song;
    song = next[song];
  }
  return song;
}
`,
    },
    {
      name: 'Takes the first song with two arrows pointing at it',
      js: `
function circleStart(next) {
  const seen = new Set();
  for (const to of next) {
    if (to !== -1 && seen.has(to)) return to;
    seen.add(to);
  }
  return -1;
}
`,
    },
    {
      name: 'Gives the fast walker a head start of one song',
      js: `
function circleStart(next) {
  let slow = 0, fast = next[0];
  while (slow !== fast) {
    if (fast === -1 || next[fast] === -1) return -1;
    slow = next[slow];
    fast = next[next[fast]];
  }
  if (fast === -1) return -1;
  let first = 0;
  for (let i = 0; first !== slow; i++) {
    if (i > next.length) return -1;
    first = next[first];
    slow = next[slow];
  }
  return first;
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking the meeting point for the answer', text: 'Slow and fast meet somewhere in the circle, depending on how long the way in is. Only the second walk from the start leads to its beginning.', wrong: 'Returns the place where slow and fast meet', shows: { next: [1, 2, 3, 1] } },
    { title: 'Looking for a node with two arrows', text: 'The first song of the circle often has two arrows pointing at it, one from outside and one from the circle. But when the circle begins at song 0 there is only one, and songs that are never played have arrows too.', wrong: 'Takes the first song with two arrows pointing at it', shows: { next: [1, 0] } },
    { title: 'Not starting both walkers at the same node', text: 'The proof needs that fast has gone twice as far as slow, counted from the start. If fast begins one node ahead, the two walkers of the second part pass each other for ever.', wrong: 'Gives the fast walker a head start of one song', shows: { next: [1, 2, 1] } },
    { title: 'Mixing up both ends of the back arrow', text: 'The arrow that closes the circle leads from its last song to its first one. Asked is where it leads to, not where it comes from.', wrong: 'Returns the last song before the way turns back', shows: { next: [1, 2, 1] } },
  ],
  questions: [
    { q: 'Why does walking from the start and from the meeting point work?', a: 'Because the one at the meeting point has gone whole rounds more than one at the start. Whole rounds change nothing once you are in the circle. So as soon as both are in it, they are at the same node, and that happens right at its beginning.' },
    { q: 'How do I find the length of the circle?', a: 'From the meeting point walk on until you are back there and count the steps. With a map from node to step number you get it too: the step now minus the step at which the node was seen first.' },
    { q: 'How do I cut the circle open?', a: 'Find its first node, then walk round once until you stand at the node whose arrow leads back to it. Let that arrow lead nowhere.' },
    { q: 'What has this to do with a number that occurs twice?', a: 'If a list has n + 1 numbers from 1 to n, read each as an arrow to a place. Two places then point to the same one, and that is where a circle begins. The double number is found without extra memory.' },
    { q: 'What if I only want to know whether there is a circle?', a: 'Then stop at the first meeting. The second part is needed only for the place.' },
  ],
  related: ['does-the-list-run-in-a-circle'],
}
