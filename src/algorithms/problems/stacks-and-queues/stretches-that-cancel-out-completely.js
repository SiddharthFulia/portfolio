const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const ABC = 'abcdefghijklmnopqrstuvwxyz'
const pairsOf = (m) => m * (m - 1) / 2
const pieces = (k) => (k === 1 ? 'one piece' : `${k} pieces`)

// n beads in `kinds` colours. With the chance `back` the next bead takes away the newest one that is left.
function wire(r, n, kinds, back) {
  const stack = []
  let text = ''
  for (let i = 0; i < n; i++) {
    const c = stack.length && r.chance(back) ? stack.at(-1) : ABC[r.int(0, kinds - 1)]
    if (stack.at(-1) === c) stack.pop(); else stack.push(c)
    text += c
  }
  return text
}
// A row in which no two neighbours are equal, and behind it the same row backwards
function mirror(n, next) {
  const half = []
  while (half.length < n >> 1) { const c = next(half.length); half.push(c === half.at(-1) ? ABC[(ABC.indexOf(c) + 1) % 26] : c) }
  return half.join('') + half.reverse().join('')
}

export default {
  rank: 10024,
  title: 'Stretches that cancel out completely',
  also: ['stack exterminable arrays', 'count substrings that vanish by removing equal pairs', 'number of reducible substrings'],
  level: 'very hard',
  sections: ['hashing', 'strings'],
  parts: { 'stacks-and-queues': 'collisions-and-removals' },
  tags: ['stack', 'tree', 'counting'],
  topics: ['stacks', 'tries'],
  about: 'Equal neighbours fall off a wire of beads, again and again. Count the pieces of it from which nothing is left.',

  task: [
    'Glass beads in up to 26 colours are threaded on a wire with gaps between them, written as small letters. Cut out a piece and hold it upright, and its beads slide together. Whenever two beads of the same colour touch, both fall off. The others slide on, and two of them may touch then.',
    'You get all `beads` from left to right. Count the pieces from which nothing is left in the end. A piece is any stretch of neighbouring beads, at least one. Pieces at different places count separately, even if they look the same.',
    'It makes no difference which pair falls off first: what is left in the end is always the same.',
  ],
  call: {
    name: 'vanishingPieces',
    takes: { beads: { type: 'string', label: 'Beads on the wire', letters: 'a-z', lettersSay: 'only small letters from a to z', least: 1, upTo: 300000, most: 8 } },
    gives: 'long',
  },
  examples: [
    { in: { beads: 'rggrbbr' }, out: 6, why: 'gg, bb, rggr and rbbr vanish, and so do rggrbb and ggrbbr. From the whole wire one r is left.' },
    { in: { beads: 'aaaa' }, out: 4, why: 'aa is there three times, at three places. The whole wire vanishes too. From aaa one bead is left.' },
    { in: { beads: 'abab' }, out: 0, why: 'Each colour is there twice, but equal beads never touch. So nothing falls off in any piece.' },
  ],
  limits: [
    { is: '1 to 300,000 beads', so: 'There are 45 billion pieces. Even if each of them took one step only, that would be far too slow.' },
    { is: 'Only small letters from a to z', so: '26 colours, so a list with one entry for each colour is short. The answer can be over 22 billion and needs 64 bits.', met: ({ beads }) => beads.length === 300000 },
  ],
  hints: [
    'First take one piece only. How do you find out in one walk what is left of it? Think of the beads that are left as a stack.',
    'Now do this walk once over the whole wire and look at the stack before a piece and behind it. What must be true of the two if the piece vanishes?',
    'You have to find equal stacks, and comparing them letter by letter is too slow. But from one moment to the next a stack changes at its top only. Could each different stack get a place of its own, so that you walk from place to place?',
  ],
  asks: {
    views: { beads: { type: 'row', label: 'beads' } },
    *steps({ beads }) {
      const draw = (say, tone = {}, span = {}) => ({ say, beads: { cells: beads, tone, span } })
      yield draw('Seven beads. Which pieces of the wire vanish completely?')
      yield draw('The two g touch and fall off. So the piece gg vanishes.', { good: [1, 2] }, { piece: [1, 2] })
      yield draw('In rggr the two r touch after that, and they fall off too.', { gone: [1, 2], good: [0, 3] }, { piece: [0, 3] })
      yield draw('Behind it bb vanishes as well, so rggrbb is one more piece.', { gone: range(0, 4), good: [4, 5] }, { piece: [0, 5] })
      yield draw('ggrbbr begins one bead later and vanishes too: gg goes, then bb, then the two r.', { gone: [1, 2, 4, 5], good: [3, 6] }, { piece: [1, 6] })
      yield draw('From ggrb two beads are left, r and b. This piece does not count.', { gone: [1, 2], bad: [3, 4] }, { piece: [1, 4] })
      yield draw('With bb and rbbr there are 6 pieces from which nothing is left.')
    },
  },
  hidden: [
    { name: 'A single bead', in: { beads: 'q' }, breaks: 'Counting a piece without beads. One bead has nothing to touch, so the answer is 0.' },
    { name: 'Five of the same colour', in: { beads: 'aaaaa' }, breaks: 'Counting one piece for each beginning. From the first two beads on there is a piece with two beads and one with four.', catches: ['Counts only the shortest piece from each beginning'] },
    { name: 'Two pairs side by side', in: { beads: 'aabb' }, breaks: 'Comparing only how many beads are left. One bead is left behind the first a and behind the first b, but not the same one.', catches: ['Compares only the height of the stacks'] },
    { name: 'Twice the same three', in: { beads: 'abcabc' }, breaks: 'Checking only that each colour comes an even number of times. Here that is true, and still no two equal beads touch.', catches: ['Only checks for an even number of each colour'] },
    { name: 'The first bead stays', in: { beads: 'cabbaba' }, breaks: 'Looking only for moments when nothing is left. The c stays to the end, but abba and bb behind it vanish.', catches: ['Counts only when the whole stack is empty', 'Compares the beads that are left, not their order'] },
    { name: 'Three equal ones between two', in: { beads: 'abbba' }, breaks: 'Pairing beads for good. The middle b can go with the left one or with the right one, and both pieces count.', catches: ['Counts only when the whole stack is empty'] },
    { name: 'The same height and the same top', in: { beads: 'abbacb' }, breaks: 'Comparing only the height and the bead on top. Behind the first b and behind the last one two beads are left, ab and cb.', catches: ['Compares only the height and the top bead'] },
    { name: 'The same beads in another order', in: { beads: 'abbaba' }, breaks: 'Comparing which beads are left and not their order. Behind the first b that is ab, and at the end it is ba.', catches: ['Compares the beads that are left, not their order'] },
    { name: 'Everything vanishes, from inside out', in: { beads: 'abcddcba' }, breaks: 'Forgetting the moment before the first bead. Nothing is left there either, and the whole wire is a piece as well.', catches: ['Forgets the moment before the first bead'] },
    { name: 'Largest size, one colour', size: 300000, make: (r, n) => ({ beads: 'z'.repeat(n) }), want: ({ beads }) => pairsOf(Math.floor(beads.length / 2) + 1) + pairsOf(Math.ceil(beads.length / 2)), breaks: 'Counting the pieces one by one, or in 32 bits. There are 22,500,000,000 of them.', catches: ['a-stack-for-each-beginning', 'Counts only the shortest piece from each beginning', 'Counts in 32 bits'] },
    { name: 'Largest size, up and down once', size: 300000, make: 'worst', want: ({ beads }) => beads.length / 2, breaks: 'Keeping a copy of each stack, or comparing them letter by letter. They are up to 150,000 beads high.', catches: ['a-stack-for-each-beginning', 'Forgets the moment before the first bead'] },
    { name: 'Largest size, nothing falls off', size: 300000, make: (r, n) => ({ beads: 'abc'.repeat(Math.ceil(n / 3)).slice(0, n) }), want: () => 0, breaks: 'A walk by recursion. All 300,000 beads stay, and each one lies one step deeper than the one before.', catches: ['a-stack-for-each-beginning', 'Only checks for an even number of each colour'] },
    { name: 'Largest size, the same eight again', size: 300000, make: (r, n) => ({ beads: 'abbacbbc'.repeat(Math.ceil(n / 8)).slice(0, n) }), breaks: 'Comparing each moment with all earlier ones that have the same stack. There are only five different stacks here.', catches: ['a-stack-for-each-beginning', 'Counts in 32 bits', 'Compares only the height and the top bead'] },
    { name: 'Largest size, pairs of all colours', size: 300000, make: (r, n) => ({ beads: range(0, n >> 1).map(() => ABC[r.int(0, 25)].repeat(2)).join('') }), breaks: 'Going by the height again. At every second moment one bead is left, but in 26 different colours.', catches: ['a-stack-for-each-beginning', 'Compares only the height of the stacks', 'Counts in 32 bits'] },
    { name: 'Largest size, by chance', size: 300000, make: 'random', breaks: 'Anything that works only for short or tidy wires. The stack grows and shrinks, and comes back to old shapes on other ways.', catches: ['a-stack-for-each-beginning', 'Compares only the height of the stacks', 'Only checks for an even number of each colour'] },
  ],
  random: (r, n = r.int(1, 8)) => ({ beads: wire(r, n, n > 8 ? 3 : r.pick([1, 2, 2, 3]), r.pick([0.2, 0.45])) }),
  worst: (n) => ({ beads: mirror(n, (i) => ABC[(i * i + i) % 26]) }),

  approaches: [
    {
      id: 'a-stack-for-each-beginning',
      name: 'Run a stack from each beginning',
      time: 'O(n²)', space: 'O(n)',
      cost: 'Each of the n beginnings walks to the end of the wire, one step per bead. For 300,000 beads that makes 45 billion steps.',
      idea: [
        'What is left of a piece can be kept on a stack. A new bead meets the one on top: if both have the same colour, the upper one is taken off and the new one is gone too. Otherwise the new one is laid on top.',
        'Start with an empty stack at each beginning and walk to the end. Each time the stack is empty again, the piece up to here has vanished.',
      ],
      right: 'The stack never holds two equal neighbours, so it is exactly what is left of the piece so far. An empty stack therefore means that nothing is left. Each piece has one beginning and one end, so it is looked at once.',
      use: 'For wires of a few thousand beads, and to see what the stack does.',
      views: { beads: { type: 'row', label: 'beads' }, height: { type: 'row', label: 'beads left, for each end of the piece', index: false } },
      *steps({ beads }) {
        const n = beads.length
        let total = 0
        yield { at: 'begin', say: 'Try each bead as a beginning. Below each possible end stands how many beads are left.', vars: { pieces: 0 }, beads: { cells: beads }, height: { cells: Array(n).fill(null) } }
        for (let start = 0; start < n; start++) {
          const stack = [], height = Array(n).fill(null)
          for (let i = start; i < n; i++) { if (stack.at(-1) === beads[i]) stack.pop(); else stack.push(beads[i]); height[i] = stack.length }
          const ends = range(start, n).filter((i) => !height[i])
          total += ends.length
          yield { at: ['start', 'run', ...(ends.length ? ['found'] : [])], say: ends.length ? `From index ${start} on nothing is left at ${ends.length === 1 ? `index ${ends[0]}` : `the indexes ${ends.slice(0, -1).join(', ')} and ${ends.at(-1)}`}. That makes ${pieces(ends.length)}.` : `From index ${start} on something is always left, so no piece that begins here vanishes.`, vars: { start, pieces: total }, beads: { cells: beads, at: { start }, tone: { now: [start], gone: range(0, start) } }, height: { cells: height, tone: { good: ends } } }
        }
        yield { at: 'end', say: `All beginnings together have ${pieces(total)}. Most beads were looked at again and again.`, vars: { pieces: total }, beads: { cells: beads }, height: { cells: Array(n).fill(null) } }
        return total
      },
      code: {
        python: `
def vanishing_pieces(beads):
    pieces = 0                                    #@ begin
    for start in range(len(beads)):
        stack = []                                #@ start
        for i in range(start, len(beads)):        #@ run
            if stack and stack[-1] == beads[i]:   #@ run
                stack.pop()
            else:
                stack.append(beads[i])            #@ run
            if not stack:                         #@ run
                pieces += 1                       #@ found
    return pieces                                 #@ end
`,
        js: `
function vanishingPieces(beads) {
  let pieces = 0;                                 //@ begin
  for (let start = 0; start < beads.length; start++) {
    const stack = [];                             //@ start
    for (let i = start; i < beads.length; i++) {  //@ run
      if (stack.length && stack.at(-1) === beads[i]) {   //@ run
        stack.pop();
      } else {
        stack.push(beads[i]);                     //@ run
      }
      if (!stack.length) {                        //@ run
        pieces++;                                 //@ found
      }
    }
  }
  return pieces;                                  //@ end
}
`,
        java: `
class Solution {
  static long vanishingPieces(String beads) {
    int n = beads.length();
    char[] stack = new char[n];
    long pieces = 0;                              //@ begin
    for (int start = 0; start < n; start++) {
      int size = 0;                               //@ start
      for (int i = start; i < n; i++) {           //@ run
        if (size > 0 && stack[size - 1] == beads.charAt(i)) {   //@ run
          size--;
        } else {
          stack[size++] = beads.charAt(i);        //@ run
        }
        if (size == 0) {                          //@ run
          pieces++;                               //@ found
        }
      }
    }
    return pieces;                                //@ end
  }
}
`,
        cpp: `
#include <string>
using namespace std;

long long vanishingPieces(const string& beads) {
  int n = beads.size();
  long long pieces = 0;                           //@ begin
  for (int start = 0; start < n; start++) {
    string stack;                                 //@ start
    for (int i = start; i < n; i++) {             //@ run
      if (!stack.empty() && stack.back() == beads[i]) {   //@ run
        stack.pop_back();
      } else {
        stack.push_back(beads[i]);                //@ run
      }
      if (stack.empty()) {                        //@ run
        pieces++;                                 //@ found
      }
    }
  }
  return pieces;                                  //@ end
}
`,
      },
    },
    {
      id: 'jump-to-the-partner',
      name: 'Jump from each bead to its partner',
      time: 'O(n)', space: 'O(n)',
      cost: 'For each place a list with one entry per colour is copied, 26 small steps. For 300,000 beads that is about 8 million, and the lists fill 31 MB.',
      idea: [
        'If a piece vanishes, its first bead falls off together with some later one, its partner. Everything between the two has vanished before. So the shortest piece from a beginning goes up to the partner, and each longer one is this piece followed by another that vanishes. With that, the number for a beginning is 1 plus the number for the place behind its partner.',
        'To find partners quickly, go from right to left and keep a list for each place: for each colour the first place where a bead of this colour would touch, because all before it has vanished.',
        'The partner of a bead stands in the list of the next place, under its own colour. And its own list is the one from behind the partner, with one change: its own colour is right here.',
      ],
      right: 'Seen from a bead, the next beads come on top of it and leave again. The first one of its colour that reaches it takes it away, and what came between has vanished by then. So the partner is the first such place and no other. Behind the partner everything begins anew with an empty stack, and that is why list and number can be taken over from there.',
      use: 'When you need the partners themselves, or the longest piece from each beginning. With very many colours the lists get too large.',
      views: { after: { type: 'grid', look: 'table', label: 'first index where this colour would touch' }, count: { type: 'row', label: 'pieces that begin here', index: false } },
      *steps({ beads }) {
        const n = beads.length, colours = [...new Set(beads)].sort(), after = Array(n + 1).fill(null), count = Array(n + 1).fill(null)
        after[n] = {}
        count[n] = 0
        const draw = (tone = {}, countTone = {}) => ({ after: { rows: colours.map((c) => range(0, n + 1).map((i) => after[i]?.[c] ?? null)), top: [...beads, 'end'], left: colours, tone }, count: { cells: [...count], tone: countTone } })
        yield { at: 'begin', say: 'Go from right to left. Behind the last bead nothing can touch, and no piece begins there.', vars: {}, ...draw({}, { now: [n] }) }
        for (let i = n - 1; i >= 0; i--) {
          const c = beads[i], row = colours.indexOf(c), partner = after[i + 1][c]
          after[i] = { ...(partner === undefined ? {} : after[partner + 1]), [c]: i }
          count[i] = partner === undefined ? 0 : 1 + count[partner + 1]
          yield partner === undefined
            ? { at: ['look', 'alone', 'own'], say: `The ${c} at index ${i} looks into the next list, and its colour is not there. No partner, so no piece begins here.`, vars: { i }, ...draw({ now: [[row, i]], bad: [[row, i + 1]] }, { now: [i] }) }
            : { at: ['look', 'jump', 'own'], say: `The ${c} at index ${i} has its partner at index ${partner}. Behind that ${count[partner + 1] ? `${count[partner + 1] === 1 ? 'begins one more piece' : `begin ${count[partner + 1]} more`}, so 1 + ${count[partner + 1]} = ${count[i]}` : 'no piece begins, so it is one'}.`, vars: { i, partner }, ...draw({ now: [[row, i]], good: [[row, i + 1]], pair: colours.flatMap((x, k) => (after[partner + 1][x] === undefined ? [] : [[k, partner + 1]])) }, { now: [i], pair: [partner + 1] }) }
        }
        const total = count.reduce((a, b) => a + b, 0)
        yield { at: 'end', say: `Add up the numbers of all beginnings: ${total}.`, vars: {}, ...draw({}, { good: range(0, n).filter((i) => count[i]) }) }
        return total
      },
      code: {
        python: `
from array import array

def vanishing_pieces(beads):
    n = len(beads)
    after = array("i", [-1]) * (26 * (n + 1))          #@ begin
    count = [0] * (n + 1)                              #@ begin
    for i in range(n - 1, -1, -1):
        colour = ord(beads[i]) - 97
        partner = after[26 * (i + 1) + colour]         #@ look
        if partner >= 0:
            behind = 26 * (partner + 1)                #@ jump
            after[26 * i:26 * i + 26] = after[behind:behind + 26]   #@ jump
            count[i] = 1 + count[partner + 1]          #@ jump
        else:
            count[i] = 0                               #@ alone
        after[26 * i + colour] = i                     #@ own
    return sum(count)                                  #@ end
`,
        js: `
function vanishingPieces(beads) {
  const n = beads.length;
  const after = new Int32Array(26 * (n + 1)).fill(-1);   //@ begin
  const count = new Array(n + 1).fill(0);              //@ begin
  let pieces = 0;
  for (let i = n - 1; i >= 0; i--) {
    const colour = beads.charCodeAt(i) - 97;
    const partner = after[26 * (i + 1) + colour];      //@ look
    if (partner >= 0) {
      const behind = 26 * (partner + 1);               //@ jump
      after.copyWithin(26 * i, behind, behind + 26);   //@ jump
      count[i] = 1 + count[partner + 1];               //@ jump
    } else {
      count[i] = 0;                                    //@ alone
    }
    after[26 * i + colour] = i;                        //@ own
    pieces += count[i];
  }
  return pieces;                                       //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long vanishingPieces(String beads) {
    int n = beads.length();
    int[] after = new int[26 * (n + 1)];
    Arrays.fill(after, -1);                            //@ begin
    int[] count = new int[n + 1];                      //@ begin
    long pieces = 0;
    for (int i = n - 1; i >= 0; i--) {
      int colour = beads.charAt(i) - 'a';
      int partner = after[26 * (i + 1) + colour];      //@ look
      if (partner >= 0) {
        System.arraycopy(after, 26 * (partner + 1), after, 26 * i, 26);   //@ jump
        count[i] = 1 + count[partner + 1];             //@ jump
      } else {
        count[i] = 0;                                  //@ alone
      }
      after[26 * i + colour] = i;                      //@ own
      pieces += count[i];
    }
    return pieces;                                     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

long long vanishingPieces(const string& beads) {
  int n = beads.size();
  vector<int> after(26 * (n + 1), -1);                 //@ begin
  vector<int> count(n + 1, 0);                         //@ begin
  long long pieces = 0;
  for (int i = n - 1; i >= 0; i--) {
    int colour = beads[i] - 'a';
    int partner = after[26 * (i + 1) + colour];        //@ look
    if (partner >= 0) {
      auto behind = after.begin() + 26 * (partner + 1);   //@ jump
      copy(behind, behind + 26, after.begin() + 26 * i);   //@ jump
      count[i] = 1 + count[partner + 1];               //@ jump
    } else {
      count[i] = 0;                                    //@ alone
    }
    after[26 * i + colour] = i;                        //@ own
    pieces += count[i];
  }
  return pieces;                                       //@ end
}
`,
      },
    },
    {
      id: 'tree-of-stacks',
      name: 'Walk through a tree of all stacks',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each bead is one step in the tree, up or down, and adds one node at most. So 300,000 beads make at most 300,001 nodes.',
      idea: [
        'Run one stack over the whole wire. A piece vanishes exactly when the stack looks the same before it and behind it. So count for each moment how many earlier moments had the same stack.',
        'Stacks that are equal have to be found without comparing them. Draw a tree: the root is the empty stack, and each way down from it spells a stack from bottom to top. Every possible stack is one node then, and equal stacks are the same node.',
        'To lay a bead on top means to go down to the child with this colour. To take the top off means to go up to the parent. Each node counts how often you have been there. When you come again, every earlier visit gives one piece that vanishes.',
      ],
      right: [
        'Two equal beads that come one after the other leave the stack as it was: either the first is laid down and the second takes it off, or the first takes one off and the second puts an equal one back. So you can strike such a pair anywhere in the wire, and the stacks behind it do not change. If a piece vanishes pair by pair, the stack behind it must be the one before it.',
        'The other way round: say the stack S is the same before and behind the piece. Put the beads of S in front, from top to bottom. They cancel S, so before the piece nothing is left, and behind it nothing either. So the piece, run on an empty stack, ends with an empty one.',
      ],
      use: 'Whenever a stack runs along a text and you need to know at which moments it looks the same. With a map for the children it works for any number of colours.',
      views: { beads: { type: 'row', label: 'beads, with the shortest piece ending here' }, tree: { type: 'tree', label: 'all stacks so far, and when they were there' } },
      *steps({ beads }) {
        const n = beads.length, letter = ['·'], parent = [0], kids = [[]], visits = [[0]]
        let node = 0, total = 0
        const name = (k) => { let text = ''; for (; k; k = parent[k]) text = letter[k] + text; return text }
        const draw = (i, tone = {}, span = {}, treeTone = {}) => ({ beads: { cells: beads, at: i >= 0 && i < n ? { i } : {}, tone, span }, tree: { cells: [...letter], kids: kids.map((k) => [...k]), root: 0, at: { node }, tone: treeTone, notes: Object.fromEntries(visits.map((v, k) => [k, v.length > 3 ? `${v.length} times` : v.join(' ')])) } })
        yield { at: 'begin', say: 'The root is the empty stack. We are there at moment 0, before the first bead.', vars: { pieces: 0 }, ...draw(-1, {}, {}, { now: [0] }) }
        for (let i = 0; i < n; i++) {
          const c = beads[i], at = []
          let how
          if (node && letter[node] === c) {
            node = parent[node]
            at.push('up')
            how = `The ${c} takes the ${c} off the stack, so go up. `
          } else {
            let child = kids[node].find((k) => letter[k] === c)
            if (child === undefined) {
              child = letter.length
              letter.push(c); parent.push(node); kids.push([]); visits.push([]); kids[node].push(child)
              at.push('grow')
            }
            at.push('down')
            node = child
            how = `The ${c} is laid on top${at.includes('grow') ? '' : ', so go down'}. `
          }
          const before = visits[node], found = before.length, last = before.at(-1)
          total += found
          const words = found ? `The ${node ? `stack “${name(node)}”` : 'empty stack'} was there ${found === 1 ? 'once' : `${found} times`} before: ${pieces(found)}.` : `The stack “${name(node)}” was never there, so it gets a new node.`
          visits[node] = [...before, i + 1]
          yield { at: [...at, 'count'], say: how + words, vars: { pieces: total }, ...draw(i, found ? { good: range(last, i + 1) } : { now: [i] }, found ? { piece: [last, i] } : {}, { [found ? 'good' : 'now']: [node] }) }
        }
        yield { at: 'end', say: `Each pair of visits to the same node is one piece, ${total} in all.`, vars: { pieces: total }, ...draw(-1, {}, {}, { good: visits.flatMap((v, k) => (v.length > 1 ? [k] : [])) }) }
        return total
      },
      code: {
        python: `
def vanishing_pieces(beads):
    child, parent, colour, visits = {}, [0], [""], [1]     #@ begin
    node = pieces = 0                                      #@ begin
    for bead in beads:
        if colour[node] == bead:
            node = parent[node]                            #@ up
        else:
            if (node, bead) not in child:
                child[node, bead] = len(parent)            #@ grow
                parent.append(node)                        #@ grow
                colour.append(bead)                        #@ grow
                visits.append(0)                           #@ grow
            node = child[node, bead]                       #@ down
        pieces += visits[node]                             #@ count
        visits[node] += 1                                  #@ count
    return pieces                                          #@ end
`,
        js: `
function vanishingPieces(beads) {
  const child = new Int32Array(26 * (beads.length + 1));   //@ begin
  const parent = [0], colour = [-1], visits = [1];         //@ begin
  let node = 0, pieces = 0;                                //@ begin
  for (let i = 0; i < beads.length; i++) {
    const bead = beads.charCodeAt(i) - 97;
    if (colour[node] === bead) {
      node = parent[node];                                 //@ up
    } else {
      if (!child[26 * node + bead]) {
        child[26 * node + bead] = parent.length;           //@ grow
        parent.push(node);                                 //@ grow
        colour.push(bead);                                 //@ grow
        visits.push(0);                                    //@ grow
      }
      node = child[26 * node + bead];                      //@ down
    }
    pieces += visits[node];                                //@ count
    visits[node]++;                                        //@ count
  }
  return pieces;                                           //@ end
}
`,
        java: `
class Solution {
  static long vanishingPieces(String beads) {
    int n = beads.length(), node = 0, size = 1;            //@ begin
    int[] child = new int[26 * (n + 1)];                   //@ begin
    int[] parent = new int[n + 1], colour = new int[n + 1], visits = new int[n + 1];   //@ begin
    colour[0] = -1;                                        //@ begin
    visits[0] = 1;                                         //@ begin
    long pieces = 0;                                       //@ begin
    for (int i = 0; i < n; i++) {
      int bead = beads.charAt(i) - 'a';
      if (colour[node] == bead) {
        node = parent[node];                               //@ up
      } else {
        if (child[26 * node + bead] == 0) {
          child[26 * node + bead] = size;                  //@ grow
          parent[size] = node;                             //@ grow
          colour[size++] = bead;                           //@ grow
        }
        node = child[26 * node + bead];                    //@ down
      }
      pieces += visits[node];                              //@ count
      visits[node]++;                                      //@ count
    }
    return pieces;                                         //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

long long vanishingPieces(const string& beads) {
  vector<int> child(26 * (beads.size() + 1), 0);           //@ begin
  vector<int> parent = {0}, colour = {-1}, visits = {1};   //@ begin
  int node = 0;                                            //@ begin
  long long pieces = 0;                                    //@ begin
  for (char letter : beads) {
    int bead = letter - 'a';
    if (colour[node] == bead) {
      node = parent[node];                                 //@ up
    } else {
      if (child[26 * node + bead] == 0) {
        child[26 * node + bead] = parent.size();           //@ grow
        parent.push_back(node);                            //@ grow
        colour.push_back(bead);                            //@ grow
        visits.push_back(0);                               //@ grow
      }
      node = child[26 * node + bead];                      //@ down
    }
    pieces += visits[node];                                //@ count
    visits[node]++;                                        //@ count
  }
  return pieces;                                           //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Compares only the height of the stacks',
      js: `
function vanishingPieces(beads) {
  const stack = [], seen = [1];
  let pieces = 0;
  for (const bead of beads) {
    if (stack.at(-1) === bead) stack.pop(); else stack.push(bead);
    seen[stack.length] ??= 0;
    pieces += seen[stack.length]++;
  }
  return pieces;
}
`,
    },
    {
      name: 'Compares only the height and the top bead',
      js: `
function vanishingPieces(beads) {
  const stack = [], seen = new Map([["0", 1]]);
  let pieces = 0;
  for (const bead of beads) {
    if (stack.at(-1) === bead) stack.pop(); else stack.push(bead);
    const key = stack.length + (stack.at(-1) ?? "");
    const before = seen.get(key) || 0;
    pieces += before;
    seen.set(key, before + 1);
  }
  return pieces;
}
`,
    },
    {
      name: 'Compares the beads that are left, not their order',
      js: `
function vanishingPieces(beads) {
  const stack = [], left = new Array(26).fill(0), seen = new Map([[left.join(), 1]]);
  let pieces = 0;
  for (const bead of beads) {
    const colour = bead.charCodeAt(0) - 97;
    if (stack.at(-1) === colour) {
      stack.pop();
      left[colour]--;
    } else {
      stack.push(colour);
      left[colour]++;
    }
    const key = left.join(), before = seen.get(key) || 0;
    pieces += before;
    seen.set(key, before + 1);
  }
  return pieces;
}
`,
    },
    {
      name: 'Forgets the moment before the first bead',
      js: `
function vanishingPieces(beads) {
  const child = new Map(), parent = [0], colour = [""], visits = [0];
  let node = 0, pieces = 0;
  for (const bead of beads) {
    if (colour[node] === bead) node = parent[node];
    else {
      const key = node + bead;
      if (!child.has(key)) {
        child.set(key, parent.length);
        parent.push(node);
        colour.push(bead);
        visits.push(0);
      }
      node = child.get(key);
    }
    pieces += visits[node]++;
  }
  return pieces;
}
`,
    },
    {
      name: 'Only checks for an even number of each colour',
      js: `
function vanishingPieces(beads) {
  const seen = new Map([[0, 1]]);
  let odd = 0, pieces = 0;
  for (const bead of beads) {
    odd ^= 1 << (bead.charCodeAt(0) - 97);
    const before = seen.get(odd) || 0;
    pieces += before;
    seen.set(odd, before + 1);
  }
  return pieces;
}
`,
    },
    {
      name: 'Counts only the shortest piece from each beginning',
      js: `
function vanishingPieces(beads) {
  const child = new Map(), parent = [0], colour = [""], open = [true];
  let node = 0, pieces = 0;
  for (const bead of beads) {
    if (colour[node] === bead) node = parent[node];
    else {
      const key = node + bead;
      if (!child.has(key)) {
        child.set(key, parent.length);
        parent.push(node);
        colour.push(bead);
        open.push(false);
      }
      node = child.get(key);
    }
    if (open[node]) pieces++;
    open[node] = true;
  }
  return pieces;
}
`,
    },
    {
      name: 'Counts only when the whole stack is empty',
      js: `
function vanishingPieces(beads) {
  const stack = [];
  let pieces = 0, empty = 1;
  for (const bead of beads) {
    if (stack.at(-1) === bead) stack.pop(); else stack.push(bead);
    if (!stack.length) pieces += empty++;
  }
  return pieces;
}
`,
    },
    {
      name: 'Counts in 32 bits',
      js: `
function vanishingPieces(beads) {
  const child = new Map(), parent = [0], colour = [""], visits = [1];
  let node = 0, pieces = 0;
  for (const bead of beads) {
    if (colour[node] === bead) node = parent[node];
    else {
      const key = node + bead;
      if (!child.has(key)) {
        child.set(key, parent.length);
        parent.push(node);
        colour.push(bead);
        visits.push(0);
      }
      node = child.get(key);
    }
    pieces = (pieces + visits[node]++) | 0;
  }
  return pieces;
}
`,
    },
  ],
  mistakes: [
    { title: 'Comparing heights instead of stacks', text: 'With one kind of bracket the height says everything. Here the beads on the stack have colours, and two stacks of the same height can be quite different. A look at the top bead is not enough either. Only the same beads in the same order count.', wrong: 'Compares only the height of the stacks', shows: { beads: 'aab' } },
    { title: 'Counting colours', text: 'An even number of each colour is needed, but it is not enough. In abab equal beads are always kept apart by another one. The order matters, and a count forgets it.', wrong: 'Only checks for an even number of each colour', shows: { beads: 'abab' } },
    { title: 'Leaving out the empty stack', text: 'Before the first bead the stack is empty, and that is a visit to the root. Without it all pieces are missing that begin with the first bead.', wrong: 'Forgets the moment before the first bead', shows: { beads: 'aa' } },
    { title: 'Waiting for an empty stack', text: 'In the walk over the whole wire the stack need not be empty for a piece to vanish. It only has to look as it did before the piece began, whatever lies there.', wrong: 'Counts only when the whole stack is empty', shows: { beads: 'abb' } },
    { title: 'Adding one where many belong', text: 'If a node has been visited k times, the next visit brings k pieces at once, one for each earlier visit.', wrong: 'Counts only the shortest piece from each beginning', shows: { beads: 'aaaa' } },
  ],
  questions: [
    { q: 'Could I use a hash of the stack instead of a tree?', a: 'Yes. Keep a number for the stack that you can work out from the one before, and store the number for each height, so that you can go back when a bead is taken off. Equal stacks have equal numbers. Different ones may have the same number by bad luck, and the tree cannot go wrong in this way.' },
    { q: 'Why can I not use prefix sums, as with stretches that have a given sum?', a: 'The idea is the same: look for two moments with the same state. Only the state is no number here but a whole stack. The tree turns each stack into one number, the number of its node, and then the counting is the same as with sums.' },
    { q: 'How do I find the longest piece that vanishes?', a: 'Note for each node the first moment when you were there. At each later visit the piece since then is the longest that ends here. Keep the largest of these lengths.' },
    { q: 'What changes with brackets instead of beads?', a: 'An opening bracket always goes down in the tree. A closing one goes up if it fits the top. If it does not fit, no piece across this place can be valid, so you go on with a new and empty tree.' },
    { q: 'Is the number of nodes a problem?', a: 'Not with 300,000 beads: 26 entries of 4 bytes for each node make 31 MB. If there were a million different colours, each node would keep its children in a map, and only children that exist take room.' },
  ],
  related: ['remove-equal-neighbours', 'count-stretches-with-given-sum', 'longest-stretch-of-valid-brackets', 'are-the-brackets-closed-properly'],
}
