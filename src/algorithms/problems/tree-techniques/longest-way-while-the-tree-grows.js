const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const and = (list) => (list.length < 2 ? `${list[0]}` : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
const many = (n, one, more = `${one}s`) => `${n} ${n === 1 ? one : more}`
// The way of a station to station 0, and the way between two stations
const upward = (joinsAt, v) => { const way = [v]; while (joinsAt[v] >= 0) way.push(v = joinsAt[v]); return way }
function between(joinsAt, x, y) {
  const one = upward(joinsAt, x), two = upward(joinsAt, y), meet = one.find((v) => two.includes(v))
  return { meet, way: [...one.slice(0, one.indexOf(meet) + 1), ...two.slice(0, two.indexOf(meet)).reverse()] }
}
const pairsOf = (way) => way.slice(1).map((v, i) => [way[i], v])
// How the helper `meet` goes about it: the deeper one jumps first, then both together
function trace(depth, up, i, end) {
  let [x, y] = depth[i] < depth[end] ? [end, i] : [i, end]
  const from = x, turns = []
  for (let j = up[x].length - 1; j >= 0; j--) if (depth[x] - 2 ** j >= depth[y]) x = up[x][j]
  if (x !== from) turns.level = { from, to: x }
  Object.assign(turns, { x, y })
  if (x === y) return turns
  for (let j = up[x].length - 1; j >= 0; j--) if (j < up[x].length) {
    const toX = up[x][j], toY = up[y][j], taken = toX !== toY
    turns.push({ j, size: 2 ** j, x, y, toX, toY, taken })
    if (taken) [x, y] = [toX, toY]
  }
  return Object.assign(turns, { x2: x, y2: y, meet: up[x][0] })
}
// Where the stations stand: the longest ride of the finished net goes up and down in a zigzag, all others hang outwards from it
function zigzag(joinsAt) {
  const links = joinsAt.map((p, i) => [...(p >= 0 ? [p] : []), ...range(i + 1, joinsAt.length).filter((j) => joinsAt[j] === i)])
  const rowFrom = (v) => { const from = links.map(() => -1), order = [v]; for (const x of order) for (const w of links[x]) if (w !== from[x]) { from[w] = x; order.push(w) } const way = [order.at(-1)]; while (from[way.at(-1)] >= 0) way.push(from[way.at(-1)]); return way }
  const row = rowFrom(rowFrom(0)[0]), pos = [], end = [-9, -9]
  row.forEach((v, i) => {
    const side = i % 2, own = []
    let col = 0
    const hang = (x, from, y) => { const next = links[x].filter((w) => w !== from && !row.includes(w)); next.forEach((w) => hang(w, x, y + 1)); const c = next.length ? (pos[next[0]][0] + pos[next.at(-1)][0]) / 2 : col++; pos[x] = [c, side ? y : 1 - y]; own.push(x); return c }
    const c = hang(v, -1, 1), left = Math.max(end[side] + 1 + c, i ? pos[row[i - 1]][0] + 1 : 0)
    for (const x of own) pos[x][0] += left - c
    end[side] = left - c + col - 1
  })
  return pos
}
// The net with the first `open` stations
const plan = (joinsAt) => { const pos = zigzag(joinsAt); return (open, state = {}) => ({ nodes: range(0, open), edges: range(1, open).map((i) => [joinsAt[i], i]), pos: pos.slice(0, open), ...state }) }

export default {
  rank: 798,
  title: 'Longest way while the tree grows',
  known: ['tree diameter', 'binary lifting'],
  also: ['dynamic diameter of a tree', 'diameter after adding each leaf', 'online tree diameter', 'longest path in a growing tree'],
  level: 'very hard',
  tags: ['tree', 'binary lifting', 'depth-first search'],
  topics: ['trees', 'graph-traversal'],
  about: 'A tree gets one new leaf after another. Say after each one how long the longest way between two nodes is by now.',

  task: [
    'A city builds an underground. It begins with station 0. After that one station opens at a time, and each new one is joined by one track to a station that is open already. `joinsAt[i]` says to which one station `i` is joined. Station 0 joins none, so `joinsAt[0]` is −1.',
    'From each station you can ride to each other one, and there is only one way without turning back. After each opening the newspaper wants to know: how many tracks has the longest ride now? Return these numbers in a list, beginning with 0 for station 0 alone.',
  ],
  call: {
    name: 'longestRides',
    takes: { joinsAt: { type: 'int[]', label: 'Joins station', min: -1, max: 19998, least: 1, upTo: 20000, most: 9 } },
    gives: 'int[]',
    valid({ joinsAt }) {
      if (joinsAt[0] !== -1) return 'Station 0 is the first one and joins none, so the list begins with −1.'
      const wrong = joinsAt.findIndex((p, i) => i > 0 && (p < 0 || p >= i))
      if (wrong > 0) return `Station ${wrong} has to join a station that is open already: a number from 0 to ${wrong - 1}.`
      return undefined
    },
  },
  examples: [
    { in: { joinsAt: [-1, 0, 1, 1, 3, 2, 0, 6, 1] }, out: [0, 1, 2, 2, 3, 4, 4, 5, 5], why: 'When station 5 opens beside station 2, you can ride 5, 2, 1, 3, 4: that is 4 tracks. Station 6 makes no ride longer, so the number stays 4. In the end the longest ride has 5 tracks, for example from station 4 to station 7.' },
    { in: { joinsAt: [-1, 0, 1, 2, 3] }, out: [0, 1, 2, 3, 4], why: 'Each new station is joined to the last one. The line grows at its end, and the longest ride grows by 1 each time.' },
    { in: { joinsAt: [-1, 0, 0, 0, 0] }, out: [0, 1, 2, 2, 2], why: 'All stations are joined to station 0. From one of them to another it is always 2 tracks, no matter how many open.' },
  ],
  limits: [
    { is: '1 to 20,000 stations', so: 'If each new station is measured against all others, that makes about 200 million rides.' },
  ],
  hints: [
    'All old rides stay as long as they were. So where does a ride have to begin, if it is longer than all before?',
    'Remember the two stations at the ends of the longest ride. How far is the new station from these two?',
    'Can a third station be farther away than both of them? Think of the middle of the longest ride: on which side of it is the new station?',
  ],
  asks: {
    views: { net: { type: 'graph', label: 'green: the longest ride' } },
    *steps({ joinsAt }) {
      const draw = plan(joinsAt), ride = (x, y) => { const { way } = between(joinsAt, x, y); return { good: pairsOf(way) } }
      yield { say: 'At first there is only station 0. There is nowhere to ride, so the first number is 0.', net: draw(1, { tone: { now: [0] } }) }
      yield { say: 'Station 1 opens, joined to station 0. The longest ride has 1 track now.', net: draw(2, { tone: { now: [1] }, paths: ride(1, 0) }) }
      yield { say: 'Stations 2 and 3 are joined to station 1. From one outer station to another it is 2 tracks.', net: draw(4, { tone: { now: [2, 3] }, paths: ride(3, 0) }) }
      yield { say: 'Station 4 is joined to station 3. From station 4 to station 0 it is 3 tracks, so the longest ride has grown.', net: draw(5, { tone: { now: [4] }, paths: ride(4, 0) }) }
      yield { say: 'Station 5 is joined to station 2. From there to station 4 it is 4 tracks. This ride does not touch station 0 at all.', net: draw(6, { tone: { now: [5] }, paths: ride(5, 4) }) }
      yield { say: 'Station 6 opens beside station 0. No ride from there is longer than 4 tracks, so the number stays 4.', net: draw(7, { tone: { bad: [6] }, paths: ride(5, 4) }) }
      yield { say: 'So it goes on up to station 8. The numbers after each opening are 0, 1, 2, 2, 3, 4, 4, 5 and 5.', net: draw(9, { paths: ride(4, 7) }) }
    },
  },
  cases: [
    { name: 'Only station 0', in: { joinsAt: [-1] } },
    { name: 'Two stations', in: { joinsAt: [-1, 0] } },
    { name: 'The line grows at both ends in turn', in: { joinsAt: [-1, 0, 0, 1, 2, 3, 4, 5] } },
    { name: 'Everything happens far from station 0', in: { joinsAt: [-1, 0, 1, 2, 2, 3, 4, 5, 6] } },
    { name: 'A new branch becomes the longest one', in: { joinsAt: [-1, 0, 1, 2, 1, 4, 5, 6, 7] } },
    { name: 'Two stations at each one', in: { joinsAt: range(0, 31).map((i) => (i - 1) >> 1) } },
    { name: 'A line of forty with short branches', in: { joinsAt: range(0, 40).map((i) => (i < 2 ? i - 1 : i % 2 ? i - 1 : i - 2)) } },
  ],
  large: [2000, 20000],
  random(r, n) {
    const count = n === undefined ? r.int(1, 9) : n, near = r.pick([2, 3, 1e9])
    return { joinsAt: r.list(count, (i) => (i ? r.int(Math.max(0, i - near), i - 1) : -1)) }
  },
  worst: (n) => ({ joinsAt: range(0, n).map((i) => i - 1) }),

  approaches: [
    {
      id: 'from-the-new-station-to-all',
      name: 'Ride from the new station to all others',
      time: 'O(n²)', space: 'O(n)',
      cost: 'The last station has 19,999 others to measure, the first ones have a few. For 20,000 stations that is about 200 million rides altogether.',
      idea: [
        'A new station changes none of the old rides. So if there is a longer ride now, it has to begin at the new station `i`. It is enough to measure from there to all others.',
        'Search outwards from station `i`: `line` lists the stations in the order in which you reach them, `tracks` holds how many tracks each one is away, −1 means not reached yet. The last one in the list is the farthest. `links` says which stations are joined.',
        '`longest` is the longest ride so far. If the farthest station is more tracks away, that is the new longest ride.',
      ],
      right: 'Every ride either has the new station at one end, or it was there before. A ride cannot only pass through the new station, because just one track leads there. The old rides are covered by `longest`, the new ones by the search.',
      use: 'With a few hundred stations, or if you want to see the distances from each new station anyway.',
      views: { net: { type: 'graph', label: 'tracks from the new station' }, rides: { type: 'row', label: 'longest ride after each station' } },
      *steps({ joinsAt }) {
        const draw = plan(joinsAt), n = joinsAt.length, out = [0], row = (tone) => ({ cells: range(0, n).map((i) => out[i] ?? ''), tone })
        let longest = 0
        yield { at: 'begin', say: 'Only station 0 is open. The longest ride has 0 tracks.', vars: { longest }, net: draw(1, { notes: [0], tone: { now: [0] } }), rides: row({ now: [0] }) }
        for (let i = 1; i < n; i++) {
          const ways = range(0, i + 1).map((v) => between(joinsAt, i, v).way), tracks = ways.map((w) => w.length - 1), most = Math.max(...tracks), far = tracks.indexOf(most), more = most > longest, old = longest
          longest = Math.max(longest, most); out.push(longest)
          const what = i === 1 ? 'Station 1 opens beside station 0. A longer ride has to begin at the new station, because the old ones stay as they are. ' : `Station ${i} opens beside station ${joinsAt[i]}. `
          const how = i === 1 ? 'So the longest one has 1 track now.' : `${tracks.filter((t) => t === most).length > 1 ? `The farthest stations are ${many(most, 'track')} away, for example station ${far}.` : `Station ${far} is the farthest, ${many(most, 'track')} away.`} ${more ? `That is more than ${old}, so the longest ride has ${longest} now.` : `The longest ride has ${old} already, so it stays.`}`
          yield { at: ['open', 'more'], say: what + how, vars: { i, longest }, net: draw(i + 1, { notes: tracks, tone: { now: [i], [more ? 'good' : 'pair']: [far] }, paths: { [more ? 'good' : 'pair']: pairsOf(ways[far]) } }), rides: row({ [more ? 'good' : 'now']: [i] }) }
        }
        yield { at: 'end', say: n === 1 ? 'No other station opens, so that is all.' : `All ${n} stations are open. Each time you had to measure to every station that was open.`, vars: { longest }, net: draw(n), rides: row({ good: range(0, n) }) }
        return out
      },
      code: {
        python: `
def longest_rides(joins_at):
    n = len(joins_at)
    links = [[] for _ in range(n)]
    longest = 0
    answer = [0]                              #@ begin
    for i in range(1, n):
        links[i].append(joins_at[i])          #@ open
        links[joins_at[i]].append(i)
        tracks = [-1] * n
        tracks[i] = 0
        line = [i]
        for v in line:
            for w in links[v]:
                if tracks[w] < 0:
                    tracks[w] = tracks[v] + 1
                    line.append(w)
        longest = max(longest, tracks[line[-1]])   #@ more
        answer.append(longest)
    return answer                             #@ end
`,
        js: `
function longestRides(joinsAt) {
  const n = joinsAt.length, links = Array.from({ length: n }, () => []);
  const tracks = new Int32Array(n), line = new Int32Array(n);
  let longest = 0;
  const answer = [0];                         //@ begin
  for (let i = 1; i < n; i++) {
    links[i].push(joinsAt[i]);                //@ open
    links[joinsAt[i]].push(i);
    tracks.fill(-1);
    tracks[i] = 0;
    line[0] = i;
    let end = 1;
    for (let k = 0; k < end; k++) {
      const v = line[k];
      for (let j = 0; j < links[v].length; j++) {
        const w = links[v][j];
        if (tracks[w] >= 0) continue;
        tracks[w] = tracks[v] + 1;
        line[end++] = w;
      }
    }
    longest = Math.max(longest, tracks[line[end - 1]]);   //@ more
    answer.push(longest);
  }
  return answer;                              //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] longestRides(int[] joinsAt) {
    int n = joinsAt.length, longest = 0;
    List<List<Integer>> links = new ArrayList<>();
    for (int i = 0; i < n; i++) links.add(new ArrayList<>());
    int[] tracks = new int[n], line = new int[n];
    int[] answer = new int[n];                       //@ begin
    for (int i = 1; i < n; i++) {
      links.get(i).add(joinsAt[i]);                  //@ open
      links.get(joinsAt[i]).add(i);
      Arrays.fill(tracks, -1);
      tracks[i] = 0;
      line[0] = i;
      int end = 1;
      for (int k = 0; k < end; k++) {
        int v = line[k];
        for (int w : links.get(v)) {
          if (tracks[w] >= 0) continue;
          tracks[w] = tracks[v] + 1;
          line[end++] = w;
        }
      }
      longest = Math.max(longest, tracks[line[end - 1]]);   //@ more
      answer[i] = longest;
    }
    return answer;                                   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> longestRides(const vector<int>& joinsAt) {
  int n = joinsAt.size(), longest = 0;
  vector<vector<int>> links(n);
  vector<int> answer = {0};                          //@ begin
  for (int i = 1; i < n; i++) {
    links[i].push_back(joinsAt[i]);                  //@ open
    links[joinsAt[i]].push_back(i);
    vector<int> tracks(n, -1), line = {i};
    tracks[i] = 0;
    for (size_t k = 0; k < line.size(); k++) {
      int v = line[k];
      for (int w : links[v]) {
        if (tracks[w] >= 0) continue;
        tracks[w] = tracks[v] + 1;
        line.push_back(w);
      }
    }
    longest = max(longest, tracks[line.back()]);     //@ more
    answer.push_back(longest);
  }
  return answer;                                     //@ end
}
`,
      },
    },
    {
      id: 'measure-to-the-two-ends',
      name: 'Measure only to the two ends',
      time: 'O(n · h)', space: 'O(n)',
      cost: 'Two rides per opening, each at most as long as the way over station 0. Here h is the largest distance from station 0. If all 20,000 stand in one line, that is still about 200 million tracks.',
      idea: [
        'Remember the longest ride with its two ends, `a` and `b`. When a new station opens, measure to these two only. No other station is farther away from it than the farther one of these two.',
        'If one of the two rides is longer than `longest`, it is the new longest one. The new station becomes the end `b`, and the old end to which this ride goes stays, as `a`. If both are equally far, either may stay. If neither is longer, nothing changes.',
        'The helper `tracks` measures from `x` to `y`. As long as they are different, the one with the larger number rides one track towards station 0. It opened later, so the smaller one cannot ride over it on its way to station 0. When both are at the same station, `count` holds the length of the way.',
      ],
      right: [
        'Why are two ends enough? Think of the middle of the longest ride. Its ends lie on different sides, so from the new station you reach at least one of them over the middle.',
        'And from the middle no station is farther away than this end, on whichever side, otherwise there would have been a longer ride before. A station on the new one’s own side is reached without the middle, which is shorter still. So no station is farther from the new one than `a` or `b`.',
        'It does not matter where the new station opens. It can make the ride longer even if it is not joined to one of the ends.',
      ],
      use: 'When the net spreads in all directions, so that no station is far from station 0. Then the rides are short, and nothing else has to be stored.',
      views: { net: { type: 'graph', label: 'violet: both ends, orange: new' }, rides: { type: 'row', label: 'longest ride after each station' } },
      *steps({ joinsAt }) {
        const draw = plan(joinsAt), n = joinsAt.length, out = [0], row = (tone) => ({ cells: range(0, n).map((i) => out[i] ?? ''), tone })
        let a = 0, b = 0, longest = 0, shown = false
        yield { at: 'begin', say: 'Only station 0 is open. It is both ends of the longest ride at once, and the ride has 0 tracks.', vars: { a, b, longest }, net: draw(1, { tone: { kept: [0] } }), rides: row({ now: [0] }) }
        for (let i = 1; i < n; i++) {
          const A = between(joinsAt, i, a).way, B = between(joinsAt, i, b).way, toA = A.length - 1, toB = B.length - 1, most = Math.max(toA, toB), ends = [...new Set([a, b])]
          // The first ride of three tracks or more in which both have to move is shown track by track
          const walk = shown ? undefined : ends.find((e) => { const { meet, way } = between(joinsAt, i, e); return way.length > 3 && meet !== e }), opens = `Station ${i} opens beside station ${joinsAt[i]}.`
          const both = ends.length === 1 ? `To station ${a} it is ${many(toA, 'track')}.` : `To end ${a} it is ${many(toA, 'track')}, to end ${b} it is ${toB}.`
          const look = (paths) => draw(i + 1, { tone: { now: [i], kept: ends }, paths })
          if (shown || (i > 4 && walk === undefined)) {
            const more = most > longest
            if (more) { a = toA >= toB ? a : b; b = i; longest = most }
            out.push(longest)
            yield { at: more ? ['toA', 'toB', 'grow'] : ['toA', 'toB', 'keep'], say: `${opens} ${more && toA === toB ? `${both.slice(0, -1)}, so either may stay.` : both} ${more ? `That is a new longest ride, with the ends ${a} and ${b}.` : `Neither is more than ${longest}, so nothing changes.`}`, vars: { i, a, b, longest }, net: draw(i + 1, { tone: { now: [i], kept: more ? [a] : ends }, paths: { pair: pairsOf(A), now: pairsOf(B) } }), rides: row({ [more ? 'good' : 'now']: [i] }) }
            continue
          }
          if (walk === undefined) yield { at: ['toA', 'toB'], say: `${opens} ${both}`, vars: { i, a, b, longest }, net: look({ pair: pairsOf(A), now: pairsOf(B) }), rides: row({ now: [i] }) }
          else {
            shown = true
            yield { at: walk === a ? [] : 'toA', say: `${opens} ${walk === a ? '' : `To end ${a} it is ${many(toA, 'track')}. `}How far is it to end ${walk}? Let us ride it track by track.`, vars: { i, a, b, longest }, net: look(walk === a ? {} : { pair: pairsOf(A) }), rides: row({ now: [i] }) }
            let x = i, y = walk, count = 0
            const used = []
            while (x !== y) {
              const goes = Math.max(x, y), to = joinsAt[goes], first = count === 0
              used.push([goes, to]); if (x > y) x = to; else y = to
              count++
              yield { at: 'ride', say: `${first ? `The one with the larger number rides towards station 0, from ${goes} to ${to}.` : `Now ${goes} is the larger number, so ride from there to ${to}.`} That makes ${many(count, 'track')}.${x === y ? ` Both are at station ${x}, so from ${i} to ${walk} it is ${count}.` : ''}`, vars: { i, a, b, longest, x, y, count }, net: draw(i + 1, { tone: { now: [x, y] }, paths: { now: [...used] } }) }
            }
            if (walk === a) yield { at: 'toB', say: `In the same way you find ${many(toB, 'track')} to end ${b}.`, vars: { i, a, b, longest }, net: look({ now: pairsOf(B) }) }
          }
          const old = longest
          if (most > longest) {
            const far = toA >= toB ? a : b
            longest = most; a = far; b = i
            out.push(longest)
            yield { at: ['grow', 'keep'], say: `${most} is more than ${old}, so the longest ride has ${most} now. ${i === 1 ? `It goes from station ${far} to the new station ${i}. Remember these two as its ends.` : `Its ends are station ${far} and the new station ${i}.`}`, vars: { i, a, b, longest }, net: draw(i + 1, { tone: { kept: [a, b] }, paths: { good: pairsOf(far === ends[0] ? A : B) } }), rides: row({ good: [i] }) }
          } else {
            out.push(longest)
            yield { at: 'keep', say: `Neither ride is longer than ${longest}. So the ends stay, and the longest ride has ${longest} as before.`, vars: { i, a, b, longest }, net: draw(i + 1, { tone: { now: [i], kept: ends }, paths: { good: pairsOf(between(joinsAt, a, b).way) } }), rides: row({ now: [i] }) }
          }
        }
        yield { at: 'end', say: n === 1 ? 'No other station opens, so that is all.' : `All ${n} stations are open. For each one you measured only to the two ends.`, vars: { a, b, longest }, net: draw(n, { tone: { kept: [a, b] }, paths: { good: pairsOf(between(joinsAt, a, b).way) } }), rides: row({ good: range(0, n) }) }
        return out
      },
      code: {
        python: `
def longest_rides(joins_at):
    def tracks(x, y):
        count = 0
        while x != y:
            if x > y:
                x = joins_at[x]
            else:
                y = joins_at[y]
            count += 1                        #@ ride
        return count

    a = b = longest = 0
    answer = [0]                              #@ begin
    for i in range(1, len(joins_at)):
        to_a = tracks(i, a)                   #@ toA
        to_b = tracks(i, b)                   #@ toB
        if max(to_a, to_b) > longest:
            longest = max(to_a, to_b)
            if to_b > to_a:
                a = b
            b = i                             #@ grow
        answer.append(longest)                #@ keep
    return answer                             #@ end
`,
        js: `
function longestRides(joinsAt) {
  function tracks(x, y) {
    let count = 0;
    while (x !== y) {
      if (x > y) x = joinsAt[x];
      else y = joinsAt[y];
      count++;                                //@ ride
    }
    return count;
  }

  let a = 0, b = 0, longest = 0;
  const answer = [0];                         //@ begin
  for (let i = 1; i < joinsAt.length; i++) {
    const toA = tracks(i, a);                 //@ toA
    const toB = tracks(i, b);                 //@ toB
    if (Math.max(toA, toB) > longest) {
      longest = Math.max(toA, toB);
      if (toB > toA) a = b;
      b = i;                                  //@ grow
    }
    answer.push(longest);                     //@ keep
  }
  return answer;                              //@ end
}
`,
        java: `
class Solution {
  static int[] longestRides(int[] joinsAt) {
    int a = 0, b = 0, longest = 0;
    int[] answer = new int[joinsAt.length];          //@ begin
    for (int i = 1; i < joinsAt.length; i++) {
      int toA = tracks(joinsAt, i, a);               //@ toA
      int toB = tracks(joinsAt, i, b);               //@ toB
      if (Math.max(toA, toB) > longest) {
        longest = Math.max(toA, toB);
        if (toB > toA) a = b;
        b = i;                                       //@ grow
      }
      answer[i] = longest;                           //@ keep
    }
    return answer;                                   //@ end
  }

  static int tracks(int[] joinsAt, int x, int y) {
    int count = 0;
    while (x != y) {
      if (x > y) x = joinsAt[x];
      else y = joinsAt[y];
      count++;                                       //@ ride
    }
    return count;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int tracks(const vector<int>& joinsAt, int x, int y) {
  int count = 0;
  while (x != y) {
    if (x > y) x = joinsAt[x];
    else y = joinsAt[y];
    count++;                                         //@ ride
  }
  return count;
}

vector<int> longestRides(const vector<int>& joinsAt) {
  int n = joinsAt.size(), a = 0, b = 0, longest = 0;
  vector<int> answer = {0};                          //@ begin
  for (int i = 1; i < n; i++) {
    int toA = tracks(joinsAt, i, a);                 //@ toA
    int toB = tracks(joinsAt, i, b);                 //@ toB
    if (max(toA, toB) > longest) {
      longest = max(toA, toB);
      if (toB > toA) a = b;
      b = i;                                         //@ grow
    }
    answer.push_back(longest);                       //@ keep
  }
  return answer;                                     //@ end
}
`,
      },
    },
    {
      id: 'two-ends-with-long-jumps',
      name: 'Two ends, measured with long jumps',
      time: 'O(n log n)', space: 'O(n log n)',
      cost: 'With 20,000 stations a table has at most 15 jumps, and measuring takes about 30 of them. So all rides together need about a million small steps in place of 200 million.',
      idea: [
        'As before you keep the two ends `a` and `b` and measure from each new station to these two. Only the measuring gets quicker.',
        '`depth` holds for each station how many tracks it is away from station 0. The ways from `x` and from `y` towards station 0 meet at some station `m`. From `x` to `m` it is depth of `x` minus depth of `m`, from `y` likewise. Together: depth of `x` plus depth of `y`, minus twice the depth of `m`.',
        'To find `m` quickly, each station has a small list `up`: where do you land after 1, 2, 4, 8 … tracks towards station 0? A new station puts its `jumps` together from the old ones, because a jump of 2 is a jump of 1 and one more from there.',
        'The helper `meet` first lets the deeper one jump to the depth of the other. If they are at the same station now, that is `m`. If not, both jump together, long jumps first, but only to different stations. Then `m` is one track farther on.',
      ],
      right: [
        'The ends are the same as in the way before, so the answers are the same. What is new is only how the tracks are counted.',
        'The jumps may never lead past `m`. If both land on the same station, it is `m` or lies beyond it, so this jump is left out and a shorter one is tried. In the end each of the two stands right before `m`. Any number of tracks can be made of 1, 2, 4, 8 …, so no station is out of reach.',
      ],
      use: 'When the net can grow into long lines, or when each number is wanted before the next station is known. Nothing has to be known in advance here.',
      views: { net: { type: 'graph', label: 'under each station: its depth' }, table: { type: 'grid', label: 'where jumps of 1, 2, 4 … tracks lead' } },
      *steps({ joinsAt }) {
        const draw = plan(joinsAt), n = joinsAt.length, depth = [0], up = [[]], out = [0]
        const deepest = Math.max(...range(0, n).map((v) => upward(joinsAt, v).length - 1)), jumps = range(0, 5).map((j) => 2 ** j).filter((j) => j <= Math.max(1, deepest))
        const table = (tone) => ({ rows: jumps.map((_, j) => range(0, n).map((v) => up[v]?.[j] ?? '')), left: jumps, top: range(0, n), tone })
        let a = 0, b = 0, longest = 0, shown = false
        yield { at: 'begin', say: 'Only station 0 is open. Its depth is 0, and there is nothing to jump to. It is both ends of the longest ride, which has 0 tracks.', vars: { a, b, longest }, net: draw(1, { notes: [0], tone: { kept: [0] } }), table: table() }
        for (let i = 1; i < n; i++) {
          const p = joinsAt[i]
          depth.push(depth[p] + 1)
          const list = [p]
          for (let j = 0; j < up[list[j]].length; j++) list.push(up[list[j]][j])
          up.push(list)
          const ends = [...new Set([a, b])], short = shown || i > 5
          if (!short) yield { at: ['open', 'jumps'], say: `Station ${i} opens beside station ${p}, so its depth is ${depth[p]} + 1 = ${depth[i]}. ${list.length === 1 ? `Its only jump leads there.` : `A jump of ${2 ** (list.length - 1)} leads to station ${list.at(-1)}: ${list.length === 2 ? `one track to station ${p}, and one more from there` : `${2 ** (list.length - 2)} tracks to station ${list.at(-2)}, and as many again from there`}.`}`, vars: { i, a, b, longest }, net: draw(i + 1, { notes: [...depth], tone: { now: [i], kept: ends }, paths: { now: [[i, p]] } }), table: table({ now: list.map((_, j) => [j, i]) }) }
          const one = between(joinsAt, i, a), two = between(joinsAt, i, b), toA = one.way.length - 1, toB = two.way.length - 1, most = Math.max(toA, toB), old = longest
          const sum = (end, r, d) => `To end ${end}${short ? ', meeting at' : ' the ways meet at'} ${r.meet}: ${depth[i]} + ${depth[end]} − 2 · ${depth[r.meet]} = ${d}.`
          // The first time that a jump of both is taken, the search for the meeting station is shown jump by jump
          for (const end of shown ? [] : ends) {
            const turns = trace(depth, up, i, end)
            if (!turns.some((t) => t.taken)) continue
            shown = true
            const pic = (x, y, paths = {}) => ({ net: draw(i + 1, { notes: [...depth], tone: { now: [...new Set([x, y])] }, paths }) })
            yield { at: 'level', say: `Where do the ways of station ${i} and end ${end} towards station 0 meet? ${turns.level ? `Station ${turns.level.from} is deeper, so it jumps to depth ${depth[turns.x]} first: station ${turns.level.to}.` : `Both have depth ${depth[i]}, so neither has to jump first.`}`, vars: { i, a, b, longest, x: turns.x, y: turns.y }, ...pic(turns.x, turns.y), table: table() }
            for (const t of turns) yield { at: t.taken ? ['same', 'jump'] : 'same', say: t.taken ? `A jump of ${t.size} leads to stations ${t.toX} and ${t.toY}. They are different, so the ways have not met yet: jump.` : `A jump of ${t.size} would take both to station ${t.toX}. That can be too far already, so leave it out.`, vars: { i, a, b, longest, x: t.taken ? t.toX : t.x, y: t.taken ? t.toY : t.y }, ...(t.taken ? pic(t.toX, t.toY, { now: [...pairsOf(between(joinsAt, t.x, t.toX).way), ...pairsOf(between(joinsAt, t.y, t.toY).way)] }) : pic(t.x, t.y)), table: table({ [t.taken ? 'good' : 'bad']: [[t.j, t.x], [t.j, t.y]] }) }
            yield { at: 'met', say: `No jump is left. One track farther on, both ways are at station ${turns.meet}. There they meet.`, vars: { i, a, b, longest, x: turns.x2, y: turns.y2 }, ...pic(turns.x2, turns.y2, { good: [[turns.x2, turns.meet], [turns.y2, turns.meet]] }), table: table({ good: [[0, turns.x2], [0, turns.y2]] }) }
            break
          }
          let change
          if (most > longest) { const far = toA >= toB ? a : b; change = ['grow', 'keep']; longest = most; a = far; b = i } else change = 'keep'
          out.push(longest)
          const says = `${short ? `Station ${i} opens beside station ${p}, depth ${depth[i]}. ${sum(ends[0], one, toA)} ${sum(ends[1], two, toB)}` : i === 1 ? `The ways meet at station 0. Add both depths, minus twice the depth of the meeting station: 1 + 0 − 2 · 0 = 1.` : `${sum(ends[0], one, toA)} ${ends.length > 1 ? sum(ends[1], two, toB) : ''}`} ${most > old ? `More than ${old}: the ends are now ${a} and ${b}.` : `No more than ${old}.`}`
          yield { at: short ? ['jumps', 'measure', [change].flat()[0]] : ['measure', ...[change].flat()], say: says, vars: { i, a, b, longest }, net: draw(i + 1, { notes: [...depth], tone: { now: [i], kept: ends }, paths: { pair: pairsOf(one.way), now: pairsOf(two.way) } }), table: table(short ? { now: list.map((_, j) => [j, i]) } : undefined) }
        }
        yield { at: 'end', say: `The longest rides after each opening: ${and(out)}.`, vars: { a, b, longest }, net: draw(n, { notes: [...depth], tone: { kept: [a, b] }, paths: { good: pairsOf(between(joinsAt, a, b).way) } }), table: table() }
        return out
      },
      code: {
        python: `
def longest_rides(joins_at):
    depth, up = [0], [[]]

    def meet(x, y):
        if depth[x] < depth[y]:               #@ level
            x, y = y, x
        for j in range(len(up[x]) - 1, -1, -1):
            if depth[x] - 2 ** j >= depth[y]:
                x = up[x][j]
        if x == y:
            return x
        for j in range(len(up[x]) - 1, -1, -1):
            if j < len(up[x]) and up[x][j] != up[y][j]:   #@ same
                x, y = up[x][j], up[y][j]     #@ jump
        return up[x][0]                       #@ met

    def tracks(x, y):
        return depth[x] + depth[y] - 2 * depth[meet(x, y)]

    a = b = longest = 0
    answer = [0]                              #@ begin
    for i in range(1, len(joins_at)):
        depth.append(depth[joins_at[i]] + 1)  #@ open
        jumps, j = [joins_at[i]], 0
        while j < len(up[jumps[j]]):
            jumps.append(up[jumps[j]][j])
            j += 1
        up.append(jumps)                      #@ jumps

        to_a, to_b = tracks(i, a), tracks(i, b)   #@ measure
        if max(to_a, to_b) > longest:
            longest = max(to_a, to_b)
            if to_b > to_a:
                a = b
            b = i                             #@ grow
        answer.append(longest)                #@ keep
    return answer                             #@ end
`,
        js: `
function longestRides(joinsAt) {
  const depth = [0], up = [[]];

  function meet(x, y) {
    if (depth[x] < depth[y]) [x, y] = [y, x];   //@ level
    for (let j = up[x].length - 1; j >= 0; j--) {
      if (depth[x] - 2 ** j >= depth[y]) x = up[x][j];
    }
    if (x === y) return x;
    for (let j = up[x].length - 1; j >= 0; j--) {
      if (j < up[x].length && up[x][j] !== up[y][j]) {   //@ same
        x = up[x][j];                         //@ jump
        y = up[y][j];
      }
    }
    return up[x][0];                          //@ met
  }
  const tracks = (x, y) => depth[x] + depth[y] - 2 * depth[meet(x, y)];

  let a = 0, b = 0, longest = 0;
  const answer = [0];                         //@ begin
  for (let i = 1; i < joinsAt.length; i++) {
    depth.push(depth[joinsAt[i]] + 1);        //@ open
    const jumps = [joinsAt[i]];
    for (let j = 0; j < up[jumps[j]].length; j++) {
      jumps.push(up[jumps[j]][j]);
    }
    up.push(jumps);                           //@ jumps

    const toA = tracks(i, a), toB = tracks(i, b);   //@ measure
    if (Math.max(toA, toB) > longest) {
      longest = Math.max(toA, toB);
      if (toB > toA) a = b;
      b = i;                                  //@ grow
    }
    answer.push(longest);                     //@ keep
  }
  return answer;                              //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] longestRides(int[] joinsAt) {
    int n = joinsAt.length, a = 0, b = 0, longest = 0;
    int[] depth = new int[n];
    List<List<Integer>> up = new ArrayList<>();
    up.add(new ArrayList<>());
    int[] answer = new int[n];                       //@ begin
    for (int i = 1; i < n; i++) {
      depth[i] = depth[joinsAt[i]] + 1;              //@ open
      List<Integer> jumps = new ArrayList<>();
      jumps.add(joinsAt[i]);
      for (int j = 0; j < up.get(jumps.get(j)).size(); j++) {
        jumps.add(up.get(jumps.get(j)).get(j));
      }
      up.add(jumps);                                 //@ jumps

      int toA = tracks(depth, up, i, a), toB = tracks(depth, up, i, b);   //@ measure
      if (Math.max(toA, toB) > longest) {
        longest = Math.max(toA, toB);
        if (toB > toA) a = b;
        b = i;                                       //@ grow
      }
      answer[i] = longest;                           //@ keep
    }
    return answer;                                   //@ end
  }

  static int tracks(int[] depth, List<List<Integer>> up, int x, int y) {
    return depth[x] + depth[y] - 2 * depth[meet(depth, up, x, y)];
  }

  static int meet(int[] depth, List<List<Integer>> up, int x, int y) {
    if (depth[x] < depth[y]) return meet(depth, up, y, x);   //@ level
    for (int j = up.get(x).size() - 1; j >= 0; j--) {
      if (depth[x] - (1 << j) >= depth[y]) x = up.get(x).get(j);
    }
    if (x == y) return x;
    for (int j = up.get(x).size() - 1; j >= 0; j--) {
      if (j >= up.get(x).size()) continue;
      int nextX = up.get(x).get(j), nextY = up.get(y).get(j);
      if (nextX != nextY) {                          //@ same
        x = nextX;                                   //@ jump
        y = nextY;
      }
    }
    return up.get(x).get(0);                         //@ met
  }
}
`,
        cpp: `
#include <algorithm>
#include <utility>
#include <vector>
using namespace std;

vector<int> longestRides(const vector<int>& joinsAt) {
  vector<int> depth = {0};
  vector<vector<int>> up = {vector<int>()};

  auto meet = [&](int x, int y) {
    if (depth[x] < depth[y]) swap(x, y);             //@ level
    for (int j = (int)up[x].size() - 1; j >= 0; j--) {
      if (depth[x] - (1 << j) >= depth[y]) x = up[x][j];
    }
    if (x == y) return x;
    for (int j = (int)up[x].size() - 1; j >= 0; j--) {
      if (j < (int)up[x].size() && up[x][j] != up[y][j]) {   //@ same
        x = up[x][j];                                //@ jump
        y = up[y][j];
      }
    }
    return up[x][0];                                 //@ met
  };
  auto tracks = [&](int x, int y) { return depth[x] + depth[y] - 2 * depth[meet(x, y)]; };

  int a = 0, b = 0, longest = 0;
  vector<int> answer = {0};                          //@ begin
  for (int i = 1; i < (int)joinsAt.size(); i++) {
    depth.push_back(depth[joinsAt[i]] + 1);          //@ open
    vector<int> jumps = {joinsAt[i]};
    for (size_t j = 0; j < up[jumps[j]].size(); j++) {
      jumps.push_back(up[jumps[j]][j]);
    }
    up.push_back(jumps);                             //@ jumps

    int toA = tracks(i, a), toB = tracks(i, b);      //@ measure
    if (max(toA, toB) > longest) {
      longest = max(toA, toB);
      if (toB > toA) a = b;
      b = i;                                         //@ grow
    }
    answer.push_back(longest);                       //@ keep
  }
  return answer;                                     //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Lets the ride grow only when the station joins one of the two ends',
      js: `
function longestRides(joinsAt) {
  let a = 0, b = 0, longest = 0;
  return joinsAt.map((p, i) => {
    if (i > 0 && (p === a || p === b)) { longest++; if (p === a) a = i; else b = i; }
    return longest;
  });
}
`,
    },
    {
      name: 'Measures only from station 0',
      js: `
function longestRides(joinsAt) {
  const depth = [];
  let longest = 0;
  return joinsAt.map((p, i) => { depth.push(i ? depth[p] + 1 : 0); longest = Math.max(longest, depth[i]); return longest; });
}
`,
    },
    {
      name: 'Adds the two largest distances from station 0',
      js: `
function longestRides(joinsAt) {
  const depth = [];
  let one = 0, two = 0;
  return joinsAt.map((p, i) => {
    const d = i ? depth[p] + 1 : 0;
    depth.push(d);
    if (d > one) { two = one; one = d; } else if (d > two) two = d;
    return one + two;
  });
}
`,
    },
    {
      name: 'Keeps the nearer one of the two ends',
      js: `
function longestRides(joinsAt) {
  const tracks = (x, y) => { let c = 0; while (x !== y) { if (x > y) x = joinsAt[x]; else y = joinsAt[y]; c++; } return c; };
  let a = 0, b = 0, longest = 0;
  return joinsAt.map((p, i) => {
    if (i === 0) return 0;
    const toA = tracks(i, a), toB = tracks(i, b);
    if (Math.max(toA, toB) > longest) { longest = Math.max(toA, toB); if (toA > toB) a = i; else b = i; }
    return longest;
  });
}
`,
    },
  ],
  mistakes: [
    { title: 'Waiting for a station at one of the ends', text: 'Several rides can be the longest at the same time, but you only remember one of them. A station beside another end makes the ride longer too. So always measure to both ends, wherever the new station opens.', wrong: 'Lets the ride grow only when the station joins one of the two ends', shows: { joinsAt: [-1, 0, 0, 0, 3] } },
    { title: 'Thinking that each ride begins at station 0', text: 'Station 0 is only the oldest one. As soon as lines leave it in two directions, a ride can go through it and on. It may be longer than any ride that begins there.', wrong: 'Measures only from station 0', shows: { joinsAt: [-1, 0, 0] } },
    { title: 'Adding two distances without looking where the ways meet', text: 'If both stations lie on the same branch, their ways to station 0 share a part. This part does not belong to the ride between them, but it was counted twice, once from each side. So take it off twice.', wrong: 'Adds the two largest distances from station 0', shows: { joinsAt: [-1, 0, 1] } },
    { title: 'Keeping the wrong end', text: 'The new ride goes from the new station to the farther end. So this one has to stay, and the nearer one is forgotten.', wrong: 'Keeps the nearer one of the two ends', shows: { joinsAt: [-1, 0, 1, 2] } },
  ],
  questions: [
    { q: 'Can the longest ride grow by more than 1 at once?', a: 'No. A ride from the new station begins with the one track to its neighbour. The rest of it was there before, so it was not longer than the longest ride.' },
    { q: 'Where is the middle of the net?', a: 'In the middle of the longest ride. When the ride grows, the middle moves half a track towards the new station: from a station to the middle of a track, and the next time to the station at that end of the track where the ride grew. That can be the old one again. When the ride stays, the middle stays too.' },
    { q: 'What if two rides are equally long?', a: 'Keep either of them. All longest rides go through the same middle, so for each new station the ends of one are as good as the ends of the other.' },
    { q: 'What if only the last number is wanted?', a: 'Then you need no jumps. Search from any station to the farthest one, and from there once more to the farthest one. This second distance is the longest ride of the finished net.' },
    { q: 'What if stations are closed again?', a: 'If always the newest one closes, keep the two ends of every step beside its answer, and go back to them. If any outer station may close, two ends are not enough any more: with the end you also lose what you knew about the longest ride, and a larger structure is needed.' },
    { q: 'What if the tracks have different lengths?', a: 'Keep `depth` for the jumps and store the length of the way to station 0 in a second list. Only `tracks` adds and subtracts these lengths. All the rest stays, as long as no length is negative. Then the longest ride can grow by the whole length of the new track.' },
  ],
  related: ['height-for-every-root', 'longest-way-in-a-tree-with-lengths', 'common-ancestor-for-many-pairs', 'distance-between-many-pairs', 'k-th-node-above'],
}
