const count = (k, one, many = `${one}s`) => `${k.toLocaleString('en-US')} ${k === 1 ? one : many}`
const WAYS = [[1, 0], [0, 1], [1, 1], [1, -1]]
// The marbles of each tube from below, 'o' for whoever has the next turn
const fill = (tubes, played) => { const rack = Array.from({ length: tubes }, () => []); played.forEach((c, i) => rack[c].push((played.length - i) % 2 ? 'x' : 'o')); return rack }
// The places of a line that goes through the top marble of tube c, or nothing
function lineAt(rack, c, need) {
  const r = rack[c].length - 1, who = rack[c][r]
  for (const [dc, dr] of WAYS) {
    const run = [[c, r]]
    for (const s of [1, -1]) for (let k = 1; rack[c + s * k * dc]?.[r + s * k * dr] === who; k++) run.push([c + s * k * dc, r + s * k * dr])
    if (run.length >= need) return run
  }
  return null
}
const other = (who) => (who === 'o' ? 'x' : 'o')
// Result for whoever has the turn, and how many marbles it takes. The loser holds out as long as possible
function judge(tubes, height, need) {
  const known = new Map()
  function best(rack, who) {
    const key = who + rack.map((t) => t.join('')).join('/')
    if (known.has(key)) return known.get(key)
    let top = null
    for (let c = 0; c < tubes; c++) {
      if (rack[c].length === height) continue
      const next = rack.map((t, i) => (i === c ? [...t, who] : t)), won = lineAt(next, c, need), then = won ? null : best(next, other(who))
      const one = won ? { v: 1, long: 1, way: [c] } : { v: 0 - then.v, long: then.long + 1, way: [c, ...then.way] }
      if (!top || one.v > top.v || (one.v === top.v && (one.v === 1 ? one.long < top.long : one.v === -1 && one.long > top.long))) top = one
    }
    known.set(key, top ?? { v: 0, long: 0, way: [] })
    return known.get(key)
  }
  return best
}
const drop = (rack, c, who) => rack.map((t, i) => (i === c ? [...t, who] : t))
const VIEW = { type: 'grid', label: 'the rack, tubes from 0', look: 'table' }
// Tones come as places [tube, height from below]
const show = (rack, height, tone = {}) => ({ rows: Array.from({ length: height }, (_, y) => rack.map((t) => t[height - 1 - y] ?? '')), top: rack.map((_, c) => String(c)), tone: Object.fromEntries(Object.entries(tone).map(([k, list]) => [k, list.map(([c, r]) => [height - 1 - r, c])])) })
const fate = (v) => (v > 0 ? 'you win' : v < 0 ? 'you lose' : 'it is a draw')
// Marbles by chance, never one that closes a line
function begun(r, tubes, height, need, marbles) {
  const played = []
  while (played.length < marbles) {
    const fits = Array.from({ length: tubes }, (_, c) => c).filter((c) => played.filter((x) => x === c).length < height && !lineAt(fill(tubes, [...played, c]), c, need))
    if (!fits.length) break
    played.push(r.pick(fits))
  }
  return { tubes, height, need, played }
}
// The same rack with at most n places
function fresh(n, tubes, height) { while (tubes * height > Math.max(6, n)) { if (tubes > 3) tubes--; else height-- } return { tubes, height, need: 4, played: [] } }

export default {
  rank: 23050,
  title: 'Four in a row on a small board',
  known: ['Connect Four', 'Transposition table', 'Bitboard'],
  also: ['connect 4 solver', 'four in a line', 'drop the discs', 'minimax with memory', 'perfect play'],
  level: 'hard',
  sections: ['bits', 'backtracking'],
  parts: { games: 'tic-tac-toe', bits: 'bitmasks' },
  tags: ['game theory', 'memoization', 'bitmask', 'recursion', 'backtracking'],
  topics: [],
  about: 'Marbles drop into glass tubes that stand side by side, and a line of three or four wins. Find out how a small rack ends, and which tube to take next.',

  task: [
    'A rack holds `tubes` glass tubes side by side, each with room for `height` marbles. You and your grandmother drop marbles into them in turns. Whoever first has `need` marbles of one’s own in an unbroken line wins, whether the line goes **across, upwards or slanting**. If the rack is full without such a line, it is a draw.',
    '`played` lists the tubes used so far, counted from 0, in this order. Nobody has a line yet, there is still room, and now it is your turn. From here on both of you play as well as you can.',
    'Return `[result, tube]`: 1 if you win, 0 for a draw and -1 if you lose, and the tube for your next marble. If several tubes lead to the same best result, take the one with the smallest number.',
  ],
  call: {
    name: 'bestDrop',
    takes: {
      tubes: { type: 'int', label: 'Tubes', min: 2, max: 5, most: 5 },
      height: { type: 'int', label: 'Marbles that fit into a tube', min: 2, max: 5, most: 5 },
      need: { type: 'int', label: 'Marbles in a line to win', min: 3, max: 4, most: 4 },
      played: { type: 'int[]', label: 'Tubes used so far, in order', least: 0, upTo: 15, min: 0, max: 4, most: 15 },
    },
    gives: 'int[]',
    valid({ tubes, height, need, played }) {
      if (tubes * height > 16) return 'The rack may have at most 16 places.'
      if (played.length >= tubes * height) return 'At least one place has to be free.'
      const rack = Array.from({ length: tubes }, () => [])
      for (const [i, c] of played.entries()) {
        if (c >= tubes) return `There is no tube ${c}.`
        if (rack[c].length === height) return `Tube ${c} is used more often than it has room.`
        rack[c].push(i % 2 ? 'x' : 'o')
        if (lineAt(rack, c, need)) return 'Somebody has won already.'
      }
    },
  },
  examples: [
    { in: { tubes: 4, height: 3, need: 3, played: [3, 2, 0, 3, 3, 0] }, out: [1, 2], why: 'In tube 2 your marble lies between your top one in tube 3 and the bottom of tube 1. Your grandmother has to close tube 1 there, and then a second marble in tube 2 makes two threats one above the other.' },
    { in: { tubes: 5, height: 2, need: 3, played: [2] }, out: [0, 1], why: 'She has begun in the middle. Right beside her marble you can hold the draw, in tube 1 or in tube 3. Further away she gets two next to each other with both ends open.' },
    { in: { tubes: 4, height: 3, need: 3, played: [1] }, out: [-1, 0], why: 'After her first marble in tube 1 you lose whatever you do. So all tubes are equally good, and 0 is the smallest number.' },
  ],
  limits: [
    { is: 'At most 16 places, in 2 to 5 tubes', so: 'With one spare place above each tube the marbles of one side fit into 20 bits, and both sides together into one number of 40.', met: ({ tubes, height }) => tubes * height === 16 },
    { is: '3 or 4 marbles in a line', so: 'Two or three shifts of the number are enough to see a line, in any of the four directions.' },
  ],
  hints: [
    'A result of 1 for her is −1 for you. So one function is enough, which answers for whoever has the turn. What does it return for a full rack?',
    'The same picture comes up in many orders: 0, 1, 2 looks like 2, 1, 0. Keep the result for each picture. What has to be in the key, apart from which places are taken?',
    'Write the places as bits, tube after tube, with one empty bit above each tube. Then `mine & (mine >> 1)` finds two above each other. By how much do you shift for two side by side?',
  ],
  asks: {
    views: { rack: VIEW },
    *steps({ tubes, height, need, played }) {
      let rack = fill(tubes, played)
      yield { say: 'Yours are o, and it is your turn. Tube 3 is full. Three in a line win.', rack: show(rack, height) }
      rack = drop(rack, 2, 'o')
      yield { say: 'Drop one into tube 2. With the top of tube 3 it makes two in a slanting line, and the third place is the bottom of tube 1.', rack: show(rack, height, { now: [[2, 1]], pair: [[3, 2]], good: [[1, 0]] }) }
      rack = drop(rack, 1, 'x')
      yield { say: 'Your grandmother has to take that place.', rack: show(rack, height, { now: [[1, 0]] }) }
      rack = drop(rack, 2, 'o')
      yield { say: 'Now tube 2 again. Two lines need only one more: a slanting one from tube 0, and one along the top.', rack: show(rack, height, { now: [[2, 2]], pair: [[0, 0], [3, 2]], good: [[1, 1], [1, 2]] }) }
      rack = drop(rack, 1, 'x')
      yield { say: 'Both miss a place in tube 1, one above the other. She can take only the lower one.', rack: show(rack, height, { now: [[1, 1]], good: [[1, 2]] }) }
      rack = drop(rack, 1, 'o')
      yield { say: `The upper one is yours, and the line of ${need} is complete. So return [1, 2].`, rack: show(rack, height, { good: lineAt(rack, 1, need) }) }
    },
  },
  hidden: [
    { name: 'The last place', in: { tubes: 4, height: 4, need: 4, played: [2, 0, 2, 3, 3, 2, 0, 2, 0, 0, 1, 3, 3, 1, 1] }, breaks: 'Calling a full rack lost for whoever would be next. The last marble closes no line, so it is a draw.', catches: ['Takes a full rack as lost'] },
    { name: 'Nothing but draws', in: { tubes: 2, height: 2, need: 3, played: [] }, breaks: 'Looking for a winner in a rack that has no room for a line. Each tube is a draw, and 0 comes first.', catches: ['Takes the last of several best tubes'] },
    { name: 'From the top of one tube to the next', in: { tubes: 2, height: 4, need: 3, played: [0, 1, 0] }, breaks: 'Numbering the places without a gap. Then the top of tube 0 and the bottom of tube 1 look like neighbours.', catches: ['Leaves no gap between the tubes'] },
    { name: 'Win at once, but not in the first tube', in: { tubes: 5, height: 2, need: 3, played: [2, 2, 3, 1] }, breaks: 'Stopping at the first tube that does not lose. Tube 4 wins with this very marble.', catches: ['Takes the first tube that does not lose'] },
    { name: 'A line that rises to the right', in: { tubes: 3, height: 3, need: 3, played: [1, 1, 2, 0, 2] }, breaks: 'Looking only across and upwards. In tube 2 your marble closes a slanting line.', catches: ['Forgets the slanting lines'] },
    { name: 'A line that falls to the right', in: { tubes: 3, height: 3, need: 3, played: [1, 2, 0, 1, 0] }, breaks: 'Looking for slanting lines in one direction only. Here your marble on top of tube 0 closes one that goes down.', catches: ['Forgets the slanting lines'] },
    { name: 'The same places, other colours', in: { tubes: 3, height: 5, need: 3, played: [1, 0, 1, 2, 2, 0] }, breaks: 'Keeping the result only for the places that are taken. Whose marbles lie there decides as well.', catches: ['Keeps only which places are taken'] },
    { name: 'Wait until she has to help you', in: { tubes: 5, height: 3, need: 4, played: [1, 1, 1, 3, 4, 3, 3, 2, 4] }, breaks: 'Looking only one or two marbles ahead. After tube 2 the other places run out one by one, until she has to fill the one below your line.', catches: ['Looks only two marbles ahead'] },
    { name: 'One tube holds, the next one wins', in: { tubes: 3, height: 4, need: 3, played: [1, 2, 2, 1] }, breaks: 'Being content with a draw. Tube 0 loses, tube 1 holds, and tube 2 wins, though not before your fourth marble.', catches: ['Takes the first tube that does not lose'] },
    { name: 'Nine marbles lie, seven places are free', in: { tubes: 4, height: 4, need: 4, played: [2, 0, 0, 3, 0, 0, 2, 2, 3] }, breaks: 'Taking a tube that only holds the draw. Tube 3 does, but tube 2 wins.', catches: ['Looks only two marbles ahead'] },
    { name: 'Every tube loses', in: { tubes: 4, height: 3, need: 3, played: [0] }, breaks: 'Returning no tube when nothing helps. All four lose, so the answer is the first.', catches: ['Takes the last of several best tubes'] },
    { name: 'Only the middle wins', in: { tubes: 5, height: 3, need: 3, played: [0] }, breaks: 'Blocking beside her marble as if it were a threat. Only tube 2 wins, all the others lose.', catches: ['Looks only two marbles ahead'] },
    { name: 'Empty rack, five tubes of three', size: 15, make: (r, n) => fresh(n, 5, 3), want: () => [0, 0], breaks: 'Playing every order of the marbles to the end. That makes more than 200 million turns, and only some 140,000 pictures.', catches: ['play-every-game'] },
    { name: 'Empty rack, four tubes of four', size: 16, make: (r, n) => fresh(n, 4, 4), want: () => [0, 0], breaks: 'Playing every order of the marbles to the end. Some 46 million turns are needed here.', near: ['play-every-game'] },
    { name: 'Empty rack, three tubes of five', size: 15, make: (r, n) => fresh(n, 3, 5), breaks: 'Shifting by the wrong number when the tubes are higher than the rack is wide.', near: ['play-every-game'] },
  ],
  random: (r, n) => {
    if (n) return fresh(Math.min(16, n), 4, 4)
    const tubes = r.int(2, 5), height = r.int(2, Math.min(5, Math.floor(16 / tubes))), all = tubes * height
    return begun(r, tubes, height, r.chance(0.75) ? 3 : 4, Math.max(0, all - r.int(1, 9)))
  },
  worst: (n) => fresh(Math.min(16, Math.max(6, n)), 5, 3),

  approaches: [
    {
      id: 'play-every-game',
      name: 'Play every game to the end',
      time: 'O(t^p · t)', space: 'O(p)', growth: false,
      cost: 't is the number of tubes, p that of the free places. Each turn has up to t tubes to choose from. From an empty rack with 5 tubes of 3 and four in a line that makes more than 200 million turns.',
      idea: [
        'Drop a marble into each tube that has room, ask how it goes on for the other one, and take the marble out again. What she gets counts for you with the other sign. So your result is the largest of **0 − (her result)**.',
        'After each marble look for a line that goes **through this very marble**: count equal ones in both directions, in all four ways. Older lines cannot be there, or the game would be over.',
        'If no place is left, nobody has won, and the result is 0. As soon as one tube wins, the others need not be tried.',
      ],
      right: 'Every marble fills a place, so each game ends. A finished game has a fixed result. Just before it, the best tube is the one that gives the other side the worst result, and the same holds one turn earlier, back to the start. At the top a later tube replaces an earlier one only if it is really better, so the smallest number stays.',
      use: 'For the last ten or so free places, and to check the quicker way.',
      views: { rack: VIEW },
      *steps({ tubes, height, need, played }) {
        const rack = fill(tubes, played), best = judge(tubes, height, need), free = tubes * height - played.length
        yield { at: 'rack', say: `${count(free, 'place is', 'places are')} free. Yours are o. Try each tube that has room.`, vars: {}, rack: show(rack, height) }
        let answer = [-2, -1]
        for (let c = 0; c < tubes; c++) {
          if (rack[c].length === height) continue
          const next = drop(rack, c, 'o'), won = lineAt(next, c, need), then = won ? { v: -1, way: [] } : best(next, 'x'), v = 0 - then.v, better = v > answer[0]
          yield { at: 'try', say: `Drop one into tube ${c}.${won ? ' That closes a line at once.' : ''}`, vars: {}, rack: show(next, height, won ? { good: won } : { now: [[c, next[c].length - 1]] }) }
          if (better) answer = [v, c]
          let end = next, who = 'x', last = c
          for (const t of then.way) { end = drop(end, t, who); who = other(who); last = t }
          const way = then.way.slice(0, 5).map((t, i) => `${i % 2 ? 'you' : 'she'} ${t}`).join(', '), line = lineAt(end, last, need)
          yield { at: better ? ['line', 'result', 'better'] : ['line', 'result'], say: `${won ? '' : way ? `Best play from there: ${way}${then.way.length > 5 ? ' and so on' : ''}. ` : 'The rack is full. '}${won ? 'So you win with it' : `In the end ${fate(v)}`}${better ? '' : ', which is not better'}.`, vars: { result: v }, rack: show(end, height, line ? { [v > 0 ? 'good' : 'bad']: line } : {}) }
        }
        yield { at: 'done', say: `The best tube is ${answer[1]}, and with it ${fate(answer[0])}. Return [${answer.join(', ')}].`, vars: {}, rack: show(drop(rack, answer[1], 'o'), height, { [answer[0] < 0 ? 'bad' : 'good']: [[answer[1], rack[answer[1]].length]] }) }
        return answer
      },
      code: {
        python: `
def best_drop(tubes, height, need, played):
    rack = [[] for _ in range(tubes)]                 # 0 is yours, 1 is hers
    for i, c in enumerate(played):
        rack[c].append((len(played) - i) % 2)         #@ rack

    def run(c, r, dc, dr, who):                       # equal marbles behind (c, r)
        k = 0
        while True:
            x, y = c + (k + 1) * dc, r + (k + 1) * dr
            if not (0 <= x < tubes and 0 <= y < len(rack[x]) and rack[x][y] == who):
                return k
            k += 1

    def closes(c):                                    # a line through the top of tube c?
        r = len(rack[c]) - 1
        who = rack[c][r]
        return any(run(c, r, dc, dr, who) + 1 + run(c, r, -dc, -dr, who) >= need   #@ line
                   for dc, dr in ((1, 0), (0, 1), (1, 1), (1, -1)))

    def after(c, who, left):                          # result for \`who\` with tube c
        rack[c].append(who)                           #@ try
        result = 1 if closes(c) else -best(1 - who, left - 1)
        rack[c].pop()
        return result

    def best(who, left):
        if left == 0:
            return 0                                  # full, nobody has won
        top = -1
        for c in range(tubes):
            if len(rack[c]) < height:
                top = max(top, after(c, who, left))
                if top == 1:
                    break
        return top

    answer = [-2, -1]
    for c in range(tubes):
        if len(rack[c]) < height:
            result = after(c, 0, tubes * height - len(played))   #@ result
            if result > answer[0]:
                answer = [result, c]                  #@ better
    return answer                                     #@ done
`,
        js: `
function bestDrop(tubes, height, need, played) {
  const rack = Array.from({ length: tubes }, () => []);   // 0 is yours, 1 is hers
  for (const [i, c] of played.entries()) {
    rack[c].push((played.length - i) % 2);            //@ rack
  }
  const run = (c, r, dc, dr, who) => {                // equal marbles behind (c, r)
    let k = 1;
    while (rack[c + k * dc]?.[r + k * dr] === who) k++;
    return k - 1;
  };
  function closes(c) {                                // a line through the top of tube c?
    const r = rack[c].length - 1, who = rack[c][r];
    return [[1, 0], [0, 1], [1, 1], [1, -1]].some(([dc, dr]) =>
      run(c, r, dc, dr, who) + 1 + run(c, r, -dc, -dr, who) >= need);   //@ line
  }
  function after(c, who, left) {                      // result for \`who\` with tube c
    rack[c].push(who);                                //@ try
    const result = closes(c) ? 1 : 0 - best(1 - who, left - 1);
    rack[c].pop();
    return result;
  }
  function best(who, left) {
    if (left === 0) return 0;                         // full, nobody has won
    let top = -1;
    for (let c = 0; c < tubes && top < 1; c++) {
      if (rack[c].length < height) top = Math.max(top, after(c, who, left));
    }
    return top;
  }
  let answer = [-2, -1];
  for (let c = 0; c < tubes; c++) {
    if (rack[c].length === height) continue;
    const result = after(c, 0, tubes * height - played.length);   //@ result
    if (result > answer[0]) answer = [result, c];     //@ better
  }
  return answer;                                      //@ done
}
`,
        java: `
class Solution {
  static int tubes, height, need;
  static int[][] rack;                                // 1 is yours, 2 is hers, 0 is free
  static int[] used;

  static int run(int c, int r, int dc, int dr, int who) {   // equal marbles behind (c, r)
    int k = 0;
    while (true) {
      int x = c + (k + 1) * dc, y = r + (k + 1) * dr;
      if (x < 0 || x >= tubes || y < 0 || y >= height || rack[x][y] != who) return k;
      k++;
    }
  }
  static boolean closes(int c) {                      // a line through the top of tube c?
    int r = used[c] - 1, who = rack[c][r];
    for (int[] d : new int[][]{{1, 0}, {0, 1}, {1, 1}, {1, -1}}) {
      int all = run(c, r, d[0], d[1], who) + 1 + run(c, r, -d[0], -d[1], who);
      if (all >= need) return true;                   //@ line
    }
    return false;
  }
  static int after(int c, int who, int left) {        // result for \`who\` with tube c
    rack[c][used[c]++] = who;                         //@ try
    int result = closes(c) ? 1 : -best(3 - who, left - 1);
    rack[c][--used[c]] = 0;
    return result;
  }
  static int best(int who, int left) {
    if (left == 0) return 0;                          // full, nobody has won
    int top = -1;
    for (int c = 0; c < tubes && top < 1; c++) {
      if (used[c] < height) top = Math.max(top, after(c, who, left));
    }
    return top;
  }
  static int[] bestDrop(int tubes, int height, int need, int[] played) {
    Solution.tubes = tubes;
    Solution.height = height;
    Solution.need = need;
    rack = new int[tubes][height];
    used = new int[tubes];
    for (int i = 0; i < played.length; i++) {
      int c = played[i];
      rack[c][used[c]++] = 1 + (played.length - i) % 2;   //@ rack
    }
    int[] answer = {-2, -1};
    for (int c = 0; c < tubes; c++) {
      if (used[c] == height) continue;
      int result = after(c, 1, tubes * height - played.length);   //@ result
      if (result > answer[0]) answer = new int[]{result, c};      //@ better
    }
    return answer;                                    //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

struct Rack {
  int tubes, height, need;
  vector<vector<int>> in;                             // 0 is yours, 1 is hers

  int run(int c, int r, int dc, int dr, int who) {    // equal marbles behind (c, r)
    for (int k = 0;; k++) {
      int x = c + (k + 1) * dc, y = r + (k + 1) * dr;
      if (x < 0 || x >= tubes || y < 0 || y >= (int)in[x].size()) return k;
      if (in[x][y] != who) return k;
    }
  }
  bool closes(int c) {                                // a line through the top of tube c?
    const int ways[4][2] = {{1, 0}, {0, 1}, {1, 1}, {1, -1}};
    int r = in[c].size() - 1, who = in[c][r];
    for (auto& d : ways) {
      int all = run(c, r, d[0], d[1], who) + 1 + run(c, r, -d[0], -d[1], who);
      if (all >= need) return true;                   //@ line
    }
    return false;
  }
  int after(int c, int who, int left) {               // result for \`who\` with tube c
    in[c].push_back(who);                             //@ try
    int result = closes(c) ? 1 : -best(1 - who, left - 1);
    in[c].pop_back();
    return result;
  }
  int best(int who, int left) {
    if (left == 0) return 0;                          // full, nobody has won
    int top = -1;
    for (int c = 0; c < tubes && top < 1; c++) {
      if ((int)in[c].size() < height) top = max(top, after(c, who, left));
    }
    return top;
  }
};

vector<int> bestDrop(int tubes, int height, int need, vector<int>& played) {
  Rack rack{tubes, height, need, vector<vector<int>>(tubes)};
  int n = played.size();
  for (int i = 0; i < n; i++) rack.in[played[i]].push_back((n - i) % 2);   //@ rack
  vector<int> answer = {-2, -1};
  for (int c = 0; c < tubes; c++) {
    if ((int)rack.in[c].size() == height) continue;
    int result = rack.after(c, 0, tubes * height - n);   //@ result
    if (result > answer[0]) answer = {result, c};        //@ better
  }
  return answer;                                      //@ done
}
`,
      },
    },
    {
      id: 'remember-the-pictures',
      name: 'Two numbers for a picture, and a memory',
      time: 'O(3^p · t)', space: 'O(3^p)', growth: false,
      cost: 'Each of the p places is empty, yours or hers, so there are at most 3^p pictures. Most of them cannot come up: from an empty rack with 5 tubes of 3 only some 140,000 do, and each is worked out once.',
      idea: [
        'Number the places tube by tube from below, and leave **one number unused above each tube**. Your marbles are then one number, `me`, and hers are another one, `you`, with a bit for each place.',
        'Adding the lowest bit of a tube to all marbles carries up to the first free place, so `(all + floor) & space` is the bit for the new marble, or 0 if the tube is full. A line of three is left over from `mine & (mine >> d) & (mine >> 2 * d)`, with d = 1 for upwards, height + 1 for across, and one more or one less for slanting.',
        'The result belongs to the picture, no matter in which order it came about. So keep it under **both** numbers and look it up the next time.',
      ],
      right: 'How the game goes on depends only on who has which places and on whose turn it is. The pair of `me` and `you` says both, as `me` is always the one with the turn. The unused bit above a tube is never set. So a shift cannot join the top of one tube to the bottom of the next, and every line that is found is a real one.',
      use: 'For small boards of any game where the same picture comes up in many orders. Real boards of seven by six also need a good order of the tubes and a memory of fixed size.',
      views: { bits: { type: 'grid', label: 'the number of each place', look: 'table' }, rack: VIEW },
      *steps({ tubes, height, need, played }) {
        const up = height + 1, known = new Map(), floor = Array.from({ length: tubes }, (_, c) => 1 << (c * up)), space = floor.map((f) => f * ((1 << height) - 1)), rack = fill(tubes, played)
        const seen = { again: 0 }, put = (all, c) => (all + floor[c]) & space[c], line = (mine) => [1, up, up - 1, up + 1].some((d) => { let run = mine; for (let i = 1; i < need; i++) run &= mine >> (d * i); return run > 0 })
        function value(me, you) {
          if (line(you)) return -1
          const key = me * 2 ** 20 + you
          if (known.has(key)) { seen.again++; return known.get(key) }
          let best = -2
          for (let c = 0; c < tubes && best < 1; c++) { const one = put(me | you, c); if (one) best = Math.max(best, 0 - value(you, me | one)) }
          known.set(key, best === -2 ? 0 : best)
          return known.get(key)
        }
        const places = (tone = {}) => ({ rows: Array.from({ length: up }, (_, y) => Array.from({ length: tubes }, (_, c) => c * up + height - y)), top: rack.map((_, c) => String(c)), tone: { gone: rack.map((_, c) => [0, c]), ...tone } })
        const mine = [], hers = []
        rack.forEach((t, c) => t.forEach((who, r) => (who === 'o' ? mine : hers).push([height - r, c])))
        const number = (list) => list.reduce((sum, [y, c]) => sum + 2 ** (c * up + height - y), 0)
        const me = number(mine), you = number(hers)
        yield { at: 'bits', say: `The places get the numbers of their bits. Those above the tubes, ${floor.map((_, c) => c * up + height).join(', ')}, are never used.`, vars: {}, bits: places() }
        yield { at: 'place', say: `Your marbles make the number ${me}, hers make ${you}.`, vars: { me, you }, bits: places({ good: mine, bad: hers }), rack: show(rack, height) }
        let answer = [-2, -1]
        for (let c = 0; c < tubes; c++) {
          const one = put(me | you, c)
          if (!one) continue
          const before = known.size, back = seen.again, won = line(me | one), v = 0 - value(you, me | one), better = v > answer[0]
          if (better) answer = [v, c]
          const bit = Math.log2(one), fresh = known.size - before, hits = seen.again - back
          yield { at: ['line', ...(hits ? ['known'] : []), 'try', ...(better ? ['better'] : [])], say: won ? `Tube ${c}: bit ${bit} closes a line at once. So it wins.` : `Tube ${c}: the new marble is bit ${bit}. ${count(fresh, 'new picture is', 'new pictures are')} worked out and ${hits} looked up, and ${fate(v)}.`, vars: { result: v }, bits: places({ now: [[height - (bit % up), c]] }), rack: show(drop(rack, c, 'o'), height, { now: [[c, rack[c].length]] }) }
        }
        yield { at: 'done', say: `${count(known.size, 'picture was', 'pictures were')} enough. The best tube is ${answer[1]}, and with it ${fate(answer[0])}. Return [${answer.join(', ')}].`, vars: {}, rack: show(drop(rack, answer[1], 'o'), height, { [answer[0] < 0 ? 'bad' : 'good']: [[answer[1], rack[answer[1]].length]] }) }
        return answer
      },
      code: {
        python: `
def best_drop(tubes, height, need, played):
    up = height + 1                                   # one unused bit above each tube
    floor = [1 << c * up for c in range(tubes)]       #@ bits
    space = [f * ((1 << height) - 1) for f in floor]
    known = {}

    def line(mine):
        for d in (1, up, up - 1, up + 1):
            run = mine
            for i in range(1, need):
                run &= mine >> d * i                  #@ line
            if run:
                return True
        return False

    def value(me, you):                               # for whoever has the turn
        if line(you):
            return -1
        if (me, you) in known:
            return known[me, you]                     #@ known
        best = -2
        for f, room in zip(floor, space):
            one = ((me | you) + f) & room             # 0 if the tube is full
            if one:
                best = max(best, -value(you, me | one))
                if best == 1:
                    break
        if best == -2:
            best = 0                                  # no room left, nobody has won
        known[me, you] = best
        return best

    me = you = 0
    for c in played:
        me, you = you, me | ((me | you) + floor[c]) & space[c]   #@ place
    answer = [-2, -1]
    for c in range(tubes):
        one = ((me | you) + floor[c]) & space[c]
        if one:
            result = -value(you, me | one)            #@ try
            if result > answer[0]:
                answer = [result, c]                  #@ better
    return answer                                     #@ done
`,
        js: `
function bestDrop(tubes, height, need, played) {
  const up = height + 1, known = new Map();           // one unused bit above each tube
  const floor = Array.from({ length: tubes }, (_, c) => 1 << (c * up));   //@ bits
  const space = floor.map((f) => f * ((1 << height) - 1));
  const drop = (all, c) => (all + floor[c]) & space[c];   // 0 if the tube is full
  function line(mine) {
    return [1, up, up - 1, up + 1].some((d) => {
      let run = mine;
      for (let i = 1; i < need; i++) run &= mine >> (d * i);   //@ line
      return run > 0;
    });
  }
  function value(me, you) {                           // for whoever has the turn
    if (line(you)) return -1;
    const key = me * 2 ** 20 + you;
    if (known.has(key)) return known.get(key);        //@ known
    let best = -2;
    for (let c = 0; c < tubes && best < 1; c++) {
      const one = drop(me | you, c);
      if (one) best = Math.max(best, 0 - value(you, me | one));
    }
    if (best === -2) best = 0;                        // no room left, nobody has won
    known.set(key, best);
    return best;
  }
  let me = 0, you = 0;
  for (const c of played) {
    [me, you] = [you, me | drop(me | you, c)];        //@ place
  }
  let answer = [-2, -1];
  for (let c = 0; c < tubes; c++) {
    const one = drop(me | you, c);
    if (!one) continue;
    const result = 0 - value(you, me | one);          //@ try
    if (result > answer[0]) answer = [result, c];     //@ better
  }
  return answer;                                      //@ done
}
`,
        java: `
import java.util.HashMap;
import java.util.Map;

class Solution {
  static int tubes, height, need, up;
  static Map<Long, Integer> known;

  static int drop(int all, int c) {                   // 0 if the tube is full
    int floor = 1 << (c * up);                        //@ bits
    return (all + floor) & (floor * ((1 << height) - 1));
  }
  static boolean line(int mine) {
    for (int d : new int[]{1, up, up - 1, up + 1}) {
      int run = mine;
      for (int i = 1; i < need; i++) run &= mine >> (d * i);   //@ line
      if (run != 0) return true;
    }
    return false;
  }
  static int value(int me, int you) {                 // for whoever has the turn
    if (line(you)) return -1;
    long key = ((long) me << 20) + you;
    Integer old = known.get(key);
    if (old != null) return old;                      //@ known
    int best = -2;
    for (int c = 0; c < tubes && best < 1; c++) {
      int one = drop(me | you, c);
      if (one != 0) best = Math.max(best, -value(you, me | one));
    }
    if (best == -2) best = 0;                         // no room left, nobody has won
    known.put(key, best);
    return best;
  }
  static int[] bestDrop(int tubes, int height, int need, int[] played) {
    Solution.tubes = tubes;
    Solution.height = height;
    Solution.need = need;
    up = height + 1;                                  // one unused bit above each tube
    known = new HashMap<>();
    int me = 0, you = 0;
    for (int c : played) {
      int next = me | drop(me | you, c);
      me = you;
      you = next;                                     //@ place
    }
    int[] answer = {-2, -1};
    for (int c = 0; c < tubes; c++) {
      int one = drop(me | you, c);
      if (one == 0) continue;
      int result = -value(you, me | one);             //@ try
      if (result > answer[0]) answer = new int[]{result, c};   //@ better
    }
    return answer;                                    //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <unordered_map>
#include <vector>
using namespace std;

struct Rack {
  int tubes, height, need, up;                        // up: one unused bit above each tube
  unordered_map<long long, int> known;

  int drop(int all, int c) {                          // 0 if the tube is full
    int floor = 1 << (c * up);                        //@ bits
    return (all + floor) & (floor * ((1 << height) - 1));
  }
  bool line(int mine) {
    for (int d : {1, up, up - 1, up + 1}) {
      int run = mine;
      for (int i = 1; i < need; i++) run &= mine >> (d * i);   //@ line
      if (run) return true;
    }
    return false;
  }
  int value(int me, int you) {                        // for whoever has the turn
    if (line(you)) return -1;
    long long key = ((long long)me << 20) + you;
    auto old = known.find(key);
    if (old != known.end()) return old->second;       //@ known
    int best = -2;
    for (int c = 0; c < tubes && best < 1; c++) {
      int one = drop(me | you, c);
      if (one) best = max(best, -value(you, me | one));
    }
    if (best == -2) best = 0;                         // no room left, nobody has won
    return known[key] = best;
  }
};

vector<int> bestDrop(int tubes, int height, int need, vector<int>& played) {
  Rack rack{tubes, height, need, height + 1, {}};
  int me = 0, you = 0;
  for (int c : played) {
    int next = me | rack.drop(me | you, c);
    me = you;
    you = next;                                       //@ place
  }
  vector<int> answer = {-2, -1};
  for (int c = 0; c < tubes; c++) {
    int one = rack.drop(me | you, c);
    if (!one) continue;
    int result = -rack.value(you, me | one);          //@ try
    if (result > answer[0]) answer = {result, c};     //@ better
  }
  return answer;                                      //@ done
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Leaves no gap between the tubes', js: `
function bestDrop(tubes, height, need, played) {
  const up = height, known = new Map();
  const floor = Array.from({ length: tubes }, (_, c) => 1 << (c * up));
  const space = floor.map((f) => f * ((1 << height) - 1));
  const drop = (all, c) => (all + floor[c]) & space[c];
  function line(mine) {
    return [1, up, up - 1, up + 1].some((d) => {
      let run = mine;
      for (let i = 1; i < need; i++) run &= mine >> (d * i);
      return run > 0;
    });
  }
  function value(me, you) {
    if (line(you)) return -1;
    const key = me * 2 ** 20 + you;
    if (known.has(key)) return known.get(key);
    let best = -2;
    for (let c = 0; c < tubes && best < 1; c++) {
      const one = drop(me | you, c);
      if (one) best = Math.max(best, 0 - value(you, me | one));
    }
    if (best === -2) best = 0;
    known.set(key, best);
    return best;
  }
  let me = 0, you = 0;
  for (const c of played) {
    [me, you] = [you, me | drop(me | you, c)];
  }
  let answer = [-2, -1];
  for (let c = 0; c < tubes; c++) {
    const one = drop(me | you, c);
    if (!one) continue;
    const result = 0 - value(you, me | one);
    if (result > answer[0]) answer = [result, c];
  }
  return answer;
}
` },
    { name: 'Forgets the slanting lines', js: `
function bestDrop(tubes, height, need, played) {
  const up = height + 1, known = new Map();
  const floor = Array.from({ length: tubes }, (_, c) => 1 << (c * up));
  const space = floor.map((f) => f * ((1 << height) - 1));
  const drop = (all, c) => (all + floor[c]) & space[c];
  function line(mine) {
    return [1, up].some((d) => {
      let run = mine;
      for (let i = 1; i < need; i++) run &= mine >> (d * i);
      return run > 0;
    });
  }
  function value(me, you) {
    if (line(you)) return -1;
    const key = me * 2 ** 20 + you;
    if (known.has(key)) return known.get(key);
    let best = -2;
    for (let c = 0; c < tubes && best < 1; c++) {
      const one = drop(me | you, c);
      if (one) best = Math.max(best, 0 - value(you, me | one));
    }
    if (best === -2) best = 0;
    known.set(key, best);
    return best;
  }
  let me = 0, you = 0;
  for (const c of played) {
    [me, you] = [you, me | drop(me | you, c)];
  }
  let answer = [-2, -1];
  for (let c = 0; c < tubes; c++) {
    const one = drop(me | you, c);
    if (!one) continue;
    const result = 0 - value(you, me | one);
    if (result > answer[0]) answer = [result, c];
  }
  return answer;
}
` },
    { name: 'Takes a full rack as lost', js: `
function bestDrop(tubes, height, need, played) {
  const up = height + 1, known = new Map();
  const floor = Array.from({ length: tubes }, (_, c) => 1 << (c * up));
  const space = floor.map((f) => f * ((1 << height) - 1));
  const drop = (all, c) => (all + floor[c]) & space[c];
  function line(mine) {
    return [1, up, up - 1, up + 1].some((d) => {
      let run = mine;
      for (let i = 1; i < need; i++) run &= mine >> (d * i);
      return run > 0;
    });
  }
  function value(me, you) {
    if (line(you)) return -1;
    const key = me * 2 ** 20 + you;
    if (known.has(key)) return known.get(key);
    let best = -1;
    for (let c = 0; c < tubes && best < 1; c++) {
      const one = drop(me | you, c);
      if (one) best = Math.max(best, 0 - value(you, me | one));
    }
    known.set(key, best);
    return best;
  }
  let me = 0, you = 0;
  for (const c of played) {
    [me, you] = [you, me | drop(me | you, c)];
  }
  let answer = [-2, -1];
  for (let c = 0; c < tubes; c++) {
    const one = drop(me | you, c);
    if (!one) continue;
    const result = 0 - value(you, me | one);
    if (result > answer[0]) answer = [result, c];
  }
  return answer;
}
` },
    { name: 'Keeps only which places are taken', js: `
function bestDrop(tubes, height, need, played) {
  const up = height + 1, known = new Map();
  const floor = Array.from({ length: tubes }, (_, c) => 1 << (c * up));
  const space = floor.map((f) => f * ((1 << height) - 1));
  const drop = (all, c) => (all + floor[c]) & space[c];
  function line(mine) {
    return [1, up, up - 1, up + 1].some((d) => {
      let run = mine;
      for (let i = 1; i < need; i++) run &= mine >> (d * i);
      return run > 0;
    });
  }
  function value(me, you) {
    if (line(you)) return -1;
    const key = me | you;
    if (known.has(key)) return known.get(key);
    let best = -2;
    for (let c = 0; c < tubes && best < 1; c++) {
      const one = drop(me | you, c);
      if (one) best = Math.max(best, 0 - value(you, me | one));
    }
    if (best === -2) best = 0;
    known.set(key, best);
    return best;
  }
  let me = 0, you = 0;
  for (const c of played) {
    [me, you] = [you, me | drop(me | you, c)];
  }
  let answer = [-2, -1];
  for (let c = 0; c < tubes; c++) {
    const one = drop(me | you, c);
    if (!one) continue;
    const result = 0 - value(you, me | one);
    if (result > answer[0]) answer = [result, c];
  }
  return answer;
}
` },
    { name: 'Takes the last of several best tubes', js: `
function bestDrop(tubes, height, need, played) {
  const up = height + 1, known = new Map();
  const floor = Array.from({ length: tubes }, (_, c) => 1 << (c * up));
  const space = floor.map((f) => f * ((1 << height) - 1));
  const drop = (all, c) => (all + floor[c]) & space[c];
  function line(mine) {
    return [1, up, up - 1, up + 1].some((d) => {
      let run = mine;
      for (let i = 1; i < need; i++) run &= mine >> (d * i);
      return run > 0;
    });
  }
  function value(me, you) {
    if (line(you)) return -1;
    const key = me * 2 ** 20 + you;
    if (known.has(key)) return known.get(key);
    let best = -2;
    for (let c = 0; c < tubes && best < 1; c++) {
      const one = drop(me | you, c);
      if (one) best = Math.max(best, 0 - value(you, me | one));
    }
    if (best === -2) best = 0;
    known.set(key, best);
    return best;
  }
  let me = 0, you = 0;
  for (const c of played) {
    [me, you] = [you, me | drop(me | you, c)];
  }
  let answer = [-2, -1];
  for (let c = 0; c < tubes; c++) {
    const one = drop(me | you, c);
    if (!one) continue;
    const result = 0 - value(you, me | one);
    if (result >= answer[0]) answer = [result, c];
  }
  return answer;
}
` },
    { name: 'Takes the first tube that does not lose', js: `
function bestDrop(tubes, height, need, played) {
  const up = height + 1, known = new Map();
  const floor = Array.from({ length: tubes }, (_, c) => 1 << (c * up));
  const space = floor.map((f) => f * ((1 << height) - 1));
  const drop = (all, c) => (all + floor[c]) & space[c];
  function line(mine) {
    return [1, up, up - 1, up + 1].some((d) => {
      let run = mine;
      for (let i = 1; i < need; i++) run &= mine >> (d * i);
      return run > 0;
    });
  }
  function value(me, you) {
    if (line(you)) return -1;
    const key = me * 2 ** 20 + you;
    if (known.has(key)) return known.get(key);
    let best = -2;
    for (let c = 0; c < tubes && best < 1; c++) {
      const one = drop(me | you, c);
      if (one) best = Math.max(best, 0 - value(you, me | one));
    }
    if (best === -2) best = 0;
    known.set(key, best);
    return best;
  }
  let me = 0, you = 0;
  for (const c of played) {
    [me, you] = [you, me | drop(me | you, c)];
  }
  let answer = [-2, -1];
  for (let c = 0; c < tubes; c++) {
    const one = drop(me | you, c);
    if (!one) continue;
    const result = 0 - value(you, me | one);
    if (result > answer[0]) answer = [result, c];
    if (result >= 0) break;
  }
  return answer;
}
` },
    { name: 'Looks only two marbles ahead', js: `
function bestDrop(tubes, height, need, played) {
  const up = height + 1;
  const floor = Array.from({ length: tubes }, (_, c) => 1 << (c * up));
  const space = floor.map((f) => f * ((1 << height) - 1));
  const drop = (all, c) => (all + floor[c]) & space[c];
  function line(mine) {
    return [1, up, up - 1, up + 1].some((d) => {
      let run = mine;
      for (let i = 1; i < need; i++) run &= mine >> (d * i);
      return run > 0;
    });
  }
  let me = 0, you = 0;
  for (const c of played) {
    [me, you] = [you, me | drop(me | you, c)];
  }
  const open = floor.map((_, c) => c).filter((c) => drop(me | you, c));
  for (const c of open) if (line(me | drop(me | you, c))) return [1, c];
  for (const c of open) if (line(you | drop(me | you, c))) return [0, c];
  return [0, open[0]];
}
` },
  ],
  mistakes: [
    { title: 'No gap between the tubes', text: 'If the places are numbered without a gap, the top of one tube and the bottom of the next are neighbours. A shift by 1 then sees a line upwards that goes round the corner. One unused bit for each tube prevents it in all directions.', wrong: 'Leaves no gap between the tubes', shows: { tubes: 5, height: 2, need: 3, played: [1, 4, 0, 3] } },
    { title: 'Half a key', text: 'Which places are taken is not enough. The same places can be filled in another order, and then your marble lies where hers was. The key needs both numbers.', wrong: 'Keeps only which places are taken', shows: { tubes: 4, height: 2, need: 3, played: [2, 2, 0] } },
    { title: 'A full rack is not a defeat', text: 'A loop over the tubes that starts with the worst result and finds no room returns that worst result. Say clearly what a full rack is worth: 0.', wrong: 'Takes a full rack as lost', shows: { tubes: 2, height: 2, need: 3, played: [0, 0] } },
    { title: 'Being content too early', text: 'You may stop at a tube that wins, as nothing is better. A tube that only does not lose is no reason to stop, because a later one may win.', wrong: 'Takes the first tube that does not lose', shows: { tubes: 4, height: 2, need: 3, played: [0, 0, 1, 3] } },
  ],
  questions: [
    { q: 'Could I save half of the pictures with a mirror?', a: 'Yes. A rack seen from behind has the same result. Work out the key for the picture and for its mirror image, and keep the result under the smaller one of the two. Only the tube for the first marble has to be looked for without the mirror.' },
    { q: 'Why is it enough to look at the other side for a line?', a: 'The one who has just dropped a marble is the only one who can have a new line. In `value` that is always `you`, because the two numbers change places with every turn.' },
    { q: 'Why does the addition find the free place?', a: 'The marbles in a tube are a row of ones without a hole, as they lie on top of each other. Adding 1 at the bottom turns all of them to 0 and sets the next bit. That is how a carry works in any sum.' },
    { q: 'How would it go for the board of the real game?', a: 'With seven tubes of six there are more than four thousand billion pictures. Programs manage it by trying the middle first, by asking only whether a result is above a bound, and by forgetting old pictures when the memory is full.' },
    { q: 'Would it help to win as soon as possible?', a: 'The task asks only for the result. If you also want the shortest way, return a number that is larger the more places are still free, such as the free places plus 1 for a win.' },
  ],
  related: ['best-move-in-noughts-and-crosses', 'leave-out-branches-that-cannot-matter', 'play-the-end-of-a-game-without-a-mistake'],
}
