const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const count = (k, one, many = `${one}s`) => `${k} ${k === 1 ? one : many}`
const WAYS = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]]
const against = (me) => (me === 'o' ? 'x' : 'o')
function turnedBy(b, r, c, me) {
  const got = []
  if (b[r][c] !== '.') return got
  for (const [dr, dc] of WAYS) {
    const line = []
    let y = r + dr, x = c + dc
    for (; b[y]?.[x] && b[y][x] !== '.' && b[y][x] !== me; y += dr, x += dc) line.push([y, x])
    if (b[y]?.[x] === me) got.push(...line)
  }
  return got
}
const put = (b, at, me) => b.map((row, r) => [...row].map((x, c) => (at.some(([y, z]) => y === r && z === c) ? me : x)).join(''))
// Every field where `me` may put a coaster: what turns, and the table afterwards
const placesOf = (b, me) => b.flatMap((row, r) => [...row].flatMap((_, c) => { const got = turnedBy(b, r, c, me); return got.length ? [{ at: [r, c], got, next: put(b, [[r, c], ...got], me) }] : [] }))
const number = (b, me) => b.join('').split(me).length - 1
const leadOf = (b, me) => number(b, me) - number(b, against(me))
// The plain search, with every table kept that was worked out once
function judge() {
  const known = new Map()
  function lead(b, me) {
    const key = me + b.join('/')
    if (!known.has(key)) { const all = placesOf(b, me); known.set(key, all.length ? Math.max(...all.map((p) => -lead(p.next, against(me)))) : placesOf(b, against(me)).length ? -lead(b, against(me)) : leadOf(b, me)) }
    return known.get(key)
  }
  // The rest of the game, each side with its first best place
  function rest(b, me) {
    const out = []
    for (;;) {
      const all = placesOf(b, me)
      if (!all.length) { if (!placesOf(b, against(me)).length) return { out, end: b }; out.push([me, null]) } else { const top = Math.max(...all.map((p) => -lead(p.next, against(me)))), p = all.find((x) => -lead(x.next, against(me)) === top); out.push([me, p.at]); b = p.next }
      me = against(me)
    }
  }
  return { lead, rest }
}
// The same search as in the code, with bounds, on texts instead of bits
function asker() {
  const known = new Map(), seen = { tables: 0 }
  function ask(b, me, x) {
    const key = me + b.join('/'), [low, high] = known.get(key) ?? [-36, 36]
    if (low > x) return low
    if (high <= x) return high
    seen.tables++
    const all = sorted(b, me)
    let top = -36
    if (all.length) { for (const p of all) { top = Math.max(top, -ask(p.next, against(me), -x - 1)); if (top > x) break } } else if (placesOf(b, against(me)).length) top = -ask(b, against(me), -x - 1)
    else { known.set(key, [leadOf(b, me), leadOf(b, me)]); return leadOf(b, me) }
    known.set(key, top > x ? [top, high] : [low, top])
    return top
  }
  const sorted = (b, me) => placesOf(b, me).map((p) => ({ ...p, replies: placesOf(p.next, against(me)).length })).sort((p, q) => p.replies - q.replies)
  return { ask, sorted, seen }
}
const ahead = (k) => (k > 0 ? `${k} ahead` : k < 0 ? `${-k} behind` : 'level')
const TABLE = { type: 'grid', label: 'the square, rows and columns from 0', look: 'table' }
const show = (b, tone = {}) => ({ rows: b.map((row) => [...row].map((x) => (x === '.' ? '' : x))), top: upTo(b[0].length).map(String), left: upTo(b.length).map(String), tone })
// Leaves only the first n free fields free, the others get a coaster in turn
function keep(board, n) { let free = 0; return board.map((row) => [...row].map((x) => (x === '.' && ++free > n ? 'ox'[free % 2] : x)).join('')) }
// By chance: `free` fields without a coaster on a square of h by w
const strewn = (r, h, w, free) => { const open = new Set(r.shuffle(upTo(h * w)).slice(0, free)); return upTo(h).map((y) => upTo(w).map((x) => (open.has(y * w + x) ? '.' : r.chance(0.5) ? 'o' : 'x')).join('')) }

export default {
  rank: 23047,
  title: 'Play the end of a game without a mistake',
  known: ['Othello', 'Alpha-beta pruning', 'Null-window search'],
  also: ['reversi endgame solver', 'transposition table', 'perfect endgame search', 'principal variation search', 'MTD(f)', 'zero window search'],
  level: 'very hard',
  sections: ['backtracking', 'bits'],
  parts: { games: 'minimax', bits: 'bitmasks' },
  tags: ['game theory', 'bitmask', 'memoization', 'recursion', 'backtracking'],
  topics: [],
  about: 'Coasters are enclosed and turned over until nobody can go on. Find the best place for the next one, and by how many you win in the end.',

  task: [
    'In a café you and your uncle fill a square of up to 6 by 6 fields with coasters. Yours show the printed side, `o`, his the blank one, `x`. Each text in `board` is a row, and `.` is a free field, of which there are at most 12.',
    'In a turn you put one of yours on a free field. In all eight directions, his coasters in an **unbroken line** up to another one of yours are turned over. If none turns, the field is not allowed. Only if no field is allowed you pass. The same holds for him. When neither can go on, the game is over.',
    'It is your turn, and both play as well as they can. Return `[row, column, lead]`: the best field, counted from 0, and how many coasters you are ahead at the end (below 0 if he is). Free fields count for nobody. Of several best fields take the first one, read row by row. If you have to pass, row and column are -1.',
  ],
  call: {
    name: 'bestPlace',
    takes: { board: { type: 'string[]', label: 'Rows of the square', letters: 'ox.', lettersSay: 'only o for yours, x for his and . for a free field', least: 1, upTo: 6, most: 6 } },
    gives: 'int[]',
    valid({ board }) {
      if (!board[0].length || board[0].length > 6 || board.some((row) => row.length !== board[0].length)) return 'All rows need the same length, from 1 to 6.'
      if (number(board, '.') > 12) return 'At most 12 fields may be free.'
    },
  },
  examples: [
    { in: { board: ['xooo', '.xxo', '.xxo', 'xx.o'] }, out: [3, 2, 6], why: 'On 3,2 you turn two coasters, and your uncle has to pass. Then you take 1,0 and he takes 2,0. You have 11 and he has 5. The field 2,0 would turn three at once, but you would end 4 behind.' },
    { in: { board: ['.xo', 'x.o', 'ox.'] }, out: [0, 0, 8], why: 'On 0,0 and on 2,2 you turn all that is his, so he passes. The field in the middle stays free and counts for nobody. Both lead to 8, and 0,0 comes first.' },
    { in: { board: ['.ox', 'oox', 'xx.'] }, out: [-1, -1, -9], why: 'You have no line to close, so you pass. He takes 0,0, you pass again, and he takes 2,2. Everything is his.' },
  ],
  limits: [
    { is: 'Up to 6 rows and 6 columns', so: 'With an empty column between the rows a whole side fits into 41 bits, and one shift moves all coasters at once.' },
    { is: 'At most 12 free fields', so: 'The game can go on in up to 40 million ways from there. With good questions some ten thousand tables are enough.', met: ({ board }) => number(board, '.') === 12 },
  ],
  hints: [
    'The lead is the same for both of you, only with the other sign. So one function is enough: the lead of the one who has the turn is the largest of −(lead of the other one) after each field.',
    'You rarely need the exact lead. Ask “is it more than x?”. As soon as one field gives more than x, the others need not be looked at. What does the answer tell you about the exact number?',
    'The sooner a good field is tried, the sooner you can stop. Begin with the fields after which the other one has the fewest replies. And what you keep for a table has to say whether it is a lower or an upper bound.',
  ],
  asks: {
    views: { board: TABLE },
    *steps({ board }) {
      const [a, b, c] = [placesOf(board, 'o').find((p) => p.at.join() === '3,2')].flatMap((p) => { const q = placesOf(p.next, 'o').find((x) => x.at.join() === '1,0'); return [p, q, placesOf(q.next, 'x').find((x) => x.at.join() === '2,0')] })
      yield { say: 'Yours are o, and it is your turn. Three fields are free.', board: show(board) }
      yield { say: 'On 3,2 you close a line upwards: the two x between your new coaster and the o on 0,2.', board: show(put(board, [[3, 2]], 'o'), { now: [[3, 2]], pair: a.got, good: [[0, 2]] }) }
      yield { say: 'To the left nothing turns. Behind 3,1 and 3,0 the square ends, and no o closes that line.', board: show(a.next, { now: [[3, 2]], bad: [[3, 1], [3, 0]] }) }
      yield { say: 'Your uncle cannot close a line from 1,0 nor from 2,0. He has to pass, and you go on.', board: show(a.next, { bad: [[1, 0], [2, 0]] }) }
      yield { say: 'On 1,0 you close two lines at once, one to the right and one slanting down to 3,2.', board: show(b.next, { now: [b.at], pair: b.got }) }
      yield { say: 'The last field is his, and it turns one coaster. 11 to 5: you are 6 ahead. So return [3, 2, 6].', board: show(c.next, { now: [c.at], pair: c.got, good: [[3, 2]] }) }
    },
  },
  hidden: [
    { name: 'One coaster', in: { board: ['o'] }, breaks: 'Taking for granted that somebody can go on. The game is over already, and you are 1 ahead.' },
    { name: 'Nothing but free fields', in: { board: ['...', '...'] }, breaks: 'Putting a coaster where nothing turns. Without a line to close no field is allowed, and it ends level.', catches: ['Puts a coaster anywhere'] },
    { name: 'Fields that stay free', in: { board: ['.xo.', 'o..x'] }, breaks: 'Giving the free fields to the winner. Three stay free here, and they count for nobody.', catches: ['Gives the free fields to the winner'] },
    { name: 'Only a slanting line', in: { board: ['o..', '.x.', '.x.'] }, breaks: 'Looking only along rows and columns. From 2,2 the line goes up to the left.', catches: ['Forgets the slanting lines'] },
    { name: 'You pass, he goes on', in: { board: ['xxo.', '.oxx'] }, breaks: 'Ending the game when you cannot go on. Your uncle still can, twice, and then everything is his.', catches: ['Ends the game when somebody has to pass'] },
    { name: 'He passes twice', in: { board: ['oxx.', 'xx.o', '.oxo'] }, breaks: 'Ending the game when he cannot go on. From 2,0 you get all three free fields, because he has to pass each time.', catches: ['Ends the game when somebody has to pass'] },
    { name: 'Three at once, or two', in: { board: ['xo.o', '.xxo', 'oxo.'] }, breaks: 'Taking the field that turns most. Two of them turn two here, and the one that turns a single coaster is the best.', catches: ['Takes the field that turns most'] },
    { name: 'Two fields that are equally good', in: { board: ['xoo', '.xo', '...'] }, breaks: 'Letting a later field with the same lead replace the first one. 2,0 and 2,1 both end 4 ahead, and 2,0 is read first.', catches: ['Takes the last of several best fields'] },
    { name: 'The first field is the worst', in: { board: ['x..', '.xo', 'oo.'] }, breaks: 'Stopping at the first field that is allowed. From 0,1 you end 4 behind, from 0,2 and from 1,0 you end 4 ahead.', catches: ['Takes the last of several best fields'] },
    { name: 'The end of a row', in: { board: ['xo.ox', '.oxo.'] }, breaks: 'Walking on from the end of a row to the beginning of the next. Seen like that you could go on, but in truth you have to pass.', catches: ['Goes on over the edge'] },
    { name: 'Twelve free, at random', size: 12, make: (r, n) => ({ board: strewn(r, 6, 6, Math.min(12, n)) }), breaks: 'Putting a coaster without a look at all eight directions. With many free fields every one of them comes up.', near: ['play-to-the-end'] },
    { name: 'Twelve free, always many replies', size: 12, make: (r, n) => ({ board: keep(['.oxoo.', '.ox.xo', 'x..ooo', '.ox.x.', 'oox.xx', '.xoo.o'], n) }), want: () => [0, 5, 18], breaks: 'Playing every order of the free fields to the end. There are more than 40 million of them here.', catches: ['play-to-the-end'] },
    { name: 'Twelve free, a whole row open', size: 12, make: (r, n) => ({ board: keep(['oxxxo.', '.oxxxo', 'x.oox.', 'oxoxxx', '.oo.xo', '......'], n) }), want: () => [0, 5, -6], breaks: 'Playing every order of the free fields to the end. You are behind however you play, and the search has to show that for each field.', catches: ['play-to-the-end'] },
    { name: 'Twelve free, close to the end', size: 12, make: (r, n) => ({ board: keep(['..oo.o', 'xoxox.', '.xxooo', '.o..x.', 'x.xoox', 'ox.x.o'], n) }), want: () => [2, 0, 10], breaks: 'A poor order of the fields. Ten places are allowed at the start, and the best one is not the first. Each wrong beginning costs a search of its own.', near: ['play-to-the-end'] },
  ],
  random: (r, n) => {
    if (n) return { board: strewn(r, 6, 6, Math.min(12, n)) }
    const h = r.int(1, 4), w = r.int(2, 4)
    return { board: strewn(r, h, w, Math.min(h * w - 1, r.int(1, 5))) }
  },
  worst: (n) => ({ board: keep(['.oxoo.', '.ox.xo', 'x..ooo', '.ox.x.', 'oox.xx', '.xoo.o'], Math.min(12, n)) }),

  approaches: [
    {
      id: 'play-to-the-end',
      name: 'Play every field to the end',
      time: 'O(n! · c)', space: 'O(n)', growth: false,
      cost: 'n is the number of free fields, c that of all fields. Every turn fills one field, so there are at most 1 · 2 · … · n orders. Most are not allowed, but with 12 free fields some 40 million tables are left.',
      idea: [
        'Put a coaster on each allowed field in turn, turn over what it encloses, and let the same function answer for the other one. Afterwards take everything back.',
        'What is good for one is bad for the other by just as much. So the lead after a field is **minus** the lead that the other one can get from there. Keep the largest, and only a larger one replaces it, so the first field wins a tie.',
        'If no field is allowed, the other one goes on with the same table. If he could not go on either just before, the game is over, and the coasters are counted.',
      ],
      right: 'Each coaster fills a field, so every game ends. At the end the lead is counted. One turn before that, the best field is the one with the largest lead, and the same holds one turn earlier, and so on up to the start. All allowed fields are tried, so none can be better.',
      use: 'For up to 9 or 10 free fields, and to check a quicker search.',
      views: { board: TABLE },
      *steps({ board }) {
        const { lead, rest } = judge(), all = placesOf(board, 'o')
        yield { at: [], say: all.length ? `${count(number(board, '.'), 'field is', 'fields are')} free, and ${count(all.length, 'of them is', 'of them are')} allowed. Play each one to the end.` : 'No free field closes a line for you.', vars: {}, board: show(board, { pair: all.map((p) => p.at) }) }
        if (!all.length) {
          const more = placesOf(board, 'x').length > 0, { end } = rest(board, 'o'), v = lead(board, 'o')
          yield { at: more ? 'pass' : ['pass', 'count'], say: more ? `So you pass, and your uncle goes on. At the end you are ${ahead(v)}. Return [-1, -1, ${v}].` : `Your uncle has no place either. The game is over, and you are ${ahead(v)}. Return [-1, -1, ${v}].`, vars: { lead: v }, board: show(end) }
          return [-1, -1, v]
        }
        let best = null
        for (const p of all) {
          const v = -lead(p.next, 'x'), { out, end } = rest(p.next, 'x'), better = !best || v > best[2]
          yield { at: 'place', say: `Put one on ${p.at.join()}. It turns ${count(p.got.length, 'coaster')}.`, vars: { best: best ? best[2] : 'none' }, board: show(p.next, { now: [p.at], pair: p.got }) }
          if (better) best = [...p.at, v]
          const then = out.slice(0, 4).map(([me, at]) => `${me === 'o' ? 'you' : 'he'} ${at ? at.join() : me === 'o' ? 'pass' : 'passes'}`).join(', ')
          yield { at: better ? ['deeper', 'better'] : 'deeper', say: `${then ? `Best play from there: ${then}${out.length > 4 ? ' and so on' : ''}. ` : 'Nobody can go on. '}You end ${ahead(v)}${better ? '' : ', and that is not better'}.`, vars: { lead: v, best: best[2] }, board: show(end, { [better ? 'good' : 'bad']: [p.at] }) }
        }
        yield { at: 'done', say: `The best field is ${best.slice(0, 2).join()}, with you ${ahead(best[2])} at the end. Return [${best.join(', ')}].`, vars: { best: best[2] }, board: show(board, { good: [best.slice(0, 2)] }) }
        return best
      },
      code: {
        python: `
def best_place(board):
    b = [list(row) for row in board]
    h, w = len(b), len(b[0])

    ways = [(dr, dc) for dr in (-1, 0, 1) for dc in (-1, 0, 1)]

    def turned(r, c, me):
        got = []
        for dr, dc in ways:
            line, y, x = [], r + dr, c + dc
            while 0 <= y < h and 0 <= x < w and b[y][x] not in (".", me):
                line.append((y, x))
                y, x = y + dr, x + dc
            if 0 <= y < h and 0 <= x < w and b[y][x] == me:
                got += line
        return got

    def play(me, you, passed):
        best = None
        for r in range(h):
            for c in range(w):
                got = turned(r, c, me) if b[r][c] == "." else []
                if not got:
                    continue
                b[r][c] = me                         #@ place
                for y, x in got:
                    b[y][x] = me
                lead = -play(you, me, False)[2]      #@ deeper
                if best is None or lead > best[2]:
                    best = [r, c, lead]              #@ better
                b[r][c] = "."
                for y, x in got:
                    b[y][x] = you
        if best:
            return best                              #@ done
        if not passed:
            return [-1, -1, -play(you, me, True)[2]]   #@ pass
        return [-1, -1, sum(row.count(me) - row.count(you) for row in b)]   #@ count

    return play("o", "x", False)
`,
        js: `
function bestPlace(board) {
  const b = board.map((row) => [...row]), h = b.length, w = b[0].length;

  function turned(r, c, me) {
    const got = [];
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        const line = [];
        let y = r + dr, x = c + dc;
        while (b[y]?.[x] && b[y][x] !== '.' && b[y][x] !== me) {
          line.push([y, x]);
          y += dr;
          x += dc;
        }
        if (b[y]?.[x] === me) got.push(...line);
      }
    }
    return got;
  }

  function play(me, you, passed) {
    let best = null;
    for (let r = 0; r < h; r++) {
      for (let c = 0; c < w; c++) {
        const got = b[r][c] === '.' ? turned(r, c, me) : [];
        if (!got.length) continue;
        b[r][c] = me;                                //@ place
        for (const [y, x] of got) b[y][x] = me;
        const lead = -play(you, me, false)[2];       //@ deeper
        if (!best || lead > best[2]) {
          best = [r, c, lead];                       //@ better
        }
        b[r][c] = '.';
        for (const [y, x] of got) b[y][x] = you;
      }
    }
    if (best) return best;                           //@ done
    if (!passed) return [-1, -1, -play(you, me, true)[2]];   //@ pass
    const all = b.flat(), count = (who) => all.filter((x) => x === who).length;
    return [-1, -1, count(me) - count(you)];         //@ count
  }

  const [r, c, lead] = play('o', 'x', false);
  return [r, c, lead || 0];
}
`,
        java: `
import java.util.ArrayList;
import java.util.List;

class Solution {
  static char[][] b;
  static int h, w;

  static boolean on(int y, int x) {
    return y >= 0 && y < h && x >= 0 && x < w;
  }

  static List<int[]> turned(int r, int c, char me) {
    List<int[]> got = new ArrayList<>();
    for (int dr = -1; dr <= 1; dr++) {
      for (int dc = -1; dc <= 1; dc++) {
        int y = r + dr, x = c + dc, n = 0;
        while (on(y, x) && b[y][x] != '.' && b[y][x] != me) {
          y += dr;
          x += dc;
          n++;
        }
        if (!on(y, x) || b[y][x] != me) continue;
        for (int i = 1; i <= n; i++) got.add(new int[] {r + i * dr, c + i * dc});
      }
    }
    return got;
  }

  static int[] play(char me, char you, boolean passed) {
    int[] best = null;
    for (int r = 0; r < h; r++) {
      for (int c = 0; c < w; c++) {
        if (b[r][c] != '.') continue;
        List<int[]> got = turned(r, c, me);
        if (got.isEmpty()) continue;
        b[r][c] = me;                                //@ place
        for (int[] at : got) b[at[0]][at[1]] = me;
        int lead = -play(you, me, false)[2];         //@ deeper
        if (best == null || lead > best[2]) {
          best = new int[] {r, c, lead};             //@ better
        }
        b[r][c] = '.';
        for (int[] at : got) b[at[0]][at[1]] = you;
      }
    }
    if (best != null) return best;                   //@ done
    if (!passed) return new int[] {-1, -1, -play(you, me, true)[2]};   //@ pass
    int lead = 0;
    for (char[] row : b) {
      for (char x : row) lead += x == me ? 1 : x == you ? -1 : 0;
    }
    return new int[] {-1, -1, lead};                 //@ count
  }

  static int[] bestPlace(String[] board) {
    h = board.length;
    w = board[0].length();
    b = new char[h][];
    for (int r = 0; r < h; r++) b[r] = board[r].toCharArray();
    return play('o', 'x', false);
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

struct Table {
  vector<string> b;
  int h, w;

  bool on(int y, int x) { return y >= 0 && y < h && x >= 0 && x < w; }

  vector<pair<int, int>> turned(int r, int c, char me) {
    vector<pair<int, int>> got;
    for (int dr = -1; dr <= 1; dr++) {
      for (int dc = -1; dc <= 1; dc++) {
        int y = r + dr, x = c + dc, n = 0;
        while (on(y, x) && b[y][x] != '.' && b[y][x] != me) {
          y += dr;
          x += dc;
          n++;
        }
        if (!on(y, x) || b[y][x] != me) continue;
        for (int i = 1; i <= n; i++) got.push_back({r + i * dr, c + i * dc});
      }
    }
    return got;
  }

  vector<int> play(char me, char you, bool passed) {
    vector<int> best;
    for (int r = 0; r < h; r++) {
      for (int c = 0; c < w; c++) {
        if (b[r][c] != '.') continue;
        const auto got = turned(r, c, me);
        if (got.empty()) continue;
        b[r][c] = me;                                //@ place
        for (auto [y, x] : got) b[y][x] = me;
        const int lead = -play(you, me, false)[2];   //@ deeper
        if (best.empty() || lead > best[2]) {
          best = {r, c, lead};                       //@ better
        }
        b[r][c] = '.';
        for (auto [y, x] : got) b[y][x] = you;
      }
    }
    if (!best.empty()) return best;                  //@ done
    if (!passed) return {-1, -1, -play(you, me, true)[2]};   //@ pass
    int lead = 0;
    for (const string& row : b) {
      for (char x : row) lead += x == me ? 1 : x == you ? -1 : 0;
    }
    return {-1, -1, lead};                           //@ count
  }
};

vector<int> bestPlace(const vector<string>& board) {
  Table table{board, (int)board.size(), (int)board[0].size()};
  return table.play('o', 'x', false);
}
`,
      },
    },
    {
      id: 'more-than-x',
      name: 'Ask only whether it is more than x',
      time: 'O(n!)', space: 'O(number of tables kept)', growth: false,
      cost: 'The bound stays the same, but in truth very little of it is left: with a good order, one field is enough at every second turn, and tables that were seen are not searched again. 12 free fields need 1,000 to 60,000 tables.',
      idea: [
        'Ask for a table: is the lead **more than x**? One field that gives more settles it, and the rest is skipped. The answer is a number that is a bound. If it is above x, the lead is at least that much, otherwise at most. The other one is asked the same about −x − 1.',
        'Ask about the start again and again. After each answer one of the two bounds `low` and `high` moves, and the next x lies right at it. When they meet, the lead is found. Then the first field that reaches it is the answer.',
        'Two things make that quick. Try those fields first after which the other one has the **fewest replies**, as they end most searches. And keep for every table both bounds, since the same table comes up by many ways and with another x.',
      ],
      right: [
        'A field with more than x proves that the lead is at least that number. If none has more, each of them was shown to be at most some number, and the largest of these is an upper bound. So what is kept as `low` and `high` is always true, whatever the order of the fields was.',
        'Each question moves `low` above x or `high` down to x or below, so the gap becomes smaller every time, and it ends with both equal. The order and the kept bounds change only how much is looked at, never the answer.',
      ],
      use: 'For the exact end of games like chess, draughts or this one. With a clock, the same questions are asked to a fixed depth with an estimate at the end.',
      views: { board: TABLE, lead: { type: 'line', label: 'between low and high lies your lead' } },
      *steps({ board }) {
        const { ask, sorted, seen } = asker(), all = sorted(board, 'o'), size = board.length * board[0].length
        let low = -36, high = 36, x = 0
        const range = (tone = {}) => ({ from: -size, to: size, span: { lead: [Math.max(-size, low), Math.min(size, high)] }, at: { x: Math.max(-size, x) }, tone })
        yield { at: [], say: all.length ? `Order the fields by the replies they leave: ${all.slice(0, 6).map((p) => `${p.at.join()} leaves ${p.replies}`).join(', ')}.` : 'You have to pass, so the questions go to your uncle at once.', vars: { low, high, x }, board: show(board, { pair: all.map((p) => p.at) }), lead: range() }
        while (low < high) {
          const tried = []
          if (!all.length && !placesOf(board, 'x').length) {
            low = high = leadOf(board, 'o')
            yield { at: ['ask', 'count'], say: `Nobody can go on, so counting is enough. You are ${ahead(low)}.`, vars: { low, high, x }, board: show(board), lead: range() }
            break
          }
          let top = -36
          if (!all.length) { top = -ask(board, 'x', -x - 1); tried.push(null) }
          for (const p of all) { const v = -ask(p.next, 'x', -x - 1); tried.push([p, v]); top = Math.max(top, v); if (top > x) break }
          const asked = x, yes = top > x, cut = all.length - tried.length
          if (yes) { low = top; x = low } else { high = top; x = high - 1 }
          const hit = tried.at(-1)?.[0]
          yield { at: ['ask', ...(all.length ? ['sort', 'try', ...(yes ? ['stop'] : [])] : ['pass']), 'keep', 'next'], say: `More than ${asked}? ${yes ? `Yes, ${hit ? `${hit.at.join()} gives` : 'you get'} at least ${top}.${cut > 0 ? ` ${count(cut, 'other field is', 'other fields are')} not looked at.` : ''}` : `No, ${hit ? (all.length > 1 ? 'no field gives' : `${hit.at.join()} does not give`) : 'you cannot get'} more than ${top}.`}`, vars: { low, high, x }, board: show(board, yes ? { good: hit ? [hit.at] : [], gone: all.slice(tried.length).map((p) => p.at) } : { bad: all.map((p) => p.at) }), lead: range() }
        }
        const first = placesOf(board, 'o').find((p) => -ask(p.next, 'x', -low) >= low)
        yield { at: first ? 'done' : 'none', say: `low and high have met: you end ${ahead(low)}. ${seen.tables} tables were searched. Return [${first ? first.at.join(', ') : '-1, -1'}, ${low}].`, vars: { low, high }, board: show(board, { good: first ? [first.at] : [] }), lead: { ...range({ good: [low] }), points: [low], at: {} } }
        return [...(first ? first.at : [-1, -1]), low || 0]
      },
      code: {
        python: `
def best_place(board):
    step = len(board[0]) + 1                         # one empty column between the rows
    ways = (1, step, step - 1, step + 1)

    def bits(letter):
        return sum(1 << r * step + c for r, row in enumerate(board)
                   for c, x in enumerate(row) if x == letter)

    mine, other = bits("o"), bits("x")
    fields = mine | other | bits(".")
    known = {}

    def size(bits):
        return bin(bits).count("1")

    def places(me, you):
        free, out = fields & ~(me | you), 0
        for d in ways:
            run = you & me << d
            while run:
                run <<= d
                out |= run & free
                run &= you
            run = you & me >> d
            while run:
                run >>= d
                out |= run & free
                run &= you
        return out

    def after(me, you):                              # both sides after each place
        can, out = places(me, you), []
        while can:
            bit, turn = can & -can, 0
            can ^= bit
            for d in ways:
                run, x = 0, bit << d
                while x & you:
                    run |= x
                    x <<= d
                if x & me:
                    turn |= run
                run, x = 0, bit >> d
                while x & you:
                    run |= x
                    x >>= d
                if x & me:
                    turn |= run
            out.append((you ^ turn, me | bit | turn))
        return out

    def ask(me, you, x):
        low, high = known.get((me, you), (-36, 36))
        if low > x:
            return low
        if high <= x:
            return high
        moves, top = after(me, you), -36
        if moves:
            moves.sort(key=lambda move: size(places(*move)))   #@ sort
            for y, m in moves:
                top = max(top, -ask(y, m, -x - 1))   #@ try
                if top > x:
                    break                            #@ stop
        elif places(you, me):
            top = -ask(you, me, -x - 1)              #@ pass
        else:
            top = size(me) - size(you)               #@ count
        known[me, you] = (top, high) if top > x else (low, top)   #@ keep
        return top

    low, high, x = -36, 36, 0
    while low < high:
        lead = ask(mine, other, x)                   #@ ask
        if lead > x:
            low = x = lead
        else:
            high, x = lead, lead - 1                 #@ next
    can = places(mine, other)
    for y, m in after(mine, other):
        if -ask(y, m, -low) >= low:
            r, c = divmod(size((can & -can) - 1), step)
            return [r, c, low]                       #@ done
        can &= can - 1
    return [-1, -1, low]                             #@ none
`,
        js: `
function bestPlace(board) {
  const step = board[0].length + 1;   // one empty column between the rows
  const ways = [1, step, step - 1, step + 1].flatMap((d) => [BigInt(d), BigInt(-d)]);
  const bits = (letter) => {
    let out = 0n;
    board.forEach((row, r) => [...row].forEach((x, c) => {
      if (x === letter) out |= 1n << BigInt(r * step + c);
    }));
    return out;
  };
  const size = (set) => {
    let n = 0;
    for (; set; set &= set - 1n) n++;
    return n;
  };
  const mine = bits('o'), other = bits('x'), fields = mine | other | bits('.');
  const known = new Map();

  function places(me, you) {
    const free = fields & ~(me | you);
    let out = 0n;
    for (const d of ways) {
      for (let run = you & me << d; run; run &= you) {
        run <<= d;   // BigInt: a shift by less than 0 goes to the right
        out |= run & free;
      }
    }
    return out;
  }

  function after(me, you) {   // both sides after each place, the other one first
    const out = [];
    for (let can = places(me, you); can; can &= can - 1n) {
      const bit = can & -can;
      let turn = 0n;
      for (const d of ways) {
        let run = 0n, x = bit << d;
        for (; x & you; x <<= d) run |= x;
        if (x & me) turn |= run;
      }
      out.push([you ^ turn, me | bit | turn]);
    }
    return out;
  }

  function ask(me, you, x) {
    const key = me << 48n | you, [low, high] = known.get(key) ?? [-36, 36];
    if (low > x) return low;
    if (high <= x) return high;
    const moves = after(me, you);
    let top = -36;
    if (moves.length) {
      const order = moves.map((move) => [size(places(...move)), move]);
      order.sort((a, b) => a[0] - b[0]);   //@ sort
      for (const [, [y, m]] of order) {
        top = Math.max(top, -ask(y, m, -x - 1));   //@ try
        if (top > x) break;   //@ stop
      }
    } else if (places(you, me)) {
      top = -ask(you, me, -x - 1);   //@ pass
    } else {
      top = size(me) - size(you);   //@ count
    }
    known.set(key, top > x ? [top, high] : [low, top]);   //@ keep
    return top;
  }

  let low = -36, high = 36, x = 0;
  while (low < high) {
    const lead = ask(mine, other, x);   //@ ask
    if (lead > x) low = lead;
    else high = lead;
    x = lead > x ? low : high - 1;   //@ next
  }
  const first = after(mine, other).findIndex(([y, m]) => -ask(y, m, -low) >= low);
  if (first < 0) return [-1, -1, low];   //@ none
  let can = places(mine, other);
  for (let i = 0; i < first; i++) can &= can - 1n;
  const at = (can & -can).toString(2).length - 1;
  return [Math.floor(at / step), at % step, low];   //@ done
}
`,
        java: `
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

class Solution {
  static int[] ways;
  static long fields;
  static Map<List<Long>, int[]> known;

  static long shift(long set, int d) {
    return d > 0 ? set << d : set >> -d;
  }

  static long places(long me, long you) {
    long free = fields & ~(me | you), out = 0;
    for (int d : ways) {
      for (long run = you & shift(me, d); run != 0; run &= you) {
        run = shift(run, d);
        out |= run & free;
      }
    }
    return out;
  }

  static List<long[]> after(long me, long you) {   // both sides after each place
    List<long[]> out = new ArrayList<>();
    for (long can = places(me, you); can != 0; can &= can - 1) {
      long bit = can & -can, turn = 0;
      for (int d : ways) {
        long run = 0, x = shift(bit, d);
        for (; (x & you) != 0; x = shift(x, d)) run |= x;
        if ((x & me) != 0) turn |= run;
      }
      out.add(new long[] {you ^ turn, me | bit | turn});
    }
    return out;
  }

  static int ask(long me, long you, int x) {
    List<Long> key = List.of(me, you);
    int[] range = known.getOrDefault(key, new int[] {-36, 36});
    if (range[0] > x) return range[0];
    if (range[1] <= x) return range[1];
    List<long[]> moves = after(me, you);
    int top = -36;
    if (!moves.isEmpty()) {
      moves.sort(Comparator.comparingInt(s -> Long.bitCount(places(s[0], s[1]))));   //@ sort
      for (long[] move : moves) {
        top = Math.max(top, -ask(move[0], move[1], -x - 1));   //@ try
        if (top > x) break;                          //@ stop
      }
    } else if (places(you, me) != 0) {
      top = -ask(you, me, -x - 1);                   //@ pass
    } else {
      top = Long.bitCount(me) - Long.bitCount(you);   //@ count
    }
    known.put(key, top > x ? new int[] {top, range[1]} : new int[] {range[0], top});   //@ keep
    return top;
  }

  static int[] bestPlace(String[] board) {
    int step = board[0].length() + 1;   // one empty column between the rows
    ways = new int[] {1, step, step - 1, step + 1, -1, -step, 1 - step, -step - 1};
    long[] sets = new long[3];
    for (int i = 0; i < board.length * step; i++) {
      if (i % step == step - 1) continue;
      sets["ox.".indexOf(board[i / step].charAt(i % step))] |= 1L << i;
    }
    fields = sets[0] | sets[1] | sets[2];
    known = new HashMap<>();
    int low = -36, high = 36, x = 0;
    while (low < high) {
      int lead = ask(sets[0], sets[1], x);                //@ ask
      if (lead > x) low = lead;
      else high = lead;
      x = lead > x ? low : high - 1;                 //@ next
    }
    long can = places(sets[0], sets[1]);
    for (long[] move : after(sets[0], sets[1])) {
      if (-ask(move[0], move[1], -low) >= low) {
        int at = Long.numberOfTrailingZeros(can);
        return new int[] {at / step, at % step, low};   //@ done
      }
      can &= can - 1;
    }
    return new int[] {-1, -1, low};                  //@ none
  }
}
`,
        cpp: `
#include <algorithm>
#include <bitset>
#include <map>
#include <string>
#include <vector>
using namespace std;

typedef unsigned long long Set;
typedef pair<Set, Set> Sides;
static int sizeOf(Set set) { return bitset<64>(set).count(); }
static Set shift(Set set, int d) { return d > 0 ? set << d : set >> -d; }
struct Endgame {
  vector<int> ways;
  Set fields;
  map<Sides, pair<int, int>> known;

  Set places(Set me, Set you) {
    Set free = fields & ~(me | you), out = 0;
    for (int d : ways) {
      for (Set run = you & shift(me, d); run; run &= you) {
        run = shift(run, d);
        out |= run & free;
      }
    }
    return out;
  }

  vector<Sides> after(Set me, Set you) {   // both sides after each place
    vector<Sides> out;
    for (Set can = places(me, you); can; can &= can - 1) {
      Set bit = can & -can, turn = 0;
      for (int d : ways) {
        Set run = 0, x = shift(bit, d);
        for (; x & you; x = shift(x, d)) run |= x;
        if (x & me) turn |= run;
      }
      out.push_back({you ^ turn, me | bit | turn});
    }
    return out;
  }

  int ask(Set me, Set you, int x) {
    const auto mark = known.find({me, you});
    const auto [low, high] = mark == known.end() ? make_pair(-36, 36) : mark->second;
    if (low > x || high <= x) return low > x ? low : high;
    const vector<Sides> moves = after(me, you);
    int top = -36;
    if (!moves.empty()) {
      vector<pair<int, Sides>> order;
      for (const Sides& s : moves) order.push_back({sizeOf(places(s.first, s.second)), s});
      sort(order.begin(), order.end());              //@ sort
      for (const auto& move : order) {
        top = max(top, -ask(move.second.first, move.second.second, -x - 1));   //@ try
        if (top > x) break;                          //@ stop
      }
    } else if (places(you, me)) {
      top = -ask(you, me, -x - 1);                   //@ pass
    } else {
      top = sizeOf(me) - sizeOf(you);                //@ count
    }
    known[{me, you}] = top > x ? make_pair(top, high) : make_pair(low, top);   //@ keep
    return top;
  }
};

vector<int> bestPlace(const vector<string>& board) {
  const int step = board[0].size() + 1;   // one empty column between the rows
  Set sets[3] = {};
  for (int i = 0; i < (int)board.size() * step; i++) {
    if (i % step == step - 1) continue;
    sets[string("ox.").find(board[i / step][i % step])] |= 1ULL << i;
  }
  Endgame game{{1, step, step - 1, step + 1, -1, -step, 1 - step, -step - 1}, 0, {}};
  game.fields = sets[0] | sets[1] | sets[2];
  int low = -36, high = 36, x = 0;
  while (low < high) {
    const int lead = game.ask(sets[0], sets[1], x);       //@ ask
    (lead > x ? low : high) = lead;
    x = lead > x ? low : high - 1;                   //@ next
  }
  Set can = game.places(sets[0], sets[1]);
  for (const Sides& move : game.after(sets[0], sets[1])) {
    if (-game.ask(move.first, move.second, -low) >= low) {
      const int at = sizeOf((can & -can) - 1);
      return {at / step, at % step, low};            //@ done
    }
    can &= can - 1;
  }
  return {-1, -1, low};                              //@ none
}
`,
      },
    },
  ],
  // The plain search with one mistake each. The last one cuts off branches and forgets that what it keeps is only a bound
  wrong: [
    ['Takes the field that turns most', { pick: 'got.length', rest: 'true' }],
    ['Ends the game when somebody has to pass', { pass: 'false' }],
    ['Gives the free fields to the winner', { end: 'diff + Math.sign(diff) * count(".")' }],
    ['Goes on over the edge', { edge: 'true' }],
    ['Puts a coaster anywhere', { need: 'false' }],
    ['Forgets the slanting lines', { ways: '[-w, w, -1, 1]' }],
    ['Takes the last of several best fields', { than: '>=' }],
  ].map(([name, { pick = 'lead', pass = '!passed', end = 'diff', edge = 'false', need = '!got.length', ways = '[-w - 1, -w, -w + 1, -1, 1, w - 1, w, w + 1]', than = '>' }]) => ({
    name,
    js: `
function bestPlace(board) {
  const w = board[0].length, b = [...board.join('')], known = new Map();
  const count = (who) => b.filter((x) => x === who).length;
  const turned = (i, me) => {
    const got = [];
    for (const d of ${ways}) {
      const line = [], near = (a) => ${edge} || Math.abs(a % w - (a - d + w * 9) % w) <= 1;
      let at = i + d;
      while (b[at] && near(at) && b[at] !== '.' && b[at] !== me) { line.push(at); at += d; }
      if (b[at] === me && near(at)) got.push(...line);
    }
    return [...new Set(got)];
  };
  function play(me, you, passed) {
    const key = me + passed + b.join('');
    if (known.has(key)) return known.get(key);
    let best = null, most = 0;
    for (let i = 0; i < b.length; i++) {
      const got = b[i] === '.' ? turned(i, me) : null;
      if (!got || ${need}) continue;
      b[i] = me;
      for (const at of got) b[at] = me;
      const lead = -play(you, me, false)[1], worth = ${pick};
      b[i] = '.';
      for (const at of got) b[at] = you;
      if (!best || worth ${than} most) { best = [i, lead]; most = worth; }
    }
    const diff = count(me) - count(you);
    if (!best) best = [-1, ${pass} ? -play(you, me, true)[1] : ${end}];
    known.set(key, best);
    return best;
  }
  const [i, lead] = play('o', 'x', false);
  return i < 0 ? [-1, -1, lead || 0] : [Math.floor(i / w), i % w, lead || 0];
}
`,
  })),
  mistakes: [
    { title: 'Turning as many as possible', text: 'What is yours now may be his in the next turn. Near the end it counts more who still has a place to go. A field that forces him to pass is often worth more than three coasters.', wrong: 'Takes the field that turns most', shows: { board: ['xo.o', '.xxo', 'oxo.'] } },
    { title: 'Ending the game at the first pass', text: 'If one side has no place, the other one goes on, sometimes several times in a row. Only when both have to pass directly after one another it is over.', wrong: 'Ends the game when somebody has to pass', shows: { board: ['.ox', 'oox', 'xx.'] } },
    { title: 'Walking over the edge', text: 'If all fields lie in one long row, the last field of a row and the first one of the next are neighbours. An empty column between the rows, or a test of the column at each step, keeps them apart.', wrong: 'Goes on over the edge', shows: { board: ['xo.ox', '.oxo.'] } },
    { title: 'Keeping a bound as if it were the lead', text: 'A search that stops early knows only “at least 4” or “at most 4”. If that is kept as a plain 4, the next question with another x gets a wrong answer. So keep two numbers for each table, or a mark that says which kind it is.' },
  ],
  questions: [
    { q: 'How does one rule do for both players?', a: 'The lead of one is minus the lead of the other. So “my lead is more than x” is the same as “his lead is less than −x”, and with whole numbers “not more than −x − 1”. That is why the question turns into −x − 1 at the next turn.' },
    { q: 'Why does the order of the fields matter so much?', a: 'If the first field tried is good enough, all others at that turn are skipped. In the best case only about the square root of all tables is looked at, in the worst case all of them. Few replies for the other one are a cheap sign of a good field.' },
    { q: 'Why not ask with a window from low to high?', a: 'That works too, and is the usual form with two bounds. A window of one is cut off sooner, and the several questions cost little because the tables are kept. Which one is quicker depends on the game.' },
    { q: 'What do programs add for 20 free fields and more?', a: 'They look at the areas of free fields. In an area with an odd number the one who begins there also gets the last field, so such fields are tried first. They also skip sorting near the end, where it costs more than it saves.' },
    { q: 'Could the winner get the free fields?', a: 'Some clubs count like that. Then only the line that counts at the end changes: add the free fields to the side that is ahead. The search itself stays as it is.' },
  ],
  related: ['leave-out-branches-that-cannot-matter', 'lay-dominoes-in-turns', 'crack-the-code-in-as-few-guesses-as-possible'],
}
