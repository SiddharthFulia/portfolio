const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const many = (n, what) => (n === 1 ? `1 ${what}` : `${n} ${what}s`)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
// The different songs in order
const songsOf = (wishes) => [...new Set(wishes.flat())].sort((a, b) => a - b)
const row = (wishes) => wishes.map(([a, b]) => `${a}|${b}`)

export default {
  rank: 15004,
  title: 'Play one of two songs for each guest',
  known: ['union-find', 'pseudoforest'],
  also: ['most different values when one of each pair is taken', 'edges against vertices in each component', 'one choice from every pair'],
  level: 'medium',
  sections: ['hashing', 'greedy'],
  parts: { 'graph-search': 'union-find', hashing: 'inside-other-methods' },
  tags: ['union-find', 'graph', 'counting'],
  topics: ['dsu', 'graphs'],
  about: 'Every guest names two songs, and you play one of them. Choose so that as many different songs as possible are heard.',

  task: [
    'At a party every guest names two songs, and for each guest you play one of the two. Which one is up to you.',
    'The list `wishes` holds a pair `[a, b]` for each guest. Songs are known by their numbers. Somebody may name the same song twice, and several guests may have the same wishes.',
    'Return how many different songs can be heard at most.',
  ],
  call: {
    name: 'mostSongs',
    takes: { wishes: { type: 'int[][]', label: 'Wishes (two songs each)', min: 1, max: 400000, least: 1, upTo: 200000, most: 8 } },
    gives: 'int',
    valid: ({ wishes }) => (wishes.some((c) => c.length !== 2) ? 'Each guest needs two songs, such as [5, 2].' : undefined),
  },
  examples: [
    { in: { wishes: [[5, 2], [8, 2], [6, 1], [5, 8], [8, 5], [6, 9]] }, out: 5, why: 'The first, the second and the fourth guest get the songs 2, 8 and 5. The fifth one has nothing new to add. The third and the last one name 1, 6 and 9, but for two guests only two of them are played. That makes 5 of the 6 songs.' },
    { in: { wishes: [[4, 4], [4, 7]] }, out: 2, why: 'For the first guest it can only be song 4. So the second one is free to get the 7.' },
    { in: { wishes: [[3, 12], [12, 3], [3, 12]] }, out: 2, why: 'Three guests, but together they name only two different songs.' },
  ],
  limits: [
    { is: '1 to 200,000 guests', so: 'Trying both songs for each guest doubles the work with every guest. Already 40 guests can be served in a trillion ways.' },
    { is: 'Each song is a number from 1 to 400,000', so: 'Small enough to keep one entry for every possible song.' },
  ],
  hints: [
    'Draw a point for each song and a line for each guest, between the two songs of the wish. Playing one of them means that the line belongs to one of its two ends.',
    'Look at the points that hang together. How many different songs can be heard at most from a group with 5 songs and 4 guests? And with 5 songs and 5 guests?',
    'Read the wishes one by one. Each group of songs keeps in mind whether one of them is still unheard. What does a new wish do to that?',
  ],
  asks: {
    views: { wishes: { type: 'grid', look: 'table', label: 'six guests, one in each column' } },
    *steps({ wishes }) {
      const draw = (say, tone = {}) => ({ say, wishes: { rows: [wishes.map((c) => c[0]), wishes.map((c) => c[1])], left: ['one', 'other'], tone } })
      yield draw('Six guests, one in each column. Each of them names two songs.')
      yield draw('If everybody gets the upper song, you hear 5, 8, 6, 5, 8 and 6. That is a poor choice: only three different songs.', { now: range(0, 6).map((i) => [0, i]) })
      yield draw('For each guest you may take the other song instead. But nobody gets both.', { bad: [[0, 0], [1, 0]] })
      yield draw('Take the lower song for the first guest and for the last one. Now 2, 8, 6, 5 and 9 are heard. The fifth guest brings the 8 once more, which does not count.', { good: [[1, 0], [0, 1], [0, 2], [0, 3], [1, 5]], gone: [[0, 4]] })
      yield draw('A sixth song is not possible here. Asked for is only how many there are: 5.', { good: [[1, 0], [0, 1], [0, 2], [0, 3], [1, 5]], gone: [[0, 4]] })
    },
  },
  hidden: [
    { name: 'A single guest', in: { wishes: [[9, 1]] }, breaks: 'Counting the songs that are named instead of those that are played. Two are named, but for one guest you play only one.' },
    { name: 'The same song named twice', in: { wishes: [[5, 5]] }, breaks: 'Leaving out guests who name one song twice, or taking one less for every group. For this guest you play the 5, there is no choice.', catches: ['Skips guests who name one song twice', 'Takes one less in every group'] },
    { name: 'Two guests, the same wishes', in: { wishes: [[3, 7], [3, 7]] }, breaks: 'Throwing out doubles first. Two guests with the same wishes can get both songs, one alone cannot.', catches: ['Throws out wishes that are alike', 'Takes one less in every group'] },
    { name: 'The third guest meets two', in: { wishes: [[2, 1], [3, 1], [2, 3]] }, breaks: 'Choosing once and for all. The first two guests get 2 and 3, and the third one finds both of them played, although the 1 is still unheard.', catches: ['Takes the first song that is not heard yet'] },
    { name: 'Many guests here, few there', in: { wishes: [[1, 2], [2, 1], [1, 2], [6, 7]] }, breaks: 'Comparing all songs with all guests at once. One guest too many for 1 and 2 cannot help the 6 and the 7.', catches: ['Counts all songs, at most as many as guests'] },
    { name: 'Two full groups meet', in: { wishes: [[1, 1], [2, 2], [1, 2]] }, breaks: 'Believing that a guest between two groups always brings a new song. Both songs are heard before this one comes.', catches: ['Counts every guest who joins two groups'] },
    { name: 'A full group meets an open one', in: { wishes: [[4, 4], [4, 6], [6, 8], [9, 8], [4, 9], [6, 9]] }, breaks: 'Forgetting after a join that a group is full. The second, third and fourth guest bring 6, 8 and 9, so the last two add nothing.', catches: ['Counts every guest who joins two groups'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Comparing all songs with all guests. Some groups have a guest too many, and others have to leave a song out.', catches: ['Counts all songs, at most as many as guests', 'Takes the first song that is not heard yet'] },
    { name: 'Largest size, one long row', size: 200000, make: (r, n) => ({ wishes: range(0, Math.ceil(n / 20)).flatMap((b) => r.shuffle(range(20 * b + 1, Math.min(n, 20 * b + 20) + 1))).map((x) => (r.chance(0.5) ? [x, x + 1] : [x + 1, x])) }), want: ({ wishes }) => wishes.length, breaks: 'Walking through a group by recursion. All 200,001 songs hang on one thread, and the stack is not that deep.', catches: ['Takes the first song that is not heard yet'] },
    { name: 'Largest size, a full ring, then more', size: 200000, make: 'worst', want: ({ wishes }) => wishes.length >> 1, breaks: 'Asking guests to switch until a song is free. 100,000 guests too many go round the whole ring of 100,000 songs, all for nothing.', catches: ['ask-for-the-other-song'] },
    { name: 'Largest size, all wishes alike', size: 200000, make: (r, n) => ({ wishes: Array.from({ length: n }, () => [400000, 1]) }), want: () => 2, breaks: 'One less for every group, or throwing out doubles. There are two songs and far more than two guests, so both can be heard.', catches: ['Takes one less in every group', 'Throws out wishes that are alike'] },
  ],
  random(r, n = r.int(1, 8)) {
    const most = n > 8 ? Math.min(400000, 2 * n) : r.int(2, 9)
    return { wishes: r.list(n, () => [r.int(1, most), r.int(1, most)]) }
  },
  worst(n) {
    const ring = Math.max(1, n >> 1)
    return { wishes: range(0, n).map((i) => (i < ring ? [i + 1, ((i + 1) % ring) + 1] : [1, Math.min(2, ring)])) }
  },

  approaches: [
    {
      id: 'ask-for-the-other-song',
      name: 'Ask the guests in the way to switch',
      time: 'O(n²)', space: 'O(n + V)',
      cost: 'V is the largest number of a song. For one new guest, everybody before may have to be asked. That is rare, but with 100,000 guests too many it adds up to billions of steps.',
      idea: [
        'Take the guests one after the other. If one of the two songs is not heard yet, play it for this guest.',
        'If a song is heard already, ask the guest who gets it whether the other song would do instead. If that one is heard as well, ask the guest who gets that, and so on. Once a free song turns up, all guests on this way switch, and the first song is free for the new guest.',
        'There is never a choice on this way, because each guest has just one other song. So it either ends at a free song or comes back to where it has been. Then try the other song of the new guest, and if that fails too, this guest adds nothing.',
      ],
      right: 'When all guests on a way switch, nothing is lost: every song that was heard is still heard, and one more. When both ways run into a circle, all songs on them are heard, and each for a guest whose other song is among them too. So these guests together with the new one name fewer different songs than there are guests. One of them has to add nothing, whatever you choose, and it does not matter which.',
      use: 'When you also have to say which song each guest gets. It is quick as long as few guests add nothing.',
      views: { wishes: { type: 'row', label: 'wishes' }, heard: { type: 'graph', directed: true, label: 'arrows point to the song that is played' } },
      *steps({ wishes }) {
        const nodes = songsOf(wishes), at = new Map(nodes.map((x, i) => [x, i])), playedFor = new Map(), idle = []
        const arrow = (x) => { const [a, b] = wishes[playedFor.get(x)]; return [at.get(a + b - x), at.get(x)] }
        const draw = (mark, say, i, tone = {}, hot = []) => ({
          at: mark, say, vars: { heard: playedFor.size },
          wishes: { cells: row(wishes), tone: { now: i >= 0 && i < wishes.length ? [i] : [], kept: range(0, i).filter((k) => !idle.includes(k)), gone: [...idle] } },
          heard: { nodes, edges: [...playedFor.keys()].map(arrow), tone: { good: [...playedFor.keys()].map((x) => at.get(x)), ...tone }, paths: { now: hot } },
        })
        yield draw('begin', 'A point for each song. Nothing is played yet, so no song is heard.', -1)
        for (const [i, wish] of wishes.entries()) {
          let done = false
          for (const song of wish) {
            const way = [], tried = new Set()
            let x = song
            while (playedFor.has(x) && !tried.has(x)) { tried.add(x); way.push(x); const [a, b] = wishes[playedFor.get(x)]; x = a + b - x }
            if (playedFor.has(x)) continue
            if (way.length) yield draw('follow', way.length > 1 ? `Wish ${row([wish])}: ${song} is heard already. Ask the guests on the way, one after the other: ${list(way.slice(1))} ${way.length > 2 ? 'are' : 'is'} heard too, but ${x} is free.` : `Wish ${row([wish])}: ${song} is heard already. But the guest who gets it has also named the ${x}, and that one is free.`, i, { now: [at.get(x)], pair: way.map((y) => at.get(y)) }, way.map(arrow))
            let guest = i, y = song
            const switched = []
            while (guest !== undefined) { const old = playedFor.get(y); playedFor.set(y, guest); switched.push(y); guest = old; if (guest !== undefined) y = wishes[guest][0] + wishes[guest][1] - y }
            yield draw(way.length ? ['switch', 'play'] : 'play', way.length ? `${way.length > 1 ? `These ${way.length} guests switch` : 'This guest switches'}. Now ${x} is heard, and ${song} is free for the wish ${row([wish])}. That makes ${playedFor.size} songs.` : `Wish ${row([wish])}: ${song === wish[0] ? '' : `for the ${wish[0]} nobody can switch, but `}${song} is not heard yet. Play it.`, i, { now: [at.get(song)] }, switched.map(arrow))
            done = true
            break
          }
          if (!done) {
            idle.push(i)
            yield draw('stuck', `Wish ${row([wish])}: back along the arrows from ${wish[0] === wish[1] ? wish[0] : `${wish[0]} and from ${wish[1]}`} you only go round in a circle. There all songs are heard, so this guest adds nothing.`, i, { bad: [at.get(wish[0]), at.get(wish[1])] })
          }
        }
        yield draw('end', `All guests are served. ${many(playedFor.size, 'different song')} can be heard.`, wishes.length)
        return playedFor.size
      },
      code: {
        python: `
def most_songs(wishes):
    size = max(max(wish) for wish in wishes) + 1
    played_for = [-1] * size                 #@ begin
    tried = [-1] * size                      #@ begin
    heard = 0                                #@ begin
    for i, wish in enumerate(wishes):
        for song in wish:
            x = song
            while played_for[x] >= 0 and tried[x] != i:  #@ follow
                tried[x] = i                 #@ follow
                x = sum(wishes[played_for[x]]) - x       #@ follow
            if played_for[x] >= 0:           #@ stuck
                continue                     #@ stuck
            guest, x = i, song
            while guest >= 0:
                played_for[x], guest = guest, played_for[x]  #@ play
                if guest >= 0:
                    x = sum(wishes[guest]) - x  #@ switch
            heard += 1                       #@ play
            break
    return heard                             #@ end
`,
        js: `
function mostSongs(wishes) {
  const size = wishes.reduce((most, [a, b]) => Math.max(most, a, b), 0) + 1;
  const playedFor = Array(size).fill(-1);            //@ begin
  const tried = Array(size).fill(-1);                //@ begin
  let heard = 0;                                     //@ begin
  for (let i = 0; i < wishes.length; i++) {
    for (const song of wishes[i]) {
      let x = song;
      while (playedFor[x] >= 0 && tried[x] !== i) {  //@ follow
        tried[x] = i;                                //@ follow
        const wish = wishes[playedFor[x]];           //@ follow
        x = wish[0] + wish[1] - x;                   //@ follow
      }
      if (playedFor[x] >= 0) continue;               //@ stuck
      let guest = i;
      x = song;
      while (guest >= 0) {
        const old = playedFor[x];
        playedFor[x] = guest;                        //@ play
        guest = old;
        if (guest >= 0) x = wishes[guest][0] + wishes[guest][1] - x;  //@ switch
      }
      heard++;                                       //@ play
      break;
    }
  }
  return heard;                                      //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int mostSongs(int[][] wishes) {
    int size = 0;
    for (int[] wish : wishes) size = Math.max(size, Math.max(wish[0], wish[1]) + 1);
    int[] playedFor = new int[size], tried = new int[size];
    Arrays.fill(playedFor, -1);                        //@ begin
    Arrays.fill(tried, -1);                            //@ begin
    int heard = 0;                                     //@ begin
    for (int i = 0; i < wishes.length; i++) {
      for (int song : wishes[i]) {
        int x = song;
        while (playedFor[x] >= 0 && tried[x] != i) {   //@ follow
          tried[x] = i;                                //@ follow
          int[] wish = wishes[playedFor[x]];           //@ follow
          x = wish[0] + wish[1] - x;                   //@ follow
        }
        if (playedFor[x] >= 0) continue;               //@ stuck
        int guest = i;
        x = song;
        while (guest >= 0) {
          int old = playedFor[x];
          playedFor[x] = guest;                        //@ play
          guest = old;
          if (guest >= 0) x = wishes[guest][0] + wishes[guest][1] - x;  //@ switch
        }
        heard++;                                       //@ play
        break;
      }
    }
    return heard;                                      //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int mostSongs(const vector<vector<int>>& wishes) {
  int size = 0;
  for (const auto& wish : wishes) size = max(size, max(wish[0], wish[1]) + 1);
  vector<int> playedFor(size, -1), tried(size, -1);  //@ begin
  int heard = 0;                                     //@ begin
  for (int i = 0; i < (int)wishes.size(); i++) {
    for (int song : wishes[i]) {
      int x = song;
      while (playedFor[x] >= 0 && tried[x] != i) {   //@ follow
        tried[x] = i;                                //@ follow
        const auto& wish = wishes[playedFor[x]];     //@ follow
        x = wish[0] + wish[1] - x;                   //@ follow
      }
      if (playedFor[x] >= 0) continue;               //@ stuck
      int guest = i;
      x = song;
      while (guest >= 0) {
        int old = playedFor[x];
        playedFor[x] = guest;                        //@ play
        guest = old;
        if (guest >= 0) x = wishes[guest][0] + wishes[guest][1] - x;  //@ switch
      }
      heard++;                                       //@ play
      break;
    }
  }
  return heard;                                      //@ end
}
`,
      },
    },
    {
      id: 'count-each-group',
      name: 'Count songs and guests in each group',
      time: 'O(n + V)', space: 'O(n + V)',
      cost: 'V is the largest number of a song, 400,000 at most. Every song is entered once and every guest is met from both songs, so about a million small steps in all.',
      idea: [
        'Take the songs as points and the guests as lines between them. Songs that hang together form a group, and no guest belongs to two groups. So each group can be solved on its own.',
        'Inside a group there are two bounds. No more songs can be heard than it has, and no more than it has guests. The smaller of the two can always be reached, so it is enough to count both.',
        'A group without any circle has one guest less than songs, and one song stays unheard. A single circle is enough, and all of them can be heard.',
      ],
      right: 'A group without a circle is a tree. Choose any song to stay unheard: for each guest play the song that lies farther away from it, and all others are heard. If the group has a circle, let its guests take the songs of the circle one after the other all the way round, and for the guests outside of it play the song that is farther from the circle. Then nothing stays unheard. Guests left over do no harm.',
      use: 'When all wishes are known from the start. The two bounds are also the quickest way to explain the answer to somebody.',
      views: { graph: { type: 'graph', label: 'songs, and the guests as lines' } },
      *steps({ wishes }) {
        const nodes = songsOf(wishes), at = new Map(nodes.map((x, i) => [x, i])), edges = wishes.map(([a, b]) => [at.get(a), at.get(b)]), reached = new Set(), full = [], left = []
        let heard = 0
        const draw = (mark, say, vars, now = []) => ({ at: mark, say, vars: { ...vars, heard }, graph: { nodes, edges, tone: { now, good: [...full], kept: [...left] } } })
        yield draw('near', `Each guest is a line between two songs: ${many(wishes.length, 'line')}, ${many(nodes.length, 'point')}.`, {})
        for (const start of nodes) {
          if (reached.has(start)) continue
          const group = [start], waiting = [start]
          reached.add(start)
          while (waiting.length) { const x = waiting.pop(); for (const [a, b] of wishes) for (const [p, q] of [[a, b], [b, a]]) if (p === x && !reached.has(q)) { reached.add(q); group.push(q); waiting.push(q) } }
          const own = wishes.filter(([a]) => group.includes(a)).length, can = Math.min(group.length, own), places = group.map((x) => at.get(x))
          yield draw('walk', group.length > 1 ? `Begin at ${start} and follow the lines. They lead to ${list(group.slice(1).sort((a, b) => a - b))}, and to no other song.` : `From ${start} no line leads to another song. It is a group of its own.`, { songs: group.length, ends: 2 * own }, places)
          heard += can
          ;(own >= group.length ? full : left).push(...places)
          yield draw('count', `${many(group.length, 'song')} and ${many(own, 'guest')}: ${own < group.length ? `each guest adds one, so ${own ? `${can} can be heard and one is left over` : 'nothing can be heard'}.` : `enough for ${group.length > 1 ? `all ${group.length}` : 'it'}${own > group.length ? `, ${many(own - group.length, 'guest')} too many` : ''}.`}`, { songs: group.length, ends: 2 * own })
        }
        yield draw('end', `All groups together: ${many(heard, 'different song')} can be heard.`, {})
        return heard
      },
      code: {
        python: `
def most_songs(wishes):
    size = max(max(wish) for wish in wishes) + 1
    near = [[] for _ in range(size)]         #@ near
    for a, b in wishes:                      #@ near
        near[a].append(b)                    #@ near
        near[b].append(a)                    #@ near

    reached = [False] * size
    heard = 0
    for start in range(size):
        if reached[start]:
            continue
        reached[start] = True                #@ walk
        waiting = [start]                    #@ walk
        songs = ends = 0
        while waiting:                       #@ walk
            x = waiting.pop()                #@ walk
            songs += 1                       #@ walk
            ends += len(near[x])             #@ walk
            for y in near[x]:                #@ walk
                if not reached[y]:
                    reached[y] = True
                    waiting.append(y)
        heard += min(songs, ends // 2)       #@ count
    return heard                             #@ end
`,
        js: `
function mostSongs(wishes) {
  const size = wishes.reduce((most, [a, b]) => Math.max(most, a, b), 0) + 1;
  const near = Array.from({ length: size }, () => []);    //@ near
  for (const [a, b] of wishes) {                          //@ near
    near[a].push(b);                                      //@ near
    near[b].push(a);                                      //@ near
  }

  const reached = Array(size).fill(false);
  let heard = 0;
  for (let start = 0; start < size; start++) {
    if (reached[start]) continue;
    reached[start] = true;                                //@ walk
    const waiting = [start];                              //@ walk
    let songs = 0, ends = 0;
    while (waiting.length > 0) {                          //@ walk
      const x = waiting.pop();                            //@ walk
      songs++;                                            //@ walk
      ends += near[x].length;                             //@ walk
      for (const y of near[x]) {                          //@ walk
        if (!reached[y]) {
          reached[y] = true;
          waiting.push(y);
        }
      }
    }
    heard += Math.min(songs, ends / 2);                   //@ count
  }
  return heard;                                           //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int mostSongs(int[][] wishes) {
    int size = 0;
    for (int[] wish : wishes) size = Math.max(size, Math.max(wish[0], wish[1]) + 1);
    List<List<Integer>> near = new ArrayList<>();         //@ near
    for (int x = 0; x < size; x++) near.add(new ArrayList<>(2));
    for (int[] wish : wishes) {                           //@ near
      near.get(wish[0]).add(wish[1]);                     //@ near
      near.get(wish[1]).add(wish[0]);                     //@ near
    }

    boolean[] reached = new boolean[size];
    int heard = 0;
    for (int start = 0; start < size; start++) {
      if (reached[start]) continue;
      reached[start] = true;                              //@ walk
      Deque<Integer> waiting = new ArrayDeque<>();        //@ walk
      waiting.push(start);                                //@ walk
      int songs = 0, ends = 0;
      while (!waiting.isEmpty()) {                        //@ walk
        int x = waiting.pop();                            //@ walk
        songs++;                                          //@ walk
        ends += near.get(x).size();                       //@ walk
        for (int y : near.get(x)) {                       //@ walk
          if (!reached[y]) {
            reached[y] = true;
            waiting.push(y);
          }
        }
      }
      heard += Math.min(songs, ends / 2);                 //@ count
    }
    return heard;                                         //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int mostSongs(const vector<vector<int>>& wishes) {
  int size = 0;
  for (const auto& wish : wishes) size = max(size, max(wish[0], wish[1]) + 1);
  vector<vector<int>> near(size);             //@ near
  for (const auto& wish : wishes) {           //@ near
    near[wish[0]].push_back(wish[1]);         //@ near
    near[wish[1]].push_back(wish[0]);         //@ near
  }

  vector<bool> reached(size, false);
  int heard = 0;
  for (int start = 0; start < size; start++) {
    if (reached[start]) continue;
    reached[start] = true;                    //@ walk
    vector<int> waiting{start};               //@ walk
    int songs = 0, ends = 0;
    while (!waiting.empty()) {                //@ walk
      int x = waiting.back();                 //@ walk
      waiting.pop_back();                     //@ walk
      songs++;                                //@ walk
      ends += near[x].size();                 //@ walk
      for (int y : near[x]) {                 //@ walk
        if (!reached[y]) {
          reached[y] = true;
          waiting.push_back(y);
        }
      }
    }
    heard += min(songs, ends / 2);            //@ count
  }
  return heard;                               //@ end
}
`,
      },
    },
    {
      id: 'one-spare-song',
      name: 'Each group has one song to spare, or none',
      time: 'O(n + V)', space: 'O(V)',
      cost: 'Each guest costs two short climbs, which are practically constant because small groups are hung below large ones. With V up to 400,000 that is about a million steps, and no list of neighbours is needed.',
      idea: [
        'Before the first guest every song is a group of its own, and that one song is unheard: each group has **one to spare**.',
        'A guest puts the groups of both songs together, and their spare songs as well. If there is at least one spare now, the guest uses it up, and one more song is heard. If there is none, the guest adds nothing.',
        'So nobody has to know who gets which song. Union-find keeps the groups, and the top of each group remembers how many spare songs are left. That is always 1 or 0.',
      ],
      right: 'What a group has to spare is the number of its songs minus how many of them its guests can bring. A guest between two groups adds both counts and takes one away, if there is anything to take. Two groups without a circle have 1 and 1 to spare, so 1 stays. Once a group has a circle its spare is 0 and never grows again, because everything can be heard there. So the total always equals the smaller of songs and guests, added up over the groups.',
      use: 'When wishes come in one after the other and you want the count after each of them.',
      views: { wishes: { type: 'row', label: 'wishes' }, groups: { type: 'sets', label: 'groups of songs, with what they spare' } },
      *steps({ wishes }) {
        const names = songsOf(wishes), at = new Map(names.map((x, i) => [x, i])), parent = range(0, names.length), size = parent.map(() => 1), spare = parent.map(() => 1), idle = []
        let heard = 0
        const draw = (mark, say, i, tone = {}) => ({
          at: mark, say, vars: { heard },
          wishes: { cells: row(wishes), tone: { now: i >= 0 && i < wishes.length ? [i] : [], kept: range(0, i).filter((k) => !idle.includes(k)), gone: [...idle] } },
          groups: { parent, names, notes: Object.fromEntries(parent.flatMap((q, x) => (q === x ? [[x, spare[x] ? '1 spare' : 'all heard']] : []))), tone },
        })
        const top = (x) => { while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x] } return x }
        yield draw('begin', `${many(names.length, 'song')}, and none is heard yet. Each is a group of its own with one song to spare.`, -1)
        for (const [i, [a, b]] of wishes.entries()) {
          let p = top(at.get(a)), q = top(at.get(b))
          const marks = ['look'], had = spare[p] + (p === q ? 0 : spare[q]), two = p !== q
          if (two) { if (size[p] < size[q]) [p, q] = [q, p]; parent[q] = p; size[p] += size[q]; spare[p] += spare[q]; marks.push('join') }
          if (spare[p] > 0) { spare[p]--; heard++; marks.push('play') } else idle.push(i)
          const where = two ? `Wish ${row([[a, b]])} joins the groups of ${a} and ${b}` : a === b ? `Wish ${row([[a, b]])} names the ${a} twice` : `Wish ${row([[a, b]])}: both songs are in one group already`
          const then = had === 2 ? 'Two spare songs, the guest takes one, 1 stays.' : had === 1 ? (two ? 'Only one of them had a song to spare. The guest takes it, and now all can be heard.' : 'The guest takes the last spare song. Now all can be heard.') : 'Nothing is left to spare, so this guest adds nothing.'
          yield draw(marks, `${where}. ${then}`, i, { [had ? 'now' : 'bad']: [at.get(a), at.get(b)] })
        }
        yield draw('end', `${many(heard, 'guest')} found a spare song, so ${many(heard, 'different song')} can be heard.`, wishes.length)
        return heard
      },
      code: {
        python: `
def most_songs(wishes):
    most = max(max(wish) for wish in wishes)
    parent = list(range(most + 1))           #@ begin
    size = [1] * (most + 1)                  #@ begin
    spare = [1] * (most + 1)                 #@ begin

    def top(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    heard = 0
    for a, b in wishes:
        p, q = top(a), top(b)                #@ look
        if p != q:
            if size[p] < size[q]:
                p, q = q, p
            parent[q] = p                    #@ join
            size[p] += size[q]               #@ join
            spare[p] += spare[q]             #@ join
        if spare[p] > 0:
            spare[p] -= 1                    #@ play
            heard += 1                       #@ play
    return heard                             #@ end
`,
        js: `
function mostSongs(wishes) {
  const most = wishes.reduce((m, [a, b]) => Math.max(m, a, b), 0);
  const parent = Array.from({ length: most + 1 }, (_, x) => x);    //@ begin
  const size = Array(most + 1).fill(1);                            //@ begin
  const spare = Array(most + 1).fill(1);                           //@ begin

  function top(x) {
    while (parent[x] !== x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  }

  let heard = 0;
  for (const [a, b] of wishes) {
    let p = top(a), q = top(b);              //@ look
    if (p !== q) {
      if (size[p] < size[q]) [p, q] = [q, p];
      parent[q] = p;                         //@ join
      size[p] += size[q];                    //@ join
      spare[p] += spare[q];                  //@ join
    }
    if (spare[p] > 0) {
      spare[p]--;                            //@ play
      heard++;                               //@ play
    }
  }
  return heard;                              //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int[] parent;

  static int top(int x) {
    while (parent[x] != x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  }

  static int mostSongs(int[][] wishes) {
    int most = 0;
    for (int[] wish : wishes) most = Math.max(most, Math.max(wish[0], wish[1]));
    parent = new int[most + 1];
    for (int x = 0; x <= most; x++) parent[x] = x;    //@ begin
    int[] size = new int[most + 1], spare = new int[most + 1];
    Arrays.fill(size, 1);                             //@ begin
    Arrays.fill(spare, 1);                            //@ begin

    int heard = 0;
    for (int[] wish : wishes) {
      int p = top(wish[0]), q = top(wish[1]);         //@ look
      if (p != q) {
        if (size[p] < size[q]) {
          int t = p; p = q; q = t;
        }
        parent[q] = p;                                //@ join
        size[p] += size[q];                           //@ join
        spare[p] += spare[q];                         //@ join
      }
      if (spare[p] > 0) {
        spare[p]--;                                   //@ play
        heard++;                                      //@ play
      }
    }
    return heard;                                     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <utility>
#include <vector>
using namespace std;

int top(vector<int>& parent, int x) {
  while (parent[x] != x) {
    parent[x] = parent[parent[x]];
    x = parent[x];
  }
  return x;
}

int mostSongs(const vector<vector<int>>& wishes) {
  int most = 0;
  for (const auto& wish : wishes) most = max(most, max(wish[0], wish[1]));
  vector<int> parent(most + 1), size(most + 1, 1);    //@ begin
  vector<int> spare(most + 1, 1);                     //@ begin
  iota(parent.begin(), parent.end(), 0);              //@ begin

  int heard = 0;
  for (const auto& wish : wishes) {
    int p = top(parent, wish[0]), q = top(parent, wish[1]);    //@ look
    if (p != q) {
      if (size[p] < size[q]) swap(p, q);
      parent[q] = p;                                  //@ join
      size[p] += size[q];                             //@ join
      spare[p] += spare[q];                           //@ join
    }
    if (spare[p] > 0) {
      spare[p]--;                                     //@ play
      heard++;                                        //@ play
    }
  }
  return heard;                                       //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the first song that is not heard yet',
      js: `
function mostSongs(wishes) {
  const heard = new Set();
  for (const [a, b] of wishes) heard.add(heard.has(a) ? b : a);
  return heard.size;
}
`,
    },
    {
      name: 'Counts all songs, at most as many as guests',
      js: `
function mostSongs(wishes) {
  const all = new Set();
  for (const [a, b] of wishes) { all.add(a); all.add(b); }
  return Math.min(all.size, wishes.length);
}
`,
    },
    {
      name: 'Takes one less in every group',
      js: `
function mostSongs(wishes) {
  const parent = new Map();
  const top = (x) => { while (parent.get(x) !== x) { parent.set(x, parent.get(parent.get(x))); x = parent.get(x); } return x; };
  let heard = 0;
  for (const [a, b] of wishes) {
    if (!parent.has(a)) parent.set(a, a);
    if (!parent.has(b)) parent.set(b, b);
    const p = top(a), q = top(b);
    if (p !== q) { parent.set(q, p); heard++; }
  }
  return heard;
}
`,
    },
    {
      name: 'Counts every guest who joins two groups',
      js: `
function mostSongs(wishes) {
  const parent = new Map(), full = new Set();
  const top = (x) => { while (parent.get(x) !== x) { parent.set(x, parent.get(parent.get(x))); x = parent.get(x); } return x; };
  let heard = 0;
  for (const [a, b] of wishes) {
    if (!parent.has(a)) parent.set(a, a);
    if (!parent.has(b)) parent.set(b, b);
    const p = top(a), q = top(b);
    if (p !== q) { parent.set(q, p); heard++; }
    else if (!full.has(p)) { full.add(p); heard++; }
  }
  return heard;
}
`,
    },
    {
      name: 'Throws out wishes that are alike',
      js: `
function mostSongs(wishes) {
  const parent = new Map(), spare = new Map(), known = new Set();
  const top = (x) => { while (parent.get(x) !== x) { parent.set(x, parent.get(parent.get(x))); x = parent.get(x); } return x; };
  let heard = 0;
  for (const [a, b] of wishes) {
    const key = a < b ? a + ' ' + b : b + ' ' + a;
    if (known.has(key)) continue;
    known.add(key);
    for (const x of [a, b]) if (!parent.has(x)) { parent.set(x, x); spare.set(x, 1); }
    const p = top(a), q = top(b);
    let left = spare.get(p);
    if (p !== q) { parent.set(q, p); left += spare.get(q); }
    if (left > 0) { left--; heard++; }
    spare.set(p, left);
  }
  return heard;
}
`,
    },
    {
      name: 'Skips guests who name one song twice',
      js: `
function mostSongs(wishes) {
  const parent = new Map(), spare = new Map();
  const top = (x) => { while (parent.get(x) !== x) { parent.set(x, parent.get(parent.get(x))); x = parent.get(x); } return x; };
  let heard = 0;
  for (const [a, b] of wishes) {
    if (a === b) continue;
    for (const x of [a, b]) if (!parent.has(x)) { parent.set(x, x); spare.set(x, 1); }
    const p = top(a), q = top(b);
    let left = spare.get(p);
    if (p !== q) { parent.set(q, p); left += spare.get(q); }
    if (left > 0) { left--; heard++; }
    spare.set(p, left);
  }
  return heard;
}
`,
    },
  ],
  mistakes: [
    { title: 'Deciding for each guest at once', text: 'Which song is the better one can turn out only many guests later. Either allow guests to switch later on, or count what a group can bring without deciding at all.', wrong: 'Takes the first song that is not heard yet', shows: { wishes: [[2, 1], [3, 1], [2, 3]] } },
    { title: 'One bound for everything', text: 'The smaller of “how many songs” and “how many guests” is right for one group, but not for all of them together. Guests who are too many in one group cannot help in another.', wrong: 'Counts all songs, at most as many as guests', shows: { wishes: [[1, 2], [1, 2], [2, 1], [6, 7]] } },
    { title: 'Overlooking the circles', text: 'A group of songs loses one only as long as its guests form a tree. As soon as one guest closes a circle, all of them can be heard.', wrong: 'Takes one less in every group', shows: { wishes: [[3, 7], [7, 3]] } },
    { title: 'Losing the mark when groups join', text: 'That a group is full has to survive a join, and it has to be read from the top of the group. A guest between two full groups adds nothing.', wrong: 'Counts every guest who joins two groups', shows: { wishes: [[1, 1], [2, 2], [1, 2]] } },
    { title: 'Tidying up too much', text: 'Equal wishes and guests who name one song twice look like noise. But a second guest with the same wishes can get the other song, and a song that is named twice makes sure that nothing in its group stays unheard.', wrong: 'Skips guests who name one song twice', shows: { wishes: [[4, 4], [4, 7]] } },
  ],
  questions: [
    { q: 'Why is a guest a line and not a point?', a: 'A guest names exactly two songs, just as a line has two ends. So the songs become the points, and everything known about groups, trees and circles can be used.' },
    { q: 'Is this not a matching problem?', a: 'Yes: each song looks for a guest of its own. A general matching takes far longer. Here every guest has only two songs, and that makes counting the groups enough.' },
    { q: 'How do I get the song for each guest, not only the count?', a: 'Take the first way, which always knows who gets what. Or peel the groups: if only one guest names a song, it does no harm to play it for this guest. Fix that, take the guest away and go on. What is left at the end are circles and guests too many.' },
    { q: 'Why can a group never have two songs to spare?', a: 'A connected group with k songs has at least k − 1 guests, or it would fall apart. So at most one song stays without a guest of its own.' },
    { q: 'What changes if everybody names three songs?', a: 'Then a guest is no line any more and the groups say too little. You need a real matching between guests and songs, for example the one by Hopcroft and Karp.' },
  ],
  related: ['is-this-network-a-tree', 'most-pairs-between-two-sides', 'link-that-closes-a-circle', 'count-connected-groups'],
}
