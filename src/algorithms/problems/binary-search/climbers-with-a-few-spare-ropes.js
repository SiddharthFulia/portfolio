const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const rising = (list) => [...list].sort((a, b) => a - b)
const and = (list) => (list.length < 2 ? `${list[0] ?? ''}` : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
const wallsOf = (n) => (n === 1 ? '1 wall' : `${n} walls`)
const piecesOf = (n) => (n === 1 ? '1 piece' : `${n} pieces`)

// Can the longest m ropes climb the lowest m walls? One entry for each climber:
// { i: his rope, wall, piece, low, high, open: walls within reach before his turn, left }
function tryOut(walls, ropes, pieces, extra, m) {
  const out = [], open = []
  let next = 0, left = pieces
  for (const i of range(ropes.length - m, ropes.length)) {
    while (next < m && walls[next] <= ropes[i] + extra) open.push(next++)
    const turn = { i, open: [...open], low: open[0], high: open.at(-1), piece: false }
    out.push(turn)
    if (!open.length) { turn.stuck = 'none'; break }
    if (walls[open[0]] <= ropes[i]) turn.wall = open.shift()
    else if (!left) { turn.stuck = 'pieces'; break }
    else { left--; turn.piece = true; turn.wall = open.pop() }
    turn.left = left
  }
  return { turns: out, ok: out.length === m && !out.some((t) => t.stuck) }
}

export default {
  rank: 8025,
  title: 'Climbers with a few spare ropes',
  known: ['binary search on the answer', 'greedy matching with a deque'],
  also: ['maximum number of tasks you can assign', 'matching with a limited boost', 'pills for workers'],
  level: 'very hard',
  sections: ['greedy', 'sliding-window'],
  parts: { 'binary-search': 'smallest-and-largest' },
  tags: ['binary search', 'greedy', 'queue', 'sorting'],
  topics: ['searching', 'queues'],
  about: 'Every climber has a rope of his own, and a few spare pieces can make ropes longer. How many walls can be climbed in one afternoon?',

  task: [
    'A climbing club goes to a rock with several walls. `walls` lists how high they are, and `ropes` how long the rope of each climber is, both in any order. A climber can climb a wall if his rope is at least as long as the wall is high.',
    'There are also `pieces` spare pieces of rope. Tied to a rope, a piece makes it longer by `extra`. A rope can take one piece at most, and a piece stays where it is.',
    'Each climber climbs one wall at most, and nobody climbs a wall that somebody else has climbed. Return the largest number of walls that can be climbed.',
  ],
  call: {
    name: 'mostWalls',
    takes: {
      walls: { type: 'int[]', label: 'Heights of the walls', min: 1, max: 1000000000, least: 1, upTo: 50000, most: 7 },
      ropes: { type: 'int[]', label: 'Lengths of the ropes', min: 0, max: 1000000000, least: 1, upTo: 50000, most: 7 },
      pieces: { type: 'int', label: 'Spare pieces', min: 0, max: 50000, most: 7 },
      extra: { type: 'int', label: 'Length of a piece', min: 0, max: 1000000000, most: 1000 },
    },
    gives: 'int',
  },
  examples: [
    { in: { walls: [16, 14, 12, 6, 20], ropes: [15, 10, 9, 13, 4], pieces: 2, extra: 5 }, out: 4, why: 'Rope 9 takes the wall with 6, rope 13 the one with 12. With a piece rope 10 gets to 15 and takes 14, and rope 15 gets to 20 and takes 16. For a fifth wall rope 4 would need a piece too.' },
    { in: { walls: [8, 3, 12, 8], ropes: [7, 3, 7], pieces: 1, extra: 2 }, out: 2, why: 'Rope 3 takes the wall with 3, and one of the others gets to 9 with the piece and takes an 8. There is no second piece.' },
    { in: { walls: [30, 40], ropes: [10, 20, 25], pieces: 3, extra: 4 }, out: 0, why: 'Even the longest rope only gets to 29 with a piece.' },
  ],
  limits: [
    { is: '1 to 50,000 walls and 1 to 50,000 climbers', so: 'Looking through all walls for each climber takes billions of steps, as this has to be done for several guesses.' },
    { is: '0 to 50,000 spare pieces', so: 'You cannot try who gets one. There can be none, or more than there are climbers.' },
    { is: 'Heights from 1, lengths and `extra` from 0, all up to 1,000,000,000', so: 'A rope with a piece can be 2 billion long. That just fits into 32 bits.' },
  ],
  hints: [
    'If 4 walls can be climbed, so can 3. So turn the task round: somebody names a number m, and you say whether m walls are possible. Which m walls do you take for that, and which ropes?',
    'Now every one of the m climbers has to take a wall. Begin with the shortest rope. What should he do if it reaches the lowest open wall without a piece?',
    'If he needs a piece, it should be worth it: give him the highest wall that he reaches with it. So you need the lowest and the highest wall within reach. In which order do walls come into reach, and what can hold them?',
  ],
  asks: {
    views: { walls: { type: 'row', label: 'heights of the walls', bars: true, index: false }, ropes: { type: 'row', label: 'lengths of the ropes', bars: true, index: false } },
    *steps({ walls, ropes, pieces, extra }) {
      const vars = { pieces, extra }, longer = (...who) => ropes.map((r, i) => (who.includes(i) ? r + extra : r))
      yield { say: 'Five walls and five climbers with their ropes. A rope has to be as long as the wall is high, or longer.', vars, walls: { cells: walls }, ropes: { cells: ropes } }
      yield { say: 'Without the pieces three walls are possible: 6, 12 and 14, with the ropes 9, 13 and 15.', vars, walls: { cells: walls, tone: { kept: [1, 2, 3] } }, ropes: { cells: ropes, tone: { kept: [0, 2, 3] } } }
      yield { say: 'Two pieces of length 5 are there. One makes the rope with 15 reach 20, enough for the highest wall.', vars, walls: { cells: walls, tone: { now: [4] } }, ropes: { cells: longer(0), tone: { now: [0] } } }
      yield { say: 'A rope takes one piece only. Two pieces on the rope with 4 would make 14, but that is not allowed.', vars, walls: { cells: walls, tone: { bad: [1] } }, ropes: { cells: ropes, tone: { bad: [4] } } }
      yield { say: 'With pieces for the ropes 10 and 15 four walls can be climbed. Five are not possible, so the answer is 4.', vars, walls: { cells: walls, tone: { good: [0, 1, 2, 3] } }, ropes: { cells: longer(0, 1), tone: { good: [0, 1, 2, 3] } } }
    },
  },
  hidden: [
    { name: 'Just long enough', in: { walls: [7], ropes: [7], pieces: 0, extra: 0 }, breaks: 'Asking for a rope that is longer than the wall is high. The same length is enough.' },
    { name: 'A piece that just reaches', in: { walls: [12], ropes: [5], pieces: 1, extra: 7 }, breaks: 'Leaving out the pieces. 5 + 7 is exactly 12.', catches: ['Leaves out the pieces'] },
    { name: 'No pieces at all', in: { walls: [4, 9, 1, 9], ropes: [3, 8, 9, 1], pieces: 0, extra: 50 }, breaks: 'Using a piece that is not there. With pieces all four walls are possible, without them only three.', catches: ['Gives everybody a piece'] },
    { name: 'The longest ropes need no piece', in: { walls: [10, 10, 10], ropes: [6, 11, 12], pieces: 1, extra: 4 }, breaks: 'Giving the piece to the longest rope. That one is long enough, and the one with 6 needs it.', catches: ['Gives the pieces to the longest ropes'] },
    { name: 'The shortest rope is hopeless', in: { walls: [10, 10, 10], ropes: [1, 7, 12], pieces: 1, extra: 4 }, breaks: 'Giving the piece to the shortest rope. It does not reach any wall even then.', catches: ['Gives the pieces to the shortest ropes'] },
    { name: 'One piece at the right place', in: { walls: [9, 5, 20, 14, 2], ropes: [2, 3, 15, 4, 6], pieces: 1, extra: 5 }, breaks: 'Giving a piece away as soon as somebody cannot go on without it. It is missing later.', catches: ['Goes once through all climbers'] },
    { name: 'Three pieces for the high walls', in: { walls: [14, 9, 14, 13, 14], ropes: [7, 13, 9, 6, 4], pieces: 3, extra: 7 }, breaks: 'Using a piece for the lowest wall. Rope 9 reaches that one without help, and then three pieces are enough.', catches: ['Takes the lowest wall with a piece'] },
    { name: 'More climbers than walls', in: { walls: [8], ropes: [1, 2, 3, 4, 5, 6], pieces: 2, extra: 2 }, breaks: 'Beginning with the shortest rope of all. For one wall only the longest rope counts.' },
    { name: 'More walls than climbers', in: { walls: [5, 6, 7, 8, 9, 30], ropes: [4, 4], pieces: 7, extra: 2 }, breaks: 'Searching up to the number of walls. Two climbers cannot climb more than two.' },
    { name: 'A hundred of each', size: 100, make: (r, n) => ({ walls: r.ints(n, 20, 120), ropes: r.ints(n, 0, 100), pieces: n >> 2, extra: 30 }), breaks: 'Pairing by size alone. Who gets a piece decides how many walls are left for the others.', catches: ['Gives the pieces to the longest ropes', 'Goes once through all climbers', 'Takes the lowest wall with a piece'] },
    { name: 'Largest size, by chance', size: 50000, make: 'random', breaks: 'Looking through all walls for every climber, for each guess.', catches: ['look-through-all', 'Leaves out the pieces'] },
    { name: 'Largest size, a piece for everybody', size: 50000, make: (r, n) => ({ walls: [...r.ints(n - 1, 500000000, 1000000000), 1000000000], ropes: [...r.ints(n - 1, 0, 500000000), 1000000000], pieces: n, extra: 500000000 }), breaks: 'Taking the longest rope again and again from the front of a long list. Almost everybody needs a piece here.', catches: ['look-through-all', 'Leaves out the pieces'] },
    { name: 'Largest size, every wall', size: 50000, make: (r, n) => { const walls = r.ints(n, 300, 1000000000); return { walls, ropes: r.shuffle(walls.map((w, i) => (i % 3 ? w : w - 300))), pieces: n, extra: 300 } }, want: ({ walls }) => walls.length, breaks: 'A queue that is searched from one end to the other. All 50,000 walls are possible, and the last guess has to go through them all.', catches: ['look-through-all'] },
    { name: 'Largest numbers', size: 50000, make: (r, n) => ({ walls: Array(n).fill(1000000000), ropes: range(0, n).map((i) => (i < 5 ? 1000000000 : i < n >> 1 ? 0 : 1)), pieces: n, extra: 1000000000 }), want: ({ walls }) => walls.length, breaks: 'A sum that gets too large. A billion for the rope and a billion for the piece make two billion.', catches: ['look-through-all', 'Leaves out the pieces'] },
  ],
  random(r, n) {
    if (n > 8) return { walls: r.ints(n, 100000000, 1000000000), ropes: r.ints(n, 0, 900000000), pieces: n >> 2, extra: 200000000 }
    const top = r.pick([8, 20])
    return { walls: r.ints(n ?? r.int(1, 7), 1, top), ropes: r.ints(n ?? r.int(1, 7), 0, top - 2), pieces: r.int(0, 3), extra: r.int(0, 7) }
  },

  approaches: [
    {
      id: 'look-through-all',
      name: 'Guess the number and look through all walls',
      time: 'O(m² · log m)', space: 'O(m)',
      growth: false,
      cost: 'm is the smaller one of the two numbers. For each guess every climber looks at every wall. 50,000 of each make up to 2.5 billion looks for one guess, and there are 16 guesses.',
      idea: [
        'Guess how many walls are climbed, say m. Then it is clear which ones: the lowest m walls and the longest m ropes. Any other choice would only make it harder. Now each of these climbers has to take a wall.',
        'Begin with the shortest rope. If it reaches the lowest open wall without a piece, he takes that one. All the others could take it as well, but he may not reach any other.',
        'If not, he needs a piece. Then he takes the highest open wall that he reaches with it, so that the lower ones stay for those who have no piece. If there is no such wall or no piece any more, m is too much.',
      ],
      right: 'Suppose there is a plan for these m climbers. If the shortest rope reaches the lowest wall, swap his wall in the plan with it: whoever had the lowest wall gets another one, and his rope is longer, so what the shortest rope did, he can do too. If the shortest rope needs a piece, swap its wall with the highest one within its reach: the other climber gets a lower wall. So after every choice there is still a plan, and a guess only fails when there is none. Fewer walls are never harder, so the number may be halved.',
      use: 'To find the rule and to check it with small numbers. For large ones the walls have to be found without searching.',
      views: { range: { type: 'line', label: 'number of walls' }, walls: { type: 'row', label: 'walls, the lowest first', bars: true, index: false }, ropes: { type: 'row', label: 'ropes, the shortest first', bars: true, index: false } },
      *steps(input) { return yield* show(input, false) },
      code: {
        python: `
def most_walls(walls, ropes, pieces, extra):
    walls, ropes = sorted(walls), sorted(ropes)          #@ sort
    lo, hi = 0, min(len(walls), len(ropes))              #@ sort
    while lo < hi:
        m = (lo + hi + 1) // 2                           #@ guess
        if possible(walls[:m], ropes[-m:], pieces, extra):
            lo = m                                       #@ up
        else:
            hi = m - 1                                   #@ down
    return lo                                            #@ done

def possible(walls, ropes, pieces, extra):
    climbed = [False] * len(walls)
    for rope in ropes:
        low = high = -1
        for w, wall in enumerate(walls):                 #@ look
            if not climbed[w] and wall <= rope + extra:
                high = w
                if low < 0:
                    low = w
        if low < 0:
            return False                                 #@ none
        if walls[low] <= rope:
            climbed[low] = True                          #@ lowest
        elif pieces > 0:
            pieces -= 1                                  #@ piece
            climbed[high] = True                         #@ piece
        else:
            return False                                 #@ empty
    return True
`,
        js: `
function mostWalls(walls, ropes, pieces, extra) {
  walls = [...walls].sort((a, b) => a - b);              //@ sort
  ropes = [...ropes].sort((a, b) => a - b);              //@ sort
  let lo = 0, hi = Math.min(walls.length, ropes.length);   //@ sort
  while (lo < hi) {
    const m = Math.floor((lo + hi + 1) / 2);             //@ guess
    if (possible(walls, ropes, pieces, extra, m)) lo = m;   //@ up
    else hi = m - 1;                                     //@ down
  }
  return lo;                                             //@ done
}

function possible(walls, ropes, pieces, extra, m) {
  const climbed = new Array(m).fill(false);
  for (let r = ropes.length - m; r < ropes.length; r++) {
    let low = -1, high = -1;
    for (let w = 0; w < m; w++) {                        //@ look
      if (!climbed[w] && walls[w] <= ropes[r] + extra) {
        high = w;
        if (low < 0) low = w;
      }
    }
    if (low < 0) return false;                           //@ none
    if (walls[low] <= ropes[r]) {
      climbed[low] = true;                               //@ lowest
    } else if (pieces > 0) {
      pieces--;                                          //@ piece
      climbed[high] = true;                              //@ piece
    } else {
      return false;                                      //@ empty
    }
  }
  return true;
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int mostWalls(int[] walls, int[] ropes, int pieces, int extra) {
    walls = walls.clone();
    ropes = ropes.clone();
    Arrays.sort(walls);                                  //@ sort
    Arrays.sort(ropes);                                  //@ sort
    int lo = 0, hi = Math.min(walls.length, ropes.length);   //@ sort
    while (lo < hi) {
      int m = (lo + hi + 1) / 2;                         //@ guess
      if (possible(walls, ropes, pieces, extra, m)) lo = m;   //@ up
      else hi = m - 1;                                   //@ down
    }
    return lo;                                           //@ done
  }

  static boolean possible(int[] walls, int[] ropes, int pieces, int extra, int m) {
    boolean[] climbed = new boolean[m];
    for (int r = ropes.length - m; r < ropes.length; r++) {
      int low = -1, high = -1;
      for (int w = 0; w < m; w++) {                      //@ look
        if (!climbed[w] && walls[w] <= ropes[r] + extra) {
          high = w;
          if (low < 0) low = w;
        }
      }
      if (low < 0) return false;                         //@ none
      if (walls[low] <= ropes[r]) {
        climbed[low] = true;                             //@ lowest
      } else if (pieces > 0) {
        pieces--;                                        //@ piece
        climbed[high] = true;                            //@ piece
      } else {
        return false;                                    //@ empty
      }
    }
    return true;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

bool possible(const vector<int>& walls, const vector<int>& ropes,
              int pieces, int extra, int m) {
  vector<char> climbed(m, 0);
  for (size_t r = ropes.size() - m; r < ropes.size(); r++) {
    int low = -1, high = -1;
    for (int w = 0; w < m; w++) {                        //@ look
      if (!climbed[w] && walls[w] <= ropes[r] + extra) {
        high = w;
        if (low < 0) low = w;
      }
    }
    if (low < 0) return false;                           //@ none
    if (walls[low] <= ropes[r]) {
      climbed[low] = 1;                                  //@ lowest
    } else if (pieces > 0) {
      pieces--;                                          //@ piece
      climbed[high] = 1;                                 //@ piece
    } else {
      return false;                                      //@ empty
    }
  }
  return true;
}

int mostWalls(vector<int> walls, vector<int> ropes, int pieces, int extra) {
  sort(walls.begin(), walls.end());                      //@ sort
  sort(ropes.begin(), ropes.end());                      //@ sort
  int lo = 0, hi = min(walls.size(), ropes.size());      //@ sort
  while (lo < hi) {
    int m = (lo + hi + 1) / 2;                           //@ guess
    if (possible(walls, ropes, pieces, extra, m)) lo = m;   //@ up
    else hi = m - 1;                                     //@ down
  }
  return lo;                                             //@ done
}
`,
      },
    },
    {
      id: 'queue-with-two-ends',
      name: 'Keep the walls within reach in a queue',
      time: 'O(w log w + c log c)', space: 'O(w + c)',
      growth: false,
      cost: 'w walls and c climbers. Sorting comes once. Then there are 16 guesses, and in each one every wall goes into the queue once and out once.',
      idea: [
        'The rule is the same: the lowest m walls, the longest m ropes, and the shortest rope first. Only the search through all walls goes away.',
        'Ropes get longer from climber to climber, so a wall that has come within reach stays there. The walls come into reach from the lowest to the highest. Put them into a queue in that order as soon as a rope with a piece reaches them.',
        'The lowest wall within reach then stands at the front of the queue and the highest at the back. Without a piece take the front one, with a piece the one at the back. Both are there without looking.',
      ],
      right: 'The queue holds exactly the open walls that the present rope reaches with a piece, and they are sorted, because they came in sorted and only leave at the ends. So the front is the lowest and the back the highest of them, the two walls that the rule asks for.',
      use: 'When in a sorted list more and more becomes possible, and only the smallest and the largest of it are ever needed. A queue with two ends then does the work of a sorted set.',
      views: { range: { type: 'line', label: 'number of walls' }, walls: { type: 'row', label: 'walls, the lowest first', bars: true, index: false }, queue: { type: 'queue', label: 'walls within reach with a piece' }, ropes: { type: 'row', label: 'ropes, the shortest first', bars: true, index: false } },
      *steps(input) { return yield* show(input, true) },
      code: {
        python: `
from collections import deque

def most_walls(walls, ropes, pieces, extra):
    walls, ropes = sorted(walls), sorted(ropes)          #@ sort
    lo, hi = 0, min(len(walls), len(ropes))              #@ sort
    while lo < hi:
        m = (lo + hi + 1) // 2                           #@ guess
        if possible(walls[:m], ropes[-m:], pieces, extra):
            lo = m                                       #@ up
        else:
            hi = m - 1                                   #@ down
    return lo                                            #@ done

def possible(walls, ropes, pieces, extra):
    reach, w = deque(), 0
    for rope in ropes:
        while w < len(walls) and walls[w] <= rope + extra:
            reach.append(walls[w])                       #@ join
            w += 1                                       #@ join
        if not reach:
            return False                                 #@ none
        if reach[0] <= rope:
            reach.popleft()                              #@ lowest
        elif pieces > 0:
            pieces -= 1                                  #@ piece
            reach.pop()                                  #@ piece
        else:
            return False                                 #@ empty
    return True
`,
        js: `
function mostWalls(walls, ropes, pieces, extra) {
  walls = [...walls].sort((a, b) => a - b);              //@ sort
  ropes = [...ropes].sort((a, b) => a - b);              //@ sort
  let lo = 0, hi = Math.min(walls.length, ropes.length);   //@ sort
  while (lo < hi) {
    const m = Math.floor((lo + hi + 1) / 2);             //@ guess
    if (possible(walls, ropes, pieces, extra, m)) lo = m;   //@ up
    else hi = m - 1;                                     //@ down
  }
  return lo;                                             //@ done
}

function possible(walls, ropes, pieces, extra, m) {
  const reach = [];
  let front = 0, w = 0;
  for (let r = ropes.length - m; r < ropes.length; r++) {
    while (w < m && walls[w] <= ropes[r] + extra) {
      reach.push(walls[w++]);                            //@ join
    }
    if (front === reach.length) return false;            //@ none
    if (reach[front] <= ropes[r]) {
      front++;                                           //@ lowest
    } else if (pieces > 0) {
      pieces--;                                          //@ piece
      reach.pop();                                       //@ piece
    } else {
      return false;                                      //@ empty
    }
  }
  return true;
}
`,
        java: `
import java.util.ArrayDeque;
import java.util.Arrays;

class Solution {
  static int mostWalls(int[] walls, int[] ropes, int pieces, int extra) {
    walls = walls.clone();
    ropes = ropes.clone();
    Arrays.sort(walls);                                  //@ sort
    Arrays.sort(ropes);                                  //@ sort
    int lo = 0, hi = Math.min(walls.length, ropes.length);   //@ sort
    while (lo < hi) {
      int m = (lo + hi + 1) / 2;                         //@ guess
      if (possible(walls, ropes, pieces, extra, m)) lo = m;   //@ up
      else hi = m - 1;                                   //@ down
    }
    return lo;                                           //@ done
  }

  static boolean possible(int[] walls, int[] ropes, int pieces, int extra, int m) {
    ArrayDeque<Integer> reach = new ArrayDeque<>();
    int w = 0;
    for (int r = ropes.length - m; r < ropes.length; r++) {
      while (w < m && walls[w] <= ropes[r] + extra) {
        reach.addLast(walls[w++]);                       //@ join
      }
      if (reach.isEmpty()) return false;                 //@ none
      if (reach.peekFirst() <= ropes[r]) {
        reach.pollFirst();                               //@ lowest
      } else if (pieces > 0) {
        pieces--;                                        //@ piece
        reach.pollLast();                                //@ piece
      } else {
        return false;                                    //@ empty
      }
    }
    return true;
  }
}
`,
        cpp: `
#include <algorithm>
#include <deque>
#include <vector>
using namespace std;

bool possible(const vector<int>& walls, const vector<int>& ropes,
              int pieces, int extra, int m) {
  deque<int> reach;
  int w = 0;
  for (size_t r = ropes.size() - m; r < ropes.size(); r++) {
    while (w < m && walls[w] <= ropes[r] + extra) {
      reach.push_back(walls[w++]);                       //@ join
    }
    if (reach.empty()) return false;                     //@ none
    if (reach.front() <= ropes[r]) {
      reach.pop_front();                                 //@ lowest
    } else if (pieces > 0) {
      pieces--;                                          //@ piece
      reach.pop_back();                                  //@ piece
    } else {
      return false;                                      //@ empty
    }
  }
  return true;
}

int mostWalls(vector<int> walls, vector<int> ropes, int pieces, int extra) {
  sort(walls.begin(), walls.end());                      //@ sort
  sort(ropes.begin(), ropes.end());                      //@ sort
  int lo = 0, hi = min(walls.size(), ropes.size());      //@ sort
  while (lo < hi) {
    int m = (lo + hi + 1) / 2;                           //@ guess
    if (possible(walls, ropes, pieces, extra, m)) lo = m;   //@ up
    else hi = m - 1;                                     //@ down
  }
  return lo;                                             //@ done
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Gives the pieces to the longest ropes',
      js: `
function mostWalls(walls, ropes, pieces, extra) {
  const up = (a, b) => a - b, w = [...walls].sort(up), r = [...ropes].sort(up);
  const longer = r.map((x, i) => (i >= r.length - pieces ? x + extra : x)).sort(up);
  let done = 0;
  for (const rope of longer) if (done < w.length && w[done] <= rope) done++;
  return done;
}
`,
    },
    {
      name: 'Gives the pieces to the shortest ropes',
      js: `
function mostWalls(walls, ropes, pieces, extra) {
  const up = (a, b) => a - b, w = [...walls].sort(up), r = [...ropes].sort(up);
  const longer = r.map((x, i) => (i < pieces ? x + extra : x)).sort(up);
  let done = 0;
  for (const rope of longer) if (done < w.length && w[done] <= rope) done++;
  return done;
}
`,
    },
    {
      name: 'Goes once through all climbers',
      js: `
function mostWalls(walls, ropes, pieces, extra) {
  const up = (a, b) => a - b, w = [...walls].sort(up), r = [...ropes].sort(up), reach = [];
  let front = 0, next = 0, done = 0;
  for (const rope of r) {
    while (next < w.length && w[next] <= rope + extra) reach.push(w[next++]);
    if (front === reach.length) continue;
    if (reach[front] <= rope) { front++; done++; }
    else if (pieces > 0) { pieces--; reach.pop(); done++; }
  }
  return done;
}
`,
    },
    {
      name: 'Takes the lowest wall with a piece',
      js: `
function mostWalls(walls, ropes, pieces, extra) {
  const up = (a, b) => a - b, w = [...walls].sort(up), r = [...ropes].sort(up);
  const possible = (m) => {
    let next = 0, left = pieces;
    for (let i = r.length - m; i < r.length; i++, next++) {
      if (w[next] <= r[i]) continue;
      if (left === 0 || w[next] > r[i] + extra) return false;
      left--;
    }
    return true;
  };
  let lo = 0, hi = Math.min(w.length, r.length);
  while (lo < hi) { const m = (lo + hi + 1) >> 1; if (possible(m)) lo = m; else hi = m - 1; }
  return lo;
}
`,
    },
    {
      name: 'Leaves out the pieces',
      js: `
function mostWalls(walls, ropes, pieces, extra) {
  const up = (a, b) => a - b, w = [...walls].sort(up);
  let done = 0;
  for (const rope of [...ropes].sort(up)) if (done < w.length && w[done] <= rope) done++;
  return done;
}
`,
    },
    {
      name: 'Gives everybody a piece',
      js: `
function mostWalls(walls, ropes, pieces, extra) {
  const up = (a, b) => a - b, w = [...walls].sort(up);
  let done = 0;
  for (const rope of [...ropes].sort(up)) if (done < w.length && w[done] <= rope + extra) done++;
  return done;
}
`,
    },
  ],
  mistakes: [
    { title: 'Deciding about the pieces first', text: 'Neither the longest nor the shortest ropes are always the right ones for a piece. The longest may not need it, and the shortest may not reach anything even with it. Who gets one only shows when the walls are given out.', wrong: 'Gives the pieces to the longest ropes', shows: { walls: [10, 10, 10], ropes: [6, 11, 12], pieces: 1, extra: 4 } },
    { title: 'Going through all climbers only once', text: 'Without knowing how many walls it should be, nobody can say whether a short rope deserves a piece or should stay below. The guess settles that: exactly m climbers take part, and all of them have to climb.', wrong: 'Goes once through all climbers', shows: { walls: [9, 5, 20, 14, 2], ropes: [2, 3, 15, 4, 6], pieces: 1, extra: 5 } },
    { title: 'Using a piece for the lowest wall', text: 'If a piece is used, it should bring the most. Take the highest wall within reach, and leave the low ones to those who get there without help.', wrong: 'Takes the lowest wall with a piece', shows: { walls: [16, 14, 12, 6, 20], ropes: [15, 10, 9, 13, 4], pieces: 2, extra: 5 } },
    { title: 'Counting pieces that are not there', text: 'A climber may only use a piece as long as one is left. In the check for a guess every piece that is given away has to be counted down.', wrong: 'Gives everybody a piece', shows: { walls: [8, 3, 12, 8], ropes: [7, 3, 7], pieces: 1, extra: 2 } },
  ],
  questions: [
    { q: 'Why the lowest m walls and the longest m ropes?', a: 'In any plan with m walls, a wall can be changed for a lower one that is free, and a climber for one with a longer rope. Nothing gets harder by that. So if m walls are possible at all, then also with these.' },
    { q: 'Why does the climber with the shortest rope come first?', a: 'He has the smallest choice. And the walls come into reach in order from him on, so the queue only grows at one end.' },
    { q: 'Could I begin with the highest wall instead?', a: 'Yes. Then the ropes that reach it with a piece go into the queue. If the longest of them needs no piece, it takes the wall, otherwise the shortest one in the queue takes it with a piece. It is the same idea from the other side.' },
    { q: 'What if a rope may take several pieces?', a: 'Then it is no longer enough to look at the two ends of the queue, as a climber can choose between one, two or more pieces. The guess for m still works, but the check needs another idea.' },
    { q: 'Why not use a sorted set?', a: 'It works too, and each search in it costs log m steps more. The queue is enough because both lists are sorted.' },
  ],
  related: ['match-sizes-to-wishes', 'win-as-many-duels-as-possible', 'bouquets-of-k-different-flowers', 'helpers-on-a-corridor'],
}

// The steps of both ways. They follow the same rule, the second one shows the queue as well.
function* show({ walls, ropes, pieces, extra }, queued) {
  walls = rising(walls)
  ropes = rising(ropes)
  const top = Math.min(walls.length, ropes.length)
  let lo = 0, hi = top
  const line = (points, at, tone = {}) => ({ from: 0, to: Math.max(1, top), points: [...new Set(points)], at, span: lo < hi ? { open: [lo, hi] } : {}, tone })
  const queue = (list, tone = {}) => (queued ? { queue: { cells: list.map((w) => walls[w]), tone } } : {})
  const outW = (m) => range(m, walls.length), outR = (m) => range(0, ropes.length - m)
  yield { at: 'sort', say: `Sort both lists. With ${wallsOf(walls.length)} and ${ropes.length === 1 ? '1 climber' : `${ropes.length} climbers`} no more than ${top} can be climbed.`, vars: { pieces, extra, lo, hi }, range: line([lo, hi], { lo, hi }), walls: { cells: walls }, ropes: { cells: ropes }, ...queue([]) }
  while (lo < hi) {
    const m = Math.floor((lo + hi + 1) / 2), { turns, ok } = tryOut(walls, ropes, pieces, extra, m), lengths = [...ropes], done = { w: [], r: [] }
    yield { at: 'guess', say: `Are ${wallsOf(m)} possible? Then the lowest ${m === 1 ? 'one' : m} and the longest ${m === 1 ? 'rope' : `${m} ropes`}, and each climber has to take one.`.replace('Are 1 wall', 'Is 1 wall').replace(', and each climber has to take one', m === 1 ? '' : ', and each climber has to take one'), vars: { m }, range: line([lo, m, hi], { m }, { now: [m] }), walls: { cells: walls, tone: { gone: outW(m) } }, ropes: { cells: lengths, tone: { gone: outR(m) } }, ...queue([]) }
    let before = 0
    for (const t of turns) {
      const rope = ropes[t.i], joined = t.open.filter((w) => w >= before), got = t.wall !== undefined, came = queued && joined.length
      if (t.piece) lengths[t.i] = rope + extra
      before = Math.max(before, (t.high ?? -1) + 1, ...joined.map((w) => w + 1))
      const rest = t.open.filter((w) => w !== t.wall), high = walls[t.high], low = walls[t.low]
      const reaches = came ? `With a piece ${rope} gets to ${rope + extra}, so ${and(joined.map((w) => walls[w]))} ${joined.length === 1 ? 'comes' : 'come'} into the queue. ` : ''
      const what = t.stuck === 'none' ? `Rope ${rope} gets to ${rope + extra} with a piece, and no open wall is so low.` : t.stuck ? `Rope ${rope} is too short for ${low}, the lowest open wall, and no piece is left.` : t.piece ? `${came ? `${rope} itself is too short for ${low}` : `Rope ${rope} is too short for ${low}`}. So use a piece, and for the highest within reach: ${high}.` : `${came ? 'Without one' : `Rope ${rope}`} ${came ? 'he takes' : 'takes'} the lowest, ${low}.`
      yield { at: [...(queued ? (joined.length ? ['join'] : []) : ['look']), t.stuck === 'none' ? 'none' : t.stuck ? 'empty' : t.piece ? 'piece' : 'lowest'], say: `${reaches}${what}`, vars: { rope, pieces: t.stuck ? (t.stuck === 'pieces' ? 0 : pieces - turns.filter((x) => x.piece).length) : t.left }, walls: { cells: walls, tone: { gone: outW(m), kept: [...done.w], pair: rest, now: got ? [t.wall] : [], bad: t.stuck === 'pieces' ? [t.low] : [] } }, ropes: { cells: [...lengths], tone: { gone: outR(m), kept: [...done.r], [t.stuck ? 'bad' : 'now']: [t.i] } }, ...queue(rest) }
      if (got) { done.w.push(t.wall); done.r.push(t.i) }
    }
    if (ok) lo = m
    else hi = m - 1
    yield { at: ok ? 'up' : 'down', say: ok ? `All ${m === 1 ? 'of it' : m} climbed${turns.some((t) => t.piece) ? `, with ${piecesOf(turns.filter((t) => t.piece).length)}` : ' without a piece'}. So lo goes up to ${lo}.`.replace('All of it climbed', 'That wall is climbed') : `Somebody is left without a wall, so ${m} are too many, and hi comes down to ${hi}.`.replace('1 are too many', '1 is too much'), vars: { m, lo, hi }, range: line([lo, m, hi], lo < hi ? { lo, hi } : { lo }, { [ok ? 'good' : 'bad']: [m] }), walls: { cells: walls, tone: ok ? { good: range(0, m), gone: outW(m) } : { gone: outW(m), kept: done.w, bad: range(0, m).filter((w) => !done.w.includes(w)) } }, ropes: { cells: [...lengths], tone: ok ? { good: range(ropes.length - m, ropes.length), gone: outR(m) } : { gone: outR(m), kept: done.r, bad: range(ropes.length - m, ropes.length).filter((r) => !done.r.includes(r)) } }, ...queue([]) }
  }
  yield { at: 'done', say: `lo and hi have met. ${lo ? `${lo === 1 ? '1 wall' : `${lo} walls`} can be climbed${lo < top ? ', and one more cannot' : ', more climbers or walls are not there'}.` : 'Not one wall can be climbed.'}`, vars: { lo, hi }, range: line([lo], { lo }, { good: [lo] }), walls: { cells: walls, tone: { good: range(0, lo) } }, ropes: { cells: ropes, tone: { good: range(ropes.length - lo, ropes.length) } }, ...queue([]) }
  return lo
}
