const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const count = (k, one, many = `${one}s`) => `${k} ${k === 1 ? one : many}`
const LETTERS = 'ABCDEFGH'
const rowsOf = (places, colours) => upTo(places).reduce((rows) => rows.flatMap((row) => [...LETTERS.slice(0, colours)].map((x) => row + x)), [''])
// What your friend says to the guess a if the row b lies under the scarf
function answer(a, b) {
  let right = 0, same = 0
  for (let i = 0; i < a.length; i++) right += a[i] === b[i] ? 1 : 0
  for (const x of new Set(a)) same += Math.min(a.split(x).length, b.split(x).length) - 1
  return [right, same - right]
}
const fitting = ({ places, colours, guesses, right, elsewhere }) => rowsOf(places, colours).filter((row) => guesses.every((g, i) => { const [r, e] = answer(g, row); return r === right[i] && e === elsewhere[i] }))
// The rows of `left` sorted by the answer to `guess`. The guess itself is taken out, because then the row is found
function heaps(guess, left) {
  const groups = new Map()
  for (const row of left) { const key = answer(guess, row).join(' and '); if (row !== guess) groups.set(key, [...(groups.get(key) ?? []), row]) }
  return groups
}
// How many guesses are enough, with everything kept that was worked out once
function judge(all) {
  const known = new Map()
  const fewest = (left) => { let k = 1; while (!enough(left, k)) k++; return k }
  function enough(left, k) {
    if (left.length < 2) return true
    if (k < 2) return false
    const key = `${k} ${left}`
    if (!known.has(key)) known.set(key, all.some((g) => { const parts = [...heaps(g, left).values()]; return parts.every((p) => p.length < left.length) && parts.every((p) => enough(p, k - 1)) }))
    return known.get(key)
  }
  return { fewest, enough }
}
const told = (places, colours, secret, guesses) => { const all = guesses.map((g) => answer(g, secret)); return { places, colours, guesses, right: all.map((x) => x[0]), elsewhere: all.map((x) => x[1]) } }
// Questions are asked until at most `most` rows fit, or ten have been tried
function play(r, places, colours, most, first = 0) {
  const all = rowsOf(places, colours), secret = r.pick(all), guesses = []
  for (let i = 0; i < 8 && (i < first || fitting(told(places, colours, secret, guesses)).length > most); i++) { const g = r.pick(all); if (g !== secret) guesses.push(g) }
  return told(places, colours, secret, guesses)
}
const ORDER = ['1st', '2nd', '3rd', '4th', '5th', '6th']
const sheet = (places, guesses, right, elsewhere, tone = {}) => ({ rows: guesses.map((g, i) => [...g, right[i] ?? '', elsewhere[i] ?? '']), top: [...ORDER.slice(0, places), 'right', 'else'], left: guesses.map((_, i) => `guess ${i + 1}`), tone })
const piles = (groups) => new Map([...groups].map(([key, rows]) => [key, rows.length > 6 ? `${rows.slice(0, 5).join(' ')} and ${rows.length - 5} more` : rows.join(' ')]))
const LEFT = { type: 'set', label: 'rows that still fit' }
const HEAPS = { type: 'map', label: 'answer (right and elsewhere) → its rows' }

export default {
  rank: 23046,
  title: 'Crack the code in as few guesses as possible',
  known: ['Mastermind', 'Minimax', 'Iterative deepening'],
  also: ['mastermind solver', 'Knuth five guess algorithm', 'codebreaker optimal strategy', 'bulls and cows worst case', 'minimax guessing'],
  level: 'very hard',
  sections: ['backtracking', 'hashing'],
  parts: { games: 'score-and-chance' },
  tags: ['game theory', 'backtracking', 'memoization', 'bitmask', 'recursion'],
  topics: [],
  about: 'A row of coloured buttons lies under a scarf, and each guess gets two numbers as its answer. How many more guesses are enough for sure?',

  task: [
    'A friend has laid a row of `places` buttons under a scarf. There are `colours` colours, written `A`, `B`, `C` and so on. A colour may lie there several times or not at all. All in all at most 64 different rows are possible.',
    'You show a row of your own, and your friend answers with two numbers. The first one counts the places with the right colour. The second one counts how many more of your buttons would fit elsewhere: for each colour take the smaller of its numbers in both rows, add that up, and take the first number off.',
    'You have shown `guesses` already, and `right` and `elsewhere` hold the answers. None of them was the hidden row. Return the smallest number of further guesses with which you find the row **for sure**, whichever it is. The guess that shows the hidden row itself counts as well.',
  ],
  call: {
    name: 'fewestGuesses',
    takes: {
      places: { type: 'int', label: 'Places in the row', min: 1, max: 6, most: 6 },
      colours: { type: 'int', label: 'Number of colours', min: 1, max: 8, most: 8 },
      guesses: { type: 'string[]', label: 'Rows shown so far', letters: 'A-H', lettersSay: 'only the letters A to H', least: 0, upTo: 8, most: 4 },
      right: { type: 'int[]', label: 'Right colour, right place', min: 0, max: 5, least: 0, upTo: 8, most: 4 },
      elsewhere: { type: 'int[]', label: 'Right colour, elsewhere', min: 0, max: 6, least: 0, upTo: 8, most: 4 },
    },
    gives: 'int',
    valid(input) {
      const { places, colours, guesses, right, elsewhere } = input
      if (colours ** places > 64) return 'At most 64 different rows may be possible.'
      if (right.length !== guesses.length || elsewhere.length !== guesses.length) return 'Every guess needs both numbers of its answer.'
      if (guesses.some((g) => g.length !== places || [...g].some((x) => !LETTERS.slice(0, colours).includes(x)))) return 'Every guess needs one of the colours at each place.'
      if (right.some((x) => x >= places)) return 'None of the guesses may be the hidden row itself.'
      if (!fitting(input).length) return 'At least one row has to fit all the answers.'
    },
  },
  examples: [
    { in: { places: 2, colours: 5, guesses: ['CC', 'CE'], right: [1, 1], elsewhere: [0, 0] }, out: 2, why: 'CA, CB and CD still fit. Show AB, which cannot be the row any more: the answers are 0 and 1, 1 and 0, 0 and 0. So each answer leaves a single row for the second guess. Who shows CA instead may need three.' },
    { in: { places: 3, colours: 2, guesses: [], right: [], elsewhere: [] }, out: 3, why: 'All 8 rows are possible. Showing AAB sorts them into groups of at most 3 rows, and for each of these groups two more guesses are enough.' },
    { in: { places: 3, colours: 1, guesses: [], right: [], elsewhere: [] }, out: 1, why: 'Only AAA is possible, but you still have to show it.' },
  ],
  limits: [
    { is: 'At most 64 different rows', so: 'A set of rows fits into one number with 64 bits, a bit for each row. Cutting a group out of it is a single AND.', met: ({ places, colours }) => colours ** places === 64 },
    { is: 'Up to 6 places and 8 colours', so: 'Not both at once. 2 places with 8 colours, 3 with 4 and 6 with 2 all give 64 rows, and they behave quite differently.' },
    { is: 'Up to 8 guesses so far', so: 'They only decide which rows still fit. From then on it does not matter how you got there.' },
  ],
  hints: [
    'First find all rows that would have given exactly the answers you have heard. Then forget the guesses: only this set counts.',
    'A guess sorts the set into groups, one for each answer. Your friend gives no help, so count with the group that takes longest. May a guess be useful that cannot be the hidden row itself?',
    'Do not ask how many guesses are needed, ask whether `k` are enough, for k = 1, 2, 3 and so on. A group that is too large for the k − 1 guesses that remain ends a try at once. Keep what you found out about each set.',
  ],
  asks: {
    views: { shown: { type: 'grid', label: 'your guesses and the answers', look: 'table' } },
    *steps({ places, guesses, right, elsewhere }) {
      yield { say: 'Two buttons lie under the scarf, in the colours A to E. You have shown CC and CE.', shown: sheet(places, guesses, right, elsewhere) }
      yield { say: 'One C of CC lies at the right place. The other C gets no point, because the hidden row has only one.', shown: sheet(places, guesses, right, elsewhere, { now: [[0, 2]], bad: [[0, 3]] }) }
      yield { say: 'With CE one button is right as well, and nothing fits elsewhere. So the C is the first button, and there is no E.', shown: sheet(places, guesses, right, elsewhere, { now: [[1, 0], [1, 2]], bad: [[1, 1]] }) }
      yield { say: 'CA, CB and CD are left. If you show CA and it is wrong, two rows remain, and you may need three guesses.', shown: sheet(places, [...guesses, 'CA'], [...right, 1], [...elsewhere, 0], { bad: [[2, 2], [2, 3]] }) }
      yield { say: 'Show AB instead. Say the answer is 0 and 1: one colour fits, but at the other place.', shown: sheet(places, [...guesses, 'AB'], [...right, 0], [...elsewhere, 1], { now: [[2, 2], [2, 3]] }) }
      yield { say: 'Then only CA fits. The other two answers leave one row each as well. So return 2.', shown: sheet(places, [...guesses, 'AB', 'CA'], [...right, 0, 2], [...elsewhere, 1, 0], { good: [[3, 0], [3, 1], [3, 2]] }) }
    },
  },
  hidden: [
    { name: 'One place', in: { places: 1, colours: 4, guesses: [], right: [], elsewhere: [] }, breaks: 'Hoping for clever groups. With one place each answer is only yes or no, so all four colours may have to be shown.' },
    { name: 'One button somewhere else', in: { places: 4, colours: 2, guesses: ['AAAA'], right: [3], elsewhere: [0] }, breaks: 'Showing only rows that still fit. AAAB, AABA, ABAA and BAAA all look alike to each other, but ABAB cuts them into two pairs.', catches: ['Shows only rows that still fit', 'Counts only how many answers there are'] },
    { name: 'Three rows of one colour', in: { places: 3, colours: 3, guesses: ['ABC'], right: [1], elsewhere: [0] }, breaks: 'Showing only rows that still fit. AAA, BBB and CCC say nothing about each other, but AAB tells all three apart.', catches: ['Shows only rows that still fit'] },
    { name: 'Nine rows after a miss', in: { places: 2, colours: 4, guesses: ['AA'], right: [0], elsewhere: [0] }, breaks: 'Taking the guess with the smallest largest group. Several guesses share that size here, and some of them leave a group that is hard to take apart.', catches: ['Takes the guess whose largest group is smallest'] },
    { name: 'A colour that cannot be there', in: { places: 3, colours: 3, guesses: ['CCC', 'AAA'], right: [0, 2], elsewhere: [0, 0] }, breaks: 'Showing only colours that may still be there. C is out, but ABC gets a different answer from each of AAB, ABA and BAA.' },
    { name: 'Equal colours in a guess', in: { places: 2, colours: 3, guesses: ['BB'], right: [1], elsewhere: [0] }, breaks: 'Counting a colour once for every button that shows it. With two B in the guess and one in the row only one of them may count.', catches: ['Counts a colour once for each button'] },
    { name: 'Equal colours and a second answer', in: { places: 3, colours: 3, guesses: ['BBA', 'CBB'], right: [1, 0], elsewhere: [0, 1] }, breaks: 'Looking only at the last answer. Each answer alone leaves several rows, and only both together say which ones fit.', catches: ['Looks only at the last answer'] },
    { name: 'Everything in the wrong place', in: { places: 6, colours: 2, guesses: ['ABABAB', 'AAAAAB'], right: [0, 2], elsewhere: [6, 2] }, breaks: 'Taking the second number for the number of colours. All six buttons fit, each of them somewhere else, and so one row is left.', catches: ['Looks only at the last answer'] },
    { name: 'Eight guesses and little learnt', in: { places: 2, colours: 6, guesses: ['AA', 'AA', 'BB', 'AB', 'BA', 'CC', 'AC', 'CB'], right: [0, 0, 0, 0, 0, 0, 0, 0], elsewhere: [0, 0, 0, 0, 0, 0, 0, 0] }, breaks: 'Counting the guesses made so far. Only the 9 rows out of D, E and F matter, however many questions were wasted.', catches: ['Takes the guess whose largest group is smallest', 'Counts the guesses so far as well'] },
    { name: 'Five of six are right', size: 64, make: () => ({ places: 6, colours: 2, guesses: ['BBBBBB'], right: [5], elsewhere: [0] }), want: () => 4, near: ['play-everything'], breaks: 'Dividing the rows by the number of answers. Six rows are left and 26 answers exist, but each guess hears only a few of them.', catches: ['Counts only how many answers there are'] },
    { name: 'Five places, two colours', size: 32, make: (r, n) => ({ places: Math.max(1, Math.min(5, Math.floor(Math.log2(n) + 1e-9))), colours: 2, guesses: [], right: [], elsewhere: [] }), want: () => 4, near: ['play-everything'], breaks: 'Taking the guess with the smallest groups on average. That rule needs five guesses here, and four are enough.' },
    { name: 'Two places, eight colours', size: 64, make: (r, n) => ({ places: 2, colours: Math.max(2, Math.min(8, Math.floor(Math.sqrt(n)))), guesses: [], right: [], elsewhere: [] }), want: () => 6, breaks: 'Playing every guess to its end. Two places give few different answers, so the groups stay large, and the same ones come back again and again.', catches: ['play-everything', 'Shows only rows that still fit'] },
    { name: 'Three places, four colours', size: 64, make: (r, n) => ({ places: 3, colours: Math.max(1, Math.min(4, Math.floor(Math.cbrt(n) + 1e-9))), guesses: [], right: [], elsewhere: [] }), want: () => 4, breaks: 'Playing every guess to its end. Four guesses are enough, but to see that each of 64 first guesses is followed by 64 second ones, and so on.', catches: ['play-everything'] },
    { name: 'Six places, two colours', size: 64, make: (r, n) => ({ places: Math.max(1, Math.min(6, Math.floor(Math.log2(n) + 1e-9))), colours: 2, guesses: [], right: [], elsewhere: [] }), want: () => 5, breaks: 'Giving up a guess only after all its groups were tried. Groups too large for the guesses that remain have to end it at once.', catches: ['play-everything'] },
    { name: 'Eight colours and one miss', size: 64, make: (r, n) => ({ places: 2, colours: Math.max(3, Math.min(8, Math.floor(Math.sqrt(n)))), guesses: ['AB'], right: [0], elsewhere: [0] }), want: () => 5, breaks: 'Playing every guess to its end. 36 rows out of six colours are left, and there are 64 guesses to cut them with.', catches: ['play-everything', 'Shows only rows that still fit'] },
  ],
  random: (r, n) => (n ? play(r, ...r.pick([[2, 6], [3, 3], [5, 2], [2, 7]]), 12, 1) : play(r, ...r.pick([[1, 4], [2, 3], [2, 4], [2, 5], [3, 2], [3, 3], [4, 2], [5, 2]]), r.int(4, 8))),
  worst: (n) => ({ places: 2, colours: Math.max(1, Math.min(8, Math.floor(Math.sqrt(n)))), guesses: [], right: [], elsewhere: [] }),

  approaches: [
    {
      id: 'play-everything',
      name: 'Play every guess to its end',
      time: 'O(sˢ)', space: 'O(s²)', growth: false,
      cost: 's is the number of possible rows. Every set tries all s guesses, each of them leads to smaller sets, and nothing is kept. With 25 rows that are 4 million calls, with 64 rows more than a billion.',
      idea: [
        'Collect the rows that would have given all the answers so far. They are the only ones that still can lie under the scarf.',
        'If one row is left, one guess is enough. Otherwise try **every** row as the next guess, also those that do not fit any more. It sorts the rows that are left into groups, one for each answer. The guess itself, if it was among them, needs nothing more.',
        'The worst group decides, so a guess costs 1 plus the largest number among its groups. Take the guess that costs least. A guess that leaves all rows in one group says nothing and is skipped.',
      ],
      right: 'After an answer exactly the rows of its group are possible, so the rest of the game is the same question with a smaller set. For the worst case your friend may be thought of as choosing the group, and you choose the guess. All guesses are tried, and each set is smaller than the one before, so it ends.',
      use: 'For up to ten rows or so, and to see what the question really asks.',
      views: { left: LEFT, groups: HEAPS },
      *steps(input) {
        const all = rowsOf(input.places, input.colours), left = fitting(input), { fewest } = judge(all)
        yield { at: 'left', say: `${count(all.length, 'row')} are possible in all, and ${left.length === 1 ? 'only one fits' : `${left.length} fit`} the answers so far.`, vars: {}, left: { cells: left }, groups: { pairs: new Map() } }
        if (left.length === 1) { yield { at: 'one', say: `One row is left, so showing ${left[0]} ends it. Return 1.`, vars: {}, left: { cells: left, tone: { good: left } } }; return 1 }
        let best = Infinity, tried = 0, dull = 0, kept = null
        for (const g of all) {
          const groups = heaps(g, left), sizes = [...groups.values()], fits = left.includes(g)
          tried++
          if (sizes.some((p) => p.length === left.length)) { dull++; if (dull === 1) yield { at: 'split', say: `${g} would get the same answer from all ${left.length} rows. It says nothing, so it is skipped.`, vars: { best: best === Infinity ? '∞' : best }, left: { cells: left }, groups: { pairs: piles(groups), tone: { bad: [...groups.keys()] } } }; continue }
          const needs = 1 + Math.max(...sizes.map(fewest)), hard = [...groups].find(([, p]) => fewest(p) === needs - 1)[0]
          if (needs < best) {
            best = needs
            kept = [g, groups]
            yield { at: ['split', 'better'], say: `${g}${fits ? '' : ' does not fit any more, but it'} makes ${count(sizes.length, 'group')}. The worst one needs ${needs - 1} more, so ${g} costs ${needs}.`, vars: { best }, left: { cells: left, tone: { now: fits ? [g] : [] } }, groups: { pairs: piles(groups), tone: { now: [hard] } } }
          } else if (fits && left.indexOf(g) < 2) yield { at: 'split', say: `${g} could be the row itself. But if it is not, the worst group needs ${needs - 1} more, so it costs ${needs}.`, vars: { best }, left: { cells: left, tone: { now: [g] } }, groups: { pairs: piles(groups), tone: { bad: [hard] } } }
        }
        yield { at: 'done', say: `All ${tried} guesses were played to the end. ${kept[0]} is the first of the cheapest ones, and it costs ${best}. Return ${best}.`, vars: { best }, left: { cells: left }, groups: { pairs: piles(kept[1]), tone: { good: [...kept[1].keys()] } } }
        return best
      },
      code: {
        python: `
def fewest_guesses(places, colours, guesses, right, elsewhere):
    rows = [""]
    for _ in range(places):
        rows = [row + x for row in rows for x in "ABCDEFGH"[:colours]]

    def answer(a, b):
        hit = sum(x == y for x, y in zip(a, b))
        return hit, sum(min(a.count(x), b.count(x)) for x in set(a)) - hit

    told = list(zip(guesses, zip(right, elsewhere)))
    left = [row for row in rows if all(answer(g, row) == said for g, said in told)]  #@ left

    def fewest(left):
        if len(left) == 1:
            return 1                             #@ one
        best = len(left)
        for guess in rows:
            groups = {}
            for row in left:
                if row != guess:
                    groups.setdefault(answer(guess, row), []).append(row)
            sizes = [len(group) for group in groups.values()]
            if max(sizes) < len(left):           #@ split
                needs = 1 + max(fewest(group) for group in groups.values())
                best = min(best, needs)          #@ better
        return best                              #@ done

    return fewest(left)
`,
        js: `
function fewestGuesses(places, colours, guesses, right, elsewhere) {
  let rows = [''];
  for (let i = 0; i < places; i++) {
    rows = rows.flatMap((row) => [...'ABCDEFGH'.slice(0, colours)].map((x) => row + x));
  }

  function answer(a, b) {
    const inA = Array(8).fill(0), inB = Array(8).fill(0);
    let hit = 0, same = 0;
    for (let i = 0; i < places; i++) {
      if (a[i] === b[i]) hit++;
      inA[a.charCodeAt(i) - 65]++;
      inB[b.charCodeAt(i) - 65]++;
    }
    for (let x = 0; x < 8; x++) same += Math.min(inA[x], inB[x]);
    return 10 * hit + same - hit;
  }

  const fits = (row) => guesses.every(
    (g, i) => answer(g, row) === 10 * right[i] + elsewhere[i]);

  function fewest(left) {
    if (left.length === 1) return 1;             //@ one
    let best = left.length;
    for (const guess of rows) {
      const groups = new Map();
      for (const row of left) {
        if (row === guess) continue;
        const key = answer(guess, row);
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(row);
      }
      const parts = [...groups.values()];
      if (parts.every((part) => part.length < left.length)) {   //@ split
        best = Math.min(best, 1 + Math.max(...parts.map(fewest)));   //@ better
      }
    }
    return best;                                 //@ done
  }

  return fewest(rows.filter(fits));              //@ left
}
`,
        java: `
import java.util.ArrayList;
import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

class Solution {
  static List<String> rows;

  static int answer(String a, String b) {
    int[] inA = new int[8], inB = new int[8];
    int hit = 0, same = 0;
    for (int i = 0; i < a.length(); i++) {
      if (a.charAt(i) == b.charAt(i)) hit++;
      inA[a.charAt(i) - 'A']++;
      inB[b.charAt(i) - 'A']++;
    }
    for (int x = 0; x < 8; x++) same += Math.min(inA[x], inB[x]);
    return 10 * hit + same - hit;
  }

  static int fewest(List<String> left) {
    if (left.size() == 1) return 1;              //@ one
    int best = left.size();
    for (String guess : rows) {
      Map<Integer, List<String>> groups = new HashMap<>();
      for (String row : left) {
        if (row.equals(guess)) continue;
        groups.computeIfAbsent(answer(guess, row), k -> new ArrayList<>()).add(row);
      }
      Collection<List<String>> parts = groups.values();
      if (parts.stream().allMatch(part -> part.size() < left.size())) {   //@ split
        int needs = 0;
        for (List<String> part : parts) needs = Math.max(needs, fewest(part));
        best = Math.min(best, 1 + needs);        //@ better
      }
    }
    return best;                                 //@ done
  }

  static int fewestGuesses(int places, int colours, String[] guesses, int[] right,
      int[] elsewhere) {
    rows = List.of("");
    for (int i = 0; i < places; i++) {
      List<String> longer = new ArrayList<>();
      for (String row : rows) {
        for (int x = 0; x < colours; x++) longer.add(row + (char) ('A' + x));
      }
      rows = longer;
    }
    List<String> left = new ArrayList<>();
    for (String row : rows) {
      boolean fits = true;
      for (int i = 0; i < guesses.length; i++) {
        fits &= answer(guesses[i], row) == 10 * right[i] + elsewhere[i];
      }
      if (fits) left.add(row);                   //@ left
    }
    return fewest(left);
  }
}
`,
        cpp: `
#include <algorithm>
#include <map>
#include <string>
#include <vector>
using namespace std;

int answerTo(const string& a, const string& b) {
  int inA[8] = {}, inB[8] = {}, hit = 0, same = 0;
  for (size_t i = 0; i < a.size(); i++) {
    hit += a[i] == b[i];
    inA[a[i] - 'A']++;
    inB[b[i] - 'A']++;
  }
  for (int x = 0; x < 8; x++) same += min(inA[x], inB[x]);
  return 10 * hit + same - hit;
}

int fewest(const vector<string>& rows, const vector<string>& left) {
  if (left.size() == 1) return 1;                //@ one
  int best = left.size();
  for (const string& guess : rows) {
    map<int, vector<string>> groups;
    for (const string& row : left) {
      if (row != guess) groups[answerTo(guess, row)].push_back(row);
    }
    size_t largest = 0;
    for (const auto& group : groups) largest = max(largest, group.second.size());
    if (largest < left.size()) {                 //@ split
      int needs = 0;
      for (const auto& group : groups) needs = max(needs, fewest(rows, group.second));
      best = min(best, 1 + needs);               //@ better
    }
  }
  return best;                                   //@ done
}

int fewestGuesses(int places, int colours, const vector<string>& guesses,
                  const vector<int>& right, const vector<int>& elsewhere) {
  vector<string> rows = {""}, left;
  for (int i = 0; i < places; i++) {
    vector<string> longer;
    for (const string& row : rows) {
      for (int x = 0; x < colours; x++) longer.push_back(row + char('A' + x));
    }
    rows = longer;
  }
  for (const string& row : rows) {
    bool fits = true;
    for (size_t i = 0; i < guesses.size(); i++) {
      fits = fits && answerTo(guesses[i], row) == 10 * right[i] + elsewhere[i];
    }
    if (fits) left.push_back(row);               //@ left
  }
  return fewest(rows, left);
}
`,
      },
    },
    {
      id: 'are-k-enough',
      name: 'Ask whether k guesses are enough',
      time: 'O(2ˢ · s · a)', space: 'O(2ˢ)', growth: false,
      cost: 's is the number of rows, a the number of answers. The bound is far away: for 2 places and 8 colours only a few hundred sets have to be looked at, out of 2⁶⁴ that one could think of.',
      idea: [
        'Turn the question round. Instead of the exact number for every set ask only: are `k` guesses **enough** for it? Begin with k = 1 and go up. The first yes is the answer. A yes needs one good guess, and a no often comes at once.',
        'It comes at once by counting. One guess settles 1 row. With a different answers besides the hit, two guesses settle at most 1 + a rows, three at most 1 + a · (1 + a), and so on. A group that is larger than that is hopeless, and with it the guess that left it.',
        'Each row gets a bit, so a set of up to 64 rows is **one number**. For every guess and every answer keep the set of rows that give it. Then a group is one AND, and the number is the key under which a yes or no is kept.',
      ],
      right: [
        'k guesses are enough for a set if there is a guess after which k − 1 are enough for every group. That is the definition, and all guesses are tried before a no is given. More guesses never hurt, so the first k with a yes is the smallest one.',
        'The bound by counting throws nothing away: the guess itself settles one row, and every other row lies in one of a groups, each of which has to be settled with one guess less. And a guess that leaves the whole set together can be left out, because the guess after it could have been shown at once.',
      ],
      use: 'When you want the best worst case and a try can be ended early by counting. The same turn helps with weighing coins and with sorting in few comparisons.',
      views: { left: LEFT, groups: HEAPS },
      *steps(input) {
        const { places, colours } = input, all = rowsOf(places, colours), left = fitting(input), { enough } = judge(all)
        const kinds = (places * (places + 3)) / 2 - 1, most = [0, 1]
        while (most.length < 66) most.push(Math.min(64, 1 + kinds * most.at(-1)))
        yield { at: 'left', say: `${left.length === 1 ? 'Only one row fits' : `${left.length} rows fit`} the answers so far. ${places === 1 ? 'The only answer besides the hit is a miss.' : `Besides the hit there are ${kinds} answers.`}`, vars: {}, left: { cells: left }, groups: { pairs: new Map() } }
        for (let k = 1; ; k++) {
          if (left.length === 1) { yield { at: ['ask', 'single', 'done'], say: `One row is left, so one guess is enough: ${left[0]}. Return 1.`, vars: { k }, left: { cells: left, tone: { good: left } } }; return 1 }
          if (k < 2 || left.length > most[k]) { yield { at: ['ask', 'full'], say: `Is ${count(k, 'guess', 'guesses')} enough? That settles at most ${count(most[k], 'row')}, and there are ${left.length}. No.`, vars: { k, 'most[k]': most[k] }, left: { cells: left, tone: { bad: left } }, groups: { pairs: new Map() } }; continue }
          yield { at: 'ask', say: `Are ${k} guesses enough? They settle up to ${most[k]} rows, so counting does not rule it out. Try all guesses.`, vars: { k, 'most[k]': most[k] }, left: { cells: left }, groups: { pairs: new Map() } }
          let shown = 0, good = null, tried = 0
          const seen = new Set()
          for (const g of all) {
            const groups = heaps(g, left), parts = [...groups.values()], fits = left.includes(g)
            tried++
            if (parts.every((p) => p.length < left.length) && parts.every((p) => enough(p, k - 1))) { good = [g, groups, fits]; break }
            const [key, group] = [...groups].find(([, p]) => p.length === left.length || !enough(p, k - 1)), kind = `${fits} ${group.length}`
            if (shown < 3 && !seen.has(kind)) { seen.add(kind); shown++; yield { at: ['try'], say: `${g}: the answer ${key} leaves ${group.length} rows, ${group.length === left.length ? 'as many as before, so it says nothing' : `too many for ${count(k - 1, 'guess', 'guesses')}`}.`, vars: { k }, left: { cells: left, tone: { now: fits ? [g] : [] } }, groups: { pairs: piles(groups), tone: { bad: [key] } } } }
          }
          if (good) {
            const [g, groups, fits] = good
            yield { at: ['try', 'found', 'done'], say: `${g}${fits ? '' : ' cannot be the row itself, and still it'} leaves ${groups.size === 1 ? 'one group' : `${groups.size} groups`}, and for each of them ${k === 2 ? 'one guess is' : `${k - 1} guesses are`} enough. Return ${k}.`, vars: { k }, left: { cells: left, tone: { now: fits ? [g] : [] } }, groups: { pairs: piles(groups), tone: { good: [...groups.keys()] } } }
            return k
          }
          yield { at: 'never', say: `None of the ${tried} guesses does it with ${k}. So ask the same for ${k + 1}.`, vars: { k }, left: { cells: left, tone: { bad: left } }, groups: { pairs: new Map() } }
        }
      },
      code: {
        python: `
def fewest_guesses(places, colours, guesses, right, elsewhere):
    rows = [""]
    for _ in range(places):
        rows = [row + x for row in rows for x in "ABCDEFGH"[:colours]]

    def answer(a, b):
        hit = sum(x == y for x, y in zip(a, b))
        return hit, sum(min(a.count(x), b.count(x)) for x in set(a)) - hit

    told = list(zip(guesses, zip(right, elsewhere)))
    left = 0
    for i, row in enumerate(rows):
        if all(answer(g, row) == said for g, said in told):
            left |= 1 << i                       #@ left
    split = []                                   # for each guess a set of rows per answer
    for guess in rows:
        groups = {}
        for i, row in enumerate(rows):
            if row != guess:
                key = answer(guess, row)
                groups[key] = groups.get(key, 0) | 1 << i
        split.append(list(groups.values()))
    kinds = places * (places + 3) // 2 - 1
    most = [0, 1]
    while len(most) < 66:
        most.append(min(64, 1 + kinds * most[-1]))
    known = {}

    def enough(group, k):
        if group & group - 1 == 0:
            return True                          #@ single
        if bin(group).count("1") > most[k]:
            return False                         #@ full
        if (group, k) not in known:
            known[group, k] = False
            for sets in split:
                parts = [group & rest for rest in sets]
                if group not in parts and all(enough(p, k - 1) for p in parts):  #@ try
                    known[group, k] = True       #@ found
                    break
        return known[group, k]                   #@ never

    k = 1
    while not enough(left, k):                   #@ ask
        k += 1
    return k                                     #@ done
`,
        js: `
function fewestGuesses(places, colours, guesses, right, elsewhere) {
  let rows = [''];
  for (let i = 0; i < places; i++) {
    rows = rows.flatMap((row) => [...'ABCDEFGH'.slice(0, colours)].map((x) => row + x));
  }

  function answer(a, b) {
    let hit = 0, same = 0;
    for (let i = 0; i < places; i++) if (a[i] === b[i]) hit++;
    for (const x of 'ABCDEFGH') same += Math.min(a.split(x).length, b.split(x).length) - 1;
    return 10 * hit + same - hit;
  }

  let left = 0n;
  rows.forEach((row, i) => {
    if (guesses.every((g, j) => answer(g, row) === 10 * right[j] + elsewhere[j])) {
      left |= 1n << BigInt(i);                   //@ left
    }
  });
  const split = rows.map((guess) => {   // for each guess a set of rows per answer
    const groups = new Map();
    rows.forEach((row, i) => {
      if (row === guess) return;
      const key = answer(guess, row);
      groups.set(key, (groups.get(key) ?? 0n) | 1n << BigInt(i));
    });
    return [...groups.values()];
  });
  const kinds = places * (places + 3) / 2 - 1, most = [0, 1];
  while (most.length < 66) most.push(Math.min(64, 1 + kinds * most.at(-1)));
  const known = most.map(() => new Map());

  function enough(group, k) {
    if ((group & (group - 1n)) === 0n) return true;   //@ single
    if (known[k].has(group)) return known[k].get(group);
    let size = 0;
    for (let rest = group; rest; rest &= rest - 1n) size++;
    if (size > most[k]) return false;            //@ full
    let good = false;
    for (const sets of split) {
      const parts = sets.map((rest) => group & rest);
      if (!parts.includes(group) && parts.every((p) => enough(p, k - 1))) {   //@ try
        good = true;                             //@ found
        break;
      }
    }
    known[k].set(group, good);
    return good;                                 //@ never
  }

  let k = 1;
  while (!enough(left, k)) k++;                  //@ ask
  return k;                                      //@ done
}
`,
        java: `
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

class Solution {
  static long[][] split;
  static int[] most;
  static List<Map<Long, Boolean>> known;

  static int answer(String a, String b) {
    int[] inA = new int[8], inB = new int[8];
    int hit = 0, same = 0;
    for (int i = 0; i < a.length(); i++) {
      if (a.charAt(i) == b.charAt(i)) hit++;
      inA[a.charAt(i) - 'A']++;
      inB[b.charAt(i) - 'A']++;
    }
    for (int x = 0; x < 8; x++) same += Math.min(inA[x], inB[x]);
    return 10 * hit + same - hit;
  }

  static boolean works(long group, long[] sets, int k) {
    for (long rest : sets) if ((group & rest) == group) return false;
    for (long rest : sets) if (!enough(group & rest, k)) return false;
    return true;
  }

  static boolean enough(long group, int k) {
    if ((group & group - 1) == 0) return true;   //@ single
    if (Long.bitCount(group) > most[k]) return false;   //@ full
    Boolean mark = known.get(k).get(group);
    if (mark != null) return mark;
    boolean good = false;
    for (long[] sets : split) {
      if (works(group, sets, k - 1)) {           //@ try
        good = true;                             //@ found
        break;
      }
    }
    known.get(k).put(group, good);
    return good;                                 //@ never
  }

  static int fewestGuesses(int places, int colours, String[] guesses, int[] right,
      int[] elsewhere) {
    List<String> rows = List.of("");
    for (int i = 0; i < places; i++) {
      List<String> longer = new ArrayList<>();
      for (String row : rows) {
        for (int x = 0; x < colours; x++) longer.add(row + (char) ('A' + x));
      }
      rows = longer;
    }
    long left = 0;
    split = new long[rows.size()][];   // for each guess a set of rows per answer
    for (int i = 0; i < rows.size(); i++) {
      boolean fits = true;
      for (int j = 0; j < guesses.length; j++) {
        fits &= answer(guesses[j], rows.get(i)) == 10 * right[j] + elsewhere[j];
      }
      if (fits) left |= 1L << i;                 //@ left
      Map<Integer, Long> groups = new HashMap<>();
      for (int j = 0; j < rows.size(); j++) {
        if (i == j) continue;
        groups.merge(answer(rows.get(i), rows.get(j)), 1L << j, (a, b) -> a | b);
      }
      split[i] = groups.values().stream().mapToLong(x -> x).toArray();
    }
    int kinds = places * (places + 3) / 2 - 1;
    most = new int[66];
    known = new ArrayList<>();
    for (int i = 0; i < 66; i++) {
      most[i] = i == 0 ? 0 : Math.min(64, 1 + kinds * most[i - 1]);
      known.add(new HashMap<>());
    }
    int k = 1;
    while (!enough(left, k)) k++;                //@ ask
    return k;                                    //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <bitset>
#include <map>
#include <string>
#include <unordered_map>
#include <vector>
using namespace std;

typedef unsigned long long Rows;

struct Judge {
  vector<vector<Rows>> split;   // for each guess a set of rows per answer
  vector<int> most = {0, 1};
  unordered_map<Rows, bool> known[66];

  bool works(Rows group, const vector<Rows>& sets, int k) {
    for (Rows rest : sets) if ((group & rest) == group) return false;
    for (Rows rest : sets) if (!enough(group & rest, k)) return false;
    return true;
  }

  bool enough(Rows group, int k) {
    if ((group & (group - 1)) == 0) return true;   //@ single
    if ((int)bitset<64>(group).count() > most[k]) return false;   //@ full
    const auto mark = known[k].find(group);
    if (mark != known[k].end()) return mark->second;
    bool good = false;
    for (const auto& sets : split) {
      if (works(group, sets, k - 1)) {           //@ try
        good = true;                             //@ found
        break;
      }
    }
    return known[k][group] = good;               //@ never
  }
};

int answerTo(const string& a, const string& b) {
  int inA[8] = {}, inB[8] = {}, hit = 0, same = 0;
  for (size_t i = 0; i < a.size(); i++) {
    hit += a[i] == b[i];
    inA[a[i] - 'A']++;
    inB[b[i] - 'A']++;
  }
  for (int x = 0; x < 8; x++) same += min(inA[x], inB[x]);
  return 10 * hit + same - hit;
}

int fewestGuesses(int places, int colours, const vector<string>& guesses,
                  const vector<int>& right, const vector<int>& elsewhere) {
  vector<string> rows = {""};
  for (int i = 0; i < places; i++) {
    vector<string> longer;
    for (const string& row : rows) {
      for (int x = 0; x < colours; x++) longer.push_back(row + char('A' + x));
    }
    rows = longer;
  }
  Judge judge;
  Rows left = 0;
  for (size_t i = 0; i < rows.size(); i++) {
    bool fits = true;
    for (size_t j = 0; j < guesses.size(); j++) {
      fits = fits && answerTo(guesses[j], rows[i]) == 10 * right[j] + elsewhere[j];
    }
    if (fits) left |= 1ULL << i;                 //@ left
    map<int, Rows> groups;
    for (size_t j = 0; j < rows.size(); j++) {
      if (i != j) groups[answerTo(rows[i], rows[j])] |= 1ULL << j;
    }
    judge.split.emplace_back();
    for (const auto& group : groups) judge.split.back().push_back(group.second);
  }
  const int kinds = places * (places + 3) / 2 - 1;
  while (judge.most.size() < 66) {
    judge.most.push_back(min(64, 1 + kinds * judge.most.back()));
  }
  int k = 1;
  while (!judge.enough(left, k)) k++;            //@ ask
  return k;                                      //@ done
}
`,
      },
    },
  ],
  // All of them sort the rows into groups. They differ in the answers they count, the rows they show, and how they choose
  wrong: [
    ['Shows only rows that still fit', {}],
    ['Takes the guess whose largest group is smallest', { end: `function need(left) {
    if (left.length < 2) return left.length;
    let best = null, least = Infinity;
    for (const g of [...left, ...rows]) {
      const parts = split(g, left), most = Math.max(0, ...parts.map((p) => p.length));
      if (most < least) { least = most; best = parts; }
    }
    return 1 + Math.max(0, ...best.map(need));
  }` }],
    ['Counts a colour once for each button', { shows: 'rows', same: 'for (const x of a) if (b.includes(x)) same++;' }],
    ['Looks only at the last answer', { shows: 'rows', told: '(guesses.length ? [guesses.length - 1] : [])' }],
    ['Counts the guesses so far as well', { shows: 'rows', back: 'need(start) + guesses.length' }],
    ['Counts only how many answers there are', { end: `function need(left) {
    const kinds = places * (places + 3) / 2 - 1;
    let k = 1, most = 1;
    while (most < left.length) { most = 1 + kinds * most; k++; }
    return k;
  }` }],
  ].map(([name, { shows = 'left', same = "for (const x of new Set(a)) same += Math.min(a.split(x).length, b.split(x).length) - 1;", told = 'guesses.map((_, i) => i)', back = 'need(start)', end }]) => ({
    name,
    js: `
function fewestGuesses(places, colours, guesses, right, elsewhere) {
  let rows = [''];
  for (let i = 0; i < places; i++) rows = rows.flatMap((row) => [...'ABCDEFGH'.slice(0, colours)].map((x) => row + x));
  const answer = (a, b) => {
    let hit = 0, same = 0;
    for (let i = 0; i < places; i++) if (a[i] === b[i]) hit++;
    ${same}
    return 10 * hit + same - hit;
  };
  const split = (g, left) => {
    const groups = new Map();
    for (const row of left) if (row !== g) { const key = answer(g, row); groups.set(key, [...(groups.get(key) ?? []), row]); }
    return [...groups.values()];
  };
  const told = ${told};
  const start = rows.filter((row) => told.every((i) => answer(guesses[i], row) === 10 * right[i] + elsewhere[i]));
  const known = new Map();
  ${end ?? `function enough(left, k) {
    if (left.length < 2) return true;
    if (k < 2) return false;
    const key = k + ' ' + left;
    if (!known.has(key)) known.set(key, ${shows}.some((g) => { const parts = split(g, left); return parts.every((p) => p.length < left.length) && parts.every((p) => enough(p, k - 1)); }));
    return known.get(key);
  }
  function need(left) { let k = 1; while (k < 64 && !enough(left, k)) k++; return k; }`}
  return ${back};
}
`,
  })),
  mistakes: [
    { title: 'Showing only what can still be right', text: 'It feels like a waste to show a row that cannot lie there. But its answer may cut the rest into more groups, and that is worth more than the small chance of a hit.', wrong: 'Shows only rows that still fit', shows: { places: 3, colours: 3, guesses: ['ACB'], right: [1], elsewhere: [0] } },
    { title: 'Trusting the smallest largest group', text: 'A well-known rule takes the guess whose largest group is smallest. It is quick and nearly always good, but of two groups with the same size one can be harder than the other. For the surest number you have to look on.', wrong: 'Takes the guess whose largest group is smallest', shows: { places: 2, colours: 3, guesses: [], right: [], elsewhere: [] } },
    { title: 'Counting equal colours twice', text: 'If your row has two A and the hidden one has one, only one of them gets a point. Taking the smaller of both numbers for each colour does that by itself.', wrong: 'Counts a colour once for each button', shows: { places: 2, colours: 4, guesses: ['DD'], right: [1], elsewhere: [0] } },
    { title: 'Counting the guesses already made', text: 'The question is about further guesses. What was shown before only decides which rows still fit, and it is not part of the number.', wrong: 'Counts the guesses so far as well', shows: { places: 2, colours: 3, guesses: ['AB'], right: [0], elsewhere: [2] } },
  ],
  questions: [
    { q: 'How many guesses does the board game with 4 places and 6 colours need?', a: 'Five are always enough, and the rule with the smallest largest group reaches that. There are 1,296 rows, too many for one 64-bit number, so that rule is used there instead of a full search.' },
    { q: 'Why not play for the best average?', a: 'That is another question with other guesses. For the average you add up over all rows, and a guess that may hit at once gets worth more. Here only the longest game counts.' },
    { q: 'How many different answers are there?', a: 'With p places the two numbers add up to at most p, which gives (p + 1) · (p + 2) / 2 pairs. One of them cannot happen: p − 1 right and the last one elsewhere. Without the hit p · (p + 3) / 2 − 1 are left.' },
    { q: 'Could the search use that colours can be swapped?', a: 'Yes. At the beginning all colours mean the same, so AB, BA and CD are one and the same first guess. That saves a lot with 1,296 rows. With 64 rows the kept sets are enough.' },
    { q: 'Why ask for k = 1, 2, 3 and not search for the number at once?', a: 'With a fixed k most sets are refused by counting alone, before a single guess is tried. The small rounds cost almost nothing compared with the last one.' },
  ],
  related: ['right-place-and-wrong-place', 'cost-of-guessing-in-the-worst-case', 'leave-out-branches-that-cannot-matter'],
}
