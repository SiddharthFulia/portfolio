const upTo = (k) => Array.from({ length: k }, (_, i) => i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
// The fences of sample 1: two paddocks with three sides, one fence between them and one that ends in the field
const FIELDS = { '7;0,1;4,5;3,2;0,2;3,5;1,2;6,5;3,4': [[0, 0], [0, 2], [1.3, 1], [2.7, 1], [4, 0], [4, 2], [2.7, 2.2]] }
const COLOURS = ['good', 'pair', 'kept', 'now']
const field = (posts, fences) => {
  const pos = FIELDS[[posts, ...fences].join(';')]
  return (tone = {}, paths = {}) => ({ nodes: upTo(posts), edges: fences.map(([a, b], i) => [a, b, i]), ...(pos ? { pos } : {}), tone, paths: Object.fromEntries(Object.entries(paths).map(([k, v]) => [k, v.map((i) => fences[i])])) })
}
/** Each fence is an arrow to the post it was given to, and below each post stands how many it has. */
const given = (posts, fences) => {
  const pos = FIELDS[[posts, ...fences].join(';')]
  return (owner, tone = {}, paths = {}) => {
    const arrow = (i) => (owner[i] === fences[i][1] ? fences[i] : [fences[i][1], fences[i][0]]), has = upTo(posts).map((x) => owner.filter((o) => o === x).length)
    return { nodes: upTo(posts), edges: fences.map((_, i) => [...arrow(i), i]), ...(pos ? { pos } : {}), tone: { bad: upTo(posts).filter((x) => has[x] % 2), ...tone }, notes: Object.fromEntries(has.map((h, x) => [x, `${h}`])), paths: Object.fromEntries(Object.entries(paths).map(([k, v]) => [k, v.map(arrow)])) }
  }
}
const FIELD = { type: 'graph', label: 'posts, and fences with their numbers' }
const GIVEN = { type: 'graph', directed: true, label: 'arrow: belongs to this post, small: how many' }
const inPairs = (pairs) => Object.fromEntries(COLOURS.map((c, k) => [c, pairs.filter((_, i) => i % COLOURS.length === k).flat()]))
const named = (pairs) => list(pairs.map(([i, k]) => `${i} with ${k}`))

export default {
  rank: 17023,
  title: 'One pot of paint for two fences',
  known: ['partition of the edges into paths of length two', 'T-join'],
  also: ['pair up the edges of a graph', 'pairs of adjacent edges', 'decompose a graph into paths of two edges'],
  level: 'hard',
  sections: ['tree-techniques', 'graph-search'],
  parts: { 'advanced-graphs': 'euler-paths', 'tree-techniques': 'subtrees', 'graph-search': 'bfs-and-dfs' },
  tags: ['graph', 'tree', 'breadth-first search'],
  topics: ['graphs', 'graph-traversal', 'trees'],
  about: 'Each pot of paint is enough for two fences that meet at a post. How do you share out all the fences of a farm, so that no pot is half full in the end?',

  task: [
    'The fences of a farm stand between posts. There are `posts` posts, numbered from 0 to `posts - 1`, and `fences[i] = [a, b]` is fence `i` between the posts `a` and `b`, counted from 0. Two posts can have several fences between them. All fences hang together: along them you get from every post to every other one.',
    'One pot of paint is enough for exactly two fences, and it cannot be carried far. So the two fences of a pot must **share a post**.',
    'Put all fences into such pairs, each fence into exactly one. Return the pairs as `[i, k]` with the numbers of the two fences. If it cannot be done, return an empty list. The order does not matter, and if several answers are right, every one counts.',
  ],
  call: {
    name: 'pairFences',
    takes: {
      posts: { type: 'int', label: 'Posts', min: 2, max: 100000, most: 7 },
      fences: { type: 'int[][]', label: 'Fences', min: 0, max: 99999, least: 1, upTo: 200000, most: 10 },
    },
    gives: 'int[][]',
    valid({ posts, fences }) {
      if (fences.some((f) => f.length !== 2)) return 'Each fence needs two posts, such as [0, 3].'
      for (const [a, b] of fences) {
        if (a >= posts || b >= posts) return `There is no post ${Math.max(a, b)}. The last one is ${posts - 1}.`
        if (a === b) return 'A fence has to stand between two different posts.'
      }
      const { order } = walkOver(posts, fences)
      if (order.length < posts) return 'All fences have to hang together. Some post cannot be reached from post 0.'
    },
  },
  same(got, want, { fences }) {
    if (!Array.isArray(got) || got.length !== want.length) return false
    const used = new Set()
    for (const p of got) {
      if (!Array.isArray(p) || p.length !== 2) return false
      for (const i of p) { if (!Number.isInteger(i) || i < 0 || i >= fences.length || used.has(i)) return false; used.add(i) }
      if (!fences[p[0]].some((x) => fences[p[1]].includes(x))) return false
    }
    return true
  },
  examples: [
    { in: { posts: 7, fences: [[0, 1], [4, 5], [3, 2], [0, 2], [3, 5], [1, 2], [6, 5], [3, 4]] }, out: [[0, 5], [3, 2], [6, 1], [4, 7]], why: 'The pots are used at the posts 1, 2, 5 and 3. Fence 6 ends in the field, so its partner has to be one at post 5.' },
    { in: { posts: 4, fences: [[3, 1], [0, 3], [1, 2]] }, out: [], why: 'Three fences cannot be put into pairs, one is always left.' },
    { in: { posts: 5, fences: [[1, 2], [2, 3], [0, 1], [3, 4]] }, out: [[2, 0], [1, 3]], why: 'The fences stand in a row. Whoever takes the two in the middle together has the two outer ones left, and they do not meet.' },
  ],
  limits: [
    { is: '2 to 100,000 posts', so: 'The fences can stand in one long row. A function that calls itself from post to post would go 100,000 calls deep.' },
    { is: '1 to 200,000 fences', so: 'Trying partners and taking them back does not end in time. Each fence may be looked at a few times only.' },
  ],
  hints: [
    'Say for each pair at which of its posts the pot is opened. Then each fence belongs to one of its two posts. What must be true for the number of fences at every post?',
    'Give each fence to any one of its ends and look at the posts with an odd number. Turning one fence over to its other end changes two posts. Turning all fences along a way changes only the two ends of the way.',
    'You do not have to search a way for each pair of odd posts. Walk once from post 0 to all the others and go through them backwards. Every post except 0 has one fence over which it can hand its trouble on. Who is left with it in the end?',
  ],
  asks: {
    views: { field: FIELD },
    *steps({ posts, fences }) {
      const draw = field(posts, fences)
      yield { say: 'Seven posts and eight fences. The numbers on the lines are the numbers of the fences.', field: draw() }
      yield { say: 'The fences 0 and 3 meet at post 0, so one pot can do both of them.', field: draw({ now: [0] }, { good: [0, 3] }) }
      yield { say: 'Then 5 has nobody else than 2. 6 can go with 1 or with 4, and the last two meet as well.', field: draw({}, { good: [0, 3], pair: [2, 5], kept: [6, 4], now: [1, 7] }) }
      yield { say: 'Fences 1 and 2 have no post in common. A pot for these two is not allowed.', field: draw({}, { bad: [1, 2] }) }
      yield { say: 'Here is another right answer. Every fence has exactly one partner, and each pair meets at a post.', field: draw({}, inPairs([[0, 5], [3, 2], [6, 1], [4, 7]])) }
    },
  },
  hidden: [
    { name: 'A single fence', in: { posts: 2, fences: [[1, 0]] }, breaks: 'Returning a pair although there is only one fence. Half a pot would be left.' },
    { name: 'Five fences at one post', in: { posts: 6, fences: [[2, 0], [2, 1], [3, 2], [2, 4], [5, 2]] }, breaks: 'Leaving one fence out without a word. The number is odd, so the answer is an empty list.', catches: ['Leaves one fence over'] },
    { name: 'The middle first', in: { posts: 5, fences: [[2, 1], [3, 2], [4, 3], [1, 0]] }, breaks: 'Taking the next free fence each time. Fences 0 and 1 stand in the middle, and the two outer ones never meet.', catches: ['Takes the next free fence that fits'] },
    { name: 'Post by post', in: { posts: 5, fences: [[0, 4], [4, 1], [1, 2], [2, 3]] }, breaks: 'Pairing what is free at post 1 first. That uses up the two middle fences, and the two outer ones never meet.', catches: ['Pairs post by post'] },
    { name: 'Three at every post', in: { posts: 4, fences: [[0, 1], [0, 2], [3, 0], [1, 2], [3, 1], [2, 3]] }, breaks: 'Saying no because every post has an odd number of fences. Only the number of all fences has to be even.', catches: ['Wants an even number at every post', 'Counts a fence at both of its ends'] },
    { name: 'A round of four', in: { posts: 4, fences: [[1, 3], [0, 3], [0, 2], [2, 1]] }, breaks: 'Counting the fence that closes the round at both of its ends. It is then painted twice.', catches: ['Counts a fence at both of its ends'] },
    { name: 'A round of five', in: { posts: 5, fences: [[0, 2], [2, 4], [4, 1], [1, 3], [3, 0]] }, breaks: 'Returning two pairs and keeping quiet about the fifth fence. In a round every post has two, and still it cannot be done.', catches: ['Leaves one fence over'] },
    { name: 'Two side by side', in: { posts: 2, fences: [[0, 1], [1, 0]] }, breaks: 'Telling fences apart by their posts. Both have the same two, but each one needs paint.', catches: ['Takes fences with the same posts for one'] },
    { name: 'Two side by side in a row', in: { posts: 4, fences: [[0, 1], [1, 2], [2, 1], [2, 3]] }, breaks: 'Skipping the second fence between 1 and 2 because both posts are known. With it there are four, and it can be done.', catches: ['Takes fences with the same posts for one'] },
    { name: 'A comb', in: { posts: 8, fences: [[0, 1], [1, 2], [2, 3], [4, 0], [1, 5], [6, 2], [3, 7], [3, 0]] }, breaks: 'Going through the posts by their numbers and pairing what is free. At each post of the round a fence ends in the field and needs a partner.', catches: ['Wants an even number at every post', 'Counts a fence at both of its ends'] },
    { name: 'Middle size, one fence too many', size: 41, make: (r, n) => byChance(r, Math.max(3, n >> 1), 2 * (n >> 1) + 1), want: () => [], breaks: 'Trying partners and taking them back. It cannot be done here, so every attempt has to fail before that is clear.', catches: ['try-partners', 'Leaves one fence over'] },
    { name: 'Largest size, one long row', size: 100000, make: (r, n) => longRow(r, n), want: ({ posts, fences }) => solve(posts, fences), breaks: 'Searching a way from one odd post to the next odd number. In a row that is mixed up these ways are tens of thousands of fences long.', catches: ['try-partners', 'turn-along-ways', 'Takes the next free fence that fits', 'Pairs post by post'] },
    { name: 'Largest size, by chance', size: 200000, make: (r, n) => byChance(r, Math.max(2, n >> 1), n - (n % 2)), want: ({ posts, fences }) => solve(posts, fences), breaks: 'Taking any free neighbour. It works for a long time, and at the end some fences are left that do not meet.', catches: ['try-partners', 'turn-along-ways', 'Takes the next free fence that fits', 'Pairs post by post'] },
    { name: 'Largest size, one post in the middle', size: 200000, make: (r, n) => ({ posts: 3, fences: upTo(n - (n % 2)).map((i) => (i % 2 ? [1, 0] : [1, 2])) }), want: ({ fences }) => fences.flatMap((_, i) => (i % 2 ? [[i - 1, i]] : [])), breaks: 'Reading the list of a post from its beginning for each fence. Post 1 has 200,000 of them.', catches: ['try-partners', 'Counts a fence at both of its ends'] },
    { name: 'Largest size, a large star', size: 100000, make: (r, n) => ({ posts: n, fences: r.shuffle(upTo(n - 1).map((i) => [0, i + 1])) }), want: ({ fences }) => (fences.length % 2 ? [] : fences.flatMap((_, i) => (i % 2 ? [[i - 1, i]] : []))), breaks: 'Looking only at whether each fence finds a neighbour. All 99,999 meet at post 0, and one is left all the same.', catches: ['try-partners', 'Leaves one fence over'] },
  ],
  random(r, n) {
    if (n) return byChance(r, Math.max(2, n >> 1), n - (n % 2))
    // Not more than two fences between the same posts, a small picture has no room for three
    const posts = r.int(2, 6), { fences } = byChance(r, posts, r.int(1, 9)), like = ([a, b], [c, d]) => (a === c && b === d) || (a === d && b === c)
    return { posts, fences: fences.filter((f, i) => fences.slice(0, i).filter((g) => like(f, g)).length < 2) }
  },
  worst: (n) => longRow(dice(n), n),

  approaches: [
    {
      id: 'try-partners',
      name: 'Try partners and take them back',
      time: 'O(dᵐ)', space: 'O(n + m)',
      growth: false,
      cost: 'Here d is the largest number of fences at one post. Each fence has up to 2d possible partners, and after a wrong choice everything behind it is tried again. With 40 fences that can be millions of millions of attempts.',
      idea: [
        'Take the first fence without a partner. Go through the free fences at both of its posts and join it with the first one. Then do the same with the next fence that is free.',
        'If one finds no partner, an earlier choice was wrong. Go back, loosen the last pair and try the next partner there.',
      ],
      right: 'The first free fence needs some partner, and it has to be one of the free fences at its two posts. All of them are tried, so a right answer is not missed. Only when every choice has failed is there none.',
      use: 'For a handful of fences, and to check a faster program.',
      views: { field: FIELD },
      *steps({ posts, fences }) {
        const draw = field(posts, fences), at = upTo(posts).map(() => []), partner = fences.map(() => -1), m = fences.length
        fences.forEach(([a, b], i) => { at[a].push(i); at[b].push(i) })
        const pairs = () => partner.flatMap((k, i) => (k > i ? [[i, k]] : []))
        let tries = 0
        function* place(i) {
          while (i < m && partner[i] >= 0) i++
          if (i === m) return true
          for (const x of fences[i]) for (const k of at[x]) {
            if (k === i || partner[k] >= 0) continue
            partner[i] = k
            partner[k] = i
            tries++
            if (tries <= 30) yield { at: 'try', say: `Fence ${i} is the first one that is free. Try it with ${k}, they meet at post ${x}.`, vars: { i, k }, field: draw({ now: [x] }, { ...inPairs(pairs().filter((p) => p[0] !== i)), now: [i, k] }) }
            if (yield* place(i + 1)) return true
            partner[i] = partner[k] = -1
          }
          if (tries <= 30) yield { at: 'stuck', say: `No free fence meets ${i}${i ? ', so an earlier choice was wrong. Go back' : '. Every choice is used up'}.`, vars: { i }, field: draw({ bad: fences[i] }, { ...inPairs(pairs()), bad: [i] }) }
          return false
        }
        const done = yield* place(0), answer = done ? pairs() : []
        yield { at: done ? 'end' : 'none', say: done ? `Every fence has a partner: ${answer.length > 5 ? `${answer.length} pairs` : named(answer)}.` : 'No choice works. Return an empty list.', vars: {}, field: draw({}, inPairs(answer)) }
        return answer
      },
      code: {
        python: `
def pair_fences(posts, fences):
    at = [[] for _ in range(posts)]
    for i, (a, b) in enumerate(fences):
        at[a].append(i)
        at[b].append(i)
    partner = [-1] * len(fences)

    def place(i):
        while i < len(fences) and partner[i] >= 0:
            i += 1
        if i == len(fences):
            return True
        for x in fences[i]:
            for k in at[x]:
                if k == i or partner[k] >= 0:
                    continue
                partner[i], partner[k] = k, i     #@ try
                if place(i + 1):                  #@ try
                    return True
                partner[i] = partner[k] = -1
        return False                              #@ stuck

    if not place(0):
        return []                                 #@ none
    return [[i, k] for i, k in enumerate(partner) if i < k]   #@ end
`,
        js: `
function pairFences(posts, fences) {
  const at = Array.from({ length: posts }, () => []);
  fences.forEach(([a, b], i) => {
    at[a].push(i);
    at[b].push(i);
  });
  const partner = Array(fences.length).fill(-1);

  function place(i) {
    while (i < fences.length && partner[i] >= 0) i++;
    if (i === fences.length) return true;
    for (const x of fences[i]) {
      for (const k of at[x]) {
        if (k === i || partner[k] >= 0) continue;
        partner[i] = k;                           //@ try
        partner[k] = i;                           //@ try
        if (place(i + 1)) return true;            //@ try
        partner[i] = partner[k] = -1;
      }
    }
    return false;                                 //@ stuck
  }

  if (!place(0)) return [];                       //@ none
  const pairs = [];
  partner.forEach((k, i) => { if (i < k) pairs.push([i, k]); });
  return pairs;                                   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] fences;
  static int[] partner;
  static List<List<Integer>> at;

  static boolean place(int i) {
    while (i < fences.length && partner[i] >= 0) i++;
    if (i == fences.length) return true;
    for (int x : fences[i]) {
      for (int k : at.get(x)) {
        if (k == i || partner[k] >= 0) continue;
        partner[i] = k;                           //@ try
        partner[k] = i;                           //@ try
        if (place(i + 1)) return true;            //@ try
        partner[i] = partner[k] = -1;
      }
    }
    return false;                                 //@ stuck
  }

  static int[][] pairFences(int posts, int[][] fences) {
    Solution.fences = fences;
    at = new ArrayList<>();
    for (int x = 0; x < posts; x++) at.add(new ArrayList<>());
    for (int i = 0; i < fences.length; i++) {
      for (int x : fences[i]) at.get(x).add(i);
    }
    partner = new int[fences.length];
    Arrays.fill(partner, -1);
    if (!place(0)) return new int[0][];           //@ none
    List<int[]> pairs = new ArrayList<>();
    for (int i = 0; i < partner.length; i++) {
      if (i < partner[i]) pairs.add(new int[] {i, partner[i]});
    }
    return pairs.toArray(new int[0][]);           //@ end
  }
}
`,
        cpp: `
#include <functional>
#include <vector>
using namespace std;

vector<vector<int>> pairFences(int posts, const vector<vector<int>>& fences) {
  int m = fences.size();
  vector<vector<int>> at(posts);
  for (int i = 0; i < m; i++) {
    for (int x : fences[i]) at[x].push_back(i);
  }
  vector<int> partner(m, -1);

  function<bool(int)> place = [&](int i) {
    while (i < m && partner[i] >= 0) i++;
    if (i == m) return true;
    for (int x : fences[i]) {
      for (int k : at[x]) {
        if (k == i || partner[k] >= 0) continue;
        partner[i] = k;                           //@ try
        partner[k] = i;                           //@ try
        if (place(i + 1)) return true;            //@ try
        partner[i] = partner[k] = -1;
      }
    }
    return false;                                 //@ stuck
  };

  vector<vector<int>> pairs;
  if (!place(0)) return pairs;                    //@ none
  for (int i = 0; i < m; i++) {
    if (i < partner[i]) pairs.push_back({i, partner[i]});
  }
  return pairs;                                   //@ end
}
`,
      },
    },
    {
      id: 'turn-along-ways',
      name: 'Give each fence to a post, and turn along ways',
      time: 'O(n · (n + m))', space: 'O(n + m)',
      cost: 'Up to n posts can have an odd number, and for each two of them, taken as they are numbered, you search a way through the farm. In a row of 100,000 posts that is 25,000 searches or more, most over tens of thousands of fences.',
      idea: [
        'Each pot is opened at one post. So think of every fence as belonging to **one** of its two posts. If each post owns an even number, the fences of a post can be paired in any way, and all is done.',
        'Begin by giving every fence to the first post in its entry. Some posts then own an odd number. Take two of them and search a way from one to the other. Turn every fence on this way over to its other end.',
        'A post in the middle of the way has two turned fences, so it stays even or odd. Only the two ends change, and both are even now. Go on with the next two.',
      ],
      right: 'Turning the fences of a way changes nothing but the two ends, so after each search there are two odd posts fewer. The numbers of all posts add up to the number of fences. If that is even, the odd posts come in twos, and every one of them finds a partner. If it is odd, no answer exists.',
      use: 'When only a few posts are odd. It also shows why an even number of fences is enough.',
      views: { field: GIVEN },
      *steps({ posts, fences }) {
        const draw = given(posts, fences), owner = fences.map((f) => f[0]), m = fences.length, odd = () => upTo(posts).filter((x) => owner.filter((o) => o === x).length % 2)
        if (m % 2) { yield { at: 'no', say: `${m === 1 ? '1 fence is' : `${m} fences are`} an odd number. One of them always stays alone. Return an empty list.`, vars: {}, field: draw(owner) }; return [] }
        const wrong = odd()
        yield { at: 'give', say: `Each fence goes to the first post in its entry. ${wrong.length ? `Posts ${list(wrong)} own an odd number.` : 'Every post owns an even number already.'}`, vars: {}, field: draw(owner) }
        for (let j = 0; j < wrong.length; j += 2) {
          const [p, q] = [wrong[j], wrong[j + 1]], { up } = walkOver(posts, fences, p), way = []
          for (let x = q; x !== p; x = up[x].from) way.unshift(up[x].by)
          const through = [q]
          for (let x = q; x !== p; x = up[x].from) through.unshift(up[x].from)
          for (const i of way) owner[i] = fences[i][0] + fences[i][1] - owner[i]
          yield { at: ['search', 'turn'], say: `A way leads from ${p} to ${q}: ${through.join(', ')}. Turn ${way.length > 1 ? `its ${way.length} fences` : 'its only fence'}. ${through.length > 2 ? 'In the middle odd stays odd and even stays even, but both ends' : 'Both ends'} are even now.`, vars: {}, field: draw(owner, { now: [p, q], pair: through.slice(1, -1).filter((x) => !odd().includes(x)) }, { now: way }) }
        }
        const answer = collect(owner)
        yield { at: 'pair', say: `Every post owns an even number. Pair them there: ${answer.length > 5 ? `${answer.length} pairs` : named(answer)}.`, vars: {}, field: draw(owner, { good: [...new Set(owner)] }, inPairs(answer)) }
        return answer
      },
      code: {
        python: `
def pair_fences(posts, fences):
    m = len(fences)
    if m % 2 == 1:
        return []                                 #@ no
    at = [[] for _ in range(posts)]
    for i, (a, b) in enumerate(fences):
        at[a].append(i)
        at[b].append(i)
    owner = [a for a, b in fences]                #@ give
    has = [0] * posts
    for x in owner:
        has[x] += 1                               #@ give
    odd = [x for x in range(posts) if has[x] % 2 == 1]
    for j in range(0, len(odd), 2):
        up = [-1] * posts
        todo = [odd[j]]                           #@ search
        for x in todo:
            if x == odd[j + 1]:
                break
            for i in at[x]:
                y = fences[i][0] + fences[i][1] - x
                if up[y] < 0 and y != odd[j]:
                    up[y] = i
                    todo.append(y)
        x = odd[j + 1]
        while x != odd[j]:
            i = up[x]
            owner[i] = fences[i][0] + fences[i][1] - owner[i]   #@ turn
            x = fences[i][0] + fences[i][1] - x
    alone = [-1] * posts
    pairs = []
    for i, x in enumerate(owner):
        if alone[x] < 0:
            alone[x] = i
        else:
            pairs.append([alone[x], i])           #@ pair
            alone[x] = -1
    return pairs                                  #@ pair
`,
        js: `
function pairFences(posts, fences) {
  const m = fences.length;
  if (m % 2 === 1) return [];                     //@ no
  const at = Array.from({ length: posts }, () => []);
  fences.forEach(([a, b], i) => {
    at[a].push(i);
    at[b].push(i);
  });
  const owner = fences.map(([a]) => a), has = Array(posts).fill(0);   //@ give
  for (const x of owner) has[x]++;                //@ give
  const odd = [];
  for (let x = 0; x < posts; x++) if (has[x] % 2 === 1) odd.push(x);
  for (let j = 0; j < odd.length; j += 2) {
    const up = Array(posts).fill(-1), todo = [odd[j]];   //@ search
    for (const x of todo) {
      if (x === odd[j + 1]) break;
      for (const i of at[x]) {
        const y = fences[i][0] + fences[i][1] - x;
        if (up[y] < 0 && y !== odd[j]) {
          up[y] = i;
          todo.push(y);
        }
      }
    }
    for (let x = odd[j + 1]; x !== odd[j];) {
      const i = up[x], both = fences[i][0] + fences[i][1];
      owner[i] = both - owner[i];                 //@ turn
      x = both - x;
    }
  }
  const alone = Array(posts).fill(-1), pairs = [];
  owner.forEach((x, i) => {
    if (alone[x] < 0) {
      alone[x] = i;
    } else {
      pairs.push([alone[x], i]);                  //@ pair
      alone[x] = -1;
    }
  });
  return pairs;                                   //@ pair
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] pairFences(int posts, int[][] fences) {
    int m = fences.length;
    if (m % 2 == 1) return new int[0][];          //@ no
    List<List<Integer>> at = new ArrayList<>();
    for (int x = 0; x < posts; x++) at.add(new ArrayList<>());
    int[] owner = new int[m], has = new int[posts], up = new int[posts];
    for (int i = 0; i < m; i++) {
      for (int x : fences[i]) at.get(x).add(i);
      owner[i] = fences[i][0];                    //@ give
      has[owner[i]]++;                            //@ give
    }
    int one = -1;
    for (int two = 0; two < posts; two++) {
      if (has[two] % 2 == 0) continue;
      if (one < 0) {
        one = two;
        continue;
      }
      Arrays.fill(up, -1);
      Deque<Integer> todo = new ArrayDeque<>();
      todo.add(one);                              //@ search
      while (todo.peek() != two) {
        int x = todo.poll();
        for (int i : at.get(x)) {
          int y = fences[i][0] + fences[i][1] - x;
          if (up[y] < 0 && y != one) {
            up[y] = i;
            todo.add(y);
          }
        }
      }
      for (int x = two; x != one;) {
        int i = up[x], both = fences[i][0] + fences[i][1];
        owner[i] = both - owner[i];               //@ turn
        x = both - x;
      }
      one = -1;
    }
    int[] alone = new int[posts];
    Arrays.fill(alone, -1);
    List<int[]> pairs = new ArrayList<>();
    for (int i = 0; i < m; i++) {
      int x = owner[i];
      if (alone[x] < 0) {
        alone[x] = i;
      } else {
        pairs.add(new int[] {alone[x], i});       //@ pair
        alone[x] = -1;
      }
    }
    return pairs.toArray(new int[0][]);           //@ pair
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<vector<int>> pairFences(int posts, const vector<vector<int>>& fences) {
  int m = fences.size();
  if (m % 2 == 1) return {};                      //@ no
  vector<vector<int>> at(posts);
  vector<int> owner(m), has(posts, 0), odd;
  for (int i = 0; i < m; i++) {
    for (int x : fences[i]) at[x].push_back(i);
    owner[i] = fences[i][0];                      //@ give
    has[owner[i]]++;                              //@ give
  }
  for (int x = 0; x < posts; x++) if (has[x] % 2 == 1) odd.push_back(x);
  for (int j = 0; j < (int)odd.size(); j += 2) {
    vector<int> up(posts, -1), todo = {odd[j]};   //@ search
    for (int t = 0; todo[t] != odd[j + 1]; t++) {
      int x = todo[t];
      for (int i : at[x]) {
        int y = fences[i][0] + fences[i][1] - x;
        if (up[y] < 0 && y != odd[j]) {
          up[y] = i;
          todo.push_back(y);
        }
      }
    }
    for (int x = odd[j + 1]; x != odd[j];) {
      int i = up[x], both = fences[i][0] + fences[i][1];
      owner[i] = both - owner[i];                 //@ turn
      x = both - x;
    }
  }
  vector<int> alone(posts, -1);
  vector<vector<int>> pairs;
  for (int i = 0; i < m; i++) {
    int x = owner[i];
    if (alone[x] < 0) {
      alone[x] = i;
    } else {
      pairs.push_back({alone[x], i});             //@ pair
      alone[x] = -1;
    }
  }
  return pairs;                                   //@ pair
}
`,
      },
    },
    {
      id: 'hand-it-up',
      name: 'Hand every odd one up the tree',
      time: 'O(n + m)', space: 'O(n + m)',
      cost: 'One walk finds all posts and looks at every fence from both of its ends. On the way back each post is asked once. For 200,000 fences that is less than a million steps.',
      idea: [
        'Again every fence belongs to one of its two posts, and all that counts is that each post owns an even number.',
        'Walk from post 0 to all others. Each of them remembers the fence over which it was found, its fence **up**. Together these fences make a tree, and it is enough to turn fences of this tree.',
        'Go through the posts backwards, the one found last first. Does it own an odd number? Then turn its fence up. Now it is even, and whether the post above is odd has changed. That one has its own turn later.',
      ],
      right: 'When a post has its turn, all posts that hang below it are done. So only its own fence up can still change it, and that one is turned now or never again. In this way every post except 0 ends with an even number. All numbers add up to the number of fences. If that is even, what is left for post 0 is even as well. If it is odd, no answer exists.',
      use: 'Whenever each point can pass on a remainder over one link of its own: parity, coins, water. One walk is enough for all of them.',
      views: { field: GIVEN },
      *steps({ posts, fences }) {
        const draw = given(posts, fences), owner = fences.map((f) => f[0]), m = fences.length, has = (x) => owner.filter((o) => o === x).length
        if (m % 2) { yield { at: 'no', say: `${m === 1 ? '1 fence is' : `${m} fences are`} an odd number. One of them always stays alone. Return an empty list.`, vars: {}, field: draw(owner) }; return [] }
        const wrong = upTo(posts).filter((x) => has(x) % 2), { order, up } = walkOver(posts, fences), tree = order.slice(1).map((x) => up[x].by)
        yield { at: 'give', say: `Give each fence to the first post in its entry. ${wrong.length ? `Posts ${list(wrong)} own an odd number.` : 'Every post owns an even number already.'}`, vars: {}, field: draw(owner) }
        yield { at: 'walk', say: `A walk from 0 finds the posts in the order ${order.join(', ')}. ${tree.length > 1 ? `Over the ${tree.length} marked fences` : 'Over the marked fence'} it found them. Only these may be turned.`, vars: {}, field: draw(owner, {}, { pair: tree }) }
        const done = []
        for (const x of order.slice(1).reverse()) {
          const { from, by } = up[x], count = has(x), rest = tree.filter((i) => i !== by)
          done.push(x)
          if (count % 2) {
            owner[by] = fences[by][0] + fences[by][1] - owner[by]
            yield { at: ['back', 'turn'], say: `Post ${x} owns ${count}, which is odd. Turn its fence up, number ${by}. Now it has ${has(x)}, and post ${from} has ${has(from)}.`, vars: { x }, field: draw(owner, { now: [x], kept: done.filter((y) => y !== x) }, { now: [by], pair: rest }) }
          } else yield { at: 'back', say: `Post ${x} owns ${count}, which is even. Leave it as it is.`, vars: { x }, field: draw(owner, { now: [x], kept: done.filter((y) => y !== x) }, { pair: tree }) }
        }
        const answer = collect(owner)
        yield { at: 'pair', say: `Post 0 has ${has(0)}, even without a turn of its own. Now each post pairs what it owns: ${answer.length > 5 ? `${answer.length} pairs` : named(answer)}.`, vars: {}, field: draw(owner, { good: [...new Set(owner)] }, inPairs(answer)) }
        return answer
      },
      code: {
        python: `
def pair_fences(posts, fences):
    m = len(fences)
    if m % 2 == 1:
        return []                                 #@ no
    at = [[] for _ in range(posts)]
    for i, (a, b) in enumerate(fences):
        at[a].append(i)
        at[b].append(i)
    owner = [a for a, b in fences]                #@ give
    has = [0] * posts
    for x in owner:
        has[x] += 1                               #@ give
    up = [-1] * posts
    order = [0]                                   #@ walk
    for x in order:
        for i in at[x]:
            y = fences[i][0] + fences[i][1] - x
            if y != 0 and up[y] < 0:
                up[y] = i                         #@ walk
                order.append(y)                   #@ walk
    for x in reversed(order[1:]):
        if has[x] % 2 == 1:                       #@ back
            i = up[x]
            other = fences[i][0] + fences[i][1] - owner[i]
            has[owner[i]] -= 1
            has[other] += 1
            owner[i] = other                      #@ turn
    alone = [-1] * posts
    pairs = []
    for i, x in enumerate(owner):
        if alone[x] < 0:
            alone[x] = i
        else:
            pairs.append([alone[x], i])           #@ pair
            alone[x] = -1
    return pairs                                  #@ pair
`,
        js: `
function pairFences(posts, fences) {
  const m = fences.length;
  if (m % 2 === 1) return [];                     //@ no
  const at = Array.from({ length: posts }, () => []);
  fences.forEach(([a, b], i) => {
    at[a].push(i);
    at[b].push(i);
  });
  const owner = fences.map(([a]) => a), has = Array(posts).fill(0);   //@ give
  for (const x of owner) has[x]++;                //@ give
  const up = Array(posts).fill(-1), order = [0];  //@ walk
  for (const x of order) {
    for (const i of at[x]) {
      const y = fences[i][0] + fences[i][1] - x;
      if (y !== 0 && up[y] < 0) {
        up[y] = i;                                //@ walk
        order.push(y);                            //@ walk
      }
    }
  }
  for (let t = order.length - 1; t > 0; t--) {
    const x = order[t], i = up[x];
    if (has[x] % 2 === 1) {                       //@ back
      const other = fences[i][0] + fences[i][1] - owner[i];
      has[owner[i]]--;
      has[other]++;
      owner[i] = other;                           //@ turn
    }
  }
  const alone = Array(posts).fill(-1), pairs = [];
  owner.forEach((x, i) => {
    if (alone[x] < 0) {
      alone[x] = i;
    } else {
      pairs.push([alone[x], i]);                  //@ pair
      alone[x] = -1;
    }
  });
  return pairs;                                   //@ pair
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] pairFences(int posts, int[][] fences) {
    int m = fences.length;
    if (m % 2 == 1) return new int[0][];          //@ no
    List<List<Integer>> at = new ArrayList<>();
    for (int x = 0; x < posts; x++) at.add(new ArrayList<>());
    int[] owner = new int[m], has = new int[posts];
    for (int i = 0; i < m; i++) {
      for (int x : fences[i]) at.get(x).add(i);
      owner[i] = fences[i][0];                    //@ give
      has[owner[i]]++;                            //@ give
    }
    int[] up = new int[posts], order = new int[posts];
    Arrays.fill(up, -1);
    int count = 1;                                //@ walk
    for (int t = 0; t < count; t++) {
      int x = order[t];
      for (int i : at.get(x)) {
        int y = fences[i][0] + fences[i][1] - x;
        if (y != 0 && up[y] < 0) {
          up[y] = i;                              //@ walk
          order[count++] = y;                     //@ walk
        }
      }
    }
    for (int t = count - 1; t > 0; t--) {
      int x = order[t], i = up[x];
      if (has[x] % 2 == 1) {                      //@ back
        int other = fences[i][0] + fences[i][1] - owner[i];
        has[owner[i]]--;
        has[other]++;
        owner[i] = other;                         //@ turn
      }
    }
    int[] alone = new int[posts];
    Arrays.fill(alone, -1);
    List<int[]> pairs = new ArrayList<>();
    for (int i = 0; i < m; i++) {
      int x = owner[i];
      if (alone[x] < 0) {
        alone[x] = i;
      } else {
        pairs.add(new int[] {alone[x], i});       //@ pair
        alone[x] = -1;
      }
    }
    return pairs.toArray(new int[0][]);           //@ pair
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<vector<int>> pairFences(int posts, const vector<vector<int>>& fences) {
  int m = fences.size();
  if (m % 2 == 1) return {};                      //@ no
  vector<vector<int>> at(posts);
  vector<int> owner(m), has(posts, 0);
  for (int i = 0; i < m; i++) {
    for (int x : fences[i]) at[x].push_back(i);
    owner[i] = fences[i][0];                      //@ give
    has[owner[i]]++;                              //@ give
  }
  vector<int> up(posts, -1), order = {0};         //@ walk
  for (int t = 0; t < (int)order.size(); t++) {
    int x = order[t];
    for (int i : at[x]) {
      int y = fences[i][0] + fences[i][1] - x;
      if (y != 0 && up[y] < 0) {
        up[y] = i;                                //@ walk
        order.push_back(y);                       //@ walk
      }
    }
  }
  for (int t = (int)order.size() - 1; t > 0; t--) {
    int x = order[t], i = up[x];
    if (has[x] % 2 == 1) {                        //@ back
      int other = fences[i][0] + fences[i][1] - owner[i];
      has[owner[i]]--;
      has[other]++;
      owner[i] = other;                           //@ turn
    }
  }
  vector<int> alone(posts, -1);
  vector<vector<int>> pairs;
  for (int i = 0; i < m; i++) {
    int x = owner[i];
    if (alone[x] < 0) {
      alone[x] = i;
    } else {
      pairs.push_back({alone[x], i});             //@ pair
      alone[x] = -1;
    }
  }
  return pairs;                                   //@ pair
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Takes the next free fence that fits', js: `
function pairFences(posts, fences) {
  const at = Array.from({ length: posts }, () => []), used = Array(fences.length).fill(false), pairs = [];
  fences.forEach(([a, b], i) => { at[a].push(i); at[b].push(i); });
  for (let i = 0; i < fences.length; i++) {
    if (used[i]) continue;
    used[i] = true;
    let partner = -1;
    for (const x of fences[i]) {
      while (at[x].length > 0 && used[at[x][0]]) at[x].splice(0, 1);
      if (at[x].length > 0 && (partner < 0 || at[x][0] < partner)) partner = at[x][0];
    }
    if (partner < 0) return [];
    used[partner] = true;
    pairs.push([i, partner]);
  }
  return pairs;
}
` },
    { name: 'Pairs post by post', js: `
function pairFences(posts, fences) {
  const at = Array.from({ length: posts }, () => []), used = Array(fences.length).fill(false), pairs = [];
  fences.forEach(([a, b], i) => { at[a].push(i); at[b].push(i); });
  for (let x = 0; x < posts; x++) {
    const open = at[x].filter((i) => !used[i]);
    for (let k = 0; k + 1 < open.length; k += 2) {
      used[open[k]] = used[open[k + 1]] = true;
      pairs.push([open[k], open[k + 1]]);
    }
  }
  return used.includes(false) ? [] : pairs;
}
` },
    { name: 'Wants an even number at every post', js: handUpWith({ no: 'm % 2 === 1 || at.some((x) => x.length % 2 === 1)' }) },
    { name: 'Counts a fence at both of its ends', js: `
function pairFences(posts, fences) {
  if (fences.length % 2 === 1) return [];
  const at = Array.from({ length: posts }, () => []), up = Array(posts).fill(-1), order = [0], tree = new Set(), pairs = [];
  fences.forEach(([a, b], i) => { at[a].push(i); at[b].push(i); });
  for (const x of order) for (const i of at[x]) {
    const y = fences[i][0] + fences[i][1] - x;
    if (y !== 0 && up[y] < 0) { up[y] = i; tree.add(i); order.push(y); }
  }
  const handed = Array.from({ length: posts }, () => []);
  for (const x of order.reverse()) {
    const open = [...handed[x], ...at[x].filter((i) => !tree.has(i))];
    if (open.length % 2 === 1 && up[x] >= 0) open.push(up[x]);
    else if (up[x] >= 0) handed[fences[up[x]][0] + fences[up[x]][1] - x].push(up[x]);
    for (let k = 0; k + 1 < open.length; k += 2) pairs.push([open[k], open[k + 1]]);
  }
  return pairs;
}
` },
    { name: 'Leaves one fence over', js: handUpWith({ no: 'false' }) },
    { name: 'Takes fences with the same posts for one', js: handUpWith({ first: `
  const known = new Set();
  fences = fences.filter(([a, b]) => { const key = Math.min(a, b) * posts + Math.max(a, b); return !known.has(key) && known.add(key); });` }) },
  ],
  mistakes: [
    { title: 'Taking the next fence that fits', text: 'The first choices always look fine. The trouble comes at the end, when two fences are left that do not meet. Which choice was wrong can no longer be seen then. Decide from the far ends of the farm inwards, where there is no choice.', wrong: 'Takes the next free fence that fits', shows: { posts: 5, fences: [[1, 2], [3, 2], [1, 0], [3, 4]] } },
    { title: 'Asking for an even number at every post', text: 'That is the condition for a walk over every fence that comes back. Here a post may have three fences: two go into a pot at this post, and the third one into a pot at its other end.', wrong: 'Wants an even number at every post', shows: { posts: 3, fences: [[0, 1], [0, 2]] } },
    { title: 'A fence outside the tree at two posts', text: 'In a round there is one fence more than the walk needs. Both of its posts see it. Whoever lets both count it paints it twice, and some other fence is left over. Give it to one post before you begin.', wrong: 'Counts a fence at both of its ends', shows: { posts: 3, fences: [[0, 1], [1, 2], [2, 0], [0, 1]] } },
    { title: 'Keeping quiet about the last one', text: 'With an odd number of fences the method runs through as well, and one fence stays alone at post 0. Ask at the beginning whether the number is even.', wrong: 'Leaves one fence over', shows: { posts: 4, fences: [[2, 1], [3, 2], [2, 0]] } },
  ],
  questions: [
    { q: 'Is an even number of fences really always enough?', a: 'Yes, as long as all fences hang together. If the farm is in two parts, each part needs an even number of its own, since a pot cannot be used across.' },
    { q: 'What has this to do with a walk over every fence?', a: 'If such a walk exists and the number is even, you can cut it into pieces of two, and each piece is a pair. But many farms have no such walk, and the pairs exist all the same.' },
    { q: 'Would a walk in depth do as well?', a: 'Yes, any tree will do. What matters is the order on the way back: a post has its turn after all posts below it. The list of a walk in rings, read backwards, has this order, and it needs no recursion.' },
    { q: 'And if a pot were enough for three fences?', a: 'Then no quick way is known. To cut a network into pieces of three links is a hard question in general. Two is special, because a remainder of one can be handed on over a single fence.' },
  ],
  related: ['walk-over-every-link-once', 'fewest-strokes-for-a-figure', 'one-lamp-for-every-hut', 'cut-a-tree-into-even-groups', 'shortest-tour-over-all-links'],
}

/** A walk in rings from one post: the order, and for each other post the fence over which it was found. */
function walkOver(posts, fences, start = 0) {
  const at = upTo(posts).map(() => []), up = Array(posts).fill(null), order = [start]
  fences.forEach(([a, b], i) => { at[a].push(i); at[b].push(i) })
  for (const x of order) for (const i of at[x]) { const y = fences[i][0] + fences[i][1] - x; if (y !== start && !up[y]) { up[y] = { from: x, by: i }; order.push(y) } }
  return { order, up }
}
/** Each post pairs the fences it owns. */
function collect(owner) {
  const alone = new Map(), pairs = []
  owner.forEach((x, i) => { if (alone.has(x)) { pairs.push([alone.get(x), i]); alone.delete(x) } else alone.set(x, i) })
  return pairs
}
function solve(posts, fences) {
  if (fences.length % 2) return []
  const owner = fences.map((f) => f[0]), { order, up } = walkOver(posts, fences), odd = Array(posts).fill(false)
  for (const x of owner) odd[x] = !odd[x]
  for (const x of order.slice(1).reverse()) if (odd[x]) { const { from, by } = up[x]; owner[by] = fences[by][0] + fences[by][1] - owner[by]; odd[x] = false; odd[from] = !odd[from] }
  return collect(owner)
}
// All posts hang together, some fences more than that needs, and as many as asked for if that is enough
function byChance(r, posts, count) {
  const at = r.shuffle(upTo(posts)), fences = at.slice(1).map((x, i) => [x, at[r.int(0, i)]])
  while (fences.length < count) { const a = r.int(0, posts - 1); fences.push([a, (a + r.int(1, posts - 1)) % posts]) }
  return { posts, fences: r.shuffle(fences.map(([a, b]) => (r.chance(0.5) ? [a, b] : [b, a]))) }
}
// A long row with its posts and fences in any order. One fence more if their number would be odd
function longRow(r, n) {
  const at = r.shuffle(upTo(n)), fences = at.slice(1).map((x, i) => (r.chance(0.5) ? [x, at[i]] : [at[i], x]))
  if (fences.length % 2) fences.push([at[0], at[1]])
  return { posts: n, fences: r.shuffle(fences) }
}
// Numbers that look like chance but are the same each time, for the input that measures the growth
function dice(seed) {
  let s = seed
  const int = (a, b) => { s = (s * 48271 + 11) % 2147483647; return a + (s % (b - a + 1)) }
  return { int, chance: (p) => int(0, 99) < 100 * p, shuffle: (xs) => { for (let i = xs.length - 1; i > 0; i--) { const k = int(0, i), x = xs[i]; xs[i] = xs[k]; xs[k] = x } return xs } }
}
// The best way with one thing changed, for the answers that are wrong
function handUpWith({ no = 'm % 2 === 1', first = '' }) {
  return `
function pairFences(posts, fences) {${first}
  const m = fences.length, at = Array.from({ length: posts }, () => []);
  fences.forEach(([a, b], i) => { at[a].push(i); at[b].push(i); });
  if (${no}) return [];
  const owner = fences.map(([a]) => a), has = Array(posts).fill(0), up = Array(posts).fill(-1), order = [0];
  for (const x of owner) has[x]++;
  for (const x of order) for (const i of at[x]) {
    const y = fences[i][0] + fences[i][1] - x;
    if (y !== 0 && up[y] < 0) { up[y] = i; order.push(y); }
  }
  for (let t = order.length - 1; t > 0; t--) {
    const x = order[t], i = up[x];
    if (has[x] % 2 === 0) continue;
    const other = fences[i][0] + fences[i][1] - owner[i];
    has[owner[i]]--;
    has[other]++;
    owner[i] = other;
  }
  const alone = Array(posts).fill(-1), pairs = [];
  owner.forEach((x, i) => { if (alone[x] < 0) { alone[x] = i; } else { pairs.push([alone[x], i]); alone[x] = -1; } });
  return pairs;
}
`
}
