const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const some = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`
const words = (list) => (list.length < 2 ? `${list[0]}` : `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}`)
// The keys 1 to m, in words
const upTo = (m) => (m === 1 ? 'key 1' : m === 2 ? 'the keys 1 and 2' : `the keys 1 to ${m}`)
// Rows of the picture begin with an empty cell, so that the small numbers above count from 1
const wire = (keys) => ['', ...keys]

export default {
  rank: 1019,
  title: 'Smallest number that no stretch is missing',
  known: ['mex'],
  also: ['mex of the mex of all subarrays', 'smallest positive integer that is not a mex', 'mex of every subarray'],
  level: 'very hard',
  sections: ['range-queries', 'hashing'],
  parts: { arrays: 'missing-and-repeated' },
  tags: ['segment tree', 'offline queries'],
  topics: ['arrays', 'segment-trees'],
  about: 'Numbered doors, and a wire full of keys from which you may cut one piece. In front of which door does nobody ever have to stop?',

  task: [
    'A long corridor has the doors 1, 2, 3 and so on, one behind the other. Keys hang side by side on a wire, and `keys` holds their numbers from left to right. Key 5 opens door 5 and no other, and there may be several keys with the same number.',
    'You cut one piece out of the wire, with one or more keys that hang side by side. With it you walk through the doors in order, until you stand in front of the first one for which your piece has no key. There you stop.',
    'Now think of all pieces that can be cut. Return the smallest number of a door at which nobody ever stops, whatever the piece.',
  ],
  call: {
    name: 'doorNobodyStopsAt',
    takes: { keys: { type: 'int[]', label: 'Keys on the wire', min: 1, max: 100000, least: 1, upTo: 100000, most: 8 } },
    gives: 'int',
    valid: ({ keys }) => (keys.every((key) => key <= keys.length) ? undefined : `With ${some(keys.length, 'key')} on the wire, each number has to be from 1 to ${keys.length}.`),
  },
  examples: [
    { in: { keys: [4, 5, 5, 6, 2, 1, 2, 3] }, out: 5, why: 'The 4 alone stops at door 1, the 1 alone at door 2, the piece 2, 1 at door 3, and the last four keys at door 4. For door 5 a piece needs the keys 1 to 4 and no 5. But the only 4 hangs in front of both 5s, and the 1 behind them.' },
    { in: { keys: [1, 1] }, out: 1, why: 'Every piece has a key for door 1. With each of them you get to door 2.' },
    { in: { keys: [2, 1, 3] }, out: 5, why: 'The 2 alone stops at door 1, the 1 alone at door 2, both together at door 3, and the whole wire at door 4. Nobody gets to door 5.' },
  ],
  limits: [
    { is: '1 to 100,000 keys', so: 'There are about 5 billion pieces. Walking along the corridor with each of them takes too long.' },
    { is: 'With n keys on the wire, each number is from 1 to n', so: 'With all n keys you stop at door n + 1 at most, so the answer is never larger than n + 2.' },
  ],
  hints: [
    'Turn the question round. Take one door m: what must a piece have, and what must it not have, so that you stop exactly there?',
    'The piece has no key m and all smaller ones. A longer piece without an m is never worse. So which pieces are left for door m, and how many are there for all doors together?',
    'Walk along the wire and note for every number where it hung last. When you come to a key m, how do these notes tell you whether all smaller keys came after the m before it? Which structure finds the smallest note among the first m − 1?',
  ],
  asks: {
    views: { keys: { type: 'row', index: false, label: 'keys on the wire' } },
    *steps({ keys }) {
      const draw = (say, piece, tone = {}) => ({ say, keys: { cells: keys, span: piece ? { piece } : {}, tone } })
      yield draw('Eight keys on a wire. Key 1 opens door 1, key 2 opens door 2, and so on.')
      yield draw('Cut out this piece. It opens doors 1, 2 and 3. Key 4 is missing, so you stop at door 4.', [4, 7], { good: [4, 5, 7] })
      yield draw('This piece has no key 1. You stop at door 1, whatever else hangs on it.', [0, 4], { bad: [0, 1, 2, 3, 4] })
      yield draw('The 1 alone gets you to door 2, and the 2 in front of it with the 1 to door 3.', [4, 5], { good: [4, 5] })
      yield draw('Keys that do not hang side by side cannot be cut out as one piece.', undefined, { bad: [0, 4, 5, 7] })
      yield draw('So somebody stops at the doors 1, 2, 3 and 4. No piece stops at door 5: return 5.')
    },
  },
  hidden: [
    { name: 'A single key', in: { keys: [1] }, breaks: 'Taking for granted that somebody stops at door 1. The only piece there is has a key for it.', catches: ['Is sure that somebody stops at door 1'] },
    { name: 'Nothing for the first door', in: { keys: [3, 2, 2] }, breaks: 'Mixing up “never seen” with “seen since then”. Without a 1 everybody stops at door 1, so nobody gets to door 2.', catches: ['Takes a missing key for one that is there'] },
    { name: 'Downwards', in: { keys: [3, 2, 1] }, breaks: 'Looking only at pieces that end at a key m. For doors 2 and 3 the right piece hangs behind the last such key.', catches: ['Forgets the piece behind the last key'] },
    { name: 'The first key alone', in: { keys: [1, 2, 2] }, breaks: 'Looking only between two equal keys. For door 2 you need the piece in front of the first 2.', catches: ['Forgets the piece in front of the first key'] },
    { name: 'One wrong neighbour', in: { keys: [1, 2, 4, 3] }, breaks: 'Asking for the next smaller key only. Behind the 4 hangs a 3, but 1 and 2 hang in front of it.', catches: ['Asks for the next smaller key only'] },
    { name: 'The old one decides', in: { keys: [4, 5, 3, 1, 2, 5] }, breaks: 'Losing the smallest note on the way up the tree. Between the two 5s hang 1, 2 and 3, but the only 4 came before them.', catches: ['Counts on from the whole wire'] },
    { name: 'The largest answer', in: { keys: [2, 1] }, breaks: 'Ending the search at door n + 1. With both keys you stop at door 3, which leaves door 4.', catches: ['Ends the search at door n + 1'] },
    { name: 'Everything there, but in the way', in: { keys: [2, 3, 3, 1] }, breaks: 'Counting on from the whole wire, which stops at door 4. A piece with 1 and 2 always has the 3s between them.', catches: ['Counts on from the whole wire'] },
    { name: 'Largest size, in order', size: 100000, make: (r, n) => ({ keys: range(1, n + 1) }), want: ({ keys }) => keys.length + 2, breaks: 'Cutting out every piece. All doors up to 100,001 have somebody in front of them, each with one piece only.', catches: ['every-piece', 'Ends the search at door n + 1', 'Forgets the piece in front of the first key'] },
    { name: 'Largest size, backwards', size: 100000, make: (r, n) => ({ keys: range(1, n + 1).reverse() }), want: ({ keys }) => keys.length + 2, breaks: 'The same from the other side: the right piece for each door hangs at the far end.', catches: ['every-piece', 'Forgets the piece behind the last key'] },
    { name: 'Largest size, one door blocked', size: 100000, make(r, n) { const m = n - (n >> 2), half = n >> 1; return { keys: [...range(1, half + 1), m, ...range(half + 1, m), ...range(m + 1, n + 1)] } }, want: ({ keys: { length: n } }) => n - (n >> 2), breaks: 'Every shortcut that trusts the whole wire. Key 75,000 hangs in the middle of the smaller ones and separates them.', catches: ['every-piece', 'Counts on from the whole wire', 'Asks for the next smaller key only'] },
    { name: 'Largest size, round and round', size: 100000, make: (r, n) => ({ keys: range(0, n).map((i) => (i % Math.min(317, n)) + 1) }), breaks: 'Looking through the keys between two equal ones each time. There are 100,000 such pieces with 316 keys each.', catches: ['every-piece'] },
    { name: 'Largest size, one kind of key', size: 100000, make: (r, n) => ({ keys: Array(n).fill(1) }), want: () => 1, breaks: 'Being sure that door 1 stops somebody. All 100,000 keys open it.', catches: ['every-piece', 'Is sure that somebody stops at door 1'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Everything that needs an order on the wire. Small numbers hang there often here, large ones hardly ever.', catches: ['every-piece', 'Counts on from the whole wire'] },
  ],
  random: (r, n = r.int(1, 8)) => ({ keys: range(0, n).map(() => r.int(1, r.int(1, n))) }),
  worst: (n) => ({ keys: range(1, n + 1) }),

  approaches: [
    {
      id: 'every-piece',
      name: 'Walk with every piece',
      time: 'O(n²)', space: 'O(n)',
      cost: 'There are n · (n + 1) / 2 pieces, 5 billion for 100,000 keys. While a piece grows, the walk only ever goes forward, so each piece costs about one step.',
      idea: [
        'Take each place as the beginning of a piece and let the piece grow to the right, one key at a time.',
        'Remember in front of which door you stand. A new key never sends you back. If it is the one you were waiting for, go on through all doors for which you have a key already. Then tick the door at which you stop.',
      ],
      right: 'Every beginning is combined with every end, so no piece is left out. For each of them the door that gets a tick is the first one without a key, just as the task says. The first door without a tick is therefore one at which nobody stops, and all doors in front of it have somebody.',
      use: 'For some thousand keys, and to test the quick ways.',
      views: { keys: { type: 'row', label: 'keys on the wire' }, doors: { type: 'row', index: false, label: 'you stop here if the piece ends at this key' }, stop: { type: 'set', label: 'doors with a tick' } },
      *steps({ keys }) {
        const n = keys.length, stop = new Set()
        yield { at: 'begin', say: 'No door has a tick yet. Let a piece begin at each place once, and let it grow.', vars: {}, keys: { cells: wire(keys) }, doors: { cells: wire(keys.map(() => null)) }, stop: { cells: [] } }
        for (let first = 0; first < n; first++) {
          const have = new Set(), doors = [], fresh = []
          let door = 1
          for (let last = first; last < n; last++) {
            have.add(keys[last])
            while (have.has(door)) door++
            doors.push(door)
            if (!stop.has(door)) { stop.add(door); fresh.push(door) }
          }
          yield {
            at: ['grow', ...(door > 1 ? ['open'] : []), 'tick'],
            say: `${first === n - 1 ? `The last key alone stops at door ${doors[0]}` : `From place ${first + 1} on you stop at door ${doors.join(', ')}, depending on the end`}.${fresh.length ? ` New ${fresh.length === 1 ? 'is door' : 'are the doors'} ${words(fresh)}.` : ''}`,
            vars: {}, keys: { cells: wire(keys), at: { first: first + 1 }, tone: { gone: range(1, first + 1) } },
            doors: { cells: ['', ...range(0, first).map(() => null), ...doors], tone: { good: fresh.map((d) => first + 1 + doors.indexOf(d)) } }, stop: { cells: [...stop].sort((a, b) => a - b), tone: { good: fresh } },
          }
        }
        let door = 1
        while (stop.has(door)) door++
        yield { at: 'end', say: `All pieces are through. Door ${door} is the first one without a tick.`, vars: { door }, keys: { cells: wire(keys), at: {}, tone: {} }, doors: { cells: wire(keys.map(() => null)) }, stop: { cells: [...stop].sort((a, b) => a - b), tone: {} } }
        return door
      },
      code: {
        python: `
def door_nobody_stops_at(keys):
    n = len(keys)                                   #@ begin
    seen = [-1] * (n + 3)                           #@ begin
    stop = [False] * (n + 3)                        #@ begin
    for first in range(n):
        door = 1
        for last in range(first, n):                #@ grow
            seen[keys[last]] = first                #@ grow
            while seen[door] == first:              #@ grow
                door += 1                           #@ open
            stop[door] = True                       #@ tick
    door = 1                                        #@ end
    while stop[door]:                               #@ end
        door += 1                                   #@ end
    return door                                     #@ end
`,
        js: `
function doorNobodyStopsAt(keys) {
  const n = keys.length;                            //@ begin
  const seen = new Int32Array(n + 3).fill(-1);      //@ begin
  const stop = Array(n + 3).fill(false);            //@ begin
  for (let first = 0; first < n; first++) {
    let door = 1;
    for (let last = first; last < n; last++) {      //@ grow
      seen[keys[last]] = first;                     //@ grow
      while (seen[door] === first) door++;          //@ grow open
      stop[door] = true;                            //@ tick
    }
  }
  let door = 1;                                     //@ end
  while (stop[door]) door++;                        //@ end
  return door;                                      //@ end
}
`,
        java: `
class Solution {
  static int doorNobodyStopsAt(int[] keys) {
    int n = keys.length;                            //@ begin
    int[] seen = new int[n + 3];                    //@ begin
    java.util.Arrays.fill(seen, -1);                //@ begin
    boolean[] stop = new boolean[n + 3];            //@ begin
    for (int first = 0; first < n; first++) {
      int door = 1;
      for (int last = first; last < n; last++) {    //@ grow
        seen[keys[last]] = first;                   //@ grow
        while (seen[door] == first) door++;         //@ grow open
        stop[door] = true;                          //@ tick
      }
    }
    int door = 1;                                   //@ end
    while (stop[door]) door++;                      //@ end
    return door;                                    //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int doorNobodyStopsAt(const vector<int>& keys) {
  int n = keys.size();                              //@ begin
  vector<int> seen(n + 3, -1);                      //@ begin
  vector<char> stop(n + 3, 0);                      //@ begin
  for (int first = 0; first < n; first++) {
    int door = 1;
    for (int last = first; last < n; last++) {      //@ grow
      seen[keys[last]] = first;                     //@ grow
      while (seen[door] == first) door++;           //@ grow open
      stop[door] = 1;                               //@ tick
    }
  }
  int door = 1;                                     //@ end
  while (stop[door]) door++;                        //@ end
  return door;                                      //@ end
}
`,
      },
    },
    {
      id: 'door-by-door',
      name: 'Go from door to door',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'All doors together have at most 2n + 1 pieces to ask about, and each piece is raised once. Both cost about 17 steps in a tree over 100,000 places.',
      idea: [
        'Take the doors in order. For door m only pieces without a key m count, and the longest of them are enough: those between two neighbouring keys m, and the two at the ends of the wire.',
        'To ask quickly, keep a number for each place: how far a piece that begins here has to reach until it holds all keys smaller than m. At the start that is the place itself, because a piece has at least one key.',
        'Before you go on to door m + 1, key m joins the smaller ones. From each place a piece must now reach at least the next key m. That raises whole ranges at once, which a tree does in a few steps.',
      ],
      right: 'If a piece stops at door m, the longest piece without an m around it does so too, because more keys do no harm. So nothing is missed by asking only the longest ones. The number kept for a place is the farthest of the next keys 1 to m − 1, which is exactly where a piece has all of them. The first door without a fitting piece is the answer, and no later door has to be looked at.',
      use: 'When the answer is small in most cases: then only the keys up to it are ever touched.',
      views: { keys: { type: 'row', label: 'keys, and a piece without this door’s key' }, reach: { type: 'row', label: 'reach: all smaller keys are on up to here' } },
      *steps({ keys }) {
        const n = keys.length, reach = range(0, n + 2)
        const cells = () => ['', ...reach.slice(1, n + 1).map((x) => (x > n ? '–' : x))]
        yield { at: 'begin', say: 'For door 1 no smaller key is needed. A piece from any place is ready as soon as it has one key.', vars: {}, keys: { cells: wire(keys) }, reach: { cells: cells() } }
        for (let door = 1; door <= n + 1; door++) {
          const own = range(1, n + 1).filter((i) => keys[i - 1] === door), walls = [0, ...own, n + 1]
          const fits = range(1, walls.length).filter((k) => reach[walls[k - 1] + 1] < walls[k]), pieces = range(1, walls.length).filter((k) => walls[k] - walls[k - 1] > 1).length
          if (!fits.length) {
            yield { at: ['ask', 'done'], say: door === 1 ? 'Every key is a 1, so there is no piece that would stop at door 1. Return 1.' : `Door ${door}: its keys leave ${some(pieces, 'piece')}, and none of them has ${upTo(door - 1)}. Nobody stops here. Return ${door}.`, vars: { door }, keys: { cells: wire(keys), tone: { bad: own }, span: {} }, reach: { cells: cells(), tone: { bad: range(1, walls.length).map((k) => walls[k - 1] + 1).filter((i) => i <= n) } } }
            return door
          }
          const from = walls[fits[0] - 1] + 1, to = walls[fits[0]] - 1
          yield {
            at: ['ask', 'fits'],
            say: `Door ${door}: ${from === to ? `place ${from} alone` : `the piece from place ${from} to ${to}`} has no ${door}, and ${door === 1 ? 'more is not asked' : `up to place ${reach[from]} it has ${upTo(door - 1)}`}. Somebody stops here.`,
            vars: { door }, keys: { cells: wire(keys), tone: { now: own, good: range(from, reach[from] + 1) }, span: { piece: [from, to] } }, reach: { cells: cells(), tone: { good: [from] } },
          }
          const old = [...reach]
          for (let k = 1; k < walls.length; k++) for (let i = walls[k - 1] + 1; i <= walls[k]; i++) reach[i] = Math.max(reach[i], walls[k])
          const changed = range(1, n + 1).filter((i) => reach[i] !== old[i]), never = changed.filter((i) => reach[i] > n)
          yield {
            at: 'raise',
            say: own.length === 0 ? `There is no key ${door} on the wire. From now on no piece has all smaller keys.` : never.length === changed.length ? `From now on a piece needs a ${door} as well. From ${some(never.length, 'more place')} there is none to come, so they drop out.` : `From now on a piece needs a ${door} as well. It has to reach further from ${some(changed.length, 'place')}${never.length ? `, and from ${never.length} of them no ${door} follows any more` : ''}.`,
            vars: { door }, keys: { cells: wire(keys), tone: { now: own }, span: {} }, reach: { cells: cells(), tone: { now: changed.filter((i) => reach[i] <= n), bad: never } },
          }
        }
        yield { at: 'all', say: `Each door up to ${n + 1} has a piece that stops there. Nobody gets any further, so return ${n + 2}.`, vars: {}, keys: { cells: wire(keys), tone: {}, span: {} }, reach: { cells: cells(), tone: {} } }
        return n + 2
      },
      code: {
        python: `
def door_nobody_stops_at(keys):
    n = len(keys)                                                   #@ begin
    head, follow = [n + 1] * (n + 2), [0] * (n + 2)                 #@ begin
    for place in range(n, 0, -1):                                   #@ begin
        follow[place] = head[keys[place - 1]]                       #@ begin
        head[keys[place - 1]] = place                               #@ begin
    size = n + 2                                                    #@ begin
    tree = [0] * size + list(range(size))                           #@ begin
    for door in range(1, n + 2):
        fits = False                                                #@ ask
        left, wall = 0, head[door]                                  #@ ask
        while left <= n:                                            #@ ask
            if reach(tree, size + left + 1) < wall:                 #@ ask
                fits = True                                         #@ fits
            left, wall = wall, follow[wall]                         #@ ask
        if not fits:                                                #@ ask
            return door                                             #@ done
        left, wall = 0, head[door]                                  #@ raise
        while left <= n:                                            #@ raise
            lift(tree, size + left + 1, size + wall + 1, wall)      #@ raise
            left, wall = wall, follow[wall]                         #@ raise
    return n + 2                                                    #@ all

def reach(tree, node):
    most = 0                                                        #@ ask
    while node:                                                     #@ ask
        if tree[node] > most:                                       #@ ask
            most = tree[node]                                       #@ ask
        node >>= 1                                                  #@ ask
    return most                                                     #@ ask

def lift(tree, low, high, value):
    while low < high:                                               #@ raise
        if low & 1:                                                 #@ raise
            tree[low] = max(tree[low], value)
            low += 1
        if high & 1:                                                #@ raise
            high -= 1
            tree[high] = max(tree[high], value)
        low >>= 1                                                   #@ raise
        high >>= 1                                                  #@ raise
`,
        js: `
function doorNobodyStopsAt(keys) {
  const n = keys.length, size = n + 2;                              //@ begin
  const head = new Int32Array(size).fill(n + 1);                    //@ begin
  const follow = new Int32Array(size), tree = new Int32Array(2 * size);  //@ begin
  for (let place = n; place > 0; place--) {                         //@ begin
    follow[place] = head[keys[place - 1]];                          //@ begin
    head[keys[place - 1]] = place;                                  //@ begin
  }
  for (let place = 0; place < size; place++) tree[size + place] = place;  //@ begin
  for (let door = 1; door <= n + 1; door++) {
    let fits = false;                                               //@ ask
    for (let left = 0, wall = head[door]; left <= n; left = wall, wall = follow[wall]) {  //@ ask
      if (reach(tree, size + left + 1) < wall) fits = true;         //@ ask fits
    }
    if (!fits) return door;                                         //@ ask done
    for (let left = 0, wall = head[door]; left <= n; left = wall, wall = follow[wall]) {  //@ raise
      lift(tree, size + left + 1, size + wall + 1, wall);           //@ raise
    }
  }
  return n + 2;                                                     //@ all
}

function reach(tree, node) {
  let most = 0;                                                     //@ ask
  for (; node > 0; node >>= 1) if (tree[node] > most) most = tree[node];  //@ ask
  return most;                                                      //@ ask
}

function lift(tree, low, high, value) {
  for (; low < high; low >>= 1, high >>= 1) {                       //@ raise
    if (low & 1) { tree[low] = Math.max(tree[low], value); low++; } //@ raise
    if (high & 1) { high--; tree[high] = Math.max(tree[high], value); }  //@ raise
  }
}
`,
        java: `
class Solution {
  static int doorNobodyStopsAt(int[] keys) {
    int n = keys.length, size = n + 2;                              //@ begin
    int[] head = new int[size], follow = new int[size], tree = new int[2 * size];  //@ begin
    java.util.Arrays.fill(head, n + 1);                             //@ begin
    for (int place = n; place > 0; place--) {                       //@ begin
      follow[place] = head[keys[place - 1]];                        //@ begin
      head[keys[place - 1]] = place;                                //@ begin
    }
    for (int place = 0; place < size; place++) tree[size + place] = place;  //@ begin
    for (int door = 1; door <= n + 1; door++) {
      boolean fits = false;                                         //@ ask
      for (int left = 0, wall = head[door]; left <= n; left = wall, wall = follow[wall]) {  //@ ask
        if (reach(tree, size + left + 1) < wall) fits = true;       //@ ask fits
      }
      if (!fits) return door;                                       //@ ask done
      for (int left = 0, wall = head[door]; left <= n; left = wall, wall = follow[wall]) {  //@ raise
        lift(tree, size + left + 1, size + wall + 1, wall);         //@ raise
      }
    }
    return n + 2;                                                   //@ all
  }

  static int reach(int[] tree, int node) {
    int most = 0;                                                   //@ ask
    for (; node > 0; node >>= 1) most = Math.max(most, tree[node]); //@ ask
    return most;                                                    //@ ask
  }

  static void lift(int[] tree, int low, int high, int value) {
    for (; low < high; low >>= 1, high >>= 1) {                     //@ raise
      if ((low & 1) == 1) { tree[low] = Math.max(tree[low], value); low++; }  //@ raise
      if ((high & 1) == 1) { high--; tree[high] = Math.max(tree[high], value); }  //@ raise
    }
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int reach(const vector<int>& tree, int node) {
  int most = 0;                                                     //@ ask
  for (; node > 0; node >>= 1) most = max(most, tree[node]);        //@ ask
  return most;                                                      //@ ask
}

void lift(vector<int>& tree, int low, int high, int value) {
  for (; low < high; low >>= 1, high >>= 1) {                       //@ raise
    if (low & 1) { tree[low] = max(tree[low], value); low++; }      //@ raise
    if (high & 1) { high--; tree[high] = max(tree[high], value); }  //@ raise
  }
}

int doorNobodyStopsAt(const vector<int>& keys) {
  int n = keys.size(), size = n + 2;                                //@ begin
  vector<int> head(size, n + 1), follow(size), tree(2 * size);      //@ begin
  for (int place = n; place > 0; place--) {                         //@ begin
    follow[place] = head[keys[place - 1]];                          //@ begin
    head[keys[place - 1]] = place;                                  //@ begin
  }
  for (int place = 0; place < size; place++) tree[size + place] = place;  //@ begin
  for (int door = 1; door <= n + 1; door++) {
    bool fits = false;                                              //@ ask
    for (int left = 0, wall = head[door]; left <= n; left = wall, wall = follow[wall]) {  //@ ask
      if (reach(tree, size + left + 1) < wall) fits = true;         //@ ask fits
    }
    if (!fits) return door;                                         //@ ask done
    for (int left = 0, wall = head[door]; left <= n; left = wall, wall = follow[wall]) {  //@ raise
      lift(tree, size + left + 1, size + wall + 1, wall);           //@ raise
    }
  }
  return n + 2;                                                     //@ all
}
`,
      },
    },
    {
      id: 'last-places',
      name: 'One walk with the last places',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'For each key one question and one note in a tree over the numbers, about 17 steps each. That makes 3.4 million steps for 100,000 keys.',
      idea: [
        'Walk along the wire once and note for every number at which place it hung last, with 0 for never.',
        'When you come to a key m, the piece between it and the m before ends here. This piece stops at door m if all smaller keys came after the last m. So compare: the smallest note among the keys 1 to m − 1 has to be larger than the note of m.',
        'A tree that keeps the smallest note below each of its nodes answers that in a few steps. At the end the same comparison is made once for each door, for the piece that reaches the end of the wire.',
      ],
      right: 'A piece stops at door m if it has all keys from 1 to m − 1 and no m. Stretch it in both directions until it meets a key m or an end of the wire: it still stops there. So only the pieces that lie between two such borders matter. Each of them ends at a key m, where the walk asks about it, or at the end of the wire, where the last loop does. And all smaller keys lie inside exactly when the one that was seen the longest time ago does.',
      use: 'The best choice. It also works while the keys still come in one by one, and the notes can answer other questions about the piece that ends here.',
      views: { keys: { type: 'row', label: 'keys, and the piece that ends here' }, last: { type: 'row', label: 'last place of each key, by its number' }, stop: { type: 'set', label: 'doors at which somebody stops' } },
      *steps({ keys }) {
        const n = keys.length, last = Array(n + 2).fill(0), stop = new Set(), shown = Math.min(n + 2, Math.max(...keys) + 3)
        const notes = (m, place) => ['', ...last.slice(1, shown).map((x, i) => (i + 1 === m ? place : x))]
        const doors = (fresh) => ({ cells: [...stop].sort((a, b) => a - b), tone: fresh ? { good: [fresh] } : {} })
        if (keys.every((key) => key === 1)) {
          yield { at: ['ones', 'only'], say: 'All keys are 1s. Every piece opens door 1, so nobody ever stops there. Return 1.', vars: {}, keys: { cells: wire(keys), tone: { bad: range(1, n + 1) } }, last: { cells: notes() }, stop: doors() }
          return 1
        }
        yield { at: ['ones', 'begin'], say: 'Not all keys are 1s, so somebody stops at door 1. No key has been seen yet: every note is 0.', vars: {}, keys: { cells: wire(keys) }, last: { cells: notes() }, stop: doors() }
        for (let place = 1; place <= n; place++) {
          const key = keys[place - 1], before = last[key], smaller = range(1, key)
          const oldest = smaller.reduce((a, b) => (last[b] < last[a] ? b : a), 1), fits = key === 1 || last[oldest] > before, fresh = fits && !stop.has(key)
          if (fits) stop.add(key)
          const say = key === 1 ? `Place ${place}: for a 1 there is no smaller key to ask for. Door 1 is settled, only the note changes.`
            : !before ? `Key ${key} comes for the first time, at place ${place}. ${fits ? `${key === 2 ? 'The 1 is' : `The keys ${words(smaller)} are`} there already, so somebody stops at door ${key}.` : `There has been no ${oldest} yet, so nobody has got to door ${key} so far.`}`
              : `Key ${key} at the places ${before} and ${place}. ${fits ? `Between them ${key === 2 ? 'hangs key 1' : `hang ${upTo(key - 1)}`}, so somebody stops at door ${key}.` : `Between them hangs no ${oldest}, so this piece does not get to door ${key}.`}`
          yield {
            at: ['ask', ...(fits ? ['found'] : []), 'note'], say, vars: {},
            keys: { cells: wire(keys), at: { place }, tone: { now: [place], ...(key > 1 ? { [fits ? 'good' : 'kept']: range(before + 1, place) } : {}) }, span: key > 1 && place - before > 1 ? { piece: [before + 1, place - 1] } : {} },
            last: { cells: notes(key, place), tone: { now: [key], ...(key === 1 ? {} : fits ? { good: smaller } : { bad: [oldest] }) } }, stop: doors(fresh && key),
          }
          last[key] = place
        }
        let low = last[1], settled = []
        const before = () => (settled.length ? `${settled.length === 1 ? `Door ${settled[0]} is` : `Doors ${words(settled)} are`} settled. ` : '')
        for (let door = 2; door <= n + 1; door++) {
          const oldest = range(1, door).reduce((a, b) => (last[b] < last[a] ? b : a), 1), from = last[door] + 1
          if (stop.has(door)) { settled.push(door); low = Math.min(low, last[door]); continue }
          const draw = (tone) => ({ keys: { cells: wire(keys), at: {}, tone: tone.keys, span: from <= n ? { piece: [from, n] } : {} }, last: { cells: notes(), tone: tone.last } })
          if (low <= last[door]) {
            yield { at: ['rest', 'done'], say: `${before()}${last[door] ? `Behind the last ${door} there is no ${oldest}` : `There is no ${oldest} on the wire`}, so nobody ever stops at door ${door}. Return ${door}.`, vars: { door }, ...draw({ keys: { kept: range(from, n + 1) }, last: { now: [door], bad: [oldest] } }), stop: doors() }
            return door
          }
          stop.add(door)
          yield { at: ['rest', 'on'], say: `${before()}${last[door] ? `Behind the last ${door}` : `There is no ${door}, and on the whole wire`} hang${door === 2 ? 's' : ''} ${upTo(door - 1)}: somebody stops at door ${door}.`, vars: { door }, ...draw({ keys: { good: range(from, n + 1) }, last: { now: [door], good: range(1, door) } }), stop: doors(door) }
          settled = []
          low = Math.min(low, last[door])
        }
        yield { at: 'all', say: `${before()}All keys from 1 to ${n} are there, so you can get to door ${n + 1}, but never to ${n + 2}.`, vars: {}, keys: { cells: wire(keys), at: {}, tone: {}, span: {} }, last: { cells: notes(), tone: {} }, stop: doors() }
        return n + 2
      },
      code: {
        python: `
def door_nobody_stops_at(keys):
    n = len(keys)                                  #@ ones
    if max(keys) == 1:                             #@ ones
        return 1                                   #@ only
    size = 1                                       #@ begin
    while size < n + 2:                            #@ begin
        size *= 2                                  #@ begin
    last = [0] * (2 * size)                        #@ begin
    last[size] = n + 1                             #@ begin
    stop = [False] * (n + 2)                       #@ begin
    for place, key in enumerate(keys, 1):          #@ ask
        node, low = size + key, n + 1              #@ ask
        while node > 1:                            #@ ask
            if node & 1 and last[node - 1] < low:  #@ ask
                low = last[node - 1]
            node >>= 1                             #@ ask
        if low > last[size + key]:                 #@ ask
            stop[key] = True                       #@ found
        node = size + key                          #@ note
        last[node] = place                         #@ note
        while node > 1:                            #@ note
            node >>= 1                             #@ note
            last[node] = min(last[2 * node], last[2 * node + 1])  #@ note
    low = last[size + 1]                           #@ rest
    for door in range(2, n + 2):                   #@ rest
        if not stop[door] and low <= last[size + door]:  #@ rest
            return door                            #@ done
        low = min(low, last[size + door])          #@ on
    return n + 2                                   #@ all
`,
        js: `
function doorNobodyStopsAt(keys) {
  const n = keys.length;                                          //@ ones
  if (keys.every((key) => key === 1)) return 1;                   //@ ones only
  let size = 1;                                                   //@ begin
  while (size < n + 2) size *= 2;                                 //@ begin
  const last = new Int32Array(2 * size);                          //@ begin
  last[size] = n + 1;                                             //@ begin
  const stop = Array(n + 2).fill(false);                          //@ begin
  for (let place = 1; place <= n; place++) {                      //@ ask
    const key = keys[place - 1];                                  //@ ask
    let low = n + 1;                                              //@ ask
    for (let node = size + key; node > 1; node >>= 1) {           //@ ask
      if (node & 1 && last[node - 1] < low) low = last[node - 1]; //@ ask
    }
    if (low > last[size + key]) stop[key] = true;                 //@ ask found
    last[size + key] = place;                                     //@ note
    for (let node = (size + key) >> 1; node > 0; node >>= 1) {    //@ note
      last[node] = Math.min(last[2 * node], last[2 * node + 1]);  //@ note
    }
  }
  let low = last[size + 1];                                       //@ rest
  for (let door = 2; door <= n + 1; door++) {                     //@ rest
    if (!stop[door] && low <= last[size + door]) return door;     //@ rest done
    low = Math.min(low, last[size + door]);                       //@ on
  }
  return n + 2;                                                   //@ all
}
`,
        java: `
class Solution {
  static int doorNobodyStopsAt(int[] keys) {
    int n = keys.length;                                            //@ ones
    if (java.util.Arrays.stream(keys).max().getAsInt() == 1) return 1;  //@ ones only
    int size = 1;                                                   //@ begin
    while (size < n + 2) size *= 2;                                 //@ begin
    int[] last = new int[2 * size];                                 //@ begin
    last[size] = n + 1;                                             //@ begin
    boolean[] stop = new boolean[n + 2];                            //@ begin
    for (int place = 1; place <= n; place++) {                      //@ ask
      int key = keys[place - 1], low = n + 1;                       //@ ask
      for (int node = size + key; node > 1; node >>= 1) {           //@ ask
        if ((node & 1) == 1) low = Math.min(low, last[node - 1]);   //@ ask
      }
      if (low > last[size + key]) stop[key] = true;                 //@ ask found
      last[size + key] = place;                                     //@ note
      for (int node = (size + key) >> 1; node > 0; node >>= 1) {    //@ note
        last[node] = Math.min(last[2 * node], last[2 * node + 1]);  //@ note
      }
    }
    int low = last[size + 1];                                       //@ rest
    for (int door = 2; door <= n + 1; door++) {                     //@ rest
      if (!stop[door] && low <= last[size + door]) return door;     //@ rest done
      low = Math.min(low, last[size + door]);                       //@ on
    }
    return n + 2;                                                   //@ all
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int doorNobodyStopsAt(const vector<int>& keys) {
  int n = keys.size();                                              //@ ones
  if (*max_element(keys.begin(), keys.end()) == 1) return 1;        //@ ones only
  int size = 1;                                                     //@ begin
  while (size < n + 2) size *= 2;                                   //@ begin
  vector<int> last(2 * size);                                       //@ begin
  last[size] = n + 1;                                               //@ begin
  vector<char> stop(n + 2);                                         //@ begin
  for (int place = 1; place <= n; place++) {                        //@ ask
    int key = keys[place - 1], low = n + 1;                         //@ ask
    for (int node = size + key; node > 1; node >>= 1) {             //@ ask
      if (node & 1) low = min(low, last[node - 1]);                 //@ ask
    }
    if (low > last[size + key]) stop[key] = 1;                      //@ ask found
    last[size + key] = place;                                       //@ note
    for (int node = (size + key) >> 1; node > 0; node >>= 1) {      //@ note
      last[node] = min(last[2 * node], last[2 * node + 1]);         //@ note
    }
  }
  int low = last[size + 1];                                         //@ rest
  for (int door = 2; door <= n + 1; door++) {                       //@ rest
    if (!stop[door] && low <= last[size + door]) return door;       //@ rest done
    low = min(low, last[size + door]);                              //@ on
  }
  return n + 2;                                                     //@ all
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts on from the whole wire',
      js: `
function doorNobodyStopsAt(keys) {
  const have = new Set(keys);
  let door = 1;
  while (have.has(door)) door++;
  return door + 1;
}
`,
    },
    {
      name: 'Asks for the next smaller key only',
      js: `
function doorNobodyStopsAt(keys) {
  const n = keys.length, last = Array(n + 2).fill(0), stop = Array(n + 3).fill(false);
  keys.forEach((key, i) => {
    if (key > 1) stop[1] = true;
    if (key > 1 && last[key - 1] > last[key]) stop[key] = true;
    last[key] = i + 1;
  });
  for (let door = 2; door <= n + 1; door++) if (last[door - 1] > last[door]) stop[door] = true;
  let door = 1;
  while (stop[door]) door++;
  return door;
}
`,
    },
    {
      name: 'Forgets the piece behind the last key',
      js: `
function doorNobodyStopsAt(keys) {
  const n = keys.length, stop = Array(n + 3).fill(false);
  if (keys.every((key) => key === 1)) return 1;
  let size = 1;
  while (size < n + 2) size *= 2;
  const last = new Int32Array(2 * size);
  last[size] = n + 1;
  keys.forEach((key, i) => {
    let low = n + 1;
    for (let node = size + key; node > 1; node >>= 1) if (node & 1 && last[node - 1] < low) low = last[node - 1];
    if (low > last[size + key]) stop[key] = true;
    last[size + key] = i + 1;
    for (let node = (size + key) >> 1; node > 0; node >>= 1) last[node] = Math.min(last[2 * node], last[2 * node + 1]);
  });
  let door = 2;
  while (stop[door]) door++;
  const have = new Set(keys);
  let first = 1;
  while (have.has(first)) first++;
  return door === first && first > 1 ? door + 1 : door;
}
`,
    },
    {
      name: 'Forgets the piece in front of the first key',
      js: `
function doorNobodyStopsAt(keys) {
  const n = keys.length, stop = Array(n + 3).fill(false);
  if (keys.every((key) => key === 1)) return 1;
  let size = 1;
  while (size < n + 2) size *= 2;
  const last = new Int32Array(2 * size);
  last[size] = n + 1;
  keys.forEach((key, i) => {
    let low = n + 1;
    for (let node = size + key; node > 1; node >>= 1) if (node & 1 && last[node - 1] < low) low = last[node - 1];
    if (last[size + key] && low > last[size + key]) stop[key] = true;
    last[size + key] = i + 1;
    for (let node = (size + key) >> 1; node > 0; node >>= 1) last[node] = Math.min(last[2 * node], last[2 * node + 1]);
  });
  let low = last[size + 1];
  for (let door = 2; door <= n + 1; door++) {
    if (!stop[door] && low <= last[size + door]) return door;
    low = Math.min(low, last[size + door]);
  }
  return n + 2;
}
`,
    },
    {
      name: 'Takes a missing key for one that is there',
      js: `
function doorNobodyStopsAt(keys) {
  const n = keys.length, stop = Array(n + 3).fill(false);
  if (keys.every((key) => key === 1)) return 1;
  let size = 1;
  while (size < n + 2) size *= 2;
  const last = new Int32Array(2 * size);
  last[size] = n + 1;
  keys.forEach((key, i) => {
    let low = n + 1;
    for (let node = size + key; node > 1; node >>= 1) if (node & 1 && last[node - 1] < low) low = last[node - 1];
    if (low >= last[size + key]) stop[key] = true;
    last[size + key] = i + 1;
    for (let node = (size + key) >> 1; node > 0; node >>= 1) last[node] = Math.min(last[2 * node], last[2 * node + 1]);
  });
  let low = last[size + 1];
  for (let door = 2; door <= n + 1; door++) {
    if (!stop[door] && low < last[size + door]) return door;
    low = Math.min(low, last[size + door]);
  }
  return n + 2;
}
`,
    },
    {
      name: 'Is sure that somebody stops at door 1',
      js: `
function doorNobodyStopsAt(keys) {
  const n = keys.length, stop = Array(n + 3).fill(false);
  let size = 1;
  while (size < n + 2) size *= 2;
  const last = new Int32Array(2 * size);
  last[size] = n + 1;
  keys.forEach((key, i) => {
    let low = n + 1;
    for (let node = size + key; node > 1; node >>= 1) if (node & 1 && last[node - 1] < low) low = last[node - 1];
    if (low > last[size + key]) stop[key] = true;
    last[size + key] = i + 1;
    for (let node = (size + key) >> 1; node > 0; node >>= 1) last[node] = Math.min(last[2 * node], last[2 * node + 1]);
  });
  let low = last[size + 1];
  for (let door = 2; door <= n + 1; door++) {
    if (!stop[door] && low <= last[size + door]) return door;
    low = Math.min(low, last[size + door]);
  }
  return n + 2;
}
`,
    },
    {
      name: 'Ends the search at door n + 1',
      js: `
function doorNobodyStopsAt(keys) {
  const n = keys.length, stop = Array(n + 3).fill(false);
  if (keys.every((key) => key === 1)) return 1;
  let size = 1;
  while (size < n + 2) size *= 2;
  const last = new Int32Array(2 * size);
  last[size] = n + 1;
  keys.forEach((key, i) => {
    let low = n + 1;
    for (let node = size + key; node > 1; node >>= 1) if (node & 1 && last[node - 1] < low) low = last[node - 1];
    if (low > last[size + key]) stop[key] = true;
    last[size + key] = i + 1;
    for (let node = (size + key) >> 1; node > 0; node >>= 1) last[node] = Math.min(last[2 * node], last[2 * node + 1]);
  });
  let low = last[size + 1];
  for (let door = 2; door <= n; door++) {
    if (!stop[door] && low <= last[size + door]) return door;
    low = Math.min(low, last[size + door]);
  }
  return n + 1;
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting on from the whole wire', text: 'The whole wire stops at some door, and it looks as if shorter pieces would take care of all doors before it. They need not: when the key of a door hangs in the middle of the smaller ones, every piece with all of them has this key too.', wrong: 'Counts on from the whole wire', shows: { keys: [2, 3, 3, 1] } },
    { title: 'Checking one key instead of all', text: 'That key m − 1 came since the last m says nothing about the others. The one that was seen the longest time ago decides, and it may be any of them. That is why you need the smallest note and not the newest.', wrong: 'Asks for the next smaller key only', shows: { keys: [1, 2, 4, 3] } },
    { title: 'Losing the ends of the wire', text: 'The pieces between two equal keys are not all. One lies in front of the first key m and one behind the last. The second is never asked about while you walk, because no further m comes, so it needs a loop of its own.', wrong: 'Forgets the piece behind the last key', shows: { keys: [3, 2, 1] } },
    { title: 'Comparing with “at least”', text: 'With 0 for “never seen”, two keys that never hung there have the same note. A comparison that lets equal notes pass counts a missing key as present. The smaller keys need a note that is really larger.', wrong: 'Takes a missing key for one that is there', shows: { keys: [3, 2, 2] } },
    { title: 'Forgetting the wire full of 1s', text: 'Door 1 has no smaller keys, so the comparison says yes even when the piece in question has no key at all. But an empty piece does not count. Somebody stops at door 1 only if there is a key with another number.', wrong: 'Is sure that somebody stops at door 1', shows: { keys: [1, 1] } },
  ],
  questions: [
    { q: 'What is the mex?', a: 'Short for “minimum excluded”: the smallest number that is not in a collection. Here each piece has one, the door at which you stop, and then the same is asked about the collection of all these doors.', means: ['mex'] },
    { q: 'Why are so few pieces enough?', a: 'For door m only the longest pieces without an m matter. Each key is the border of two such pieces, one on its left and one on its right, and of no others. So all doors together have at most 2n + 1 of them, although there are billions of pieces.' },
    { q: 'How does the tree find the smallest note of the keys 1 to m − 1?', a: 'Start at the leaf of m and climb to the root. Each time you come from a right child, the left child beside it covers a group of smaller keys, and all groups together are exactly the keys in front of m. The smallest of their values is the answer.' },
    { q: 'Would a Fenwick tree do as well?', a: 'Not in its usual form. It can keep smallest values only as long as they fall, and the notes here grow with every key. A segment tree works the values above a leaf out anew, so it does not mind.' },
    { q: 'How do I get the mex of one given piece?', a: 'With the same notes. Sort the questions by their right end and walk along the wire. At this end, look for the smallest number whose note lies in front of the left end, by going down the tree from the root.' },
  ],
  related: ['smallest-missing-positive-number', 'smallest-missing-number-in-a-range', 'smallest-missing-number-over-all-stretches'],
}
