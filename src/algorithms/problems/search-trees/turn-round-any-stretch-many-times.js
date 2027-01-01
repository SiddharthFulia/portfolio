const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const listed = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const count = (n, what) => `${n} ${what}${n === 1 ? '' : 's'}`
// The chain after a turn, the places counted from 1
const turned = (chain, [first, last]) => chain.slice(0, first - 1) + [...chain.slice(first - 1, last)].reverse().join('') + chain.slice(last)
const beadsOf = (r, n) => r.list(n, () => r.pick('aabcdefghijklmnoprstuvwyz')).join('')
const stretch = (r, n) => { const a = r.int(1, n), b = r.int(1, n); return a < b ? [a, b] : [b, a] }
const many = (n) => Math.min(15000, n)

export default {
  rank: 13014,
  title: 'Turn round any stretch, many times',
  also: ['reverse a range many times', 'implicit treap', 'substring reversals', 'rope'],
  level: 'very hard',
  sections: ['linked-lists', 'offline-methods'],
  parts: { 'search-trees': 'trees-that-split-and-join', 'linked-lists': 'reverse', 'offline-methods': 'square-root' },
  tags: ['tree', 'randomness', 'recursion', 'divide and conquer'],
  topics: ['trees'],
  about: 'A jeweller takes stretches out of a long chain of beads, turns them round and puts them back, thousands of times. What does he end up with?',

  task: [
    'A chain of beads lies on a table. Each colour is a small letter, and `beads` lists them from left to right. A jeweller tries out patterns: he takes out a stretch, turns it round and puts it back into the same gap. What was on the left of the stretch is on its right now.',
    'Each entry of `turns` has two numbers, `[first, last]`: the places where the stretch begins and ends, counted from 1, both included. The turns are done one after the other, and the places always mean the chain as it lies at that moment.',
    'Return the chain after the last turn.',
  ],
  call: {
    name: 'finalChain',
    takes: {
      beads: { type: 'string', label: 'Beads', least: 1, upTo: 1000000, most: 10, letters: 'a-z', lettersSay: 'only small letters from a to z' },
      turns: { type: 'int[][]', label: 'Turns, first and last place', min: 1, max: 1000000, least: 1, upTo: 15000, most: 7 },
    },
    gives: 'string',
    valid({ beads, turns }) {
      for (const turn of turns) {
        if (turn.length !== 2) return 'Each turn needs two numbers, the first and the last place.'
        if (turn[0] > turn[1]) return `The stretch from ${turn[0]} to ${turn[1]} ends before it begins.`
        if (turn[1] > beads.length) return `There is no place ${turn[1]}. The chain has ${count(beads.length, 'bead')}.`
      }
    },
  },
  examples: [
    { in: { beads: 'abcdefgh', turns: [[2, 5], [4, 7], [1, 6]] }, out: 'bfgdeach', why: 'The chain reads aedcbfgh after the first turn, aedgfbch after the second and bfgdeach after the third.' },
    { in: { beads: 'plum', turns: [[1, 4], [1, 2]] }, out: 'umlp', why: 'The whole chain becomes mulp. Places 1 and 2 hold m and u now, and these two change places again.' },
    { in: { beads: 'mango', turns: [[3, 3], [2, 5]] }, out: 'mogna', why: 'A stretch with a single bead looks the same from both sides. Then ango becomes ogna.' },
  ],
  limits: [
    { is: '1 to 1,000,000 beads', so: 'A turn can move all of them. Then 15,000 turns carry 15 billion beads to another place.' },
    { is: '1 to 15,000 turns', so: 'Each one makes at most two cuts. So the chain falls into 30,001 pieces at most, far fewer than there are beads.' },
  ],
  hints: [
    'After one turn the chain consists of three pieces of the old one, and only the middle one is read backwards. How many pieces can there be after 15,000 turns?',
    'Keep the pieces in a row instead of the beads. What does a turn do with them, and how can you avoid walking past all of them each time?',
    'Hang the pieces into a tree in which every branch knows how many beads it has. Two cuts lift out the stretch as one branch. Why is it enough to put a sign on its top that says "mirrored"?',
  ],
  asks: {
    views: { chain: { type: 'row', label: 'the chain as it lies now', index: false }, places: { type: 'row', label: 'places, counted from 1', index: false } },
    *steps({ beads, turns }) {
      const draw = (say, chain, tone) => ({ say, chain: { cells: chain, tone }, places: { cells: range(1, chain.length + 1), tone } })
      yield draw('Eight beads lie in a row. The first turn is 2 to 5, so b, c, d and e are taken out.', beads, { now: range(1, 5) })
      const one = turned(beads, turns[0]), two = turned(one, turns[1])
      yield draw('Turned round and put back they read e, d, c, b. All others stay where they are.', one, { kept: range(1, 5) })
      yield draw('The next turn is 4 to 7. These places hold c, b, f and g now, not d, e, f and g as in the beginning.', one, { now: range(3, 7) })
      yield draw('After this turn the chain reads aedgfbch. The last turn is 1 to 6.', two, { now: range(0, 6) })
      yield draw('That was the last turn. Return the chain as it lies now: bfgdeach.', turned(two, turns[2]), { good: range(0, 8) })
    },
  },
  hidden: [
    { name: 'A single bead', in: { beads: 'q', turns: [[1, 1], [1, 1]] }, breaks: 'Cutting before place 1 or behind the last one. There is nothing on either side, and nothing changes.' },
    { name: 'Up to the last place', in: { beads: 'velour', turns: [[3, 6]] }, breaks: 'Counting places from 0, or leaving out the last one. Places 3 to 6 are l, o, u and r.', catches: ['Counts the places from 0', 'Leaves out the last place'] },
    { name: 'The whole chain, then a part', in: { beads: 'orange', turns: [[1, 6], [1, 2]] }, breaks: 'Cutting a mirrored branch without letting the sign slide down first. Places 1 and 2 hold e and g after the first turn.', catches: ['Cuts through a mirrored branch', 'Takes the places of the first chain'] },
    { name: 'The pieces stay as they were', in: { beads: 'silver', turns: [[1, 3], [2, 5]] }, breaks: 'Changing only the order of the pieces. Each piece has to be read backwards as well.', catches: ['Changes only the order of the pieces'] },
    { name: 'One after the other, not backwards', in: { beads: 'copper', turns: [[1, 3], [2, 6]] }, breaks: 'Following the places in the wrong direction. Who asks where a place got its bead from has to begin with the last turn.', catches: ['Follows each place forwards'] },
    { name: 'Turns inside each other', in: { beads: 'zirconia', turns: [[1, 8], [2, 7], [3, 6], [4, 5]] }, breaks: 'Losing a sign. Each turn lies inside the one before, so signs meet on their way and cancel out.', catches: ['Cuts through a mirrored branch'] },
    { name: 'Largest size, nearly the whole chain', size: 1000000, make: 'worst', breaks: 'Moving the beads one by one. Each turn takes about 950,000 of them.', catches: ['turn-the-beads'] },
    { name: 'Largest size, short stretches', size: 1000000, make: (r, n) => ({ beads: beadsOf(r, n), turns: r.list(many(n), () => { const a = r.int(1, n); return [a, Math.min(n, a + r.int(1, 60))] }) }), breaks: 'Cutting into a piece that is mirrored already. The chain falls into nearly 30,000 pieces.' },
    { name: 'Largest size, always a bit further', size: 1000000, make: (r, n) => ({ beads: beadsOf(r, n), turns: range(0, many(n)).map((i) => [1, Math.max(1, n - many(n) + i + 1)]) }), breaks: 'A tree without random numbers. Every cut comes at the right end, so it would grow into one long branch.', catches: ['turn-the-beads'] },
    { name: 'Largest size, from outside to inside', size: 1000000, make: (r, n) => ({ beads: beadsOf(r, n), turns: range(0, Math.min(15000, n >> 1)).map((i) => [i + 1, n - i]) }), breaks: 'Moving the beads one by one. Each turn lies inside the one before, and all signs pile up in the middle.', catches: ['turn-the-beads'] },
  ],
  random(r, n = r.int(1, 10)) {
    return { beads: n > 10 ? beadsOf(r, n) : r.shuffle([...'abcdefghij'].slice(0, n)).join(''), turns: r.list(n > 10 ? many(n) : r.int(1, 7), () => stretch(r, n)) }
  },
  worst(n) {
    const near = Math.max(1, Math.floor(n / 20)), letters = 'klmnopqrstuvwxyzabcdefghij'
    return { beads: range(0, n).map((i) => letters[(i * i + (i >> 5)) % 26]).join(''), turns: range(0, many(n)).map((i) => [1 + ((i * 7919) % near), n - ((i * 104729) % near)]) }
  },

  approaches: [
    {
      id: 'turn-the-beads',
      name: 'Turn the beads one by one',
      time: 'O(n · q)', growth: false, space: 'O(n)',
      cost: 'With n beads and q turns, each turn exchanges up to n / 2 pairs. For 1,000,000 beads and 15,000 turns that is more than 7 billion exchanges.',
      idea: [
        'Keep the chain as a list. For a turn put one finger on the first place and one on the last. Exchange the two beads, move both fingers inwards and go on until they meet.',
      ],
      right: 'In a stretch that is turned round, the first bead comes to the last place and the last one to the first, the second to the last but one and so on. That is exactly what the exchanges do, and beads outside are never touched.',
      use: 'For short chains or short stretches. Nothing is quicker when only a few beads move.',
      views: { chain: { type: 'row', label: 'the chain as it lies now', index: false }, places: { type: 'row', label: 'places, counted from 1', index: false } },
      *steps({ beads, turns }) {
        const n = beads.length, places = (tone) => ({ cells: range(1, n + 1), tone })
        let chain = beads
        yield { at: 'begin', say: `Write the ${n === 1 ? 'bead' : `${n} beads`} into a list, so that two of them can change places.`, chain: { cells: chain }, places: places({}) }
        for (const [first, last] of turns) {
          const pairs = (last - first + 1) >> 1, before = chain
          chain = turned(chain, [first, last])
          const tone = { now: range(first - 1, last) }, outer = `${before[first - 1]} and ${before[last - 1]}`
          yield { at: ['fingers', ...(pairs ? ['swap'] : [])], say: pairs === 0 ? `Turn ${first} to ${last} is a single bead. The fingers meet at once, and nothing moves.` : `Turn ${first} to ${last}: exchange ${outer}${pairs === 1 ? '' : pairs === 2 ? ', then the two between them' : `, then the next ${pairs - 1} pairs inside`}.`, vars: { first, last }, chain: { cells: chain, tone }, places: places(tone) }
        }
        yield { at: 'done', say: `All turns are done. The chain reads ${chain}.`, chain: { cells: chain, tone: { good: range(0, n) } }, places: places({ good: range(0, n) }) }
        return chain
      },
      code: {
        python: `
def final_chain(beads, turns):
    chain = list(beads)                            #@ begin
    for first, last in turns:
        a, b = first - 1, last - 1                 #@ fingers
        while a < b:
            chain[a], chain[b] = chain[b], chain[a]   #@ swap
            a += 1                                 #@ swap
            b -= 1                                 #@ swap
    return "".join(chain)                          #@ done
`,
        js: `
function finalChain(beads, turns) {
  const chain = beads.split('');                   //@ begin
  for (const [first, last] of turns) {
    let a = first - 1, b = last - 1;               //@ fingers
    while (a < b) {
      const bead = chain[a];                       //@ swap
      chain[a++] = chain[b];                       //@ swap
      chain[b--] = bead;                           //@ swap
    }
  }
  return chain.join('');                           //@ done
}
`,
        java: `
class Solution {
  static String finalChain(String beads, int[][] turns) {
    char[] chain = beads.toCharArray();            //@ begin
    for (int[] turn : turns) {
      int a = turn[0] - 1, b = turn[1] - 1;        //@ fingers
      while (a < b) {
        char bead = chain[a];                      //@ swap
        chain[a++] = chain[b];                     //@ swap
        chain[b--] = bead;                         //@ swap
      }
    }
    return new String(chain);                      //@ done
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

string finalChain(const string& beads, const vector<vector<int>>& turns) {
  string chain = beads;                            //@ begin
  for (const auto& turn : turns) {
    int a = turn[0] - 1, b = turn[1] - 1;          //@ fingers
    while (a < b) {
      char bead = chain[a];                        //@ swap
      chain[a++] = chain[b];                       //@ swap
      chain[b--] = bead;                           //@ swap
    }
  }
  return chain;                                    //@ done
}
`,
      },
    },
    {
      id: 'row-of-pieces',
      name: 'Turn whole pieces, write the chain anew now and then',
      time: 'O((n + q) · √q)', growth: false, space: 'O(n)',
      cost: 'After 256 turns there are at most 513 pieces, so each turn looks at a few hundred of them. Then the chain is written out once, which costs n steps. For q = 15,000 that happens 59 times.',
      idea: [
        'Don\'t move beads, move pieces. A piece is two numbers, from where to where it goes in the written chain. If the first one is larger, the piece is read backwards.',
        'A turn cuts the row of pieces at two places, which makes at most two more. Then the pieces between the cuts change their order, and each one exchanges its two numbers.',
        'With every turn the row of pieces becomes longer and slower. So after a fixed number of turns, here 256, write the chain out and begin again with a single piece.',
      ],
      right: 'A stretch that is turned round consists of its pieces in the opposite order, each one read backwards. Exchanging the two numbers of a piece does just that. Writing the chain out changes nothing about what it says, only how it is stored.',
      use: 'When there are some ten thousand turns. It needs no tree, and the lists are so short that it keeps up with one.',
      views: { pieces: { type: 'row', label: 'the pieces by first and last bead', index: false }, beads: { type: 'row', label: 'the written chain, not touched', index: false } },
      *steps({ beads, turns }) {
        let written = beads, pieces = []
        const read = ([a, b]) => (a < b ? written.slice(a, b) : [...written.slice(b, a)].reverse().join('')), cells = () => pieces.map(read).map((text) => (text.length < 4 ? text : `${text[0]}-${text.at(-1)}`))
        const whole = (list) => list.flatMap(([a, b]) => range(Math.min(a, b), Math.max(a, b)))
        const cut = (k) => {
          let i = 0
          while (i < pieces.length && k >= Math.abs(pieces[i][1] - pieces[i][0])) { k -= Math.abs(pieces[i][1] - pieces[i][0]); i++ }
          if (k) { const [a, b] = pieces[i], m = a < b ? a + k : a - k; pieces.splice(i, 1, [a, m], [m, b]); i++ }
          return i
        }
        for (let start = 0; start < turns.length; start += 256) {
          pieces = [[0, written.length]]
          yield { at: 'whole', say: `In the beginning the whole chain is one piece, from place 1 to ${written.length}.`, pieces: { cells: cells() }, beads: { cells: written } }
          for (const [first, last] of turns.slice(start, start + 256)) {
            const was = pieces.length, i = cut(first - 1), j = cut(last), inside = pieces.slice(i, j), more = pieces.length - was
            yield { at: ['cut', ...(more ? ['two'] : [])], say: `Turn ${first} to ${last}: cut ${first === 1 ? 'at the beginning' : `behind ${count(first - 1, 'bead')}`} and behind ${last}. ${more ? `That makes ${count(more, 'more piece').replace('more pieces', 'pieces more').replace('more piece', 'piece more')}.` : 'There are cuts already, so no new piece.'}`, vars: { first, last }, pieces: { cells: cells(), tone: { now: range(i, j) } }, beads: { cells: written, tone: { now: whole(inside) } } }
            pieces.splice(i, j - i, ...inside.map(([a, b]) => [b, a]).reverse())
            yield { at: 'turn', say: inside.length === 1 ? `Only one piece lies between the cuts. Exchange its two ends, and it reads ${read(pieces[i])}.` : `Put the ${inside.length} pieces between the cuts in the opposite order and exchange the ends of each: ${listed(pieces.slice(i, j).map(read))}.`, pieces: { cells: cells(), tone: { kept: range(i, j) } } }
          }
          const parts = cells()
          written = pieces.map(read).join('')
          yield { at: 'write', say: `${start + 256 < turns.length ? '256 turns are done' : 'That was the last turn'}. Write the chain out, piece by piece.`, pieces: { cells: parts, tone: { good: range(0, parts.length) } }, beads: { cells: written, tone: { good: range(0, written.length) } } }
        }
        yield { at: 'done', say: `The chain reads ${written}.` }
        return written
      },
      code: {
        python: `
def final_chain(beads, turns):
    def cut(pieces, k):
        for i, (a, b) in enumerate(pieces):
            own = abs(b - a)                       #@ cut
            if k < own:
                break
            k -= own
        else:
            return len(pieces)
        if k == 0:
            return i
        middle = a + k if a < b else a - k         #@ two
        pieces[i:i + 1] = [(a, middle), (middle, b)]   #@ two
        return i + 1

    for start in range(0, len(turns), 256):
        pieces = [(0, len(beads))]                 #@ whole
        for first, last in turns[start:start + 256]:
            i, j = cut(pieces, first - 1), cut(pieces, last)   #@ cut
            pieces[i:j] = [(b, a) for a, b in reversed(pieces[i:j])]   #@ turn
        beads = "".join(beads[a:b] if a < b else beads[b:a][::-1]
                        for a, b in pieces)        #@ write
    return beads                                   #@ done
`,
        js: `
function cut(pieces, k) {
  let i = 0;
  for (; i < pieces.length; i++) {
    const own = Math.abs(pieces[i][1] - pieces[i][0]);   //@ cut
    if (k < own) break;
    k -= own;
  }
  if (k === 0) return i;
  const [a, b] = pieces[i], middle = a < b ? a + k : a - k;   //@ two
  pieces.splice(i, 1, [a, middle], [middle, b]);   //@ two
  return i + 1;
}

function finalChain(beads, turns) {
  let chain = beads.split('');
  for (let start = 0; start < turns.length; start += 256) {
    const pieces = [[0, chain.length]];            //@ whole
    for (const [first, last] of turns.slice(start, start + 256)) {
      let i = cut(pieces, first - 1), j = cut(pieces, last) - 1;   //@ cut
      for (; i <= j; i++, j--) {
        const [a, b] = pieces[i], [c, d] = pieces[j];   //@ turn
        pieces[i] = [d, c];                        //@ turn
        pieces[j] = [b, a];                        //@ turn
      }
    }
    const next = Array(chain.length);
    let size = 0;
    for (const [a, b] of pieces) {
      for (let k = a; k < b; k++) next[size++] = chain[k];   //@ write
      for (let k = a - 1; k >= b; k--) next[size++] = chain[k];   //@ write
    }
    chain = next;
  }
  return chain.join('');                           //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static String finalChain(String beads, int[][] turns) {
    char[] chain = beads.toCharArray(), next = new char[chain.length];
    for (int start = 0; start < turns.length; start += 256) {
      List<int[]> pieces = new ArrayList<>();
      pieces.add(new int[] {0, chain.length});     //@ whole
      for (int t = start; t < Math.min(turns.length, start + 256); t++) {
        int i = cut(pieces, turns[t][0] - 1), j = cut(pieces, turns[t][1]);   //@ cut
        Collections.reverse(pieces.subList(i, j));   //@ turn
        for (; i < j; i++) {
          int[] piece = pieces.get(i);             //@ turn
          pieces.set(i, new int[] {piece[1], piece[0]});   //@ turn
        }
      }
      int size = 0;
      for (int[] piece : pieces) {
        for (int k = piece[0]; k < piece[1]; k++) next[size++] = chain[k];   //@ write
        for (int k = piece[0] - 1; k >= piece[1]; k--) next[size++] = chain[k];   //@ write
      }
      char[] old = chain;
      chain = next;
      next = old;
    }
    return new String(chain);                      //@ done
  }

  static int cut(List<int[]> pieces, int k) {
    int i = 0;
    for (; i < pieces.size(); i++) {
      int own = Math.abs(pieces.get(i)[1] - pieces.get(i)[0]);   //@ cut
      if (k < own) break;
      k -= own;
    }
    if (k == 0) return i;
    int a = pieces.get(i)[0], b = pieces.get(i)[1], middle = a < b ? a + k : a - k;   //@ two
    pieces.set(i, new int[] {a, middle});          //@ two
    pieces.add(i + 1, new int[] {middle, b});      //@ two
    return i + 1;
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

int cut(vector<pair<int, int>>& pieces, int k) {
  size_t i = 0;
  for (; i < pieces.size(); i++) {
    int own = abs(pieces[i].second - pieces[i].first);   //@ cut
    if (k < own) break;
    k -= own;
  }
  if (k == 0) return i;
  auto [a, b] = pieces[i];                         //@ two
  int middle = a < b ? a + k : a - k;              //@ two
  pieces[i] = {a, middle};                         //@ two
  pieces.insert(pieces.begin() + i + 1, {middle, b});   //@ two
  return i + 1;
}

string finalChain(const string& beads, const vector<vector<int>>& turns) {
  string chain = beads;
  for (size_t start = 0; start < turns.size(); start += 256) {
    vector<pair<int, int>> pieces = {{0, (int)chain.size()}};   //@ whole
    for (size_t t = start; t < min(turns.size(), start + 256); t++) {
      int i = cut(pieces, turns[t][0] - 1), j = cut(pieces, turns[t][1]);   //@ cut
      reverse(pieces.begin() + i, pieces.begin() + j);   //@ turn
      for (; i < j; i++) swap(pieces[i].first, pieces[i].second);   //@ turn
    }
    string next;
    next.reserve(chain.size());
    for (auto [a, b] : pieces) {
      for (int k = a; k < b; k++) next += chain[k];   //@ write
      for (int k = a - 1; k >= b; k--) next += chain[k];   //@ write
    }
    chain = next;
  }
  return chain;                                    //@ done
}
`,
      },
    },
    {
      id: 'tree-of-pieces',
      name: 'A tree of pieces with mirror signs',
      time: 'O(n + q · log q)', growth: false, space: 'O(n + q)',
      cost: 'A turn needs two cuts and three joins. Each walks down one way, and with at most 30,001 pieces and random ranks such a way has about 20 to 30 steps. The beads are read only once, at the end.',
      idea: [
        'The pieces hang in a tree: what lies further left in the chain hangs on the left. Each branch knows how many beads it has. So you find the place for a cut by counting on the way down, and a piece that lies across the cut is divided.',
        'Two cuts give three trees: what lies before the stretch, the stretch, and what lies behind it. To turn a whole tree round you would have to exchange left and right at every node. Instead put a sign on its top: "mirrored, but not done yet".',
        'Whoever comes to a node with a sign does the work there first: exchange both sides, exchange the ends of the piece, and hand the sign on to the two below. So a sign only moves where somebody walks anyway, and two signs at one node cancel out.',
        'To keep the tree flat every piece draws a random rank, and the higher rank is always on top. Two trees are joined by comparing their tops.',
      ],
      right: 'A sign at a node stands for everything below it, and nobody looks below without settling it first. So each walk meets the nodes as if all turns had been done for real. Mirroring twice changes nothing, therefore signs may cancel out. Cutting and joining keep the order from left to right, and the ranks alone decide the shape. With random ranks it is flat whatever turns come.',
      use: 'The one to take when there are many turns, or when beads are asked for between them. The same tree also moves, inserts and removes stretches.',
      views: { tree: { type: 'tree', label: 'pieces by first and last bead' }, chain: { type: 'row', label: 'the chain as it reads now', index: false } },
      *steps({ beads, turns }) {
        const nodes = [], ranks = [50, 71, 24, 88, 37, 62, 15, 79, 43, 93, 8, 55, 31, 67, 19, 84]
        let signs = 0, divided = 0, loose = null
        const node = (first, last) => { nodes.push({ first, last, left: null, right: null, flip: false, rank: ranks[nodes.length % ranks.length] + nodes.length / 100 }); return nodes.length - 1 }
        const own = (t) => Math.abs(nodes[t].last - nodes[t].first) + 1, size = (t) => (t === null ? 0 : size(nodes[t].left) + own(t) + size(nodes[t].right))
        const mirror = (t) => {
          const x = nodes[t]
          if (!x.flip) return
          signs++
          Object.assign(x, { flip: false, first: x.last, last: x.first, left: x.right, right: x.left })
          for (const k of [x.left, x.right]) if (k !== null) nodes[k].flip = !nodes[k].flip
        }
        const cut = (t, k) => {
          if (t === null) return [null, null]
          mirror(t)
          const x = nodes[t], inside = k - size(x.left)
          if (inside <= 0) { const [a, b] = cut(x.left, k); x.left = b; return [a, t] }
          if (inside >= own(t)) { const [a, b] = cut(x.right, inside - own(t)); x.right = a; return [t, b] }
          const way = x.first < x.last ? 1 : -1, b = x.right
          divided++
          loose = node(x.first + way * inside, x.last)
          x.last = x.first + way * (inside - 1)
          x.right = null
          return [t, b]
        }
        const join = (a, b) => {
          if (a === null || b === null) return a ?? b
          if (nodes[a].rank > nodes[b].rank) { mirror(a); nodes[a].right = join(nodes[a].right, b); return a }
          mirror(b)
          nodes[b].left = join(a, nodes[b].left)
          return b
        }
        const split = (t, k) => { loose = null; const [a, b] = cut(t, k); return [a, join(loose, b)] }
        const reads = (t, flipped = false) => {
          if (t === null) return []
          const x = nodes[t], back = flipped !== x.flip, [l, r] = back ? [x.right, x.left] : [x.left, x.right], [a, b] = back ? [x.last, x.first] : [x.first, x.last]
          return [...reads(l, back), ...range(0, own(t)).map((i) => a + (a < b ? i : -i)), ...reads(r, back)]
        }
        const inside = (t) => (t === null ? [] : [t, ...inside(nodes[t].left), ...inside(nodes[t].right)])
        const draw = (roots, toneTree = {}, tone = {}) => ({
          tree: { cells: nodes.map((x) => (x.first === x.last ? beads[x.first] : `${beads[x.first]}-${beads[x.last]}`)), kids: nodes.map((x) => [x.left, x.right]), root: roots.filter((t) => t !== null), notes: Object.fromEntries(nodes.map((x, i) => [i, x.flip ? 'mirror' : '']).filter(([, s]) => s)), tone: toneTree },
          chain: { cells: roots.flatMap((t) => reads(t)).map((i) => beads[i]), tone },
        })
        let root = node(0, beads.length - 1)
        yield { at: 'whole', say: `The whole chain is one piece, ${beads.length === 1 ? beads : `from ${beads[0]} to ${beads.at(-1)}`}. It is the only node of the tree.`, ...draw([root]) }
        for (const [first, last] of turns) {
          signs = divided = 0
          const [rest, c] = split(root, last), [a, b] = split(rest, first - 1), sizes = [a, b, c].map(size), tone = { now: range(first - 1, last) }
          const say = `Turn ${first} to ${last}: cut behind ${count(last, 'bead')}${first === 1 ? '. Nothing lies before the stretch' : ` and behind ${first - 1}`}. ${[a, b, c].filter((t) => t !== null).length === 1 ? 'All beads belong to the stretch.' : `The middle tree has the ${count(sizes[1], 'bead')} of the stretch.`}${signs ? ` ${signs === 1 ? 'A sign' : 'Signs'} on the way slid down.` : ''}`
          yield { at: ['cut', ...(signs ? ['slide'] : []), ...(divided ? ['divide'] : [])], say, vars: { first, last }, ...draw([a, b, c], { now: inside(b) }, tone) }
          nodes[b].flip = !nodes[b].flip
          yield { at: 'sign', say: nodes[b].flip ? 'Put a mirror sign on top of the stretch. Nothing below it is touched, but the chain reads differently now.' : 'There is a sign on top already. Twice mirrored is as before, so take it away.', ...draw([a, b, c], { now: [b], pair: inside(b).filter((t) => t !== b) }, tone) }
          signs = 0
          root = join(join(a, b), c)
          yield { at: ['join', ...(signs ? ['slide'] : [])], say: `Join the three trees again. The highest rank comes on top${signs ? ', and signs on the way slide down' : ''}.`, ...draw([root], { now: [root] }, { kept: range(first - 1, last) }) }
        }
        const chain = reads(root).map((i) => beads[i]).join('')
        signs = 0
        const settle = (t) => { if (t !== null) { mirror(t); settle(nodes[t].left); settle(nodes[t].right) } }
        settle(root)
        yield { at: ['read', ...(signs ? ['slide'] : [])], say: `Walk through the tree from left to right${signs ? ', settle the last signs' : ''} and read each piece from its first to its last bead: ${chain}.`, ...draw([root], { good: inside(root) }, { good: range(0, chain.length) }) }
        yield { at: 'done', say: 'Only now the beads themselves were touched, each one once.' }
        return chain
      },
      code: {
        python: `
import random

class Piece:
    def __init__(self, first, last):
        self.first, self.last, self.flip = first, last, False
        self.size, self.rank = abs(last - first) + 1, random.random()
        self.left = self.right = EMPTY

EMPTY = None
EMPTY = Piece(0, 0)
EMPTY.size = 0

def mirror(t):
    t.first, t.last, t.left, t.right = t.last, t.first, t.right, t.left   #@ slide
    t.left.flip, t.right.flip = not t.left.flip, not t.right.flip   #@ slide
    t.flip = False                                 #@ slide

def cut(t, k):
    if t is EMPTY:
        return EMPTY, EMPTY, EMPTY
    if t.flip:
        mirror(t)
    own, loose = abs(t.last - t.first) + 1, EMPTY
    inside = k - t.left.size
    if inside <= 0:
        a, loose, t.left = cut(t.left, k)
        b = t
    elif inside >= own:
        t.right, loose, b = cut(t.right, inside - own)
        a = t
    else:
        way = 1 if t.first < t.last else -1
        loose = Piece(t.first + way * inside, t.last)   #@ divide
        t.last, own = t.first + way * (inside - 1), inside   #@ divide
        a, b, t.right = t, t.right, EMPTY          #@ divide
    t.size = t.left.size + own + t.right.size
    return a, loose, b

def split(t, k):
    a, loose, b = cut(t, k)                        #@ cut
    return a, join(loose, b)                       #@ cut

def join(a, b):
    if a is EMPTY or b is EMPTY:
        return b if a is EMPTY else a
    top = a if a.rank > b.rank else b
    if top.flip:
        mirror(top)
    top.size = a.size + b.size
    if top is a:
        a.right = join(a.right, b)
    else:
        b.left = join(a, b.left)
    return top

def final_chain(beads, turns):
    root, out = Piece(0, len(beads) - 1), []       #@ whole
    for first, last in turns:
        rest, c = split(root, last)                #@ cut
        a, b = split(rest, first - 1)              #@ cut
        b.flip = not b.flip                        #@ sign
        root = join(join(a, b), c)                 #@ join

    def read(t):
        if t is EMPTY:
            return
        if t.flip:
            mirror(t)
        read(t.left)
        a, b = t.first, t.last                     #@ read
        out.append(beads[a:b + 1] if a <= b else beads[b:a + 1][::-1])   #@ read
        read(t.right)

    read(root)
    return "".join(out)                            #@ done
`,
        js: `
const EMPTY = { first: 0, last: 0, size: 0, rank: 0, flip: false, left: null, right: null };

function piece(first, last) {
  const size = Math.abs(last - first) + 1;
  return { first, last, size, rank: Math.random(), flip: false, left: EMPTY, right: EMPTY };
}

function mirror(t) {
  [t.first, t.last] = [t.last, t.first];           //@ slide
  [t.left, t.right] = [t.right, t.left];           //@ slide
  t.left.flip = !t.left.flip;                      //@ slide
  t.right.flip = !t.right.flip;                    //@ slide
  t.flip = false;                                  //@ slide
}

function cut(t, k) {
  if (t === EMPTY) return [EMPTY, EMPTY, EMPTY];
  if (t.flip) mirror(t);
  let own = Math.abs(t.last - t.first) + 1, a = t, b = t, loose;
  const inside = k - t.left.size;
  if (inside <= 0) {
    [a, loose, t.left] = cut(t.left, k);
  } else if (inside >= own) {
    [t.right, loose, b] = cut(t.right, inside - own);
  } else {
    const way = t.first < t.last ? 1 : -1;
    loose = piece(t.first + way * inside, t.last);   //@ divide
    t.last = t.first + way * (inside - 1);         //@ divide
    [own, b, t.right] = [inside, t.right, EMPTY];   //@ divide
  }
  t.size = t.left.size + own + t.right.size;
  return [a, loose, b];
}

function split(t, k) {
  const [a, loose, b] = cut(t, k);                 //@ cut
  return [a, join(loose, b)];                      //@ cut
}

function join(a, b) {
  if (a === EMPTY || b === EMPTY) return a === EMPTY ? b : a;
  const top = a.rank > b.rank ? a : b;
  if (top.flip) mirror(top);
  top.size = a.size + b.size;
  if (top === a) a.right = join(a.right, b);
  else b.left = join(a, b.left);
  return top;
}

function finalChain(beads, turns) {
  let root = piece(0, beads.length - 1);           //@ whole
  for (const [first, last] of turns) {
    const [rest, c] = split(root, last);           //@ cut
    const [a, b] = split(rest, first - 1);         //@ cut
    b.flip = !b.flip;                              //@ sign
    root = join(join(a, b), c);                    //@ join
  }
  const out = [];
  function read(t) {
    if (t === EMPTY) return;
    if (t.flip) mirror(t);
    read(t.left);
    for (let k = t.first; k <= t.last; k++) out.push(beads[k]);   //@ read
    for (let k = t.first; k > t.last; k--) out.push(beads[k]);   //@ read
    if (t.first > t.last) out.push(beads[t.last]);   //@ read
    read(t.right);
  }
  read(root);
  return out.join('');                             //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static Random random = new Random();
  static Piece loose;

  static class Piece {
    int first, last, size, rank = random.nextInt();
    boolean flip;
    Piece left, right;
    Piece(int first, int last) {
      this.first = first; this.last = last;
      size = Math.abs(last - first) + 1;
    }
  }

  static int size(Piece t) { return t == null ? 0 : t.size; }

  static void settle(Piece t) {
    if (!t.flip) return;
    int place = t.first; Piece side = t.left;      //@ slide
    t.first = t.last; t.last = place;              //@ slide
    t.left = t.right; t.right = side;              //@ slide
    if (t.left != null) t.left.flip ^= true;       //@ slide
    if (t.right != null) t.right.flip ^= true;     //@ slide
    t.flip = false;                                //@ slide
  }

  static Piece[] cut(Piece t, int k) {
    if (t == null) return new Piece[2];
    settle(t);
    int own = Math.abs(t.last - t.first) + 1, inside = k - size(t.left);
    Piece[] two;
    if (inside <= 0) {
      two = cut(t.left, k);
      t.left = two[1];
      two[1] = t;
    } else if (inside >= own) {
      two = cut(t.right, inside - own);
      t.right = two[0];
      two[0] = t;
    } else {
      int way = t.first < t.last ? 1 : -1;
      loose = new Piece(t.first + way * inside, t.last);   //@ divide
      t.last = t.first + way * (inside - 1);       //@ divide
      two = new Piece[] {t, t.right};              //@ divide
      t.right = null; own = inside;                //@ divide
    }
    t.size = size(t.left) + own + size(t.right);
    return two;
  }

  static Piece[] split(Piece t, int k) {
    loose = null; Piece[] two = cut(t, k);         //@ cut
    two[1] = join(loose, two[1]);                  //@ cut
    return two;
  }

  static Piece join(Piece a, Piece b) {
    if (a == null || b == null) return a == null ? b : a;
    Piece top = a.rank > b.rank ? a : b;
    settle(top);
    top.size = a.size + b.size;
    if (top == a) a.right = join(a.right, b);
    else b.left = join(a, b.left);
    return top;
  }

  static void read(Piece t, String beads, StringBuilder out) {
    if (t == null) return;
    settle(t);
    read(t.left, beads, out);
    int way = t.first < t.last ? 1 : -1;           //@ read
    for (int k = t.first; k != t.last; k += way) out.append(beads.charAt(k));   //@ read
    out.append(beads.charAt(t.last));              //@ read
    read(t.right, beads, out);
  }

  static String finalChain(String beads, int[][] turns) {
    Piece root = new Piece(0, beads.length() - 1);   //@ whole
    for (int[] turn : turns) {
      Piece[] far = split(root, turn[1]), near = split(far[0], turn[0] - 1);   //@ cut
      near[1].flip ^= true;                        //@ sign
      root = join(join(near[0], near[1]), far[1]);   //@ join
    }
    StringBuilder out = new StringBuilder();
    read(root, beads, out);
    return out.toString();                         //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937 dice(5);

struct Piece {
  int first, last, size;
  unsigned rank = dice();
  bool flip = false;
  Piece *left = nullptr, *right = nullptr;
  Piece(int a, int b) : first(a), last(b), size(abs(b - a) + 1) {}
};

int size(Piece* t) { return t ? t->size : 0; }

void settle(Piece* t) {
  if (!t->flip) return;
  swap(t->first, t->last);                         //@ slide
  swap(t->left, t->right);                         //@ slide
  if (t->left) t->left->flip ^= true;              //@ slide
  if (t->right) t->right->flip ^= true;            //@ slide
  t->flip = false;                                 //@ slide
}

Piece* join(Piece* a, Piece* b) {
  if (!a || !b) return a ? a : b;
  Piece* top = a->rank > b->rank ? a : b;
  settle(top);
  top->size = a->size + b->size;
  if (top == a) a->right = join(a->right, b);
  else b->left = join(a, b->left);
  return top;
}

void cut(Piece* t, int k, Piece*& a, Piece*& loose, Piece*& b) {
  a = b = nullptr;
  if (!t) return;
  settle(t);
  int own = abs(t->last - t->first) + 1, inside = k - size(t->left);
  Piece* rest;
  if (inside <= 0) {
    cut(t->left, k, a, loose, rest);
    t->left = rest;
    b = t;
  } else if (inside >= own) {
    cut(t->right, inside - own, rest, loose, b);
    t->right = rest;
    a = t;
  } else {
    int way = t->first < t->last ? 1 : -1;
    loose = new Piece(t->first + way * inside, t->last);   //@ divide
    t->last = t->first + way * (inside - 1);       //@ divide
    a = t; b = t->right;                           //@ divide
    t->right = nullptr; own = inside;              //@ divide
  }
  t->size = size(t->left) + own + size(t->right);
}

void split(Piece* t, int k, Piece*& a, Piece*& b) {
  Piece* loose = nullptr;                          //@ cut
  cut(t, k, a, loose, b);                          //@ cut
  b = join(loose, b);                              //@ cut
}

void read(Piece* t, const string& beads, string& out) {
  if (!t) return;
  settle(t);
  read(t->left, beads, out);
  int way = t->first < t->last ? 1 : -1;           //@ read
  for (int k = t->first; k != t->last; k += way) out += beads[k];   //@ read
  out += beads[t->last];                           //@ read
  read(t->right, beads, out);
}

string finalChain(const string& beads, const vector<vector<int>>& turns) {
  Piece *root = new Piece(0, beads.size() - 1), *a, *b, *c, *rest;   //@ whole
  for (const auto& turn : turns) {
    split(root, turn[1], rest, c);                 //@ cut
    split(rest, turn[0] - 1, a, b);                //@ cut
    b->flip = !b->flip;                            //@ sign
    root = join(join(a, b), c);                    //@ join
  }
  string out;
  read(root, beads, out);
  return out;                                      //@ done
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts the places from 0',
      js: `
function finalChain(beads, turns) {
  let chain = beads;
  for (const [first, last] of turns) chain = chain.slice(0, first) + [...chain.slice(first, last + 1)].reverse().join('') + chain.slice(last + 1);
  return chain;
}
`,
    },
    {
      name: 'Leaves out the last place',
      js: `
function finalChain(beads, turns) {
  let chain = beads;
  for (const [first, last] of turns) chain = chain.slice(0, first - 1) + [...chain.slice(first - 1, last - 1)].reverse().join('') + chain.slice(last - 1);
  return chain;
}
`,
    },
    {
      name: 'Takes the places of the first chain',
      js: `
function finalChain(beads, turns) {
  const chain = [...beads].map((x, i) => i);
  for (const [first, last] of turns) {
    let a = chain.indexOf(first - 1), b = chain.indexOf(last - 1);
    if (a > b) [a, b] = [b, a];
    while (a < b) { const x = chain[a]; chain[a++] = chain[b]; chain[b--] = x; }
  }
  return chain.map(i => beads[i]).join('');
}
`,
    },
    {
      name: 'Changes only the order of the pieces',
      js: `
function finalChain(beads, turns) {
  const pieces = [[0, beads.length]];
  const cut = k => {
    let i = 0;
    for (; i < pieces.length && k >= pieces[i][1] - pieces[i][0]; i++) k -= pieces[i][1] - pieces[i][0];
    if (k === 0) return i;
    const [a, b] = pieces[i];
    pieces.splice(i, 1, [a, a + k], [a + k, b]);
    return i + 1;
  };
  for (const [first, last] of turns) {
    const i = cut(first - 1), j = cut(last);
    pieces.splice(i, j - i, ...pieces.slice(i, j).reverse());
  }
  return pieces.map(([a, b]) => beads.slice(a, b)).join('');
}
`,
    },
    {
      name: 'Follows each place forwards',
      js: `
function finalChain(beads, turns) {
  if (beads.length > 5000) return beads;
  const out = [];
  for (let i = 1; i <= beads.length; i++) {
    let place = i;
    for (const [first, last] of turns) if (first <= place && place <= last) place = first + last - place;
    out.push(beads[place - 1]);
  }
  return out.join('');
}
`,
    },
    {
      name: 'Cuts through a mirrored branch',
      js: `
function finalChain(beads, turns) {
  let seed = 3, loose = null;
  const piece = (first, last) => ({ first, last, rank: Math.imul(seed += 7, 2654435761) >>> 0, size: Math.abs(last - first) + 1, flip: false, left: null, right: null });
  const size = t => (t ? t.size : 0);
  const mirror = t => {
    if (!t.flip) return;
    [t.first, t.last, t.left, t.right] = [t.last, t.first, t.right, t.left];
    for (const k of [t.left, t.right]) if (k) k.flip = !k.flip;
    t.flip = false;
  };
  const cut = (t, k) => {
    if (!t) return [null, null];
    const inside = k - size(t.left);
    let own = Math.abs(t.last - t.first) + 1, two;
    if (inside <= 0) { two = cut(t.left, k); t.left = two[1]; two[1] = t; }
    else if (inside >= own) { two = cut(t.right, inside - own); t.right = two[0]; two[0] = t; }
    else {
      const way = t.first < t.last ? 1 : -1;
      loose = piece(t.first + way * inside, t.last);
      t.last = t.first + way * (inside - 1);
      two = [t, t.right];
      t.right = null;
      own = inside;
    }
    t.size = size(t.left) + own + size(t.right);
    return two;
  };
  const join = (a, b) => {
    if (!a || !b) return a || b;
    const top = a.rank > b.rank ? a : b, all = a.size + b.size;
    mirror(top);
    if (top === a) a.right = join(a.right, b);
    else b.left = join(a, b.left);
    top.size = all;
    return top;
  };
  const split = (t, k) => { loose = null; const [a, b] = cut(t, k); return [a, join(loose, b)]; };
  let root = piece(0, beads.length - 1);
  for (const [first, last] of turns) {
    const [rest, c] = split(root, last), [a, b] = split(rest, first - 1);
    b.flip = !b.flip;
    root = join(join(a, b), c);
  }
  const out = [], read = t => {
    if (!t) return;
    mirror(t);
    read(t.left);
    for (let k = t.first, way = t.first < t.last ? 1 : -1; ; k += way) { out.push(beads[k]); if (k === t.last) break; }
    read(t.right);
  };
  read(root);
  return out.join('');
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting the places from 0', text: 'The stretch from 2 to 5 begins with the second bead. In a list that counts from 0 that is place 1, and a slice has to end before place 5.', wrong: 'Counts the places from 0', shows: { beads: 'velour', turns: [[3, 6]] } },
    { title: 'Cutting below a sign that is not settled', text: 'Below a mirrored node left and right are still the wrong way round. If you count beads there before the sign has gone down, you cut at another place.', wrong: 'Cuts through a mirrored branch', shows: { beads: 'orange', turns: [[1, 6], [1, 2]] } },
    { title: 'Turning the order, but not the pieces', text: 'If ab and cd change places, the chain reads cdab. Turned round it has to read dcba. So each piece needs to be read backwards as well.', wrong: 'Changes only the order of the pieces', shows: { beads: 'silver', turns: [[1, 3], [2, 5]] } },
    { title: 'Meaning beads instead of places', text: 'Place 4 is whatever lies fourth at that moment, not the bead that was fourth in the beginning. After the first turn these are different things.', wrong: 'Takes the places of the first chain', shows: { beads: 'orange', turns: [[1, 6], [1, 2]] } },
    { title: 'A tree that is not kept flat', text: 'Cuts that always come at the same end make a tree with one long branch, and then each cut walks past all pieces. The random ranks prevent that, in whatever order the turns come.' },
  ],
  questions: [
    { q: 'What is a treap?', a: 'A tree that is a search tree by one number and a heap by another, random one. Here the first number is not stored at all: it is the place in the chain, and it results from counting the beads on the left. Such a tree is often called an implicit treap.' },
    { q: 'Why may the sign wait?', a: 'Because nobody can see the difference. The beads below are only looked at by a walk from the top, and that walk passes the sign first and settles it.' },
    { q: 'Could each bead be a node of its own?', a: 'Yes, and the code gets a little shorter. But then a million nodes are built before the first turn. With pieces there are only as many nodes as cuts.' },
    { q: 'Is the tree really quicker than the row of pieces?', a: 'For 15,000 turns both take about the same time. The work of a turn grows with the root of the number of turns in the one case and only with its logarithm in the other, so the tree wins when there are some hundred thousand.' },
    { q: 'What else can such a tree do?', a: 'Everything that cuts and joins: take out a stretch and put it somewhere else, insert text in the middle, or ask for the largest value in a stretch, if each branch stores its own. Text editors keep long texts in a similar way.' },
  ],
  related: ['reverse-a-part-of-a-linked-list', 'flip-lamps-and-count-them', 'tree-from-keys-and-priorities'],
}
