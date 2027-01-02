const upTo = (k) => Array.from({ length: k }, (_, i) => i)
const sum = (xs) => xs.reduce((a, b) => a + b, 0)
const listed = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const many = (n, one, more = `${one}s`) => `${n.toLocaleString('en-US')} ${n === 1 ? one : more}`
const around = (y, x) => [-1, 0, 1].flatMap((a) => [-1, 0, 1].map((b) => [y + a, x + b])).filter(([a, b]) => a !== y || b !== x)
const choose = (n, k) => (k < 0 || k > n ? 0 : k ? (choose(n, k - 1) * (n - k + 1)) / k : 1)
// A board with stones ('o'), snow ('#') and cleared fields ('.') becomes an input: each cleared field gets its number
const laid = (rows) => ({
  board: rows.map((row, y) => [...row].map((c, x) => (c === '.' ? around(y, x).filter(([a, b]) => rows[a]?.[b] === 'o').length : '#')).join('')),
  stones: rows.join('').split('o').length - 1,
})
// The fields under snow with the numbers they touch, in reading order
function fieldsOf(board) {
  const numbers = [], snow = []
  board.forEach((row, y) => [...row].forEach((c, x) => (c === '#' ? snow : numbers).push({ y, x, c })))
  for (const f of snow) f.near = upTo(numbers.length).filter((i) => Math.abs(numbers[i].y - f.y) <= 1 && Math.abs(numbers[i].x - f.x) <= 1)
  return { numbers, snow, bound: snow.filter((f) => f.near.length), free: snow.filter((f) => !f.near.length) }
}
// Layer by layer: what the numbers still need, how many stones are left, and in how many ways one gets there
function layersOf(board, stones) {
  const { numbers, bound, free } = fieldsOf(board), toCome = numbers.map((_, i) => bound.filter((f) => f.near.includes(i)).length)
  const layers = [new Map([[String.fromCharCode(...numbers.map((q) => +q.c), stones), 1]])]
  for (const f of bound) {
    const after = new Map()
    for (const i of f.near) toCome[i]--
    for (const [state, ways] of layers.at(-1)) for (const stone of [0, 1]) {
      const key = nextState(state, f, stone)
      if (key && f.near.every((i) => key.charCodeAt(i) <= toCome[i])) after.set(key, (after.get(key) ?? 0) + ways)
    }
    layers.push(after)
  }
  return { numbers, bound, free, layers }
}
function nextState(state, f, stone) {
  if (!stone) return state
  const need = [...state].map((c) => c.charCodeAt(0)), last = need.length - 1
  for (const i of [...f.near, last]) if (--need[i] < 0) return null
  return String.fromCharCode(...need)
}
const leftIn = (state) => state.charCodeAt(state.length - 1)
// The chances of all fields under snow. Empty when no way agrees with the numbers
function chancesOf(board, stones) {
  const { bound, free, layers } = layersOf(board, stones), last = [...layers.at(-1)], row = upTo(stones + 1).map((k) => choose(free.length, k))
  let finish = new Map(last.map(([s]) => [s, row[leftIn(s)]]))
  const total = sum(last.map(([s, ways]) => ways * finish.get(s))), out = free.length ? [sum(last.map(([s, ways]) => ways * finish.get(s) * leftIn(s))) / free.length] : []
  for (let j = bound.length - 1; j >= 0; j--) {
    const before = new Map()
    let hits = 0
    for (const [s, ways] of layers[j]) {
      const stone = nextState(s, bound[j], 1), with1 = (stone && finish.get(stone)) ?? 0
      before.set(s, with1 + (finish.get(s) ?? 0))
      hits += ways * with1
    }
    out.push(hits)
    finish = before
  }
  return total ? [...out.map((n) => n / total), 0] : []
}

const BOARD = { type: 'grid', label: 'the garden, and stones we try' }
const CHANCES = { type: 'grid', label: 'the chance of each field' }
const shown = (v) => (v === undefined ? '' : typeof v === 'number' ? String(Math.round(v * 1000) / 1000) : v)
const draw = (board, tone = {}, stones = []) => ({ rows: board.map((row, y) => [...row].map((c, x) => (c !== '#' ? c : stones.some((f) => f.y === y && f.x === x) ? 'o' : ''))), tone: { gone: board.flatMap((row, y) => [...row].flatMap((c, x) => (c === '#' ? [] : [[y, x]]))), ...tone } })
const at = (fields) => fields.map(({ y, x }) => [y, x])
const spot = ({ y, x }) => `row ${y + 1}, column ${x + 1}`
// `known` maps a field to its chance
const chances = (board, known, tone = {}) => ({ rows: board.map((row, y) => [...row].map((c, x) => (c === '#' ? shown(known.get(`${y} ${x}`)) : ''))), tone: { gone: board.flatMap((row, y) => [...row].flatMap((c, x) => (c === '#' ? [] : [[y, x]]))), ...tone } })
const result = (board, known) => board.map((row, y) => [...row].map((c, x) => (c === '#' ? Math.round(1e6 * known.get(`${y} ${x}`)) : 0)))

// Hard ones, found by program. Stones and cleared fields were changed one at a time, and a change stayed
// when the count did not go down.
// LINKED: eight numbers, and two that stand diagonally share one single field
// MANY: one group of 63 fields with 3.5 · 10¹² arrangements, the most of eleven climbs
// WIDE: the most states for the third way in a climb of 100 seconds, 160,252 in all layers, 17,231 in the widest
const MANY = { board: ['#######3#', '##4######', '3####4#4#', '#########', '#4#4#####', '######4##', '###4#####', '#4#####4#', '#####2###'], stones: 39 }
const WIDE = { board: ['######22#', '#4#3#####', '#######3#', '#4#3##3##', '#########', '#4#333#3#', '#######3#', '2#4333###', '1######2#'], stones: 29 }
const SPARSE = laid(['#o##o#o##', 'o##o#o#o#', '#.#o##o##', 'o#o##o#o#', '##o##.#oo', 'o#o#o##o#', '#o##o#o#o', 'o##.#o##o', '#oo##o#o#'])
const LINKED = laid(['o#o#o##o#', '#.##o.o##', 'oo#o##o#o', '##o.o##.o', 'o##o#o#o#', 'o.#o#.#o#', '#o#oo##o#', 'o#o.##o.#', '##o#o#o##'])

const everyCode = {
  python: `
def stone_chances(board, stones):
    h, w = len(board), len(board[0])
    fields = [(y, x) for y in range(h) for x in range(w)]
    snow = [(y, x) for y, x in fields if board[y][x] == '#']
    need = {(y, x): int(board[y][x]) for y, x in fields if board[y][x] != '#'}
    near = {(y, x): [(a, b) for a, b in need if abs(a - y) <= 1 and abs(b - x) <= 1]
            for y, x in snow}
    hits = {f: 0 for f in snow}
    laid, total = [], 0                                   #@ begin

    def search(i, left):
        nonlocal total
        if left > len(snow) - i:                          # too few fields for the rest
            return
        if i == len(snow):
            if not any(need.values()):
                total += 1                                #@ count
                for f in laid:
                    hits[f] += 1
            return
        f = snow[i]
        if left and all(need[q] for q in near[f]):        # does a number mind a stone?
            for q in near[f]:
                need[q] -= 1
            laid.append(f)
            search(i + 1, left - 1)
            laid.pop()
            for q in near[f]:
                need[q] += 1
        search(i + 1, left)

    search(0, stones)
    return [[round(10**6 * hits.get((y, x), 0) / total) for x in range(w)]   #@ done
            for y in range(h)]
`,
  js: `
function stoneChances(board, stones) {
  const h = board.length, w = board[0].length, snow = [];
  const need = board.map((row) => [...row].map((c) => (c === '#' ? 0 : Number(c))));
  const hits = board.map(() => Array(w).fill(0)), laid = [];
  let total = 0;                                          //@ begin
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (board[y][x] !== '#') continue;
      const near = [];
      for (let a = Math.max(0, y - 1); a <= Math.min(h - 1, y + 1); a++) {
        for (let b = Math.max(0, x - 1); b <= Math.min(w - 1, x + 1); b++) {
          if (board[a][b] !== '#') near.push([a, b]);
        }
      }
      snow.push({ y, x, near });
    }
  }

  function search(i, left) {
    if (left > snow.length - i) return;                   // too few fields for the rest
    if (i === snow.length) {
      if (need.some((row) => row.some((n) => n))) return;
      total++;                                            //@ count
      for (const f of laid) hits[f.y][f.x]++;
      return;
    }
    const { near } = snow[i];
    if (left && near.every(([a, b]) => need[a][b])) {     // does a number mind a stone?
      for (const [a, b] of near) need[a][b]--;
      laid.push(snow[i]);
      search(i + 1, left - 1);
      laid.pop();
      for (const [a, b] of near) need[a][b]++;
    }
    search(i + 1, left);
  }

  search(0, stones);
  return hits.map((row) => row.map((n) => Math.round((1e6 * n) / total)));   //@ done
}
`,
  java: `
IMPORT java.util.*;

class Solution {
  static List<Integer> snow;                              // fields as y * w + x
  static List<List<Integer>> near;
  static int[] need, hits;
  static boolean[] laid;
  static int total;

  static void search(int i, int left) {
    if (left > snow.size() - i) return;                   // too few fields for the rest
    if (i == snow.size()) {
      if (Arrays.stream(need).anyMatch((n) -> n > 0)) return;
      total++;                                            //@ count
      for (int f : snow) if (laid[f]) hits[f]++;
      return;
    }
    boolean fits = left > 0;                              // does a number mind a stone?
    for (int q : near.get(i)) fits &= need[q] > 0;
    if (fits) {
      for (int q : near.get(i)) need[q]--;
      laid[snow.get(i)] = true;
      search(i + 1, left - 1);
      laid[snow.get(i)] = false;
      for (int q : near.get(i)) need[q]++;
    }
    search(i + 1, left);
  }

  static int[][] stoneChances(String[] board, int stones) {
    int h = board.length, w = board[0].length();
    String all = String.join("", board);
    snow = new ArrayList<>();
    near = new ArrayList<>();
    need = new int[h * w];
    hits = new int[h * w];
    laid = new boolean[h * w];
    total = 0;                                            //@ begin
    for (int f = 0; f < h * w; f++) {
      if (all.charAt(f) != '#') need[f] = all.charAt(f) - '0';
      if (all.charAt(f) != '#') continue;
      List<Integer> numbers = new ArrayList<>();
      for (int q = 0; q < h * w; q++) {
        boolean close = Math.abs(q / w - f / w) <= 1 && Math.abs(q % w - f % w) <= 1;
        if (close && all.charAt(q) != '#') numbers.add(q);
      }
      snow.add(f);
      near.add(numbers);
    }
    search(0, stones);
    int[][] chance = new int[h][w];
    for (int f : snow) chance[f / w][f % w] = (int) Math.round(1e6 * hits[f] / total);
    return chance;                                        //@ done
  }
}
`,
  cpp: `
#include <string>
#include <vector>
using namespace std;

vector<int> snow, need, hits, laid;                       // fields as y * w + x
vector<vector<int>> near;
int total;

void search(size_t i, int left) {
  if (left > (int)(snow.size() - i)) return;              // too few fields for the rest
  if (i == snow.size()) {
    for (int n : need) if (n > 0) return;
    total++;                                              //@ count
    for (int f : laid) hits[f]++;
    return;
  }
  bool fits = left > 0;                                   // does a number mind a stone?
  for (int q : near[i]) fits = fits && need[q] > 0;
  if (fits) {
    for (int q : near[i]) need[q]--;
    laid.push_back(snow[i]);
    search(i + 1, left - 1);
    laid.pop_back();
    for (int q : near[i]) need[q]++;
  }
  search(i + 1, left);
}

vector<vector<int>> stoneChances(const vector<string>& board, int stones) {
  int h = board.size(), w = board[0].size();
  snow.clear(), near.clear(), laid.clear();
  need.assign(h * w, 0), hits.assign(h * w, 0);
  total = 0;                                              //@ begin
  for (int f = 0; f < h * w; f++) {
    char c = board[f / w][f % w];
    if (c != '#') need[f] = c - '0';
    if (c != '#') continue;
    vector<int> numbers;
    for (int q = 0; q < h * w; q++) {
      bool close = abs(q / w - f / w) <= 1 && abs(q % w - f % w) <= 1;
      if (close && board[q / w][q % w] != '#') numbers.push_back(q);
    }
    snow.push_back(f);
    near.push_back(numbers);
  }
  search(0, stones);
  vector<vector<int>> chance(h, vector<int>(w));
  for (int f : snow) chance[f / w][f % w] = (int)(1e6 * hits[f] / total + 0.5);
  return chance;                                          //@ done
}
`,
}
const groupCode = {
  python: `
from math import comb

def stone_chances(board, stones):
    h, w = len(board), len(board[0])
    fields = [(y, x) for y in range(h) for x in range(w)]
    need = {(y, x): int(board[y][x]) for y, x in fields if board[y][x] != '#'}
    near = {(y, x): [(a, b) for a, b in need if abs(a - y) <= 1 and abs(b - x) <= 1]
            for y, x in fields if board[y][x] == '#'}
    undecided = {q: sum(q in some for some in near.values()) for q in need}
    counts, hits, laid = [], {}, []                       #@ begin

    def search(group, i):
        size = len(laid)
        if i == len(group):
            counts[size] += 1                             #@ count
            for f in laid:
                hits[f][size] += 1
            return
        f = group[i]
        for q in near[f]:
            undecided[q] -= 1
        if size < stones and all(0 < need[q] <= undecided[q] + 1 for q in near[f]):
            for q in near[f]:
                need[q] -= 1
            laid.append(f)
            search(group, i + 1)
            laid.pop()
            for q in near[f]:
                need[q] += 1
        if all(need[q] <= undecided[q] for q in near[f]):
            search(group, i + 1)
        for q in near[f]:
            undecided[q] += 1

    def linked(f, g):                                     # free fields: one group more
        return any(q in near[g] for q in near[f]) if near[f] else not near[g]

    parts, seen = [], set()
    for first in near:
        if first in seen:
            continue
        group = [first]
        seen.add(first)
        for f in group:                                   # grows while we walk along it
            more = [g for g in near if g not in seen and linked(f, g)]
            group += more                                 #@ group
            seen.update(more)
        counts = [0] * (stones + 1)                       # counts[t]: ways with t stones
        for f in group:                                   # hits[f][t]: those with one on f
            hits[f] = [0] * (stones + 1)
        if near[first]:
            search(group, 0)
        else:
            counts = [comb(len(group), t) for t in range(stones + 1)]   #@ loose
            for f in group:
                hits[f] = [n * t / len(group) for t, n in enumerate(counts)]
        parts.append((group, counts))

    chance = [[0] * w for _ in range(h)]
    for group, counts in parts:
        rest = [1] + [0] * stones                         # so many ways for all others
        for other, some in parts:
            if other is not group:
                rest = [sum(rest[i] * some[t - i] for i in range(t + 1))
                        for t in range(stones + 1)]
        total = sum(n * rest[stones - t] for t, n in enumerate(counts))
        for y, x in group:                                #@ join
            some = sum(n * rest[stones - t] for t, n in enumerate(hits[y, x]))
            chance[y][x] = round(10**6 * some / total)
    return chance                                         #@ done
`,
  js: `
function stoneChances(board, stones) {
  const h = board.length, w = board[0].length, all = board.join('');
  const beside = (f, q) => Math.abs(Math.floor(f / w) - Math.floor(q / w)) <= 1
    && Math.abs((f % w) - (q % w)) <= 1;
  const fields = [...all].map((_, f) => f), snow = fields.filter((f) => all[f] === '#');
  const near = fields.map((f) => fields.filter((q) => all[q] !== '#' && beside(f, q)));
  const need = fields.map((f) => Number(all[f]));
  const undecided = fields.map((q) => snow.filter((f) => beside(f, q)).length);
  const hits = fields.map(() => Array(stones + 1).fill(0)), laid = [];
  let group, counts;                                      //@ begin

  function search(i) {
    const size = laid.length;
    if (i === group.length) {
      counts[size]++;                                     //@ count
      for (const f of laid) hits[f][size]++;
      return;
    }
    const f = group[i];
    for (const q of near[f]) undecided[q]--;
    if (size < stones && near[f].every((q) => need[q] > 0 && need[q] <= undecided[q] + 1)) {
      for (const q of near[f]) need[q]--;
      laid.push(f);
      search(i + 1);
      laid.pop();
      for (const q of near[f]) need[q]++;
    }
    if (near[f].every((q) => need[q] <= undecided[q])) search(i + 1);
    for (const q of near[f]) undecided[q]++;
  }

  // Free fields are a group of their own
  const linked = (f, g) => (near[f].length
    ? near[f].some((q) => beside(q, g)) : !near[g].length);
  const parts = [], seen = new Set();
  for (const first of snow) {
    if (seen.has(first)) continue;
    group = [first];
    seen.add(first);
    for (const f of group) {                              // grows while we walk along it
      for (const g of snow) {
        if (seen.has(g) || !linked(f, g)) continue;
        seen.add(g);
        group.push(g);                                    //@ group
      }
    }
    const n = group.length;
    counts = Array(stones + 1).fill(0);                   // counts[t]: ways with t stones
    if (near[first].length) search(0);                    // hits[f][t]: those with one on f
    else {
      for (let t = 0, ways = 1; t <= stones; ways = (ways * (n - t)) / ++t) {
        counts[t] = ways;                                 //@ loose
        for (const f of group) hits[f][t] = (ways * t) / n;
      }
    }
    parts.push({ group, counts });
  }

  // t stones on two parts together. And the sum where both have \`stones\` in all
  const join = (a, b) => a.map((_, t) => a.slice(0, t + 1)
    .reduce((sum, n, i) => sum + n * b[t - i], 0));
  const chance = board.map(() => Array(w).fill(0));
  for (const part of parts) {
    let rest = part.counts.map((_, t) => (t ? 0 : 1));    // so many ways for all others
    for (const other of parts) if (other !== part) rest = join(rest, other.counts);
    const total = join(part.counts, rest)[stones];
    for (const f of part.group) {                         //@ join
      const some = join(hits[f], rest)[stones];
      chance[Math.floor(f / w)][f % w] = Math.round((1e6 * some) / total);
    }
  }
  return chance;                                          //@ done
}
`,
  java: `
IMPORT java.util.*;
IMPORT java.util.stream.*;

class Solution {
  static int w;                                           // fields are numbered y * w + x
  static int[] need, undecided, laid;
  static int[][] near;
  static double[][] hits;
  static double[] counts;
  static List<Integer> group;

  static void search(int i, int size) {
    if (i == group.size()) {
      counts[size]++;                                     //@ count
      for (int k = 0; k < size; k++) hits[laid[k]][size]++;
      return;
    }
    int f = group.get(i);
    boolean stone = size + 1 < counts.length, empty = true;
    for (int q : near[f]) {
      undecided[q]--;
      stone &= need[q] > 0 && need[q] <= undecided[q] + 1;
      empty &= need[q] <= undecided[q];
    }
    if (stone) {
      for (int q : near[f]) need[q]--;
      laid[size] = f;
      search(i + 1, size + 1);
      for (int q : near[f]) need[q]++;
    }
    if (empty) search(i + 1, size);
    for (int q : near[f]) undecided[q]++;
  }

  static boolean beside(int f, int q) {
    return Math.abs(f / w - q / w) <= 1 && Math.abs(f % w - q % w) <= 1;
  }
  static boolean linked(int f, int g) {                   // free fields: one group more
    if (near[f].length == 0) return near[g].length == 0;
    return Arrays.stream(near[f]).anyMatch((q) -> beside(q, g));
  }
  static double[] join(double[] a, double[] b) {          // t stones on two parts together
    double[] both = new double[a.length];
    for (int t = 0; t < a.length; t++) {
      for (int i = 0; i <= t; i++) both[t] += a[i] * b[t - i];
    }
    return both;
  }

  static int[][] stoneChances(String[] board, int stones) {
    String all = String.join("", board);
    int n = all.length(), h = board.length;
    w = n / h;
    laid = new int[n];
    hits = new double[n][stones + 1];                     // hits[f][t]: ways with one on f
    int[] snow = IntStream.range(0, n).filter((f) -> all.charAt(f) == '#').toArray();
    near = IntStream.range(0, n).mapToObj((f) -> IntStream.range(0, n).filter((q) ->
        all.charAt(q) != '#' && beside(f, q)).toArray()).toArray(int[][]::new);
    need = all.chars().map((c) -> c - '0').toArray();
    undecided = new int[n];
    for (int f : snow) for (int q : near[f]) undecided[q]++;
    Map<List<Integer>, double[]> parts = new HashMap<>();
    Set<Integer> seen = new HashSet<>();                  //@ begin
    for (int first : snow) {
      if (!seen.add(first)) continue;
      group = new ArrayList<>(List.of(first));
      for (int k = 0; k < group.size(); k++) {
        for (int g : snow) if (linked(group.get(k), g) && seen.add(g)) group.add(g);   //@ group
      }
      counts = new double[stones + 1];                    // counts[t]: ways with t stones
      parts.put(group, counts);
      if (near[first].length > 0) search(0, 0);
      double ways = near[first].length > 0 ? 0 : 1, m = group.size();
      for (int t = 0; t <= stones && ways > 0; ways = ways * (m - t) / ++t) {
        counts[t] = ways;                                 //@ loose
        for (int f : group) hits[f][t] = ways * t / m;
      }
    }
    int[][] chance = new int[h][w];
    for (List<Integer> part : parts.keySet()) {
      double[] rest = new double[stones + 1];             // so many ways for all others
      rest[0] = 1;
      for (var it : parts.keySet()) if (it != part) rest = join(rest, parts.get(it));
      double total = join(parts.get(part), rest)[stones];
      for (int f : part)                                  //@ join
        chance[f / w][f % w] = (int) Math.round(1e6 * join(hits[f], rest)[stones] / total);
    }
    return chance;                                        //@ done
  }
}
`,
  cpp: `
#include <string>
#include <vector>
using namespace std;

int w, stonesInAll;                                       // fields are numbered y * w + x
vector<int> need, undecided, laid, group;
vector<vector<int>> near;
vector<vector<double>> hits;
vector<double> counts;

void search(size_t i) {
  int size = laid.size();
  if (i == group.size()) {
    counts[size]++;                                       //@ count
    for (int f : laid) hits[f][size]++;
    return;
  }
  int f = group[i];
  bool stone = size < stonesInAll, empty = true;
  for (int q : near[f]) {
    undecided[q]--;
    stone = stone && need[q] > 0 && need[q] <= undecided[q] + 1;
    empty = empty && need[q] <= undecided[q];
  }
  if (stone) {
    for (int q : near[f]) need[q]--;
    laid.push_back(f);
    search(i + 1);
    laid.pop_back();
    for (int q : near[f]) need[q]++;
  }
  if (empty) search(i + 1);
  for (int q : near[f]) undecided[q]++;
}

bool beside(int f, int q) { return abs(f / w - q / w) <= 1 && abs(f % w - q % w) <= 1; }
bool linked(int f, int g) {                               // free fields: one group more
  for (int q : near[f]) if (beside(q, g)) return true;
  return near[f].empty() && near[g].empty();
}
vector<double> join(const vector<double>& a, const vector<double>& b) {
  vector<double> both(a.size());
  for (size_t t = 0; t < a.size(); t++) {
    for (size_t i = 0; i <= t; i++) both[t] += a[i] * b[t - i];
  }
  return both;
}

vector<vector<int>> stoneChances(const vector<string>& board, int stones) {
  w = board[0].size(), stonesInAll = stones;
  int n = board.size() * w;
  need.assign(n, 0), undecided.assign(n, 0), near.assign(n, {});
  hits.assign(n, vector<double>(stones + 1));             // hits[f][t]: ways with one on f
  vector<bool> seen(n);
  for (int f = 0; f < n; f++) {
    seen[f] = board[f / w][f % w] != '#';
    need[f] = board[f / w][f % w] - '0';
    for (int q = 0; q < n && !seen[f]; q++) {
      if (board[q / w][q % w] != '#' && beside(f, q)) near[f].push_back(q), undecided[q]++;
    }
  }
  vector<vector<int>> groups;                             //@ begin
  vector<vector<double>> tables;
  for (int first = 0; first < n; first++) {
    if (seen[first]) continue;
    seen[first] = true;
    group = {first};
    for (size_t k = 0; k < group.size(); k++) for (int g = 0; g < n; g++) {
      if (!seen[g] && linked(group[k], g)) seen[g] = true, group.push_back(g);   //@ group
    }
    counts.assign(stones + 1, 0);                         // counts[t]: ways with t stones
    if (near[first].size()) search(0);
    double ways = near[first].empty(), m = group.size();
    for (int t = 0; t <= stones && ways > 0; t++, ways = ways * (m - t + 1) / t) {
      counts[t] = ways;                                   //@ loose
      for (int f : group) hits[f][t] = ways * t / m;
    }
    groups.push_back(group), tables.push_back(counts);
  }
  vector<vector<int>> chance(board.size(), vector<int>(w));
  for (size_t p = 0; p < groups.size(); p++) {
    vector<double> rest(stones + 1);                      // so many ways for all others
    rest[0] = 1;
    for (size_t o = 0; o < groups.size(); o++) if (o != p) rest = join(rest, tables[o]);
    double total = join(tables[p], rest)[stones];
    for (int f : groups[p])                               //@ join
      chance[f / w][f % w] = (int)(1e6 * join(hits[f], rest)[stones] / total + 0.5);
  }
  return chance;                                          //@ done
}
`,
}
const needCode = {
  python: `
from math import comb

def stone_chances(board, stones):
    h, w = len(board), len(board[0])
    fields = [(y, x) for y in range(h) for x in range(w)]
    numbers = [(y, x) for y, x in fields if board[y][x] != '#']
    near = {(y, x): [i for i, (a, b) in enumerate(numbers)
                     if abs(a - y) <= 1 and abs(b - x) <= 1]
            for y, x in fields if board[y][x] == '#'}
    bound = [f for f in near if near[f]]                  # those beside a number
    free = [f for f in near if not near[f]]
    to_come = [sum(i in near[f] for f in bound) for i in range(len(numbers))]

    # A state: what each number still needs, and how many stones are left
    states = {(*(int(board[y][x]) for y, x in numbers), stones): 1}   #@ begin
    layers = []
    for f in bound:
        for i in near[f]:
            to_come[i] -= 1
        after, moves = {}, []
        for state, ways in states.items():
            for stone in (0, 1):
                need = list(state)
                need[-1] -= stone
                for i in near[f]:
                    need[i] -= stone
                if need[-1] >= 0 and all(0 <= need[i] <= to_come[i] for i in near[f]):
                    need = tuple(need)
                    after[need] = after.get(need, 0) + ways
                    moves.append((state, stone, need))
        layers.append((states, moves))
        states = after                                    #@ field

    # Backwards: in how many ways can the rest be laid from a state on?
    finish = {state: comb(len(free), state[-1]) for state in states}
    total = sum(ways * finish[state] for state, ways in states.items())
    spare = sum(ways * finish[state] * state[-1] for state, ways in states.items())
    chance = [[0] * w for _ in range(h)]
    for y, x in free:
        chance[y][x] = round(10**6 * spare / (len(free) * total))   #@ loose
    for (y, x), (states, moves) in zip(reversed(bound), reversed(layers)):
        hits, before = 0, dict.fromkeys(states, 0)
        for state, stone, need in moves:
            before[state] += finish[need]
            hits += stone * states[state] * finish[need]
        chance[y][x] = round(10**6 * hits / total)        #@ chance
        finish = before
    return chance                                         #@ done
`,
  js: `
function stoneChances(board, stones) {
  const h = board.length, w = board[0].length, numbers = [], bound = [], free = [];
  const fields = board.flatMap((row, y) => [...row].map((c, x) => ({ y, x, c })));
  for (const f of fields) if (f.c !== '#') numbers.push(f);
  const toCome = numbers.map(() => 0);
  for (const f of fields) {
    if (f.c !== '#') continue;
    f.near = [...numbers.keys()].filter((i) => Math.abs(numbers[i].y - f.y) <= 1
      && Math.abs(numbers[i].x - f.x) <= 1);
    for (const i of f.near) toCome[i]++;
    (f.near.length ? bound : free).push(f);               // beside a number or not
  }

  // A state: what each number still needs, and how many stones are left.
  // Each layer knows its states by number: how often they come up, and where they lead
  let states = new Map([[String.fromCharCode(...numbers.map((f) => f.c), stones), 0]]);
  let ways = [1];                                         //@ begin
  const layers = [];
  for (const { near } of bound) {
    for (const i of near) toCome[i]--;
    const after = new Map(), sums = [], to = [[], []];
    for (const [state, k] of states) {
      const need = [...state].map((c) => c.charCodeAt(0)), last = need.length - 1;
      for (const stone of [0, 1]) {
        if (stone) for (const i of [...near, last]) need[i]--;
        to[stone][k] = -1;
        if (need[last] < 0) continue;
        if (near.some((i) => need[i] < 0 || need[i] > toCome[i])) continue;
        const key = String.fromCharCode(...need);
        if (!after.has(key)) sums[after.size] = 0, after.set(key, after.size);
        to[stone][k] = after.get(key);
        sums[after.get(key)] += ways[k];
      }
    }
    layers.push({ ways, to });
    [states, ways] = [after, sums];                       //@ field
  }

  // Backwards: in how many ways can the rest be laid from a state on?
  const choose = (n, k) => (k ? (choose(n, k - 1) * (n - k + 1)) / k : 1);
  let finish = [], total = 0, spare = 0;
  for (const [state, k] of states) {
    const left = state.charCodeAt(state.length - 1);
    finish[k] = choose(free.length, left);
    total += ways[k] * finish[k];
    spare += ways[k] * finish[k] * left;
  }
  const chance = board.map(() => Array(w).fill(0));
  const each = Math.round((1e6 * spare) / free.length / total);
  for (const { y, x } of free) chance[y][x] = each;       //@ loose
  for (let j = bound.length - 1; j >= 0; j--) {
    const { ways: some, to: [empty, stone] } = layers[j], { y, x } = bound[j];
    const from = (k) => (k < 0 ? 0 : finish[k]);
    const hits = some.reduce((sum, n, k) => sum + n * from(stone[k]), 0);
    chance[y][x] = Math.round((1e6 * hits) / total);      //@ chance
    finish = some.map((_, k) => from(empty[k]) + from(stone[k]));
  }
  return chance;                                          //@ done
}
`,
  java: `
IMPORT java.util.*;

class Solution {
  static double choose(int n, int k) {
    return k == 0 ? 1 : choose(n, k - 1) * (n - k + 1) / k;
  }

  static int[][] stoneChances(String[] board, int stones) {
    int h = board.length, w = board[0].length();
    List<int[]> numbers = new ArrayList<>(), bound = new ArrayList<>();
    List<int[]> free = new ArrayList<>();
    List<List<Integer>> near = new ArrayList<>();
    String first = "";                                    // what the numbers need
    for (int f = 0; f < h * w; f++) {
      if (board[f / w].charAt(f % w) == '#') continue;
      numbers.add(new int[] {f / w, f % w});
      first += board[f / w].charAt(f % w);
    }
    int[] toCome = new int[numbers.size()];
    for (int f = 0; f < h * w; f++) {
      if (board[f / w].charAt(f % w) != '#') continue;
      List<Integer> mine = new ArrayList<>();
      for (int i = 0; i < toCome.length; i++) {
        int[] q = numbers.get(i);
        if (Math.abs(q[0] - f / w) <= 1 && Math.abs(q[1] - f % w) <= 1) mine.add(i);
      }
      for (int i : mine) toCome[i]++;
      if (!mine.isEmpty()) near.add(mine);
      (mine.isEmpty() ? free : bound).add(new int[] {f / w, f % w});
    }

    // A state: what each number still needs, and last how many stones are left.
    // Each layer knows its states by number: how often they come up, and where they lead
    Map<String, Integer> states = Map.of(first + (char) ('0' + stones), 0);
    List<double[]> ways = new ArrayList<>(List.of(new double[] {1}));   //@ begin
    List<int[][]> to = new ArrayList<>();
    for (List<Integer> mine : near) {
      for (int i : mine) toCome[i]--;
      Map<String, Integer> after = new HashMap<>();
      int[][] lead = new int[states.size()][2];
      for (var state : states.entrySet()) {
        for (int stone = 0; stone < 2; stone++) {
          char[] need = state.getKey().toCharArray();
          need[toCome.length] -= stone;
          boolean fits = need[toCome.length] >= '0';
          for (int i : mine) {
            need[i] -= stone;
            fits &= need[i] >= '0' && need[i] <= '0' + toCome[i];
          }
          lead[state.getValue()][stone] = fits
              ? after.computeIfAbsent(new String(need), (key) -> after.size()) : -1;
        }
      }
      double[] sums = new double[after.size()], now = ways.get(to.size());
      for (int k = 0; k < now.length; k++) {
        for (int next : lead[k]) if (next >= 0) sums[next] += now[k];
      }
      to.add(lead);
      ways.add(sums);
      states = after;                                     //@ field
    }

    // Backwards: in how many ways can the rest be laid from a state on?
    double[] finish = new double[states.size()], end = ways.get(to.size());
    double total = 0, spare = 0;
    for (var state : states.entrySet()) {
      int left = state.getKey().charAt(toCome.length) - '0', k = state.getValue();
      finish[k] = choose(free.size(), left);
      total += end[k] * finish[k];
      spare += end[k] * finish[k] * left;
    }
    int[][] chance = new int[h][w];
    int each = (int) Math.round(1e6 * spare / Math.max(1, free.size()) / total);
    for (int[] f : free) chance[f[0]][f[1]] = each;       //@ loose
    for (int j = to.size() - 1; j >= 0; j--) {
      double[] now = ways.get(j), before = new double[now.length];
      double hits = 0;
      for (int k = 0; k < now.length; k++) {
        int empty = to.get(j)[k][0], stone = to.get(j)[k][1];
        double with = stone < 0 ? 0 : finish[stone];
        before[k] = with + (empty < 0 ? 0 : finish[empty]);
        hits += now[k] * with;
      }
      int y = bound.get(j)[0], x = bound.get(j)[1];
      chance[y][x] = (int) Math.round(1e6 * hits / total);   //@ chance
      finish = before;
    }
    return chance;                                        //@ done
  }
}
`,
  cpp: `
#include <string>
#include <unordered_map>
#include <vector>
using namespace std;

double choose(int n, int k) { return k == 0 ? 1 : choose(n, k - 1) * (n - k + 1) / k; }

vector<vector<int>> stoneChances(const vector<string>& board, int stones) {
  int h = board.size(), w = board[0].size();
  vector<int> numbers, bound, free, toCome;               // fields are numbered y * w + x
  vector<vector<int>> near;
  string first;                                           // what the numbers need
  for (int f = 0; f < h * w; f++) {
    if (board[f / w][f % w] == '#') continue;
    numbers.push_back(f);
    first += board[f / w][f % w];
  }
  toCome.assign(numbers.size(), 0);
  for (int f = 0; f < h * w; f++) {
    if (board[f / w][f % w] != '#') continue;
    vector<int> mine;
    for (size_t i = 0; i < numbers.size(); i++) {
      int q = numbers[i];
      if (abs(q / w - f / w) <= 1 && abs(q % w - f % w) <= 1) mine.push_back(i);
    }
    for (int i : mine) toCome[i]++;
    (mine.empty() ? free : bound).push_back(f);
    if (!mine.empty()) near.push_back(mine);
  }

  // A state: what each number still needs, and last how many stones are left.
  // Each layer knows its states by number: how often they come up, and where they lead
  unordered_map<string, int> states = {{first + char(stones), 0}};
  vector<vector<double>> ways = {{1}};                    //@ begin
  vector<vector<pair<int, int>>> to;
  for (auto& mine : near) {
    for (int i : mine) toCome[i]--;
    unordered_map<string, int> after;
    vector<pair<int, int>> lead(states.size());
    vector<double> sums;
    for (auto& [state, k] : states) for (int stone : {0, 1}) {
      string need = state;
      bool fits = need.back() >= stone;
      need.back() -= stone;
      for (int i : mine) {
        need[i] -= stone;
        fits = fits && need[i] >= '0' && need[i] <= '0' + toCome[i];
      }
      int next = -1;
      if (fits) next = after.emplace(need, after.size()).first->second;
      if (next == (int)sums.size()) sums.push_back(0);
      if (fits) sums[next] += ways.back()[k];
      (stone ? lead[k].second : lead[k].first) = next;
    }
    to.push_back(lead), ways.push_back(sums);
    states = after;                                       //@ field
  }

  // Backwards: in how many ways can the rest be laid from a state on?
  vector<double> finish(states.size());
  double total = 0, spare = 0;
  for (auto& [state, k] : states) {
    int left = state.back();
    finish[k] = choose(free.size(), left);
    total += ways.back()[k] * finish[k];
    spare += ways.back()[k] * finish[k] * left;
  }
  vector<vector<int>> chance(h, vector<int>(w));
  for (int f : free) {
    chance[f / w][f % w] = (int)(1e6 * spare / free.size() / total + 0.5);   //@ loose
  }
  for (int j = bound.size() - 1; j >= 0; j--) {
    vector<double> before;
    double hits = 0;
    for (size_t k = 0; k < ways[j].size(); k++) {
      auto [empty, stone] = to[j][k];
      double with = stone < 0 ? 0 : finish[stone];
      before.push_back(with + (empty < 0 ? 0 : finish[empty]));
      hits += ways[j][k] * with;
    }
    chance[bound[j] / w][bound[j] % w] = (int)(1e6 * hits / total + 0.5);   //@ chance
    finish = before;
  }
  return chance;                                          //@ done
}
`,
}
const written = (code) => ({ ...code, java: code.java.replaceAll('IMPORT', 'import') })

export default {
  rank: 18027,
  title: 'How likely is a stone under each field of snow',
  known: ['minesweeper probabilities'],
  also: ['minesweeper solver', 'mine probability', 'constraint counting', 'broken profile', 'forward and backward counting'],
  level: 'very hard',
  sections: ['matrices', 'games'],
  parts: { backtracking: 'word-search-and-mazes', matrices: 'tables-with-a-trick', games: 'score-and-chance' },
  tags: ['backtracking', 'counting', 'combinations', 'probability', 'dynamic programming'],
  topics: [],
  about: 'Some stones lie under the snow, and a few cleared fields tell how many are beside them. Find the chance of a stone for every field.',

  task: [
    'A garden is a board of square fields, covered with snow. Exactly `stones` of the covered fields hide a stone, never two under one field. Some fields have been cleared. No stone lies there, and each shows how many of the up to eight fields around it hide one.',
    '`board` holds the rows of the garden. `#` is a field under snow, and a digit from 0 to 8 is a cleared field with its number. All ways to lay the stones that agree with every number are equally likely.',
    'Return a table as large as the board with the chance that a stone lies on each field, in millionths and rounded to the nearest whole number: 500000 for one half, and 1000000 for a stone that is there for sure. A cleared field has 0. There is always at least one way that agrees.',
  ],
  call: {
    name: 'stoneChances',
    takes: {
      board: { type: 'string[]', label: 'Rows of the garden', least: 1, upTo: 9, most: 9 },
      stones: { type: 'int', label: 'Stones under the snow', min: 0, max: 81 },
    },
    gives: 'int[][]',
    valid({ board, stones }) {
      const w = board[0].length
      if (!w || w > 9 || board.some((row) => row.length !== w)) return 'All rows need the same length, from 1 to 9.'
      if (board.some((row) => /[^#0-8]/.test(row))) return 'A field is # for snow or a digit from 0 to 8.'
      const all = chancesOf(board, stones)
      if (!all.length) return 'No way to lay the stones agrees with all numbers.'
      if (all.some((c) => Math.abs(((c * 1e6) % 1) - 0.5) < 1e-6)) return 'A chance lies halfway between two millionths.'
    },
  },
  examples: [
    { in: { board: ['1##1', '1##1', '2###', '####'], stones: 4 }, out: [[0, 200000, 500000, 0], [0, 800000, 500000, 0], [0, 0, 0, 0], [600000, 600000, 400000, 400000]], why: 'A stone at row 2, column 2 needs one more at the left of row 4, and one is left for the two fields at the right of row 4: 2 · 2 · 2 = 8 ways. A stone above it instead needs both at the left, and none is left: 2 ways.' },
    { in: { board: ['#1#1#'], stones: 2 }, out: [[1000000, 0, 0, 0, 1000000]], why: 'One stone in the middle would please both numbers. But there are two stones, so they lie at the ends.' },
    { in: { board: ['#####', '#####'], stones: 3 }, out: [Array(5).fill(300000), Array(5).fill(300000)], why: 'Nothing is cleared. Three stones on ten fields, and no field differs from another: 3 of 10 for each.' },
  ],
  limits: [
    { is: '1 to 9 rows and 1 to 9 columns', met: ({ board }) => board.length === 9 && board[0].length === 9, so: 'With nothing cleared, 40 stones lie on 81 fields in about 2 · 10²³ ways. So the counts do not fit into a whole number of 64 bits.' },
    { is: '0 to 81 stones', met: ({ board, stones }) => stones === 81 && board.length === 9, so: 'The number is exact. Whoever knows how many stones lie beside the numbers also knows how many are left for all other fields.' },
    { is: 'No chance lies halfway between two whole numbers of millionths', so: 'So it does not matter whether a program rounds a half up or down, and the small errors of numbers with a point do no harm.' },
  ],
  hints: [
    'Two ways to please a number may use different numbers of stones. Are they equally likely then? Count for both in how many ways the other stones can lie.',
    'Look only at the fields beside a number. They fall into groups that share no number. What does a group have to know about the others? Only how many stones they take.',
    'Go through the fields one by one. When two beginnings leave every number with the same need and the same number of stones, can the rest differ?',
  ],
  asks: {
    views: { board: BOARD, chance: CHANCES },
    *steps({ board }) {
      const out = new Map([['0 1', 0.2], ['0 2', 0.5], ['1 1', 0.8], ['1 2', 0.5], ['2 1', 0], ['2 2', 0], ['2 3', 0], ['3 0', 0.6], ['3 1', 0.6], ['3 2', 0.4], ['3 3', 0.4]]), none = new Map(), o = (...xs) => xs.map(([y, x]) => ({ y, x }))
      yield { say: 'Four stones lie under the eleven covered fields. The digits tell how many of their neighbours hide one.', board: draw(board), chance: chances(board, none) }
      yield { say: 'This is one way. The 1 in the corner sees one stone, the 2 sees two, and one stone lies far from all numbers.', board: draw(board, { kept: [[1, 1], [3, 0], [0, 2], [3, 3]] }, o([1, 1], [3, 0], [0, 2], [3, 3])), chance: chances(board, none) }
      yield { say: 'This is another one. With a stone in row 1, column 2, the 2 needs both fields below it.', board: draw(board, { kept: [[0, 1], [3, 0], [3, 1], [0, 2]] }, o([0, 1], [3, 0], [3, 1], [0, 2])), chance: chances(board, none) }
      yield { say: 'There are ten ways in all. In eight of them a stone lies in row 2, column 2, so its chance is 0.8. That is 800000 in the answer.', board: draw(board, { good: [[1, 1]] }), chance: chances(board, out, { good: [[1, 1]] }) }
    },
  },
  hidden: [
    { name: 'One field, one stone', in: { board: ['#'], stones: 1 }, breaks: 'A board without numbers and without a neighbour. The stone is there for sure.' },
    { name: 'Everything is cleared', in: { board: ['000', '000'], stones: 0 }, breaks: 'Dividing by the number of covered fields, or by zero ways. There is one way: to lay nothing.' },
    { name: 'The total alone decides', in: { board: ['#1#1#1#1#'], stones: 2 }, breaks: 'Leaving the total for the end. The numbers allow the stones 1, 3 and 5 from the left or those between them, and only two stones are there.', catches: ['Forgets the number of stones'] },
    { name: 'Two groups share the last stones', in: { board: ['01##1', '0####', '01##1'], stones: 3 }, breaks: 'Reckoning each group alone. Each can take one stone or two, but with three stones in all they cannot take the same number.', catches: ['Forgets the number of stones'] },
    { name: 'Fewer stones here, more ways there', in: { board: ['#1#1#####'], stones: 2 }, breaks: 'Counting pictures and not ways. One stone in the middle leaves another one for four far fields, two stones at the ends leave none.', catches: ['Weighs all pictures beside the numbers the same'] },
    { name: 'Only corners touch', in: laid(['o.#', '.o.', '#.#', '..o']), breaks: 'Looking only up, down, left and right. A number counts the fields at its corners as well.', catches: ['Sees only four neighbours'] },
    { name: 'A field far from every number', in: laid(['..###', 'o.#o#', '#####', '#o##o']), breaks: 'Giving the far fields the average of all fields. They share what the fields beside the numbers leave over.', catches: ['Gives far fields the average of all'] },
    { name: 'Sure beside a zero', in: laid(['##o.', '#...', 'o.o#', '##o#']), breaks: 'Dividing the need of a number by its covered fields. A zero beside it can rule out some of them.', catches: ['Divides each number by its fields'] },
    { name: 'A stone under every field', make: () => ({ board: Array(9).fill('#'.repeat(9)), stones: 81 }), breaks: 'Going too deep or counting in numbers that are too small. There is one way only, and each stone is there for sure.' },
    { name: 'Nothing cleared, 40 stones', make: () => ({ board: Array(9).fill('#'.repeat(9)), stones: 40 }), breaks: 'Laying the stones one by one, or counting in 64 bits. There are more than 2 · 10²³ ways, and the chance is 40 of 81 everywhere.', catches: ['every-arrangement', 'Counts in 64 bits'] },
    { name: 'Three numbers and 31 stones', make: () => SPARSE, breaks: 'Adding whole numbers of 64 bits. Far from the numbers lie 54 fields, and the rest of the stones fits there in very many ways.', catches: ['every-arrangement', 'Counts in 64 bits'] },
    { name: 'By chance, largest size', size: 9, make: 'random', breaks: 'Going through all covered fields at once, also through those that no number says anything about.', catches: ['every-arrangement'] },
    { name: 'Eight numbers that share corners', make: () => LINKED, breaks: 'Trying every picture of a group. Two numbers share only one field here, so the group has 2 · 10¹¹ pictures.', catches: ['every-arrangement', 'group-by-group'] },
    { name: 'The largest group of a climb', make: () => MANY, breaks: 'Hoping for small groups. All 12 numbers belong to one group of 63 fields, and it has about 3.5 · 10¹² pictures.', catches: ['every-arrangement', 'group-by-group'] },
    { name: 'The most different needs', make: () => WIDE, breaks: 'Keeping the whole past in memory. After some fields 17,231 different needs are open at once, more than in any other board of a long climb.', catches: ['every-arrangement', 'group-by-group'] },
  ],
  random: (r, n = r.int(1, 4)) => {
    const w = n > 4 ? n : r.int(1, 4), cleared = n > 4 ? 0.28 : r.pick([0.1, 0.25, 0.4]), stone = r.pick([0.2, 0.35, 0.5])
    return laid(upTo(n).map(() => upTo(w).map(() => (r.chance(cleared) ? '.' : r.chance(stone) ? 'o' : '#')).join('')))
  },

  approaches: [
    {
      id: 'every-arrangement',
      name: 'Lay the stones in every way',
      growth: false,
      time: 'O(2ⁿ · c)', space: 'O(n)',
      cost: 'n covered fields and c cleared ones. A number that has enough stones stops a branch, but where no number stands, nothing does.',
      idea: [
        'Go through the covered fields in reading order. On each one lay a stone if some are left and no number beside it has enough already, and go on. Then try the same field without a stone, if enough fields remain for the rest.',
        'At the end each number has to have what it says. If so, this is one way. Count it, and add 1 to every field with a stone. Divided by the number of ways, these counts are the chances.',
      ],
      right: 'Each way to lay the stones is one choice of with or without for every field, and all choices are tried. A branch ends only where a number has more stones than it says, or where more stones are left than fields, and no later choice can mend that.',
      use: 'For small boards, and to check the faster ways.',
      views: { board: BOARD, hits: { type: 'grid', label: 'ways with a stone here' } },
      *steps({ board, stones }) {
        const { numbers, snow } = fieldsOf(board), need = numbers.map((q) => +q.c), now = [], ways = []
        let failed = 0
        const search = (i, left) => {
          if (left > snow.length - i) { failed++; return }
          if (i === snow.length) { if (need.some(Boolean)) failed++; else { ways.push({ stones: [...now], failed }); failed = 0 } return }
          const f = snow[i]
          if (left && f.near.every((q) => need[q])) { for (const q of f.near) need[q]--; now.push(f); search(i + 1, left - 1); now.pop(); for (const q of f.near) need[q]++ }
          search(i + 1, left)
        }
        search(0, stones)
        const hits = new Map(snow.map((f) => [`${f.y} ${f.x}`, 0])), MOST = 14
        yield { at: 'begin', say: `${many(stones, 'stone')} for ${many(snow.length, 'covered field')}. Try every field with a stone and without.`, vars: { total: 0 }, board: draw(board), hits: chances(board, hits) }
        for (const [i, way] of ways.entries()) {
          for (const f of way.stones) hits.set(`${f.y} ${f.x}`, hits.get(`${f.y} ${f.x}`) + 1)
          if (ways.length > MOST + 2 && i >= MOST && i < ways.length - 1) continue
          const before = ways.length > MOST + 2 && i === ways.length - 1 ? `${many(ways.length - 1 - MOST, 'way')} later.` : way.failed ? `After ${many(way.failed, 'try', 'tries')} that did not fit:` : i ? 'The next one fits at once:' : 'The first try fits:'
          yield { at: 'count', say: `${before} way ${i + 1} agrees with ${numbers.length ? 'all numbers' : 'the board, for it has no numbers'}. Add 1 to ${way.stones.length === 1 ? 'the field with the stone' : 'each field with a stone'}.`, vars: { total: i + 1 }, board: draw(board, { kept: at(way.stones) }, way.stones), hits: chances(board, hits, { now: at(way.stones) }) }
        }
        for (const [key, n] of hits) hits.set(key, n / ways.length)
        yield { at: 'done', say: `${many(ways.length, 'way')} in all. Divide every count by ${ways.length}, and return millionths.`, vars: { total: ways.length }, board: draw(board), hits: chances(board, hits, { good: at(snow) }) }
        return result(board, hits)
      },
      code: written(everyCode),
    },
    {
      id: 'group-by-group',
      name: 'Group by group, then join the counts',
      growth: false,
      time: 'O(2ᵍ · g + p² · k²)', space: 'O(n · k)',
      cost: 'g fields in the largest group, p groups, k stones, n covered fields. Small groups are done at once. But pictures multiply: a single 4 in deep snow has 70, and eight linked numbers in a hard test have 2 · 10¹¹.',
      idea: [
        'Fields that touch a common number belong together, and so do those that are linked through other fields. Find these groups with a walk from field to number to field. The fields far from every number are one more group.',
        'Search each group on its own. A branch ends when a number has too many stones, and also when it has too few fields left. For each finished picture note how many stones it has, and which fields. So `counts[t]` says how many pictures have t stones. For the far fields no search is needed: t stones lie on m fields in “m choose t” ways.',
        'Then join. Two parts have t stones together if one has i and the other t - i, so multiply and add up. For a field, take its own counts by stones, and multiply each with the ways in which all other groups take the rest.',
      ],
      right: 'No number sees two groups, so each picture of one fits each picture of another. They are bound only by the total. So the ways with t stones here are the pictures with t stones times the ways of all others to take the rest, and adding up over t counts every way once.',
      use: 'For real boards of this game, where the groups are mostly small.',
      views: { board: BOARD, counts: { type: 'grid', label: 'pictures of each group by stones' }, chance: CHANCES },
      *steps({ board, stones }) {
        const { numbers, snow, bound, free } = fieldsOf(board), groups = [], seen = new Set(), need = numbers.map((q) => +q.c)
        for (const first of snow) {
          if (seen.has(first)) continue
          const group = [first]
          seen.add(first)
          for (const f of group) for (const g of snow) if (!seen.has(g) && (f.near.length ? f.near.some((i) => g.near.includes(i)) : !g.near.length)) { seen.add(g); group.push(g) }
          groups.push(group)
        }
        const tables = groups.map(() => Array(stones + 1).fill('')), known = new Map(), TONES = ['pair', 'kept', 'now', 'good', 'bad']
        const toned = () => { const tone = {}; groups.forEach((g, i) => { (tone[TONES[i % 5]] ??= []).push(...at(g)) }); return tone }
        const table = (tone = {}) => ({ rows: tables.map((row) => [...row]), left: groups.map((g, i) => (g[0].near.length ? `group ${i + 1}` : 'far')), top: upTo(stones + 1).map(String), tone })
        yield { at: 'begin', say: snow.length ? `${many(bound.length, 'field')} ${bound.length === 1 ? 'lies' : 'lie'} beside a number, ${free.length} ${free.length === 1 ? 'does' : 'do'} not.` : 'No field is under snow any more.', vars: {}, board: draw(board), counts: table(), chance: chances(board, known) }
        if (snow.length) yield { at: 'group', say: `Fields that are linked by numbers have one colour. ${groups.length === 1 ? 'There is one group' : `There are ${groups.length} groups`}${free.length ? ', counting the far fields' : ''}.`, vars: {}, board: draw(board, toned()), counts: table(), chance: chances(board, known) }
        const hits = new Map(snow.map((f) => [f, Array(stones + 1).fill(0)]))
        let drawn = 0
        for (const [p, group] of groups.entries()) {
          const counts = Array(stones + 1).fill(0), pictures = []
          if (!group[0].near.length) {
            for (let t = 0; t <= stones; t++) { counts[t] = choose(group.length, t); for (const f of group) hits.get(f)[t] = (counts[t] * t) / group.length }
            tables[p] = [...counts]
            yield { at: 'loose', say: `On ${many(group.length, 'far field')} any number of stones can lie. “${group.length} choose t” gives the counts, without a search.`, vars: {}, board: draw(board, { now: at(group) }), counts: table({ now: upTo(stones + 1).map((t) => [p, t]) }), chance: chances(board, known) }
            continue
          }
          const now = [], open = numbers.map((_, i) => group.filter((f) => f.near.includes(i)).length)
          const search = (i) => {
            if (i === group.length) { pictures.push([...now]); return }
            const f = group[i]
            for (const q of f.near) open[q]--
            if (now.length < stones && f.near.every((q) => need[q] && need[q] <= open[q] + 1)) { for (const q of f.near) need[q]--; now.push(f); search(i + 1); now.pop(); for (const q of f.near) need[q]++ }
            if (f.near.every((q) => need[q] <= open[q])) search(i + 1)
            for (const q of f.near) open[q]++
          }
          search(0)
          tables[p] = [...counts]
          for (const [i, picture] of pictures.entries()) {
            counts[picture.length]++
            for (const f of picture) hits.get(f)[picture.length]++
            tables[p] = [...counts]
            if (i < pictures.length - 1 && (i > 3 || drawn > 11)) continue
            drawn++
            yield { at: 'count', say: `Group ${p + 1}, picture ${i + 1} of ${pictures.length}: ${many(picture.length, 'stone')}. ${i === pictures.length - 1 ? 'That was the last one.' : 'Note it in the column for this number.'}`, vars: {}, board: draw(board, { pair: at(group.filter((f) => !picture.includes(f))), kept: at(picture) }, picture), counts: table({ now: [[p, picture.length]] }), chance: chances(board, known) }
          }
        }
        const join = (a, b) => a.map((_, t) => sum(upTo(t + 1).map((i) => a[i] * b[t - i])))
        for (const [p, group] of groups.entries()) {
          const rest = groups.reduce((r, _, o) => (o === p ? r : join(r, tables[o])), upTo(stones + 1).map((t) => (t ? 0 : 1)))
          const total = join(tables[p], rest)[stones], terms = upTo(stones + 1).filter((t) => tables[p][t] && rest[stones - t])
          for (const f of group) known.set(`${f.y} ${f.x}`, join(hits.get(f), rest)[stones] / total)
          yield { at: 'join', say: `${group[0].near.length ? `Group ${p + 1}` : 'The far fields'}: ${terms.length > 3 ? `${many(terms.length, 'number')} of stones can go with what the others take` : terms.map((t) => `${shown(tables[p][t])} · ${shown(rest[stones - t])} ways with ${many(t, 'stone')}`).join(', ')}. That is ${many(total, 'way')} in all.`, vars: {}, board: draw(board, { now: at(group) }), counts: table({ now: terms.map((t) => [p, t]) }), chance: chances(board, known, { now: at(group) }) }
        }
        yield { at: 'done', say: 'Every field under snow has its chance. Return the table in millionths.', vars: {}, board: draw(board), counts: table(), chance: chances(board, known, { good: at(snow) }) }
        return result(board, known)
      },
      code: written(groupCode),
    },
    {
      id: 'same-needs',
      name: 'Remember only what the numbers still need',
      growth: false,
      time: 'O(b · s · c)', space: 'O(b · s)',
      cost: 'b fields beside numbers, c numbers, and s different states at most at one time. In the hard tests s is 232, 768 and 17,231, where the group has between 3 · 10⁸ and 3.5 · 10¹² pictures.',
      idea: [
        'Go through the fields beside numbers row by row. What is laid already matters for the rest only through two things: how many stones each number still needs, and how many are left. Call this a state. Many beginnings lead to the same state, so keep each state once, with the number of ways that lead to it. A number that has no covered field to come must need nothing.',
        'After the last of these fields, a state with r stones left can be finished in as many ways as r stones lie on the far fields. Now go back from field to field: a state can be finished in as many ways as the state without a stone here and the state with one, added up.',
        'For the chance of a field, take each state before it. Multiply the ways that lead to it by the ways to finish with a stone here. Add up and divide by all ways.',
      ],
      right: 'What may still be laid depends on the needs, the stones left and the fields to come, and on nothing else. So two beginnings with the same state have exactly the same ends. And each way with a stone on a field is one beginning, the stone, and one end, so the product counts them all, each once.',
      use: 'For large groups, as long as the board is narrow: only the numbers near the field in hand are half done.',
      views: { board: BOARD, states: { type: 'grid', label: 'states: needs, left, ways, ends' }, chance: CHANCES },
      *steps({ board, stones }) {
        const { numbers, bound, free, layers } = layersOf(board, stones), known = new Map(), ROWS = 7
        const finish = [new Map([...layers.at(-1)].map(([s]) => [s, choose(free.length, leftIn(s))]))]
        for (let j = bound.length - 1; j >= 0; j--) finish.unshift(new Map([...layers[j].keys()].map((s) => [s, sum([0, 1].map((stone) => finish[0].get(nextState(s, bound[j], stone)) ?? 0))])))
        // Numbers in which the states differ, or which the field in hand touches
        const columns = (j, f) => upTo(numbers.length).filter((i) => f?.near.includes(i) || new Set([...layers[j].keys()].map((s) => s.charCodeAt(i))).size > 1).slice(0, 5)
        const table = (j, f, ends, tone = {}) => {
          const cols = columns(j, f), all = [...layers[j]]
          return { rows: all.slice(0, ROWS).map(([s, ways]) => [...cols.map((i) => s.charCodeAt(i)), leftIn(s), shown(ways), ends ? shown(finish[j].get(s)) : '']), top: [...cols.map((i) => `r${numbers[i].y + 1}c${numbers[i].x + 1}`), 'left', 'ways', 'ends'], left: all.slice(0, ROWS).map((_, i) => i + 1), tone: { now: upTo(Math.min(ROWS, all.length)).map((i) => [i, cols.length + (ends ? 2 : 1)]), ...tone } }
        }
        const SHOW = 12, skip = (j) => bound.length > SHOW && j >= SHOW - 1 && j < bound.length - 1
        yield { at: 'begin', say: `Before the first field there is one state: each number needs what it says, and ${stones === 1 ? 'one stone is' : `${stones} stones are`} left.`, vars: {}, board: draw(board), states: table(0, bound[0], false), chance: chances(board, known) }
        for (const [j, f] of bound.entries()) {
          if (skip(j)) continue
          const n = layers[j + 1].size, from = layers[j].size, toCome = (i) => bound.slice(j + 1).filter((g) => g.near.includes(i)).length
          const fit = sum([...layers[j].keys()].map((s) => [0, 1].map((stone) => nextState(s, f, stone)).filter((k) => k && f.near.every((i) => k.charCodeAt(i) <= toCome(i))).length))
          yield { at: 'field', say: `${bound.length > SHOW && j === bound.length - 1 ? `${many(bound.length - SHOW, 'field')} later. ` : ''}${spot(f).replace('r', 'R')}, without and with a stone: 2 · ${from} beginnings. ${2 * from - fit ? `${2 * from - fit} ${2 * from - fit === 1 ? 'does' : 'do'} not fit. ` : ''}${fit > n ? `The other ${fit} are only ${many(n, 'state')}, for some leave the same needs.` : `That leaves ${many(n, 'state')}.`}`, vars: {}, board: draw(board, { now: at([f]), pair: at(bound.slice(0, j)) }), states: table(j + 1, f, false), chance: chances(board, known) }
        }
        const last = layers.length - 1, total = sum([...layers[last]].map(([s, ways]) => ways * finish[last].get(s))), spare = sum([...layers[last]].map(([s, ways]) => ways * finish[last].get(s) * leftIn(s)))
        for (const f of free) known.set(`${f.y} ${f.x}`, spare / free.length / total)
        yield { at: free.length ? 'loose' : 'field', say: free.length ? `What is left goes to the ${many(free.length, 'far field')}: “${free.length} choose left” ends. Ways times ends, added up: ${many(total, 'way')}. Each far field gets the same share.` : `There are no far fields, so none may be left. Ways times ends, added up: ${many(total, 'way')}.`, vars: { total: shown(total) }, board: draw(board, { now: at(free) }), states: table(last, null, true), chance: chances(board, known, { now: at(free) }) }
        for (let j = bound.length - 1; j >= 0; j--) {
          const f = bound[j], parts = [...layers[j]].map(([s, ways]) => [ways, finish[j + 1].get(nextState(s, f, 1)) ?? 0]).filter(([, e]) => e), hits = sum(parts.map(([a, b]) => a * b))
          known.set(`${f.y} ${f.x}`, hits / total)
          if (skip(j)) continue
          yield { at: 'chance', say: `Back before ${spot(f)}. With a stone here: ${!parts.length ? 'no way' : parts.length > 4 ? many(hits, 'way') : `${parts.map(([a, b]) => `${shown(a)} · ${shown(b)}`).join(' + ')} = ${many(hits, 'way')}`} of ${shown(total)}.`, vars: { total: shown(total) }, board: draw(board, { now: at([f]), pair: at(bound.slice(0, j)) }), states: table(j, f, true), chance: chances(board, known, { now: at([f]) }) }
        }
        yield { at: 'done', say: 'Every field under snow has its chance. Return the table in millionths.', vars: { total: shown(total) }, board: draw(board), states: table(0, bound[0], true), chance: chances(board, known, { good: at([...bound, ...free]) }) }
        return result(board, known)
      },
      code: written(needCode),
    },
  ],
  wrong: [
    {
      name: 'Divides each number by its fields',
      js: `
function stoneChances(board, stones) {
  const snow = board.join('').split('#').length - 1;
  return board.map((row, y) => [...row].map((c, x) => {
    if (c !== '#') return 0;
    const found = [];
    for (let a = y - 1; a <= y + 1; a++) for (let b = x - 1; b <= x + 1; b++) {
      if (!board[a]?.[b] || board[a][b] === '#') continue;
      let covered = 0;
      for (let p = a - 1; p <= a + 1; p++) for (let q = b - 1; q <= b + 1; q++) if (board[p]?.[q] === '#') covered++;
      found.push(Number(board[a][b]) / covered);
    }
    const chance = !found.length ? stones / snow : found.includes(0) ? 0 : Math.max(...found);
    return Math.round(1e6 * chance);
  }));
}
`,
    },
    ...[
      ['Weighs all pictures beside the numbers the same', { even: true }],
      ['Forgets the number of stones', { blind: true }],
      ['Sees only four neighbours', { four: true }],
      ['Gives far fields the average of all', { average: true }],
      ['Counts in 64 bits', { bits: true, why: 'Only a board with very many ways makes the counts too large, and that needs a large garden where little is known.' }],
    ].map(([name, { even, blind, four, average, bits, why }]) => ({
      name,
      ...(why && { why }),
      js: `
function stoneChances(board, stones) {
  const numbers = [], bound = [], free = [];
  board.forEach((row, y) => [...row].forEach((c, x) => { if (c !== '#') numbers.push({ y, x, n: Number(c) }); }));
  board.forEach((row, y) => [...row].forEach((c, x) => {
    if (c !== '#') return;
    const near = [...numbers.keys()].filter((i) => ${four ? 'Math.abs(numbers[i].y - y) + Math.abs(numbers[i].x - x) === 1' : 'Math.abs(numbers[i].y - y) <= 1 && Math.abs(numbers[i].x - x) <= 1'});
    (near.length ? bound : free).push({ y, x, near });
  }));
  const fit = ${bits ? '(n) => BigInt.asIntN(64, n)' : '(n) => n'}, one = ${bits ? '1n' : '1'}, none = ${bits ? '0n' : '0'};
  const toCome = numbers.map((_, i) => bound.filter((f) => f.near.includes(i)).length);
  const next = (key, f, stone) => {
    const need = key.split(',').map(Number);
    if (stone) for (const i of [...f.near, need.length - 1]) need[i]--;
    return need.slice(0, -1).some((n) => n < 0)${blind ? '' : ' || need.at(-1) < 0'} ? '' : need.join();
  };
  const layers = [new Map([[[...numbers.map((q) => q.n), stones].join(), one]])];
  for (const f of bound) {
    const after = new Map();
    for (const i of f.near) toCome[i]--;
    for (const [key, ways] of layers.at(-1)) for (const stone of [0, 1]) {
      const to = next(key, f, stone);
      if (to && f.near.every((i) => Number(to.split(',')[i]) <= toCome[i])) after.set(to, fit((after.get(to) ?? none) + ways));
    }
    layers.push(after);
  }
  const row = [one];
  for (let i = 0; i < free.length; i++) for (let k = row.push(none) - 1; k > 0; k--) row[k] = fit(row[k] + row[k - 1]);
  const leftOf = (key) => Number(key.slice(key.lastIndexOf(',') + 1));
  const ends = (key) => ${blind ? 'one' : even ? '(leftOf(key) <= free.length ? 1 : 0)' : '(row[leftOf(key)] ?? none)'};
  let finish = new Map([...layers.at(-1).keys()].map((key) => [key, ends(key)])), total = none, spare = none;
  for (const [key, ways] of layers.at(-1)) {
    total = fit(total + ways * finish.get(key));
    spare = fit(spare + ways * finish.get(key) * ${bits ? 'BigInt(leftOf(key))' : 'leftOf(key)'});
  }
  const chance = board.map((line) => [...line].map(() => 0));
  if (!total) return chance;
  for (const { y, x } of free) chance[y][x] = ${average ? 'stones / (free.length + bound.length)' : blind ? 'Math.min(1, Math.max(0, spare / total / free.length))' : 'Number(spare) / free.length / Number(total)'};
  for (let j = bound.length - 1; j >= 0; j--) {
    const before = new Map(), f = bound[j];
    let hits = none;
    for (const [key, ways] of layers[j]) {
      const [empty, stone] = [0, 1].map((s) => finish.get(next(key, f, s)) ?? none);
      before.set(key, fit(empty + stone));
      hits = fit(hits + ways * stone);
    }
    chance[f.y][f.x] = Number(hits) / Number(total);
    finish = before;
  }
  return chance.map((line) => line.map((c) => Math.round(1e6 * c)));
}
`,
    })),
  ],
  mistakes: [
    { title: 'Weighing all pictures the same', text: 'In the first sample three pictures please the numbers at the left. Two of them leave a stone for the far fields, and it can lie in two places. So they count double, and the chance in row 2, column 2 is 0.8 and not 2 of 3.', wrong: 'Weighs all pictures beside the numbers the same', shows: { board: ['1##1', '1##1', '2###', '####'], stones: 4 } },
    { title: 'Dividing a number by its fields', text: 'A 1 with two covered fields does not mean one half for each. Another number may know more about one of them, and the total may too.', wrong: 'Divides each number by its fields', shows: { board: ['#1#1#'], stones: 1 } },
    { title: 'Leaving out how many stones there are', text: 'The numbers alone allow one stone in the middle or two at the ends. Which one it is, only the total can say.', wrong: 'Forgets the number of stones', shows: { board: ['#1#1#'], stones: 2 } },
    { title: 'The average for far fields', text: 'Two of six covered fields hide a stone, but one of them lies beside the number. So only one stone is left for the four fields at the right.', wrong: 'Gives far fields the average of all', shows: { board: ['#1#####'], stones: 2 } },
    { title: 'Whole numbers of 64 bits', text: 'The counts grow up to 2 · 10²³ and wrap around at about 9 · 10¹⁸. Numbers with a point are enough here: they keep 15 digits, and nothing is ever subtracted.', wrong: 'Counts in 64 bits', shows: { board: Array(9).fill('#'.repeat(9)), stones: 40 } },
  ],
  questions: [
    { q: 'Are numbers with a point exact enough?', a: 'Yes. All terms are positive and only added and multiplied, so the small errors never grow into something large. After a few hundred steps about 13 digits are still right, and six are asked for.' },
    { q: 'Any order of the fields is right, so why row by row?', a: 'Because the number of states depends on it. Row by row, only numbers in the rows next to the field in hand are half done. In a wild order all of them can be, and then the states grow like the pictures.' },
    { q: 'How do I find the safest field to clear?', a: 'Take the one with the smallest chance. That is the best single move, but not always the best plan: a field that is a little less safe may show a number that decides more.' },
    { q: 'Could a field beside the same numbers as another one have another chance?', a: 'No. Swapping two such fields turns each way into another way that fits. So they can be taken as one block of m fields, where t stones lie in “m choose t” ways. That makes the states fewer still.' },
    { q: 'What does the far group change for the others?', a: 'Much, if it is large. With 50 far fields and few stones, each stone fewer beside the numbers makes the ways many times more. So pictures with few stones are then far more likely.' },
  ],
  related: ['fill-a-number-puzzle', 'how-many-selections-with-this-sum', 'knitting-pattern-from-the-numbers-at-its-edge', 'all-numbers-with-exactly-m-strangers'],
}
