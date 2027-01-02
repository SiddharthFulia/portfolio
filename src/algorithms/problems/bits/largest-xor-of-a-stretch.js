const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const widthOf = (xs) => Math.max(3, Math.max(...xs).toString(2).length)
const bitsOf = (x, width) => [...x.toString(2).padStart(width, '0')].map(Number)
const worthOf = (width) => range(0, width).map((c) => 2 ** (width - 1 - c))
const ones = (x, width, r) => bitsOf(x, width).flatMap((b, c) => (b ? [[r, c]] : []))
const listed = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : `${xs[0]}`)
const have = (xs) => `${listed(xs)} ${xs.length > 1 ? 'have' : 'has'}`
const readingsOf = (posts) => posts.reduce((list, post) => [...list, list.at(-1) ^ post], [0])
const between = (i, j) => (j === i + 1 ? `post ${j} alone flips` : j === i + 2 ? `the posts ${i + 1} and ${j} flip` : `the posts ${i + 1} to ${j} flip`)

export default {
  rank: 634,
  title: 'Largest XOR of a stretch',
  known: ['Prefix XOR'],
  also: ['maximum subarray xor', 'largest xor subarray', 'maximum xor of a contiguous subarray'],
  level: 'hard',
  sections: ['search-trees'],
  tags: ['bit tricks', 'prefix sums', 'divide and conquer', 'greedy'],
  topics: ['divide-conquer', 'arrays'],
  about: 'In a list of numbers, find the run of neighbours that gives the largest result when you combine it with XOR.',

  task: [
    'A test train passes signal posts. In its cab is a panel with lamps worth 1, 2, 4, 8 and so on. Every post flips a fixed group of them: those that are off go on, and those that are on go off. For each post, `posts` holds the sum of the lamps it flips.',
    'The driver may switch the panel on at any time, and then all lamps are dark. After one or more posts she reads it once: the lamps that are on, added up. Return the largest number she can read. So you look for a stretch of neighbouring numbers whose XOR, written `^`, is as large as possible.',
  ],
  call: {
    name: 'largestReading',
    takes: { posts: { type: 'int[]', label: 'Lamps of the posts', min: 0, max: 1000000000, least: 1, upTo: 50000, most: 5 } },
    gives: 'int',
  },
  examples: [
    { in: { posts: [12, 5, 16, 8, 1] }, out: 29, why: 'Switch the panel on after the first post and read it after the fourth: 5 ^ 16 ^ 8 is 29. One post more makes it 28, and with the first post it is 17.' },
    { in: { posts: [5, 1, 2] }, out: 6, why: 'All three together: 5 ^ 1 ^ 2 is 6. Only 5 and 2 would give 7, but the 1 stands between them.' },
    { in: { posts: [3, 3] }, out: 3, why: 'One of the posts alone. Both together switch everything off again.' },
  ],
  limits: [
    { is: '1 to 50,000 posts', so: 'That makes up to 1.25 billion stretches. In a quick language that takes a second or two, in a slow one half a minute or more.' },
    { is: 'Numbers from 0 to 1,000,000,000', so: 'These are at most 30 lamps. It would be good to need only one round for each lamp.' },
  ],
  hints: [
    'Leave the panel on from the start, and write down what it shows after each post. How do you get from two of these readings to what the posts between them flip?',
    'Do not forget the reading before the first post. Now the question is which two readings differ the most, and the highest lamp counts more than all others together.',
    'Put the readings with the highest lamp on one heap, and those without it on another. The best two come from different heaps. What does the next lamp do with the two heaps?',
  ],
  asks: {
    views: { bits: { type: 'grid', label: 'the lamps each post flips, and the panel' } },
    *steps({ posts }) {
      const draw = (say, stretch, look) => {
        const sum = stretch.reduce((x, r) => x ^ posts[r], 0)
        return { say, bits: { rows: [...posts.map((x) => bitsOf(x, 5)), stretch.length ? bitsOf(sum, 5) : Array(5).fill('')], top: worthOf(5), left: [...posts.map((_, i) => `post ${i + 1}`), 'panel'], tone: { now: stretch.flatMap((r) => ones(posts[r], 5, r)), [look]: ones(sum, 5, 5) } } }
      }
      yield draw('The train passes five posts. A 1 is a lamp that this post flips. The first one flips the lamps 8 and 4, that is 12.', [0], 'pair')
      yield draw('Switch the panel on before post 1 and read it after post 2. The lamp 4 went on and off again. The panel shows 9.', [0, 1], 'pair')
      yield draw('Switch it on later, after post 1. Then the posts 2 to 4 light the lamps 16, 8, 4 and 1. That is 29.', [1, 2, 3], 'good')
      yield draw('One post more puts out the lamp 1 again, and 28 is left. So longer is not always better.', [1, 2, 3, 4], 'bad')
      yield draw('No other stretch shows more. Return 29, the reading, and not the posts.', [1, 2, 3], 'good')
    },
  },
  hidden: [
    { name: 'A single post', in: { posts: [1] }, breaks: 'Code that forgets the dark panel at the start.', catches: ['Forgets the dark panel at the start'] },
    { name: 'A post that flips nothing', in: { posts: [0] }, breaks: 'Code that takes it for granted that there is more than one. Here there is just one.' },
    { name: 'Two posts, the second alone is best', in: { posts: [4, 6] }, breaks: 'Code that tries only stretches from the first post.', catches: ['Tries only stretches from the first post'] },
    { name: 'The best is not from the start', in: { posts: [1, 3] }, breaks: 'Code that tries only stretches from the first post.', catches: ['Tries only stretches from the first post'] },
    { name: 'Two stretches are nearly as good', in: { posts: [5, 28, 4] }, breaks: 'Code that begins again when a post alone is better.', catches: ['Forgets the dark panel at the start', 'Begins again when a post alone is better'] },
    { name: 'All posts are the same', in: { posts: [9, 9, 9, 9] }, breaks: 'A start value that is not quite right, such as 1 where nothing has been counted yet.' },
    { name: 'The whole line is best', in: { posts: [1, 2, 4, 8, 16] }, breaks: 'Code that forgets the dark panel at the start.', catches: ['Forgets the dark panel at the start'] },
    { name: 'A good beginning is in the way', in: { posts: [2, 3, 6] }, breaks: 'Code that begins again when a post alone is better, or that forgets the dark panel at the start.', catches: ['Forgets the dark panel at the start', 'Begins again when a post alone is better'] },
    { name: 'The highest lamp is flipped twice', in: { posts: [3, 16, 9, 20, 6] }, breaks: 'Code that takes any posts, not only neighbours.', catches: ['Tries only stretches from the first post', 'Begins again when a post alone is better', 'Takes any posts, not only neighbours'] },
    { name: 'The largest numbers', in: { posts: [1000000000, 73741823, 536870911, 1] }, breaks: 'Code that forgets the dark panel at the start.', catches: ['Forgets the dark panel at the start'] },
    { name: 'Random, size 50,000', size: 50000, make: 'random', breaks: 'Ways that are right but too slow. “Try every beginning with every end” runs out of time here in Python.', catches: ['every-stretch: python', 'Tries only stretches from the first post', 'Begins again when a post alone is better'], near: ['every-stretch: js, java, cpp'] },
    { name: 'Hardest, size 50,000', size: 50000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Try every beginning with every end” runs out of time here in Python.', catches: ['every-stretch: python'], near: ['every-stretch: js, java, cpp'] },
  ],
  random: (r, n) => ({ posts: n ? r.ints(n, 0, 1000000000) : r.ints(r.int(1, 5), 0, 31) }),
  // The highest lamp is flipped rarely and the next 13 never, so the heaps stay whole for a long time
  worst: (n) => ({ posts: range(0, n).map((i) => ((i * 7919) % 65536) + (i % 977 ? 0 : 536870912)) }),

  approaches: [
    {
      id: 'every-stretch',
      name: 'Try every beginning with every end',
      time: 'O(n²)', space: 'O(1)',
      cost: 'n · (n + 1) / 2 stretches with one `^` for each. For 50,000 posts that is 1.25 billion.',
      idea: [
        'Switch the panel on before some post, and let the train pass one post after the other to the end of the line. After each post compare the reading with the best one so far.',
        'Then do the same again from the next post.',
      ],
      right: 'Every stretch has one first and one last post, and all such pairs are tried. `panel` always holds the XOR from the first post up to the current one, so each stretch needs only one more step.',
      use: 'For up to a few thousand posts, and to check the faster way.',
      views: { bits: { type: 'grid', label: 'the lamps each post flips, and the panel' } },
      *steps({ posts }) {
        const width = widthOf([...readingsOf(posts), ...posts]), n = posts.length, line = (r) => range(0, width).map((c) => [r, c])
        let best = 0
        const draw = (at, say, vars, stretch, panel, look) => ({ at, say, vars: { best, ...vars }, bits: { rows: [...posts.map((x) => bitsOf(x, width)), panel === null ? Array(width).fill('') : bitsOf(panel, width)], top: worthOf(width), left: [...posts.map((_, i) => `post ${i + 1}`), 'panel'], tone: panel === null ? {} : { gone: range(0, n).filter((r) => !stretch.includes(r)).flatMap(line), now: stretch.flatMap((r) => ones(posts[r], width, r)), [look]: ones(panel, width, n) } } })
        yield draw('begin', 'Nothing has been read yet, so the best is 0. Try every stretch of posts.', {}, [], null)
        for (let first = 0; first < n; first++) {
          let panel = 0
          for (let last = first; last < n; last++) {
            panel ^= posts[last]
            const better = panel > best
            if (better) best = panel
            yield draw(better ? ['read', 'better'] : 'read', `${first === last ? `Post ${first + 1} alone` : last === first + 1 ? `The posts ${first + 1} and ${last + 1}` : `The posts ${first + 1} to ${last + 1}`}: the panel shows ${panel}. ${better ? 'That is the best so far.' : `The best stays ${best}.`}`, { panel }, range(first, last + 1), panel, better ? 'good' : 'pair')
          }
        }
        yield draw('done', `Every stretch was tried. The largest reading is ${best}.`, {}, [], null)
        return best
      },
      code: {
        python: `
def largest_reading(posts):
    best = 0                                      #@ begin
    for first in range(len(posts)):
        panel = 0
        for last in range(first, len(posts)):
            panel ^= posts[last]                  #@ read
            if panel > best:
                best = panel                      #@ better
    return best                                   #@ done
`,
        js: `
function largestReading(posts) {
  let best = 0;                                   //@ begin
  for (let first = 0; first < posts.length; first++) {
    let panel = 0;
    for (let last = first; last < posts.length; last++) {
      panel ^= posts[last];                       //@ read
      if (panel > best) best = panel;             //@ better
    }
  }
  return best;                                    //@ done
}
`,
        java: `
class Solution {
  static int largestReading(int[] posts) {
    int best = 0;                                 //@ begin
    for (int first = 0; first < posts.length; first++) {
      int panel = 0;
      for (int last = first; last < posts.length; last++) {
        panel ^= posts[last];                     //@ read
        if (panel > best) best = panel;           //@ better
      }
    }
    return best;                                  //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int largestReading(const vector<int>& posts) {
  int best = 0;                                   //@ begin
  for (size_t first = 0; first < posts.size(); first++) {
    int panel = 0;
    for (size_t last = first; last < posts.size(); last++) {
      panel ^= posts[last];                       //@ read
      if (panel > best) best = panel;             //@ better
    }
  }
  return best;                                    //@ done
}
`,
      },
    },
    {
      id: 'two-heaps-of-readings',
      name: 'Compare readings, heap against heap',
      time: 'O(n · b)', space: 'O(n)', growth: false,
      cost: 'b is the number of lamps, 30 here. A reading lies on one heap at most, so each lamp needs one look at up to n + 1 readings.',
      idea: [
        'Leave the panel on all the time, and note what it shows at the start and after each post. Take two of these readings. A lamp that is different in them was flipped by the posts in between, all others are as before. So `reading ^ reading` is the XOR of a stretch, and you look for the two readings that differ the most.',
        'Go through the lamps from the highest one down. Those readings that have it go on one heap, those without it on another: the best two come from different heaps. At the next lamp each heap falls into two parts, on and off. Put together what differs: on from one heap with off from the other, and the other way round. Pairs of heaps that do not differ are dropped, but only if some other pair does.',
      ],
      right: [
        'A lamp is worth more than all lower ones together. So if any two readings that are still left differ in it, the best two do as well, and it is safe to drop all that do not.',
        'And nothing else gets lost: two readings that differ in all lamps chosen so far always lie on two heaps that belong together. The highest lamp needs no test. The start was dark, so as soon as this lamp is on once, there are readings with it and without it.',
      ],
      use: 'As a short way without a tree. The first part, from stretches to pairs of readings, is worth remembering for itself: it helps with every operation that can be undone, such as plus and `^`.',
      views: { bits: { type: 'grid', label: 'the panel at the start and after each post' } },
      *steps({ posts }) {
        const all = readingsOf(posts), width = widthOf(all), worth = worthOf(width), rows = all.length, blank = Array(width + 1).fill('')
        const line = (r) => range(0, width + 1).map((c) => [r, c]), names = [...all.map((_, i) => (i ? `post ${i}` : 'start')), 'best']
        const draw = (at, say, vars, shown, best, tone) => ({ at, say, vars, bits: { rows: [...all.map((x, r) => (r < shown ? [...bitsOf(x, width), x] : blank)), best === null ? blank : [...bitsOf(best, width), best]], top: [...worth, 'sum'], left: names, tone } })
        const values = (heap) => heap.map((r) => all[r])
        yield draw('begin', 'Switch the panel on before the first post and leave it on. At the start it is dark, and that is the reading 0.', {}, 1, null, { now: line(0) })
        for (const [i, post] of posts.entries()) yield draw('read', `Post ${i + 1} flips ${post}. The panel goes from ${all[i]} to ${all[i + 1]}.`, {}, i + 2, null, { pair: ones(all[i], width, i), now: ones(all[i + 1], width, i + 1) })
        const top = Math.max(...all)
        if (!top) {
          yield draw(['top', 'dark'], 'The panel was dark all the time. No stretch can show more than 0.', {}, rows, 0, {})
          return 0
        }
        let c = width - top.toString(2).length, best = worth[c]
        yield draw('top', `Where two readings differ, the posts between them have flipped. So look for the two that differ the most. The highest lamp that was ever on is ${worth[c]}.`, {}, rows, null, { now: range(0, rows).filter((r) => all[r] & worth[c]).map((r) => [r, c]) })
        const on = (heap) => heap.filter((r) => all[r] & worth[c]), off = (heap) => heap.filter((r) => !(all[r] & worth[c])), cells = (heap) => heap.map((r) => [r, c])
        let pairs = [[on(range(0, rows)), off(range(0, rows))]]
        yield draw('heaps', `Make two heaps. With the lamp ${worth[c]}: ${listed(values(pairs[0][0]))}. Without it: ${listed(values(pairs[0][1]))}. The best two readings come from different heaps.`, { best }, rows, best, { now: cells(pairs[0][0]), pair: cells(pairs[0][1]), good: [[rows, c]] })
        const gone = () => { const left = new Set(pairs.flat(2)); return range(0, rows).filter((r) => !left.has(r)) }
        for (c++; c < width; c++) {
          const apart = [], lamp = worth[c]
          for (const [a, b] of pairs) {
            const made = [[on(a), off(b)], [off(a), on(b)]].filter(([x, y]) => x.length && y.length)
            apart.push(...made)
            const [x, y] = made[0] ?? [], first = made.length && on(a).length && off(b).length
            const say = !made.length ? `The lamp ${lamp} is ${on(a).length ? 'on' : 'off'} in ${listed(values(a))}, and in ${listed(values(b))} too. These two heaps do not differ there.`
              : `The lamp ${lamp}: ${first ? `${have(values(x))} it, ${have(values(y))} not` : `${have(values(y))} it, ${have(values(x))} not`}. ${made.length > 1 ? `And ${have(values(made[1][1]))} it, ${have(values(made[1][0]))} not. That makes two pairs of heaps.` : 'So these can go together.'}`
            yield draw('split', say, { best }, rows, best, { gone: gone().flatMap(line), now: cells(a), pair: cells(b) })
          }
          if (apart.length) {
            const before = pairs.flat(2).length
            best |= lamp
            pairs = apart
            const lost = before - pairs.flat(2).length
            yield draw('on', `So the lamp ${lamp} can be on, and the best grows to ${best}. ${lost ? `${lost === 1 ? 'One reading has' : `${lost} readings have`} no partner for it and ${lost === 1 ? 'drops' : 'drop'} out${lamp > 1 ? `: the lamp ${lamp} is worth more than all below it` : ''}.` : 'Every reading still has a partner.'}`, { best }, rows, best, { gone: gone().flatMap(line), good: [...pairs.flat(2).map((r) => [r, c]), [rows, c]] })
          } else yield draw('off', `No two heaps differ at the lamp ${lamp}. So it stays off in the best reading, and all heaps stay as they are.`, { best }, rows, best, { gone: gone().flatMap(line), bad: [[rows, c]] })
        }
        const [[a], [b]] = pairs[0], [i, j] = a < b ? [a, b] : [b, a]
        yield draw('done', `${all[i]} ^ ${all[j]} is ${best}. Between ${i ? `the readings after post ${i} and` : 'the start and the reading'} after post ${j}, ${between(i, j)} just these lamps.`, { best }, rows, best, { gone: range(0, rows).filter((r) => r !== i && r !== j).flatMap(line), now: line(i), pair: line(j), good: ones(best, width, rows) })
        return best
      },
      code: {
        python: `
def largest_reading(posts):
    readings = [0]                                #@ begin
    for post in posts:
        readings.append(readings[-1] ^ post)      #@ read
    top = max(readings)                           #@ top
    if top == 0:
        return 0                                  #@ dark
    lamp = 1 << top.bit_length() - 1
    on = [x for x in readings if x & lamp]
    off = [x for x in readings if not x & lamp]
    pairs, best = [(on, off)], lamp               #@ heaps
    while lamp > 1:
        lamp >>= 1
        apart = []
        for a, b in pairs:
            on_a = [x for x in a if x & lamp]
            off_a = [x for x in a if not x & lamp]
            on_b = [x for x in b if x & lamp]
            off_b = [x for x in b if not x & lamp]
            apart += [(on_a, off_b), (off_a, on_b)]   #@ split
        apart = [(a, b) for a, b in apart if a and b]
        if not apart:
            continue                              #@ off
        pairs = apart                             #@ on
        best |= lamp                              #@ on
    return best                                   #@ done
`,
        js: `
function largestReading(posts) {
  const readings = [0];                           //@ begin
  for (const post of posts) {
    readings.push(readings[readings.length - 1] ^ post);   //@ read
  }
  let top = 0;
  for (const x of readings) top = Math.max(top, x);   //@ top
  if (top === 0) return 0;                        //@ dark
  let lamp = 1 << (31 - Math.clz32(top));
  const on = (heap) => heap.filter((x) => (x & lamp) !== 0);
  const off = (heap) => heap.filter((x) => (x & lamp) === 0);
  let pairs = [[on(readings), off(readings)]];    //@ heaps
  let best = lamp;
  while (lamp > 1) {
    lamp >>= 1;
    const apart = [];
    for (const [a, b] of pairs) {
      apart.push([on(a), off(b)], [off(a), on(b)]);   //@ split
    }
    const good = apart.filter(([a, b]) => a.length > 0 && b.length > 0);
    if (good.length === 0) continue;              //@ off
    pairs = good;                                 //@ on
    best |= lamp;                                 //@ on
  }
  return best;                                    //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static List<Integer> part(List<Integer> heap, int lamp, boolean on) {
    List<Integer> found = new ArrayList<>();
    for (int x : heap) if ((x & lamp) != 0 == on) found.add(x);
    return found;
  }

  static int largestReading(int[] posts) {
    List<Integer> readings = new ArrayList<>();
    readings.add(0);                              //@ begin
    for (int post : posts) {
      readings.add(readings.get(readings.size() - 1) ^ post);   //@ read
    }
    int top = Collections.max(readings);          //@ top
    if (top == 0) return 0;                       //@ dark
    int lamp = Integer.highestOneBit(top), best = lamp;
    // Two entries that follow each other are a pair of heaps
    List<List<Integer>> pairs = new ArrayList<>();
    pairs.add(part(readings, lamp, true));        //@ heaps
    pairs.add(part(readings, lamp, false));       //@ heaps
    while (lamp > 1) {
      lamp /= 2;
      List<List<Integer>> apart = new ArrayList<>();
      for (int i = 0; i < pairs.size(); i += 2) {
        for (boolean on : new boolean[] {true, false}) {
          List<Integer> a = part(pairs.get(i), lamp, on);        //@ split
          List<Integer> b = part(pairs.get(i + 1), lamp, !on);   //@ split
          if (!a.isEmpty() && !b.isEmpty()) Collections.addAll(apart, a, b);
        }
      }
      if (apart.isEmpty()) continue;              //@ off
      pairs = apart;                              //@ on
      best |= lamp;                               //@ on
    }
    return best;                                  //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> part(const vector<int>& heap, int lamp, bool on) {
  vector<int> found;
  for (int x : heap) if (((x & lamp) != 0) == on) found.push_back(x);
  return found;
}

int largestReading(const vector<int>& posts) {
  vector<int> readings = {0};                     //@ begin
  for (int post : posts) {
    readings.push_back(readings.back() ^ post);   //@ read
  }
  int top = *max_element(readings.begin(), readings.end());   //@ top
  if (top == 0) return 0;                         //@ dark
  int lamp = 1 << (31 - __builtin_clz(top)), best = lamp;
  vector<pair<vector<int>, vector<int>>> pairs;
  pairs.push_back({part(readings, lamp, true), part(readings, lamp, false)});   //@ heaps
  while (lamp > 1) {
    lamp /= 2;
    vector<pair<vector<int>, vector<int>>> apart;
    for (const auto& [first, second] : pairs) {
      for (bool on : {true, false}) {
        vector<int> a = part(first, lamp, on), b = part(second, lamp, !on);   //@ split
        if (!a.empty() && !b.empty()) apart.push_back({a, b});
      }
    }
    if (apart.empty()) continue;                  //@ off
    pairs = apart;                                //@ on
    best |= lamp;                                 //@ on
  }
  return best;                                    //@ done
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Tries only stretches from the first post',
      js: `
function largestReading(posts) {
  let panel = 0, best = 0;
  for (const post of posts) {
    panel ^= post;
    best = Math.max(best, panel);
  }
  return best;
}
`,
    },
    {
      name: 'Forgets the dark panel at the start',
      js: `
function largestReading(posts) {
  const readings = [];
  let panel = 0, best = 0;
  for (const post of posts) {
    panel ^= post;
    for (const x of readings) best = Math.max(best, x ^ panel);
    readings.push(panel);
  }
  return best;
}
`,
    },
    {
      name: 'Begins again when a post alone is better',
      js: `
function largestReading(posts) {
  let panel = 0, best = 0;
  for (const post of posts) {
    panel = Math.max(post, panel ^ post);
    best = Math.max(best, panel);
  }
  return best;
}
`,
    },
    {
      name: 'Takes any posts, not only neighbours',
      js: `
function largestReading(posts) {
  let found = [0];
  for (const post of posts) found = [...new Set([...found, ...found.map((x) => x ^ post)])];
  return found.reduce((a, b) => Math.max(a, b), 0);
}
`,
    },
  ],
  mistakes: [
    { title: 'Always starting at the first post', text: 'With 1 and 3 the panel shows 1 and then 2 when it is on from the start. The second post alone gives 3.', wrong: 'Tries only stretches from the first post', shows: { posts: [1, 3] } },
    { title: 'Leaving out the reading at the start', text: 'A stretch that begins with the first post lies between the dark panel and a later reading. Without the 0 in the list these stretches are missing, and with a single post nothing is left to compare.', wrong: 'Forgets the dark panel at the start', shows: { posts: [7] } },
    { title: 'Doing it like the largest sum', text: 'For sums you may drop a beginning that has become bad. With XOR there is no good or bad beginning: a lamp that is on now can be in the way later, and one that is off can help.', wrong: 'Begins again when a post alone is better', shows: { posts: [2, 3, 6] } },
    { title: 'Leaving out posts in the middle', text: 'The train cannot jump over a post. With 5, 1 and 2 the posts 5 and 2 would give 7, but the 1 lies between them. Which numbers to choose freely is another question, with another answer.', wrong: 'Takes any posts, not only neighbours', shows: { posts: [5, 1, 2] } },
  ],
  questions: [
    { q: 'How do I get the stretch itself, not only the number?', a: 'Put each reading on the heap together with its place in the list. In the end take a pair of heaps that is left, and any one reading from each of the two. The stretch begins after the earlier one and ends at the later one.' },
    { q: 'Can I use a tree of digits, as for two numbers?', a: 'Yes. Once you have the readings, it is the question of the two numbers with the largest XOR. Put each reading into the tree and go down by the other digit wherever you can. That is better when posts keep coming, because the tree can grow. The heaps need all readings at once.' },
    { q: 'How often is a reading looked at?', a: 'Once for each lamp. It lies on one heap only, and when this heap is split, it goes to one of the two parts. So the heaps get smaller, but all together they never hold more than n + 1 readings.' },
    { q: 'And if I want the smallest XOR of a stretch?', a: 'Sort the readings. The two that differ the least stand side by side then, so it is enough to compare neighbours. If two readings are equal, the posts between them cancel out and the answer is 0.' },
  ],
  related: ['largest-xor-of-two-numbers', 'count-stretches-with-given-xor', 'largest-xor-of-a-selection', 'different-ors-of-all-stretches'],
}
