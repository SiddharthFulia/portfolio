const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const said = (list) => (list.length < 2 ? `${list[0]}` : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
const replies = (n) => `${n === 0 ? 'no' : n} ${n === 1 ? 'reply' : 'replies'}`
function thread(to) {
  const n = to.length, kids = range(0, n).map(() => [])
  for (let v = 1; v < n; v++) kids[to[v]]?.push(v)
  return { n, kids, tree: (tone = {}, notes) => ({ cells: range(0, n), kids, root: 0, tone, ...(notes ? { notes } : {}) }) }
}
const talk = (n, to) => ({ replyTo: range(0, n).map((i) => (i ? to(i) : -1)) })
const THREAD = { type: 'tree', label: 'who replies to whom, 0 begins the talk' }

export default {
  rank: 14008,
  title: 'Widest family and its depth',
  also: ['node with the most children in a parent array', 'message with the most direct replies', 'count children from a list of parents'],
  level: 'easy',
  sections: ['binary-trees'],
  parts: { 'tree-techniques': 'parent-lists-and-codes' },
  tags: ['tree', 'counting', 'breadth-first search'],
  topics: ['trees'],
  about: 'A long talk in a forum: which message got the most direct replies, and how deep in the talk does it stand?',

  task: [
    'In a forum the messages of one talk are numbered in the order in which they were written. Message 0 begins the talk, and its entry in `replyTo` is -1. Every other message `i` is a reply to the older message `replyTo[i]`.',
    'Find the message with the most direct replies. A reply to a reply does not count for it. If several messages have the same largest number, take the one with the smallest number.',
    'Return a list with two numbers: this message, and its depth. Message 0 has depth 0, a reply to it has depth 1, a reply to that one has depth 2, and so on.',
  ],
  call: {
    name: 'mostAnswered',
    takes: { replyTo: { type: 'int[]', label: 'Reply to message', min: -1, max: 199998, least: 1, upTo: 200000, most: 9 } },
    gives: 'int[]',
    valid({ replyTo }) {
      if (replyTo[0] !== -1) return 'Message 0 begins the talk, so the first entry is -1.'
      const odd = replyTo.findIndex((p, i) => i && (p < 0 || p >= i))
      return odd > 0 ? `Message ${odd} has to be a reply to an older one, 0 to ${odd - 1}.` : undefined
    },
  },
  examples: [
    { in: { replyTo: [-1, 0, 0, 1, 1, 4, 4, 2, 4] }, out: [4, 2], why: 'Message 4 has the three replies 5, 6 and 8. The messages 0 and 1 have two each. And 4 is a reply to 1, which is a reply to 0. So its depth is 2.' },
    { in: { replyTo: [-1, 0, 1, 1, 0] }, out: [0, 0], why: 'Messages 0 and 1 both have two direct replies. The smaller number wins.' },
    { in: { replyTo: [-1] }, out: [0, 0], why: 'Nobody has replied. The only message has 0 replies, and no other one has more.' },
  ],
  limits: [
    { is: '1 to 200,000 messages', so: 'Going through the whole list for each message makes 40 billion looks. And the talk can be one chain in which everybody replies to the one before.' },
  ],
  hints: [
    'How often does the number of a message occur in the list? And what does that tell you?',
    'You do not have to search for each message by itself. What can every reply do for the message it belongs to?',
    'For the depth you need only one message. How do you get from it back to the beginning of the talk?',
  ],
  asks: {
    views: { tree: THREAD },
    *steps({ replyTo }) {
      const { tree } = thread(replyTo)
      yield { say: 'Nine messages. Number 0 begins the talk, and a line leads from each message to its direct replies.', tree: tree() }
      yield { say: 'Message 0 has two direct replies, 1 and 2. All the others are replies to replies.', tree: tree({ now: [0], good: [1, 2] }) }
      yield { say: 'Message 4 has three: 5, 6 and 8. Nobody has more.', tree: tree({ now: [4], good: [5, 6, 8] }) }
      yield { say: 'From 4 back to the beginning: first 1, then 0. That is a depth of 2. Return 4 and 2.', tree: tree({ now: [4], pair: [1, 0] }) }
    },
  },
  hidden: [
    { name: 'The same number twice', in: { replyTo: [-1, 0, 1, 2, 2, 1] }, breaks: 'Taking the last message with the largest number. Messages 1 and 2 both have two replies, and 1 wins.', catches: ['Takes the last one among equals'] },
    { name: 'Everybody replies to the last', in: { replyTo: [-1, 0, 1, 2, 3] }, breaks: 'Forgetting the rule for equals. All but the last one have exactly one reply, so message 0 wins.', catches: ['Takes the last one among equals'] },
    { name: 'The first one to have three', in: { replyTo: [-1, 0, 1, 1, 1, 0, 0] }, breaks: 'Choosing the winner while counting. Message 1 is the first with three replies, but in the end message 0 has three as well.', catches: ['Takes the first to reach the number'] },
    { name: 'Many further down', in: { replyTo: [-1, 0, 1, 1, 3, 3, 3] }, breaks: 'Counting the replies to replies too. Then message 0 would win with six.', catches: ['Counts replies to replies as well'] },
    { name: 'All the way to message 0', in: { replyTo: [-1, 0, 0, 2, 2, 2] }, breaks: 'Ending the way back one step too early. From message 2 there is still the step to message 0, so its depth is 1.', catches: ['Stops one step before the beginning'] },
    { name: 'Not the deepest one', in: { replyTo: [-1, 0, 0, 0, 1, 4] }, breaks: 'Returning how deep the whole talk is. Asked is only the depth of the message that was found.', catches: ['Returns the depth of the whole talk'] },
    { name: 'Five hundred by chance', size: 500, make: (r, n) => talk(n, (i) => r.int(Math.max(0, i - 8), i - 1)), breaks: 'Every one of these slips once more. In such a talk many messages have the same number of replies.', catches: ['Counts replies to replies as well', 'Stops one step before the beginning', 'Returns the depth of the whole talk'] },
    { name: 'Largest size, one long chain', size: 200000, make: (r, n) => talk(n, (i) => (i === n - 2 ? n - 4 : i - 1)), want: ({ replyTo }) => [replyTo.length - 4, replyTo.length - 4], breaks: 'Searching the whole list for each message. Or working out the depth anew for everybody: only one near the end has two replies.', catches: ['search-for-each-message'] },
    { name: 'Largest size, by chance', size: 200000, make: (r, n) => talk(n, (i) => r.int(Math.max(0, i - 50), i - 1)), breaks: 'Going through 200,000 messages again for each of them.', catches: ['search-for-each-message'] },
    { name: 'Largest size, all to the first', size: 200000, make: (r, n) => talk(n, () => 0), want: () => [0, 0], breaks: 'Searching the whole list for each message, although all replies belong to the same one.', catches: ['search-for-each-message'] },
  ],
  random(r, n = r.int(1, 9)) {
    const near = r.chance(0.6)
    return talk(n, (i) => r.int(near ? Math.max(0, i - 3) : 0, i - 1))
  },
  worst: (n) => talk(n, (i) => i - 1),

  approaches: [
    {
      id: 'search-for-each-message',
      name: 'Search the list for each message',
      time: 'O(n²)', space: 'O(1)',
      cost: 'For each message the whole list is read once. With 200,000 messages that is 40 billion looks.',
      idea: [
        'A direct reply to message `v` is an entry `v` in the list. So for each message go through the list and count how often its number occurs.',
        'Keep the best one. Only a message with more replies takes its place, one with the same number does not. So the smallest number wins among equals.',
        'For the depth go from the best message to the one it replies to, and so on, until you are at message 0. Count the steps.',
      ],
      right: 'Each reply stands in the list exactly once, with the number of the message it belongs to. So the count is the number of direct replies. The messages are tried from the smallest number on, and a tie changes nothing.',
      use: 'For short talks, or when there is no room for a second list.',
      views: { tree: THREAD, list: { type: 'row', label: 'replyTo' } },
      *steps({ replyTo }) {
        const { n, kids, tree } = thread(replyTo), list = (tone = {}) => ({ cells: [...replyTo], tone })
        let best = 0, most = -1
        for (let v = 0; v < n; v++) {
          const many = kids[v].length, better = many > most
          if (better) { best = v; most = many }
          yield { at: [many ? 'count' : 'look', ...(better ? ['better'] : [])], say: `Number ${v} ${many ? `occurs ${many === 1 ? 'once' : many === 2 ? 'twice' : `${many} times`}` : 'does not occur'} in the list.${better ? ` Message ${v} is the best so far.` : many === most ? ` That is as many as message ${best} has, so ${best} stays.` : ''}`, vars: { v, many, best, most }, tree: tree({ now: [v], good: kids[v] }), list: list({ good: kids[v] }) }
        }
        const way = []
        for (let v = best; v > 0; v = replyTo[v]) way.push(replyTo[v])
        yield { at: 'end', say: way.length ? `Message ${best} has the most. From there back to the beginning: ${said(way)}. The depth is ${way.length}.` : 'Message 0 has the most, and it stands at the beginning. The depth is 0.', vars: { best, depth: way.length }, tree: tree({ now: [best], pair: way }), list: list() }
        return [best, way.length]
      },
      code: {
        python: `
def most_answered(reply_to):
    best, most = 0, -1
    for v in range(len(reply_to)):
        many = 0                                  #@ look
        for target in reply_to:
            if target == v:
                many += 1                         #@ count
        if many > most:
            best, most = v, many                  #@ better
    depth, v = 0, best
    while v > 0:
        v = reply_to[v]
        depth += 1
    return [best, depth]                          #@ end
`,
        js: `
function mostAnswered(replyTo) {
  let best = 0, most = -1;
  for (let v = 0; v < replyTo.length; v++) {
    let many = 0;                                 //@ look
    for (const target of replyTo) {
      if (target === v) many++;                   //@ count
    }
    if (many > most) {
      best = v;                                   //@ better
      most = many;                                //@ better
    }
  }
  let depth = 0;
  for (let v = best; v > 0; v = replyTo[v]) depth++;
  return [best, depth];                           //@ end
}
`,
        java: `
class Solution {
  static int[] mostAnswered(int[] replyTo) {
    int best = 0, most = -1;
    for (int v = 0; v < replyTo.length; v++) {
      int many = 0;                               //@ look
      for (int target : replyTo) {
        if (target == v) many++;                  //@ count
      }
      if (many > most) {
        best = v;                                 //@ better
        most = many;                              //@ better
      }
    }
    int depth = 0;
    for (int v = best; v > 0; v = replyTo[v]) depth++;
    return new int[] {best, depth};               //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> mostAnswered(const vector<int>& replyTo) {
  int best = 0, most = -1;
  for (int v = 0; v < (int)replyTo.size(); v++) {
    int many = 0;                                 //@ look
    for (int target : replyTo) {
      if (target == v) many++;                    //@ count
    }
    if (many > most) {
      best = v;                                   //@ better
      most = many;                                //@ better
    }
  }
  int depth = 0;
  for (int v = best; v > 0; v = replyTo[v]) depth++;
  return {best, depth};                           //@ end
}
`,
      },
    },
    {
      id: 'one-counter-each',
      name: 'One counter for each message',
      time: 'O(n)', space: 'O(n)',
      cost: 'One round through the list for the counters, one to find the largest, and at most one more back to the beginning of the talk.',
      idea: [
        'Turn the question round. Instead of asking each message for its replies, let every reply speak up once: it adds 1 to the counter of the message it belongs to. Message 0 is no reply, so begin with message 1.',
        'Then look for the largest counter, from the smallest number on. Take a new message only if its counter is really larger.',
        'The depth is needed for this one message only. Go back along `replyTo` until message 0 and count the steps.',
      ],
      right: 'Every reply adds to exactly one counter, that of its message. So at the end each counter holds the number of direct replies. Each step back leads to the message one level higher, and only message 0 has the depth 0, so the number of steps is the depth.',
      use: 'Whenever you count for many at once: go once through what is counted, not once for each counter.',
      views: { tree: { type: 'tree', label: 'the talk, below: replies counted so far' } },
      *steps({ replyTo }) {
        const { n, kids, tree } = thread(replyTo), many = Array(n).fill(0)
        yield { at: 'begin', say: 'Each message gets a counter with 0.', vars: {}, tree: tree({}, [...many]) }
        for (let i = 1; i < n; i++) {
          many[replyTo[i]]++
          yield { at: 'count', say: `Message ${i} is a reply to ${replyTo[i]}, which has ${replies(many[replyTo[i]])} now.`, vars: { i }, tree: tree({ now: [i], good: [replyTo[i]] }, [...many]) }
        }
        const most = Math.max(...many), best = many.indexOf(most), equal = range(0, n).filter((v) => many[v] === most), way = []
        yield { at: 'best', say: equal.length > 1 ? `The largest counter is ${most}. ${said(equal)} have it, and the smallest number wins: ${best}.` : `The largest counter is ${most}, and only message ${best} has it.`, vars: { best }, tree: tree({ good: [best], pair: equal.slice(1) }, [...many]) }
        for (let v = best; v > 0; v = replyTo[v]) way.push(replyTo[v])
        yield { at: 'end', say: way.length ? `Back to the beginning: from ${best} to ${said(way)}. That is a depth of ${way.length}.` : `Message 0 begins the talk, so its depth is 0.`, vars: { best, depth: way.length }, tree: tree({ now: [best], pair: way, good: kids[best] }, [...many]) }
        return [best, way.length]
      },
      code: {
        python: `
def most_answered(reply_to):
    n = len(reply_to)
    many = [0] * n                                #@ begin
    for i in range(1, n):
        many[reply_to[i]] += 1                    #@ count
    best = 0
    for v in range(1, n):
        if many[v] > many[best]:
            best = v
    depth, v = 0, best                            #@ best
    while v > 0:
        v = reply_to[v]
        depth += 1
    return [best, depth]                          #@ end
`,
        js: `
function mostAnswered(replyTo) {
  const many = replyTo.map(() => 0);              //@ begin
  for (let i = 1; i < replyTo.length; i++) {
    many[replyTo[i]]++;                           //@ count
  }
  let best = 0, depth = 0;
  for (let v = 1; v < many.length; v++) {
    if (many[v] > many[best]) best = v;
  }
  let v = best;                                   //@ best
  while (v > 0) {
    v = replyTo[v];
    depth++;
  }
  return [best, depth];                           //@ end
}
`,
        java: `
class Solution {
  static int[] mostAnswered(int[] replyTo) {
    int[] many = new int[replyTo.length];         //@ begin
    for (int i = 1; i < replyTo.length; i++) {
      many[replyTo[i]]++;                         //@ count
    }
    int best = 0, depth = 0;
    for (int v = 1; v < many.length; v++) {
      if (many[v] > many[best]) best = v;
    }
    int v = best;                                 //@ best
    while (v > 0) {
      v = replyTo[v];
      depth++;
    }
    return new int[] {best, depth};               //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> mostAnswered(const vector<int>& replyTo) {
  int n = replyTo.size();
  vector<int> many(n, 0);                         //@ begin
  for (int i = 1; i < n; i++) {
    many[replyTo[i]]++;                           //@ count
  }
  int best = 0, depth = 0;
  for (int v = 1; v < n; v++) {
    if (many[v] > many[best]) best = v;
  }
  int v = best;                                   //@ best
  while (v > 0) {
    v = replyTo[v];
    depth++;
  }
  return {best, depth};                           //@ end
}
`,
      },
    },
  ],
  wrong: [
    ...[
      ['Takes the last one among equals', 'many[v] >= many[best]', 'v', ''],
      ['Stops one step before the beginning', 'many[v] > many[best]', 'replyTo[v]', ''],
      ['Counts replies to replies as well', 'many[v] > many[best]', 'v', 'for (let i = replyTo.length - 1; i > 0; i--) many[replyTo[i]] += many[i];'],
    ].map(([name, better, ahead, more]) => ({
      name,
      js: `
function mostAnswered(replyTo) {
  const many = replyTo.map(() => 0);
  for (let i = 1; i < replyTo.length; i++) many[replyTo[i]]++;
  ${more}
  let best = 0, depth = 0;
  for (let v = 1; v < many.length; v++) if (${better}) best = v;
  for (let v = best; ${ahead} > 0; v = replyTo[v]) depth++;
  return [best, depth];
}
`,
    })),
    {
      name: 'Takes the first to reach the number',
      js: `
function mostAnswered(replyTo) {
  const many = replyTo.map(() => 0);
  let best = 0, depth = 0;
  for (let i = 1; i < replyTo.length; i++) {
    many[replyTo[i]]++;
    if (many[replyTo[i]] > many[best]) best = replyTo[i];
  }
  for (let v = best; v > 0; v = replyTo[v]) depth++;
  return [best, depth];
}
`,
    },
    {
      name: 'Returns the depth of the whole talk',
      js: `
function mostAnswered(replyTo) {
  const many = replyTo.map(() => 0), depth = replyTo.map(() => 0);
  let best = 0, deepest = 0;
  for (let i = 1; i < replyTo.length; i++) {
    many[replyTo[i]]++;
    depth[i] = depth[replyTo[i]] + 1;
    deepest = Math.max(deepest, depth[i]);
  }
  for (let v = 1; v < many.length; v++) if (many[v] > many[best]) best = v;
  return [best, deepest];
}
`,
    },
  ],
  mistakes: [
    { title: 'Letting the later one win', text: 'With “at least as many” instead of “more”, each message with the same number takes the place of the one before. Asked is the smallest number.', wrong: 'Takes the last one among equals', shows: { replyTo: [-1, 0, 1] } },
    { title: 'Counting the -1', text: 'The entry of message 0 is -1, and there is no message with this number. Java stops there, and C++ writes outside the list. In Python the place -1 is the last one, so the last message gets a reply too many. Here that goes well, but only by luck: message 0 never has fewer, and the smaller number wins. Begin with message 1.' },
    { title: 'Counting all that come after', text: 'Only direct replies count. If you also add the replies to replies, message 0 wins every time, because everything hangs on it.', wrong: 'Counts replies to replies as well', shows: { replyTo: [-1, 0, 1, 1] } },
    { title: 'One step too few or too many', text: 'The depth says how many steps it takes back to the beginning of the talk. Message 0 itself has 0, and a direct reply to it has 1. So go on until you are at message 0, not only until the next one would be it.', wrong: 'Stops one step before the beginning', shows: { replyTo: [-1, 0, 1, 1] } },
  ],
  questions: [
    { q: 'Could I work out the depths of all messages too?', a: 'Yes, in one round: each message is one deeper than the one it replies to, and that one is older and already done. Here only one depth is asked for, so the way back is enough.' },
    { q: 'What if the numbers were in no order?', a: 'The counters do not mind. And the way back from one message works as well, as long as the list forms a tree.' },
    { q: 'Can I find the winner while I count?', a: 'Yes, but be careful with equals. The first message that reaches the largest number need not be the one with the smallest number. Compare the numbers of the messages when two counters are the same.' },
  ],
  related: ['height-from-a-list-of-parents', 'centre-of-a-star', 'size-of-every-subtree'],
}
